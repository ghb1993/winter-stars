// Cloud gifts, shared ornaments, immersive browsing and camera-worker integration.
let activeGiftId=null,wishes=Array.isArray(data.localWishes)?data.localWishes:[],sceneZoom=1,shareLink='',tourActive=false,tourTimer=null,tourIndex=0,mediaGraph=null,recorder=null,recordTimer=null,workerDetector=null,workerPending=null,twoHandBase=null,twoHandZoom=1,extraPose='',extraSince=0,lastExtra=-10000;
const hostingOrigin=embedded.siteOrigin||location.origin;
function safeStorageGet(key){try{return localStorage.getItem(key)}catch{return null}}
function safeStorageSet(key,value){try{localStorage.setItem(key,value)}catch{notice('浏览器未能保存管理状态，请保留当前页面。')}}
function editKey(id){return safeStorageGet('starlit-editor:'+id)}function isGiftOwner(){return !!(activeGiftId&&editKey(activeGiftId))}
async function api(path,options={}){const response=await fetch(path,{...options,headers:{'content-type':'application/json',...(options.headers||{})},signal:options.signal||AbortSignal.timeout(45000)});let result;try{result=await response.json()}catch{throw Error('网络暂时不可用，请稍后重试')}if(!response.ok)throw Error(result.error||'操作失败，请重试');return result}
async function loadRemoteGift(){const id=new URLSearchParams(location.search).get('gift');if(!id){wishes=data.localWishes||[];return false}if(!/^[0-9a-f-]{36}$/i.test(id)){broken=true;notice('礼物链接格式不正确');return false}try{$('openingTitle').textContent='正在取回，属于你的星光。';const result=await api('/api/gifts/'+encodeURIComponent(id));activeGiftId=id;shareLink=location.origin+'/?gift='+id;data=normalize({...result.data,siteOrigin:hostingOrigin});wishes=result.wishes||[];$('openingTitle').innerHTML='有一份星光，<br>想亲手交给你。';$('invites').checked=data.invites;return true}catch(error){broken=true;$('openingTitle').textContent='无法加载这份礼物，请检查链接。';notice(error.message,7000);return false}}
function visionURL(path){return (location.protocol==='file:'?hostingOrigin:new URL('.',location.href).href.slice(0,-1))+path}
// Share the music graph so that recordings, pause and hidden tabs stay in sync.
const fireSources=new Set();
let lastFire=-Infinity;
function stopFire(){
 for(const node of fireSources)node.stop();
 fireSources.clear();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFire()});
