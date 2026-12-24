// Pure save-merging rules, shared by cloud.js and scripts/test-sync.mjs. All inputs must already be clean()ed.
const max=(x,y)=>Math.max(x||0,y||0);
const uniq=(...lists)=>[...new Set(lists.flat())].sort();// sorted, so two devices agree on one spelling

// Same-day chores and games from two devices. `fix` corrects tickets that were earned twice, or a bonus nobody could claim.
function mergeDaily(base,a,b){
  if(a.date!==b.date)return{daily:a.date>b.date?a:b,fix:0};
  const z=base&&base.date===a.date?base:{},at=a.tasks||[],bt=b.tasks||[],zt=z.tasks||[],tasks=uniq(at,bt);
  const games=(a.games||0)+(b.games||0)-(z.games||0);
  let bonus=!!(a.bonus||b.bonus),fix=-at.filter(t=>bt.includes(t)&&!zt.includes(t)).length-Math.max(0,games-3);
  if(a.bonus&&b.bonus&&!z.bonus)fix--;
  if(!bonus&&tasks.length>=3){bonus=true;fix++;}
  return{daily:{date:a.date,tasks,games:Math.max(0,Math.min(3,games)),bonus},fix};
}
function mergeStreak(a,b){
  const [early,late]=a.last<=b.last?[a,b]:[b,a];
  if(!early.last)return late;
  const gap=Math.round((Date.parse(late.last)-Date.parse(early.last))/864e5);
  return{last:late.last,n:late.n>=gap?Math.max(late.n,early.n+gap):late.n};// runs that touch are one run
}

// Per-kitten bond only grows; the newest showcase choice wins; boss clears keep the higher count.
function mergeExtras(a,b){
  const pets={...b.pets,...a.pets};
  for(const id of Object.keys(pets)){const x=a.pets[id]||{},y=b.pets[id]||{},bond=max(x.b,y.b),d=[x.d||'',y.d||''].sort()[1];pets[id]={n:pets[id].n,...(bond?{b:bond}:{}),...(d?{d}:{})};}
  const boss={};for(const s of [a.boss,b.boss])for(const [k,v] of Object.entries(s||{}))boss[k]=max(boss[k],v);
  return{pets,boss,hero:(b.hero?.t||0)>(a.hero?.t||0)?b.hero:a.hero};
}
// No shared history (first sign-in on this device): keep the larger side of everything, so progress moved by save code is not doubled.
const untouched=s=>!s.packs&&!s.wins&&!(s.daily.tasks||[]).length;// a new device's welcome tickets are not income
export function mergeMax(a,b){
  const owned={},ta=untouched(a)&&!untouched(b)?0:a.tickets,tb=untouched(b)&&!untouched(a)?0:b.tickets;
  for(const s of [a,b])for(const [k,v] of Object.entries(s.owned))owned[k]=max(owned[k],v);
  const {daily}=mergeDaily(null,a.daily,b.daily);
  if(a.daily.date===b.daily.date)daily.games=max(a.daily.games,b.daily.games);
  const claim=a.daily.date===b.daily.date&&daily.bonus&&!a.daily.bonus&&!b.daily.bonus?1:0;
  return{owned,packs:max(a.packs,b.packs),tickets:max(ta,tb)+claim,best:max(a.best,b.best),wins:max(a.wins,b.wins),
    team:a.team.length?a.team:b.team,...mergeExtras(a,b),pet:a.pet||b.pet,badges:uniq(a.badges,b.badges),streak:mergeStreak(a.streak,b.streak),daily};
}

// These only ever grow. If one shrank, that side was reset or restored from an old code and is not a continuation of `base`.
const continues=(s,base)=>s.packs>=base.packs&&s.wins>=base.wins&&s.best>=base.best&&base.badges.every(b=>s.badges.includes(b))&&Object.keys(base.owned).every(id=>s.owned[id]);

// Three-way merge: replay what each side changed since `base`, so spent tickets stay spent and new ones all count.
export function merge3(base,a,b,giftIds=[]){
  if(!base||!continues(a,base)||!continues(b,base))return mergeMax(a,b);
  const add=k=>Math.max(0,a[k]+b[k]-base[k]),pick=k=>JSON.stringify(a[k])!==JSON.stringify(base[k])?a[k]:b[k];
  const owned={};
  for(const id of uniq(Object.keys(a.owned),Object.keys(b.owned))){
    const x=a.owned[id]||0,y=b.owned[id]||0;
    owned[id]=giftIds.includes(Number(id))?max(x,y):Math.max(1,x+y-(base.owned[id]||0));
  }
  const {daily,fix}=mergeDaily(base.daily,a.daily,b.daily);
  return{owned,packs:add('packs'),tickets:Math.max(0,a.tickets+b.tickets-base.tickets+fix),best:max(a.best,b.best),wins:add('wins'),
    team:pick('team'),...mergeExtras(a,b),pet:pick('pet'),badges:uniq(a.badges,b.badges),streak:mergeStreak(a.streak,b.streak),daily};
}
