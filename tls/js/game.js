(function(){
'use strict';
const S=4,WH=2.0,D4=[[1,0],[-1,0],[0,1],[0,-1]],TR=0.15;
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const tileOf=v=>Math.round(v/S);

/* ---------- SAVE ---------- */
const KEY='the_last_shadow_v1';
let save={runs:0,deaths:0,coins:0,best:0,bestDepth:0,frags:[],killers:{},symLocs:[],trust:0,up:{},seenTut:false,diff:1,lureSeen:false,bestiary:[],log:[]};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)Object.assign(save,s);}catch(e){}
save.up=Object.assign({boots:0,lamp:0,quiet:0,bond:0},save.up||{});
function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){}}
function logAdd(k,t){save.log.push({k:k,t:t});if(save.log.length>80)save.log.shift();}

/* ---------- THREE ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.domElement.id='c3d';
$('game').insertBefore(renderer.domElement,$('game').firstChild);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(50,1,0.1,160);
const amb=new THREE.AmbientLight(0xa3b4d8,0.72);scene.add(amb);
const dirL=new THREE.DirectionalLight(0xfff4d6,0.55);dirL.position.set(12,24,10);scene.add(dirL);
const plight=new THREE.PointLight(0xffe0a8,1.8,22,1.5);scene.add(plight);
const world=new THREE.Group();scene.add(world);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const a=$('arrows');a.width=innerWidth;a.height=innerHeight;}
addEventListener('resize',resize);resize();

const SHARED=new Set();
function sg(g){SHARED.add(g);return g;}
const coinGeo=sg(new THREE.CylinderGeometry(.38,.38,.09,16));
const fragGeo=sg(new THREE.OctahedronGeometry(.45));
const recGeo=sg(new THREE.BoxGeometry(.8,.05,1.05));
const hideGeo=sg(new THREE.BoxGeometry(1.5,1.9,1.5));
const doorGeo=sg(new THREE.BoxGeometry(2.4,3,.35));
const wallGeo=sg(new THREE.BoxGeometry(S,WH,S));
const MS=(c,e,r)=>CARTOON.toonMat(c,e);

function mkHuman(c,e){const g=new THREE.Group();const m=MS(c,e,.6);const b=new THREE.Mesh(new THREE.CylinderGeometry(.4,.45,1.1,12),m);b.position.y=.55;const h=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),m);h.position.y=1.35;g.add(b,h);return g;}
const playerMesh=CARTOON.mkCartoonPlayer();scene.add(playerMesh);
function mkShadow(){const g=new THREE.Group();const m=MS(0x000000,0x120012,1);const b=new THREE.Mesh(new THREE.CylinderGeometry(.4,.55,1.2,12),m);b.position.y=.6;const h=new THREE.Mesh(new THREE.SphereGeometry(.4,12,10),m);h.position.y=1.45;const em=new THREE.MeshBasicMaterial({color:0xff2244});for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.08,6,6),em);e.position.set(s*.16,1.5,.33);g.add(e);}
 const ring=new THREE.Mesh(new THREE.RingGeometry(.7,1.2,24),new THREE.MeshBasicMaterial({color:0x7a1a7a,transparent:true,opacity:.5,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;g.add(b,h,ring);g.userData.eye=em;return g;}
const SHM=CARTOON.mkCartoonShadow();scene.add(SHM);
const MD={follower:{c:0x6a1a1a,e:0x380a0a,sp:3.7},watcher:{c:0xcfcfcf,e:0x303030,sp:4.4},crawler:{c:0x3a5a1a,e:0x15260a,sp:2.9},copy:{c:0x2a3a8a,e:0x101840,sp:7},collector:{c:0xa07a10,e:0x4a3400,sp:3.6},sleeper:{c:0x6a2a7a,e:0x24103a,sp:5.3}};
function mkMon(t){if(window.CARTOON)return CARTOON.mkCartoonMonster(t);const d=MD[t];if(t==='copy')return mkHuman(d.c,d.e);const m=MS(d.c,d.e,.7);const g=new THREE.Group();let o;
 if(t==='follower'){o=new THREE.Mesh(new THREE.ConeGeometry(.65,1.9,8),m);o.position.y=.95;}
 else if(t==='watcher'){o=new THREE.Mesh(new THREE.BoxGeometry(.7,2.3,.7),m);o.position.y=1.15;const e=new THREE.Mesh(new THREE.SphereGeometry(.2,8,8),new THREE.MeshBasicMaterial({color:0xffffff}));e.position.set(0,1.8,.36);g.add(e);}
 else if(t==='crawler'){o=new THREE.Mesh(new THREE.BoxGeometry(.9,.4,1.9),m);o.position.y=.22;}
 else if(t==='collector'){o=new THREE.Mesh(new THREE.SphereGeometry(.75,12,10),m);o.position.y=.85;}
 else{o=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.4,1.6),m);o.position.y=.7;}
 g.add(o);return g;}

/* ---------- AUDIO ---------- */
let AC=null;
function initAudio(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){}}
function tone(f,d,type,v,sl){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,sl),t+d);g.gain.setValueAtTime(v||.08,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);}catch(e){}}

/* ---------- UI helpers ---------- */
let msgT=null,bigT=null;
function showMsg(t,ms){const e=$('msg');e.textContent=t;e.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>{e.style.opacity=0;},ms||5000);}
function showBig(t,ms){const e=$('big');e.textContent=t;e.style.opacity=1;clearTimeout(bigT);bigT=setTimeout(()=>{e.style.opacity=0;},ms||2600);}
function setHint(t){const e=$('hint');if(!t){e.style.opacity=0;return;}e.textContent=t;e.style.opacity=1;}

/* ---------- STATE ---------- */
let state='title',depth=1,L=null,TUT=null;
let hides=[],coins=[],items=[],doors=[],monsters=[],trail=[],decoMeshes=[];
let P={x:S,z:S,hidden:false,hideT:0,face:{x:0,z:-1},moving:false,sprinting:false,slow:0,dist:0,lastCoinT:-9,stepT:0,sampT:0,vx:0,vz:0,tile:-1};
let SH={x:S,z:S,mode:'hunt',mt:0,lureT:0,lureCd:0,lureM:null,rt:0,nx:null,nz:null,wp:null,wait:0,noLure:false,dir:0,symT:30};
let runCoins=0,runDist=0,tutHidden=false,runStart=0;
let D=null,REF=null,STR=null,hintRing=null;
const keys={};let runHeld=false;