$('fireSound').addEventListener('change',()=>{if(!$('fireSound').checked)stopFire()});
function prepareFire(graph){
 const bytes=Uint8Array.from(atob('__FIRE_AUDIO__'),ch=>ch.charCodeAt(0));
 graph.context.decodeAudioData(bytes.buffer).then(buffer=>graph.fire=buffer).catch(()=>{});
}
function playFire(side=0,heart=false){
 const g=mediaGraph;
 if(!g?.fire||document.hidden||!data.settings.fireSound||!data.settings.volume)return;
 const ctx=g.context,now=ctx.currentTime;
 if(now-lastFire<.36)return;
 lastFire=now;
 const source=ctx.createBufferSource(),level=ctx.createGain();
 source.buffer=g.fire;
 const rate=heart?.94:.98+Math.random()*.08;
 source.playbackRate.value=rate;
 // Keep the transient at 720 ms even as the tail varies in pitch.
 source.playbackRate.setValueAtTime(heart?.84:.84+Math.random()*.24,now+.735);
 level.gain.value=Math.min(.62,data.settings.volume*(heart?.92:.51));
 if(ctx.createStereoPanner){
  const pan=ctx.createStereoPanner();pan.pan.value=heart?0:side*.33;
  source.connect(pan);pan.connect(level);
 }else source.connect(level);
 level.connect(g.analyser);
 fireSources.add(source);
 source.onended=()=>{fireSources.delete(source);source.disconnect();level.disconnect()};
 source.start(now,Math.max(0,.72*(1-rate)));
}
function setupAudioGraph(){if(mediaGraph)return mediaGraph;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const context=new AC(),source=context.createMediaElementSource(audio),analyser=context.createAnalyser();analyser.fftSize=128;source.connect(analyser);analyser.connect(context.destination);mediaGraph={context,source,analyser,bins:new Uint8Array(analyser.frequencyBinCount),destination:null};context.resume().catch(()=>{});prepareFire(mediaGraph);return mediaGraph}catch{return null}}
function audioEnergy(){if(!mediaGraph||audio.paused)return 0;mediaGraph.analyser.getByteFrequencyData(mediaGraph.bins);let total=0;for(let i=2;i<24;i++)total+=mediaGraph.bins[i];return Math.min(1,total/(22*180))}
async function assetDataURI(src){if(!src||src.startsWith('data:'))return src;if(!/^(https?:|\/)/.test(src))throw Error('资源地址无法读取');const url=new URL(src,location.protocol==='file:'?hostingOrigin:location.origin);if(url.origin!==location.origin&&url.origin!==hostingOrigin)throw Error('仅支持本站的礼物资源');const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('照片或音乐读取失败，请重试');const blob=await r.blob();return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})}
async function materializeData(snapshot){if(!snapshot.settings.letterOn)delete snapshot.settings.ink;if(!snapshot.settings.letterOn)for(const key of ['letterBody','toName','letterFrom','letterDate'])delete snapshot.settings[key];const photos=[];for(const photo of snapshot.photos)photos.push({...photo,src:await assetDataURI(photo.src)});snapshot.photos=photos;if(snapshot.customMusic?.src)snapshot.customMusic.src=await assetDataURI(snapshot.customMusic.src);return snapshot}
function showShare(){stopTour();$('legacyUpdate').hidden=!isGiftOwner();$('shareDialog').showModal();$('publishGift').textContent='生成加密礼物链接';if(shareLink.includes('#open='))renderShare(shareLink);else $('shareResult').hidden=true}
function renderShare(url){shareLink=url;$('shareURL').value=url;$('shareResult').hidden=false;if(window.StarlitTools)$('shareQR').innerHTML=window.StarlitTools.qrSVG(url)}
$('export').onclick=showShare;$('closeShare').onclick=()=>$('shareDialog').close();$('offlineGift').onclick=async()=>{const b=$('offlineGift');b.disabled=true;try{await downloadOffline()}finally{b.disabled=false}};
const updateLegacy=async()=>{if(location.protocol==='file:'){notice('请打开在线版再生成分享链接；离线礼物仍可直接下载。');return}const b=$('publishGift');b.disabled=true;$('publishStatus').textContent='正在保存照片、祝福和配乐，请稍候…';try{const payload=await materializeData(structuredClone(data));delete payload.settings.ink;payload.invites=$('invites').checked;const owner=isGiftOwner(),result=await api(owner?'/api/gifts/'+activeGiftId:'/api/gifts',{method:owner?'PUT':'POST',headers:owner?{'x-edit-token':editKey(activeGiftId)}:{},body:JSON.stringify(payload)});activeGiftId=result.id;data.remoteId=result.id;if(result.wishes)wishes=result.wishes;if(result.editToken)safeStorageSet('starlit-editor:'+result.id,result.editToken);renderShare(result.url);$('publishStatus').textContent='礼物已上线。复制链接，或让朋友扫描二维码。';$('publishGift').textContent='更新这份礼物的链接';scheduleSave();notice('这份星光已经可以分享了。')}catch(error){$('publishStatus').textContent=error.message}finally{b.disabled=false}};
$('legacyUpdate').onclick=()=>{if(isGiftOwner()&&confirm('旧版链接会以明文上传照片和信件，确认更新？'))updateLegacy()};
$('copyShare').onclick=async()=>{try{await navigator.clipboard.writeText($('shareURL').value);notice('礼物链接已复制')}catch{$('shareURL').focus();$('shareURL').select();notice('请复制选中的礼物链接')}};
$('invites').onchange=()=>{data.invites=$('invites').checked;scheduleSave()};$('scatterShape').onchange=()=>{data.settings.scatterShape=$('scatterShape').value;if(!engine){data.settings.scatterShape='galaxy';$('scatterShape').value='galaxy';notice('轻量画面使用星河形态，照片与手势仍可操作。')}engine?.setShape(data.settings.scatterShape);setSpread(1);scheduleSave()};
function galleryView(){if(!data.photos.length){notice('先挂上几张回忆，再打开相册。');openEditor('photos');return}const grid=$('galleryGrid');grid.replaceChildren();for(const p of data.photos){const b=document.createElement('button');b.className='gallery-card';const img=document.createElement('img');img.src=p.src;img.alt=p.title||'圣诞回忆';img.loading='lazy';const title=document.createElement('strong');title.textContent=p.title||'留在星光里的瞬间';const date=document.createElement('time');date.textContent=p.date||'A MOMENT TO KEEP';b.append(img,title,date);b.onclick=()=>{$('galleryDialog').close();openMemory(p.id)};grid.append(b)}$('galleryDialog').showModal()}
$('gallery').onclick=galleryView;$('closeGallery').onclick=()=>$('galleryDialog').close();
function startTour(){if(!data.photos.length){notice('先挂上几张照片，再开始回忆漫游。');openEditor('photos');return}stopTour();closeEditor();setSpread(1);setPure(true);tourActive=true;tourIndex=0;$('stopTour').hidden=false;$('tourBadge').hidden=false;function next(){if(!tourActive)return;openMemory(data.photos[tourIndex%data.photos.length].id);tourIndex++;tourTimer=setTimeout(next,6500)}next()}
function stopTour(close=true){tourActive=false;clearTimeout(tourTimer);$('stopTour').hidden=true;$('tourBadge').hidden=true;if(close&&$('viewer').open)$('viewer').close()}
$('tour').onclick=startTour;$('stopTour').onclick=()=>{stopTour();setPure(false)};
function openWishForm(){$('wishRead').hidden=true;$('wishForm').hidden=false;$('wishTitle').textContent='留下一点温暖';$('wishStatus').textContent=activeGiftId?'祝福将挂在这份共享礼物上。':'先保存在这台设备；生成链接后可邀请朋友共同装饰。';$('wishDialog').showModal()}
function showWish(id){const n=wishes.find(n=>n.id===id);if(!n)return;$('wishReadMessage').textContent=n.message;$('wishReadAuthor').textContent='来自 '+n.author;$('wishTitle').textContent='一份挂在枝头的祝福';$('wishRead').hidden=false;$('wishForm').hidden=true;$('wishDialog').showModal()}
$('wishButton').onclick=openWishForm;$('closeWish').onclick=()=>$('wishDialog').close();$('submitWish').onclick=async()=>{const message=$('wishMessage').value.trim();if(!message){$('wishStatus').textContent='先写下一句祝福吧。';return}const b=$('submitWish');b.disabled=true;const note={author:$('wishAuthor').value.trim()||'一位朋友',message,color:$('wishColor').value,shape:$('wishShape').value};try{if(activeGiftId){const r=await api('/api/gifts/'+activeGiftId+'/wishes',{method:'POST',body:JSON.stringify(note)});wishes.push(r.wish)}else{if(wishes.length>=100)throw Error('树上已经挂满了 100 份祝福');wishes.push({...note,id:uid(),createdAt:new Date().toISOString()});data.localWishes=structuredClone(wishes);scheduleSave()}$('wishMessage').value='';$('wishDialog').close();setSpread(0);engine?.fireworks();notice('你的祝福，已经挂上枝头。')}catch(error){$('wishStatus').textContent=error.message}finally{b.disabled=false}};
const wishRefresh=setInterval(async()=>{if(!activeGiftId||document.hidden||!opened)return;try{const r=await api('/api/gifts/'+activeGiftId+'/wishes');wishes=r.wishes||[]}catch{}},16000);
$('importOld').onclick=()=>$('oldGiftFile').click();$('oldGiftFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>40*1024*1024)throw Error('礼物文件过大，请先减少照片');const doc=new DOMParser().parseFromString(await f.text(),'text/html'),script=doc.getElementById('gift-data');if(!script)throw Error('这不是可导入的星光礼物文件');const old=JSON.parse(script.textContent);
const imported=normalize({...old,id:data.id,siteOrigin:hostingOrigin,remoteId:null});
await flushSave();await storageWrite({...structuredClone(data),id:data.id+'-before-import'});
$('undoImport').hidden=false;data=imported;activeGiftId=null;shareLink='';wishes=data.localWishes||[];syncText();syncSettings();refreshPhotos();if(data.customMusic?.src)audio.src=data.customMusic.src;else audio.src=baseMusic;scheduleSave();openEditor('photos');notice('回忆和祝福已导入，可重新生成在线分享链接。')}catch(error){notice(error.message,6000)}e.target.value=''};
$('undoImport').onclick=async()=>{
 const saved=await storageRead(data.id+'-before-import');if(!saved)return;
 saved.id=data.id;data=normalize(saved);await flushSave();if(!persistFailed)location.reload()
};
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)}
$('poster').onclick=async()=>{const b=$('poster');b.disabled=true;try{if(!engine)throw Error('当前设备暂不支持高分辨率海报，请下载离线礼物');$('publishStatus').textContent='正在制作 9:16 手机海报…';const poster=await engine.poster(data,null);$('posterPreview').src=poster.toDataURL('image/png');$('posterPreview').hidden=false;const blob=await new Promise(resolve=>poster.toBlob(resolve,'image/png'));if(!blob)throw Error('海报生成失败');downloadBlob(blob,'一树星光-手机海报.png');$('publishStatus').textContent=shareLink?'海报已保存，包含这份礼物的二维码。':'海报已保存。先生成分享链接，海报即可附带二维码。'}catch(error){$('publishStatus').textContent=error.message}finally{b.disabled=false}};
$('recordVideo').onclick=async()=>{if(recorder?.state==='recording'){recorder.stop();return}try{if(!engine||!engine.canvas.captureStream||!window.MediaRecorder)throw Error('当前浏览器不支持场景录制，可改为保存手机海报。');const video=engine.canvas.captureStream(30),graph=setupAudioGraph();if(graph){await graph.context.resume();if(!graph.destination){graph.destination=graph.context.createMediaStreamDestination();graph.analyser.connect(graph.destination)}for(const track of graph.destination.stream.getAudioTracks())video.addTrack(track)}const type=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));if(!type)throw Error('此设备没有可用的视频编码器，请保存海报。');const chunks=[];recorder=new MediaRecorder(video,{mimeType:type,videoBitsPerSecond:3500000});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{clearTimeout(recordTimer);const blob=new Blob(chunks,{type});downloadBlob(blob,'一树星光-回忆片段.'+(type.includes('mp4')?'mp4':'webm'));video.getVideoTracks().forEach(t=>t.stop());$('recordVideo').textContent='录制 12 秒视频';document.body.classList.remove('recording');notice('场景片段已保存。')};$('shareDialog').close();setPure(true);await playMusic();recorder.start();document.body.classList.add('recording');$('recordVideo').textContent='停止录制';recordTimer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop()},12000);notice('开始录制 12 秒场景，包含当前配乐。',5000)}catch(error){$('publishStatus').textContent=error.message;notice(error.message,6000)}};
let joinedAt=0;
function handleExtraGestures(result,now){if(drag||modal()||age<12)return;const hands=result.landmarks;
 if(hands.length===2){
 const [a,b]=hands,span=Math.min(distance(a[0],a[9]),distance(b[0],b[9]));
 if(distance(a[4],b[4])<span*.4&&distance(a[8],b[8])<span*.4&&a[8].y<a[4].y-span*.34&&b[8].y<b[4].y-span*.34){
  if(!joinedAt)joinedAt=now;
  if(now-joinedAt>600&&now-lastExtra>12000){lastExtra=now;showHeart()}
  return
 }joinedAt=0;const dist=Math.hypot(hands[0][9].x-hands[1][9].x,hands[0][9].y-hands[1][9].y);if(twoHandBase===null){twoHandBase=Math.max(.08,dist);twoHandZoom=sceneZoom}sceneZoom=clamp(twoHandZoom*dist/twoHandBase,.72,1.65);$('cameraStatus').textContent='双手靠近或分开，调整树的大小';return}twoHandBase=null;joinedAt=0;if(!hands[0])return;const h=hands[0],wr=h[0],scale=Math.max(distance(wr,h[9]),.025),extended=[8,12,16,20].map((tip,i)=>distance(wr,h[tip])>distance(wr,h[[6,10,14,18][i]])+scale*.25);let pose='';if(extended[0]&&extended[1]&&!extended[2]&&!extended[3])pose='peace';else if(extended.every(x=>!x)&&h[4].y<h[3].y-.04&&h[4].y<h[5].y)pose='thumb';if(pose!==extraPose){extraPose=pose;extraSince=now}if(pose&&now-extraSince>650&&now-lastExtra>3500&&$('drawer').hidden&&!document.querySelector('dialog[open]')){lastExtra=now;if(pose==='peace')galleryView();else showHeart()}}
