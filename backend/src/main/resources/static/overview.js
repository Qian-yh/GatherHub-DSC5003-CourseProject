const activityLook = {
  transport:['plane','blue'], accommodation:['bed','sand'], meal:['meal','rose'], tour:['hiking','mint']
};
const statusLabel = {planned:'计划中',confirmed:'已确认',done:'已完成',cancelled:'已取消'};
function section(ctx,title,page,action='查看全部'){
  return '<div class="card-head"><h3>'+title+'</h3><button class="text-link" data-page="'+page+'">'+action+ctx.icon('arrow',14)+'</button></div>';
}
function stat(ctx,page,label,count,symbol,color){
  return '<button class="stat" data-page="'+page+'"><span class="tile-icon '+color+'">'+ctx.icon(symbol,20)+'</span><span class="stat-text"><small>'+label+'</small><strong>'+count+'</strong></span>'+ctx.icon('right',13)+'</button>';
}
function monthDay(value){
  const d=String(value||'').slice(0,10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d)?[Number(d.slice(5,7))+'月',d.slice(8,10)]:['待定','—'];
}
export function renderOverview(ctx,host,showExpense){
  const {html,icon,money,dashboard:d}=ctx;
  const ordered=[...ctx.activities].sort((a,b)=>String(a.startTime||'9999').localeCompare(String(b.startTime||'9999')));
  const timeline=ordered.slice(0,4).map(a=>{
    const [month,day]=monthDay(a.startTime),[symbol,color]=activityLook[a.type]||['calendar','blue'];
    const clock=String(a.startTime||'').slice(11,16);
    const label=statusLabel[a.status]||a.status||'待定';
    return '<li><div class="day-block"><small>'+month+'</small><b>'+day+'</b></div><span class="tile-icon '+color+'">'+icon(symbol,18)+'</span><div class="stop"><strong>'+html(a.title)+'</strong><small>'+html([clock,a.location].filter(Boolean).join(' · ')||'地点待定')+'</small></div><span class="status-tag '+(a.status==='confirmed'?'yes':'')+'">'+html(label)+'</span></li>';
  }).join('');
  const paid=Number(d.paid)||0,total=Number(d.totalBudget)||0;
  const percent=total>0?Math.round(1000*paid/total)/10:null;
  const pct=percent===null?0:Math.min(100,Math.max(0,percent));
  const remaining=d.remaining??(total-paid);
  host.innerHTML='<div class="overview-head"><h2>空间概览</h2><button class="btn primary" data-act="expense">'+icon('plus',17)+'记一笔费用</button></div>'+
    '<div class="stats">'+stat(ctx,'timeline','行程安排',ctx.activities.length,'calendar','blue')+stat(ctx,'bookings','预订记录',ctx.bookings.length,'ticket','sand')+stat(ctx,'expenses','共同费用',ctx.expenses.length,'receipt','rose')+stat(ctx,'members','空间成员',ctx.members.length,'users','mint')+'</div>'+
    '<div class="overview-grid"><section class="panel schedule-card">'+section(ctx,'行程速览','timeline','完整行程')+
    (timeline?'<ul class="mini-timeline">'+timeline+'</ul>':'<div class="empty">还没有行程。<button class="text-link" data-act="new-activity">添加行程</button></div>')+'</section>'+
    '<section class="budget-card">'+section(ctx,'预算概览','budget','预算明细')+'<div class="budget-body"><small>已支付金额</small><strong class="display-num">'+money(paid)+'</strong><div class="meter-caption"><span>预算使用率</span><b>'+(percent===null?'—':percent+'%')+'</b></div><div class="meter" aria-hidden="true"><i style="width:'+pct+'%"></i></div><div class="budget-pair"><div><small>总预算</small><b>'+money(total)+'</b></div><div><small>'+(remaining<0?'已超支':'剩余预算')+'</small><b>'+money(Math.abs(remaining))+'</b></div></div></div></section></div>'+
    '<section class="panel latest">'+section(ctx,'最近费用','expenses','全部费用')+
    (ctx.expenses.length?'<div class="recent-list">'+[...ctx.expenses].sort((a,b)=>String(b.expenseDate).localeCompare(String(a.expenseDate))||b.expenseId-a.expenseId).slice(0,3).map(e=>'<button class="recent" data-exp="'+Number(e.expenseId)+'"><span class="tile-icon rose">'+icon('receipt')+'</span><div><strong>'+html(e.description)+'</strong><small>'+html(e.expenseDate?.slice(0,10))+' · '+Number(e.splitCount||0)+' 人分摊</small></div><b>'+money(e.amount)+'</b>'+icon('right',14)+'</button>').join('')+'</div>':'<div class="empty">尚未记录共同费用。</div>')+'</section>';
  host.querySelectorAll('[data-exp]').forEach(b=>b.onclick=()=>showExpense(ctx.expenses.find(e=>Number(e.expenseId)===Number(b.dataset.exp))));
}
