// These labels translate public API values without changing the stored values.
const activityTypes = {
  transport: '交通', accommodation: '住宿', meal: '餐饮', tour: '游览',
  entertainment: '娱乐', meeting: '会议', other: '其他'
};
const bookingTypes = {
  hotel: '酒店', flight: '机票', transport: '交通', restaurant: '餐厅',
  ticket: '门票', venue: '场地', equipment: '设备', insurance: '保险', other: '其他'
};
const groupTypes = {travel: '旅行', party: '聚会', team: '团建', camping: '露营', shopping: '共同采购', other: '其他'};
const statusLabels = {
  planned: '计划中', confirmed: '已确认', done: '已完成', cancelled: '已取消',
  pending: '待确认', open: '投票中', selected: '已选定', rejected: '未选用', joined: '已参加'
};
const typeIcons = {
  transport: 'plane', flight: 'plane', accommodation: 'bed', hotel: 'bed', meal: 'meal',
  restaurant: 'meal', tour: 'hiking', ticket: 'ticket'
};
const sameId = (a, b) => String(a) === String(b);
const option = (value, label) => `<option value="${value}">${label}</option>`;
const options = labels => Object.entries(labels).map(([key, value]) => option(key, value)).join('');
const field = (title, input, wide = false) => `<label class="field gp-field${wide ? ' gp-wide' : ''}"><span>${title}</span>${input}</label>`;
const button = (ctx, action, label, icon = 'plus') => `<button type="button" class="btn primary" data-action="${action}">${ctx.icon(icon)}${label}</button>`;
const badge = (ctx, value) => `<span class="gp-status gp-s-${Object.hasOwn(statusLabels, value) ? value : 'other'}">${ctx.html(statusLabels[value] || value || '未设置')}</span>`;

