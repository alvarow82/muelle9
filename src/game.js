/* ============================================================
   MUELLE 9 — shooter 3D en primera persona
   Un solo archivo de lógica. Three.js global (THREE), PeerJS (Peer).
   ============================================================ */
'use strict';
(function () {
const T = window.THREE;
if (!T) { document.body.innerHTML = '<p style="color:#fff;padding:20px">No se pudo cargar el motor 3D.</p>'; return; }

/* ---------------- Datos ---------------- */
const CHARACTERS = [
  { id:'soldado', name:'Soldado', role:'Equilibrado', hp:100, speed:1.00, ability:'none',  desc:'' , acc:1.0 },
  { id:'muro',    name:'Muro',    role:'Tanque',      hp:140, speed:0.86, ability:'none',  desc:'' , acc:0.95 },
  { id:'rayo',    name:'Rayo',    role:'Veloz',       hp:85,  speed:1.22, ability:'dash',  desc:'Impulso (Q)', acc:1.0 },
  { id:'doc',     name:'Doc',     role:'Médico',      hp:100, speed:0.98, ability:'regen', desc:'Se cura solo', acc:1.0 },
  { id:'ojo',     name:'Ojo',     role:'Tirador',     hp:90,  speed:0.96, ability:'none',  desc:'Más puntería', acc:1.35 },
  { id:'sombra',  name:'Sombra',  role:'Sigilo',      hp:95,  speed:1.06, ability:'none',  desc:'Silencioso',   acc:1.05 },
];

// dmg por impacto, rpm, cargador, reserva, recarga(s), spread(grados), auto, pellets, alcance, zoom ADS, color viewmodel
const WEAPONS = [
  { id:'pistola', name:'Pistola',      slot:2, dmg:26, rpm:360,  mag:14, res:70,  reload:1.3, spread:0.7, auto:false, pellets:1, range:120, zoom:1.1, col:0x889099 },
  { id:'magnum',  name:'Magnum .44',   slot:2, dmg:58, rpm:150,  mag:7,  res:35,  reload:2.0, spread:0.9, auto:false, pellets:1, range:130, zoom:1.1, col:0xb0b4bb },
  { id:'mp9',     name:'MP-9',         slot:1, dmg:19, rpm:820,  mag:30, res:120, reload:1.9, spread:1.1, auto:true,  pellets:1, range:90,  zoom:1.0, col:0x6b7177 },
  { id:'ump',     name:'UMP-45',       slot:1, dmg:25, rpm:650,  mag:25, res:100, reload:2.2, spread:1.0, auto:true,  pellets:1, range:95,  zoom:1.0, col:0x5f6b55 },
  { id:'ak',      name:'AK-47',        slot:0, dmg:36, rpm:600,  mag:30, res:90,  reload:2.4, spread:0.55,auto:true,  pellets:1, range:150, zoom:1.15,col:0x6b4a2b },
  { id:'m4',      name:'M4',           slot:0, dmg:31, rpm:666,  mag:30, res:90,  reload:2.3, spread:0.45,auto:true,  pellets:1, range:150, zoom:1.15,col:0x3a3f45 },
  { id:'famas',   name:'FAMAS',        slot:0, dmg:28, rpm:700,  mag:25, res:90,  reload:2.3, spread:0.55,auto:true,  pellets:1, range:140, zoom:1.15,col:0x4a4036 },
  { id:'awp',     name:'AWP',          slot:3, dmg:115,rpm:48,   mag:5,  res:25,  reload:3.2, spread:0.15,auto:false, pellets:1, range:300, zoom:3.2, col:0x23303b, bolt:true },
  { id:'scout',   name:'Scout',        slot:3, dmg:75, rpm:70,   mag:10, res:40,  reload:2.6, spread:0.25,auto:false, pellets:1, range:260, zoom:2.4, col:0x2a3a30, bolt:true },
  { id:'nova',    name:'Escopeta Nova',slot:4, dmg:13, rpm:75,   mag:8,  res:40,  reload:3.0, spread:4.5, auto:false, pellets:9, range:40,  zoom:1.0, col:0x5a3f2b },
  { id:'xm',      name:'XM auto',      slot:4, dmg:10, rpm:220,  mag:7,  res:42,  reload:3.2, spread:5.0, auto:true,  pellets:7, range:38,  zoom:1.0, col:0x4a4a4a },
  { id:'m249',    name:'Ametralladora M249', slot:5, dmg:32, rpm:720, mag:100, res:200, reload:5.0, spread:1.6, auto:true, pellets:1, range:150, zoom:1.1, col:0x3f4a3a },
];
const KNIFE = { id:'cuchillo', name:'Cuchillo / Pico', slot:6, dmg:55, range:2.2, rpm:120, melee:true };
const GRENADE = { id:'granada', name:'Granada', slot:7, dmg:120, radius:6, throwable:true };

/* Precios (compra estilo CS) y patrón de retroceso (spray) por arma */
const WPRICE={ pistola:0, magnum:700, mp9:1250, ump:1200, ak:2700, m4:3000, famas:2050, awp:4750, scout:1700, nova:1050, xm:2000, m249:5200 };
const WRECOIL={ // up: subida por disparo · side: deriva lateral · max: tope de subida (grados)
  pistola:{up:0.55,side:0.25,max:2.2}, magnum:{up:1.1,side:0.30,max:3.0},
  mp9:{up:0.42,side:0.50,max:3.4}, ump:{up:0.46,side:0.42,max:3.2},
  ak:{up:0.62,side:0.55,max:5.2}, m4:{up:0.50,side:0.45,max:4.2}, famas:{up:0.50,side:0.50,max:4.0},
  awp:{up:2.4,side:0.20,max:3.0}, scout:{up:1.4,side:0.20,max:2.4},
  nova:{up:1.2,side:0.60,max:3.0}, xm:{up:0.9,side:0.70,max:4.0}, m249:{up:0.70,side:0.80,max:6.0},
};
WEAPONS.forEach(w=>{ w.price=(WPRICE[w.id]!=null?WPRICE[w.id]:1000); w.recoil=WRECOIL[w.id]||{up:0.5,side:0.4,max:3.5}; });

// --- Construcción tipo Fortnite ---
const BUILD_S = 3;            // tamaño de celda
const BUILD = {
  wall:  { name:'Muro',  cost:12, hp:160 },
  ramp:  { name:'Rampa', cost:10, hp:130 },
  floor: { name:'Suelo', cost:10, hp:130 },
};
const BUILD_ORDER = ['wall','ramp','floor'];
const MAT_MAX=300, MAT_START=160, MAT_REGEN=1.2, MAT_REFUND=5;

const MODES = [
  { id:'team', name:'Por equipos', sub:'2 equipos · 40 bajas', teams:true,  killLimit:40, timeLimit:480 },
  { id:'solo', name:'Solo + bots', sub:'tú y bots por equipos', teams:true, killLimit:40, timeLimit:480 },
  { id:'ffa',  name:'Todos vs todos', sub:'cada uno a lo suyo · 25 bajas', teams:false, killLimit:25, timeLimit:360 },
  { id:'1v1',  name:'1 vs 1', sub:'duelo con tu amigo · sin bots', teams:true, killLimit:12, timeLimit:300, oneVone:true },
  { id:'bomba', name:'Bomba (competitivo)', sub:'plantar/desactivar C4 · rondas · economía', teams:true, bomb:true, roundLimit:16, roundTime:115, buyTime:18, plantTime:3.2, defuse:5, defuseKit:3, c4Time:40 },
];

/* ---------------- Estado global ---------------- */
const G = {
  mode:MODES[1], charId:'soldado', weaponStartId:'ak', friendlyFire:false,
  botCount:5, difficulty:0.85, sens:7/1000, quality:'medio',
  running:false, paused:false, over:false,
  net:{ role:'local', peer:null, conns:[], hostConn:null, roomCode:null },
  time:0, matchTime:0,
  scores:{A:0,B:0}, // team scores
};

let renderer, scene, camera, clock;
let world = { colliders:[], meshes:[] };
const entities = []; // all players incl bots and local
let local = null;    // local player entity
let nextId = 1;

/* ---------------- Utilidades ---------------- */
const TMP = { v1:new T.Vector3(), v2:new T.Vector3(), v3:new T.Vector3(), ray:new T.Raycaster() };
const rand = (a,b)=> a + Math.random()*(b-a);
const clamp = (x,a,b)=> x<a?a:(x>b?b:x);
const DEG = Math.PI/180;
function weaponById(id){ if(id==='cuchillo') return KNIFE; if(id==='granada') return GRENADE; return WEAPONS.find(w=>w.id===id) || WEAPONS[0]; }

/* ---------------- Mapa: Muelle 9 ---------------- */
const ARENA = 60; // media-anchura del recinto
// Mapa estilo Fortnite: TODA la zona jugable es plana y verde (colisión/construcción
// probadas); solo un horizonte de colinas verdes suaves más allá del límite. Sin montañas.
function terrainH(x,z){
  const r = Math.hypot(x,z);
  if(r <= 62) return 0;                         // zona jugable: plana
  const t = Math.min((r-62)/60, 1);
  const s = t*t*(3-2*t);
  return s*12 + Math.sin(x*0.07)*s*3 + Math.cos(z*0.06)*s*3; // colinas verdes de horizonte
}
let _panelTexBase=null;
function panelTexBase(){
  if(_panelTexBase) return _panelTexBase;
  const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d');
  g.fillStyle='#ffffff'; g.fillRect(0,0,128,128);
  for(let x=0;x<128;x+=16){ g.fillStyle='rgba(0,0,0,0.14)'; g.fillRect(x,0,7,128);
    g.fillStyle='rgba(255,255,255,0.12)'; g.fillRect(x+7,0,4,128); }          // corrugación vertical
  g.fillStyle='rgba(0,0,0,0.20)'; g.fillRect(0,0,128,9); g.fillRect(0,119,128,9); // rieles sup/inf
  g.fillStyle='rgba(0,0,0,0.28)';                                              // remaches
  for(let i=0;i<9;i++){ g.beginPath(); g.arc(8+i*14,5,1.6,0,7); g.fill(); g.beginPath(); g.arc(8+i*14,123,1.6,0,7); g.fill(); }
  _panelTexBase=c; return c;
}
function panelTex(sx,sy){
  const t=new T.CanvasTexture(panelTexBase()); t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(Math.max(1,Math.round(sx/2.2)),Math.max(1,Math.round(sy/2.2))); t.anisotropy=4;
  return t;
}
function addBox(x,y,z,sx,sy,sz,color,collide){
  const g = new T.BoxGeometry(sx,sy,sz);
  const m = new T.MeshStandardMaterial({ color, map:panelTex(sx,sy), roughness:0.68, metalness:0.32 });
  const mesh = new T.Mesh(g,m);
  mesh.position.set(x,y+sy/2,z);
  mesh.castShadow=true; mesh.receiveShadow=true;
  scene.add(mesh);
  if(collide!==false){
    world.colliders.push({ min:new T.Vector3(x-sx/2,y,z-sz/2), max:new T.Vector3(x+sx/2,y+sy,z+sz/2) });
    world.meshes.push(mesh);
  }
  return mesh;
}
function makeGroundTexture(){
  const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d');
  g.fillStyle='#39434e'; g.fillRect(0,0,512,512);
  // manchas de hormigón
  for(let i=0;i<1400;i++){ const r=Math.random()*3+0.5; g.fillStyle='rgba('+(40+Math.random()*40|0)+','+(48+Math.random()*40|0)+','+(56+Math.random()*40|0)+','+(Math.random()*0.4)+')';
    g.beginPath(); g.arc(Math.random()*512,Math.random()*512,r,0,7); g.fill(); }
  // juntas de losas
  g.strokeStyle='rgba(20,24,30,0.55)'; g.lineWidth=2;
  for(let i=0;i<=512;i+=64){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,512); g.stroke(); g.beginPath(); g.moveTo(0,i); g.lineTo(512,i); g.stroke(); }
  const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace; tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.repeat.set(ARENA/4,ARENA/4); tex.anisotropy=4;
  return tex;
}
function makeDirtTexture(){
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d');
  g.fillStyle='#8a7550'; g.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){ const r=Math.random()*2.6+0.4;
    const t=Math.random(); const col = t<0.5?[112,92,60]:t<0.8?[150,128,86]:[70,58,38];
    g.fillStyle='rgba('+col[0]+','+col[1]+','+col[2]+','+(Math.random()*0.5)+')';
    g.beginPath(); g.arc(Math.random()*256,Math.random()*256,r,0,7); g.fill(); }
  const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace; tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.repeat.set(5,5); tex.anisotropy=4;
  return tex;
}
// decoración no colisionable
function addDecor(mesh,cast){ mesh.castShadow=cast!==false; mesh.receiveShadow=true; scene.add(mesh); return mesh; }
// cilindro colisionable (barriles, columnas)
function addCyl(x,z,rad,hgt,color,collide){
  const m=new T.Mesh(new T.CylinderGeometry(rad,rad,hgt,16),
    new T.MeshStandardMaterial({color,roughness:0.55,metalness:0.45}));
  m.position.set(x,hgt/2,z); m.castShadow=true; m.receiveShadow=true; scene.add(m);
  if(collide!==false){
    world.colliders.push({ min:new T.Vector3(x-rad,0,z-rad), max:new T.Vector3(x+rad,hgt,z+rad) });
    world.meshes.push(m);
  }
  return m;
}
function buildMap(){
  // ---- SUELO de HIERBA (estilo Fortnite): malla verde con parches, colinas de horizonte ----
  const SZ=260, SEG=96;
  const geo=new T.PlaneGeometry(SZ,SZ,SEG,SEG);
  const pos=geo.attributes.position;
  const col=new Float32Array(pos.count*3);
  const cG1=new T.Color(0x4f7a3a), cG2=new T.Color(0x6b954a), cHill=new T.Color(0x3f6b34), tmpC=new T.Color();
  for(let i=0;i<pos.count;i++){
    const lx=pos.getX(i), ly=pos.getY(i);          // local: +X→mundoX, +Y→ -mundoZ
    const hh=terrainH(lx, -ly);
    pos.setZ(i, hh);
    const n=(Math.sin(lx*0.4)*Math.cos(ly*0.37)*0.5+0.5);   // parches de hierba
    tmpC.copy(cG1).lerp(cG2, n);
    if(hh>1) tmpC.lerp(cHill, Math.min(hh/12,1));            // colinas un poco más oscuras
    col[i*3]=tmpC.r; col[i*3+1]=tmpC.g; col[i*3+2]=tmpC.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(col,3));
  geo.computeVertexNormals();
  const gm=new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors:true, roughness:1.0, metalness:0.0 }));
  gm.rotation.x=-Math.PI/2; gm.receiveShadow=true; scene.add(gm);
  // claro de tierra central + caminos (orgánico, sin cuadrícula)
  const dirtTex=makeDirtTexture();
  const plaza=new T.Mesh(new T.CircleGeometry(19,40),
    new T.MeshStandardMaterial({ map:dirtTex, roughness:1.0, metalness:0.0 }));
  plaza.rotation.x=-Math.PI/2; plaza.position.y=0.02; plaza.receiveShadow=true; scene.add(plaza);
  for(const pth of [[0,0,86,7],[0,0,7,86]]){ // dos caminos de tierra en cruz
    const road=new T.Mesh(new T.PlaneGeometry(pth[2],pth[3]),
      new T.MeshStandardMaterial({map:dirtTex,roughness:1.0}));
    road.rotation.x=-Math.PI/2; road.position.set(pth[0],0.015,pth[1]); road.receiveShadow=true; scene.add(road);
  }

  const C_WALL=0x3b444f, C_CONT1=0x2e6f8e, C_CONT2=0xb0603a, C_CONT3=0x7a8a3a, C_CRATE=0x8a6a3a;

  // ---- CONTENEDORES (cobertura central, probado) ----
  const conts = [
    [ -22, 0, -14, 12,3,3 , C_CONT1],
    [  22, 0,  14, 12,3,3 , C_CONT2],
    [ -14, 0,  20, 3,3,12 , C_CONT3],
    [  14, 0, -20, 3,3,12 , C_CONT1],
    [   0, 0,   0, 6,3,6  , C_CONT2], // bloque central
    [   0, 3,   0, 6,1,6  , C_CONT3, 'stack'],
    [ -34, 0,  30, 8,3,3  , C_CONT3],
    [  34, 0, -30, 8,3,3  , C_CONT1],
    [ -30, 0, -34, 3,6,3  , C_WALL], // torre
    [  30, 0,  34, 3,6,3  , C_WALL],
    [  40, 0,   4, 4,3,10 , C_CONT2],
    [ -40, 0,  -4, 4,3,10 , C_CONT1],
  ];
  for(const c of conts) addBox(c[0],c[1],c[2],c[3],c[4],c[5],c[6]);

  // cajas pequeñas dispersas
  for(const p of [[-8,-26],[9,26],[-26,8],[26,-8],[18,2],[-18,-2],[6,-10],[-6,10]]){
    addBox(p[0],0,p[1],2,2,2,C_CRATE);
  }
  // escaleras climbables hacia el bloque central (pasos de 0.5)
  for(let i=0;i<6;i++) addBox(0, i*0.5, 8+i*0.7, 4, 0.5, 0.7, 0x55606b);

  // ---- NAVE / ALMACÉN (edificio grande con tejado y acceso) ----
  function warehouse(cx,cz,w,d,hgt,col){
    addBox(cx-w/2,0,cz, 0.5,hgt,d, col);           // muros (cajas sólidas)
    addBox(cx+w/2,0,cz, 0.5,hgt,d, col);
    addBox(cx,0,cz-d/2, w,hgt,0.5, col);
    addBox(cx,0,cz+d/2, w,hgt,0.5, col);
    // tejado transitable (colisionable, techo plano)
    addBox(cx,hgt,cz, w+0.6,0.4,d+0.6, 0x2a3038);
    // franjas de ventanas luminosas
    for(const s of [-1,1]){
      const win=new T.Mesh(new T.BoxGeometry(w*0.8,0.8,0.06),
        new T.MeshStandardMaterial({color:0xbfe6ff,emissive:0x59c4ff,emissiveIntensity:1.1,roughness:0.3}));
      win.position.set(cx,hgt*0.62,cz+ s*(d/2+0.02)); addDecor(win,false);
    }
    // rampa de escaleras al tejado
    const steps=Math.ceil(hgt/0.5);
    for(let i=0;i<steps;i++) addBox(cx+w/2+0.5+i*0.7, i*0.5, cz, 0.6,0.5,2.4, 0x4a515b);
  }
  warehouse(-44,-38,16,14,5,0x6b5140);
  warehouse( 46, 34,14,12,5,0x51607a);

  // ---- CASAS (cuerpo + tejado a dos aguas) ----
  function house(cx,cz,w,d,bh,col,roofCol){
    addBox(cx,0,cz, w,bh,d, col);                   // cuerpo sólido
    // tejado piramidal (decorativo)
    const roof=new T.Mesh(new T.ConeGeometry(Math.hypot(w,d)/2*0.92, bh*0.8, 4),
      new T.MeshStandardMaterial({color:roofCol,roughness:0.8,metalness:0.05}));
    roof.position.set(cx,bh+bh*0.4,cz); roof.rotation.y=Math.PI/4; addDecor(roof);
    // puerta y ventana (emisivas, decorativas)
    const door=new T.Mesh(new T.BoxGeometry(1.0,2.0,0.06),
      new T.MeshStandardMaterial({color:0x2a1d12,roughness:0.6}));
    door.position.set(cx,1.0,cz+d/2+0.02); addDecor(door,false);
    const win=new T.Mesh(new T.BoxGeometry(1.1,1.0,0.06),
      new T.MeshStandardMaterial({color:0xffe9b0,emissive:0xffbf55,emissiveIntensity:0.9,roughness:0.4}));
    win.position.set(cx- w*0.28,1.4,cz+d/2+0.02); addDecor(win,false);
  }
  house(-24,40,6,6,3.2,0x9a8468,0x7a3b2e);
  house( 22,-42,6,5,3.0,0x8f8d7a,0x5a4030);
  house(-42,14,5,5,2.8,0xa0937d,0x6b4a2e);
  house( 42,-16,6,6,3.2,0x8a8f93,0x455062);

  // ---- PASARELAS elevadas (conectan tapas de contenedores) ----
  function catwalk(x0,z0,x1,z1,y,wdt){
    const dx=x1-x0, dz=z1-z0, len=Math.hypot(dx,dz), ang=Math.atan2(dz,dx);
    const m=new T.Mesh(new T.BoxGeometry(len,0.3,wdt||2.2),
      new T.MeshStandardMaterial({color:0x3d444d,roughness:0.6,metalness:0.5}));
    m.position.set((x0+x1)/2, y, (z0+z1)/2); m.rotation.y=-ang;
    m.castShadow=true; m.receiveShadow=true; scene.add(m);
    // collider AABB aproximado (alineado a ejes englobando la pasarela)
    const minx=Math.min(x0,x1)-(wdt||2.2)/2, maxx=Math.max(x0,x1)+(wdt||2.2)/2;
    const minz=Math.min(z0,z1)-(wdt||2.2)/2, maxz=Math.max(z0,z1)+(wdt||2.2)/2;
    world.colliders.push({ min:new T.Vector3(minx,y-0.15,minz), max:new T.Vector3(maxx,y+0.15,maxz) });
    world.meshes.push(m);
    // barandillas (decor)
    for(const s of [-1,1]){
      const rail=new T.Mesh(new T.BoxGeometry(len,0.5,0.08),
        new T.MeshStandardMaterial({color:0x202529,roughness:0.5,metalness:0.6}));
      rail.position.set((x0+x1)/2, y+0.5, (z0+z1)/2 + Math.cos(ang)*(wdt||2.2)/2*s );
      rail.rotation.y=-ang; addDecor(rail,false);
    }
  }
  catwalk(-22,-14, 0,3.5, 3.0);     // de contenedor a bloque central
  catwalk( 22, 14, 0,-3.5,3.0);

  // ---- GRÚA de puerto (mástil + pluma + contenedor colgante) ----
  (function crane(cx,cz){
    addBox(cx,0,cz, 1.4,16,1.4, 0xc9a227);            // mástil (colisionable)
    const jib=new T.Mesh(new T.BoxGeometry(26,1.0,1.0),
      new T.MeshStandardMaterial({color:0xd8b02e,roughness:0.5,metalness:0.6}));
    jib.position.set(cx-6,15.5,cz); addDecor(jib);
    const ctr=new T.Mesh(new T.BoxGeometry(5,1.2,2),
      new T.MeshStandardMaterial({color:0x8a7320,roughness:0.6,metalness:0.5}));
    ctr.position.set(cx+8,15.5,cz); addDecor(ctr);
    const cable=new T.Mesh(new T.CylinderGeometry(0.06,0.06,9,6),
      new T.MeshStandardMaterial({color:0x111111})); cable.position.set(cx-14,11,cz); addDecor(cable,false);
    const hang=new T.Mesh(new T.BoxGeometry(5,2.6,2.6),
      new T.MeshStandardMaterial({color:0xb0603a,roughness:0.7,metalness:0.3}));
    hang.position.set(cx-14,5.5,cz); addDecor(hang);
  })(-52,48);

  // ---- BARRILES (colisionables, cobertura baja) ----
  for(const b of [[-18,32],[-15,33],[-16.5,30],[30,20],[32,22],[12,38],[-38,-10],[-36,-12]]){
    addCyl(b[0],b[1],0.6,1.6, (Math.random()<0.5?0xb5402f:0x2f7fb5));
  }
  // ---- BARRERAS de hormigón (jersey) como cobertura ----
  for(const q of [[-6,-18,0],[7,18,0],[16,-6,1.57],[-16,6,1.57],[26,2,0],[-26,-2,0]]){
    const m=new T.Mesh(new T.BoxGeometry(4,1.1,1.0),
      new T.MeshStandardMaterial({color:0x8d9299,roughness:0.9,metalness:0.05}));
    m.position.set(q[0],0.55,q[1]); m.rotation.y=q[2]; m.castShadow=true; m.receiveShadow=true; scene.add(m);
    const s=Math.abs(Math.cos(q[2]))>0.5?[4,1.0]:[1.0,4];
    world.colliders.push({ min:new T.Vector3(q[0]-s[0]/2,0,q[1]-s[1]/2), max:new T.Vector3(q[0]+s[0]/2,1.1,q[1]+s[1]/2) });
    world.meshes.push(m);
  }

  // ---- ÁRBOLES orgánicos (se pican para MADERA): pinos y frondosos redondeados ----
  const trunkMat=new T.MeshStandardMaterial({color:0x5f4328,roughness:0.95,metalness:0.0});
  const leafA=new T.MeshStandardMaterial({color:0x3f7d33,roughness:1.0,metalness:0.0});
  const leafB=new T.MeshStandardMaterial({color:0x4f8a3a,roughness:1.0,metalness:0.0});
  const leafC=new T.MeshStandardMaterial({color:0x356b2c,roughness:1.0,metalness:0.0});
  function blob(geo,amp){ const p=geo.attributes.position; for(let i=0;i<p.count;i++){
      const nx=p.getX(i),ny=p.getY(i),nz=p.getZ(i); const f=1+ (Math.sin(nx*4+ny*3)*0.5+Math.sin(nz*5)*0.5)*amp;
      p.setXYZ(i,nx*f,ny*f,nz*f);} geo.computeVertexNormals(); return geo; }
  function tree(x,z,sc,broad){
    const th=(broad?2.6:3.2)*sc, tw=0.34*sc;
    const tg=new T.CylinderGeometry(tw*0.72,tw,th,10); tg.translate(0,th/2,0);
    // tronco ligeramente curvado
    const tr=new T.Mesh(tg,trunkMat); tr.position.set(x,0,z); tr.rotation.z=(Math.random()-0.5)*0.12;
    tr.castShadow=true; tr.receiveShadow=true; scene.add(tr);
    world.colliders.push({min:new T.Vector3(x-tw,0,z-tw),max:new T.Vector3(x+tw,th,z+tw)}); world.meshes.push(tr);
    const lm=[leafA,leafB,leafC][Math.floor(Math.random()*3)];
    if(broad){ // copa redondeada (varias esferas deformadas)
      for(const o of [[0,0,0,1.0],[0.5,-0.3,0.2,0.7],[-0.5,-0.2,-0.3,0.7],[0.2,0.4,-0.4,0.6]]){
        const r=(1.7*sc)*o[3]; const lf=new T.Mesh(blob(new T.SphereGeometry(r,12,10),0.18),lm);
        lf.position.set(x+o[0]*sc,th+0.3*sc+o[1]*sc,z+o[2]*sc); lf.castShadow=true; addDecor(lf); }
    } else { // pino: conos apilados irregulares
      for(let k=0;k<3;k++){ const r=(1.9-k*0.42)*sc;
        const lf=new T.Mesh(blob(new T.ConeGeometry(r,2.1*sc,9),0.08),lm);
        lf.position.set(x,th+0.1+k*1.25*sc,z); lf.rotation.y=Math.random(); lf.castShadow=true; addDecor(lf); } }
  }
  const trees=[[-18,34,1.1,1],[-24,28,0.9,0],[20,36,1.0,1],[34,20,1.1,0],[-40,10,1.0,1],[42,-8,0.95,0],
               [-12,-36,1.1,0],[14,-40,1.0,1],[-44,-26,1.0,0],[46,24,0.9,1],[8,44,1.0,0],[-6,-46,1.05,1]];
  for(const t of trees) tree(t[0],t[1],t[2],t[3]);

  // ---- ROCAS orgánicas (se pican para PIEDRA) ----
  const rockMat=new T.MeshStandardMaterial({color:0x82888f,roughness:0.95,metalness:0.04});
  const mossMat=new T.MeshStandardMaterial({color:0x4a6b3a,roughness:1.0,metalness:0.0});
  function rock(x,z,s){
    const g=new T.IcosahedronGeometry(s,2); const p=g.attributes.position; // subdividida → redondeada
    for(let i=0;i<p.count;i++){ const nx=p.getX(i),ny=p.getY(i),nz=p.getZ(i);
      const f=1+(Math.sin(nx*3.1+ny*2.3)*0.5+Math.sin(nz*2.7+nx*1.7)*0.5)*0.16; p.setXYZ(i,nx*f,ny*f*0.82,nz*f); }
    g.computeVertexNormals();
    const m=new T.Mesh(g,rockMat); m.position.set(x,s*0.62,z); m.rotation.set(Math.random(),Math.random(),Math.random());
    m.castShadow=true; m.receiveShadow=true; scene.add(m);
    const moss=new T.Mesh(new T.SphereGeometry(s*0.9,10,8,0,6.28,0,1.0),mossMat); moss.position.copy(m.position); moss.rotation.copy(m.rotation); addDecor(moss,false);
    world.colliders.push({min:new T.Vector3(x-s*0.9,0,z-s*0.9),max:new T.Vector3(x+s*0.9,s*1.3,z+s*0.9)}); world.meshes.push(m);
  }
  for(const r of [[-30,6,1.6],[-28,9,1.1],[28,-4,1.7],[31,-2,1.1],[6,28,1.5],[-8,-24,1.6],[38,38,1.8],[-42,-40,1.7]]) rock(r[0],r[1],r[2]);

  // ---- COFRES con loot (armas, curas, escudo, material) ----
  spawnChests();

  // acentos luminosos (postes neón) + luz de zona
  function post(x,z,color){
    const m=new T.Mesh(new T.CylinderGeometry(0.12,0.12,5,10),
      new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.7,roughness:0.4}));
    m.position.set(x,2.5,z); m.castShadow=false; scene.add(m);
    const pl=new T.PointLight(color,0.9,46,2); pl.position.set(x,4,z); scene.add(pl);
  }
  post(-(ARENA-14),0,0x3da5ff); post(ARENA-14,0,0xff5a4d);
  for(const dz of [3.05,-3.05]){
    const strip=new T.Mesh(new T.BoxGeometry(6.1,0.22,0.08),
      new T.MeshStandardMaterial({color:0x8fe9ff,emissive:0x3fd0ff,emissiveIntensity:1.5,roughness:0.3}));
    strip.position.set(0,3.2,dz); scene.add(strip);
  }
}

