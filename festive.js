import {CanvasTexture,SRGBColorSpace,Sprite,SpriteMaterial} from 'three';
// Two tiny inline SVG pictures, reused as GPU sprites and Canvas fallbacks.
// No models, external pictures, extra libraries or per-frame texture uploads.
const deer=`<g id="deer"><g fill="none" stroke="#e7cd91" stroke-width="4" stroke-linecap="round"><path d="M76 44 68 23 71 9M69 25 56 19 53 10M68 29 82 18 85 7M84 42 93 23 92 12M93 26 105 18 108 9"/></g><path d="M18 105 11 129 3 133M35 106 40 129 50 134M51 104 65 124 75 125M63 100 80 113 92 110" fill="none" stroke="#a77a45" stroke-width="7" stroke-linecap="round"/><ellipse cx="40" cy="91" rx="32" ry="19" fill="#b68c54"/><path d="M60 90 65 56 79 51 87 76 70 99" fill="#c49b60"/><ellipse cx="84" cy="48" rx="19" ry="12" fill="#c49b60"/><path d="m69 40-9-15 18 8m5 7 8-16 4 18" fill="#ba8a50"/><ellipse cx="98" cy="51" rx="9" ry="7" fill="#d9b77d"/><circle cx="103" cy="48" r="4" fill="#3d2a21"/><circle cx="85" cy="44" r="2.5" fill="#1e251b"/><path d="m67 69 16 6-3 8-17-6Z" fill="#be373c"/><path d="m69 79-10 17 8 4 11-19Z" fill="#b52e38"/><path d="m10 83-9-9" stroke="#d9b77d" stroke-width="5" stroke-linecap="round"/><circle cx="73" cy="78" r="3" fill="#f4d990"/></g>`;
const posed=transform=>deer.replace('id="deer"','transform="'+transform+'"');
export const SLEIGH_SVG=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="180" viewBox="0 0 720 180"><g fill="#e7cc87"><path d="m10 80 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><circle cx="20" cy="125" r="2"/><path d="m232 40 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/><circle cx="218" cy="77" r="2"/><circle cx="248" cy="101" r="2"/></g><path d="M175 119C270 147 411 129 640 94" fill="none" stroke="#dec585" stroke-width="2" opacity=".8"/><ellipse cx="79" cy="106" rx="35" ry="31" fill="#365b3e"/><path d="m57 83 22-17 17 20" fill="#365b3e"/><path d="M84 115V94q0-28 30-28t36 29v29" fill="#c83d3d"/><circle cx="115" cy="63" r="22" fill="#f2d2ad"/><path d="M91 61q-4 36 26 40 24-8 23-34-13 19-25 1-13 9-24-7" fill="#fff4df"/><path d="m89 49 18-39q25 1 38 28l-20-8-12 19" fill="#c83d3d"/><path d="m88 49 46-1" stroke="#fff4df" stroke-width="10" stroke-linecap="round"/><circle cx="143" cy="37" r="8" fill="#fff4df"/><circle cx="118" cy="61" r="2" fill="#4a3027"/><circle cx="129" cy="64" r="4" fill="#e5ad8d"/><path d="m140 95 25 8" stroke="#c83d3d" stroke-width="15" stroke-linecap="round"/><ellipse cx="168" cy="103" rx="9" ry="7" fill="#fff4df"/><path d="M28 114q23 12 133 3 22-1 30-24l15 2q-1 50-34 52H63q-28-2-35-33Z" fill="#ad303a"/><path d="M33 115q43 14 133 4 19-4 26-22" fill="none" stroke="#e7c77c" stroke-width="4"/><path d="m58 148-8 13h128q30-1 37-26M80 147v14m77-14v14" fill="none" stroke="#efcd7e" stroke-width="5" stroke-linecap="round"/><path d="M43 110h29v-22H43Z" fill="#d4b66f"/><path d="M56 88v22" stroke="#fff0bd" stroke-width="4"/>${posed('translate(262 -3) rotate(-5 45 85)')}${posed('translate(403 -18) rotate(-5 45 85)')}${posed('translate(544 -34) rotate(-5 45 85)')}</svg>`;
export const DEER_SVG=`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">${posed('translate(10 28) scale(1.45)')}${posed('translate(470 28) scale(-1.45 1.45)')}<g fill="#e7cc87" opacity=".8"><path d="m171 27 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><path d="m314 45 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></g></svg>`;
const uri=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
// One lap in 14 seconds. Narrow the profile as the team turns.
function orbit(t,mobile){
 const a=t*.45,d=Math.cos(a),x=Math.sin(a)*(mobile?124:204);
 const w=(mobile?105:130)*(.82+.18*d)*(.32+.68*Math.abs(d));
 return {x,y:149-26*d+5*Math.sin(3*a),w,dir:d>=0?1:-1,front:d>=0};
}
function spark(t,i,mobile){
 const k=i/40,p=orbit(t-1.85*k,mobile);
 return {x:p.x-Math.tanh(6*Math.cos((t-1.85*k)*.45))*p.w*.44,y:p.y-p.w*.045+Math.sin(i*47+t*2)*(3+k*12)-15*k*k,
 size:(1-k)*(.7+.3*Math.cos(i*21+t*5))*(i%5?6:15),front:p.front};
}
export function createFestive(scene,camera){
 const make=(svg,w,h)=>{const canvas=document.createElement('canvas');canvas.width=svg===SLEIGH_SVG?720:480;canvas.height=svg===SLEIGH_SVG?180:240;const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;const image=new Image();image.onload=()=>{canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);texture.needsUpdate=true};image.src=uri(svg);const sprite=new Sprite(new SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));sprite.scale.set(w,h,1);sprite.renderOrder=5;scene.add(sprite);return sprite};
 const sleigh=make(SLEIGH_SVG,235,58.75),deerPair=make(DEER_SVG,215,107.5);
 const sparkle=make('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="#ffcd66" d="M50 0L60 39 100 50 60 61 50 100 40 61 0 50 40 39Z"/><circle cx="50" cy="50" r="12" fill="#fff7ce"/></svg>',1,1);
 const trail=[sparkle,...Array.from({length:39},()=>{const s=sparkle.clone();scene.add(s);return s})];
 sleigh.material.depthTest=sparkle.material.depthTest=true;
 sparkle.material.color.setRGB(2.6,2,1);
 return {update({rootX=0,rootY=0,light=1,clock=0,spread=0,mobile=false}){
  // Keep the whole flight behind the opaque photo frames, preserving screen size.
  const scale=1+320/camera.position.z;
  function place(sprite,p,w,h){
   sprite.scale.set(w*scale,h*scale,1);
   sprite.position.set((rootX+p.x)*scale,(rootY+p.y)*scale, -320);
   sprite.renderOrder=p.front?4:-1;
   sprite.visible=light>.08;
  }
  const p=orbit(clock,mobile);
  place(sleigh,p,p.w,p.w/4);
  sleigh.material.map.repeat.x=p.dir;
  sleigh.material.map.offset.x=p.dir<0?1:0;
  sleigh.material.opacity=light*(p.front?1:.76);
  sparkle.material.opacity=light;
  trail.forEach((s,i)=>{const q=spark(clock,i,mobile);place(s,q,q.size,q.size)});
  deerPair.position.set(rootX,rootY-143,110);
  deerPair.material.opacity=light*(1-spread*.75);
  deerPair.visible=false;sleigh.visible&&=clock%32<13;trail.forEach(s=>s.visible&&=clock%32<13);
 },dispose(){for(const s of [sleigh,deerPair,sparkle]){s.material.map.dispose();s.material.dispose()}scene.remove(sleigh,deerPair,...trail)}};
}
let images;
export function drawFestive(ctx,{project,clock=0,light=1,spread=0,mobile=false}){
 if(!images)images=[SLEIGH_SVG,DEER_SVG].map(svg=>{const image=new Image();image.src=uri(svg);return image});
 const o=project(0,0,0),p=orbit(clock,mobile);
 ctx.save();ctx.translate(o.x,o.y);ctx.scale(o.s,o.s);ctx.globalAlpha=light;
 ctx.fillStyle='#ffdc86';
 for(let i=0;i<40;i++){const q=spark(clock,i,mobile);ctx.fillRect(q.x-q.size/4,-q.y-q.size/4,q.size/2,q.size/2)}
 ctx.globalAlpha=light*(1-spread*.75);
 if(images[1].naturalWidth)ctx.drawImage(images[1],-107,90,214,107);
 ctx.globalAlpha=light*(p.front?1:.7);ctx.translate(p.x,-p.y);ctx.scale(p.dir,1);
 if(images[0].naturalWidth)ctx.drawImage(images[0],-p.w/2,-p.w/8,p.w,p.w/4);
 ctx.restore();
}
