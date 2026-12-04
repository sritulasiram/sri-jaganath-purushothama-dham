let wake=240;
(function(){
'use strict';
const host=document.getElementById('scene'), viewer=document.getElementById('viewer');
const FONT='Inter, -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
const fatal=()=>{const f=document.getElementById('fatal'),l=document.getElementById('loading');if(f)f.classList.add('on');if(l)l.remove();};
if(typeof THREE==='undefined'||!THREE.OrbitControls){fatal();return;}
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true});}catch(err){fatal();return;}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal();});
renderer.domElement.addEventListener('webglcontextrestored',()=>{const f=document.getElementById('fatal');if(f)f.classList.remove('on');shadowFrames=12;poke();});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;   /* the shadow map is redrawn only when something that casts a shadow moves */
renderer.outputEncoding=THREE.sRGBEncoding;   /* linear lighting, sRGB out: no more washed-out floors */
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1;
host.appendChild(renderer.domElement);

const scene=new THREE.Scene();
const darkMQ=matchMedia('(prefers-color-scheme: dark)');
let dark=darkMQ.matches;
const SKY=()=>dark?0x151517:0xf5f5f7;   /* matches the page's neutral band colours */
scene.background=new THREE.Color(SKY());

const camera=new THREE.PerspectiveCamera(40,1,0.5,1000);
const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.maxPolarAngle=Math.PI/2-0.03;
controls.minDistance=3; controls.maxDistance=220;

const hemi=new THREE.HemisphereLight(0xffffff,0x6b7a5a,0.5); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff3df,1.5);
sun.position.set(-40,70,-30);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.06;   /* removes the moiré (shadow acne) on the roof */
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:200});
sun.target.position.set(12.5,0,20);
scene.add(sun,sun.target);


/* ---------- Procedural textures ---------- */
const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
function seeded(n){let s=n>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
function canvasTex(w,h,draw,srgb){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=maxAniso;
  if(srgb!==false)t.encoding=THREE.sRGBEncoding;return t;}
function grain(g,w,h,r,base,amp){const img=g.createImageData(w,h),d=img.data;
  for(let i=0;i<d.length;i+=4){const v=base+(r()-0.5)*amp;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}g.putImageData(img,0,0);}
/* soft blotches, drawn again at the wrapped positions so the texture tiles without a seam */
function blotches(g,w,h,r,n,r0,r1,alpha,col){
  for(let i=0;i<n;i++){const x=r()*w,y=r()*h,R=r0+r()*(r1-r0),a=alpha*(0.4+r()*0.6),c=col||(r()<0.5?'0,0,0':'255,255,255');
    for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,R);
      gr.addColorStop(0,'rgba('+c+','+a+')');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.fillRect(x+ox-R,y+oy-R,R*2,R*2);}}}
const T={
  plaster:canvasTex(512,512,(g,w,h)=>{const r=seeded(11);grain(g,w,h,r,238,12);blotches(g,w,h,r,40,40,120,0.035);blotches(g,w,h,r,100,4,14,0.03);}),
  tile:canvasTex(512,512,(g,w,h)=>{const r=seeded(23);   /* 2 x 2 vitrified tiles, each slightly different */
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){const v=232+Math.floor(r()*10);g.fillStyle='rgb('+v+','+v+','+(v-3)+')';g.fillRect(i*256,j*256,256,256);
      for(let k=0;k<5;k++){g.strokeStyle='rgba(120,110,100,'+(0.05+r()*0.05)+')';g.lineWidth=1+r()*2;g.beginPath();let x=i*256+r()*256,y=j*256+r()*256;g.moveTo(x,y);
        for(let q=0;q<4;q++){x+=(r()-0.3)*70;y+=(r()-0.3)*70;g.lineTo(x,y);}g.stroke();}}
    g.fillStyle='rgba(60,55,50,0.26)';g.fillRect(0,0,w,4);g.fillRect(0,0,4,h);g.fillRect(0,252,w,4);g.fillRect(252,0,4,h);
    g.fillRect(0,508,w,4);g.fillRect(508,0,4,h);g.fillRect(0,256-2,w,4);g.fillRect(256-2,0,4,h);}),
  concrete:canvasTex(512,512,(g,w,h)=>{const r=seeded(37);grain(g,w,h,r,228,20);blotches(g,w,h,r,40,50,140,0.04);
    for(let i=0;i<400;i++){g.fillStyle='rgba(0,0,0,'+r()*0.25+')';g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);}
    g.fillStyle='rgba(0,0,0,0.22)';g.fillRect(0,0,w,3);g.fillRect(0,0,3,h);}),
  lawn:canvasTex(512,512,(g,w,h)=>{const r=seeded(51);grain(g,w,h,r,190,50);blotches(g,w,h,r,40,60,160,0.1);
    for(let i=0;i<2600;i++){const x=r()*w,y=r()*h,a=-1.57+(r()-0.5)*0.9,l=4+r()*8;g.strokeStyle='rgba('+(r()<0.5?'255,255,255':'0,0,0')+','+(0.1+r()*0.18)+')';
      g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}}),
  asphalt:canvasTex(512,512,(g,w,h)=>{const r=seeded(67);grain(g,w,h,r,205,60);blotches(g,w,h,r,50,30,100,0.08);
    for(let i=0;i<900;i++){g.fillStyle='rgba('+(r()<0.5?'255,255,255':'0,0,0')+','+r()*0.3+')';g.fillRect(r()*w,r()*h,1+r()*3,1+r()*3);}}),
  clay:canvasTex(256,256,(g,w,h)=>{const r=seeded(83);   /* clay roof tiles: courses of tiles, each shaded from the exposed lip back */
    g.fillStyle='#d9d9d9';g.fillRect(0,0,w,h);
    for(let row=0;row<8;row++){const off=row%2?16:0;
      for(let i=-1;i<8;i++){const x=off+i*32,y=row*32,v=0.9+r()*0.1;
        const gr=g.createLinearGradient(0,y,0,y+32);gr.addColorStop(0,'rgb('+Math.round(250*v)+','+Math.round(250*v)+','+Math.round(250*v)+')');gr.addColorStop(0.82,'rgb('+Math.round(200*v)+','+Math.round(200*v)+','+Math.round(200*v)+')');gr.addColorStop(1,'rgb(120,120,120)');
        g.fillStyle=gr;g.fillRect(x+1,y,30,32);g.fillStyle='rgba(0,0,0,0.28)';g.fillRect(x,y,2,32);}}
    const img=g.getImageData(0,0,w,h),d=img.data;for(let i=0;i<d.length;i+=4){const n=(r()-0.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(img,0,0);})
};
/* A soft sky for the metals and glass to reflect, so the gate and brass are not flat */
const envTex=(()=>{const pm=new THREE.PMREMGenerator(renderer);
  const sky=canvasTex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);
    gr.addColorStop(0,'#9fc4ee');gr.addColorStop(0.46,'#fff7ea');gr.addColorStop(0.5,'#d8cdb8');gr.addColorStop(1,'#7d7766');g.fillStyle=gr;g.fillRect(0,0,w,h);});
  sky.mapping=THREE.EquirectangularReflectionMapping;sky.anisotropy=1;
  const e=pm.fromEquirectangular(sky).texture;sky.dispose();pm.dispose();return e;})();
scene.environment=envTex;

/* Materials are cached by colour and options, so repeated calls share one material instead of creating thousands */
const matCache=new Map();
const M=(c,o)=>{const key=c+'|'+(o?JSON.stringify(o):'');let m=matCache.get(key);
  if(!m){m=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.9},o||{}));matCache.set(key,m);}return m;};
const mat={
  wall:M(0xdcab6e), inner:M(0xdcab6e,{roughness:0.7}),   /* interior paint: smooth, no plaster texture */ plinth:M(0x9a3b2a),   /* Puri temple palette inside and out: warm sandstone-ochre walls on a deep red base */ floor:M(0xd9d6cf,{roughness:0.6}),
  lawn:M(0x7fa35a), concrete:M(0xc8c4ba), road:M(0x5a5f62), drain:M(0x8aa9b8),
  roof:M(0xa8432b,{roughness:0.75,side:THREE.DoubleSide}), fascia:M(0x7a2f1f),
  glass:M(0x9fc3d6,{roughness:0.15,metalness:0.1,transparent:true,opacity:0.55}),
  frame:M(0x5b4636), door:M(0x7a5638), fence:M(0x8c9296)
};

/* A material with a map gets world-space UVs from box(): its texture repeats once every userData.tile feet */
function skin(m,map,tile,bump){m.map=map;m.userData.tile=tile;if(bump){m.bumpMap=map;m.bumpScale=bump;}m.needsUpdate=true;return m;}
skin(mat.wall,T.plaster,5,0.18); skin(mat.plinth,T.plaster,5,0.15); skin(mat.floor,T.tile,4); mat.floor.roughness=0.42;
skin(mat.lawn,T.lawn,6); skin(mat.concrete,T.concrete,10,0.25); skin(mat.road,T.asphalt,8,0.5); skin(mat.roof,T.clay,4,1.2);
function box(w,h,d,x,y,z,m,shadow){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
  mesh.position.set(25-x,y,z); /* mirrored left to right */
  const tile=m.userData&&m.userData.tile;
  if(tile){const pos=mesh.geometry.attributes.position,nor=mesh.geometry.attributes.normal,uv=mesh.geometry.attributes.uv,px=25-x;
    for(let i=0;i<pos.count;i++){const wx=pos.getX(i)+px,wy=pos.getY(i)+y,wz=pos.getZ(i)+z,ax=Math.abs(nor.getX(i)),ay=Math.abs(nor.getY(i)),az=Math.abs(nor.getZ(i));
      if(ax>=ay&&ax>=az)uv.setXY(i,wz/tile,wy/tile);else if(ay>=az)uv.setXY(i,wx/tile,wz/tile);else uv.setXY(i,wx/tile,wy/tile);}
    uv.needsUpdate=true;}
  if(m===mat.wall){   /* exterior wall: plaster on the outward face only, smooth paint on the inside face and the edges */
    const cx=25-x-12.5,cz=z-25,P=mat.wall,S=mat.inner;
    mesh.material=[cx>0?P:S,cx<0?P:S,S,S,cz>0?P:S,cz<0?P:S];}
  if(shadow!==false){mesh.castShadow=true;mesh.receiveShadow=true;}
  mesh.updateMatrix(); mesh.matrixAutoUpdate=false;   /* static: skip per-frame matrix updates */
  scene.add(mesh); return mesh;
}

/* Units: feet. X = across the house (0 to 25), Z = along the house (0 front to 50 rear). */
const FL=1.2, H=10, EXT=0.75, INT=0.4;

/* Site */
box(40.25,0.2,73,13.125,-0.1,16.5,mat.lawn,false).receiveShadow=true;
box(40.25,0.12,20,13.125,0.06,-10,mat.concrete,false).receiveShadow=true;
/* the road in front of the house is left out on purpose */
box(31,0.12,56,12.5,0.06,25,mat.concrete,false).receiveShadow=true;   /* 3' concrete apron round the house */
/* (perimeter drains removed) */
/* Boundary: 5' solid brick wall with a concrete coping and piers about every 10', with entrance pillars */
const fenceH=5;
const coping=M(0x9a3b2a,{roughness:0.8});
[[-7,-20,-7,53],[33.25,-20,33.25,53],[-7,53,33.25,53],[9,-20,29,-20]].forEach(([x1,z1,x2,z2])=>{   /* 7' to the wall on the balcony side, 3' behind the house; annex-side wall flush with the annex's outer wall */
  const len=Math.hypot(x2-x1,z2-z1), v=x1===x2, cx=(x1+x2)/2, cz=(z1+z2)/2;
  const plaster=skin(M(0xd9a96d,{roughness:0.95}),T.plaster,5,0.6);   /* boundary wall in the same ochre as the house */
  box(v?0.5:len,fenceH,v?len:0.5,cx,fenceH/2,cz,plaster);
  box(v?0.7:len+0.2,0.2,v?len+0.2:0.7,cx,fenceH+0.1,cz,coping,false);
  const n=Math.max(1,Math.round(len/10));
  for(let i=0;i<=n;i++){const p=i/n, px=x1+(x2-x1)*p, pz=z1+(z2-z1)*p;
    box(0.9,fenceH+0.35,0.9,px,(fenceH+0.35)/2,pz,plaster);
    box(1.1,0.2,1.1,px,fenceH+0.45,pz,coping,false);}
});
[-7,9,29,33.25].forEach(x=>{box(1.3,6,1.3,x,3,-20,mat.wall);box(1.6,0.3,1.6,x,6.15,-20,mat.plinth);});
/* Entrance runs from the corner pillar to the first fence post: a big sliding gate (about 19') plus a small walk-in gate */
const gate=new THREE.Group(), GATE_CLOSED=25-1, GATE_OPEN=25-17;
let gateTarget=GATE_CLOSED;
const smallGate=new THREE.Group();   /* pivots at its hinge; local +x runs across the opening */
(function(){
  const steel=M(0x2b2e33,{metalness:0.5,roughness:0.45}), goldT=M(0xc9a03c,{metalness:0.6,roughness:0.35}), track=M(0x6d7177,{metalness:0.6,roughness:0.4});
  const L=14.7, Hh=5.6, add=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;gate.add(o);};
  add(L,0.3,0.25,0,0.5,0,steel); add(L,0.3,0.25,0,Hh,0,steel); add(L,0.18,0.2,0,3.0,0,steel);
  [-L/2,L/2].forEach(x=>add(0.3,Hh,0.25,x,Hh/2+0.25,0,steel));
  for(let x=-L/2+0.4;x<L/2;x+=0.4){add(0.07,Hh-0.5,0.07,x,Hh/2+0.3,0,steel);
    const t=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.25,6),goldT);t.position.set(x,Hh+0.27,0);gate.add(t);}
  for(let i=0;i<6;i++){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.18,0.12,14),track);w.rotation.x=Math.PI/2;w.position.set(-L/2+0.8+i*(L-1.6)/5,0.3,0);gate.add(w);}
  gate.position.set(GATE_CLOSED,0.12,-19.25);   /* runs on the inside of the fence */
  scene.add(gate);
  box(32,0.08,0.3,9,0.16,-19.25,track);   /* ground track inside the fence, from the corner pillar to past where the open gate parks */
  /* small walk-in gate between the middle pillar and the first fence post, same style */
  const sx0=29.65, sx1=32.6, sw=sx1-sx0, sh=5.0;   /* small walk-in gate at the far corner, hinged on the corner side */
  smallGate.position.set(25-sx1,0.12,-20); scene.add(smallGate);
  const sg=(w,h,d,x,y,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,0);o.castShadow=true;smallGate.add(o);};
  [0.45,sh,2.7].forEach(y=>sg(sw,0.2,0.18,sw/2,y,steel));
  [0.1,sw-0.1].forEach(x=>sg(0.2,sh,0.18,x,sh/2+0.1,steel));
  for(let x=0.45;x<sw-0.2;x+=0.4){sg(0.07,sh-0.5,0.07,x,sh/2+0.2,steel);
    const t=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.25,6),goldT);t.position.set(x,sh+0.25,0);smallGate.add(t);}
  const lt=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.5,0.25),goldT); lt.position.set(sw-0.35,2.7,-0.15); smallGate.add(lt);
})();
function stepGate(){const d=gateTarget-gate.position.x; if(Math.abs(d)>0.01)gate.position.x+=d*0.06;
  const sgT=gateTarget===GATE_OPEN?-1.4:0, sd=sgT-smallGate.rotation.y; if(Math.abs(sd)>0.002)smallGate.rotation.y+=sd*0.08;}