/* ---------------- Cofres (loot: armas / curas / escudo / material) ---------------- */
const chests=[];
const CHEST_SPOTS=[[0,10],[0,-10],[-20,-14],[22,14],[-34,30],[34,-30],[12,34],[-12,-34],[40,4],[-40,-4],[-6,0],[26,-18]];
const CHEST_POOL=['ak','m4','awp','ump','mp9','nova','magnum','m249','scout','famas'];
function spawnChests(){ chests.length=0; for(const s of CHEST_SPOTS) makeChest(s[0],s[1]); }
function makeChest(x,z){
  const grp=new T.Group();
  const woodD=new T.MeshStandardMaterial({color:0x6a4a28,roughness:0.6,metalness:0.15});
  const woodL=new T.MeshStandardMaterial({color:0x7d5a32,roughness:0.6,metalness:0.15});
  const gold =new T.MeshStandardMaterial({color:0xe8c24a,emissive:0x7a5610,emissiveIntensity:0.6,roughness:0.3,metalness:0.85});
  const base=new T.Mesh(new T.BoxGeometry(1.3,0.7,0.85),woodD); base.position.y=0.35; base.castShadow=true; base.receiveShadow=true; grp.add(base);
  const lidPivot=new T.Group(); lidPivot.position.set(0,0.7,-0.42); grp.add(lidPivot);
  const lid=new T.Mesh(new T.BoxGeometry(1.3,0.34,0.85),woodL); lid.position.set(0,0.17,0.42); lid.castShadow=true; lidPivot.add(lid);
  const band=new T.Mesh(new T.BoxGeometry(1.36,0.13,0.9),gold); band.position.y=0.5; grp.add(band);
  const lock=new T.Mesh(new T.BoxGeometry(0.18,0.22,0.06),gold); lock.position.set(0,0.52,0.45); grp.add(lock);
  const glow=new T.PointLight(0xffe08a,1.3,7,2); glow.position.set(0,1.5,0); grp.add(glow);
  const beam=new T.Mesh(new T.CylinderGeometry(0.05,0.05,3,8),
    new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:0.33,depthWrite:false}));
  beam.position.y=2.0; grp.add(beam);
  grp.position.set(x, terrainH(x,z), z); scene.add(grp);
  chests.push({x,z,grp,lidPivot,glow,beam,opened:false,t:Math.random()*6});
}
function nearestChest(e,range){
  let best=null,bd=range*range;
  for(const c of chests){ if(c.opened) continue; const dx=c.x-e.pos.x,dz=c.z-e.pos.z,d=dx*dx+dz*dz; if(d<bd){bd=d;best=c;} }
  return best;
}
function openChest(e){
  const c=nearestChest(e,3.2); if(!c) return false;
  c.opened=true; c.lidPivot.rotation.x=-1.9; if(c.glow) c.glow.intensity=0; if(c.beam) c.beam.visible=false;
  const wid=CHEST_POOL[Math.floor(Math.random()*CHEST_POOL.length)];
  equip(e, wid, true);
  e.hp=Math.min(e.maxhp, e.hp+40);
  e.shield=Math.min(e.shieldMax, e.shield+50);
  e.mat=Math.min(MAT_MAX, e.mat+80);
  if(e.isLocal){ updateViewmodel(); harvestFx(new T.Vector3(c.x,1.2,c.z)); centerMsg('COFRE · '+weaponById(wid).name+'  +40 vida  +50 escudo  +80 ▣',2.2); sndChest(); }
  return true;
}
function updateChests(dt){
  for(const c of chests){ if(c.opened) continue; c.t+=dt;
    c.grp.rotation.y=Math.sin(c.t*0.6)*0.08; // leve vaivén
    if(c.beam) c.beam.rotation.y+=dt*1.2;
  }
}
function resetChests(){
  for(const c of chests){ c.opened=false; c.lidPivot.rotation.x=0; if(c.glow) c.glow.intensity=1.3; if(c.beam) c.beam.visible=true; }
}

/* ---------------- Entidades / jugadores ---------------- */
// materiales de cuerpo compartidos (rendimiento)
const BM={
  camoA:new T.MeshStandardMaterial({color:0x44503c, roughness:0.88, metalness:0.05}),
  camoB:new T.MeshStandardMaterial({color:0x323a2c, roughness:0.9,  metalness:0.05}),
  dark: new T.MeshStandardMaterial({color:0x1b1f25, roughness:0.7,  metalness:0.25}),
  skin: new T.MeshStandardMaterial({color:0xc79a74, roughness:0.75}),
  glove:new T.MeshStandardMaterial({color:0x14171b, roughness:0.6,  metalness:0.1}),
  boot: new T.MeshStandardMaterial({color:0x101216, roughness:0.5,  metalness:0.3}),
  visor:new T.MeshStandardMaterial({color:0x0a0d10, roughness:0.15, metalness:0.8}),
  gun:  new T.MeshStandardMaterial({color:0x14171c, roughness:0.4,  metalness:0.85}),
  knee: new T.MeshStandardMaterial({color:0x202329, roughness:0.6,  metalness:0.2}),
};
const _teamMatCache={};
function teamMat(team){ if(_teamMatCache[team]) return _teamMatCache[team];
  const col=team===0?0x2d5f9e: team===1?0xa83a30: 0x6b7178;
  return _teamMatCache[team]=new T.MeshStandardMaterial({color:col, roughness:0.55, metalness:0.25}); }
function makeBodyMesh(team, charId){
  const grp=new T.Group(); const parts=[]; const tm=teamMat(team);
  function add(geo,mat,x,y,z,part){ const m=new T.Mesh(geo,mat); m.position.set(x,y,z); m.userData.part=part||'body'; grp.add(m); parts.push(m); return m; }
  const CY=(r1,r2,h,s)=>new T.CylinderGeometry(r1,r2,h,s||12);
  const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);
  const SP=(r,a,b)=>new T.SphereGeometry(r,a||14,b||12);
  // --- piernas (muslo, rodillera, espinilla, bota) ---
  for(const s of [1,-1]){
    add(CY(0.1,0.12,0.46), BM.camoB, 0.12*s,0.74,0,'body');
    add(SP(0.1,10,8),      BM.knee,  0.12*s,0.52,0.03,'body');
    add(CY(0.09,0.11,0.44), BM.camoA,0.12*s,0.3,0,'body');
    const bt=add(BX(0.16,0.12,0.32), BM.boot, 0.12*s,0.06,0.04,'body'); bt.position.y=0.06;
  }
  // cinturón + cadera
  add(BX(0.42,0.12,0.28), BM.dark, 0,1.0,0,'body');
  add(BX(0.44,0.2,0.28),  BM.camoA,0,1.12,0,'body');
  // torso (pecho tapered) + chaleco + cuello
  add(CY(0.24,0.21,0.42,14), BM.camoA, 0,1.42,0,'body');
  const vest=add(BX(0.46,0.42,0.3), tm, 0,1.42,0.005,'body');
  // pouches del chaleco
  add(BX(0.12,0.12,0.06), BM.dark, 0.12,1.3,0.17,'body');
  add(BX(0.12,0.12,0.06), BM.dark,-0.12,1.3,0.17,'body');
  add(BX(0.14,0.1,0.06),  BM.dark, 0,1.46,0.17,'body');
  // correas en X
  const st1=add(BX(0.05,0.5,0.02), BM.dark, 0.1,1.42,0.16,'body'); st1.rotation.z=0.35;
  const st2=add(BX(0.05,0.5,0.02), BM.dark,-0.1,1.42,0.16,'body'); st2.rotation.z=-0.35;
  // mochila
  add(BX(0.34,0.4,0.16), BM.camoB, 0,1.4,-0.22,'body');
  // hombreras
  add(SP(0.12,12,10), tm, 0.28,1.58,0,'body');
  add(SP(0.12,12,10), tm,-0.28,1.58,0,'body');
  // --- brazos a dos manos sobre el arma ---
  const uaR=add(CY(0.075,0.085,0.34), BM.camoA, 0.28,1.46,0.04,'body'); uaR.rotation.x=-1.0;
  const faR=add(CY(0.06,0.07,0.3),    BM.camoB, 0.26,1.3,0.3,'body');  faR.rotation.x=-1.45;
  add(SP(0.065,10,8), BM.glove, 0.24,1.22,0.44,'body'); // mano derecha (gatillo)
  const uaL=add(CY(0.075,0.085,0.34), BM.camoA,-0.28,1.46,0.04,'body'); uaL.rotation.x=-1.25;
  const faL=add(CY(0.06,0.07,0.34),   BM.camoB,-0.14,1.26,0.4,'body'); faL.rotation.set(-1.4,0,0.5);
  add(SP(0.065,10,8), BM.glove, 0.02,1.2,0.52,'body'); // mano izq (guardamanos)
  // --- cuello / cabeza / cara / casco ---
  add(CY(0.07,0.08,0.1), BM.skin, 0,1.66,0,'body');
  const head=add(SP(0.125,20,18), BM.skin, 0,1.78,0,'head');     // cabeza más redonda
  add(BX(0.145,0.11,0.1), BM.skin, 0,1.72,0.03,'head');          // mandíbula
  const nose=add(BX(0.03,0.045,0.035), BM.skin, 0,1.772,0.125,'head'); nose.rotation.x=0.2; // nariz
  add(BX(0.23,0.065,0.06), BM.visor, 0,1.802,0.095,'head');      // gafas/antifaz oscuro
  // casco de combate: cúpula + ala + accesorios
  const helm=add(SP(0.158,20,16), BM.dark, 0,1.83,-0.005,'head'); helm.scale.set(1.04,0.9,1.1);
  const brim=add(CY(0.165,0.175,0.045,18), BM.dark, 0,1.805,0.01,'head'); // ala del casco
  add(BX(0.09,0.055,0.07), BM.knee, 0,1.9,0.12,'head');          // montura NVG frontal
  add(BX(0.3,0.05,0.22),  BM.dark,  0,1.92,-0.01,'head');        // riel superior
  const strap=add(BX(0.02,0.14,0.02), BM.dark, 0.1,1.71,0.05,'head'); strap.rotation.z=0.15; // correa barbilla
  // --- rifle en las manos ---
  const gy=1.22, gz=0.46;
  add(BX(0.08,0.1,0.52), BM.gun, 0.05,gy,gz,'body');          // receiver
  add(CY(0.018,0.018,0.3,8), BM.gun, 0.05,gy+0.02,gz-0.4,'body').rotation.x=Math.PI/2; // cañón
  add(BX(0.06,0.17,0.08), BM.gun, 0.05,gy-0.12,gz-0.02,'body'); // cargador
  add(BX(0.05,0.09,0.2), BM.gun, 0.05,gy,gz+0.3,'body');       // culata
  grp.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
  grp.userData.parts=parts; grp.userData.head=head; grp.userData.torso=vest;
  return grp;
}

function spawnEntity(opts){
  const ch = CHARACTERS.find(c=>c.id===(opts.charId||'soldado')) || CHARACTERS[0];
  const e = {
    id: opts.id || nextId++,
    name: opts.name || ('Bot '+(nextId)),
    isBot: !!opts.isBot, isRemote: !!opts.isRemote, isLocal: !!opts.isLocal,
    team: opts.team,
    charId: ch.id, char: ch,
    maxhp: ch.hp, hp: ch.hp,
    pos: new T.Vector3(), vel: new T.Vector3(),
    yaw: opts.yaw||0, pitch:0,
    grounded:false, crouch:false, walk:false, height:1.8, eye:1.6,
    alive:true, respawnAt:0,
    kills:0, deaths:0,
    money: (opts.money!=null?opts.money:800), armor:0, helmet:false,   // economía/armadura (modo bomba)
    sprayIndex:0, lastShotT:0,                                          // control de retroceso (spray)
    weaponId: opts.weaponId || G.weaponStartId,
    mag:0, reserve:0, fireCd:0, reloadUntil:0, nextBolt:0, heat:0,
    ability:0, abilityMax: ch.ability==='dash'?4: ch.ability==='regen'?1:0,
    mat:MAT_START, buildMode:false, buildPiece:'wall',
    shield:0, shieldMax:100,
    // IA
    ai:{ target:null, repath:0, strafe:1, lastSeen:0, wp:new T.Vector3(), aimErr:new T.Vector3() },
    group:null,
    input:{ f:0,b:0,l:0,r:0, jump:false, crouch:false, walk:false, fire:false, yaw:0, pitch:0 },
  };
  equip(e, e.weaponId, true);
  e.group = makeBodyMesh(e.team, e.charId);
  e.group.visible = !e.isLocal; // el cuerpo local es invisible en 1ª persona, pero sigue siendo impactable
  scene.add(e.group);
  entities.push(e);
  return e;
}

function equip(e, wid, full){
  const w = weaponById(wid);
  e.weaponId = wid; e.weapon = w;
  if(full){ e.mag = w.mag; e.reserve = w.res; }
  e.reloadUntil = 0;
}

function spawnPointFor(team, idx){
  // extremos opuestos — SIEMPRE dentro de la zona plana (r<=46) para colisiones justas
  const side = team===1 ? 1 : -1;
  let x,z;
  if(G.mode.id==='ffa'){
    const a = Math.random()*Math.PI*2, r=rand(18,44);
    x=Math.cos(a)*r; z=Math.sin(a)*r;
  } else {
    x = side*42 + rand(-3,3);
    z = rand(-38,38);
  }
  const r=Math.hypot(x,z); if(r>46){ const s=46/r; x*=s; z*=s; }
  return new T.Vector3(x, terrainH(x,z), z);
}
function respawn(e){
  const sp = spawnPointFor(e.team);
  e.pos.copy(sp); e.vel.set(0,0,0);
  e.hp = e.maxhp; e.shield=0; e.alive=true; e.crouch=false; e.height=1.8; e.eye=1.6;
  equip(e, e.weaponId, true);
  if(e.isBot){ e.yaw = e.team===1? Math.PI:0; }
}