/* ---------- MAZE ---------- */
function genMaze(cells){const n=cells*2+1;const g=Array.from({length:n},()=>Array(n).fill(true));const st=[[1,1]];g[1][1]=false;
 while(st.length){const[x,y]=st[st.length-1];const d=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>0&&ny>0&&nx<n-1&&ny<n-1&&g[ny][nx];});
  if(!d.length){st.pop();continue;}const[dx,dy]=pick(d);g[y+dy/2][x+dx/2]=false;g[y+dy][x+dx]=false;st.push([x+dx,y+dy]);}
 for(let k=0;k<cells*cells*0.4;k++){const x=ri(1,n-2),y=ri(1,n-2);if(g[y][x]&&((!g[y][x-1]&&!g[y][x+1]&&g[y-1][x]&&g[y+1][x])||(!g[y-1][x]&&!g[y+1][x]&&g[y][x-1]&&g[y][x+1])))g[y][x]=false;}
 return g;}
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
function floorTex(col,n){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#'+col.toString(16).padStart(6,'0');x.fillRect(0,0,64,64);x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2;x.strokeRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(n,n);return t;}

/* ---------- LEVEL BUILD ---------- */
function clearWorld(){for(let i=world.children.length-1;i>=0;i--){const c=world.children[i];world.remove(c);c.traverse(o=>{if(o.geometry&&!SHARED.has(o.geometry))o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();}});}
 hides=[];coins=[];items=[];doors=[];monsters=[];trail=[];D=null;REF=null;STR=null;hintRing=null;}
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
 const first=!save.seenTut&&depth===1;
 const safe=!first&&depth>=3&&Math.random()<0.12;
 const cells=first?5:Math.min(6+Math.floor(depth/1.5),14);
 const loc=first?STORY.locations[0]:pick(STORY.locations);
 const rm=LOCATIONS_ENGINE.generateRoomsMap(cells);
 L={g:rm.g,n:rm.n,rooms:rm.rooms,cells:cells,loc:loc,first:first,safe:safe,t:0,ev:{},evList:[],coinsGot:0,unease:0,blackout:0,redOn:false,rlT:9,mwT:10,unkT:15,dblT:18,strT:-1,coinTotal:0,safeT:0,fl:rnd(20,40),shown:{},visit:null,explored:null,wallMat:null};
 L.visit=new Int16Array(L.n*L.n);L.explored=new Uint8Array(L.n*L.n);
 L.wallMat=CARTOON.toonMat(0xffffff,0,{map:CARTOON.makeWallTex(loc.id,loc.wall)});
 calcOpen();
 const spR=L.rooms[0]||{cx:1,cy:1};const d0=bfs(spR.cx,spR.cy);L.d0=d0;
 let ex=L.open[0],bd=-1;for(const t of L.open){const v=d0[t.i+t.j*L.n];if(v>bd){bd=v;ex=t;}}L.exit=ex;
 // floor
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(L.n*S,L.n*S),CARTOON.toonMat(0xffffff,0,{map:CARTOON.makeFloorTex(loc.id,L.n)}));fl.rotation.x=-Math.PI/2;fl.position.set((L.n-1)/2*S,0,(L.n-1)/2*S);world.add(fl);
 buildWalls();
 L.locProps=LOCATIONS_ENGINE.buildLocationInteriors(world,L,S,WH,d0,L.open,pick);
 scene.background=new THREE.Color(loc.fog);scene.fog=new THREE.Fog(loc.fog,32,78);
 amb.intensity=loc.id==='forest'?0.22:0.72;L.baseLight=1.8;plight.distance=loc.light+save.up.lamp*(loc.id==='forest'?1.6:3);
 // exit
 const eg=new THREE.Group();const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.6,28),new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:.8,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.06;
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,6,8),new THREE.MeshBasicMaterial({color:0x38e8ff,transparent:true,opacity:.35}));beam.position.y=3;eg.add(ring,beam);eg.position.set(ex.i*S,0,ex.j*S);world.add(eg);L.exitMesh=eg;
 // events
 const ne=(first||safe)?0:1+(depth>3?1:0)+(depth>7?1:0);const pool=STORY.events.slice();
 for(let k=0;k<ne&&pool.length;k++){const e=pool.splice(ri(0,pool.length-1),1)[0];L.ev[e.id]=true;L.evList.push(e);}
 // player & trail
 P.x=(L.rooms[0]?L.rooms[0].cx:1)*S;P.z=(L.rooms[0]?L.rooms[0].cy:1)*S;P.hidden=false;P.hideT=0;P.slow=0;P.dist=0;P.sampT=0;P.tile=-1;P.face={x:0,z:-1};P.vx=P.vz=0;P.lastCoinT=-9;playerMesh.visible=true;playerMesh.position.set(P.x,P.moving?Math.abs(Math.sin(L.t*12))*0.18:0,P.z);tutHidden=false;
 trail=[];
 // spots
 const far=(mn,mx)=>{const c=L.open.filter(t=>{const v=d0[t.i+t.j*L.n];return v>=mn&&v<=mx&&!(t.i===ex.i&&t.j===ex.j);});return c.length?pick(c):pick(L.open);};
 const used=new Set();const free=(t)=>{const k=t.i+t.j*L.n;if(used.has(k))return false;used.add(k);return true;};
 // coins
 let nc=Math.round((7+cells)*loc.coinMul*(safe?1.4:1));
 for(let k=0;k<nc;k++){let t,tries=0;do{t=(first&&k===0)?far(5,9):far(2,999);tries++;}while(!free(t)&&tries<30);addCoin(t,false);}
 if(L.ev.fakecoins)for(let k=0;k<5;k++){let t,tries=0;do{t=far(3,999);tries++;}while(!free(t)&&tries<30);addCoin(t,true);}
 // hides
 const dead=L.open.filter(t=>openNear(t.i,t.j)===1&&d0[t.i+t.j*L.n]>=3);
 const nh=2+Math.floor(cells/3);
 for(let k=0;k<nh;k++){let t=dead.length?dead.splice(ri(0,dead.length-1),1)[0]:far(3,999);if(!free(t))continue;const m=new THREE.Mesh(hideGeo,MS(0x1f6a3a,0x0c3a1a,.9));m.position.set(t.i*S,.95,t.j*S);world.add(m);hides.push({x:t.i*S,z:t.j*S,mesh:m});}
 if(first&&hides.length===0){const t=far(3,12);const m=new THREE.Mesh(hideGeo,MS(0x1f6a3a,0x0c3a1a,.9));m.position.set(t.i*S,.95,t.j*S);world.add(m);hides.push({x:t.i*S,z:t.j*S,mesh:m});}
 // fragments
 if(!first){const nf=Math.random()<0.65?(Math.random()<0.3?2:1):0;for(let k=0;k<nf;k++){const t=far(4,999);if(free(t))addItem('frag',t);}}
 // records / symbols
 if(loc.records){for(let k=0;k<2;k++){const t=far(3,999);if(free(t))addItem('rec',t);}}
 if(!first&&(loc.sym||Math.random()<0.25)){const t=far(4,999);const m=addDecal(t.i*S,t.j*S,curSym());items.push({t:'sym',x:t.i*S,z:t.j*S,mesh:m,done:false});}
 // doors
 if(L.ev.wrongdoor)for(let k=0;k<4;k++){const t=far(4,999);if(!free(t))continue;const m=new THREE.Mesh(doorGeo,MS(0x6a3a1a,0x2a1408,.9));m.position.set(t.i*S,1.5,t.j*S);world.add(m);doors.push({x:t.i*S,z:t.j*S,mesh:m,cd:-9});}
 // monsters
 L.pois=[];coins.forEach(c=>L.pois.push(c));hides.forEach(h=>L.pois.push(h));items.forEach(i=>L.pois.push(i));
 if(!first&&!safe){
  let cnt=clamp(1+Math.floor(depth/2)+loc.extra+(save.diff>1.15?1:0)-(save.diff<0.85?1:0),1,5);
  const types=['follower','watcher'];if(depth>=3)types.push('crawler','collector');if(depth>=5)types.push('copy','sleeper');
  const list=[];if(loc.forceCopy)list.push('copy');
  while(list.length<cnt){const t=pick(types);if((t==='copy'||t==='sleeper')&&list.includes(t))continue;list.push(t);}
  for(const t of list){const tt=far(Math.min(10,bd-2),999);const m={type:t,x:tt.i*S,z:tt.j*S,mesh:mkMon(t),state:'idle',rt:0,nx:null,nz:null,lure:0,ti:0,ci:0,awake:false,wake:0,timer:0,alert:0,chasing:false,active:false,wp:null};m.mesh.position.set(m.x,0,m.z);world.add(m.mesh);monsters.push(m);
   if(save.bestiary.indexOf(t)<0){save.bestiary.push(t);}
   if(save.killers[t]){L.shown.rec=1;}}
 }
 // shadow
 SH.lureT=0;SH.lureCd=6;SH.lureM=null;SH.wp=null;SH.wait=0;SH.nx=null;SH.rt=0;SH.noLure=false;SH.symT=rnd(25,60);SH.mt=0;
 if(first){SH.x=P.x;SH.z=P.z;SH.mode='guard';SH.noLure=true;SHM.scale.y=0.7;}
 else{const t=save.deaths>0?far(4,9):{i:L.rooms[0]?L.rooms[0].cx:1,j:L.rooms[0]?L.rooms[0].cy:1};SH.x=t.i*S;SH.z=t.j*S;SHM.scale.y=1;
  const tr=clamp(save.trust,0,9);const wH=Math.max(0.15,0.8-tr*0.08),wG=0.3+tr*0.05,wW=0.2,wF=0.12;const tot=wH+wG+wW+wF;let r=Math.random()*tot;
  SH.mode=safe?'wander':(r<wH?'hunt':(r<wH+wG?'guard':(r<wH+wG+wW?'wander':'flee')));}
 SHM.position.set(SH.x,0,SH.z);
 // misc entities
 if(loc.reflect){REF=mkHuman(0x66ccee,0x114455);REF.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.4;}});world.add(REF);}
 if(!first&&!safe&&depth>=3&&Math.random()<0.1)L.strT=rnd(12,25);
 // tutorial
 TUT=first?{step:0,t:0}:null;
 L.parTime=25+cells*7;runStart=L.t;
 // UI
 $('events').innerHTML=L.evList.map(e=>'EVENT: '+e.name).join('<br>');
 showBig((safe?'THE SAFE ROOM':loc.name.toUpperCase())+'\n'+(safe?'Yahan koi monster nahi hai...':loc.intro),4200);
 if(first)setTimeout(()=>{if(L&&L.first)showMsg("\"Don't let it remember you.\"",6000);},900);
 else if(L.evList.length)setTimeout(()=>{if(L)showMsg('Event: '+L.evList.map(e=>e.name+' — '+e.desc).join('\n'),5200);},3800);
 if(L.shown.rec){setTimeout(()=>showMsg('Koi monster tumhe pehchanta hai...',4500),3600);}
 persist();
}
function addCoin(t,fake){const m=new THREE.Mesh(coinGeo,fake?MS(0xb86a10,0x4a2200,.4):MS(0xffd23a,0x8a6a00,.3));m.rotation.x=Math.PI/2;m.position.set(t.i*S,1,t.j*S);world.add(m);coins.push({x:t.i*S,z:t.j*S,mesh:m,fake:fake});}
function addItem(k,t){let m;if(k==='frag')m=new THREE.Mesh(fragGeo,new THREE.MeshBasicMaterial({color:0xb070ff}));else m=new THREE.Mesh(recGeo,new THREE.MeshBasicMaterial({color:0xf0f0e0}));m.position.set(t.i*S,k==='frag'?1.1:.5,t.j*S);world.add(m);items.push({t:k,x:t.i*S,z:t.j*S,mesh:m,done:false});}

