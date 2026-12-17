
"use strict";
/* =====================================================================
   ШКОЛЬНАЯ ДРАКА 3D (от первого лица)

   ТЕЛЕФОН:  левый палец — джойстик (бегать), правый палец по экрану — крутить головой,
             кнопки: УДАР · ВЗЯТЬ · БРОСОК
   КОМПЬЮТЕР: WASD — бегать, мышь — смотреть (клик по игре включает мышь),
              ЛКМ / F / пробел — ударить, E — взять / положить, ПКМ / Q — метнуть,
              стрелки — крутить головой, если мышь не захватилась

   КАК ДОБАВИТЬ НОВЫЙ ПРЕДМЕТ: допиши запись в ITEM_TYPES (ниже) и, если хочешь,
   добавь его в SPAWN_TABLE. Всё остальное работает само.
   ===================================================================== */

const glc=document.getElementById('gl'), hud=document.getElementById('hud'), ctx=hud.getContext('2d');
let VW=800, VH=600, renderer=null, scene=null, camera=null, HAS3D=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
function angDiff(a,b){ let d=(a-b)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d; }

function resize(){
  VW=window.innerWidth; VH=window.innerHeight;
  const d=Math.min(window.devicePixelRatio||1,(typeof touchMode!=='undefined'&&touchMode)?1.25:1.75);
  hud.width=VW*d; hud.height=VH*d; ctx.setTransform(d,0,0,d,0,0);
  if(renderer){ renderer.setPixelRatio(d); renderer.setSize(VW,VH,false); }
  if(camera){ camera.aspect=VW/VH; camera.updateProjectionMatrix(); }
}
try{
  if(typeof THREE!=='undefined'){
    renderer=new THREE.WebGLRenderer({canvas:glc,antialias:!((window.matchMedia&&window.matchMedia('(pointer:coarse)').matches)),powerPreference:'high-performance'});
    scene=new THREE.Scene();
    scene.background=new THREE.Color(0x8fa0b5);
    scene.fog=new THREE.Fog(0x8fa0b5,350,1500);
    camera=new THREE.PerspectiveCamera(74,1,2,3000);
    camera.rotation.order='YXZ';
    scene.add(camera);
    scene.add(new THREE.HemisphereLight(0xffffff,0x8a8a99,.95));
    const dl=new THREE.DirectionalLight(0xffffff,.4); dl.position.set(300,500,200); scene.add(dl);
    HAS3D=true;
  }
}catch(e){ HAS3D=false; }
window.addEventListener('resize',resize);
function resizeLater(){ resize(); setTimeout(resize,120); setTimeout(resize,500); }
window.addEventListener('orientationchange',resizeLater);
document.addEventListener('fullscreenchange',()=>{ resizeLater(); requestLandscape(); });
document.addEventListener('webkitfullscreenchange',()=>{ resizeLater(); requestLandscape(); });
if(window.visualViewport) window.visualViewport.addEventListener('resize',resize);
resize();

/* ---------- помощники для 3D ---------- */
const MATS={}, GEOS={};
function mat(c){ const k=String(c); return MATS[k]||(MATS[k]=new THREE.MeshLambertMaterial({color:c})); }
function box(w,h,d,c,x,y,z){
  const k=w+'_'+h+'_'+d;
  const g=GEOS[k]||(GEOS[k]=new THREE.BoxGeometry(w,h,d));
  const m=new THREE.Mesh(g,mat(c));
  m.position.set(x||0,y||0,z||0);
  m.userData.orig=m.material;
  return m;
}
function cyl(r,h,c,x,y,z){
  const k='c'+r+'_'+h; const g=GEOS[k]||(GEOS[k]=new THREE.CylinderGeometry(r,r,h,14));
  const m=new THREE.Mesh(g,mat(c)); m.position.set(x||0,y||0,z||0); m.userData.orig=m.material; return m;
}
function glow(c){ const k='g'+c; return MATS[k]||(MATS[k]=new THREE.MeshBasicMaterial({color:c})); }
function gbox(w,h,d,c,x,y,z){ const m=box(w,h,d,c,x,y,z); m.material=glow(c); m.userData.orig=m.material; return m; }
function legendWrap(g){ const m=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,90,8),new THREE.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:.35})); m.position.y=45; g.add(m); g.userData.pillar=m; return g; }
function ball(r,c,x,y,z){
  const k='b'+r; const g=GEOS[k]||(GEOS[k]=new THREE.SphereGeometry(r,14,10));
  const m=new THREE.Mesh(g,mat(c)); m.position.set(x||0,y||0,z||0); m.userData.orig=m.material; return m;
}

/* ---------------------------------------------------------------
   ПРЕДМЕТЫ  (добавляй свои сюда!)
   dmg / range / cd / knock — удар в руке;  throwDmg / throwSpeed — бросок
   dur — прочность;  speed — множитель скорости бега;  size — радиус в полёте
   vmScale — размер в руках от первого лица
   mesh() — собирает 3D-модель (низ предмета на высоте 0)
   --------------------------------------------------------------- */
const ITEM_TYPES = {
  chair: {
    name:'Стул', dmg:18, range:52, cd:.55, knock:260, throwDmg:26, throwSpeed:640, dur:6, speed:.9, size:14, vmScale:.42,
    mesh(){ const g=new THREE.Group();
      g.add(box(22,3,22,0x8a5a2b,0,15,0)); g.add(box(22,22,3,0x5e3a17,0,27,-10)); g.add(box(18,14,18,0x3b230d,0,7,0)); return g; }
  },
  desk: {
    name:'Парта', dmg:36, range:62, cd:.95, knock:420, throwDmg:42, throwSpeed:470, dur:4, speed:.6, size:22, vmScale:.28,
    mesh(){ const g=new THREE.Group();
      g.add(box(50,4,34,0xd2b277,0,30,0)); g.add(box(3,28,30,0x7a5a2a,-21,14,0)); g.add(box(3,28,30,0x7a5a2a,21,14,0)); g.add(box(42,12,3,0xb8955a,0,22,-14)); return g; }
  },
  book: {
    name:'Учебник', dmg:9, range:40, cd:.3, knock:130, throwDmg:15, throwSpeed:760, dur:8, speed:1, size:9, vmScale:.8,
    mesh(){ const g=new THREE.Group();
      g.add(box(16,4,20,0x2f6fb5,0,2,0)); g.add(box(14,3,19,0xf3ecd6,1,2.2,0)); return g; }
  },
  pistol: {
    name:'Пистолет', dmg:5, range:40, cd:.34, knock:60, throwDmg:10, throwSpeed:700, dur:30, speed:1, size:8, vmScale:.9, botIgnore:true,
    gun:{dmg:22,spread:.025,range:900,knock:260,col:0xffe066},        // dur = патроны
    mesh(){ const g=new THREE.Group(); g.add(box(4,6,16,0x2a2d33,0,11,0)); g.add(box(4,9,5,0x3a2d22,0,5,5)); g.add(box(3,3,6,0x15171a,0,12.5,-9)); return g; }
  },
  shotgun: {
    name:'Дробовик', dmg:5, range:40, cd:.85, knock:60, throwDmg:12, throwSpeed:650, dur:14, speed:.92, size:9, vmScale:.6, botIgnore:true,
    gun:{pellets:6,dmg:13,spread:.11,range:520,knock:300,col:0xffd34d},
    mesh(){ const g=new THREE.Group(); g.add(box(3,3,34,0x3a3d44,0,10,-4)); g.add(box(4,6,16,0x7a4a1f,0,9,17)); g.add(box(5,5,10,0x2a2d33,0,9.5,2)); return g; }
  },
  medkit: {
    name:'Аптечка', heal:45, dmg:0, range:0, cd:1, knock:0, throwDmg:0, throwSpeed:0, dur:1, speed:1, size:8, vmScale:1, botIgnore:true,
    mesh(){ const g=new THREE.Group(); g.add(box(18,9,13,0xf2f2f2,0,4.5,0)); g.add(box(10,3,3,0xd32f2f,0,9.2,0)); g.add(box(3,3,10,0xd32f2f,0,9.2,0)); return g; }
  },
  // ---- ЛЕГЕНДАРНОЕ оружие: выпадает из боссов по очереди (LEGEND_ORDER) ----
  rocket: {
    name:'Ракетомёт', legend:true, dmg:5, range:40, cd:1.1, knock:60, throwDmg:15, throwSpeed:600, dur:8, speed:.9, size:10, vmScale:.5, botIgnore:true,
    gun:{dmg:0,spread:0,range:1000,knock:0,col:0xff8a1f,th:3,explode:{radius:150,dmg:85,knock:900}},
    mesh(){ const g=new THREE.Group(); g.add(box(8,8,42,0x4a5a3a,0,12,0)); g.add(box(10,10,8,0x222222,0,12,-22)); g.add(box(4,8,5,0x333333,0,5,4)); return legendWrap(g); }
  },
  saber: {
    name:'Световой меч', legend:true, dmg:55, range:85, cd:.3, knock:350, throwDmg:45, throwSpeed:650, dur:45, speed:1.05, size:10, vmScale:.7, botIgnore:true,
    mesh(){ const g=new THREE.Group(); g.add(box(3,3,16,0x333333,0,6,6)); g.add(gbox(2.6,2.6,50,0x66f3ff,0,6,-27)); return legendWrap(g); }
  },
  minigun: {
    name:'Миниган', legend:true, dmg:5, range:40, cd:.07, knock:60, throwDmg:15, throwSpeed:560, dur:150, speed:.75, size:11, vmScale:.5, botIgnore:true,
    gun:{dmg:9,spread:.07,range:800,knock:90,col:0xffd34d},
    mesh(){ const g=new THREE.Group(); g.add(box(8,8,20,0x2b2f3a,0,11,6)); for(const x of [-2.5,0,2.5]) g.add(box(1.8,1.8,24,0x888c96,x,11,-14)); g.add(box(4,8,5,0x222222,0,5,8)); return legendWrap(g); }
  },
  railgun: {
    name:'Рельсотрон', legend:true, dmg:5, range:40, cd:1.2, knock:60, throwDmg:15, throwSpeed:600, dur:12, speed:.9, size:10, vmScale:.5, botIgnore:true,
    gun:{dmg:95,spread:0,range:1600,knock:500,pierce:true,col:0x66f3ff,th:3},
    mesh(){ const g=new THREE.Group(); g.add(box(6,6,40,0x2b2f3a,0,11,0)); g.add(gbox(2,2,34,0x66f3ff,0,14.5,-2)); g.add(box(4,8,6,0x333333,0,5,10)); return legendWrap(g); }
  },
  bat: {
    name:'Бита', dmg:24, range:64, cd:.42, knock:320, throwDmg:20, throwSpeed:700, dur:8, speed:1, size:10, vmScale:.8, heldRot:[0,0,Math.PI/2],
    mesh(){ const g=new THREE.Group(); g.add(box(44,4,4,0xc99a5b,0,3,0)); g.add(box(14,3,3,0x7a5a2a,-19,3,0)); g.add(box(4,6,6,0xc99a5b,22,3.5,0)); return g; }
  },
  extinguisher: {
    name:'Огнетушитель', dmg:30, range:52, cd:.7, knock:360, throwDmg:36, throwSpeed:560, dur:5, speed:.85, size:11, vmScale:.7,
    mesh(){ const g=new THREE.Group(); g.add(cyl(7,30,0xd6362b,0,15,0)); g.add(cyl(3,6,0x222222,0,33,0)); g.add(box(10,3,3,0x222222,3,36,0)); return g; }
  },
  bomb: {
    name:'Бомба', dmg:6, range:38, cd:.6, knock:100, throwDmg:10, throwSpeed:520, dur:3, speed:1, size:11, vmScale:.9,
    explode:{radius:140,dmg:70,knock:700},   // взрывается при падении или попадании — кидай!
    mesh(){ const g=new THREE.Group(); g.add(ball(9,0x222222,0,9,0)); g.add(box(2,6,2,0xffa31a,0,19,0)); g.add(box(4,2,4,0xcc3333,0,16,0)); return g; }
  },
  // Пример нового предмета (раскомментируй):
  // bag: { name:'Рюкзак', dmg:14, range:46, cd:.45, knock:200, throwDmg:18, throwSpeed:600, dur:7, speed:.95, size:12, vmScale:.7,
  //        mesh(){ const g=new THREE.Group(); g.add(box(18,24,10,0xc0392b,0,12,0)); return g; } },
};
const SPAWN_TABLE = { chair:5, desk:2, book:3, bat:2, extinguisher:2, bomb:1, pistol:1, shotgun:1, medkit:2 };
const FIST = { name:'Кулаки', dmg:8, range:38, cd:.32, knock:120 };

