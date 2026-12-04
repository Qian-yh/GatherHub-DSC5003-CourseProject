// Browser-mode equivalents of the expense, budget and settlement queries.
const rows = (table, key, value) => table.filter(row => row[key] === value);
const sum = (table, key) => table.reduce((total, row) => total + Number(row[key]), 0);
const nextId = (table, key) => table.reduce((max, row) => Math.max(max, row[key]), 0) + 1;
const cents = value => Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100);
const nameOf = (db, id) => db.users.find(row => row.userId === id)?.username;

function splits(db, expense) {
  const shares = rows(db.shares, 'expenseId', expense.expenseId);
  const weights = sum(shares, 'shareValue');
  return shares.map(share => {
    const owed = {
      equal: expense.amount / shares.length,
      fixed: share.shareValue,
      percentage: expense.amount * share.shareValue / 100,
      share: expense.amount * share.shareValue / weights
    }[share.shareType];
    return {...share, username: nameOf(db, share.userId), owed};
  });
}

function balances(db, groupId) {
  const expenses = rows(db.expenses, 'groupId', groupId);
  const expenseIds = new Set(expenses.map(expense => expense.expenseId));
  const payers = db.payers.filter(payer => expenseIds.has(payer.expenseId));
  const shares = expenses.flatMap(expense => splits(db, expense));
  const done = db.settlements.filter(row => row.groupId === groupId && row.status === 'done');
  return rows(db.members, 'groupId', groupId).map(({userId}) => {
    const paid = sum(rows(payers, 'userId', userId), 'paidAmount');
    const owed = sum(rows(shares, 'userId', userId), 'owed');
    return {userId, username: nameOf(db, userId), totalPaid: cents(paid) / 100,
      totalOwed: cents(owed) / 100, rawBalance: cents(paid - owed) / 100,
      settledOut: sum(rows(done, 'fromUserId', userId), 'amount'),
      settledIn: sum(rows(done, 'toUserId', userId), 'amount')};
  }).sort((a, b) => b.rawBalance - a.rawBalance);
}

function settlementList(db, groupId) {
  return rows(db.settlements, 'groupId', groupId).map(row => ({...row,
    fromUsername: nameOf(db, row.fromUserId), toUsername: nameOf(db, row.toUserId)
  })).sort((a,b) => b.status.localeCompare(a.status) || b.amount - a.amount);
}

function generate(db, groupId) {
  const creditors = [], debtors = [];
  for (const row of balances(db, groupId)) {
    const net = cents(row.rawBalance + row.settledOut - row.settledIn);
    if (net) (net > 0 ? creditors : debtors).push({userId: row.userId, amount: Math.abs(net)});
  }
  db.settlements = db.settlements.filter(row => row.groupId !== groupId || row.status === 'done');
  while (creditors.length && debtors.length) {
    creditors.sort((a,b) => b.amount - a.amount);
    debtors.sort((a,b) => b.amount - a.amount);
    const debtor = debtors[0], creditor = creditors[0];
    const amount = Math.min(debtor.amount, creditor.amount);
    db.settlements.push({settlementId: nextId(db.settlements, 'settlementId'), groupId,
      fromUserId: debtor.userId, toUserId: creditor.userId, amount: amount / 100, status: 'pending', settledAt: null});
    creditor.amount -= amount;
    debtor.amount -= amount;
    if (!creditor.amount) creditors.shift();
    if (!debtor.amount) debtors.shift();
  }
  return settlementList(db, groupId);
}

function money(value) {
  const n = Number(value);
  if (value == null || value === '' || !Number.isFinite(n) || n < 0 ||
      n > 9999999999.99 || Math.abs(n - cents(n) / 100) > 1e-7) {
    throw new Error('请输入有效金额，最多两位小数。');
  }
  return n;
}

