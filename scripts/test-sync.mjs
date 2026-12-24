// Runs the real app.js + merge.js + cloud.js for several fake devices against one fake Firestore. No dependencies: node scripts/test-sync.mjs
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=f=>readFileSync(new URL('../site/'+f,import.meta.url),'utf8');
const APP=src('app.js'),CARDS=src('cards.json');
const CLOUD=`(()=>{${src('merge.js').replace(/^export /gm,'')}\n${src('cloud.js').replace(/^import .*$/gm,'')}\nglobalThis.sync=sync;})();`;

const server={docs:{},ver:{}};
const device=()=>({store:new Map(),tabs:[]});
class El{constructor(){this.style={};this.dataset={};this.classList={add(){},remove(){},toggle(){}};this.on={};}addEventListener(t,f){this.on[t]=f;}querySelectorAll(){return[];}close(){}showModal(){}scrollIntoView(){}}
async function openTab(dev,uid,opt={}){
  const els={},on={},net={mode:'ok'},tab={net,on};if(!opt.fresh&&!dev.store.size)dev.store.set('meowverse-collection-v1','{"owned":{}}');// not a first visit, so no welcome tickets
  const el=k=>els[k]??=new El();
  const localStorage={getItem:k=>dev.store.get(k)??null,setItem(k,v){const oldValue=dev.store.get(k)??null;dev.store.set(k,String(v));for(const t of dev.tabs)if(t!==tab&&!t.frozen)t.on.storage?.forEach(f=>f({key:k,oldValue,newValue:String(v)}));}};
  const listen=(t,f)=>(on[t]??=[]).push(f);
  const doc={querySelector:el,querySelectorAll:()=>[],getElementById:el,addEventListener:listen,dispatchEvent:e=>on[e.type]?.forEach(f=>f(e)),hidden:false};
  const runTransaction=async(_,fn)=>{
    if(net.mode==='offline')throw new Error('offline');
    for(;;){
      let write;const ver=server.ver[uid]||0;
      await fn({get:async()=>({exists:()=>!!server.docs[uid],data:()=>server.docs[uid]}),set:(_,d)=>{write=d;}});
      if(net.during){const f=net.during;net.during=null;await f();}
      if((server.ver[uid]||0)!==ver)continue;
      if(write){server.docs[uid]=write;server.ver[uid]=ver+1;}
      if(net.mode==='lostAck')throw new Error('answer lost');
      return;
    }
  };
  let auth;
  const DateX=class extends Date{static now(){return Date.now()+(opt.clock||0);}};
  const ctx=vm.createContext({console:{error(){}},localStorage,document:doc,navigator:{},crypto,TextEncoder,TextDecoder,btoa,atob,Event,Intl,Date:DateX,
    fetch:async()=>({ok:true,json:async()=>JSON.parse(CARDS)}),setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},requestAnimationFrame(){},scrollTo(){},
    addEventListener:listen,location:{reload(){tab.reloaded=true;},search:''},
    initializeApp(){},getAuth(){},getFirestore(){},doc(){},GoogleAuthProvider:class{},signInWithPopup(){},signOut:async()=>auth(null),onAuthStateChanged:(_,f)=>{auth=f;},runTransaction});
  ctx.window=ctx;dev.tabs.push(tab);
  vm.runInContext(APP,ctx);vm.runInContext(CLOUD,ctx);
  await new Promise(setImmediate);
  tab.run=code=>vm.runInContext(code,ctx);
  tab.get=()=>JSON.parse(tab.run('JSON.stringify(state)'));
  tab.gift=()=>tab.run(`for(const c of cards)if(c.gift&&!state.owned[c.id])state.owned[c.id]=1;save()`);
  tab.sync=async()=>{await tab.run('sync()');for(let i=0;i<4;i++)await new Promise(setImmediate);};// also wait for a sync that was already running
  tab.login=async()=>{auth({uid,displayName:uid});await tab.sync();};
  tab.close=()=>{dev.tabs=dev.tabs.filter(t=>t!==tab);};
  return tab;
}
const cloud=uid=>JSON.parse(Buffer.from(server.docs[uid].data,'base64').toString());
const EARN='state.tickets++;save()',pack=(...ids)=>`state.tickets--;state.packs++;for(const i of [${ids}])state.owned[i]=(state.owned[i]||0)+1;save()`;
const chore=id=>`(()=>{ensureDaily();const d=state.daily;if(d.tasks.includes('${id}'))return;d.tasks.push('${id}');state.tickets++;if(d.tasks.length===3&&!d.bonus){d.bonus=true;state.tickets++;}save();})()`;
let n=0;const test=async(name,fn)=>{await fn('user'+ ++n);console.log('ok',name);};
const pair=async uid=>{const A=await openTab(device(),uid),B=await openTab(device(),uid);await A.login();await B.login();return[A,B];};