/* ---------- INPUT ---------- */
addEventListener('keydown',e=>{keys[e.code]=true;if(state==='play'&&e.code==='KeyE')tryHide();if(e.code==='KeyJ')toggleJournal();
 if(state==='shop'){if(e.code.indexOf('Digit')===0)buy(+e.code.slice(5)-1);if(e.code==='Enter')leaveShop();}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].indexOf(e.code)>=0)e.preventDefault();});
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
 if(!b)return;P.hidden=true;P.hideT=0;P.x=b.x;P.z=b.z;playerMesh.visible=false;tutHidden=true;tone(120,.2,'sine',.06);
 if(!L.shown.hide){L.shown.hide=1;showMsg('Tum chhup gaye. Hilo mat — monsters tumhe nahi dekh sakte.\n(Move karo ya E dabao: bahar niklo)',4500);}}
function unhide(){P.hidden=false;playerMesh.visible=true;}

/* ---------- PLAYER ---------- */
function updPlayer(dt){
 let ix=0,iz=0;if(keys.KeyW||keys.ArrowUp)iz-=1;if(keys.KeyS||keys.ArrowDown)iz+=1;if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
 ix+=joy.x;iz+=joy.z;let l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;l=1;}const want=l>0.15;
 /* camera-relative movement (main.js ke pl.camYaw jaisa): W = camera se aage, A/D = camera ke left/right */
 if(want){const cy=CAMR.yaw,cfx=-Math.sin(cy),cfz=-Math.cos(cy),crx=-cfz,crz=cfx,wx=crx*ix+cfx*(-iz),wz=crz*ix+cfz*(-iz);ix=wx;iz=wz;}
 P.slow=Math.max(0,P.slow-dt);P.vx=P.vz=0;
 if(P.hidden){P.hideT+=dt;P.moving=false;P.sprinting=false;if(want&&P.hideT>0.6)unhide();return;}
 const sprint=want&&(keys.ShiftLeft||keys.ShiftRight||runHeld);
 const sp=(5+save.up.boots*0.45)*(sprint?1.5:1)*(P.slow>0?0.55:1);
 P.moving=want;P.sprinting=!!sprint;
 if(want){const vx=ix*sp*dt,vz=iz*sp*dt;const ox=P.x,oz=P.z;moveEnt(P,vx,vz,0.5);const mv=Math.hypot(P.x-ox,P.z-oz);P.dist+=mv;runDist+=mv;P.vx=(P.x-ox)/dt;P.vz=(P.z-oz)/dt;const fl=Math.hypot(ix,iz);P.face={x:ix/fl,z:iz/fl};playerMesh.rotation.y=Math.atan2(ix,iz);
  P.stepT-=dt;if(P.stepT<=0){P.stepT=sprint?.22:.36;if(!L.ev.silent)tone(sprint?95:70,.06,'square',.025);}}
 playerMesh.position.set(P.x,P.moving?Math.abs(Math.sin(L.t*12))*0.18:0,P.z);
 const ti=tileOf(P.x),tj=tileOf(P.z),tk=ti+tj*L.n;if(tk!==P.tile){P.tile=tk;if(L.visit[tk]<30000)L.visit[tk]++;}
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){if(a*a+b*b>9)continue;const i=ti+a,j=tj+b;if(i>=0&&j>=0&&i<L.n&&j<L.n)L.explored[i+j*L.n]=1;}
}