/* Plinth and floor */
box(25,FL,50,12.5,FL/2,25,mat.plinth);
box(24.2,0.05,49.2,12.5,FL+0.025,25,mat.floor,false).receiveShadow=true;

/* Wall builder: openings are [from,to,bottom,top] measured along the wall */
function wall(x1,z1,x2,z2,t,m,openings,h){
  const WH=h||H;
  const len=Math.hypot(x2-x1,z2-z1), ux=(x2-x1)/len, uz=(z2-z1)/len;
  const horiz=Math.abs(uz)<0.5;
  openings=(openings||[]).slice().sort((a,b)=>a[0]-b[0]);
  const seg=(a,b,y0,y1)=>{
    if(b-a<0.01||y1-y0<0.01)return;
    const c=(a+b)/2, L=b-a;
    box(horiz?L:t,y1-y0,horiz?t:L,x1+ux*c,FL+(y0+y1)/2,z1+uz*c,m);
  };
  let cur=0;
  openings.forEach(o=>{
    seg(cur,o[0],0,WH);
    seg(o[0],o[1],0,o[2]);
    seg(o[0],o[1],o[3],WH);
    cur=o[1];
  });
  seg(cur,len,0,WH);
  return {x1,z1,ux,uz,horiz};
}
/* Movable panes: every window and sliding door is built from framed panes that can slide (or tilt) open */
const roomDoors=[];
const movers=[];   /* {g, closedP, openP, closedQ, openQ, kind:'window'|'slider'} */
function paneGroup(w,pc,pw,yc,h,off,fr){
  const g=new THREE.Group(), hz=w.horiz, ux=-w.ux, uz=w.uz;      /* world direction along the wall (x mirrored) */
  const cx=w.x1+w.ux*pc, cz=w.z1+w.uz*pc;
  g.position.set(25-cx+(hz?0:off),yc,cz+(hz?off:0));
  const m=(sx,sy,sz,x,y,z,mt)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mt);o.position.set(x,y,z);g.add(o);};
  m(hz?pw-2*fr:0.05,h-2*fr,hz?0.05:pw-2*fr,0,0,0,mat.glass);
  [1,-1].forEach(s=>m(hz?pw:0.1,fr,hz?0.1:pw,0,s*(h/2-fr/2),0,mat.frame));
  [1,-1].forEach(s=>{const d=s*(pw/2-fr/2); m(hz?fr:0.1,h,hz?0.1:fr,ux*d,0,uz*d,mat.frame);});
  scene.add(g); return g;
}
function addSliding(w,a,b,yc,h,n,fr,kind){
  const L=b-a, pw=L/n+(n>1?0.1:0), uw=new THREE.Vector3(-w.ux,0,w.uz);
  for(let i=0;i<n;i++){
    const pc=n>1?a+pw/2+i*(L-pw)/(n-1):(a+b)/2, off=(i-(n-1)/2)*0.09;
    const g=paneGroup(w,pc,pw,yc,h,off,fr), cp=g.position.clone();
    movers.push({g,kind,closedP:cp,openP:cp.clone().add(uw.clone().multiplyScalar(-(pc-(a+pw/2)))),closedQ:g.quaternion.clone(),openQ:g.quaternion.clone()});
  }
}
/* Windows are casements: each leaf hangs on its own vertical hinge and swings outward, standing open at about 75 degrees.
   Two leaves are hinged at the outer edges; with three, the left and middle leaves are hinged on their left edge and the right leaf on its right. */
const WIN_OPEN=1.3, Y_AXIS=new THREE.Vector3(0,1,0), brassW=M(0xc8962e,{metalness:0.6,roughness:0.35});
function leafGroup(w,pw,h,fr,e){
  const g=new THREE.Group(), hz=w.horiz, ux=-w.ux*e, uz=w.uz*e;   /* ux, uz: world direction from the hinge along the leaf */
  const m=(sx,sy,sz,d,y,mt)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mt);o.position.set(ux*d,y,uz*d);o.castShadow=true;g.add(o);};
  m(hz?pw-2*fr:0.05,h-2*fr,hz?0.05:pw-2*fr,pw/2,0,mat.glass);
  [1,-1].forEach(s=>m(hz?pw:0.1,fr,hz?0.1:pw,pw/2,s*(h/2-fr/2),mat.frame));
  [fr/2,pw-fr/2].forEach(d=>m(hz?fr:0.1,h,hz?0.1:fr,d,0,mat.frame));
  m(hz?0.07:0.2,0.45,hz?0.2:0.07,pw-fr-0.12,0,brassW);   /* handle on the free edge */
  return g;
}
function windowAt(w,a,b,sill,head,panels){
  const L=b-a, n=Math.min(3,Math.max(1,panels||Math.round(L/2))), h=head-sill, yc=FL+(sill+head)/2, pw=L/n;
  const uw=new THREE.Vector3(-w.ux,0,w.uz);
  const nrm=new THREE.Vector3(-uw.z,0,uw.x), mid=a+L/2;   /* swing outward, away from the middle of the house */
  if(nrm.x*(25-(w.x1+w.ux*mid)-12.5)+nrm.z*(w.z1+w.uz*mid-25)<0)nrm.negate();
  const swing=e=>(new THREE.Vector3(uw.z*e,0,-uw.x*e).dot(nrm)>0?1:-1);   /* rotation sign that moves the free edge toward nrm */
  const hinge=s=>new THREE.Vector3(25-(w.x1+w.ux*s),yc,w.z1+w.uz*s);
  const leaf=(e,pos,ang,parent)=>{
    const g=leafGroup(w,pw,h,0.1,e); g.position.copy(pos); (parent||scene).add(g);
    movers.push({g,kind:'window',closedP:pos.clone(),openP:pos.clone(),closedQ:new THREE.Quaternion(),openQ:new THREE.Quaternion().setFromAxisAngle(Y_AXIS,ang)});
    return g;};
  leaf(1,hinge(a),swing(1)*WIN_OPEN);
  if(n===3)leaf(1,hinge(a+pw),swing(1)*WIN_OPEN);
  if(n>1)leaf(-1,hinge(b),swing(-1)*WIN_OPEN);
}
function doorAt(w,a,b,head,n,style){
  const c=(a+b)/2,L=b-a;
  if(style==='none')return;   /* opening only; the leaf is drawn separately as a hinged door */
  if(style==='slide'){addSliding(w,a,b,FL+(head-0.05)/2,head-0.05,Math.max(2,n||2),0.18,'slider');return;}
  box(w.horiz?L-0.1:0.18,head-0.05,w.horiz?0.18:L-0.1,w.x1+w.ux*c,FL+head/2,w.z1+w.uz*c,mat.door);
  for(let i=1;i<(n||1);i++){
    const p=a+L*i/n;
    box(w.horiz?0.15:0.32,head-0.05,w.horiz?0.32:0.15,w.x1+w.ux*p,FL+head/2,w.z1+w.uz*p,mat.frame,false);
  }
}
function glassBlocks(w,a,b,sill,head){
  /* 6" glass blocks with a nested-diamond motif in gold and blue tint */
  const s=0.5, cols=Math.round((b-a)/s), rows=Math.round((head-sill)/s);
  const clear=M(0xd6e8ee,{roughness:0.15,transparent:true,opacity:0.72});
  const gold=M(0xe2a53e,{roughness:0.2,transparent:true,opacity:0.85,emissive:0x3a2200});
  const blue=M(0x4f86c6,{roughness:0.2,transparent:true,opacity:0.8});
  const ci=(cols-1)/2, cj=(rows-1)/2;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const d=Math.abs(i-ci)+Math.abs(j-cj);
    const m=(d===0||d===2)?gold:(d===4?blue:clear);
    const p=a+s*(i+0.5), y=FL+sill+s*(j+0.5);
    box(w.horiz?s-0.04:0.4,s-0.04,w.horiz?0.4:s-0.04,w.x1+w.ux*p,y,w.z1+w.uz*p,m,false);
  }
  const L=b-a, c=(a+b)/2, h=head-sill;
  [[c,FL+sill-0.08,L+0.3,0.16],[c,FL+head+0.08,L+0.3,0.16]].forEach(([p,y,l,t])=>box(w.horiz?l:0.85,t,w.horiz?0.85:l,w.x1+w.ux*p,y,w.z1+w.uz*p,mat.plinth,false));
  [a-0.08,b+0.08].forEach(p=>box(w.horiz?0.16:0.85,h,w.horiz?0.85:0.16,w.x1+w.ux*p,FL+sill+h/2,w.z1+w.uz*p,mat.plinth,false));
}
function ext(x1,z1,x2,z2,wins,doors,blocks){
  blocks=blocks||[];
  /* set each outer wall inside the plinth edge so the corners close up cleanly */
  const e=EXT/2;
  if(z1===z2){const s=z1<25?e:-e; z1+=s; z2+=s;} else {const s=x1<12.5?e:-e; x1+=s; x2+=s;}
  const ops=wins.map(o=>[o[0],o[1],o[2],o[3]]).concat(doors.map(d=>[d[0],d[1],0,7])).concat(blocks.map(o=>[o[0]-0.16,o[1]+0.16,o[2]-0.16,o[3]+0.16]));
  const w=wall(x1,z1,x2,z2,EXT,mat.wall,ops);
  blocks.forEach(o=>glassBlocks(w,o[0],o[1],o[2],o[3]));
  wins.forEach(o=>windowAt(w,o[0],o[1],o[2],o[3],o[4]));
  doors.forEach(d=>doorAt(w,d[0],d[1],7,d[2]||1,d[3]));
}
/* Exterior walls (positions read from the approved plan) */
ext(0,0,25,0,[[11,16.5,3,7],[18,23.5,3,7]],[[3,8,2,'none']],[[1,2.5,0,7],[8.4,9.9,0,7]]); /* front: glass-block strip each side of main door, then 2 windows */
roomDoor(3,EXT/2,5.5,EXT/2,1,0,true); roomDoor(8,EXT/2,5.5,EXT/2,1,0,true);   /* main double door: carved teak leaves, open inward */
[2.85,8.15].forEach(x=>{box(0.3,7.1,0.12,x,FL+3.55,-0.06,M(0x4a2a14,{roughness:0.55}));box(0.06,7.1,0.04,x,FL+3.55,-0.13,M(0xc9a03c,{metalness:0.6,roughness:0.35}),false);});   /* door casing with a gilt bead */
ext(0,0,0,50,[[14.6,17.1,5,7],[23,28,3,7],[41,47,3,7]],[[3.4,9.1,3,'slide'],[33.5,36.5,1,'none']],[[1,2.5,0.5,7],[9.9,11.4,0.5,7]]); /* left side; glass-block strips beside the living room slider; prayer room has a small high window like the bath */
ext(25,0,25,50,[[10.5,15.5,3,7],[18.5,23.5,3,7],[44,49,3,7,2]],[[2.5,7.5,3,'slide'],[25.5,31.5,3,'slide'],[40.5,43,1,'none']]); /* this side follows the elevation sketch; bedroom 2 window and side door face the walkway to the annex */
ext(0,50,25,50,[[1.75,8.25,3,7],[11.5,14,5,7],[16.75,23.25,3,7]],[]);   /* rear: kitchen and bedroom 2 three-panel windows, bath window */

/* Interior walls; gaps are doors/openings with a 7' head */
/* interior walls run half a thickness past an end that meets another inside wall, so corners close up,
   but stop at the inner face of an outer wall so they never poke through the outside of the house */
const iw=(x1,z1,x2,z2,ops)=>{
  const e=INT/2, L=Math.hypot(x2-x1,z2-z1), ux=(x2-x1)/L, uz=(z2-z1)/L;
  const onEdge=(x,z)=>x<=0.01||x>=24.99||z<=0.01||z>=49.99;
  const s0=onEdge(x1,z1)?EXT:-e, s1=onEdge(x2,z2)?-EXT:e;
  return wall(x1+ux*s0,z1+uz*s0,x2+ux*s1,z2+uz*s1,INT,mat.inner,(ops||[]).map(o=>[o[0]-s0,o[1]-s0,0,o[2]||7]));
};
iw(0,12,19,12,[[5,13,8]]);       /* living / prayer archway */
iw(19,12,19,20);                 /* prayer side wall, no door */
iw(0,20,19,20,[[15.6,18.6]]);    /* prayer / bedroom 1; prayer door from dining, at the corner by the prayer side wall */
iw(10,20,10,32);                 /* bedroom 1 / dining */
iw(0,32,10,32,[[6.8,9.8]]);      /* bedroom 1 door */
iw(0,38,10,38);                  /* kitchen front wall (solid) */
iw(10,38,10,50,[[0.2,2.8],[8.6,11.2]]); /* kitchen side wall, joined to the bath; kitchen door off the lobby, bath door at the back end */
iw(10,41,15,41);                 /* bath front wall (solid) */
iw(15,38,15,50,[[0.2,2.8]]);     /* bedroom 2 side wall, joined to the bath; bedroom 2 door off the lobby */
iw(15,38,25,38);                 /* bedroom 2 front wall (solid) */
box(5,3,INT,12.5,FL+8.5,38,mat.inner);   /* wall slab above the lobby opening, 7' clear below */
box(5.05,3,INT,21.725,FL+8.5,20,mat.inner); /* wall slab over the opening between living and dining, beside the prayer room */
box(5.05,3,INT,21.725,FL+8.5,12,mat.inner); /* matching slab at the front end of that passage */

/* Prayer room raised 1' above the house floor. Inside the dining door a square is left at
   house-floor level, with an L-shaped half step around it up to the platform. */
const prayM=M(0xe8dcc2,{roughness:0.5});
box(13.85,1,7.6,7.675,FL+0.5,16,prayM);                         /* main platform */
box(4.2,1,3.6,16.7,FL+0.5,14,prayM);                            /* platform beyond the stair */
box(1,0.5,4,15.1,FL+0.25,17.8,prayM);                           /* step along the side of the square */
box(3.2,0.5,1,17.2,FL+0.25,16.3,prayM);                         /* step along the back of the square */
box(8,0.5,1,9,FL+0.25,11.3,prayM);                              /* step at the archway from living */