async function loadDetectorWorker(){if(workerDetector)return workerDetector;if(workerPending)return workerPending;if(!window.Worker||!window.createImageBitmap)throw Error('Worker unavailable');workerPending=new Promise((resolve,reject)=>{const origin=location.protocol==='file:'?hostingOrigin:new URL('.',location.href).href.slice(0,-1);const source=`let detector;self.onmessage=async e=>{const m=e.data;try{if(m.type==='init'){const{HandLandmarker,FilesetResolver}=await import(${JSON.stringify(origin+'/vision_bundle.mjs')});const files=await FilesetResolver.forVisionTasks(${JSON.stringify(origin+'')});detector=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:${JSON.stringify(origin+'/hand_landmarker.task')},delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.6});self.postMessage({type:'ready'})}else if(m.type==='frame'){try{const result=detector.detectForVideo(m.bitmap,m.now);self.postMessage({type:'result',landmarks:result.landmarks})}finally{m.bitmap.close()}}}catch(error){self.postMessage({type:'error',message:error.message})}};`;const blobURL=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));let worker;try{worker=new Worker(blobURL,{type:'module'})}catch(error){URL.revokeObjectURL(blobURL);reject(error);return}URL.revokeObjectURL(blobURL);let latest={landmarks:[]},busy=false,failure=null;const timer=setTimeout(()=>{worker.terminate();reject(Error('Worker model timeout'))},35000);worker.onmessage=e=>{if(e.data.type==='ready'){clearTimeout(timer);workerDetector={detectForVideo(v,now){if(failure)throw failure;if(!busy&&cameraActive){busy=true;createImageBitmap(v).then(bitmap=>{if(cameraActive)worker.postMessage({type:'frame',bitmap,now},[bitmap]);else{bitmap.close();busy=false}}).catch(()=>busy=false)}return latest},close(){worker.terminate()}};resolve(workerDetector)}else if(e.data.type==='result'){busy=false;latest={landmarks:e.data.landmarks||[]}}else{clearTimeout(timer);failure=Error(e.data.message||'Worker error');busy=false;if(!workerDetector){worker.terminate();reject(failure)}}};worker.onerror=()=>{clearTimeout(timer);failure=Error('Worker unavailable');if(!workerDetector){worker.terminate();reject(failure)}};worker.postMessage({type:'init'})}).catch(error=>{workerPending=null;throw error});return workerPending}
addEventListener('pagehide',()=>{clearInterval(wishRefresh);if(recorder?.state==='recording')recorder.stop();workerDetector?.close()});
ready.then(()=>{if(!guest()&&!activeGiftId&&data.remoteId&&editKey(data.remoteId)){activeGiftId=data.remoteId;shareLink=location.origin+'/?gift='+activeGiftId;api('/api/gifts/'+activeGiftId+'/wishes').then(r=>wishes=r.wishes||[]).catch(()=>{})}wishes=activeGiftId?wishes:data.localWishes||[];$('invites').checked=data.invites;$('scatterShape').value=data.settings.scatterShape||'galaxy';engine?.setShape(data.settings.scatterShape||'galaxy');if(!engine)notice('当前设备使用轻量画面，照片、音乐和手势仍然可用。',5000)});