/* ---------------------------------------------------------------
   КАРТА ШКОЛЫ (вид сверху в координатах x,y; в 3D y превращается в z)
   --------------------------------------------------------------- */
const W=2000, H=1200, CELL=40, COLS=W/CELL, ROWS=H/CELL, WALL_H=100;
const walls=[]; const wall=(x,y,w,h)=>walls.push({x,y,w,h});
wall(-40,-40,W+80,40); wall(-40,H,W+80,40); wall(-40,0,40,H); wall(W,0,40,H);
const NROOMS=5, RW=W/NROOMS; const doors=[];
for(let i=0;i<NROOMS;i++){
  const x0=i*RW, dl=x0+RW/2-60, dr=x0+RW/2+60;
  wall(x0,450,dl-x0,20); wall(dr,450,x0+RW-dr,20);
  wall(x0,730,dl-x0,20); wall(dr,730,x0+RW-dr,20);
  if(i>0){ wall(x0-10,0,20,450); wall(x0-10,750,20,H-750); }
  doors.push({x:x0+RW/2,y:460,row:0,i}, {x:x0+RW/2,y:740,row:1,i});
}
for(const px of [380,780,1180,1580]) wall(px,580,40,40);
const AUTHOR_NAME='kirill-glitch-hz';
const ROOM_NAMES=[['Математика','Русский язык','Физика','История','Химия'],['Биология','Музыка','Труд','Литература','Информатика']];

const PAD=12, blocked=new Uint8Array(COLS*ROWS);
for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
  const x=c*CELL, y=r*CELL;
  for(const w of walls){ if(x+CELL>w.x-PAD&&x<w.x+w.w+PAD&&y+CELL>w.y-PAD&&y<w.y+w.h+PAD){ blocked[c+r*COLS]=1; break; } }
}
function isBlocked(x,y){ const c=Math.floor(x/CELL), r=Math.floor(y/CELL); if(c<0||r<0||c>=COLS||r>=ROWS) return true; return blocked[c+r*COLS]===1; }
function los(ax,ay,bx,by){ const d=Math.hypot(bx-ax,by-ay), n=Math.ceil(d/16); for(let i=1;i<n;i++){ const t=i/n; if(isBlocked(ax+(bx-ax)*t,ay+(by-ay)*t)) return false; } return true; }
function resolveWalls(e){
  for(const w of walls){
    const cx=clamp(e.x,w.x,w.x+w.w), cy=clamp(e.y,w.y,w.y+w.h), dx=e.x-cx, dy=e.y-cy, d2=dx*dx+dy*dy;
    if(d2<e.r*e.r){ if(d2>1e-4){ const d=Math.sqrt(d2), p=e.r-d; e.x+=dx/d*p; e.y+=dy/d*p; } else e.y-=e.r; }
  }
}
const flow=new Int16Array(COLS*ROWS);
const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function diagOk(c,r,dc,dr){ return !(dc&&dr&&(blocked[(c+dc)+r*COLS]||blocked[c+(r+dr)*COLS])); }
function buildFlow(tx,ty){
  flow.fill(-1);
  const sc=clamp(Math.floor(tx/CELL),0,COLS-1), sr=clamp(Math.floor(ty/CELL),0,ROWS-1);
  const q=[sc+sr*COLS]; flow[q[0]]=0;
  for(let h=0;h<q.length;h++){
    const i=q[h], c=i%COLS, r=(i/COLS)|0;
    for(const [dc,dr] of DIRS){
      const nc=c+dc, nr=r+dr; if(nc<0||nr<0||nc>=COLS||nr>=ROWS) continue;
      const ni=nc+nr*COLS; if(flow[ni]>=0||blocked[ni]||!diagOk(c,r,dc,dr)) continue;
      flow[ni]=flow[i]+1; q.push(ni);
    }
  }
}
function flowTarget(x,y){
  const c=clamp(Math.floor(x/CELL),0,COLS-1), r=clamp(Math.floor(y/CELL),0,ROWS-1);
  let best=flow[c+r*COLS], bx=null, by=null; if(best<0) return null;
  for(const [dc,dr] of DIRS){
    const nc=c+dc, nr=r+dr; if(nc<0||nr<0||nc>=COLS||nr>=ROWS) continue;
    const v=flow[nc+nr*COLS]; if(v<0||!diagOk(c,r,dc,dr)) continue;
    if(v<best){ best=v; bx=nc*CELL+CELL/2; by=nr*CELL+CELL/2; }
  }
  return bx===null?null:{x:bx,y:by};
}

