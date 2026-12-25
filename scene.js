import {rose,radius} from './rose.js';
import {nameShow} from './name.js';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import qrcode from 'qrcode-generator';
import {createFestive,drawFestive} from './festive.js';
const clamp=THREE.MathUtils.clamp;
function create(playFire){
let renderer;try{renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})}catch{return null}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x061b15,1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.domElement.id='webgl';renderer.domElement.setAttribute('aria-hidden','true');document.body.insertBefore(renderer.domElement,document.getElementById('scene'));document.getElementById('scene').style.opacity='0';
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x061b15,.0005);const camera=new THREE.PerspectiveCamera(39,innerWidth/innerHeight,1,3000);const root=new THREE.Group();scene.add(root);scene.add(new THREE.HemisphereLight(0xe8e1c0,0x10251b,2.1));const key=new THREE.DirectionalLight(0xffe2ab,3.4);key.position.set(-220,350,250);scene.add(key);const rim=new THREE.PointLight(0xffd48a,23000,850,2);rim.position.set(150,160,200);scene.add(rim);
const festive=createFestive(scene,camera),names=nameShow(scene);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.48,.38,1.05);composer.addPass(bloom);composer.addPass(new OutputPass());
let seed=2512;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const count=innerWidth<700?18000:40000,positions=new Float32Array(count*3),scatters=new Float32Array(count*3),colors=new Float32Array(count*3),sizes=new Float32Array(count),phases=new Float32Array(count);
function targetPoint(i,shape){const f=i/count,a=i*2.399963229728653;let x,y,z;if(shape==='heart'){const t=f*Math.PI*2,r=.6+.4*random();x=16*Math.sin(t)**3*12*r;y=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*12*r;z=(random()-.5)*130}else if(shape==='snow'){const arm=i%6,rad=35+random()*260,theta=arm*Math.PI/3+(random()-.5)*.1;x=Math.cos(theta)*rad;y=Math.sin(theta)*rad;z=(random()-.5)*75}else{const t=Math.pow(random(),.65),r=t*291,theta=i%4*Math.PI/2+t*6+(random()-.5)*(.33+t*.48);
x=Math.cos(theta)*r;z=Math.sin(theta)*r;y=(random()-.5)*(67-42*t)}return[x,y,z]}
for(let i=0;i<count;i++){const u=.008+.98*Math.sqrt(random()),a=random()*Math.PI*2,f=random(),r=radius(u,a)*(.32+.68*powF(f)),branch=i%3===0;
const theta=branch?Math.round(a*13)/13+.017*random():a;
positions.set([Math.cos(theta)*r,221-u*394+(branch?6*Math.sin(62.83*u)-10*f*f:0)-8*f,Math.sin(theta)*r],i*3);
scatters.set(targetPoint(i,'galaxy'),i*3);colors.set([f,random(),branch?1:0],i*3);sizes[i]=1.2+random()*3.3;phases[i]=random()*7}
function powF(f){return Math.pow(f,.36)}
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('aScatter',new THREE.BufferAttribute(scatters,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.setAttribute('aSize',new THREE.BufferAttribute(sizes,1));geo.setAttribute('aPhase',new THREE.BufferAttribute(phases,1));
const leafMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,uniforms:{uTime:{value:0},uSpread:{value:0},disk:{value:1},uLight:{value:0},uPixel:{value:renderer.getPixelRatio()},uEnergy:{value:0}},vertexShader:`attribute vec3 aScatter;attribute float aSize;attribute float aPhase;varying vec3 vColor;varying float vAlpha;uniform float uTime,uSpread,uLight,uPixel,uEnergy,wave,disk;uniform vec3 rose,gold,ice;void main(){vec3 dest=aScatter;
 if(disk>.5){
  vec3 rotated=mat3(modelMatrix)*dest;
  dest.y=.59*rotated.z+.22*rotated.x+aScatter.y;
 }
 vec3 p=mix(position,dest,uSpread);p.x+=sin(uTime*.5+aPhase)*.6;p.y+=sin(uTime*.3+aPhase)*.45;float h=(position.y+185.)/406.;float reveal=smoothstep(h*.8,h*.8+.2,uLight);
float spin=aPhase*9.+uTime*2.5;float radial=180.*sqrt(color.y)*(.26+color.x)*sin(min(1.,uLight*3.)*1.57);
vec3 spiral=vec3(cos(spin)*radial,-90.+min(1.,uLight*4.)*(color.x*390.-36.+cos(aPhase)*30.),sin(spin)*radial);
p=mix(spiral,p,reveal);
if(color.y>.972)p+=vec3(cos(spin),sin(spin),0.)*(16.+15.*sin(uTime+aPhase));
vAlpha=smoothstep(.0,.14,uLight)*(.46+.19*sin(uTime+aPhase))*(.24+.76*color.x);
vec3 tone=mix(rose,mix(gold,ice,step(.72,color.y)),step(.43,color.y));
vColor=tone*(.2+.92*color.x+color.z*.5+exp(-abs((1.-h)-wave)*24.)*3.);
vColor=mix(vColor,mix(rose,ice,.5+.5*sin(aPhase+uTime*.17))*1.7,uSpread);
vec4 mv=modelViewMatrix*vec4(p,1.);vColor*=mix(.48,1.12,smoothstep(-98.,90.,(modelMatrix*vec4(p,1.)).z));gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*uPixel*(780./-mv.z)*(1.+uEnergy*.15+uSpread*.45),1.,12.);}`,fragmentShader:`varying vec3 vColor;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=pow(1.-r,1.1)*vAlpha;gl_FragColor=vec4(vColor,a);}`});const leaves=new THREE.Points(geo,leafMat);leaves.frustumCulled=false;root.add(leaves);
const starShape=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?5:12,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y)}starShape.closePath();const facets=[],tips=starShape.getPoints().slice(0,10);
for(let i=0;i<10;i++){
 const a=tips[i],b=tips[(i+1)%10];
 facets.push(0,0,7,a.x,a.y,0,b.x,b.y,0,0,0,-6,b.x,b.y,0,a.x,a.y,0);
}
const gem=new THREE.BufferGeometry();gem.setAttribute('position',new THREE.Float32BufferAttribute(facets,3));gem.computeVertexNormals();
const star=new THREE.Mesh(gem,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,color:0xffdc99,metalness:.48,roughness:.18,emissive:0xffbb64}));
star.position.y=237;root.add(star);const jewel=rose(scene,root,camera,star,random);Object.assign(leafMat.uniforms,jewel.U);
const balls=[];const sphere=new THREE.SphereGeometry(4,12,10);for(let i=0;i<76;i++){const t=.07+random()*.82,a=i*2.399,r=(1-t)*151,material=new THREE.MeshPhysicalMaterial({color:i%5===0?0x74352d:i%7===0?0xbcc9bd:0xc5a66b,metalness:i%7===0?.1:.8,roughness:i%7===0?.12:.25,transmission:0,clearcoat:1,clearcoatRoughness:.15,transparent:true});const ball=new THREE.Mesh(i%7===0?new THREE.OctahedronGeometry(5):i%9===0?star.geometry:sphere,material);ball.position.set(Math.cos(a)*r,t*394-173,Math.sin(a)*r);ball.scale.setScalar(i%9===0?.45:.7+random()*.6);root.add(ball);balls.push(ball)}
const gifts=[];for(const [x,z,w,h,color]of[[-67,25,36,27,0x9b4166],[56,35,27,35,0x63392d],[83,20,32,23,0x603660]]){const group=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(w,h,w*.75),new THREE.MeshStandardMaterial({color,roughness:.65}));body.position.y=h/2;group.add(body);const ribbon=new THREE.Mesh(new THREE.BoxGeometry(w*.15,h+.8,w*.76),new THREE.MeshStandardMaterial({color:0xd2b46e,metalness:.65,roughness:.3}));ribbon.position.y=h/2;group.add(ribbon);const lid=new THREE.Mesh(new THREE.BoxGeometry(w+2,3,w*.75+2),body.material);lid.position.y=h;group.add(lid);
for(const sign of [-1,1]){const loop=new THREE.Mesh(new THREE.TorusGeometry(5,1,5,16),ribbon.material);loop.scale.x=1.45;loop.rotation.z=sign*.45;loop.position.set(sign*6,h+5,0);group.add(loop)}group.position.set(x,-188,z);root.add(group);gifts.push(group)}
let floor;if(innerWidth>800){floor=new Reflector(new THREE.CircleGeometry(240,64),{textureWidth:512,textureHeight:512,color:0x10251c,clipBias:.005});floor.rotation.x=-Math.PI/2;floor.material.transparent=true;floor.material.depthWrite=false;floor.material.vertexShader=floor.material.vertexShader.replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 vDisc;').replace('vUv = textureMatrix', 'vDisc = uv; vUv = textureMatrix');floor.material.fragmentShader=floor.material.fragmentShader.replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 vDisc;').replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );','gl_FragColor = vec4( blendOverlay( base.rgb, color ), (1.0-smoothstep(0.2,0.5,length(vDisc-0.5)))*0.4 );');scene.add(floor)}
const snowG=new THREE.BufferGeometry(),snowP=new Float32Array(700*3);for(let i=0;i<700;i++)snowP.set([(random()-.5)*1050,(random()-.5)*950,(random()-.5)*700],i*3);snowG.setAttribute('position',new THREE.BufferAttribute(snowP,3));const snowM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{petals:{value:0},uTime:{value:0},uPixel:{value:renderer.getPixelRatio()}},vertexShader:`uniform float uTime,uPixel,petals;varying float vAlpha;void main(){vec3 p=position;p.y=mod(p.y-uTime*(8.+mod(position.x,11.))+475.,950.)-475.;p.x+=sin(uTime*.38+position.z)*18.;vec4 mv=modelViewMatrix*vec4(p,1.);vAlpha=.15+mod(abs(position.z),.25);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(uPixel*(1250./-mv.z),.5,4.)+petals*3.;}`,fragmentShader:`uniform float petals;varying float vAlpha;void main(){vec2 p=gl_PointCoord-.5;p.x+=petals*p.y*.68;float a=1.-length(p)*2.;gl_FragColor=vec4(1.,.94-petals*.52,.86,max(a,0.)*vAlpha);}`});const snow=new THREE.Points(snowG,snowM);scene.add(snow);
const cardGroup=new THREE.Group();scene.add(cardGroup);const cards=new Map(),textureLoader=new THREE.TextureLoader();let photoKey='',wishKey='',shape='galaxy',hits=[],wishObjects=[],lastSize='',lastState=null;
function disposeCard(group){group.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});cardGroup.remove(group)}
function syncPhotos(photos){const key=photos.map(p=>p.id+':'+p.src.slice(-20)).join('|');if(key===photoKey)return;photoKey=key;for(const [id,group]of cards)if(!photos.some(p=>p.id===id)){disposeCard(group);cards.delete(id)}for(const p of photos){if(cards.has(p.id))continue;const group=new THREE.Group(),frame=new THREE.Mesh(new THREE.BoxGeometry(44,53,1.6),new THREE.MeshStandardMaterial({color:0xc6a66a,metalness:.72,roughness:.26}));group.add(frame);const texture=textureLoader.load(p.src,tex=>{const image=tex.image,ratio=image.width/image.height;
group.userData.ratio=ratio;
if(Math.max(image.width,image.height)>360){
 const thumb=document.createElement('canvas');thumb.width=Math.round(360*Math.min(1,ratio));thumb.height=Math.round(360/Math.max(1,ratio));thumb.getContext('2d').drawImage(image,0,0,thumb.width,thumb.height);tex.image=thumb}
tex.needsUpdate=true});texture.colorSpace=THREE.SRGBColorSpace;const shape=new THREE.Shape();
shape.moveTo(-18,-25.5);shape.lineTo(18,-25.5);shape.quadraticCurveTo(21,-25.5,21,-22.5);shape.lineTo(21,22.5);shape.quadraticCurveTo(21,25.5,18,25.5);shape.lineTo(-18,25.5);shape.quadraticCurveTo(-21,25.5,-21,22.5);shape.lineTo(-21,-22.5);shape.quadraticCurveTo(-21,-25.5,-18,-25.5);
const rounded=new THREE.ShapeGeometry(shape),uv=rounded.attributes.uv;
for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)/42+.5,uv.getY(k)/51+.5);
const face=new THREE.Mesh(rounded,new THREE.MeshBasicMaterial({map:texture,toneMapped:false,transparent:true}));face.renderOrder=7;frame.renderOrder=6;frame.material.transparent=true;frame.material.depthTest=false;face.material.depthTest=false;face.position.z=1.4;group.add(face);
const trims=['oval','heart'].map(kind=>{
 const points=[];
 for(let i=0;i<96;i++){
 const t=i*Math.PI/48;
 points.push(kind==='oval'?new THREE.Vector3(32*Math.cos(t),37*Math.sin(t),2):new THREE.Vector3(41*Math.sin(t)**3,3.12*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)),2))
 }
 const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:kind==='oval'?0xfff0de:0xffabbb,depthTest:false}));rim.renderOrder=8;group.add(rim);return rim
});group.userData.trims=trims;const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,28.5,0),new THREE.Vector3(0,42,0)]),new THREE.LineBasicMaterial({color:0xbca06a,transparent:true,opacity:.7}));group.add(line);group.add(new THREE.Mesh(new THREE.TorusGeometry(2,.46,6,12),frame.material));group.children.at(-1).position.y=29;group.userData={id:p.id,frame,trims};cardGroup.add(group);cards.set(p.id,group)}}
function syncWishes(wishes){const key=wishes.map(n=>n.id).join('|');if(key===wishKey)return;wishKey=key;for(const o of wishObjects){root.remove(o);o.geometry.dispose();o.material.dispose()}wishObjects=wishes.slice(0,100).map((n,i)=>{const t=.16+(i%9)*.075,a=i*2.399+1.1,r=(1-t)*160;const geo=n.shape==='star'?new THREE.ExtrudeGeometry(starShape,{depth:1,bevelEnabled:false}):n.shape==='bell'?new THREE.ConeGeometry(6,9,12):new THREE.SphereGeometry(5,12,10);const color={gold:0xd4b678,red:0x9f5140,ice:0xa6d4df,rose:0xd49aa9}[n.color]||0xd4b678,o=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,metalness:.65,roughness:.27,emissive:color,emissiveIntensity:.14}));if(n.shape==='star')o.scale.setScalar(.45);o.position.set(Math.cos(a)*r,t*394-173,Math.sin(a)*r);o.userData={wishId:n.id};root.add(o);return o})}
function resize(){const w=innerWidth,h=innerHeight,k=w+'x'+h;if(k===lastSize)return;lastSize=k;renderer.setSize(w,h);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}resize();
const point=new THREE.Vector3(),world=new THREE.Vector3();let pureBlend=0,zoomSmooth=1,previousSpread=0;
let frames=0,elapsed=0,level=innerWidth<700?2:3;
function update(s){lastState=s;if(!s.capture)resize();
if(!s.capture&&s.age>0&&s.realDt<.5){frames++;elapsed+=s.realDt||s.dt;if(elapsed>3){
 const fps=frames/elapsed;if(fps<28&&level>0){level--;renderer.setPixelRatio(Math.min(devicePixelRatio,[.85,1,1.25,1.5][level]));composer.setPixelRatio(renderer.getPixelRatio());geo.setDrawRange(0,Math.floor(count*[.44,.66,.85,1][level]));}
 document.getElementById('perf').textContent=['Low','Balanced','High','Ultra'][level]+' · '+Math.round(fps)+' FPS';frames=elapsed=0}}
const{angle,spread,light,clock,data,pure,hoverPhoto,zoom=1,wishes=[],energy=0,dt=.016}=s;pureBlend+=(Number(pure)-pureBlend)*Math.min(1,dt*4);zoomSmooth+=(zoom-zoomSmooth)*Math.min(1,dt*5);const w=s.capture?.[0]||innerWidth,h=s.capture?.[1]||innerHeight,phone=w<900,base=s.capture?Math.max(910,183/(.354*camera.aspect)):Math.max(phone?(pure?883:Math.max(1020,860+180000/h)):837,(phone?192:322)/(.354*camera.aspect));camera.position.set(0,5,base*(1+spread*(phone&&camera.aspect<.85?.54:.14)-.12*Math.sin(Math.min(1,Math.max(0,s.age/7))*Math.PI))/zoomSmooth);camera.lookAt(0,0,0);root.position.set(phone?0:base*.354*camera.aspect*.24*(1-pureBlend)*Math.min(1,Math.max(0,(s.age-2)/5)),phone?-17*(1-pureBlend):-1,0);root.rotation.y=angle;root.updateMatrixWorld(true);festive.update({rootX:root.position.x,rootY:root.position.y,light,clock,spread,mobile:phone});jewel.update({...s,heart:names.shade()});leafMat.blending=THREE.AdditiveBlending;if(spread>.28&&previousSpread<=.28&&data.settings.motion&&!s.blocked&&!s.capture)fireworks();previousSpread=spread;leafMat.uniforms.uTime.value=clock;leafMat.uniforms.uSpread.value=spread;leafMat.uniforms.uLight.value=light;leafMat.uniforms.uEnergy.value=energy;star.visible=light>.94;star.rotation.y=-angle+.27*Math.sin(clock*.64);
star.scale.setScalar(clamp((light-.94)/.06,0,1)*(1.48+.12*Math.sin(clock*2)+(s.focus?.33:0)+(s.wave>=0?.3:0)));star.material.emissiveIntensity=.62+energy*.7;
balls.forEach((b,i)=>{b.visible=light>(b.position.y+185)/410&&spread<.98;b.material.opacity=light*(1-spread);b.material.color.copy(jewel.U[['gold','rose','ice','gold'][i%4]].value);b.material.emissive.copy(b.material.color).multiplyScalar(.18)});
for(const g of gifts)g.visible=light>.1&&spread<.5;for(const o of wishObjects)o.visible=light>.2&&spread<.75;snow.visible=data.settings.snow;snowM.uniforms.uTime.value=clock;snowM.uniforms.petals.value=data.settings.theme===4?1:0;if(floor){floor.visible=level>1&&light>.15&&spread<.7;floor.position.set(root.position.x,-220+root.position.y,0)}syncPhotos(data.photos);syncWishes(wishes);hits=[];
 const facing=[];
 data.photos.forEach((p,i)=>{const group=cards.get(p.id);if(!group)return;const tier=data.photos.length<=6?(data.photos.length===1?2.5:.5+i*5/Math.max(data.photos.length-1,1)):i%6,t=.13+tier*.115,a=i*2.399+1.45,r=(1-t)*155+14;point.set(Math.cos(a)*(r*(1-spread)+235*spread),-(129-tier*42)*(1-spread)+Math.sin(a*1.3)*175*spread,Math.sin(a)*(r*(1-spread)+170*spread));group.position.copy(point.applyMatrix4(root.matrixWorld));group.quaternion.copy(camera.quaternion);group.rotateZ(Math.sin(i*2.399)*.06+(data.settings.motion?Math.sin(clock*.6+i)*.015:0));const highlighted=hoverPhoto===p.id;group.userData.frame.material.emissive.setHex(highlighted?0xd6b777:0x000000);group.userData.frame.material.emissiveIntensity=highlighted?.45:0;const opts=data.settings.frames?.[p.id]||{},hero=(data.settings.hero||data.photos[0]?.id)===p.id;
 group.userData.trims.forEach((rim,j)=>rim.visible=opts.style===['oval','heart'][j]);
 const focus=hero?clamp(Math.min((s.age-10)*3,(12-s.age)*2),0,1):0;
 if(focus)group.position.lerp(new THREE.Vector3(root.position.x,0,210),focus);
 const fly=1-(1-clamp((s.age-8.45-(hero?1.4:i*1.32/data.photos.length))/.9,0,1))**2;
 group.position.y+=180*(1-fly)**2;group.position.x+=Math.cos(i*5)*250*(1-fly)**2;
 const ratio=group.userData.ratio||.8,size=(data.photos.length>10?44:56)*fly*(1+focus*.95)*(opts.scale||1);
 const cw=size*Math.min(ratio,1),ch=size/Math.max(1,ratio);
 group.scale.set(cw/42,ch/51,1);group.visible=false;
 group.userData.frame.material.color.copy(jewel.U.gold.value);
 world.copy(group.position).project(camera);const k=h/(.708*(camera.position.z-group.position.z));
 if(fly&&world.z<1&&(group.position.z>(data.photos.length<=5?-40:-12)||spread>.5||data.photos.length===1))
 facing.push({id:p.id,x:(world.x*.5+.5)*w,y:(.5-world.y*.5)*h,w:cw*k+8,h:ch*k+9,z:group.position.z});
 });
 for(const hit of facing.sort((a,b)=>b.z-a.z)){
 if(hits.length>=(phone?7:10)||hits.some(o=>Math.abs(o.x-hit.x)<(o.w+hit.w)/2&&Math.abs(o.y-hit.y)<(o.h+hit.h)/2))continue;
 cards.get(hit.id).visible=true;hits.push(hit)
 }
 for(const o of wishObjects){if(!o.visible)continue;world.copy(o.position).applyMatrix4(root.matrixWorld).project(camera);if(world.z<1)hits.push({wishId:o.userData.wishId,x:(world.x*.5+.5)*w,y:(-.5*world.y+.5)*h,w:24,h:24})}
 const burstNow=s.age>=12&&data.settings.motion&&clock>=nextShow&&s.wave<0&&!names.shade()&&!s.capture&&!s.blocked;if(burstNow){fireworks();nextShow=clock+13+random()*12}
 for(const b of shells){
  const age=(performance.now()-b.userData.start)/1000;
  b.visible=!s.capture&&age<3.55;b.material.uniforms.dim.value=1-names.shade()*.6;b.material.uniforms.age.value=age;
 }
 if(s.age<1){nextShow=0;names.reset();for(const b of shells)b.visible=false}
 names.update({...s,light:s.capture?0:s.light,burstNow},camera);
 const marker=(p,kind)=>{world.copy(p).project(camera);hits.push({kind,x:(world.x*.5+.5)*w,y:(.5-world.y*.5)*h,w:44,h:44})};
 if(star.visible)marker(star.getWorldPosition(point),'star');
 if(data.settings.letterOn&&spread<.18&&s.age>10){
  point.set(-102,-54,-44).applyMatrix4(root.matrixWorld);
  if(point.z>18){
   for(let trial=0;trial<6;trial++){
    marker(point,'letter');const box=hits[hits.length-1];
    if(!hits.some(h=>h.id&&Math.abs(box.x-h.x)<h.w/2+20&&Math.abs(box.y-h.y)<h.h/2+17))break;
    hits.pop();point.y+=trial%2?-(trial+1)*36:(trial+1)*36;
   }
  }
 }
 jewel.flies.forEach((o,i)=>{if(o.visible&&o.position.z>0)marker(o.position,'fly'+i)});

 bloom.strength=.48+spread*.32+energy*.14;composer.render();return hits}
