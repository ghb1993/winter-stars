import {CanvasTexture,LinearFilter,Sprite,SpriteMaterial,SRGBColorSpace,BufferGeometry,BufferAttribute,Points,ShaderMaterial,AdditiveBlending} from 'three';

export function nameShow(scene){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d');
 let start=-Infinity,next=0,last=-1,sprite,heart,veil,shade=0;
 // Scatter sparks through a heart-shaped volume, with a brighter outer rim.
 const count=1500,xyz=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const a=i/count*Math.PI*2,k=(i%2?.91:1)+(Math.random()-.5)*(i%5?.022:.18);
  xyz.set([Math.sin(a)**3*k,((13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16+.16)*k,(Math.random()-.5)*.31],i*3);
 }
 if(scene){
  veil=new Sprite(new SpriteMaterial({color:0x020108,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));
  veil.renderOrder=9;veil.visible=false;scene.add(veil);
  const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.generateMipmaps=false;map.minFilter=LinearFilter;
  sprite=new Sprite(new SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));
  sprite.renderOrder=10;sprite.visible=false;scene.add(sprite);
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(xyz,3));
  heart=new Points(g,new ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,blending:AdditiveBlending,
   uniforms:{age:{value:0},fade:{value:0},pixel:{value:1}},
   vertexShader:`uniform float age,fade,pixel;varying vec3 tint;
    void main(){
     float id=float(gl_VertexID),k=fract(sin(id*12.8)*41652.);
     float t=max(0.,age-.72);
     vec3 p=position*(1.-exp(-4.*t));
     float fall=max(0.,t-9.1);
     p.y-=fall*fall*(.05+.39*k);
     p.x+=sin(id)*fall*.09;
     float pulse=.62+.38*sin(id+age*(3.+k*4.));
     tint=(mix(vec3(1.4,.3,1.25),vec3(2.,.94,.44),mod(id,2.))+vec3(2.)*pow(.5+.5*sin(id*.00838-age*3.),30.))*pulse*fade*smoothstep(.0,.27,t);
     if(age<.72){
      float u=clamp(age/.72-id*.005,0.,1.);
      p=vec3(.08*sin(5.*u)*(1.-u),-1.55*(1.-u)*(1.-.5*u),0.);
      tint=vec3(2.4,1.35,.55)*exp(-id*.1)*step(.01,u);
     }
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     gl_PointSize=pixel*(2.6+4.*k+2.*pulse);
    }`,
   fragmentShader:`varying vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,pow(max(0.,1.-r),2.));}`
  }));
  heart.renderOrder=11;heart.visible=false;scene.add(heart);
 }
 function launch(){start=performance.now();next=Infinity;last=-1}
 function update({data,light,clock,pure},camera,ctx,w=innerWidth,h=innerHeight){
  const now=performance.now(),name=(data.fireName||'').trim()||'Merry Christmas',motion=data.settings.motion;
  shade=0;if(sprite)veil.visible=sprite.visible=heart.visible=false;
  if(light<.95){next=0;start=-Infinity;return}
  if(!next)return;
  const t=(now-start)/1000;
  if(t>12.0)return;
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  shade=.31*smooth(t/2.1)*smooth((12.0-t)/2.2);
  if(veil){
   veil.scale.setScalar(camera.position.z*2*Math.max(1,camera.aspect));
   veil.visible=true;veil.material.opacity=shade;
  }else{
   ctx.save();ctx.globalAlpha=shade;ctx.fillStyle='#020108';ctx.fillRect(0,0,w,h);ctx.restore();
  }

  const fade=Math.max(0,Math.min(1,(t-.72)*3,11.5-t)),fly=motion?Math.max(0,1-(t-1.18)/1.1)**3:0;
  if(last<0||(now-last>50&&(t<2.6||!scene||now-last>145))){
   last=now;c.clearRect(0,0,1024,1024);
   const haze=c.createRadialGradient(512,500,0,512,500,510);
   haze.addColorStop(0,'#130915dc');haze.addColorStop(.55,'#1b081890');haze.addColorStop(.82,'#71173655');haze.addColorStop(1,'#40132500');
   c.fillStyle=haze;c.fillRect(0,0,1024,1024);
   if(!scene){
    c.fillStyle='#ff8797';const k=motion?440*(1-Math.exp(-4*Math.max(0,t-.72))):440;
    for(let i=0;i<xyz.length;i+=3)c.fillRect(512+xyz[i]*k,512-xyz[i+1]*k,5,5);
   }
   if(t>1.18){
    c.save();c.globalAlpha=1-fly;c.textAlign='center';c.textBaseline='middle';
    c.font='100px Georgia, "Songti SC",serif';
    c.font=(/^[a-z .]+$/i.test(name)?'italic ':'')+Math.min(108,61500/Math.max(1,c.measureText(name).width))+'px Georgia, "Songti SC",serif';
    const gold=c.createLinearGradient(0,406,0,516);gold.addColorStop(0,'#fffdf9');gold.addColorStop(1,'#ffd49b');
    c.fillStyle=gold;c.shadowBlur=19;c.shadowColor='#fcac88';c.fillText(name,512,449,623);
    c.strokeStyle=gold;c.lineWidth=3;c.beginPath();c.moveTo(339,516);c.quadraticCurveTo(500,495,339+350*Math.min(1,(t-1.18)/1.25),516);c.stroke();c.restore();
    c.textAlign='center';c.textBaseline='middle';
    c.globalAlpha=Math.min(1,Math.max(0,(t-1.93)*2));
    c.save();c.fillStyle='#fff2d8';c.font='48px "Songti SC", serif';
    c.shadowBlur=10;c.shadowColor='#ff9974';
    const wish=(data.fireWish||'').trim()||'愿你所有的期待，都能在未来的某一天，以最美好的方式实现。';
    const chars=Array.from(wish);
    if(wish.includes("\n")||c.measureText(wish).width>584){
     const mid=chars.includes('\n')?chars.indexOf('\n'):Math.ceil(chars.length/2);
     c.fillText(chars.slice(0,mid).join(''),512,566,570);
     c.fillText(chars.slice(mid).join('').trim(),512,625,480);
    }else c.fillText(wish,512,571,584);
    c.restore();c.globalAlpha=1;
   }
   if(sprite)sprite.material.map.needsUpdate=true;
  }
  const width=Math.min(w*(w<700?1:.68),h*.81,770);
  const x=w*(w<700||pure?.5:.62),y=h*(w<700&&!pure?.545:.47);
  if(sprite){
   const scale=2*camera.position.z*Math.tan(camera.fov*Math.PI/360)/h;
   sprite.position.set((x-w/2)*scale,(h/2-y)*scale,0);
   sprite.scale.set(width*scale,width*scale,1);
   sprite.material.opacity=fade;sprite.visible=true;
   heart.position.copy(sprite.position);heart.scale.setScalar(width*scale*.43*(1+(motion?.047:0)*(Math.exp(-(((t-2.1)*6)**2))+Math.exp(-(((t-2.76)*6)**2)))));
   heart.rotation.y=motion?Math.sin(t*1.25)*.19:0;
   const u=heart.material.uniforms;u.age.value=motion?t:3;u.fade.value=fade;
   u.pixel.value=Math.min(devicePixelRatio,1.6)*Math.min(1,width/500);heart.visible=true;
  }else{
   ctx.save();ctx.globalAlpha=fade;ctx.drawImage(canvas,x-width/2,y-width/2,width,width);ctx.restore();
  }
 }
 return {launch,update,reset(){start=-Infinity;next=0;shade=0},due:()=>false,shade:()=>shade,dispose(){veil?.material.dispose();veil?.removeFromParent();sprite?.material.map.dispose();sprite?.material.dispose();sprite?.removeFromParent();heart?.geometry.dispose();heart?.material.dispose();heart?.removeFromParent()}};
}