/* ---------- построить 3D-школу ---------- */
let dyn=null, vm=null, vmPivot=null, fistL=null, fistR=null, ring=null, kickLeg=null;
const FLASH = HAS3D ? new THREE.MeshBasicMaterial({color:0xffffff}) : null;
function mkTex(fn,rx,ry){
  const c=document.createElement('canvas'); c.width=c.height=64; fn(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rx,ry); return t;
}
function buildSchool(){
  dyn=new THREE.Group(); scene.add(dyn);
  const addPlane=(x,z,w,h,tex)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:tex}));
    m.rotation.x=-Math.PI/2; m.position.set(x,0,z); scene.add(m);
  };
  addPlane(W/2,600,W,260,mkTex(g=>{g.fillStyle='#c9ced4';g.fillRect(0,0,64,64);g.fillStyle='#b4bac2';g.fillRect(0,0,32,32);g.fillRect(32,32,32,32);},W/64,260/64));
  for(let row=0;row<2;row++) for(let i=0;i<NROOMS;i++){
    addPlane(i*RW+RW/2,row===0?225:975,RW,450,mkTex(g=>{g.fillStyle='#c9a46c';g.fillRect(0,0,64,64);g.fillStyle='#a88553';for(let k=0;k<64;k+=16)g.fillRect(0,k,64,2);g.fillRect(20,0,2,16);g.fillRect(44,32,2,16);},RW/64,450/64));
  }
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({color:0xdfe3e8}));
  ceil.rotation.x=Math.PI/2; ceil.position.set(W/2,WALL_H,H/2); scene.add(ceil);
  for(const w of walls){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w.w,WALL_H,w.h),mat(0x9aa3b4));
    m.position.set(w.x+w.w/2,WALL_H/2,w.y+w.h/2); scene.add(m);
  }
  // плинтус-полоса и таблички над дверями
  for(const d of doors){
    const l=new THREE.Mesh(new THREE.BoxGeometry(120,26,20),mat(0x7d879a)); l.position.set(d.x,WALL_H-13,d.y); scene.add(l);
    const c=document.createElement('canvas'); c.width=256; c.height=64; const g=c.getContext('2d');
    g.fillStyle='#2f6f4f'; g.fillRect(0,0,256,64); g.strokeStyle='#e8e2c4'; g.lineWidth=4; g.strokeRect(2,2,252,60);
    g.fillStyle='#fff'; g.font='bold 30px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(ROOM_NAMES[d.row][d.i],128,34);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)})); sp.scale.set(100,25,1); sp.position.set(d.x,WALL_H-14,d.y+(d.row===0?-12:12)); scene.add(sp);
  }
  // вид от первого лица: руки / предмет
  vm=new THREE.Group(); camera.add(vm);
  vmPivot=new THREE.Group(); vmPivot.position.set(18,-16,-16); vm.add(vmPivot);
  const skin=0xf1c9a0;
  fistL=box(3.4,3.4,6,skin,-9,-11,-22); fistR=box(3.4,3.4,6,skin,9,-11,-22); camera.add(fistL); camera.add(fistR);
  kickLeg=new THREE.Group(); kickLeg.add(box(9,9,34,0x3b4a7a,0,0,-17)); kickLeg.add(box(10,7,14,0xeeeeee,0,-1,-38)); kickLeg.visible=false; camera.add(kickLeg);
  ring=new THREE.Mesh(new THREE.TorusGeometry(20,1.8,6,28),new THREE.MeshBasicMaterial({color:0xffd34d}));
  ring.rotation.x=Math.PI/2; ring.visible=false; scene.add(ring);
}
function makeBotModel(col,boss){
  const g=new THREE.Group(), skin=0xf1c9a0;
  g.add(box(18,24,10,col,0,30,0)); g.add(box(12,12,12,skin,0,48,0));
  g.add(box(3,3,1,0x222222,-3,49,-6.3)); g.add(box(3,3,1,0x222222,3,49,-6.3));
  const mkLeg=x=>{ const p=new THREE.Group(); p.position.set(x,18,0); p.add(box(6,18,6,0x2b2f3a,0,-9,0)); g.add(p); return p; };
  const legL=mkLeg(-4), legR=mkLeg(4);
  const armL=new THREE.Group(); armL.position.set(-12,40,0); armL.add(box(5,16,5,col,0,-8,0)); g.add(armL);
  const hand=new THREE.Group(); hand.position.set(12,40,0); hand.add(box(5,5,14,col,0,0,-7)); hand.add(box(6,6,6,skin,0,0,-15)); g.add(hand);
  if(boss) g.add(box(14,4,14,0xffd34d,0,56,0));
  g.scale.setScalar(boss?2:1.15);
  const bar=new THREE.Group(); if(boss) bar.scale.setScalar(1.8);
  const bg=new THREE.Mesh(new THREE.BoxGeometry(26,4,1),new THREE.MeshBasicMaterial({color:0x000000}));
  const fgGeo=new THREE.BoxGeometry(24,2.6,1); fgGeo.translate(12,0,0);
  const fg=new THREE.Mesh(fgGeo,new THREE.MeshBasicMaterial({color:0xe2574c})); fg.position.set(-12,0,.8);
  bar.add(bg); bar.add(fg);
  return {g,legL,legR,armL,hand,bar,fg,phase:0,flash:false,barY:boss?134:74};
}

/* ---------------------------------------------------------------
   СОСТОЯНИЕ
   --------------------------------------------------------------- */
let state='menu', player=null, bots=[], items=[], parts=[];
let wave=0, score=0, waveTimer=0, banner=0, spawnT=0, flowT=0, shake=0, time=0;
let pitch=0, bobT=0, hitMark=0, hurtFlash=0, lastOver=0, punchSide=0;
let shockCd=0, laserCd=0, upNotice=null; const fx=[];
let kickCd=0, kickT=0, runBossKills=0; const KICK_CD=2.5;
const LEGEND_ORDER=['rocket','saber','minigun','railgun'];   // что выпадает из 1-го, 2-го... босса
const SHOCK_CD=20, LASER_CD=8, LASER_DMG=60;
const BOSS_DEF={name:'Босс',dmg:26,range:80,cd:.9,knock:380};
/* ПРОКАЧКА: за каждого убитого босса открывается следующая способность из списка.
   Хочешь свою — добавь сюда и обработай в коде (hasUp('id')). Прогресс сохраняется в браузере. */
const UPGRADES=[
  {id:'laser',name:'ЛАЗЕР',desc:'Новая кнопка ЛАЗЕР: луч прошивает всех впереди'},
  {id:'power',name:'СИЛА',desc:'Весь твой урон +40%'},
  {id:'hp',name:'ЗДОРОВЬЕ',desc:'Максимум здоровья +50'},
  {id:'quake',name:'БЫСТРАЯ ВОЛНА',desc:'Волна отталкивания восстанавливается за 12 сек'}
];
let ups=[]; try{ ups=JSON.parse(localStorage.getItem('sb_ups')||'[]'); if(!Array.isArray(ups)) ups=[]; }catch(e){ ups=[]; }
function hasUp(id){ return ups.indexOf(id)>=0; }
function saveUps(){ try{ localStorage.setItem('sb_ups',JSON.stringify(ups)); }catch(e){} }
function shockMax(){ return hasUp('quake')?12:SHOCK_CD; }
const meshItems=[];

function mkFighter(x,y,isBot,col){
  return {x,y,r:16,hp:100,maxhp:100,vx:0,vy:0,ang:0,item:null,cd:0,swingT:0,hurt:0,stun:0,isBot,col,speed:215,
          ai:{react:0,strafe:1,strafeT:0,pickCd:0},m:null,px:x,py:y};
}
function mkItem(type,x,y){ return {type,x,y,ang:rand(0,TAU),dur:ITEM_TYPES[type].dur,state:'floor',vx:0,vy:0,life:0,owner:null,holder:null,mesh:null,dead:false}; }
function randomFreeSpot(from,minD){
  for(let k=0;k<200;k++){
    const x=rand(60,W-60), y=rand(60,H-60);
    if(isBlocked(x,y)) continue;
    if(from&&Math.hypot(x-from.x,y-from.y)<minD) continue;
    return {x,y};
  }
  return {x:W/2,y:H/2};
}
function pickType(){ let sum=0; for(const k in SPAWN_TABLE) sum+=SPAWN_TABLE[k]; let r=Math.random()*sum; for(const k in SPAWN_TABLE){ r-=SPAWN_TABLE[k]; if(r<=0) return k; } return 'chair'; }
function populateSchool(){
  items=[];
  for(let row=0;row<2;row++) for(let i=0;i<NROOMS;i++){
    const x0=i*RW, ys=row===0?[140,270]:[850,980];
    for(const y of ys) for(const dx of [80,190,300]){
      if(Math.random()<.85) items.push(mkItem('desk',x0+dx+rand(-6,6),y+rand(-6,6)));
      if(Math.random()<.7) items.push(mkItem('chair',x0+dx+rand(-10,10),y+40));
    }
  }
  for(let k=0;k<10;k++){ const p=randomFreeSpot(); items.push(mkItem('book',p.x,p.y)); }
  for(let k=0;k<5;k++){ const p=randomFreeSpot(); items.push(mkItem('bat',p.x,p.y)); }
  for(let k=0;k<4;k++){ const p=randomFreeSpot(); items.push(mkItem('extinguisher',p.x,p.y)); }
  for(let k=0;k<5;k++){ const p=randomFreeSpot(); items.push(mkItem('bomb',p.x,p.y)); }
  for(let k=0;k<5;k++){ const p=randomFreeSpot(); items.push(mkItem('pistol',p.x,p.y)); }
  for(let k=0;k<4;k++){ const p=randomFreeSpot(); items.push(mkItem('shotgun',p.x,p.y)); }
  for(let k=0;k<6;k++){ const p=randomFreeSpot(); items.push(mkItem('medkit',p.x,p.y)); }
}
function clearDynamic(){
  if(!HAS3D) return;
  for(const it of meshItems){ if(it.mesh&&it.mesh.parent) it.mesh.parent.remove(it.mesh); }
  meshItems.length=0;
  for(const b of bots) removeBotModel(b);
  for(const q of parts) if(q.m.parent) q.m.parent.remove(q.m);
  for(const q of fx) if(q.m.parent) q.m.parent.remove(q.m);
  fx.length=0;
}
function start(){
  clearDynamic();
  state='play'; wave=0; score=0; bots=[]; parts=[]; pitch=0;
  player=mkFighter(1000,520,false,'#3b82f6'); player.ang=0; player.maxhp=player.hp=100+(hasUp('hp')?50:0);
  shockCd=0; laserCd=0; kickCd=0; kickT=0; runBossKills=0; upNotice=null;
  { const pg=mkItem('pistol',0,0); pg.holder=player; player.item=pg; }   // стартовый пистолет
  populateSchool(); waveTimer=.5; spawnT=0; flowT=0; hitMark=0; hurtFlash=0;
}
function attachBotModel(b){ if(!HAS3D) return; b.m=makeBotModel(b.col,b.boss); dyn.add(b.m.g); dyn.add(b.m.bar); b.m.g.traverse(o=>{}); }
function removeBotModel(b){ if(b.m){ dyn.remove(b.m.g); dyn.remove(b.m.bar); b.m=null; } }
function spawnWave(){
  wave++; const isBoss=wave%3===0; banner=2.4;
  const n=isBoss?2:Math.min(2+wave,10);
  for(let i=0;i<n;i++){
    const p=randomFreeSpot(player,550);
    const b=mkFighter(p.x,p.y,true,['#e2574c','#e08a2e','#7cb342','#9c5bd6','#d6528f'][i%5]);
    b.maxhp=b.hp=Math.min(36+wave*4,100); b.speed=Math.min(135+wave*5,185); b.ai.react=rand(.2,.6);
    attachBotModel(b); bots.push(b);
  }
  if(isBoss){   // БОСС каждые 3 волны
    const p=randomFreeSpot(player,600);
    const b=mkFighter(p.x,p.y,true,'#7a1d1d'); b.boss=true; b.r=30; b.maxhp=b.hp=300+wave*30; b.speed=105; b.ai.react=.3; b.ai.slamT=5;
    attachBotModel(b); bots.push(b);
  }
  player.hp=Math.min(player.maxhp,player.hp+25);
}