function drawSharedWishes(){wishes.slice(0,100).forEach((n,i)=>{const t=.16+(i%9)*.075,a=i*2.399+1.1,r=(1-t)*160,q=project(Math.cos(a)*r,173-t*394,Math.sin(a)*r);ctx.globalAlpha=light*(1-spread);const color={gold:'#d4b678',red:'#9f5140',ice:'#a6d4df',rose:'#d49aa9'}[n.color]||'#d4b678';ctx.fillStyle=color;ctx.beginPath();ctx.arc(q.x,q.y,5*q.s,0,7);ctx.fill();if(spread<.5)photoHits.push({wishId:n.id,x:q.x,y:q.y,w:24,h:24})});ctx.globalAlpha=1}

// Edition controls share the existing draft and animation loop.
let age=-1,phase=0,wave=-1,wishTime=-1,starFocus=false,velocity=0,pointer=[-2,-2],idle=0,heartLock=0;
const themes=[['玫瑰星河','#ffa6c6','#221039'],['极光幻境','#78f7dc','#092450'],['水晶初雪','#d1ebff','#233654'],['香槟之夜','#ffd487','#492217'],['樱花之境','#ffbcc8','#521939'],['经典圣诞','#efd2a1','#0b362b']];
function themeUI(){
 const k=data.settings.theme|0,p=themes[k]||themes[0];
 document.body.style.setProperty('--accent',p[1]);document.body.style.setProperty('--tint',p[2]);
 document.body.classList.toggle('keep',!!data.settings.keep);
 Array.from($('themes').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
}
themes.forEach(([title,color,bg],i)=>{
 const b=document.createElement('button');b.textContent=title;b.style.background='radial-gradient(ellipse at 40% 108%,'+color+'88,'+bg+' 78%)';
 b.onclick=()=>{data.settings.theme=i;themeUI();scheduleSave()};$('themes').append(b);
});
const extraFields=['letterOn','letterBody','letterFrom','letterDate','toName','butterflies','chimes','keep','initials','skyLine','snowLine','plate','secrets','messages'];
function syncRose(){
 data.settings={plate:true,secrets:true,skyLine:'在那么多颗星星里，\n这一颗，想留给你。',snowLine:'如果这个圣诞节没有下雪，\n那就让我为你下一场。',messages:'愿你睡个好觉|愿你一路有花|今天也要开心|愿你有人惦记|愿你踏雪有伴|等一场初雪|愿你一直好奇|愿你自在如风|记得吃早餐|愿你常有惊喜|愿你勇敢做梦|平安喜乐|愿你总有好运|累了就歇一歇|去看一场日落|愿你被温柔以待|愿你心事有回应|愿你眼里有光|愿你心中有海|愿你自由生长|愿你所遇皆暖|记得拥抱自己|愿你笑起来|明年也要快乐|圣诞快乐'.split('|').join('\n'),...data.settings};
 $('secret').hidden=!data.settings.secrets;$('asterism').hidden=guest()&&!data.settings.initials;
 themeUI();
 if(!broken&&data.fireName){$('openingTitle').textContent=data.wish;document.querySelector('.opening .eyebrow').textContent=data.title}
 $('scatterShape').value=data.settings.scatterShape||'galaxy';engine?.setShape(data.settings.scatterShape||'galaxy');
 for(const id of extraFields){
  const el=$(id),key=el.type==='checkbox'?'checked':'value';el[key]=data.settings[id]??'';
  el.oninput=()=>{data.settings[id]=el[key];if(id==='secrets')$('secret').hidden=!el.checked;themeUI();scheduleSave()};
 }
 $('forYou').textContent=$('recipient').textContent=data.fireName?'For '+data.fireName:'';
 $('fireName').oninput=()=>{$('forYou').textContent=$('recipient').textContent=$('fireName').value?'For '+$('fireName').value:''};
 $('invites').checked=data.invites;
}
function chime(hz){
 const g=mediaGraph;if(!g||!data.settings.chimes||document.hidden)return;
 const c=g.context,t=c.currentTime;
 for(const mult of [1,2.37]){
  const o=c.createOscillator(),v=c.createGain();o.frequency.value=hz*mult;
  v.gain.setValueAtTime(.00001,t);v.gain.exponentialRampToValueAtTime(Math.max(.00002,.033*data.settings.volume/mult),t+.018);
  v.gain.exponentialRampToValueAtTime(.00001,t+1.35);o.connect(v);v.connect(g.analyser);o.start();o.stop(t+1.4);
 }
}
function modal(){return !$('drawer').hidden||!!document.querySelector('dialog[open]')}
function finishIntro(){
 age=13;light=1;wave=-1;phase=5;$('opening').hidden=$('skip').hidden=true;document.body.classList.remove('lighting');$('scene').focus();
 if(engine)notice('点一下树顶的星星，许个愿吧。',2200);
}
$('skip').onclick=finishIntro;
function sweep(){
 const g=mediaGraph;if(!g||!data.settings.chimes||!g.fire)return;
 const c=g.context,src=c.createBufferSource(),gain=c.createGain();src.buffer=g.fire;src.playbackRate.value=.68;
 gain.gain.setValueAtTime(.001,c.currentTime);gain.gain.linearRampToValueAtTime(.14*data.settings.volume,c.currentTime+.54);gain.gain.linearRampToValueAtTime(.001,c.currentTime+.93);
 src.connect(gain);gain.connect(g.analyser);src.start(0,0,.68)
}
function advance(dt){
 if(!opened)return;
 if(!drag&&!modal()&&!handVisible&&data.settings.motion){angle+=velocity*dt;velocity*=Math.exp(-4*dt)}
 age+=dt;light=clamp((age-2.44)/4.67,0,1);
 wave=age>16&&age%19<2.6&&data.settings.motion?(age%19)/2.6:-1;
 celestialTick(dt);
 if(age>2.18&&phase===0){phase=1;$('opening').classList.add('leaving');sweep()}
 if(age>3.35)$('opening').hidden=true;
 if(age>7&&phase===1){phase=2;chime(1150)}
 if(age>7&&age<8.6)wave=(age-7)/1.5;
 if(age>10.5&&phase===2){phase=3;$('skip').hidden=true;document.body.classList.remove('lighting')}
 if(age>=12&&phase===3)finishIntro();
 if(wishTime>=0){
  wishTime+=dt;wave=wishTime<1.6?wishTime-3.2:(wishTime-1.6)/1.45;
  if(wishTime>=1.6)$('spell').hidden=true;
  if(wishTime>3.12){cancelWish();showHeart();chime(1230)}
 }
 heartLock=Math.max(0,heartLock-dt);
 if(age<13)idle=0;else idle+=dt;document.body.classList.toggle('idle',idle>5&&!modal()&&$('morePanel').hidden&&age>16);
}
function markers(){
 for(const id of ['star','letter']){
  const b=$(id),pt=photoHits.find(h=>h.kind===id);
  b.hidden=!pt||age<12||modal()||heartLock>0||spread>.4||false;
  if(!b.hidden){b.style.left=pt.x+'px';b.style.top=pt.y+'px'}
 }
}
function cancelWish(){wishTime=-1;$('spell').hidden=true;document.body.classList.remove('wishing');wave=-1}
function wish(){
 if(age<12||modal()||wishTime>=0||heartLock>0)return;
 setSpread(0);wishTime=data.settings.motion?0:3.1;$('spell').hidden=false;document.body.classList.add('wishing');chime(830);
}
function showHeart(){
 if(heartLock||wishTime>=0||age<12||modal())return;
 heartLock=12;
 if(engine)engine.fireworks();else{window.StarlitTools.names.launch();playFire(0,true)}
}
$('star').onclick=$('makeWish').onclick=wish;
$('star').onpointerdown=wish;
$('star').onmouseenter=$('star').onfocus=()=>starFocus=true;
$('star').onmouseleave=$('star').onblur=()=>starFocus=false;
$('fireworks').onclick=showHeart;
$('tryName').onclick=()=>{closeEditor();heartLock=0;showHeart()};
$('letter').onclick=$('readLetter').onclick=()=>{
 const s=data.settings;$('salute').textContent=s.toName||data.fireName||'给你';
 $('words').textContent=s.letterBody;$('signed').textContent=[s.letterFrom||data.from,s.letterDate].filter(Boolean).join('\n');
 $('paper').showModal();$('paper').scrollTop=0;drawInk(true);chime(690);
};
$('fold').onclick=()=>$('paper').close();
$('more').onclick=()=>$('morePanel').hidden=!$('morePanel').hidden;
document.addEventListener('click',e=>{if(!e.target.closest?.('#more'))$('morePanel').hidden=true});
for(const type of ['pointermove','pointerdown','keydown'])document.addEventListener(type,e=>{
 idle=0;document.body.classList.remove('idle');
 if(type==='keydown')return;
 pointer=[2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight];
 if(e.target!==canvas||age<12||!data.settings.motion||!document.body.animate)return;
 if(type==='pointermove'&&Math.random()>.26)return;
 const mote=document.createElement('i');mote.className='sparkle';mote.style.left=e.clientX+'px';mote.style.top=e.clientY+'px';document.body.append(mote);
 mote.animate([{opacity:.85},{opacity:0,transform:type==='pointerdown'?'scale(18)':'translateY(22px) scale(.2)'}],{duration:620}).onfinish=()=>mote.remove();
});
let swipe=0;$('viewer').addEventListener('touchstart',e=>swipe=e.touches[0].clientX);
$('viewer').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-swipe;if(Math.abs(dx)>55)nextMemory(dx<0?1:-1)});
$('saveSky').onclick=()=>$('wall').showModal();$('wallClose').onclick=()=>$('wall').close();
const printKeys=['标题','名字','祝福','落款','日期'];
$('printFields').innerHTML=printKeys.map((k,i)=>'<label class="toggle-row">'+k+'<input type="checkbox" id="print'+i+'" checked></label>').join('');
$('png').onclick=async()=>{
 const b=$('png');b.disabled=true;
 try{
 const [a,r]=$('format').value.split(':').map(Number),scale=(navigator.deviceMemory<=4?1440:2160)/Math.min(a,r);
 const out=document.createElement('canvas');out.width=Math.round(a*scale);out.height=Math.round(r*scale);
 const c=out.getContext('2d'),w=out.width,h=out.height;
 if(engine)engine.capture(out);else{c.fillStyle='#100821';c.fillRect(0,0,w,h);const m=Math.min(w/W,h/H);c.drawImage(canvas,(w-W*m)/2,(h-H*m)/2,W*m,H*m)}
 c.fillStyle='#fff2dc';c.textAlign='center';c.shadowBlur=15;c.shadowColor='black';
 [data.title,data.fireName,data.wish.replace(/\n/g,' '),data.from,'25 DEC 2026'].forEach((txt,i)=>{
 if(!$('print'+i).checked)return;
 c.font='italic '+h*[.04,.024,.021,.019,.014][i]+'px Georgia, serif';
 c.fillText(txt,w/2,h*[.064,.101,.922,.955,.982][i],w*.91)});
 out.toBlob(blob=>{if(blob){const img=$('wallPreview');if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);img.src=URL.createObjectURL(blob);img.hidden=false;downloadBlob(blob,'万千星辰.png')}else notice('请尝试较小的画幅')});
 }catch{notice('设备暂不支持这个尺寸，请使用手机海报')}finally{b.disabled=false}
};