// Reuse five particle clouds. Each ray has a bright head and a short fading tail.
const shells=[],rays=240,steps=10;
let serial=0,nextShow=0;
function shell(){
 const g=new THREE.BufferGeometry();
 for(const name of ['position','color'])g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(rays*steps*3),3));
 const cloud=new THREE.Points(g,new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending,
  uniforms:{dim:{value:1},age:{value:0},pixel:{value:renderer.getPixelRatio()}},
  vertexShader:`uniform float age,pixel,dim;varying vec3 tint;
  void main(){
    float id=floor(float(gl_VertexID)/10.);
    float jitter=fract(sin(id*12.984)*43758.545);
    float tail=mod(float(gl_VertexID),10.)/10.;
    float t=age-.72;
    vec3 p;
    float size;
    if(t<0.){
      float u=clamp(age/.72-id*.008,0.,1.);
      p=vec3(32.*(1.-u)+sin(u*9.)*2.,-410.*(1.-u)*(1.-.44*u),-80.*(1.-u));
      tint=vec3(2.8,1.6,.6)*exp(-id*.17)*step(.001,u)*(1.-step(.01,tail));
      size=id<1.?8.:3.;
    }else{
      float life=1.35+jitter*1.4;
      float dt=max(0.,t-tail*(.11+t*.15));
      p=position*(1.-exp(-2.55*dt))*(.95+.1*jitter);
      p.y-=dt*dt*(15.+jitter*11.);
      float glow=(1.-smoothstep(life*.35,life,t))*(1.-tail);
      tint=mix(vec3(2.4,1.9,1.2),color,smoothstep(0.,.32,t))*glow;
      tint*=smoothstep(.0,.12,dt)*(.76+.24*sin(t*19.+id));
      size=(4.4-2.8*tail)*(.72+.55*jitter);
    }
    tint*=dim;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=pixel*size*clamp(1240./gl_Position.w,.68,1.35);
  }`,
  fragmentShader:`varying vec3 tint;void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(tint,a*a);}`
 }));
 cloud.frustumCulled=false;cloud.renderOrder=-3;scene.add(cloud);return cloud;
}
function fireworks(manual=false){
 const n=serial++,kind=n%10,index=n%5,b=shells[index]??(shells[index]=shell());
 const mobile=innerWidth<700,r=(manual?200:mobile?90:122)*(.87+random()*.24),side=n%2?1:-1;
 b.position.set(root.position.x+side*(mobile?95:225+random()*90),115+random()*115,-380);
 b.userData.start=performance.now();
 playFire(side,!!lastState?.data.fireName?.trim()&&(names.due()||manual));
 const {position,color}=b.geometry.attributes,hue=random(),c=new THREE.Color();
 for(let i=0;i<rays;i++){
  const a=i/rays*Math.PI*2,s=Math.sin(a),v=Math.cos(a);
  let z=(random()-.5)*.14,x=v,y=s,h=hue+(i%2)*.1;
  if(kind===0){z=random()*2-1;const k=Math.sqrt(1-z*z)*(.78+random()*.24);x*=k;y*=k;h+=k*.32} // chrysanthemum
  if(kind===1){const k=i%2?.58:1;x*=k;y*=k;z+=x*.46;h+=k*.44} // double ring
  if(kind===2){x=s**3;y=(13*v-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;h=.92+random()*.1}
  if(kind===3){const k=.57+.42*Math.cos(5*a);x*=k;y*=k;h=i/rays}
  if(kind===4){z=random()*1.3-.65;x*=.5+random()*.6;y=s*.65+random()*.45;h=.09+random()*.05}
  if(kind===5){x=s**3*(i%2?.8:1);y=(13*v-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16*(i%2?.8:1)}
  if(kind===6){const q=Math.round(a*3/Math.PI)*Math.PI/3,k=random();x=k*Math.cos(q);y=k*Math.sin(q)}
  if(kind===7){x=Math.sin(a)*(.65+.38*Math.cos(4*a));y=Math.sin(2*a)*.84}
  if(kind===8){x=v*.96;y=random()*.15-.75*random()}
  if(kind===9){x=random()*1.9-.95;y=x*.55+random()*.24}
  c.copy(jewel.U[kind===4||kind===8?'gold':kind===6?'ice':'rose'].value).lerp(jewel.U[i%3?'gold':'ice'].value,random()*.68).multiplyScalar(2.4);
  for(let j=i*steps;j<(i+1)*steps;j++){position.setXYZ(j,x*r,y*r,z*r);color.setXYZ(j,c.r,c.g,c.b)}
 }
 position.needsUpdate=color.needsUpdate=true;
}
async function poster(data,url){const output=document.createElement('canvas');output.width=1080;output.height=1920;const c=output.getContext('2d');c.fillStyle='#11091b';c.fillRect(0,0,1080,1920);const photo=document.createElement('canvas');photo.width=1080;photo.height=1440;capture(photo);c.drawImage(photo,0,220);c.textAlign='center';c.fillStyle='#d6b777';c.font='20px Arial';c.fillText('A THOUSAND STARS FOR YOU',540,115);c.fillStyle='#f1e4cb';c.font='italic 83px Georgia, serif';wrap(c,data.title||'Merry Christmas.',540,225,900,95,2);const shade=c.createLinearGradient(0,1420,0,1680);shade.addColorStop(0,'#11091b00');shade.addColorStop(1,'#11091b');c.fillStyle=shade;c.fillRect(0,1420,1080,260);c.font='28px "Songti SC", serif';c.fillStyle='#aab9a5';wrap(c,data.wish,540,1520,850,48,3);c.font='italic 27px Georgia, serif';c.fillStyle='#d6b777';c.fillText(data.from||'with love, always.',540,1745);if(url){const qr=await qrImage(url);c.fillStyle='#f1ead8';c.fillRect(467,1783,146,146);c.drawImage(qr,477,1793,126,126)}else{c.font='18px Arial';c.fillStyle='#789582';c.fillText('COLLECT MOMENTS, KEEP THE MAGIC.',540,1840)}return output}
function wrap(c,text,x,y,width,lineHeight,maxLines){const parts=String(text||'').split('\n');let lines=[];for(const part of parts){let line='';for(const ch of part){if(c.measureText(line+ch).width>width&&line){lines.push(line);line=ch}else line+=ch}lines.push(line)}lines.slice(0,maxLines).forEach((line,i)=>c.fillText(line,x,y+i*lineHeight))}
function capture(out){
 const save=lastState,aspect=out.width/out.height,ratio=renderer.getPixelRatio(),blend=pureBlend,z=zoomSmooth;
 const h=Math.min(out.height,Math.floor(2560/Math.max(1,aspect))),w=Math.round(h*aspect);
 try{
  renderer.setPixelRatio(1);composer.setPixelRatio(1);renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=aspect;camera.updateProjectionMatrix();
  pureBlend=1;zoomSmooth=.96;leafMat.uniforms.uPixel.value=Math.min(3.2,h/840);
  update({...save,pure:true,zoom:.96,dt:0,capture:[w,h],spread:0});
  out.getContext('2d').drawImage(renderer.domElement,0,0,out.width,out.height);
 }finally{
  renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);lastSize='';leafMat.uniforms.uPixel.value=ratio;pureBlend=blend;zoomSmooth=z;update(save)
 }
}
async function renderFilm(consume){
 const saved=lastState,ratio=renderer.getPixelRatio(),blend=pureBlend,z=zoomSmooth;
 try{
  renderer.setPixelRatio(1);composer.setPixelRatio(1);renderer.setSize(3840,2160,false);composer.setSize(3840,2160);
  camera.aspect=16/9;camera.updateProjectionMatrix();pureBlend=1;zoomSmooth=1;leafMat.uniforms.uPixel.value=2.6;
  for(let i=0;i<360;i++){
   const t=i/30;
   update({...saved,clock:saved.clock+t,age:15+t,angle:saved.angle+i*Math.PI/180,dt:1/30,energy:0,light:1,wave:t%6<2?t%6/2:-1,spread:0,pure:true,zoom:1,capture:[3840,2160]});
   await consume(renderer.domElement,i)
  }
 }finally{
  renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);lastSize='';leafMat.uniforms.uPixel.value=ratio;pureBlend=blend;zoomSmooth=z;update(saved)
 }
}
return{update,capture,renderFilm,fly(i,t){jewel.flies[i].userData.fly=t},get hits(){return hits},fireworks(){fireworks(true);names.launch()},poster,get canvas(){return renderer.domElement},setShape(next){if(shape===next)return;shape=next;leafMat.uniforms.disk.value=shape==="galaxy"?1:0;for(let i=0;i<count;i++)scatters.set(targetPoint(i,shape),i*3);geo.attributes.aScatter.needsUpdate=true},dispose(){names.dispose();festive.dispose();floor?.getRenderTarget().dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});bloom.dispose();renderer.dispose();composer.dispose();renderer.domElement.remove()}}
}
function qrSVG(url){const qr=qrcode(0,'M');qr.addData(url);qr.make();return qr.createSvgTag({cellSize:4,margin:2,scalable:true})}
function qrImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qrSVG(url))})}
window.StarlitScene={create};window.StarlitTools={qrSVG,qrImage,drawFestive,get names(){return fallbackNames??=nameShow()}};
let fallbackNames;

