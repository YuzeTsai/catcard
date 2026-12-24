'use strict';
// Home scene: your companion by the window (light and weather follow Taiwan time and season), stroking, bond, greetings, and your three showcase cards.
// The cat itself never moves: these are real photos, so only light, camera and foreground are animated.
// Spots are hand-placed on each photo, as fractions of its width and height.
const SPOTS={
  orange:{at:[.42,.46],spots:[['head',.36,.34],['chin',.4,.51],['paw',.52,.67]],asleep:false},
  tabby:{at:[.62,.5],spots:[['head',.61,.43],['chin',.65,.58],['box',.3,.32]],asleep:false},
  tuxedo:{at:[.42,.42],spots:[['head',.42,.3],['chin',.36,.6],['ear',.69,.2]],asleep:false},
  white:{at:[.52,.5],spots:[['head',.5,.42],['chin',.57,.57],['paw',.66,.72]],asleep:true},
  calico:{at:[.36,.3],spots:[['head',.36,.17],['chin',.29,.29],['paw',.25,.47]],asleep:true}};
const STROKE={
  orange:{head:['瞇起眼睛，好像很滿意。','頭頂暖暖的，像曬過太陽。'],chin:['下巴抬高了一點點，是「再來」的意思。'],paw:['肉球軟軟的，牠沒有把手收回去。'],else:['毛順順的，摸起來像剛烤好的吐司。']},
  tabby:{head:['耳朵動了一下，牠記得你的手。','牠安靜地讓你摸，這是牠的信任。'],chin:['牠把下巴輕輕擱在你的手指上。'],box:['你敲敲紙箱，牠探頭看了你一眼。','紙箱是牠的城堡，你有通行證。'],else:['牠沒有動，但尾巴尖輕輕晃了晃。']},
  tuxedo:{head:['牠盯著你，像在研究你下一步要做什麼。','黑色的毛在光下，其實是深咖啡色。'],chin:['咕嚕聲從很深的地方傳出來。'],ear:['耳朵彈了一下。牠假裝不在意。'],else:['牠的目光跟著你的手，一刻也沒離開。']},
  white:{head:['睡得更熟了。','呼吸慢慢的，像一朵很小的雲。'],chin:['夢裡的牠，嘴角好像翹了起來。'],paw:['小手張開了一下，又放鬆了。'],else:['噓，牠正睡得香。']},
  calico:{head:['睡得更熟了。','耳朵抖了抖，大概夢到了什麼好玩的。'],chin:['咕嚕、咕嚕，睡著了也不忘記撒嬌。'],paw:['你輕輕碰到粉紅色的肉球，牠把手縮成一顆球。'],else:['牠翻都沒翻，看來你摸對地方了。']}};
const FUR={orange:['#f0a55a','#ffd9a8','#fff'],tabby:['#c9a97b','#efe0c4','#8f7a5c'],tuxedo:['#fff','#cfd6e6','#565b6b'],white:['#fff','#eaf1ff','#ffe3ea'],calico:['#e9a35d','#fff','#8a6a4b']};
const BOND=[0,3,8,16,28,45,70,100],BOND_NAME=['剛認識','有點熟了','會來蹭你','習慣你的味道','最喜歡的人','家人','靈魂伴侶','一輩子'];
const bondLevel=b=>BOND.filter(x=>b>=x).length-1;
function addBond(n){const p=state.pets[state.pet];if(!p)return 0;const was=bondLevel(p.b||0);p.b=(p.b||0)+n;const now=bondLevel(p.b);if(now>was)setTimeout(()=>{toast(`和 ${p.n} 的默契提升：${BOND_NAME[now]} ♡`);FX.sfx('SR');},700);return now-was;}