/* ---------- PICKUPS ---------- */
function pickups(dt){
 for(let k=coins.length-1;k>=0;k--){const c=coins[k];c.mesh.rotation.z+=dt*3;if(c.fake)c.mesh.material.emissiveIntensity=0.5+0.5*Math.sin(L.t*9+k);
  if(!P.hidden&&Math.hypot(c.x-P.x,c.z-P.z)<1.3){removeCoin(c);P.lastCoinT=L.t;
   if(c.fake){P.slow=2.5;tone(90,.5,'sawtooth',.1,40);showMsg('Fake coin! Trap tha — sabko tumhari jagah pata chal gayi.',3500);monsters.forEach(m=>{m.alert=6;});SH.eyeFlash=3;}
   else{L.coinsGot++;runCoins++;save.coins++;tone(880,.12,'triangle',.08,1320);}}}
 for(const it of items){if(it.done)continue;if(it.t!=='sym'){it.mesh.rotation.y+=dt*1.5;}
  if(P.hidden)continue;const d=Math.hypot(it.x-P.x,it.z-P.z);
  if(it.t==='sym'){if(d<3){it.done=true;onSymbol();}continue;}
  if(d<1.4){it.done=true;world.remove(it.mesh);tone(300,.5,'sine',.08,600);
   if(it.t==='frag')onFragment();else onRecord();}}
 for(const dr of doors){if(L.t-dr.cd>2.5&&!P.hidden&&Math.hypot(dr.x-P.x,dr.z-P.z)<1.5){dr.cd=L.t;const c=L.open.filter(t=>Math.hypot(t.i*S-P.x,t.j*S-P.z)>26);const t=pick(c.length?c:L.open);P.x=t.i*S;P.z=t.j*S;tone(200,.6,'sawtooth',.08,50);showMsg('The Wrong Door — darwaza kholte hi jagah badal gayi.',3500);}}
 if(Math.hypot(L.exit.i*S-P.x,L.exit.j*S-P.z)<2.2&&!P.hidden)exitReached();
}
function removeCoin(c){world.remove(c.mesh);const k=coins.indexOf(c);if(k>=0)coins.splice(k,1);}
function onFragment(){let un=[];STORY.fragments.forEach((f,i)=>{if(save.frags.indexOf(i)<0)un.push(i);});let t;
 if(un.length){const i=pick(un);save.frags.push(i);const f=STORY.fragments[i];t=f.t;logAdd(f.k==='personal'?'Personal Mystery':'World Mystery',t);showMsg('[Memory Fragment — '+(f.k==='personal'?'Personal':'World')+']\n'+t,8000);}
 else{t=pick(STORY.genA)+' '+pick(STORY.genB);logAdd('Fragment',t);showMsg('[Memory Fragment]\n'+t,7000);}}
function onRecord(){const t=pick(STORY.records)(curSym()+1+' ('+STORY.symNames[curSym()]+')');logAdd('Record',t);showMsg('[RECORD]\n'+t,9000);}
function onSymbol(){const id=L.loc.id;if(save.symLocs.indexOf(id)<0)save.symLocs.push(id);
 if(save.symLocs.length>=3)showMsg('Wahi symbol — hospital, station aur lab... Shayad alag-alag jagahein ek hi system ka hissa hain.',8000);
 else showMsg('Ek ajeeb symbol zameen par bana hai: #'+(curSym()+1)+' '+STORY.symNames[curSym()]+'.\nKahin aur dekha hai...?',6000);
 logAdd('Symbol','#'+(curSym()+1)+' '+STORY.symNames[curSym()]+' @ '+L.loc.name);}

