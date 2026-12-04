const splitNames = { equal: '平均分摊', fixed: '指定金额', percentage: '按百分比', share: '按份额' };
const categoryNames = new Map(Object.entries({
  accommodation: '住宿', transport: '交通', food: '餐饮', drinks: '饮品', other: '其他',
  tour: '游览', insurance: '保险', entertainment: '娱乐', equipment: '设备', ticket: '门票'
}));
const aliases = new Map(Object.entries({
  hotel: 'accommodation', lodging: 'accommodation', 住宿: 'accommodation',
  flight: 'transport', train: 'transport', taxi: 'transport', 交通: 'transport',
  meal: 'food', restaurant: 'food', dining: 'food', 餐饮: 'food',
  饮品: 'drinks', 其他: 'other', 保险: 'insurance', 游览: 'tour', 门票: 'ticket'
}));
const maxAmount = '9999999999.99';
const cents = value => Math.round(Number(value || 0) * 100);
const amountInput = 'type="number" step="0.01" max="' + maxAmount + '" inputmode="decimal"';
const categoryLabel = value => categoryNames.get(value) || value || '未分类';
const field = (label, control) => '<label class="field"><span>' + label + '</span>' + control + '</label>';
const fmt = value => (value / 100).toFixed(2);

function today() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function numberInput(name, min, extra = '') {
  return '<input ' + amountInput + ' min="' + min + '" name="' + name + '" ' + extra + '>';
}

function footer(label) {
  return '<p class="fin-error" role="alert" hidden></p><div class="fin-footer"><button type="button" class="btn" data-cancel>取消</button>' +
    '<button class="btn primary" type="submit">' + label + '</button></div>';
}