/* ---------------- Entrada (teclado/ratón) ---------------- */
const keys = {};
let tabDown=false;
function bindInput(){
  const cv = renderer.domElement;
  addEventListener('keydown', e=>{
    keys[e.code]=true;
    if(e.code==='Tab'){ e.preventDefault(); tabDown=true; }
    if(e.code==='Escape'){ togglePause(); }
    if(G.running && !G.paused && local && local.alive){
      if(e.code==='KeyV'){ local.buildMode=!local.buildMode; setADS(false); centerMsg(local.buildMode?'CONSTRUCCIÓN · 1 muro · 2 rampa · 3 suelo · clic coloca · clic dcho edita':'Combate',1.4); }
      else if(local.buildMode){
        if(e.code==='KeyQ'){ cyclePiece(local,1); }
        const bmap={Digit1:'wall',Digit2:'ramp',Digit3:'floor'};
        if(e.code in bmap){ local.buildPiece=bmap[e.code]; }
        if(e.code==='KeyR'||e.code==='KeyF'){ removeAimed(local); } // editar/eliminar
      } else {
        if(e.code==='KeyR') tryReload(local);
        if(e.code==='KeyG') throwGrenade(local);
        if(e.code==='KeyQ') useAbility(local);
        if(e.code==='KeyF'){ switchSlot(local, 6); centerMsg('PICO · golpea árboles, rocas y muros para conseguir material ▣',1.2); } // pico/cuchillo
        if(e.code==='KeyB' && G.mode.bomb){ csToggleBuy(); } // menú de compra (modo bomba)
        if(e.code==='KeyE'){ if(G.mode.bomb){ /* plantar/desactivar: se mantiene E, lo gestiona csRoundUpdate */ } else if(!openChest(local)) centerMsg('No hay ningún cofre cerca',0.5); } // abrir cofre
        const map={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Digit5:4,Digit6:5};
        if(e.code in map){ switchSlot(local, map[e.code]); }
      }
    }
  });
  addEventListener('keyup', e=>{ keys[e.code]=false; if(e.code==='Tab') tabDown=false; });

  cv.addEventListener('mousedown', e=>{
    if(!G.running||G.paused) return;
    if(document.pointerLockElement!==cv){ cv.requestPointerLock && cv.requestPointerLock(); return; }
    if(local && local.buildMode && local.alive){
      if(G.net.role==='client'){ try{ G.net.hostConn.send(JSON.stringify({type:e.button===0?'build':'unbuild'})); }catch(_){}; return; }
      if(e.button===0) placeBuild(local);
      if(e.button===2) removeAimed(local);
      return;
    }
    if(e.button===0) firing=true;
    if(e.button===2) setADS(true);
  });
  addEventListener('mouseup', e=>{ if(e.button===0) firing=false; if(e.button===2) setADS(false); });
  cv.addEventListener('contextmenu', e=>e.preventDefault());
  addEventListener('wheel', e=>{ if(G.running && !G.paused && local && local.buildMode){ cyclePiece(local, e.deltaY>0?1:-1); } }, {passive:true});
  addEventListener('mousemove', e=>{
    if(document.pointerLockElement!==cv || !local) return;
    local.yaw   -= e.movementX * G.sens * adsSensMul;
    local.pitch -= e.movementY * G.sens * adsSensMul;
    local.pitch = clamp(local.pitch, -1.5, 1.5);
  });
  document.addEventListener('pointerlockchange', ()=>{
    if(document.pointerLockElement!==cv && G.running && !G.over){ /* perdió lock */ }
  });
}
let firing=false, ads=false, adsSensMul=1;
function setADS(on){
  if(!local||!local.alive) return;
  const w = local.weapon;
  ads = on && !w.melee && !w.throwable;
  adsSensMul = ads ? (1/ (w.zoom||1)) : 1;
}

/* ---------------- Física de movimiento (estilo CS) ---------------- */
const GRAVITY=22, JUMP=7.6, GROUND_ACCEL=85, AIR_ACCEL=16, FRICTION=9, AIR_CAP=1.1, STOP=1.5;
function moveEntity(e, dt, wishDir, wantSpeed, wantJump){
  // fricción / aceleración sólo en plano XZ
  if(e.grounded){
    const speed = Math.hypot(e.vel.x,e.vel.z);
    if(speed>0){
      const control = speed<STOP?STOP:speed;
      let drop = control*FRICTION*dt;
      const ns = Math.max(speed-drop,0)/speed;
      e.vel.x*=ns; e.vel.z*=ns;
    }
    accel(e, wishDir, wantSpeed, GROUND_ACCEL, dt);
    if(wantJump){ e.vel.y = JUMP; e.grounded=false; }
  } else {
    accel(e, wishDir, Math.min(wantSpeed, AIR_CAP), AIR_ACCEL, dt);
  }
  collide(e, dt);
}
function accel(e, dir, wish, a, dt){
  if(wish<=0) return;
  const cur = e.vel.x*dir.x + e.vel.z*dir.z;
  const add = wish - cur;
  if(add<=0) return;
  let as = a*dt*wish;
  if(as>add) as=add;
  e.vel.x += as*dir.x; e.vel.z += as*dir.z;
}
function boxOverlapXZ(e, c, px, pz){
  const r=0.4;
  return (px+r> c.min.x && px-r< c.max.x && pz+r> c.min.z && pz-r< c.max.z);
}
const MAXSTEP=0.6;
function headroomAt(e,newFeet,H){
  for(const c of world.colliders){
    if(boxOverlapXZ(e,c,e.pos.x,e.pos.z) && newFeet < c.max.y-0.04 && newFeet+H > c.min.y+0.04) return false;
  }
  return true;
}
function collide(e, dt){
  const eps=0.03, r=0.4, H=e.height;
  // X
  e.pos.x += e.vel.x*dt;
  for(const c of world.colliders){
    if(e.pos.y < c.max.y-eps && e.pos.y+H > c.min.y+eps && boxOverlapXZ(e,c,e.pos.x,e.pos.z)){
      const step=c.max.y - e.pos.y;
      if(e.grounded && step>0 && step<=MAXSTEP && headroomAt(e,c.max.y,H)){
        e.pos.y=c.max.y; // sube el escalón
      } else {
        if(e.vel.x>0) e.pos.x = c.min.x - r; else if(e.vel.x<0) e.pos.x = c.max.x + r;
        e.vel.x=0;
      }
    }
  }
  // Z
  e.pos.z += e.vel.z*dt;
  for(const c of world.colliders){
    if(e.pos.y < c.max.y-eps && e.pos.y+H > c.min.y+eps && boxOverlapXZ(e,c,e.pos.x,e.pos.z)){
      const step=c.max.y - e.pos.y;
      if(e.grounded && step>0 && step<=MAXSTEP && headroomAt(e,c.max.y,H)){
        e.pos.y=c.max.y;
      } else {
        if(e.vel.z>0) e.pos.z = c.min.z - r; else if(e.vel.z<0) e.pos.z = c.max.z + r;
        e.vel.z=0;
      }
    }
  }
  // Y — decide aterrizar/techo según el movimiento vertical, no por "pared lateral"
  const feetBefore = e.pos.y;
  e.vel.y -= GRAVITY*dt;
  e.pos.y += e.vel.y*dt;
  e.grounded=false;
  const gh=terrainH(e.pos.x,e.pos.z);
  if(e.pos.y<gh){ e.pos.y=gh; e.vel.y=0; e.grounded=true; }
  for(const c of world.colliders){
    if(!boxOverlapXZ(e,c,e.pos.x,e.pos.z)) continue;
    if(!(e.pos.y < c.max.y && e.pos.y+H > c.min.y)) continue;
    if(e.vel.y<=0 && feetBefore >= c.max.y - 0.3){        // venía desde arriba → aterriza
      e.pos.y = c.max.y; e.vel.y=0; e.grounded=true;
    } else if(e.vel.y>0 && feetBefore+H <= c.min.y + 0.3){ // subía → golpea el techo
      e.pos.y = c.min.y - H; e.vel.y=0;
    }
    // si no, es un roce lateral: ya lo gestionó la resolución horizontal
  }
  // límites
  e.pos.x = clamp(e.pos.x, -ARENA+1, ARENA-1);
  e.pos.z = clamp(e.pos.z, -ARENA+1, ARENA-1);
}

/* ---------------- Disparo ---------------- */
function forward(e){
  return TMP.v1.set(
    Math.cos(e.pitch)*Math.sin(e.yaw),
    Math.sin(e.pitch),
    Math.cos(e.pitch)*Math.cos(e.yaw)
  ).normalize();
}
function entityEye(e){ return TMP.v2.set(e.pos.x, e.pos.y+e.eye, e.pos.z); }

function entityMeshes(except){
  const arr=[];
  for(const e of entities){ if(!e.alive||e===except||!e.group) continue;
    const ps=e.group.userData.parts||[];
    for(const m of ps){ m.userData.entity=e; arr.push(m); }
  }
  return arr;
}
function hasLOS(from, to){
  const d = TMP.v3.copy(to).sub(from); const dist=d.length(); d.normalize();
  TMP.ray.set(from, d); TMP.ray.far=dist-0.2;
  const hit = TMP.ray.intersectObjects(world.meshes,false);
  return hit.length===0;
}

/* ---------------- Audio (sintetizado en vivo, sin ficheros ni red) ---------------- */
const AUDIO={ctx:null,master:null}; let NOISEBUF=null;
function initAudio(){
  try{
    if(AUDIO.ctx){ if(AUDIO.ctx.state==='suspended') AUDIO.ctx.resume(); return; }
    const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
    AUDIO.ctx=new C();
    AUDIO.master=AUDIO.ctx.createGain(); AUDIO.master.gain.value=0.45; AUDIO.master.connect(AUDIO.ctx.destination);
    const sr=AUDIO.ctx.sampleRate, len=Math.max(1,Math.floor(sr*1.0));
    NOISEBUF=AUDIO.ctx.createBuffer(1,len,sr); const d=NOISEBUF.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    if(AUDIO.ctx.state==='suspended') AUDIO.ctx.resume();
  }catch(_){}
}
function audioDist(e){ return (e&&e.isLocal)?0:((e&&local)?e.pos.distanceTo(local.pos):0); }
function sfxVol(dist){ if(!dist) return 1; return clamp(1-dist/70,0.07,1); }
function aTone(t0,f1,f2,dur,vol,type){ const ctx=AUDIO.ctx; const o=ctx.createOscillator(); o.type=type||'sine'; o.frequency.setValueAtTime(f1,t0); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t0+dur); const g=ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0001,vol),t0); g.gain.exponentialRampToValueAtTime(0.0008,t0+dur); o.connect(g); g.connect(AUDIO.master); o.start(t0); o.stop(t0+dur*1.15); }
function aNoise(t0,cut,q,dur,vol,type){ const ctx=AUDIO.ctx; const s=ctx.createBufferSource(); s.buffer=NOISEBUF; const f=ctx.createBiquadFilter(); f.type=type||'lowpass'; f.frequency.setValueAtTime(cut,t0); f.Q.value=q||0.7; const g=ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0001,vol),t0); g.gain.exponentialRampToValueAtTime(0.0007,t0+dur); s.connect(f); f.connect(g); g.connect(AUDIO.master); s.start(t0); s.stop(t0+dur); }
function playBurst(p,dist){ const ctx=AUDIO.ctx; if(!ctx||!NOISEBUF) return; const t=ctx.currentTime, v=sfxVol(dist); aNoise(t,p.cut,p.q,p.dur,p.vol*v,p.type); aTone(t,p.thump,p.thump*0.5,p.dur*1.25,p.vol*0.85*v,'sine'); if(p.crack) aNoise(t,p.cut*2.2,1.2,p.dur*0.4,p.vol*0.5*v,'highpass'); }
function weaponSnd(w){
  if(w.pellets>1) return {dur:0.30,cut:850,q:0.4,thump:66,vol:1.0,type:'lowpass',crack:true};   // escopeta: boom grave
  if(w.dmg>60)    return {dur:0.34,cut:1500,q:0.8,thump:80,vol:1.0,type:'lowpass',crack:true};   // francotirador/magnum: estallido fuerte
  if(w.auto&&w.rpm>720) return {dur:0.075,cut:2700,q:1.0,thump:150,vol:0.5,type:'bandpass',crack:true}; // subfusil rápido
  if(w.auto)      return {dur:0.12,cut:1900,q:0.8,thump:115,vol:0.68,type:'lowpass',crack:true}; // fusil: punzante
  return {dur:0.10,cut:2300,q:1.0,thump:155,vol:0.62,type:'bandpass',crack:true};                // pistola/otros
}
function sndShot(e){ if(!AUDIO.ctx) return; playBurst(weaponSnd(e.weapon), audioDist(e)); }
function sndDry(){ if(!AUDIO.ctx) return; aNoise(AUDIO.ctx.currentTime,3000,2,0.04,0.22,'highpass'); }
function sndReload(e){ if(!AUDIO.ctx) return; const t=AUDIO.ctx.currentTime,v=sfxVol(audioDist(e)); aNoise(t,2600,2,0.05,0.3*v,'highpass'); aNoise(t+0.16,2000,2,0.05,0.28*v,'highpass'); aNoise(t+0.33,3200,2,0.05,0.26*v,'highpass'); }
function sndHit(head){ if(!AUDIO.ctx) return; const t=AUDIO.ctx.currentTime; aTone(t,head?1400:900,head?1800:1100,0.05,0.24,'square'); if(head) aTone(t+0.05,2000,2400,0.05,0.2,'square'); }
function sndKill(){ if(!AUDIO.ctx) return; const t=AUDIO.ctx.currentTime; aTone(t,600,400,0.12,0.24,'triangle'); aTone(t+0.08,900,700,0.12,0.2,'triangle'); }
function sndThunk(e){ if(!AUDIO.ctx) return; const t=AUDIO.ctx.currentTime,v=sfxVol(audioDist(e)); aNoise(t,700,0.6,0.12,0.5*v,'lowpass'); aTone(t,160,90,0.12,0.4*v,'sine'); }
function sndExplosion(pos){ if(!AUDIO.ctx) return; const t=AUDIO.ctx.currentTime, dist=local?pos.distanceTo(local.pos):0, v=sfxVol(dist); aNoise(t,500,0.5,0.6,1.0*v,'lowpass'); aTone(t,80,35,0.7,0.9*v,'sine'); aNoise(t,1800,1,0.12,0.6*v,'highpass'); }
function sndChest(){ if(!AUDIO.ctx) return; const t=AUDIO.ctx.currentTime; aNoise(t,1200,1,0.18,0.24,'bandpass'); aTone(t+0.12,700,0,0.18,0.24,'sine'); aTone(t+0.26,1046,0,0.3,0.26,'sine'); }
function sndWhoosh(){ if(!AUDIO.ctx) return; aNoise(AUDIO.ctx.currentTime,500,1.4,0.3,0.38,'bandpass'); }
// ambiente (viento) en bucle, suave, con LFO lento
let ambientNode=null;
function startAmbient(){
  if(ambientNode || !AUDIO.ctx || !NOISEBUF) return;
  try{ const ctx=AUDIO.ctx, t=ctx.currentTime;
    const src=ctx.createBufferSource(); src.buffer=NOISEBUF; src.loop=true;
    const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=380; lp.Q.value=0.3;
    const g=ctx.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(0.02,t+2.5);
    src.connect(lp); lp.connect(g); g.connect(AUDIO.master);
    const lfo=ctx.createOscillator(); lfo.type='sine'; lfo.frequency.value=0.08;
    const lfoG=ctx.createGain(); lfoG.gain.value=150; lfo.connect(lfoG); lfoG.connect(lp.frequency);
    src.start(t); lfo.start(t); ambientNode={src,g,lfo};
  }catch(_){}
}
function sndFootstep(e, sprint){ if(!AUDIO.ctx) return; const d=audioDist(e); if(d>45) return;
  const v=sfxVol(d)*(sprint?0.45:0.32)*(e.isLocal?1:0.85), t=AUDIO.ctx.currentTime;
  aNoise(t, sprint?520:400, 1.1, 0.09, v, 'lowpass'); aTone(t, 95, 55, 0.08, v*0.5, 'sine'); }
function sndLand(e, hard){ if(!AUDIO.ctx) return; const d=audioDist(e), v=sfxVol(d)*(hard?0.7:0.4), t=AUDIO.ctx.currentTime;
  aNoise(t,430,0.8,0.14,v,'lowpass'); aTone(t,80,42,0.14,v*0.7,'sine'); }
function footstepsUpdate(e, dt){ if(!AUDIO.ctx) return;
  const sp=Math.hypot(e.vel.x,e.vel.z), wasAir=e._wasAir||false;
  if(e.grounded && wasAir && e._fallV!=null && e._fallV<-3){ sndLand(e, e._fallV<-7); }
  e._wasAir=!e.grounded;
  if(!e.grounded){ e._fallV=e.vel.y; return; }
  e._fallV=null;
  if(e.walk){ e._stepDist=0; return; }                 // andar en silencio → sin pasos
  if(sp<1.2){ e._stepDist=0; return; }
  const sprint=sp>5.5, stride=e.crouch?2.4:(sprint?2.0:1.7);
  e._stepDist=(e._stepDist||0)+sp*dt;
  if(e._stepDist>=stride){ e._stepDist=0; if(!e.crouch || Math.random()<0.6) sndFootstep(e,sprint); } }
if(typeof window!=='undefined'){ window.addEventListener('pointerdown',initAudio,{passive:true}); window.addEventListener('keydown',initAudio); }

function fireWeapon(e){
  const w=e.weapon;
  if(w.throwable){ return; }
  if(e.reloadUntil>G.time) return;
  if(G.time < e.fireCd) return;
  if(w.melee){ meleeAttack(e); e.fireCd=G.time+60/(w.rpm)/1; return; }
  if(e.mag<=0){ if(e.isLocal && e.reserve<=0) sndDry(); tryReload(e); return; }
  e.mag--;
  e.fireCd = G.time + 60/w.rpm;
  e.reserve = e.reserve; // noop
  const pellets = w.pellets||1;
  const origin = entityEye(e).clone();
  // ---- SPRAY: patrón de retroceso fijo por arma (estilo CS) ----
  if(G.time - (e.lastShotT||0) > 0.3) e.sprayIndex=0;   // soltar el gatillo reinicia el patrón
  e.lastShotT = G.time;
  const rc = w.recoil || {up:0.5,side:0.4,max:3.5};
  const si = e.sprayIndex||0;
  const climb = Math.min(rc.max, si*rc.up);                                         // sube hasta el tope
  const drift = Math.sin(si*0.9)*rc.side*Math.min(1,si/4) + (si>7?rand(-rc.side,rc.side):0); // deriva lateral
  e.sprayIndex = si+1;
  const fyaw = e.yaw + drift*DEG, fpit = e.pitch + climb*DEG;                        // el disparo sube y deriva
  const baseDir = new T.Vector3(Math.cos(fpit)*Math.sin(fyaw), Math.sin(fpit), Math.cos(fpit)*Math.cos(fyaw));
  // retroceso visual local (la cámara acompaña: hay que tirar hacia abajo para controlar el spray)
  if(e.isLocal){ const kick=w.dmg>60?0.055:0.016; camKick += kick; local.pitch += (w.auto?climb*DEG*0.5:kick*0.5); recoilT=1; shots++; vmRecoil=Math.min(1, vmRecoil+(w.dmg>60?0.9:0.42)); }
  // ---- PRECISIÓN: quieto = preciso · correr/saltar = impreciso · agachado y ADS mejoran ----
  const speed = Math.hypot(e.vel.x,e.vel.z);
  const airMul = (e.grounded===false) ? 3.2 : 1;
  const moveMul = 1 + clamp(speed/6,0,1)*2.4;
  const adsMul = (e===local && ads) ? 0.3 : 1;
  const crouchMul = e.crouch ? 0.6 : 1;
  const spreadMul = (adsMul * moveMul * airMul * crouchMul * (1 + (e.heat||0)*0.4)) / (e.char.acc||1);
  e.heat = Math.min(2.2, (e.heat||0) + (w.auto? (w.rpm>700?0.10:0.08) : 0.05));
  const accArray=[];
  for(let p=0;p<pellets;p++){
    const sp = (w.spread||1) * spreadMul * DEG;
    const dir = baseDir.clone();
    dir.x += rand(-sp,sp); dir.y += rand(-sp,sp); dir.z += rand(-sp,sp); dir.normalize();
    const hit = castBullet(e, origin, dir, w.range);
    accArray.push(hit);
  }
  muzzleFlash(e, origin, baseDir);
  sndShot(e);
  if(e.isLocal){ ejectCasing(e); muzzleSmoke(origin, baseDir); }
  if(w.mag && e.mag===0){ /* auto nada */ }
}
function castBullet(shooter, origin, dir, range){
  TMP.ray.set(origin, dir); TMP.ray.far=range;
  const targets = entityMeshes(shooter).concat(world.meshes);
  const hits = TMP.ray.intersectObjects(targets,false);
  let end = origin.clone().addScaledVector(dir, range);
  if(hits.length){
    const h=hits[0]; end = h.point.clone();
    const ent = h.object.userData.entity;
    if(ent){
      const head = h.object.userData.part==='head';
      // zonas estilo CS: cabeza x4 (letal), cuerpo x1
      let dmg = shooter.weapon.dmg * (head?4.0:1.0);
      // caída por distancia para escopeta
      if(shooter.weapon.pellets>1){ dmg *= clamp(1 - h.distance/ (shooter.weapon.range*1.3), 0.25, 1); }
      // caída por distancia general (suave) para que el daño a larga distancia baje algo
      else if(shooter.weapon.range){ dmg *= clamp(1 - Math.max(0,h.distance-shooter.weapon.range*0.6)/(shooter.weapon.range*1.6), 0.55, 1); }
      dealDamage(ent, dmg, shooter, head);
      impactFx(h.point, dir, true, shooter.isLocal);
    } else if(h.object.userData.buildRef){
      damageBuild(h.object.userData.buildRef, shooter.weapon.dmg);
      impactFx(h.point, dir, false, shooter.isLocal);
    } else {
      impactFx(h.point, dir, false, shooter.isLocal);
    }
  }
  tracer(origin, end);
  return end;
}
function meleeAttack(e){
  const origin=entityEye(e), dir=forward(e);
  TMP.ray.set(origin,dir); TMP.ray.far=KNIFE.range+0.9;
  // 1) golpear a un enemigo si está a tiro
  const eh=TMP.ray.intersectObjects(entityMeshes(e),false);
  if(eh.length && eh[0].distance<=KNIFE.range){ const ent=eh[0].object.userData.entity; if(ent){ dealDamage(ent, KNIFE.dmg, e, false); if(e.isLocal) sndThunk(e); return; } }
  // 2) PICAR estructuras/construcciones → materiales (estilo Fortnite)
  const sh=TMP.ray.intersectObjects(world.meshes,false);
  if(sh.length && sh[0].distance<=KNIFE.range+0.9){
    const obj=sh[0].object; let gain=16;
    if(obj.userData.buildRef){ damageBuild(obj.userData.buildRef, 60); gain=10; } // picar una construcción
    e.mat=Math.min(MAT_MAX, e.mat+gain);
    if(e.isLocal){ harvestFx(sh[0].point); centerMsg('+'+gain+' ▣  ('+Math.floor(e.mat)+')',0.4); sndThunk(e); }
  }
}

