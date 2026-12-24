// The 3D battle stage: a living room at night, built entirely in code, with the real cats cut out of their photos.
// battle.js and boss.js load this on demand and call its methods; if WebGL or the library is unavailable they keep the flat stage.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
const E={out:t=>1-(1-t)**3,in:t=>t**3,io:t=>t<.5?4*t**3:1-(-2*t+2)**3/2,back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,lin:t=>t};
const HUE={萌:['#ff8fb8','#ffd6e6'],懶:['#6fb2ff','#d7ebff'],皮:['#ffab3d','#fff0c2']};
const RIM={N:'#d7ed8b',R:'#8fe6e8',SR:'#c39bff',SSR:'#ffcf6b',SEC:'#ff9ee6'};
// Light for each day of the week: [sky top, sky bottom, moonlight, lamp, floor]
const MOODS=[['#0b1230','#3c3a78','#8fa8ff','#ffb46b','#4a3122'],['#07172b','#1f5a78','#7fd0ff','#ffc27a','#43301f'],['#1c0f2e','#a34a6a','#ff9ac0','#ffb070','#4b2c26'],['#06121f','#24506a','#9fd8ff','#ffcf8a','#3d2d22'],['#0a1a1c','#2c6a58','#9dffd8','#ffbf73','#453120'],['#140c2c','#5b3ba0','#b9a0ff','#ff9f6b','#472c2a'],['#1d1322','#d0693f','#ffbe8a','#ffcf7a','#4e3020']];

function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const loadImage=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
function pawPath(g,x,y,s){g.beginPath();g.ellipse(x,y+s*.28,s*.42,s*.34,0,0,TAU);g.fill();for(const [a,b,r] of [[-.46,-.08,.15],[-.17,-.36,.17],[.17,-.36,.17],[.46,-.08,.15]]){g.beginPath();g.ellipse(x+a*s,y+b*s,r*s,r*s*1.25,a*.5,0,TAU);g.fill();}}
// Particle pictures: 0 soft dot, 1 star, 2 heart, 3 paw, 4 ring, 5 z
const atlas=()=>canvasTexture(384,64,g=>{
  g.fillStyle='#fff';let r=g.createRadialGradient(32,32,0,32,32,30);r.addColorStop(0,'#fff');r.addColorStop(.3,'#ffffffcc');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);g.fillStyle='#fff';
  g.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8,k=i%2?8:29;g.lineTo(96+Math.sin(a)*k,32-Math.cos(a)*k);}g.fill();
  g.beginPath();g.moveTo(160,54);g.bezierCurveTo(120,30,136,4,160,20);g.bezierCurveTo(184,4,200,30,160,54);g.fill();
  pawPath(g,224,34,50);g.lineWidth=5;g.strokeStyle='#fff';g.beginPath();g.arc(288,32,24,0,TAU);g.stroke();
  g.font='900 52px sans-serif';g.textAlign='center';g.fillText('z',352,48);});