/* Wooden doors to each room, shown swung open about 75 degrees into the room */
function roomDoor(hx,hz,ex,ez,side,xs,ornate){
  const wood=M(ornate?0x4a2a14:0x8a5a33,{roughness:0.55}), brass=M(0xc9a03c,{metalness:0.6,roughness:0.35});
  const hinge=new THREE.Vector3(25-hx,0,hz), E=new THREE.Vector3(25-ex,0,ez), L=hinge.distanceTo(E);
  const d=E.clone().sub(hinge).normalize(), a=75*Math.PI/180, closedY=-Math.atan2(d.z,d.x);
  const f=d.multiplyScalar(Math.cos(a)).add(xs?new THREE.Vector3(-xs*Math.sin(a),0,0):new THREE.Vector3(0,0,side*Math.sin(a)));
  const pivot=new THREE.Group(); pivot.position.copy(hinge); pivot.rotation.y=-Math.atan2(f.z,f.x);
  const leaf=new THREE.Mesh(new THREE.BoxGeometry(L-0.1,6.9,0.15),wood);
  leaf.position.set(L/2,FL+3.47,0); leaf.castShadow=true; leaf.receiveShadow=true; pivot.add(leaf);
  [-1,1].forEach(s=>{const k=new THREE.Mesh(new THREE.SphereGeometry(0.09,10,8),brass);k.position.set(L-0.35,FL+3.3,s*0.12);pivot.add(k);});
  /* raised panels on BOTH faces; the main door gets three panels with gilded beading and brass studs */
  const panM=M(ornate?0x6b3a1c:0x75482a,{roughness:0.55}), pw=L-0.7, ph=ornate?1.75:2.6, rows=ornate?3:2;
  const add=(sx,sy,sz,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;pivot.add(o);};
  [-1,1].forEach(sd=>{
    for(let i=0;i<rows;i++){
      const py=ornate?FL+1.25+i*2.2:FL+1.9+i*3.1;
      add(pw,ph,0.04,L/2,py,sd*0.095,panM);
      if(ornate){[[pw,0.05,0,ph/2],[pw,0.05,0,-ph/2]].forEach(([w,h,dx,dy])=>add(w,h,0.03,L/2+dx,py+dy,sd*0.12,brass));
        [-1,1].forEach(e=>add(0.05,ph,0.03,L/2+e*pw/2,py,sd*0.12,brass));
        const st=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),brass); st.position.set(L/2,py,sd*0.13); pivot.add(st);}
    }
    if(ornate)for(let k=0;k<7;k++)[0.18,L-0.18].forEach(x=>{const st=new THREE.Mesh(new THREE.SphereGeometry(0.045,8,6),brass);st.position.set(x,FL+0.4+k*1.05,sd*0.09);pivot.add(st);});
  });
  scene.add(pivot);
  roomDoors.push({p:pivot,open:pivot.rotation.y,closed:closedY});
}
roomDoor(9.8,32,6.8,32,-1);    /* bedroom 1, hinged on the dining-wall side */
roomDoor(EXT/2,33.5,EXT/2,36.5,0,1); /* side door to the passage, centred and shown open */
roomDoor(10,38.2,10,40.8,0,-1); /* kitchen, off the lobby, hinged at the front-wall end */
roomDoor(10,49.2,10,46.6,0,1);  /* bath, from the kitchen side at the back */
roomDoor(15,38.2,15,40.8,0,1);  /* bedroom 2, off the lobby, hinged at the front-wall end */
roomDoor(18.6,20,15.6,20,-1);  /* prayer room */

/* Indian home mandir against the back wall of the prayer room, facing the living-room archway */
(function(){
  const g=new THREE.Group();
  const marble=M(0xf4f0e8,{roughness:0.35}), gold=M(0xd4a73a,{metalness:0.6,roughness:0.3}),
        maroon=M(0x7a1a1a,{roughness:0.7}), brass=M(0xc8962e,{metalness:0.7,roughness:0.3}),
        flame=new THREE.MeshStandardMaterial({color:0xffb347,emissive:0xff8c1a,emissiveIntensity:1.2}),
        marigold=M(0xf28c1e), yellow=M(0xf6c623), red=M(0xc62828), white=M(0xffffff), green=M(0x2e7d32);
  const add=(geo,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
  const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d), C=(a,b,h,n)=>new THREE.CylinderGeometry(a,b,h,n||16), S=r=>new THREE.SphereGeometry(r,14,10);

  /* stepped marble pedestal with gold edging */
  [[8,0.5,2.4,0.25],[7.4,0.5,2.0,0.75],[6.8,0.4,1.7,1.2]].forEach(([w,h,d,y])=>{
    add(B(w,h,d),marble,0,y,-d/2);
    add(B(w+0.02,0.07,0.04),gold,0,y+h/2-0.04,-d-0.01);
  });
  /* maroon backdrop with gold arch */
  add(B(7.6,5.6,0.12),maroon,0,2.8,-0.06);
  add(new THREE.TorusGeometry(1.6,0.07,8,32,Math.PI),gold,0,3.2,-0.14);
  [-1.6,1.6].forEach(x=>add(B(0.14,1.8,0.08),gold,x,2.3,-0.14));
  add(new THREE.CircleGeometry(0.55,32),M(0xe8a33a,{emissive:0x5a3000}),0,2.75,-0.13).rotation.y=Math.PI;
  /* four pillars, canopy and temple spire */
  [[-3.1,-0.3],[3.1,-0.3],[-3.1,-1.5],[3.1,-1.5]].forEach(([x,z])=>{
    add(C(0.1,0.12,2.4),marble,x,2.6,z);
    add(B(0.3,0.12,0.3),gold,x,1.46,z); add(B(0.3,0.12,0.3),gold,x,3.74,z);
  });
  add(B(6.7,0.22,1.7),marble,0,3.91,-0.9);
  add(B(6.72,0.07,0.04),gold,0,3.86,-1.76);
  add(new THREE.CylinderGeometry(0.15,0.95,1.5,8),marble,0,4.77,-0.9);
  [0.6,1.0,1.35].forEach(t=>add(C(0.95-0.8*t/1.5+0.03,0.95-0.8*t/1.5+0.03,0.05,8),gold,0,4.02+t,-0.9));
  add(S(0.22),gold,0,5.6,-0.9,1,0.5,1);
  add(S(0.12),gold,0,5.78,-0.9);
  add(new THREE.ConeGeometry(0.06,0.25,10),gold,0,5.98,-0.9);
  [[-3.1,-0.3],[3.1,-0.3],[-3.1,-1.5],[3.1,-1.5]].forEach(([x,z])=>{
    add(new THREE.ConeGeometry(0.2,0.45,8),marble,x,4.25,z); add(S(0.05),gold,x,4.5,z);
  });
  /* Jagannath, Subhadra and Balabhadra in the Puri style: wide heads, large round eyes, broad red smiles,
     stub arms reaching forward (none for Subhadra). From the devotee's side: Balabhadra left, Subhadra centre, Jagannath right. */
  function deity(x,k,face,dress,trim,roundEyes,arms){
    const z=-0.75, y0=1.4, black=M(0x111111), white=M(0xffffff,{roughness:0.3}), red=M(0xc0262d), faceM=M(face,{roughness:0.45});
    add(C(0.36*k,0.4*k,0.1),M(0xe85a98),x,y0+0.05,z);                              /* lotus seat */
    add(C(0.27*k,0.24*k,0.5*k),M(dress,{roughness:0.6}),x,y0+0.1+0.25*k,z);         /* robe */
    add(new THREE.TorusGeometry(0.26*k,0.03*k,6,24),gold,x,y0+0.12+0.48*k,z).rotation.x=Math.PI/2;
    const hy=y0+0.1+0.5*k+0.29*k, fz=z-0.21*k-0.012;
    add(B(0.68*k,0.58*k,0.42*k),faceM,x,hy,z);                                       /* head */
    add(B(0.72*k,0.1*k,0.46*k),gold,x,hy+0.33*k,z);                                  /* crown band */
    add(B(0.5*k,0.18*k,0.3*k),M(trim),x,hy+0.47*k,z);
    add(new THREE.ConeGeometry(0.09*k,0.26*k,10),gold,x,hy+0.68*k,z);                /* crest */
    [-1,1].forEach(sd=>{
      const ex=x+sd*0.16*k, ey=hy+0.07*k;
      const w=add(C(0.115*k,0.115*k,0.02),white,ex,ey,fz); w.rotation.x=Math.PI/2; if(!roundEyes)w.scale.set(1,1,0.6);
      const p=add(C(0.05*k,0.05*k,0.02),black,ex,ey,fz-0.012); p.rotation.x=Math.PI/2;
      if(roundEyes)add(new THREE.TorusGeometry(0.118*k,0.014*k,6,24),red,ex,ey,fz-0.006);
      if(arms){const a=add(C(0.065*k,0.06*k,0.38*k),faceM,x+sd*0.3*k,y0+0.1+0.42*k,z-0.22*k); a.rotation.x=Math.PI/2;}
    });
    add(new THREE.TorusGeometry(0.15*k,0.028*k,6,20,Math.PI),red,x,hy-0.12*k,fz).rotation.z=Math.PI;   /* smile */
    add(B(0.05*k,0.12*k,0.02),M(trim),x,hy+0.2*k,fz);                               /* tilak */
    for(let i=0;i<18;i++){const t=i/17, ang=Math.PI*(0.15+0.7*t);                    /* marigold garland */
      add(S(0.035*k),i%2?yellow:marigold,x+Math.cos(ang)*0.3*k,y0+0.12+0.47*k-Math.sin(ang)*0.22*k,z-0.25*k);}
  }
  deity( 1.6,1.0 ,0xf3f0e8,0x2a5db0,0xf2c230,false,true);   /* Balabhadra: white, blue robe */
  deity( 0  ,0.75,0xf2c230,0xc0262d,0xffffff,false,false);  /* Subhadra: yellow, red robe, no arms */
  deity(-1.6,0.95,0x161616,0xf2c230,0xc0262d,true ,true);   /* Jagannath: dark, round eyes, yellow robe */
  /* marigold garland across the canopy front */
  for(let i=0;i<=44;i++){const t=i/44, x=-3.1+6.2*t, y=3.72-0.7*Math.sin(Math.PI*t);
    add(S(0.065),i%2?yellow:marigold,x,y,-1.62);}
  [-3.1,3.1].forEach(x=>{for(let i=0;i<14;i++)add(S(0.06),i%2?yellow:marigold,x,3.6-i*0.15,-1.62);});
  /* small diyas on the middle step */
  [-3.3,-2.6,-1.9,1.9,2.6,3.3].forEach(x=>{add(C(0.1,0.06,0.07),brass,x,1.04,-1.85);add(new THREE.ConeGeometry(0.035,0.12,8),flame,x,1.14,-1.85);});
  /* tall brass kuthu vilakku lamps on each side */
  [-4.4,4.4].forEach(x=>{
    add(C(0.12,0.35,0.15),brass,x,0.08,-1.3);
    add(C(0.04,0.05,2.6),brass,x,1.45,-1.3);
    add(S(0.1),brass,x,0.9,-1.3); add(S(0.08),brass,x,2.0,-1.3);
    add(C(0.32,0.12,0.12),brass,x,2.8,-1.3);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(new THREE.ConeGeometry(0.04,0.14,8),flame,x+Math.cos(a)*0.26,2.93,-1.3+Math.sin(a)*0.26);}
    add(new THREE.ConeGeometry(0.06,0.22,10),brass,x,3.0,-1.3);
  });
  /* hanging brass bell */
  add(new THREE.CylinderGeometry(0.01,0.01,0.6,6),brass,3.7,4.6,-1.9);
  add(new THREE.CylinderGeometry(0.06,0.16,0.22,14,1,true),brass,3.7,4.2,-1.9);
  /* rangoli in front of the altar */
  [[0.95,red],[0.78,yellow],[0.6,white],[0.42,marigold],[0.24,green],[0.1,red]].forEach(([r,m],i)=>{
    const d=add(new THREE.CircleGeometry(r,i%2?8:32),m,0,0.012+i*0.002,-3.4); d.rotation.x=-Math.PI/2;
  });
  const glow=new THREE.PointLight(0xffb060,0.7,12); glow.position.set(0,2.4,-2.2); g.add(glow);
  g.position.set(25-9,FL+1,19.8);
  scene.add(g);
})();

/* Bedroom 1 furniture: queen bed against the dining-side wall, side tables, wardrobe, rug, armchair */
(function(){
  const wood=M(0x8a5a33,{roughness:0.6}), dark=M(0x5c3b22), linen=M(0xf7f4ee), duvet=M(0x3f7f86), throwM=M(0xd9a441),
        rug=M(0xb5654a), shade=new THREE.MeshStandardMaterial({color:0xfff1d6,emissive:0x6b5426,roughness:0.8}), brass=M(0xc8962e,{metalness:0.6,roughness:0.35}), fabric=M(0x8f9f86);
  const cyl=(x,y,z,rt,rb,h,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,18),m);o.position.set(25-x,y,z);o.castShadow=true;scene.add(o);};
  box(5.6,0.04,6.4,5.6,FL+0.07,25.8,rug,false).receiveShadow=true;
  box(6.7,1.1,5.1,6.45,FL+0.6,25,wood);            /* bed frame */
  box(6.5,0.6,4.9,6.4,FL+1.45,25,linen);           /* mattress */
  box(0.3,3.6,5.4,9.65,FL+1.8,25,dark);            /* headboard */
  box(4.6,0.16,5.05,5.2,FL+1.82,25,duvet);         /* duvet */
  box(1.0,0.2,5.1,3.6,FL+1.92,25,throwM);          /* throw at the foot */
  [23.8,26.2].forEach(z=>box(1.1,0.4,2.0,8.75,FL+1.95,z,linen));
  [21.5,28.2].forEach(z=>{
    box(1.5,1.9,1.5,9.0,FL+0.95,z,wood);
    box(1.52,0.05,0.04,9.0,FL+1.3,z-0.76,brass);
    cyl(9.0,FL+2.15,z,0.18,0.22,0.5,brass);
    cyl(9.0,FL+2.65,z,0.32,0.45,0.55,shade);
  });
  box(4,7,2,3.0,FL+3.5,21.2,wood);                 /* wardrobe */
  box(0.05,6.8,0.04,3.0,FL+3.5,22.21,dark);
  [2.8,3.2].forEach(x=>box(0.08,0.9,0.08,x,FL+3.6,22.25,brass));
  box(2,1.3,2,2.2,FL+0.65,30.3,fabric);            /* armchair */
  box(0.45,2.8,2,1.1,FL+1.4,30.3,fabric);
  [29.25,31.35].forEach(z=>box(2,1.9,0.35,2.2,FL+0.95,z,fabric));
})();

