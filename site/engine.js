'use strict';
// Battle rules only: no page, no timing. battle.js and boss.js draw what happens here, and scripts/test-battle.mjs plays thousands of fights with it.
// Types counter each other (皮 > 懶 > 萌 > 皮). Every cat has 喵喵拳 and 縮成麵包, a few skills from its type's pool (more for higher rarity),
// and SSR / SEC cats carry an exclusive skill defined as `ex` in cards.json.
// Skill fields: hit (power), heal, guard (share of the next hit that still lands), weak (foe deals 30% less for 2 turns),
// charge (next hit x1.6), drain (heal share of damage), pierce (ignores type and shield).
const TYPE_ICON={萌:'💗',懶:'💤',皮:'⚡'};
const BEATS={皮:'懶',懶:'萌',萌:'皮'};
const BASE={N:[28,10,4],R:[30,11,4],SR:[33,11,5],SSR:[37,12,5],SEC:[38,12,6]};// mood (hp), cuteness (atk), fluff shield (def)
const SKILL_COUNT={N:1,R:2,SR:3,SSR:3,SEC:3};
const RARITIES=['N','R','SR','SSR','SEC'];
const BASIC={n:'喵喵拳',hit:8};
const LOAF={n:'縮成麵包',guard:.45};// everyone can hide; pays off when you read the opponent right
const POOL={
萌:[{n:'撒嬌攻勢',hit:13},{n:'水汪汪大眼',weak:1},{n:'呼嚕按摩',heal:6},{n:'蹭蹭小腿',hit:10,drain:.5},{n:'賣萌護體',guard:1},{n:'歪頭殺',hit:15},{n:'軟萌蓄力',charge:1},{n:'奶音喵喵',weak:1,heal:3},{n:'愛心光波',hit:14},{n:'肉球連拍',hit:12}],
懶:[{n:'裝睡',guard:1},{n:'攤成貓餅',heal:7},{n:'泰山壓頂',hit:14},{n:'打哈欠',weak:1},{n:'沙發深陷',guard:1,heal:3},{n:'曬太陽充電',heal:5,charge:1},{n:'懶洋洋拳',hit:12},{n:'睡意蔓延',weak:1,hit:6},{n:'伸懶腰',charge:1},{n:'窩著吸精氣',hit:9,drain:.7}],
皮:[{n:'打翻杯子',hit:15},{n:'衝刺跑酷',hit:13},{n:'咬咬手',hit:9,drain:.6},{n:'飛撲',hit:17},{n:'夜間狂奔',charge:1},{n:'抓沙發',hit:12},{n:'躲進紙箱',guard:1},{n:'突然發瘋',hit:16},{n:'瞪眼',weak:1},{n:'偷吃零食',heal:6}]};
function pickSkills(card){// deterministic per card, so a card always has the same moves
  const pool=POOL[card.type]||POOL.萌;
  const picked=pool.map((s,i)=>[Math.imul(card.id*9301+i*49297+233280,2654435761)>>>0,s]).sort((a,b)=>a[0]-b[0]).slice(0,SKILL_COUNT[card.base||card.rarity]).map(x=>x[1]);
  return [BASIC,LOAF,...picked,...(card.ex?[{...card.ex,ex:1}]:[])];
}
function fighter(card,aura={}){// aura: your companion's team bonus (see story.js)
  const [hp,atk,def]=BASE[card.base||card.rarity],a=(card.id*7)%3-1,b=(card.id*5)%3-1,max=hp+a*2+(aura.hp||0);
  return{card,type:card.type||'萌',max,hp:max,atk:atk+a+(aura.atk||0),def:def+b+(aura.def||0),hb:aura.hb||0,adv:aura.adv||1.5,skills:pickSkills(card),cd:new Map(),guard:0,weak:0,charge:false};
}
const ready=(f,s)=>!(f.cd.get(s)>0);
function tick(f){for(const [s,v] of f.cd)if(v>0)f.cd.set(s,v-1);}
const edge=(a,d,s={})=>s.pierce?1:BEATS[a.type]===d.type?a.adv:BEATS[d.type]===a.type?.7:1;
function damage(a,d,s,guard=d.guard,k=1){// what this hit would do right now; k = timing bonus (see TIMING)
  if(!s.hit)return 0;
  let x=s.hit*a.atk/10*edge(a,d,s);if(a.charge)x*=1.6;if(a.weak>0)x*=.7;if(!s.pierce)x-=d.def*.6;x*=k;
  x=Math.max(2,Math.min(Math.round(x),Math.round(d.max*.7)));// never more than 70% of max in one hit
  return guard&&!s.pierce?Math.max(1,Math.round(x*guard)):x;
}
// Tap as the ring closes: your hits get stronger, and the opponent's hits are dodged.
const TIMING={attack:{perfect:1.3,good:1.12,miss:1},defend:{perfect:.5,good:.78,miss:1}};
function useSkill(a,d,s,k=1){
  const o={dmg:0,heal:0,mult:s.hit?edge(a,d,s):1,blocked:false,notes:[]};
  if(s.hit){
    o.dmg=damage(a,d,s,d.guard,k);if(a.charge){a.charge=false;o.notes.push('蓄力爆發！');}
    if(d.guard&&!s.pierce){d.guard=0;o.blocked=true;o.notes.push('被擋下大半！');}
    d.hp=Math.max(0,d.hp-o.dmg);
    if(s.drain){const h=Math.min(Math.round(o.dmg*s.drain),a.max-a.hp);a.hp+=h;o.heal+=h;}
  }
  if(s.heal){const h=Math.min(s.heal+a.hb,a.max-a.hp);a.hp+=h;o.heal+=h;}
  if(s.guard){a.guard=s.guard===1?.35:s.guard;o.notes.push('擺出防禦姿勢');}
  if(s.weak){d.weak=2;o.notes.push('對手氣勢下降');}
  if(s.charge){a.charge=true;o.notes.push('正在蓄力');}
  if(a.weak>0)a.weak--;
  if(s!==BASIC)a.cd.set(s,s.ex||!s.hit&&s!==LOAF?3:2);// exclusive and non-attack moves rest longer
  return o;
}
function cpuPick(f){
  const ok=f.skills.filter(s=>ready(f,s)&&s!==LOAF);
  if(f.hp<f.max*.4){const h=ok.filter(s=>s.heal);if(h.length&&randomUnit()<.7)return h[Math.floor(randomUnit()*h.length)];}
  const hits=ok.filter(s=>s.hit).sort((a,b)=>b.hit-a.hit);
  return hits.length&&randomUnit()<.7?hits[0]:ok[Math.floor(randomUnit()*ok.length)];
}
// ---- 3 v 3. The opponent decides one step ahead (F.intent) and shows it, so guarding and swapping are choices, not guesses. ----
const FOE={hp:1.35,atk:1.45};// tuned with scripts/test-battle.mjs: tapping at random ~10%, always hitting hardest ~70%, reading the opponent ~95%
const alive=t=>t.some(f=>f.hp>0),nextUp=(t,i)=>t[i].hp>0?i:t.findIndex(f=>f.hp>0);
function newFight(me,cpu){for(const f of cpu){f.max=f.hp=Math.round(f.max*FOE.hp);f.atk*=FOE.atk;}const F={me,cpu,mi:0,ci:0,bond:0,turns:0,fresh:false,result:null};F.intent=cpuPick(cpu[0]);return F;}
const gain=(F,n)=>{F.bond=Math.min(100,F.bond+n);};
function finale(team){// the team's make-up decides the finisher
  const kinds=new Set(team.map(f=>f.type)).size;
  return kinds===1?{n:'同心協力',share:.75,d:'三隻同屬性：一口氣造成巨大傷害'}:kinds===3?{n:'三色全家福',share:.4,heal:.35,d:'三種屬性：傷害，並讓全隊恢復精神'}:{n:'默契合照',share:.5,stun:true,d:'傷害，並讓對手忘記原本想做的事'};
}
// move: {s: skill} | {swap: index} | {ult: true}. Returns what happened, for the page to act out.
function playerMove(F,move,k=1){
  const a=F.me[F.mi],d=F.cpu[F.ci],e={who:'me',from:F.mi,at:F.ci,o:{dmg:0,heal:0,mult:1,notes:[]}};
  if(move.ult){
    const u=finale(F.me);F.bond=0;e.ult=u;e.o.dmg=Math.min(d.hp,Math.round(d.max*u.share));d.hp-=e.o.dmg;
    if(u.heal)for(const f of F.me)if(f.hp>0)f.hp=Math.min(f.max,f.hp+Math.round(f.max*u.heal));
    if(u.stun)F.fresh=true;
  }else if(move.swap!==undefined){F.mi=move.swap;F.me[F.mi].guard||=.8;e.swap=move.swap;gain(F,6);}
  else{e.s=move.s;e.o=useSkill(a,d,move.s,k);if(k>1.2)gain(F,5);if(e.o.dmg)gain(F,e.o.mult>1?20:11);}
  F.turns++;
  if(!d.hp){e.ko=true;if(!alive(F.cpu))F.result='win';else{F.ci=nextUp(F.cpu,F.ci);F.fresh=true;}}// a newcomer needs a moment to look around
  return e;
}
function cpuMove(F,k=1){
  const a=F.cpu[F.ci],d=F.me[F.mi],e={who:'cpu',from:F.ci,at:F.mi,s:F.intent,o:null};
  if(F.fresh){F.fresh=false;e.skip=true;}
  else{e.o=useSkill(a,d,F.intent,k);if(e.o.dmg)gain(F,(k<.6?10:0)+(e.o.blocked?24:e.o.mult<1?18:9));}
  if(!d.hp){e.ko=true;if(!alive(F.me))F.result='lose';else F.mi=nextUp(F.me,F.mi);}
  if(!F.result&&F.turns>=60)F.result='draw';
  F.me.forEach(tick);tick(F.cpu[F.ci]);F.intent=cpuPick(F.cpu[F.ci]);
  return e;
}