function dealDamage(target, dmg, attacker, head){
  if(!target.alive) return;
  const sameTeam = G.mode.teams && target.team===attacker.team && target!==attacker;
  if(sameTeam && !G.friendlyFire) return;
  if(target.shield>0){ const a=Math.min(target.shield,dmg); target.shield-=a; dmg-=a; } // el escudo (habilidad) absorbe primero
  // ---- ARMADURA estilo CS: el kevlar amortigua el cuerpo; el casco, la cabeza ----
  if(!head && target.armor>0){
    const toArmor = dmg*0.5;              // el chaleco aguanta la mitad
    if(toArmor <= target.armor){ target.armor -= toArmor; dmg = dmg*0.5; }
    else { const uncovered = toArmor - target.armor; target.armor = 0; dmg = dmg*0.5 + uncovered; } // chaleco roto: lo que sobra pasa a vida
  } else if(head && target.helmet && target.armor>0){
    dmg *= 0.75; target.armor = Math.max(0, target.armor-15); if(target.armor===0) target.helmet=false; // el casco amortigua algo
  }
  target.hp -= dmg;
  if(attacker.isLocal){ showHit(head); sndHit(head); }
  if(target.isLocal){ damageFlash(); registerDamageDir(target, attacker); }
  if(target.hp<=0){ killEntity(target, attacker, sameTeam); }
}
function killEntity(target, attacker, sameTeam){
  target.alive=false; target.deaths++;
  target.respawnAt = G.time + (G.mode.id==='1v1'?1.5:2.2);
  if(target.group) target.group.visible=false;
  if(attacker && attacker!==target){
    if(sameTeam){ attacker.kills--; if(G.mode.bomb) attacker.money=Math.max(0,(attacker.money||0)-300); }
    else {
      attacker.kills++;
      if(G.mode.bomb){ attacker.money=Math.min(16000,(attacker.money||0)+ (attacker.weaponId==='cuchillo'?1500:(attacker.weaponId==='awp'?100:300))); } // recompensa por baja (estilo CS)
      else addScore(attacker.team);
    }
  }
  killfeed(attacker, target, sameTeam);
  if(attacker && attacker.isLocal && !sameTeam) sndKill();
  if(target.isLocal){ centerMsg('Te han eliminado', 1.5); clearDamageDirs(); }
  if(G.mode.bomb){ if(typeof csOnKill==='function') csOnKill(target, attacker); }
  else checkWin();
}
function addScore(team){
  if(!G.mode.teams){ return; } // FFA usa kills individuales; marcador por jugador
  if(team===0) G.scores.A++; else G.scores.B++;
}

/* ---------------- Recarga / cambio / granada / habilidad ---------------- */
function tryReload(e){
  const w=e.weapon; if(w.melee||w.throwable) return;
  if(e.reloadUntil>G.time) return;
  if(e.mag>=w.mag || e.reserve<=0) return;
  e.reloadUntil = G.time + w.reload;
  sndReload(e);
  if(e.isLocal) centerMsg('Recargando…',0.6);
  setTimeout(()=>{ // aplica al terminar (solo refleja estado, el gate es reloadUntil)
  }, w.reload*1000);
  e._reloadTarget = true;
}
function finishReloads(e){
  if(e._reloadTarget && e.reloadUntil<=G.time){
    const w=e.weapon; const need=w.mag-e.mag; const take=Math.min(need,e.reserve);
    e.mag+=take; e.reserve-=take; e._reloadTarget=false;
  }
}
function switchSlot(e, slot){
  // encuentra arma del jugador en ese slot (sencillo: usa el set por defecto)
  const w = WEAPONS.find(w=>w.slot===slot);
  if(slot===6){ equip(e,'cuchillo',true); if(e.isLocal){ updateViewmodel(); setADS(false);} return; }
  if(w){ equip(e, w.id, true); if(e.isLocal){ updateViewmodel(); setADS(false);} }
}
function throwGrenade(e){
  // granada simple: explosión diferida en la mira a cierta distancia
  const origin=entityEye(e).clone(), dir=forward(e).clone();
  const g = new T.Mesh(new T.SphereGeometry(0.18,8,8), new T.MeshLambertMaterial({color:0x2f6b3a}));
  g.position.copy(origin); scene.add(g);
  const vel = dir.multiplyScalar(22); vel.y+=4;
  grenades.push({mesh:g, pos:origin.clone(), vel, t:G.time+1.6, owner:e});
}
const grenades=[];
function updateGrenades(dt){
  for(let i=grenades.length-1;i>=0;i--){
    const gr=grenades[i];
    gr.vel.y-=GRAVITY*dt;
    gr.pos.addScaledVector(gr.vel,dt);
    { const gy=terrainH(gr.pos.x,gr.pos.z)+0.18;
      if(gr.pos.y<gy){ gr.pos.y=gy; gr.vel.y*=-0.4; gr.vel.x*=0.7; gr.vel.z*=0.7; } }
    gr.mesh.position.copy(gr.pos);
    if(G.time>=gr.t){ explode(gr); scene.remove(gr.mesh); grenades.splice(i,1); }
  }
}
function explode(gr){
  sndExplosion(gr.pos);
  explosionFx(gr.pos);
  for(const e of entities){ if(!e.alive) continue;
    const d = e.pos.distanceTo(gr.pos);
    if(d<GRENADE.radius){
      const dmg = GRENADE.dmg*(1-d/GRENADE.radius);
      dealDamage(e, dmg, gr.owner, G.mode.teams && e.team===gr.owner.team);
    }
  }
}
function useAbility(e){
  if(e.char.ability==='dash' && e.ability>=e.abilityMax){
    const d=forward(e); e.vel.x+=d.x*14; e.vel.z+=d.z*14; e.ability=0; if(e.isLocal) sndWhoosh();
    if(e.isLocal) centerMsg('¡Impulso!',0.6);
  }
}

/* ---------------- Construcción / edición ---------------- */
const builds=[]; const occupied=new Set();
let ghost=null, ghostOk=false, ghostData=null;
function cardinal(yaw){ const fx=Math.sin(yaw), fz=Math.cos(yaw); return Math.abs(fx)>Math.abs(fz)?[Math.sign(fx)||1,0]:[0,Math.sign(fz)||1]; }
function teamTint(team){ return team===0?0x4a6a8e: team===1?0x8e5a4a: 0x7d8794; }
function regMeshCollider(mesh, bobj){
  mesh.castShadow=true; mesh.receiveShadow=true;
  scene.add(mesh);
  const bb=new T.Box3().setFromObject(mesh);
  const col={min:bb.min.clone(), max:bb.max.clone()};
  world.colliders.push(col); world.meshes.push(mesh);
  mesh.userData.buildRef=bobj;
  bobj.meshes.push(mesh); bobj.colliders.push(col);
}
function pieceKey(type,cx,cz,baseY,dir){ return type+'|'+cx+'|'+cz+'|'+baseY+'|'+dir[0]+','+dir[1]; }
function makeBuildPiece(type,cx,cz,baseY,dir,team){
  const col=teamTint(team);
  const mat=new T.MeshStandardMaterial({color:col, roughness:0.5, metalness:0.45});
  const S=BUILD_S;
  const bobj={type,team,hp:BUILD[type].hp,maxhp:BUILD[type].hp,meshes:[],colliders:[],key:pieceKey(type,cx,cz,baseY,dir)};
  if(type==='floor'){
    const m=new T.Mesh(new T.BoxGeometry(S,0.3,S),mat); m.position.set(cx,baseY+0.15,cz); regMeshCollider(m,bobj);
  } else if(type==='wall'){
    const sx=dir[0]!==0?0.3:S, sz=dir[0]!==0?S:0.3;
    const m=new T.Mesh(new T.BoxGeometry(sx,S,sz),mat); m.position.set(cx,baseY+S/2,cz); regMeshCollider(m,bobj);
    // marco
    const edge=new T.Mesh(new T.BoxGeometry(sx*1.02,0.12,sz*1.02),new T.MeshStandardMaterial({color:0x2a2f36,roughness:0.4,metalness:0.6}));
    edge.position.set(cx,baseY+S,cz); regMeshCollider(edge,bobj);
  } else if(type==='ramp'){
    const n=6, sh=S/n;
    for(let i=0;i<n;i++){
      const top=baseY+(i+1)*sh;
      let m;
      if(dir[0]!==0){
        const x=cx + dir[0]*(-S/2 + (i+0.5)*sh);
        m=new T.Mesh(new T.BoxGeometry(sh,top-baseY,S),mat); m.position.set(x,(baseY+top)/2,cz);
      } else {
        const z=cz + dir[1]*(-S/2 + (i+0.5)*sh);
        m=new T.Mesh(new T.BoxGeometry(S,top-baseY,sh),mat); m.position.set(cx,(baseY+top)/2,z);
      }
      regMeshCollider(m,bobj);
    }
  }
  builds.push(bobj); occupied.add(bobj.key);
  return bobj;
}
function buildTarget(e){
  const dir=cardinal(e.yaw);
  const fwd=new T.Vector3(Math.sin(e.yaw),0,Math.cos(e.yaw));
  const ax=e.pos.x+fwd.x*BUILD_S, az=e.pos.z+fwd.z*BUILD_S;
  const cx=Math.round(ax/BUILD_S)*BUILD_S, cz=Math.round(az/BUILD_S)*BUILD_S;
  const baseY=Math.max(0, Math.round(e.pos.y/BUILD_S)*BUILD_S);
  return {dir,cx,cz,baseY};
}
function ensureGhost(){
  if(ghost) return;
  ghost=new T.Mesh(new T.BoxGeometry(1,1,1), new T.MeshBasicMaterial({color:0x44d07b,transparent:true,opacity:0.33,depthWrite:false}));
  ghost.visible=false; scene.add(ghost);
}
function updateGhost(e){
  ensureGhost();
  if(!e.buildMode){ ghost.visible=false; return; }
  const t=buildTarget(e); const S=BUILD_S;
  ghostData={type:e.buildPiece, ...t};
  ghost.visible=true;
  if(e.buildPiece==='floor'){ ghost.scale.set(S,0.3,S); ghost.position.set(t.cx,t.baseY+0.15,t.cz); }
  else if(e.buildPiece==='wall'){ const sx=t.dir[0]!==0?0.3:S, sz=t.dir[0]!==0?S:0.3; ghost.scale.set(sx,S,sz); ghost.position.set(t.cx,t.baseY+S/2,t.cz); }
  else { ghost.scale.set(S,S,S); ghost.position.set(t.cx,t.baseY+S/2,t.cz); }
  const key=pieceKey(e.buildPiece,t.cx,t.cz,t.baseY,t.dir);
  ghostOk = e.mat>=BUILD[e.buildPiece].cost && !occupied.has(key);
  ghost.material.color.setHex(ghostOk?0x44d07b:0xff5a4d);
}
function placeBuild(e){
  if(!e.buildMode) return;
  const t=buildTarget(e); const type=e.buildPiece; const cost=BUILD[type].cost;
  const key=pieceKey(type,t.cx,t.cz,t.baseY,t.dir);
  if(e.mat<cost){ if(e.isLocal) centerMsg('Sin material',0.5); return; }
  if(occupied.has(key)){ if(e.isLocal) centerMsg('Ya hay una pieza ahí',0.5); return; }
  makeBuildPiece(type,t.cx,t.cz,t.baseY,t.dir,e.team);
  e.mat-=cost;
}
function removeAimed(e){
  const origin=entityEye(e).clone(), dir=forward(e).clone();
  TMP.ray.set(origin,dir); TMP.ray.far=9;
  const meshes=[]; for(const b of builds) for(const m of b.meshes) meshes.push(m);
  const hits=TMP.ray.intersectObjects(meshes,false);
  if(hits.length){ const b=hits[0].object.userData.buildRef; if(b){ destroyBuild(b); e.mat=Math.min(MAT_MAX,e.mat+MAT_REFUND); } }
}
function damageBuild(b,dmg){ b.hp-=dmg; if(b.hp<=0) destroyBuild(b); }
function destroyBuild(b){
  for(const m of b.meshes){ scene.remove(m); if(m.geometry)m.geometry.dispose(); const i=world.meshes.indexOf(m); if(i>=0)world.meshes.splice(i,1); }
  for(const c of b.colliders){ const i=world.colliders.indexOf(c); if(i>=0)world.colliders.splice(i,1); }
  occupied.delete(b.key);
  const bi=builds.indexOf(b); if(bi>=0) builds.splice(bi,1);
  if(b.meshes[0]) explosionFxSmall(b.meshes[0].position);
}
function clearBuilds(){ for(const b of builds.slice()) destroyBuild(b); builds.length=0; occupied.clear(); }
function cyclePiece(e,dir){ let i=BUILD_ORDER.indexOf(e.buildPiece); i=(i+dir+BUILD_ORDER.length)%BUILD_ORDER.length; e.buildPiece=BUILD_ORDER[i]; }
function explosionFxSmall(p){ const s=new T.Sprite(new T.SpriteMaterial({color:0xcfd6de,transparent:true,opacity:0.8,depthWrite:false})); s.position.copy(p); s.scale.set(1.5,1.5,1.5); scene.add(s); fx.push({o:s,die:G.time+0.2,fade:true}); }

/* ---------------- Efectos ---------------- */
const fx=[];
function tracer(a,b){
  const geo=new T.BufferGeometry().setFromPoints([a,b]);
  const line=new T.Line(geo, new T.LineBasicMaterial({color:0xfff2a0,transparent:true,opacity:0.9}));
  scene.add(line); fx.push({o:line, die:G.time+0.06, fade:true});
}
function muzzleFlash(e,origin,dir){
  const s=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0xffd37a,transparent:true,opacity:0.95,depthWrite:false}));
  s.position.copy(origin).addScaledVector(dir,0.85); s.scale.set(0.5,0.5,0.5);
  scene.add(s); fx.push({o:s,die:G.time+0.06,fade:true,fadeK:16});
}
function explosionFx(p){
  const s=new T.Sprite(new T.SpriteMaterial({color:0xffa23a,transparent:true,opacity:0.95,depthWrite:false}));
  s.position.copy(p); s.scale.set(6,6,6); scene.add(s); fx.push({o:s,die:G.time+0.35,fade:true,grow:true});
}
function harvestFx(p){
  const s=new T.Sprite(new T.SpriteMaterial({color:0x9ff0b0,transparent:true,opacity:0.95,depthWrite:false}));
  s.position.copy(p); s.scale.set(0.8,0.8,0.8); scene.add(s); fx.push({o:s,die:G.time+0.18,fade:true,grow:true});
}
// textura de humo/fogonazo redonda y suave (gradiente radial → bordes transparentes)
function makePuffTex(){ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d');
  const rg=g.createRadialGradient(32,32,1,32,32,32); rg.addColorStop(0,'rgba(255,255,255,1)'); rg.addColorStop(0.45,'rgba(255,255,255,0.45)'); rg.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=rg; g.fillRect(0,0,64,64); return new T.CanvasTexture(c); }
const PUFF_TEX=makePuffTex();
// casquillo (vaina) — geometría/material compartidos para no asignar por disparo
const CASING_GEO=new T.CylinderGeometry(0.014,0.014,0.052,6);
const CASING_MAT=new T.MeshStandardMaterial({color:0xd8a43e,metalness:0.9,roughness:0.35}); CASING_MAT._shared=true;
function ejectCasing(e){
  const eye=entityEye(e).clone(), yaw=e.yaw;
  const rx=-Math.cos(yaw), rz=Math.sin(yaw), fxd=Math.sin(yaw), fzd=Math.cos(yaw);
  const m=new T.Mesh(CASING_GEO,CASING_MAT);
  m.position.set(eye.x+rx*0.22+fxd*0.35, eye.y-0.12, eye.z+rz*0.22+fzd*0.35);
  m.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3); m.castShadow=false; scene.add(m);
  const vel=new T.Vector3(rx*2.6+fxd*0.3+rand(-0.3,0.3), 1.9+rand(-0.2,0.5), rz*2.6+fzd*0.3+rand(-0.3,0.3));
  const spin=new T.Vector3(rand(-20,20),rand(-20,20),rand(-20,20));
  fx.push({o:m, die:G.time+1.4, vel, grav:20, spin});
}
function muzzleSmoke(origin,dir){
  const s=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0x9299a0,transparent:true,opacity:0.2,depthWrite:false}));
  s.position.copy(origin).addScaledVector(dir,1.7); s.position.y+=0.03; s.scale.set(0.28,0.28,0.28); scene.add(s);
  fx.push({o:s, die:G.time+0.4, fade:true, fadeK:0.9, maxOp:0.17, grow:true, growRate:1.2, drift:new T.Vector3(dir.x*0.3+rand(-0.3,0.3),0.55,dir.z*0.3+rand(-0.3,0.3))});
}
// impacto de bala: chispas + polvo + marca en superficies; salpicadura en enemigos
function impactFx(point, dir, isEntity, mine){
  if(isEntity){
    const s=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0xbf2a22,transparent:true,opacity:0.8,depthWrite:false}));
    s.position.copy(point); s.scale.set(0.28,0.28,0.28); scene.add(s);
    fx.push({o:s,die:G.time+0.25,fade:true,fadeK:3.2,maxOp:0.8,grow:true,growRate:0.8});
    for(let i=0;i<4;i++){ const d=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0x8a1a14,transparent:true,opacity:0.9,depthWrite:false}));
      d.position.copy(point); d.scale.set(0.06,0.06,0.06); scene.add(d);
      fx.push({o:d,die:G.time+0.32,vel:new T.Vector3(rand(-2,2),rand(0.5,2.6),rand(-2,2)),grav:14,fade:true,fadeK:3,maxOp:0.9}); }
    return;
  }
  const back=dir.clone().multiplyScalar(-1);
  const dust=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0xb8a98c,transparent:true,opacity:0.55,depthWrite:false}));
  dust.position.copy(point).addScaledVector(dir,-0.04); dust.scale.set(0.16,0.16,0.16); scene.add(dust);
  fx.push({o:dust,die:G.time+0.35,fade:true,fadeK:1.5,maxOp:0.55,grow:true,growRate:1.0});
  const nSpark=mine?4:2;
  for(let i=0;i<nSpark;i++){ const sp=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0xffe08a,transparent:true,opacity:1,depthWrite:false}));
    sp.position.copy(point).addScaledVector(dir,-0.05); sp.scale.set(0.05,0.05,0.05); scene.add(sp);
    fx.push({o:sp,die:G.time+0.25,vel:new T.Vector3(back.x*2+rand(-2,2),rand(1,3),back.z*2+rand(-2,2)),grav:16,fade:true,fadeK:4,maxOp:1}); }
  if(mine){ const mk=new T.Sprite(new T.SpriteMaterial({map:PUFF_TEX,color:0x17140f,transparent:true,opacity:0.0,depthWrite:false}));
    mk.position.copy(point).addScaledVector(dir,-0.03); mk.scale.set(0.15,0.15,0.15); scene.add(mk);
    fx.push({o:mk,die:G.time+4,fade:true,fadeK:0.14,maxOp:0.5}); }
}
function updateFx(){
  const now=G.time;
  for(let i=fx.length-1;i>=0;i--){ const f=fx[i];
    if(now>=f.die){ scene.remove(f.o); if(f.o.geometry && !f.o.geometry._shared) f.o.geometry.dispose(); if(f.o.material && !f.o.material._shared) f.o.material.dispose(); fx.splice(i,1); continue; }
    const k=(f.die-now);
    const dt=(f._t!=null)?Math.min(0.05, now-f._t):0; f._t=now;
    if(f.vel){ f.vel.y-=(f.grav!=null?f.grav:22)*dt; f.o.position.addScaledVector(f.vel,dt);
      const gy=terrainH(f.o.position.x,f.o.position.z)+0.03;
      if(f.o.position.y<gy){ f.o.position.y=gy; f.vel.y*=-0.35; f.vel.x*=0.6; f.vel.z*=0.6; if(f.spin) f.spin.multiplyScalar(0.5); } }
    if(f.drift){ f.o.position.addScaledVector(f.drift,dt); }
    if(f.spin){ f.o.rotation.x+=f.spin.x*dt; f.o.rotation.y+=f.spin.y*dt; f.o.rotation.z+=f.spin.z*dt; }
    if(f.fade && f.o.material){ f.o.material.opacity = clamp(k*(f.fadeK||14),0,(f.maxOp!=null?f.maxOp:0.95)); }
    else if(f.o.material && f.o.material.opacity!=null && !f.vel && !f.spin){ f.o.material.opacity = clamp(k*14,0,0.95); }
    if(f.grow){ if(f.growRate!=null){ const s=f.o.scale.x+f.growRate*dt; f.o.scale.set(s,s,s); } else { const sc=6+(0.35-k)*20; f.o.scale.set(sc,sc,sc); } }
  }
}

