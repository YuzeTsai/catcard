'use strict';
const $=s=>document.querySelector(s);
const KEY='meowverse-collection-v1';
let cards=[],state={owned:{},packs:0,tickets:0,best:0,wins:0,team:[],pets:{},pet:'',hero:{ids:[],t:0},boss:{},streak:{last:'',n:0},badges:[],daily:{date:'',tasks:[],games:0}},rarityFilter='all',activePack=[],revealSet=new Set(),newInPack=new Set(),toastTimer;
const STARTER=3;
let storageOK=true,lastRaw=null;
function clean(s){if(!s||!s.owned||typeof s.owned!=='object'||Array.isArray(s.owned))return null;const n=v=>Number.isSafeInteger(v)&&v>=0?v:0;const pets=Object.fromEntries(Object.entries(s.pets&&typeof s.pets==='object'?s.pets:{}).filter(([k,v])=>/^[a-z]{2,12}$/.test(k)&&v&&typeof v.n==='string').map(([k,v])=>[k,{n:Array.from(v.n.replace(/[\u0000-\u001f<>]/g,'')).slice(0,8).join('')||'小貓',...(n(v.b)?{b:n(v.b)}:{}),...(typeof v.d==='string'?{d:v.d.slice(0,10)}:{})}]));const h=s.hero&&typeof s.hero==='object'?s.hero:{};return{hero:{ids:Array.isArray(h.ids)?[...new Set(h.ids.filter(Number.isSafeInteger))].slice(0,3):[],t:n(h.t)},boss:Object.fromEntries(Object.entries(s.boss&&typeof s.boss==='object'?s.boss:{}).filter(([k,v])=>/^[a-z]{2,12}$/.test(k)&&n(v))),pets,pet:typeof s.pet==='string'&&pets[s.pet]?s.pet:'',packs:n(s.packs),tickets:n(s.tickets),best:n(s.best),wins:n(s.wins),team:Array.isArray(s.team)?s.team.filter(Number.isSafeInteger).slice(0,3):[],daily:s.daily&&typeof s.daily==='object'?s.daily:{date:'',tasks:[],games:0},streak:{last:typeof(s.streak||{}).last==='string'?s.streak.last:'',n:n((s.streak||{}).n)},badges:Array.isArray(s.badges)?s.badges.filter(b=>typeof b==='string'):[],owned:Object.fromEntries(Object.entries(s.owned).filter(([k,v])=>/^\d+$/.test(k)&&Number.isSafeInteger(v)&&v>0))};}
try{lastRaw=localStorage.getItem(KEY);state=clean(JSON.parse(lastRaw||'null'))||state;}catch{storageOK=false;}
if(storageOK&&!lastRaw)state.tickets=STARTER;// brand-new player: enough to open packs straight away
function save(){persist();if(window.cloudSave)cloudSave();}
// Another tab may have saved since we last looked: adopt its progress instead of overwriting it with ours.
function refreshState(){if(!storageOK)return;try{const raw=localStorage.getItem(KEY);if(!raw||raw===lastRaw)return;const s=clean(JSON.parse(raw));if(!s)return;lastRaw=raw;state=s;}catch{return;}if(cards.length){renderStats();renderCollection();}}
function persist(){try{const raw=JSON.stringify(state);localStorage.setItem(KEY,raw);lastRaw=raw;}catch{storageOK=false;$('#save-note').textContent='此瀏覽器無法儲存，關閉後收藏可能遺失';toast('儲存空間無法使用，收藏僅保留在本次畫面');}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');}
function toast(message){clearTimeout(toastTimer);const host=window.FX?FX.topLayer():document.body;if(window.FX&&$('#toast').parentNode!==host)host.append($('#toast'));$('#toast').textContent=message;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
const thumb=card=>card.image.replace('assets/','assets/thumb/');
function cardMarkup(card,interactive=false,full=!interactive){const vol='VOL.0'+(card.series||1);return `<${interactive?'button':'div'} class="card" data-rarity="${card.rarity}" ${interactive?`type="button" data-card="${card.id}" aria-label="查看${card.name} ${card.rarity}卡牌"`:''}><div class="card-photo"><img src="${full?card.image:thumb(card)}" alt="${card.name}" ${full?'':'loading="lazy"'} draggable="false"></div><div class="card-top"><span class="card-series">MEOWVERSE · ${vol}</span><span class="rarity">${card.rarity}</span></div><span class="card-star">${card.rarity==='SEC'?'✺':card.rarity==='SSR'?'✦':card.rarity==='SR'?'✧':''}</span><div class="card-bottom"><span class="card-name">${card.name}</span><div class="card-meta"><span>日常即傳說</span><span>NO. ${String(card.id).padStart(3,'0')} · ${card.rarity==='SEC'?'SECRET':vol}</span></div></div></${interactive?'button':'div'}>`;}
function renderStats(){const owned=cards.filter(c=>state.owned[c.id]),normal=owned.filter(c=>c.rarity!=='SEC'),secret=owned.filter(c=>c.rarity==='SEC'),total=cards.filter(c=>c.rarity!=='SEC').length;$('#owned-count').textContent=normal.length;$('#normal-total').textContent=` / ${total}`;$('#normal-intro').textContent=`${total} 張日常卡 ＋ 等你發現的隱藏卡。`;$('#nav-count').textContent=owned.length;$('#progress-bar').style.width=`${normal.length/total*100}%`;$('#pack-count').textContent=String(state.packs).padStart(2,'0');$('#ssr-count').textContent=String(owned.filter(c=>c.rarity==='SSR').length).padStart(2,'0');$('#collection-summary').textContent=`已收藏 ${normal.length} / ${total} 款日常卡${secret.length?` ＋ ${secret.length} 款祕密閃卡`:''}・共 ${Object.values(state.owned).reduce((a,b)=>a+b,0)} 張貓卡`;$('#secret-filter').hidden=!secret.length;$('#progress-copy').textContent=normal.length===total?'日常圖鑑集滿了！還有未知的驚喜嗎？':normal.length?`還有 ${total-normal.length} 個日常瞬間等你遇見。`:'第一包，就是故事的開始。';renderMissions();checkBadges();renderBadges();renderDupes();if(typeof renderBattleView==='function'&&!$('#battle-view').hidden)renderBattleView();if(typeof renderPet==='function')renderPet();if(!storageOK)$('#save-note').textContent='此瀏覽器無法儲存，關閉後收藏可能遺失';}
function showTab(tab){$('#draw-view').hidden=tab!=='draw';$('#collection-view').hidden=tab!=='collection';$('#battle-view').hidden=tab!=='battle';$('#story-view').hidden=tab!=='story';document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='collection')renderCollection();if(tab==='battle')renderBattleView();if(tab==='story')renderStory();window.scrollTo({top:0,behavior:'smooth'});}
function renderCollection(){const visible=cards.filter(c=>state.owned[c.id]&&(rarityFilter==='all'||c.rarity===rarityFilter));$('#collection-grid').innerHTML=visible.map(c=>`<div class="grid-item">${cardMarkup(c,true)}<div class="grid-caption"><span>${c.rarity==='SEC'?'SECRET':`#${String(c.id).padStart(3,'0')}`}</span><span>已收藏 ×${state.owned[c.id]}</span></div></div>`).join('');$('#empty-state').hidden=visible.length>0;}
function randomUnit(){const n=new Uint32Array(1);crypto.getRandomValues(n);return n[0]/4294967296;}
function drawCard(){const r=randomUnit();const tier=r<.60?'N':r<.85?'R':r<.97?'SR':r<.995?'SSR':'SEC';const pool=cards.filter(c=>c.rarity===tier&&!c.gift);return pool[Math.floor(randomUnit()*pool.length)];}
const RANK=['N','R','SR','SSR','SEC'];
const RARE={N:['#d7ed8b','#fff'],R:['#a6d8da','#e8ffff'],SR:['#c4adf5','#f0e6ff','#fff'],SSR:['#f3d396','#ffe9b8','#fff','#e7a93d'],SEC:['#a7f5ff','#b08bf5','#fddf8c','#91ead4','#ff9ed2']};
const fx=(name,...args)=>window.FX&&FX[name](...args);
const wait=ms=>new Promise(r=>setTimeout(r,window.FX&&FX.calm?Math.min(ms,60):ms));
let packRun=0,packLive=false,heldBadges=[];// packLive: bought but not fully turned over
function openPack(){
  if(!cards.length)return;
  if(state.tickets<1){if($('#pack-dialog').open)$('#pack-dialog').close();goMissions();toast('先完成一項任務，賺 1 張抽卡券吧！');return;}
  // The result is decided and saved first; everything after this line is only show, so closing or skipping is always safe.
  state.tickets--;activePack=Array.from({length:3},drawCard);revealSet=new Set();newInPack=new Set();packRun++;packLive=true;
  const seen=new Set(Object.keys(state.owned));
  activePack.forEach((c,i)=>{if(!seen.has(String(c.id))){newInPack.add(i);seen.add(String(c.id));}state.owned[c.id]=(state.owned[c.id]||0)+1;});
  state.packs++;save();renderStats();if(!$('#collection-view').hidden)renderCollection();
  const best=activePack.reduce((m,c)=>Math.max(m,RANK.indexOf(c.rarity)),0),stage=$('#pack-stage');
  stage.dataset.rare=RANK[best];stage.hidden=false;stage.classList.remove('torn');stage.style.setProperty('--tear','0');
  $('#reveal-grid').hidden=true;$('#reveal-grid').innerHTML='';
  $('#pack-heading').textContent='把手指放上來，撕開它。';$('#pack-hint').textContent='往右滑，或點一下卡包。';
  $('#reveal-all').hidden=true;$('#pack-skip').hidden=state.packs<4;$('#another-pack').hidden=true;$('#finish-pack').hidden=true;
  if(!$('#pack-dialog').open)$('#pack-dialog').showModal();
  fx('sfx','drop');fx('anim',$('#pack-foil'),[{transform:'translateY(-120px) rotate(-8deg) scale(1.12)',opacity:0},{transform:'translateY(8px) rotate(1deg) scale(.98)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:480});
  $('#pack-foil').focus({preventScroll:true});
}
async function tearPack(fast=false){
  const stage=$('#pack-stage'),run=packRun;if(stage.hidden||stage.classList.contains('torn'))return;
  stage.classList.add('torn');$('#pack-skip').hidden=true;
  if(!fast){fx('sfx','tear');fx('buzz',25);fx('burst',$('#pack-foil'),{colors:RARE[stage.dataset.rare],n:26,power:300});await wait(520);}
  if(run!==packRun)return;
  stage.hidden=true;$('#reveal-grid').hidden=false;
  $('#pack-heading').textContent='今天的幸運，是哪一隻？';$('#pack-hint').textContent='點一下卡牌，揭曉你的貓咪。';$('#reveal-all').hidden=false;
  $('#reveal-grid').innerHTML=activePack.map((c,i)=>`<div class="reveal-item tilt" data-index="${i}" style="--i:${i}"><div class="flip"><div class="face back"><button class="card card-back" aria-label="翻開第 ${i+1} 張卡牌" data-reveal="${i}"><span class="back-icon">✦</span><span class="back-word">MEOWVERSE</span><span class="back-small">TAP TO REVEAL</span></button></div><div class="face front"></div></div></div>`).join('');
  if(fast)activePack.forEach((_,i)=>reveal(i,true));
}
async function reveal(index,fast=false){
  if(revealSet.has(index))return;revealSet.add(index);
  const c=activePack[index],run=packRun,item=$(`.reveal-item[data-index="${index}"]`),flip=item.querySelector('.flip'),rare=c.rarity==='SSR'||c.rarity==='SEC',last=revealSet.size===3;
  const back=item.querySelector('.card-back'),focused=document.activeElement===back;back.disabled=true;
  if(rare&&!fast){// hold your breath
    item.classList.add('omen');item.dataset.rare=c.rarity;fx('sfx','omen');fx('buzz',40);
    await fx('anim',flip,[0,2,-2,3,-3,4,-4,5,0].map(x=>({transform:`translateX(${x}px)`})),{duration:620,easing:'linear'});
    if(run!==packRun)return;item.classList.remove('omen');
  }
  item.querySelector('.front').innerHTML=`${newInPack.has(index)?'<span class="new-label">NEW DISCOVERY</span>':''}${cardMarkup(c,true)}`;
  void flip.offsetWidth;flip.classList.add('open');if(!fast)fx('sfx','flip');
  await wait(fast?0:230);if(run!==packRun)return;
  if(!fast||rare)fx('sfx',c.rarity);
  if(rare){item.classList.add('ssr');fx('buzz',[30,40,60]);fx('shake',$('#pack-dialog .reveal-grid'),7,320);fx('burst',item,{colors:RARE[c.rarity],n:70,power:430,size:9,life:1.3});$('#pack-heading').textContent=c.rarity==='SEC'?'未知的喵宇宙，被你發現了！ ✺':'傳說降臨，主子駕到！ ✦';}
  else if(c.rarity==='SR'&&!fast)fx('burst',item,{colors:RARE.SR,n:22,power:240});
  if(focused)item.querySelector('.front .card').focus({preventScroll:true});
  if(last){packLive=false;$('#pack-hint').textContent=`發現 ${newInPack.size} 款新貓卡，已收進你的喵圖鑑。`;$('#reveal-all').hidden=true;$('#another-pack').hidden=false;$('#finish-pack').hidden=false;flushBadges();}
}
async function revealAll(){// rarest last
  const run=packRun;$('#reveal-all').hidden=true;
  for(const i of [0,1,2].filter(i=>!revealSet.has(i)).sort((a,b)=>RANK.indexOf(activePack[a].rarity)-RANK.indexOf(activePack[b].rarity))){if(run!==packRun)return;reveal(i);await wait(380);}
}
function flushBadges(){if(!heldBadges.length)return;const names=heldBadges.join('、');heldBadges=[];setTimeout(()=>toast(`解鎖成就：${names} ✦`),900);}
function detail(id){const card=cards.find(c=>c.id===Number(id));if(!card)return;$('#detail-card').innerHTML=cardMarkup(card);$('#detail-story').textContent=card.story||'';$('#detail-story').hidden=!card.story;$('#detail-battle').textContent=typeof battleInfo==='function'?battleInfo(card):'';$('#share-card').hidden=!state.owned[card.id];if(typeof paintHeroButton==='function')paintHeroButton(card.id);$('#share-card').dataset.card=card.id;$('#detail-info').textContent=state.owned[card.id]?`已收藏 ${state.owned[card.id]} 張 · ${card.rarity} ${card.gift?'限定贈禮':card.rarity==='SEC'?'祕密閃卡':card.rarity==='SSR'?'傳說閃卡':card.rarity==='SR'?'超稀有卡':card.rarity==='R'?'稀有卡':'普通卡'}`:'這個可愛瞬間，正在卡包裡等你。';$('#card-dialog').showModal();$('#gyro-ask').hidden=!(window.FX&&FX.canAskGyro());fx('sfx','tap');fx('popOut',$('#detail-card .card'),card);fx('show',$('#detail-card .card'));}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));
$('.brand').addEventListener('click',e=>{e.preventDefault();showTab('draw');});
$('#go-collection').addEventListener('click',()=>showTab('collection'));
['#draw-button','#collection-draw','#another-pack','#mission-draw'].forEach(s=>$(s).addEventListener('click',openPack));
$('#close-pack').addEventListener('click',()=>$('#pack-dialog').close());
$('#finish-pack').addEventListener('click',()=>{$('#pack-dialog').close();showTab('collection');});
$('#reveal-all').addEventListener('click',revealAll);
$('#pack-skip').addEventListener('click',()=>tearPack(true));
$('#pack-dialog').addEventListener('close',()=>{if($('#pack-dialog').open)return;packRun++;packLive=false;flushBadges();});
{let from=null;const foil=$('#pack-foil');// swipe right to tear; a plain tap or Enter works too
foil.addEventListener('pointerdown',e=>{from=e.clientX;foil.setPointerCapture?.(e.pointerId);});
foil.addEventListener('pointermove',e=>{if(from===null)return;const k=Math.max(0,Math.min(1,(e.clientX-from)/(foil.offsetWidth*.7)));$('#pack-stage').style.setProperty('--tear',k.toFixed(2));if(k>=1){from=null;tearPack();}});
for(const t of ['pointerup','pointercancel'])foil.addEventListener(t,()=>{from=null;});
foil.addEventListener('click',()=>tearPack());}
$('#reveal-grid').addEventListener('click',e=>{const back=e.target.closest('[data-reveal]');if(back)reveal(Number(back.dataset.reveal));else{const c=e.target.closest('[data-card]');if(c)detail(c.dataset.card);}});
$('#close-card').addEventListener('click',()=>$('#card-dialog').close());
$('#gyro-ask').addEventListener('click',async()=>{const ok=await fx('startGyro');$('#gyro-ask').hidden=ok;toast(ok?'傾斜手機，看看卡片的光 ✦':'沒有開啟動作感測，用手指也能轉動卡片');});
$('#collection-grid').addEventListener('click',e=>{const c=e.target.closest('[data-card]');if(c)detail(c.dataset.card);});
$('#hero-cards').addEventListener('click',e=>{const c=e.target.closest('[data-card]');if(c)detail(c.dataset.card);});
$('#rarity-filters').addEventListener('click',e=>{const b=e.target.closest('[data-rarity]');if(!b)return;rarityFilter=b.dataset.rarity;$('#rarity-filters').querySelectorAll('button').forEach(c=>c.classList.toggle('active',c===b));renderCollection();});

$('#odds-button').addEventListener('click',()=>$('#odds-dialog').showModal());$('#close-odds').addEventListener('click',()=>$('#odds-dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
async function init(){try{const response=await fetch('cards.json',{cache:'no-cache'});if(!response.ok)throw new Error('cards');cards=await response.json();renderStats();renderCollection();document.dispatchEvent(new Event('cards-ready'));}catch{$('#draw-button').disabled=true;$('#collection-draw').disabled=true;toast('卡片載入失敗，請重新整理再試一次');}}
init();

const DAILY_TASKS=[{id:'food',icon:'◒',title:'餵食＆換新鮮水',copy:'照顧好主子的肚子，也照顧牠的小水碗。',pt:'餵 {n} 吃飯＆換新鮮水',pc:'照顧好 {n} 的肚子，也照顧牠的小水碗。'},{id:'litter',icon:'▦',title:'清理貓砂盆',copy:'給主子一間乾乾淨淨的小廁所。',pt:'幫 {n} 清貓砂盆',pc:'給 {n} 一間乾乾淨淨的小廁所。'},{id:'play',icon:'✧',title:'陪主子玩 10 分鐘',copy:'拿起逗貓棒，把這段時間留給牠。',pt:'陪 {n} 玩 10 分鐘',pc:'拿起逗貓棒，把這段時間留給 {n}。'}];
function dayBefore(d){return new Date(Date.parse(d+'T00:00:00Z')-864e5).toISOString().slice(0,10);}
function taipeiDate(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function ensureDaily(){const today=taipeiDate();if(state.daily.date!==today){state.daily={date:today,tasks:[],games:0,bonus:false};save();}state.daily.tasks=Array.isArray(state.daily.tasks)?state.daily.tasks.filter(id=>DAILY_TASKS.some(t=>t.id===id)):[];state.daily.games=Number.isSafeInteger(state.daily.games)&&state.daily.games>=0?Math.min(3,state.daily.games):0;}
function renderMissions(){ensureDaily();const nm=typeof petName==='function'?petName():'';$('#ticket-count').textContent=state.tickets;$('#scene-tickets').textContent=state.tickets;$('#scene-care').textContent=`今日照顧 ${state.daily.tasks.length} / 3`;$('#draw-button').innerHTML=state.tickets?'<span>✦</span> 用 1 張券拆一包 <span class="arrow">↗</span>':'<span>✦</span> 去賺抽卡券 <span class="arrow">↗</span>';$('#collection-draw').textContent=state.tickets?'用 1 張券拆一包 ↗':'去賺抽卡券 ↗';$('#mission-draw').hidden=!state.tickets;$('#another-pack').textContent=state.tickets?'用 1 張券再拆一包 ↗':'去賺抽卡券 ↗';$('#daily-tasks').innerHTML=DAILY_TASKS.map(t=>{const done=state.daily.tasks.includes(t.id);return `<article class="task-card ${done?'task-done':''}"><span class="task-icon">${t.icon}</span><span class="task-reward">+1 張券</span><h3>${nm?t.pt.replace('{n}',esc(nm)):t.title}</h3><p>${nm?t.pc.replace('{n}',esc(nm)):t.copy}</p><button class="task-claim" data-task="${t.id}" ${done?'disabled':''}>${done?'✓ 今日已完成':'完成了，打卡領券 ↗'}</button></article>`;}).join('');$('#game-quota').textContent=`今天還可領 ${3-state.daily.games} 次。`;['#start-memory','#start-chase'].forEach(s=>{$(s).disabled=state.daily.games>=3;$(s).textContent=state.daily.games>=3?'今天的獎勵領完了':'開始挑戰 ↗';});const today=taipeiDate(),alive=state.streak.last===today||state.streak.last===dayBefore(today);$('#mood').textContent=`${[`🐾 ${nm||'主子'}在等你有空的時候`,`😺 ${nm||'主子'}心情不錯`,`😸 ${nm||'主子'}很滿意`,`😻 ${nm||'主子'}心情滿分！`][Math.min(3,state.daily.tasks.length)]}${alive&&state.streak.n>1?`・已連續照顧 ${state.streak.n} 天`:''}`;}
function goMissions(){showTab('draw');requestAnimationFrame(()=>$('#missions').scrollIntoView({behavior:'smooth',block:'start'}));}
$('#nav-missions').addEventListener('click',goMissions);$('#scene-care-btn').addEventListener('click',goMissions);
$('#daily-tasks').addEventListener('click',e=>{const button=e.target.closest('[data-task]');if(!button)return;ensureDaily();const id=button.dataset.task;if(!DAILY_TASKS.some(t=>t.id===id)||state.daily.tasks.includes(id))return;state.daily.tasks.push(id);state.tickets++;if(typeof addBond==='function')addBond(2);fx('sfx','heal');fx('burst',button,{n:18,power:200});const today=state.daily.date;if(state.streak.last!==today)state.streak={last:today,n:state.streak.last===dayBefore(today)?state.streak.n+1:1};const nm=typeof petName==='function'?petName():'';let msg=`照顧${nm||'主子'}辛苦了！抽卡券 +1 ✦`;if(state.daily.tasks.length===DAILY_TASKS.length&&!state.daily.bonus){state.daily.bonus=true;state.tickets++;msg=`三項全完成，${nm||'主子'}心情滿分！額外加碼抽卡券 +1 ✦`;}save();renderStats();toast(msg);});
let memory={deck:[],flipped:[],matched:[],moves:0,locked:false,completed:false,date:'',run:0};
const MEMORY_SYMBOLS=['🐟','🍤','🐠','🍣','🦑','🐡'];
function startMemory(){ensureDaily();if(state.daily.games>=3){toast('今天的小遊戲獎勵領完了，明天再來！');renderMissions();return;}const deck=[...MEMORY_SYMBOLS,...MEMORY_SYMBOLS];for(let i=deck.length-1;i>0;i--){const j=Math.floor(randomUnit()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}memory={deck,flipped:[],matched:[],moves:0,locked:false,completed:false,date:taipeiDate(),run:memory.run+1};$('#memory-status').textContent='找出 6 組相同圖案，獲得 1 張抽卡券。';$('#memory-finish').hidden=true;$('#memory-restart').hidden=false;renderMemory();if(!$('#memory-dialog').open)$('#memory-dialog').showModal();}
function renderMemory(){const labels={'🐟':'魚','🍤':'炸蝦','🐠':'熱帶魚','🍣':'壽司','🦑':'魷魚','🐡':'河豚'};$('#memory-board').innerHTML=memory.deck.map((s,i)=>{const matched=memory.matched.includes(i),shown=matched||memory.flipped.includes(i);return `<button class="memory-cell ${shown?'turned':''} ${matched?'matched':''}" data-memory="${i}" ${shown?'disabled':''} aria-label="第 ${i+1} 格${shown?`，${labels[s]}${matched?'，已配對':''}`:'，翻牌'}">${shown?s:'✦'}</button>`;}).join('');$('#memory-moves').textContent=`翻牌 ${memory.moves} 次 · 配對 ${memory.matched.length/2} / 6 組`;}
function flipMemory(index){if(memory.locked||memory.completed||memory.matched.includes(index)||memory.flipped.includes(index)||index<0||index>=12)return;memory.flipped.push(index);memory.moves++;renderMemory();if(memory.flipped.length!==2)return;const [a,b]=memory.flipped;if(memory.deck[a]===memory.deck[b]){memory.matched.push(a,b);memory.flipped=[];renderMemory();if(memory.matched.length===12)completeMemory();}else{memory.locked=true;const run=memory.run;setTimeout(()=>{if(memory.run!==run)return;memory.flipped=[];memory.locked=false;renderMemory();},850);}}
function completeMemory(){if(memory.completed)return;memory.completed=true;const r=grantGameReward(memory.date);if(r==='date'){$('#memory-status').textContent='新的一天開始了，重新挑戰即可領取今天的獎勵。';return;}if(r==='quota'){$('#memory-status').textContent='全部配對成功！今天的 3 次獎勵已經領完。';return;}$('#memory-status').textContent='全部配對成功！抽卡券 +1，已經放進口袋。';$('#memory-finish').hidden=false;$('#memory-restart').hidden=true;}
$('#start-memory').addEventListener('click',startMemory);$('#memory-restart').addEventListener('click',startMemory);$('#close-memory').addEventListener('click',()=>$('#memory-dialog').close());$('#memory-dialog').addEventListener('close',()=>{memory.run++;});$('#memory-board').addEventListener('click',e=>{const b=e.target.closest('[data-memory]');if(b)flipMemory(Number(b.dataset.memory));});$('#memory-finish').addEventListener('click',()=>{$('#memory-dialog').close();openPack();});

// Shared daily reward for both mini-games (3 per day in total).
function grantGameReward(date){ensureDaily();if(date!==taipeiDate())return'date';if(state.daily.games>=3)return'quota';state.daily.games++;state.tickets++;save();renderStats();return'ok';}
// Reaction game: hit the moving toy 8 times in 10 seconds.
let chase={run:0,score:0,left:0,date:'',t:[],active:false};
function stopChase(){chase.t.forEach(clearInterval);chase.t=[];chase.active=false;$('#chase-target').hidden=true;}
function moveChase(){const t=$('#chase-target');t.style.left=`${Math.floor(randomUnit()*84)}%`;t.style.top=`${Math.floor(randomUnit()*78)}%`;}
function drawChase(){$('#chase-score').textContent=`命中 ${chase.score} 次 · 剩 ${chase.left} 秒`;}
function startChase(){ensureDaily();if(state.daily.games>=3){toast('今天的小遊戲獎勵領完了，明天再來！');renderMissions();return;}stopChase();chase={run:chase.run+1,score:0,left:10,date:taipeiDate(),t:[],active:true};$('#chase-status').textContent='點中會跑的逗貓棒！';$('#chase-finish').hidden=true;$('#chase-restart').hidden=true;$('#chase-target').hidden=false;moveChase();drawChase();chase.t=[setInterval(moveChase,800),setInterval(()=>{chase.left--;drawChase();if(chase.left<=0)endChase();},1000)];if(!$('#chase-dialog').open)$('#chase-dialog').showModal();}
function endChase(){stopChase();state.best=Math.max(state.best,chase.score);save();renderStats();$('#chase-restart').hidden=false;$('#chase-restart').textContent='再玩一次';const s=$('#chase-status');if(chase.score<8){s.textContent=`命中 ${chase.score} 次，差一點！要 8 次才能領券。`;return;}const r=grantGameReward(chase.date);if(r==='date')s.textContent='新的一天開始了，重新挑戰即可領取今天的獎勵。';else if(r==='quota')s.textContent=`命中 ${chase.score} 次！今天的 3 次獎勵已經領完。`;else{s.textContent=`命中 ${chase.score} 次！抽卡券 +1，已經放進口袋。`;$('#chase-finish').hidden=false;$('#chase-restart').hidden=true;}}
$('#start-chase').addEventListener('click',startChase);$('#chase-restart').addEventListener('click',startChase);$('#close-chase').addEventListener('click',()=>$('#chase-dialog').close());$('#chase-dialog').addEventListener('close',stopChase);
$('#chase-arena').addEventListener('click',e=>{if(chase.active&&e.target.closest('#chase-target')){chase.score++;moveChase();drawChase();}});
$('#chase-finish').addEventListener('click',()=>{$('#chase-dialog').close();openPack();});
// Achievements are derived from state; unlocked ids are remembered so they never un-unlock.
const BADGES=[
{id:'first',name:'初來乍到',desc:'拆開第一包',ok:()=>state.packs>=1},
{id:'ten',name:'拆包達人',desc:'拆開 10 包',ok:()=>state.packs>=10},
{id:'full',name:'日常集滿',desc:'集滿所有日常卡',ok:()=>cards.filter(c=>c.rarity!=='SEC').every(c=>state.owned[c.id])},
{id:'sr',name:'SR 收藏家',desc:'集滿所有 SR',ok:()=>cards.filter(c=>c.rarity==='SR').every(c=>state.owned[c.id])},
{id:'ssr',name:'傳說降臨',desc:'抽到 SSR',ok:()=>cards.some(c=>c.rarity==='SSR'&&state.owned[c.id])},
{id:'sec',name:'發現祕密',desc:'抽到祕密閃卡',ok:()=>cards.some(c=>c.rarity==='SEC'&&!c.gift&&state.owned[c.id])},
{id:'streak',name:'七日陪伴',desc:'連續 7 天完成任務',ok:()=>state.streak.n>=7},
{id:'pet1',name:'命定相遇',desc:'領養第一隻小貓',ok:()=>Object.keys(state.pets).length>=1},
{id:'pets5',name:'一家人',desc:'遇見全部 5 隻小貓',ok:()=>Object.keys(state.pets).length>=5},
{id:'win1',name:'初戰告捷',desc:'贏下第一場對戰',ok:()=>state.wins>=1},
{id:'win10',name:'喵界鬥士',desc:'贏下 10 場對戰',ok:()=>state.wins>=10},
{id:'vacuum',name:'拔掉插頭',desc:'擊退吸塵器大魔王',ok:()=>!!state.boss?.vacuum},
{id:'bath',name:'乾乾爽爽',desc:'擊退洗澡水怪',ok:()=>!!state.boss?.bath},
{id:'clipper',name:'守住手手',desc:'擊退指甲剪伯爵',ok:()=>!!state.boss?.clipper},
{id:'chase',name:'反應神速',desc:'逗貓遊戲命中 12 次',ok:()=>state.best>=12}];
function checkBadges(){const fresh=BADGES.filter(b=>!state.badges.includes(b.id)&&b.ok());if(!fresh.length)return;state.badges.push(...fresh.map(b=>b.id));save();heldBadges.push(...fresh.map(b=>b.name));if(!packLive)flushBadges();}
function renderBadges(){$('#badges').innerHTML=BADGES.map(b=>{const on=state.badges.includes(b.id);return `<span class="badge ${on?'on':''}">${on?'✦':'○'} ${b.name}<small>${b.desc}</small></span>`;}).join('');}
// Duplicates: 5 spare copies (lowest rarity first, keeping one of each) = 1 ticket.
function dupeCount(){return Object.values(state.owned).reduce((a,n)=>a+n-1,0);}
function renderDupes(){const d=dupeCount();$('#dupe-note').textContent=`重複卡 ${d} 張，每 5 張可換 1 張抽卡券（每款保留 1 張）。`;$('#exchange').disabled=d<5;}
$('#exchange').addEventListener('click',()=>{let need=5;if(dupeCount()<need)return;for(const c of cards.filter(c=>state.owned[c.id]>1).sort((a,b)=>RANK.indexOf(a.rarity)-RANK.indexOf(b.rarity))){const take=Math.min(need,state.owned[c.id]-1);state.owned[c.id]-=take;need-=take;if(!need)break;}state.tickets++;save();renderStats();renderCollection();toast('換到 1 張抽卡券 ✦');});
// Save code = base64 of the UTF-8 state JSON (pet names can be Chinese), for moving progress between browsers.
const encodeSave=o=>btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)),b=>String.fromCharCode(b)).join(''));
const decodeSave=c=>new TextDecoder().decode(Uint8Array.from(atob(c),ch=>ch.charCodeAt(0)));
$('#export-save').addEventListener('click',async()=>{const code=encodeSave(state);try{await navigator.clipboard.writeText(code);toast('存檔碼已複製，貼到備忘錄收好 ✦');}catch{prompt('複製這串存檔碼：',code);}});
$('#import-save').addEventListener('click',()=>{const code=prompt('貼上存檔碼：');if(!code)return;let s=null;try{s=clean(JSON.parse(decodeSave(code.trim())));}catch{}if(!s){toast('存檔碼無法辨識');return;}if(!confirm('還原會覆蓋這個瀏覽器目前的收藏，確定嗎？'))return;state=s;save();renderStats();renderCollection();toast('收藏已還原 ✦');});
$('#share-card').addEventListener('click',async()=>{const c=cards.find(x=>x.id===Number($('#share-card').dataset.card));if(!c)return;const text=`我在喵宇宙抽到了 ${c.rarity}「${c.name}」！`,url=location.origin+location.pathname;try{if(navigator.share)await navigator.share({title:'喵宇宙 MEOWVERSE',text,url});else{await navigator.clipboard.writeText(`${text} ${url}`);toast('分享文字已複製 ✦');}}catch{}});
window.addEventListener('storage',e=>{if(e.key===KEY)refreshState();});
window.addEventListener('pageshow',refreshState);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshState();});
window.addEventListener('focus',()=>{refreshState();if(cards.length)renderMissions();});