/* ---------------------------------------------------------------
   БОЙ
   --------------------------------------------------------------- */
function addParts(x,y,n,col,sp){
  if(!HAS3D) return; sp=sp||200;
  for(let i=0;i<n&&parts.length<160;i++){
    const m=box(3,3,3,col,x,24+rand(-6,10),y); dyn.add(m);
    const a=rand(0,TAU), s=rand(40,sp)*.6;
    parts.push({m,vx:Math.cos(a)*s,vy:rand(60,220),vz:Math.sin(a)*s,life:rand(.5,1)});
  }
}
function defOf(f){ return f.item?ITEM_TYPES[f.item.type]:(f.boss?BOSS_DEF:FIST); }
function damage(o,d,ang,knock,src){
  if(o.hp<=0) return;
  if(src===player&&hasUp('power')) d*=1.4;
  if(o.boss) knock*=.3;
  o.hp-=d; o.hurt=.12;
  o.vx+=Math.cos(ang)*knock*2.2; o.vy+=Math.sin(ang)*knock*2.2;
  if(o.isBot&&!o.boss) o.stun=Math.max(o.stun,knock>300?.4:.18);
  addParts(o.x,o.y,6,'#e8d9a0',160);
  if(src===player) hitMark=.18;
  if(!o.isBot){ hurtFlash=.4; shake=.18; }
  if(o.hp<=0){
    o.hp=0;
    if(o.item) dropItem(o);
    addParts(o.x,o.y,18,o.col,260);
    if(o.isBot){ score+=o.boss?100:10; if(o.boss) bossKilled(o); } else { state='over'; lastOver=performance.now(); }
  }
}
function breakItem(f){
  const it=f.item; if(!it) return;
  addParts(f.x+Math.cos(f.ang)*30,f.y+Math.sin(f.ang)*30,12,'#a97a45',220);
  it.dead=true; it.holder=null; f.item=null;
}
function dropItem(f){
  const it=f.item; if(!it) return;
  it.state='floor'; it.holder=null; it.x=f.x+Math.cos(f.ang)*22; it.y=f.y+Math.sin(f.ang)*22; it.ang=rand(0,TAU);
  if(isBlocked(it.x,it.y)){ it.x=f.x; it.y=f.y; }
  items.push(it); f.item=null;
}
function nearestItem(f){
  let best=null, bd=f.r+36;
  for(const it of items){ if(it.state!=='floor') continue; const d=Math.hypot(it.x-f.x,it.y-f.y); if(d<bd){ bd=d; best=it; } }
  return best;
}
function interact(f){
  if(f.hp<=0) return;
  const best=nearestItem(f);
  if(best){
    const bd=ITEM_TYPES[best.type];
    if(bd.heal){ f.hp=Math.min(f.maxhp,f.hp+bd.heal); items.splice(items.indexOf(best),1); best.dead=true; addParts(f.x,f.y,10,'#5bd16f',160); return; }
    if(f.item) dropItem(f); items.splice(items.indexOf(best),1); f.item=best; best.holder=f;
  }
  else if(f.item) dropItem(f);
}
function attack(f){
  if(f.cd>0||f.hp<=0) return;
  const def=defOf(f);
  if(def.gun){ shoot(f,def); return; }
  f.cd=def.cd*(f.isBot?1.5:1); f.swingT=.22;
  if(f===player) punchSide^=1;
  const foes=f.isBot?[player]:bots; let hit=false;
  for(const o of foes){
    if(o.hp<=0) continue;
    const dx=o.x-f.x, dy=o.y-f.y, dist=Math.hypot(dx,dy);
    if(dist<def.range+o.r&&(Math.abs(angDiff(Math.atan2(dy,dx),f.ang))<.95||dist<o.r+16)){
      damage(o,def.dmg*(f.isBot?.65:1),Math.atan2(dy,dx),def.knock,f); hit=true;
    }
  }
  if(hit&&f.item){ f.item.dur--; if(f.item.dur<=0) breakItem(f); }
}
function throwItem(f,aim){
  const it=f.item; if(!it||f.hp<=0) return;
  const def=ITEM_TYPES[it.type], a=aim===undefined?f.ang:aim;
  f.item=null; it.state='fly'; it.owner=f; it.holder=null;
  it.x=f.x+Math.cos(a)*(f.r+6); it.y=f.y+Math.sin(a)*(f.r+6);
  it.vx=Math.cos(a)*def.throwSpeed; it.vy=Math.sin(a)*def.throwSpeed; it.life=.7; items.push(it);
}
// лёгкая помощь при броске: если враг почти по центру — летит точно в него
function aimAssist(p){
  let best=null, bd=.32;
  for(const b of bots){ if(b.hp<=0) continue; const d=Math.abs(angDiff(Math.atan2(b.y-p.y,b.x-p.x),p.ang)); if(d<bd&&Math.hypot(b.x-p.x,b.y-p.y)<420&&los(p.x,p.y,b.x,b.y)){ bd=d; best=b; } }
  return best?Math.atan2(best.y-p.y,best.x-p.x):p.ang;
}
function playerThrow(){ if(player&&state==='play') throwItem(player,aimAssist(player)); }
function playerInteract(){ if(player&&state==='play') interact(player); }

/* ---------------------------------------------------------------
   СПОСОБНОСТИ, ВЗРЫВЫ, ЭФФЕКТЫ
   --------------------------------------------------------------- */