/* ---------------- IA de bots ---------------- */
function findEnemy(e){
  let best=null,bd=1e9;
  for(const o of entities){ if(o===e||!o.alive) continue;
    if(G.mode.teams && o.team===e.team) continue;
    const d=e.pos.distanceTo(o.pos);
    if(d<bd){ bd=d; best=o; }
  }
  return best;
}
function botThink(e, dt){
  if(G.mode.bomb && typeof CS!=='undefined' && CS.active){ csBotObjective(e,dt); return; } // IA de objetivo (plantar/defender/desactivar)
  const ai=e.ai;
  if(!ai.prevPos) ai.prevPos=e.pos.clone();
  const movedFrame=e.pos.distanceTo(ai.prevPos); ai.prevPos.copy(e.pos);
  ai.stuckT = ai.stuckT||0;
  // objetivo
  if(G.time>ai.repath || !ai.target || !ai.target.alive){
    ai.target = findEnemy(e);
    ai.repath = G.time + rand(0.4,1.0);
    ai.strafe = Math.random()<0.5?1:-1;
    if(!ai.target){ ai.wp.set(rand(-ARENA+8,ARENA-8),0,rand(-ARENA+8,ARENA-8)); }
  }
  const inp=e.input; inp.f=inp.b=inp.l=inp.r=0; inp.jump=false; inp.fire=false;
  let aimPos=null, see=false;
  if(ai.target){
    const tEye=TMP.v1.set(ai.target.pos.x,ai.target.pos.y+1.3,ai.target.pos.z).clone();
    const myEye=entityEye(e).clone();
    see = hasLOS(myEye,tEye);
    const dist=e.pos.distanceTo(ai.target.pos);
    // mirar al objetivo
    const to=TMP.v1.copy(ai.target.pos).sub(e.pos);
    e.yaw = Math.atan2(to.x,to.z);
    e.pitch = Math.atan2((ai.target.pos.y+1.3)-(e.pos.y+e.eye), Math.hypot(to.x,to.z));
    if(see){
      ai.lastSeen=G.time;
      // moverse: mantener distancia según arma, con strafe
      const ideal = e.weapon.range>200?30: e.weapon.pellets>1?6:16;
      if(dist>ideal+4) inp.f=1; else if(dist<ideal-4) inp.b=1;
      if(Math.random()<0.02) ai.strafe*=-1;
      inp.l = ai.strafe>0?1:0; inp.r = ai.strafe>0?0:1;
      // puntería HUMANA: falla por distancia, por tu movimiento y con bamboleo; además tarda en reaccionar
      const tv=Math.hypot(ai.target.vel.x,ai.target.vel.z);
      const base=(1.25-G.difficulty);                      // Fácil .65 · Normal .4 · Difícil .15
      const err=base*(0.09 + dist*0.0038 + tv*0.02);       // radianes de error (más lejos/más rápido → más fallo)
      ai.wob=clamp((ai.wob||0)+rand(-4,4)*dt,-1,1);         // bamboleo lento del "pulso"
      if(!ai.seeStart) ai.seeStart=G.time;                 // cuándo empezó a verte (tiempo de reacción)
      const reacted=(G.time-ai.seeStart) > (0.5-G.difficulty*0.3);
      const canFire = dist < e.weapon.range && reacted;
      if(canFire && Math.random() < (0.3+G.difficulty*0.3)){
        const oy=e.yaw, op=e.pitch;
        e.yaw  += rand(-err,err) + ai.wob*err*0.7;
        e.pitch+= rand(-err,err)*0.8;
        fireWeapon(e);
        e.yaw=oy; e.pitch=op;
      }
      if(e.mag<=0) tryReload(e);
      if(Math.random()<0.004 && e.grounded) inp.jump=true;
    } else {
      ai.seeStart=0; // te perdió de vista → reinicia el tiempo de reacción
      // ir hacia el último visto
      const to2=TMP.v1.set(ai.target.pos.x-e.pos.x,0,ai.target.pos.z-e.pos.z);
      e.yaw=Math.atan2(to2.x,to2.z); inp.f=1;
    }
  } else {
    const to=TMP.v1.set(ai.wp.x-e.pos.x,0,ai.wp.z-e.pos.z);
    if(to.length()<2){ ai.repath=0; } else { e.yaw=Math.atan2(to.x,to.z); inp.f=1; }
  }
  // anti-atasco: si quiere moverse pero no avanza, salta y cambia de rumbo
  const wantsMove = inp.f||inp.b||inp.l||inp.r;
  if(wantsMove && e.grounded && movedFrame < 0.012){ ai.stuckT += dt; } else { ai.stuckT = 0; }
  if(ai.stuckT > 0.3){
    e.yaw += (ai.strafe>0?1:-1)*0.8;
    inp.f=1; inp.b=0; inp.l = ai.strafe>0?1:0; inp.r = ai.strafe>0?0:1; inp.jump = true;
    ai.strafe *= -1; ai.stuckT = 0; ai.repath = 0;
  }
  // movimiento desde input
  applyInputMovement(e, dt);
}
function applyInputMovement(e, dt){
  const inp=e.input;
  const sinY=Math.sin(e.yaw), cosY=Math.cos(e.yaw);
  const fx2=(inp.f-inp.b), sx=(inp.r-inp.l);
  const wish=TMP.v1.set(sinY*fx2 - cosY*sx, 0, cosY*fx2 + sinY*sx);
  const len=Math.hypot(wish.x,wish.z);
  if(len>0){ wish.x/=len; wish.z/=len; }
  let base = 7*e.char.speed;
  if(e.crouch) base=2.6*e.char.speed; else if(e.walk) base=3.4*e.char.speed;
  moveEntity(e, dt, wish, len>0?base:0, inp.jump);
}

/* ---------------- Jugador local ---------------- */
function updateLocal(dt){
  if(!local) return;
  if(!local.alive) return;
  const inp=local.input;
  const frozen = G.mode.bomb && typeof CS!=='undefined' && csFrozen();   // congelado en la fase de compra
  if(G.mode.bomb) local.wantAction = !!keys['KeyE'];                      // mantener E = plantar / desactivar
  inp.f=(!frozen&&keys['KeyW'])?1:0; inp.b=(!frozen&&keys['KeyS'])?1:0; inp.l=(!frozen&&keys['KeyA'])?1:0; inp.r=(!frozen&&keys['KeyD'])?1:0;
  const wantJump = !frozen && keys['Space'] && local.grounded;
  local.crouch = !!keys['ControlLeft']||!!keys['ControlRight'];
  local.walk = !!keys['ShiftLeft']||!!keys['ShiftRight'];
  local.height = local.crouch?1.2:1.8;
  local.eye = local.crouch?1.0:1.6;
  const sinY=Math.sin(local.yaw), cosY=Math.cos(local.yaw);
  const f=(inp.f-inp.b), s=(inp.r-inp.l);
  const wish=TMP.v1.set(sinY*f-cosY*s,0,cosY*f+sinY*s);
  const len=Math.hypot(wish.x,wish.z); if(len>0){wish.x/=len;wish.z/=len;}
  let base=7*local.char.speed;
  if(local.crouch) base=2.6*local.char.speed; else if(local.walk) base=3.4*local.char.speed;
  moveEntity(local, dt, wish, len>0?base:0, wantJump);
  if(!frozen && firing && local.alive) fireWeapon(local);
  finishReloads(local);
}