const parcel=new URLSearchParams(location.search).has('parcel')||location.hash?.startsWith('#open=');
let broken=false;
function guest(){return !!(broken||parcel||embedded.recipient||(activeGiftId&&!isGiftOwner()))}
const aes=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function receiveParcel(){
 const title=$('openingTitle');
 try{
  title.textContent='正在收集散落的星光…';
  const token=location.hash.slice(6);
  if(!/^[-_A-Za-z0-9]{43}$/.test(token))throw Error();
  const key=await aes(Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0)));
  const res=await fetch('./stars.bin',{cache:'no-store'});
  if(!res.ok)throw Error();
  const bytes=new Uint8Array(await res.arrayBuffer());
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12));
  const gift=JSON.parse(new TextDecoder().decode(plain)),next=normalize(gift);
  if(next.photos.length!==gift.photos.length)throw Error();
  for(const p of next.photos){
   if(!/^data:image\/(jpeg|png|webp|avif);base64,/.test(p.src))throw Error();
   const img=new Image();img.src=p.src;await img.decode()
  }
  data=next;wishes=data.localWishes;title.textContent=data.wish;
  document.querySelector('.opening-copy').textContent='轻触礼盒 · '+data.photos.length+' 张回忆已就绪';
 }catch{broken=true;title.textContent='这份礼物暂时无法打开';document.querySelector('.opening-copy').textContent='请检查网络，并复制包含 #open= 的完整链接。'}
 return true
}
$('publishGift').onclick=async()=>{
 const b=$('publishGift'),status=$('publishStatus');
 b.disabled=true;$('shareResult').hidden=true;shareLink='';
 try{
  status.textContent='正在本机加密…';
  const gift=await materializeData(structuredClone(data));
  Object.assign(gift,{id:'gift-'+uid(),remoteId:null,localWishes:wishes,recipient:true});
  const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(raw),new TextEncoder().encode(JSON.stringify(gift)));
  const res=await fetch('/api/parcels',{method:'POST',body:new Blob([iv,cipher],{type:'application/octet-stream'})});
  const result=await res.json();if(!res.ok||!result.id)throw Error(result.error);
  const token=btoa(String.fromCharCode(...raw)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  renderShare(location.origin+'/?parcel='+result.id+'#open='+token);
  status.textContent='已加密 '+gift.photos.length+' 张回忆 · 请复制完整链接'
 }catch(e){status.textContent=e.message||'生成失败，请在在线版重试'}finally{b.disabled=false}
};
ready.then(()=>{
 document.body.classList.toggle('guest',guest());
 if(guest())$('editorSaveStatus').textContent='仅本页生效 · 请导出保存';
});