/* Kitchen: L-shaped counter (hob and sink), fridge, front counter with microwave, wall cabinets, small dining table */
(function(){
  const cab=M(0xf1ede5,{roughness:0.5}), top=M(0x2d2d2f,{roughness:0.25,metalness:0.1}), steel=M(0xc7cbd0,{metalness:0.7,roughness:0.3}),
        black=M(0x1c1c1e,{roughness:0.3}), wood=M(0x9a6b42,{roughness:0.6}), brassM=M(0xc8962e,{metalness:0.6,roughness:0.35}),
        tile=M(0xd9e4e1,{roughness:0.3}), red=M(0xc0392b), green=M(0x5a9e3a), orange=M(0xf08a24), yellow=M(0xf2c230),
        glow=new THREE.MeshStandardMaterial({color:0xfff1d6,emissive:0x8a6a30}), blueF=new THREE.MeshStandardMaterial({color:0x3b6fd8,emissive:0x1d3f99});
  const cyl=(x,y,z,rt,rb,h,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),m);o.position.set(25-x,y,z);o.castShadow=true;scene.add(o);return o;};
  const counter=(w,d,x,z)=>{box(w,2.85,d,x,FL+1.425,z,cab);box(w+0.05,0.12,d+0.05,x,FL+2.91,z,top);};
  /* side counter along the outer wall, rear counter under the back window */
  counter(2,8.8,1.75,45.2);
  counter(4.05,2,4.78,48.6);
  for(let z=41.3;z<49;z+=1.5)box(0.03,2.4,0.04,2.76,FL+1.4,z,M(0xcfc8ba));   /* cabinet door lines */
  for(let x=3.25;x<6.8;x+=1.35)box(0.04,2.4,0.03,x,FL+1.4,47.58,M(0xcfc8ba));
  box(0.05,1.8,2.4,0.8,FL+3.9,48.4,tile);   /* backsplash behind the hob, clear of the side window */
  /* gas hob with four burners and a hood, past the side window */
  box(1.7,0.06,2.0,1.75,FL+3.0,48.5,black);
  [[1.35,48.05],[2.15,48.05],[1.35,48.95],[2.15,48.95]].forEach(([x,z])=>{cyl(x,FL+3.06,z,0.17,0.17,0.04,steel);cyl(x,FL+3.08,z,0.09,0.09,0.02,blueF);});
  box(1.9,0.9,2.2,1.7,FL+6.6,48.5,steel);
  /* the chimney duct above the hood is left out on purpose */
  cyl(1.6,FL+3.3,48.05,0.42,0.38,0.45,steel);                               /* cooking pot */
  /* sink and tap under the back window */
  box(1.8,0.06,1.2,5.0,FL+2.99,48.55,M(0x9aa0a6,{metalness:0.6,roughness:0.25}));
  box(1.6,0.05,1.0,5.0,FL+2.95,48.55,M(0x55595e));
  cyl(5.0,FL+3.5,49.35,0.05,0.06,1.0,steel);
  const spout=cyl(5.0,FL+3.95,49.05,0.04,0.04,0.65,steel); spout.rotation.x=Math.PI/2;
  cyl(6.1,FL+3.1,48.8,0.05,0.16,0.02,steel);
  /* fridge in the front corner */
  box(2.4,6.3,2.3,2.0,FL+3.15,39.45,steel);
  box(2.42,0.03,2.32,2.0,FL+4.3,39.45,M(0x8d9298));
  [5.3,3.0].forEach(y=>box(0.08,1.2,0.12,3.0,FL+y,40.65,M(0x6e7378)));
  /* front counter with microwave, kettle and wall cabinets above */
  counter(3.7,2,5.15,39.2);
  box(1.7,1.0,1.3,4.0,FL+3.5,39.05,black); box(1.1,0.75,0.02,3.85,FL+3.5,39.71,M(0x3a3f45));
  cyl(5.9,FL+3.35,39.3,0.28,0.33,0.75,M(0xb73a2f)); 
  box(3.7,2.2,1.2,5.15,FL+6.6,38.8,cab);
  box(0.03,2.0,0.03,5.15,FL+6.6,39.41,M(0xcfc8ba));
  /* everyday things: cutting board, jars, plates */
  box(1.2,0.06,1.6,1.75,FL+3.0,43.0,wood);
  [41.3,41.75,42.2].forEach((z,i)=>cyl(1.3,FL+3.2,z,0.15,0.15,0.4,[brassM,M(0xd9d4c7),brassM][i]));
  [0,1,2].forEach(i=>cyl(1.6,FL+3.0+i*0.05,45.2,0.4,0.36,0.04,M(0xffffff)));
})();

/* Pantry (former bathroom): shelving on two walls stocked with kitchen goods, sacks on the floor; door swing kept clear */
(function(){
  const ply=M(0xb08654,{roughness:0.7}), post=M(0x7d5a36);
  const cols=[0xc0392b,0xf2c230,0x27ae60,0xe67e22,0x8e44ad,0xecf0f1,0x795548,0x2980b9,0xd35400,0x16a085];
  let ci=0; const nextM=()=>M(cols[(ci++)%cols.length],{roughness:0.45});
  const cyl=(x,y,z,r,h,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,14),m);o.position.set(25-x,y,z);o.castShadow=true;scene.add(o);};
  const levels=[0.5,2.2,3.9,5.6,7.3];
  function unit(x0,x1,z0,z1,alongZ){
    const cx=(x0+x1)/2, cz=(z0+z1)/2, w=x1-x0, d=z1-z0;
    levels.forEach(y=>box(w,0.08,d,cx,FL+y,cz,ply));
    [[x0+0.05,z0+0.05],[x1-0.05,z0+0.05],[x0+0.05,z1-0.05],[x1-0.05,z1-0.05]].forEach(([x,z])=>box(0.1,7.5,0.1,x,FL+3.75,z,post));
    levels.slice(0,4).forEach((y,li)=>{
      const len=alongZ?d:w, n=Math.floor(len/0.55);
      for(let i=0;i<n;i++){
        const t=(i+0.5)/n, x=alongZ?cx:x0+w*t, z=alongZ?z0+d*t:cz, kind=(i+li)%3;
        if(kind===0)cyl(x,FL+y+0.42,z,0.2,0.75,new THREE.MeshStandardMaterial({color:cols[(i+li*3)%cols.length],transparent:true,opacity:0.8,roughness:0.2}));
        else if(kind===1)box(0.45,0.9,0.4,x,FL+y+0.49,z,nextM());
        else{cyl(x,FL+y+0.25,z,0.14,0.42,M(0xb8bcc2,{metalness:0.6,roughness:0.3}));cyl(x,FL+y+0.68,z,0.14,0.42,M(0xb8bcc2,{metalness:0.6,roughness:0.3}));}
      }
    });
  }
  unit(13.5,14.75,41.25,49.55,true);        /* tall shelving along the bedroom-2 side */
  unit(10.25,13.4,41.25,42.45,false);       /* shelving along the front wall */
  [[10.9,43.3],[11.9,43.3],[11.4,44.3]].forEach(([x,z],i)=>{  /* rice and flour sacks */
    const s=new THREE.Mesh(new THREE.SphereGeometry(0.5,14,10),M(i===2?0xe8dcc0:0xd8c8a0,{roughness:0.95}));
    s.scale.set(1,1.5,0.8); s.position.set(25-x,FL+0.7,z); s.castShadow=true; scene.add(s);
  });
  box(1.4,1.0,1.0,12.6,FL+0.5,45.6,M(0x8a6a44));  /* storage crate */
})();

/* Bedroom 2 furniture: bed against the pantry wall, side tables, wardrobe on the front wall, desk under the side window */
(function(){
  const wood=M(0x7a5232,{roughness:0.6}), dark=M(0x4a3020), linen=M(0xf7f4ee), duvet=M(0x8e3b46), throwM=M(0xe0c27a),
        rug=M(0x51707a), shade=new THREE.MeshStandardMaterial({color:0xfff1d6,emissive:0x6b5426,roughness:0.8}),
        brass=M(0xc8962e,{metalness:0.6,roughness:0.35}), fabric=M(0x5f6f8c);
  const cyl=(x,y,z,rt,rb,h,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,18),m);o.position.set(25-x,y,z);o.castShadow=true;scene.add(o);};
  box(5.6,0.04,6.0,18.6,FL+0.07,45.6,rug,false).receiveShadow=true;
  box(6.3,1.1,5.1,18.45,FL+0.6,45.5,wood);          /* bed frame */
  box(6.1,0.6,4.9,18.5,FL+1.45,45.5,linen);         /* mattress */
  box(0.3,3.6,5.4,15.35,FL+1.8,45.5,dark);          /* headboard on the pantry wall */
  box(4.4,0.16,5.05,19.4,FL+1.82,45.5,duvet);
  box(1.0,0.2,5.1,21.0,FL+1.92,45.5,throwM);
  [44.3,46.7].forEach(z=>box(1.1,0.4,2.0,16.2,FL+1.95,z,linen));
  [42.2,48.8].forEach(z=>{
    box(1.4,1.9,1.4,16.0,FL+0.95,z,wood);
    cyl(16.0,FL+2.15,z,0.18,0.22,0.5,brass);
    cyl(16.0,FL+2.65,z,0.32,0.45,0.55,shade);
  });
  box(4,7,2,21.0,FL+3.5,39.2,wood);                 /* wardrobe */
  box(0.05,6.8,0.04,21.0,FL+3.5,40.21,dark);
  [20.8,21.2].forEach(x=>box(0.08,0.9,0.08,x,FL+3.6,40.25,brass));
  box(1.8,0.12,3.4,23.35,FL+2.5,46.5,wood);         /* desk under the side window */
  [[22.55,44.9],[22.55,48.1]].forEach(([x,z])=>box(0.12,2.45,0.12,x,FL+1.22,z,wood));
  box(0.12,2.45,3.3,24.15,FL+1.22,46.5,wood);
  box(1.3,0.12,1.3,22.9,FL+1.5,46.5,fabric);        /* chair tucked in */
  box(0.12,1.6,1.3,22.3,FL+2.3,46.5,fabric);
  [[22.4,45.9],[23.4,45.9],[22.4,47.1],[23.4,47.1]].forEach(([x,z])=>box(0.1,1.45,0.1,x,FL+0.72,z,dark));
  cyl(23.6,FL+2.75,45.3,0.12,0.15,0.35,brass); cyl(23.6,FL+3.1,45.3,0.25,0.32,0.4,shade);
})();

const roof=new THREE.Group(); scene.add(roof);
/* Side balcony on the living-room side, paved at ground level out to 1' short of the boundary, in two parts:
   an open pergola on pillars in front of the sliding door, and a covered bay whose hipped roof
   runs into the main roof as a wing, in front of the small prayer-room window */
(function(){
  const pave=M(0xcbbfa8,{roughness:0.55}), colM=M(0xdcab6e), timber=M(0x8a6a44,{roughness:0.7});   /* balcony pillars and beams in the house ochre */
  const D=6, G=0.12, top=FL+7.6, eaveMain=FL+H;   /* balcony 6' deep, 1' short of the side wall */
  const px=-(D-0.3);
  box(D,0.1,20,-D/2,G+0.05,10,pave);                    /* paving at ground level */
  const pillar=(x,z,h)=>{box(0.6,h-G,0.6,x,G+(h-G)/2,z,colM);box(0.85,0.25,0.85,x,G+0.12,z,colM);};
  /* flat concrete canopy over the sliding door, level with the covered bay, on two corner pillars,
     with a rectangular open void in the middle to let rain through */
  const conc=M(0xdcab6e,{roughness:0.8}), ct=eaveMain-0.7, W=D+0.6, pp=-(D+0.05);   /* canopy slab in the house ochre */
  /* slab is 0.7' thick, the same depth as the bay roof's edge, top level with the eave */
  [box(0.675,0.7,12.15,-6.2625,ct+0.35,5.925,conc),        /* slab, outer strip (front corner to the living/prayer wall line) */
   box(2.925,0.7,12.15,-1.4625,ct+0.35,5.925,conc),        /* slab, strip by the wall (partly under the main roof) */
   box(3,0.7,4.075,-4.425,ct+0.35,1.8875,conc),            /* slab, front of the void */
   box(3,0.7,4.075,-4.425,ct+0.35,9.9625,conc),            /* slab, back of the void */
   box(3.3,0.2,0.15,-4.425,ct+0.8,3.925,conc), box(3.3,0.2,0.15,-4.425,ct+0.8,7.925,conc),   /* kerb round the void, centred on the exposed slab */
   box(0.15,0.2,4,-5.925,ct+0.8,5.925,conc), box(0.15,0.2,4,-2.925,ct+0.8,5.925,conc)].forEach(m=>roof.add(m));
  /* covered bay: beams at the main eave height, roof joined to the main roof */
  const bt=eaveMain-0.7;
  /* three pillars along the outer edge, lined up with the room walls: front corner, the living/prayer wall, and the prayer/bedroom 1 wall */
  [0.4,12,20].forEach(z=>pillar(pp,z,bt));
  /* beams the same width as the pillars and running to their outer faces, so the corners meet cleanly */
  box(0.6,0.7,8.6,pp,bt+0.35,16,colM);
  [12,20].forEach(z=>box(0.3-pp,0.7,0.6,(pp-0.3)/2,bt+0.35,z,colM));
  const wx0=25-6.75, wx1=25+D+0.5, z0=11.5, z1=20.5, e=eaveMain, half=(z1-z0)/2, rise=half*Math.tan(30*Math.PI/180);
  const zc=(z0+z1)/2, pk=e+rise;
  const v=[wx0,e,z0, wx1,e,z0, wx1,e,z1, wx0,e,z1, wx0+half,pk,zc, wx1-half,pk,zc];
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  geo.setIndex([0,4,1, 1,4,5, 1,5,2, 2,5,3, 3,5,4, 3,4,0]); geo.computeVertexNormals();
  const r=new THREE.Mesh(finishRoof(geo),mat.roof); r.castShadow=true; r.receiveShadow=true; roof.add(r);
  const fx=-(D+0.5);
  [box(0.3,0.7,9.3,fx,e-0.35,16,mat.fascia),
   box(-fx-2.25,0.7,0.3,(fx-2.25)/2,e-0.35,z0,mat.fascia),
   box(-fx-2.25,0.7,0.3,(fx-2.25)/2,e-0.35,z1,mat.fascia)].forEach(m=>roof.add(m));
})();

/* Balcony under the concrete canopy: a raised 1' border round a sunken centre one step (7") lower,
   with a small potted tulasi in the middle, and a step up to the living-room sliding door */