function createExpense(db, body, member, activityInGroup) {
  const {description, expenseDate, creatorId, groupId, activityId} = body;
  member(groupId, creatorId);
  activityInGroup(groupId, activityId);
  const amount = money(body.amount);
  if (!amount || !description?.trim() || description.length > 200 || !expenseDate) throw new Error('请填写有效的账单说明、日期和金额。');
  const expenseId = nextId(db.expenses, 'expenseId');
  const validateUsers = list => {
    if (!Array.isArray(list) || !list.length) throw new Error('请至少选择一位付款人和一位分摊成员。');
    if (new Set(list.map(row => row.userId)).size !== list.length) throw new Error('成员重复。');
    list.forEach(row => member(groupId, row.userId));
  };
  validateUsers(body.payers);
  validateUsers(body.shares);
  const payers = body.payers.map(({userId, paidAmount}) => ({expenseId, userId, paidAmount: money(paidAmount)}));
  if (payers.some(row => row.paidAmount <= 0) || cents(sum(payers, 'paidAmount')) !== cents(amount)) {
    throw new Error('付款金额合计必须等于账单金额，每笔付款都应大于零。');
  }
  const rule = body.shares[0].shareType;
  if (!['equal','fixed','percentage','share'].includes(rule) || body.shares.some(row => row.shareType !== rule)) {
    throw new Error('请选择统一的分摊规则。');
  }
  const shares = body.shares.map(({userId, shareValue}) => ({
    expenseId, userId, shareType: rule, shareValue: rule === 'equal' ? null : money(shareValue)
  }));
  const total = cents(sum(shares, 'shareValue'));
  if ((rule === 'fixed' && total !== cents(amount)) || (rule === 'percentage' && total !== 10000) ||
      (rule === 'share' && !total)) throw new Error('分摊数值合计与所选规则不符。');
  db.expenses.push({expenseId, groupId, activityId: activityId || null, description, amount, expenseDate, creatorId});
  db.payers.push(...payers);
  db.shares.push(...shares);
  return expenseId;
}

export function financeRoutes(db, {member, activityInGroup, group, item, body, id, auxId, now}) {
  const groupExpenses = () => rows(db.expenses, 'groupId', id);
  const budgets = () => rows(db.budgets, 'groupId', id).sort((a,b) => b.plannedAmount - a.plannedAmount);
  return {
    'GET /groups/#/dashboard': () => {
      const {name, totalBudget} = group(id);
      const paid = sum(groupExpenses(), 'amount');
      const categoryBudgets = budgets();
      return {groupId: id, name, totalBudget: totalBudget || 0, paid, remaining: cents((totalBudget || 0) - paid) / 100,
        planned: sum(categoryBudgets, 'plannedAmount'), categoryBudgets,
        booked: sum(db.bookings.filter(row => row.groupId === id && row.status !== 'cancelled'), 'totalCost')};
    },
    'GET /groups/#/budgets': budgets,
    'PUT /groups/#/budget': () => {
      group(id).totalBudget = money(body.totalBudget);
      return group(id);
    },
    'POST /groups/#/budgets': () => {
      group(id);
      const category = body.category?.trim(), plannedAmount = money(body.plannedAmount);
      if (!category || category.length > 30) throw new Error('预算类别长度应为 1 到 30 个字符。');
      let row = budgets().find(r => r.category.toLowerCase() === category.toLowerCase());
      if (!row) {
        row = {budgetId: nextId(db.budgets, 'budgetId'), groupId: id, category};
        db.budgets.push(row);
      }
      row.plannedAmount = plannedAmount;
      return row;
    },
    'GET /expenses/group/#': () => groupExpenses().map(exp => {
      const payers = rows(db.payers, 'expenseId', exp.expenseId);
      return {...exp, creatorName: nameOf(db, exp.creatorId),
        splitCount: rows(db.shares, 'expenseId', exp.expenseId).length,
        payersSummary: payers.map(row => nameOf(db, row.userId) + ': ' + row.paidAmount.toFixed(2)).join(' | ')};
    }).sort((a,b) => b.expenseDate.localeCompare(a.expenseDate) || b.expenseId - a.expenseId),
    'GET /expenses/#/splits': () => splits(db, item('expenses', 'expenseId', id)),
    'POST /expenses': () => createExpense(db, body, member, activityInGroup),
    'GET /settlements/group/#/summary': () => balances(db, id),
    'GET /settlements/group/#': () => settlementList(db, id),
    'POST /settlements/group/#/generate': () => generate(db, id),
    'PUT /settlements/#/confirm': () => {
      const row = item('settlements', 'settlementId', id);
      row.status = 'done';
      row.settledAt ??= now;
      return '已标记为结清';
    },
    'PUT /groups/#/settlements/#/confirm': () => {
      const row = item('settlements', 'settlementId', auxId);
      if (row.groupId !== id || row.fromUserId !== body.fromUserId || row.toUserId !== body.toUserId ||
          row.status !== 'pending' || cents(row.amount) !== cents(body.amount)) throw new Error('转账方案已变化，请刷新后重试。');
      row.status = 'done';
      row.settledAt = now;
      return '已标记为结清';
    }
  };
}
