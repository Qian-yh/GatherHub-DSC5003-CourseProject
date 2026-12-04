export const html = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  vote:'<path d="m7 9 6-6 5 5-6 6zM5 13l-2 5v3h18v-3l-2-5M3 17h18"/>',
  ticket:'<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 8v2m0 3v2"/>',
  receipt:'<path d="M5 3l2 1.5L9 3l3 1.5L15 3l2 1.5L19 3v18l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h5"/>',
  wallet:'<path d="M4 8V6l13-3v5"/><rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M21 12h-5v4h5"/>',
  chart:'<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 2.5A9 9 0 0 1 21.5 9H15z"/>',
  transfer:'<path d="M3 8h17m-5-5 5 5-5 5M21 16H4m5 5-5-5 5-5"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m0-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5"/>',
  bag:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M7 8v12M17 8v12"/>',
  plane:'<path d="m21 3-6 18-3-8-9-4 18-6zM12 13l5-6"/>',
  pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>', right:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',
  userplus:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0m3-13v7m-3.5-3.5h7"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  check:'<path d="m4 12 5 5L20 6"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  meal:'<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18m10-18c-4 3-4 9 0 10h2m0-10v18"/>',
  bed:'<path d="M3 5v15m18 0v-8H3m0 5h18M7 12V8h10a4 4 0 0 1 4 4"/>',
  hiking:'<path d="m2 19 8-14 5 8 2-4 5 10zM7 10l3 2 3-2"/>',
  settings:'<path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  star:'<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4L2.8 9.7l6.4-.9z"/>',
  flag:'<path d="M5 21V4c5-4 9 4 15 0v10c-6 3-10-4-15 0"/>',
  book:'<path d="M5 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 2-3zM6 17h13M7 8h8"/>'
};
export function icon(name,size=18){
  return '<svg aria-hidden="true" class="ico" width="'+Number(size)+'" height="'+Number(size)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(lines[name]||lines.layers)+'</svg>';
}
const number = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
export const money = n => number.format(Number(n)||0);
export function avatar(name,index=0){
  return '<span aria-hidden="true" class="avatar av'+(index%6)+'">'+html(String(name||'?').slice(0,1).toUpperCase())+'</span>';
}
export function modal(title,body){
  const dialog=document.querySelector('#dialog');
  document.querySelector('#dialog-title').textContent=title;
  const mount=document.createElement('div');
  mount.innerHTML=body;
  document.querySelector('#dialog-body').replaceChildren(mount);
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  return mount;
}
export function closeModal(){document.querySelector('#dialog').close();}
export function toast(message){
  const note=document.createElement('div');
  note.textContent=message;
  document.querySelector('#notices').append(note);
  setTimeout(()=>note.remove(),4200);
}
document.querySelector('#dialog-close').onclick=closeModal;
document.querySelector('#dialog').addEventListener('click',event=>{
  const box=event.currentTarget.getBoundingClientRect();
  if(event.target===event.currentTarget && (event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)) closeModal();
});