/* ---------- SHADOW ---------- */
const EYE={hunt:0xff2244,guard:0x44aaff,wander:0xffffff,flee:0xffee66,stop:0xff2244,rise:0xff2244};
function updShadow(dt){
 SH.lureCd-=dt;const px=SH.x,pz=SH.z,m=SH.mode;
 if(SH.eyeFlash>0)SH.eyeFlash-=dt;
 if(m==='stop'){SH.mt+=dt;if(SH.mt>1.2){SH.mode='rise';SH.mt=0;}}
 else if(m==='rise'){SH.mt+=dt;SHM.scale.y=0.7+Math.min(SH.mt/1.8,1)*0.3;SHM.rotation.y=Math.atan2(P.x-SH.x,P.z-SH.z);if(SH.mt>1.8){SH.mode='hunt';SHM.scale.y=1;setHint('Keep moving. Don\'t let it catch you.');setTimeout(()=>{if(TUT&&TUT.step===2)setHint('');},6000);TUT.step=3;TUT.t=0;SH.noLure=false;showMsg('Shadow ne sir uthaya. Woh tumhe dekh rahi hai.',3500);}}
 else{
  // lure trigger
  if(SH.lureCd<=0&&!SH.noLure&&(m==='guard'||(P.hidden&&m!=='flee'))){for(const mo of monsters){if(mo.chasing&&!mo.lure&&dist(mo,P)<10){mo.lure=4.5;SH.lureT=4.5;SH.lureM=mo;SH.lureCd=13;save.trust++;
   if(P.hidden&&!save.lureSeen){save.lureSeen=true;showMsg('Tumhari shadow ne monster ko apni taraf kheench liya. Tum bach gaye.\nLekin agar shadow bachana chahti hai, to pehle attack kyun karti thi?',9500);logAdd('Mystery','Shadow ne monster ko door kheencha. Pehle attack kyun karti thi?');}
   else showMsg('Shadow ne monster ko door kheench liya.',3000);break;}}}
  if(SH.lureT>0){SH.lureT-=dt;const tm=SH.lureM;if(tm){const dd=dist(SH,tm);if(dd>3)goTo(SH,tm.x,tm.z,7.5,dt,true);else goTo(SH,SH.x+(SH.x-tm.x),SH.z+(SH.z-tm.z),7,dt,true);}}
  else if(L.ev.reverse){const sx=-P.vx*0.9,sz=-P.vz*0.9;moveEnt(SH,sx*dt,sz*dt,0.4);if(dist(SH,P)>26||solid(SH.x,SH.z,0.3)){const c=L.open.filter(t=>{const d=Math.hypot(t.i*S-P.x,t.j*S-P.z);return d>10&&d<16;});if(c.length){const t=pick(c);SH.x=t.i*S;SH.z=t.j*S;}}}
  else if(m==='hunt'||m==='guard'){
   const lag=m==='hunt'?clamp(3.2-L.t*0.02,1.4,3.2)*(1+save.up.bond*0.08)/Math.max(.8,save.diff):2.6;const lagN=Math.round(lag/TR);
   const stay=P.hidden&&m==='hunt'&&dist(SH,P)<3.5;
   if(!stay&&trail.length>lagN){const tp=trail[trail.length-1-lagN];goTo(SH,tp.x,tp.z,6.5*(L.ev.redlight&&L.redOn?1.9:1),dt,true);}}
  else if(m==='wander'){if(!SH.wp){const c=pick(L.pois);if(c){SH.wp={x:c.x,z:c.z};SH.wait=0;}}
   if(SH.wp){if(Math.hypot(SH.wp.x-SH.x,SH.wp.z-SH.z)>1.4)goTo(SH,SH.wp.x,SH.wp.z,3.8,dt);else{SH.wait+=dt;if(SH.wait>4)SH.wp=null;}}}
  else if(m==='flee'){if(dist(SH,P)<9){const ax=SH.x-P.x,az=SH.z-P.z,l=Math.hypot(ax,az)||1;SH.x+=ax/l*5.5*dt;SH.z+=az/l*5.5*dt;}}
  // symbol drawing (mystery 5)
  SH.symT-=dt;if(SH.symT<=0&&!L.first&&!L.safe){SH.symT=rnd(50,90);if(dist(SH,P)<18){const d=addDecal(SH.x,SH.z,curSym());items.push({t:'sym',x:SH.x,z:SH.z,mesh:d,done:false});showMsg('Shadow ne zameen par ek symbol banaya.',3500);}}
  // kill
  if(m==='hunt'&&!P.hidden&&SH.lureT<=0&&dist(SH,P)<0.9)die('shadow');
 }
 const dx=SH.x-px,dz=SH.z-pz;if(Math.hypot(dx,dz)>0.002)SHM.rotation.y=Math.atan2(dx,dz);
 SHM.position.set(SH.x,0,SH.z);SHM.userData.eye.color.setHex(SH.eyeFlash>0?0xffffff:(EYE[SH.mode]||0xff2244));
 if(SH.mode==='hunt'||SH.mode==='stop'||SH.mode==='rise')SHM.children[SHM.children.length-1].scale.setScalar(1+0.12*Math.sin(L.t*5));
}

/* ---------- MONSTERS ---------- */
function updMon(m,dt,noise){
 const px=m.x,pz=m.z,d=dist(m,P),vis=los(m.x,m.z,P.x,P.z);
 if(m.alert>0)m.alert-=dt;
 const rec=save.killers[m.type]?1.15:1;
 const sight=15*rec,hear=(P.sprinting?9:5.5)*rec*(1-save.up.quiet*0.12)*(L.ev.silent?0.4:1);
 let sensed=!P.hidden&&((d<sight&&vis)||(P.moving&&d<hear)||m.alert>0);
 const sp=MD[m.type].sp*save.diff;let lethal=true;
 m.chasing=sensed;
 if(m.lure>0){m.lure-=dt;goTo(m,SH.x,SH.z,sp*1.1,dt,m.type==='crawler');m.chasing=false;}
 else switch(m.type){
  case 'follower':{if(!trail.length){lethal=false;break;}
   if(m.state==='idle'){goTo(m,trail[0].x,trail[0].z,sp,dt);if(Math.hypot(m.x-trail[0].x,m.z-trail[0].z)<2){m.state='trail';m.ti=0;}lethal=false;break;}
   const tp=trail[Math.min(m.ti,trail.length-1)],gap=trail.length-1-m.ti,vv=L.visit[tileOf(tp.x)+tileOf(tp.z)*L.n]>=3?1.35:1;
   goTo(m,tp.x,tp.z,sp*vv*(1+Math.min(gap/220,0.7)),dt,true);if(Math.hypot(m.x-tp.x,m.z-tp.z)<0.9&&m.ti<trail.length-1)m.ti++;m.chasing=gap<60;break;}
  case 'watcher':{const ax=m.x-P.x,az=m.z-P.z,l=Math.hypot(ax,az)||1,dot=(ax*P.face.x+az*P.face.z)/l;const seen=l<26&&dot>0.35&&vis;
   if(seen){m.chasing=false;break;}
   if(!P.hidden&&d<26){goTo(m,P.x,P.z,sp,dt);m.chasing=true;}else m.chasing=false;break;}
  case 'crawler':{const near=d<(P.hidden?5.5:16);if(near||m.alert>0){goTo(m,P.x,P.z,sp,dt,true);m.chasing=true;}else{m.timer-=dt;if(m.timer<=0||!m.wp){m.timer=6;const t=pick(L.open);m.wp={x:t.i*S,z:t.j*S};}goTo(m,m.wp.x,m.wp.z,sp*.8,dt,true);}break;}
  case 'copy':{m.timer+=dt;const lagN=Math.round(6/TR);
   if(!m.active){if(trail.length<lagN+2){m.mesh.visible=false;lethal=false;break;}m.active=true;m.ci=0;m.x=trail[0].x;m.z=trail[0].z;}
   const ph=m.timer%32;if(ph>24){goTo(m,L.exit.i*S+S*.6,L.exit.j*S,6,dt);}
   else{m.ci=Math.min(m.ci+dt/TR,trail.length-1);const tp=trail[Math.floor(m.ci)];m.x=tp.x;m.z=tp.z;}
   m.chasing=true;break;}
  case 'collector':{const r=6+L.coinsGot*1.3;
   if(!P.hidden&&d<r){goTo(m,P.x,P.z,sp,dt);m.chasing=true;}
   else{let c=null,bd=1e9;for(const k of coins){const dd=Math.hypot(k.x-m.x,k.z-m.z);if(dd<bd){bd=dd;c=k;}}
    if(c){goTo(m,c.x,c.z,sp,dt);m.chasing=false;if(bd<1.2){removeCoin(c);showMsg('The Collector ne ek coin kha liya.',2500);}}
    else if(d<22&&!P.hidden){goTo(m,P.x,P.z,sp*.6,dt);}}break;}
  case 'sleeper':{
   if(!m.awake){lethal=false;m.chasing=false;const noisy=(P.sprinting&&P.moving)||(L.t-P.lastCoinT<0.4);
    if(d<7&&noisy)m.wake+=dt*(P.sprinting?1:5);else m.wake=Math.max(0,m.wake-dt*.5);
    if(d<10)L.unease=Math.max(L.unease,1-d/10);
    if(m.wake>1.2||m.alert>0){m.awake=true;m.timer=9;showMsg('The Sleeper jaag gaya!',2500);tone(60,.7,'sawtooth',.12);}}
   else{m.timer-=dt;m.chasing=true;if(!P.hidden)goTo(m,P.x,P.z,sp,dt);if(m.timer<=0){m.awake=false;m.wake=0;}}
   break;}
 }
 const dx=m.x-px,dz=m.z-pz;if(Math.hypot(dx,dz)>0.002)m.mesh.rotation.y=Math.atan2(dx,dz);
 m.mesh.position.set(m.x,0,m.z);
 if(m.type==='copy')m.mesh.visible=m.active&&!L.ev.emptychase;else m.mesh.visible=!L.ev.emptychase;
 if(m.type==='sleeper')m.mesh.scale.y=m.awake?1:0.75+Math.sin(L.t*2)*0.03;
 if(lethal&&m.lure<=0){const hitR=m.type==='sleeper'?1.5:1.0;if(d<hitR&&(!P.hidden||(m.type==='crawler'&&d<1.8)))die(m.type);}
}

