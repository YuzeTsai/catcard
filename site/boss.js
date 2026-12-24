'use strict';
// Boss fights: pick a boss, give all three cats an order, watch it happen. Rules are in engine.js (newBossFight / bossRound).
// To use a real photo of your own vacuum, bathroom or clippers, replace the drawing in BOSS_ART with '<img src="assets/your-photo.jpg" alt="">'.
const EYES=(x1,x2,y,r=9)=>`<g class="eyes"><circle cx="${x1}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff"/><circle class="pupil" cx="${x1+2}" cy="${y+2}" r="${r*.5}" fill="#1b1b1b"/><circle class="pupil" cx="${x2-2}" cy="${y+2}" r="${r*.5}" fill="#1b1b1b"/><path class="brow" d="M${x1-r-3} ${y-r-7}L${x1+r} ${y-r-1}M${x2+r+3} ${y-r-7}L${x2-r} ${y-r-1}" stroke="#1b1b1b" stroke-width="4" stroke-linecap="round"/></g>`;
const BOSS_ART={
vacuum:`<svg viewBox="0 0 240 200"><path d="M150 72C176 20 226 34 214 88c-6 28-28 40-34 78" fill="none" stroke="#4d5566" stroke-width="15" stroke-linecap="round"/><path d="M150 72C176 20 226 34 214 88c-6 28-28 40-34 78" fill="none" stroke="#7c879c" stroke-width="5" stroke-dasharray="3 9"/><path d="M146 168h70l12 24h-92z" fill="#39404e"/><path d="M142 192h82" stroke="#f5b86a" stroke-width="4" stroke-dasharray="6 5"/><ellipse cx="88" cy="118" rx="74" ry="62" fill="#e2573f"/><path d="M18 104c10-40 40-52 70-52s62 14 70 52z" fill="#f27a5e"/><circle cx="46" cy="178" r="17" fill="#2b303a"/><circle cx="130" cy="178" r="17" fill="#2b303a"/><circle cx="46" cy="178" r="6" fill="#7c879c"/><circle cx="130" cy="178" r="6" fill="#7c879c"/>${EYES(66,112,98,12)}<path d="M62 138q26 -14 54 0q-6 20-27 20t-27-20z" fill="#3a1512"/><path d="M70 137l6 9 7-11 7 10 7-10 6 9" fill="#fff"/></svg>`,
bath:`<svg viewBox="0 0 240 200"><path d="M196 24c-26-14-44 4-44 26" fill="none" stroke="#aeb9c9" stroke-width="11" stroke-linecap="round"/><path d="M136 50h34l6 12h-46z" fill="#8b98ab"/><g stroke="#9fd4ff" stroke-width="4" stroke-linecap="round"><path d="M138 72l-5 18M153 74v20M168 72l5 18"/></g><path d="M28 112c0-46 40-66 70-66 40 0 58 26 88 40 22 10 30 32 26 54-4 30-34 44-94 44S28 156 28 112z" fill="#5aaee8"/><path d="M44 96c12-26 34-34 54-34" fill="none" stroke="#c9ebff" stroke-width="8" stroke-linecap="round"/><path d="M28 148c22 14 36-8 58 4s34-10 56 2 40-6 68-6c-2 30-34 42-92 42-54 0-86-14-90-42z" fill="#3d8fcb"/><g fill="#fff"><circle cx="40" cy="152" r="13"/><circle cx="60" cy="160" r="10"/><circle cx="194" cy="150" r="14"/><circle cx="176" cy="160" r="9"/></g>${EYES(84,134,108,13)}<ellipse cx="110" cy="142" rx="13" ry="10" fill="#1d4a6d"/></svg>`,
clipper:`<svg viewBox="0 0 240 200"><path d="M120 92L62 182c-8 12-26 4-22-12l44-92z" fill="#8f7bd8"/><path d="M120 92l58 90c8 12 26 4 22-12l-44-92z" fill="#a893ee"/><path d="M84 78C78 40 96 16 120 10c24 6 42 30 36 68l-20 26h-32z" fill="#dfe5ee"/><path d="M120 10v84" stroke="#8c97a8" stroke-width="4"/><path d="M96 34l22 14M144 34l-22 14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="100" r="10" fill="#5c667a"/><circle cx="120" cy="100" r="4" fill="#dfe5ee"/>${EYES(104,136,66,9)}<path d="M108 86q12 7 24 0" stroke="#1b1b1b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M92 14l28-14 28 14-8 8h-40z" fill="#2b2540"/><path d="M98 22h44" stroke="#f3d396" stroke-width="4"/></svg>`};
let K=null;
const bossBox=$('#boss-dialog'),bossStage=$('#boss-stage'),bossArt=$('#boss-art'),spotsEl=$('#boss-spots');
const bestHit=(X,i)=>{const f=X.me[i];return f.skills.filter(s=>s.hit&&ready(f,s)).sort((a,b)=>damage(f,X.b,b)-damage(f,X.b,a))[0];};
const posNow=()=>{const p=[...K.X.pos];if(K.swap)[p[K.swap[0]],p[K.swap[1]]]=[p[K.swap[1]],p[K.swap[0]]];return p;};
const bossSay=(...l)=>{$('#boss-log').innerHTML=l.filter(Boolean).join('<br>');};
function renderBossMenu(){
  $('#boss-list').innerHTML=BOSSES.map((b,i)=>{const n=state.boss?.[b.id]||0;return `<button class="boss-tile" data-boss="${i}" data-type="${b.type}">${BOSS_ART[b.id]}<span><b>${b.n}</b><small>${TYPE_ICON[b.type]}${b.type}・${'★'.repeat(i+1)}</small><small>${n?`已擊退 ${n} 次`:'還沒擊退過'}</small></span></button>`;}).join('');
}
function planText(X){
  if(X.plan.big)return`💥 ${X.def.big}！這回合合力打出 ${X.plan.need} 點就能打斷，否則全員挨打`;
  const who=X.def.lock?X.plan.marks.map(i=>X.me[i].card.name).join('、'):X.plan.marks.map(i=>SPOTS3[i]).join('、');
  return`🎯 盯上了${who}${X.plan.pull?'　➡ 會先吸走一格':''}`;
}
function paintBoss(){
  const X=K.X,pos=posNow(),locked=K.busy||!!X.result;
  paintPlate($('#plate-boss'),X.b);$('#plate-boss .pl-meta').textContent=`${TYPE_ICON[X.b.type]}${X.b.type}・${X.b.hp<=X.b.max/2?'火大了！':X.def.rule.split('：')[0]}`;paintBond(bossBox,X.bond,X.me);
  bossBox.classList.toggle('locked',locked);bossBox.classList.toggle('angry',X.b.hp<=X.b.max/2);
  $('#boss-plan').textContent=X.result?'':planText(X);$('#boss-plan').classList.toggle('danger',X.plan.big);
  const total=[0,1,2].reduce((n,i)=>n+(X.me[i].hp>0&&K.orders[i]?damage(X.me[i],X.b,K.orders[i]):0),0);
  spotsEl.innerHTML=[0,1,2].map(sp=>{
    const i=pos.indexOf(sp),f=X.me[i],hot=!X.result&&(X.plan.big||!X.def.lock&&X.plan.marks.includes(sp)),aimed=f.hp>0&&!X.result&&isMarked(X,i,pos),o=K.orders[i],g=f.guard||(o?.guard?(o.guard===1?.35:o.guard):0);
    return `<button class="spot ${hot?'hot':''} ${K.sel===i?'sel':''} ${K.swapping&&i!==K.sel?'target':''} ${f.hp?'':'ko'}" data-cat="${i}" data-type="${f.type}"><span class="spot-name">${SPOTS3[sp]}</span><span class="ar-mv"><img src="${thumb(f.card)}" alt="">${aimed?`<em class="aim">−${threat(X,i,g)}</em>`:''}</span><b>${f.card.name}</b><span class="bt-hp ${f.hp<f.max*.3?'low':''}"><i style="width:${f.hp/f.max*100}%"></i></span><small>${f.hp?`${f.hp}/${f.max}${f.guard?' 🍞':''}${f.weak>0?' ↓':''}${f.charge?' 🔥':''}`:'累了'}</small><span class="order">${f.hp&&o?(o.guard?'🍞 ':o.hit?'🐾 ':'✨ ')+o.n:'休息'}</span></button>`;}).join('');
  const f=X.me[K.sel];
  $('#boss-skills').innerHTML=f.hp?f.skills.map((s,i)=>moveButton(f,X.b,s,i,K.orders[K.sel]===s?'on':'')).join(''):'';
  $('#boss-swap').classList.toggle('on',K.swapping);$('#boss-swap').textContent=K.swapping?'選要交換的貓':K.swap?'⇄ 取消換位':'⇄ 換位子';
  $('#boss-go').textContent=X.plan.big?`一起上！（${total} / ${X.plan.need}）`:'一起上！';$('#boss-go').disabled=locked;$('#boss-swap').disabled=locked;
  if(K.deep){T.marks(locked?[]:[0,1,2].filter(sp=>{const i=pos.indexOf(sp);return X.me[i].hp>0&&isMarked(X,i,pos)}).map(sp=>X.plan.pull?(sp+1)%3:sp));fit3D(bossBox);}
}
// HP numbers under the cats while a round is being acted out (cats = what has been shown so far)
function paintSpots(cats){K.X.me.forEach((f,i)=>{const e=spotsEl.querySelector(`[data-cat="${i}"]`);if(!e)return;e.querySelector('.bt-hp i').style.width=`${cats[i]/f.max*100}%`;e.querySelector('small').textContent=`${cats[i]}/${f.max}`;});}
function freshOrders(){const X=K.X;K.shown=X.b.hp;K.cats=X.me.map(f=>f.hp);K.orders=[0,1,2].map(i=>X.me[i].hp>0?bestHit(X,i):null);K.swap=null;K.swapping=false;if(X.me[K.sel].hp<=0)K.sel=[0,1,2].find(i=>X.me[i].hp>0)??0;}
const catEl=i=>spotsEl.querySelector(`[data-cat="${i}"] .ar-mv`);
async function playBoss3D(){
  const X=K.X,run=K.run,gone=()=>!K||K.run!==run,{orders,swap,ult}=K,first=[0,1,2].find(i=>orders[i]?.hit&&X.me[i].hp>0);K.ult=false;K.swap=null;K.swapping=false;
  $('#boss-plan').textContent='';T.marks([]);bossBox.classList.add('locked');
  if(swap){const p=[...X.pos];[p[swap[0]],p[swap[1]]]=[p[swap[1]],p[swap[0]]];await T.slots(p);if(gone())return;}
  let g='good';if(first!==undefined&&!ult){bossSay('一起上！',beatOn?'圈圈縮到白線時，點一下！':'');g=await timing(bossBox,'boss','attack',820);if(gone())return;}
  const events=bossStrike(X,orders,swap,ult,TIMING.attack[g]);
  if(X.result==='win')wonBoss();
  let hp=K.shown;const cats=K.cats,plate=()=>{const real=X.b.hp;X.b.hp=hp;paintPlate($('#plate-boss'),X.b);X.b.hp=real;paintBond(bossBox,X.bond,X.me);paintSpots(cats);};
  for(const e of events){
    if(e.t==='ult'){bossSay(`全家福大招：${e.u.n}！`,e.u.d);setTimeout(()=>{if(!gone()){hp=Math.max(0,hp-e.dmg);popAt(bossBox,'boss',`-${e.dmg}`,'dmg big');plate();}},2650);await T.family(['cat0','cat1','cat2'],'boss',e.u.n);if(e.u.heal)X.me.forEach((f,i)=>{cats[i]=f.hp;});T.layout('boss',false);}
    else if(e.t==='act'){
      const f=X.me[e.i],{s,o}=e,id='cat'+e.i;bossSay(`${f.card.name} 使出「${s.n}」！`,effects(o));
      if(s.ex){cutIn(f.card,s.n);await T.spotlight(id);if(gone())return;}
      if(o.dmg){const w=Math.min(1,o.dmg/34+(s.ex?.25:0));await T.windup(id,'boss',moveStyle(f,s));if(gone())return;const hit=T.impact(id,'boss',moveStyle(f,s),o,w,g);await sleep(120);hp=Math.max(0,hp-o.dmg);popAt(bossBox,'boss',`-${o.dmg}`,w>.5?'dmg big':'dmg',.6+Math.random()*.4);plate();await hit;await Promise.race([T.goHome(id),sleep(160)]);}
      else await T.aura(id,s.guard?'guard':s.charge?'charge':s.heal?'heal':'weak');
      if(o.heal){cats[e.i]=Math.min(f.max,cats[e.i]+o.heal);popAt(bossBox,id,`+${o.heal}`,'heal');plate();}
    }
    if(gone())return;
  }
  if(!X.result){
    const big=X.plan.big,broken=big&&X.total>=X.plan.need,marked=[0,1,2].filter(i=>X.me[i].hp>0&&isMarked(X,i));g='good';
    if(!broken&&!X.stunned){
      if(X.plan.pull){bossSay('好強的吸力！大家被吸得往右移了一格。');FX.sfx('whoosh');T.shake(.4);await T.slots(X.pos.map(p=>(p+1)%3),.5);if(gone())return;}
      bossSay(big?`${X.b.card.name} ${X.def.big}！`:`${X.b.card.name} ${X.def.hit}！`,marked.length&&beatOn?'看準圈圈，點一下閃開！':'');
      const wind=T.bossStrike(marked,big);if(marked.length)g=await timing(bossBox,'cat'+marked[0],'defend',big?1000:860);await wind;if(gone())return;
    }
    for(const e of bossAnswer(X,TIMING.defend[g])){
      if(e.t==='broken'){bossSay(`打斷成功！${X.b.card.name} 一個踉蹌，沒力氣了。`);await T.stumble();}
      else if(e.t==='stun'){bossSay(`${X.b.card.name} 看呆了，忘記出手。`);await sleep(800);}
      else if(e.t==='boss'){const land=T.bossLand(e.hits,e.big);await sleep(210);for(const h of e.hits){cats[h.i]=Math.max(0,cats[h.i]-h.dmg);popAt(bossBox,'cat'+h.i,`-${h.dmg}`,h.blocked||g==='perfect'?'dmg blocked':'dmg big');}FX.buzz(e.big?[60,30,60]:30);plate();await land;if(!e.hits.length)bossSay('撲了個空！');const out=e.hits.filter(h=>h.ko);if(out.length){bossSay(out.map(h=>`${X.me[h.i].card.name} 累了，先去休息。`).join(''));await Promise.all(out.map(h=>T.tired('cat'+h.i)));T.wide();}}
      if(gone())return;
    }
  }else{bossSay(`${X.b.card.name} 撐不住了！`);await T.tired('boss');if(gone())return;}
  K.busy=false;freshOrders();paintBoss();if(X.result)bossEnd();
}
function wonBoss(){const X=K.X;state.wins++;(state.boss??={})[X.def.id]=(state.boss[X.def.id]||0)+1;save();K.prize=grantGameReward(K.date);}
async function playBoss(){
  if(!K||K.busy||K.X.result)return;const X=K.X,run=K.run,gone=()=>!K||K.run!==run;K.busy=true;if(K.deep)return playBoss3D();
  const before={hp:X.b.hp,cats:X.me.map(f=>f.hp),pos:[...X.pos]},ult=K.ult,orders=K.orders,swap=K.swap,events=bossRound(X,orders,swap,ult);K.ult=false;
  if(X.result==='win')wonBoss();
  // act it out from the "before" picture
  const after={hp:X.b.hp,cats:X.me.map(f=>f.hp),pos:X.pos};X.b.hp=before.hp;X.me.forEach((f,i)=>{f.hp=before.cats[i];});X.pos=before.pos;
  const nextPlan=X.plan,result=X.result;X.result='…';K.swap=null;
  const paint=()=>{paintBoss();$('#boss-plan').textContent='';};
  for(const e of events){
    if(gone())break;
    if(e.t==='swap'){[X.pos[e.i],X.pos[e.j]]=[X.pos[e.j],X.pos[e.i]];FX.sfx('swap');paint();}
    else if(e.t==='ult'){bossSay(`全家福大招：${e.u.n}！`);await familyPhoto($('#boss-cut'),X.me,e.u);if(gone())break;X.b.hp-=e.dmg;if(e.u.heal)X.me.forEach(f=>{if(f.hp>0)f.hp=Math.min(f.max,f.hp+Math.round(f.max*e.u.heal));});FX.sfx('big');FX.shake(bossStage,16,500);FX.burst(bossArt,{n:90,power:560,size:10,life:1.3,colors:['#ffd27a','#fff','#ff9eb5','#d7ed8b']});pop(bossArt,`-${e.dmg}`,'dmg big');paint();await sleep(500);}
    else if(e.t==='act'){
      const f=X.me[e.i],o=e.o;bossSay(`${f.card.name} 使出「${e.s.n}」！`,effects(o));
      if(o.dmg){await strike(catEl(e.i),bossArt,o,{type:f.type,weight:Math.min(.6,o.dmg/38+(e.s.ex?.15:0)),stage:bossStage});if(gone())break;X.b.hp=Math.max(0,X.b.hp-o.dmg);}
      else{FX.sfx(e.s.guard?'guard':e.s.weak?'weak':e.s.charge?'charge':'heal');await FX.anim(catEl(e.i),[{transform:'none'},{transform:e.s.guard?'scale(1.12,.86) translateY(8px)':'translateY(-12px)'},{transform:'none'}],{duration:340});if(gone())break;}
      if(o.heal){pop(catEl(e.i).parentNode,`+${o.heal}`,'heal');f.hp=Math.min(f.max,f.hp+o.heal);}
      paint();await sleep(90);
    }else if(e.t==='broken'){bossSay(`打斷成功！${X.b.card.name} 一個踉蹌，沒力氣了。`);FX.sfx('SSR');FX.burst(bossArt,{n:60,power:460,size:9,life:1.1});await FX.anim(bossArt,[{transform:'none'},{transform:'rotate(-24deg) translateY(30px)'},{transform:'rotate(18deg) translateY(24px)'},{transform:'none'}],{duration:900});}
    else if(e.t==='stun'){bossSay(`${X.b.card.name} 看呆了，忘記出手。`);await sleep(700);}
    else if(e.t==='pull'){bossSay('好強的吸力！大家被吸得往右移了一格。');FX.sfx('tear');FX.shake(bossStage,5,420);await FX.anim(spotsEl,[{transform:'none'},{transform:'translateX(26px) skewX(-5deg)'},{transform:'none'}],{duration:420});if(gone())break;X.pos=X.pos.map(p=>(p+1)%3);paint();await sleep(260);}
    else if(e.t==='boss'){
      bossSay(e.big?`${X.b.card.name} ${X.def.big}！`:`${X.b.card.name} ${X.def.hit}！`,e.hits.length?'':'撲了個空！');FX.sfx(e.big?'charge':'omen');
      await FX.anim(bossArt,[{transform:'none'},{transform:'translateY(-22px) scale(1.06)',offset:.55},{transform:`translateY(70px) scale(${e.big?1.35:1.18})`}],{duration:e.big?620:420});if(gone())break;
      FX.sfx(e.hits.length?'big':'soft');FX.buzz(e.big?[60,30,60]:30);if(e.hits.length)FX.shake(bossStage,e.big?18:9,e.big?560:320);
      for(const h of e.hits){const el=catEl(h.i);X.me[h.i].hp=Math.max(0,X.me[h.i].hp-h.dmg);pop(el.parentNode,`-${h.dmg}`,h.blocked?'dmg blocked':'dmg big');FX.burst(el,{n:h.blocked?8:20,colors:h.blocked?['#e8c98f','#fff']:SPARK[X.b.type]});FX.anim(el,[{filter:'brightness(3)',transform:'none'},{transform:'translateY(16px) rotate(7deg)'},{filter:'none',transform:'none'}],{duration:340});}
      await FX.anim(bossArt,[{transform:'translateY(70px) scale(1.15)'},{transform:'none'}],{duration:320});if(gone())break;paint();if(e.hits.some(h=>h.ko)){FX.sfx('ko');bossSay(e.hits.filter(h=>h.ko).map(h=>`${X.me[h.i].card.name} 累了，先去休息。`).join(''));await sleep(600);}else await sleep(160);
    }
  }
  X.b.hp=after.hp;X.me.forEach((f,i)=>{f.hp=after.cats[i];});X.pos=after.pos;X.plan=nextPlan;X.result=result;
  if(gone())return;K.busy=false;freshOrders();paintBoss();
  if(X.result)bossEnd();
}
function bossEnd(){
  const win=K.X.result==='win',r=K.prize;
  bossSay(win?`${K.X.def.n}被趕回去了！🎉${r==='ok'?' 抽卡券 +1。':r==='quota'?' 今天的 3 次獎勵已經領完，這場是練習賽。':''}`:'這次被牠得逞了。被盯上的貓可以縮成麵包，或和隊友換位子。');
  FX.music(null);FX.sfx(win?'win':'lose');if(K.deep&&win)T.cheer([0,1,2].filter(i=>K.X.me[i].hp>0).map(i=>'cat'+i));bossBox.classList.add('over',win?'won':'lost');
  if(win&&!K.deep){FX.burst(bossArt,{n:130,power:680,size:10,life:1.9,colors:['#d7ed8b','#f5d18e','#ff9eb5','#a7f5ff','#fff']});FX.anim(bossArt,[{transform:'none',opacity:1},{transform:'translate(260px,40px) rotate(50deg)',opacity:0}],{duration:900});bossArt.classList.add('gone');}
  $('#boss-again').hidden=false;fit3D(bossBox);
}
async function startBoss(n){
  ensureDaily();const def=BOSSES[n],aura=activeAura(),me=myTeam().map(id=>fighter(cards.find(c=>c.id===id),aura));
  K={X:newBossFight(def,me),n,sel:0,orders:[],swap:null,swapping:false,ult:false,busy:true,deep:false,date:taipeiDate(),run:(K?.run||0)+1};
  bossBox.classList.remove('over','won','lost','three');bossArt.classList.remove('gone');bossArt.innerHTML=BOSS_ART[def.id];$('#boss-title').textContent=def.n;$('#plate-boss').innerHTML=plateHTML(false);$('#boss-cut').hidden=true;$('#boss-again').hidden=true;
  freshOrders();paintBoss();if(!bossBox.open)bossBox.showModal();
  bossSay(def.intro,def.rule);
  const run=K.run,gone=()=>!K||K.run!==run,t=await open3D(bossBox,me.map(f=>f.card));if(gone())return;FX.music('boss');
  if(t)bossBox.querySelector('.ar-hud').prepend(spotsEl);else bossStage.append(spotsEl);// under the cats in 3D, over the stage otherwise
  if(t){K.deep=true;for(let i=0;i<3;i++){await T.seatCat('cat'+i,me[i].card,.6);T.actors['cat'+i].slot=i;}const a=await T.seatBoss(BOSS_ART[def.id],def.type);if(gone())return;a.g.visible=false;T.layout('boss');fit3D(bossBox);T.start();await T.bossEnter();}
  else{FX.sfx('omen');await FX.anim(bossArt,[{transform:'translateY(-160px) scale(.6)',opacity:0},{transform:'translateY(12px) scale(1.06)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:700});}
  if(gone())return;K.busy=false;paintBoss();
}
spotsEl.addEventListener('click',e=>{
  const b=e.target.closest('[data-cat]');if(!b||!K||K.busy||K.X.result)return;const i=Number(b.dataset.cat);
  if(K.swapping&&i!==K.sel){K.swap=[K.sel,i];K.swapping=false;FX.sfx('swap');}else if(K.X.me[i].hp>0){K.sel=i;FX.sfx('tap');}
  paintBoss();
});
$('#boss-skills').addEventListener('click',e=>{const b=e.target.closest('[data-skill]');if(!b||!K||K.busy||K.X.result)return;K.orders[K.sel]=K.X.me[K.sel].skills[Number(b.dataset.skill)];FX.sfx('tap');paintBoss();});
$('#boss-swap').addEventListener('click',()=>{if(!K||K.busy)return;if(K.swap)K.swap=null;else K.swapping=!K.swapping;paintBoss();});
$('#boss-go').addEventListener('click',playBoss);
$('#boss-dialog .ult-btn').addEventListener('click',()=>{if(K&&!K.busy&&K.X.bond>=100){K.ult=true;playBoss();}});
$('#boss-again').addEventListener('click',()=>startBoss(K.n));
$('#close-boss').addEventListener('click',()=>bossBox.close());
bossBox.addEventListener('close',()=>{if(K&&!bossBox.open){K.run++;FX.music(null);T?.stop();}renderBossMenu();});
$('#boss-list').addEventListener('click',e=>{const b=e.target.closest('[data-boss]');if(b)startBoss(Number(b.dataset.boss));});
renderBossMenu();
