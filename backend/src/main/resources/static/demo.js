import {seed} from './seed.js';
import {financeRoutes} from './demo-finance.js';

const storageKey = 'gatherhub.demo.database.v1';
const rows = (table, key, value) => table.filter(row => row[key] === value);
const nextId = (table, key) => table.reduce((max, row) => Math.max(max, row[key]), 0) + 1;
const bytesToHex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');

function requiredText(value, maxLength, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new Error('请填写有效的' + label + '（最多 ' + maxLength + ' 个字符）。');
  }
  return value.trim();
}
function validateInterval(start, end) {
  if (start && end && String(start).replace('T', ' ') > String(end).replace('T', ' ')) {
    throw new Error('结束时间应晚于或等于开始时间。');
  }
}
function nonnegative(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 9999999999.99 || Math.abs(n - Math.round(n*100)/100) > 1e-7) {
    throw new Error('金额必须大于或等于零，最多两位小数。');
  }
  return n;
}
async function passwordCheck(password, salt) {
  if (!crypto.subtle) throw new Error('演示账号注册和密码验证需要使用 localhost 或 HTTPS。');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const output = await crypto.subtle.deriveBits({name: 'PBKDF2', salt: new TextEncoder().encode(salt),
    iterations: 150000, hash: 'SHA-256'}, key, 256);
  return bytesToHex(new Uint8Array(output));
}
function profile({userId, username, email}) {
  return {userId, username, email};
}
function readDb() {
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) : structuredClone(seed);
}