(function(){
  const stepM=M(0xe6dcc6,{roughness:0.7}), floorM=M(0xcbbfa8,{roughness:0.55}), B0=0.22+0.6, Z0=-0.15, Z1=12;
  const zc=(Z0+Z1)/2, zl=Z1-Z0;
  box(1,0.6,zl,-0.5,0.22+0.3,zc,floorM);                 /* border by the house wall */
  box(1,0.6,zl,-5.5,0.22+0.3,zc,floorM);                 /* outer border */
  box(4,0.6,1,-3,0.22+0.3,Z0+0.5,floorM);                /* front border */
  box(4,0.6,1,-3,0.22+0.3,Z1-0.5,floorM);                /* back border */
  box(4,0.03,zl-2,-3,0.235,zc,M(0xd8cdb4,{roughness:0.5}),false);   /* sunken centre floor */
  /* stone nosing on the outer edges and round the sunken centre */
  box(6.05,0.06,0.3,-3,B0-0.03,Z0+0.08,stepM);
  box(0.3,0.06,zl,-5.85,B0-0.03,zc,stepM);
  [[-3,Z0+1.05,4.1,0.12],[-3,Z1-1.05,4.1,0.12]].forEach(([x,z,w,d])=>box(w,0.06,d,x,B0-0.03,z,stepM));
  [-1.05,-4.95].forEach(x=>box(0.12,0.06,zl-2,x,B0-0.03,zc,stepM));
  box(0.6,0.19,5.7,-0.3,B0+0.095,6.25,stepM);            /* step up to the sliding door */
  /* full-width staircase down from the front of the border to the porch, running up to the lion's pedestal */
  box(6.6,0.235,1,-2.7,0.12+0.1175,Z0-1.5,stepM);
  box(6.6,0.47,1,-2.7,0.12+0.235,Z0-0.5,stepM);
  /* small potted tulasi in the centre, on a stand */
  const X=-3, Z=zc, cyl=(r1,r2,h,m,y)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,24),m);o.position.set(25-X,y,Z);o.castShadow=true;scene.add(o);return o;};
  const ochre=M(0xc9772e), white=M(0xf4efe4,{roughness:0.7}), red=M(0xa8322a);
  const S0=0.25;
  box(1.5,0.2,1.5,X,S0+0.1,Z,stepM);                    /* stand: base */
  box(1.0,1.6,1.0,X,S0+0.2+0.8,Z,white);                /* column */
  [0.5,1.3].forEach(y=>box(1.04,0.12,1.04,X,S0+0.2+y,Z,red));
  box(0.06,0.5,0.4,X+0.52,S0+0.2+0.9,Z,M(0x3a2418));    /* small lamp niche facing the house */
  box(1.35,0.15,1.35,X,S0+1.875,Z,ochre);               /* cap */
  const P0=S0+1.95;
  cyl(0.45,0.33,0.75,M(0xb5583a,{roughness:0.9}),P0+0.375);   /* terracotta pot */
  cyl(0.47,0.47,0.08,M(0xa04c32),P0+0.75);
  cyl(0.42,0.42,0.03,M(0x4a3426),P0+0.76);
  const leaf=M(0x3f7d34,{roughness:0.8}), leafD=M(0x2d5e27,{roughness:0.8}), tip=M(0x6b3d6e);
  [[0,0],[0.15,0.1],[-0.14,0.12],[0.1,-0.15],[-0.12,-0.1]].forEach(([dx,dz],i)=>{
    const h=0.6+(i%3)*0.15;
    for(let k=0;k<3;k++){const sp=new THREE.Mesh(new THREE.SphereGeometry(0.15-k*0.02,10,8),k%2?leaf:leafD);
      sp.scale.set(1,0.7,1); sp.position.set(25-(X+dx),P0+0.85+k*(h/3),Z+dz); sp.castShadow=true; scene.add(sp);}
    const t=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.22,6),tip); t.position.set(25-(X+dx),P0+0.85+h+0.05,Z+dz); scene.add(t);
  });
})();

/* Covered balcony bay floor raised to the house floor level, one step above the border of the open-roofed section */
box(6,FL-0.22,8,-3,0.22+(FL-0.22)/2,16,M(0xcbbfa8,{roughness:0.55}));
box(0.3,0.06,8,-5.85,FL-0.03,16,M(0xe6dcc6,{roughness:0.7}));
box(6.05,0.06,0.3,-3,FL-0.03,19.85,M(0xe6dcc6,{roughness:0.7}));
box(6.05,0.06,0.3,-3,FL-0.03,12.15,M(0xe6dcc6,{roughness:0.7}));   /* step edge where it meets the open-roofed section */
/* full-width staircase down from the back end of the covered bay to the garden */
box(6,0.72,1,-3,0.12+0.36,20.5,M(0xe6dcc6,{roughness:0.7}));
box(6,0.36,1,-3,0.12+0.18,21.5,M(0xe6dcc6,{roughness:0.7}));

/* Steps at exterior doors */
[[5.5,-1.2,6,2.4],[26.2,5,2.4,5.4],[-1.2,35,2.4,3],[26.2,28.5,2.4,6.4],[26.5,31.4,3,1.2]].forEach(s=>box(s[2],FL/2,s[3],s[0],FL/4,s[1],mat.plinth));

/* Side annex at the back corner, from the hand-drawn plan, set 3' clear of the house with a raised
   walkway between: three 6' x 6' rooms. Store (door from outside), dressing (door off the walkway,
   opposite bedroom 2's side door), bath (door from the dressing room). */
(function(){
  const A0=28, A1=33, AH=8.5;                           /* annex 5' wide beyond a 3' walkway; lower walls than the house */
  box(3,FL,18,26.5,FL/2,41,mat.plinth);                 /* walkway between house and annex, at floor level */
  box(3,0.05,18,26.5,FL+0.025,41,M(0xcbbfa8,{roughness:0.55}),false);
  box(A1-A0,FL,18,(A0+A1)/2,FL/2,41,mat.plinth);
  box(A1-A0-0.6,0.05,17.4,(A0+A1)/2,FL+0.025,41,mat.floor,false).receiveShadow=true;
  wall(A1-EXT/2,32,A1-EXT/2,50,EXT,mat.wall,[],AH);                        /* outer wall facing the fence (solid) */
  const wi=wall(A0+EXT/2,32,A0+EXT/2,50,EXT,mat.wall,[[1.2,3.0,4,7],[3.4,5.8,0,7],[6.2,8.6,0,7],[9.2,11.0,4,7],[12.4,14.8,0,7]],AH);   /* inner wall facing the house: store and dressing doors either side of their shared wall with a window beside each, bath door */
  windowAt(wi,1.2,3.0,4,7,1); windowAt(wi,9.2,11.0,4,7,1);
  const wb=wall(A0,50-EXT/2,A1,50-EXT/2,EXT,mat.wall,[[1.5,3.5,5,7]],AH);       /* back wall, small high bath window */
  windowAt(wb,1.5,3.5,5,7,1);
  const wf=wall(A0,32+EXT/2,A1,32+EXT/2,EXT,mat.wall,[[1,4,3,7]],AH);   /* front end wall, two-panel store window */
  windowAt(wf,1,4,3,7,2);
  wall(A0+EXT,38,A1-EXT,38,INT,mat.inner,[],AH);                              /* store / dressing */
  wall(A0+EXT,44,A1-EXT,44,INT,mat.inner,[],AH);                              /* dressing / bath (solid) */
  roomDoor(25-EXT/2,40.5,25-EXT/2,43,0,-1);                                /* bedroom 2 side door, swings into the bedroom */
  roomDoor(A0+EXT/2,37.8,A0+EXT/2,35.4,0,1);                               /* walkway into store, hinged by the shared wall */
  roomDoor(A0+EXT/2,38.2,A0+EXT/2,40.6,0,1);                               /* walkway into dressing, hinged by the shared wall */
  roomDoor(A0+EXT/2,44.4,A0+EXT/2,46.8,0,1);                               /* walkway into bath, beside the dressing-room wall */
  /* hipped roof over the annex */
  const x0=25-33.5, x1=25-27.25, z0=30.75, z1=51.25, e=FL+AH, half=(x1-x0)/2, rise=half*Math.tan(30*Math.PI/180);   /* eave on the lower annex walls, overhang all round */
  const xc=(x0+x1)/2, pk=e+rise;
  const v=[x0,e,z0, x1,e,z0, x1,e,z1, x0,e,z1, xc,pk,z0+half, xc,pk,z1-half];
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  geo.setIndex([0,4,1, 1,4,5, 1,5,2, 2,5,3, 3,5,4, 3,4,0]); geo.computeVertexNormals();
  const r=new THREE.Mesh(finishRoof(geo),mat.roof); r.castShadow=true; r.receiveShadow=true; roof.add(r);
  roof.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0x5e2416})));
  /* dark fascia band round the annex eave, like the main roof */
  [[(x0+x1)/2,z0,x1-x0,0.3],[(x0+x1)/2,z1,x1-x0,0.3],[x0,(z0+z1)/2,0.3,z1-z0],[x1,(z0+z1)/2,0.3,z1-z0]].forEach(([fx,fz,w,d])=>{
    const f=new THREE.Mesh(new THREE.BoxGeometry(w,0.6,d),mat.fascia); f.position.set(fx,e-0.3,fz); roof.add(f);});
})();

/* Annex interiors: dressing room at the front, store in the middle, bath at the back.
   Furniture keeps to the outer-wall side so the doors (hinged on the walkway wall) swing clear. */
(function(){
  const wood=M(0x8a5a33,{roughness:0.6}), dark=M(0x5c3b22), mirror=M(0xcfe3ea,{metalness:0.8,roughness:0.08}),
        brass=M(0xc8962e,{metalness:0.6,roughness:0.35}), white=M(0xf7f7f4,{roughness:0.25}), tile=M(0xdfe8e6,{roughness:0.3}),
        tileF=M(0xbfcac8,{roughness:0.35}), chrome=M(0xc7cbd0,{metalness:0.8,roughness:0.2}), ply=M(0xb08654,{roughness:0.7});
  const cyl=(x,y,z,rt,rb,h,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),m);o.position.set(25-x,y,z);o.castShadow=true;scene.add(o);return o;};
  /* dressing room: wardrobe with a mirror door, stool, small rug */
  box(1.55,7,3.8,31.45,FL+3.5,34.9,wood);
  box(0.04,6.8,0.04,30.66,FL+3.5,34.9,dark);
  box(0.03,5.2,1.5,30.66,FL+3.9,34.0,mirror);
  [34.75,35.05].forEach(z=>box(0.08,0.8,0.08,30.62,FL+3.6,z,brass));
  box(1.4,0.04,1.8,29.6,FL+0.07,34.2,M(0x8e3b46),false);
  cyl(29.6,FL+0.8,34.0,0.45,0.4,0.25,M(0x5f6f8c)); cyl(29.6,FL+0.4,34.0,0.08,0.12,0.75,dark);
  /* store: open shelving on the outer wall, crates and a step ladder */
  [0.5,2.2,3.9,5.6,7.2].forEach(y=>box(1.3,0.08,5.2,31.55,FL+y,41.0,ply));
  [38.45,43.55].forEach(z=>box(1.3,7.3,0.1,31.55,FL+3.65,z,dark));
  const cols=[0xc0392b,0x2980b9,0xf2c230,0x27ae60,0x8e44ad,0xe67e22];
  [0.5,2.2,3.9,5.6].forEach((y,li)=>{for(let i=0;i<4;i++){box(1.0,0.9+(i%2)*0.3,1.0,31.55,FL+y+0.5+(i%2)*0.15,39.1+i*1.3,M(cols[(i+li)%cols.length],{roughness:0.6}));}});
  box(1.4,1.0,1.4,29.6,FL+0.5,42.9,M(0x8a6a44));
  box(1.2,0.8,1.2,29.6,FL+1.4,42.9,M(0x9c7a50));
  /* bath: wall tiles, floor tiles, basin with mirror, WC, shower corner */
  box(3.5,0.03,5.4,30.5,FL+0.06,47.0,tileF,false);
  box(0.04,4,5.4,32.22,FL+2,47.0,tile,false);
  box(3.5,4,0.04,30.5,FL+2,49.58,tile,false);
  box(1.4,0.5,1.6,31.5,FL+2.6,45.6,white);                          /* basin counter */
  cyl(31.4,FL+2.9,45.6,0.45,0.35,0.2,white);
  cyl(31.95,FL+3.15,45.6,0.04,0.04,0.4,chrome);
  box(0.04,2,1.6,32.18,FL+4.6,45.6,mirror);
  box(0.9,1.4,1.3,31.75,FL+0.7,48.9,white);                         /* WC: tank side to the outer wall */
  cyl(31.2,FL+0.75,48.9,0.48,0.42,0.6,white);
  box(0.4,1.2,1.2,32.0,FL+1.9,48.9,white);
  box(1.5,0.12,1.6,29.55,FL+0.1,48.75,M(0x9fb0ae));                  /* shower tray */
  cyl(29.0,FL+5.5,49.4,0.03,0.03,1.6,chrome);
  const head=cyl(29.0,FL+6.3,49.2,0.22,0.22,0.05,chrome); head.rotation.x=0.5;
  box(1.2,0.08,0.08,30.6,FL+4.5,49.5,chrome);                       /* towel rail on the back wall */
})();

/* Large 8-seat dining table in the dining room, two pendant lights above */
(function(){
  const teak=M(0x6e4224,{roughness:0.45}), seat=M(0xc9a56b,{roughness:0.8}), cush=M(0x8e3b46,{roughness:0.9}),
        glow=new THREE.MeshStandardMaterial({color:0xfff1d6,emissive:0x8a6a30}), black=M(0x1c1c1e), brass=M(0xc8962e,{metalness:0.6,roughness:0.35});
  const cx=17.5, cz=29, L=8.5, W=3.8;
  box(W,0.22,L,cx,FL+2.45,cz,teak);                                  /* table top */
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>box(0.35,2.3,0.35,cx+a*(W/2-0.4),FL+1.2,cz+b*(L/2-0.5),teak));
  box(W-1,0.25,0.25,cx,FL+0.6,cz-(L/2-0.5),teak); box(W-1,0.25,0.25,cx,FL+0.6,cz+(L/2-0.5),teak);
  box(0.25,0.25,L-1,cx,FL+0.6,cz,teak);
  function chair(x,z,dx,dz){          /* (dx,dz): direction the sitter faces */
    box(1.5,0.15,1.5,x,FL+1.5,z,teak); box(1.35,0.15,1.35,x,FL+1.62,z,cush);
    [[-0.6,-0.6],[0.6,-0.6],[-0.6,0.6],[0.6,0.6]].forEach(([a,b])=>box(0.12,1.45,0.12,x+a,FL+0.72,z+b,teak));
    const bx=x-dx*0.7, bz=z-dz*0.7;
    box(dx?0.12:1.5,1.9,dz?0.12:1.5,bx,FL+2.5,bz,teak);
    box(dx?0.08:1.2,1.2,dz?0.08:1.2,bx+dx*0.06,FL+2.5,bz+dz*0.06,seat);
  }
  [26,29,32].forEach(z=>{chair(cx-W/2-0.55,z,1,0); chair(cx+W/2+0.55,z,-1,0);});
  chair(cx,cz-L/2-0.55,0,1); chair(cx,cz+L/2+0.55,0,-1);
  [cz-2,cz+2].forEach(z=>{
    const c=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,3.2,6),black); c.position.set(25-cx,FL+8.4,z); scene.add(c);
    const s=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.8,0.6,20,1,true),brass); s.position.set(25-cx,FL+6.6,z); scene.add(s);
    const b=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,10),glow); b.position.set(25-cx,FL+6.4,z); scene.add(b);
  });
  /* runner, bowl and candles on the table */
  box(1.2,0.03,L-1,cx,FL+2.57,cz,M(0xd9a441),false);
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(0.5,16,10,0,Math.PI*2,Math.PI/2,Math.PI/2),brass); bowl.position.set(25-cx,FL+3.05,cz); scene.add(bowl);
  [cz-1.6,cz+1.6].forEach(z=>{const k=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.6,10),M(0xf7f1e3)); k.position.set(25-cx,FL+2.9,z); scene.add(k);});
})();