/* ---------- EVENTS ---------- */
function updEvents(dt){
 if(L.ev.unknownmsg){L.unkT-=dt;if(L.unkT<=0){L.unkT=rnd(20,32);const t=pick(STORY.unknown);logAdd('Unknown',t);showMsg('[Unknown]\n'+t,6000);}}
 if(L.ev.redlight){L.rlT-=dt;if(L.rlT<=0){L.redOn=!L.redOn;L.rlT=L.redOn?5:10;if(L.redOn){showMsg('RED LIGHT — shadow bahut tez!',2500);tone(100,.5,'sawtooth',.1);}}}
 if(L.ev.movingwalls){L.mwT-=dt;if(L.mwT<=0){L.mwT=11;shiftWalls();}}
 if(L.ev.double){L.dblT-=dt;if(L.dblT<=0&&!D){L.dblT=999;D={x:P.x,z:P.z,mesh:mkHuman(0x66aaff,0x224488),life:26,hold:0,rt:0,nx:null,nz:null,told:false};D.mesh.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.55;}});world.add(D.mesh);showMsg('The Double — tumhari ek copy tumhare saamne chal rahi hai...',4000);}}
 if(D){D.life-=dt;let danger=false;for(const mo of monsters)if(mo.chasing&&Math.hypot(mo.x-D.x,mo.z-D.z)<9)danger=true;
  if(danger){D.hold=2;if(!D.told){D.told=true;showMsg('Woh copy tumse pehle khatre se ruk gayi... Kya woh tumhara future version hai?',6500);}}
  if(D.hold>0)D.hold-=dt;
  else if(dist(D,P)<9){const dd=L.dEx||(L.dEx=bfs(L.exit.i,L.exit.j));const ci=tileOf(D.x),cj=tileOf(D.z);let best=dd[ci+cj*L.n],tg=null;for(const[a,b]of D4){const ni=ci+a,nj=cj+b;if(isWall(ni,nj))continue;const v=dd[ni+nj*L.n];if(v>=0&&v<best){best=v;tg=[ni,nj];}}if(tg)goTo(D,tg[0]*S,tg[1]*S,5,dt,true);}
  D.mesh.position.set(D.x,0,D.z);
  if(D.life<=0){world.remove(D.mesh);D=null;}}
 if(REF){REF.position.set(P.x+Math.cos(L.t*.8)*3,0,P.z+Math.sin(L.t*.8)*3);REF.rotation.y=-L.t;}
 if(L.locProps){if(L.locProps.train){L.locProps.train.position.x=-30+((L.t*14)%65);}for(const r of L.locProps.rides){r.rotation.z+=dt*1.4;}}
 if(L.strT>0){L.strT-=dt;if(L.strT<=0){const c=L.open.filter(t=>{const d=Math.hypot(t.i*S-P.x,t.j*S-P.z);return d>9&&d<14;});if(c.length){const t=pick(c);STR={x:t.i*S,z:t.j*S,mesh:mkHuman(0xffffff,0x888888),t:0};STR.mesh.position.set(STR.x,0,STR.z);STR.mesh.rotation.y=Math.atan2(P.x-STR.x,P.z-STR.z);world.add(STR.mesh);}L.strT=-1;}}
 if(STR){STR.t+=dt;if(STR.t>3&&!STR.said){STR.said=true;showMsg('"'+STORY.stranger+'"\n— ek ajnabi',6000);logAdd('Stranger',STORY.stranger);}
  if(STR.t>5.5){world.remove(STR.mesh);STR=null;L.blackout=1;tone(70,1,'sawtooth',.1,30);}}
 if(L.safe){L.safeT+=dt;if(L.safeT>10&&!L.shown.safe){L.shown.safe=1;showMsg('You have been safe here before.',6000);const dd=bfs(L.exit.i,L.exit.j);let ci=1,cj=1,n=0;const mat=new THREE.MeshBasicMaterial({color:0x998877,transparent:true,opacity:.55});while(n<45){let best=dd[ci+cj*L.n],tg=null;for(const[a,b]of D4){const ni=ci+a,nj=cj+b;if(isWall(ni,nj))continue;const v=dd[ni+nj*L.n];if(v>=0&&v<best){best=v;tg=[ni,nj];}}if(!tg)break;for(const s of[-.4,.4]){const f=new THREE.Mesh(new THREE.PlaneGeometry(.35,.6),mat);f.rotation.x=-Math.PI/2;f.position.set(ci*S+s*(tg[1]!==cj?1:0)+(tg[0]-ci)*1,.05,cj*S+s*(tg[0]!==ci?1:0)+(tg[1]-cj)*1);world.add(f);}ci=tg[0];cj=tg[1];n++;}}}
 if(L.loc.flicker)plight.intensity=L.baseLight*(Math.sin(L.t*13)>0.85?0.25:1);else plight.intensity=L.baseLight;
 L.fl-=dt;if(L.fl<=0){L.fl=rnd(35,60);if(!L.first&&!L.safe)showMsg(pick(L.loc.flavor),4000);}
 if(L.blackout>0){L.blackout-=dt;plight.intensity=0.05;}
 if(L.unease>0)plight.intensity*=(0.6+0.4*Math.random());
}
function shiftWalls(){const n=L.n;
 for(let k=0;k<5;k++){const i=ri(2,n-3),j=ri(2,n-3);L.g[j][i]=false;}
 const near=(x,z,r)=>{if(Math.hypot(x-P.x,z-P.z)<r)return true;if(Math.hypot(x-SH.x,z-SH.z)<r)return true;for(const m of monsters)if(Math.hypot(x-m.x,z-m.z)<r)return true;for(const c of coins)if(Math.hypot(x-c.x,z-c.z)<2.6)return true;for(const h of hides)if(Math.hypot(x-h.x,z-h.z)<2.6)return true;for(const it of items)if(Math.hypot(x-it.x,z-it.z)<2.6)return true;for(const d of doors)if(Math.hypot(x-d.x,z-d.z)<2.6)return true;if(Math.hypot(x-L.exit.i*S,z-L.exit.j*S)<5)return true;if(Math.hypot(x-S,z-S)<5)return true;return false;};
 let closed=0;for(let k=0;k<40&&closed<5;k++){const i=ri(2,n-3),j=ri(2,n-3);if(L.g[j][i]||near(i*S,j*S,7))continue;L.g[j][i]=true;const d=bfs(tileOf(P.x),tileOf(P.z));if(d[L.exit.i+L.exit.j*n]<0)L.g[j][i]=false;else closed++;}
 calcOpen();L.dEx=null;buildWalls();
 L.locProps=LOCATIONS_ENGINE.buildLocationInteriors(world,L,S,WH,d0,L.open,pick);tone(70,.7,'sawtooth',.09,40);showMsg('Moving Walls — corridor ka layout badal gaya.',3000);}