function fxAdd(m,dur,kind,a){ dyn.add(m); fx.push({m,t:0,dur,kind,a}); }
function spawnRing(x,y,R,col){
  if(!HAS3D) return;
  const m=new THREE.Mesh(new THREE.TorusGeometry(1,.06,6,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9}));
  m.rotation.x=Math.PI/2; m.position.set(x,6,y); m.scale.set(10,10,10); fxAdd(m,.5,'ring',R);
}
function spawnBoom(x,y,R){
  if(!HAS3D) return;
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshBasicMaterial({color:0xffa31a,transparent:true,opacity:.8}));
  m.position.set(x,20,y); m.scale.set(10,10,10); fxAdd(m,.45,'boom',R);
}
const BEAM_GEO = HAS3D ? new THREE.BoxGeometry(1,1,1) : null;
function spawnBeam(x,y,a,len,col,th,dur){
  if(!HAS3D) return;
  col=col||0x66f3ff; th=th||4;
  const m=new THREE.Mesh(BEAM_GEO,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:1}));
  m.scale.set(len,th,th); m.position.set(x+Math.cos(a)*len/2,42,y+Math.sin(a)*len/2); m.rotation.y=-a; fxAdd(m,dur||.3,'beam',th);
}
function updateFx(dt){
  for(let i=fx.length-1;i>=0;i--){
    const q=fx[i]; q.t+=dt; const p=q.t/q.dur;
    if(p>=1){ if(q.m.parent) q.m.parent.remove(q.m); fx.splice(i,1); continue; }
    if(q.kind==='ring'){ const sc=10+(q.a-10)*p; q.m.scale.set(sc,sc,sc); q.m.material.opacity=.9*(1-p); }
    else if(q.kind==='boom'){ const sc=10+(q.a-10)*Math.min(1,p*2.2); q.m.scale.set(sc,sc,sc); q.m.material.opacity=.8*(1-p); }
    else { q.m.material.opacity=1-p; q.m.scale.y=q.m.scale.z=q.a*(1-p*.6); }
  }
}
function explode(x,y,src,def){
  const e=def.explode, foes=src&&src.isBot?[player]:bots;
  for(const o of foes){
    if(o.hp<=0) continue;
    const dx=o.x-x, dy=o.y-y, d=Math.hypot(dx,dy);
    if(d<e.radius+o.r) damage(o,e.dmg*(1-.5*d/(e.radius+o.r)),Math.atan2(dy,dx),e.knock,src);
  }
  spawnBoom(x,y,e.radius); addParts(x,y,26,'#ffae3a',360);
  if(player&&Math.hypot(player.x-x,player.y-y)<500) shake=Math.max(shake,.35);
}
// ВОЛНА: отталкивает всех вокруг (перезарядка 20 сек)
function doShockwave(){
  if(!player||state!=='play'||player.hp<=0||shockCd>0) return;
  shockCd=shockMax(); const R=190;
  spawnRing(player.x,player.y,R,0x66d9ff); shake=Math.max(shake,.15);
  for(const b of bots){
    if(b.hp<=0) continue;
    const dx=b.x-player.x, dy=b.y-player.y, d=Math.hypot(dx,dy);
    if(d<R+b.r){ damage(b,12,Math.atan2(dy,dx),1100,player); b.stun=b.boss?.3:1; }
  }
}
// ЛАЗЕР: открывается после первого босса
function doLaser(){
  if(!player||state!=='play'||player.hp<=0||!hasUp('laser')||laserCd>0) return;
  laserCd=LASER_CD;
  const a=player.ang, ca=Math.cos(a), sa=Math.sin(a);
  let len=0; while(len<800){ if(isBlocked(player.x+ca*(len+10),player.y+sa*(len+10))) break; len+=10; }
  for(const b of bots){
    if(b.hp<=0) continue;
    const dx=b.x-player.x, dy=b.y-player.y, t=dx*ca+dy*sa, d=Math.abs(-dx*sa+dy*ca);
    if(t>0&&t<len+b.r&&d<b.r+14) damage(b,LASER_DMG,a,500,player);
  }
  spawnBeam(player.x+ca*14,player.y+sa*14,a,len); shake=Math.max(shake,.1);
}
// ВЫСТРЕЛ из оружия (патроны = прочность предмета)
function shoot(f,def){
  const g=def.gun, foes=f.isBot?[player]:bots, mul=f.isBot?.65:1;
  f.cd=def.cd*(f.isBot?1.5:1); f.swingT=.15;
  for(let i=0;i<(g.pellets||1);i++){
    const a=f.ang+rand(-g.spread,g.spread), ca=Math.cos(a), sa=Math.sin(a);
    let len=0; while(len<(g.range||900)){ if(isBlocked(f.x+ca*(len+8),f.y+sa*(len+8))) break; len+=8; }
    const hits=[];
    for(const o of foes){
      if(o.hp<=0) continue;
      const dx=o.x-f.x, dy=o.y-f.y, t=dx*ca+dy*sa, d=Math.abs(-dx*sa+dy*ca);
      if(t>0&&t<len+o.r&&d<o.r+4) hits.push({o,t});
    }
    hits.sort((u,v)=>u.t-v.t);
    let end=len;
    if(g.pierce){ for(const h of hits) damage(h.o,g.dmg*mul,a,g.knock,f); }
    else if(hits.length){ end=Math.min(len,hits[0].t); if(g.dmg>0) damage(hits[0].o,g.dmg*mul,a,g.knock,f); }
    if(g.explode) explode(f.x+ca*end,f.y+sa*end,f,{explode:g.explode});
    spawnBeam(f.x+ca*14-sa*6,f.y+sa*14+ca*6,a,Math.max(20,end-14),g.col,g.th||1.6,.09);
  }
  if(f.item){ f.item.dur--; if(f.item.dur<=0) breakItem(f); }
}
// УДАР НОГОЙ: сильно отбрасывает (перезарядка 2.5 сек)
function doKick(){
  if(!player||state!=='play'||player.hp<=0||kickCd>0) return;
  kickCd=KICK_CD; kickT=.32;
  for(const b of bots){
    if(b.hp<=0) continue;
    const dx=b.x-player.x, dy=b.y-player.y, dist=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
    if(dist<80+b.r&&Math.abs(angDiff(a,player.ang))<.8){ damage(b,26,a,900,player); b.stun=b.boss?.2:.7; }
  }
}
function bossKilled(o){
  player.hp=player.maxhp;
  const type=LEGEND_ORDER[runBossKills%LEGEND_ORDER.length]; runBossKills++;
  let dx=o.x, dy=o.y; if(isBlocked(dx,dy)){ dx=player.x; dy=player.y; }
  items.push(mkItem(type,dx,dy));
  const drop='Выпало оружие: '+ITEM_TYPES[type].name+' — подбери!';
  const up=UPGRADES.find(u=>!hasUp(u.id));
  if(up){
    ups.push(up.id); saveUps();
    player.maxhp=100+(hasUp('hp')?50:0); if(up.id==='hp') player.hp=player.maxhp;
    upNotice={t:7,title:'НОВАЯ СПОСОБНОСТЬ: '+up.name,desc:up.desc,drop};
  } else upNotice={t:5,title:'БОСС ПОБЕЖДЁН',desc:'Здоровье восстановлено',drop};
}

/* ---------------------------------------------------------------
   УПРАВЛЕНИЕ
   --------------------------------------------------------------- */
const keys={}; const mouse={down:false};
let touchMode=!!(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches);
const stick={id:null,ox:0,oy:0,x:0,y:0,vx:0,vy:0};
const look={id:null,x:0,y:0}; const tbtn={};
const STICK_R=62; let lockFailed=false, dragLook=false;
function uScale(){ return clamp(Math.min(VW,VH)/380,.78,1.25); }
function btnLayout(){
  const u=uScale(), R=VW, B=VH;
  const L={
    hit:  {x:R-92*u, y:B-100*u,r:48*u,label:'УДАР',  col:'#e2574c'},
    pick: {x:R-192*u,y:B-72*u, r:34*u,label:'ВЗЯТЬ', col:'#3ec46d'},
    kick: {x:R-170*u,y:B-160*u,r:34*u,label:'НОГА',  col:'#d6a01e'},
    throw:{x:R-92*u, y:B-208*u,r:34*u,label:'БРОСОК',col:'#e08a2e'},
    wave: {x:R-262*u,y:B-130*u,r:32*u,label:'ВОЛНА', col:'#2f8fd6'}
  };
  if(hasUp('laser')) L.laser={x:R-285*u,y:B-58*u,r:32*u,label:'ЛАЗЕР',col:'#9b4de0'};
  return L;
}
function fsHit(x,y){ return Math.hypot(x-(VW-44),y-40)<=28; }
function toggleFS(){
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement){ const f=document.exitFullscreen||document.webkitExitFullscreen; if(f){ const r=f.call(document); if(r&&r.catch) r.catch(()=>{}); } }
    else { const el=document.documentElement, f=el.requestFullscreen||el.webkitRequestFullscreen; if(f){ const r=f.call(el); if(r&&r.then) r.then(()=>requestLandscape()).catch(()=>{}); else requestLandscape(); } }
  }catch(_){ }
}
function isPortrait(){ return touchMode&&VH>VW; }
function requestLandscape(){
  try{
    if(!screen.orientation||!screen.orientation.lock) return;
    const r=screen.orientation.lock('landscape-primary');
    if(r&&r.catch) r.catch(()=>{ try{ const q=screen.orientation.lock('landscape'); if(q&&q.catch) q.catch(()=>{}); }catch(_){ } });
  }catch(_){ }
}
function doLook(dyaw,dpitch){ if(!player||state!=='play') return; player.ang+=dyaw; pitch=clamp(pitch-dpitch,-.7,.7); }
function pressBtn(k){ if(k==='hit'&&player&&state==='play') attack(player); if(k==='pick') playerInteract(); if(k==='throw') playerThrow(); if(k==='wave') doShockwave(); if(k==='laser') doLaser(); if(k==='kick') doKick(); }
function enterFS(){
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement) return;
    const el=document.documentElement, f=el.requestFullscreen||el.webkitRequestFullscreen; if(!f) return;
    const r=f.call(el);
    if(r&&r.then) r.then(()=>requestLandscape()).catch(()=>{}); else requestLandscape();
  }catch(_){}
}
function tryLock(){ try{ const r=hud.requestPointerLock&&hud.requestPointerLock(); if(r&&r.catch) r.catch(()=>{lockFailed=true;}); }catch(_){ lockFailed=true; } }

window.addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(state==='menu'){ start(); enterFS(); return; }
  if(state==='over'){ if(e.code==='KeyR'||e.code==='Enter'||e.code==='Space') start(); return; }
  keys[e.code]=true;
  if(e.code==='KeyE') playerInteract();
  if(e.code==='KeyQ') playerThrow();
  if(e.code==='KeyR') doShockwave();
  if(e.code==='KeyT') doLaser();
  if(e.code==='KeyV') doKick();
});
window.addEventListener('keyup',e=>{ keys[e.code]=false; });
document.addEventListener('pointerlockerror',()=>{ lockFailed=true; });
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===hud) doLook(e.movementX*.0024,e.movementY*.0024);
  else if(dragLook) doLook(e.movementX*.004,e.movementY*.004);
});
hud.addEventListener('pointerdown',e=>{
  e.preventDefault();
  try{ hud.setPointerCapture(e.pointerId); }catch(_){}
  if(e.pointerType!=='mouse') touchMode=true;
  if(fsHit(e.clientX,e.clientY)){ toggleFS(); requestLandscape(); return; }
  if(state==='menu'){ start(); enterFS(); requestLandscape(); if(e.pointerType==='mouse') tryLock(); return; }
  if(state==='over'){ if(performance.now()-lastOver>600) start(); return; }
  if(e.pointerType==='mouse'){
    if(document.pointerLockElement!==hud && !lockFailed){ tryLock(); return; }
    if(lockFailed && e.button===0){ dragLook=true; return; }
    if(e.button===0) mouse.down=true;
    if(e.button===2) playerThrow();
    return;
  }
  const L=btnLayout();
  for(const k in L){ const b=L[k]; if(Math.hypot(e.clientX-b.x,e.clientY-b.y)<=b.r+12*uScale()){ tbtn[e.pointerId]=k; pressBtn(k); return; } }
  if(stick.id===null&&e.clientX<VW*.42){ stick.id=e.pointerId; stick.ox=stick.x=e.clientX; stick.oy=stick.y=e.clientY; stick.vx=stick.vy=0; }
  else if(look.id===null){ look.id=e.pointerId; look.x=e.clientX; look.y=e.clientY; }
});
hud.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){ touchMode=false; return; }
  if(e.pointerId===stick.id){
    const dx=e.clientX-stick.ox, dy=e.clientY-stick.oy, d=Math.hypot(dx,dy)||1, k=d>STICK_R?STICK_R/d:1;
    stick.x=stick.ox+dx*k; stick.y=stick.oy+dy*k; stick.vx=dx*k/STICK_R; stick.vy=dy*k/STICK_R;
  } else if(e.pointerId===look.id){
    doLook((e.clientX-look.x)*.0058,(e.clientY-look.y)*.0058); look.x=e.clientX; look.y=e.clientY;
  }
});
function endPtr(e){
  if(e.pointerType==='mouse'){ if(e.button===0){ mouse.down=false; dragLook=false; } return; }
  if(e.pointerId===stick.id){ stick.id=null; stick.vx=stick.vy=0; }
  if(e.pointerId===look.id) look.id=null;
  delete tbtn[e.pointerId];
}
hud.addEventListener('pointerup',endPtr); hud.addEventListener('pointercancel',endPtr);
hud.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; mouse.down=false; dragLook=false; stick.id=null; stick.vx=stick.vy=0; look.id=null; for(const k in tbtn) delete tbtn[k]; });

