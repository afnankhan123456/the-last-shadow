(function(){
'use strict';
const S=4,WH=4.0,D4=[[1,0],[-1,0],[0,1],[0,-1]],TR=0.15;
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const tileOf=v=>Math.round(v/S);

/* ---------- SAVE ---------- */
const KEY='the_last_shadow_v2';
let save={runs:0,deaths:0,coins:0,diamonds:0,best:0,bestDepth:0,frags:[],killers:{},symLocs:[],trust:0,up:{},diff:1,bestiary:[],log:[]};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)Object.assign(save,s);}catch(e){}
save.up=Object.assign({boots:0,lamp:0,quiet:0,bond:0,dmg:0},save.up||{});
function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}}
function logAdd(k,t){save.log.push({k:k,t:t});if(save.log.length>80)save.log.shift();}

/* ---------- THREE ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.domElement.id='c3d';
$('game').insertBefore(renderer.domElement,$('game').firstChild);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(54,1,0.1,160);
const amb=new THREE.AmbientLight(0xa3b4d8,0.78);scene.add(amb);
const dirL=new THREE.DirectionalLight(0xfff4d6,0.65);dirL.position.set(12,24,10);scene.add(dirL);
const plight=new THREE.PointLight(0xffe0a8,1.9,24,1.5);scene.add(plight);
const world=new THREE.Group();scene.add(world);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const a=$('arrows');a.width=innerWidth;a.height=innerHeight;}
addEventListener('resize',resize);resize();

const SHARED=new Set();
function sg(g){SHARED.add(g);return g;}
const coinGeo=sg(new THREE.CylinderGeometry(.38,.38,.1,16));
const diaGeo=sg(new THREE.OctahedronGeometry(.48,0));
const pwrGeo=sg(new THREE.TorusGeometry(.42,.11,8,16));
const bulGeo=sg(new THREE.SphereGeometry(.16,8,6));
const fragGeo=sg(new THREE.OctahedronGeometry(.45));
const recGeo=sg(new THREE.BoxGeometry(.8,.05,1.05));
const hideGeo=sg(new THREE.BoxGeometry(1.5,1.9,1.5));
const doorGeo=sg(new THREE.BoxGeometry(2.4,3,.35));
const wallGeo=sg(new THREE.BoxGeometry(S,WH,S));
const MS=(c,e,r)=>CARTOON.toonMat(c,e);

function mkHuman(c,e){const g=new THREE.Group();const m=MS(c,e,.6);const b=new THREE.Mesh(new THREE.CylinderGeometry(.4,.45,1.1,12),m);b.position.y=.55;const h=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),m);h.position.y=1.35;g.add(b,h);return g;}
const playerMesh=CARTOON.mkCartoonPlayer();scene.add(playerMesh);
const SHM=CARTOON.mkCartoonShadow();scene.add(SHM);

const MD={
  follower:{c:0x6a1a1a,e:0x380a0a,sp:3.5,hp:40,big:false},
  watcher:{c:0xcfcfcf,e:0x303030,sp:4.2,hp:45,big:false},
  crawler:{c:0x3a5a1a,e:0x15260a,sp:3.1,hp:35,big:false},
  copy:{c:0x2a3a8a,e:0x101840,sp:5.5,hp:60,big:false},
  collector:{c:0xa07a10,e:0x4a3400,sp:3.6,hp:55,big:false},
  sleeper:{c:0x6a2a7a,e:0x24103a,sp:4.8,hp:110,big:true},
  titan:{c:0x4a0e1a,e:0x25050a,sp:3.2,hp:150,big:true}
};
function mkMon(t,isBig){return CARTOON.mkCartoonMonster(t,isBig);}

const WEAPONS=[
  {id:0,name:'Shadow Pistol',dmg:20,cd:0.32,cnt:1,col:0x38bdf8},
  {id:1,name:'Pulse Blaster',dmg:28,cd:0.22,cnt:2,col:0xfacc15},
  {id:2,name:'Scattergun',dmg:24,cd:0.45,cnt:4,col:0xf97316},
  {id:3,name:'Diamond Railgun',dmg:60,cd:0.25,cnt:2,col:0xe879f9}
];

/* ---------- AUDIO ---------- */
let AC=null;
function initAudio(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){}}
function tone(f,d,type,v,sl){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,sl),t+d);g.gain.setValueAtTime(v||.08,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);}catch(e){}}

/* ---------- UI HELPERS (Minimal, non-intrusive) ---------- */
let msgT=null,bigT=null;
function showMsg(t,ms){const e=$('msg');if(!e)return;e.textContent=t;e.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>{e.style.opacity=0;},ms||2600);}
function showBig(t,ms){const e=$('big');if(!e)return;e.textContent=t;e.style.opacity=1;clearTimeout(bigT);bigT=setTimeout(()=>{e.style.opacity=0;},ms||2200);}
function setHint(t){const e=$('hint');if(!e)return;if(!t){e.style.opacity=0;return;}e.textContent=t;e.style.opacity=1;}

/* ---------- STATE ---------- */
let state='title',depth=1,L=null;
let hides=[],coins=[],diamonds=[],powerOrbs=[],weaponCrates=[],bullets=[],items=[],doors=[],monsters=[],trail=[];
let P={x:S,z:S,hidden:false,hideT:0,face:{x:0,z:-1},moving:false,sprinting:false,slow:0,dist:0,lastCoinT:-9,stepT:0,sampT:0,vx:0,vz:0,tile:-1,power:100,wpIdx:0,fireCd:0,grabCd:0};
let SH={x:S,z:S,mode:'hunt',mt:0,lureT:0,lureCd:0,lureM:null,rt:0,nx:null,nz:null,wp:null,wait:0,noLure:false,dir:0,symT:45};
let runCoins=0,runDiamonds=0,runDist=0;
let D=null,REF=null,STR=null;
const keys={};let runHeld=false;

/* ---------- INJECT CLEAN TOP HUD COUNTERS & UPGRADE MODAL ---------- */
function ensureEnhancedUI(){
  const hud=$('hud');
  if(hud && !$('hDiamonds')){
    hud.innerHTML=
      '<span class="pill" id="hLoc">Location</span>'+
      '<span class="pill" id="hDepth">Lvl 1</span>'+
      '<span class="pill coin" id="hCoins">🪙 0</span>'+
      '<span class="pill dia" id="hDiamonds">💎 0</span>'+
      '<span class="pill wpn" id="hWeapon">🔫 Shadow Pistol</span>'+
      '<span class="pill pwr" id="hPower">⚡ 100% <span class="pwrBar"><i id="hPowerFill" style="width:100%"></i></span></span>'+
      '<span class="pill" id="hScore">Kills: 0</span>'+
      '<button id="bUpgrade">⬆ UPGRADE [U]</button>'+
      '<button id="bJ">JOURNAL [J]</button>';
    $('bUpgrade').addEventListener('click',toggleUpgradePanel);
    $('bJ').addEventListener('click',toggleJournal);
  }
  if(!$('bFire')){
    const fb=document.createElement('button');
    fb.id='bFire';fb.innerHTML='FIRE<br>[SPACE]';
    fb.addEventListener('pointerdown',e=>{e.stopPropagation();fireWeapon();});
    $('game').appendChild(fb);
  }
  if(!$('upgPanel')){
    const up=document.createElement('div');
    up.id='upgPanel';up.className='ov hidden';
    $('game').appendChild(up);
  }
}

