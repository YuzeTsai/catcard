// Plays thousands of fights with the real rules (site/engine.js). Checks fairness, that fights end, and that the page's replay matches the result.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=f=>readFileSync(new URL('../site/'+f,import.meta.url),'utf8'),ctx=vm.createContext({randomUnit:Math.random,console});
vm.runInContext(src('engine.js'),ctx);ctx.CARDS=JSON.parse(src('cards.json'));
vm.runInContext(`
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function team(r){const by=CARDS.filter(c=>c.rarity===r&&!c.gift),t=[];while(t.length<3){const c=rnd(by);if(!t.includes(c))t.push(c);}return t.map(c=>fighter(c));}
const best=(a,d)=>a.skills.filter(s=>ready(a,s)&&s.hit).sort((x,y)=>damage(a,d,y)-damage(a,d,x))[0],shield=a=>a.skills.filter(s=>s.guard&&ready(a,s)).sort((x,y)=>x.guard%1-y.guard%1)[0];
// how well each kind of player hits the timing ring: [perfect, good]
const HAND={random:[.12,.33],mash:[.3,.45],reader:[.45,.42],auto:[0,1]},grade=who=>{const u=Math.random(),[p,g]=HAND[who];return u<p?'perfect':u<p+g?'good':'miss';};
const duel={// how three kinds of player choose
 random:F=>{const a=F.me[F.mi];return rnd([...a.skills.filter(s=>ready(a,s)).map(s=>({s})),...[0,1,2].filter(i=>i!==F.mi&&F.me[i].hp>0).map(swap=>({swap})),...(F.bond>=100?[{ult:true}]:[])]);},
 mash:F=>F.bond>=100?{ult:true}:{s:best(F.me[F.mi],F.cpu[F.ci])},
 reader:F=>{const a=F.me[F.mi],d=F.cpu[F.ci],b=best(a,d),out=damage(a,d,b),inc=F.fresh?0:damage(d,a,F.intent);if(out>=d.hp)return{s:b};if(F.bond>=100)return{ult:true};
  const sub=[0,1,2].filter(i=>i!==F.mi&&F.me[i].hp>0).map(i=>({i,inc:inc?damage(d,F.me[i],F.intent,.8):0,e:edge(F.me[i],d)})).filter(x=>x.inc<F.me[x.i].hp).sort((x,y)=>x.inc-y.inc||y.e-x.e)[0],g=shield(a);
  if(inc&&!a.guard){if(sub&&sub.e>=edge(a,d)&&sub.inc<inc*.62)return{swap:sub.i};if(g&&inc>=Math.min(a.hp,a.max*.28))return{s:g};}
  return{s:b};}};
const boss={
 mash:X=>[X.me.map(f=>f.hp>0?best(f,X.b):null),null,X.bond>=100],
 random:X=>[X.me.map(f=>f.hp>0?rnd(f.skills.filter(s=>ready(f,s))):null),Math.random()<.3?[0,2]:null,Math.random()<.5],
 reader:X=>{const o=X.me.map(f=>f.hp>0?best(f,X.b):null),pot=X.me.reduce((n,f,i)=>n+(o[i]?damage(f,X.b,o[i]):0),0),ult=X.bond>=100&&(X.plan.big||X.b.hp<X.b.max/2);if(X.plan.big&&pot>=X.plan.need)return[o,null,ult];
  let swap=null,pos=X.pos;const cost=p=>X.me.reduce((n,f,i)=>f.hp>0&&isMarked(X,i,p)?n+threat(X,i,f.guard||(shield(f)?.45:0))+(threat(X,i,f.guard||(shield(f)?.45:0))>=f.hp?40:0):n,0);
  if(!X.plan.big)for(const [i,j] of [[0,1],[0,2],[1,2]]){const p=[...X.pos];[p[i],p[j]]=[p[j],p[i]];if(cost(p)<cost(pos)-2){pos=p;swap=[i,j];}}
  X.me.forEach((f,i)=>{if(f.hp>0&&isMarked(X,i,pos)&&!f.guard){const g=shield(f);if(g)o[i]=g;}});return[o,swap,ult];}};
function replay(X,b,ev){// the same steps boss.js animates must end at the engine's numbers
  for(const e of ev){
    if(e.t==='swap')[b.pos[e.i],b.pos[e.j]]=[b.pos[e.j],b.pos[e.i]];
    if(e.t==='ult'){b.hp-=e.dmg;if(e.u.heal)b.cats=b.cats.map((h,i)=>h>0?Math.min(X.me[i].max,h+Math.round(X.me[i].max*e.u.heal)):h);}
    if(e.t==='act'){b.hp=Math.max(0,b.hp-e.o.dmg);b.cats[e.i]=Math.min(X.me[e.i].max,b.cats[e.i]+e.o.heal);}
    if(e.t==='pull')b.pos=b.pos.map(p=>(p+1)%3);
    if(e.t==='boss')for(const h of e.hits)b.cats[h.i]=Math.max(0,b.cats[h.i]-h.dmg);
  }
  return b.hp===X.b.hp&&b.cats.every((h,i)=>h===X.me[i].hp)&&b.pos.every((p,i)=>p===X.pos[i]);
}
globalThis.playDuel=(who,r,n)=>{let win=0,turns=0,draws=0;for(let i=0;i<n;i++){const F=newFight(team(r),team(r));while(!F.result){playerMove(F,duel[who==='auto'?'mash':who](F),TIMING.attack[grade(who)]);if(!F.result)cpuMove(F,TIMING.defend[grade(who)]);}win+=F.result==='win';draws+=F.result==='draw';turns+=F.turns;}return{win:win/n*100,draws:draws/n*100,turns:turns/n};};
globalThis.playBoss=(who,r,k,n)=>{let win=0,turns=0,ok=true;for(let i=0;i<n;i++){const X=newBossFight(BOSSES[k],team(r));while(!X.result){const b={hp:X.b.hp,cats:X.me.map(f=>f.hp),pos:[...X.pos]},m=boss[who==='auto'?'mash':who](X),ev=bossRound(X,...m,TIMING.attack[grade(who)],TIMING.defend[grade(who)]);ok&&=replay(X,b,ev);}win+=X.result==='win';turns+=X.turns;}return{win:win/n*100,turns:turns/n,ok};};`,ctx);
const show=o=>`${o.win.toFixed(0)}% wins in ${o.turns.toFixed(0)} turns`;
for(const r of ['N','R','SR','SSR']){
  const [a,b,c,d]=['random','mash','reader','auto'].map(p=>ctx.playDuel(p,r,1000));
  console.log(`3v3 ${r}: random ${show(a)} | hardest hit ${show(b)} | reads the opponent ${show(c)} | automatic timing ${show(d)}`);
  assert.ok(d.win>40,'playing without the timing ring must stay viable');
  assert.ok(a.win<42&&b.win>45&&b.win<88&&c.win>80&&c.win>b.win+8,'thinking should pay, and nobody should be shut out');assert.ok(c.draws<2&&c.turns<22);
}
for(const k of [0,1,2])for(const r of ['N','SR','SSR']){
  const [a,b,c]=['random','mash','reader'].map(p=>ctx.playBoss(p,r,k,700));
  console.log(`boss ${k+1} ${r}: random ${show(a)} | hardest hit ${show(b)} | reads the boss ${show(c)}`);
  assert.ok(a.ok&&b.ok&&c.ok,'the replay must match the engine');assert.ok(c.win>60&&c.win>=b.win&&c.turns<20);
}