/* ---------------------------------------------------------------
   ОБНОВЛЕНИЕ
   --------------------------------------------------------------- */
function moveFighter(f,mx,my,speed,dt){
  f.x+=(mx*speed+f.vx)*dt; f.y+=(my*speed+f.vy)*dt;
  const k=Math.max(0,1-9*dt); f.vx*=k; f.vy*=k; resolveWalls(f);
}
function updatePlayer(dt){
  const p=player;
  if(keys.ArrowLeft) p.ang-=2.3*dt; if(keys.ArrowRight) p.ang+=2.3*dt;
  if(keys.ArrowUp) pitch=clamp(pitch+1.6*dt,-.7,.7); if(keys.ArrowDown) pitch=clamp(pitch-1.6*dt,-.7,.7);
  let f=(keys.KeyW?1:0)-(keys.KeyS?1:0), s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  const l=Math.hypot(f,s)||1; f/=l; s/=l;
  if(Math.hypot(stick.vx,stick.vy)>.12){ f=-stick.vy; s=stick.vx; }
  const ca=Math.cos(p.ang), sa=Math.sin(p.ang);
  const mx=ca*f-sa*s, my=sa*f+ca*s;
  const sp=p.speed*(p.item?ITEM_TYPES[p.item.type].speed:1);
  const ox=p.x, oy=p.y;
  moveFighter(p,mx,my,sp,dt);
  bobT+=Math.hypot(p.x-ox,p.y-oy)*.09;
  const hold=Object.values(tbtn).includes('hit');
  if(mouse.down||keys.Space||keys.KeyF||hold) attack(p);
}
function updateBot(b,dt){
  const ai=b.ai, p=player;
  if(b.stun>0||p.hp<=0){ moveFighter(b,0,0,0,dt); return; }
  ai.pickCd-=dt; ai.strafeT-=dt;
  const dx=p.x-b.x, dy=p.y-b.y, dist=Math.hypot(dx,dy)||1;
  const seen=los(b.x,b.y,p.x,p.y), def=defOf(b);
  if(b.boss){ ai.slamT-=dt; if(ai.slamT<=0&&dist<190){ ai.slamT=7; spawnRing(b.x,b.y,200,0xff3b3b); damage(p,18,Math.atan2(dy,dx),800,b); shake=.3; } }
  let mx=0,my=0; const spd=b.speed*(b.item?ITEM_TYPES[b.item.type].speed:1);
  let goal=null;
  if(!b.item&&!b.boss&&ai.pickCd<=0){
    let bd=320;
    for(const it of items){ if(it.state!=='floor'||ITEM_TYPES[it.type].botIgnore) continue; const d=Math.hypot(it.x-b.x,it.y-b.y); if(d<bd&&los(b.x,b.y,it.x,it.y)){ bd=d; goal=it; } }
    if(goal&&(dist>150||Math.random()<.01)){
      const gx=goal.x-b.x, gy=goal.y-b.y, gd=Math.hypot(gx,gy)||1;
      if(gd<30){ interact(b); ai.pickCd=1; } else { mx=gx/gd; my=gy/gd; }
    } else goal=null;
  }
  if(!goal){
    const want=def.range*.8+p.r;
    if(dist>want){
      let tx=p.x, ty=p.y;
      if(!seen){ const t=flowTarget(b.x,b.y); if(t){ tx=t.x; ty=t.y; } }
      const gx=tx-b.x, gy=ty-b.y, gd=Math.hypot(gx,gy)||1; mx=gx/gd; my=gy/gd;
    } else {
      if(ai.strafeT<=0){ ai.strafe=Math.random()<.5?-1:1; ai.strafeT=rand(.5,1.4); }
      mx=-dy/dist*ai.strafe*.6; my=dx/dist*ai.strafe*.6;
    }
    const da=angDiff(Math.atan2(dy,dx),b.ang); b.ang+=clamp(da,-9*dt,9*dt);
    if(dist<def.range+p.r-4&&Math.abs(da)<.5){ ai.react-=dt; if(ai.react<=0){ attack(b); ai.react=rand(.15,.5); } }
    else ai.react=Math.max(ai.react,.2);
    if(b.item&&seen&&dist>140&&dist<330&&Math.random()<dt*.5&&Math.abs(da)<.25) throwItem(b);
  } else b.ang=Math.atan2(my,mx);
  moveFighter(b,mx,my,spd,dt);
}
function updateItems(dt){
  for(let i=items.length-1;i>=0;i--){
    const it=items[i]; if(it.state!=='fly') continue;
    const def=ITEM_TYPES[it.type];
    it.x+=it.vx*dt; it.y+=it.vy*dt; it.ang+=16*dt; it.life-=dt;
    let done=false;
    if(isBlocked(it.x,it.y)){ it.x-=it.vx*dt; it.y-=it.vy*dt; done=true; }
    if(!done){
      const foes=it.owner&&it.owner.isBot?[player]:bots;
      for(const o of foes){
        if(o.hp<=0) continue;
        if(Math.hypot(o.x-it.x,o.y-it.y)<o.r+def.size){ damage(o,def.throwDmg*(it.owner&&it.owner.isBot?.65:1),Math.atan2(it.vy,it.vx),def.knock,it.owner); it.dur-=2; done=true; break; }
      }
    }
    if(it.life<=0){ it.dur-=1; done=true; }
    if(done&&def.explode){ explode(it.x,it.y,it.owner,def); it.dead=true; items.splice(i,1); continue; }
    if(done){
      if(it.dur<=0){ addParts(it.x,it.y,12,'#a97a45',220); it.dead=true; items.splice(i,1); }
      else { it.state='floor'; it.vx=it.vy=0; }
    }
  }
}
function update(dt){
  time+=dt;
  updatePlayer(dt);
  player.cd=Math.max(0,player.cd-dt); player.swingT=Math.max(0,player.swingT-dt);
  shockCd=Math.max(0,shockCd-dt); laserCd=Math.max(0,laserCd-dt); kickCd=Math.max(0,kickCd-dt); kickT=Math.max(0,kickT-dt); updateFx(dt);
  if(upNotice){ upNotice.t-=dt; if(upNotice.t<=0) upNotice=null; }
  flowT-=dt; if(flowT<=0){ buildFlow(player.x,player.y); flowT=.25; }
  for(const b of bots){
    if(b.hp<=0) continue;
    updateBot(b,dt);
    b.cd=Math.max(0,b.cd-dt); b.swingT=Math.max(0,b.swingT-dt); b.hurt=Math.max(0,b.hurt-dt); b.stun=Math.max(0,b.stun-dt);
  }
  const all=[player,...bots.filter(b=>b.hp>0)];
  for(let i=0;i<all.length;i++) for(let j=i+1;j<all.length;j++){
    const a=all[i], b=all[j], dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy), m=a.r+b.r;
    if(d<m&&d>.01){ const p=(m-d)/2; a.x-=dx/d*p; a.y-=dy/d*p; b.x+=dx/d*p; b.y+=dy/d*p; }
  }
  for(const f of all) resolveWalls(f);
  for(const b of bots) if(b.hp<=0) removeBotModel(b);
  bots=bots.filter(b=>b.hp>0);
  updateItems(dt);
  if(bots.length===0){ waveTimer-=dt; if(waveTimer<=0){ spawnWave(); waveTimer=3; } } else waveTimer=3;
  spawnT-=dt;
  if(spawnT<=0){ spawnT=6; if(items.filter(i=>i.state==='floor').length<70){ const p=randomFreeSpot(player,300); items.push(mkItem(pickType(),p.x,p.y)); } }
  updateParts(dt);
  shake=Math.max(0,shake-dt); banner=Math.max(0,banner-dt); hitMark=Math.max(0,hitMark-dt); hurtFlash=Math.max(0,hurtFlash-dt);
}
function updateParts(dt){
  for(let i=parts.length-1;i>=0;i--){
    const q=parts[i]; q.vy-=500*dt;
    const m=q.m; m.position.x+=q.vx*dt; m.position.y+=q.vy*dt; m.position.z+=q.vz*dt;
    if(m.position.y<1.5){ m.position.y=1.5; q.vx*=.5; q.vz*=.5; q.vy=0; }
    q.life-=dt;
    if(q.life<=0){ if(m.parent) m.parent.remove(m); parts.splice(i,1); }
  }
}

