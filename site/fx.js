'use strict';
// Game feel: synthesised sound, haptics, particles, screen shake and card tilt. No files, no libraries.
// Everything respects "reduce motion"; sound can be muted with any [data-sound] button.
const FX=(()=>{
  const calm=matchMedia('(prefers-reduced-motion:reduce)'),SOUND='meowverse-sound';
  let on=true;try{on=localStorage.getItem(SOUND)!=='off';}catch{}

  // ---- sound ----
  let ac=null,out=null,hiss=null;
  function wake(){// browsers only allow audio after a touch or key press
    if(!on)return;
    try{
      if(!ac){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.55;out.connect(g).connect(ac.destination);
        hiss=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      }
      if(ac.state!=='running')ac.resume();
    }catch{ac=null;}
  }
  addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
  function env(vol,dur,at){const g=ac.createGain();g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+dur);g.connect(out);return g;}
  function tone(f,dur,{type='triangle',vol=.2,to=f,delay=0}={}){const at=ac.currentTime+delay,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+dur);o.connect(env(vol,dur,at));o.start(at);o.stop(at+dur+.02);}
  function noise(dur,{vol=.2,f=1500,to=f,q=.8,delay=0,flutter=0}={}){
    const at=ac.currentTime+delay,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=env(vol,dur,at);
    s.buffer=hiss;s.loop=true;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,at);b.frequency.exponentialRampToValueAtTime(to,at+dur);s.connect(b);
    if(flutter){const am=ac.createGain(),l=ac.createOscillator(),d=ac.createGain();am.gain.value=.5;d.gain.value=.5;l.frequency.value=flutter;l.connect(d).connect(am.gain);l.start(at);l.stop(at+dur);b.connect(am).connect(g);}
    else b.connect(g);
    s.start(at);s.stop(at+dur+.02);
  }
  const run=(notes,step,o)=>notes.forEach((f,i)=>tone(f,.22,{...o,delay:i*step+(o?.delay||0)}));
  const SOUNDS={
    tap:()=>tone(620,.06,{vol:.08}),
    drop:()=>{tone(150,.2,{type:'sine',vol:.5,to:55});noise(.08,{vol:.12,f:500});},
    tear:()=>{noise(.38,{vol:.5,f:900,to:5200,q:.6});tone(300,.3,{vol:.06,to:900});},
    flip:()=>{noise(.09,{vol:.25,f:2600,to:1200});tone(480,.08,{vol:.1,to:700});},
    N:()=>run([523,659],.07,{vol:.13}),
    R:()=>run([523,659,784],.07,{vol:.15}),
    SR:()=>run([523,659,784,1047],.08,{vol:.17}),
    SSR:()=>{tone(80,.6,{type:'sine',vol:.5,to:45});run([392,523,659,784,1047,1319],.075,{vol:.2});run([1568,2093,2637],.09,{vol:.09,type:'sine',delay:.45});},
    SEC:()=>{tone(70,.9,{type:'sine',vol:.5,to:40});run([330,494,622,831,988,1245,1661],.09,{vol:.18});run([2489,1976,2489,3322],.1,{vol:.08,type:'sine',delay:.6});},
    omen:()=>{tone(90,.55,{type:'sawtooth',vol:.1,to:210});noise(.55,{vol:.12,f:300,to:2400});},
    hit:()=>{noise(.09,{vol:.4,f:1100,to:300});tone(210,.12,{type:'square',vol:.12,to:80});},
    big:()=>{noise(.2,{vol:.55,f:900,to:160});tone(150,.32,{type:'sine',vol:.6,to:42});tone(320,.12,{type:'square',vol:.1,to:90});},
    soft:()=>tone(240,.1,{type:'sine',vol:.2,to:160}),
    guard:()=>{tone(340,.12,{type:'square',vol:.07});tone(510,.16,{vol:.12,delay:.05});},
    heal:()=>run([659,784,988],.07,{vol:.11,type:'sine'}),
    charge:()=>tone(180,.4,{type:'sawtooth',vol:.08,to:720}),
    weak:()=>tone(520,.3,{vol:.12,to:190}),
    swap:()=>{noise(.14,{vol:.2,f:700,to:2600});tone(400,.1,{vol:.08,to:620});},
    jump:()=>{noise(.12,{vol:.16,f:500,to:1800});tone(260,.16,{type:'sine',vol:.16,to:620});},
    whoosh:()=>noise(.3,{vol:.3,f:300,to:2600,q:.7}),
    slash:()=>{noise(.13,{vol:.5,f:5200,to:900,q:1.1});tone(900,.08,{type:'sawtooth',vol:.05,to:200});},
    pop:()=>tone(520,.09,{vol:.2,to:1100}),
    slam:()=>{noise(.35,{vol:.7,f:700,to:90,q:.5});tone(120,.5,{type:'sine',vol:.8,to:34});tone(64,.6,{type:'sine',vol:.5,to:28});},
    clang:()=>{tone(1240,.35,{type:'square',vol:.06});tone(1860,.4,{vol:.12});tone(2490,.3,{type:'sine',vol:.08});noise(.05,{vol:.3,f:6000});},
    perfect:()=>{run([1047,1568,2093],.045,{vol:.2});tone(3136,.3,{type:'sine',vol:.06,delay:.12});},
    good:()=>tone(1047,.12,{vol:.14,to:1319}),
    shutter:()=>{noise(.04,{vol:.5,f:3500});noise(.06,{vol:.4,f:2200,delay:.09});},
    ko:()=>tone(420,.5,{vol:.2,to:90}),
    ult:()=>{tone(110,.8,{type:'sawtooth',vol:.12,to:880});noise(.8,{vol:.2,f:400,to:4200});run([523,784,1047,1568],.06,{vol:.2,delay:.75});},
    win:()=>run([523,659,784,1047,784,1047],.1,{vol:.18}),
    lose:()=>run([440,392,330],.16,{vol:.14}),
    purr:()=>noise(1.1,{vol:.55,f:190,to:240,q:1.2,flutter:24})};
  // A small band that never needs a file: kick, snare, hat, bass and a plucked melody, scheduled a little ahead of time.
  const SONGS={duel:{bpm:126,bass:[110,87.31,130.81,98],lead:[440,523.25,659.25,523.25,783.99,659.25,523.25,493.88]},boss:{bpm:142,bass:[82.41,82.41,87.31,73.42],lead:[329.63,392,493.88,392,523.25,493.88,392,349.23]}};
  let song=null,songT=0,beatAt=0,beatN=0;
  function music(name){
    if(name===song)return;song=name;clearInterval(songT);if(!name)return;beatN=0;beatAt=0;
    songT=setInterval(()=>{
      if(!on||!ac||ac.state!=='running'||document.hidden){beatAt=0;return;}
      const s=SONGS[song],step=60/s.bpm/4;if(beatAt<ac.currentTime)beatAt=ac.currentTime+.06;
      while(beatAt<ac.currentTime+.24){
        const delay=beatAt-ac.currentTime,n=beatN%16,bar=Math.floor(beatN/16)%4,b=s.bass[bar];
        if(n%4===0)tone(130,.14,{type:'sine',vol:.34,to:42,delay});if(n===4||n===12)noise(.1,{vol:.13,f:1900,delay});if(n%2)noise(.03,{vol:.05,f:8000,delay});
        if([0,3,6,8,11,14].includes(n))tone(b,.17,{type:'sawtooth',vol:.055,delay});
        if(n%2===0){const k=(beatN/2+bar*3)%s.lead.length;if((beatN/2)%8!==5)tone(s.lead[k]*(bar===3?.89:1),.2,{vol:.045,delay});}
        beatN++;beatAt+=step;
      }
    },90);
  }
  function sfx(name){if(!on||!ac||!SOUNDS[name])return;try{SOUNDS[name]();}catch{}}
  function buzz(ms){if(on&&navigator.vibrate&&navigator.userActivation?.hasBeenActive!==false)try{navigator.vibrate(ms);}catch{}}// Android only; iPhone Safari has no vibration
  function paintSound(){document.querySelectorAll('[data-sound]').forEach(b=>{b.textContent=on?'🔊':'🔇';b.setAttribute('aria-label',on?'關閉音效':'開啟音效');b.setAttribute('aria-pressed',String(on));});}
  document.addEventListener('click',e=>{if(!e.target.closest('[data-sound]'))return;on=!on;try{localStorage.setItem(SOUND,on?'on':'off');}catch{}if(on){wake();sfx('heal');}paintSound();});
  paintSound();

  // ---- motion ----
  const topLayer=()=>[...document.querySelectorAll('dialog[open]')].pop()||document.body;// a modal hides everything outside it
  // Resolves when finished, or on time even if the browser pauses animations in a hidden tab.
  function anim(el,frames,o){if(!el||calm.matches||!el.animate)return Promise.resolve();const a=el.animate(frames,{easing:'ease-out',...o});return Promise.race([a.finished.catch(()=>{}),new Promise(r=>setTimeout(r,(o.duration||0)*(o.iterations||1)+(o.delay||0)+80))]);}
  const shake=(el,px=6,ms=260)=>anim(el,[0,-1,.8,-.6,.4,-.2,0].map((k,i)=>({transform:`translate(${k*px}px,${(i%2?k:-k)*px*.6}px)`})),{duration:ms,easing:'linear'});
  let canvas=null,g=null,bits=[],loop=0,then=0;
  function frame(now){
    const dt=Math.min(.04,(now-then)/1000);then=now;g.clearRect(0,0,innerWidth,innerHeight);
    bits=bits.filter(p=>(p.life-=dt)>0);
    for(const p of bits){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.s*dt;g.save();g.globalAlpha=Math.min(1,p.life/p.max*1.6);g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.c;if(p.t){g.font=`${p.r*3}px sans-serif`;g.textAlign='center';g.fillText(p.t,0,0);}else{g.beginPath();g.moveTo(0,-p.r);g.lineTo(p.r*.35,-p.r*.35);g.lineTo(p.r,0);g.lineTo(p.r*.35,p.r*.35);g.lineTo(0,p.r);g.lineTo(-p.r*.35,p.r*.35);g.lineTo(-p.r,0);g.lineTo(-p.r*.35,-p.r*.35);g.fill();}g.restore();}
    if(bits.length)loop=requestAnimationFrame(frame);else{loop=0;canvas.remove();}
  }
  // at: element or {x,y}. text: throw this character instead of sparks.
  function burst(at,{n=24,power=260,colors=['#d7ed8b','#f5d18e','#fff'],gravity=420,size=7,life=.8,text=''}={}){
    if(calm.matches||!at)return;
    const r=at.getBoundingClientRect?.(),x=r?r.left+r.width/2:at.x,y=r?r.top+r.height/2:at.y,w=r?r.width*.3:0,h=r?r.height*.3:0;
    if(!canvas){canvas=document.createElement('canvas');canvas.className='fx-canvas';canvas.setAttribute('aria-hidden','true');g=canvas.getContext('2d');}
    const d=Math.min(2,devicePixelRatio||1);if(!loop){canvas.width=innerWidth*d;canvas.height=innerHeight*d;g.setTransform(d,0,0,d,0,0);}
    if(canvas.parentNode!==topLayer())topLayer().append(canvas);
    for(let i=0;i<n&&bits.length<160;i++){const a=Math.random()*6.283,v=power*(.35+Math.random()*.75),l=life*(.6+Math.random()*.6);bits.push({x:x+(Math.random()-.5)*w*2,y:y+(Math.random()-.5)*h*2,vx:Math.cos(a)*v,vy:Math.sin(a)*v-power*.25,g:gravity,r:size*(.5+Math.random()),a:text?(Math.random()-.5)*.6:a,s:text?0:(Math.random()-.5)*9,life:l,max:l,c:colors[i%colors.length],t:text});}
    if(!loop){then=performance.now();loop=requestAnimationFrame(frame);}
  }

  // ---- tilt: any .card inside a .tilt box leans towards the finger, and its foil and light follow ----
  let live=null,next=null;
  function lean(card,x,y){// x,y from -1 to 1
    card.classList.add('live');const s=(card.parentNode.classList.contains('pop-holder')?card.parentNode:card).style;s.setProperty('--rx',`${(-y*13).toFixed(2)}deg`);s.setProperty('--ry',`${(x*15).toFixed(2)}deg`);s.setProperty('--mx',`${((x+1)*50).toFixed(1)}%`);s.setProperty('--my',`${((y+1)*50).toFixed(1)}%`);s.setProperty('--px',`${(-x*7).toFixed(1)}px`);s.setProperty('--py',`${(-y*7).toFixed(1)}px`);
  }
  function rest(){if(live){live.classList.remove('live');['--rx','--ry','--mx','--my','--px','--py'].forEach(k=>{live.style.removeProperty(k);live.parentNode?.style?.removeProperty(k);});live=null;}}
  document.addEventListener('pointermove',e=>{
    const c=e.target.closest?.('.tilt .card:not(.card-back)');if(c!==live)rest();if(!c||calm.matches)return;live=c;
    const first=!next;next={c,x:e.clientX,y:e.clientY};if(first)requestAnimationFrame(()=>{const p=next;next=null;if(p.c!==live)return;const r=p.c.getBoundingClientRect(),k=v=>Math.max(-1,Math.min(1,v));lean(p.c,k((p.x-r.left)/r.width*2-1),k((p.y-r.top)/r.height*2-1));});
  },{passive:true});
  for(const t of ['pointerup','pointercancel'])document.addEventListener(t,e=>{if(e.pointerType!=='mouse')rest();});
  document.addEventListener('pointerleave',rest);
  // One slow sweep of light, so a card feels solid before anyone touches it.
  function popOut(card,c){
    if(!c.cut)return;const box=card.querySelector('.card-photo'),W=card.offsetWidth,bx=box.offsetLeft,by=box.offsetTop,bw=box.offsetWidth,bh=box.offsetHeight,[x,y,w,h,r]=c.cut;
    const ph=Math.max(bh,bw/r),pw=ph*r,ox=bx+(bw-pw)/2,oy=by+(bh-ph)/2,i=new Image();// object-fit: cover, worked out by hand
    i.className=`pop-cat${c.cut[0]<.015||c.cut[0]+c.cut[2]>.985?' flat':''}`;i.alt='';i.draggable=false;i.src=`assets/cut/cat-${c.id}.webp`;
    const base=by+bh,left=ox+x*pw,top=oy+y*ph,cw=w*pw,ch=h*ph,cutL=x<.015,cutR=x+w>.985,k=cutL||cutR?1.07:1.16;Object.assign(i.style,{left:`${left-(k-1)*cw/2}px`,top:`${base-(base-top)*k}px`,width:`${cw*k}px`,height:`${ch*k}px`});
    // free at the top, tucked behind the frame below and where the photo itself ends
    const L=Math.max(0,bx-(left-(k-1)*cw/2)),R=Math.max(0,(left+cw+(k-1)*cw/2)-(bx+bw)),B=Math.max(0,(base-(base-top)*k+ch*k)-base);i.style.clipPath=`inset(-60px ${cutR?R+3:Math.max(0,R-W*.07)}px ${B}px ${cutL?L+3:Math.max(0,L-W*.07)}px)`;
    const holder=document.createElement('div');holder.className='pop-holder';card.replaceWith(holder);holder.append(card,i);
  }
  function show(card){
    if(!card||calm.matches)return;const t0=performance.now();
    requestAnimationFrame(function step(now){if(live)return;const k=(now-t0)/1100;if(k>=1||!card.isConnected){live=card;rest();return;}lean(card,Math.sin(k*6.283)*.75*(1-k*.4),Math.cos(k*6.283)*.35-.35);requestAnimationFrame(step);});
  }
  // Phone gyroscope for the big card. iPhone needs a tap to allow it.
  let zero=null,gyro=false;
  function onTilt(e){const c=document.querySelector('#card-dialog[open] #detail-card .card');if(!c||e.gamma===null||live){zero=null;return;}zero??={b:e.beta,g:e.gamma};const k=v=>Math.max(-1,Math.min(1,v));lean(c,k((e.gamma-zero.g)/22),k((e.beta-zero.b)/22));}
  const needsAsk=typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function';
  async function startGyro(){if(gyro||calm.matches||typeof DeviceOrientationEvent==='undefined')return gyro;try{if(needsAsk&&await DeviceOrientationEvent.requestPermission()!=='granted')return false;}catch{return false;}addEventListener('deviceorientation',onTilt);return gyro=true;}
  if(!needsAsk&&matchMedia('(pointer:coarse)').matches)startGyro();
  return{sfx,music,popOut,buzz,burst,shake,anim,show,topLayer,startGyro,canAskGyro:()=>needsAsk&&!gyro&&matchMedia('(pointer:coarse)').matches,get calm(){return calm.matches;}};
})();
window.FX=FX;
