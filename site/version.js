'use strict';
// Update pop-up: shown once per version to returning players, and reopenable from the footer.
// To announce a new update, change `version`, `title`, `items` and `note` below.
const UPDATE={
  version:'6.0',
  date:'2026-12-24',
  title:'牠們從卡片裡跳出來了',
  items:[
    '對戰變成真正的 3D：月光客廳、地板倒影、電影運鏡，你的貓會從卡片裡跳出來打。',
    '抓時機：圈圈縮到白線時點一下，攻擊更痛；被打時點準，可以閃掉一半。不想玩可以切成「自動」。',
    '三種屬性、三種打法：⚡皮 高速連抓，💤懶 從天而降，💗萌 肉球連蓋。',
    '全家福大招會真的拍下一張合照，然後砸過去。',
    '7 張新卡 VOL.05，還有第一隻布偶貓。打開任何一張卡，貓會跑出卡框。',
    '首頁有一扇窗，夥伴小貓就在窗邊，可以摸摸牠。'],
  note:'謝謝你打開喵宇宙！\n這個小遊戲是用我們家貓咪的日常照片做的，一開始只有 40 張卡，現在已經長到 126 張了。\n這次最想讓你看的是：牠們終於從照片裡跳出來了。\n願你每天都有一點小小的、毛茸茸的開心。'};
const SEEN_KEY='meowverse-seen-version';
const UPDATE_LOG='https://github.com/YuzeTsai/catcard/blob/main/README.md#版本更新紀錄';

function showUpdate(){
  $('#update-ver').textContent=`VERSION ${UPDATE.version} · ${UPDATE.date}`;
  $('#update-heading').textContent=UPDATE.title;
  $('#update-list').replaceChildren(...UPDATE.items.map(t=>Object.assign(document.createElement('li'),{textContent:t})));
  $('#update-note').textContent=UPDATE.note;
  $('#update-log').href=UPDATE_LOG;
  if(!$('#update-dialog').open)$('#update-dialog').showModal();
  $('#update-dialog').scrollTop=0;
}
function markSeen(){try{localStorage.setItem(SEEN_KEY,UPDATE.version);}catch{}}
$('#show-update').textContent=`v${UPDATE.version} 更新說明`;
$('#show-update').addEventListener('click',showUpdate);
$('#update-ok').addEventListener('click',()=>$('#update-dialog').close());
$('#close-update').addEventListener('click',()=>$('#update-dialog').close());
$('#update-dialog').addEventListener('close',markSeen);
(function(){
  let seen=null,hasSave=false;
  try{seen=localStorage.getItem(SEEN_KEY);hasSave=!!localStorage.getItem(KEY);}catch{return;}
  if(seen===UPDATE.version)return;
  if(!seen&&!hasSave){markSeen();return;}// brand-new player: nothing "updated" for them yet
  if(new URLSearchParams(location.search).has('team'))return;// opened from a friend's battle invite
  const go=()=>setTimeout(()=>{if(window.giftShowing)document.addEventListener('giftclosed',showUpdate,{once:true});else showUpdate();},500);
  if(cards.length)go();else document.addEventListener('cards-ready',go,{once:true});
})();