/* Perumal's chakra and shankha on the living-room face of the prayer wall, one on each side of the archway
   (chakra on the viewer's left, conch on the viewer's right) */
(function(){
  const gold=M(0xd4a73a,{metalness:0.65,roughness:0.3}), red=M(0xa3242a,{roughness:0.6}), maroon=M(0x6e1f1a,{roughness:0.7}),
        shell=M(0xf6f1e6,{roughness:0.35}), flameM=M(0xe8a33a,{metalness:0.5,roughness:0.35});
  function plaque(g){
    const back=new THREE.Mesh(new THREE.CylinderGeometry(0.95,0.95,0.06,40),maroon); back.rotation.x=Math.PI/2; back.position.z=-0.03; g.add(back);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.05,8,40),gold); rim.position.z=-0.06; g.add(rim);
  }
  /* Sudarshana chakra */
  const c=new THREE.Group(); plaque(c);
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,0.05,36),red); disk.rotation.x=Math.PI/2; disk.position.z=-0.1; c.add(disk);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.58,0.07,10,40),gold); ring.position.z=-0.13; c.add(ring);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.04,8,24),gold); ring2.position.z=-0.14; c.add(ring2);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
    const sp=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.38,0.04),gold); sp.position.set(Math.sin(a)*0.39,Math.cos(a)*0.39,-0.13); sp.rotation.z=-a; c.add(sp);
    const fl=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.18,8),flameM); fl.position.set(Math.sin(a)*0.74,Math.cos(a)*0.74,-0.13); fl.rotation.z=-a; c.add(fl);}
  const hub=new THREE.Mesh(new THREE.SphereGeometry(0.1,14,10),gold); hub.position.z=-0.16; c.add(hub);
  /* Shankha (conch), upright, with gold bands and crown */
  const s=new THREE.Group(); plaque(s);
  const body=new THREE.Mesh(new THREE.SphereGeometry(0.3,22,16),shell); body.scale.set(1,1.55,0.85); body.position.set(0,0.02,-0.26); s.add(body);
  [0.32,0.12,-0.1].forEach((y,i)=>{const b=new THREE.Mesh(new THREE.TorusGeometry(0.27-i*0.02+(i===1?0.03:0),0.025,8,28),gold); b.scale.set(1,0.35,1); b.rotation.x=Math.PI/2; b.position.set(0,y,-0.26); s.add(b);});
  const tip=new THREE.Mesh(new THREE.ConeGeometry(0.13,0.35,18),shell); tip.rotation.x=Math.PI; tip.position.set(0,-0.58,-0.26); s.add(tip);
  const whorl=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.3,18),shell); whorl.position.set(0,0.62,-0.26); s.add(whorl);
  const lip=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),shell); lip.scale.set(0.7,1.6,0.6); lip.position.set(0.22,-0.05,-0.36); s.add(lip);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.18,10),gold); crown.position.set(0,0.86,-0.26); s.add(crown);
  const cap=new THREE.Mesh(new THREE.TorusGeometry(0.12,0.025,8,20),gold); cap.rotation.x=Math.PI/2; cap.position.set(0,0.72,-0.26); s.add(cap);
  [[c,2.9],[s,16]].forEach(([g,x])=>{g.position.set(25-x,FL+6.2,12-INT/2-0.02); g.traverse(o=>{o.castShadow=true;}); scene.add(g);});
})();

/* Roof geometry: split into flat faces, with UVs that run down each slope so the tile courses follow the pitch */
function finishRoof(src){
  const g=src.toNonIndexed(); g.computeVertexNormals();
  const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),T=4,down=new THREE.Vector3(0,-1,0),A=new THREE.Vector3(),D=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    N.set(n.getX(i),n.getY(i),n.getZ(i));D.copy(down).addScaledVector(N,-N.dot(down)).normalize();C.crossVectors(N,D).normalize();   /* D: down the slope, C: across it */
    A.set(p.getX(i),p.getY(i),p.getZ(i));uv[i*2]=A.dot(C)/T;uv[i*2+1]=-A.dot(D)/T;}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;}
/* Hip roof */
/* (roof group declared earlier) */
(function(){
  const ov=2.25, x0=-ov,x1=25+ov,z0=-17,z1=50+ov, eave=FL+H, half=(x1-x0)/2, rise=half*Math.tan(30*Math.PI/180);
  const xc=(x0+x1)/2, ra=z0+half, rb=z1-half, top=eave+rise;
  const v=[x0,eave,z0, x1,eave,z0, x1,eave,z1, x0,eave,z1, xc,top,ra, xc,top,rb];
  const idx=[0,4,1, 1,4,5, 1,5,2, 2,5,3, 3,5,4, 3,4,0];
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.Mesh(finishRoof(g),mat.roof); m.castShadow=true; m.receiveShadow=true; roof.add(m);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(g),new THREE.LineBasicMaterial({color:0x5e2416}));
  roof.add(edges);
  [[xc,eave-0.35,z0,x1-x0,0.7,0.3],[xc,eave-0.35,z1,x1-x0,0.7,0.3],[x0,eave-0.35,(z0+z1)/2,0.3,0.7,z1-z0],[x1,eave-0.35,(z0+z1)/2,0.3,0.7,z1-z0]]
    .forEach(f=>{const b=new THREE.Mesh(new THREE.BoxGeometry(f[3],f[4],f[5]),mat.fascia);b.position.set(f[0],f[1],f[2]);roof.add(b);});
  /* the roof vent pipe at the back is left out on purpose */
})();

/* Covered front porch: main hip roof continues over it, carried on two columns and eave beams */
(function(){
  const D=16, top=FL+H, colM=M(0xdcab6e);   /* porch columns in the house ochre */
  const parts=[
    box(26.5,0.9,0.5,12.5,top-0.45,-D+0.25,mat.fascia),       /* front beam */
    box(0.5,0.9,D,-0.5,top-0.45,-D/2,mat.fascia),             /* side beams */
    box(0.5,0.9,D,25.5,top-0.45,-D/2,mat.fascia)
  ];
  [[0.5,-D+0.6],[24.5,-D+0.6]].forEach(c=>{
    parts.push(box(1.1,top-0.9-0.12,1.1,c[0],(top-0.9)/2+0.06,c[1],colM));
    parts.push(box(1.6,0.5,1.6,c[0],0.37,c[1],mat.plinth));
  });
  parts.forEach(p=>roof.add(p));
})();

/* Pair of seated temple guardian lions on moulded pedestals, right beside the entrance step.
   Each rests its outer front paw on a ball; mane of carved curls; collar with a bell. */
function lion(x,z,side){
  const g=new THREE.Group();
  const stone=M(0xdcab6e,{roughness:0.7}), stoneD=M(0xc28f55,{roughness:0.75}), base=M(0x9a3b2a,{roughness:0.8}),   /* ochre lions on red pedestals */
        dark=M(0x3b3328,{roughness:0.5}), gold=M(0xc9a03c,{metalness:0.6,roughness:0.35}), red=M(0x9c2f25);
  const add=(geo,m,px,py,pz,sx,sy,sz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
  const S=(r)=>new THREE.SphereGeometry(r,22,16), C=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,18);
  /* pedestal */
  add(new THREE.BoxGeometry(1.9,0.25,2.3),base,0,0.125,0);
  add(new THREE.BoxGeometry(1.6,0.85,2.0),base,0,0.675,0);
  add(new THREE.BoxGeometry(1.95,0.22,2.35),base,0,1.21,0);
  const y0=1.32;
  /* body */
  add(S(0.55),stone,0,y0+0.42,0.28,1.25,0.8,1.3);                  /* haunches */
  [-1,1].forEach(s=>{
    add(S(0.33),stone,s*0.5,y0+0.36,0.18,0.62,0.95,1.3);          /* hind legs */
    add(S(0.17),stoneD,s*0.5,y0+0.08,-0.24,1,0.6,1.45);           /* hind paws */
  });
  const torso=add(C(0.38,0.47,1.0),stone,0,y0+0.95,-0.12); torso.rotation.x=0.22;
  add(S(0.41),stone,0,y0+1.08,-0.36,1,1.12,0.82);                   /* chest */
  /* front legs: inner paw on the ground, outer paw raised on a ball */
  add(C(0.115,0.135,0.95),stone,-side*0.26,y0+0.5,-0.56);
  add(S(0.15),stoneD,-side*0.26,y0+0.07,-0.68,1.1,0.6,1.4);
  const raised=add(C(0.115,0.135,0.7),stone,side*0.3,y0+0.68,-0.62); raised.rotation.x=-0.25;
  add(S(0.21),stoneD,side*0.33,y0+0.21,-0.8);                       /* the ball */
  add(S(0.15),stoneD,side*0.33,y0+0.43,-0.84,1.1,0.6,1.3);
  /* collar and bell */
  add(new THREE.TorusGeometry(0.36,0.045,8,28),red,0,y0+1.33,-0.36).rotation.x=Math.PI/2-0.35;
  add(S(0.08),gold,0,y0+1.18,-0.74);
  /* mane: a rounded mass with a ring of carved curls framing the face */
  add(S(0.52),stoneD,0,y0+1.66,-0.33,1.15,1.05,0.95);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2; add(S(0.12),stoneD,Math.cos(a)*0.47,y0+1.7+Math.sin(a)*0.47,-0.66);}
  /* face */
  add(S(0.34),stone,0,y0+1.7,-0.66,1,0.95,0.92);
  add(new THREE.BoxGeometry(0.5,0.08,0.12),stoneD,0,y0+1.86,-0.94);  /* brow */
  [-1,1].forEach(s=>{
    add(S(0.055),dark,s*0.12,y0+1.77,-0.95);                         /* eyes */
    add(new THREE.ConeGeometry(0.08,0.16,10),stoneD,s*0.27,y0+2.02,-0.55); /* ears */
  });
  add(S(0.18),stone,0,y0+1.56,-0.94,1.3,0.8,1);                     /* muzzle */
  add(S(0.065),stoneD,0,y0+1.63,-1.1);                              /* nose */
  add(new THREE.BoxGeometry(0.24,0.07,0.06),dark,0,y0+1.45,-1.04);  /* open mouth */
  add(new THREE.BoxGeometry(0.12,0.03,0.05),red,0,y0+1.43,-1.06);   /* tongue */
  /* tail curling up the back, ending in a tuft */
  const tail=new THREE.CatmullRomCurve3([new THREE.Vector3(0,y0+0.35,0.85),new THREE.Vector3(0,y0+0.95,1.0),
    new THREE.Vector3(0,y0+1.45,0.85),new THREE.Vector3(0,y0+1.6,0.6)]);
  add(new THREE.TubeGeometry(tail,20,0.07,10,false),stone,0,0,0);
  add(S(0.16),stoneD,0,y0+1.66,0.55);
  g.position.set(25-x,0.12,z);
  scene.add(g);
}
lion(1.55,-1.2,1);    /* right beside the entrance step, outer paw on a ball */
lion(9.45,-1.2,-1);

/* Gajalakshmi relief panel over the main door: Lakshmi seated on a lotus, flanked by two elephants
   pouring water from pots held up in their trunks. Gilded figures on a maroon ground, set in a gold frame. */
(function(){
  const g=new THREE.Group();
  const gold=M(0xd2a03a,{metalness:0.55,roughness:0.35}), goldD=M(0xb07d22,{metalness:0.5,roughness:0.45}),
        ground=M(0x6e1f1a,{roughness:0.8}), water=new THREE.MeshStandardMaterial({color:0xbfe3f2,transparent:true,opacity:0.7,roughness:0.1});
  const add=(geo,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o;};
  const S=r=>new THREE.SphereGeometry(r,20,14), C=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,16);
  const tube=(pts,r,m)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),24,r,10,false),m,0,0,0);
  /* panel, frame and cusped arch */
  add(new THREE.BoxGeometry(5.2,2.5,0.12),ground,0,0,-0.06);
  [[0,1.3,5.5,0.16],[0,-1.3,5.5,0.16]].forEach(([x,y,w,h])=>add(new THREE.BoxGeometry(w,h,0.22),gold,x,y,-0.11));
  [-2.67,2.67].forEach(x=>add(new THREE.BoxGeometry(0.16,2.76,0.22),gold,x,0,-0.11));
  add(new THREE.TorusGeometry(0.95,0.05,8,40,Math.PI),goldD,0,0.05,-0.14);
  for(let i=1;i<8;i++){const a=i/8*Math.PI; add(S(0.06),goldD,Math.cos(a)*0.95,0.05+Math.sin(a)*0.95,-0.16);}
  /* lotus seat */
  for(let i=0;i<9;i++){const a=(i/8-0.5)*2.4; const p=add(S(0.14),gold,Math.sin(a)*0.5,-0.98+Math.cos(a)*0.06,-0.2,0.55,1.15,0.4); p.rotation.z=-a*0.6;}
  add(new THREE.BoxGeometry(1.1,0.08,0.2),goldD,0,-0.86,-0.2);
  /* Lakshmi: crossed legs, torso, four arms, head, crown and halo */
  add(S(0.3),gold,0,-0.68,-0.24,1.6,0.5,0.55);
  add(C(0.13,0.2,0.48),gold,0,-0.36,-0.24,1,1,0.6);
  add(new THREE.TorusGeometry(0.12,0.025,6,20),goldD,0,-0.17,-0.32).rotation.x=0.3;
  add(S(0.14),gold,0,0.0,-0.25,1,1.08,0.7);
  add(C(0.1,0.13,0.08),goldD,0,0.14,-0.25,1,1,0.7);
  add(new THREE.ConeGeometry(0.1,0.32,12),gold,0,0.34,-0.25,1,1,0.7);
  add(new THREE.TorusGeometry(0.3,0.03,8,32),goldD,0,0.02,-0.16);
  [-1,1].forEach(s=>{
    tube([[s*0.12,-0.22,-0.26],[s*0.3,-0.12,-0.26],[s*0.34,0.1,-0.26]],0.035,gold);    /* upper arms raised, holding lotuses */
    add(S(0.08),gold,s*0.35,0.17,-0.28,1,0.8,0.7);
    for(let k=0;k<5;k++){const a=(k/4-0.5)*1.6; add(S(0.04),gold,s*0.35+Math.sin(a)*0.07,0.22+Math.cos(a)*0.03,-0.3);}
  });
  tube([[-0.13,-0.3,-0.27],[-0.22,-0.42,-0.3],[-0.18,-0.28,-0.33]],0.03,gold);       /* lower arm in blessing */
  add(S(0.045),gold,-0.18,-0.24,-0.34,0.8,1.2,0.5);
  tube([[0.13,-0.3,-0.27],[0.24,-0.45,-0.3],[0.26,-0.55,-0.32]],0.03,gold);          /* lower arm, palm down */
  /* two elephants facing her, trunks raised with pots, water pouring over her */
  [-1,1].forEach(s=>{
    const ex=s*1.6;
    add(S(0.42),gold,ex,-0.72,-0.2,1.25,0.82,0.5);                                    /* body */
    add(new THREE.BoxGeometry(0.85,0.32,0.06),goldD,ex,-0.66,-0.4);                     /* caparison */
    [-0.32,-0.1,0.12,0.34].forEach(dx=>add(C(0.075,0.085,0.42),gold,ex+dx,-1.06,-0.2,1,1,0.6));
    add(S(0.26),gold,ex-s*0.48,-0.42,-0.22,1,1,0.6);                                  /* head */
    add(S(0.2),goldD,ex-s*0.36,-0.42,-0.33,0.45,1.15,0.25);                           /* ear */
    add(new THREE.ConeGeometry(0.03,0.16,8),M(0xf2ead8),ex-s*0.7,-0.58,-0.3).rotation.z=s*1.9;   /* tusk */
    tube([[ex-s*0.68,-0.48,-0.24],[ex-s*0.86,-0.2,-0.26],[ex-s*0.88,0.25,-0.26],[ex-s*0.78,0.58,-0.26]],0.06,gold);   /* trunk */
    const px=ex-s*0.72, py=0.66;
    add(S(0.13),gold,px,py,-0.28,1,0.9,0.7);                                           /* pot */
    add(C(0.07,0.09,0.08),goldD,px+(-s)*0.05,py+0.12,-0.28).rotation.z=s*0.6;
    tube([[px-s*0.08,py+0.1,-0.3],[px-s*0.35,py+0.12,-0.3],[s*0.35,0.25,-0.3]],0.025,water);   /* water stream */
    add(new THREE.BoxGeometry(0.06,0.4,0.04),gold,s*2.35,0.6,-0.18);                    /* corner finials */
  });
  g.position.set(25-5.5,FL+8.45,-0.02);
  scene.add(g);
})();