/* ---------- MAZE & PATHFINDING ---------- */
const isWall=(i,j)=>i<0||j<0||i>=L.n||j>=L.n||L.g[j][i];
function solid(x,z,r){for(const[ox,oz]of[[-r,-r],[r,-r],[-r,r],[r,r]])if(isWall(tileOf(x+ox),tileOf(z+oz)))return true;return false;}
function moveEnt(e,dx,dz,r){if(!solid(e.x+dx,e.z,r))e.x+=dx;if(!solid(e.x,e.z+dz,r))e.z+=dz;}
function bfs(si,sj){const n=L.n,d=new Int16Array(n*n).fill(-1),q=[si+sj*n];d[q[0]]=0;for(let h=0;h<q.length;h++){const c=q[h],i=c%n,j=(c/n)|0;for(const[a,b]of D4){const ni=i+a,nj=j+b;if(isWall(ni,nj))continue;const k=ni+nj*n;if(d[k]<0){d[k]=d[c]+1;q.push(k);}}}return d;}
function stepToward(fi,fj,ti,tj){const d=bfs(ti,tj),n=L.n;let best=d[fi+fj*n];if(best<0)return null;let r=null;for(const[a,b]of D4){const ni=fi+a,nj=fj+b;if(isWall(ni,nj))continue;const v=d[ni+nj*n];if(v>=0&&v<best){best=v;r=[ni,nj];}}return r;}
function los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),st=Math.ceil(d/1.2);for(let k=1;k<st;k++){const t=k/st;if(isWall(tileOf(ax+(bx-ax)*t),tileOf(az+(bz-az)*t)))return false;}return true;}
function goTo(e,tx,tz,sp,dt,ghost){let gx=tx,gz=tz;
 if(!ghost){e.rt-=dt;const ei=tileOf(e.x),ej=tileOf(e.z),ti=tileOf(tx),tj=tileOf(tz);
  if(ei===ti&&ej===tj){e.nx=null;}
  else{if(e.nx!=null&&Math.hypot(e.nx-e.x,e.nz-e.z)<0.4)e.rt=0;
   if(e.rt<=0||e.nx==null){e.rt=0.3;const s=stepToward(ei,ej,ti,tj);if(s){e.nx=s[0]*S;e.nz=s[1]*S;}else e.nx=null;}
   if(e.nx!=null){gx=e.nx;gz=e.nz;}}}
 const dx=gx-e.x,dz=gz-e.z,d=Math.hypot(dx,dz);if(d<0.001)return;const m=Math.min(sp*dt,d),vx=dx/d*m,vz=dz/d*m;
 if(ghost){e.x+=vx;e.z+=vz;}else moveEnt(e,vx,vz,0.42);}

/* ---------- SYMBOLS ---------- */
function symTex(id){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle='#c8a0ff';x.lineWidth=6;x.shadowColor='#a060ff';x.shadowBlur=10;x.translate(64,64);
 const ci=r=>{x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke();};
 const tri=(r,up)=>{x.beginPath();for(let k=0;k<3;k++){const a=(up?-Math.PI/2:Math.PI/2)+k*Math.PI*2/3;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}x.closePath();x.stroke();};
 if(id===0){ci(48);tri(36,true);x.beginPath();x.arc(0,6,6,0,7);x.stroke();}
 else if(id===1){ci(48);x.beginPath();x.moveTo(-48,0);x.lineTo(48,0);x.moveTo(0,-48);x.lineTo(0,48);x.stroke();}
 else if(id===2){ci(48);ci(28);x.beginPath();x.moveTo(0,-60);x.lineTo(0,60);x.stroke();}
 else if(id===3){x.rotate(Math.PI/4);x.strokeRect(-34,-34,68,68);x.rotate(-Math.PI/4);ci(14);}
 else if(id===4){tri(50,false);x.beginPath();x.ellipse(0,-6,22,11,0,0,7);x.stroke();}
 else{x.beginPath();for(let a=0;a<14;a+=.2){const r=3+a*3.4;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}x.stroke();}
 return new THREE.CanvasTexture(c);}
const curSym=()=>save.deaths%6;
function addDecal(x,z,id){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:symTex(id),transparent:true,opacity:.85,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.04,z);world.add(m);return m;}

/* ---------- LEVEL BUILD ---------- */
function clearWorld(){for(let i=world.children.length-1;i>=0;i--){const c=world.children[i];world.remove(c);c.traverse(o=>{if(o.geometry&&!SHARED.has(o.geometry))o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();}});}
 hides=[];coins=[];diamonds=[];powerOrbs=[];weaponCrates=[];bullets=[];items=[];doors=[];monsters=[];trail=[];D=null;REF=null;STR=null;}
function buildWalls(){if(L.wallMesh){world.remove(L.wallMesh);L.wallMesh.dispose();}
 L.wallIdx=new Int32Array(L.n*L.n).fill(-1);L.wallPos=[];L.wallHid=new Map();
 let cnt=0;for(let j=0;j<L.n;j++)for(let i=0;i<L.n;i++)if(L.g[j][i])cnt++;
 const m=new THREE.InstancedMesh(wallGeo,L.wallMat,cnt),mx=new THREE.Matrix4(),col=new THREE.Color();let k=0;
 for(let j=0;j<L.n;j++)for(let i=0;i<L.n;i++)if(L.g[j][i]){mx.setPosition(i*S,WH/2,j*S);m.setMatrixAt(k,mx);col.setHex(0xffffff).multiplyScalar(0.85+((i*7+j*13)%10)/60);m.setColorAt(k,col);L.wallIdx[i+j*L.n]=k;L.wallPos.push(i*S,j*S);k++;}
 m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;world.add(m);L.wallMesh=m;}
function calcOpen(){L.open=[];for(let j=0;j<L.n;j++)for(let i=0;i<L.n;i++)if(!L.g[j][i])L.open.push({i:i,j:j});}
function openNear(i,j){let c=0;for(const[a,b]of D4)if(!isWall(i+a,j+b))c++;return c;}