await test('a dropped connection at sign-in never overwrites the cloud',async u=>{
  const A=await openTab(device(),u);A.run('state.packs=200;state.owned={1:50,2:9};state.tickets=4;save()');await A.login();
  const B=await openTab(device(),u);B.net.mode='offline';await B.login();B.run(chore('food'));await B.sync();
  assert.equal(cloud(u).packs,200);
  B.net.mode='ok';await B.sync();
  assert.equal(B.get().packs,200);assert.equal(cloud(u).owned[1],50);assert.deepEqual(cloud(u).daily.tasks,['food']);
});
await test('spent tickets stay spent, separate earnings add up',async u=>{
  const [A,B]=await pair(u);A.run('state.tickets=5;save()');await A.sync();await B.sync();assert.equal(B.get().tickets,5);
  for(let i=0;i<5;i++)A.run(pack(1,2,3));await A.sync();B.run(EARN);await B.sync();await A.sync();
  assert.equal(B.get().tickets,1);assert.equal(A.get().tickets,1);assert.equal(B.get().packs,5);
});
await test('traded duplicates do not come back',async u=>{
  const [A,B]=await pair(u);A.run('state.owned={7:6};save()');await A.sync();await B.sync();
  A.run('state.owned[7]-=5;state.tickets++;save()');await A.sync();await B.sync();
  assert.equal(B.get().owned[7],1);assert.equal(B.get().tickets,1);
});
await test('chores split over two devices pay exactly once, bonus included',async u=>{
  const [A,B]=await pair(u);A.run(chore('food'));A.run(chore('litter'));B.run(chore('litter'));B.run(chore('play'));
  await A.sync();await B.sync();await A.sync();
  for(const s of [A.get(),B.get()]){assert.equal(s.tickets,4);assert.equal(s.daily.bonus,true);assert.equal(s.daily.tasks.length,3);}
});
await test('a write whose answer was lost is not counted twice',async u=>{
  const [A,B]=await pair(u);A.run('state.tickets=9;save()');await A.sync();await B.sync();
  A.run(pack(1,2,3));A.net.mode='lostAck';await A.sync();B.run(pack(4,5,6));await B.sync();
  A.net.mode='ok';await A.sync();await B.sync();
  assert.equal(A.get().packs,2);assert.equal(B.get().packs,2);assert.equal(A.get().owned[1],1);assert.equal(A.get().tickets,7);
});
await test('playing while a sync is in flight loses nothing',async u=>{
  const [A]=await pair(u);A.run('state.tickets=3;save()');A.net.during=async()=>A.run(pack(8,9,10));await A.sync();await A.sync();
  assert.equal(A.get().packs,1);assert.equal(cloud(u).packs,1);assert.equal(cloud(u).tickets,2);
});
await test('a second account on the same device does not absorb the first',async u=>{
  const dev=device(),v=u+'-friend';let P=await openTab(dev,u);P.run('state.packs=30;state.owned={1:3};state.pets={orange:{n:"小橘"}};state.pet="orange";save()');await P.login();
  P.net.mode='offline';P.run(EARN);P.close();
  let Q=await openTab(dev,v);await Q.login();assert.ok(Q.reloaded);Q.close();
  Q=await openTab(dev,v);await Q.login();assert.equal(Q.get().packs,0);assert.deepEqual(Q.get().pets,{});assert.equal(cloud(v).packs,0);assert.equal(Q.get().tickets,3);Q.run('state.tickets=0;save()');Q.run(EARN);await Q.sync();Q.close();
  P=await openTab(dev,u);await P.login();assert.ok(P.reloaded);P.close();
  P=await openTab(dev,u);await P.login();assert.equal(P.get().packs,30);assert.equal(P.get().tickets,1);assert.equal(cloud(u).tickets,1);assert.equal(cloud(v).tickets,1);
});
await test('an old tab that was asleep adopts newer progress instead of undoing it',async u=>{
  const dev=device(),old=await openTab(dev,u),now=await openTab(dev,u);await old.login();await now.login();old.frozen=true;
  now.run('state.tickets=9;save()');for(let i=0;i<9;i++)now.run(pack(1,2,3));await now.sync();
  old.frozen=false;old.on.focus.forEach(f=>f());assert.equal(old.get().packs,9);
  old.run(EARN);await old.sync();await now.sync();assert.equal(now.get().packs,9);assert.equal(now.get().tickets,1);assert.equal(cloud(u).packs,9);
});
await test('upgrading from v4.2 keeps progress made since its last upload',async u=>{
  const dev=device(),A=await openTab(dev,u);A.run('state.tickets=6;state.packs=4;save()');await A.login();
  dev.store.set('meowverse-sync-'+u,String(server.docs[u].updatedAt));A.run(pack(1,2,3));await A.sync();
  assert.equal(A.get().tickets,5);assert.equal(cloud(u).packs,5);
});
await test('a cloud save blanked by an old version is repaired, not copied',async u=>{
  const [A]=await pair(u);A.run('state.packs=50;state.owned={1:20};state.wins=7;save()');await A.sync();
  const C=await openTab(device(),u);server.docs[u]={data:C.run('encodeSave(clean({owned:{119:1}}))'),updatedAt:Date.now()+5};server.ver[u]++;
  await A.sync();assert.equal(A.get().packs,50);assert.equal(cloud(u).owned[1],20);
});
await test('a wrong device clock does not hide changes',async u=>{
  const [A]=await pair(u),S=await openTab(device(),u,{clock:-9e8});await S.login();S.run(EARN);await S.sync();await A.sync();assert.equal(A.get().tickets,1);
});
await test('an unreadable cloud save is left alone',async u=>{
  const [A]=await pair(u);server.docs[u]={data:btoa('{"x":1}'),updatedAt:1};server.ver[u]++;A.run(EARN);await A.sync();assert.equal(server.docs[u].updatedAt,1);
});
await test('the gift card stays single and guest progress is inherited',async u=>{
  const A=await openTab(device(),u);A.run(EARN);A.gift();await A.login();const B=await openTab(device(),u);B.gift();B.run('state.owned[3]=2;save()');await B.login();await A.sync();
  assert.equal(A.get().owned[119],1);assert.equal(A.get().owned[3],2);assert.equal(A.get().tickets,1);
});
await test('welcome tickets are given once, not once per device',async u=>{
  const A=await openTab(device(),u,{fresh:true});assert.equal(A.get().tickets,3);for(let i=0;i<3;i++)A.run(pack(1,2,3));await A.login();
  const B=await openTab(device(),u,{fresh:true});assert.equal(B.get().tickets,3);await B.login();await A.sync();
  assert.equal(B.get().tickets,0);assert.equal(A.get().tickets,0);assert.equal(B.get().packs,3);
});
await test('bond, showcase and boss clears survive two devices',async u=>{
  const [A,B]=await pair(u);A.run('state.pets={white:{n:"小雲",b:5,d:"2026-12-23"}};state.pet="white";state.owned={1:1,2:1};state.hero={ids:[1],t:10};save()');await A.sync();await B.sync();
  A.run('state.pets.white.b=9;state.boss={vacuum:1};save()');B.run('state.pets.white.d="2026-12-24";state.hero={ids:[2,1],t:20};state.boss={bath:2};save()');await A.sync();await B.sync();await A.sync();
  for(const s of [A.get(),B.get()]){assert.deepEqual(s.pets.white,{n:'小雲',b:9,d:'2026-12-24'});assert.deepEqual(s.hero,{ids:[2,1],t:20});assert.deepEqual(s.boss,{vacuum:1,bath:2});}
});
await test('400 random histories on three devices with a bad network converge exactly',async u0=>{
  for(let r=0;r<400;r++){
    const u=u0+'-'+r,D=[];for(let i=0;i<3;i++){const t=await openTab(device(),u,{clock:(i-1)*1e7});await t.login();D.push(t);}
    let earned=0,packs=0;const got={};
    for(let i=0;i<40;i++){
      const d=D[Math.floor(Math.random()*3)],x=Math.random();
      if(x<.35){d.run(EARN);earned++;}
      else if(x<.6){if(d.get().tickets>0&&d===D[0]){const c=1+Math.floor(Math.random()*20);d.run(pack(c,c,c+1));packs++;got[c]=(got[c]||0)+2;got[c+1]=(got[c+1]||0)+1;}}
      else{d.net.mode=x<.7?'offline':x<.78?'lostAck':'ok';await d.sync();}
    }
    for(let k=0;k<2;k++)for(const d of D){d.net.mode='ok';await d.sync();}
    for(const d of D){const s=d.get();assert.equal(s.packs,packs);assert.equal(s.tickets,earned-packs);assert.deepEqual(s.owned,Object.fromEntries(Object.entries(got).map(([k,v])=>[k,v])));}
  }
});
console.log(`${n} sync tests passed`);