function syncCard(p){
 const s=data.settings,opts=s.frames?.[p.id]||{};
 $('pendant').value=opts.style||'plain';$('cardSize').value=opts.scale||1;
 $('hero').checked=(s.hero||data.photos[0]?.id)===p.id;$('feature').checked=!!opts.feature;
 for(const id of ['pendant','cardSize','hero','feature'])$(id).onchange=()=>{
  if(id==='hero')s.hero=$('hero').checked?p.id:null;
  (s.frames??={})[p.id]={style:$('pendant').value,scale:+$('cardSize').value,feature:$('feature').checked};scheduleSave()
 }
}
let redo=[],stroke,replayFrame;
function drawInk(replay=false){
 const c=$(replay?'inkReplay':'pen'),lines=data.settings.ink||[];
 if(replay){cancelAnimationFrame(replayFrame);c.hidden=!lines.length}
 if(!lines.length&&!c.getContext)return;
 const g=c.getContext('2d'),start=performance.now();
 function paint(){
  g.clearRect(0,0,660,200);g.lineCap=g.lineJoin='round';
  const progress=replay?(performance.now()-start)/2200:1;
  lines.forEach(({points,color,width},i)=>{
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();
   for(const [x,y,t] of points){if(t>progress*(lines.at(-1).points.at(-1)[2]||1))break;g.lineTo(x,y)}g.stroke()
  });
  if(progress<1)replayFrame=requestAnimationFrame(paint)
 }
 paint()
}
const pen=$('pen');
let inkStart;
pen.onpointerdown=e=>{
 const lines=data.settings.ink??=[];redo=[];inkStart=performance.now()-(lines.at(-1)?.points.at(-1)?.[2]||0)-50;
 pen.setPointerCapture(e.pointerId);lines.push(stroke={points:[],color:$('tone').value,width:+$('nib').value});pen.onpointermove(e)
};
pen.onpointermove=e=>{
 if(!stroke)return;const r=pen.getBoundingClientRect();
 stroke.points.push([Math.round((e.clientX-r.left)*660/r.width),Math.round((e.clientY-r.top)*200/r.height),Math.round(performance.now()-inkStart)]);drawInk()
};
pen.onlostpointercapture=()=>{stroke=null;scheduleSave()};
for(const id of ['undoInk','redoInk','resetInk'])$(id).onclick=()=>{
 const lines=data.settings.ink??=[];
 if(id==='undoInk'&&lines.length)redo.push(lines.pop());
 if(id==='redoInk'&&redo.length)lines.push(redo.pop());
 if(id==='resetInk')redo=lines.splice(0).reverse();
 drawInk();scheduleSave()
};
ready.then(()=>{if(data.settings.ink?.length)drawInk()});
let mode='',elapsed8=0,paused8=false,lastSlide=-1,prior,verseTimer,skyPoints=[];
const fx=$('nightFX');
function galaxyVerse(on){
 clearTimeout(verseTimer);
 if(mode)return;
 $('verse').hidden=!on;
 if(on){$('verse').textContent='A Galaxy Named After You\n'+(data.fireName||'')+'\n'+data.settings.skyLine;verseTimer=setTimeout(()=>$('verse').hidden=true,6200)}
}
function endScene(){
 if(!mode)return;
 if(paused8&&data.settings.music!==false)playMusic();paused8=false;
 mode='';$('controls').hidden=fx.hidden=$('cinema').hidden=$('verse').hidden=true;
 document.body.classList.remove('winter','screening');setSpread(0);setPure(false);
 audio.muted=prior.muted;data.settings.theme=prior.theme;data.settings.snow=prior.snow;sceneZoom=prior.zoom;
}
function startScene(id){
 endScene();stopTour();clearTimeout(verseTimer);
 const s=data.settings;
 if(id==='asterism'&&!/^[a-z]{1,5}$/i.test(s.initials||''))return notice('请先在定制 → 祝福 → 星空与彩蛋中填写 1–5 个英文字母');
 prior={theme:s.theme,snow:s.snow,zoom:sceneZoom,muted:audio.muted};
 mode=id;elapsed8=0;lastSlide=-1;paused8=false;setPure(true);setSpread(0);$('exitPure').hidden=true;
 document.body.classList.add('screening');$('controls').hidden=false;$('hold').textContent='暂停';$('quiet').textContent=audio.muted?'有声':'静音';
 for(const k of ['quiet','again','hold'])$(k).hidden=id!=='film';
 $('verse').hidden=id==='film';fx.hidden=id==='film';$('cinema').hidden=id!=='film';
 $('verse').textContent=id==='winter'?s.snowLine:id==='secret'?'轻触星光，收集藏起来的祝福':'A little constellation of your own.\n这片星空里，也有一颗属于你的星星。';
 if(id==='winter'){s.theme=2;s.snow=true;document.body.classList.add('winter')}
 skyPoints=[];
 if(id==='asterism'){
  const mask=document.createElement('canvas');mask.width=180;mask.height=56;
  const g=mask.getContext('2d');g.font='bold 45px Georgia';g.textAlign='center';g.fillText(s.initials.toUpperCase(),90,45,170);
  const pixels=g.getImageData(0,0,180,56).data;
  for(let x=0;x<180;x+=4)for(let y=0;y<56;y+=4)if(pixels[(y*180+x)*4+3]>70)skyPoints.push([x,y])
 }
}
for(const id of ['winter','asterism','secret','film'])$(id).onclick=()=>startScene(id);
$('leave').onclick=endScene;$('again').onclick=()=>startScene('film');
$('quiet').onclick=()=>{$('quiet').textContent=(audio.muted=!audio.muted)?'有声':'静音'};
$('hold').onclick=()=>{$('hold').textContent=(paused8=!paused8)?'继续':'暂停';if(paused8)audio.pause();else if(data.settings.music!==false)playMusic()};
addEventListener('keydown',e=>{if(e.key==='Escape')endScene()});
fx.onclick=e=>{
 if(mode!=='secret')return;
 const i=skyPoints.findIndex(([x,y])=>Math.hypot(x-e.clientX,y-e.clientY)<23);
 if(i<0)return;
 chime(480+i*21);
 if(i===24&&data.settings.letterOn){endScene();$('letter').onclick();return}
 $('verse').textContent='✧  '+(i+1)+'  ✧\n'+(data.settings.messages.split('\n')[i]||'圣诞快乐')
};
function celestialTick(dt){
 if(!mode||paused8)return;
 const t=elapsed8+=dt,s=data.settings;
 if(mode==='film'){
  if(t>44)return endScene();
  const chosen=data.photos.filter(p=>s.frames?.[p.id]?.feature),list=(chosen.length?chosen:data.photos).slice(0,6);
  const slide=t<5?0:t<21?1+Math.floor((t-5)/16*Math.max(1,list.length)):t<26?8:t<39?9:10;
  if(lastSlide===slide)return;lastSlide=slide;
  const pic=list[slide-1];$('still').hidden=!pic;
  if(pic)$('still').src=pic.src;
  $('subtitle').textContent=pic?(pic.note||pic.title||pic.date):slide===0?'Our Little Christmas\n'+data.fireName:slide===8?s.skyLine:slide===9?'':slide===10?data.title+'\n'+data.from:data.wish;
  $('cinema').animate?.([{opacity:0},{opacity:1}],{duration:950});
  setSpread(+(slide===8||slide===10));if(slide===9)showHeart();return
 }
 if(t>15&&mode!=='secret')return endScene();
 const w=innerWidth,h=innerHeight,k=Math.min(w*.91,780)/180;
 if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}
 const g=fx.getContext('2d');g.clearRect(0,0,w,h);g.strokeStyle=g.fillStyle='#ffe0ad';g.shadowColor='#ffb888';g.shadowBlur=9;
 if(mode==='winter'){
  g.textAlign='center';g.font='70px serif';g.fillStyle='white';g.globalAlpha=Math.max(0,1-t/10);g.fillText('❄',w*.5,h*(.04+t*.065));g.globalAlpha=1
 }else if(mode==='secret'){
  for(let i=0;i<25;i++){
   const x=w*(.13+.185*(i%5)+.023*Math.sin(i*3)),y=h*(.15+.114*Math.floor(i/5)+.019*Math.cos(i));
   skyPoints[i]=[x,y];g.font=(20+4*Math.sin(i+t*2))+'px serif';g.fillText('✦',x-9,y+6)
  }
 }else{
  g.globalAlpha=clamp((15-t)/3,0,1);
  skyPoints.slice(0,Math.ceil(t*skyPoints.length/5)).forEach(([x,y],i)=>{
   const X=w/2+(x-90)*k,Y=h*.35+(y-28)*k;
   g.beginPath();g.arc(X,Y,1.9,0,7);g.fill();
   const prev=skyPoints.slice(Math.max(0,i-12),i).find(([a,b])=>Math.hypot(a-x,b-y)<6);
   if(prev){g.beginPath();g.moveTo(X,Y);g.lineTo(X+(prev[0]-x)*k,Y+(prev[1]-y)*k);g.stroke()}
  })
 }
}

