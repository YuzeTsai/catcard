'use strict';
// Battle pages: team picker, 3 v 3 arena, friend codes. The rules live in engine.js; this file only acts out what the engine says happened.
function skillText(s){
  return [s.hit&&`傷害 ${s.hit}`,s.heal&&`回復 ${s.heal}`,s.drain&&'吸取心情',s.guard&&(s===LOAF?'擋下一半多':'擋下大半'),s.weak&&'對手氣勢下降',s.charge&&'下次更強',s.pierce&&'無視相剋與護盾'].filter(Boolean).join('・');
}
function battleInfo(card){
  const f=fighter(card);
  return `${TYPE_ICON[f.type]}${f.type}屬性・心情 ${f.max}・萌力 ${f.atk}・護盾 ${f.def}\n技能：${f.skills.map(s=>(s.ex?'★':'')+s.n).join('、')}`;
}
// Team code: MEOW-<id>-<id>-<id>-<check>. Friends fight your team, played by the computer (no reward).
const checksum=ids=>(ids[0]*31+ids[1]*17+ids[2]*7)%97;
const teamCode=ids=>`MEOW-${ids.join('-')}-${checksum(ids)}`;
function parseCode(text){
  const m=String(text).toUpperCase().match(/MEOW-(\d+)-(\d+)-(\d+)-(\d+)/);
  if(!m)return null;
  const ids=m.slice(1,4).map(Number);
  if(checksum(ids)!==Number(m[4])||new Set(ids).size<3||!ids.every(id=>cards.some(c=>c.id===id)))return null;
  return ids;
}
const inviteLink=ids=>`${location.origin}${location.pathname}?team=${teamCode(ids)}`;
async function copyText(text,done){try{await navigator.clipboard.writeText(text);toast(done);}catch{prompt('複製這段文字：',text);}}

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Opponents match your rarity, sometimes one tier off.
function cpuTeam(mine){
  const used=new Set(mine.map(f=>f.card.id));// never your own cats
  return mine.map(f=>{
    const rank=f.card.base||f.card.rarity,i=RARITIES.indexOf(rank),u=randomUnit();// 奶貓 is SEC in name but fights like an R
    const r=RARITIES[rank==='SEC'?i:u<.6?i:u<.8?Math.max(0,i-1):Math.min(3,i+1)];
    const pool=cards.filter(c=>c.rarity===r&&!c.gift&&!used.has(c.id));
    const c=pool[Math.floor(randomUnit()*pool.length)];
    used.add(c.id);return fighter(c);
  });
}

