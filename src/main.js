import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const $ = s => document.querySelector(s);
const root = $('#viewport'), loading = $('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#182b29');
scene.fog = new THREE.Fog('#182b29', 310, 700);
const camera = new THREE.PerspectiveCamera(43, 1, .1, 1400);
camera.position.set(260, 245, 285);
const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
root.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .06;
controls.minDistance = 70; controls.maxDistance = 600;
controls.maxPolarAngle = Math.PI * .48; controls.target.set(0,8,0);
scene.add(new THREE.HemisphereLight(0xdce9df,0x32443a,2));
const sun = new THREE.DirectionalLight(0xffe3b4,3);
sun.position.set(-170,250,130); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-260; sun.shadow.camera.right=260;
sun.shadow.camera.top=260; sun.shadow.camera.bottom=-260; scene.add(sun);
const fill = new THREE.DirectionalLight(0x91c4c0,.8); fill.position.set(180,110,-180); scene.add(fill);

const M = {
 grass:new THREE.MeshStandardMaterial({color:'#54795a',roughness:1}),
 road:new THREE.MeshStandardMaterial({color:'#68736d',roughness:.95}),
 path:new THREE.MeshStandardMaterial({color:'#c6b99b',roughness:.9}),
 wall:new THREE.MeshStandardMaterial({color:'#e9e2cf',roughness:.86}),
 wall2:new THREE.MeshStandardMaterial({color:'#d8d1c2',roughness:.9}),
 roof:new THREE.MeshStandardMaterial({color:'#a94f3e',roughness:.84}),
 slate:new THREE.MeshStandardMaterial({color:'#475b5a',roughness:.9}),
 glass:new THREE.MeshStandardMaterial({color:'#5d8586',roughness:.28,metalness:.16}),
 trunk:new THREE.MeshStandardMaterial({color:'#76533c',roughness:1}),
 leaves:new THREE.MeshStandardMaterial({color:'#356d4a',roughness:1}),
 water:new THREE.MeshStandardMaterial({color:'#4a9a9a',roughness:.2,metalness:.18,transparent:true,opacity:.88}),
 gold:new THREE.MeshStandardMaterial({color:'#d6ab5e',metalness:.65,roughness:.28})
};
const pickables=[], labels=[], trees=[];
let data, placeMap=new Map(), chosen=null, filter='全部', tour=null, tween=null;