/* ---------- LEVEL FLOW ---------- */
function exitReached(){if(state!=='play')return;state='shop';
 const t=L.t,ok=t<L.parTime,slow=t>L.parTime*1.8;save.diff=clamp(save.diff+(ok?0.05:(slow?-0.05:0)),0.75,1.35);save.trust+=1;
 if(depth>save.bestDepth)save.bestDepth=depth;if(L.first)save.seenTut=true;
 const sc=score();if(sc>save.best)save.best=sc;persist();setHint('');tone(500,.5,'triangle',.1,900);renderShop();$('shop').classList.remove('hidden');}
function score(){return runCoins*10+(depth-1)*100+Math.floor(runDist);}
const UPS=[{k:'boots',n:'Swift Boots',d:'Speed badhti hai'},{k:'lamp',n:'Lantern',d:'Roshni ka radius badhta hai'},{k:'quiet',n:'Quiet Steps',d:'Monsters tumhe kam door se sunte hain'},{k:'bond',n:'Shadow Bond',d:'Shadow thodi piche rehti hai'}];
const upCost=k=>15*(save.up[k]+1);
function renderShop(){const s=$('shop');s.innerHTML='<div class="box"><h1 style="font-size:30px">EXIT MIL GAYA</h1><div class="sub">Level '+depth+' complete · Coins: '+save.coins+' · Score: '+score()+'</div>'+
 UPS.map((u,i)=>'<div class="up" data-i="'+i+'"><span>['+(i+1)+'] '+u.n+' (Lv '+save.up[u.k]+'/5) — '+u.d+'</span><b>'+(save.up[u.k]>=5?'MAX':upCost(u.k)+' coins')+'</b></div>').join('')+
 '<button class="btn" id="bNext">AAGE BADHO (Enter)</button></div>';
 s.querySelectorAll('.up').forEach(e=>e.addEventListener('click',()=>buy(+e.dataset.i)));$('bNext').addEventListener('click',leaveShop);}
function buy(i){if(state!=='shop')return;const u=UPS[i];if(!u)return;if(save.up[u.k]>=5||save.coins<upCost(u.k))return;save.coins-=upCost(u.k);save.up[u.k]++;persist();renderShop();tone(600,.15,'triangle',.08,900);}
function leaveShop(){if(state!=='shop')return;$('shop').classList.add('hidden');depth++;newLevel();state='play';}
function startRun(){depth=1;runCoins=0;runDist=0;save.runs++;newLevel();state='play';}
function die(by){if(state!=='play')return;state='dead';save.deaths++;save.killers[by]=(save.killers[by]||0)+1;save.diff=clamp(save.diff-0.07,0.75,1.35);const sc=score();if(sc>save.best)save.best=sc;if(depth>save.bestDepth)save.bestDepth=depth;persist();setHint('');
 tone(80,1,'sawtooth',.16,25);$('fade').style.opacity=1;
 setTimeout(()=>{showBig('You came back again.',2400);},650);
 setTimeout(()=>{runCoins=0;runDist=0;depth=1;save.runs++;newLevel();$('fade').style.opacity=0;state='play';
  const opts=['Tumhari shadow ab alag jagah par hai.','Ek purana symbol badal gaya hai.',pick(STORY.unknown)];if(save.killers[by])opts.push((by==='shadow'?'Shadow':STORY.monsters[by].name)+' ab tumhe pehchanta hai.');
  setTimeout(()=>showMsg(pick(opts),5000),4300);},2300);}

/* ---------- JOURNAL ---------- */
function toggleJournal(){const j=$('journal');if(!j.classList.contains('hidden')){j.classList.add('hidden');if(state==='journal')state='play';return;}
 if(state!=='play')return;state='journal';
 const logs=save.log.slice().reverse().map(l=>'<div class="it"><b>'+l.k+'</b>\n'+l.t+'</div>').join('')||'<div class="it">Abhi koi clue nahi mila.</div>';
 const best=save.bestiary.map(t=>'<div class="it"><b>'+STORY.monsters[t].name+'</b>\n'+STORY.monsters[t].desc+(save.killers[t]?'\n(Ye tumhe pehchanta hai.)':'')+'</div>').join('')||'<div class="it">Koi monster abhi tak nahi dekha.</div>';
 j.innerHTML='<div class="jbox"><h2>JOURNAL</h2><div class="it">Runs: '+save.runs+' · Deaths: '+save.deaths+' · Best score: '+save.best+' · Best depth: '+save.bestDepth+' · Coins: '+save.coins+'</div><h2>Clues</h2>'+logs+'<h2>Monsters</h2>'+best+'<div style="text-align:center"><button class="btn" id="bCl">WAPAS (J)</button></div></div>';
 j.classList.remove('hidden');$('bCl').addEventListener('click',toggleJournal);}

/* ---------- TUTORIAL ---------- */
function updTut(dt){if(!TUT)return;TUT.t+=dt;
 switch(TUT.step){
  case 0:setHint('Movement: WASD / Arrow keys / joystick se chalo');if(P.dist>4){TUT.step=1;TUT.t=0;}break;
  case 1:setHint('Glowing coins collect karo — arrow ko follow karo');if(L.coinsGot>=1){TUT.step=2;TUT.t=0;SH.mode='stop';SH.mt=0;SH.noLure=true;setHint('');showMsg('Achaanak tumhari shadow ruk gayi...',3000);}break;
  case 2:break;
  case 3:if(TUT.t>6.5&&!hintRing&&hides.length){setHint('Hiding: highlighted spot ke paas jao aur E dabao (ya HIDE)');const h=hides.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];hintRing=new THREE.Mesh(new THREE.RingGeometry(1.6,2.1,24),new THREE.MeshBasicMaterial({color:0x7dffb0,side:THREE.DoubleSide,transparent:true,opacity:.9}));hintRing.rotation.x=-Math.PI/2;hintRing.position.set(h.x,.08,h.z);world.add(hintRing);}
   if(hintRing)hintRing.scale.setScalar(1+0.15*Math.sin(L.t*6));
   if(tutHidden||TUT.t>40){setHint('');if(hintRing){world.remove(hintRing);hintRing=null;}TUT.step=4;TUT.t=0;}break;
  case 4:setHint('Escape: cyan EXIT marker tak pahucho. Raaste mein traps aur monsters se khud bacho.');if(TUT.t>12){setHint('');TUT.step=5;}break;
 }}