/* Ceilings, closed eaves and lights.
   Ceilings and eave soffits close the open gap between the wall tops and the sloping roof; they belong to the roof
   group, so the Roof button still lifts everything off to look inside. Each room gets a flush ceiling light. */
const ceilM=M(0xf4efe4,{roughness:0.9}), soffM=M(0xe9dcc4,{roughness:0.9});
const CY=FL+H-0.05, AY=FL+8.5-0.05;
[
  [25,50,12.5,25,CY,ceilM],            /* main house ceiling */
  [29.5,17,12.5,-8.5,CY,soffM],        /* front porch ceiling */
  [2.25,52.25,-1.125,26.125,CY,soffM], /* side eaves */
  [2.25,52.25,26.125,26.125,CY,soffM],
  [25,2.25,12.5,51.125,CY,soffM],      /* back eave */
  [4.25,9,-4.375,16,CY,soffM],         /* covered balcony bay */
  [6.25,20.5,30.375,41,AY,ceilM]       /* annex ceiling and its eaves */
].forEach(([w,d,x,z,y,m])=>roof.add(box(w,0.1,d,x,y,z,m,false)));
const roomLights=[];
(function(){
  const lampM=new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0xffe2a8,emissiveIntensity:0.9}), rimM=M(0xc9a03c,{metalness:0.6,roughness:0.35});
  [
    [12.5,6,CY],[22,16,CY],[9.5,14,CY],[5,26,CY],[5,35,CY],[5,44,CY],[12.5,45.5,CY],[12.5,39.5,CY],[20,44,CY],[17.5,22,CY],
    [30.5,35,AY],[30.5,41,AY],[30.5,47,AY],[26.5,40,CY],
    [12.5,-8,CY],[-3,16,CY],[-3,2,FL+H-0.75]
  ].forEach(([x,z,y])=>{
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.6,0.08,24),lampM); disc.position.set(25-x,y-0.09,z); roof.add(disc);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(0.6,0.035,6,24),rimM); rim.rotation.x=Math.PI/2; rim.position.set(25-x,y-0.1,z); roof.add(rim);
    const l=new THREE.PointLight(0xffdca0,1.1,20,2); l.visible=false; l.position.set(25-x,y-0.6,z); scene.add(l); roomLights.push(l);   /* only lit at night: 17 live point lights is far too heavy to leave on all day */
  });
})();

/* Room labels */
const labels=new THREE.Group(); labels.visible=false; scene.add(labels);   /* hidden until the Labels button is pressed */
const labelDraws=[]; let labelDark=false;
function label(text,sub,x,z){
  const c=document.createElement('canvas'); c.width=512; c.height=192;
  const g=c.getContext('2d');
  /* Apple-style label: plain system-font text with a soft halo, no card. Dark text on a light halo by day, light text on a dark halo at night. */
  const draw=()=>{g.clearRect(0,0,512,192);
  const dk=labelDark, sys='-apple-system, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif';
  g.textAlign='center'; g.lineJoin='round';
  g.font='600 88px '+sys; g.lineWidth=22; g.strokeStyle=dk?'rgba(0,0,0,0.6)':'rgba(255,255,255,0.96)'; g.strokeText(text,256,86);
  g.fillStyle=dk?'#F5F5F7':'#1D1D1F'; g.fillText(text,256,86);
  g.font='500 52px '+sys; g.lineWidth=16; g.strokeStyle=dk?'rgba(0,0,0,0.6)':'rgba(255,255,255,0.96)'; g.strokeText(sub,256,152);
  g.fillStyle=dk?'#C7C7CC':'#515154'; g.fillText(sub,256,152);};
  draw();
  const tex=new THREE.CanvasTexture(c); tex.anisotropy=4; tex.encoding=THREE.sRGBEncoding;
  labelDraws.push(()=>{draw();tex.needsUpdate=true;});
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,toneMapped:false}));
  s.scale.set(6.4,2.4,1); s.position.set(25-x,FL+4.5,z); s.renderOrder=10; labels.add(s);
}
label('Living','349 sq ft',13,5);
label('Prayer','8′ × 19′',9.5,16);
label('Bedroom 1','10′ × 12′',5,26);
label('Dining','330 sq ft',17.5,28);
label('Kitchen','10′ × 12′',5,44.5);
label('Pantry','Store',12.5,46);
label('Bedroom 2','10′ × 12′',20,44.5);
label('Dressing','5′ × 6′',30.5,35);
label('Store','5′ × 6′',30.5,41);
label('Bath','5′ × 6′',30.5,47);
label('Porch','256 sq ft',12.5,-10);


/* ---------- Finalise the scene ---------- */
/* Merge every static mesh into a few dozen draw calls: grouped by material, shadow flags, which toggle group it belongs to
   (roof or scene) and a 14' cell, so culling and the walk-mode collision rays stay fast. Anything that moves is left alone. */
(function mergeStatic(){
  const animated=new Set([gate,smallGate]);
  movers.forEach(o=>animated.add(o.g)); roomDoors.forEach(o=>animated.add(o.p));
  scene.updateMatrixWorld(true);
  const multi=[];scene.traverse(o=>{if(o.isMesh&&Array.isArray(o.material)&&o.geometry.index)multi.push(o);});
  multi.forEach(o=>{   /* one mesh per face material, so the faces can be merged with their neighbours */
    const g=o.geometry;
    g.groups.forEach(gr=>{
      const sub=new THREE.BufferGeometry();
      ['position','normal','uv'].forEach(k=>{if(g.attributes[k])sub.setAttribute(k,g.attributes[k]);});
      sub.setIndex(new THREE.BufferAttribute(g.index.array.slice(gr.start,gr.start+gr.count),1));
      const m=new THREE.Mesh(sub,o.material[gr.materialIndex]);m.matrix.copy(o.matrix);m.matrixWorld.copy(o.matrixWorld);m.matrixAutoUpdate=false;
      m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;o.parent.add(m);});
    o.parent.remove(o);
  });
  const groups=new Map(), v=new THREE.Vector3();
  scene.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material)||!o.geometry.attributes.position||!o.geometry.attributes.normal)return;
    let root=scene,anim=false;
    for(let q=o;q&&q!==scene;q=q.parent){if(animated.has(q))anim=true;if(q.parent===scene)root=q;}
    if(anim)return;
    const toggle=root===roof||root===labels?root.uuid:'s';
    o.getWorldPosition(v);
    const key=[o.material.uuid,+o.castShadow,+o.receiveShadow,toggle,Math.floor(v.x/14),Math.floor(v.z/14),o.geometry.attributes.uv?1:0].join('|');
    (groups.get(key)||groups.set(key,{root:toggle==='s'?scene:root,list:[]}).get(key)).list.push(o);
  });
  const nm=new THREE.Matrix3(), p3=new THREE.Vector3();
  groups.forEach(({root,list})=>{
    if(list.length<2)return;
    let nv=0,ni=0;list.forEach(o=>{const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;});
    const hasUV=!!list[0].geometry.attributes.uv;
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=hasUV?new Float32Array(nv*2):null,idx=nv<65535?new Uint16Array(ni):new Uint32Array(ni);
    let vo=0,io=0;
    list.forEach(o=>{
      const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,I=g.index,mw=o.matrixWorld,flip=mw.determinant()<0;
      nm.getNormalMatrix(mw);
      for(let i=0;i<P.count;i++){
        p3.fromBufferAttribute(P,i).applyMatrix4(mw);pos[(vo+i)*3]=p3.x;pos[(vo+i)*3+1]=p3.y;pos[(vo+i)*3+2]=p3.z;
        p3.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor[(vo+i)*3]=p3.x;nor[(vo+i)*3+1]=p3.y;nor[(vo+i)*3+2]=p3.z;
        if(uv){uv[(vo+i)*2]=U.getX(i);uv[(vo+i)*2+1]=U.getY(i);}}
      const cnt=I?I.count:P.count;
      for(let i=0;i<cnt;i+=3){const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,c=I?I.getX(i+2):i+2;
        idx[io+i]=a+vo;idx[io+i+1]=(flip?c:b)+vo;idx[io+i+2]=(flip?b:c)+vo;}
      vo+=P.count;io+=cnt;
      o.parent.remove(o);g.dispose();
    });
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    if(uv)geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));
    const m=new THREE.Mesh(geo,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.matrixAutoUpdate=false;
    root.add(m);   /* positions are already in world space; the roof group sits at the origin, so this holds for it too */
  });
})();
/* Every colour above was written as sRGB hex. The renderer now lights in linear space, so convert each material once. */
const envMats=[];
(function linearise(){
  const seen=new Set();
  scene.traverse(o=>{
    if(o.isSprite)return;
    (Array.isArray(o.material)?o.material:o.material?[o.material]:[]).forEach(m=>{
      if(seen.has(m))return;seen.add(m);
      if(m.color)m.color.convertSRGBToLinear();
      if(m.emissive)m.emissive.convertSRGBToLinear();
      if(m.isMeshStandardMaterial){m.userData.metal=m.metalness>0.3;envMats.push(m);}
    });
  });
  hemi.color.convertSRGBToLinear();hemi.groundColor.convertSRGBToLinear();
  roomLights.forEach(l=>l.color.convertSRGBToLinear());
})();
let shadowFrames=12, roofWas=true;   /* the shadow map is redrawn for a while after anything that casts a shadow can have moved */
const shadowBump=()=>{shadowFrames=160;};

/* Views */
const target=new THREE.Vector3(12.5,4,20);
function resetView(){
  /* On a wide, short stage the house would crop; back the camera off in proportion to how wide the view is. */
  const a=host.clientWidth/Math.max(1,host.clientHeight), f=a>1.6?Math.min(1.5,a/1.6):Math.min(2.4,1+(1.6-a)*1.2);
  camera.position.set(target.x-50.5*f,target.y+38*f,target.z-68*f);controls.target.copy(target);controls.update();
}
function topView(){camera.position.set(12.5,120,20.01);controls.target.set(12.5,0,20);controls.update();}
resetView();

const roofBtn=document.getElementById('roofBtn'), labelBtn=document.getElementById('labelBtn');
roofBtn.onclick=()=>{roof.visible=!roof.visible;roofBtn.setAttribute('aria-pressed',roof.visible);};
labelBtn.onclick=()=>{labels.visible=!labels.visible;labelBtn.setAttribute('aria-pressed',labels.visible);};
const topBtn=document.getElementById('topBtn');
function setPlan(on){topBtn.setAttribute('aria-pressed',on);}
topBtn.onclick=()=>{if(walk)setWalk(false);anim=null;roof.visible=false;roofBtn.setAttribute('aria-pressed','false');topView();setPlan(true);setRoom(null);};
controls.addEventListener('start',()=>{setPlan(false);setRoom(null);});
document.getElementById('resetBtn').onclick=()=>{if(walk){setWalk(false);return;}anim=null;setPlan(false);setRoom(null);resetView();};