function dateParts(value) {
  const m = String(value || '').match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d\d:\d\d))?/);
  return m ? {day: m[1], time: m[2] || ''} : {day: '', time: ''};
}
function dateLabel(day) {
  if (!day) return '日期待定';
  return new Intl.DateTimeFormat('zh-CN', {month: 'long', day: 'numeric', weekday: 'long'}).format(new Date(day + 'T12:00:00'));
}
function timeRange(activity) {
  const start = dateParts(activity.startTime), end = dateParts(activity.endTime);
  if (!end.time) return start.time || '时间待定';
  if (!start.time) return `截至 ${end.day} ${end.time}`;
  return start.day === end.day ? `${start.time} – ${end.time}` : `${start.time} – ${end.day.slice(5)} ${end.time}`;
}
function heading(ctx, title, metric, action, label) {
  return `<header class="gp-heading"><div><h1>${title}</h1><p>${metric}</p></div>${button(ctx, action, label)}</header>`;
}
function empty(ctx, label, hint, icon = 'calendar') {
  return `<div class="gp-empty"><span class="gp-icon">${ctx.icon(icon, 22)}</span><strong>${label}</strong><p>${hint}</p></div>`;
}
function visibleError(error) {
  const message = error?.message || '操作失败，请重试。';
  if (/duplicate entry|uk_vote|unique constraint.*votes/i.test(message)) return '你已经为这个方案评过分了。';
  if (/SQLSyntaxError|jdbc\.|### SQL|SQL statement|PreparedStatement|ConstraintViolationException/i.test(message)) return '数据库未能保存此项更改，请检查字段后重试。';
  return message;
}
function bindActions(host, ctx) {
  host.querySelectorAll('[data-action]').forEach(b => b.onclick = () => openPlanning(b.dataset.action, ctx));
}
function filterBox(title, items) {
  return `<div class="gp-toolbar"><label>${title}<select data-filter>${items}</select></label></div>`;
}

function renderTimeline(ctx, host) {
  const list = [...ctx.activities].sort((a,b) => String(a.startTime || '9999').localeCompare(String(b.startTime || '9999')));
  const days = [...new Set(list.map(item => dateParts(item.startTime).day))];
  host.innerHTML = heading(ctx, '行程安排', `${list.length} 项行程 · ${days.filter(Boolean).length} 个行程日`, 'new-activity', '添加行程') +
    (days.length > 1 ? filterBox('行程日期', option('all', '全部日期') + days.map(d => option(d, dateLabel(d))).join('')) : '') +
    '<div data-timeline></div>';
  const body = host.querySelector('[data-timeline]');
  function draw(day) {
    body.innerHTML = days.filter(d => day === 'all' || day === d).map(d => {
      const rows = list.filter(item => dateParts(item.startTime).day === d);
      return `<section class="gp-day"><h2>${dateLabel(d)}</h2><div class="panel gp-entries">${rows.map(a =>
        `<article class="gp-entry"><span class="gp-icon">${ctx.icon(typeIcons[a.type] || 'calendar', 19)}</span>
          <div class="gp-content"><div class="gp-title"><h3>${ctx.html(a.title)}</h3>${badge(ctx, a.status)}</div>
          <div class="gp-meta"><span>${ctx.icon('clock', 14)}${timeRange(a)}</span>${a.location ? `<span>${ctx.icon('pin', 14)}${ctx.html(a.location)}</span>` : ''}<span>${ctx.html(activityTypes[a.type] || a.type)}</span></div></div>
          ${ctx.extended ? `<button class="btn gp-small" type="button" data-part="${ctx.html(a.activityId)}">${ctx.icon('users', 15)}参与成员 · ${Number(a.joinedCount) || 0}</button>` : `<span class="muted">${Number(a.joinedCount) || 0} 人参加</span>`}</article>`
      ).join('')}</div></section>`;
    }).join('') || empty(ctx, '还没有行程', '添加第一项行程，安排时间与集合地点。');
    body.querySelectorAll('[data-part]').forEach(b => b.onclick = () => {
      const item = list.find(a => sameId(a.activityId, b.dataset.part));
      participantDialog(ctx, '/activities/' + item.activityId, item.title);
    });
  }
  const filter = host.querySelector('[data-filter]');
  if (filter) filter.onchange = () => draw(filter.value);
  draw('all');
  bindActions(host, ctx);
}

async function renderVotes(ctx, host) {
  host.innerHTML = heading(ctx, '方案投票', '查看各项行程的候选方案和成员评分', 'new-candidate', '提交方案') +
    '<div data-votes aria-live="polite"><p class="gp-state">正在读取候选方案…</p></div>';
  bindActions(host, ctx);
  const body = host.querySelector('[data-votes]');
  try {
    const groups = await Promise.all(ctx.activities.map(async activity => ({
      activity, candidates: await ctx.api('/activities/' + activity.activityId + '/candidates')
    })));
    const active = groups.filter(g => g.candidates.length);
    body.innerHTML = active.map(({activity, candidates}) => `<section class="gp-day">
      <h2>${ctx.html(activity.title)} <span class="gp-count">${candidates.length} 个方案</span></h2>
      <div class="gp-cards">${candidates.map(c => {
        const score = Number(c.avgScore) || 0, votes = Number(c.voteCount) || 0;
        return `<article class="panel gp-card">
          <div class="gp-cardtop">${badge(ctx, c.status)}<span class="gp-score">${ctx.icon('star', 15)} ${votes ? score.toFixed(1) + ' / 5' : '尚无评分'}</span></div>
          <h3>${ctx.html(c.title)}</h3>${c.description ? `<p class="gp-copy">${ctx.html(c.description)}</p>` : ''}
          <div class="gp-cardfoot"><span>${votes} 人已评分</span>
          ${c.status === 'open' || ctx.extended ? `<button class="btn gp-small" type="button" data-vote="${ctx.html(c.candidateId)}">${c.status === 'open' ? '查看与评分' : '查看评分'}</button>` : ''}</div></article>`;
      }).join('')}</div></section>`).join('') || empty(ctx, '还没有候选方案', ctx.activities.length ? '提交一个方案，让成员一起评分。' : '先在行程安排中添加一项行程，再为它提交候选方案。', 'star');
    body.querySelectorAll('[data-vote]').forEach(b => b.onclick = () => {
      const item = active.flatMap(g => g.candidates).find(c => sameId(c.candidateId, b.dataset.vote));
      voteDialog(ctx, item);
    });
  } catch (error) {
    body.innerHTML = `<p role="alert" class="gp-error">${ctx.html(visibleError(error))}</p><button class="btn" type="button">重新加载</button>`;
    body.querySelector('button').onclick = () => renderVotes(ctx, host);
  }
}

function renderBookings(ctx, host) {
  const list = ctx.bookings;
  const booked = list.filter(b => b.status !== 'cancelled').reduce((n,b) => n + Number(b.totalCost || 0), 0);
  host.innerHTML = heading(ctx, '预订管理', `${list.length} 笔预订 · 有效预订合计 ${ctx.html(ctx.money(booked))}`, 'new-booking', '添加预订') +
    (list.length ? filterBox('预订状态', option('all', '全部状态') + options({pending:'待确认', confirmed:'已确认', cancelled:'已取消'})) : '') +
    '<div class="gp-cards" data-bookings></div>';
  const body = host.querySelector('[data-bookings]');
  function draw(status) {
    body.innerHTML = list.filter(b => status === 'all' || b.status === status).map(b => {
      const a = ctx.activities.find(a => sameId(a.activityId, b.activityId));
      return `<article class="panel gp-card"><div class="gp-cardtop"><span class="gp-kind">${ctx.icon(typeIcons[b.type] || 'ticket', 16)}${ctx.html(bookingTypes[b.type] || b.type)}</span>${badge(ctx, b.status)}</div>
        <h3>${ctx.html(b.provider || bookingTypes[b.type] || b.type)}</h3><p class="gp-copy">${a ? ctx.html(a.title) : '整个活动空间'}</p>
        <strong class="gp-price">${ctx.html(ctx.money(b.totalCost))}</strong>
        <div class="gp-cardfoot">${ctx.extended ? `<button type="button" class="btn gp-small" data-part="${ctx.html(b.bookingId)}">参与成员</button>` : '<span></span>'}
        <button type="button" class="btn gp-small" data-status="${ctx.html(b.bookingId)}">更改状态</button></div></article>`;
    }).join('') || empty(ctx, list.length ? '没有符合条件的预订' : '还没有预订', list.length ? '选择其他状态查看。' : '添加酒店、餐厅或交通等预订。', 'ticket');
    body.querySelectorAll('[data-part]').forEach(b => b.onclick = () => {
      const item = list.find(x => sameId(x.bookingId, b.dataset.part));
      participantDialog(ctx, '/bookings/' + item.bookingId, item.provider || bookingTypes[item.type] || item.type);
    });
    body.querySelectorAll('[data-status]').forEach(b => b.onclick = () => {
      const item = list.find(x => sameId(x.bookingId, b.dataset.status));
      const f = showForm(ctx, '更改预订状态', '<p class="gp-subtitle">' + ctx.html(item.provider || bookingTypes[item.type] || item.type) + '</p>' +
        field('预订状态', '<select name="status">' + options({pending:'待确认',confirmed:'已确认',cancelled:'已取消'}) + '</select>', true),
        async data => {
          await ctx.api('/bookings/' + item.bookingId + '/status', {method:'PUT', body:{status:data.get('status')}});
        }, {label:'保存状态', success:'预订状态已更新'});
      f.elements.status.value = item.status;
    });
  }
  const filter = host.querySelector('[data-filter]');
  if (filter) filter.onchange = () => draw(filter.value);
  draw('all');
  bindActions(host, ctx);
}

function renderMembers(ctx, host) {
  const members = ctx.members;
  host.innerHTML = heading(ctx, '空间成员', `共 ${members.length} 位成员`, 'invite', '邀请成员') +
    `<div class="panel gp-entries">${members.map(m => `<article class="gp-entry">
      <span class="gp-avatar gp-avatar-${Math.abs(Number(m.userId) || 0) % 4}">${ctx.html(Array.from(m.username || '?')[0].toUpperCase())}</span>
      <div class="gp-content"><div class="gp-title"><h3>${ctx.html(m.username)}</h3>${sameId(m.userId, ctx.user.userId) ? '<span class="gp-count">我</span>' : ''}</div>
      ${m.email ? `<div class="gp-meta">${ctx.html(m.email)}</div>` : ''}</div>
      <div class="gp-memberrole"><span class="gp-status ${m.role === 'admin' ? 'gp-s-confirmed' : 'gp-s-other'}">${m.role === 'admin' ? '管理员' : '成员'}</span>
      ${dateParts(m.joinedAt).day ? `<small>${dateParts(m.joinedAt).day} 加入</small>` : ''}</div></article>`).join('') || empty(ctx, '尚无成员', '使用用户名邀请已注册的成员。','users')}</div>`;
  bindActions(host, ctx);
}

export function renderPlanning(page, ctx, host) {
  host.classList.add('gp-page');
  const pages = {timeline: renderTimeline, votes: renderVotes, bookings: renderBookings, members: renderMembers};
  return pages[page]?.(ctx, host);
}

function showForm(ctx, title, fields, save, config = {}) {
  const box = ctx.modal(title, `<form class="gp-form"><div class="gp-fields">${fields}</div>
    <p class="gp-error" role="alert" hidden></p><div class="gp-formfoot">
    ${config.alternate || ''}<button type="button" class="btn" data-dismiss>取消</button>
    <button type="submit" class="btn primary">${config.label || '保存'}</button></div></form>`);
  const form = box.querySelector('form');
  form.querySelector('[data-dismiss]').onclick = ctx.closeModal;
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.dataset.saving) return;
    const report = form.querySelector('[role="alert"]');
    const button = form.querySelector('[type="submit"]');
    report.hidden = true;
    button.disabled = true;
    form.dataset.saving = '1';
    try {
      const result = await save(new FormData(form), form);
      // A dismissed dialog must never close a newer dialog when this request finishes.
      if (form.isConnected) ctx.closeModal();
      if (config.success) ctx.toast(config.success);
      await (config.after ? config.after(result) : ctx.refresh());
    } catch (error) {
      if (form.isConnected) {
        report.textContent = visibleError(error);
        report.hidden = false;
      } else {
        ctx.toast(visibleError(error));
      }
    } finally {
      button.disabled = false;
      delete form.dataset.saving;
    }
  };
  return form;
}
const textValue = (data, name) => String(data.get(name) || '').trim();
function requiredText(data, name, label) {
  const value = textValue(data, name);
  if (!value) throw new Error('请输入' + label + '。');
  return value;
}
const dbTime = value => value ? value.replace('T', ' ') + (value.length === 16 ? ':00' : '') : null;
function orderedDates(start, end) {
  if (start && end && end < start) throw new Error('结束时间须等于或晚于开始时间。');
}
function activityOptions(ctx, optional) {
  return (optional ? option('', '整个活动空间') : '') + ctx.activities.map(a => option(ctx.html(a.activityId), ctx.html(a.title))).join('');
}
function groupForm(ctx) {
  return showForm(ctx, '创建活动空间',
    field('空间名称', '<input name="name" required maxlength="100" placeholder="例如：毕业旅行">', true) +
    field('活动类型', '<select name="type">' + options(groupTypes) + '</select>') +
    field('总预算', '<input type="number" name="totalBudget" min="0" max="9999999999.99" step="0.01" inputmode="decimal" placeholder="可选">') +
    field('开始日期', '<input type="date" name="startDate">') + field('结束日期', '<input type="date" name="endDate">'),
    async data => {
      const startDate = data.get('startDate') || null, endDate = data.get('endDate') || null;
      orderedDates(startDate, endDate);
      return ctx.api('/groups', {method: 'POST', body: {
        name: requiredText(data, 'name', '空间名称'), type: data.get('type'), startDate, endDate,
        totalBudget: data.get('totalBudget') === '' ? null : Number(data.get('totalBudget')), creatorId: ctx.user.userId
      }});
    }, {label: '创建空间', success: '活动空间已创建', after: g => ctx.chooseGroup(g.groupId)});
}
function authForm(ctx, register, username = '') {
  const title = register ? '注册账户' : '登录 GatherHub';
  const form = showForm(ctx, title,
    field('用户名', `<input name="username" required maxlength="50" autocomplete="username" value="${ctx.html(username)}">`, true) +
    (register ? field('邮箱', '<input type="email" name="email" required maxlength="100" autocomplete="email">', true) : '') +
    field('密码', `<input type="password" name="password" required maxlength="60" autocomplete="${register ? 'new-password' : 'current-password'}">`, true),
    async data => {
      const name = requiredText(data, 'username', '用户名');
      const password = String(data.get('password'));
      if (!password.trim()) throw new Error('请输入密码。');
      const body = {username: name, password};
      if (register) body.email = requiredText(data, 'email', '邮箱');
      return ctx.api(register ? '/auth/register' : '/auth/login', {method:'POST',body});
    }, {
      label: register ? '注册' : '登录',
      success: register ? '注册成功，请使用新账户登录' : '登录成功',
      alternate: `<button class="gp-link" type="button" data-switch>${register ? '已有账户？登录' : '注册新账户'}</button>`,
      after: result => register ? authForm(ctx, false, result.username) : ctx.setUser(result)
    });
  form.querySelector('[data-switch]').onclick = () => authForm(ctx, !register, form.elements.username.value);
  return form;
}
function inviteForm(ctx) {
  return showForm(ctx, '邀请成员', field('已注册的用户名',
    '<input name="username" required maxlength="50" placeholder="输入对方的 GatherHub 用户名" autocomplete="off">', true),
    data => ctx.api('/groups/' + ctx.group.groupId + '/members', {
      method:'POST', body:{username:requiredText(data,'username','用户名')}
    }), {label:'加入空间', success:'成员已加入空间'});
}
function activityForm(ctx) {
  return showForm(ctx, '添加行程',
    field('行程名称', '<input name="title" required maxlength="100" placeholder="例如：筑地市场午餐">', true) +
    field('类型', '<select name="type">' + options(activityTypes) + '</select>') +
    field('地点', '<input name="location" maxlength="200" placeholder="可选">') +
    field('开始时间', '<input name="startTime" type="datetime-local">') +
    field('结束时间', '<input name="endTime" type="datetime-local">'),
    data => {
      const start = data.get('startTime'), end = data.get('endTime');
      orderedDates(start, end);
      return ctx.api('/activities', {method:'POST',body:{
        groupId:ctx.group.groupId, title:requiredText(data,'title','行程名称'), type:data.get('type'),
        location:textValue(data,'location') || null, startTime:dbTime(start), endTime:dbTime(end)
      }});
    }, {label:'添加行程',success:'行程已添加'});
}
function candidateForm(ctx) {
  if (!ctx.activities.length) {
    const box = ctx.modal('提交候选方案', `<p class="gp-subtitle">请先添加行程，再为这项行程提交候选方案。</p>${button(ctx, 'new-activity','添加行程')}`);
    bindActions(box, ctx);
    return;
  }
  return showForm(ctx, '提交候选方案',
    field('关联行程', '<select required name="activityId">' + activityOptions(ctx, false) + '</select>', true) +
    field('方案名称', '<input name="title" required maxlength="100" placeholder="例如：寿司店候选餐厅">', true) +
    field('方案说明', '<textarea name="description" rows="3" maxlength="500" placeholder="可填写价格、位置或推荐理由"></textarea>', true),
    data => ctx.api('/candidates', {method:'POST',body:{
      activityId:Number(data.get('activityId')), title:requiredText(data,'title','方案名称'),
      description:textValue(data,'description') || null, submitterId:ctx.user.userId
    }}), {label:'提交方案', success:'候选方案已提交'});
}
function bookingForm(ctx) {
  return showForm(ctx, '添加预订',
    field('预订类型', '<select name="type">' + options(bookingTypes) + '</select>') +
    field('预订金额', '<input required type="number" name="totalCost" min="0" max="9999999999.99" step="0.01" inputmode="decimal" placeholder="0.00">') +
    field('服务商', '<input name="provider" maxlength="100" placeholder="酒店、餐厅或平台名称（可选）">', true) +
    field('关联行程', '<select name="activityId">' + activityOptions(ctx, true) + '</select>', true),
    data => ctx.api('/bookings', {method:'POST',body:{
      groupId:ctx.group.groupId, activityId:data.get('activityId') ? Number(data.get('activityId')) : null,
      type:data.get('type'), totalCost:Number(data.get('totalCost')), provider:textValue(data,'provider') || null
    }}), {label:'添加预订', success:'已添加待确认的预订'});
}