/* ---------- HUD / MAP ---------- */
function drawMini(){const c=$('mini'),x=c.getContext('2d'),n=L.n,sz=c.width/n,mm=L.ev.missingmap;x.clearRect(0,0,c.width,c.height);x.fillStyle='rgba(0,0,0,.65)';x.fillRect(0,0,c.width,c.height);
 const fx=i=>mm?(n-1-i):i;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(!L.explored[i+j*n])continue;x.fillStyle=L.g[j][i]?'#2a2a33':'#80808f';x.fillRect(fx(i)*sz,j*sz,sz+.6,sz+.6);}
 x.fillStyle='#38e8ff';x.fillRect(fx(L.exit.i)*sz,L.exit.j*sz,sz,sz);
 x.fillStyle='#fff';x.beginPath();x.arc((fx(P.x/S)+.5)*sz,(P.z/S+.5)*sz,Math.max(2,sz*.45),0,7);x.fill();
 if(mm){x.fillStyle='#f66';x.font='10px monospace';x.fillText('MAP ?',4,12);}}
function drawArrows(){const c=$('arrows'),x=c.getContext('2d'),W=c.width,H=c.height;x.clearRect(0,0,W,H);
 const near=(arr)=>{let b=null,bd=1e9;for(const o of arr){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<bd){bd=d;b=o;}}return b;};
 const T=[{x:L.exit.i*S,z:L.exit.j*S,col:'#38e8ff',lab:'EXIT',always:true}];
 const nc=near(coins);if(nc)T.push({x:nc.x,z:nc.z,col:'#ffd23a',lab:'COIN'});
 T.push({x:SH.x,z:SH.z,col:'#ff3355',lab:'SHADOW'});
 const nh=near(hides);if(nh&&!P.hidden&&Math.hypot(nh.x-P.x,nh.z-P.z)<32)T.push({x:nh.x,z:nh.z,col:'#7dffb0',lab:'SAFE'});
 for(const t of T){const v=new THREE.Vector3(t.x,1,t.z).project(camera);const behind=v.z>1;let sx=(v.x*.5+.5)*W,sy=(-v.y*.5+.5)*H;
  if(!behind&&sx>44&&sx<W-44&&sy>44&&sy<H-44){if(t.always){x.strokeStyle=t.col;x.lineWidth=2;x.beginPath();x.arc(sx,sy-40,14,0,7);x.stroke();x.fillStyle=t.col;x.font='12px sans-serif';x.textAlign='center';x.fillText(t.lab,sx,sy-62);}continue;}
  let dx=sx-W/2,dy=sy-H/2;if(behind){dx=-dx;dy=-dy;}const k=Math.min((W/2-38)/(Math.abs(dx)||1e-6),(H/2-38)/(Math.abs(dy)||1e-6));const ex=W/2+dx*k,ey=H/2+dy*k,a=Math.atan2(dy,dx);
  x.save();x.translate(ex,ey);x.rotate(a);x.fillStyle=t.col;x.globalAlpha=.9;x.beginPath();x.moveTo(14,0);x.lineTo(-8,-9);x.lineTo(-8,9);x.closePath();x.fill();x.restore();
  x.fillStyle=t.col;x.font='10px sans-serif';x.textAlign='center';x.fillText(t.lab,ex-Math.cos(a)*22,ey-Math.sin(a)*22+3);}}
function updHud(){$('hCoins').textContent='Coins: '+save.coins;$('hDepth').textContent='Depth: '+depth;$('hLoc').textContent=L.loc.name;$('hScore').textContent='Score: '+score();
 let nearHide=false;if(!P.hidden)for(const h of hides)if(Math.hypot(h.x-P.x,h.z-P.z)<2.8)nearHide=true;
 const p=$('prompt');if(P.hidden){p.textContent='E / move: bahar niklo';p.style.opacity=1;}else if(nearHide){p.textContent='E dabao: chhupo';p.style.opacity=1;}else p.style.opacity=0;
 let mn=99;for(const m of monsters)if(m.chasing||m.awake)mn=Math.min(mn,dist(m,P));if(SH.mode==='hunt')mn=Math.min(mn,dist(SH,P)*0.7);
 const rv=mn<12?clamp(1-mn/12,0,1)*(0.6+0.4*Math.sin(L.t*8)):0;$('redv').style.opacity=(L.ev.redlight&&L.redOn)?0.6:rv*(L.ev.emptychase?1.2:0.8);
 if(mn<12&&(L.t*1000|0)%Math.max(350,mn*80|0)<60)tone(55,.12,'sine',.07);}

/* ---------- CAMERA (haveli.js / main.js jaisa third-person follow camera) ----------
   1) player ke peeche + upar, uske heading ke hisaab se (main.js hallCam)
   2) wall clip: deewar beech me aaye to camera player ki taraf khinch kar upar uthta he (hallClip)
   3) right-shoulder offset + chalne par halka bob/sway
   4) camera aur player ke beech ki deewar chhup jaati he (0.25s hold, haveli camOcc jaisa)
   5) kamre me FOV 62, corridor me 56 (smooth) */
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
/* ---------- MAIN ---------- */
let hudT=0,shakeT=0;
function update(dt){
 L.t+=dt;L.unease=0;
 updPlayer(dt);
 P.sampT+=dt;while(P.sampT>=TR){P.sampT-=TR;trail.push({x:P.x,z:P.z});}
 updTut(dt);updShadow(dt);
 if(state!=='play')return;
 for(const m of monsters){updMon(m,dt);if(state!=='play')return;}
 pickups(dt);if(state!=='play')return;
 updEvents(dt);
 if(hintRing)hintRing.scale.setScalar(1+0.15*Math.sin(L.t*6));
 hudT+=dt;if(hudT>0.1){hudT=0;updHud();}
}
function render(){
 const nowR=performance.now(),dtR=Math.min(0.05,(nowR-CAMR.t)/1000);CAMR.t=nowR;
 if(L){hollowCam(dtR);
  plight.position.set(P.x,5,P.z);drawArrows();drawMini();}
 renderer.render(scene,camera);}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(0.05,(now-last)/1000);last=now;if(L&&state==='play')update(dt);render();}
requestAnimationFrame(loop);
})();