// ---- team picker ----
const ownedCards=()=>cards.filter(c=>state.owned[c.id]).sort((a,b)=>RARITIES.indexOf(b.rarity)-RARITIES.indexOf(a.rarity)||a.id-b.id);
function tile(c,sel){return `<button class="bt-tile ${sel?'sel':''}" type="button" data-pick="${c.id}" data-type="${c.type}"><img src="${thumb(c)}" alt="" loading="lazy"><span class="bt-tile-name">${c.name}</span><span class="bt-tile-meta">${TYPE_ICON[c.type]}${c.type}・${c.rarity}</span></button>`;}
const LOAN=[41,50,54];// one of each type, lent to anyone without a full team, so an invited friend can play at once
const myTeam=()=>[...state.team,...LOAN.filter(id=>!state.team.includes(id))].slice(0,3);
function renderBattleView(){
  if(!cards.length||!$('#bt-pool'))return;
  const mine=ownedCards(),ids=new Set(mine.map(c=>c.id));
  state.team=(state.team||[]).filter(id=>ids.has(id)).slice(0,3);
  $('#bt-team').innerHTML=[0,1,2].map(i=>{const c=cards.find(x=>x.id===myTeam()[i]);return i<state.team.length?tile(c,true):`<div class="bt-loan">${tile(c,false).replace('data-pick','data-loan')}<em>借你</em></div>`;}).join('');
  $('#bt-pool').innerHTML=mine.map(c=>tile(c,state.team.includes(c.id))).join('');
  if(typeof renderBossMenu==='function')renderBossMenu();
  const need=Math.max(0,3-mine.length);
  $('#bt-pet').textContent=typeof activeKitten==='function'&&activeKitten()?`🐾 夥伴 ${petName()} 的加成：${activeKitten().auraText}`:'🐾 到「冒險」領養一隻小貓，牠會在對戰時為你的隊伍加成。';
  $('#bt-start').disabled=false;
  $('#bt-friend-go').disabled=false;['#bt-copy-code','#bt-copy-link'].forEach(s=>$(s).disabled=state.team.length<3);
  $('#bt-note').textContent=state.team.length===3?'隊伍準備好了！':`空位先借你${need?'隊友':'隊友，也可以從下面自己選'}，可以直接開戰。`;
}
function pickCard(id){
  id=Number(id);if(!state.owned[id])return;
  state.team=state.team.includes(id)?state.team.filter(x=>x!==id):state.team.length<3?[...state.team,id]:state.team;
  save();renderBattleView();
}
// ---- shared stage effects (also used by boss.js) ----
const SPARK={萌:['#f3a6c8','#fff'],懶:['#8fb8e8','#fff'],皮:['#f5b86a','#fff']};
function pop(at,text,cls){const p=document.createElement('span');p.className=`bt-pop ${cls}`;p.textContent=text;at.append(p);setTimeout(()=>p.remove(),950);}
const center=el=>{const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
// Lunge, freeze on contact, then let the damage land. The harder the hit, the longer the freeze and the bigger the shake.
async function strike(from,to,o,{type='皮',weight=.3,stage}={}){
  const a=center(from),b=center(to),dx=b.x-a.x,dy=b.y-a.y,big=weight>.42,at=`translate(${dx*.5}px,${dy*.5}px) scale(1.08)`;
  await FX.anim(from,[{transform:'none'},{transform:`translate(${-dx*.1}px,${-dy*.1}px) scale(.96)`,offset:.45},{transform:at}],{duration:big?340:250,easing:'cubic-bezier(.6,0,.9,.5)'});
  FX.sfx(o.blocked?'guard':big?'big':'hit');FX.buzz(o.blocked?10:big?[45,20,30]:22);
  FX.burst(b,{n:o.blocked?8:Math.round(14+weight*50),power:180+weight*420,colors:SPARK[type],size:5+weight*8});
  pop(to,`-${o.dmg}`,o.blocked?'dmg blocked':big?'dmg big':'dmg');
  if(o.mult>1)pop(to,'效果拔群！','tag');
  const hold=FX.anim(from,[{transform:at},{transform:at}],{duration:big?120:60});
  FX.anim(to,[{filter:'brightness(3.4) saturate(0)'},{filter:'none'}],{duration:big?300:190});
  await hold;
  if(!o.blocked)FX.shake(stage,big?11:4,big?380:200);
  FX.anim(to,[{transform:'none'},{transform:`translate(${Math.sign(dx)*14}px,${Math.sign(dy)*10}px) rotate(${Math.sign(dx)*4}deg)`,offset:.3},{transform:'none'}],{duration:320});
  await FX.anim(from,[{transform:at},{transform:'none'}],{duration:240});
}
async function tired(el){FX.sfx('ko');await FX.anim(el,[{transform:'none',opacity:1,filter:'none'},{transform:'translateY(26px) rotate(-11deg) scale(.9)',opacity:.9,filter:'grayscale(1)',offset:.55},{transform:'translateY(90px) rotate(-16deg) scale(.7)',opacity:0,filter:'grayscale(1)'}],{duration:620});}
// The family photo finisher: your three real cats fill the screen. One tap skips it.
async function familyPhoto(box,team,u){
  box.innerHTML=`<div class="cut-row">${team.map((f,i)=>`<i style="--i:${i}"><img src="${f.card.image}" alt=""></i>`).join('')}</div><b>${u.n}</b><small>${u.d}</small>`;box.hidden=false;FX.sfx('ult');FX.buzz([20,40,20,40,80]);
  await Promise.race([sleep(FX.calm?700:1500),new Promise(r=>box.addEventListener('pointerdown',r,{once:true}))]);
  box.hidden=true;
}
const hint=(a,d,s)=>s.hit?`約 ${damage(a,d,s)}${s.pierce?'':edge(a,d)>1?' ▲':edge(a,d)<1?' ▼':''}`:'';
const moveButton=(a,d,s,i,extra='')=>{const cd=a.cd.get(s)||0,word=skillText(s).split('・').filter(t=>!t.startsWith('傷害')).join('・');return `<button class="bt-skill ${s.ex?'ex':''} ${s.guard?'def':''} ${extra}" data-skill="${i}" ${cd?'disabled':''}><b>${s.ex?'★ ':''}${s.n}</b><small>${cd?`休息 ${cd} 回合`:[hint(a,d,s),word].filter(Boolean).join('・')}</small></button>`;};
const plateHTML=foe=>`<b class="pl-name"></b><span class="pl-meta"></span><div class="bt-hp"><u></u><i></i></div><span class="bt-num"></span>${foe?'<div class="bench"></div>':''}`;
function paintPlate(el,f,max=f.max){
  el.dataset.type=f.type;el.querySelector('.pl-name').textContent=f.card.name;
  el.querySelector('.pl-meta').textContent=`${TYPE_ICON[f.type]}${f.type}${f.card.rarity?'・'+f.card.rarity:''}・萌力 ${Math.round(f.atk)}・護盾 ${f.def}`;
  const w=`${f.hp/max*100}%`;el.querySelector('.bt-hp i').style.width=w;el.querySelector('.bt-hp u').style.width=w;el.querySelector('.bt-hp').classList.toggle('low',f.hp<max*.3);
  el.querySelector('.bt-num').textContent=`心情 ${f.hp} / ${max}${f.guard?'　🍞 防禦中':''}${f.weak>0?'　↓ 沒力氣':''}${f.charge?'　🔥 蓄力':''}`;
}
function paintBond(root,bond,team){root.querySelector('.ar-bond i').style.width=`${bond}%`;const b=root.querySelector('.ult-btn'),full=bond>=100;b.disabled=!full;b.classList.toggle('full',full);b.textContent=full?`📸 ${finale(team).n}`:`默契 ${Math.round(bond)}%`;b.title=finale(team).d;}

// ---- 3 v 3 arena ----
let B=null;
const stageEl=$('#ar-stage'),catMe=$('#cat-me'),catFoe=$('#cat-cpu');
const say=(...lines)=>{$('#bt-log').innerHTML=lines.filter(Boolean).join('<br>');};
function intentText(F){
  const f=F.cpu[F.ci],me=F.me[F.mi],s=F.intent;
  if(F.fresh)return['👀','剛上場，還在東張西望',''];
  if(s.hit){const n=damage(f,me,s),big=n>=me.max*.4;return[big?'💥':'🐾',big?'瞳孔放大，要用全力了':'屁股扭來扭去，準備撲過來',`預估 −${n}${edge(f,me,s)>1?' ▲':''}`];}
  if(s.guard)return['🍞','慢慢縮成一團',s.heal?'防禦＋回復':'下一擊會被擋下'];
  if(s.weak)return['👁','用力瞪著你','想讓你沒力氣'];
  if(s.charge)return['🔥','蹲得低低的','正在蓄力，下一擊會很痛'];
  return['👅','開始舔毛','想恢復心情'];
}
function putCat(el,f){el.dataset.rarity=f.card.rarity;el.dataset.type=f.type;const i=el.querySelector('img');i.src=thumb(f.card);i.alt=f.card.name;el.querySelector('em').textContent=f.card.rarity;el.querySelector('span').textContent=TYPE_ICON[f.type];}
function paintBattle(){
  const F=B.F,me=F.me[B.mi],foe=F.cpu[B.ci],locked=B.busy||!!F.result;
  paintPlate($('#plate-me'),me);paintPlate($('#plate-cpu'),foe);paintBond($('#battle-dialog'),F.bond,F.me);
  $('#plate-cpu .bench').innerHTML=F.cpu.map((f,i)=>`<span class="dot ${f.hp?'':'ko'} ${i===B.ci?'cur':''}"></span>`).join('');
  catMe.classList.toggle('guarding',!!me.guard);catFoe.classList.toggle('guarding',!!foe.guard);catMe.classList.toggle('charging',me.charge);catFoe.classList.toggle('charging',foe.charge);
  const [icon,text,est]=intentText(F),bubble=$('#ar-intent');bubble.hidden=locked;bubble.innerHTML=`<b>${icon}</b><span>${text}<small>${est}</small></span>`;bubble.classList.toggle('danger',icon==='💥');
  $('#battle-dialog').classList.toggle('locked',locked);
  $('#bt-skills').innerHTML=me.skills.map((s,i)=>moveButton(me,foe,s,i)).join('');
  $('#ar-bench').innerHTML=F.me.map((f,i)=>i===B.mi?'':`<button class="ar-sub" data-swap="${i}" data-type="${f.type}" ${f.hp?'':'disabled'}><img src="${thumb(f.card)}" alt=""><span><b>${f.card.name}</b><small>${f.hp?`${TYPE_ICON[f.type]}${f.type}${edge(f,foe)>1?' ▲':edge(f,foe)<1?' ▼':''}・${F.fresh||!F.intent.hit?'換上場':`換上挨 ${damage(foe,f,F.intent,.8)}`}`:'累了，在休息'}</small><i style="width:${f.hp/f.max*100}%"></i></span></button>`).join('');
}
const effects=o=>[o.dmg&&`造成 ${o.dmg} 點打擊${o.mult>1?'，效果拔群！':o.mult<1?'，效果不太好…':''}`,o.heal&&`恢復 ${o.heal} 點心情`,...o.notes].filter(Boolean).join('・');
async function enter(el,f,foe){putCat(el,f);FX.sfx('swap');await FX.anim(el.querySelector('.ar-mv'),[{transform:`translate(${foe?170:-190}px,-20px) rotate(${foe?16:-16}deg)`,opacity:0},{transform:'translate(0,0) rotate(0) scale(1.05,.95)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:380});}
async function showSkill(e,mine){
  const F=B.F,a=(mine?F.me:F.cpu)[e.from],d=(mine?F.cpu:F.me)[e.at],from=(mine?catMe:catFoe).querySelector('.ar-mv'),to=(mine?catFoe:catMe).querySelector('.ar-mv'),{s,o}=e;
  say(`${a.card.name} 使出「${s.n}」！`,effects(o));
  if(s.ex){FX.sfx('charge');stageEl.classList.add('star');pop(from,`★ ${s.n}`,'tag');await FX.anim(from,[{transform:'none',filter:'none'},{transform:'translateY(-16px) scale(1.12)',filter:'brightness(1.7) drop-shadow(0 0 22px #ffd27a)'}],{duration:420});}
  if(o.dmg)await strike(from,to,o,{type:a.type,weight:o.dmg/d.max+(s.ex?.15:0),stage:stageEl});
  else{FX.sfx(s.guard?'guard':s.weak?'weak':s.charge?'charge':'heal');FX.burst(center(s.weak?to:from),{n:12,power:130,gravity:-120,colors:s.heal?['#d7ed8b','#fff']:s.weak?['#9a8fd0','#6c6f86']:s.charge?['#ffb35c','#ff7d5c']:['#e8c98f','#fff']});await FX.anim(from,[{transform:'none'},{transform:s.guard?'scale(1.14,.84) translateY(10px)':'translateY(-14px)'},{transform:'none'}],{duration:420});}
  if(o.heal)pop(from,`+${o.heal}`,'heal');
  stageEl.classList.remove('star');
}
async function turn(move){
  if(!B||B.busy||B.F.result)return;
  const F=B.F,run=B.run,gone=()=>!B||B.run!==run;B.busy=true;
  const e=playerMove(F,move);
  if(F.result==='win'&&!B.friend){state.wins++;save();B.prize=grantGameReward(B.date);}// settle now: closing the window during the show must not lose the win
  $('#battle-dialog').classList.add('locked');$('#ar-intent').hidden=true;
  if(e.ult){say(`全家福大招：${e.ult.n}！`);await familyPhoto($('#ult-cut'),F.me,e.ult);if(gone())return;const to=catFoe.querySelector('.ar-mv');FX.sfx('big');FX.shake(stageEl,16,520);FX.burst(to,{n:90,power:560,size:10,life:1.3,colors:['#ffd27a','#fff','#ff9eb5','#d7ed8b']});pop(to,`-${e.o.dmg}`,'dmg big');FX.anim(to,[{filter:'brightness(4)'},{filter:'none'}],{duration:500});B.busy=true;paintBattle();await sleep(520);}
  else if(e.swap!==undefined){await FX.anim(catMe.querySelector('.ar-mv'),[{transform:'none',opacity:1},{transform:'translate(-190px,10px) rotate(-12deg)',opacity:0}],{duration:220});if(gone())return;B.mi=e.swap;say(`${F.me[B.mi].card.name} 上場！`);await enter(catMe,F.me[B.mi],false);paintBattle();}
  else{await showSkill(e,true);if(gone())return;paintBattle();await sleep(170);}
  if(gone())return;
  if(e.ko){say(`${F.cpu[e.at].card.name} 不想玩了…`);await tired(catFoe.querySelector('.ar-mv'));if(gone())return;if(F.result)catFoe.classList.add('gone');else{B.ci=F.ci;paintBattle();await enter(catFoe,F.cpu[B.ci],true);if(gone())return;}}
  if(F.result)return finish();
  const c=cpuMove(F);
  if(c.skip){say(`${F.cpu[B.ci].card.name} ${e.ult?.stun?'忘記自己原本想做什麼了。':'還在東張西望。'}`);await sleep(420);}
  else{await showSkill(c,false);if(gone())return;paintBattle();await sleep(170);}
  if(gone())return;
  if(c.ko){say(`${F.me[c.at].card.name} 不想玩了…`);await tired(catMe.querySelector('.ar-mv'));if(gone())return;if(F.result)catMe.classList.add('gone');else{B.mi=F.mi;paintBattle();await enter(catMe,F.me[B.mi],false);if(gone())return;}}
  if(F.result)return finish();
  B.busy=false;paintBattle();
}
function finish(){
  const F=B.F,win=F.result==='win';B.busy=false;paintBattle();
  const r=B.prize;
  say(B.friend?(win?'你贏了朋友的隊伍！🎉 友誼賽不計獎勵與勝場。':F.result==='lose'?'朋友的隊伍比較強…再試一次，或換個隊伍！':'打了太久，大家都累了，這場平手。')
    :win?(r==='ok'?'你贏了！🎉 抽卡券 +1，已經放進口袋。':r==='quota'?'你贏了！🎉 今天的 3 次獎勵已經領完，這場是練習賽。':'你贏了！🎉 新的一天開始了，重新挑戰即可領取今天的獎勵。')
    :F.result==='lose'?'這次輸了…看看牠的動作再決定要防守還是換貓，下次一定行！':'打了太久，大家都累了，這場平手。');
  FX.sfx(win?'win':'lose');
  if(win){FX.burst({x:innerWidth/2,y:innerHeight*.35},{n:110,power:640,size:9,life:1.8,colors:['#d7ed8b','#f5d18e','#ff9eb5','#a7f5ff','#fff']});FX.anim(catMe.querySelector('.ar-mv'),[{transform:'none'},{transform:'translateY(-34px) rotate(5deg)'},{transform:'none'}],{duration:460,iterations:3});}
  $('#battle-dialog').classList.add('over');$('#bt-again').hidden=false;$('#bt-again').focus({preventScroll:true});
}
function startBattle(friend){// friend = card ids of a friend's team (played by the computer), none = random opponent
  ensureDaily();
  const aura=typeof activeAura==='function'?activeAura():{},me=myTeam().map(id=>fighter(cards.find(c=>c.id===id),aura));
  B={F:newFight(me,friend?friend.map(id=>fighter(cards.find(c=>c.id===id))):cpuTeam(me)),mi:0,ci:0,friend:friend||null,busy:true,date:taipeiDate(),run:(B?.run||0)+1};
  const d=$('#battle-dialog'),run=B.run;d.classList.remove('over');catMe.classList.remove('gone');catFoe.classList.remove('gone');$('#bt-again').hidden=true;$('#ult-cut').hidden=true;stageEl.dataset.room=new Date().getDay();
  $('#ar-title').textContent=friend?'友誼賽':state.daily.games>=3?'練習賽':'喵喵對戰';
  $('#plate-me').innerHTML=plateHTML(false);$('#plate-cpu').innerHTML=plateHTML(true);putCat(catMe,me[0]);putCat(catFoe,B.F.cpu[0]);paintBattle();
  if(!d.open)d.showModal();
  say(typeof petName==='function'&&petName()?`🐾 ${petName()} 為隊伍加油：${activeKitten().auraText}`:'',friend?'友誼賽開始！（不計獎勵）':state.daily.games>=3?'今天的獎勵已領完，這場是練習賽。':'看懂對手的動作，再決定怎麼做。');
  FX.sfx('drop');Promise.all([enter(catMe,me[0],false),enter(catFoe,B.F.cpu[0],true)]).then(()=>{if(B?.run===run){B.busy=false;paintBattle();}});
}
$('#bt-skills').addEventListener('click',e=>{const b=e.target.closest('[data-skill]');if(b&&B&&!B.busy){const s=B.F.me[B.mi].skills[Number(b.dataset.skill)];if(s&&ready(B.F.me[B.mi],s))turn({s});}});
$('#ar-bench').addEventListener('click',e=>{const b=e.target.closest('[data-swap]');if(b&&B&&!B.busy&&B.F.me[Number(b.dataset.swap)].hp>0)turn({swap:Number(b.dataset.swap)});});
$('#battle-dialog .ult-btn').addEventListener('click',()=>{if(B&&!B.busy&&B.F.bond>=100)turn({ult:true});});
$('#close-battle').addEventListener('click',()=>$('#battle-dialog').close());
$('#battle-dialog').addEventListener('close',()=>{if(B&&!$('#battle-dialog').open)B.run++;});// this event arrives late; a new fight may already be open

$('#bt-pool').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)pickCard(b.dataset.pick);});
$('#bt-team').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)pickCard(b.dataset.pick);});
$('#bt-start').addEventListener('click',()=>startBattle());
$('#bt-again').addEventListener('click',()=>startBattle(B&&B.friend));
$('#bt-copy-code').addEventListener('click',()=>copyText(teamCode(state.team),'隊伍代碼已複製，傳給朋友吧 ✦'));
$('#bt-copy-link').addEventListener('click',()=>copyText(inviteLink(state.team),'邀請連結已複製，傳給朋友吧 ✦'));
$('#bt-friend-go').addEventListener('click',()=>{const ids=parseCode($('#bt-code').value);if(!ids){toast('代碼無法辨識，請確認有貼完整（例如 MEOW-13-50-2-6）');return;}startBattle(ids);});
const invite=new URLSearchParams(location.search).get('team');// opened from a friend's invite link
if(invite){$('#bt-code').value=invite;showTab('battle');toast('收到朋友的挑戰！選好你的隊伍，再按「挑戰朋友」');}
if(cards.length)renderBattleView();