function taipeiNow(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',hour12:false,month:'numeric',day:'numeric',hour:'numeric'}).formatToParts(new Date()).map(x=>[x.type,Number(x.value)]));return{month:p.month,day:p.day,hour:p.hour%24};}
function mood(){const {month,day,hour}=taipeiNow();
  const time=hour<5?'night':hour<8?'dawn':hour<16?'day':hour<19?'dusk':'night';
  const xmas=month===12&&day>=18&&day<=26,season=xmas?'snow':month<=2||month===12?'cold':month<=4?'petal':month<=6?'rain':month<=9?'summer':'leaf';
  return{time,season,hour,xmas};}
// Every line is built from something that really happened. Nothing here scolds a player for being away.
function greetings(){
  const {hour,xmas}=mood(),n=petName(),done=state.daily.tasks.length,out=[],left=r=>cards.filter(c=>c.rarity===r&&!state.owned[c.id]).length,p=state.pets[state.pet]||{};
  out.push(hour<5?'這麼晚了，窗外很安靜。陪你坐一下。':hour<11?'早安，今天的光很好。':hour<14?'中午了，記得吃飯。你先，再來是牠。':hour<18?'下午的窗邊，最適合發呆。':'晚上好，今天辛苦了。');
  if(xmas)out.push('聖誕快樂。窗外下了一場只有你們看得到的雪。');
  if(done===3)out.push(`今天三件事都做完了，${n}看在眼裡。`);else if(done)out.push(`今天已經照顧了 ${done} 件事，剩下的不急。`);
  if(state.streak.n>1&&(state.streak.last===state.daily.date||state.streak.last===dayBefore(state.daily.date)))out.push(`你們已經連續 ${state.streak.n} 天在一起了。`);
  if(state.tickets)out.push(`口袋裡有 ${state.tickets} 張抽卡券，要不要一起拆？`);
  for(const r of ['SSR','SR','R','N']){const k=left(r);if(k&&k<=3){out.push(`再 ${k} 張就集滿 ${r} 了。`);break;}}
  if(state.wins)out.push(state.wins===1?'第一場勝利，牠都記得。':`你們一起贏過 ${state.wins} 場。`);
  if(p.b)out.push(`你和 ${n} 的默契是「${BOND_NAME[bondLevel(p.b)]}」。`);
  if(Object.keys(state.pets).length>1)out.push(`家裡現在有 ${Object.keys(state.pets).length} 隻小貓了。`);
  out.push(`摸摸看 ${n} 的頭。`);
  return out;
}
const WEATHER={snow:['❄',26],cold:['·',14],petal:['🌸',9],rain:['',30],summer:['✦',9],leaf:['🍂',8]};
let sceneFor='',lineAt=0;
function sceneHTML(k){
  const m=mood(),[glyph,count]=WEATHER[m.season],drops=Array.from({length:count},(_,i)=>`<i style="left:${(i*37+11)%100}%;animation-delay:-${(i*1.37%9).toFixed(2)}s;animation-duration:${m.season==='rain'?(.7+i%5*.12).toFixed(2):(7+i%6*1.4).toFixed(1)}s;font-size:${8+i%4*4}px;opacity:${(.35+i%4*.18).toFixed(2)}">${glyph}</i>`).join('');
  const cat=k?`<div class="win-cat"><img src="${k.photo}" alt="${esc(petName())}" draggable="false" style="object-position:${SPOTS[k.id].at[0]*100}% ${SPOTS[k.id].at[1]*100}%"></div>`:'<div class="win-alley"><span class="lamp"></span><span class="box">📦</span><span class="eyes">● ●</span></div>';
  return `<div class="win" data-time="${k?m.time:'night'}" data-season="${k?m.season:'rain'}">${cat}<div class="win-light"></div><div class="win-weather" aria-hidden="true">${k?drops:Array.from({length:30},(_,i)=>`<i style="left:${(i*37+11)%100}%;animation-delay:-${(i*.37).toFixed(2)}s;animation-duration:.8s"></i>`).join('')}</div><div class="win-frame" aria-hidden="true"></div>${m.xmas&&k?'<div class="win-lights" aria-hidden="true">'+'<b></b>'.repeat(11)+'</div>':''}</div>`;
}
// The photo and weather are only rebuilt when the cat or the light changes; numbers and words update in place, so a stroke is never cut off.
function renderPet(){
  const scene=$('#scene');if(!scene)return;
  const k=activeKitten(),m=mood(),key=`${k?.id}|${m.time}|${m.season}`;
  if(sceneFor!==key){sceneFor=key;$('#scene-view').innerHTML=sceneHTML(k);lineAt=0;}
  scene.classList.toggle('empty',!k);$('#scene-touch').hidden=!k;$('#scene-line').hidden=!k;$('#scene-adopt').hidden=!!k;$('#pet-switches').hidden=!k;
  const p=k&&state.pets[k.id],b=p?.b||0,lv=bondLevel(b),next=BOND[lv+1];
  $('#scene-name').textContent=k?p.n:'雨夜裡，有一聲喵在等你';
  $('#scene-sub').textContent=k?`${k.coat}・${k.title}・🐾 ${k.auraText}`:'走一段小小的冒險，領養一隻屬於你的小貓。牠會住在這扇窗邊。';
  $('#scene-bond').hidden=!k;
  if(k){$('#bond-name').textContent=`♡ ${BOND_NAME[lv]}`;$('#bond-fill').style.width=`${next?(b-BOND[lv])/(next-BOND[lv])*100:100}%`;$('#bond-num').textContent=next?`${b} / ${next}`:`${b}`;sayLine(false);}
  const others=KITTENS.filter(x=>state.pets[x.id]&&x.id!==k?.id);
  $('#pet-switches').innerHTML=others.map(x=>`<button class="pet-switch" data-pet="${x.id}" aria-label="換成 ${esc(state.pets[x.id].n)}"><img src="${x.photo.replace('assets/','assets/thumb/')}" alt=""></button>`).join('')+`<button class="text-button" data-story="open">${Object.keys(state.pets).length<KITTENS.length?'再去冒險 →':'重溫故事 →'}</button>`;
  renderHero();
}
let spoken='',reacting=false;// a reaction to a stroke stays up for a few seconds; ordinary updates must not talk over it
function sayLine(turn){if(reacting&&!turn)return;reacting=false;const all=greetings();if(turn)lineAt++;const text=all[lineAt%all.length];if(turn||!spoken||!all.includes(spoken)){spoken=text;$('#scene-line').textContent=text;if(turn)FX.anim($('#scene-line'),[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280});}}
function react(text){reacting=true;spoken=text;$('#scene-line').textContent=text;FX.anim($('#scene-line'),[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280});clearTimeout(react.t);react.t=setTimeout(()=>{sayLine(true);},5200);}

// ---- stroking ----
{
  let path=0,last=null,quiet=0;
  const touch=$('#scene-touch');
  function spotAt(x,y){// screen point -> point on the photo (object-fit: cover) -> nearest named spot
    const k=activeKitten(),img=$('.win-cat img');if(!k||!img?.naturalWidth)return'else';
    const r=img.getBoundingClientRect(),s=Math.max(r.width/img.naturalWidth,r.height/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s,[ax,ay]=SPOTS[k.id].at;
    const u=(x-r.left+(w-r.width)*ax)/w,v=(y-r.top+(h-r.height)*ay)/h;
    const near=SPOTS[k.id].spots.map(([n,a,b])=>[n,Math.hypot((u-a)*w,(v-b)*h)]).sort((a,b)=>a[1]-b[1])[0];
    return near[1]<Math.min(r.width,r.height)*.2?near[0]:'else';
  }
  function pet(x,y){
    const k=activeKitten();if(!k)return;const lines=STROKE[k.id][spotAt(x,y)]||STROKE[k.id].else,p=state.pets[k.id];
    react(lines[Math.floor(Math.random()*lines.length)]);FX.sfx('purr');FX.buzz([12,30,12,30,12]);
    FX.burst({x,y},{n:7,power:120,gravity:-90,colors:['#ff9eb5','#ffd0dc','#fff'],text:'♥',size:6,life:1.3});
    FX.anim($('.win-cat'),[{transform:'scale(1)'},{transform:'scale(1.018)'},{transform:'scale(1)'}],{duration:900,easing:'ease-in-out'});
    if(p.d!==taipeiDate()){p.d=taipeiDate();addBond(1);save();renderPet();}// the first stroke of the day counts; the rest are just for the two of you
  }
  touch.addEventListener('pointerdown',e=>{last={x:e.clientX,y:e.clientY,t:Date.now()};path=0;});
  touch.addEventListener('pointermove',e=>{
    if(!last||e.pointerType==='mouse'&&!e.buttons)return;const d=Math.hypot(e.clientX-last.x,e.clientY-last.y);if(d<9)return;
    path+=d;last={...last,x:e.clientX,y:e.clientY};const k=activeKitten();if(k)FX.burst({x:e.clientX,y:e.clientY},{n:2,power:46,gravity:20,colors:FUR[k.id],size:3,life:.6});
    if(path>90&&Date.now()>quiet){quiet=Date.now()+1300;path=0;pet(e.clientX,e.clientY);}
  });
  touch.addEventListener('pointerup',e=>{if(last&&path<14&&Date.now()>quiet){quiet=Date.now()+700;pet(e.clientX,e.clientY);}last=null;});
  touch.addEventListener('pointercancel',()=>{last=null;});
  touch.addEventListener('click',e=>{if(e.detail===0){const r=touch.getBoundingClientRect();pet(r.left+r.width/2,r.top+r.height*.45);}});// keyboard
  $('#scene-line').addEventListener('click',()=>{FX.sfx('tap');sayLine(true);});
  // the camera drifts a little as the finger or mouse moves, so the window feels deep
  $('#scene').addEventListener('pointermove',e=>{if(FX.calm)return;const r=$('#scene').getBoundingClientRect();$('#scene').style.setProperty('--sx',((e.clientX-r.left)/r.width*2-1).toFixed(2));$('#scene').style.setProperty('--sy',((e.clientY-r.top)/r.height*2-1).toFixed(2));},{passive:true});
}

// ---- three showcase cards ----
function heroIds(){
  const mine=(state.hero?.ids||[]).filter(id=>state.owned[id]),rest=cards.filter(c=>state.owned[c.id]&&!mine.includes(c.id)).sort((a,b)=>RANK.indexOf(b.base||b.rarity)-RANK.indexOf(a.base||a.rarity)||a.id-b.id).map(c=>c.id);
  return[...mine,...rest].slice(0,3);
}
let heroFor='';
function renderHero(){
  if(!cards.length)return;const ids=heroIds(),key=ids.join()+'/'+(state.hero?.ids||[]).join();if(key===heroFor)return;heroFor=key;
  const order=[ids[1],ids[2],ids[0]];// the middle card is on top, so it gets the first pick
  $('#hero-cards').innerHTML=order.map(id=>`<div class="hero-card">${id?cardMarkup(cards.find(c=>c.id===id),true,true):'<div class="card card-back"><span class="back-icon">✦</span><span class="back-word">等你遇見</span></div>'}</div>`).join('');
  $('#hero-note').textContent=state.hero?.ids?.length?'你選的三張。打開任何一張卡，按「放上首頁」就能換。':'先幫你擺上最稀有的三張。打開任何一張卡，按「放上首頁」換成你最愛的。';
}
function toggleHero(id){
  const cur=(state.hero?.ids||[]).filter(x=>state.owned[x]);
  state.hero={ids:cur.includes(id)?cur.filter(x=>x!==id):[id,...cur].slice(0,3),t:Date.now()};save();renderHero();paintHeroButton(id);
  toast(state.hero.ids.includes(id)?'已經放上首頁 ✦':'已從首頁拿下來');FX.sfx('swap');
}
function paintHeroButton(id){const b=$('#hero-pick');b.hidden=!state.owned[id];b.dataset.card=id;b.textContent=(state.hero?.ids||[]).includes(id)?'★ 已在首頁，拿下來':'☆ 放上首頁';}
$('#hero-pick').addEventListener('click',()=>toggleHero(Number($('#hero-pick').dataset.card)));
setInterval(()=>{if(!document.hidden&&cards.length)renderPet();},60000);// let the light change while the page stays open
if(cards.length)renderStats();