function newLevel(){
 clearWorld();
 ensureEnhancedUI();
 const cells=Math.min(6+Math.floor(depth/1.4),14);
 const loc=depth===1?STORY.locations[0]:pick(STORY.locations);
 const rm=LOCATIONS_ENGINE.generateRoomsMap(cells);
 L={g:rm.g,n:rm.n,rooms:rm.rooms,cells:cells,loc:loc,t:0,ev:{},evList:[],coinsGot:0,kills:0,unease:0,blackout:0,redOn:false,rlT:9,mwT:10,unkT:25,dblT:22,strT:-1,fl:rnd(40,65),shown:{},visit:null,explored:null,wallMat:null};
 L.visit=new Int16Array(L.n*L.n);L.explored=new Uint8Array(L.n*L.n);
 L.wallMat=CARTOON.realMat(0xffffff,0,{map:CARTOON.makeWallTex(loc.id,loc.wall)});
 calcOpen();
 const spR=L.rooms[0]||{cx:1,cy:1};const d0=bfs(spR.cx,spR.cy);L.d0=d0;
 let ex=L.open[0],bd=-1;for(const t of L.open){const v=d0[t.i+t.j*L.n];if(v>bd){bd=v;ex=t;}}L.exit=ex;

 // floor
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(L.n*S,L.n*S),CARTOON.realMat(0xffffff,0,{map:CARTOON.makeFloorTex(loc.id,L.n)}));fl.rotation.x=-Math.PI/2;fl.position.set((L.n-1)/2*S,0,(L.n-1)/2*S);world.add(fl);
 buildWalls();
 L.locProps=LOCATIONS_ENGINE.buildLocationInteriors(world,L,S,WH,d0,L.open,pick);
 scene.background=new THREE.Color(loc.fog);scene.fog=new THREE.Fog(loc.fog,34,82);
 amb.intensity=loc.id==='forest'?0.28:0.78;L.baseLight=1.9;plight.distance=loc.light+save.up.lamp*(loc.id==='forest'?1.8:3.2);

 // exit portal
 const eg=new THREE.Group();const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.6,28),new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:.85,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.06;
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,6,8),new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:.4}));beam.position.y=3;eg.add(ring,beam);eg.position.set(ex.i*S,0,ex.j*S);world.add(eg);L.exitMesh=eg;

 // events
 const ne=depth>2?1:0;const pool=STORY.events.slice();
 for(let k=0;k<ne&&pool.length;k++){const e=pool.splice(ri(0,pool.length-1),1)[0];L.ev[e.id]=true;L.evList.push(e);}

 // player
 P.x=(L.rooms[0]?L.rooms[0].cx:1)*S;P.z=(L.rooms[0]?L.rooms[0].cy:1)*S;
 P.hidden=false;P.hideT=0;P.slow=0;P.dist=0;P.sampT=0;P.tile=-1;P.face={x:0,z:-1};P.vx=P.vz=0;P.lastCoinT=-9;
 P.power=100;P.fireCd=0;P.grabCd=0;
 playerMesh.visible=true;playerMesh.position.set(P.x,0,P.z);
 trail=[];

 const far=(mn,mx)=>{const c=L.open.filter(t=>{const v=d0[t.i+t.j*L.n];return v>=mn&&v<=mx&&!(t.i===ex.i&&t.j===ex.j);});return c.length?pick(c):pick(L.open);};
 const used=new Set();const free=(t)=>{const k=t.i+t.j*L.n;if(used.has(k))return false;used.add(k);return true;};

 // Weapon Crates placed in rooms & marked on map!
 const spots=(L.locProps&&L.locProps.weaponSpots)||[];
 for(let k=0;k<Math.min(3,spots.length);k++){
   const sp=spots[k];
   const wpIdx=Math.min(WEAPONS.length-1,1+((depth+k-1)%(WEAPONS.length-1)));
   const mesh=window.PROPS&&PROPS.weaponCrate?PROPS.weaponCrate():new THREE.Mesh(new THREE.BoxGeometry(1,1,1),MS(0x0284c7,0x0369a1));
   mesh.position.set(sp.x,0,sp.z);
   world.add(mesh);
   weaponCrates.push({x:sp.x,z:sp.z,mesh:mesh,wpIdx:wpIdx,name:WEAPONS[wpIdx].name});
 }

 // Hides
 const dead=L.open.filter(t=>openNear(t.i,t.j)===1&&d0[t.i+t.j*L.n]>=3);
 const nh=2+Math.floor(cells/3);
 for(let k=0;k<nh;k++){let t=dead.length?dead.splice(ri(0,dead.length-1),1)[0]:far(3,999);if(!free(t))continue;const m=new THREE.Mesh(hideGeo,MS(0x1f6a3a,0x0c3a1a,.9));m.position.set(t.i*S,.95,t.j*S);world.add(m);hides.push({x:t.i*S,z:t.j*S,mesh:m});}

 // Fragments & Records
 if(Math.random()<0.6){const t=far(4,999);if(free(t))addItem('frag',t);}
 if(loc.records){for(let k=0;k<2;k++){const t=far(3,999);if(free(t))addItem('rec',t);}}
 if(loc.sym||Math.random()<0.25){const t=far(4,999);const m=addDecal(t.i*S,t.j*S,curSym());items.push({t:'sym',x:t.i*S,z:t.j*S,mesh:m,done:false});}

 // Doors
 if(L.ev.wrongdoor)for(let k=0;k<3;k++){const t=far(4,999);if(!free(t))continue;const m=new THREE.Mesh(doorGeo,MS(0x6a3a1a,0x2a1408,.9));m.position.set(t.i*S,1.5,t.j*S);world.add(m);doors.push({x:t.i*S,z:t.j*S,mesh:m,cd:-9});}

 // Monsters (including Big Titans that drop Diamonds when killed!)
 L.pois=[];hides.forEach(h=>L.pois.push(h));items.forEach(i=>L.pois.push(i));
 const cnt=clamp(2+Math.floor(depth/2)+loc.extra,2,6);
 const types=['follower','watcher','crawler','collector','sleeper','titan'];
 for(let idx=0;idx<cnt;idx++){
   const t=idx===0?'titan':pick(types);
   const isBig=MD[t].big;
   const tt=far(Math.min(8,bd-2),999);
   const maxHp=MD[t].hp*(1+(depth-1)*0.22);
   const m={type:t,isBig:isBig,hp:maxHp,maxHp:maxHp,x:tt.i*S,z:tt.j*S,mesh:mkMon(t,isBig),state:'idle',rt:0,nx:null,nz:null,lure:0,ti:0,ci:0,awake:false,wake:0,timer:0,alert:0,chasing:false,active:false,wp:null};
   m.mesh.position.set(m.x,0,m.z);world.add(m.mesh);monsters.push(m);
   if(save.bestiary.indexOf(t)<0)save.bestiary.push(t);
 }

 // Shadow
 SH.lureT=0;SH.lureCd=6;SH.lureM=null;SH.wp=null;SH.wait=0;SH.nx=null;SH.rt=0;SH.noLure=false;SH.symT=rnd(35,70);SH.mt=0;
 const stTile=far(5,10);SH.x=stTile.i*S;SH.z=stTile.j*S;SHM.scale.y=1;
 const tr=clamp(save.trust,0,9);const wH=Math.max(0.15,0.75-tr*0.08),wG=0.35+tr*0.05,wW=0.2;const tot=wH+wG+wW;let r=Math.random()*tot;
 SH.mode=r<wH?'hunt':(r<wH+wG?'guard':'wander');
 SHM.position.set(SH.x,0,SH.z);

 if(loc.reflect){REF=mkHuman(0x66ccee,0x114455);REF.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.4;}});world.add(REF);}

 $('events').innerHTML=L.evList.map(e=>'EVENT: '+e.name).join('<br>');
 showBig(loc.name.toUpperCase(),2400);
 setHint('');
 persist();
}

function dropCoinAt(x,z){
  const m=new THREE.Mesh(coinGeo,MS(0xffd23a,0x8a6a00,.3));
  m.rotation.x=Math.PI/2;m.position.set(x+rnd(-.6,.6),0.95,z+rnd(-.6,.6));
  world.add(m);coins.push({x:m.position.x,z:m.position.z,mesh:m});
}
function dropDiamondAt(x,z){
  const m=new THREE.Mesh(diaGeo,MS(0x38bdf8,0x0284c7,.2));
  m.position.set(x,1.1,z);
  world.add(m);diamonds.push({x:x,z:z,mesh:m});
}
function dropPowerOrbAt(x,z){
  const m=new THREE.Mesh(pwrGeo,MS(0x22c55e,0x15803d,.2));
  m.position.set(x+rnd(-1.5,1.5),1.0,z+rnd(-1.5,1.5));
  world.add(m);powerOrbs.push({x:m.position.x,z:m.position.z,mesh:m});
}
function addItem(k,t){let m;if(k==='frag')m=new THREE.Mesh(fragGeo,new THREE.MeshBasicMaterial({color:0xb070ff}));else m=new THREE.Mesh(recGeo,new THREE.MeshBasicMaterial({color:0xf0f0e0}));m.position.set(t.i*S,k==='frag'?1.1:.5,t.j*S);world.add(m);items.push({t:k,x:t.i*S,z:t.j*S,mesh:m,done:false});}

/* ---------- MANUAL WEAPON FIRING (Space / F / Fire button) ---------- */
function fireWeapon(){
  if(state!=='play'||P.hidden||P.fireCd>0)return;
  initAudio();
  const w=WEAPONS[P.wpIdx];
  P.fireCd=w.cd;
  // Aim toward nearest monster in line of sight, or player facing direction
  let aimX=P.face.x,aimZ=P.face.z,bestD=18;
  for(const m of monsters){
    const d=dist(m,P);
    if(d<bestD&&los(P.x,P.z,m.x,m.z)){bestD=d;aimX=(m.x-P.x)/d;aimZ=(m.z-P.z)/d;}
  }
  const baseAng=Math.atan2(aimX,aimZ);
  playerMesh.rotation.y=baseAng;
  const pwrMul=0.5+(P.power/100)*0.75;
  const dmg=w.dmg*(1+save.up.dmg*0.2)*pwrMul;
  const bm=new THREE.MeshBasicMaterial({color:w.col});
  for(let i=0;i<w.cnt;i++){
    const ang=baseAng+(w.cnt>1?(i-(w.cnt-1)/2)*0.12:0);
    const m=new THREE.Mesh(bulGeo,bm);
    m.position.set(P.x+Math.sin(ang)*0.7,1.4,P.z+Math.cos(ang)*0.7);
    world.add(m);
    bullets.push({x:m.position.x,z:m.position.z,vx:Math.sin(ang)*36,vz:Math.cos(ang)*36,life:1.1,dmg:dmg,mesh:m});
  }
  tone(520,.08,'square',.06,220);
}