function terrain(x,z){return 1.2*Math.sin(x*.018)+1.6*Math.cos(z*.021)+.75*Math.sin((x+z)*.027);}
function box(parent,name,x,y,z,w,h,d,material,placeId=null){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 mesh.name=name; mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true;
 if(placeId){mesh.userData.placeId=placeId;pickables.push(mesh);}
 parent.add(mesh); return mesh;
}
function label(place){
 const c=document.createElement('canvas');c.width=512;c.height=112;
 const ctx=c.getContext('2d');ctx.fillStyle='rgba(9,22,22,.84)';ctx.strokeStyle='rgba(219,185,122,.8)';ctx.lineWidth=4;
 ctx.beginPath();ctx.roundRect(5,5,502,102,22);ctx.fill();ctx.stroke();
 ctx.fillStyle='#f5e8ca';ctx.font='600 43px "Noto Sans SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(place.name,256,57,460);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
 sprite.position.set(place.x,terrain(place.x,place.z)+Math.max(place.h||4,8)+10,place.z);
 sprite.scale.set(Math.max(19,place.name.length*2.8),6.2,1);scene.add(sprite);labels.push(sprite);
}
function ground(){
 const geo=new THREE.PlaneGeometry(430,430,90,90);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,terrain(p.getX(i),p.getZ(i)));
 geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,M.grass);mesh.receiveShadow=true;scene.add(mesh);
 box(scene,'Campus ground',0,-4.4,0,438,5,438,new THREE.MeshStandardMaterial({color:'#263c30'}));
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2,r=238+i%4*13;
  const hill=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:i%3?'#3e654a':'#315744',roughness:1}));
  hill.scale.set(38+i%5*6,13+i%4*3,27+i%3*5);hill.position.set(Math.cos(a)*r,-2,Math.sin(a)*r);scene.add(hill);}
}
function road(a,b,width=8,material=M.road){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(len,.24,width),material);
 mesh.position.set((a[0]+b[0])/2,terrain((a[0]+b[0])/2,(a[1]+b[1])/2)+.32,(a[1]+b[1])/2);
 mesh.rotation.y=-Math.atan2(dz,dx);mesh.receiveShadow=true;scene.add(mesh);
}
function building(p){
 const g=new THREE.Group();g.name=p.name;g.position.set(p.x,terrain(p.x,p.z),p.z);scene.add(g);
 const {w,d,h}=p,floors=p.floors||4,bh=h*.82;
 box(g,p.name+' body',0,bh/2+.35,0,w,bh,d,M.wall,p.id);
 box(g,'building base',0,.55,0,w+1.5,.7,d+1.2,M.roof);
 for(let f=1;f<floors;f++)box(g,'floor band',0,.35+f*bh/floors,0,w+.5,.18,d+.5,M.path);
 const rows=Math.max(2,Math.round(floors*1.2));
 for(let row=0;row<rows;row++){const y=2.1+row*(bh-2.5)/rows;
  for(let x=-w/2+2.6;x<w/2-1;x+=4.2){
   box(g,'window',x,y,d/2+.06,1.7,1.05,.12,M.glass);
   box(g,'window',x,y,-d/2-.06,1.7,1.05,.12,M.glass);}}
 const roof=box(g,p.name+' roof',0,bh+2,0,w+1.8,.9,d+1.8,['library','gym'].includes(p.kind)?M.slate:M.roof);roof.rotation.z=.015;
 for(const x of [-5,0,5])box(g,'entrance column',x,1.8,d/2+1.5,.55,3.5,.55,M.wall2);
 box(g,'entrance canopy',0,3.7,d/2+1.7,Math.min(15,w*.5),.55,2.8,M.roof);
}
function dorm(p){
 const g=new THREE.Group();g.name=p.name;g.position.set(p.x,terrain(p.x,p.z),p.z);scene.add(g);
 [[-.28,-.18],[.25,-.15],[-.02,.29]].forEach(([dx,dz],i)=>{
  const w=p.w*.42,d=p.d*.42,h=p.h*(i===2?.82:1),x=dx*p.w,z=dz*p.d;
  box(g,p.name+' dorm',x,h/2,z,w,h,d,M.wall,p.id);
  box(g,'dorm roof',x,h+.4,z,w+1,.8,d+1,M.roof);
  for(let row=1;row<(p.floors||6);row++)box(g,'floor line',x,row*h/(p.floors||6),z,w+.2,.13,d+.2,M.path);
 });
}
function special(p){
 const x=p.x,z=p.z,y=terrain(x,z),g=new THREE.Group();g.name=p.name;scene.add(g);
 if(p.kind==='gate'){
  for(const dx of [-10.5,10.5]){box(g,'gate pillar',x+dx,y+3.8,z,3.5,7.6,3.5,M.wall,p.id);box(g,'gate cap',x+dx,y+8,z,5,.9,5,M.roof);}
  box(g,'gate lintel',x,y+8.7,z,23,1.5,2,M.wall,p.id);
 }else if(p.kind==='sculpture'){
  const base=new THREE.Mesh(new THREE.CylinderGeometry(6,6,1.4,48),M.roof);base.position.set(x,y+.7,z);g.add(base);base.userData.placeId=p.id;pickables.push(base);
  for(const r of [4.8,3.6,2.4]){const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.3,12,48),M.roof);ring.position.set(x,y+7,z);g.add(ring);}
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1.8,24,16),M.gold);ball.position.set(x,y+8,z);g.add(ball);
 }else if(p.kind==='lake'){
  const lake=new THREE.Mesh(new THREE.CircleGeometry(1,64),M.water);lake.rotation.x=-Math.PI/2;lake.scale.set(p.w*.48,p.d*.42,1);lake.position.set(x,y+.3,z);g.add(lake);lake.userData.placeId=p.id;pickables.push(lake);
 }else if(p.kind==='pavilion'){
  box(g,p.name+' floor',x,y+.3,z,p.w,.6,p.d,M.path,p.id);
  for(const dx of [-p.w*.36,p.w*.36])for(const dz of [-p.d*.36,p.d*.36]){
   const c=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,5.2,8),M.roof);c.position.set(x+dx,y+2.9,z+dz);g.add(c);}
  box(g,p.name+' roof',x,y+6.6,z,p.w*1.5,1.5,p.d*1.5,M.roof);
 }else if(p.kind==='field'){
  const oval=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.6,64),M.roof);oval.scale.set(p.w*.5,1,p.d*.5);oval.position.set(x,y+.3,z);g.add(oval);
  const grass=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.2,64),new THREE.MeshStandardMaterial({color:'#3e8b59'}));grass.scale.set(p.w*.38,1,p.d*.35);grass.position.set(x,y+.7,z);grass.userData.placeId=p.id;g.add(grass);pickables.push(grass);
 }else if(p.kind==='gym'){
  box(g,p.name,x,y+p.h/2,z,p.w,p.h,p.d,M.wall,p.id);box(g,'gym roof',x,y+p.h+.5,z,p.w+2,1.8,p.d+2,M.slate);
 }
}
function tree(x,z,i){
 const g=new THREE.Group();g.position.set(x,terrain(x,z),z);scene.add(g);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.42,4,7),M.trunk);trunk.position.y=2;g.add(trunk);
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(3,1),i%2?M.leaves:new THREE.MeshStandardMaterial({color:'#58865a',roughness:1}));
 crown.position.y=5.1;crown.scale.set(1+i%3*.08,.9+i%2*.1,1+i%4*.06);g.add(crown);trees.push(g);
}
function build(){
 ground();
 data.paths.forEach(path=>{for(let i=0;i<path.length-1;i++)road(path[i],path[i+1]);});
 data.places.forEach(p=>{if(['building','library'].includes(p.kind))building(p);else if(p.kind==='dorm')dorm(p);else special(p);label(p);});
 let i=0;for(let x=-180;x<=180;x+=16)for(let z=-174;z<=174;z+=16){
  const onRoad=Math.abs(x)<7||[30,60,90,130].some(v=>Math.abs(z-v)<6);
  const near=data.places.some(p=>Math.abs(x-p.x)<p.w*.62+5&&Math.abs(z-p.z)<p.d*.65+5);
  if(!onRoad&&!near&&Math.abs(Math.sin(x*12.9898+z*78.233))>.5)tree(x,z,i++);
 }
}
function focus(p){
 const target=new THREE.Vector3(p.x,terrain(p.x,p.z)+Math.max(5,p.h*.55),p.z);
 tween={start:performance.now(),duration:850,fromTarget:controls.target.clone(),toTarget:target,fromCamera:camera.position.clone(),toCamera:new THREE.Vector3(p.x+58,target.y+48,p.z+66)};
}
function select(id,move=false){
 const p=placeMap.get(id);if(!p)return;chosen=id;renderList();
 $('#detail-category').textContent=p.category;$('#detail-title').textContent=p.name;$('#detail-description').textContent=p.description;
 $('#detail-status').textContent='示意 / 待校准';$('#detail-panel').classList.add('open');if(move)focus(p);
}
function renderList(){
 const q=$('#search').value.trim().toLowerCase(),list=$('#place-list');list.innerHTML='';
 const items=data.places.filter(p=>(filter==='全部'||p.category===filter)&&(!q||p.name.toLowerCase().includes(q)||p.category.includes(q)));
 $('#place-count').textContent=items.length+' 个地点';
 items.forEach(p=>{const b=document.createElement('button');b.className='place-item'+(chosen===p.id?' selected':'');
  b.innerHTML='<span class="place-icon">'+(p.icon||'⌂')+'</span><span class="place-text"><strong></strong><small>'+p.category+' · 示意模型</small></span><span class="place-arrow">›</span>';
  b.querySelector('strong').textContent=p.name;b.addEventListener('click',()=>select(p.id,true));list.appendChild(b);});
 if(!items.length){const e=document.createElement('div');e.textContent='没有找到对应地点';e.style.cssText='padding:16px;color:#aab8ac;font-size:12px';list.appendChild(e);}
}
$('#filters').addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b)return;filter=b.dataset.filter;document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x===b));renderList();});
$('#search').addEventListener('input',renderList);
$('#close-detail').addEventListener('click',()=>$('#detail-panel').classList.remove('open'));
$('#locate-button').addEventListener('click',()=>{const p=placeMap.get(chosen);if(p)focus(p);});
$('#home-view').addEventListener('click',()=>{stopTour();tween={start:performance.now(),duration:900,fromTarget:controls.target.clone(),toTarget:new THREE.Vector3(0,8,0),fromCamera:camera.position.clone(),toCamera:new THREE.Vector3(260,245,285)};$('#detail-panel').classList.remove('open');});
$('#toggle-labels').addEventListener('click',e=>{const visible=labels.some(x=>x.visible);labels.forEach(x=>x.visible=!visible);e.currentTarget.classList.toggle('control-active',!visible);});
$('#toggle-trees').addEventListener('click',e=>{const visible=trees.some(x=>x.visible);trees.forEach(x=>x.visible=!visible);e.currentTarget.classList.toggle('control-active',!visible);});
function stopTour(){if(tour)clearInterval(tour);tour=null;$('#tour-button').classList.remove('control-active');$('#tour-button').innerHTML='▷ <span>校园漫游</span>';}
$('#tour-button').addEventListener('click',e=>{
 if(tour){stopTour();return;}
 const ids=['gate','hope-eye','shangshan','jianxing','library','feimeng-lake','xiuya'];let i=0;
 const next=()=>{const id=ids[i++%ids.length];if(placeMap.has(id))select(id,true);};next();tour=setInterval(next,3800);
 e.currentTarget.classList.add('control-active');e.currentTarget.innerHTML='Ⅱ <span>停止漫游</span>';
});
$('#export-button').addEventListener('click',()=>{
 const btn=$('#export-button');btn.disabled=true;
 new GLTFExporter().parse(scene,result=>{
  const blob=new Blob([result],{type:'model/gltf-binary'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='GLUT-Nanning-Airport-Campus.glb';a.click();URL.revokeObjectURL(url);btn.disabled=false;
 },error=>{console.error(error);btn.disabled=false;alert('导出失败，请查看浏览器控制台。');},{binary:true,onlyVisible:true});
});
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
renderer.domElement.addEventListener('pointerup',e=>{
 if(e.button!==0)return;const r=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
 raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(pickables,false).find(x=>x.object.userData.placeId);
 if(hit)select(hit.object.userData.placeId,false);
});
function resize(){const w=root.clientWidth,h=root.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
window.addEventListener('resize',resize);
function animate(now){requestAnimationFrame(animate);if(tween){const t=Math.min(1,(now-tween.start)/tween.duration),u=t*t*(3-2*t);controls.target.lerpVectors(tween.fromTarget,tween.toTarget,u);camera.position.lerpVectors(tween.fromCamera,tween.toCamera,u);if(t>=1)tween=null;}controls.update();renderer.render(scene,camera);}
async function start(){
 try{
  const response=await fetch(new URL('../data/campus-layout.json',import.meta.url));
  if(!response.ok)throw new Error('校园数据加载失败 HTTP '+response.status);
  data=await response.json();placeMap=new Map(data.places.map(p=>[p.id,p]));
  build();renderList();resize();requestAnimationFrame(animate);
  setTimeout(()=>loading.classList.add('hidden'),700);
 }catch(error){console.error(error);loading.innerHTML='<div class="loading-mark">GU<span>ET</span></div><div>场景加载失败，请检查网络后刷新。</div>';}
}
start();