async function participantDialog(ctx, path, title) {
  const box = ctx.modal('参与成员', `<p class="gp-subtitle">${ctx.html(title)}</p><div class="gp-memberlist" data-people aria-live="polite">正在读取参与记录…</div>`);
  const target = box.querySelector('[data-people]');
  try {
    const rows = await ctx.api(path + '/participants');
    if (!target.isConnected) return;
    target.innerHTML = ctx.members.map(m => {
      const row = rows.find(r => sameId(r.userId, m.userId));
      return `<div class="gp-person"><span class="gp-person-name">${ctx.html(m.username)}<small data-state>${row ? ctx.html(statusLabels[row.status] || row.status) : '尚未登记'}</small></span>
        <button class="btn gp-small" type="button" data-user="${ctx.html(m.userId)}" data-next="${row?.status === 'joined' ? 'pending' : 'joined'}">
        ${row?.status === 'joined' ? '标为待确认' : '确认参加'}</button></div>`;
    }).join('') || '没有可登记的成员。';
    target.querySelectorAll('[data-user]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      const next = b.dataset.next;
      try {
        await ctx.api(path + '/participants', {method:'PUT',body:{userId:Number(b.dataset.user),status:next}});
        b.parentElement.querySelector('[data-state]').textContent = statusLabels[next];
        b.textContent = next === 'joined' ? '标为待确认' : '确认参加';
        b.dataset.next = next === 'joined' ? 'pending' : 'joined';
        await ctx.refresh();
      } catch (error) {
        ctx.toast(visibleError(error));
      } finally {
        b.disabled = false;
      }
    });
  } catch (error) {
    target.textContent = visibleError(error);
  }
}

