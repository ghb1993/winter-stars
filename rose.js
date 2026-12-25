import * as T from 'three';
const palettes=[
 ['100821','ff89b7','ffce96','bc9cff'],['05132a','49f7cd','c0faff','9187ff'],
 ['12203b','cfebff','fffaff','e9c2ff'],['211019','efac5f','fff1b4','ef9168'],
 ['250e27','ff9fb3','ffdfc6','ffc5e8'],['021b15','4cb792','ffce78','b6ffe7']
];
const tau=Math.PI*2,{sin,cos,pow}=Math;
export function radius(u,a){return 150*pow(u,.82)*(1+.145*sin(62.83*u-1+.24*sin(9*a))+.034*sin(113*u)+.046*sin(7*a+9*u)+.023*cos(13*a))}
export function rose(scene,root,camera,star,random){
 const U={time:{value:0},grow:{value:0},magic:{value:0},wave:{value:-1},music:{value:0},night:{value:new T.Color()},rose:{value:new T.Color()},gold:{value:new T.Color()},ice:{value:new T.Color()},aspect:{value:1},touch:{value:new T.Vector2(-2,-2)},heart:{value:0},skyLight:{value:0}};
 const keys=['night','rose','gold','ice'],colors=palettes.map(p=>p.map(v=>new T.Color('#'+v)));
 const common='uniform float time,grow,magic,wave,music,aspect,heart,skyLight;uniform vec3 night,rose,gold,ice;uniform vec2 touch;';
 function shader(v,f){return new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:common+v,fragmentShader:common+f})}
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),shader('varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,.9999,1.);}',`
 varying vec2 q;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 vec2 p=q+.005*touch;
 vec2 d=p-vec2(.55,.49);
 vec3 c=night*(1.6-length(d))+ice*.029*exp(-8.*dot(d,d));
 float a=p.x*5.+.14*time;
 float n=.7*p.y+.13*sin(a)+.045*cos(1.8*a+7.*p.y);
 float band=p.y-.32-.44*p.x+.04*sin(5.*p.x);
 c+=mix(ice,rose,p.x)*exp(-36.*band*band)*(.019+.025*hash(floor(p*580.)))*(.8+.2*sin(.157*time));
 c+=rose*.033*exp(-47.*pow(abs(n-.41),2.));
 for(int i=0;i<2;i++){
 float k=float(i),y=.72+.1*sin(a+1.7*k)+.05*cos(1.67*a+2.*k+sin(6.*p.y+time*.12));
 float l=p.y-y;
 c+=mix(ice,rose,k)*skyLight*(.022+.013*sin(a*4.+p.y*4.))*exp(-abs(l)*(l>0.?9.:39.));
 }
 vec2 grid=p*vec2(aspect,1.)*65.;
 vec2 cell=floor(grid);float r=hash(cell);
 float dist=length(fract(grid)-vec2(.15+.7*r,.15+.7*hash(cell.yx)));
 c+=mix(ice,gold,r)*pow(r,5.)*(.36+.21*sin(time*r+cell.x))*exp(-dist*42.);
 c+=rose*.012*exp(-dist*8.)*step(.96,r);
 float m=wave>=0.?wave:fract(time/17.)*17.;
 vec2 v=(q-vec2(.9-.65*m,.94-.33*m))*vec2(aspect,1.);
 float h=abs(v.y-v.x*.508/aspect);
 c+=gold*exp(-h*550.)*exp(-abs(v.x)*18.)*step(-.005,v.x)*smoothstep(0.,.16,m);
 gl_FragColor=vec4(c*(1.+magic*.45),1.);
 }`));
 sky.material.transparent=false;sky.material.blending=T.NoBlending;sky.material.depthTest=false;sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
 const mesh=(parent,geo,material,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m};
 // Three continuous strips with per-vertex distance along the helix.
 for(let j=0;j<3;j++){
  const v=[],uv=[],ix=[];
  for(let i=0;i<=660;i++){
   const t=i/660,u=1-t,a=t*tau*4.86+j*2.1,r=(152*pow(u,.83)+5)*(1+.022*sin(45*t));
   for(const side of [-1,1]){
    const width=[2.5,1,.66][j]*(.47+.53*u)*(.88+.19*sin(a*2));
    v.push(r*cos(a),t*389-169+side*width,r*sin(a));uv.push(t,(side+1)/2)
   }
   const b=i*2;if(i)ix.push(b-2,b-1,b,b,b-1,b+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  const strip=mesh(root,g,shader(`varying vec2 q;varying float depth;void main(){q=uv;vec3 p=position;
   float f=(1.-smoothstep(0.,.17,grow-uv.x))*(1.-smoothstep(.76,1.,grow));
   p=mix(p,vec3(-90.*sin(f*3.14),-100.+240.*sin(f*2.8),60.*f),f*.65);
   vec4 w=modelMatrix*vec4(p,1.);
   if(heart>.0&&${j}==0){
    float a=6.283185*q.x;float sn=sin(a);
    vec3 target=vec3(sn*sn*sn,(13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a))/16.+.16,.06*sin(a*4.+time));
    target*=min(190.,aspect*285.)+(q.y-.5)*3.;
    w.xyz=mix(w.xyz,modelMatrix[3].xyz+target,heart);
   }
   depth=smoothstep(-20.,25.,w.z);gl_Position=projectionMatrix*viewMatrix*w;}`,
   `varying vec2 q;varying float depth;void main(){
    float v=abs(q.y-.5)*2.,t=q.x;float glint=pow(.5+.5*sin(t*42.-time*2.),12.);
    float shine=exp(-abs(1.-t-wave)*45.);
    vec3 c=${['mix(rose,gold,q.y)','mix(gold,vec3(1.),.85)','ice'][j]};
    float bead=${j===1?'pow(.5+.5*sin(t*2900.),3.)':j===2?'.3+glint':'.6+glint*.45'};
    gl_FragColor=vec4(c*(1.+glint+shine*3.+music*.32),(1.-v*.7)*bead*(.095+.86*depth)*(1.-magic)*smoothstep(t-.025,t+.01,grow));}`));
  strip.frustumCulled=false;
 }
 const verts=[];
 for(let i=0;i<390;i++){const a=i*2.4,u=.06+.93*Math.sqrt(random()),r=radius(u,a)+2;verts.push(r*cos(a),221-u*394,r*sin(a))}
 for(let i=0;i<30;i++)verts.push(14*cos(i),237+15*sin(i),8*sin(i));
 verts.push(0,237,0);
 const bulbs=new T.BufferGeometry();bulbs.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 const lights=new T.Points(bulbs,shader(`
 varying vec3 tint;varying float shine;
 void main(){float i=float(gl_VertexID),u=(221.-position.y)/394.;vec3 p=position;bool top=i>419.;
 if(i>=390.&&!top){
   float a=i*2.399+time*.6;
   p=vec3(cos(a)*20.,237.+sin(a)*20.,5.);
   if(wave< -1.5)p.xy+=vec2(cos(a),sin(a))*abs(1.6+wave)*105.;
   if(wave>=0.)p.xy+=vec2(cos(a),sin(a))*wave*148.;
 }
 vec4 w=modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*w;
 float focus=exp(-10.*length(touch-gl_Position.xy/gl_Position.w));
 float flash=pow(max(0.,sin(i*42.+time*(.45+.25*fract(i*.618)))),60.);
 shine=top?1.:flash;float b=.8+.2*sin(i*31.+time*(.7+fract(i*.34)));
 float waveLight=exp(-abs(u-wave)*24.);
 tint=mix(mix(rose,ice,step(.7,fract(i*.41))),gold,step(.5,fract(i*.72)));
 tint*=smoothstep(1.-u-.04,1.-u+.01,grow)*(1.-magic)*(.12+.88*smoothstep(-30.,24.,w.z))*(b+flash+waveLight*3.+focus);
 if(i>=390.)tint=gold*smoothstep(.94,1.,grow)*(top?.93:.55);
 gl_PointSize=top?134.:i>=390.?4.:(12.+28.*flash+10.*focus+waveLight*12.)*clamp(920./gl_Position.w,.65,1.3);
 }`,`varying vec3 tint;varying float shine;void main(){
 vec2 d=abs(gl_PointCoord-.5)*2.;float r=length(d);
 float ray=exp(-min(d.x,d.y)*90.)+.28*exp(-abs(d.x-d.y)*70.);
 float a=exp(-r*7.)+.94*exp(-r*23.)+shine*ray*pow(max(0.,1.-r),2.);
 gl_FragColor=vec4(tint*2.6,a);}`));root.add(lights);
 // A faceted music box, antlers and folded wings.
 const base=new T.Group();root.add(base);
 const metal=new T.MeshStandardMaterial({metalness:.66,roughness:.21}),glass=new T.MeshStandardMaterial({transparent:true,opacity:.37,roughness:.13,metalness:.3,emissiveIntensity:.18});
 mesh(base,new T.CylinderGeometry(165,153,25,36),glass,0,-198);
 for(const y of [-185,-188,-208,-211])mesh(base,new T.TorusGeometry(y>-200?165:155,2.1,6,96),metal,0,y).rotation.x=Math.PI/2;
 const deer=new T.Group();base.add(deer);deer.position.set(-102,-186,73);
 const crystal=new T.IcosahedronGeometry(1,1);
 function oval(x,y,z,a,b,c,rot=0){const part=mesh(deer,crystal,glass,x,y,z);part.scale.set(a,b,c);part.rotation.z=rot}
 oval(0,25,0,17,9,7);oval(14,35,0,5,13,5,-.44);oval(21,46,0,8,5,5,-.28);
 for(const side of [-1,1]){
  for(const x of [-10,10])oval(x+side*2,12,side*4,1.5,13,1.6,x*.012);
  oval(16,52,side*3,2,5,1,.7);
  const lines=[];for(const [x,y,dx,dy] of [[19,48,13,62],[13,62,14,68],[16,56,21,62],[14,60,7,65],[11,63,10,69]])lines.push(x,y,side*(y-43)*.44,dx,dy,side*(dy-43)*.44);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lines,3));deer.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0xffcf94})));
 }
 const calf=deer.clone();calf.position.set(114,-185,64);calf.scale.set(-.79,.79,.79);base.add(calf);
 mesh(base,new T.CylinderGeometry(154,143,8,48),new T.MeshStandardMaterial({color:0x24152f,metalness:.7}),0,-215);
 mesh(base,new T.CylinderGeometry(162,164,2,48),new T.MeshStandardMaterial({color:0xffe8fa,transparent:true,opacity:.26}),0,-185);
 const gems=[],dust=[];
 for(let i=0;i<36;i++){
  const a=i*tau/36;
  for(const [offset,y,r] of [[0,-188,165],[1,-207,157],[0,-207,157],[1,-188,165]])gems.push(r*sin(a+offset*tau/36),y,r*cos(a+offset*tau/36));
  dust.push(161*sin(a),-197+6*cos(i*5),161*cos(a))
 }
 const geoFor=points=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3));
 base.add(new T.LineSegments(geoFor(gems),new T.LineBasicMaterial({color:0xffd5b2,transparent:true,opacity:.63})));
 const sparks=new T.Points(geoFor(dust),new T.PointsMaterial({color:0xffedd4,size:4}));base.add(sparks);
 const label=document.createElement('canvas');label.width=768;label.height=160;
 const ink=label.getContext('2d'),map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
 const plaque=mesh(base,new T.PlaneGeometry(114,24),new T.MeshBasicMaterial({map,transparent:true}),0,-197,168);
 let prev;
 const trails=new T.BufferGeometry();
 const path=new Float32Array(3*20*3);
 trails.setAttribute('position',new T.BufferAttribute(path,3));
 const tails=new T.Points(trails,new T.PointsMaterial({size:3,color:0xffd6c8,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false}));
 tails.frustumCulled=false;scene.add(tails);
 const flies=[];
 for(let i=0;i<3;i++){
  const group=new T.Group();scene.add(group);flies.push(group);
  for(const side of [-1,1]){
   const wing=new T.Shape();wing.moveTo(0,0);wing.bezierCurveTo(11,21,17,7,6,1);wing.bezierCurveTo(14,-5,5,-13,0,0);
   const o=mesh(group,new T.ShapeGeometry(wing),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.scale.x=side;
  }
 }
 let first=true;
 return {U,flies,update(s){
  const {clock:t,light,spread,energy,wave,age,data}=s;
  const palette=colors[data.settings.theme]||colors[0];
  keys.forEach((k,i)=>U[k].value.lerp(palette[i],first?1:1-Math.exp(-s.dt*2.25)));first=false;
  U.heart.value=s.heart/.31;U.time.value=t;U.magic.value=spread;U.grow.value=light;U.aspect.value=camera.aspect;U.music.value=energy;U.wave.value=wave;U.skyLight.value=age<0?.55:Math.min(1,Math.max(0,age-10));
  U.touch.value.set(...(s.pointer||[0,0]));
  base.rotation.y=-s.angle;sparks.rotation.y=t*.15;
  plaque.visible=data.settings.plate!==false;
  if(prev!==data.fireName){
   prev=data.fireName;ink.fillStyle='#462339';ink.fillRect(0,0,768,160);ink.strokeStyle=ink.fillStyle='#ffdaae';ink.lineWidth=6;ink.strokeRect(5,5,758,150);ink.textAlign='center';ink.font='italic 73px Georgia';ink.fillText('For '+(prev||'You'),384,82,712);ink.font='34px Georgia';ink.fillText('C H R I S T M A S   ·   2 0 2 6',384,134);map.needsUpdate=true
  }
  base.visible=light>.1&&spread<.5;metal.color.copy(U.gold.value);glass.color.copy(U.ice.value);glass.emissive.copy(U.rose.value);
  flies.forEach((o,i)=>{
   const a=t*.34+i*2.094+.35*sin(t*.8+i),f=Math.max(0,1-(t-(o.userData.fly??-100))/3);
   o.visible=!!data.settings.butterflies&&age>10&&spread<.3;
   o.position.set(root.position.x+(125+46*sin(t*.44+i))*cos(a),root.position.y+76+116*sin(a*1.46+i)+f*480,159*sin(a));
   tails.visible=o.visible;
   for(let k=0;k<20;k++){
    const j=(i*20+k)*3,b=a-k*.013;
    path[j]=root.position.x+(125+46*sin(t*.44+i))*cos(b)+sin(k*43)*2;
    path[j+1]=root.position.y+76+116*sin(b*1.46+i)+f*480+cos(k*3)*2;path[j+2]=159*sin(b);
   }
   trails.attributes.position.needsUpdate=true;
   o.rotation.z=.4*sin(t*1.8+i);o.scale.setScalar(.73);
   o.children.forEach((wing,j)=>{wing.rotation.y=(j?1:-1)*(.72+.61*sin(t*12+i));wing.material.color.copy(i===0?U.rose.value:i===1?U.ice.value:U.gold.value).multiplyScalar(1.7);wing.material.opacity=.68});
  });
 }};
}