/* ---------- INPUT ---------- */
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(state==='play'){
    if(e.code==='KeyE')tryHide();
    if(e.code==='Space'||e.code==='KeyF')fireWeapon();
    if(e.code==='KeyU')toggleUpgradePanel();
  }else if(state==='upgrade'){
    if(e.code==='KeyU'||e.code==='Escape')toggleUpgradePanel();
  }
  if(e.code==='KeyJ')toggleJournal();
  if(state==='shop'){if(e.code.indexOf('Digit')===0)buy(+e.code.slice(5)-1);if(e.code==='Enter')leaveShop();}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].indexOf(e.code)>=0)e.preventDefault();
});
addEventListener('keyup',e=>{keys[e.code]=false;});
const joy={x:0,z:0,id:null},stick=$('stick'),knob=$('knob');
function joyMove(e){const r=stick.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const m=r.width/2,l=Math.hypot(dx,dy);if(l>m){dx*=m/l;dy*=m/l;}joy.x=dx/m;joy.z=dy/m;knob.style.transform='translate('+dx+'px,'+dy+'px)';}
stick.addEventListener('pointerdown',e=>{joy.id=e.pointerId;try{stick.setPointerCapture(e.pointerId);}catch(x){}joyMove(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)joyMove(e);});
const joyEnd=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.z=0;knob.style.transform='translate(0,0)';}};
stick.addEventListener('pointerup',joyEnd);stick.addEventListener('pointercancel',joyEnd);
$('bRun').addEventListener('pointerdown',()=>{runHeld=true;});$('bRun').addEventListener('pointerup',()=>{runHeld=false;});$('bRun').addEventListener('pointercancel',()=>{runHeld=false;});
$('bHide').addEventListener('pointerdown',()=>{if(state==='play')tryHide();});
$('bJ').addEventListener('click',toggleJournal);
$('bStart').addEventListener('click',()=>{initAudio();$('title').classList.add('hidden');startRun();});
$('introText').innerHTML=STORY.intro.map(p=>'<p>'+p+'</p>').join('');

function tryHide(){initAudio();if(P.hidden){if(P.hideT>0.4)unhide();return;}
 let b=null,bd=2.8;for(const h of hides){const d=Math.hypot(h.x-P.x,h.z-P.z);if(d<bd){bd=d;b=h;}}
 if(!b)return;P.hidden=true;P.hideT=0;P.x=b.x;P.z=b.z;playerMesh.visible=false;tone(120,.2,'sine',.06);}
function unhide(){P.hidden=false;playerMesh.visible=true;}

/* ---------- PLAYER ---------- */
function updPlayer(dt){
 P.fireCd=Math.max(0,P.fireCd-dt);
 P.grabCd=Math.max(0,P.grabCd-dt);
 let ix=0,iz=0;if(keys.KeyW||keys.ArrowUp)iz-=1;if(keys.KeyS||keys.ArrowDown)iz+=1;if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
 ix+=joy.x;iz+=joy.z;let l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;l=1;}const want=l>0.15;
 if(want){const cy=CAMR.yaw,cfx=-Math.sin(cy),cfz=-Math.cos(cy),crx=-cfz,crz=cfx,wx=crx*ix+cfx*(-iz),wz=crz*ix+cfz*(-iz);ix=wx;iz=wz;}
 P.slow=Math.max(0,P.slow-dt);P.vx=P.vz=0;
 if(P.hidden){P.hideT+=dt;P.moving=false;P.sprinting=false;if(want&&P.hideT>0.6)unhide();return;}
 const sprint=want&&(keys.ShiftLeft||keys.ShiftRight||runHeld);
 const pwrSpdMul=0.65+(P.power/100)*0.35;
 const sp=(5.2+save.up.boots*0.5)*pwrSpdMul*(sprint?1.45:1)*(P.slow>0?0.55:1);
 P.moving=want;P.sprinting=!!sprint;
 if(want){const vx=ix*sp*dt,vz=iz*sp*dt;const ox=P.x,oz=P.z;moveEnt(P,vx,vz,0.5);const mv=Math.hypot(P.x-ox,P.z-oz);P.dist+=mv;runDist+=mv;P.vx=(P.x-ox)/dt;P.vz=(P.z-oz)/dt;const fl=Math.hypot(ix,iz);P.face={x:ix/fl,z:iz/fl};playerMesh.rotation.y=Math.atan2(ix,iz);
  P.stepT-=dt;if(P.stepT<=0){P.stepT=sprint?.22:.36;if(!L.ev.silent)tone(sprint?95:70,.06,'square',.025);}}
 playerMesh.position.set(P.x,0,P.z);
 const ti=tileOf(P.x),tj=tileOf(P.z),tk=ti+tj*L.n;if(tk!==P.tile){P.tile=tk;if(L.visit[tk]<30000)L.visit[tk]++;}
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){if(a*a+b*b>9)continue;const i=ti+a,j=tj+b;if(i>=0&&j>=0&&i<L.n&&j<L.n)L.explored[i+j*L.n]=1;}
}

/* ---------- BULLETS & PICKUPS ---------- */
function updBullets(dt){
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.life-=dt;
    b.mesh.position.set(b.x,1.4,b.z);
    let hit=b.life<=0||isWall(tileOf(b.x),tileOf(b.z));
    if(!hit){
      for(let j=monsters.length-1;j>=0;j--){
        const m=monsters[j];
        const hitR=m.isBig?1.35:0.95;
        if(Math.hypot(m.x-b.x,m.z-b.z)<hitR){
          m.hp-=b.dmg;
          m.alert=8;
          hit=true;
          if(m.hp<=0)killMonster(m,j);
          else tone(260,.07,'sawtooth',.06);
          break;
        }
      }
    }
    if(hit){world.remove(b.mesh);bullets.splice(i,1);}
  }
}

function killMonster(m,idx){
  const mx=m.x,mz=m.z;
  world.remove(m.mesh);
  monsters.splice(idx,1);
  L.kills++;
  tone(150,.3,'sawtooth',.12,40);
  // Drop Coins after killing monster!
  const coinCnt=m.isBig?3:1;
  for(let c=0;c<coinCnt;c++)dropCoinAt(mx,mz);
  // Drop Diamond & Power Orb after killing Big Monster!
  if(m.isBig){
    dropDiamondAt(mx,mz);
    dropPowerOrbAt(mx,mz);
  }
}