async function voteDialog(ctx, candidate) {
  const subtitle = `<p class="gp-subtitle">${ctx.html(candidate.title)}</p>`;
  let reviews = '';
  if (ctx.extended) {
    const box = ctx.modal('方案评分', subtitle + '<div data-read aria-live="polite">正在读取评分…</div>');
    const target = box.querySelector('[data-read]');
    try {
      const votes = await ctx.api('/candidates/' + candidate.candidateId + '/votes');
      if (!target.isConnected || !target.closest('dialog')?.open) return;
      const already = votes.some(v => sameId(v.userId, ctx.user.userId));
      reviews = votes.length ? `<section class="gp-reviews"><h3>成员评分</h3>${votes.map(v => `
        <article><div><strong>${ctx.html(v.username)}</strong><span>${Number(v.voteValue)} / 5</span></div>
        ${v.comment ? '<p>' + ctx.html(v.comment) + '</p>' : ''}</article>`).join('')}</section>` : '';
      if (already || candidate.status !== 'open') {
        target.innerHTML = (already ? '<p class="gp-notice">你已为此方案评分。</p>' : '<p class="gp-notice">本方案的投票已结束。</p>') + reviews;
        return;
      }
    } catch (error) {
      target.textContent = visibleError(error);
      return;
    }
  }
  showForm(ctx, '为方案评分', subtitle +
    '<fieldset class="gp-rating"><legend>你的评分</legend>' +
    [1,2,3,4,5].map(i => `<label><input type="radio" name="voteValue" required value="${i}"><span>${i} 分</span></label>`).join('') +
    '</fieldset>' + field('评价', '<textarea name="comment" maxlength="500" rows="2" placeholder="写下理由（可选）"></textarea>', true) + reviews,
    data => ctx.api('/candidates/' + candidate.candidateId + '/vote', {method:'POST',body:{
      userId:ctx.user.userId, voteValue:Number(data.get('voteValue')), comment:textValue(data,'comment') || null
    }}), {label:'提交评分',success:'评分已提交'});
}

export function openPlanning(action, ctx) {
  if (action === 'login' || action === 'register') return authForm(ctx, action === 'register');
  if (!ctx.user) return authForm(ctx, false);
  if (action === 'new-group' || !ctx.group) return groupForm(ctx);
  const forms = {'invite':inviteForm, 'new-activity':activityForm, 'new-booking':bookingForm, 'new-candidate':candidateForm};
  return forms[action]?.(ctx);
}
