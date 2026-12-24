// Optional Google sign-in + cloud save (Firebase Auth + Firestore). The game works without it.
// This config is public by design; access is limited by the Firestore rules (each user can only read/write saves/<their uid>).
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {getFirestore,doc,runTransaction} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {mergeMax,merge3} from './merge.js?v=20261224-v20';

const app=initializeApp({
  apiKey:'AIzaSyAt3elTwsTNYwA7wc_2Ak4CAWfzGaUNbzo',
  authDomain:'catcard-1c168.firebaseapp.com',
  projectId:'catcard-1c168',
  storageBucket:'catcard-1c168.firebasestorage.app',
  messagingSenderId:'390900873877',
  appId:'1:390900873877:web:f5a07bc38022e847dbf99c'});
const auth=getAuth(app),db=getFirestore(app);
const META='meowverse-sync-',OWNER='meowverse-owner',STASH='meowverse-stash-',DEVICE='meowverse-device';
const read=k=>{try{return localStorage.getItem(k);}catch{return null;}},write=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
const device=read(DEVICE)||Math.random().toString(36).slice(2,10);write(DEVICE,device);
let user=null,timer=null,running=false,again=false,lastSync=0;

const copy=o=>JSON.parse(JSON.stringify(o));
const sorted=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);
const same=(a,b)=>sorted(a)===sorted(b);
function status(text){const el=document.getElementById('cloud-status');if(el)el.textContent=text;}

// What this device knows about the cloud save: {rev,base} = last save both sides agreed on, pending = a write whose answer we may never have seen.
function meta(uid){
  let m;try{m=JSON.parse(read(META+uid));}catch{}
  if(typeof m==='number')return{legacy:m};// v4.1 and v4.2 stored only a timestamp
  return m&&typeof m==='object'?m:{};
}
function combine(m,local,cloud,rev,seen,gifts){
  if(m.pending&&seen[device]===m.pending.rev)return merge3(m.pending.sent,local,cloud,gifts);// our last write did land
  if(m.base)return merge3(m.base,local,cloud,gifts);
  if(m.legacy===rev)return local;// cloud still holds exactly what this device last uploaded
  return mergeMax(local,cloud);
}
// The only code that writes to the cloud. It always reads first, inside one transaction: no successful read, no write.
async function syncOnce(){
  if(!user)return;
  const u=user,ref=doc(db,'saves',u.uid),gifts=cards.filter(c=>c.gift).map(c=>c.id);
  refreshState();
  let sent,merged,rev;
  await runTransaction(db,async tx=>{
    const snap=await tx.get(ref),m=meta(u.uid);
    const raw=snap.exists()?JSON.parse(decodeSave(snap.data().data)):null,cloud=raw&&clean(raw),seen=raw&&raw.seen||{};
    if(raw&&!cloud)throw new Error('Cloud save is unreadable; leaving it untouched');
    const cloudRev=raw?snap.data().updatedAt:0;
    sent=copy(state);
    merged=cloud?clean(combine(m,sent,cloud,cloudRev,seen,gifts)):sent;
    if(cloud&&same(merged,cloud)){rev=cloudRev;return;}
    rev=Math.max(Date.now(),cloudRev+1)+Math.random();// unique and always increasing, even if a device clock is wrong
    write(META+u.uid,JSON.stringify({...m,pending:{rev,sent}}));
    tx.set(ref,{data:encodeSave({...merged,seen:{...seen,[device]:rev}}),updatedAt:rev});
  });
  refreshState();
  const next=clean(merge3(sent,state,merged,gifts));// keep anything the player did while we were waiting
  write(META+u.uid,JSON.stringify({rev,base:merged}));
  if(!same(next,state)){state=next;persist();renderStats();renderCollection();}
  if(!same(next,merged))again=true;
}
async function sync(){
  if(!user)return;
  if(!cards.length){document.addEventListener('cards-ready',sync,{once:true});return;}
  if(running){again=true;return;}
  running=true;again=false;clearTimeout(timer);timer=null;status('☁ 同步中…');
  const name=user.displayName||user.email;
  try{
    if(navigator.locks)await navigator.locks.request('meowverse-sync',syncOnce);else await syncOnce();// one tab at a time
    lastSync=Date.now();status(`☁ 已同步・${name}`);
  }catch(e){
    console.error(e);status('☁ 還沒同步，進度先存在這台裝置，連線後會自動再試');
    timer=setTimeout(sync,30000);
  }
  running=false;
  if(again)window.cloudSave();
}
// Called by save() in app.js after every change; waits a moment so bursts become one write.
window.cloudSave=()=>{if(user){clearTimeout(timer);timer=setTimeout(sync,1500);}};
window.addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(timer)sync();}
  else if(Date.now()-lastSync>30000)sync();
});

// A save on this device belongs to one account. Someone else signing in gets their own progress, and the previous one is set aside, not mixed in.
function claimSave(uid){
  const owner=read(OWNER);
  if(owner===uid)return true;
  if(owner){
    refreshState();
    write(STASH+owner,JSON.stringify(state));
    write(KEY,read(STASH+uid)||JSON.stringify(clean({owned:{},tickets:STARTER})));
  }
  write(OWNER,uid);
  return !owner;
}
window.addEventListener('storage',e=>{if(e.key===OWNER&&e.oldValue&&e.newValue!==e.oldValue)location.reload();});

const btn=document.getElementById('cloud-btn'),note=document.getElementById('cloud-note');
btn.hidden=false;note.hidden=false;
btn.addEventListener('click',async()=>{
  if(user){btn.disabled=true;await sync();await signOut(auth);btn.disabled=false;return;}
  try{await signInWithPopup(auth,new GoogleAuthProvider());}
  catch(e){if(e.code!=='auth/popup-closed-by-user'&&e.code!=='auth/cancelled-popup-request')toast('登入失敗，請允許彈出視窗後再試一次');}
});
onAuthStateChanged(auth,u=>{
  if(u&&!claimSave(u.uid)){location.reload();return;}
  user=u;
  if(u){btn.textContent='登出';sync();}
  else{clearTimeout(timer);btn.textContent='用 Google 登入同步';status('');}
});