function pickups(dt){
 // Coins (dropped from defeated monsters)
 for(let k=coins.length-1;k>=0;k--){
   const c=coins[k];c.mesh.rotation.z+=dt*3.5;
   if(!P.hidden&&Math.hypot(c.x-P.x,c.z-P.z)<1.4){
     world.remove(c.mesh);coins.splice(k,1);
     L.coinsGot++;runCoins++;save.coins++;tone(880,.12,'triangle',.08,1320);
   }
 }
 // Diamonds (dropped from big monsters)
 for(let k=diamonds.length-1;k>=0;k--){
   const d=diamonds[k];d.mesh.rotation.y+=dt*3.5;
   if(!P.hidden&&Math.hypot(d.x-P.x,d.z-P.z)<1.4){
     world.remove(d.mesh);diamonds.splice(k,1);
     runDiamonds++;save.diamonds++;tone(1100,.2,'sine',.1,1600);
   }
 }
 // Power Orbs (reclaim power lost from monster catch)
 for(let k=powerOrbs.length-1;k>=0;k--){
   const po=powerOrbs[k];po.mesh.rotation.y+=dt*4;po.mesh.rotation.x+=dt*2;
   if(!P.hidden&&Math.hypot(po.x-P.x,po.z-P.z)<1.4){
     world.remove(po.mesh);powerOrbs.splice(k,1);
     P.power=Math.min(100,P.power+40);tone(660,.2,'triangle',.09,990);
   }
 }
 // Weapon Crates placed on map
 for(let k=weaponCrates.length-1;k>=0;k--){
   const wc=weaponCrates[k];wc.mesh.rotation.y+=dt*1.8;
   if(!P.hidden&&Math.hypot(wc.x-P.x,wc.z-P.z)<1.6){
     P.wpIdx=Math.max(P.wpIdx,wc.wpIdx);
     world.remove(wc.mesh);weaponCrates.splice(k,1);
     tone(520,.3,'triangle',.1,1040);
     showBig('WEAPON: '+WEAPONS[P.wpIdx].name.toUpperCase(),1800);
   }
 }
 // Lore items
 for(const it of items){if(it.done)continue;if(it.t!=='sym'){it.mesh.rotation.y+=dt*1.5;}
  if(P.hidden)continue;const d=Math.hypot(it.x-P.x,it.z-P.z);
  if(it.t==='sym'){if(d<3){it.done=true;onSymbol();}continue;}
  if(d<1.4){it.done=true;world.remove(it.mesh);tone(300,.5,'sine',.08,600);
   if(it.t==='frag')onFragment();else onRecord();}}
 for(const dr of doors){if(L.t-dr.cd>2.5&&!P.hidden&&Math.hypot(dr.x-P.x,dr.z-P.z)<1.5){dr.cd=L.t;const c=L.open.filter(t=>Math.hypot(t.i*S-P.x,t.j*S-P.z)>26);const t=pick(c.length?c:L.open);P.x=t.i*S;P.z=t.j*S;tone(200,.6,'sawtooth',.08,50);}}
 if(Math.hypot(L.exit.i*S-P.x,L.exit.j*S-P.z)<2.2&&!P.hidden)exitReached();
}
function onFragment(){let un=[];STORY.fragments.forEach((f,i)=>{if(save.frags.indexOf(i)<0)un.push(i);});let t;
 if(un.length){const i=pick(un);save.frags.push(i);const f=STORY.fragments[i];t=f.t;logAdd(f.k==='personal'?'Personal Mystery':'World Mystery',t);showMsg(t,4000);}
 else{t=pick(STORY.genA)+' '+pick(STORY.genB);logAdd('Fragment',t);showMsg(t,3500);}}
function onRecord(){const t=pick(STORY.records)(curSym()+1+' ('+STORY.symNames[curSym()]+')');logAdd('Record',t);showMsg(t,4500);}
function onSymbol(){const id=L.loc.id;if(save.symLocs.indexOf(id)<0)save.symLocs.push(id);
 logAdd('Symbol','#'+(curSym()+1)+' '+STORY.symNames[curSym()]+' @ '+L.loc.name);}

/* ---------- SHADOW ---------- */
const EYE={hunt:0xff2244,guard:0x44aaff,wander:0xffffff,flee:0xffee66};
function updShadow(dt){
 SH.lureCd-=dt;const px=SH.x,pz=SH.z,m=SH.mode;
 if(SH.lureCd<=0&&!SH.noLure&&(m==='guard'||P.hidden)){for(const mo of monsters){if(mo.chasing&&!mo.lure&&dist(mo,P)<10){mo.lure=4.5;SH.lureT=4.5;SH.lureM=mo;SH.lureCd=13;save.trust++;break;}}}
 if(SH.lureT>0){SH.lureT-=dt;const tm=SH.lureM;if(tm){const dd=dist(SH,tm);if(dd>3)goTo(SH,tm.x,tm.z,7.5,dt,true);else goTo(SH,SH.x+(SH.x-tm.x),SH.z+(SH.z-tm.z),7,dt,true);}}
 else if(L.ev.reverse){const sx=-P.vx*0.9,sz=-P.vz*0.9;moveEnt(SH,sx*dt,sz*dt,0.4);if(dist(SH,P)>26||solid(SH.x,SH.z,0.3)){const c=L.open.filter(t=>{const d=Math.hypot(t.i*S-P.x,t.j*S-P.z);return d>10&&d<16;});if(c.length){const t=pick(c);SH.x=t.i*S;SH.z=t.j*S;}}}
 else if(m==='hunt'||m==='guard'){
  const lag=m==='hunt'?clamp(3.2-L.t*0.02,1.5,3.2)*(1+save.up.bond*0.08)/Math.max(.8,save.diff):2.6;const lagN=Math.round(lag/TR);
  const stay=P.hidden&&m==='hunt'&&dist(SH,P)<3.5;
  if(!stay&&trail.length>lagN){const tp=trail[trail.length-1-lagN];goTo(SH,tp.x,tp.z,6.2*(L.ev.redlight&&L.redOn?1.8:1),dt,true);}}
 else if(m==='wander'){if(!SH.wp){const c=pick(L.pois);if(c){SH.wp={x:c.x,z:c.z};SH.wait=0;}}
  if(SH.wp){if(Math.hypot(SH.wp.x-SH.x,SH.wp.z-SH.z)>1.4)goTo(SH,SH.wp.x,SH.wp.z,3.8,dt);else{SH.wait+=dt;if(SH.wait>4)SH.wp=null;}}}
 // Shadow catch drains Power first, only kills if Power hits 0!
 if(m==='hunt'&&!P.hidden&&SH.lureT<=0&&dist(SH,P)<1.0){
   P.power=Math.max(0,P.power-28*dt);
   if(P.grabCd<=0){P.grabCd=2.5;dropPowerOrbAt(P.x,P.z);}
   if(P.power<=0)die('shadow');
 }
 const dx=SH.x-px,dz=SH.z-pz;if(Math.hypot(dx,dz)>0.002)SHM.rotation.y=Math.atan2(dx,dz);
 SHM.position.set(SH.x,0,SH.z);SHM.userData.eye.color.setHex(EYE[SH.mode]||0xff2244);
}