import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
window.encodeWinter=async(engine,src,progress)=>{
 const config={codec:'avc1.640033',width:3840,height:2160,bitrate:30000000,framerate:30,latencyMode:'quality'};
 const sound={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:160000};
 if(!window.VideoEncoder||!window.AudioEncoder||!(await VideoEncoder.isConfigSupported(config)).supported||!(await AudioEncoder.isConfigSupported(sound)).supported)
  throw Error('设备不支持 4K H.264 或 AAC 编码，请换用桌面 Chrome 或使用普通录制。');
 const target=new ArrayBufferTarget();
 const mux=new Muxer({target,video:{codec:'avc',width:3840,height:2160,frameRate:30},audio:{codec:'aac',numberOfChannels:2,sampleRate:48000},fastStart:'in-memory',firstTimestampBehavior:'offset'});
 let failure;
 const error=e=>{failure=e};
 const video=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error});
 const audio=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error});
 const pause=()=>new Promise(resolve=>setTimeout(resolve,8));
 try{
  const ctx=new OfflineAudioContext(2,576000,48000);
  const song=await ctx.decodeAudioData(await (await fetch(src)).arrayBuffer());
  audio.configure(sound);
  for(let i=0;i<576000;i+=1024){
   const n=Math.min(1024,576000-i),pcm=new Float32Array(n*2);
   for(let ch=0;ch<2;ch++){
    const samples=song.getChannelData(ch%song.numberOfChannels);
    for(let j=0;j<n;j++)pcm[ch*n+j]=samples[(i+j)%samples.length]*Math.min(1,(576000-i-j)/48000);
   }
   const block=new AudioData({format:'f32-planar',sampleRate:48000,numberOfChannels:2,numberOfFrames:n,timestamp:Math.round(i*1e6/48000),data:pcm});
   audio.encode(block);block.close();
   while(audio.encodeQueueSize>40&&!failure)await pause();
   if(failure)throw failure
  }
  await audio.flush();video.configure(config);
  await engine.renderFilm(async(canvas,i)=>{
   progress(i+1);
   const ts=n=>Math.round(n*1e6/30);
   const frame=new VideoFrame(canvas,{timestamp:ts(i),duration:ts(i+1)-ts(i)});
   try{video.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
   while(video.encodeQueueSize>3&&!failure)await pause();
   if(i%3===0)await pause();
   if(failure)throw failure
  });
  await video.flush();if(failure)throw failure;mux.finalize();
  return new Blob([target.buffer],{type:'video/mp4'})
 }finally{for(const enc of [video,audio])if(enc.state!=='closed')enc.close()}
};