/* ---------------------------------------------------------------
   СИНХРОНИЗАЦИЯ 3D-СЦЕНЫ
   --------------------------------------------------------------- */
function ensureMesh(it){
  if(!it.mesh){ it.mesh=ITEM_TYPES[it.type].mesh(); meshItems.push(it); }
  return it.mesh;
}
function syncItems(){
  for(let i=meshItems.length-1;i>=0;i--){
    const it=meshItems[i];
    if(it.dead){ if(it.mesh.parent) it.mesh.parent.remove(it.mesh); meshItems.splice(i,1); }
  }
  for(const it of items){
    const m=ensureMesh(it);
    if(m.parent!==dyn){ dyn.add(m); m.scale.set(1,1,1); m.rotation.set(0,0,0); }
    if(m.userData.pillar) m.userData.pillar.visible=true;
    if(it.state==='fly'){ m.position.set(it.x,32,it.y); m.rotation.set(it.ang*.5,-it.ang,0); }
    else { m.position.set(it.x,0,it.y); m.rotation.set(0,-it.ang,0); }
  }
  const holders=[player].concat(bots);
  for(const f of holders){
    if(!f||!f.item) continue;
    const it=f.item, m=ensureMesh(it), def=ITEM_TYPES[it.type];
    const target=f===player?vmPivot:(f.m?f.m.hand:null);
    if(target&&m.parent!==target){
      target.add(m); { const hr=def.heldRot||[0,0,0]; m.rotation.set(hr[0],hr[1],hr[2]); if(m.userData.pillar) m.userData.pillar.visible=false; }
      if(f===player){ m.position.set(0,-4,-22); m.scale.setScalar(def.vmScale||.6); }
      else { m.position.set(0,-8,-22); m.scale.setScalar(.8); }
    }
  }
}
function syncBots(){
  for(const b of bots){
    const m=b.m; if(!m) continue;
    m.g.position.set(b.x,0,b.y); m.g.rotation.y=-b.ang-Math.PI/2;
    const d=Math.hypot(b.x-b.px,b.y-b.py); b.px=b.x; b.py=b.y;
    m.phase+=d*.16; const sw=Math.min(1,d/2)*.9, sn=Math.sin(m.phase);
    m.legL.rotation.x=sn*sw; m.legR.rotation.x=-sn*sw; m.armL.rotation.x=-sn*sw;
    const p=b.swingT>0?1-b.swingT/.22:-1;
    m.hand.rotation.x=p>=0?(1-1.9*p):(.15+sn*.1*sw);
    m.bar.position.set(b.x,m.barY,b.y); m.bar.lookAt(camera.position);
    m.fg.scale.x=Math.max(.001,b.hp/b.maxhp);
    const fl=b.hurt>0;
    if(fl!==m.flash){ m.flash=fl; m.g.traverse(o=>{ if(o.isMesh&&o.userData.orig) o.material=fl?FLASH:o.userData.orig; }); }
  }
}
function syncCamera(dt){
  const p=player;
  const moving=Math.hypot(stick.vx,stick.vy)>.12||keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD;
  let eye=48+(moving?Math.sin(bobT)*1.4:0), sx=0, sz=0;
  if(shake>0){ sx=rand(-2,2); sz=rand(-2,2); }
  if(p.hp<=0) eye=16;
  camera.position.set(p.x+sx,eye,p.y+sz);
  camera.rotation.y=-p.ang-Math.PI/2; camera.rotation.x=pitch;
  const sp=p.swingT>0?1-p.swingT/.22:-1;
  const hasItem=!!p.item;
  vm.visible=hasItem&&p.hp>0; fistL.visible=fistR.visible=!hasItem&&p.hp>0;
  if(hasItem){
    const d=ITEM_TYPES[p.item.type];
    if(d.gun){ const rc=p.swingT>0?p.swingT/.15:0; vmPivot.rotation.x=.02+rc*.22; vmPivot.position.set(18,-17+(moving?Math.sin(bobT*2)*.5:0),-16+rc*5); }
    else { vmPivot.rotation.x=sp>=0?(.45-1.9*sp):(.45+(moving?Math.sin(bobT)*.03:0)); vmPivot.position.set(18,-16+(sp>=0?0:(moving?Math.sin(bobT*2)*.6:0)),-16); }
  }
  else {
    const pr=sp>=0?Math.sin(Math.PI*sp):0, bb=moving?Math.sin(bobT)*.8:0;
    const rr=punchSide===1?pr:0, ll=punchSide===0?pr:0;
    fistR.position.set(9-rr*4,-11+rr*3+bb,-22-rr*14); fistL.position.set(-9+ll*4,-11+ll*3-bb,-22-ll*14);
  }
  if(kickT>0){ const kp=1-kickT/.32, ks=Math.sin(Math.PI*kp); kickLeg.visible=true; kickLeg.position.set(7,-20+ks*12,-10-ks*20); kickLeg.rotation.x=ks*.7; } else kickLeg.visible=false;
  const near=nearestItem(p);
  if(near&&p.hp>0){ ring.visible=true; ring.position.set(near.x,1.5,near.y); ring.rotation.z=time*2; } else ring.visible=false;
}

/* ---------------------------------------------------------------
   HUD (рисуется поверх 3D)
   --------------------------------------------------------------- */