/* ---------- MONSTERS (Catch drains Power & drops Power Orb to reclaim) ---------- */
function updMon(m,dt){
 const px=m.x,pz=m.z,d=dist(m,P),vis=los(m.x,m.z,P.x,P.z);
 if(m.alert>0)m.alert-=dt;
 const sight=16,hear=(P.sprinting?9.5:5.5)*(1-save.up.quiet*0.12);
 let sensed=!P.hidden&&((d<sight&&vis)||(P.moving&&d<hear)||m.alert>0);
 const sp=MD[m.type].sp*save.diff;
 m.chasing=sensed;
 if(m.lure>0){m.lure-=dt;goTo(m,SH.x,SH.z,sp*1.1,dt,m.type==='crawler');m.chasing=false;}
 else switch(m.type){
  case 'follower':
  case 'titan':
  case 'collector':
   if(sensed)goTo(m,P.x,P.z,sp,dt);
   else{m.timer-=dt;if(m.timer<=0||!m.wp){m.timer=5;const t=pick(L.open);m.wp={x:t.i*S,z:t.j*S};}goTo(m,m.wp.x,m.wp.z,sp*0.65,dt);}
   break;
  case 'watcher':{const ax=m.x-P.x,az=m.z-P.z,l=Math.hypot(ax,az)||1,dot=(ax*P.face.x+az*P.face.z)/l;const seen=l<26&&dot>0.35&&vis;
   if(seen){m.chasing=false;break;}
   if(!P.hidden&&d<26){goTo(m,P.x,P.z,sp,dt);m.chasing=true;}else m.chasing=false;break;}
  case 'crawler':{const near=d<(P.hidden?5.5:16);if(near||m.alert>0){goTo(m,P.x,P.z,sp,dt,true);m.chasing=true;}else{m.timer-=dt;if(m.timer<=0||!m.wp){m.timer=6;const t=pick(L.open);m.wp={x:t.i*S,z:t.j*S};}goTo(m,m.wp.x,m.wp.z,sp*.8,dt,true);}break;}
  case 'sleeper':{
   if(!m.awake){m.chasing=false;const noisy=(P.sprinting&&P.moving)||m.alert>0;
    if(d<8&&noisy)m.wake+=dt*2;else m.wake=Math.max(0,m.wake-dt*.4);
    if(m.wake>1.0){m.awake=true;m.timer=10;tone(60,.7,'sawtooth',.12);}}
   else{m.timer-=dt;m.chasing=true;if(!P.hidden)goTo(m,P.x,P.z,sp,dt);if(m.timer<=0){m.awake=false;m.wake=0;}}
   break;}
 }
 const dx=m.x-px,dz=m.z-pz;if(Math.hypot(dx,dz)>0.002)m.mesh.rotation.y=Math.atan2(dx,dz);
 m.mesh.position.set(m.x,0,m.z);

 // Monster catches player -> Power drops down; player must collect Power Orb to restore power!
 if(m.lure<=0){
   const hitR=m.isBig?1.5:1.1;
   if(d<hitR&&(!P.hidden||(m.type==='crawler'&&d<1.8))){
     const drain=(m.isBig?34:22)*dt;
     P.power=Math.max(0,P.power-drain);
     L.unease=0.7;
     if(P.grabCd<=0){
       P.grabCd=2.4;
       dropPowerOrbAt(P.x,P.z);
       tone(95,.25,'sawtooth',.09,45);
     }
     if(P.power<=0)die(m.type);
   }
 }
}

/* ---------- EVENTS ---------- */
function updEvents(dt){
 if(L.ev.redlight){L.rlT-=dt;if(L.rlT<=0){L.redOn=!L.redOn;L.rlT=L.redOn?5:10;}}
 if(L.ev.movingwalls){L.mwT-=dt;if(L.mwT<=0){L.mwT=12;shiftWalls();}}
 if(REF){REF.position.set(P.x+Math.cos(L.t*.8)*3,0,P.z+Math.sin(L.t*.8)*3);REF.rotation.y=-L.t;}
 if(L.locProps){if(L.locProps.train){L.locProps.train.position.x=-30+((L.t*14)%65);}for(const r of L.locProps.rides){r.rotation.z+=dt*1.4;}}
 if(L.loc.flicker)plight.intensity=L.baseLight*(Math.sin(L.t*13)>0.85?0.25:1);else plight.intensity=L.baseLight;
}
function shiftWalls(){const n=L.n;
 for(let k=0;k<5;k++){const i=ri(2,n-3),j=ri(2,n-3);L.g[j][i]=false;}
 const near=(x,z,r)=>{if(Math.hypot(x-P.x,z-P.z)<r)return true;if(Math.hypot(x-SH.x,z-SH.z)<r)return true;for(const m of monsters)if(Math.hypot(x-m.x,z-m.z)<r)return true;if(Math.hypot(x-L.exit.i*S,z-L.exit.j*S)<5)return true;if(Math.hypot(x-S,z-S)<5)return true;return false;};
 let closed=0;for(let k=0;k<40&&closed<5;k++){const i=ri(2,n-3),j=ri(2,n-3);if(L.g[j][i]||near(i*S,j*S,7))continue;L.g[j][i]=true;const d=bfs(tileOf(P.x),tileOf(P.z));if(d[L.exit.i+L.exit.j*n]<0)L.g[j][i]=false;else closed++;}
 calcOpen();L.dEx=null;buildWalls();}

/* ---------- ON-DEMAND UPGRADE PANEL (Weapons, Running Speed, Power, Damage) ---------- */
function toggleUpgradePanel(){
  const p=$('upgPanel');if(!p)return;
  if(!p.classList.contains('hidden')){p.classList.add('hidden');if(state==='upgrade')state='play';return;}
  if(state!=='play')return;
  state='upgrade';
  renderUpgradePanel();
  p.classList.remove('hidden');
}
function renderUpgradePanel(){
  const p=$('upgPanel');
  const itemsUpg=[
    {id:'boots',n:'Running Speed (Lv '+save.up.boots+'/5)',d:'Tez bhagne ki speed',c:10*(save.up.boots+1),dm:0,fn:()=>{save.up.boots++;}},
    {id:'dmg',n:'Weapon Damage (Lv '+save.up.dmg+'/5)',d:'Weapon attack taqat',c:12*(save.up.dmg+1),dm:0,fn:()=>{save.up.dmg++;}},
    {id:'pwr',n:'Full Power Recharge',d:'Power 100% restore karo',c:8,dm:0,fn:()=>{P.power=100;}},
    {id:'wpn',n:'Unlock Next Weapon',d:'Agla powerful weapon lo',c:0,dm:1,fn:()=>{P.wpIdx=Math.min(WEAPONS.length-1,P.wpIdx+1);}}
  ];
  p.innerHTML='<div class="box"><h1 style="font-size:28px">UPGRADE STATION</h1>'+
    '<div class="sub">Coins: 🪙 '+save.coins+' · Diamonds: 💎 '+save.diamonds+'</div>'+
    itemsUpg.map((u,i)=>{
      const costTxt=u.dm>0?(u.dm+' 💎'):(u.c+' 🪙');
      return '<div class="up" data-idx="'+i+'"><span><b>'+u.n+'</b> — '+u.d+'</span><b>'+costTxt+'</b></div>';
    }).join('')+
    '<button class="btn" id="bCloseUpg">WAPAS GAME ME [U]</button></div>';
  p.querySelectorAll('.up').forEach(el=>el.addEventListener('click',()=>{
    const u=itemsUpg[+el.dataset.idx];
    if(u.id==='boots'&&save.up.boots>=5)return;
    if(u.id==='dmg'&&save.up.dmg>=5)return;
    if(u.id==='wpn'&&P.wpIdx>=WEAPONS.length-1)return;
    if(save.coins>=u.c&&save.diamonds>=u.dm){
      save.coins-=u.c;save.diamonds-=u.dm;u.fn();persist();renderUpgradePanel();tone(620,.15,'triangle',.08,920);
    }
  }));
  $('bCloseUpg').addEventListener('click',toggleUpgradePanel);
}

/* ---------- LEVEL FLOW ---------- */
function exitReached(){if(state!=='play')return;state='shop';
 if(depth>save.bestDepth)save.bestDepth=depth;
 const sc=score();if(sc>save.best)save.best=sc;persist();setHint('');tone(500,.5,'triangle',.1,900);renderShop();$('shop').classList.remove('hidden');}
function score(){return runCoins*10+runDiamonds*50+(depth-1)*100+L.kills*15;}
const UPS=[
  {k:'boots',n:'Swift Boots',d:'Running speed badhti hai',dm:0},
  {k:'dmg',n:'Weapon Core',d:'Weapon damage badhta hai',dm:0},
  {k:'lamp',n:'Lantern',d:'Roshni ka radius badhta hai',dm:0},
  {k:'quiet',n:'Quiet Steps',d:'Monsters kam door se sunte hain',dm:0}
];
const upCost=k=>15*(save.up[k]+1);
function renderShop(){const s=$('shop');s.innerHTML='<div class="box"><h1 style="font-size:30px">STAGE CLEAR!</h1><div class="sub">Level '+depth+' · Coins: 🪙 '+save.coins+' · Diamonds: 💎 '+save.diamonds+'</div>'+
 UPS.map((u,i)=>'<div class="up" data-i="'+i+'"><span>['+(i+1)+'] '+u.n+' (Lv '+save.up[u.k]+'/5) — '+u.d+'</span><b>'+(save.up[u.k]>=5?'MAX':upCost(u.k)+' 🪙')+'</b></div>').join('')+
 '<button class="btn" id="bNext">AAGE BADHO (Enter)</button></div>';
 s.querySelectorAll('.up').forEach(e=>e.addEventListener('click',()=>buy(+e.dataset.i)));$('bNext').addEventListener('click',leaveShop);}