// Preserve form values on an API failure and disable repeated submissions in flight.
function bindForm(ctx, form, submit, message, after = ctx.refresh) {
  const error = form.querySelector('.fin-error');
  form.querySelector('[data-cancel]').onclick = ctx.closeModal;
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    error.hidden = true;
    button.disabled = true;
    try {
      const result = await submit(new FormData(form));
      if (form.isConnected) ctx.closeModal();
      ctx.toast(message);
      await after(result);
    } catch (problem) {
      if (!form.isConnected) {
        ctx.toast(problem.message || '刷新失败，请重新打开页面');
        return;
      }
      error.textContent = problem.message || '操作失败，请重试';
      error.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
}

function memberName(ctx, userId) {
  return ctx.members.find(member => String(member.userId) === String(userId))?.username || '成员 #' + userId;
}

function expenseMember(ctx, member, kind) {
  const name = ctx.html(member.username);
  const id = Number(member.userId);
  const payer = kind === 'payer';
  const active = !payer || Number(ctx.user.userId) === id;
  const box = '<input type="checkbox" data-person="' + id + '" ' + (active ? 'checked' : '') + '>';
  const value = numberInput(kind + '-' + id, payer ? '0.01' : '0', 'aria-label="' + name + (payer ? '的垫付金额' : '的分摊数值') + '" ' + (payer && active ? 'required' : 'disabled'));
  return '<div class="fin-person" data-kind="' + kind + '"><label>' + box + '<span>' + name + '</span></label>' +
    '<div class="fin-person-value" ' + (!payer ? 'hidden' : '') + '>' + value + '<small>' + (payer ? '金额' : '') + '</small></div></div>';
}

export function openExpense(ctx) {
  if (!ctx.group || !ctx.members.length) { ctx.toast('请先选择有成员的活动空间'); return; }
  const options = ctx.activities.map(a => '<option value="' + Number(a.activityId) + '">' + ctx.html(a.title) + '</option>').join('');
  const body = '<form class="fin-form">' +
    field('账单名称', '<input name="description" required maxlength="200" placeholder="例如：周六晚餐" autofocus>') +
    '<div class="form-grid">' + field('账单总额', numberInput('amount', '0.01', 'required placeholder="0.00"')) +
    field('消费日期', '<input type="date" name="expenseDate" required value="' + today() + '">') + '</div>' +
    field('关联行程', '<select name="activityId"><option value="">整个活动空间</option>' + options + '</select>') +
    '<fieldset class="fin-fieldset"><legend>谁先垫付</legend><div class="fin-person-list">' +
    ctx.members.map(m => expenseMember(ctx, m, 'payer')).join('') + '</div><small data-paid class="muted" aria-live="polite"></small></fieldset>' +
    '<fieldset class="fin-fieldset"><legend>谁来分摊</legend>' +
    field('分摊方式', '<select name="splitType">' + Object.entries(splitNames).map(([k,v]) => '<option value="' + k + '">' + v + '</option>').join('') + '</select>') +
    '<div class="fin-person-list">' + ctx.members.map(m => expenseMember(ctx,m,'share')).join('') +
    '</div><small data-share class="muted" aria-live="polite"></small></fieldset>' + footer('保存账单') + '</form>';
  const form = ctx.modal('记一笔费用', body).querySelector('form');
  const total = form.elements.amount;
  const mode = form.elements.splitType;
  const rows = kind => Array.from(form.querySelectorAll('[data-kind="' + kind + '"]'));
  const checkbox = row => row.querySelector('[data-person]');
  const input = row => row.querySelector('input[type="number"]');
  const selected = kind => rows(kind).filter(row => checkbox(row).checked);

  function setAmounts(list, totalCents) {
    if (!list.length) return;
    const each = Math.floor(totalCents / list.length);
    list.forEach((row,i) => { input(row).value = fmt(each + (i < totalCents % list.length ? 1 : 0)); });
  }
  function syncPayers() {
    rows('payer').forEach(row => {
      input(row).disabled = !checkbox(row).checked;
      input(row).required = checkbox(row).checked;
      if (input(row).disabled) input(row).value = '';
    });
    const active = selected('payer');
    if (active.length === 1) input(active[0]).value = total.value;
  }
  function syncShares() {
    const type = mode.value;
    rows('share').forEach(row => {
      const editable = type !== 'equal' && checkbox(row).checked;
      row.querySelector('.fin-person-value').hidden = type === 'equal';
      row.querySelector('small').textContent = {fixed:'金额',percentage:'%',share:'份'}[type] || '';
      input(row).disabled = !editable;
      input(row).required = editable;
      input(row).max = type === 'percentage' ? '100' : maxAmount;
      if (!editable) input(row).value = '';
    });
    const active = selected('share');
    if (type === 'fixed') setAmounts(active, cents(total.value));
    if (type === 'percentage') setAmounts(active, 10000);
    if (type === 'share') active.forEach(row => { input(row).value = '1'; });
  }
  const sum = list => list.reduce((value,row) => value + cents(input(row).value),0);
  function updateHints() {
    const paid = sum(selected('payer'));
    const amount = cents(total.value);
    form.querySelector('[data-paid]').textContent = '已填写 ' + ctx.money(paid / 100) + ' / ' + ctx.money(amount / 100);
    const active = selected('share');
    const parts = sum(active) / 100;
    const hint = {equal:'均分此账单',fixed:'已分配 ' + ctx.money(parts),percentage:'合计 ' + parts + '%',share:'共 ' + parts + ' 份'};
    form.querySelector('[data-share]').textContent = active.length + ' 人参与 · ' + hint[mode.value];
  }
  total.oninput = () => { syncPayers(); if (mode.value === 'fixed') syncShares(); updateHints(); };
  form.onchange = event => {
    const kind = event.target.closest('[data-kind]')?.dataset.kind;
    if (event.target === mode || (event.target.type === 'checkbox' && kind === 'share')) syncShares();
    if (event.target.type === 'checkbox' && kind === 'payer') syncPayers();
    updateHints();
  };
  form.addEventListener('input', updateHints);
  syncPayers(); syncShares(); updateHints();
  bindForm(ctx,form, async data => {
    const payerRows = selected('payer');
    const shareRows = selected('share');
    const expenseCents = cents(total.value);
    if (!data.get('description').trim()) throw Error('请输入账单名称');
    if (!payerRows.length || sum(payerRows) !== expenseCents) throw Error('请核对每位付款人的垫付金额，合计须等于账单总额。');
    if (!shareRows.length) throw Error('请至少选择一名分摊成员。');
    if (mode.value === 'percentage' && sum(shareRows) !== 10000) throw Error('所有分摊百分比合计须为 100%。');
    if (mode.value === 'fixed' && sum(shareRows) !== expenseCents) throw Error('各成员的分摊金额合计须等于账单总额。');
    if (mode.value === 'share' && sum(shareRows) <= 0) throw Error('总份额须大于 0。');
    const userId = row => Number(checkbox(row).dataset.person);
    return ctx.api('/expenses',{method:'POST',body:{
      groupId:ctx.group.groupId, creatorId:ctx.user.userId, activityId:Number(data.get('activityId')) || null,
      description:data.get('description').trim(), expenseDate:data.get('expenseDate'), amount:fmt(expenseCents),
      payers:payerRows.map(row => ({userId:userId(row),paidAmount:input(row).value})),
      shares:shareRows.map(row => ({userId:userId(row),shareType:mode.value,shareValue:mode.value === 'equal' ? null : input(row).value}))
    }});
  },'账单已保存');
}

function table(headings, rows) {
  return '<div class="fin-scroll"><table class="fin-table"><thead><tr>' + headings.map(h => '<th scope="col">' + h + '</th>').join('') +
    '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
}
const td = value => '<td>' + value + '</td>';
const tr = cells => '<tr>' + cells.map(td).join('') + '</tr>';
const empty = text => '<p class="fin-empty">' + text + '</p>';
const section = (title, action, content) => '<section class="panel fin-panel"><header class="fin-section"><h2>' + title + '</h2>' + (action || '') + '</header>' + content + '</section>';
const button = (key,label,primary=false) => '<button type="button" class="btn' + (primary ? ' primary' : '') + '" data-fin-act="' + key + '">' + label + '</button>';
const metric = (name,value,note='') => '<div class="panel fin-metric"><span>' + name + '</span><strong>' + value + '</strong>' + (note ? '<small>' + note + '</small>' : '') + '</div>';

export function openExpenseDetails(ctx, expense) {
  const {html:h,money} = ctx;
  const body = '<div class="fin-detail"><span class="muted">账单总额</span><strong>' + money(expense.amount) + '</strong><dl><dt>消费日期</dt><dd>' + h(expense.expenseDate || '—') +
    '</dd><dt>记账人</dt><dd>' + h(expense.creatorName || memberName(ctx,expense.creatorId)) +
    '</dd><dt>关联行程</dt><dd>' + h(ctx.activities.find(a=>a.activityId === expense.activityId)?.title || '整个活动空间') +
    '</dd><dt>实际垫付</dt><dd>' + h(expense.payersSummary || '—') + '</dd></dl></div><h3 class="fin-subtitle">成员分摊</h3><div data-split aria-live="polite">正在读取分摊明细…</div>';
  const target = ctx.modal(expense.description, body).querySelector('[data-split]');
  async function load() {
    try {
      const splits = await ctx.api('/expenses/' + expense.expenseId + '/splits');
      target.innerHTML = splits.length ? table(['成员','分摊方式','应承担'],splits.map(s=>tr([h(s.username),h(splitNames[s.shareType] || s.shareType), money(s.owed)]))) : empty('没有分摊记录');
    } catch (err) {
      target.innerHTML = '<span class="fin-error">' + h(err.message) + '</span> ' + button('retry','重试');
      target.querySelector('button').onclick = load;
    }
  }
  load();
}

function renderExpenses(ctx, host) {
  const {html:h,money} = ctx;
  const expenses = ctx.expenses;
  const total = expenses.reduce((acc,e)=>acc+cents(e.amount),0);
  const activityNames = new Map(ctx.activities.map(a=>[a.activityId,a.title]));
  host.innerHTML = '<div class="fin-page"><div class="fin-metrics">' + metric('已记账总额',money(total/100)) + metric('账单数量',expenses.length + '<small> 笔</small>') +
    '</div>' + section('费用明细', button('add','＋ 记一笔', true), '<label class="fin-search">搜索账单<input type="search" data-filter placeholder="账单名称、行程或付款人"></label><div data-list></div>') + '</div>';
  function showRows(value) {
    const term = value.trim().toLocaleLowerCase();
    const matches = expenses.filter(e => [e.description, e.payersSummary, activityNames.get(e.activityId)].join(' ').toLocaleLowerCase().includes(term));
    const target = host.querySelector('[data-list]');
    target.innerHTML = matches.length ? table(['账单 / 行程','消费日期','实际垫付','金额',''],matches.map(e => tr([
      '<b>' + h(e.description) + '</b><small>' + h(activityNames.get(e.activityId) || '整个活动空间') + '</small>',
      h(e.expenseDate || '—'),h(e.payersSummary || '—'),'<b class="fin-num">' + money(e.amount) + '</b>',
      '<button class="fin-link" data-expense="' + Number(e.expenseId) + '">分摊明细</button>'
    ]))) : empty(term ? '没有匹配的账单' : '还没有费用记录，记下这个空间的第一笔开销。');
    target.querySelectorAll('[data-expense]').forEach(btn => { btn.onclick = () => openExpenseDetails(ctx,expenses.find(e=>Number(e.expenseId)===Number(btn.dataset.expense))); });
  }
  host.querySelector('[data-fin-act="add"]').onclick = () => openExpense(ctx);
  host.querySelector('[data-filter]').oninput = event => showRows(event.target.value);
  showRows('');
}

// Expenses have an optional activity, but no category column. Preserve uncategorized totals.
function budgetRows(ctx) {
  const rows = new Map();
  const canon = key => aliases.get(key) || key || '';
  const find = key => {
    if (!rows.has(key)) rows.set(key,{key, planned:0,booked:0,paid:0, hasPlan:false});
    return rows.get(key);
  };
  for (const plan of ctx.dashboard.categoryBudgets || []) {
    const row = find(plan.category);
    row.planned = cents(plan.plannedAmount);
    row.hasPlan = true;
  }
  const categories = Array.from(rows.keys());
  const keyFor = raw => rows.has(raw) ? raw : categories.find(key=>canon(key) === canon(raw)) || canon(raw);
  const activityTypes = new Map(ctx.activities.map(a=>[a.activityId,a.type]));
  ctx.expenses.forEach(e => { find(keyFor(activityTypes.get(e.activityId))).paid += cents(e.amount); });
  ctx.bookings.filter(b=>b.status !== 'cancelled').forEach(b => {
    find(keyFor(activityTypes.get(b.activityId) || b.type)).booked += cents(b.totalCost);
  });
  return Array.from(rows.values()).sort((a,b)=>b.planned-a.planned || b.paid-a.paid || b.booked-a.booked);
}

function editBudget(ctx, category, amount) {
  const total = category === null;
  const choose = category === undefined;
  const keyInput = choose ? field('分类名称', '<input name="category" maxlength="30" list="fin_categories" required placeholder="选择或填写分类"><datalist id="fin_categories">' +
    Array.from(categoryNames, ([k,v])=>'<option value="' + v + '">' + k + '</option>').join('') + '</datalist>') : '';
  const value = amount == null ? '' : Number(amount);
  const form = ctx.modal(total ? '设置总预算' : choose ? '设置分类预算' : '调整' + categoryLabel(category) + '预算',
    '<form class="fin-form">' + keyInput + field(total ? '活动总预算' : '分类计划金额', numberInput('amount','0','required value="' + value + '"')) + footer('保存预算') + '</form>').querySelector('form');
  bindForm(ctx,form,data=>{
    const input = String(data.get('category') || '').trim();
    if (choose && !input) throw Error('请输入预算分类名称');
    const known = (ctx.dashboard.categoryBudgets || []).find(r=>r.category===input || categoryLabel(r.category)===input);
    const canonical = known?.category || Array.from(categoryNames).find(([,v])=>v===input)?.[0] || input;
    const budget = data.get('amount');
    return ctx.api('/groups/' + ctx.group.groupId + (total ? '/budget' : '/budgets'), {
      method:total ? 'PUT' : 'POST', body:total ? {totalBudget:budget} : {category:category ?? canonical, plannedAmount:budget}
    });
  },'预算已保存');
}

function renderBudget(ctx, host) {
  const {html:h,money, dashboard:d} = ctx;
  const rows = budgetRows(ctx);
  const total = ctx.group.totalBudget;
  const completion = Number(total)>0 ? Number(d.paid)/Number(total)*100 : null;
  const isSet = total != null && total !== '';
  const totals = '<div class="panel fin-budget-top"><div><span>活动总预算</span><strong>' + (isSet ? money(total) : '尚未设置') + '</strong></div>' +
    (ctx.extended ? button('total','设置总预算') : '') + '</div>';
  const indicator = completion == null ? '' : '<div class="fin-usage"><span>实际支出占总预算 <b>' + completion.toFixed(1) + '%</b></span>' +
    '<div class="fin-track"><i style="width:' + Math.max(0, Math.min(100,completion)) + '%"></i></div></div>';
  const metrics = '<div class="fin-metrics"><div>' + metric('分类计划',money(d.planned || 0)) + '</div>' + metric('已预订',money(d.booked || 0)) +
    metric('已支付',money(d.paid || 0)) + metric('剩余预算',isSet ? money(d.remaining) : '—') + '</div>';
  const heads = ['分类','计划金额','已预订','已支付','计划剩余'];
  if (ctx.extended) heads.push('');
  const content = rows.length ? table(heads,rows.map((r,i)=>{
    const left = r.planned - r.paid;
    const cells = ['<b>' + h(categoryLabel(r.key)) + '</b>', r.hasPlan ? money(r.planned/100) : '—', money(r.booked/100), money(r.paid/100),
      r.hasPlan ? '<span class="' + (left<0?'fin-negative':'') + '">' + money(left/100) + '</span>' : '—'];
    if(ctx.extended) cells.push(r.key ? '<button class="fin-link" data-cat="' + i + '">' + (r.hasPlan?'调整':'设预算') + '</button>' : '');
    return tr(cells);
  })) : empty('还没有分类预算、预订或付款记录');
  host.innerHTML = '<div class="fin-page">' + totals + metrics + section('分类预算',ctx.extended ? button('category','＋ 设置分类') : '',
    indicator + content + '<p class="fin-note">已支付按费用关联的行程类型归类，独立账单归入未分类。预订按行程或预订类型归类，统计待确认和已确认金额。剩余预算按预算减去已支付计算。</p>') + '</div>';
  if (ctx.extended) {
    host.querySelector('[data-fin-act="total"]').onclick = ()=>editBudget(ctx,null,total);
    host.querySelector('[data-fin-act="category"]').onclick = ()=>editBudget(ctx,undefined,null);
    host.querySelectorAll('[data-cat]').forEach(btn=>{
      const row = rows[Number(btn.dataset.cat)];
      btn.onclick = ()=>editBudget(ctx,row.key,row.hasPlan ? row.planned/100 : null);
    });
  }
}

function renderSettlements(ctx, host) {
  const {html:h,money} = ctx;
  const base = '/settlements/group/' + ctx.group.groupId;
  let transfers = null;
  let summary = [];
  let counter = 0;
  function draw() {
    const balances = summary.map(s=>({
      ...s, net:cents(s.rawBalance)+cents(s.settledOut)-cents(s.settledIn)
    }));
    const pending = transfers?.filter(t=>t.status === 'pending') || [];
    const done = transfers?.filter(t=>t.status === 'done') || [];
    const transferName = (t,direction) => t[direction+'Username'] || memberName(ctx,t[direction+'UserId']);
    function transferTable(list, completed) {
      return table(['付款人','收款人','转账金额',completed ? '完成时间' : '状态',''],list.map(t=>tr([
        h(transferName(t,'from')),h(transferName(t,'to')),'<b>' + money(t.amount) + '</b>',
        completed ? h(String(t.settledAt || '—').replace('T',' ').slice(0,16)) : '<span class="pill">待确认</span>',
        completed ? '' : '<button class="fin-link" data-confirm="' + Number(t.settlementId) + '">确认已转账</button>'
      ])));
    }
    let pendingBody;
    if (transfers === null) pendingBody = empty('当前服务仅在生成方案后返回转账清单。');
    else pendingBody = pending.length ? transferTable(pending,false) : empty('当前没有待确认的转账');
    const balanceBody = balances.length ? table(['成员','实际垫付','应承担','已转出','已收到','剩余应收 / 应付'],balances.map(s=>tr([
      '<b>' + h(s.username || memberName(ctx,s.userId)) + '</b>',money(s.totalPaid),money(s.totalOwed), money(s.settledOut),money(s.settledIn),
      s.net > 0 ? '<b class="fin-positive">应收 ' + money(s.net/100) + '</b>' : s.net < 0 ? '<b class="fin-negative">应付 ' + money(-s.net/100) + '</b>' : '<span class="muted">已平衡</span>'
    ]))) : empty('还没有成员余额');
    host.innerHTML = '<div class="fin-page">' + section('成员余额','',balanceBody) +
      section('待转账方案',button('generate','生成转账方案',true),pendingBody) + (done.length ? section('已结清转账','',transferTable(done,true)) : '') + '</div>';
    host.querySelector('[data-fin-act="generate"]').onclick = ()=>{
      const form = ctx.modal('生成转账方案','<form class="fin-form"><p>将根据当前成员余额重新安排转账。已有的待转账方案会被替换，已确认的转账会计入余额。</p>' + footer('生成方案') + '</form>').querySelector('form');
      bindForm(ctx,form,()=>ctx.api(base+'/generate',{method:'POST'}),'转账方案已生成',async list=>{transfers=list; await load();});
    };
    host.querySelectorAll('[data-confirm]').forEach(btn=>{ btn.onclick = ()=>{
      const t = pending.find(row=>String(row.settlementId)===btn.dataset.confirm);
      const form = ctx.modal('确认已转账','<form class="fin-form"><p>请确认 <b>' + h(transferName(t,'from')) + '</b> 已向 <b>' + h(transferName(t,'to')) +
        '</b> 支付 <b>' + money(t.amount) + '</b>。确认后，该笔转账将计入双方余额。</p>' + footer('确认已转账') + '</form>').querySelector('form');
      const path = ctx.extended ? '/groups/' + ctx.group.groupId + '/settlements/' + t.settlementId + '/confirm' : '/settlements/' + t.settlementId + '/confirm';
      bindForm(ctx,form,()=>ctx.api(path,{method:'PUT',body:{fromUserId:t.fromUserId,toUserId:t.toUserId,amount:t.amount}}),'转账已确认',async()=>{
        if (!ctx.extended) transfers = transfers.map(s=>s.settlementId===t.settlementId ? {...s,status:'done'} : s);
        await load();
      });
    }; });
  }
  async function load() {
    const ticket = ++counter;
    host.innerHTML = '<div class="panel fin-empty" role="status">正在读取成员余额…</div>';
    try {
      const [balance,list] = await Promise.all([ctx.api(base+'/summary'),ctx.extended ? ctx.api(base) : Promise.resolve(transfers)]);
      if (ticket !== counter) return;
      summary = balance;
      transfers = list;
      draw();
    } catch (err) {
      if (ticket !== counter) return;
      host.innerHTML = '<div class="panel fin-empty" role="alert">' + h(err.message) + ' ' + button('retry','重试') + '</div>';
      host.querySelector('button').onclick = load;
    }
  }
  return load();
}

export function renderFinance(page, ctx, host) {
  if (page === 'expenses') return renderExpenses(ctx,host);
  if (page === 'budget') return renderBudget(ctx,host);
  if (page === 'settlements') return renderSettlements(ctx,host);
}
