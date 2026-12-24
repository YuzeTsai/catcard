'use strict';
// Update pop-up: shown once per version to returning players, and reopenable from the footer.
// To announce a new update, change `version`, `title`, `items` and `note` below.
const UPDATE={
  version:'5.0',
  date:'2026-12-24',
  title:'摸得到的貓，看得懂的對戰',
  items:[
    '首頁換成一扇窗，夥伴小貓就在窗邊。摸摸牠，默契會慢慢增加；窗外的光和天氣跟著台灣的時間與季節變化。',
    '拆卡包要自己動手撕。卡片會跟著手指傾斜，光澤也會跟著跑，而且終於有聲音了。',
    '全新對戰擂台：對手出手前會先露出動作，你可以防守、換貓，或集滿默契放「全家福大招」。',
    '家裡的大魔王來了：吸塵器、洗澡水怪、指甲剪伯爵，三隻貓一起上。',
    '「我的鎮店三寶」：打開任何一張卡，按「放上首頁」，擺出你最愛的三張。',
    '存檔更安全：斷線、多個分頁、換帳號都不會再弄丟進度。'],
  note:'謝謝你打開喵宇宙！\n這個小遊戲是用我們家貓咪的日常照片做的，一開始只有 40 張卡，現在已經長到 119 張了。\n這次最想讓你做的事很簡單：打開首頁，摸摸牠。\n願你每天都有一點小小的、毛茸茸的開心。'};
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