function buy(i){if(state!=='shop')return;const u=UPS[i];if(!u)return;if(save.up[u.k]>=5||save.coins<upCost(u.k))return;save.coins-=upCost(u.k);save.up[u.k]++;persist();renderShop();tone(600,.15,'triangle',.08,900);}
function leaveShop(){if(state!=='shop')return;$('shop').classList.add('hidden');depth++;newLevel();state='play';}
function startRun(){depth=1;runCoins=0;runDiamonds=0;runDist=0;save.runs++;newLevel();state='play';}
function die(by){if(state!=='play')return;state='dead';save.deaths++;save.killers[by]=(save.killers[by]||0)+1;const sc=score();if(sc>save.best)save.best=sc;if(depth>save.bestDepth)save.bestDepth=depth;persist();setHint('');
 tone(80,1,'sawtooth',.16,25);$('fade').style.opacity=1;
 setTimeout(()=>{showBig('POWER DEPLETED!',1800);},400);
 setTimeout(()=>{runCoins=0;runDiamonds=0;runDist=0;depth=1;save.runs++;newLevel();$('fade').style.opacity=0;state='play';},1900);}

/* ---------- JOURNAL ---------- */
function toggleJournal(){const j=$('journal');if(!j.classList.contains('hidden')){j.classList.add('hidden');if(state==='journal')state='play';return;}
 if(state!=='play')return;state='journal';
 const logs=save.log.slice().reverse().map(l=>'<div class="it"><b>'+l.k+'</b>\n'+l.t+'</div>').join('')||'<div class="it">Abhi koi clue nahi mila.</div>';
 const best=save.bestiary.map(t=>'<div class="it"><b>'+(STORY.monsters[t]?STORY.monsters[t].name:t)+'</b>\n'+(STORY.monsters[t]?STORY.monsters[t].desc:'')+'</div>').join('')||'<div class="it">Koi monster abhi tak nahi dekha.</div>';
 j.innerHTML='<div class="jbox"><h2>JOURNAL</h2><div class="it">Runs: '+save.runs+' · Deaths: '+save.deaths+' · Coins: '+save.coins+' · Diamonds: '+save.diamonds+'</div><h2>Clues</h2>'+logs+'<h2>Monsters</h2>'+best+'<div style="text-align:center"><button class="btn" id="bCl">WAPAS (J)</button></div></div>';
 j.classList.remove('hidden');$('bCl').addEventListener('click',toggleJournal);}

/* ---------- HUD & MINIMAP (Shows Weapon Crates, Power Orbs, Diamonds, Exit, Monsters) ---------- */
function drawMini(){const c=$('mini'),x=c.getContext('2d'),n=L.n,sz=c.width/n,mm=L.ev.missingmap;x.clearRect(0,0,c.width,c.height);x.fillStyle='rgba(0,0,0,.72)';x.fillRect(0,0,c.width,c.height);
 const fx=i=>mm?(n-1-i):i;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(!L.explored[i+j*n])continue;x.fillStyle=L.g[j][i]?'#2a2a33':'#707082';x.fillRect(fx(i)*sz,j*sz,sz+.6,sz+.6);}
 // Exit
 x.fillStyle='#38e8ff';x.fillRect(fx(L.exit.i)*sz,L.exit.j*sz,sz*1.2,sz*1.2);
 // Weapon Crates on Map (Bright Purple/Blue markers so user knows where to get weapons!)
 for(const wc of weaponCrates){
   x.fillStyle='#c084fc';
   x.beginPath();x.arc((fx(wc.x/S)+.5)*sz,(wc.z/S+.5)*sz,Math.max(3,sz*.65),0,7);x.fill();
 }
 // Power Orbs on Map (Green markers)
 for(const po of powerOrbs){
   x.fillStyle='#22c55e';
   x.beginPath();x.arc((fx(po.x/S)+.5)*sz,(po.z/S+.5)*sz,Math.max(2.5,sz*.5),0,7);x.fill();
 }
 // Player
 x.fillStyle='#fff';x.beginPath();x.arc((fx(P.x/S)+.5)*sz,(P.z/S+.5)*sz,Math.max(2.5,sz*.5),0,7);x.fill();}

function drawArrows(){const c=$('arrows'),x=c.getContext('2d'),W=c.width,H=c.height;x.clearRect(0,0,W,H);
 const near=(arr)=>{let b=null,bd=1e9;for(const o of arr){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<bd){bd=d;b=o;}}return b;};
 const T=[{x:L.exit.i*S,z:L.exit.j*S,col:'#38e8ff',lab:'EXIT',always:true}];
 const nw=near(weaponCrates);if(nw)T.push({x:nw.x,z:nw.z,col:'#c084fc',lab:'WEAPON'});
 const np=near(powerOrbs);if(np)T.push({x:np.x,z:np.z,col:'#22c55e',lab:'POWER'});
 const nd=near(diamonds);if(nd)T.push({x:nd.x,z:nd.z,col:'#7dd3fc',lab:'DIAMOND'});
 for(const t of T){const v=new THREE.Vector3(t.x,1,t.z).project(camera);const behind=v.z>1;let sx=(v.x*.5+.5)*W,sy=(-v.y*.5+.5)*H;
  if(!behind&&sx>44&&sx<W-44&&sy>44&&sy<H-44){if(t.always){x.strokeStyle=t.col;x.lineWidth=2;x.beginPath();x.arc(sx,sy-40,14,0,7);x.stroke();x.fillStyle=t.col;x.font='12px sans-serif';x.textAlign='center';x.fillText(t.lab,sx,sy-62);}continue;}
  let dx=sx-W/2,dy=sy-H/2;if(behind){dx=-dx;dy=-dy;}const k=Math.min((W/2-38)/(Math.abs(dx)||1e-6),(H/2-38)/(Math.abs(dy)||1e-6));const ex=W/2+dx*k,ey=H/2+dy*k,a=Math.atan2(dy,dx);
  x.save();x.translate(ex,ey);x.rotate(a);x.fillStyle=t.col;x.globalAlpha=.9;x.beginPath();x.moveTo(14,0);x.lineTo(-8,-9);x.lineTo(-8,9);x.closePath();x.fill();x.restore();
  x.fillStyle=t.col;x.font='10px sans-serif';x.textAlign='center';x.fillText(t.lab,ex-Math.cos(a)*22,ey-Math.sin(a)*22+3);}}

function updHud(){
  if($('hCoins'))$('hCoins').textContent='🪙 '+save.coins;
  if($('hDiamonds'))$('hDiamonds').textContent='💎 '+save.diamonds;
  if($('hWeapon'))$('hWeapon').textContent='🔫 '+WEAPONS[P.wpIdx].name;
  if($('hDepth'))$('hDepth').textContent='Lvl '+depth;
  if($('hLoc'))$('hLoc').textContent=L.loc.name;
  if($('hScore'))$('hScore').textContent='Kills: '+L.kills;
  if($('hPower')){
    $('hPower').innerHTML='⚡ '+Math.round(P.power)+'% <span class="pwrBar"><i style="width:'+Math.round(P.power)+'%"></i></span>';
    $('hPower').style.borderColor=P.power<45?'#ef4444':'#16a34a';
  }
  let mn=99;for(const m of monsters)if(m.chasing||m.awake)mn=Math.min(mn,dist(m,P));if(SH.mode==='hunt')mn=Math.min(mn,dist(SH,P)*0.7);
  const rv=mn<10?clamp(1-mn/10,0,1)*0.65:0;$('redv').style.opacity=rv;
}

