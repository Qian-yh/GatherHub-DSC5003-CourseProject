import {api, getMode, setMode, getBase, setBase, clearAuth} from './api.js';
import {html,icon,money,avatar,modal,closeModal,toast} from './ui.js';
import {renderPlanning,openPlanning} from './planning.js';
import {renderFinance,openExpense,openExpenseDetails} from './finance.js';
import {renderOverview} from './overview.js';

const pages = [
  ['overview','概览','grid'],['timeline','行程','calendar'],['votes','方案投票','vote'],['bookings','预订','ticket'],
  ['expenses','费用','receipt'],['budget','预算','chart'],['settlements','结算','transfer'],['members','成员','users']
];
const types={travel:'旅行',party:'聚会',team:'团建',camping:'露营',shopping:'共同采购',other:'活动'};
const main=document.querySelector('#main');
const key=()=>getMode()==='demo'?'gatherhub.session.demo':'gatherhub.session.'+getBase();
const groupKey=()=>key()+'.group.'+user?.userId;
const currentPage=()=>pages.find(([id])=>id===location.hash.slice(1))?.[0]||'overview';
let user=readUser(), state=null, generation=0;
function readUser(){
  const saved=sessionStorage.getItem(key());
  if(saved!==null){
    try{return JSON.parse(saved);}catch{return null;}
  }
  return getMode()==='demo'?{userId:1,username:'alice',email:'alice@example.com'}:null;
}
async function setUser(value){
  user=value?{userId:value.userId,username:value.username,email:value.email}:null;
  sessionStorage.setItem(key(),JSON.stringify(user));
  if(!user) clearAuth();
  closeModal();
  go('overview',false);
  await refresh();
}
function go(page,redraw=true){
  if(!pages.some(([id])=>id===page)) return;
  if(currentPage()!==page) history.pushState(null,'','#'+page);
  if(redraw){render();document.querySelector('.tabs [aria-current="page"]')?.scrollIntoView({block:'nearest',inline:'nearest'});}
}
async function chooseGroup(id){
  sessionStorage.setItem(groupKey(),String(id));
  go('overview',false);
  closeModal();
  return refresh();
}
function context(){return {user,group:null,groups:[],members:[],activities:[],bookings:[],expenses:[],dashboard:{},...state,mode:getMode(),api,html,icon,money,modal,closeModal,toast,setUser,go,chooseGroup,refresh};}
function account(){
  const demo=getMode()==='demo';
  document.querySelector('#account').innerHTML='<button class="mode" data-act="settings"><i class="'+(demo?'':'live')+'"></i>'+(demo?'本地演示':'后端模式')+icon('settings',14)+'</button><span class="acct-divider"></span>'+
    (user?'<button class="profile" data-act="profile">'+avatar(user.username)+'<span>'+html(user.username)+'</span>'+icon('down',13)+'</button>':'<button class="btn small" data-act="login">登录</button>');
}
async function refresh(){
  const seq=++generation;
  state=null;
  account();
  main.setAttribute('aria-busy','true');
  if(!user){render();main.removeAttribute('aria-busy');return;}
  main.innerHTML='<section class="empty" role="status">正在读取活动空间…</section>';
  try{
    const [groups,extended]=await Promise.all([api('/groups/user/'+user.userId),
      getMode()==='demo'?true:api('/extensions/capabilities').then(x=>Boolean(x?.participants && x?.finance)).catch(()=>false)]);
    if(seq!==generation)return;
    const group=groups.find(g=>String(g.groupId)===sessionStorage.getItem(groupKey()))||groups[0]||null;
    const next={groups,group,extended};
    if(group){
      const prefix='/groups/'+group.groupId;
      const [members,activities,bookings,expenses,dashboard]=await Promise.all([
        api(prefix+'/members'),api(prefix+'/activities'),api(prefix+'/bookings'),api('/expenses/group/'+group.groupId),api(prefix+'/dashboard')]);
      Object.assign(next,{members,activities,bookings,expenses,dashboard:dashboard||{}});
    }
    if(seq!==generation)return;
    state=next;
    render();
  }catch(e){
    if(seq!==generation)return;
    main.innerHTML='<section class="welcome"><h1>暂时无法加载空间</h1><p>'+html(e.message)+'</p><div class="actions"><button class="btn primary" data-act="retry">重新加载</button><button class="btn" data-act="settings">连接设置</button></div></section>';
  }finally{if(seq===generation)main.removeAttribute('aria-busy');}
}
function dateText(start,end){
  function date(v){if(!v)return '';const parts=String(v).slice(0,10).split('-');return parts.length===3?parts[0]+'年'+Number(parts[1])+'月'+Number(parts[2])+'日':String(v);}
  if(!start)return end?'截至 '+date(end):'日期待定';
  if(!end||end===start)return date(start);
  const tail=start.slice(0,4)===end.slice(0,4)?Number(end.slice(5,7))+'月'+Number(end.slice(8,10))+'日':date(end);
  return date(start)+' — '+tail;
}
function hero(ctx,page){
  const g=ctx.group, name=html(g.name);
  const isTokyo=g.name==='Tokyo Trip';
  const members=ctx.members;
  return '<section class="trip '+(isTokyo?'tokyo':'general')+'" aria-label="当前活动空间"><div class="trip-info"><div class="trip-type">'+icon('bag',15)+html(types[g.type]||g.type||'活动')+'空间</div><h1 title="'+name+'">'+name+'</h1><div class="trip-dates">'+icon('calendar',16)+html(dateText(g.startDate,g.endDate))+'</div><button class="crew" data-act="members"><span class="avatars">'+members.slice(0,4).map((m,i)=>avatar(m.username,i)).join('')+'</span>'+members.length+' 位成员'+icon('right',12)+'</button></div><div class="trip-art" aria-hidden="true"></div></section>'+
    '<nav class="tabs" aria-label="空间导航">'+pages.map(([id,label,symbol])=>'<button data-page="'+id+'"'+(id===page?' aria-current="page"':'')+'>'+icon(symbol,17)+label+'</button>').join('')+'</nav>';
}
function render(){
  const ctx=context(),page=currentPage();
  document.title=(ctx.group?ctx.group.name+' · ':'')+pages.find(x=>x[0]===page)[1]+' | GatherHub';
  if(!user||!ctx.group){
    if(user&&!state)return;
    const auth=!user;
    main.innerHTML='<section class="welcome"><div class="welcome-art"></div><div class="welcome-info"><span class="trip-type">'+icon('layers',16)+'GatherHub 活动空间</span><h1>'+(auth?'登录活动空间':'创建你的第一个空间')+'</h1><p>'+(auth?'与成员一起安排行程、为方案投票，记录共同支出。':'设定活动日期与预算，再邀请成员一起规划。')+'</p><div class="actions">'+(auth?'<button class="btn primary" data-act="login">登录</button><button class="btn" data-act="register">注册账号</button>':'<button class="btn primary" data-act="new-group">'+icon('plus')+'创建空间</button>')+'</div></div></section>';
    return;
  }
  main.innerHTML=hero(ctx,page)+'<div id="content" tabindex="-1"></div>';
  const host=document.querySelector('#content');
  let promise;
  if(page==='overview')promise=renderOverview(ctx,host,expense=>openExpenseDetails(ctx,expense));
  else if(['expenses','budget','settlements'].includes(page))promise=renderFinance(page,ctx,host);
  else promise=renderPlanning(page,ctx,host);
  Promise.resolve(promise).catch(e=>{if(host.isConnected)host.innerHTML='<div class="empty" role="alert">'+html(e.message)+' <button class="btn" data-act="retry">重试</button></div>';});
}
function showSpaces(){
  if(!user){openPlanning('login',context());return;}
  const ctx=context();
  const mount=modal('我的空间','<div class="space-list">'+ctx.groups.map(g=>'<button class="space-option" data-group="'+Number(g.groupId)+'"><span class="space-icon">'+icon('bag',22)+'</span><span><b>'+html(g.name)+'</b><small>'+html(dateText(g.startDate,g.endDate))+'</small></span>'+icon(g.groupId===ctx.group?.groupId?'check':'right')+'</button>').join('')+'</div><button class="btn primary wide" data-act="new-group">'+icon('plus')+'创建空间</button>');
  mount.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>chooseGroup(b.dataset.group));
}
function showSettings(){
  const live=getMode()==='live';
  const m=modal('数据连接','<form id="connection" class="stack"><label class="field">数据模式<select name="mode"><option value="demo">本地演示</option><option value="live">连接项目后端</option></select></label><p class="muted" data-hint></p><label class="field" data-address>API 地址<input name="address" type="url" value="'+html(getBase())+'" autocomplete="off"></label><p class="error" role="alert"></p><button class="btn primary" type="submit">应用设置</button></form>');
  const f=m.querySelector('form');
  f.elements.mode.value=live?'live':'demo';
  function update(){
    const enabled=f.elements.mode.value==='live';
    f.querySelector('[data-address]').hidden=!enabled;
    f.elements.address.disabled=!enabled;
    f.querySelector('[data-hint]').textContent=enabled?'使用项目后端账号登录，操作将保存到该服务的数据库。':'演示数据保存在当前浏览器。初始成员可用数据库样例中的用户名和演示密码 gatherhub-demo 登录。';
  }
  f.elements.mode.onchange=update;update();
  f.onsubmit=async e=>{
    e.preventDefault();
    try{
      if(f.elements.mode.value==='live')setBase(f.elements.address.value);
      setMode(f.elements.mode.value);user=readUser();closeModal();go('overview',false);await refresh();
    }catch(error){f.querySelector('.error').textContent=error.message;}
  };
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act],button[data-page]');
  if(!b)return;
  if(b.dataset.page){go(b.dataset.page);return;}
  const ctx=context(),act=b.dataset.act;
  if(act==='settings'){showSettings();return;}
  if(act==='spaces'){showSpaces();return;}
  if(act==='profile'){
    modal('当前账号','<div class="account-summary">'+avatar(user.username)+'<div><strong>'+html(user.username)+'</strong><p class="muted">'+html(user.email)+'</p></div></div><button class="btn wide" data-act="logout">退出登录</button>');return;
  }
  if(act==='logout'){setUser(null);return;}
  if(act==='retry'){refresh();return;}
  if(act==='home'){go('overview');return;}
  if(act==='members'){go('members');return;}
  if(act==='expense'){openExpense(ctx);return;}
  openPlanning(act,ctx);
});
window.addEventListener('popstate',render);
refresh();