/* ---------------- Cámara / viewmodel ---------------- */
let camKick=0, recoilT=0, shots=0, viewmodel=null, bobT=0;
const VMAT={
  metal:  new T.MeshStandardMaterial({color:0x14171c, roughness:0.52, metalness:0.75}),
  metal2: new T.MeshStandardMaterial({color:0x23272e, roughness:0.58, metalness:0.65}),
  poly:   new T.MeshStandardMaterial({color:0x1c2026, roughness:0.72, metalness:0.1}),
  poly2:  new T.MeshStandardMaterial({color:0x2a2e34, roughness:0.7,  metalness:0.12}),
  wood:   new T.MeshStandardMaterial({color:0x5a3a22, roughness:0.8,  metalness:0.05}),
  glow:   new T.MeshStandardMaterial({color:0xff3b30, emissive:0xff3b30, emissiveIntensity:2.2, roughness:0.4}),
  glass:  new T.MeshStandardMaterial({color:0x0a2030, roughness:0.15, metalness:0.6}),
  lens:   new T.MeshStandardMaterial({color:0x9fd6ff, transparent:true, opacity:0.12, roughness:0.06, metalness:0.0, depthWrite:false}),
  blade:  new T.MeshStandardMaterial({color:0xcfd6de, roughness:0.2, metalness:0.95}),
};
// tubo HUECO (sin tapas) para ópticas: se ve a través
function vtube(r,h,mat,x,y,z){ const m=new T.Mesh(new T.CylinderGeometry(r,r,h,18,1,true),mat); m.position.set(x,y,z); m.rotation.x=Math.PI/2; return m; }
function vb(w,h,d,mat,x,y,z,rx,ry,rz){ const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); if(rx)m.rotation.x=rx; if(ry)m.rotation.y=ry; if(rz)m.rotation.z=rz; return m; }
function vcyl(r,h,mat,x,y,z,rx,seg){ const m=new T.Mesh(new T.CylinderGeometry(r,r,h,seg||14),mat); m.position.set(x,y,z); m.rotation.x=(rx!=null?rx:Math.PI/2); return m; }
function vcone(r,h,mat,x,y,z){ const m=new T.Mesh(new T.CylinderGeometry(r*0.6,r,h,14),mat); m.position.set(x,y,z); m.rotation.x=Math.PI/2; return m; }
function railSlots(mat,x,y,z,len,n){ const g=new T.Group(); for(let i=0;i<n;i++){ g.add(vb(0.052,0.012,0.012,mat,x,y,z-len/2+ i*(len/n))); } return g; }
function triggerGuard(mat,x,y,z){ const t=new T.Mesh(new T.TorusGeometry(0.035,0.01,8,16,Math.PI*1.3),mat); t.position.set(x,y-0.02,z); t.rotation.set(Math.PI/2,0,0.3); return t; }
function redDot(){ const d=new T.Mesh(new T.SphereGeometry(0.008,8,8),VMAT.glow); return d; }
function buildGunModel(w){
  const g=new T.Group(); const slot=w.slot;
  if(w.melee){
    g.add(vb(0.02,0.045,0.34,VMAT.blade,0,0,-0.18));                 // hoja
    g.add(vb(0.028,0.055,0.03,VMAT.blade,0,0,0.0));                  // guarda
    g.add(vb(0.035,0.055,0.14,VMAT.poly,0,0,0.08));                  // mango
    g.userData.muzzle=new T.Vector3(0,0,-0.35); return g;
  }
  if(w.throwable){ g.add(new T.Mesh(new T.SphereGeometry(0.06,14,12),VMAT.metal2));
    g.add(vcyl(0.02,0.05,VMAT.metal,0,0.07,0)); g.add(vb(0.03,0.02,0.03,VMAT.metal,0.03,0.07,0));
    g.userData.muzzle=new T.Vector3(0,0,-0.1); return g; }
  // material de cuerpo/mobiliario teñido con el color propio del arma (distingue cada una)
  const bodyMat=new T.MeshStandardMaterial({color:(w.col!=null?w.col:0x1c2026), roughness:0.62, metalness:0.38});
  const furnMat=new T.MeshStandardMaterial({color:(w.col!=null?w.col:0x22262c), roughness:0.72, metalness:0.2});
  // --- comunes: empuñadura inclinada, guardamonte, gatillo ---
  const grip=vb(0.055,0.19,0.07,furnMat,0,-0.12,0.05); grip.rotation.x=0.34; g.add(grip);
  g.add(triggerGuard(VMAT.metal2,0,-0.02,-0.02));
  g.add(vb(0.012,0.04,0.015,VMAT.metal,0,-0.03,-0.02));              // gatillo

  if(slot===2){ // PISTOLA
    g.add(vb(0.052,0.085,0.34,VMAT.metal,0,0.03,-0.1));              // corredera
    g.add(vb(0.046,0.05,0.33,bodyMat,0,-0.01,-0.1));                 // armazón
    g.add(railSlots(VMAT.metal2,0,0.078,-0.12,0.12,5));              // serraciones
    g.add(vcyl(0.011,0.06,VMAT.metal,0,0.03,-0.28));                 // cañón
    g.add(vb(0.012,0.02,0.012,VMAT.metal,0,0.085,-0.24));            // punto de mira
    g.add(vb(0.04,0.14,0.055,VMAT.poly2,0,-0.13,0.03));              // cargador
    g.userData.muzzle=new T.Vector3(0,0.03,-0.31);
    g.userData.sight=new T.Vector3(0,0.085,-0.18);
  } else if(slot===1){ // SUBFUSIL
    g.add(vb(0.066,0.1,0.36,bodyMat,0,0,-0.04));                     // cuerpo
    g.add(vb(0.05,0.06,0.2,furnMat,0,0.0,-0.24));                    // guardamanos
    g.add(railSlots(VMAT.metal,0,0.055,-0.1,0.3,8));                 // riel superior
    g.add(vcyl(0.015,0.16,VMAT.metal,0,0.0,-0.3));                   // cañón
    g.add(vcone(0.03,0.06,VMAT.metal,0,0.0,-0.4));                   // bocacha
    g.add(vb(0.046,0.17,0.085,VMAT.metal2,0,-0.14,0.03,0.18));       // cargador
    const st=vb(0.03,0.07,0.18,VMAT.metal,0,0.0,0.2); g.add(st);     // culata plegable
    g.add(vb(0.028,0.045,0.05,VMAT.poly2,0,0.075,0.0));              // alza
    g.userData.muzzle=new T.Vector3(0,0.0,-0.44);
    g.userData.sight=new T.Vector3(0,0.075,-0.05);
  } else if(slot===0){ // FUSIL DE ASALTO
    g.add(vb(0.07,0.1,0.5,bodyMat,0,0,-0.02));                       // receiver
    g.add(vb(0.056,0.06,0.28,furnMat,0,-0.005,-0.3));               // guardamanos
    g.add(railSlots(VMAT.metal,0,0.058,-0.28,0.3,9));                // riel
    g.add(vcyl(0.015,0.3,VMAT.metal,0,0.0,-0.44));                   // cañón
    g.add(vcone(0.032,0.07,VMAT.metal,0,0.0,-0.6));                  // bocacha
    g.add(vb(0.018,0.05,0.02,VMAT.metal,0,0.07,-0.55));              // punto de mira
    const mag=vb(0.05,0.2,0.1,VMAT.metal2,0,-0.16,0.0,0.28); g.add(mag); // cargador curvo
    g.add(vb(0.048,0.09,0.24,furnMat,0,-0.01,0.3));                  // culata
    g.add(vb(0.02,0.06,0.05,VMAT.metal,0.07,0.02,-0.05));            // palanca de carga
    // óptica red-dot HUECA (se ve a través) + lente transparente + punto rojo
    g.add(vb(0.05,0.028,0.05,VMAT.metal2,0,0.082,-0.1));             // montura baja
    g.add(vtube(0.032,0.09,VMAT.metal,0,0.112,-0.1));               // carcasa hueca del visor
    const lens=new T.Mesh(new T.CircleGeometry(0.03,20),VMAT.lens); lens.position.set(0,0.112,-0.062); g.add(lens);
    const dot=redDot(); dot.position.set(0,0.112,-0.085); g.add(dot);
    g.userData.muzzle=new T.Vector3(0,0.0,-0.62);
    g.userData.sight=new T.Vector3(0,0.112,-0.1);
  } else if(slot===3){ // FRANCOTIRADOR
    g.add(vb(0.066,0.095,0.58,bodyMat,0,0,0.02));                    // cuerpo
    g.add(vcyl(0.014,0.5,VMAT.metal,0,0.0,-0.52));                   // cañón largo
    g.add(vcone(0.03,0.08,VMAT.metal,0,0.0,-0.78));                  // freno de boca
    g.add(vb(0.048,0.17,0.085,VMAT.metal2,0,-0.13,-0.02));           // cargador
    g.add(vb(0.05,0.1,0.32,furnMat,0,-0.02,0.38));                   // culata
    g.add(vb(0.055,0.07,0.1,furnMat,0,0.06,0.34));                   // apoyo mejilla
    // mira telescópica
    g.add(vcyl(0.045,0.3,VMAT.metal,0,0.12,-0.1,Math.PI/2));
    g.add(vcyl(0.052,0.05,VMAT.metal,0,0.12,-0.25,Math.PI/2));       // campana
    const lens=new T.Mesh(new T.CircleGeometry(0.042,16),VMAT.glass); lens.position.set(0,0.12,0.055); g.add(lens);
    g.add(vb(0.02,0.04,0.02,VMAT.metal,0,0.085,-0.02));              // torreta
    g.userData.muzzle=new T.Vector3(0,0.0,-0.82);
    g.userData.sight=new T.Vector3(0,0.12,-0.1);
  } else if(slot===4){ // ESCOPETA
    g.add(vb(0.075,0.095,0.5,bodyMat,0,0,0.0));                      // cuerpo
    g.add(vcyl(0.024,0.44,VMAT.metal,0,0.03,-0.3));                  // cañón grueso
    g.add(vcyl(0.02,0.34,VMAT.metal2,0,-0.025,-0.26));              // guardamanos/tubo
    g.add(railSlots(VMAT.metal2,0,-0.045,-0.26,0.3,6));              // estrías del pump
    g.add(vb(0.06,0.1,0.24,furnMat,0,-0.02,0.3));                    // culata
    g.add(vb(0.016,0.03,0.02,VMAT.metal,0,0.08,-0.48));             // punto de mira
    g.userData.muzzle=new T.Vector3(0,0.03,-0.54);
    g.userData.sight=new T.Vector3(0,0.08,-0.2);
  } else { // AMETRALLADORA
    g.add(vb(0.088,0.12,0.58,bodyMat,0,0,-0.02));                    // cuerpo
    g.add(vcyl(0.02,0.42,VMAT.metal,0,0.02,-0.44));                  // cañón
    g.add(vcone(0.036,0.08,VMAT.metal,0,0.02,-0.64));               // bocacha
    g.add(railSlots(VMAT.metal,0,0.07,-0.1,0.34,10));               // riel
    g.add(vb(0.15,0.17,0.2,VMAT.metal2,0,-0.15,0.04));              // caja de munición
    g.add(vb(0.05,0.1,0.24,furnMat,0,-0.01,0.32));                  // culata
    g.add(vb(0.02,0.1,0.02,VMAT.metal,0.03,-0.14,-0.44,0,0,0.3));   // bípode
    g.add(vb(0.02,0.1,0.02,VMAT.metal,-0.03,-0.14,-0.44,0,0,-0.3));
    g.add(vb(0.05,0.026,0.05,VMAT.metal2,0,0.078,-0.08));          // montura
    g.add(vtube(0.03,0.08,VMAT.metal,0,0.1,-0.08));                // visor hueco (se ve a través)
    const mdot=redDot(); mdot.position.set(0,0.1,-0.07); g.add(mdot);
    g.userData.muzzle=new T.Vector3(0,0.02,-0.66);
    g.userData.sight=new T.Vector3(0,0.1,-0.08);
  }
  // acentos propios de cada arma (silueta reconocible)
  if(w.id==='magnum'){ g.add(vcyl(0.038,0.085,VMAT.metal2,0,0.0,-0.05,Math.PI/2)); }   // tambor del revólver
  else if(w.id==='m4'){ g.add(vb(0.022,0.05,0.22,VMAT.metal,0,0.088,0.03)); }           // asa de transporte M4
  else if(w.id==='famas'){ g.add(vb(0.03,0.07,0.17,bodyMat,0,0.1,0.02)); }              // asa alta FAMAS
  else if(w.id==='awp'){ g.add(vcyl(0.013,0.22,VMAT.metal,0,0.0,-0.95)); }              // cañón extralargo AWP
  else if(w.id==='ump'){ g.add(vb(0.05,0.075,0.12,bodyMat,0,0,0.13)); }                 // cuerpo más largo UMP
  else if(w.id==='m249'){ g.add(vcyl(0.024,0.11,VMAT.metal2,0,0.0,0.0,Math.PI/2)); }    // tapa de alimentación
  else if(w.id==='scout'){ g.add(vcyl(0.011,0.14,VMAT.metal,0,0.0,-0.82)); }            // cañón fino Scout
  return g;
}
let vmRecoil=0, vmSwayX=0, vmSwayY=0, lastYaw=0, lastPitch=0;
function updateViewmodel(){
  if(viewmodel){ camera.remove(viewmodel); }
  viewmodel=new T.Group();
  const gm=buildGunModel(local.weapon);
  gm.scale.setScalar(1.0);
  gm.position.set(0.17,-0.17,-0.28);
  gm.rotation.y=-0.04;
  viewmodel.add(gm);
  viewmodel.userData.gm=gm;
  camera.add(viewmodel);
}
function updateCamera(dt){
  if(!local) return;
  entityEye(local);
  camera.position.set(local.pos.x, local.pos.y+local.eye, local.pos.z);
  // recoil / kick
  if(recoilT>0){ recoilT=Math.max(0,recoilT-dt*8); }
  const pitch = local.pitch + camKick;
  camKick *= Math.pow(0.001,dt); if(camKick<0.0003) camKick=0;
  const dir=new T.Vector3(Math.cos(pitch)*Math.sin(local.yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(local.yaw));
  camera.lookAt(camera.position.x+dir.x, camera.position.y+dir.y, camera.position.z+dir.z);
  // FOV ADS
  const targetFov = ads? 75/(local.weapon.zoom||1) : 78;
  camera.fov += (targetFov-camera.fov)*clamp(dt*12,0,1); camera.updateProjectionMatrix();
  // viewmodel: balanceo + sway + retroceso
  if(viewmodel && viewmodel.userData.gm){
    const gm=viewmodel.userData.gm;
    const sp=Math.hypot(local.vel.x,local.vel.z);
    bobT+=dt*(sp*1.1+1.6);
    const dyaw=local.yaw-lastYaw, dpitch=local.pitch-lastPitch; lastYaw=local.yaw; lastPitch=local.pitch;
    vmSwayX += (clamp(-dyaw*1.6,-0.05,0.05)-vmSwayX)*clamp(dt*9,0,1);
    vmSwayY += (clamp(dpitch*1.6,-0.05,0.05)-vmSwayY)*clamp(dt*9,0,1);
    vmRecoil = Math.max(0, vmRecoil - dt*5);
    const moving = sp>0.6?1:0.25;
    const swayK = ads?0.22:1;                         // ADS: mira estable, apenas balanceo
    const bx=Math.sin(bobT)*0.006*moving*swayK, by=Math.cos(bobT*2)*0.005*moving*swayK;
    let tx,ty,tz;
    if(ads){
      // alinea la MIRA (encima del arma) al centro de la pantalla → se ve POR la mira
      const sy=(gm.userData.sight?gm.userData.sight.y:0.09);
      tx = 0 + (vmSwayX+bx)*0.3;
      ty = -sy - 0.004 + (vmSwayY+by)*0.3 - vmRecoil*0.02;  // la óptica queda en el centro, el arma debajo
      tz = -0.17 + vmRecoil*0.05;                           // distancia cómoda (sin tapar la vista)
    } else {
      tx = 0.17 + vmSwayX + bx;
      ty = -0.17 + vmSwayY + by - vmRecoil*0.02;
      tz = -0.28 + vmRecoil*0.06;
    }
    const k=clamp(dt*14,0,1);
    gm.position.x+=(tx-gm.position.x)*k; gm.position.y+=(ty-gm.position.y)*k; gm.position.z+=(tz-gm.position.z)*k;
    gm.rotation.x=vmRecoil*0.5;
    const ry = ads?0:-0.04; gm.rotation.y += (ry-gm.rotation.y)*k; // ADS: arma recta
    // animación de recarga: el arma baja y se inclina (sacar/meter cargador)
    if(local.reloadUntil>G.time && local._reloadTarget){
      const rtot=local.weapon.reload||1, prog=clamp(1-(local.reloadUntil-G.time)/rtot,0,1), amt=Math.sin(prog*Math.PI);
      gm.position.y-=amt*0.13; gm.position.z+=amt*0.045; gm.position.x-=amt*0.02;
      gm.rotation.x+=amt*0.7; gm.rotation.z=amt*0.5;
    } else { gm.rotation.z += (0-gm.rotation.z)*k; }
    const scope = ads && (local.weapon.zoom||1)>=1.8;
    const optic = ads && !scope;
    gm.visible=!scope;
    const sc=$('scope'); if(sc) sc.style.display=scope?'block':'none';
    const ad=$('aimdot'); if(ad) ad.style.display=optic?'block':'none';
    const ch=$('crosshair');
    if(ch){ ch.style.opacity=(scope||optic)?'0':'1';
      const spd=Math.hypot(local.vel.x,local.vel.z)>2.2?1.5:1;
      const bloom=(local.crouch?0.7:1)*spd*(1+(local.heat||0)*0.6);
      ch.style.transform='translate(-50%,-50%) scale('+clamp(bloom,0.6,3).toFixed(2)+')'; }
  }
}

/* ---------------- Render de otras entidades ---------------- */
function updateBodies(){
  for(const e of entities){
    if(!e.group) continue;
    e.group.visible = e.alive && !e.isLocal; // el local nunca se dibuja
    if(!e.alive) continue;
    e.group.position.set(e.pos.x,e.pos.y,e.pos.z);
    e.group.rotation.y = e.yaw;
    const sc=e.crouch?0.7:1; e.group.scale.y=sc;
  }
}

/* ---------------- Barras de vida (DOM proyectadas) ---------------- */
let barPool=[];
function ensureBars(n){
  while(barPool.length<n){
    const el=document.createElement('div'); el.className='hpbar3d';
    el.style.cssText='position:absolute;width:52px;height:7px;transform:translate(-50%,-50%);background:rgba(0,0,0,.55);border:1px solid #000;border-radius:3px;overflow:hidden;pointer-events:none;display:none;z-index:2';
    const fill=document.createElement('i'); fill.style.cssText='display:block;height:100%;background:#44d07b';
    el.appendChild(fill); document.getElementById('hud').appendChild(el); barPool.push(el);
  }
}
function updateBars(){
  ensureBars(entities.length);
  let bi=0;
  const myEye = local?entityEye(local).clone():null;
  for(const e of entities){
    if(e.isLocal||!e.alive){ continue; }
    const el=barPool[bi++]; if(!el) break;
    let show=true;
    if(G.mode.teams && local && e.team!==local.team){
      // enemigos solo si hay línea de visión
      show = myEye? hasLOS(myEye, TMP.v1.set(e.pos.x,e.pos.y+1.5,e.pos.z)) : false;
    } else if(!G.mode.teams && local){
      show = myEye? hasLOS(myEye, TMP.v1.set(e.pos.x,e.pos.y+1.5,e.pos.z)) : false;
    }
    if(!show){ el.style.display='none'; continue; }
    const p=TMP.v2.set(e.pos.x,e.pos.y+2.15,e.pos.z); p.project(camera);
    if(p.z>1){ el.style.display='none'; continue; }
    const x=(p.x*0.5+0.5)*innerWidth, y=(-p.y*0.5+0.5)*innerHeight;
    el.style.display='block'; el.style.left=x+'px'; el.style.top=y+'px';
    const fr=clamp(e.hp/e.maxhp,0,1);
    const fill=el.firstChild; fill.style.width=(fr*100)+'%';
    fill.style.background = fr>0.5?'#44d07b':fr>0.25?'#ffcf5c':'#ff5a4d';
    el.style.borderColor = (G.mode.teams? (e.team===0?'#3da5ff':'#ff5a4d') : '#fff');
  }
  for(;bi<barPool.length;bi++) barPool[bi].style.display='none';
}

/* ---------------- HUD ---------------- */
const $=id=>document.getElementById(id);
function updateHUD(){
  if(!local) return;
  const hpf=clamp(local.hp/local.maxhp,0,1);
  $('hpfill').style.width=(hpf*100)+'%';
  $('hpfill').style.background = hpf>0.5?'linear-gradient(90deg,#3bd07b,#8fe9a9)':hpf>0.25?'linear-gradient(90deg,#e0a93a,#ffd37a)':'linear-gradient(90deg,#d0453b,#ff8a7a)';
  $('hpnum').textContent=Math.max(0,Math.ceil(local.hp));
  $('shieldfill').style.width=(clamp(local.shield/local.shieldMax,0,1)*100)+'%';
  $('charname').textContent=local.char.name;
  // aviso de cofre cercano
  { const cp=$('chestprompt'); if(cp){ cp.style.display = (local.alive && nearestChest(local,3.2))?'block':'none'; } }
  $('weaponname').textContent=local.weapon.name;
  $('mag').textContent= local.weapon.melee||local.weapon.throwable?'∞':local.mag;
  $('reserve').textContent= local.weapon.melee||local.weapon.throwable?'':local.reserve;
  // abilidad
  if(local.abilityMax>0){ $('ability').style.display='block'; $('abilityname').textContent=local.char.desc||'Habilidad';
    $('abilityfill').style.width=(clamp(local.ability/local.abilityMax,0,1)*100)+'%'; }
  else $('ability').style.display='none';
  // marcador
  if(G.mode.teams){ $('scoreA').textContent=G.scores.A; $('scoreB').textContent=G.scores.B; }
  else { // FFA: líder
    let topA=0,topB=0; for(const e of entities){ if(e.team===(local?local.team:-1)) topA=Math.max(topA,e.kills); }
    $('scoreA').textContent=local?local.kills:0; $('scoreB').textContent=Math.max(...entities.map(e=>e.kills),0);
    document.querySelector('.t-a .lbl').textContent='TÚ'; document.querySelector('.t-b .lbl').textContent='TOP';
  }
  const rem=Math.max(0,G.mode.timeLimit - G.matchTime);
  $('timer').textContent = String(Math.floor(rem/60)).padStart(2,'0')+':'+String(Math.floor(rem%60)).padStart(2,'0');
  // construcción
  let bh=$('buildhud');
  if(!bh){ bh=document.createElement('div'); bh.id='buildhud';
    bh.style.cssText='position:absolute;left:50%;bottom:92px;transform:translateX(-50%);text-align:center;font-size:13px;color:#cfe8ff;pointer-events:none;text-shadow:0 1px 3px #000';
    $('hud').appendChild(bh); }
  const matTxt='▣ '+Math.floor(local.mat);
  if(local.buildMode){ const names={wall:'Muro',ramp:'Rampa',floor:'Suelo'};
    bh.innerHTML='<b style="color:#44d07b">CONSTRUIR</b> · '+names[local.buildPiece]+' · '+matTxt+
      ' <span style="color:#8da0b5">(rueda/Q cambia · clic coloca · clic dcho edita · V salir)</span>'; }
  else { bh.innerHTML=matTxt+' <span style="color:#8da0b5">· V construir</span>'; }
}
let hitT=0;
function showHit(head){ const h=$('hitmarker'); h.style.opacity='1'; h.style.borderColor=head?'#ff5a4d':'#fff'; hitT=G.time+0.12; }
function damageFlash(){ const v=$('damage-vignette'); v.style.boxShadow='inset 0 0 160px 50px rgba(255,40,30,.5)'; setTimeout(()=>v.style.boxShadow='inset 0 0 160px 40px rgba(255,40,30,0)',120); }
/* ---- Indicador de dirección del daño (flechas rojas hacia el atacante) ---- */
let dmgDirs=[];
function dmgDirAngle(target, attacker){ // 0 = de frente · + = a la derecha · ±π = por detrás
  const dx=attacker.pos.x-target.pos.x, dz=attacker.pos.z-target.pos.z;
  if(Math.abs(dx)<1e-4 && Math.abs(dz)<1e-4) return null;
  const y=target.yaw;
  const f = dx*Math.sin(y) + dz*Math.cos(y);   // componente hacia delante
  const r = dx*(-Math.cos(y)) + dz*Math.sin(y); // componente hacia la derecha de cámara
  return Math.atan2(r, f);
}
function registerDamageDir(target, attacker){
  if(!target.isLocal || !attacker || attacker===target || !attacker.pos) return;
  const ang=dmgDirAngle(target, attacker); if(ang==null) return;
  const cont=$('dmgdir'); if(!cont) return;
  for(const d of dmgDirs){ // fusiona con un indicador cercano que siga activo
    let diff=ang-d.ang; while(diff>Math.PI)diff-=2*Math.PI; while(diff<-Math.PI)diff+=2*Math.PI;
    if(Math.abs(diff)<0.4){ d.ang+=diff*0.5; d.born=G.time; d.until=G.time+1.5; d.hits=Math.min(3,(d.hits||1)+1); return; }
  }
  if(dmgDirs.length>=6){ dmgDirs.sort((a,b)=>a.until-b.until); const old=dmgDirs.shift(); if(old.el&&old.el.parentNode) old.el.remove(); }
  const el=document.createElement('div'); el.className='ddir'; cont.appendChild(el);
  dmgDirs.push({ang, born:G.time, until:G.time+1.5, hits:1, el});
}
function updateDamageDirs(){
  if(!dmgDirs.length) return;
  for(let i=dmgDirs.length-1;i>=0;i--){
    const d=dmgDirs[i], left=d.until-G.time;
    if(left<=0){ if(d.el&&d.el.parentNode) d.el.remove(); dmgDirs.splice(i,1); continue; }
    const age=G.time-d.born;
    const op=Math.min(Math.min(1,age/0.08), Math.min(1,left/0.7)); // aparición rápida + desvanecido al final
    const sc=1+0.28*Math.max(0,1-age/0.22)+0.1*(d.hits-1);          // pulso al recibir el golpe
    d.el.style.opacity=op.toFixed(3);
    d.el.style.transform='rotate('+(d.ang*180/Math.PI).toFixed(1)+'deg) scale('+sc.toFixed(3)+')';
  }
}
function clearDamageDirs(){ for(const d of dmgDirs){ if(d.el&&d.el.parentNode) d.el.remove(); } dmgDirs.length=0; }
let msgT=0;
function centerMsg(t,dur){ const m=$('centermsg'); m.textContent=t; m.style.opacity='1'; msgT=G.time+(dur||1.2); }
function killfeed(a,b,ff){
  const kf=$('killfeed'); const d=document.createElement('div'); d.className='kf';
  const an=a?('<b class="'+(a.team===0?'a':'b')+'">'+(a.isLocal?'Tú':a.name)+'</b>'):'';
  const bn='<b class="'+(b.team===0?'a':'b')+'">'+(b.isLocal?'Tú':b.name)+'</b>';
  d.innerHTML = an+' ▸ '+bn+(ff?' <small>(amigo)</small>':'');
  kf.appendChild(d); setTimeout(()=>d.remove(),4000);
  while(kf.children.length>5) kf.removeChild(kf.firstChild);
}

/* ---------------- Radar ---------------- */
function drawRadar(){
  const c=$('radar'), ctx=c.getContext('2d'); ctx.clearRect(0,0,160,160);
  ctx.fillStyle='rgba(20,28,38,.6)'; ctx.fillRect(0,0,160,160);
  const sc=150/(ARENA*2);
  const cx=80, cy=80;
  // rotar según yaw del jugador para "arriba = adelante"
  const a=local?-local.yaw:0;
  function tp(x,z){ const dx=(x-(local?local.pos.x:0)), dz=(z-(local?local.pos.z:0)); const rx=dx*Math.cos(a)-dz*Math.sin(a); const rz=dx*Math.sin(a)+dz*Math.cos(a); return [cx+rx*sc, cy+rz*sc]; }
  for(const e of entities){ if(!e.alive||e.isLocal) continue;
    const show = (G.mode.teams && local && e.team===local.team) || (local && hasLOS(entityEye(local).clone(), TMP.v1.set(e.pos.x,e.pos.y+1.5,e.pos.z)));
    if(!show) continue;
    const [px,py]=tp(e.pos.x,e.pos.z); ctx.fillStyle = e.team===0?'#3da5ff':e.team===1?'#ff5a4d':'#ccc';
    ctx.beginPath(); ctx.arc(px,py,3,0,7); ctx.fill();
  }
  ctx.fillStyle='#ffcf5c'; ctx.beginPath(); ctx.moveTo(cx,cy-6); ctx.lineTo(cx-4,cy+4); ctx.lineTo(cx+4,cy+4); ctx.closePath(); ctx.fill();
}

/* ---------------- Marcador (Tab) ---------------- */
function drawScoreboard(){
  const show = tabDown && G.running;
  $('scoreboard').classList.toggle('hidden', !show);
  if(!show) return;
  $('sbScoreA').textContent=G.scores.A; $('sbScoreB').textContent=G.scores.B;
  const mk=(arr)=> arr.sort((x,y)=>y.kills-x.kills).map(e=>`<tr class="${e.isLocal?'me':''}"><td>${e.isLocal?'Tú':e.name}</td><td class="k">${e.kills}</td><td class="d">${e.deaths}</td></tr>`).join('');
  if(G.mode.teams){
    $('sbTableA').innerHTML=mk(entities.filter(e=>e.team===0));
    $('sbTableB').innerHTML=mk(entities.filter(e=>e.team===1));
  } else {
    $('sbTableA').innerHTML=mk(entities.slice());
    $('sbTableB').innerHTML='';
  }
}

/* ---------------- Partida: setup / win ---------------- */
function startMatch(){
  // limpia
  for(const e of entities){ if(e.group) scene.remove(e.group); }
  entities.length=0; grenades.length=0; nextId=1;
  for(const f of fx){ scene.remove(f.o); } fx.length=0;
  clearBuilds(); if(ghost) ghost.visible=false;
  resetChests();
  G.scores.A=0; G.scores.B=0; G.matchTime=0; G.over=false;

  // local
  local = spawnEntity({ isLocal:true, team:0, charId:G.charId, weaponId:G.weaponStartId, name:'Tú' });
  respawn(local);
  updateViewmodel();

  // bots
  const teams = G.mode.teams;
  const total = G.mode.id==='1v1'?1 : (G.mode.bomb? Math.max(4,G.botCount) : G.botCount); // bomba: mínimo 4 para que haya ataque y defensa
  const names=['Vega','Nox','Kilo','Zeta','Río','Lima','Bravo','Yuma','Tala','Duna','Faro','Nilo'];
  if(G.mode.id==='1v1'){
    // Duelo 1v1: SIN bots. El rival es tu amigo que entra en tu sala (online).
  } else if(teams){
    // reparte exacto: la mitad en tu equipo (0), el resto en el enemigo (1). 0 = ninguno
    const allies=Math.floor(total/2), enemies=total-allies;
    let n=0;
    for(let i=0;i<allies;i++){ const b=spawnEntity({isBot:true,team:0,charId:pickChar(),weaponId:pickWeapon(),name:names[n++%names.length]}); respawn(b); }
    for(let i=0;i<enemies;i++){ const b=spawnEntity({isBot:true,team:1,charId:pickChar(),weaponId:pickWeapon(),name:names[n++%names.length]}); respawn(b); }
  } else {
    for(let i=0;i<total;i++){ const b=spawnEntity({isBot:true,team:100+i,charId:pickChar(),weaponId:pickWeapon(),name:names[i%names.length]}); respawn(b); }
    local.team=200; // propio
  }

  if(G.net.role==='host'){ for(const conn of G.net.conns){ spawnClientEntity(conn); sendStart(conn); } }
  G.running=true; G.paused=false;
  $('menu').classList.add('hidden'); $('endscreen').classList.add('hidden');
  $('hud').classList.remove('hidden');
  // modo bomba: activa rondas/economía/compra y muestra los sitios A/B; en otros modos los oculta
  if(typeof CS!=='undefined'){ CS.active=false; csShowSites(!!G.mode.bomb);
    const bar=$('csbar'); if(bar) bar.classList.toggle('hidden', !G.mode.bomb);
    const mm=$('csmoney'); if(mm) mm.classList.toggle('hidden', !G.mode.bomb);
    if($('csC4')) $('csC4').textContent=''; csCloseBuy(); }
  renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock();
  if(G.mode.bomb){ csStart(); }
  else if(G.mode.id==='1v1' && (G.net.role!=='host' || G.net.conns.length===0))
    centerMsg('1 vs 1 · crea una sala para que entre tu amigo (sin bots)', 3.2);
  else centerMsg(G.mode.name, 1.6);
}
function pickChar(){ return CHARACTERS[Math.floor(Math.random()*CHARACTERS.length)].id; }
function pickWeapon(){ const pool=['ak','m4','mp9','ump','famas','nova','awp','m249','scout']; return pool[Math.floor(Math.random()*pool.length)]; }

function checkWin(){
  if(G.over) return;
  let winner=null;
  if(G.mode.teams){
    if(G.scores.A>=G.mode.killLimit) winner='A';
    else if(G.scores.B>=G.mode.killLimit) winner='B';
  } else {
    const top=entities.slice().sort((a,b)=>b.kills-a.kills)[0];
    if(top && top.kills>=G.mode.killLimit) winner=top;
  }
  if(winner) endMatch(winner);
}
function endMatch(winner){
  G.over=true; G.running=false;
  document.exitPointerLock && document.exitPointerLock();
  let title, html;
  if(G.mode.teams){
    const you = local.team===0?'A':'B';
    title = (winner===you)?'¡VICTORIA!':'DERROTA';
    html = `<div class="win">AZUL ${G.scores.A} — ${G.scores.B} ROJO</div>`;
  } else {
    title = (winner===local)?'¡VICTORIA!':'FIN';
    const rank=entities.slice().sort((a,b)=>b.kills-a.kills).slice(0,5)
      .map((e,i)=>`${i+1}. ${e.isLocal?'<b>Tú</b>':e.name} — ${e.kills}`).join('<br>');
    html = rank;
  }
  $('endTitle').textContent=title; $('endScores').innerHTML=html;
  $('hud').classList.add('hidden'); $('endscreen').classList.remove('hidden');
}

function togglePause(){
  if(!G.running) return;
  G.paused=!G.paused;
  if(G.paused){ document.exitPointerLock && document.exitPointerLock(); centerMsg('Pausa — Esc para seguir',99); }
  else { $('centermsg').style.opacity='0'; renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock(); }
}

/* ---------------- Bucle principal ---------------- */
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),0.05);
  G.time+=dt;
  if(G.running && !G.paused && !G.over){
    if(G.net.role==='client'){
      // El host es autoritativo: el cliente solo recoge entrada, apunta localmente y la envía
      clientInputTick(dt);
      if(local && local.alive){ updateGhost(local); } else if(ghost) ghost.visible=false;
      netTick(dt);
      if(local && local.alive) footstepsUpdate(local,dt);
      if(AUDIO.ctx) startAmbient();
    } else {
      if(G.mode.bomb){
        csRoundUpdate(dt);   // rondas, fase de compra, C4, plantar/desactivar (controla los respawns)
      } else {
        G.matchTime+=dt;
        if(G.matchTime>=G.mode.timeLimit){ // tiempo agotado
          if(G.mode.teams) endMatch(G.scores.A>=G.scores.B?'A':'B');
          else endMatch(entities.slice().sort((a,b)=>b.kills-a.kills)[0]);
        }
        for(const e of entities){ if(!e.alive && G.time>=e.respawnAt){ respawn(e); } }
      }
      for(const e of entities){ if(!e.alive) continue;
        if(e.char.ability==='regen'){ e.hp=Math.min(e.maxhp, e.hp+6*dt); }
        if(e.char.ability==='dash'){ e.ability=Math.min(e.abilityMax, e.ability+dt); }
        e.heat=Math.max(0,(e.heat||0)-dt*2.0);
        finishReloads(e);
      }
      for(const e of entities){ if(e.isBot && e.alive) botThink(e,dt); }
      updateLocal(dt);
      for(const e of entities){ if(e.alive) footstepsUpdate(e,dt); }  // pasos + aterrizajes
      if(AUDIO.ctx) startAmbient();
      if(local && local.alive){ local.mat=Math.min(MAT_MAX, local.mat+MAT_REGEN*dt); updateGhost(local); }
      else if(ghost) ghost.visible=false;
      updateGrenades(dt);
      updateChests(dt);
      netTick(dt);
    }
  }
  // hitmarker fade
  if(hitT && G.time>hitT){ $('hitmarker').style.opacity='0'; hitT=0; }
  if(msgT && G.time>msgT){ $('centermsg').style.opacity='0'; msgT=0; }
  updateDamageDirs();

  updateCamera(dt);
  updateBodies();
  updateFx();
  if(G.running){ updateHUD(); updateBars(); drawRadar(); drawScoreboard(); }
  if(G.running && G.mode.bomb && typeof CS!=='undefined' && CS.active) csUpdateHUD();
  renderer.render(scene,camera);
}