/* ---------- CAMERA ---------- */
const CAMR={p:new THREE.Vector3(),l:new THREE.Vector3(),yaw:0,hd:Math.PI,B:3.9,U:2.35,F:56,sh:0,spd:0,bobT:0,lx:0,lz:0,t:performance.now()};
const CAM_RAYS=[0.4,1.4,2.4],CAM_M4=new THREE.Matrix4(),CAM_M0=new THREE.Matrix4().makeScale(0,0,0);
function camWallAt(x,y,z,pad){if(y>WH+0.1)return false;for(const[ox,oz]of[[-pad,-pad],[pad,-pad],[-pad,pad],[pad,pad]])if(isWall(tileOf(x+ox),tileOf(z+oz)))return true;return false;}
function camClip(hx,hy,hz,tx,ty,tz){for(let s=1;s<=14;s++){const t=s/14;if(camWallAt(hx+(tx-hx)*t,hy+(ty-hy)*t,hz+(tz-hz)*t,0.35))return(s-1)/14;}return 1;}
function camInRoom(){const i=tileOf(P.x),j=tileOf(P.z);return(L.rooms||[]).some(r=>i>=r.x&&i<r.x+r.w&&j>=r.y&&j<r.y+r.h);}
function camOcc(c){const m=L.wallMesh,idx=L.wallIdx,hid=L.wallHid;if(!m||!idx||!hid)return;const now=L.t,hit=new Set(),n=L.n;
 for(const ry of CAM_RAYS){const dx=P.x-c.x,dy=ry-c.y,dz=P.z-c.z,st=Math.max(2,Math.ceil(Math.hypot(dx,dy,dz)/0.25));
  for(let s=0;s<st;s++){const t=s/st;if(t>0.97)break;const x=c.x+dx*t,y=c.y+dy*t,z=c.z+dz*t;if(y>WH+0.1)continue;
   for(const[ox,oz]of[[-0.3,-0.3],[0.3,-0.3],[-0.3,0.3],[0.3,0.3]]){const i=tileOf(x+ox),j=tileOf(z+oz);if(i<0||j<0||i>=n||j>=n)continue;const k=idx[i+j*n];if(k>=0)hit.add(k);}}}
 let ch=false;
 hit.forEach(k=>{if(!hid.has(k)){m.setMatrixAt(k,CAM_M0);ch=true;}hid.set(k,now);});
 hid.forEach((t,k)=>{if(!hit.has(k)&&now-t>0.25){CAM_M4.makeTranslation(L.wallPos[k*2],WH/2,L.wallPos[k*2+1]);m.setMatrixAt(k,CAM_M4);hid.delete(k);ch=true;}});
 if(ch)m.instanceMatrix.needsUpdate=true;}
function hollowCam(dt){
 const first=!L._cam;if(first){CAMR.hd=Math.PI;CAMR.yaw=0;CAMR.lx=P.x;CAMR.lz=P.z;CAMR.sh=0;}
 if(P.moving&&Math.hypot(P.vx,P.vz)>0.05){const th=Math.atan2(P.vx,P.vz),dh=Math.atan2(Math.sin(th-CAMR.hd),Math.cos(th-CAMR.hd));CAMR.hd+=dh*Math.min(1,dt*5);}
 const e=Math.min(1,dt*3),inRoom=camInRoom();
 CAMR.B+=((inRoom?3.6:3.9)-CAMR.B)*e;CAMR.U+=((inRoom?2.6:2.35)-CAMR.U)*e;CAMR.F+=((inRoom?62:56)-CAMR.F)*e;
 const fx=Math.sin(CAMR.hd),fz=Math.cos(CAMR.hd),hx=P.x,hz=P.z,sy=1.7,tx=hx-fx*CAMR.B,ty=CAMR.U,tz=hz-fz*CAMR.B;
 const k=Math.max(1.6/CAMR.B,camClip(hx,sy,hz,tx,ty,tz)),up=Math.min(2.5,CAMR.B*(1-k)*0.55);
 const dp=new THREE.Vector3(hx+(tx-hx)*k,sy+(ty-sy)*k+up,hz+(tz-hz)*k),dl=new THREE.Vector3(hx+fx*5.2,1.75,hz+fz*5.2);
 if(first||CAMR.p.distanceTo(dp)>14){CAMR.p.copy(dp);CAMR.l.copy(dl);L._cam=1;}
 else{const kk=Math.min(1,dt*9);CAMR.p.lerp(dp,kk);CAMR.l.lerp(dl,kk);}
 const camV=CAMR.p.clone(),camLV=CAMR.l.clone();
 CAMR.sh+=(1-CAMR.sh)*Math.min(1,dt*2.5);
 const sp=dt>0?Math.min(8,Math.hypot(P.x-CAMR.lx,P.z-CAMR.lz)/dt):0;CAMR.spd+=(sp-CAMR.spd)*Math.min(1,dt*6);CAMR.bobT+=dt*(2+CAMR.spd*1.1);
 const rx=-fz,rz=fx,sx=0.95*CAMR.sh;let kS=1;const fr=camClip(P.x,1.7,P.z,camV.x+rx*sx,camV.y,camV.z+rz*sx);if(fr<1)kS=Math.max(0.15,fr);
 const bob=Math.sin(CAMR.bobT)*0.035*Math.min(1,CAMR.spd/3)*CAMR.sh,sway=Math.sin(L.t*0.7)*0.012*CAMR.sh;
 camV.x+=rx*sx*kS;camV.z+=rz*sx*kS;camV.y+=bob+sway-0.12*CAMR.sh;
 camLV.x+=rx*sx*kS*0.9+fx*0.4*CAMR.sh;camLV.z+=rz*sx*kS*0.9+fz*0.4*CAMR.sh;camLV.y+=bob*0.6+0.1*CAMR.sh;
 CAMR.lx=P.x;CAMR.lz=P.z;
 const shk=L.unease>0?(Math.random()-.5)*L.unease*1.2:0;camV.x+=shk;
 camOcc(camV);
 camera.position.copy(camV);camera.lookAt(camLV);
 if(Math.abs(camera.fov-CAMR.F)>0.05){camera.fov+=(CAMR.F-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix();}
 CAMR.yaw=Math.atan2(CAMR.p.x-P.x,CAMR.p.z-P.z);
}

/* ---------- MAIN LOOP ---------- */
let hudT=0;
function update(dt){
 L.t+=dt;L.unease=0;
 updPlayer(dt);
 updBullets(dt);
 P.sampT+=dt;while(P.sampT>=TR){P.sampT-=TR;trail.push({x:P.x,z:P.z});}
 updShadow(dt);
 if(state!=='play')return;
 for(let i=monsters.length-1;i>=0;i--){updMon(monsters[i],dt);if(state!=='play')return;}
 pickups(dt);if(state!=='play')return;
 updEvents(dt);
 hudT+=dt;if(hudT>0.1){hudT=0;updHud();}
}
function render(){
 const nowR=performance.now(),dtR=Math.min(0.05,(nowR-CAMR.t)/1000);CAMR.t=nowR;
 if(L){
  hollowCam(dtR);
  plight.position.set(P.x,5,P.z);
  const animList=[playerMesh,SHM].concat(monsters.map(m=>m.mesh));
  CARTOON.animateAll(animList,L.t);
  drawArrows();drawMini();
 }
 renderer.render(scene,camera);}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(0.05,(now-last)/1000);last=now;if(L&&state==='play')update(dt);render();}
requestAnimationFrame(loop);
})();