var rendering4K=false;
$('make4k').onclick=$('save4k').onclick=async()=>{
 if(rendering4K)return;
 if(!engine||recorder?.state==='recording')return notice('请先结束录制并检查 WebGL 支持');
 if($('shareDialog').open)$('shareDialog').close();
 const dialog=$('renderBox'),status=$('renderStatus'),btn=$('cancel4k');
 let cancel=false;
 btn.onclick=()=>cancel=true;dialog.oncancel=e=>{e.preventDefault();cancel=true};
 btn.textContent='取消';$('renderProgress').value=0;
 status.textContent='准备 3840 × 2160 · 30 fps · 12 秒，请保留此页面';dialog.showModal();rendering4K=true;
 try{
  const file=await window.encodeWinter(engine,audio.src,n=>{
   if(cancel)throw Error('已取消导出');
   $('renderProgress').value=n;status.textContent='正在生成 4K 视频 · '+n+' / 360 帧'
  });
  downloadBlob(file,'Winter-Stars-4K.mp4');status.textContent='已生成 4K MP4 · '+(file.size/1048576).toFixed(1)+' MB'
 }catch(e){status.textContent=e.message||'导出失败，请尝试桌面 Chrome'}
 finally{rendering4K=false;btn.textContent='关闭';btn.onclick=()=>dialog.close();dialog.oncancel=null}
};

// When autoplay is blocked, unwrap() retries synchronously from the gift click.
ready.then(()=>{if(!broken&&!document.hidden&&!opened)audio.play().then(musicUI).catch(()=>{})});