function buildRoutes(db, path, body) {
  const ids = path.split('/').filter(part => /^\d+$/.test(part)).map(Number);
  const [id, auxId] = ids;
  const item = (table, key, value) => {
    const found = db[table].find(row => row[key] === value);
    if (!found) throw new Error('该记录不存在，请刷新后重试。');
    return found;
  };
  const group = id => item('groups', 'groupId', id);
  const user = id => item('users', 'userId', id);
  const activity = id => item('activities', 'activityId', id);
  const named = row => ({...row, username: user(row.userId).username});
  const member = (groupId,userId) => {
    if (!db.members.some(m => m.groupId === groupId && m.userId === userId)) throw new Error('请选择当前群组的成员。');
  };
  const activityInGroup = (groupId,activityId) => {
    if (activityId != null && activity(activityId).groupId !== groupId) throw new Error('该活动不属于当前群组。');
  };
  const now = new Date().toLocaleString('sv-SE');
  const participants = (table, key) => rows(db[table], key, id).map(named);
  function setParticipant(table,key,groupId) {
    const {userId,status} = body;
    member(groupId,userId);
    if (!['pending','joined'].includes(status)) throw new Error('参与状态无效。');
    let row = db[table].find(r => r[key] === id && r.userId === userId);
    if (!row) {
      row = {[key]: id, userId};
      db[table].push(row);
    }
    row.status = status;
    return named(row);
  }

  return {
    ...financeRoutes(db, {body, id, auxId, item, group, member, activityInGroup, now}),
    'GET /test/ping': () => 'GatherHub 本地演示',
    'GET /extensions/capabilities': () => ({participants: true, finance: true}),
    'POST /auth/register': async () => {
      const username = requiredText(body.username,50,'用户名');
      const email = requiredText(body.email,100,'邮箱');
      if (!body.password?.trim()) throw new Error('请输入密码。');
      if (db.users.some(row => row.username.toLowerCase() === username.toLowerCase())) throw new Error('用户名已存在。');
      if (db.users.some(row => row.email.toLowerCase() === email.toLowerCase())) throw new Error('邮箱已被注册。');
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const check = await passwordCheck(body.password, salt);
      const record = {userId: nextId(db.users,'userId'), username, email, salt, check, createdAt: now};
      db.users.push(record);
      return profile(record);
    },
    'POST /auth/login': async () => {
      const record = db.users.find(row => row.username.toLowerCase() === String(body.username).trim().toLowerCase());
      if (!record || !(record.salt ? record.check === await passwordCheck(body.password,record.salt) :
          body.password === 'gatherhub-demo')) throw new Error('账号或密码错误。');
      return {...profile(record), token: 'demo-' + record.userId};
    },
    'GET /groups/user/#': () => db.groups.filter(g => db.members.some(m => m.groupId === g.groupId && m.userId === id)),
    'GET /groups/#/members': () => rows(db.members,'groupId',id).map(row => ({...row, ...profile(user(row.userId))})),
    'POST /groups': () => {
      const {creatorId, startDate, endDate} = body;
      user(creatorId);
      const name = requiredText(body.name,100,'群组名');
      const type = requiredText(body.type,30,'群组类型');
      validateInterval(startDate,endDate);
      const groupId = nextId(db.groups,'groupId');
      const record = {groupId,name,type,startDate: startDate || null,endDate: endDate || null,creatorId,
        totalBudget: body.totalBudget == null ? null : nonnegative(body.totalBudget)};
      db.groups.push(record);
      db.members.push({groupId, userId: creatorId, role: 'admin', joinedAt: now});
      return record;
    },
    'POST /groups/#/members': () => {
      group(id);
      const record = body.username ? db.users.find(r => r.username.toLowerCase() === body.username.trim().toLowerCase()) : user(Number(body.userId));
      if (!record) throw new Error('找不到该用户名。');
      if (db.members.some(row => row.groupId === id && row.userId === record.userId)) throw new Error('该用户已经是群组成员。');
      db.members.push({groupId: id,userId: record.userId,role: 'member',joinedAt: now});
      return '成功添加成员';
    },
    'GET /groups/#/activities': () => rows(db.activities,'groupId',id).map(row => ({...row,
      joinedCount: db.activityParticipants.filter(p => p.activityId === row.activityId && p.status === 'joined').length
    })).sort((a,b) => (a.startTime || '').replace('T',' ').localeCompare((b.startTime || '').replace('T',' '))),
    'POST /activities': () => {
      const {groupId,startTime,endTime} = body;
      group(groupId);
      validateInterval(startTime,endTime);
      const record = {groupId,activityId: nextId(db.activities,'activityId'),title: requiredText(body.title,100,'活动名称'),
        type: requiredText(body.type,30,'活动类型'),startTime: startTime || null,endTime: endTime || null,
        location: body.location || null,status: 'planned'};
      db.activities.push(record);
      return record;
    },
    'GET /activities/#/participants': () => participants('activityParticipants','activityId'),
    'PUT /activities/#/participants': () => setParticipant('activityParticipants','activityId',activity(id).groupId),
    'GET /activities/#/candidates': () => rows(db.candidates,'activityId',id).map(row => {
      const votes = rows(db.votes,'candidateId',row.candidateId);
      const avgScore = votes.length ? votes.reduce((total,v) => total + v.voteValue,0) / votes.length : 0;
      return {...row,voteCount: votes.length,avgScore};
    }).sort((a,b) => b.avgScore - a.avgScore || a.candidateId - b.candidateId),
    'POST /candidates': () => {
      const {activityId,submitterId} = body;
      member(activity(activityId).groupId,submitterId);
      const record = {candidateId: nextId(db.candidates,'candidateId'),activityId,submitterId,
        title: requiredText(body.title,100,'候选名称'),description: body.description || null,status: 'open'};
      db.candidates.push(record);
      return record;
    },
    'GET /candidates/#/votes': () => rows(db.votes,'candidateId',id).map(named).sort((a,b) => b.createdAt.localeCompare(a.createdAt)),
    'POST /candidates/#/vote': () => {
      const candidate = item('candidates','candidateId',id);
      const {userId,comment} = body, voteValue = Number(body.voteValue);
      member(activity(candidate.activityId).groupId,userId);
      if (!Number.isInteger(voteValue) || voteValue < 1 || voteValue > 5) throw new Error('请选择 1 到 5 分。');
      if (db.votes.some(v => v.userId === userId && v.candidateId === id)) throw new Error('你已经为这个候选方案投过票。');
      db.votes.push({voteId: nextId(db.votes,'voteId'),candidateId: id,userId,voteValue,comment: comment || null,createdAt: now});
      return '投票成功';
    },
    'GET /groups/#/bookings': () => rows(db.bookings,'groupId',id),
    'POST /bookings': () => {
      const {groupId,activityId,provider} = body;
      group(groupId);
      activityInGroup(groupId,activityId);
      const record = {bookingId: nextId(db.bookings,'bookingId'),groupId,activityId: activityId || null,
        type: requiredText(body.type,30,'预订类型'),provider: provider || null,totalCost: nonnegative(body.totalCost),status: 'pending'};
      db.bookings.push(record);
      return record;
    },
    'PUT /bookings/#/status': () => {
      if (!['pending','confirmed','cancelled'].includes(body.status)) throw new Error('预订状态无效。');
      item('bookings','bookingId',id).status = body.status;
      return '预订状态已更新';
    },
    'GET /bookings/#/participants': () => participants('bookingParticipants','bookingId'),
    'PUT /bookings/#/participants': () => setParticipant('bookingParticipants','bookingId',item('bookings','bookingId',id).groupId)
  };
}

export async function demoRequest(method, path, body = {}) {
  const routeKey = method + ' ' + path.replace(/\/\d+(?=\/|$)/g, '/#');
  const write = method !== 'GET' && path !== '/auth/login';
  const execute = async () => {
    const db = readDb();
    const handler = buildRoutes(db,path,body)[routeKey];
    if (!handler) throw new Error('未找到该演示接口。');
    const result = await handler();
    if (write) localStorage.setItem(storageKey,JSON.stringify(db));
    return result;
  };
  if (write && navigator.locks) return navigator.locks.request(storageKey,execute);
  return execute();
}