function drawFS(){
  const x=VW-44,y=40;
  ctx.save(); ctx.globalAlpha=.75; ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.lineCap='round';
  ctx.fillStyle='rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(x,y,24,0,TAU); ctx.fill();
  const c=9;
  for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ ctx.beginPath(); ctx.moveTo(x+sx*c,y+sy*(c-6)); ctx.lineTo(x+sx*c,y+sy*c); ctx.lineTo(x+sx*(c-6),y+sy*c); ctx.stroke(); }
  ctx.restore();
}
function cdOf(k){ if(k==='wave') return [shockCd,shockMax()]; if(k==='laser') return [laserCd,LASER_CD]; if(k==='kick') return [kickCd,KICK_CD]; return [0,1]; }
function drawTouch(){
  ctx.save();
  const bx=stick.id!==null?stick.ox:110, by=stick.id!==null?stick.oy:VH-110;
  const kx=stick.id!==null?stick.x:bx, ky=stick.id!==null?stick.y:by;
  ctx.globalAlpha=stick.id!==null?.6:.3; ctx.fillStyle='rgba(255,255,255,.18)'; ctx.strokeStyle='#fff'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.arc(bx,by,STICK_R,0,TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(kx,ky,28,0,TAU); ctx.fill();
  const near=!!nearestItem(player), L=btnLayout(), pressed=Object.values(tbtn);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const k in L){
    const b=L[k], down=pressed.includes(k), glow=(k==='pick'&&near)||(k==='throw'&&!!player.item);
    ctx.globalAlpha=down?.95:(glow?.85:.55);
    ctx.fillStyle=b.col; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*(down?.92:1),0,TAU); ctx.fill();
    ctx.lineWidth=glow?5:3; ctx.strokeStyle=glow?'#ffd34d':'rgba(255,255,255,.85)'; ctx.stroke();
    const cr=cdOf(k)[0], cd=cr/cdOf(k)[1];
    if(cd>0){ ctx.globalAlpha=.7; ctx.fillStyle='#000'; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.arc(b.x,b.y,b.r,-Math.PI/2,-Math.PI/2+TAU*cd); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha=1; ctx.fillStyle='#fff'; ctx.font='bold '+Math.round((k==='hit'?17:12)*Math.max(.9,uScale()))+'px system-ui,sans-serif';
    ctx.fillText(cd>0?Math.ceil(cr)+' с':b.label,b.x,b.y);
  }
  ctx.restore();
}
function drawRadar(){
  const R=46, cx=70, cy=150;
  ctx.save(); ctx.globalAlpha=.8; ctx.fillStyle='rgba(0,0,0,.45)'; ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(cx,cy,R,0,TAU); ctx.fill(); ctx.stroke();
  const ca=Math.cos(player.ang), sa=Math.sin(player.ang);
  ctx.fillStyle='#ff5a4d';
  for(const b of bots){
    const dx=b.x-player.x, dy=b.y-player.y, fwd=dx*ca+dy*sa, rgt=-dx*sa+dy*ca;
    let rx=rgt*R/600, ry=-fwd*R/600; const l=Math.hypot(rx,ry); if(l>R-4){ rx*=(R-4)/l; ry*=(R-4)/l; }
    ctx.beginPath(); ctx.arc(cx+rx,cy+ry,3.5,0,TAU); ctx.fill();
  }
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.moveTo(cx,cy-6); ctx.lineTo(cx-5,cy+5); ctx.lineTo(cx+5,cy+5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawHUD(){
  ctx.save();
  // красный экран при ударе
  if(hurtFlash>0){ ctx.fillStyle='rgba(220,30,30,'+(hurtFlash*1.1).toFixed(2)+')'; ctx.fillRect(0,0,VW,VH); }
  // прицел
  const cx=VW/2, cy=VH/2;
  ctx.strokeStyle=hitMark>0?'#ff4d4d':'rgba(255,255,255,.9)'; ctx.lineWidth=2.5;
  const g=hitMark>0?4:7, e=hitMark>0?14:12;
  ctx.beginPath(); ctx.moveTo(cx-e,cy); ctx.lineTo(cx-g,cy); ctx.moveTo(cx+g,cy); ctx.lineTo(cx+e,cy); ctx.moveTo(cx,cy-e); ctx.lineTo(cx,cy-g); ctx.moveTo(cx,cy+g); ctx.lineTo(cx,cy+e); ctx.stroke();
  // здоровье
  ctx.fillStyle='rgba(0,0,0,.5)'; ctx.fillRect(16,16,220,22);
  ctx.fillStyle='#3ec46d'; ctx.fillRect(16,16,220*player.hp/player.maxhp,22);
  ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.strokeRect(16,16,220,22);
  ctx.fillStyle='#fff'; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.font='bold 14px system-ui,sans-serif';
  ctx.fillText('Здоровье '+Math.ceil(player.hp),24,32);
  ctx.font='bold 18px system-ui,sans-serif';
  ctx.fillText('Волна '+wave+'   Очки '+score,16,62);
  const def=defOf(player);
  ctx.fillText('В руках: '+def.name+(player.item?(def.gun?' · патронов '+player.item.dur:' ('+player.item.dur+')'):''),16,86);
  // подсказка
  const near=nearestItem(player);
  if(near&&player.hp>0){
    const s=(touchMode?'Нажми ВЗЯТЬ: ':'E — взять: ')+ITEM_TYPES[near.type].name;
    ctx.textAlign='center'; ctx.font='bold 18px system-ui,sans-serif';
    const w=ctx.measureText(s).width+24; ctx.fillStyle='rgba(0,0,0,.6)'; ctx.fillRect(cx-w/2,VH*.62,w,32);
    ctx.fillStyle='#fff'; ctx.fillText(s,cx,VH*.62+22);
  } else if(player.item&&player.hp>0){
    const s=touchMode?'БРОСОК — метнуть предмет':'ПКМ / Q — метнуть предмет';
    ctx.textAlign='center'; ctx.font='bold 16px system-ui,sans-serif'; ctx.fillStyle='rgba(255,255,255,.85)'; ctx.fillText(s,cx,VH*.66);
  }
  if(!touchMode){
    ctx.textAlign='center'; ctx.font='13px system-ui,sans-serif'; ctx.fillStyle='rgba(255,255,255,.8)';
    ctx.fillText('WASD — бежать · мышь — смотреть · ЛКМ — бить · E — взять · ПКМ/Q — метнуть',cx,VH-14);
  }
  ctx.textAlign='center';
  if(banner>0&&wave>0){
    ctx.globalAlpha=clamp(banner,0,1); ctx.font='bold 56px system-ui,sans-serif';
    const bt='Волна '+wave+(wave%3===0?' — БОСС!':'');
    ctx.fillStyle='#000'; ctx.fillText(bt,cx+2,VH*.3+2); ctx.fillStyle='#ffd34d'; ctx.fillText(bt,cx,VH*.3); ctx.globalAlpha=1;
  } else if(bots.length===0&&wave>0&&state==='play'){
    ctx.font='bold 26px system-ui,sans-serif'; ctx.fillStyle='#fff'; ctx.fillText('Все побеждены! Следующая волна через '+Math.ceil(waveTimer),cx,VH*.3);
  }
  const boss=bots.find(b=>b.boss);
  if(boss){
    const bw=Math.min(360,VW*.4), bx=VW/2-bw/2;
    ctx.fillStyle='rgba(0,0,0,.6)'; ctx.fillRect(bx,14,bw,18); ctx.fillStyle='#b32020'; ctx.fillRect(bx,14,bw*boss.hp/boss.maxhp,18);
    ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.strokeRect(bx,14,bw,18);
    ctx.fillStyle='#fff'; ctx.font='bold 13px system-ui,sans-serif'; ctx.textAlign='center'; ctx.fillText('БОСС',VW/2,28);
  }
  if(upNotice){
    const ncx=touchMode?VW*.45:VW/2, w=Math.min(touchMode?VW*.58:VW-40,480), x0=ncx-w/2, y0=VH*.36, hh=upNotice.drop?112:82;
    const fit=(txt,px,wt)=>{ let f=px; ctx.font=wt+' '+f+'px system-ui,sans-serif'; while(f>11&&ctx.measureText(txt).width>w-16){ f--; ctx.font=wt+' '+f+'px system-ui,sans-serif'; } };
    ctx.fillStyle='rgba(20,10,40,.88)'; ctx.fillRect(x0,y0,w,hh); ctx.strokeStyle='#ffd34d'; ctx.lineWidth=3; ctx.strokeRect(x0,y0,w,hh);
    ctx.textAlign='center';
    ctx.fillStyle='#ffd34d'; fit(upNotice.title,22,'bold'); ctx.fillText(upNotice.title,ncx,y0+34);
    ctx.fillStyle='#fff'; fit(upNotice.desc,16,''); ctx.fillText(upNotice.desc,ncx,y0+62);
    if(upNotice.drop){ ctx.fillStyle='#7fe08a'; fit(upNotice.drop,16,'bold'); ctx.fillText(upNotice.drop,ncx,y0+92); }
  }
  if(!touchMode){
    const chips=[['R','Волна',shockCd,shockMax()],['V','Нога',kickCd,KICK_CD]]; if(hasUp('laser')) chips.push(['T','Лазер',laserCd,LASER_CD]);
    ctx.font='bold 14px system-ui,sans-serif'; ctx.textAlign='center';
    chips.forEach((c,i)=>{
      const x0=VW/2-chips.length*65+i*130+5, y0=VH-52;
      ctx.fillStyle='rgba(0,0,0,.55)'; ctx.fillRect(x0,y0,120,24);
      if(c[2]>0){ ctx.fillStyle='rgba(120,120,120,.6)'; ctx.fillRect(x0,y0,120*c[2]/c[3],24); }
      ctx.fillStyle=c[2]>0?'#bbb':'#7fe08a'; ctx.fillText(c[0]+' — '+c[1]+(c[2]>0?' '+Math.ceil(c[2])+' с':''),x0+60,y0+17);
    });
  }
  ctx.restore();
  drawRadar();
}
function overlay(title,lines){
  ctx.fillStyle='rgba(8,10,16,.72)'; ctx.fillRect(0,0,VW,VH);
  ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  const fs=Math.min(54,VW/12);
  ctx.fillStyle='#ffd34d'; ctx.font='bold '+fs+'px system-ui,sans-serif'; ctx.fillText(title,VW/2,VH/2-lines.length*14-20);
  ctx.fillStyle='#fff'; ctx.font=Math.min(20,VW/24)+'px system-ui,sans-serif';
  lines.forEach((s,i)=>ctx.fillText(s,VW/2,VH/2-lines.length*14+20+i*28));
}
function renderHUD(){
  ctx.clearRect(0,0,VW,VH);
  if(!HAS3D){ overlay('Не удалось запустить 3D',['Браузер не смог загрузить графику (three.js).','Обнови страницу или открой в другом браузере.']); return; }
  if(isPortrait()){ overlay('Поверни телефон', ['Игра работает только горизонтально','Поверни устройство боком','После поворота коснись экрана']); return; }
  if(state==='play'||state==='over') drawHUD();
  if(state==='play'&&touchMode) drawTouch();
  drawFS();
  if(state==='menu') overlay('ШКОЛЬНАЯ ДРАКА', touchMode
    ? ['Ты в школе от первого лица.','Левый палец — джойстик (бегать)','Правый палец по экрану — крутить головой','Справа: УДАР · ВЗЯТЬ · БРОСОК · НОГА · ВОЛНА','Каждые 3 волны — БОСС: за него получишь новую способность','','Коснись экрана, чтобы начать','Автор: @'+AUTHOR_NAME]
    : ['Ты в школе от первого лица.','WASD — бегать, мышь — смотреть','ЛКМ — бить/стрелять · E — взять · ПКМ — метнуть · R — волна · V — нога','Каждые 3 волны — БОСС: за него получишь новую способность','','Нажми любую клавишу или кликни','Автор: @'+AUTHOR_NAME]);
  if(state==='over') overlay('Тебя вырубили!',['Дошёл до волны '+wave+', очки: '+score,'',touchMode?'Коснись экрана, чтобы сыграть снова':'Нажми R или кликни, чтобы сыграть снова','Автор: @'+AUTHOR_NAME]);
}

/* ---------------------------------------------------------------
   ЦИКЛ
   --------------------------------------------------------------- */
let last=0;
function frame(ts){
  if(window.innerWidth!==VW||window.innerHeight!==VH) resize();
  const dt=Math.min(.05,(ts-last)/1000||0); last=ts;
  if(HAS3D&&!isPortrait()){
    if(state==='play') update(dt);
    else if(state==='menu') player.ang+=dt*.25;
    syncItems(); syncBots(); syncCamera(dt);
    try{ renderer.render(scene,camera); }
    catch(_){ HAS3D=false; renderer=null; }
  }
  renderHUD();
  requestAnimationFrame(frame);
}
player=mkFighter(1000,520,false,'#3b82f6'); populateSchool(); buildFlow(1000,520);
if(HAS3D) buildSchool();
requestAnimationFrame(frame);