/* ---------------- Online (PeerJS) — solo versión descargable ---------------- */
const WEBRTC_OK = typeof window.RTCPeerConnection!=='undefined' && typeof window.Peer!=='undefined';
let netAccum=0;
function netTick(dt){
  if(G.net.role==='local') return;
  netAccum+=dt;
  if(G.net.role==='host'){
    if(netAccum>0.05){ netAccum=0; broadcastState(); }
  } else if(G.net.role==='client'){
    if(netAccum>0.033){ netAccum=0; sendInput(); }
  }
}
function snapshot(){
  const s = { type:'state', t:+G.matchTime.toFixed(1), scores:G.scores,
    players: entities.map(e=>({id:e.id,x:+e.pos.x.toFixed(2),y:+e.pos.y.toFixed(2),z:+e.pos.z.toFixed(2),yaw:+e.yaw.toFixed(2),hp:Math.round(e.hp),team:e.team,ch:e.charId,w:e.weaponId,a:e.alive,n:e.name,cr:e.crouch?1:0,mo:Math.round(e.money||0),ar:Math.round(e.armor||0),hl:e.helmet?1:0,hc:e.hasC4?1:0})),
    b: builds.map(x=>x.key+'~'+x.team) };
  if(G.mode.bomb && typeof CS!=='undefined'){
    s.cs = { ph:CS.phase, rt:+CS.roundT.toFixed(1), rn:CS.round, pl:CS.c4.planted?1:0, site:CS.c4.site?CS.c4.site.name:'',
             ct:+CS.c4.timer.toFixed(1), df:CS.c4.defusing?1:0,
             c4: CS.c4.planted?[+CS.c4.pos.x.toFixed(1),+CS.c4.pos.y.toFixed(1),+CS.c4.pos.z.toFixed(1)]:null };
  }
  return s;
}
function broadcastState(){ const s=JSON.stringify(snapshot()); for(const c of G.net.conns){ try{c.send(s);}catch(_){ } } }
function sendInput(){
  if(!G.net.hostConn||!local) return;
  try{ G.net.hostConn.send(JSON.stringify({type:'input',
    f:local.input.f,b:local.input.b,l:local.input.l,r:local.input.r,
    yaw:+local.yaw.toFixed(3),pitch:+local.pitch.toFixed(3),fire:firing?1:0,jump:keys['Space']?1:0,
    crouch:local.crouch?1:0,walk:local.walk?1:0,w:local.weaponId,bp:local.buildPiece,bm:local.buildMode?1:0,
    act:(G.mode.bomb&&keys['KeyE'])?1:0})); }catch(_){}
}
function clientInputTick(dt){
  if(!local) return;
  const inp=local.input;
  inp.f=keys['KeyW']?1:0; inp.b=keys['KeyS']?1:0; inp.l=keys['KeyA']?1:0; inp.r=keys['KeyD']?1:0;
  local.crouch=!!(keys['ControlLeft']||keys['ControlRight']);
  local.walk=!!(keys['ShiftLeft']||keys['ShiftRight']);
  local.height=local.crouch?1.2:1.8; local.eye=local.crouch?1.0:1.6;
}
/* ICE: STUN + TURN (relay). El TURN permite conectar entre PCs de redes distintas
   (NAT simétrico, CGNAT, datos móviles), no solo en la misma red local. */
const RTC_CFG = { iceServers:[
  { urls:'stun:stun.l.google.com:19302' },
  { urls:'stun:stun1.l.google.com:19302' },
  { urls:'stun:global.stun.twilio.com:3478' },
  { urls:'turn:openrelay.metered.ca:80',               username:'openrelayproject', credential:'openrelayproject' },
  { urls:'turn:openrelay.metered.ca:443',              username:'openrelayproject', credential:'openrelayproject' },
  { urls:'turn:openrelay.metered.ca:443?transport=tcp',username:'openrelayproject', credential:'openrelayproject' }
] };
function makePeer(id){ const opt={config:RTC_CFG, debug:1}; return id ? new Peer(id,opt) : new Peer(opt); }
function normCode(c){ c=(c||'').trim().toUpperCase().replace(/\s+/g,''); if(c && c.indexOf('M9-')!==0) c='M9-'+c; return c; }
function netStatus(t){ const el=$('roomInfo'); if(el) el.textContent=t; }
function netErrMsg(t){ return ({'browser-incompatible':'navegador no compatible con WebRTC','network':'problema de red con el servidor de salas','server-error':'el servidor de salas está caído, prueba en un momento','socket-error':'se cortó la conexión con el servidor','socket-closed':'se cerró la conexión con el servidor','ssl-unavailable':'SSL no disponible','unavailable-id':'ese código ya está en uso'})[t] || t; }
function setupOnlineUI(){
  if(!WEBRTC_OK){ $('onlineUnavailable').classList.remove('hidden'); $('onlineBox').classList.add('hidden'); return; }
  $('btnHost').onclick=()=>{
    if(G.net.peer) return;                        // ya hay sala o intento en curso
    $('btnHost').disabled=true;
    $('lobby').classList.remove('hidden'); lobbyLine('Creando sala…');
    let tries=0;
    const start=()=>{
      const code='M9-'+Math.random().toString(36).slice(2,6).toUpperCase();
      const peer=makePeer(code);
      G.net.peer=peer; G.net.role='host'; G.net.roomCode=code;
      let opened=false;
      peer.on('open',()=>{ opened=true; netStatus('Sala: '+code+' · pásale ESTE código a tu amigo'); });
      peer.on('connection', conn=>{
        G.net.conns.push(conn);
        conn.on('data', d=>onHostData(conn,d));
        conn.on('open',()=>{ lobbyLine('Un jugador se ha conectado ✓'); });
        conn.on('error',()=>{});
        conn.on('close',()=>{ G.net.conns=G.net.conns.filter(c=>c!==conn); lobbyLine('Un jugador salió de la sala'); });
      });
      peer.on('error',e=>{
        if(e.type==='unavailable-id' && tries<4){ tries++; try{peer.destroy();}catch(_){ } G.net.peer=null; start(); return; }
        netStatus('Error de sala: '+netErrMsg(e.type)); try{peer.destroy();}catch(_){ } G.net.peer=null; G.net.role='local'; $('btnHost').disabled=false;
      });
      setTimeout(()=>{ if(!opened && G.net.role==='host') netStatus('El servidor de salas tarda en responder… espera un momento o pulsa Crear sala otra vez.'); }, 15000);
    };
    start();
  };
  $('btnJoin').onclick=()=>{
    if(G.net.peer) return;
    const code=normCode($('joinCode').value);
    if(!code){ netStatus('Escribe el código que te pasó tu amigo'); return; }
    $('joinCode').value=code;
    $('btnJoin').disabled=true;
    $('lobby').classList.remove('hidden'); lobbyLine('Conectando a '+code+'…');
    const peer=makePeer(); G.net.peer=peer; G.net.role='client';
    let done=false, to=null;
    const fail=(msg)=>{ if(done) return; done=true; if(to) clearTimeout(to); try{peer.destroy();}catch(_){ } G.net.peer=null; G.net.hostConn=null; G.net.role='local'; netStatus(msg); $('btnJoin').disabled=false; };
    peer.on('open',()=>{
      const conn=peer.connect(code,{reliable:true}); G.net.hostConn=conn;
      to=setTimeout(()=>{ fail('No se pudo conectar a '+code+'. Revisa el código; si sigue fallando, probad en la misma red o con los datos del móvil.'); }, 15000);
      conn.on('open',()=>{ done=true; if(to) clearTimeout(to); lobbyLine('Conectado a la sala '+code+' ✓ · espera a que el host pulse JUGAR'); netStatus('En la sala '+code+' ✓'); joinAsClient(); });
      conn.on('data',d=>onClientData(d));
      conn.on('error',()=>fail('Error conectando a la sala '+code+'.'));
      conn.on('close',()=>{ centerMsg('Desconectado del host',3); });
    });
    peer.on('error',e=>{
      if(e.type==='peer-unavailable') fail('No existe la sala '+code+' (o el host aún no la ha creado). Comprueba el código.');
      else fail('Error: '+netErrMsg(e.type));
    });
  };
}
function lobbyLine(t){ const d=document.createElement('div'); d.className='p'; d.textContent='• '+t; $('lobbyList').appendChild(d); }
function onHostData(conn,d){
  let m; try{m=JSON.parse(d);}catch(_){return;}
  if(m.type==='hello'){
    conn._info={ch:m.ch||'soldado', w:m.w||'ak', n:(m.n||'Jugador').slice(0,10)};
    lobbyLine(conn._info.n+' en la sala');
    if(G.running){ spawnClientEntity(conn); sendStart(conn); } // se unió a mitad de partida
  } else if(m.type==='input'){
    const e=entities.find(x=>x.id===conn._eid); if(!e) return;
    e.input.f=m.f;e.input.b=m.b;e.input.l=m.l;e.input.r=m.r; e.yaw=m.yaw;e.pitch=m.pitch;
    e.crouch=!!m.crouch; e.walk=!!m.walk; e.buildMode=!!m.bm; if(m.bp)e.buildPiece=m.bp;
    if(G.mode.bomb) e.wantAction=!!m.act;   // el cliente planta/desactiva manteniendo E
    e.height=e.crouch?1.2:1.8; e.eye=e.crouch?1.0:1.6;
    if(m.w&&m.w!==e.weaponId) equip(e,m.w,true);
    e.input.jump=!!m.jump;
    const frozen = G.mode.bomb && typeof CS!=='undefined' && csFrozen();  // congelado en fase de compra
    if(e.alive && !frozen){ applyInputMovement(e, 1/30); if(m.fire){ fireWeapon(e); } }
  } else if(m.type==='build'){ const e=entities.find(x=>x.id===conn._eid); if(e&&e.alive) placeBuild(e); }
  else if(m.type==='unbuild'){ const e=entities.find(x=>x.id===conn._eid); if(e&&e.alive) removeAimed(e); }
}
function spawnClientEntity(conn){
  const info=conn._info||{ch:'soldado',w:'ak',n:'Jugador'};
  let team;
  if(G.mode.id==='1v1') team=1;
  else if(G.mode.teams) team=0;           // los amigos juegan con el host contra los bots
  else team=400+G.net.conns.indexOf(conn);
  const e=spawnEntity({isRemote:true,team,charId:info.ch,weaponId:info.w,name:info.n});
  respawn(e); conn._eid=e.id; return e;
}
function sendStart(conn){ try{ conn.send(JSON.stringify({type:'start', mode:G.mode.id, id:conn._eid})); }catch(_){} }
function onClientData(d){
  let m; try{m=JSON.parse(d);}catch(_){return;}
  if(m.type==='start'){ clientId=m.id; clientStartMatch(m); }
  else if(m.type==='state'){ applySnapshot(m); }
}
let clientId=null;
function joinAsClient(){ try{ G.net.hostConn.send(JSON.stringify({type:'hello',ch:G.charId,w:G.weaponStartId,n:'Jugador'})); }catch(_){} }
function clientStartMatch(m){
  G.mode = MODES.find(x=>x.id===m.mode)||G.mode;
  for(const e of entities){ if(e.group) scene.remove(e.group); } entities.length=0; clearBuilds(); local=null;
  G.running=true; G.paused=false; G.over=false;
  $('menu').classList.add('hidden'); $('endscreen').classList.add('hidden'); $('hud').classList.remove('hidden');
  if(typeof CS!=='undefined'){ csShowSites(!!G.mode.bomb); const bar=$('csbar'); if(bar) bar.classList.toggle('hidden', !G.mode.bomb); if(G.mode.bomb){ CS.active=true; CS.phase='buy'; } }
  const cv=renderer.domElement; cv.requestPointerLock && cv.requestPointerLock();
  centerMsg(G.mode.bomb?'Partida online · Bomba · B para comprar':'Partida online',1.6);
}
function parseKey(k){ const a=k.split('|'); const dd=a[4].split(','); return {type:a[0],cx:+a[1],cz:+a[2],by:+a[3],dir:[+dd[0],+dd[1]]}; }
function applyBuilds(list){
  const want=new Set();
  for(const s of list){ const i=s.lastIndexOf('~'); const k=s.slice(0,i), team=+s.slice(i+1); want.add(k);
    if(!occupied.has(k)){ const p=parseKey(k); makeBuildPiece(p.type,p.cx,p.cz,p.by,p.dir,team); } }
  for(const b of builds.slice()){ if(!want.has(b.key)) destroyBuild(b); }
}
function applySnapshot(m){
  G.scores=m.scores; G.matchTime=m.t;
  const seen={};
  for(const p of m.players){
    seen[p.id]=1;
    let e=entities.find(x=>x.id===p.id);
    if(!e){ e=spawnEntity({isRemote:true,team:p.team,charId:p.ch,weaponId:p.w,name:p.n,id:p.id}); }
    if(p.id===clientId){
      if(!local){ local=e; local.isLocal=true; if(e.group) e.group.visible=false; updateViewmodel(); }
      local.pos.set(p.x,p.y,p.z); local.hp=p.hp; local.alive=p.a; local.team=p.team; local.crouch=!!p.cr;
      local.height=local.crouch?1.2:1.8; local.eye=local.crouch?1.0:1.6;
      if(p.mo!=null){ local.money=p.mo; local.armor=p.ar||0; local.helmet=!!p.hl; local.hasC4=!!p.hc; }
    } else {
      e.pos.set(p.x,p.y,p.z); e.yaw=p.yaw; e.hp=p.hp; e.alive=p.a; e.team=p.team; e.crouch=!!p.cr;
      if(p.w&&p.w!==e.weaponId) e.weaponId=p.w;
    }
  }
  for(const e of entities.slice()){ if(e.isLocal) continue; if(!seen[e.id]){ if(e.group) scene.remove(e.group); const i=entities.indexOf(e); if(i>=0) entities.splice(i,1); } }
  if(m.b) applyBuilds(m.b);
  if(m.cs && typeof CS!=='undefined'){ // espejo del estado de bomba para el HUD del cliente
    CS.active=true; CS.phase=m.cs.ph; CS.roundT=m.cs.rt; CS.round=m.cs.rn;
    CS.c4.planted=!!m.cs.pl; CS.c4.site=m.cs.site?{name:m.cs.site}:null; CS.c4.timer=m.cs.ct; CS.c4.defusing=!!m.cs.df;
    csShowSites(true);
    if(CS.c4mesh){ if(m.cs.c4){ CS.c4mesh.position.set(m.cs.c4[0],m.cs.c4[1]+0.15,m.cs.c4[2]); CS.c4mesh.visible=true; } else CS.c4mesh.visible=false; }
  }
}

/* ---------------- Menú ---------------- */
function buildMenu(){
  // personajes
  const cl=$('charList');
  CHARACTERS.forEach(c=>{
    const d=document.createElement('div'); d.className='card'+(c.id===G.charId?' sel':'');
    d.innerHTML=`<div class="cn">${c.name}</div><div class="cr">${c.role}</div>
      <div class="stat">Vida<span class="bar"><i style="width:${c.hp/140*100}%"></i></span></div>
      <div class="stat">Velocidad<span class="bar"><i style="width:${(c.speed-0.8)/0.5*100}%"></i></span></div>
      ${c.desc?`<div class="cr" style="color:#8da0b5">${c.desc}</div>`:''}`;
    d.onclick=()=>{ G.charId=c.id; [...cl.children].forEach(x=>x.classList.remove('sel')); d.classList.add('sel'); };
    cl.appendChild(d);
  });
  // armas
  const wl=$('weapList');
  WEAPONS.filter(w=>w.slot<=4).forEach(w=>{
    const d=document.createElement('div'); d.className='chip'+(w.id===G.weaponStartId?' sel':'');
    d.innerHTML=`${w.name}<small>daño ${w.dmg} · ${w.rpm}rpm</small>`;
    d.onclick=()=>{ G.weaponStartId=w.id; [...wl.children].forEach(x=>x.classList.remove('sel')); d.classList.add('sel'); };
    wl.appendChild(d);
  });
  // modos
  const ml=$('modeList');
  MODES.forEach(m=>{
    const d=document.createElement('div'); d.className='chip'+(m.id===G.mode.id?' sel':'');
    d.innerHTML=`${m.name}<small>${m.sub}</small>`;
    d.onclick=()=>{ G.mode=m; [...ml.children].forEach(x=>x.classList.remove('sel')); d.classList.add('sel'); };
    ml.appendChild(d);
  });
  // opciones
  $('optBots').oninput=e=>{ G.botCount=+e.target.value; $('optBotsV').textContent=e.target.value; };
  $('optDiff').onchange=e=>{ G.difficulty=+e.target.value; };
  $('optQual').onchange=e=>{ G.quality=e.target.value; applyQuality(); };
  $('optSens').oninput=e=>{ G.sens=(+e.target.value)/1000; $('optSensV').textContent=e.target.value; };
  $('optFF').onchange=e=>{ G.friendlyFire=e.target.checked; };
  $('btnPlay').onclick=()=>{ if(G.net.role==='client'){ /* el host arranca */ return; } startMatch(); };
  $('btnAgain').onclick=()=>{ $('endscreen').classList.add('hidden'); $('menu').classList.remove('hidden'); };
  setupOnlineUI();
}

/* ---------------- Init ---------------- */
const QUALITY={
  alto:  { px:2.0, shadow:2048, fog:[120,260] },
  medio: { px:1.4, shadow:1024, fog:[95,210] },
  bajo:  { px:1.0, shadow:0,    fog:[70,150] },
};
let sunLight=null;
function makeSkyTexture(){
  const c=document.createElement('canvas'); c.width=16; c.height=256; const g=c.getContext('2d');
  const grd=g.createLinearGradient(0,0,0,256);
  grd.addColorStop(0.0,'#2a3b52'); grd.addColorStop(0.42,'#3a5068');
  grd.addColorStop(0.55,'#6a7a88'); grd.addColorStop(0.72,'#b08a63'); grd.addColorStop(1.0,'#242c33');
  g.fillStyle=grd; g.fillRect(0,0,16,256);
  const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace;
  tex.mapping=T.EquirectangularReflectionMapping; return tex;
}
function applyQuality(){
  const q=QUALITY[G.quality]||QUALITY.medio;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, q.px));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled = q.shadow>0;
  if(sunLight){ sunLight.castShadow=q.shadow>0; if(q.shadow>0){ sunLight.shadow.mapSize.set(q.shadow,q.shadow); sunLight.shadow.map&&sunLight.shadow.map.dispose&&sunLight.shadow.map.dispose(); sunLight.shadow.map=null; } }
  scene.fog.near=q.fog[0]; scene.fog.far=q.fog[1];
}
function init(){
  const canvas=$('game');
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setSize(innerWidth,innerHeight);
  scene=new T.Scene();
  const sky=makeSkyTexture(); scene.background=sky;
  const pmrem=new T.PMREMGenerator(renderer); scene.environment=pmrem.fromEquirectangular(sky).texture;
  scene.fog=new T.Fog(0x5a6a76, 95, 210);
  camera=new T.PerspectiveCamera(78, innerWidth/innerHeight, 0.05, 600);
  camera.position.set(0,1.6,0); scene.add(camera);
  // luz que acompaña a la cámara para que el arma en 1ª persona siempre se vea bien
  const vmLight=new T.PointLight(0xfff2e2, 0.32, 5, 2); vmLight.position.set(0.25,-0.05,-0.25); camera.add(vmLight);
  scene.add(new T.HemisphereLight(0xcfe0f2, 0x3a3530, 1.05));
  sunLight=new T.DirectionalLight(0xffe7c2, 2.3); sunLight.position.set(48,80,34);
  sunLight.castShadow=true; sunLight.shadow.mapSize.set(1024,1024);
  const sc=sunLight.shadow.camera; sc.near=1; sc.far=260; sc.left=-ARENA; sc.right=ARENA; sc.top=ARENA; sc.bottom=-ARENA;
  sunLight.shadow.bias=-0.0004; sunLight.shadow.normalBias=0.04;
  scene.add(sunLight); scene.add(sunLight.target);
  const fill=new T.DirectionalLight(0x9fb8e0,0.5); fill.position.set(-40,50,-25); scene.add(fill);
  clock=new T.Clock();
  buildMap();
  applyQuality();
  bindInput();
  buildMenu();
  addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });
  frame();
}
init();