/* Fly to a room: roof off, camera eases to a close angled view of that room */
const rooms={living:[12.5,6,1],prayer:[9.5,16,0.9],guest:[5,26,0.9],dining:[17.5,29,1],kitchen:[5,44,0.85],bath:[12.5,45.5,0.6],bed2:[20,44,0.85],porch:[12.5,-8,1.2],dressing:[30.5,35,0.55],store:[30.5,41,0.55],annexbath:[30.5,47,0.55],balcony:[-3,10,1.1]};
let anim=null;
const roomBtns=[...document.querySelectorAll('[data-room]')];
const roomsCur=document.querySelector('#roomsHead .cur');
function setRoom(key){
  roomBtns.forEach(b=>{const on=b.dataset.room===key; b.classList.toggle('on',on); if(on)b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current');});
  const b=roomBtns.find(x=>x.dataset.room===key); roomsCur.textContent=b?(b.dataset.label||b.textContent.trim()):'';
}
function goRoom(key){
  if(walk)setWalk(false);
  const r=rooms[key]; if(!r)return;
  setPlan(false); setRoom(key);
  roof.visible=false; roofBtn.setAttribute('aria-pressed','false');
  const t=new THREE.Vector3(25-r[0],FL+2,r[1]), k=r[2];
  anim={t0:performance.now(),fromP:camera.position.clone(),fromT:controls.target.clone(),toT:t,toP:t.clone().add(new THREE.Vector3(-5*k,15*k,-9*k))};
}
roomBtns.forEach(b=>b.addEventListener('click',()=>{goRoom(b.dataset.room); document.body.dataset.sheet='';}));
function stepAnim(){
  if(!anim)return;
  let u=Math.min(1,(performance.now()-anim.t0)/(anim.dur||900)); u=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
  camera.position.lerpVectors(anim.fromP,anim.toP,u); controls.target.lerpVectors(anim.fromT,anim.toT,u);
  if(u>=1)anim=null;
}

function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize); resize();
if(window.ResizeObserver)new ResizeObserver(()=>{resize();poke();}).observe(viewer);   /* the viewer is a card in the page, so it resizes on its own */
const gateBtn=document.getElementById('gateBtn');
gateBtn.addEventListener('click',()=>shadowBump());
gateBtn.onclick=()=>{const open=gateTarget===GATE_CLOSED; gateTarget=open?GATE_OPEN:GATE_CLOSED; gateBtn.setAttribute('aria-pressed',open);};
/* The viewer sits inside a scrolling page, so it starts inactive: the page scrolls normally over it, and
   a click or tap on the model turns on orbit, pan and zoom. Esc or a click outside turns it off again. */
const EMBED=true;   /* the page is just the model, so it is always active */
let active=EMBED;
function setActive(on,quiet){active=on; viewer.toggleAttribute('data-active',on); if(!walk||quiet)controls.enabled=on&&!walk; if(on)poke();}
document.addEventListener('viewer:activate',()=>setActive(true));
addEventListener('pointerdown',e=>{if(active&&!walk&&!EMBED&&!e.target.closest('#viewer'))setActive(false);});
/* Walk mode: first-person view at eye height. Walls and furniture block you; steps and floors lift you. */
const pad=document.createElement('div'); pad.className='pad'; pad.setAttribute('aria-label','Walk controls');
pad.innerHTML='<button class="fw" data-k="f" aria-label="Walk forward">▲</button><button class="lt" data-k="l" aria-label="Turn left">◀</button><button class="bk" data-k="b" aria-label="Walk back">▼</button><button class="rt" data-k="r" aria-label="Turn right">▶</button>';
viewer.appendChild(pad);
const walkBtn=document.getElementById('walkBtn'), infoP=document.getElementById('walkHint');
const ray=new THREE.Raycaster(); ray.camera=camera;
const keys={}, padK={};
let walk=false, yaw=Math.PI, pitch=0, feet=0.12, labelsWere=false;
setActive(EMBED,true);
const P=new THREE.Vector3();
/* Collision meshes are gathered once per walk session, not on every ray */
let colliders=[];
function collectColliders(){colliders=[];scene.traverse(o=>{if(o.isMesh)colliders.push(o);});}
const hit=(o,d,far)=>{ray.set(o,d);ray.far=far;return ray.intersectObjects(colliders,false);};
function setWalk(on){
  walk=on; anim=null; walkBtn.setAttribute('aria-pressed',on); walkBtn.querySelector('.lbl').textContent=on?'Exit walk':'Walk inside'; walkBtn.title=on?'Exit walk (Esc)':'Walk inside (E)'; document.body.classList.toggle('walking',on); document.body.dataset.sheet=''; setPlan(false); setRoom(null);
  pad.classList.toggle('on',on); controls.enabled=on?false:active; if(on)setActive(true,true);
  if(on){
    collectColliders();
    labelsWere=labels.visible; labels.visible=false; labelBtn.setAttribute('aria-pressed','false');
    roof.visible=true; roofBtn.setAttribute('aria-pressed','true');
    P.set(25-5.5,0,-7); feet=0.12; yaw=Math.PI; pitch=-0.05;
    infoP.textContent='W/S or ▲▼ to walk, A/D to step sideways, ← → or ◀▶ to turn, drag to look around. Esc or E to stop walking.';
  }else{
    labels.visible=labelsWere; labelBtn.setAttribute('aria-pressed',labels.visible);
    infoP.textContent=''; camera.rotation.set(0,0,0); resetView();
  }
}
walkBtn.onclick=()=>setWalk(!walk);
addEventListener('keydown',e=>{if(!walk)return; keys[e.key.toLowerCase()]=true; if(e.key.startsWith('Arrow'))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
/* losing focus mid-press would otherwise leave a key "held" and keep you walking */
const releaseAll=()=>{for(const k in keys)keys[k]=false;for(const k in padK)padK[k]=false;drag=null;};
addEventListener('blur',releaseAll); document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll();});
pad.querySelectorAll('button').forEach(b=>{
  const k=b.dataset.k, on=e=>{e.preventDefault();padK[k]=true;}, off=()=>{padK[k]=false;};
  b.addEventListener('pointerdown',on); ['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,off));
});
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(walk)drag={x:e.clientX,y:e.clientY};});
addEventListener('pointermove',e=>{if(!walk||!drag)return; yaw-=(e.clientX-drag.x)*0.005; pitch=Math.max(-1.2,Math.min(1.2,pitch-(e.clientY-drag.y)*0.005)); drag={x:e.clientX,y:e.clientY};});
addEventListener('pointerup',()=>{drag=null;});
function blocked(from,dir,dist){
  /* three rays across the body's width, so narrow gaps (like between closed door leaves) still stop you */
  const side=new THREE.Vector3(-dir.z,0,dir.x);
  return [-0.6,0,0.6].some(o=>hit(from.clone().addScaledVector(side,o),dir,dist).length>0);
}
function groundAt(x,z){
  const h=hit(new THREE.Vector3(x,feet+4,z),DOWN,8).find(i=>i.point.y<=feet+1.4);
  return h?h.point.y:null;
}
const DOWN=new THREE.Vector3(0,-1,0);
let last=performance.now();
function stepWalk(){
  const now=performance.now(), dt=Math.min(0.05,(now-last)/1000); last=now;
  const turn=((keys['arrowleft']||padK.l)?1:0)-((keys['arrowright']||padK.r)?1:0); yaw+=turn*1.8*dt;
  const fwd=((keys['w']||keys['arrowup']||padK.f)?1:0)-((keys['s']||keys['arrowdown']||padK.b)?1:0);
  const str=(keys['d']?1:0)-(keys['a']?1:0);
  if(fwd||str){
    const fx=-Math.sin(yaw), fz=-Math.cos(yaw), rx=Math.cos(yaw), rz=-Math.sin(yaw);
    const mv=new THREE.Vector3(fx*fwd+rx*str,0,fz*fwd+rz*str).normalize().multiplyScalar(6*dt);
    const knee=new THREE.Vector3(P.x,feet+2.3,P.z);
    ['x','z'].forEach(ax=>{const d=mv[ax]; if(!d)return; const dir=new THREE.Vector3(ax==='x'?Math.sign(d):0,0,ax==='z'?Math.sign(d):0);
      if(!blocked(knee,dir,Math.abs(d)+0.9)){P[ax]+=d; knee[ax]+=d;}});
  }
  const g=groundAt(P.x,P.z); if(g!==null)feet+= (g-feet)*Math.min(1,dt*12);
  camera.position.set(P.x,feet+5.2,P.z);
  camera.rotation.order='YXZ'; camera.rotation.set(pitch,yaw,0);
}
/* Open or close every hinged door, with a short swing */
let doorsClosed=false;
const doorsBtn=document.getElementById('doorsBtn');
doorsBtn.addEventListener('click',()=>shadowBump());
doorsBtn.onclick=()=>{doorsClosed=!doorsClosed; doorsBtn.setAttribute('aria-pressed',!doorsClosed);};
let windowsOpen=false;
/* Day / night: a 0 to 1 time-of-day value. By evening the sun and sky dim and the room lights come up. */
let night=false, tod=0, prevNight=null;
const nightBtn=document.getElementById('nightBtn'), NIGHTBG=new THREE.Color(0x0b1020);
const $$=s=>[...document.querySelectorAll(s)];
function applyLight(){
  const k=tod; night=k>=0.55;
  hemi.intensity=0.5-0.4*k; sun.intensity=1.5-1.4*k; sun.color.copy(lin(0xfff3df)).lerp(lin(0x8fa6d6),k);
  sun.position.set(-40,70-42*k,-30); renderer.toneMappingExposure=1+0.25*k;
  scene.background.set(SKY()).lerp(NIGHTBG,k);
  envMats.forEach(m=>{const base=m.userData.metal?1:0.35; m.envMapIntensity=base+(0.06-base)*k;});
  roomLights.forEach(l=>{l.visible=night;});
  if(night!==prevNight){prevNight=night; labelDark=night; labelDraws.forEach(f=>f());}   /* the floor stays light by day, so only night flips the label colours */
  nightBtn.setAttribute('aria-pressed',night);
  const v=String(Math.round(k*100)); $$('[data-tod]').forEach(s=>{if(s.value!==v)s.value=v;});
}
nightBtn.onclick=()=>{tod=night?0:1; applyLight(); shadowBump(); poke();};
document.getElementById('dayBtn').onclick=()=>{tod=0; applyLight(); shadowBump(); poke();};
$$('[data-tod]').forEach(s=>s.addEventListener('input',()=>{tod=s.value/100; applyLight(); shadowBump(); poke();}));
applyLight();
const onScheme=e=>{dark=e.matches; applyLight(); poke();};
darkMQ.addEventListener?darkMQ.addEventListener('change',onScheme):darkMQ.addListener(onScheme);
const winBtn=document.getElementById('winBtn');
winBtn.addEventListener('click',()=>shadowBump());
winBtn.onclick=()=>{windowsOpen=!windowsOpen; winBtn.setAttribute('aria-pressed',windowsOpen);};
function stepMovers(){
  movers.forEach(o=>{
    const open=o.kind==='window'?windowsOpen:!doorsClosed;
    o.g.position.lerp(open?o.openP:o.closedP,0.1);
    o.g.quaternion.slerp(open?o.openQ:o.closedQ,0.1);
  });
}
addEventListener('keydown',e=>{if(e.key!=='Escape')return; if(walk)setWalk(false); else if(active&&!EMBED&&!document.body.dataset.sheet)setActive(false);});
function stepDoors(){
  stepMovers();
  roomDoors.forEach(o=>{
    const t=doorsClosed?o.closed:o.open; let diff=t-o.p.rotation.y;
    diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    if(Math.abs(diff)>0.002)o.p.rotation.y+=diff*0.12;
  });
}

/* ---------- More controls: camera views, open all, screenshot, share ---------- */
function toast(msg){const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toast.h); toast.h=setTimeout(()=>t.classList.remove('on'),2200);}
const VIEWS={front:[12.5,12,-62, 12.5,6,20], side:[75,14,20, 12.5,5,20], aerial:[-22,92,-34, 12.5,0,22]};
function flyView(key){
  const v=VIEWS[key]; if(!v)return; if(walk)setWalk(false);
  setPlan(false); setRoom(null); roof.visible=true; roofBtn.setAttribute('aria-pressed','true');
  anim={t0:performance.now(),dur:1100,fromP:camera.position.clone(),fromT:controls.target.clone(),toT:new THREE.Vector3(v[3],v[4],v[5]),toP:new THREE.Vector3(v[0],v[1],v[2])};
}
$$('[data-cam]').forEach(b=>b.addEventListener('click',()=>flyView(b.dataset.cam)));
const allBtn=document.getElementById('allBtn');
const allOpen=()=>gateTarget===GATE_OPEN&&!doorsClosed&&windowsOpen;
function syncAll(){const all=allOpen(); allBtn.setAttribute('aria-pressed',all); allBtn.querySelector('span').textContent=all?'Close all':'Open all';}
allBtn.onclick=()=>{
  const open=!allOpen(); gateTarget=open?GATE_OPEN:GATE_CLOSED; doorsClosed=!open; windowsOpen=open;
  gateBtn.setAttribute('aria-pressed',open); doorsBtn.setAttribute('aria-pressed',open); winBtn.setAttribute('aria-pressed',open);
  syncAll(); shadowBump(); poke();
};
[gateBtn,doorsBtn,winBtn].forEach(b=>b.addEventListener('click',syncAll));
syncAll();
document.getElementById('shotBtn').onclick=()=>{
  renderer.render(scene,camera);   /* draw, then read the canvas in the same task so the buffer is still there */
  renderer.domElement.toBlob(b=>{if(!b)return; const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='sri-jaganath-purushothama-dham.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); toast('Screenshot saved');});
};
const viewHash=()=>{const p=camera.position,t=controls.target,f=n=>+n.toFixed(1); return '#v='+[p.x,p.y,p.z,t.x,t.y,t.z].map(f).join(',')+(tod?'&t='+Math.round(tod*100):'');};
document.getElementById('shareBtn').onclick=async()=>{
  const url=location.origin+location.pathname+viewHash();
  try{await navigator.clipboard.writeText(url); toast('Link copied');}catch(e){toast('Could not copy the link');}
};
(function restoreView(){   /* a shared link opens on the same view and time of day */
  const m=/[#&]v=([-\d.,]+)/.exec(location.hash), t=/[#&]t=(\d+)/.exec(location.hash);
  if(m){const a=m[1].split(',').map(Number); if(a.length===6&&a.every(isFinite)){camera.position.set(a[0],a[1],a[2]); controls.target.set(a[3],a[4],a[5]); controls.update();}}
  if(t){tod=Math.min(1,+t[1]/100); applyLight();}
})();
/* Keyboard shortcuts (outside walk mode; WASD is for walking) */
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(walk){if(e.key.toLowerCase()==='e'){e.preventDefault();setWalk(false);}return;}
  if(!active)return;   /* shortcuts only apply once the model has been clicked, so they never clash with the page */   /* E also leaves walk mode */
  const fn={r:roofBtn,l:labelBtn,t:topBtn,n:nightBtn,e:walkBtn,o:allBtn,f:document.getElementById('fsBtn'),'1':document.querySelector('[data-cam=front]'),'2':document.querySelector('[data-cam=side]'),'3':document.querySelector('[data-cam=aerial]')}[e.key.toLowerCase()];
  if(fn&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();fn.click();}
});
/* Render on demand: draw while walking, flying, dragging or animating, and for ~3 s after any input
   (long enough for door, gate and window easing to settle). Otherwise the GPU stays idle. */
let shown=false;
function poke(){wake=240;}
['pointerdown','pointerup','keydown','keyup','wheel','touchstart','click','resize'].forEach(t=>addEventListener(t,poke,{passive:true}));
addEventListener('pointermove',e=>{if(e.buttons||drag)poke();},{passive:true});
controls.addEventListener('change',poke);
(function loop(){
  requestAnimationFrame(loop);
  if(document.hidden)return;
  if(walk){stepWalk();poke();}else{last=performance.now();if(controls.update())poke();}
  if(anim)poke();
  if(wake<=0)return;
  wake--;
  stepAnim();stepGate();stepDoors();
  if(roof.visible!==roofWas){roofWas=roof.visible;shadowBump();}
  if(shadowFrames>0){shadowFrames--;renderer.shadowMap.needsUpdate=true;}
  renderer.render(scene,camera);
  if(!shown){shown=true;const l=document.getElementById('loading');if(l){l.classList.add('done');setTimeout(()=>l.remove(),500);}}
})();
})();