// ---- Boss: all three cats at once. The boss marks spots (or cats) first; you assign one move per cat, may trade two places, then everything happens. ----
const SPOTS3=['沙發上','桌子下','櫃子頂'];
const BOSSES=[
{id:'vacuum',n:'吸塵器大魔王',type:'皮',intro:'轟隆轟隆，牠又從櫃子裡跑出來了。',rule:'吸力：有箭頭的回合，大家會先被吸得往右移一格，再挨打。',pull:true,hit:'呼嚕嚕地吸了過來',big:'馬力全開'},
{id:'bath',n:'洗澡水怪',type:'懶',intro:'浴室的門，怎麼關起來了……',rule:'濕答答：被潑到的貓，兩回合內萌力下降。',wet:true,hit:'嘩啦一聲潑過來',big:'水龍頭開到最大'},
{id:'clipper',n:'指甲剪伯爵',type:'萌',intro:'喀嚓、喀嚓，聲音越來越近。',rule:'鎖定：牠盯上的是貓，不是位置，換位子也躲不掉。',lock:true,soft:-2,hit:'喀嚓一聲剪了下來',big:'同時抓起所有的手手'}];
const TUNE={hp:236,step:44,atk:10,atkStep:.8,hit:20,big:30,need:11};
function newBossFight(def,me){
  const tier=me.reduce((n,f)=>n+Math.min(3.4,RARITIES.indexOf(f.card.base||f.card.rarity)),0)/3,hp=Math.round(TUNE.hp+tier*TUNE.step);
  const X={def,tier,me,pos:[0,1,2],bond:0,turns:0,result:null,quiet:0,b:{card:{name:def.n},type:def.type,max:hp,hp,atk:TUNE.atk+tier*TUNE.atkStep,def:3,adv:1.5,hb:0,guard:0,weak:0,charge:false,cd:new Map()}};
  X.plan=bossPlan(X);return X;
}
function bossPlan(X){
  const live=[0,1,2].filter(i=>X.me[i].hp>0),angry=X.b.hp<=X.b.max/2,pick=a=>a.splice(Math.floor(randomUnit()*a.length),1)[0];
  if(angry&&X.quiet>=2){X.quiet=0;return{big:true,need:Math.round(live.length*(TUNE.need+X.tier*1.4)),power:TUNE.big,marks:[]};}
  if(angry)X.quiet++;
  const from=X.def.lock?[...live]:[0,1,2],marks=[];for(let i=0;i<(angry?2:1)&&from.length;i++)marks.push(pick(from));
  return{big:false,power:TUNE.hit+(X.def.soft||0),marks,pull:!!X.def.pull&&X.turns%2===1};
}
const isMarked=(X,i,pos=X.pos)=>{if(X.plan.big)return true;if(X.def.lock)return X.plan.marks.includes(i);const at=X.plan.pull?(pos[i]+1)%3:pos[i];return X.plan.marks.includes(at);};
const threat=(X,i,guard=X.me[i].guard)=>damage(X.b,X.me[i],{hit:X.plan.power},guard);
// A round has two halves, so the page can ask for timing before each: bossStrike (your cats act), then bossAnswer (the boss acts, unless it is gone).
// orders: one skill per cat (null for a tired one); swap: [i,j] or null; ult: true to open with the finisher
function bossStrike(X,orders,swap,ult,k=1){
  const ev=[],b=X.b;X.total=0;X.stunned=false;
  if(swap){const [i,j]=swap;[X.pos[i],X.pos[j]]=[X.pos[j],X.pos[i]];ev.push({t:'swap',i,j});}
  if(ult&&X.bond>=100){const u=finale(X.me);X.bond=0;const dmg=Math.min(b.hp,Math.round(b.max*u.share*.28));b.hp-=dmg;X.total+=dmg;if(u.heal)for(const f of X.me)if(f.hp>0)f.hp=Math.min(f.max,f.hp+Math.round(f.max*u.heal));X.stunned=!!u.stun;ev.push({t:'ult',u,dmg});}
  for(let i=0;i<3&&b.hp>0;i++){const f=X.me[i],s=orders[i];if(f.hp<=0||!s)continue;const o=useSkill(f,b,s,k);X.total+=o.dmg;if(o.dmg)gain(X,o.mult>1?8:5);ev.push({t:'act',i,s,o});}
  X.turns++;if(b.hp<=0){X.result='win';ev.push({t:'win'});}
  return ev;
}
function bossAnswer(X,k=1){
  const ev=[],b=X.b;if(X.result)return ev;
  if(X.plan.big&&X.total>=X.plan.need){gain(X,25);b.weak=2;ev.push({t:'broken',total:X.total});}
  else if(X.stunned)ev.push({t:'stun'});
  else{
    if(X.plan.pull){X.pos=X.pos.map(p=>(p+1)%3);ev.push({t:'pull'});}
    const plan=X.plan;X.plan={...plan,pull:false};// already moved
    const hits=[0,1,2].filter(i=>X.me[i].hp>0&&isMarked(X,i)).map(i=>{const f=X.me[i],dmg=damage(b,f,{hit:plan.power},f.guard,k),blocked=!!f.guard;f.guard=0;f.hp=Math.max(0,f.hp-dmg);if(X.def.wet&&!blocked&&k>.6)f.weak=2;gain(X,(k<.6?6:0)+(blocked?16:6));return{i,dmg,blocked,ko:!f.hp,mult:edge(b,f)};});
    ev.push({t:'boss',big:plan.big,hits});if(b.weak>0)b.weak--;
  }
  if(!alive(X.me))X.result='lose';else if(X.turns>=25)X.result='draw';
  X.me.forEach(tick);if(!X.result)X.plan=bossPlan(X);
  return ev;
}
const bossRound=(X,orders,swap,ult,k=1,k2=1)=>[...bossStrike(X,orders,swap,ult,k),...bossAnswer(X,k2)];