// ---- the cat: a cut-out puffed up by its own silhouette, so light and camera moves show a round body ----
const CAT_VERT=`uniform sampler2D hmap;uniform float depth,time,sway,puff;varying vec2 vUv;varying vec3 vN;varying float vH;
void main(){vUv=uv;float h=texture2D(hmap,uv).r,e=.022;vH=h;
vec2 g=vec2(texture2D(hmap,uv+vec2(e,0.)).r-texture2D(hmap,uv-vec2(e,0.)).r,texture2D(hmap,uv+vec2(0.,e)).r-texture2D(hmap,uv-vec2(0.,e)).r);
vN=normalize(normalMatrix*normalize(vec3(-g*2.6,1.)));vec3 p=position;p.z+=h*depth*puff;
p.x+=sin(time*1.7+uv.y*2.)*sway*uv.y*uv.y;p.y+=sin(time*2.3)*.012*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const CAT_FRAG=`uniform sampler2D map;uniform vec3 rim,flash,key,moon;uniform float flashAmt,dissolve,ghost,grey,time;uniform vec4 edge;varying vec2 vUv;varying vec3 vN;varying float vH;
float n2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n2(i),n2(i+vec2(1,0)),f.x),mix(n2(i+vec2(0,1)),n2(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 c=texture2D(map,vUv);float a=c.a;
a*=mix(1.,smoothstep(0.,.09,vUv.x),edge.x)*mix(1.,smoothstep(0.,.09,1.-vUv.x),edge.y)*mix(1.,smoothstep(0.,.05,1.-vUv.y),edge.z)*mix(1.,smoothstep(0.,.10,vUv.y),edge.w);
if(ghost>0.){gl_FragColor=vec4(rim*1.4,a*ghost);return;}
float aa=clamp((a-.45)/max(fwidth(a),.0001)+.5,0.,1.);if(aa<=0.)discard;float d=noise(vUv*14.)*.7+noise(vUv*40.)*.3;if(d<dissolve)discard;
vec3 n=normalize(vN);float k=max(dot(n,normalize(vec3(-.55,.6,.65))),0.),m=max(dot(n,normalize(vec3(.8,.35,.2))),0.),f=pow(1.-clamp(n.z,0.,1.),1.6);
vec3 col=mix(c.rgb,vec3(dot(c.rgb,vec3(.3,.59,.11)))*.55,grey);
col=col*(vec3(.40,.40,.50)+key*k*.9+moon*m*.5)+rim*f*1.1+moon*pow(m,5.)*.22;
col=mix(col,flash,flashAmt);col+=rim*3.*(1.-smoothstep(dissolve,dissolve+.07,d))*step(.001,dissolve);gl_FragColor=vec4(col,aa);}`;
function heightMap(img){// blurred silhouette = distance from the edge = how far the body bulges
  const n=72,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,n,n);const px=g.getImageData(0,0,n,n).data;
  let a=new Float32Array(n*n);const mask=new Float32Array(n*n);for(let i=0;i<n*n;i++)a[i]=mask[i]=px[i*4+3]/255;
  for(const r of [7,5,4])for(const [dx,dy] of [[1,0],[0,1]]){const b=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;for(let k=-r;k<=r;k++){const u=clamp(x+k*dx,0,n-1),v=clamp(y+k*dy,0,n-1);s+=a[v*n+u];}b[y*n+x]=s/(2*r+1);}a=b;}
  const out=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,h=Math.sqrt(clamp((a[i]-.32)/.62,0,1))*Math.min(1,mask[i]*1.4),j=((n-1-y)*n+x)*4;out[j]=out[j+1]=out[j+2]=h*255;out[j+3]=255;}
  const t=new THREE.DataTexture(out,n,n);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}

export function createStage(canvas,{calm=false}={}){
  let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch{return null;}
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(46,1,.1,60),composer=new EffectComposer(renderer),bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.6,1);
  composer.renderTarget1.samples=composer.renderTarget2.samples=4;// smooth fur edges
  composer.addPass(new RenderPass(scene,cam));composer.addPass(bloom);composer.addPass(new OutputPass());
  const cache=new Map(),actors={},room=new THREE.Group(),fxg=new THREE.Group();scene.add(room,fxg);
  let running=false,raf=0,last=0,slow=1,slowUntil=0,time=0,trauma=0,kick=0,tall=true,mood=MOODS[0],dpr=Math.min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.75:2),lag=0,frames=0,inset=.4,pointer={x:0,y:0};
  const tweens=new Set(),shot={p:V(0,1.8,7),l:V(0,1,0),f:46},goal={p:V(0,1.8,7),l:V(0,1,0),f:46,k:4};

  // ---- time ----
  const tween=(dur,fn,ease=E.io)=>new Promise(done=>{const t={at:0,dur:Math.max(.001,calm?Math.min(dur,.12):dur),fn,ease,done};tweens.add(t);fn(0);});
  const wait=s=>tween(s,()=>{});
  const freeze=(ms,k=.04)=>{if(calm)return;slow=k;slowUntil=performance.now()+ms;};
  const shake=n=>{if(!calm)trauma=Math.min(1,trauma+n);};
  const look=(p,l,f=46,k=5)=>{goal.p.copy(p);goal.l.copy(l);goal.f=f;goal.k=k;};

  // ---- particles ----
  const MAX=1100,P=Array.from({length:MAX},()=>({life:0})),pg=new THREE.BufferGeometry(),pp=new Float32Array(MAX*3),pc=new Float32Array(MAX*4),ps=new Float32Array(MAX*3);let pi=0;
  pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('tint',new THREE.BufferAttribute(pc,4));pg.setAttribute('info',new THREE.BufferAttribute(ps,3));
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{map:{value:atlas()},scale:{value:600}},
    vertexShader:`attribute vec4 tint;attribute vec3 info;uniform float scale;varying vec4 c;varying vec2 k;void main(){c=tint;k=info.yz;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(info.x*scale/-m.z,220.);}`,
    fragmentShader:`uniform sampler2D map;varying vec4 c;varying vec2 k;void main(){vec2 u=gl_PointCoord-.5;float s=sin(k.y),o=cos(k.y);u=mat2(o,-s,s,o)*u+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)discard;vec4 t=texture2D(map,vec2((u.x+k.x)/6.,1.-u.y));gl_FragColor=vec4(c.rgb*1.5,c.a*t.a);}`});
  const points=new THREE.Points(pg,pm);points.frustumCulled=false;scene.add(points);
  const tmpC=new THREE.Color();
  function spray(at,{n=20,kind=0,colors=['#fff'],speed=3,up=1,size=.16,life=.8,gravity=-4,spread=.15,drag=1.5,spin=3,dir=null}={}){
    for(let i=0;i<(calm?n/4:n);i++){const p=P[pi=(pi+1)%MAX],a=rand(TAU),z=rand(-1,1),r=Math.sqrt(1-z*z),v=speed*rand(.3,1);p.x=at.x+rand(-spread,spread);p.y=at.y+rand(-spread,spread);p.z=at.z+rand(-spread,spread);p.vx=r*Math.cos(a)*v+(dir?dir.x:0);p.vy=z*v+up+(dir?dir.y:0);p.vz=r*Math.sin(a)*v+(dir?dir.z:0);p.g=gravity;p.d=drag;p.max=p.life=life*rand(.5,1.2);p.s=size*rand(.5,1.3);p.k=kind;p.r=rand(TAU)*(spin?1:0);p.w=rand(-spin,spin);tmpC.set(colors[i%colors.length]);p.cr=tmpC.r;p.cg=tmpC.g;p.cb=tmpC.b;}
  }
  function stepParticles(dt){for(let i=0;i<MAX;i++){const p=P[i];if(p.life<=0){pc[i*4+3]=0;ps[i*3]=0;continue;}p.life-=dt;const k=Math.exp(-p.d*dt);p.vx*=k;p.vy=p.vy*k+p.g*dt;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.02&&p.vy<0){p.vy*=-.35;p.y=.02;}p.r+=p.w*dt;const l=Math.max(0,p.life/p.max);pp[i*3]=p.x;pp[i*3+1]=p.y;pp[i*3+2]=p.z;pc[i*4]=p.cr;pc[i*4+1]=p.cg;pc[i*4+2]=p.cb;pc[i*4+3]=Math.min(1,l*2);ps[i*3]=p.s*(.5+l*.5);ps[i*3+1]=p.k;ps[i*3+2]=p.r;}pg.attributes.position.needsUpdate=pg.attributes.tint.needsUpdate=pg.attributes.info.needsUpdate=true;}

  // ---- one-shot shapes ----
  const glow=(color,o=1)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  const ringGeo=new THREE.RingGeometry(.86,1,64),pawTex=canvasTexture(256,256,g=>{g.fillStyle='#fff';pawPath(g,128,128,210);});
  const slashTex=canvasTexture(256,64,g=>{const k=g.createLinearGradient(0,0,256,0);k.addColorStop(0,'#fff0');k.addColorStop(.6,'#fff');k.addColorStop(1,'#fff0');g.fillStyle=k;g.beginPath();g.moveTo(0,32);g.quadraticCurveTo(128,-4,256,32);g.quadraticCurveTo(128,40,0,32);g.fill();});
  function once(mesh,dur,fn){fxg.add(mesh);return tween(dur,t=>fn(t,mesh),E.lin).then(()=>{fxg.remove(mesh);mesh.material.dispose();});}
  function shock(at,color,size=2,dur=.55){const m=new THREE.Mesh(ringGeo,glow(color));m.position.set(at.x,.03,at.z);m.rotation.x=-Math.PI/2;return once(m,dur,t=>{m.scale.setScalar(.2+E.out(t)*size);m.material.opacity=1-t;});}
  function slash(at,color,angle,size=1.7){const mat=glow(color);mat.map=slashTex;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.26),mat);m.position.copy(at);m.quaternion.copy(cam.quaternion);m.rotateZ(angle);return once(m,.3,t=>{m.scale.set(size*(.35+E.out(t)*.9),size*(1-t*.75),1);mat.opacity=1-t**2;});}
  function stamp(at,color,size=1){const mat=glow(color);mat.map=pawTex;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);m.position.copy(at);m.quaternion.copy(cam.quaternion);m.rotateZ(rand(-.5,.5));return once(m,.5,t=>{m.scale.setScalar(size*(t<.18?lerp(2.6,1,E.in(t/.18)):1+t*.12));mat.opacity=t<.18?t/.18:1-((t-.18)/.82)**2;});}
  function flare(at,color,power=30,dur=.35){const l=new THREE.PointLight(color,power,9,1.6);l.position.copy(at);fxg.add(l);return tween(dur,t=>{l.intensity=power*(1-t);},E.out).then(()=>fxg.remove(l));}

  // ---- the room ----
  let dust,stars,strings=[],mats={};
  function buildRoom(m,festive){
    mood=m;room.traverse(o=>{o.geometry?.dispose();});room.clear();strings=[];scene.fog=new THREE.Fog(m[0],9,24);scene.background=new THREE.Color(m[0]).multiplyScalar(.45);
    const add=(geo,mat,x,y,z,o={})=>{const q=new THREE.Mesh(geo,mat);q.position.set(x,y,z);if(o.order)q.renderOrder=o.order;if(o.s)q.scale.set(...o.s);if(o.r)q.rotation.set(...o.r);room.add(q);return q;},std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
    const wood=canvasTexture(512,512,(g,w)=>{g.fillStyle=m[4];g.fillRect(0,0,w,w);for(let i=0;i<8;i++){for(let k=0;k<26;k++){g.strokeStyle=`rgba(${k%2?'255,220,170':'0,0,0'},${rand(.02,.09)})`;g.beginPath();const y=i*64+rand(64);g.moveTo(0,y);g.bezierCurveTo(170,y+rand(-7,7),340,y+rand(-7,7),512,y);g.stroke();}g.fillStyle='#0009';g.fillRect(0,i*64,w,2.5);g.fillRect((i*197)%512,i*64,2.5,64);}});wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.repeat.set(5,5);
    add(new THREE.PlaneGeometry(40,30),new THREE.MeshStandardMaterial({map:wood,roughness:.32,metalness:.12,transparent:true,opacity:.86}),0,0,-4,{r:[-Math.PI/2,0,0],order:2});
    // round rug with a paw, the ring they fight in
    const rug=canvasTexture(512,512,g=>{g.translate(256,256);for(const [r,c] of [[254,m[1]],[238,'#b9a47c'],[226,m[1]],[150,'#b9a47c66'],[145,m[1]]]){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();}g.fillStyle='#a08d69';for(let i=0;i<12;i++){g.save();g.rotate(i*TAU/12);pawPath(g,0,-186,34);g.restore();}g.globalAlpha=.55;pawPath(g,0,0,170);});
    add(new THREE.CircleGeometry(3.3,64),new THREE.MeshStandardMaterial({map:rug,roughness:.95,transparent:true,opacity:.84}),0,.012,0,{r:[-Math.PI/2,0,0],order:3});
    // back wall with a tall window
    const wall=std(new THREE.Color(m[1]).multiplyScalar(.34));add(new THREE.BoxGeometry(12,9,.3),wall,-9.4,4,-7);add(new THREE.BoxGeometry(12,9,.3),wall,9.4,4,-7);add(new THREE.BoxGeometry(8,2.4,.3),wall,0,7.6,-7);add(new THREE.BoxGeometry(8,.9,.5),std('#2c1d15'),0,.45,-7);
    const sky=canvasTexture(512,512,(g,w,h)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,m[0]);k.addColorStop(.75,m[1]);k.addColorStop(1,m[3]);g.fillStyle=k;g.fillRect(0,0,w,h);for(let i=0;i<150;i++){g.fillStyle=`rgba(255,255,255,${rand(.2,1)})`;g.fillRect(rand(w),rand(h*.6),rand(.6,2.2),rand(.6,2.2));}
      const q=g.createRadialGradient(356,132,20,356,132,150);q.addColorStop(0,'#fffbe8');q.addColorStop(.2,'#fff3c4');q.addColorStop(.24,'#fff3c455');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,w,h);
      g.fillStyle='#05070f';for(let x=0;x<w;x+=34){const b=rand(40,130);g.fillRect(x,h-b,30,b);g.fillStyle='#ffd98a';for(let y=h-b+8;y<h;y+=13)for(let c=0;c<3;c++)if(Math.random()<.35)g.fillRect(x+4+c*9,y,4,6);g.fillStyle='#05070f';}});
    add(new THREE.PlaneGeometry(9,7.2),new THREE.MeshBasicMaterial({map:sky,fog:false,color:new THREE.Color(.95,.95,.95)}),0,4,-8.4);
    const frame=std('#6e5a48',{roughness:.6});for(const x of [-3.4,-1.13,1.13,3.4])add(new THREE.BoxGeometry(.13,5.6,.16),frame,x,3.7,-6.86);for(const y of [1,3.2,6.4])add(new THREE.BoxGeometry(6.9,.13,.16),frame,0,y,-6.86);
    for(const s of [-1,1]){const g=new THREE.PlaneGeometry(2,6.6,40,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*13)*.13);g.computeVertexNormals();add(g,std(m[1],{side:THREE.DoubleSide,roughness:1}),s*4.3,3.5,-6.5);}
    // sofa, cat tree, lamp, yarn: big and dark, so the cats feel small and heroic
    const sofa=std(new THREE.Color(m[1]).multiplyScalar(.5));add(new THREE.BoxGeometry(4.6,1.1,1.6),sofa,-5.6,.6,-4.6);add(new THREE.BoxGeometry(4.6,1.5,.5),sofa,-5.6,1.6,-5.3);for(const x of [-7.8,-3.4])add(new THREE.BoxGeometry(.5,1.6,1.6),sofa,x,.9,-4.6);add(new THREE.SphereGeometry(.5,20,14),std(m[3]),-4.3,1.45,-4.5,{s:[1,.8,.6]});
    const rope=std('#b08a5a',{roughness:1}),carpet=std('#8a6f56',{roughness:1});add(new THREE.CylinderGeometry(.17,.17,4,16),rope,5,2,-4.7);add(new THREE.CylinderGeometry(.17,.17,2.5,16),rope,6.2,1.25,-4.3);for(const [x,y,z,r] of [[5.5,.12,-4.6,1.25],[6.2,2.5,-4.3,.75],[5,4,-4.7,.8]])add(new THREE.CylinderGeometry(r,r,.2,28),carpet,x,y,z);
    add(new THREE.CylinderGeometry(.05,.05,3.4,10),std('#2a2018'),-3.1,1.7,-5.4);add(new THREE.CylinderGeometry(.4,.68,.8,28,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(m[3]).multiplyScalar(1.35),side:THREE.DoubleSide}),-3.1,3.55,-5.4);
    for(const [x,z,r,c] of [[2.9,-2.5,.42,'#ff8fa8'],[3.5,-2.1,.26,'#8fd6ff']]){const y=add(new THREE.SphereGeometry(r,24,18),std(c,{roughness:1}),x,r,z);for(let i=0;i<4;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(r*1.005,.012,6,40),std('#fff'));t.rotation.set(rand(3),rand(3),0);y.add(t);}}
    // lights
    room.add(new THREE.HemisphereLight(m[2],m[4],.42));const moon=new THREE.DirectionalLight(m[2],1.5);moon.position.set(3,6,-6);const lamp=new THREE.PointLight(m[3],20,15,1.5);lamp.position.set(-3,3.6,-3.4);const front=new THREE.DirectionalLight('#fff1dc',.42);front.position.set(-3,5,7);room.add(moon,lamp,front);mats.key=new THREE.Color(m[3]).lerp(new THREE.Color('#fff'),.62);mats.moon=new THREE.Color(m[2]);
    // moonbeam
    for(const x of [-1.6,1.7]){const g=new THREE.PlaneGeometry(2.1,9);const t=canvasTexture(8,128,(q)=>{const k=q.createLinearGradient(0,0,0,128);k.addColorStop(0,'#ffffff66');k.addColorStop(1,'#fff0');q.fillStyle=k;q.fillRect(0,0,8,128);});const b=glow(m[2],.1);b.map=t;add(g,b,x+.7,3.4,-3.6,{r:[-.95,0,.12],order:5});}
    // string lights
    const cols=festive?['#ff5a5a','#7dff9a','#ffd45a','#7ab8ff']:['#ffd89a','#ffe9c4'];for(let i=0;i<34;i++){const u=i/33,x=-6.5+u*13,c=new THREE.Color(cols[i%cols.length]);const b=add(new THREE.SphereGeometry(.062,10,8),new THREE.MeshBasicMaterial({color:c.clone().multiplyScalar(2.6)}),x,6.35-Math.sin(u*Math.PI*3%Math.PI)*.75,-6.3);b.userData={c,o:rand(TAU)};strings.push(b);}
    const fall=(n,box,size,color)=>{const g=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=rand(-box[0],box[0]);a[i*3+1]=rand(box[1]);a[i*3+2]=rand(box[2],box[3]);}g.setAttribute('position',new THREE.BufferAttribute(a,3));const q=new THREE.Points(g,new THREE.PointsMaterial({size,color,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));room.add(q);return q;};
    dust=fall(130,[6,5,-5,4],.028,m[3]);stars=festive?fall(260,[5,8,-8.2,-7.1],.07,'#fff'):null;
  }

  // ---- actors ----
  const loadCard=c=>{if(!cache.has(c.id))cache.set(c.id,(async()=>{const [cut,photo]=await Promise.all([loadImage(`assets/cut/cat-${c.id}.webp`),loadImage(c.image.replace('assets/','assets/thumb/'))]);const map=new THREE.Texture(cut);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;return{map,h:heightMap(cut),photo,cut};})());return cache.get(c.id);};
  function faceTexture(card,photo){const rc=RIM[card.rarity];return canvasTexture(512,717,(g,w,h)=>{
    const k=g.createLinearGradient(0,0,w,h);if(card.rarity==='SEC')['#a7f5ff','#b08bf5','#fddf8c','#91ead4','#ff9ed2'].forEach((c,i)=>k.addColorStop(i/4,c));else{k.addColorStop(0,rc);k.addColorStop(.35,'#2a2a22');k.addColorStop(.62,rc);k.addColorStop(1,'#2a2a22');}
    g.fillStyle=k;g.beginPath();g.roundRect(0,0,w,h,34);g.fill();g.save();g.beginPath();g.roundRect(20,20,w-40,h-128,18);g.clip();
    const s=document.createElement('canvas');s.width=26;s.height=36;s.getContext('2d').drawImage(photo,0,0,26,36);g.imageSmoothingQuality='high';g.filter='none';g.drawImage(s,0,0,w,h-90);g.fillStyle='#0b0f1a8c';g.fillRect(0,0,w,h);const v=g.createRadialGradient(w/2,h*.42,40,w/2,h*.42,h*.55);v.addColorStop(0,rc+'70');v.addColorStop(1,'#0000');g.fillStyle=v;g.fillRect(0,0,w,h);
    g.strokeStyle='#ffffff1c';g.lineWidth=3;for(let i=0;i<9;i++){g.beginPath();g.moveTo(w/2,h*.45);const a=i*TAU/9+.2;g.lineTo(w/2+Math.cos(a)*w,h*.45+Math.sin(a)*w);g.stroke();}g.restore();
    g.fillStyle='#fff';g.shadowColor='#000';g.shadowBlur=10;g.font='800 46px "Noto Sans TC","PingFang TC",sans-serif';g.textBaseline='middle';g.fillText(card.name,30,h-58,w-150);g.textAlign='right';g.font='800 40px "Space Grotesk",sans-serif';g.fillStyle=rc;g.fillText(card.rarity,w-30,h-58);});}
  const shadowTex=canvasTexture(128,128,g=>{const k=g.createRadialGradient(64,64,4,64,64,62);k.addColorStop(0,'#000d');k.addColorStop(1,'#0000');g.fillStyle=k;g.fillRect(0,0,128,128);});
  function bodyMesh(tex,w,h,rim,edge){
    const u={map:{value:tex.map},hmap:{value:tex.h},depth:{value:Math.min(w,h)*.34},time:{value:0},sway:{value:.03},puff:{value:1},rim:{value:new THREE.Color(rim)},flash:{value:new THREE.Color('#fff')},flashAmt:{value:0},key:{value:mats.key},moon:{value:mats.moon},dissolve:{value:0},ghost:{value:0},grey:{value:0},edge:{value:new THREE.Vector4(...edge)}};
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,38,46).translate(0,h/2,0),new THREE.ShaderMaterial({uniforms:u,vertexShader:CAT_VERT,fragmentShader:CAT_FRAG,side:THREE.DoubleSide,alphaToCoverage:true}));m.frustumCulled=false;return m;
  }
  function makeActor(id,{tex,w,h,rim,edge,card,type,scale=1}){
    drop(id);const g=new THREE.Group(),body=bodyMesh(tex,w,h,rim,edge),shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.renderOrder=4;scene.add(shadow);
    const a={id,g,body,shadow,card:null,w,h,scale,type,rim,home:V(),turn:0,sink:0,off:V(),rot:V(),sq:V(1,1,1),up:0,front:.1,lift:0,out:false};
    if(card){const face=faceTexture(card,tex.photo),side=new THREE.MeshStandardMaterial({color:rim,metalness:.75,roughness:.28,emissive:rim,emissiveIntensity:.25}),back=new THREE.MeshStandardMaterial({color:'#26341a',roughness:.6}),mesh=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.1,.05),[side,side,side,side,new THREE.MeshBasicMaterial({map:face,color:'#c4c4c4',alphaTest:.5}),back]);mesh.position.y=1.05;a.card=mesh;g.add(mesh);a.lift=.36;a.front=.1;}
    g.add(body);g.scale.setScalar(scale);scene.add(g);
    // floor reflection: the same meshes again, upside down under a half-clear floor
    const mirror=new THREE.Group();mirror.scale.set(1,-1,1);const mb=new THREE.Mesh(body.geometry,body.material);mb.frustumCulled=false;const mg=new THREE.Group();mg.add(mb);let mc=null;if(a.card){mc=new THREE.Mesh(a.card.geometry,a.card.material);mg.add(mc);}mirror.add(mg);scene.add(mirror);a.mirror={root:mirror,g:mg,b:mb,c:mc};
    return actors[id]=a;
  }
  function drop(id){const a=actors[id];if(!a)return;scene.remove(a.g,a.shadow,a.mirror.root);a.body.geometry.dispose();a.body.material.dispose();delete actors[id];}
  async function seatCat(id,card,scale=1){const tex=await loadCard(card),[x,y,cw,ch,ratio]=card.cut,A=cw*ratio/ch,h=Math.min(1.92,1.72/A),near=.012;return makeActor(id,{tex,w:h*A,h,rim:RIM[card.rarity],edge:[x<near?1:0,x+cw>1-near?1:0,y<near?1:0,y+ch>1-near?1:0],card,type:card.type,scale});}
  async function seatBoss(svg,type){const img=await loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="960" height="800" ')));const c=document.createElement('canvas');c.width=960;c.height=800;c.getContext('2d').drawImage(img,0,0,960,800);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;const a=makeActor('boss',{tex:{map,h:heightMap(c)},w:4.2,h:3.5,rim:HUE[type][0],edge:[0,0,0,0],type});a.body.material.uniforms.depth.value=1.1;a.boss=true;return a;}
  const at=(a,y=.55)=>V(a.home.x+a.off.x,a.up+a.lift*a.scale+a.off.y+a.h*a.scale*y,a.home.z+a.off.z+.35*a.scale);
  function poseActors(){for(const a of Object.values(actors)){
    const u=a.body.material.uniforms;u.time.value=time+a.home.x;a.g.position.set(a.home.x,a.up,a.home.z);a.g.rotation.y=a.turn;if(a.card&&!a.fallen)a.card.position.y=1.05-a.sink*2.4;
    const c=Math.cos(-a.turn),s=Math.sin(-a.turn),ox=a.off.x*c+a.off.z*s,oz=-a.off.x*s+a.off.z*c;
    a.body.position.set(ox/a.scale,a.lift+a.off.y/a.scale,a.front+oz/a.scale);a.body.rotation.set(a.rot.x,a.rot.y,a.rot.z);a.body.scale.copy(a.sq);
    const m=a.mirror;m.root.visible=a.g.visible;m.g.position.copy(a.g.position);m.g.rotation.copy(a.g.rotation);m.g.scale.copy(a.g.scale);m.b.position.copy(a.body.position);m.b.rotation.copy(a.body.rotation);m.b.scale.copy(a.body.scale);m.b.visible=a.body.visible;if(m.c){m.c.position.copy(a.card.position);m.c.rotation.copy(a.card.rotation);m.c.visible=a.card.visible&&a.sink<.02;}
    const high=Math.max(0,a.off.y+a.up);a.shadow.visible=a.g.visible;a.shadow.position.set(a.home.x+a.off.x,.02,a.home.z+a.off.z+.1);const k=a.w*a.scale*(1.25-Math.min(.6,high*.22));a.shadow.scale.set(k,k*.55,1);a.shadow.material.opacity=.85/(1+high*1.2);}}

  // ---- cameras ----
  function layout(kind,cut=true){
    tall=cam.aspect<1.3;
    if(kind==='duel'){for(const [id,p,r] of tall?[['me',V(-.72,0,1.1),.3],['foe',V(.86,0,-1.35),-.34]]:[['me',V(-2.05,0,.95),.42],['foe',V(2.05,0,-1),-.42]]){const a=actors[id];if(a){a.home.copy(p);a.turn=r;}}}
    else{const gap=tall?1.12:1.75;for(let i=0;i<3;i++){const a=actors['cat'+i];if(a)a.home.set((a.slot-1)*gap,0,1.55-Math.abs(a.slot-1)*.12),a.turn=-(a.slot-1)*.16;}if(actors.boss)actors.boss.home.set(0,0,-2.1);}
    stage.kind=kind;wide(cut);
  }
  function wide(cut){const b=stage.kind==='boss';look(b?(tall?V(0,2.05,6.35):V(0,2.1,6.6)):(tall?V(.28,1.72,6):V(.2,1.75,6.1)),b?(tall?V(0,1.72,-.6):V(0,1.6,-.6)):(tall?V(.07,1.42,-.1):V(0,1.2,-.2)),b?(tall?52:44):(tall?50:42),2.4);if(cut){shot.p.copy(goal.p);shot.l.copy(goal.l);shot.f=goal.f;}}
  const over=(a,b,k=6)=>{if(a.id==='foe'){look(V(b.home.x+.85,1.6,b.home.z+(tall?4.6:4)),at(b,.6).lerp(V(a.home.x,1.2,a.home.z),.4),48,k);return;}const s=Math.sign(b.home.x-a.home.x)||1;look(V(a.home.x-s*.35,1.5,a.home.z+3.9),at(b,.6).lerp(at(a,.6),.35),46,k);};
  const hero=(b,s,k=9)=>look(V(b.home.x-s*.9,1.25,b.home.z+3.3*(b.boss?1.6:1)),at(b,.62),46,k);// where the blow lands
  const close=(a,k=6,d=2.5)=>{const p=at(a,.62);look(V(p.x+Math.sin(a.turn)*.9,p.y+.05,p.z+d*a.scale**.5),p,38,k);};
  function screenPos(id,y=.6){const a=actors[id];if(!a)return{x:innerWidth/2,y:innerHeight*.3};const p=at(a,y).project(cam),r=canvas.getBoundingClientRect();return{x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height};}

  // red rings under the spots (or cats) a boss is aiming at
  const aims=[0,1,2].map(()=>{const m=new THREE.Mesh(ringGeo,glow('#ff4a2a',0));m.rotation.x=-Math.PI/2;m.renderOrder=6;scene.add(m);return m;});let aimed=[];
  function marks(list){aimed=list;}
  function poseMarks(){const gap=tall?1.12:1.75;aims.forEach((m,i)=>{const on=stage.kind==='boss'&&aimed.includes(i);m.visible=on;if(!on)return;m.position.set((i-1)*gap,.035,1.6-Math.abs(i-1)*.12);m.scale.setScalar(.58+Math.sin(time*7)*.06);m.material.opacity=.75+Math.sin(time*7)*.25;});}
  // ---- acting ----
  const U=a=>a.body.material.uniforms;
  function ghost(a,color){if(calm)return;const m=bodyMesh({map:U(a).map.value,h:U(a).hmap.value},a.w,a.h,color||a.rim,U(a).edge.value.toArray());m.material.transparent=true;m.material.depthWrite=false;m.material.blending=THREE.AdditiveBlending;m.material.uniforms.puff.value=.6;a.body.getWorldPosition(m.position);a.body.getWorldQuaternion(m.quaternion);a.body.getWorldScale(m.scale);fxg.add(m);tween(.28,t=>{m.material.uniforms.ghost.value=.55*(1-t);},E.lin).then(()=>{fxg.remove(m);m.geometry.dispose();m.material.dispose();});}
  const squash=(a,x,y,d=.12)=>{const s=a.sq.clone();return tween(d,t=>{a.sq.set(lerp(s.x,x,t),lerp(s.y,y,t),1);},E.out);};
  function flash(a,color='#fff',d=.22,k=.95){const u=U(a);u.flash.value.set(color).multiplyScalar(1.7);return tween(d,t=>{u.flashAmt.value=k*(1-t);},E.out);}
  async function moveBody(a,to,d,{arc=0,spin=0,trail=true,ease=E.io,sx=1,sy=1}={}){const f=a.off.clone(),r=a.rot.z,s=a.sq.clone();let n=0;await tween(d,t=>{a.off.lerpVectors(f,to,t);a.off.y+=Math.sin(Math.min(1,t)*Math.PI)*arc;a.rot.z=r+spin*t;a.sq.set(lerp(s.x,sx,t),lerp(s.y,sy,t),1);if(trail&&t*7>n){n++;ghost(a);}},ease);a.off.copy(to);}
  const toward=(a,b,gap=.9)=>{const d=b.home.clone().sub(a.home),l=d.length()||1;return d.multiplyScalar(Math.max(0,l-gap)/l).setY(0);};
  // Wind up and fly to the target; hangs there until the player's timing is known.
  async function windup(id,to,style){
    const a=actors[id],b=actors[to],hue=HUE[a.type];stage.sound?.('jump');over(a,b,5);
    spray(V(a.home.x,.1,a.home.z+.3),{n:10,colors:['#cbb79a'],speed:1.6,size:.2,life:.5,gravity:-1});
    await squash(a,1.16,.76,.17);if(a.card)tween(.13,t=>{a.sink=t;},E.in);const front=toward(a,b,b.boss?1.5:.95);front.y=b.boss?1:.15;
    if(style==='slam'){look(V(b.home.x*.6,.75,b.home.z+4.4),at(b,.9),56,5);front.y=3.1;front.z+=.1;await moveBody(a,front,.42,{ease:E.out,sx:.9,sy:1.15});}
    else if(style==='dash'){spray(at(a),{n:22,kind:1,colors:hue,speed:3,size:.16,life:.4});front.x-=.9*Math.sign(b.home.x-a.home.x||1);await moveBody(a,front,.24,{ease:E.in,sx:1.25,sy:.85});over(a,b,9);}
    else if(style==='stamp'){front.multiplyScalar(.45);front.y=.5;await moveBody(a,front,.4,{arc:.6,ease:E.out});tween(.6,t=>{a.off.y=front.y+Math.sin(t*TAU)*.06;},E.lin);}
    else await moveBody(a,front.setY(.5),.36,{arc:.75,spin:-.22*Math.sign(b.home.x-a.home.x||1),ease:E.in});
  }
  // o: {dmg, mult, blocked, ko}; weight 0..1; grade: perfect / good / miss
  async function impact(id,to,style,o,weight,grade){
    const a=actors[id],b=actors[to],hue=HUE[a.type],hit=at(b,.55),best=grade==='perfect',push=V(Math.sign(b.home.x-a.home.x||1)*(.25+weight*.5),0,-.25-weight*.3),n=Math.round(20+weight*70);
    const land=(k=1,last=true)=>{flash(b,best?'#fff6c9':'#ffffff',.2);flare(hit,hue[0],26+60*weight*k,.3);shake((.22+weight*.5)*k);if(last)freeze(best?150:70+weight*70);spray(hit,{n:n*k,kind:a.type==='萌'?2:a.type==='懶'?0:1,colors:[...hue,'#fff'],speed:4.5+weight*4,size:.17+weight*.1,life:.75});};
    if(o.blocked){stage.sound?.('clang');const m=new THREE.Mesh(new THREE.SphereGeometry(1.1*b.scale,28,20),new THREE.MeshBasicMaterial({color:'#ffdc9a',transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,wireframe:true}));m.position.copy(hit);once(m,.45,t=>{m.scale.setScalar(1+t*.35);m.material.opacity=.7*(1-t);m.rotation.y=t;});spray(hit,{n:26,kind:1,colors:['#ffdc9a','#fff'],speed:5,size:.15,life:.5});shake(.2);freeze(90);await wait(.1);return;}
    if(style==='slam'){const y=b.boss?1.6:.4,s=a.off.clone();look(V(b.home.x+.2,.55,b.home.z+3.9),at(b,.35),58,9);await tween(.13,t=>{a.off.y=lerp(s.y,y,t);a.sq.set(1.15+t*.35,1.15-t*.3,1);},E.in);stage.sound?.('slam');land(1.3);shake(.45);shock(b.home,hue[0],3.4);shock(b.home,'#fff',2.2,.4);spray(V(b.home.x,.1,b.home.z),{n:46,colors:['#d6c4a6','#fff'],speed:5,up:.4,size:.3,life:.8,gravity:-1.5});tween(.16,t=>{b.sq.set(1+t*.35,1-t*.45,1);},E.out);}
    else if(style==='dash'){hero(b,Math.sign(b.home.x-a.home.x||1));const s=a.off.clone(),r=b.boss?1:.6,times=weight>.4||best?4:3;for(let i=0;i<times;i++){const f=i===times-1,p=V(s.x+(i%2?-.1:1.7)*Math.sign(b.home.x-a.home.x||1),.2+rand(.5),s.z+(i%2?.35:-.25));stage.sound?.('slash');slash(hit.clone().add(V(rand(-.25,.25),rand(-.35,.35),.3)),i%2?hue[1]:hue[0],(i%2?-.7:.7)+rand(-.3,.3),(1.6+weight)*r*1.6);land(f?1.1:.35,f);tween(.09,t=>{a.off.lerpVectors(s,p,t);},E.lin);ghost(a,hue[0]);tween(.12,t=>{b.off.x=Math.sin(t*Math.PI)*(i%2?-.18:.18);},E.lin);await wait(f?.06:.105);s.copy(p);}}
    else if(style==='stamp'){hero(b,Math.sign(b.home.x-a.home.x||1),6);const times=Math.round(3+weight*4)+(best?1:0);for(let i=0;i<times;i++){const f=i===times-1,p=hit.clone().add(V(rand(-.6,.6),rand(-.6,.6),.45+i*.02));stamp(f?hit.clone().add(V(0,0,.6)):p,i%2?hue[1]:hue[0],(f?2.1:.95)*(b.boss?1.5:1));await wait(.085);stage.sound?.(f?'slam':'pop');land(f?1.1:.3,f);tween(.1,t=>{b.sq.set(1+Math.sin(t*Math.PI)*.13,1-Math.sin(t*Math.PI)*.13,1);},E.lin);if(!f)await wait(.03);}}
    else{hero(b,Math.sign(b.home.x-a.home.x||1),7);stage.sound?.('slash');for(const q of [-.22,0,.22])slash(hit.clone().add(V(q,0,.35)),hue[1],-1+q*.3,1.7+weight);land();}
    if(best){spray(hit,{n:40,kind:1,colors:['#fff6c9','#ffd45a'],speed:8,size:.22,life:.6});shock(b.home,'#ffd45a',2.8,.5);}
    tween(.12,t=>{b.off.copy(push).multiplyScalar(t);b.rot.z=-.16*Math.sign(push.x)*t;},E.out).then(()=>tween(.3,t=>{b.off.copy(push).multiplyScalar(1-t);b.rot.z=-.16*Math.sign(push.x)*(1-t);b.sq.lerp(V(1,1,1),t);},E.back));
    await wait(.16);
  }
  async function goHome(id){const a=actors[id];if(a.card)tween(.24,t=>{a.sink=1-t;},E.back);await moveBody(a,V(),.34,{arc:.7,ease:E.out,trail:false});a.rot.set(0,0,0);squash(a,1.14,.84,.08).then(()=>squash(a,1,1,.16));spray(V(a.home.x,.1,a.home.z+.3),{n:6,colors:['#cbb79a'],speed:1,size:.16,life:.4,gravity:-1});wide();}
  async function aura(id,kind){// guard, heal, charge, weak (cast on somebody else)
    const a=actors[id],p=at(a,.45);
    if(kind==='guard'){close(a,5,2.9);stage.sound?.('guard');await squash(a,1.24,.7,.16);const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1.15*a.scale,2),new THREE.MeshBasicMaterial({color:'#ffd894',wireframe:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.copy(p);spray(p,{n:26,colors:['#ffd894','#fff'],speed:2,size:.14,gravity:0,life:.8});await once(m,.55,t=>{m.scale.setScalar(E.back(Math.min(1,t*2)));m.material.opacity=.75*(1-t**3);m.rotation.y=t*1.4;});squash(a,1.06,.94,.15);}
    else if(kind==='heal'){close(a,4,3.1);stage.sound?.('heal');for(let i=0;i<3;i++){shock(a.home,'#c9ff9a',1.5,.7);spray(V(a.home.x,.2,a.home.z+.3),{n:18,kind:i%2?2:1,colors:['#d7ff9a','#fff','#9affc4'],speed:.7,up:2.1,size:.17,gravity:.6,life:1.1,spread:.6});flash(a,'#d7ff9a',.4,.35);await wait(.2);}}
    else if(kind==='charge'){close(a,4,2.6);stage.sound?.('charge');for(let i=0;i<5;i++){spray(V(a.home.x,.1,a.home.z+.2),{n:14,colors:['#ff7a3d','#ffd45a'],speed:.8,up:3+i*.5,size:.26,gravity:1.5,life:.6,spread:.55});tween(.1,t=>{a.off.x=Math.sin(t*30)*.03;},E.lin);shake(.06);await wait(.1);}flash(a,'#ffb35a',.35,.6);shock(a.home,'#ff8a3d',2.2);a.off.x=0;}
    else{close(a,5,3);stage.sound?.('weak');spray(p,{n:34,colors:['#8a6bd8','#4b3b8f'],speed:1.4,up:-.5,size:.32,gravity:-1.2,life:1.1});flash(a,'#7a5cd0',.6,.6);await tween(.5,t=>{a.sq.set(1+Math.sin(t*9)*.03,1-Math.sin(t*Math.PI)*.14,1);},E.lin);}
    wide();
  }
  async function spotlight(id){// exclusive move: the room goes dark and the cat owns the frame
    const a=actors[id];stage.sound?.('omen');close(a,9,2);tween(.25,t=>{renderer.toneMappingExposure=lerp(1.12,.42,t);});flash(a,a.rim,.6,.55);for(let i=0;i<3;i++){spray(at(a,.4),{n:22,kind:1,colors:[a.rim,'#fff'],speed:3,size:.2,gravity:0,life:.7});shock(a.home,a.rim,2.4,.6);await wait(.17);}tween(.4,t=>{renderer.toneMappingExposure=lerp(.42,1.12,t);});}
  async function enter(id,quick){const a=actors[id],s=id==='foe'?1:id==='me'?-1:0,home=a.turn;a.g.visible=true;a.body.visible=false;U(a).dissolve.value=U(a).grey.value=0;if(a.card)a.card.rotation.set(0,0,0);stage.sound?.('whoosh');
    await tween(quick?.36:.5,t=>{a.up=(1-t)*4.6;a.turn=home+(1-t)*TAU*1.5*(s||1);},E.in);a.up=0;a.turn=home;stage.sound?.('drop');shake(.28);shock(a.home,a.rim,2.3*a.scale);spray(V(a.home.x,.08,a.home.z),{n:24,colors:['#d6c4a6',a.rim],speed:3,up:.3,size:.22,life:.5,gravity:-1});await wait(.06);
    a.body.visible=true;stage.sound?.('pop');spray(at(a),{n:24,kind:1,colors:[a.rim,'#fff'],speed:3.4,size:.17,life:.6});await tween(.34,t=>{a.sq.set(t,t,1);a.off.y=Math.sin(Math.min(1,t)*Math.PI)*.4;},E.back);a.sq.set(1,1,1);a.off.set(0,0,0);}
  async function bossEnter(){const a=actors.boss;a.g.visible=true;look(V(0,.7,5.4),V(0,1.9,-2),54,6);stage.sound?.('omen');await tween(.75,t=>{a.up=(1-t)*6;a.sq.set(1,1,1);},E.in);a.up=0;stage.sound?.('slam');shake(.9);shock(a.home,a.rim,6);spray(V(0,.1,-1.6),{n:80,colors:['#d6c4a6','#fff'],speed:7,up:.5,size:.34,life:1,gravity:-1.4});freeze(120);await tween(.4,t=>{a.sq.set(1+(1-t)*.3,1-(1-t)*.3,1);},E.back);await wait(.25);wide();}
  async function leave(id){const a=actors[id];await moveBody(a,V(id==='foe'?3:-3.4,.6,.4),.26,{ease:E.in});a.g.visible=false;a.off.set(0,0,0);}
  async function tired(id){const a=actors[id];close(a,5,3.4);stage.sound?.('ko');await tween(.35,t=>{U(a).grey.value=t;a.sq.set(1+t*.12,1-t*.22,1);a.rot.z=.12*t;});if(a.boss){await tween(.9,t=>{U(a).dissolve.value=t*1.05;a.off.y=-t*.4;a.rot.z=.12+t*.4;},E.in);a.g.visible=false;return;}
    spray(at(a),{n:20,kind:5,colors:['#bcd3ff','#fff'],speed:.8,up:1.6,size:.24,gravity:.4,life:1.3,spin:0});await tween(.45,t=>{U(a).dissolve.value=t*1.05;},E.in);a.body.visible=false;a.fallen=true;if(a.card)await tween(.32,t=>{a.card.rotation.x=-t*Math.PI/2;a.card.position.y=lerp(1.05,.04,t);},E.in);stage.sound?.('drop');shake(.15);}
  // The family photo: three cats leap into formation, a flash, and the finished picture lands on the target.
  async function family(ids,to,name){
    const b=actors[to],team=ids.map(i=>actors[i]).filter(Boolean);stage.sound?.('ult');for(const a of Object.values(actors))if(!team.includes(a))a.g.visible=false;
    look(V(0,1.15,6.2),V(0,1.35,0),44,12);marks([]);tween(.3,t=>{renderer.toneMappingExposure=lerp(1.12,.7,t);});
    const keep=team.map(a=>({h:a.home.clone(),t:a.turn,v:a.g.visible,bv:a.body.visible,s:a.scale,c:a.card?.visible,d:U(a).dissolve.value,g:U(a).grey.value,cr:a.card?.rotation.x,cy:a.card?.position.y}));
    await Promise.all(team.map(async(a,i)=>{const x=(i-1)*(tall?.92:1.35);a.home.set(x,0,i===1?.55:0);a.turn=0;a.scale=tall?.9:1.1;a.g.scale.setScalar(a.scale);a.g.visible=a.body.visible=true;a.card.visible=false;U(a).dissolve.value=U(a).grey.value=0;a.off.set((i-1)*4.5,3,1.5);await wait(i*.12);await moveBody(a,V(),.4,{ease:E.out,spin:0});stage.sound?.('drop');shock(a.home,a.rim,1.8);shake(.2);}));
    spray(V(0,1.2,-.4),{n:70,kind:1,colors:['#ffd45a','#fff',...team.map(a=>a.rim)],speed:5,size:.2,gravity:-1,life:1.1});await wait(.28);
    stage.sound?.('shutter');const shotTex=await snap();canvas.parentNode?.classList.add('snapped');setTimeout(()=>canvas.parentNode?.classList.remove('snapped'),420);freeze(160,.02);await wait(.1);
    team.forEach((a,i)=>{const k=keep[i];a.home.copy(k.h);a.turn=k.t;a.scale=k.s;a.g.scale.setScalar(k.s);a.g.visible=false;a.body.visible=k.bv;a.card.visible=k.c;U(a).dissolve.value=k.d;U(a).grey.value=k.g;});for(const a of Object.values(actors))if(!team.includes(a))a.g.visible=true;
    tween(.3,t=>{renderer.toneMappingExposure=lerp(.7,1.12,t);});look(V(b.home.x*.4,1.2,b.home.z+6),at(b,.55),50,14);
    const pic=new THREE.Mesh(new THREE.BoxGeometry(3,3.5,.08),[...Array(4).fill(new THREE.MeshBasicMaterial({color:'#fff'})),new THREE.MeshBasicMaterial({map:canvasTexture(600,700,g=>{g.fillStyle='#fbf8ee';g.fillRect(0,0,600,700);g.drawImage(shotTex,30,30,540,540);g.fillStyle='#2b2620';g.font='800 58px "Noto Sans TC","PingFang TC",sans-serif';g.textAlign='center';g.fillText(name,300,650);})}),new THREE.MeshBasicMaterial({color:'#e9e2cf'})]);fxg.add(pic);
    const t0=at(b,.5);await tween(.62,t=>{pic.position.set(lerp(-1.5,t0.x,t),lerp(6.5,t0.y+.2,E.in(t)),lerp(3,t0.z+.5,t));pic.rotation.set(-(1-t)*2.4,(1-t)*3,(1-t)*1.6-.1);pic.scale.setScalar(lerp(.5,b.boss?1.25:.92,t));},E.lin);
    stage.sound?.('slam');flash(b,'#fff6c9',.5);shake(1);freeze(190);flare(t0,'#ffd45a',160,.6);shock(b.home,'#ffd45a',5);shock(b.home,'#fff',3.4,.4);spray(t0,{n:150,kind:1,colors:['#ffd45a','#fff','#ff9eb5','#a7f5ff'],speed:10,size:.26,life:1.2});spray(t0,{n:50,kind:3,colors:['#ff9eb5','#ffd45a'],speed:5,size:.4,life:1.2});
    tween(.5,t=>{b.off.set(0,0,-Math.sin(t*Math.PI)*.8);b.rot.x=-Math.sin(t*Math.PI)*.35;});await tween(.75,t=>{pic.position.y+=.012;pic.rotation.z+=.02;pic.material[4].opacity=1;pic.scale.multiplyScalar(t>.6?.93:1);},E.lin);fxg.remove(pic);b.rot.x=0;team.forEach((a,i)=>{a.g.visible=keep[i].v;});wide();
  }
  function snap(){step(.001,true);const c=document.createElement('canvas');c.width=c.height=540;const s=Math.min(canvas.width,canvas.height*(1-inset)*1.0),x=(canvas.width-s)/2,y=Math.max(0,canvas.height*(1-inset)/2-s/2);c.getContext('2d').drawImage(canvas,x,y,s,s,0,0,540,540);return c;}
  async function bossStrike(targets,big,style){const b=actors.boss,hue=HUE[b.type];const mid=targets.length?targets.reduce((n,i)=>n+actors['cat'+i].home.x,0)/targets.length:0;stage.sound?.('charge');look(V(mid*.3,2.6,7.4),V(mid*.4,1.4,-.8),52,6);await tween(big?.8:.45,t=>{b.off.set(0,t*.9,-t*.5);b.sq.set(1-t*.08,1+t*.12,1);if(Math.random()<.5)spray(at(b,.5),{n:big?6:2,colors:hue,speed:1,up:1,size:.3,gravity:1,life:.5,spread:1.4});},E.out);b._ready={mid,big};}
  async function bossLand(hits,big){const b=actors.boss,hue=HUE[b.type],{mid=0}=b._ready||{};await tween(.17,t=>{b.off.set(mid*t,lerp(.9,.1,t),lerp(-.5,2.3,t));b.sq.set(1+t*.12,1-t*.12,1);},E.in);
    if(!hits.length){stage.sound?.('whoosh');shake(.2);shock(V(mid,0,1.2),hue[0],2);}else{stage.sound?.(big?'slam':'hit');shake(big?1:.6);freeze(big?170:100);shock(V(mid,0,1.2),hue[0],big?6:3.2);spray(V(mid,.2,1.3),{n:big?110:50,colors:[...hue,'#fff'],speed:big?8:5.5,size:.26,life:.8});}
    for(const h of hits){const a=actors['cat'+h.i],p=at(a);if(h.blocked){stage.sound?.('clang');spray(p,{n:20,kind:1,colors:['#ffdc9a','#fff'],speed:4,size:.15,life:.5});}else{flash(a,'#ff5a3a',.4);spray(p,{n:22,colors:['#ff7a5a','#fff'],speed:4,size:.18,life:.6});}tween(.36,t=>{a.off.set(0,Math.sin(t*Math.PI)*.35,Math.sin(t*Math.PI)*.35);a.rot.z=Math.sin(t*Math.PI)*.2;},E.lin);}
    await wait(.2);await tween(.4,t=>{b.off.set(mid*(1-t),lerp(.1,0,t)+Math.sin(t*Math.PI)*.6,2.3*(1-t));b.sq.set(1,1,1);},E.io);wide();}
  async function slots(pos,d=.32){// cats trade places
    const gap=tall?1.12:1.75;stage.sound?.('whoosh');await Promise.all([0,1,2].map(i=>{const a=actors['cat'+i];if(!a||a.slot===pos[i])return;const f=a.home.clone(),t0=a.turn;a.slot=pos[i];const g=V((a.slot-1)*gap,0,1.55-Math.abs(a.slot-1)*.12);return tween(d,t=>{a.home.lerpVectors(f,g,t);a.up=Math.sin(Math.min(1,t)*Math.PI)*.45;a.turn=lerp(t0,-(a.slot-1)*.16,t);});}));}
  async function stumble(){const b=actors.boss;stage.sound?.('SSR');flash(b,'#fff6c9',.6);shake(.7);spray(at(b,.8),{n:60,kind:1,colors:['#ffd45a','#fff'],speed:6,size:.24,life:1});await tween(.9,t=>{b.rot.z=Math.sin(t*Math.PI*2.5)*.35*(1-t);b.off.y=Math.sin(t*Math.PI)*.2;},E.lin);b.rot.z=0;b.off.set(0,0,0);wide();}
  async function cheer(ids){const list=ids.map(i=>actors[i]).filter(a=>a?.g.visible&&a.body.visible);if(!list.length)return;const c=list[Math.floor(list.length/2)];close(c,3,list.length>1?4.4:2.9);for(let i=0;i<4;i++){spray(V(rand(-2,2),4,rand(-1,2)),{n:46,kind:i%4,colors:['#d7ed8b','#ffd45a','#ff9eb5','#a7f5ff','#fff'],speed:3,up:-1,size:.2,gravity:-2,life:2});list.forEach((a,k)=>tween(.42,t=>{a.off.y=Math.sin(t*Math.PI)*.55;a.rot.z=Math.sin(t*TAU)*.12;},E.lin));await wait(.44);}}

  // ---- loop ----
  function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);composer.setPixelRatio(dpr);composer.setSize(w,h);bloom.setSize(w*dpr/2,h*dpr/2);cam.aspect=w/(h*(1-inset));pm.uniforms.scale.value=h*dpr*.9;cam.updateProjectionMatrix();const t=cam.aspect<1.3;if(t!==tall&&stage.kind)layout(stage.kind);}
  function step(real,still){
    if(performance.now()>slowUntil)slow=1;const dt=real*slow;if(!still)time+=dt;
    if(!still)for(const t of [...tweens]){t.at+=dt;const k=Math.min(1,t.at/t.dur);t.fn(t.ease(k));if(k>=1){tweens.delete(t);t.done();}}
    stepParticles(dt);poseActors();poseMarks();
    for(const b of strings)b.material.color.copy(b.userData.c).multiplyScalar(1.5+Math.sin(time*2+b.userData.o)*1.1);
    for(const [q,v,top] of [[dust,.08,5],[stars,.9,8]])if(q){const a=q.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-v*dt*(1+i%3*.4);if(y<0)y=top;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(time*.6+i)*dt*.12);}a.needsUpdate=true;}
    const k=1-Math.exp(-goal.k*real);shot.p.lerp(goal.p,k);shot.l.lerp(goal.l,k);shot.f+=(goal.f-shot.f)*k;trauma=Math.max(0,trauma-real*1.9);const s=trauma*trauma;
    cam.position.copy(shot.p).add(V(Math.sin(time*.35)*.09+pointer.x*.28+Math.sin(time*61)*s*.24,Math.sin(time*.5)*.05-pointer.y*.14+Math.sin(time*53+2)*s*.22,0));cam.lookAt(shot.l);cam.rotateZ(Math.sin(time*47)*s*.05);cam.fov=shot.f;
    // everything important happens above the buttons: shift the picture up by the space they cover
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;cam.aspect=w/(h*(1-inset));cam.setViewOffset(w,h*(1-inset),0,0,w,h);composer.render();
  }
  function loop(now){if(!running)return;raf=requestAnimationFrame(loop);const real=Math.min(.05,(now-last)/1000);last=now;step(real);
    // slow phone: drop resolution first, then the glow
    if(real<.049){lag+=real;frames++;}if(frames>=50){const avg=lag/50;lag=frames=0;if(avg>.027&&dpr>1){dpr=Math.max(1,dpr-.35);resize();}else if(avg>.034)bloom.enabled=false;}}
  setInterval(()=>{const now=performance.now();if(running&&(document.hidden||now-last>140)){step(Math.min(.12,(now-last)/1000));last=now;}},50);// covered or hidden windows stop drawing; keep the fight moving in real time
  const onMove=e=>{pointer.x=e.clientX/innerWidth*2-1;pointer.y=e.clientY/innerHeight*2-1;};addEventListener('pointermove',onMove,{passive:true});
  const ro=new ResizeObserver(()=>{if(running)resize();});ro.observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.onLost?.();});
  const stage={kind:'',sound:null,actors,seatCat,seatBoss,layout,windup,impact,goHome,aura,spotlight,enter,bossEnter,leave,tired,family,bossStrike,bossLand,slots,marks,stumble,cheer,wide,close:id=>close(actors[id]),screenPos,wait,shake,preload:list=>Promise.all(list.map(c=>loadCard(c).catch(()=>{}))),
    remove:drop,
    grey(id,v){const a=actors[id];if(a)U(a).grey.value=v;},
    setInset(v){inset=clamp(v,0,.62);if(running)resize();},
    room(day,festive){buildRoom(MOODS[day%7],festive);for(const a of Object.values(actors)){U(a).key.value=mats.key;U(a).moon.value=mats.moon;}},
    reset(){for(const id of Object.keys(actors))drop(id);tweens.clear();fxg.clear();slow=1;trauma=0;renderer.toneMappingExposure=1.12;P.forEach(p=>{p.life=0;});},
    start(){if(running)return;running=true;last=performance.now();resize();raf=requestAnimationFrame(loop);},
    stop(){running=false;cancelAnimationFrame(raf);},
    bench(n=20){const gl=renderer.getContext(),px=new Uint8Array(4),t=performance.now();for(let i=0;i<n;i++){step(.0001,true);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);}return+((performance.now()-t)/n).toFixed(2);},
    stats:()=>({dpr,bloom:bloom.enabled,calls:renderer.info.render.calls,running})};
  buildRoom(MOODS[0],false);
  return stage;
}