/* ============================================================
   MODO BOMBA (competitivo por rondas) + ECONOMÍA + COMPRA
   Equipo 0 = ATACANTES (plantan la C4) · Equipo 1 = DEFENSA (desactivan)
   ============================================================ */
const CS = {
  active:false, phase:'idle', round:0, roundT:0, lastWin:null, msg:'', lossStreak:{0:0,1:0},
  sites:[ {name:'A', x:15, z:-15, r:4.8}, {name:'B', x:-15, z:15, r:4.8} ],
  c4:{planted:false,site:null,timer:0,pos:new T.Vector3(),defusing:false,defuser:null,exploded:false},
  marker:null, c4mesh:null, buyOpen:false,
};
function csWinRounds(){ return Math.floor((G.mode.roundLimit||16)/2)+1; } // 16 → 9
function dist2D(a,b){ return Math.hypot(a.x-b.x, a.z-b.z); }
function siteAt(pos){ for(const s of CS.sites){ if(Math.hypot(pos.x-s.x,pos.z-s.z)<=s.r) return s; } return null; }
function csNearestSite(pos){ return dist2D(pos,CS.sites[0])<=dist2D(pos,CS.sites[1]) ? CS.sites[0] : CS.sites[1]; }

function csLetterTex(ch){
  const cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d');
  x.clearRect(0,0,128,128); x.font='bold 96px system-ui,Arial'; x.textAlign='center'; x.textBaseline='middle';
  x.lineWidth=10; x.strokeStyle='#000'; x.strokeText(ch,64,68); x.fillStyle='#fff'; x.fillText(ch,64,68);
  const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace; return t;
}
function csBuildSites(){
  if(CS.marker) return;
  const g=new T.Group();
  for(const s of CS.sites){
    const col = s.name==='A'? 0xff8a3b : 0x3bc0ff;
    const h0 = terrainH(s.x,s.z);
    s._pos = new T.Vector3(s.x, h0, s.z);
    const ring=new T.Mesh(new T.CylinderGeometry(s.r,s.r,1.2,40,1,true),
      new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.8,transparent:true,opacity:0.4,side:T.DoubleSide}));
    ring.position.set(s.x, h0+0.6, s.z); g.add(ring);
    const pad=new T.Mesh(new T.CircleGeometry(s.r,40),
      new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.35,transparent:true,opacity:0.18}));
    pad.rotation.x=-Math.PI/2; pad.position.set(s.x, h0+0.05, s.z); g.add(pad);
    const spr=new T.Sprite(new T.SpriteMaterial({map:csLetterTex(s.name), transparent:true, depthTest:false}));
    spr.position.set(s.x, h0+3.4, s.z); spr.scale.set(2.6,2.6,1); g.add(spr);
  }
  CS.marker=g; g.visible=false; scene.add(g);
  const c=new T.Group();
  c.add(new T.Mesh(new T.BoxGeometry(0.42,0.26,0.3), new T.MeshStandardMaterial({color:0x242424,roughness:0.6,metalness:0.3})));
  const led=new T.Mesh(new T.SphereGeometry(0.055,10,10), new T.MeshStandardMaterial({color:0xff2a2a,emissive:0xff2a2a,emissiveIntensity:2.4}));
  led.position.set(0,0.2,0); c.add(led); c.userData.led=led;
  CS.c4mesh=c; c.visible=false; scene.add(c);
}
function csShowSites(on){ csBuildSites(); if(CS.marker) CS.marker.visible=on; if(!on && CS.c4mesh) CS.c4mesh.visible=false; }

function csStart(){
  CS.active=true; CS.round=0; CS.lastWin=null; CS.lossStreak={0:0,1:0};
  G.scores.A=0; G.scores.B=0;
  csShowSites(true);
  for(const e of entities){ e.money=800; e.armor=0; e.helmet=false; e.diedThisRound=false; e.hasC4=false; e.defuseKit=false; e.grenades=0; }
  csStartRound();
}
function csAliveTeam(t){ let n=0; for(const e of entities){ if(e.team===t && e.alive) n++; } return n; }
function csStartRound(){
  CS.round++;
  CS.phase='buy'; CS.roundT=G.mode.buyTime;
  CS.c4={planted:false,site:null,timer:0,pos:new T.Vector3(),defusing:false,defuser:null,exploded:false};
  if(CS.c4mesh) CS.c4mesh.visible=false;
  let i0=0,i1=0;
  for(const e of entities){
    const sp=spawnPointFor(e.team, e.team===0?i0++:i1++);
    e.pos.copy(sp); e.vel.set(0,0,0);
    e.alive=true; if(e.group) e.group.visible=!e.isLocal;
    e.hp=e.maxhp; e.shield=0; e.heat=0; e.sprayIndex=0; e.crouch=false; e.height=1.8; e.eye=1.6;
    e.plantT=0; e.defuseT=0; e.hasC4=false; e.wantAction=false;
    if(e.diedThisRound){ equip(e,'pistola',true); e.armor=0; e.helmet=false; } // murió → pierde el arma
    else equip(e, e.weaponId, true);                                           // sobrevivió → conserva arma + munición
    e.diedThisRound=false;
    if(e.isBot) csBotBuy(e);
    e.yaw = e.team===1? Math.PI : 0;
  }
  csAssignC4();
  if(local) updateViewmodel();
  csCloseBuy();
  centerMsg('Ronda '+CS.round+'  ·  '+(local&&local.team===0?'ATACA — planta la C4':'DEFIENDE — evita el plante')+'  ·  pulsa B para comprar', 3.4);
}
function csAssignC4(){
  const atk=entities.filter(e=>e.team===0 && e.alive); if(!atk.length) return;
  let carrier = atk.find(e=>e.isLocal) || atk[Math.floor(Math.random()*atk.length)];
  carrier.hasC4=true;
  if(carrier.isLocal) centerMsg('Llevas la C4 — ve a un sitio (A/B) y mantén E para plantar', 3.6);
}
function csFrozen(){ return CS.active && CS.phase==='buy'; }

function csRoundUpdate(dt){
  if(!CS.active) return;
  if(CS.phase==='buy'){
    CS.roundT-=dt;
    if(CS.roundT<=0){ CS.phase='live'; CS.roundT=G.mode.roundTime; csCloseBuy(); centerMsg('¡Adelante!',1.1); }
    return;
  }
  if(CS.phase==='ended'){
    CS.roundT-=dt;
    if(CS.roundT<=0){
      if(G.scores.A>=csWinRounds() || G.scores.B>=csWinRounds() || CS.round>=G.mode.roundLimit) endMatch(G.scores.A>=G.scores.B?'A':'B');
      else csStartRound();
    }
    return;
  }
  // ---- fase LIVE ----
  CS.roundT-=dt;
  if(!CS.c4.planted){
    for(const e of entities){
      if(!e.alive || e.team!==0 || !e.hasC4) continue;
      const s=siteAt(e.pos), slow=Math.hypot(e.vel.x,e.vel.z)<3;
      if(s && e.wantAction && slow && e.grounded!==false){
        e.plantT=(e.plantT||0)+dt;
        if(e.isLocal) centerMsg('Plantando C4… '+Math.max(0,(G.mode.plantTime-e.plantT)).toFixed(1)+'s',0.3);
        if(e.plantT>=G.mode.plantTime) csPlant(e,s);
      } else e.plantT=0;
    }
  } else {
    CS.c4.timer-=dt;
    if(CS.c4mesh && CS.c4mesh.userData.led){ const spd=Math.max(2,(G.mode.c4Time-CS.c4.timer)/5); CS.c4mesh.userData.led.visible=(Math.floor(G.time*spd)%2===0); }
    let defusing=false;
    for(const e of entities){
      if(!e.alive || e.team!==1) continue;
      if(dist2D(e.pos,CS.c4.pos)<2.8 && e.wantAction && e.grounded!==false){
        defusing=true; CS.c4.defuser=e;
        const need=e.defuseKit? G.mode.defuseKit : G.mode.defuse;
        e.defuseT=(e.defuseT||0)+dt;
        if(e.isLocal) centerMsg('Desactivando… '+Math.max(0,(need-e.defuseT)).toFixed(1)+'s',0.3);
        if(e.defuseT>=need){ csDefuse(e); return; }
      } else e.defuseT=0;
    }
    CS.c4.defusing=defusing;
    if(CS.c4.timer<=0){ csExplode(); return; }
  }
  const atk=csAliveTeam(0), def=csAliveTeam(1);
  if(def===0){ csEndRound(0,'Atacantes eliminan a la defensa'); return; }
  if(atk===0 && !CS.c4.planted){ csEndRound(1,'La defensa elimina a los atacantes'); return; }
  if(!CS.c4.planted && CS.roundT<=0){ csEndRound(1,'Tiempo agotado: gana la defensa'); return; }
}
function csPlant(e,s){
  CS.c4.planted=true; CS.c4.site=s; CS.c4.timer=G.mode.c4Time;
  CS.c4.pos.set(e.pos.x, terrainH(e.pos.x,e.pos.z), e.pos.z);
  e.hasC4=false; e.money=Math.min(16000,(e.money||0)+300);
  if(CS.c4mesh){ CS.c4mesh.position.set(CS.c4.pos.x, CS.c4.pos.y+0.15, CS.c4.pos.z); CS.c4mesh.visible=true; }
  centerMsg('¡C4 PLANTADA en '+s.name+'!', 2.4);
}
function csDefuse(e){ e.money=Math.min(16000,(e.money||0)+300); csEndRound(1,'¡C4 DESACTIVADA!'); }
function csExplode(){
  CS.c4.exploded=true;
  if(typeof explosionFx==='function') explosionFx(CS.c4.pos.clone());
  if(typeof sndExplosion==='function') sndExplosion(CS.c4.pos.clone());
  for(const e of entities){ if(e.alive && dist2D(e.pos,CS.c4.pos)<8){ e.hp-=130; if(e.hp<=0){ e.alive=false; if(e.group)e.group.visible=false; e.diedThisRound=true; if(e.isLocal){ centerMsg('Te alcanzó la explosión',1.5); clearDamageDirs(); } } } }
  if(CS.c4mesh) CS.c4mesh.visible=false;
  csEndRound(0,'¡La C4 explotó!');
}
function csEndRound(winTeam, text){
  if(CS.phase==='ended') return;
  CS.phase='ended'; CS.roundT=4.5; CS.lastWin=winTeam; CS.msg=text;
  if(winTeam===0) G.scores.A++; else G.scores.B++;
  for(const e of entities){ if(!e.alive) e.diedThisRound=true; }
  // economía: ganar 3250; perder 1400 + bonus por racha de derrotas (hasta 3400, estilo CS)
  const loser = winTeam===0?1:0;
  CS.lossStreak[winTeam]=0;
  CS.lossStreak[loser]=Math.min(5,(CS.lossStreak[loser]||0)+1);
  const lossReward = 1400 + (CS.lossStreak[loser]-1)*500;   // 1400,1900,2400,2900,3400
  for(const e of entities){ const won=(e.team===winTeam); e.money=Math.min(16000,(e.money||0)+(won?3250:lossReward)); }
  // consolación: si plantaron la C4 pero la defensa ganó, el ataque cobra algo extra
  if(CS.c4.planted && winTeam===1) for(const e of entities){ if(e.team===0) e.money=Math.min(16000,e.money+800); }
  centerMsg(text+'   —   '+G.scores.A+' : '+G.scores.B, 3.2);
}
function csOnKill(target, attacker){ if(target) target.diedThisRound=true; }

/* ---- COMPRA (menú estilo CS) ---- */
const BUYLIST = [
  {id:'kevlar', name:'Chaleco (Kevlar)', price:650},
  {id:'kevlarhelmet', name:'Chaleco + Casco', price:1000},
  {id:'defusekit', name:'Kit de desactivado', price:400, ctOnly:true},
  {id:'pistola', weapon:true},{id:'magnum', weapon:true},
  {id:'mp9', weapon:true},{id:'ump', weapon:true},
  {id:'famas', weapon:true},{id:'ak', weapon:true},{id:'m4', weapon:true},
  {id:'nova', weapon:true},{id:'xm', weapon:true},
  {id:'scout', weapon:true},{id:'awp', weapon:true},{id:'m249', weapon:true},
];
function csCanBuy(){ return CS.active && CS.phase==='buy' && local && local.alive; }
function csBuy(id){
  if(!csCanBuy()){ centerMsg('Solo puedes comprar en la fase de compra',1.0); return false; }
  const item=BUYLIST.find(b=>b.id===id); if(!item) return false;
  const pay=(p)=>{ if(local.money<p){ centerMsg('Dinero insuficiente',0.8); return false; } local.money-=p; return true; };
  if(item.weapon){ const w=weaponById(id), price=w.price||1000; if(!pay(price)) return false; equip(local,id,true); updateViewmodel(); csRenderBuy(); return true; }
  if(id==='kevlar'){ if(!pay(650)) return false; local.armor=100; csRenderBuy(); return true; }
  if(id==='kevlarhelmet'){ if(!pay(1000)) return false; local.armor=100; local.helmet=true; csRenderBuy(); return true; }
  if(id==='defusekit'){ if(local.team!==1){ centerMsg('El kit es solo para la defensa',0.8); return false; } if(!pay(400)) return false; local.defuseKit=true; csRenderBuy(); return true; }
  return false;
}
function csBotBuy(e){
  let m=e.money||0;
  if(m>=1000){ e.armor=100; e.helmet=true; m-=1000; } else if(m>=650){ e.armor=100; m-=650; }
  const wish = e.team===1 ? [['awp',4750],['ak',2700],['m4',3100],['ump',1200],['mp9',1250]]
                          : [['ak',2700],['m4',3100],['famas',2250],['ump',1200],['mp9',1250]];
  for(const [wid,price] of wish){ if(m>=price){ equip(e,wid,true); e.weaponId=wid; m-=price; break; } }
  if(e.team===1 && m>=400){ e.defuseKit=true; m-=400; }
  e.money=m;
}
function csOpenBuy(){ if(!csCanBuy()) return; CS.buyOpen=true; const el=$('buymenu'); if(el){ el.classList.remove('hidden'); el.onclick=(ev)=>{ if(ev.target===el) csCloseBuy(); }; } csRenderBuy(); document.exitPointerLock&&document.exitPointerLock(); }
function csCloseBuy(){ CS.buyOpen=false; const el=$('buymenu'); if(el) el.classList.add('hidden'); if(G.running&&!G.paused&&!G.over){ const cv=renderer.domElement; cv.requestPointerLock&&cv.requestPointerLock(); } }
function csToggleBuy(){ if(CS.buyOpen) csCloseBuy(); else csOpenBuy(); }
function csRenderBuy(){
  const el=$('buyItems'); if(!el||!local) return;
  if($('buyMoney')) $('buyMoney').textContent='$'+Math.floor(local.money||0);
  let h='';
  for(const b of BUYLIST){
    if(b.ctOnly && local.team!==1) continue;
    let name=b.name, price=b.price;
    if(b.weapon){ const w=weaponById(b.id); name=w.name; price=w.price||1000; }
    const owned = (b.id==='defusekit'&&local.defuseKit) || (b.id==='kevlarhelmet'&&local.helmet) || (b.id==='kevlar'&&local.armor>0&&!local.helmet);
    const can=local.money>=price && !owned;
    h+='<button class="buyit'+(can?'':' no')+'" data-buy="'+b.id+'">'+name+'<b>'+(owned?'✓':'$'+price)+'</b></button>';
  }
  el.innerHTML=h;
  el.querySelectorAll('[data-buy]').forEach(btn=>{ btn.onclick=()=>csBuy(btn.getAttribute('data-buy')); });
}
function csBotObjective(e, dt){
  const ai=e.ai; if(!ai.prevPos) ai.prevPos=e.pos.clone();
  const movedFrame=e.pos.distanceTo(ai.prevPos); ai.prevPos.copy(e.pos); ai.stuckT=ai.stuckT||0;
  const inp=e.input; inp.f=inp.b=inp.l=inp.r=0; inp.jump=false; e.wantAction=false;
  if(csFrozen()){ applyInputMovement(e,dt); return; }
  const enemy=findEnemy(e); let fighting=false;
  if(enemy){
    const myEye=entityEye(e).clone(), tEye=TMP.v1.set(enemy.pos.x,enemy.pos.y+1.3,enemy.pos.z).clone();
    if(hasLOS(myEye,tEye)){
      fighting=true; const dist=e.pos.distanceTo(enemy.pos);
      const to=TMP.v1.copy(enemy.pos).sub(e.pos);
      e.yaw=Math.atan2(to.x,to.z);
      e.pitch=Math.atan2((enemy.pos.y+1.3)-(e.pos.y+e.eye), Math.hypot(to.x,to.z));
      const ideal=e.weapon.range>200?30:e.weapon.pellets>1?6:16;
      if(dist>ideal+4) inp.f=1; else if(dist<ideal-4) inp.b=1;
      inp.l=ai.strafe>0?1:0; inp.r=ai.strafe>0?0:1; if(Math.random()<0.02) ai.strafe*=-1;
      const tv=Math.hypot(enemy.vel.x,enemy.vel.z);
      const err=(1.25-G.difficulty)*(0.09+dist*0.0038+tv*0.02);
      if(!ai.seeStart) ai.seeStart=G.time;
      if((G.time-ai.seeStart)>(0.5-G.difficulty*0.3) && dist<e.weapon.range && Math.random()<(0.3+G.difficulty*0.3)){
        const oy=e.yaw,op=e.pitch; e.yaw+=rand(-err,err); e.pitch+=rand(-err,err)*0.8; fireWeapon(e); e.yaw=oy; e.pitch=op;
      }
      if(e.mag<=0) tryReload(e);
    } else ai.seeStart=0;
  }
  if(!fighting){
    let goal=null;
    if(e.team===0){
      if(CS.c4.planted) goal=CS.c4.pos;                 // defender la bomba plantada
      else { const s = e.hasC4? csNearestSite(e.pos) : csNearestSite(e.pos); goal=s._pos||s;
        if(e.hasC4 && siteAt(e.pos)) e.wantAction=true; } // plantar al llegar
    } else {
      if(CS.c4.planted){ goal=CS.c4.pos; if(dist2D(e.pos,CS.c4.pos)<2.5) e.wantAction=true; } // desactivar
      else { const s=csNearestSite(e.pos); goal=s._pos||s; }
    }
    if(goal){ const to=TMP.v1.set(goal.x-e.pos.x,0,goal.z-e.pos.z); if(to.length()>1.6){ e.yaw=Math.atan2(to.x,to.z); inp.f=1; } }
  }
  const wantsMove=inp.f||inp.b||inp.l||inp.r;
  if(wantsMove && e.grounded && movedFrame<0.012) ai.stuckT+=dt; else ai.stuckT=0;
  if(ai.stuckT>0.3){ e.yaw+=(ai.strafe>0?1:-1)*0.8; inp.f=1; inp.jump=true; ai.strafe*=-1; ai.stuckT=0; }
  applyInputMovement(e,dt);
}
function csUpdateHUD(){
  const bar=$('csbar'); if(!bar) return; bar.classList.remove('hidden');
  const mm=$('csmoney'); if(mm) mm.classList.remove('hidden');
  if($('csScore')) $('csScore').textContent=G.scores.A+' : '+G.scores.B;
  if($('csTimer')){ const t=Math.max(0,Math.ceil(CS.c4.planted?CS.c4.timer:CS.roundT));
    $('csTimer').textContent=(CS.c4.planted?'C4 '+t+'s':t+'s'); $('csTimer').style.color=CS.c4.planted?'#ff5a4d':'#fff'; }
  if($('csPhase')) $('csPhase').textContent = CS.c4.planted?(CS.c4.defusing?'DESACTIVANDO…':'BOMBA EN '+(CS.c4.site?CS.c4.site.name:'')):(CS.phase==='buy'?'COMPRA':CS.phase==='ended'?'FIN DE RONDA':'EN JUEGO');
  if($('csMoney')) $('csMoney').textContent = local?('$'+Math.floor(local.money||0)):'';
  if($('csArmor')) $('csArmor').textContent = local?(local.armor>0?(local.helmet?'🛡 '+Math.round(local.armor)+'+casco':'🛡 '+Math.round(local.armor)):'sin armadura'):'';
  if($('csC4')) $('csC4').textContent = (local&&local.alive&&local.hasC4&&!CS.c4.planted)?'⬤ Llevas la C4 — mantén E en A/B para plantar':'';
}

window.__M9={G,entities,world,builds,get local(){return local;},
  buildTarget:(e)=>buildTarget(e||local), place:()=>placeBuild(local),
  setBuild:(p)=>{local.buildMode=true; local.buildPiece=p;},
  fire:()=>fireWeapon(local), melee:()=>meleeAttack(local), switchSlot:(s)=>switchSlot(local,s),
  chests, openChest:()=>openChest(local), nearestChest:(r)=>nearestChest(local,r||3.2),
  fx, scene, camera, get viewmodel(){return viewmodel;},
  WEAPONS, equipId:(id)=>{equip(local,id,true); updateViewmodel();},
  footstepsUpdate:(e,dt)=>footstepsUpdate(e||local,dt), startMatch:()=>startMatch(),
  dmgDirAngle, registerDamageDir, updateDamageDirs, clearDamageDirs, get dmgDirs(){return dmgDirs;},
  // --- modo bomba / economía (pruebas) ---
  CS, MODES, dealDamage, fireWeapon, castBullet, spawnEntity, equip, respawn, entities,
  csStart, csStartRound, csRoundUpdate, csEndRound, csPlant, csDefuse, csExplode, csBuy, csToggleBuy, csOpenBuy, csCloseBuy, csBotBuy,
  siteAt, csAliveTeam, csFrozen, BUYLIST, weaponById,
  setMode:(id)=>{ G.mode=MODES.find(m=>m.id===id)||G.mode; }, setBots:(n)=>{ G.botCount=n; } }; // para depurar/pruebas
})();
