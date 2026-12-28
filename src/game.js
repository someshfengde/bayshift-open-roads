import * as T from 'three'
const $=id=>document.getElementById(id),pi=Math.PI,{sin,cos,abs,min,max,hypot}=Math,V=T.Vector3
const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:!mobile}),scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.11,2780)
let redraw=true
function resize(){
 redraw=true
 res=renderScale()
 renderer.setDrawingBufferSize(innerWidth,innerHeight,res)
 renderer.domElement.style.width=innerWidth+'px'
 renderer.domElement.style.height=innerHeight+'px'
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
const sun=new T.DirectionalLight(0xffd4a4,2.1);sun.position.set(6,10,4);scene.add(sun,new T.HemisphereLight(0xfffaff,0x989ab6,1.85))
import imgs from './images.js'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
const pending=[]
function imageMap(i,linear=false){
 const img=new Image(),tex=new T.Texture(img)
 img.src=(i>=10?'data:image/webp;base64,':'data:image/jpeg;base64,')+imgs[i]
 pending.push(img.decode().then(()=>tex.needsUpdate=true))
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 if(!linear)tex.colorSpace=T.SRGBColorSpace
 return tex
}
const hdr=new HDRLoader().parse(Uint8Array.from(atob(imgs[0]),v=>v.charCodeAt(0)).buffer)
const atlas=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,hdr.type)
atlas.flipY=true;atlas.minFilter=atlas.magFilter=T.LinearFilter;atlas.wrapS=T.RepeatWrapping;atlas.needsUpdate=true
const presets=['Auto','Eco','High','Ultra'],weatherNames=['Sunset','Clear','Cloudy','Rain','Fog','Night']
const defaults={ramps:0,weather:0,quality:0,scalePct:100,shadowSize:mobile?2048:3072,reflectionSize:mobile?0:1,volume:70,motors:78,effectsVol:80}
let options={...defaults},lastState='menu'
try{
 let saved=JSON.parse(localStorage.getItem('bayshift.settings.4'))
 if(![1024,2048,3072,4096].includes(saved?.shadowSize)&&saved?.shadowSize!==undefined)delete saved.shadowSize
 if(saved?.scalePct<60||saved?.scalePct%5)delete saved.scalePct
 for(let k in defaults)if(Number.isInteger(saved?.[k])&&saved[k]>=0&&saved[k]<=({ramps:1,quality:3,weather:5,shadowSize:4096,reflectionSize:2,scalePct:125}[k]??100))options[k]=saved[k]
}catch{}
const night={value:0},pools={value:Array.from({length:12},()=>new V())},carBeam={value:new V()},beamDir={value:new V()}
const weatherLight={value:1},wetness={value:.67},cloudsUniform={value:0},blueSky={value:0}
const graphicTable=[[100,defaults.shadowSize,defaults.reflectionSize],[75,1024,0],[100,3072,1],[120,4096,2]]
function renderScale(){
 // Limit the initial pixel cost on high-density screens. Manual presets
 // retain their native scale and the render slider still applies.
 const budget=options.quality===0?Math.sqrt((mobile?1100000:1580000)/(innerWidth*innerHeight)):Infinity
 return min(budget,devicePixelRatio,mobile?(options.quality===3?1.65:1.4):1.6,(mobile?1680:2150)/max(innerWidth,mobile?innerHeight:0))*options.scalePct*.01}
function videoSettings(){
 redraw=true
 const samples=options.quality>=2?2:0
 if(mainBuffer.samples!==samples){mainBuffer.dispose();mainBuffer.samples=samples}
 const mapSize=min(renderer.capabilities.maxTextureSize,options.shadowSize)
 if(sun.shadow.mapSize.x!==mapSize){
 sun.shadow.map?.dispose();sun.shadow.map=null
 sun.shadow.mapSize.set(mapSize,mapSize);sun.shadow.needsUpdate=true
 }
 res=renderScale();renderer.setPixelRatio(res)
 slow=fast=0
}
function setSky(){
 redraw=true;mirrorAge=1
 let w=options.weather
 if(weatherNames.includes(notice))until=-1
 night.value=Number(w===5)
 if(night.value)bulbMaterial.color.setRGB(6,3.5,1.2)
 else bulbMaterial.color.setHex(0xffebb8)
 lightDir.set(...[[.52,.315,-1],[.63,1,-.36],[.45,.68,-.64],[.52,.45,-1],[.45,.33,-1],[.27,.39,-1]][w]).normalize()
 cloudsUniform.value=[0,0,.93,.99,.91,0][w];blueSky.value=w===1?1:0
 weatherLight.value=[1,.82,.12,.035,.18,0][w]
 wetness.value=[.67,.07,.36,1,.52,.77][w]
 sun.intensity=[6.35,5.45,1.85,.85,2.1,.49][w]
 sun.color.setHex([0xffd4a4,0xfff7ed,0xe6f4ff,0xc2d4ed,0xffebd6,0x99bfff][w])
 scene.children[1].intensity=[.52,1.13,1.6,1.22,1.58,.32][w]
 scene.children[1].groundColor.setHex(w<2?0xb88262:0x8d939d)
 scene.fog.color.setHex([0x9babb4,0xaecde9,0x94a2ae,0x6e8397,0xc4c8cb,0x17284a][w])
 scene.environmentIntensity=[.54,.68,.51,.38,.53,.095][w]
}
function refreshPanel(){
 $('settingsMute').textContent=sound?'M to mute':'Muted · M to unmute'
 for(let [id,k] of [['rampButtons','ramps'],['weatherButtons','weather'],['qualityButtons','quality']]){
 Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===options[k])))
 }
 for(let k of ['scalePct','shadowSize','reflectionSize','volume','motors','effectsVol']){
 $(k).value=options[k];if($(k+'Out'))$(k+'Out').textContent=options[k]+'%'
 }
 $('perf').textContent=(options.quality===0?'Auto adjusts resolution for smoother driving. ':'Fixed resolution. ')+Math.round(innerWidth*res)+' × '+Math.round(innerHeight*res)
 try{localStorage.setItem('bayshift.settings.4',JSON.stringify(options))}catch{}
}
function setOption(k,v){
 options[k]=v
 if(k==='quality')[options.scalePct,options.shadowSize,options.reflectionSize]=graphicTable[v]
 if(k==='ramps')syncRamps()
 if(k==='weather')setSky()
 if(['scalePct','shadowSize','reflectionSize','quality'].includes(k))videoSettings()
 if(k==='volume'&&options.volume>0&&!sound)toggle()
 refreshPanel()
}
function openOptions(){
 if(!ready||$('settings').open||!['menu','play','pause'].includes(state))return
 lastState=state
 if(state==='play')screen('pause')
 keys={};refreshPanel();document.body.classList.add('tuning');$('settings').showModal();$('settingsBody').scrollTop=0
}
function closeOptions(){
 $('settings').close();document.body.classList.remove('tuning')
 if(lastState==='play'&&!document.hidden)screen('play')
 document.activeElement?.blur()
}
function initOptions(){
 for(let [name,k,items] of [['rampButtons','ramps',['Off','On']],['weatherButtons','weather',weatherNames],['qualityButtons','quality',presets]])items.forEach((label,i)=>{
 let b=document.createElement('button');b.textContent=label;b.onclick=()=>setOption(k,i);$(name).append(b)
 })
 for(let k of ['scalePct','shadowSize','reflectionSize','volume','motors','effectsVol'])$(k).oninput=e=>setOption(k,+e.target.value)
 $('options').onclick=$('pauseOptions').onclick=openOptions
 $('settings').oncancel=e=>{e.preventDefault();closeOptions()}
 $('apply').onclick=closeOptions
 $('defaults').onclick=()=>{Object.assign(options,defaults);syncRamps();videoSettings();setSky();refreshPanel()}
 setSky();videoSettings();refreshPanel()
}
const rainGeo=new T.BufferGeometry(),rainDrops=new Float32Array(6*3200)
rainGeo.setAttribute('position',new T.BufferAttribute(rainDrops,3).setUsage(T.DynamicDrawUsage))
const rainfall=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd3e8ff,transparent:true,opacity:.24,depthWrite:false}))
rainfall.frustumCulled=false;rainfall.visible=false;scene.add(rainfall)
function rainFrame(t){
 rainfall.visible=options.weather===3
 if(!rainfall.visible)return
 let n=options.quality===1?1100:3200
 let drift=state==='play'?speed:0
 let dx=sin(travel)*drift,dz=-cos(travel)*drift
 for(let i=0;i<n;i++){
 let u=(i*.754877666+t*.072)%1*44-22,v=(i*.569840291+t*.025)%1*44-22
 let a=cam.position.x+u,b=cam.position.z+v
 let high=cam.position.y+12-(i*.23111+t*1.02)%1*21
 if(abs(a)<11&&b>10&&b<94&&high<9)high+=25
 let j=i*6
 rainDrops[j]=a;rainDrops[j+1]=high;rainDrops[j+2]=b
 rainDrops[j+3]=a+.051-dx*.012;rainDrops[j+4]=high-.37;rainDrops[j+5]=b+.02-dz*.012
 }
 rainGeo.setDrawRange(0,n*2);rainGeo.attributes.position.needsUpdate=true
}

const lightDir=new V(.52,.315,-1).normalize()
const sky=new T.Mesh(new T.SphereGeometry(1020,40,24),new T.ShaderMaterial({uniforms:{panorama:{value:atlas},sunVec:{value:lightDir},cloudsUniform,blueSky,night},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
uniform float cloudsUniform,blueSky,night;uniform sampler2D panorama;uniform vec3 sunVec;varying vec3 ray;
void main(){
 vec3 v=normalize(ray);
 float sep=length(v-sunVec);
 vec2 uv=vec2(.5957+(atan(v.x,-v.z)-atan(sunVec.x,-sunVec.z))*.159155,.5+.31831*asin(max(.002,v.y*.64)));
 vec3 clouds=texture2D(panorama,uv).rgb;
 vec3 skyColor=clouds*vec3(.65,.69,.8)+vec3(1.,.59,.23)*(.9*exp(-5.*sep)+4.*exp(-25.*sep)+24.*(1.-smoothstep(.019,.021,sep)));
 vec3 blue=mix(vec3(.6,.8,1.),vec3(.065,.24,.59),smoothstep(.0,.85,v.y));
 skyColor=mix(skyColor,blue+.10*clouds+vec3(1.,.94,.86)*4.*exp(-22.*sep),blueSky);
 vec3 gray=vec3(.61,.72,.85)*(.29+min(.69,dot(clouds,vec3(.15,.29,.1))))*(1.-.57*smoothstep(.02,.6,v.y));
 skyColor=mix(skyColor,gray,cloudsUniform);
 if(night>.5){
 vec2 cell=v.xz/(.35+max(0.,v.y))*145.;
 float seed=fract(sin(dot(floor(cell),vec2(17.43,83.27)))*3541.);
 float star=step(.986,seed)*(1.-smoothstep(.012,.17,length(fract(cell)-.5)));
 vec3 dusk=mix(vec3(.086,.079,.13),vec3(.003,.009,.032),smoothstep(-.03,.44,v.y));
 dusk+=vec3(.6,.78,1.)*(star*smoothstep(.06,.42,v.y)+.35*exp(-sep*17.)+4.*(1.-smoothstep(.022,.024,sep)));
 gl_FragColor=vec4(dusk,1.);return;
 }
 gl_FragColor=vec4(mix(vec3(.55,.49,.42),skyColor,smoothstep(-.035,.09,v.y)),1.);
}`}))
sky.renderOrder=-100;sky.frustumCulled=false
scene.add(sky);scene.fog=new T.FogExp2(0x9babb4,.00225)
const rust=imageMap(4),stoneMap=imageMap(5)
const rtOpt={type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true}
const mirrored=new T.WebGLRenderTarget(16,16,rtOpt),mirrorCam=cam.clone()
const mainBuffer=new T.WebGLRenderTarget(16,16,{...rtOpt,samples:options.quality>=2?2:0,depthTexture:new T.DepthTexture(16,16,T.UnsignedIntType)})
const screenDim=new T.Vector2(),camDir=new V()
const ground=[],blockers=[]
let mirrorOn={value:0},gField={value:null}

const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16),cone=new T.ConeGeometry(.5,1,6),rock=new T.DodecahedronGeometry(.5),mat=new T.MeshStandardMaterial({roughness:.66}),base=new T.Object3D()
let batches=new Map(),world=new T.Group(),group=null
function rockCollider(a,b,w,h,d,angle){
 let r=min(w,d)*.42,l=abs(w-d)*.39,dx=w>d?cos(angle):sin(angle),dz=w>d?-sin(angle):cos(angle)
 rail(a-l*dx,b-l*dz,a+l*dx,b+l*dz,r,null,max(.5,h*.48))
}
// Bind a tree's collision and render instances after spatial batching.
const trees=new Map(),fallen=[],falling=[]
const treeKey=(a,b)=>Math.round(Math.fround(a)*100)*1000000+Math.round(Math.fround(b)*100)
function trunkAt(a,b){
 let id=treeKey(a,b),tree=trees.get(id)
 if(!tree){
 tree={tree:true,a,b,slots:[],broken:false}
 trees.set(id,tree);rail(a,b,a,b,.245,tree,5)
 }
 return tree
}
function bindTrees(){
 for(let m of world.children){
 if(!m.isInstancedMesh)continue
 let g=m.geometry,leaf=plants.indexOf(g),isTree=leaf>=3||g===bark||g===frond||firs.includes(g)
 if(!isTree&&g!==cube&&leaf!==2)continue
 let arr=m.instanceMatrix.array
 for(let i=0;i<m.count;i++){
 let j=i*16,a=arr[j+12],b=arr[j+14]
 let t=trees.get(treeKey(a,b))
 if(!t&&isTree)t=trunkAt(a,b)
 if(!t||!isTree&&arr[j+13]>1.8)continue
 t.slots.push([m,i])
 }
 }
}
function fell(t){
 if(t.broken)return
 t.broken=true;t.start=time;t.floor=altitude(t.a,t.b)
 t.axis=new V(-cos(travel),0,-sin(travel)).multiplyScalar(Math.sign(speed)||1)
 for(let slot of t.slots){let [m,i]=slot;slot[2]=new T.Matrix4();m.getMatrixAt(i,slot[2])}
 fallen.push(t);falling.push(t)
 crashSound(t.pole?'metal':'wood',max(6,abs(speed)*.6));speed*=t.pole?.955:.91
}
const pivot=new T.Matrix4(),sway=new T.Matrix4(),localTree=new T.Matrix4(),treePart=new T.Matrix4()
function putTree(t,restore){
 for(let [m,i,original] of t.slots){
 if(m.material===bulbMaterial){
 m.setColorAt(i,lampTint.setScalar(restore?1:0));m.instanceColor.needsUpdate=true
 }
 m.setMatrixAt(i,restore?original:treePart.multiplyMatrices(pivot,original))
 m.instanceMatrix.addUpdateRange(i*16,16);m.instanceMatrix.needsUpdate=true
 }
}
function treeStep(){
 for(let j=falling.length-1;j>=0;j--){
 let t=falling[j],age=time-t.start,k=clamp(age/.68,0,1)
 let angle=1.51*(k*.32+k*k*.68)-.09*sin(clamp((age-.68)*6,0,pi))
 pivot.makeTranslation(t.a,t.floor-2*smooth(2,4,age),t.b)
 pivot.multiply(sway.makeRotationAxis(t.axis,angle))
 let scale=1-smooth(2.4,4,age)
 pivot.multiply(sway.makeScale(scale,scale,scale)).multiply(localTree.makeTranslation(-t.a,-t.floor,-t.b))
 putTree(t,false)
 if(age>=4)falling.splice(j,1)
 }
}
function restoreTrees(){
 for(let t of fallen){t.broken=false;putTree(t,true)}
 fallen.length=falling.length=0
}

// The horn uses a pair of detuned reeds through the existing effects mixer.
let hornUntil=-1,hornSound=null
function honk(){
 if(state!=='play')return
 hornUntil=time+.24
 if(!sound||!mixBus||hornSound)return
 let g=ctx.createGain(),now=ctx.currentTime
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.105,now+.022);let tone=ctx.createBiquadFilter()
 tone.type='lowpass';tone.frequency.value=1850;g.connect(tone);tone.connect(mixBus.fx)
 let low=idx>=16&&idx<=18,notes=low?[174,219]:idx>=20?[409,514]:[346,436]
 let pair=notes.map(hz=>{
 let o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(hz*.97,now);o.frequency.exponentialRampToValueAtTime(hz,now+.035)
 o.connect(g);o.start();return o
 })
 hornSound={g,pair,tone}
}
function releaseHorn(){
 if(!hornSound)return
 let {g,pair,tone}=hornSound,now=ctx.currentTime
 g.gain.setTargetAtTime(0,now,.018)
 for(let o of pair)o.stop(now+.12)
 pair[0].onended=()=>{g.disconnect();tone.disconnect()}
 hornSound=null
}
function sounding(){return state==='play'&&(time<hornUntil||keys.KeyE||held.horn)}
function giveRoom(t){
 if(y>2||time<t.impactUntil||t.moveUntil>time+.8||abs(t.x-x)>62||abs(t.z-z)>62)return
 let a=t.x-x,b=t.z-z,lead=a*sin(heading)-b*cos(heading),side=a*cos(heading)+b*sin(heading)
 if(lead<2||lead>62||abs(side)>4.4||abs(cos(t.rot-heading))<.8)return
 let dir=cos(t.rot-heading)>0?1:-1
 let u=cos(t.rot),v=sin(t.rot)
 let tx=t.x+u*1.95,tz=t.z+v*1.95
 for(let d of [0,6,13]){
 let xx=tx+v*d,zz=tz-u*d
 if(!valid(xx,zz)||!onTarmac(xx,zz))return
 for(let [a,b,dx,dz,r,,piece] of fences.get(key(xx,zz))||[]){
 if(piece?.broken)continue
 let t=clamp(((xx-a)*dx+(zz-b)*dz)/(dx*dx+dz*dz||1),0,1)
 if(hypot(xx-a-dx*t,zz-b-dz*t)<r+1.25)return
 }
 }
 for(let other of localCars)if(other!==t&&abs(other.x-tx)<5&&abs(other.z-tz)<5&&hypot(other.x-tx,other.z-tz)<4.6)return
 t.moveUntil=time+2.6;t.margin=dir>0?1.92:1.3
}

function shape(g,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 if(!group&&g===outcrop)rockCollider(x,z,w,h,d,ry)
 if(group){let m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.4}));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;group.add(m);return m}
 base.position.set(x,y,z);base.rotation.set(rx,ry,rz);base.scale.set(w,h,d);base.updateMatrix();if(!batches.has(g))batches.set(g,[]);batches.get(g).push([base.matrix.clone(),new T.Color(color)])
}
const box=(...args)=>shape(cube,...args),black=0x111827,glass=0x183552,silver=0xaec2cd,white=0xfff6dc
function flush(){
 for(let [geo,items] of batches){let mesh=new T.InstancedMesh(geo,plantMats.get(geo)|| (geo===frond?palmMat:geo===leafCard?leafMat:mat),items.length);items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});mesh.receiveShadow=true;mesh.castShadow=true;world.add(mesh)}
 batches.clear()
}
let fleet=[
['Vortex RS','Sport',342,0xff4911,2.12,4.6,1.32],['Lumen GT','Coupe',325,0x2cf1de,2,4.4,1.4],['Comet XR','Sport',368,0xffcf17,2.15,4.9,1.23],['Blade 90','Muscle',310,0x9951ee,2.14,5,1.5],
['Pico','Compact',250,0x78cc32,1.78,3.3,1.6],['Bubble S','Compact',260,0xffcf55,1.9,3.7,1.72],['Metro 5','Hatch',278,0xe5ecff,1.88,4,1.64],['Arrow','Coupe',330,0x3282ff,1.98,4.7,1.36],
['Regent','Taxi',268,0xffbb00,2,4.8,1.76],['Crown Cab','Taxi',265,0x262934,2,4.55,1.94],['Alpine','SUV',290,0x22b5ad,2.2,4.95,2.05],['Outpost','Pickup',275,0xf37432,2.26,5.6,2],
['Thunder','Muscle',315,0xbe223e,2.06,4.8,1.46],['Safari','SUV',284,0xe0ca98,2.15,4.55,2.23],['Parcel','Van',240,0xffdd66,2.32,5.6,2.8],['Drifter','Hatch',300,0xf84392,1.93,4.16,1.5],
['Redline','Double decker',215,0xe71d2a,2.65,10,4.4],['Rescue 7','Fire truck',235,0xe72919,2.63,8,3.15],['Coastliner','Bus',228,0x2ac8cb,2.55,9.5,3.35],['Phantom X','Sport',390,0x313546,2.2,5,1.25]]
let idx=0,city=0,mode=0,paint,car,drivers=[],state='menu',angle=0
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const glossy=new T.MeshPhysicalMaterial({color:0xff4107,metalness:.34,roughness:.18,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.4})
const tint=new T.MeshPhysicalMaterial({color:0x0b1825,metalness:.65,roughness:.115,clearcoat:1,envMapIntensity:1.15})
const rubber=new T.MeshStandardMaterial({color:0x090b10,roughness:.85}),carbon=new T.MeshStandardMaterial({color:0x13171d,metalness:.48,roughness:.32}),chrome=new T.MeshStandardMaterial({color:0xbac6d5,metalness:.87,roughness:.2}),led=new T.MeshBasicMaterial({color:0xff0a18}),lamp=new T.MeshBasicMaterial({color:0xfffaff})
function part(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;group.add(o);return o
}

led.color.setRGB(2.6,.008,.004);lamp.color.setRGB(5,4,3)
const whiteMat=new T.MeshStandardMaterial({color:0xf1f1e9})
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
}
let shade=texture(128,256,(p,w,h)=>{// A soft tire contact patch, including on browsers without canvas filter support.
 let im=p.createImageData(w,h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let dx=abs(i+.5-w*.5),dy=abs(j+.5-h*.5)
 let edge=hypot(max(0,dx-27),max(0,dy-82))
 let f=min(1,max(0,(edge-1)/36))
 im.data[(j*w+i)*4+3]=Math.round(250*(1-f*f*(3-2*f)))
 }
 p.putImageData(im,0,0)})
function ao(w,l){
 let o=part(new T.PlaneGeometry(w*1.35,l*1.21),new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.88,depthWrite:false}),0,.041,0,-pi/2);o.castShadow=false;group.userData.ao=o
}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.15
sun.castShadow=true;sun.shadow.mapSize.set(3072,3072)
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:260})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.025;sun.shadow.bias=-.000083;sun.shadow.radius=1.55
scene.add(sun.target)
sun.intensity=6.35;scene.children[1].intensity=.52;scene.children[1].color.setHex(0x9bc6ff);scene.children[1].groundColor.setHex(0xb88262)
function lighting(x,z){
 let hh=altitude(x,z)
 x=Math.round(x*16)/16;z=Math.round(z*16)/16;sun.position.copy(lightDir).multiplyScalar(154).add(new V(x,hh,z));sun.target.position.set(x,hh,z);sun.target.updateMatrixWorld()
}
const reflection=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),probe=new T.CubeCamera(.2,1100,reflection)
function reflect(){
 for(let [o,u,v,r] of periphery)o.visible=abs(u)<r&&abs(v)<r
 let visible=car?.visible;if(car)car.visible=false
 lighting(4,48);probe.position.set(4,2,48);sky.position.copy(probe.position)
 effects.forEach(e=>e.a.visible=false);ground.forEach(o=>o.visible=false);scene.environment=null;probe.update(renderer,scene);scene.environment=reflection.texture;scene.environmentIntensity=.54;ground.forEach(o=>o.visible=true)
 if(car)car.visible=visible
}
const stoneMaterial=new T.MeshStandardMaterial({map:stoneMap,roughness:.77,color:0x928d81})
const paintedSteel=new T.MeshStandardMaterial({map:rust,roughness:.51,metalness:.43,color:0xb7cbd3})
const litSteel=new T.MeshBasicMaterial({color:new T.Color(7,3.7,1.25)})
let roadMat=new T.MeshStandardMaterial({color:0x888b93,map:imageMap(1),roughnessMap:imageMap(3,true),roughness:.82,normalMap:imageMap(2,true),normalScale:new T.Vector2(.235,.235)}),paveMat=stoneMaterial
function indirect(m,kind='ordinary'){
 m.customProgramCacheKey=()=>kind
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{grime:{value:rust},irr:gField,reflectionTex:{value:mirrored.texture},dims:{value:screenDim},mirrorOn,wetness,night})
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>',`
  vec4 wpos=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   wpos=instanceMatrix*wpos;
  #endif
  wp=(modelMatrix*wpos).xyz;
  #include <project_vertex>`)
  s.fragmentShader='varying vec3 wp;uniform sampler2D grime;uniform highp sampler3D irr;uniform sampler2D reflectionTex;uniform vec2 dims;uniform float mirrorOn,wetness,night;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`
  #include <aomap_fragment>
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  ${kind==='street'?`
  vec2 planar=abs(wn.y)>.6?wp.xz:abs(wn.x)>.6?wp.zy:wp.xy;
  float grit=texture2D(grime,planar*.23).g;
  diffuseColor.rgb*=.73+.48*grit;
  if(wp.y<.03&&wp.y>.001)diffuseColor.rgb*=.19+1.26*smoothstep(.06,.43,grit);
  `:''}
  vec3 cell=(wp+wn*1.5)*vec3(.0009765625,.015625,.0009765625)+vec3(.5,0.,.5);
  vec4 gi=texture(irr,clamp(cell,.001,.999));
  reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*(.27+.73*gi.a)+diffuseColor.rgb*gi.rgb*(1.-.89*night)*${kind==="body"?".36":"1.16"};
  reflectedLight.indirectSpecular*=.51+.49*gi.a;
  ${kind==='building'?`
  float window=step(diffuseColor.b*1.38,diffuseColor.r)*step(.48,diffuseColor.r);
  totalEmissiveRadiance+=window*vec3(1.25,.58,.22)+diffuseColor.rgb*vec3(.25,.3,.39)*smoothstep(0.,25.,wp.y);
  `:''}
  `).replace('#include <opaque_fragment>',`
  ${kind==='road'?`
  vec2 u=gl_FragCoord.xy/dims;
  vec2 shift=texture2D(normalMap,vNormalMapUv*.24).rg-.5;
  float patchiness=texture2D(roughnessMap,vRoughnessMapUv*.53+.11).g;
  float puddle=1.-smoothstep(.22,.585,patchiness+.35*shift.x);
  float facing=clamp(dot(normalize(cameraPosition-wp),vec3(0.,1.,0.)),0.,1.);
  float f=.045+.75*pow(1.-facing,4.);
  float wet=clamp(wetness*(.44+.67*puddle)+max(0.,wetness-.67),0.,1.);
  vec2 lane=abs(mod(wp.xz+50.,100.)-50.);
  vec2 distanceToTracks=abs(mod(lane,6.)-3.);
  float track=lane.x<lane.y?distanceToTracks.x:distanceToTracks.y;
  float rubber=(1.-smoothstep(.08,.55,abs(track-.86)))*smoothstep(9.,22.,max(lane.x,lane.y));
  wet*=1.-rubber*.44;
  outgoingLight*=1.-rubber*.31;
  vec2 drift=(wn.xz*.038+shift*.065)*(1.3-wet);
  vec2 st=clamp(vec2(u.x,1.-u.y)+drift,0.002,.998);
  vec3 mirror=textureLod(reflectionTex,st,mix(2.8,.2,wet)).rgb;
  outgoingLight=outgoingLight*(1.-.58*wet)+mirror*(.03+.97*wet)*f;
  `:''}
  #include <opaque_fragment>`)
 }
}
indirect(roadMat,'road');indirect(stoneMaterial);indirect(paintedSteel);indirect(mat,"street")
// World-space irradiance grid. Four metre cells, RGB bounced light plus openness.
function bake(){
 const n=256,h=16,sz=n*n*h,solid=new Uint8Array(sz),src=new Uint8Array(sz*4)
 const ix=(x,y,z)=>x+n*(y+h*z)
 for(let [x,z,top] of blockers)for(let i=Math.round(x/4)+124;i<Math.round(x/4)+132;i++)
 for(let k=Math.round(z/4)+124;k<Math.round(z/4)+132;k++)for(let j=0;j<min(h,Math.ceil(top/4));j++)solid[ix(i,j,k)]=1
 for(let k=131;k<152;k++)for(let i=125;i<=130;i++)if(i!==127&&i!==128)solid[ix(i,2,k)]=2
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){
 let open=245
 for(let j=h-1;j>=0;j--){
 let p=ix(i,j,k),q=p*4
 if(solid[p]){open=6;continue}
 let sunlit=true
 for(let t=1;t<=13;t++){
 let u=i+Math.round(.52*t),v=j+Math.floor(.315*t),w=k-t
 if(w<0||u>=n||v>=h)break
 if(solid[ix(u,v,w)]){sunlit=false;break}
 }
 const wall=solid[p-1]||solid[p+1]||solid[p-n*h]||solid[p+n*h]
 let energy=(j===0||wall)&&sunlit?1:0
 src[q]=energy*43;src[q+1]=energy*23;src[q+2]=energy*9;src[q+3]=open
 if(wall&&j===0&&((k+i)%7===1)){src[q]+=50;src[q+1]+=24;src[q+2]+=9}
 if(j===1&&k>=131&&k<152&&(i===126||i===129)&&k%3===0){src[q]=125;src[q+1]=61;src[q+2]=21}
 }
 }
 let a=src.slice(),b=src.slice()
 for(let pass=0;pass<5;pass++){
 for(let k=1;k<n-1;k++)for(let j=0;j<h-1;j++)for(let i=1;i<n-1;i++){
 let p=ix(i,j,k);if(solid[p])continue
 let u=4*p,down=j?u-4*n:u
 for(let c=0;c<4;c++){
 let q=u+c
 let sum=a[q-4]+a[q+4]+a[q-n*h*4]+a[q+n*h*4]+a[q+4*n]+a[down+c]
 b[q]=Math.min(255,c===3?sum*.148+src[q]*.112:src[q]*.54+sum*.116)
 }}
 let swap=a;a=b;b=swap
 }
 gField.value?.dispose()
 let t=new T.Data3DTexture(a,n,h,n);t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;gField.value=t
}
const quadScene=new T.Scene(),flatCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
const post=new T.ShaderMaterial({
 depthWrite:false,depthTest:false,
 uniforms:{night,pools,beamDir,carBeam,hdrTex:{value:mainBuffer.texture},zTex:{value:mainBuffer.depthTexture},shadowDepth:{value:null},toLight:{value:sun.shadow.matrix},eye:{value:cam.position},invP:{value:cam.projectionMatrixInverse},toWorld:{value:cam.matrixWorld},sunDir:{value:lightDir},dims:{value:screenDim},quality:{value:1},weatherLight,cloudsUniform},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 vUv;
 uniform sampler2D hdrTex,zTex;
 uniform highp sampler2DShadow shadowDepth;
 uniform float night;uniform vec3 pools[12],beamDir,carBeam;
 uniform mat4 toLight,invP,toWorld;uniform vec3 eye,sunDir;uniform vec2 dims;uniform float quality,weatherLight,cloudsUniform;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 at(vec2 p){vec4 p4=invP*vec4(p*2.-1.,texture2D(zTex,p).x*2.-1.,1.);return p4.xyz/p4.w;}
 vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
 vec3 pt=at(vUv);float depth=length(pt);vec3 ray=normalize(mat3(toWorld)*pt);
 vec2 pixel=1./dims;float jitter=hash(gl_FragCoord.xy);
 vec3 rgb=textureLod(hdrTex,vUv,0.).rgb;
 vec3 dx=dFdx(pt),dy=dFdy(pt);
 float ambient=0.;
 if(depth<100.){
 vec3 normal=normalize(cross(dx,dy));
 vec2 off=vec2(cos(jitter*6.283),sin(jitter*6.283));
 for(int i=0;i<9;i++){
 if(quality<.5&&i>=5)break;
 off=mat2(-.737,-.676,.676,-.737)*off;
 vec3 d=at(vUv+off*pixel*(1.5+float(i)*clamp(35./depth,.75,5.)))-pt;
 ambient+=max(dot(normal,normalize(d))-.13,0.)/(1.+dot(d,d)*2.);
 }
 }
 rgb*=clamp(1.-ambient*(quality>.5?.155:.27),.46,1.);
 float mu=max(dot(ray,sunDir),0.);
 float span=min(depth,61.),scatter=0.;
 vec3 origin=(toLight*vec4(eye,1.)).xyz;
 vec3 slope=(toLight*vec4(ray,0.)).xyz;
 float steps=quality>.5?24.:11.;
 for(float i=0.;i<28.;i+=1.){
 if(weatherLight<.01||i>=steps)break;
 float t=(i+jitter)/steps;
 vec3 samplePos=origin+slope*(span*t*t);
 float lit=texture(shadowDepth,samplePos);
 scatter+=lit*2.*t*exp(-span*t*t*.025);
 }
 float shafts=weatherLight*scatter*span/steps*.0056;
 rgb=rgb*exp(-min(depth,90.)*.0038)+vec3(1.,.685,.34)*shafts*(.12+1.34*pow(mu,10.)+4.2*pow(mu,108.));
 vec3 bloom=vec3(0.);
 if(mu>.94&&weatherLight>.4){
  vec3 localSun=transpose(mat3(toWorld))*sunDir;
  vec2 center=vec2(localSun.x/invP[0][0],localSun.y/invP[1][1])*(-.5/localSun.z)+.5;
  vec2 axis=(vUv-center)*vec2(dims.x/dims.y,1.);
  float r=length(axis);
  float theta=atan(axis.y,axis.x);
  float rays=pow(abs(cos(theta*5.+.35)),36.)*exp(-r*20.);
  if(all(greaterThan(center,vec2(0.)))&&all(lessThan(center,vec2(1.)))&&texture2D(zTex,center).r>.99996)
   rgb+=vec3(1.,.7,.34)*(rays*.84+.16*exp(-r*9.));
 }
 for(float level=2.;level<8.;level++){
 if(quality<.5&&level>=6.)break;
 vec2 u=pixel*exp2(level)*.52;
 vec3 v=textureLod(hdrTex,vUv+u,level).rgb+textureLod(hdrTex,vUv-u,level).rgb+textureLod(hdrTex,vUv+vec2(u.x,-u.y),level).rgb+textureLod(hdrTex,vUv+vec2(-u.x,u.y),level).rgb;
 bloom+=max(vec3(0.),min(vec3(9.),v*.25)-.48);
 }
 rgb+=bloom*(quality>.5?.042:.062);
 rgb=mix(rgb,rgb*vec3(.78,.9,1.05)+vec3(.02,.027,.04),cloudsUniform);
 
 vec2 lens=(vUv-.5)*2.;rgb*=1.-.205*dot(lens,lens);
 vec3 blur=textureLod(hdrTex,vUv,1.).rgb;
 rgb+=clamp((at(vUv).z<0.?texture2D(hdrTex,vUv).rgb-blur:vec3(0.))*.22,-.04,.04);
 // Resolve street lamps and low beams against the visible surface.
 if(night>.5&&depth<110.){
 vec3 world=eye+mat3(toWorld)*pt,n=normalize(mat3(toWorld)*cross(dx,dy));
 vec3 paint=clamp(sqrt(max(rgb,vec3(0.)))*4.,.14,1.);
 float amber=0.;
 for(int i=0;i<12;i++){
 vec3 d=pools[i]-world;
 float fall=max(0.,1.-dot(d,d)/315.);
 amber+=fall*fall*max(0.,dot(n,normalize(d)))*smoothstep(0.,5.,d.y);
 }
 vec3 delta=world-carBeam;
 float f=dot(delta,beamDir),angle=length(delta-f*beamDir)/(1.5+.28*max(0.,f));
 float cone=(1.-smoothstep(.38,1.,angle))*smoothstep(0.,1.6,f)*(1.-smoothstep(20.,72.,f));
 rgb+=paint*(vec3(.63,.32,.097)*amber+vec3(.36,.42,.51)*cone)*(1.-smoothstep(73.,110.,depth));
 }
 rgb=film(max(vec3(0.),rgb)*1.16);
 rgb=mix(vec3(dot(rgb,vec3(.2126,.7152,.0722))),rgb,.91);
 rgb+=vec3(.0018,.0045,.008)*pow(1.-rgb,vec3(3.));
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(jitter-.5)*.009;
 }`
})
const quad=new T.Mesh(new T.PlaneGeometry(2,2),post);quad.frustumCulled=false;quadScene.add(quad)
const clip=[new T.Plane(new V(0,1,0),-.035)]
let localObjects=[],mirrorSkip=[]
let mirrorAge=1,mirrorWidth=0,mirrorHeight=0
const mirrorEye=new V(),mirrorPose=new T.Quaternion()
function draw(){
 let far=distanceOut(cam.position.x,cam.position.z)
 for(let [o,a,b,r] of localObjects)o.visible=abs(cam.position.x-a)<r&&abs(cam.position.z-b)<r
 scene.fog.density=mix(.00195,.00125,smooth(490,900,far))+[0,-.00018,.001,.0037,.013,.0014][options.weather]
 for(let [o,u,v,r] of periphery){
 if(o.material===landMat&&options.quality<2)r=min(r,900)
 o.visible=abs(cam.position.x-u)<r&&abs(cam.position.z-v)<r
 }
 
 renderer.getDrawingBufferSize(screenDim)
 const w=screenDim.x,h=screenDim.y
 mainBuffer.setSize(w,h);const ms=[.26,.55,.82][options.reflectionSize];mirrored.setSize(Math.ceil(w*ms),Math.ceil(h*ms))
 mirrorCam.copy(cam);cam.getWorldDirection(camDir);camDir.y*=-1;mirrorCam.position.y*=-1;mirrorCam.lookAt(camDir.add(mirrorCam.position))
 renderer.shadowMap.autoUpdate=false
 // Reduce reflection passes under load. Refresh immediately on camera cuts.
 let reuse=options.quality===1||options.quality===0&&res<renderScale()*.84
 let skip=reuse&&state==='play'&&mirrorAge===0&&mirrorEye.distanceToSquared(cam.position)<5&&abs(mirrorPose.dot(cam.quaternion))>.9997&&mirrorWidth===w&&mirrorHeight===h
 if((far<700||abs(cam.position.z+100)<265)&&!skip){
 mirrorEye.copy(cam.position);mirrorPose.copy(cam.quaternion);mirrorAge=0;mirrorWidth=w;mirrorHeight=h;renderer.clippingPlanes=clip;ground.forEach(o=>o.visible=false)
 const omitted=mirrorSkip;omitted.length=0
 if(options.quality<2){
 for(let [o,u,v,r] of periphery)if(o.visible&&(o.userData.tier<3||o.userData.tier===4||o.userData.tier===5||o.userData.tier===3&&hypot(u-cam.position.x,v-cam.position.z)>r-370||o.material===landMat&&abs(u-cam.position.x)+abs(v-cam.position.z)>650)){
 o.visible=false;omitted.push(o)
 }
 for(let {m,t} of pool)if(m.visible){
 if(t.range>78**2){m.visible=false;omitted.push(m)}
 else if(t.range>32**2&&m.userData.trim.visible){m.userData.trim.visible=false;omitted.push(m.userData.trim)}
 }
 if(walkers.visible){walkers.visible=false;omitted.push(walkers)}
 }
 renderer.setRenderTarget(mirrored);renderer.render(scene,mirrorCam)
 for(let o of omitted)o.visible=true
 renderer.clippingPlanes=[];ground.forEach(o=>o.visible=true)}else mirrorAge++
 renderer.shadowMap.autoUpdate=true
 renderer.setRenderTarget(mainBuffer);renderer.render(scene,cam)
 post.uniforms.shadowDepth.value=sun.shadow.map.depthTexture
 post.uniforms.quality.value=options.quality===1||options.quality===0&&(mobile||res<renderScale()*.98)?0:1
 renderer.setRenderTarget(null);renderer.render(quadScene,flatCamera)
}
const litWindow=texture(1024,512,(p,w,h)=>{
 p.fillStyle='#1d2729';p.fillRect(0,0,w,h)
 for(let i=0;i<8;i++){
 let x=i*128
 let grad=p.createLinearGradient(0,35,0,h)
 grad.addColorStop(0,'#122335');grad.addColorStop(.25,'#496272');grad.addColorStop(.46,'#304853');grad.addColorStop(1,'#131e28')
 p.fillStyle=grad;p.fillRect(x+3,8,122,h-16)
 p.fillStyle=i%3===0?'#fcd791':'#9eaaad';p.fillRect(x+12,75,105,5)
 for(let j=0;j<14;j++){
 let v=25+Math.random()*100;p.fillStyle=['#192329','#2a3438','#3d4341'][j%3];p.fillRect(x+Math.random()*102,h-v,Math.random()*23,v)}
 for(let y of [123,354]){p.fillStyle='#141c20';p.fillRect(x,y,124,6)}
 }
})
const shop=new T.MeshStandardMaterial({map:litWindow,emissiveMap:litWindow,emissive:0xffd8b2,emissiveIntensity:.82,metalness:.3,roughness:.24})
const notices=['NORTH   /   PIER  08','AUTO   WORKS','EAST    TERMINAL','SALT  &  STEEL','BAY   TRANSIT','MARKET    52']
const brands=notices.map((v,j)=>signage(v,j%2?'#782610':'#123537','#ffe6b0',57))
function frontage(){
 let g=new T.PlaneGeometry(1,1),signs=new Map()
 function panel(x,y,z,w,h,rot,m){
 if(!signs.has(m))signs.set(m,[])
 base.rotation.set(0,rot,0);base.scale.set(w,h,1);base.position.set(x,y,z);base.updateMatrix();signs.get(m).push(base.matrix.clone())
 }
 for(let [u,v] of blockers){
 if(abs(u)>480||abs(v)>480)continue
 let sx=u-Math.floor(u/100)*100<50?-1:1,sz=v-Math.floor(v/100)*100<50?-1:1
 let i=Math.floor(abs(u*3+v*2)/11)%6
 for(let axis of [0,1]){
 let dx=axis?sx:0,dz=axis?0:sz,angle=Math.atan2(dx,dz)
 for(let t of [-8,8])panel(u+dx*15.704+dz*t,2.15,v+dz*15.704+dx*t,15.65,3.68,angle,shop)
 panel(u+dx*16.69,4.81,v+dz*16.69,8.8,1.03,angle,brands[i])
 }
 }
 const port=signage('08      /      PORT DISTRICT','#103030','#ffeac7',52)
 const route=signage('↑    SUNSET BAY     1.2 km','#00554d','#fff9d7',48)
 const pier=signage('PIER   08','#14262b','#f2d7a6',73)
 for(let z of [16,52,88]){
 panel(0,7.88,z+.86,6.45,1.48,0,city?port:route)
 panel(0,7.88,z-.86,6.45,1.48,pi,port)
 }
 for(let z=16;z<=88;z+=12)for(let s of [-1,1])panel(s*10.9,4.8,z+.58,1.08,.45,0,pier)
 for(let [m,ms] of signs){
 let a=new T.InstancedMesh(g,m,ms.length);ms.forEach((q,i)=>a.setMatrixAt(i,q));world.add(a)
 }
 // Break away the railing in short sections at the water's edge.
 flush()
 let promenade=[]

 for(let side of [-1,1]){
 let z=-100+87.82*side
 for(let a=-510;a<=510;a+=3){
 if(bridges.some(b=>abs(a-b)<14))continue
 let piece={slots:[],offset:batches.get(cube)?.length||0,x:a,z}
 let previous=promenade.at(-1)
 if(previous&&a-previous.x===3){previous.next=piece;piece.prev=previous}
 promenade.push(piece);sections.push(piece)
 rail(a-1.54,z,a+1.54,z,.11,piece,1.38);box(0x1d292d,a,.67,z,.135,1.38,.135)
 box(0x43505a,a,1.32,z,3.08,.082,.09);box(0x536269,a,.64,z,3.06,.038,.039)
 if(a%12===0){box(0x2f3b38,a,.34,z+.41*side,.38,.68,.41);box(0xeec36a,a,.69,z+.41*side,.41,.08,.43)}
 }}
 let panels=batches.get(cube);flush()
 for(let p of promenade){
 p.mesh=world.children.at(-1)
 for(let k=p.offset;k<p.offset+(p.x%12===0?5:3);k++)p.slots.push([k,panels[k][0]])
 }
 for(let k=0;k<2;k++)for(let z=15;z<89;z+=4){
 let x=k?11.77:-11.77
 box(0x9e9e94,x,.125,z,.4,.27,3.945)
 if(z%12===3){
 box(0x161b21,x*.959,.028,z,1.05,.033,.81)
 for(let i=-4;i<=4;i++)box(0x586069,x*.959+.115*i,.048,z,.033,.036,.773)
 }
 }
 for(let s of [-1,1])for(let z of [22,34,46,58,70,82]){
 let x=13.8*s
 box(0x786f5f,x,.59,z,1.39,.82,4.7)
 box(0x282826,x,1.01,z,1.29,.15,4.55)
 for(let i=0;i<21;i++)shape(leafCard,i%3===0?0x9ab443:0x52742c,x+sin(i)*.4,1.27+.16*sin(i*2),z+cos(i*2.4)*1.94,1.28,.89+.32*cos(i*4),.88,.33,i,.2)
 }
 for(let x of [-20,24,56,85]){
 streetLamp(x,-11.4,0,1,6.5)
 }
 flush()
}
const rim=new T.PointLight(0xffe9c7,30,11,2),fill=new T.PointLight(0xa8daff,19,10,2)
scene.add(rim,fill)
function fillLight(){
 let menu=state==='menu'
 rim.position.set(car.position.x+(menu?2.7:3.1),car.position.y+3.45,car.position.z+(menu?2.1:-2.1))
 fill.position.set(car.position.x-3.4,car.position.y+2.64,car.position.z+3.8)
 rim.intensity=menu?53:13;fill.intensity=menu?28:14
 if(night.value){rim.intensity*=.38;fill.intensity*=.33}
}

function railway(){
 const parts=new Map(),loc=new T.Object3D()
 function steel(x,y,z,w,h,d,angle=0,finish=paintedSteel,tint=0xe5e3df,rx=0){
  if(!parts.has(finish))parts.set(finish,[])
  loc.position.set(x,y,z);loc.scale.set(w,h,d);loc.rotation.set(rx,0,angle);loc.updateMatrix()
  parts.get(finish).push([loc.matrix.clone(),new T.Color(tint)])
 }
 const gold=0xffad37,white=0xe4dac7
 for(let z=16;z<=88;z+=12){
 for(let s of [-1,1]){
  let x=10.9*s;rail(x,z,x,z,.87)
  steel(x,.72,z,1.41,1.44,1.64,0,stoneMaterial)
  steel(x,4.83,z,.49,7.1,.78)
  for(let k of [-1,1])steel(x,4.85,z+.42*k,.94,7.1,.14)
  for(let y of [1.49,1.78,4.22,6.36,7.95])steel(x,y,z,1.08,.125,1.14)
  for(let y=1.97;y<3.8;y+=.53)steel(x,y,z,1.005,.22,1,0,mat,gold)
  steel(s*8.68,6.3,z,.52,5.9,.53,s*.828)
  for(let k of [-1,1])steel(s*8.68,6.3,z+k*.27,.74,6,.09,s*.828)
  steel(x,6.73,z+2.05,.4,5.06,.42,0,paintedSteel,white,.89)
  steel(x,6.73,z-2.05,.4,5.06,.42,0,paintedSteel,white,-.89)
  for(let i=0;i<7;i++)for(let k of [-1,1])steel(x+k*.327,1.95+i*.88,z+.52,.105,.105,.082)
  steel(6*s,7.71,z,.25,.73,.25)
  steel(6*s,7.36,z,.86,.21,1.05)
  steel(6*s,7.23,z,.71,.088,.92,0,litSteel)
  steel(s*5.7,9.22,z,5.8,.38,12,0,stoneMaterial)
  for(let j of [3.2,5.42,6.81,8.23,10.9]){
   steel(j*s,8.99,z,.285,.66,12)
   steel(j*s,8.69,z,.58,.112,12)
   if(j<8.2)steel(j*s,9.53,z,.1,.24,12)
  }
  for(let k of [9.75,10.18,10.68])steel(s*k,8.24,z,.23,.23,12,0,paintedSteel,0xc29472)
  for(let k of [9.87,10.31])steel(8.51*s,k,z,.075,.075,12)
  for(let k=-5;k<=5;k+=2)steel(8.51*s,9.9,z+k,.086,1.38,.086)
 }
 steel(0,8.53,z,23.3,.85,.39)
 for(let k of [8.09,8.98])steel(0,k,z,23.5,.11,1.18)
 for(let j=-5;j<=5;j+=1.25)steel(0,9.13,z+j,18,.19,.295)
 }
 for(let [m,items] of parts){
 let obj=new T.InstancedMesh(cube,m,items.length);items.forEach(([matrix,c],j)=>{obj.setMatrixAt(j,matrix);obj.setColorAt(j,c)})
 obj.castShadow=obj.receiveShadow=true;world.add(obj)
 }
}

function surface(m,x,y,z,w,d,scale){
 let g=new T.PlaneGeometry(w,d),uv=g.attributes.uv;for(let j=0;j<4;j++)uv.setXY(j,uv.getX(j)*w/scale,uv.getY(j)*d/scale)
 let a=new T.Mesh(g,m);if(m===roadMat||m===sea)ground.push(a);a.rotation.x=-pi/2;a.position.set(x,y,z);world.add(a);a.receiveShadow=true
}
let seed=12,random=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(random()*a.length)]
const facades=[]
for(let k=0;k<6;k++){
 let t=texture(1024,1024,(p,w,h)=>{
 let modern=k<3,brick=['#8e9ca2','#d9d0bd','#536573','#a6654c','#b59c82','#d7c6a8'][k]
 p.fillStyle=brick;p.fillRect(0,0,w,h)
 if(!modern)for(let j=0;j<160;j++)for(let i=0;i<48;i++){p.fillStyle=Math.random()<.5?'#33150822':'#edca8c20';p.fillRect(i*22+(j%2)*11,j*6.4,20,5.5)}
 for(let y=0;y<h;y+=128){
 p.fillStyle='#141c284a';p.fillRect(0,y,w,8);p.fillStyle='#faf7ee99';p.fillRect(0,y+121,w,5)
 for(let x=0;x<w;x+=128){
 let u=x+(modern?3:22),v=y+(modern?4:15),ww=modern?122:84,hh=modern?110:92
 p.fillStyle='#152434';p.fillRect(u,v,ww,hh)
 let g=p.createLinearGradient(0,v,0,v+hh)
 g.addColorStop(0,pick(['#8aafbf','#7093a7','#6287a2','#597787','#97a9af']));g.addColorStop(1,pick(['#22384e','#324a64','#495c72','#355672']))
 p.fillStyle=random()<.035?'#ecd6ac':g;p.fillRect(u+3,v+4,ww-6,hh-8)
 p.fillStyle='#1d2836';p.fillRect(u+ww/2,v,3,hh);p.fillRect(u,v+hh*.31,ww,3)
 p.fillStyle='#f9f6df88';p.fillRect(u+ww/2+3,v,2,hh);p.fillRect(u-3,v+hh,ww+6,4)
 if(random()<.48){p.fillStyle='#161b2452';p.fillRect(u+4,v+5,ww-8,random()*47)}
 if(random()<.34){p.fillStyle='#f8ecbc66';p.fillRect(u+9,v+12,ww*.31,3)}
 }
 }
 })
 facades.push(new T.MeshStandardMaterial({map:t,roughness:k<3?.38:.72,metalness:k<3?.31:.09}))
}
// Use the pane spacing of each facade texture, preserving its mullions.
function litWindows(m,glass){
 let compile=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-windows-'+glass
 m.onBeforeCompile=function(shader,renderer){
 compile.call(this,shader,renderer)
 if(!shader.uniforms.night){
 shader.uniforms.night=night
 shader.fragmentShader='uniform float night;\n'+shader.fragmentShader
 }
 shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 if(night>.5){
 vec2 pane=vMapUv*vec2(${glass?'16.':'8.'},8.),q=fract(pane);
 float r=fract(sin(dot(floor(pane),vec2(45.17,17.23)))*5732.);
 float inset=${glass?'.065':'.19'};
 if(r>.71&&q.x>inset&&q.x<1.-inset&&q.y>.18&&q.y<.87&&abs(q.x-.5)>.018)
 totalEmissiveRadiance+=mix(vec3(.95,.56,.23),vec3(.4,.64,.89),step(.93,r))*(.24+fract(31.*r))*(.45+q.y);
 }`)
 }
}
facades.forEach(m=>{indirect(m,"building");litWindows(m,false)})
function tower(x,z,h){
 blockers.push([x,z,h])
 let mat=h<35&&random()<.76?pick(masonry):facades[Math.floor(random()*3)+(city?3:0)]
 let g=new T.BoxGeometry(31.04,h,31.04),uv=g.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*(masonry.includes(mat)?7:1),uv.getY(j)*Math.round(h/4)/(masonry.includes(mat)?1:8))
 let a=new T.Mesh(g,mat);a.position.set(x,h/2,z);a.receiveShadow=a.castShadow=true;world.add(a)
 for(let s of [-1,1]){
 box(0x172432,x,2,z+s*15.55,30.8,4,.17)
 box(0x203548,x+s*15.55,2,z,.17,4,30.8)
 for(let j=-14;j<=14;j+=4){box(0xadb2af,x+j,2,z+s*15.68,.15,4,.18);box(0xa9a9a2,x+s*15.68,2,z+j,.18,4,.15)}
 }
}
const sea=new T.ShaderMaterial({uniforms:{night,impact:{value:new T.Vector4(0,0,-1,0)},wake:{value:new T.Vector4()},clock:{value:0},seaMirror:{value:mirrored.texture},dims:{value:screenDim}},vertexShader:`varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,fragmentShader:`varying vec3 pos;uniform float clock;
uniform float night;uniform vec4 impact,wake;uniform sampler2D seaMirror;uniform vec2 dims;void main(){vec2 p=pos.xz;float t=clock*.65;
float wave=sin(p.y*4.+sin(p.x*.8+t)+t)+.6*sin(8.*p.y+p.x*.4-t)+.44*cos(p.x*2.+p.y*12.+2.*t);
float f=clamp(1.-normalize(cameraPosition-pos).y*3.+wave*.13,0.,1.);
vec3 c=mix(vec3(.015,.053,.065),vec3(.13,.22,.25),f*f);c+=vec3(.7,.71,.62)*smoothstep(1.72,2.02,wave);
vec2 st=gl_FragCoord.xy/dims;
 vec2 mirrorUV=vec2(st.x+.007*wave,1.-st.y+.029*wave+min(.2,1.5/distance(pos,cameraPosition)));
 float farSea=smoothstep(525.,720.,max(abs(cameraPosition.x),abs(cameraPosition.z)));
 c=mix(mix(c,textureLod(seaMirror,clamp(mirrorUV,.001,.999),2.).rgb,.67),mix(vec3(.006,.155,.202),vec3(.037,.266,.352),f)*(.88+.12*wave)+vec3(.72,.89,.98)*smoothstep(1.65,2.08,wave)*.43,farSea);
 float nearWater=1.-smoothstep(7.,62.,length(pos-cameraPosition));
 vec3 tint=mix(vec3(.009,.086,.117),vec3(.014,.179,.206),.5+.23*wave);
 c=mix(c,tint+.32*c/(1.+c),nearWater*(1.-.84*night));
 c=mix(c,vec3(.65,.65,.62),smoothstep(70.,1160.,length(pos-cameraPosition)));
 c*=mix(vec3(1.),vec3(.19,.29,.41),night);
 float foam=0.;
 if(impact.z>=0.){
 float r=length(p-impact.xy),rad=impact.z*(4.+impact.w*5.)+1.;
 float ring=r-rad+.39*wave;
 foam=exp(-ring*ring*.74)*(1.-smoothstep(0.,3.,impact.z));
 c+=.09*cos(4.*ring)*exp(-abs(ring)*.34)*(1.-impact.z/3.);
 }
 if(abs(wake.w)>.01){
 vec2 offset=p-wake.xy,axis=vec2(sin(wake.z),-cos(wake.z));
 float tail=-dot(offset,axis)*sign(wake.w);
 float across=abs(dot(offset,vec2(axis.y,-axis.x)));
 float edge=across-1.-tail*.35+.2*wave;
 float churn=across-.65-.17*wave;
 foam+=abs(wake.w)*exp(-churn*churn*4.)*smoothstep(1.9,2.9,tail)*(1.-smoothstep(3.,13.,tail))*(1.+.35*sin(tail*7.-clock*16.));
 foam+=abs(wake.w)*exp(-edge*edge*1.7)*smoothstep(-2.,1.,tail)*(1.-smoothstep(1.,13.,tail));
 }
 c+=vec3(.65,.84,.94)*foam*(.52+.26*wave)*(1.-.56*night);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
#include <colorspace_fragment>
}`})

import vehicles from './cars.js'
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
const standard=(color,metalness=.1,roughness=.5)=>new T.MeshStandardMaterial({color,roughness,metalness})
const polished=standard(0xb2b7bc,.87,.21),graphite=standard(0x37393b,.76,.28),caliper=standard(0xce2914,.3,.27)
const coupeParts={},models=[]
const glassMat=new T.MeshPhysicalMaterial({color:0x324655,roughness:.065,metalness:.31,transparent:true,opacity:.83,clearcoat:1,depthWrite:false,side:T.DoubleSide})
const lens=new T.MeshPhysicalMaterial({color:0x7b0303,roughness:.22,metalness:.28,emissive:0xff0a01,emissiveIntensity:.58,clearcoat:1})
const materials={glass:glassMat,lights_red:lens,lights:standard(0x8195a5,.7,.092),trim:standard(0x941904),interior_light:standard(0x282425),grills:standard(0x090a0b),metal:graphite,tire:rubber,brakes:caliper,brake:graphite,wheel:polished,nuts:chrome,centre:standard(0xffb211),yellow_trim:standard(0xfab500),chrome:chrome,leather:standard(0x301b18),leds:lamp,plastic_gray:standard(0x16171a)}
function decodeMesh(buf,off,n,count,scale,uv){
 let stride=uv?8:6,view=new Int16Array(buf,off,n*stride),pos=new Float32Array(n*3),nor=new Float32Array(n*3),tex=new Float32Array(n*2)
 for(let j=0;j<n;j++){
 for(let i=0;i<3;i++){pos[j*3+i]=view[j*stride+i]/scale;nor[j*3+i]=view[j*stride+3+i]/scale}
 if(uv){tex[j*2]=view[j*8+6]/scale;tex[j*2+1]=view[j*8+7]/scale}
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3))
 if(uv)g.setAttribute('uv',new T.BufferAttribute(tex,2))
 off+=view.byteLength
 let ids=n<65536?new Uint16Array(buf,off,count):new Uint32Array(buf.slice(off,off+count*4))
 g.setIndex(new T.BufferAttribute(ids,1));return [g,off+ids.byteLength]
}
function prepareAuto(){
 let [parts,payload]=vehicles[0],off=0,b=unpack(payload)
 for(let [name,root,loc,n,count] of parts){
 let [geo,next]=decodeMesh(b,off,n,count,10240,false);off=next
 coupeParts[name]={geo,root,loc}
 }
 for(let i=1;i<20;i++){
 let [data,bin,...maps]=vehicles[i],buf=unpack(bin)
 let geo=decodeMesh(buf,0,data[1],(buf.byteLength-data[1]*16)/2,30000,true)[0]
 let textures=maps.map((data,j)=>{
 let image=new Image(),t=new T.Texture(image);image.src='data:image/webp;base64,'+data;t.flipY=false;t.anisotropy=4;t.minFilter=T.LinearFilter;t.generateMipmaps=false
 if(j===0)t.colorSpace=T.SRGBColorSpace
 pending.push(image.decode().then(()=>t.needsUpdate=true))
 return t})
 let l=fleet[i][5]
 fleet[i][4]=Math.min(i>=16&&i<=18?2.61:2.27,data[3][0]*l);fleet[i][6]=i===16?4.32:i===18?3.2:l*data[3][2]
 models[i]={geo,textures,axles:data[2],scale:[fleet[i][4]/data[3][0],fleet[i][6]/data[3][2],l]}
 }
}
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import aventador from './avent.js'
const bulls=[]
pending.push(new GLTFLoader().parseAsync(unpack(aventador),'').then(({scene:auto})=>{
 auto.updateMatrixWorld(true)
 auto.traverse(p=>{
 if(!p.isMesh)return
 let g=p.geometry.clone().applyMatrix4(p.matrixWorld).rotateY(pi).scale(.0098,.01,.0098)
 let wheel=p.name.includes('Wheel'),loc=new V()
 if(wheel){g.computeBoundingBox();g.boundingBox.getCenter(loc);g.translate(-loc.x,-loc.y,-loc.z)}
 let m=p.material
 if(p.name.includes('Glass'))m=glassMat
 else{m.map.anisotropy=8;m.roughness=.52;m.metalness=.66;m.clearcoat=wheel?.13:.97;m.clearcoatRoughness=.105;m.side=T.FrontSide}
 bulls.push({g,m,loc,wheel})
 })
}))
function bullPaint(m,c){
 let coat=m.clone()
 coat.onBeforeCompile=s=>{
 s.uniforms.paintTone={value:new T.Color(c)}
 s.fragmentShader='uniform vec3 paintTone;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 baseTone=diffuseColor.rgb;
 float yellow=smoothstep(.03,.18,baseTone.r-baseTone.b)*smoothstep(.015,.11,baseTone.g-baseTone.b);
 diffuseColor.rgb=mix(baseTone,paintTone*(.18+.86*baseTone.r),yellow);
 `).replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 totalEmissiveRadiance+=vec3(2.2,.018,.002)*smoothstep(.12,.54,baseTone.r)*step(baseTone.g,.045)*(1.-yellow);
 `)
 }
 return coat
}

fleet.push(['Lamborghini Aventador','Supercar',395,0xffb500,2.04,4.8,1.18])
const factory=[0xd7350b,0xb71521,0xe0e0db,0x65696d,0xffc032,0xe22439,0x1b83ee,0x9146be,0xfcbe11,0x21242b,0x242635,0x267cc5,0x225339,0x287644,0xdce0e3,0x9a61d3,0xc50b14,0xc91a11,0xad1d21,0x74ca21,0xffb500]
fleet.forEach((a,i)=>a[3]=factory[i]);fleet[0][0]='458 Italia';fleet[0][4]=1.94;fleet[0][5]=4.52;fleet[0][6]=1.22
fleet.push(['Apex R1','Hyper concept',520,0xff3815,2.14,4.92,1.19],['Stratos VT','Flying GT',450,0xc5e9ff,2.14,4.92,1.28])
const manta=fleet.length
fleet.push(['Manta RX','Amphibious GT',385,0x00bac7,2.2,5.17,1.36])
function customize(root,i,shell,scale,dispose){
 let [,kind,,,w,l,h]=fleet[i],bus=i===16||i===18,utility=bus||i===14||i===17,fast=['Sport','Coupe','Muscle'].includes(kind)
 // Cast against the actual coachwork to follow the curvature of the bumper.
 let ray=new T.Raycaster(),mesh=root.children[0]
 mesh.updateMatrixWorld(true)
 let hit=(x,y,s=1)=>{
 ray.set(new V(x,y,s*l),new V(0,0,-s))
 let p=ray.intersectObject(mesh,false)[0]
 return p?.point
 }
 function strip(m,coords,r=.015){
 if(coords.length<2)return
 let g=new T.TubeGeometry(new T.CatmullRomCurve3(coords),coords.length*2,r,6,false)
 dispose.push(g);let obj=new T.Mesh(g,m);root.add(obj)
 }
 function ridge(m,x1,x2,y,s,r,offset=0,sweep=0){
 let pts=[]
 for(let j=0;j<=14;j++){
 let a=j/14,p=hit(mix(x1,x2,a),y+sweep*a*a,s)
 if(p&&abs(p.z)>l*.315){p.z+=s*offset;pts.push(p)}
 }
 strip(m,pts,r)
 }
 function block(m,x,y,z,dx,dy,dz){
 let g=new RoundedBoxGeometry(dx,dy,dz,2,.013);dispose.push(g)
 let o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o)
 }
 let waist=bus?h*.282:i===17?h*.245:fast?h*.475:h*.52
 if(i===16)waist=.62
 for(let s of [-1,1]){
 let left=s*w*.216,right=s*w*.404
 if(i===16){
 let a=hit(s*w*.36,2.52)
 if(a){block(carbon,a.x,a.y,a.z,.21,.47,.088);block(lens,a.x,a.y,a.z+.049,.16,.35,.047)}
 continue
 }
 ridge(carbon,left,right,waist,1,.058,.002,.018)
 ridge(lens,left,right,waist+.017,1,.016,.060,.018)
 ridge(lens,left,right,waist-.023,1,.009,.061,.018)
 ridge(carbon,left,right,waist*.93,-1,.065,0,.028)
 ridge(lamp,left,right,waist*.93,-1,.014,.064,.028)
 if(!utility){
 let p=hit(s*w*.298,.234)
 if(p){
 let g=new T.TorusGeometry(.058,.012,8,22);dispose.push(g)
 let o=new T.Mesh(g,polished);o.position.copy(p);o.position.z+=.044;root.add(o)
 block(rubber,p.x,.233,p.z+.012,.119,.116,.056)
 }}
 }
 if(i!==16){
 let at=hit(0,waist*.69)
 if(at){
 let plate=signage('BS   '+(108+i*17),'#e5e4d7','#14191b',98),g=new T.PlaneGeometry(.49,.123)
 dispose.push(plate.map,plate,g);let o=new T.Mesh(g,plate);o.position.copy(at);o.position.z+=.041;root.add(o)
 block(carbon,0,at.y,at.z+.022,.536,.162,.031)
 }
 ridge(carbon,-w*.372,w*.372,.233,1,.032)
 for(let j=0;j<4;j++)ridge(carbon,-w*.213,w*.213,.27+.039*j,-1,.021,.006)
 }else{
 let at=hit(0,h*.63)
 if(at){
 let m=signage('16   CROWN','#0f1411','#ffab42'),g=new T.PlaneGeometry(1.42,.34);dispose.push(m.map,m,g)
 let o=new T.Mesh(g,m);o.position.copy(at);o.position.z+=.045;root.add(o)
 }
 for(let j=0;j<3;j++)block(chrome,w*.38,.84,.456*l-j*.42,.039,1.68,.039)
 block(chrome,w*.38,1.67,.413*l,.042,.044,1.02)
 }
}

// Bake body trim once per model and batch static metalwork by finish.
const coachwork=new Map()
function combineParts(parts){
 let gs=parts.map(p=>{
 p.updateMatrix()
 let g=p.geometry.index?p.geometry.toNonIndexed():p.geometry.clone()
 g.applyMatrix4(p.matrix)
 return g
 })
 let out=mergeGeometries(gs);gs.forEach(g=>g.dispose());return out
}
function detailTraffic(root,i,shell,scale,dispose){
 if(!coachwork.has(i)){
 let pieces=[],mats=new Map()
 customize(root,i,shell,scale,pieces)
 for(let p of root.children.slice(1)){
 if(!mats.has(p.material))mats.set(p.material,[])
 mats.get(p.material).push(p);root.remove(p)
 }
 coachwork.set(i,[...mats].map(([m,parts])=>[m,combineParts(parts)]))
 pieces.filter(o=>o.isBufferGeometry).forEach(o=>o.dispose())
 }
 const brake=lens.clone(),trim=new T.Group()
 brake.emissiveIntensity=1.12;dispose.push(brake)
 for(let [m,g] of coachwork.get(i)){
 let part=new T.Mesh(g,m===lens?brake:m)
 part.receiveShadow=true;trim.add(part)
 }
 root.add(trim)
 root.userData.trim=trim;root.userData.brake=brake
}
function animateTraffic(m,v,braking,dt,curve=0){
 let {trim,wheels,brake}=m.userData
 let depth=cam.position.distanceToSquared(m.position)
 trim.visible=depth<82**2
 brake.emissiveIntensity=braking?5.8:1.12
 for(let w of wheels){
 w.visible=depth<132**2
 if(!w.visible)continue
 w.rotation.order='YXZ';w.rotation.x-=v*dt/max(.2,w.position.y)
 w.rotation.y=w.position.z<0?-curve:0
 for(let k=1;k<w.children.length;k++)w.children[k].visible=depth<64**2
 }
}
// Local pedestrians follow the perimeter of continuous pavement.
const walkers=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({roughness:.78}),4800)
walkers.castShadow=walkers.receiveShadow=true;walkers.frustumCulled=false;walkers.count=0;scene.add(walkers)
const crowd=[]
function residents(){
 crowd.length=0
 for(let path of pedestrians){let [a,b]=path[0];
 for(let i=0;i<2;i++)crowd.push({a,b,path,phase:random()*296,pace:(.9+random()*.62)*(i%2?1:-1),scale:.9+random()*.15,skin:pick([0xb67954,0xeeb990,0x814d31,0xc48862,0x633927]),hair:pick([0x2d221d,0x52412d,0x281f1d,0x9f794d]),jacket:pick([0x373d49,0x1a3348,0x9e4134,0x3c6255,0xd6ab75,0xd7d4cb,0x26212a]),pants:pick([0x202934,0x304159,0x50463f,0x19191d]),bag:i%3===0})
 }
}
const skinTone=new T.Color()
const footPaths=new Map()
function indexCrowd(){
 footPaths.clear()
 for(let p of crowd){
 let [u,v]=p.path[p.path.length>>1]
 register(footPaths,[u,v,p],40)
 }
}
function walkPose(p){
 let path=p.path,span=path.length-1,q=(p.phase+max(0,time)*abs(p.pace)/3)%(2*span),pos=q>span?2*span-q:q
 let j=min(span-1,Math.floor(pos)),[u,v]=path[j],[cx,cz]=path[j+1]
 p.x=mix(u,cx,pos-j);p.z=mix(v,cz,pos-j);p.angle=Math.atan2(cx-u,cz-v)+(q>span?pi:0)
 if(p.dodgeUntil>time){
 let s=smooth(0,.35,2.4-(p.dodgeUntil-time))*smooth(0,.75,p.dodgeUntil-time)
 p.x+=p.avoidX*s;p.z+=p.avoidZ*s
 }
}
function streetContact(oldX,oldZ){
 if(y>1.45||flight||afloat)return
 let nearby=footPaths.get(key(x,z))
 if(!nearby)return
 let u=sin(heading),v=-cos(heading),l=fleet[idx][5]*.5,w=fleet[idx][4]*.5+.22
 let dist=(x-oldX)*u+(z-oldZ)*v
 for(let entry of nearby){
 let p=entry[2]
 if(p.down||time<p.safeUntil)continue
 walkPose(p)
 let dx=p.x-x,dz=p.z-z,along=dx*u+dz*v,side=dx*(-v)+dz*u
 if(abs(side)<w&&along>=-l-.18-max(0,dist)&&along<=l+.18-min(0,dist)&&abs(speed)>1.2){
 let force=abs(speed),dir=Math.sign(speed)
 p.down={at:time,a:p.x,b:p.z,ang:heading+(dir>0?0:pi),dead:force>=12.5,range:clamp(force*.17,.85,6),side:Math.sign(side||1)}
 p.dodgeUntil=0;speed*=.96;crashSound('wood',min(12,force*.35));continue
 }
 if(p.dodgeUntil>time||abs(side)>4.2||abs(along)>21)continue
 if(sounding()||speed>6&&along>l&&along<speed*.72+l){
 let k=Math.sign(side||1)*1.75
 if(valid(p.x-v*k,p.z+u*k)){p.avoidX=-v*k;p.avoidZ=u*k;p.dodgeUntil=time+2.4}
 }
 }
}
function resetCrowd(){
 for(let p of crowd){p.down=null;p.dodgeUntil=p.safeUntil=0}
}

function walk(){
 let n=0
 if(cam.position.y>145){walkers.visible=false;return}
 for(let p of crowd){
 if(abs(p.a-cam.position.x)>126||abs(p.b-cam.position.z)>126)continue
 let hit=p.down,angle=0,hop=0
 if(hit&&!hit.dead&&time-hit.at>3.1){hit=p.down=null;p.safeUntil=time+1.5}
 if(!hit)walkPose(p)
 let a=p.x,b=p.z,ang=p.angle
 if(hit){
 let age=max(0,time-hit.at),f=1-(1-clamp(age/.65,0,1))**2,rise=hit.dead?0:smooth(2.1,3.1,age)
 let dist=hit.range*f*(1-rise)
 angle=pi*.5*(1-rise)*smooth(0,.54,age)
 hop=sin(pi*clamp(age/.64,0,1))*min(.79,hit.range*.17)
 ang=hit.ang
 a=hit.a+dist*(sin(ang)+hit.side*.42*cos(ang));b=hit.b+dist*(-cos(ang)+hit.side*.42*sin(ang))
 }
 let dist2=(a-cam.position.x)**2+(b-cam.position.z)**2
 if(dist2>86**2||n>4750)continue
 let detail=dist2<43**2||options.quality>=2
 let s=sin(ang),c=cos(ang),f=p.scale,t=hit?.18:time*abs(p.pace)*4.65+p.phase,bob=.025*cos(2*t)
 let ca=cos(angle),sa=sin(angle),floor=altitude(a,b)+(hit&&onTarmac(a,b)?.10:.24)+hop+.20*sa
 function limb(color,l,h,d,w,r,z,rot=0){
 let forward=d*ca-h*sa
 base.position.set(a+f*(c*l+s*forward),floor+(h*ca+d*sa)*f,b+f*(-s*l+c*forward))
 base.rotation.set(rot-angle,ang,0,'YXZ');base.scale.set(w*f,r*f,z*f);base.updateMatrix()
 walkers.setMatrixAt(n,base.matrix);walkers.setColorAt(n++,skinTone.setHex(color))
 }
 limb(p.pants,0,.91+bob,0,.176,.15,.119)
 limb(p.jacket,0,1.205+bob,0,.205,.337,.141)
 if(detail)limb(p.skin,0,1.505+bob,.019,.066,.1,.069)
 limb(p.skin,0,1.648+bob,.037,.099,.132,.107)
 limb(p.hair,0,1.715+bob,.01,.108,.098,.118)
 if(detail)limb(p.skin,0,1.637+bob,.143,.023,.031,.026)
 if(p.bag)limb(0x5a4839,0,1.22+bob,-.15,.167,.228,.095)
 for(let sign of [-1,1]){
 let swing=sin(t)*sign,thigh=-swing*.47-.12,shin=thigh+.19+.47*max(0,sign*cos(t)),knee=.91+bob-.43*cos(thigh),d=-.43*sin(thigh)
 if(!detail){
 limb(p.pants,sign*.092,.5+bob,-.37*sin(thigh),.082,.49,.087,thigh)
 limb(p.jacket,sign*.202,1.13+bob,swing*.1,.073,.326,.081,swing*.36)
 continue
 }
 limb(p.pants,sign*.093,.91+bob-.213*cos(thigh),d*.5,.086,.269,.099,thigh)
 limb(p.pants,sign*.093,knee-.21*cos(shin),d-.21*sin(shin),.069,.251,.078,shin)
 limb(0x222124,sign*.093,max(.05,knee-.43*cos(shin)),d-.43*sin(shin)+.049,.074,.065,.145)
 let arm=swing*.37+.11,elbow=1.39+bob-.303*cos(arm),az=-.303*sin(arm)
 limb(p.jacket,sign*.205,1.39+bob-.15*cos(arm),az*.5,.068,.194,.077,arm)
 limb(p.jacket,sign*.211,elbow-.124*cos(arm-.42),az-.124*sin(arm-.42),.055,.157,.062,arm-.42)
 limb(p.skin,sign*.211,elbow-.28*cos(arm-.42),az-.28*sin(arm-.42),.044,.073,.046)
 }
 }
 walkers.count=n;walkers.visible=n>0
 if(n){
 walkers.instanceMatrix.addUpdateRange(0,n*16);walkers.instanceColor.addUpdateRange(0,n*3)
 walkers.instanceMatrix.needsUpdate=walkers.instanceColor.needsUpdate=true
 }
}

const wheelCache=new Map(),wheelFinish=new T.MeshStandardMaterial({vertexColors:true,metalness:.51,roughness:.43})
// Original concept bodies. Loft longitudinal stations over sculpted half sections.
function concept(root,c,jet,wheels,dispose,marine){
 const pods=root.userData.pods=[],pumps=root.userData.pumps=[]
 const own=o=>(dispose.push(o),o),paint=own(glossy.clone()),ink=own(standard(0x080e18,.47,.26)),rubber=own(standard(0x111217,.02,.73))
 paint.color.setHex(c);paint.metalness=.51;paint.roughness=.19
 const glass=own(new T.MeshPhysicalMaterial({color:0x081628,metalness:.55,roughness:.105,clearcoat:1,envMapIntensity:1.23}))
 const led=own(new T.MeshBasicMaterial({color:jet?0x62ffff:0xe1faff})),red=own(new T.MeshBasicMaterial({color:0xff1235}))
 const accent=own(standard(jet?0x00e7ff:0xffaa32,.52,.22))
 const sides=[-1,1],wings=root.userData.wings=[],tail=root.userData.tail=new T.Group()
 root.add(tail)
 function put(g,m,x=0,y=0,z=0,p=root){
 let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
 }
 function bar(m,x,y,z,w,h,d,p){return put(new T.BoxGeometry(w,h,d),m,x,y,z,p)}
 function line(m,r,points,p){
 let path=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
 return put(new T.TubeGeometry(path,points.length*6,r,7,false),m,0,0,0,p)
 }
 function surface(m,n,k,point,p){
 let verts=[],uv=[],ids=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
 verts.push(...point(i/n,j/k));uv.push(i/n,j/k)
 let a=i*(k+1)+j,b=a+k+1
 if(i<n&&j<k)ids.push(a,b,a+1,b,b+1,a+1)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ids);g.computeVertexNormals();put(g,m,0,0,0,p)
 }
 const ax=1.48
 // Manta RX: a shallow V keel between two spray rails and a wraparound canopy.
 if(marine){
 const ceramic=own(standard(0xe6eee9,.32,.24)),copper=own(standard(0xff6121,.48,.21))
 function loft(m,stations){
 let path=new T.CatmullRomCurve3(stations.map(([z,w,y])=>new V(z,w,y)))
 let height=new T.CatmullRomCurve3(stations.map(([z,w,y,h])=>new V(z,h,0)))
 surface(m,64,48,(t,u)=>{
 let {x:z,y:w,z:y}=path.getPoint(t),a=u*pi*2
 let round=v=>Math.sign(v)*abs(v)**.68
 return [w*round(sin(a)),y+height.getPoint(t).y*round(cos(a)),z]
 })
 }
 loft(ink,[[-2.59,.01,.51,.01],[-2.11,.7,.42,.21],[-1,.81,.34,.23],[1.6,.8,.33,.21],[2.38,.88,.42,.22],[2.41,.01,.4,.01]])
 loft(paint,[[-2.61,.01,.56,.01],[-2.39,.63,.546,.122],[-1.59,.98,.653,.181],[-.53,1,.655,.168],[.57,1.005,.658,.184],[1.45,1.053,.674,.21],[2.28,.974,.622,.186],[2.4,.91,.62,.142],[2.41,.01,.637,.01]])
 loft(glass,[[-1.48,.01,.78,.01],[-1.14,.58,.838,.075],[-.32,.759,1.015,.287],[.47,.749,1.036,.292],[1.29,.62,.903,.135],[1.88,.05,.83,.01]])
 loft(ceramic,[[-.35,.01,1.29,.003],[-.12,.402,1.314,.022],[.48,.449,1.328,.027],[.95,.27,1.232,.024],[1.1,.01,1.17,.005]])
 bar(ink,0,.578,2.4,1.796,.248,.073)
 bar(red,0,.679,2.443,1.72,.034,.025)
 bar(led,0,.576,2.444,.26,.024,.019)
 for(let s of sides){
 line(ceramic,.037,[[s*.02,.572,-2.59],[s*.73,.618,-2.32],[s*1.009,.681,-1.65],[s*1.005,.683,-.65],[s*1.018,.679,.73],[s*1.076,.717,1.57],[s*.941,.718,2.36]])
 line(ink,.045,[[s*.04,.552,-2.59],[s*.594,.594,-2.41],[s*.898,.653,-2.103],[s*.987,.689,-1.86]])
 line(led,.022,[[s*.155,.563,-2.594],[s*.573,.605,-2.446],[s*.871,.649,-2.19],[s*.954,.684,-2.02]])
 line(copper,.024,[[s*.23,.67,-2.21],[s*.34,.822,-1.625],[s*.44,.862,-1.236]])
 line(paint,.042,[[s*.76,.806,-.82],[s*.739,1.126,-.21],[s*.57,1.273,.15],[s*.68,1.18,.67],[s*.93,.883,1.512],[s*.958,.797,2.165]])
 line(ink,.034,[[s*.76,.823,-.59],[s*.96,.949,-.665],[s*1.045,.948,-.69]])
 put(new T.SphereGeometry(1,18,12),ceramic,s*1.055,.949,-.696).scale.set(.129,.053,.091)
 // Side floats travel outboard as the wheels fold into their arches.
 let pod=new T.Group();root.add(pod);pods.push(pod)
 pod.position.set(s*.922,.416,0)
 for(let [m,h,r,d] of [[ink,-.059,.17,.994],[paint,.038,.153,1.012],[ceramic,.112,.079,.978]]){
 put(new RoundedBoxGeometry(.324,r,d*1.96,5,.077),m,0,h,0,pod)
 }
 line(copper,.022,[[s*.141,.028,-.951],[s*.166,.028,0],[s*.141,.028,.951]],pod)
 for(let z of [-.59,.59])bar(graphite,-s*.18,0,z,.49,.091,.137,pod)
 for(let k=0;k<6;k++)bar(ink,s*.329,.886-.011*k,1.569+k*.1,.575,.034,.062).rotation.x=.1
 let fin=new T.Shape()
 fin.moveTo(1.13,.79);fin.lineTo(2.053,1.198);fin.lineTo(2.245,1.18);fin.lineTo(2.353,.727);fin.closePath()
 put(new T.ExtrudeGeometry(fin,{depth:.066,bevelThickness:.012,bevelSize:.014,bevelSegments:3}),paint,s*.873,0,0).rotation.y=-pi/2
 line(copper,.021,[[s*.873,.853,1.255],[s*.873,1.19,2.05],[s*.873,1.187,2.223]])
 line(red,.018,[[s*.885,.67,2.417],[s*.875,.864,2.342],[s*.863,1.114,2.27]])
 // Twin steerable jet outlets under the transom.
 let pump=new T.Group();root.add(pump);pumps.push(pump);pump.position.set(s*.655,.406,2.335)
 put(new T.CylinderGeometry(.196,.228,.36,40),graphite,0,0,0,pump).rotation.x=pi/2
 put(new T.CylinderGeometry(.155,.155,.026,40),ink,0,0,.18,pump).rotation.x=pi/2
 for(let [m,r] of [[polished,.19],[led,.15]])put(new T.TorusGeometry(r,.012,8,40),m,0,0,.197,pump)
 for(let k=-2;k<=2;k++)bar(graphite,0,k*.047,.2,.255-abs(k)*.034,.012,.021,pump)
 for(let z of [-ax,ax]){
 line(paint,.068,Array.from({length:21},(_,j)=>[s*.985,.385+.487*sin(pi*j/20),z+.496*cos(pi*j/20)]))
 }
 }
 }
 if(!marine){
 // Cross sections run from left sill over the shoulder to the right sill.
 const profile=new T.CatmullRomCurve3([[-2.43,.76,.41],[-2.23,.955,.535],[-1.6,1.046,.625],[-.76,.989,.683],[0,.934,.74],[.91,1.03,.756],[1.51,1.078,.76],[2.06,1.04,.716],[2.37,.953,.67]].map(a=>new V(...a)))
 function deck(t,u){
 let {x:z,y:w,z:h}=profile.getPoint(t),a=abs(u),s=Math.sign(u),q=abs(abs(z)-ax)
 let arch=.396+Math.sqrt(max(0,.461**2-q*q)),lip=q<.461?arch:.15
 let crest=max(h+.02,arch+.036),edge=max(h-.055,lip+.03)
 let pts=[[0,h],[.36,h+.01],[.57,h-.023],[.72,crest-.038],[.86,crest],[.96,crest-.024],[1,edge],[.987,edge*.52+lip*.48],[.94,lip]]
 let [xx,yy]=pts[Math.round(a*8)]
 return [s*xx*w,yy,z+(.19*(1-t)**8-.13*t**8)*a*a]
 }
 surface(paint,144,16,(t,u)=>deck(t,2*u-1))
 bar(ink,0,.298,0,1.48,.34,4.51)
 bar(ink,0,.266,-2.294,1.52,.244,.211)
 bar(ink,0,.385,2.24,1.84,.474,.19)
 bar(ink,0,.55,2.312,1.82,.189,.106)
 bar(paint,0,.646,2.326,1.77,.063,.086)
 for(let s of sides){
 // Recessed ducts, splitter, illuminated blade stacks and sill.
 bar(ink,.815*s,.28,-2.185,.34,.35,.23).rotation.y=-s*.31
 line(ink,.053,[[0,.135,-2.46],[s*.66,.145,-2.395],[s*.98,.145,-2.23],[s*1.01,.154,-1.96]])
 line(paint,.046,[[.35*s,.155,-2.392],[.59*s,.34,-2.394],[.8*s,.46,-2.306],[.95*s,.46,-2.17]])
 for(let j=0;j<3;j++)line(led,.012,[[s*.48,.405+j*.038,-2.389+j*.026],[s*.774,.472+j*.031,-2.307+j*.024],[s*.958,.537+j*.032,-2.126+j*.045]])
 for(let j=0;j<5;j++)bar(graphite,s*(.09+j*.073),.244,-2.405,.016,.156,.057).rotation.z=-s*.32
 bar(ink,s*.92,.18,0,.18,.119,2.12)
 line(accent,.014,[[s*1.01,.166,-1],[s*1.012,.174,.5],[s*1.034,.319,.965]])
 line(paint,.045,[[s*.984,.537,-.97],[s*.951,.451,-.41],[s*.943,.308,.32],[s*1.01,.33,.92]])
 line(ink,.012,[[s*.976,.608,-.858],[s*.936,.56,.196],[s*.976,.575,.6],[s*.934,.334,.394]])
 // Flush side scoops follow the door crease.
 surface(ink,8,4,(t,u)=>{
 let j=s>0?u:1-u
 return [s*(.971+.065*t),.311+.29*j,.238+.687*t+.26*j*(1-t)]
 })
 line(ink,.022,[[s*.975,.319,.25],[s*.998,.451,.39],[s*1.012,.602,.507],[s*1.038,.608,.91]])
 for(let j=0;j<4;j++)bar(graphite,s*1.041,.351+j*.068,.815,.012,.019,.32).rotation.x=.25
 line(ink,.023,[[s*.755,.737,-.608],[s*.937,.83,-.67],[s*1.007,.85,-.66]])
 put(new T.SphereGeometry(1,18,10),paint,s*1.013,.86,-.676).scale.set(.107,.05,.095)
 line(red,.022,[[0,.575,2.373],[s*.53,.575,2.373],[s*.884,.598,2.37],[s*.937,.592,2.201]])
 for(let j=0;j<8;j++)bar(red,s*(.451+j*.057),.493,2.359,.026,.081,.019).rotation.z=-s*.47
 for(let j=0;j<4;j++)bar(graphite,s*(.058+j*.122),.182,2.29,.024,.155,.334).rotation.x=-.14
 let nozzle=put(new T.CylinderGeometry(.127,.117,.25,36,1,true),graphite,s*.697,.316,2.33)
 nozzle.rotation.x=pi/2
 put(new T.TorusGeometry(.113,.012,8,40),jet?led:polished,s*.697,.316,2.453)
 if(!jet)bar(ink,s*.583,.802,1.988,.05,.317,.099,tail).rotation.x=.36
 }
 }
 for(let s of sides){
 for(let z of [-ax,ax]){
 let wheel=new T.Group();root.add(wheel);wheels.push(wheel);wheel.position.set(s*.884,.393,z)
 function disk(m,r,w,x){
 put(new T.CylinderGeometry(r,r,w,56),m,x*s,0,0,wheel).rotation.z=pi/2
 }
 disk(rubber,.393,.296,0);disk(graphite,.304,.023,.15);disk(ink,.278,.026,.153);disk(polished,.22,.014,.164)
 for(let [r,x,m] of [[.366,.137,rubber],[.292,.162,polished],[.274,.17,accent]]){
 put(new T.TorusGeometry(r,r>.35?.024:.007,8,56),m,s*x,0,0,wheel).rotation.y=pi/2
 }
 for(let j=0;j<10;j++){
 let a=pi*j/5
 bar(j%2?graphite:polished,s*.182,.163*cos(a),.163*sin(a),.027,j%2?.244:.265,.033,wheel).rotation.x=a+.21*s
 }
 disk(ink,.085,.046,.18);disk(accent,.042,.028,.199)
 let arch=[]
 for(let j=0;j<=18;j++){let a=pi*j/18;arch.push([s*(z<0?1.022:1.055),.393+.45*sin(a),z+.45*cos(a)])}
 line(ink,.022,arch)
 }
 if(jet){
 let wing=new T.Group();wings.push(wing);root.add(wing);wing.position.set(s*.72,.849,.31)
 surface(paint,14,14,(t,u)=>[s*t*2.62,.17*t*t+.082*sin(pi*u),-.51+1.73*t+(1.89-1.51*t)*(s>0?1-u:u)],wing)
 line(ink,.044,[[0,0,-.51],[s*1.31,.043,.355],[s*2.62,.17,1.22],[s*2.62,.17,1.6]],wing)
 line(led,.021,[[0,0,1.38],[s*1.31,.042,1.49],[s*2.62,.17,1.6],[s*2.67,.42,1.69]],wing)
 // Ducted lift fans mounted in the two swept wing panels.
 let hub=new T.Group();hub.position.set(s*1.01,.146,.621);hub.rotation.z=s*.055;wing.add(hub)
 function fanRing(r,tint,thick){
 put(new T.TorusGeometry(r,thick,8,48),tint,0,.014,0,hub).rotation.x=pi/2
 }
 put(new T.CylinderGeometry(.46,.443,.15,48),ink,0,-.072,0,hub)
 fanRing(.433,graphite,.042);fanRing(.385,led,.012);fanRing(.121,polished,.016)
 for(let j=0;j<16;j++){
 let a=j*pi/8
 bar(graphite,.25*cos(a),.012,.25*sin(a),.264,.018,.062,hub).rotation.y=-a+.35
 }
 put(new T.CylinderGeometry(.086,.109,.046,24),accent,0,.022,0,hub)
 line(ink,.012,[[s*1.58,.134,.65],[s*2.45,.189,1.25],[s*2.46,.178,1.54]],wing)
 line(ink,.019,[[s*.29,.055,1.335],[s*1.52,.126,1.428],[s*2.49,.166,1.51]],wing)
 const fin=new T.Shape()
 fin.moveTo(1.17,.737);fin.lineTo(1.971,1.268);fin.lineTo(2.19,1.268);fin.lineTo(2.079,.712);fin.closePath()
 put(new T.ExtrudeGeometry(fin,{depth:.046,bevelThickness:.009,bevelSize:.012,bevelSegments:2}),paint,s*.83,0,0).rotation.y=-pi/2
 line(led,.014,[[s*.83,1.26,1.985],[s*.83,1.26,2.203],[s*.83,.796,2.1]])
 line(led,.014,[[0,.445,2.373],[s*.398,.445,2.373],[s*.507,.568,2.37]])

 }
 }
 if(!marine){
 // Tinted teardrop canopy and exposed roof spine.
 function canopy(t,u){
 let f=sin(pi*t)**.83,w=.55+.24*f,h=(jet?.565:.49)*f
 return [u*w,.674+.061*t+h*(1-.25*u*u-.75*abs(u)**7),-1.277+(jet?2.76:2.93)*t]
 }
 surface(glass,48,36,(t,u)=>canopy(t,u*2-1))
 for(let a of [-.81,.81])line(paint,.031,Array.from({length:19},(_,j)=>canopy(j/18,a)))
 surface(paint,24,12,(t,u)=>{let [x,y,z]=canopy(.407+t*.222,(2*u-1)*.82);return [x,y+.012,z]})
 for(let j=0;j<7;j++)bar(ink,0,.912-j*.025,1.298+.103*j,1.06,.034,.087).rotation.x=.21
 if(jet){
 bar(ink,0,1.213,2.071,1.71,.043,.194,tail)
 bar(led,0,1.215,2.17,1.71,.019,.019,tail)
 }else{
 bar(ink,0,.945,2.092,2.037,.054,.26,tail).rotation.x=-.085
 bar(paint,0,.967,2.192,2.05,.035,.057,tail)
 bar(red,0,.933,2.228,.585,.016,.018,tail)
 }
 }
 // Batch static geometry by finish within each independently animated assembly.
 for(let p of [root,tail,...pods,...pumps,...wings,...wheels,...wings.flatMap(w=>w.children.filter(v=>v.isGroup))]){
 let groups=new Map()
 for(let o of p.children.filter(v=>v.isMesh)){
 if(!groups.has(o.material))groups.set(o.material,[])
 groups.get(o.material).push(o)
 }
 for(let [m,parts] of groups){
 let g=own(combineParts(parts));for(let o of parts){p.remove(o);o.geometry.dispose()}
 let mesh=put(g,m,0,0,0,p);mesh.castShadow=mesh.receiveShadow=true
 }
 }
}

function vehicle(i,c,simple=false){
 if(simple&&i===0){i=2;c=factory[i]}
 let root=new T.Group(),wheels=[],wheelGroups={},dispose=[]
 function add(g,m,parent=root){
 let mesh=new T.Mesh(g,m);mesh.castShadow=m!==glassMat;mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 if(i>=21){concept(root,c,i===22,wheels,dispose,i===manta)}else if(i===20){
 for(let {g,m,wheel,loc} of bulls){
 let mat=wheel||m===glassMat?m:bullPaint(m,c)
 if(mat!==m)dispose.push(mat)
 let p=add(g,mat);p.position.copy(loc);if(wheel)wheels.push(p)
 }
 }else if(i===0){
 let paint=glossy.clone();paint.color.setHex(c);paint.roughness=.21;paint.metalness=.39;paint.clearcoatRoughness=.085;dispose.push(paint)
 for(let [name,{geo,root:key,loc}] of Object.entries(coupeParts)){
 let parent=root
 if(key.startsWith('wheel_')){
 if(!wheelGroups[key]){
 let p=new T.Group();p.position.set(...loc);root.add(p);wheels.push(p);wheelGroups[key]=p
 }
 parent=wheelGroups[key]
 }
 let mat=name==='body'?paint:name.startsWith('rim_')?polished:materials[name.split('.')[0]]||carbon
 add(geo,mat,parent)
 }
 }else{
 let {geo,textures:[map,orm,nor],axles,scale}=models[i]
 let shell=new T.MeshPhysicalMaterial({map,metalnessMap:orm,roughnessMap:orm,normalMap:nor,normalScale:new T.Vector2(.12,.12),metalness:.62,roughness:.73,clearcoat:.84,clearcoatRoughness:.19})
 let targetColor=new T.Color(c)
 shell.onBeforeCompile=s=>{
 s.uniforms.enamel={value:targetColor};s.uniforms.recoat={value:c===factory[i]?0:1}
 s.fragmentShader='uniform vec3 enamel;uniform float recoat;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 orig=diffuseColor.rgb;
 float peak=max(max(orig.r,orig.g),orig.b),base=min(min(orig.r,orig.g),orig.b);
 float mask=smoothstep(.035,.23,peak)*max(smoothstep(.028,.19,peak-base),smoothstep(.17,.43,base));
 diffuseColor.rgb=mix(orig,enamel*(.26+.95*peak),mask*recoat);
 `).replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 roughnessFactor=clamp(roughnessFactor,.205,.83);
 `)
 }
 dispose.push(shell);add(geo,shell).scale.set(...scale);if(!simple)customize(root,i,shell,scale,dispose);else detailTraffic(root,i,shell,scale,dispose)
 for(let [cy,r,outer] of axles)for(let side of [-1,1]){
 let p=new T.Group();p.position.set(side*outer*scale[0],r*scale[1],-cy*scale[2]);root.add(p);wheels.push(p)
 let rad=r*scale[1],radius=Math.min(r*scale[2],rad)
 if(simple){
 // One mesh per rolling wheel, with painted alloy, rim and tire.
 let key=i*2+(side>0?1:0)
 if(!wheelCache.has(key)){
 let parts=[]
 for(let [size,length,offset,tint] of [[.94,.15,-.055,0x17181a],[.7,.04,.014,0x53555b],[.51,.03,.03,0x9c9fa6],[.21,.04,.04,0x34373e]]){
 let g=new T.CylinderGeometry(radius*size,radius*size,length,20).rotateZ(pi/2).translate(offset*side,0,0)
 let col=new T.Color(tint),rgb=new Float32Array(g.attributes.position.count*3)
 for(let q=0;q<rgb.length;q+=3)col.toArray(rgb,q)
 g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)
 }
 wheelCache.set(key,mergeGeometries(parts))
 }
 add(wheelCache.get(key),wheelFinish,p);continue
 }
 let cyl=(m,sz,length,x)=>{let g=new T.CylinderGeometry(sz,sz,length,44);dispose.push(g);let a=add(g,m,p);a.rotation.z=pi/2;a.position.x=x*side}
 cyl(rubber,radius*.931,.10,-.056);cyl(graphite,radius*.72,.04,-.02)
 cyl(polished,radius*.50,.008,.003)
 let lip=new T.TorusGeometry(radius*.69,.009,7,48);dispose.push(lip);add(lip,polished,p).rotation.y=pi/2
 if(i===16||i===17||i===18||i===14){cyl(polished,radius*.61,.041,.018);cyl(graphite,radius*.265,.05,.039);continue}
 
 let spoke=new T.BoxGeometry(.031,radius*.62,.029),spokes=[];dispose.push(spoke)
 for(let j=0;j<10;j++){
 let a=2*pi*j/10+(j%2===0?.095:-.095),sp=add(spoke,i%2===0?graphite:polished,p)
 spokes.push(sp);sp.position.set(side*.017,radius*.38*cos(a),radius*.38*sin(a));sp.rotation.x=a
 }
 if(simple){
 let rim=combineParts(spokes);dispose.push(rim);spokes.forEach(v=>p.remove(v));add(rim,polished,p)
 }
 cyl(graphite,radius*.21,.032,.021);cyl(polished,radius*.116,.015,.042)
 }
 }
 group=root;ao(fleet[i][4]*1.08,fleet[i][5]);group=null
 root.userData.dispose=dispose;root.userData.wheels=wheels
 scene.add(root);return root
}
function remove(o){scene.remove(o);o.userData.dispose.forEach(m=>m.dispose());let a=o.userData.ao;a.geometry.dispose();a.material.dispose()}

const streets=[-500,-400,-300,-200,-100,0,100,200,300,400,500],bridges=[-400,0,400],ramps=[[4,215],[-389,103,pi/2],[367,97,-pi/2],[-351,-397,pi/2],[-295,-350],[4,-238,pi]]
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function signage(text,bg,fg,size=70){
 let t=texture(512,128,(p,w,h)=>{
 p.fillStyle=bg;p.fillRect(0,0,w,h);p.fillStyle=fg;p.font='bold '+size+'px Arial';p.textAlign='center';p.textBaseline='middle';p.fillText(text,w/2,h/2+3,486)
 })
 return new T.MeshBasicMaterial({map:t})
}

let frond=new T.BufferGeometry()
{
 let v=[],ind=[]
 for(let j=0;j<29;j++){
 let t=j/29,x=t*4.7,y=5*t-6.8*t*t,w=.72*sin(pi*(t+.027))**.65
 for(let s of [-1,1]){
 let k=v.length/3;v.push(x,y,0,x+.17,y+.115-.41*t,0,x+.65,y-w*1.16,s*w,x+.55,y-w*1.37,s*w*.96)
 ind.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k,k+3,k+2,k)
 }}
 frond.setAttribute('position',new T.Float32BufferAttribute(v,3));frond.setIndex(ind.filter((a,i)=>i%12<6));frond.computeVertexNormals()
}
const foliage=new T.IcosahedronGeometry(.5,1)
 let fpos=foliage.attributes.position
 for(let i=0;i<fpos.count;i++){
 let x=fpos.getX(i),y=fpos.getY(i),z=fpos.getZ(i),k=1+.18*sin(x*71+y*18+z*51)
 fpos.setXYZ(i,x*k,y*k,z*k)
 }
 foliage.computeVertexNormals()
const leafCard=new T.PlaneGeometry(1,1)
const leaves=texture(256,256,(p)=>{
 for(let i=0;i<1450;i++){
 let t=Math.random()*6.283,r=Math.sqrt(Math.random())*112
 let a=128+cos(t)*r,b=128+sin(t)*r
 p.fillStyle='hsl(41,30%,'+(35+Math.random()*58)+'%)'
 p.beginPath();p.ellipse(a,b,3.5+Math.random()*6,3+Math.random()*2,t+Math.random(),0,6.283);p.fill()
 }
})
const leafMat=new T.MeshStandardMaterial({map:leaves,side:T.DoubleSide,alphaTest:.39,roughness:.92})
const palmMat=new T.MeshStandardMaterial({roughness:.68,side:T.DoubleSide})
const plots=[],plantMats=new Map(),ratios=[1.4,1.5,1.45,.94,1.3,.45,.47],wind={value:0}
const plants=[10,11,12,15,16,17,18].map((id,k)=>{
 let g=new T.PlaneGeometry(1,1),tex=imageMap(id)
 tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.anisotropy=1
 let mat=new T.MeshStandardMaterial({map:tex,alphaTest:k<3?.23:.32,side:T.DoubleSide,roughness:1,emissiveMap:tex,emissive:0x595957})
 mat.onBeforeCompile=s=>{
 s.uniforms.breeze=wind
 s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 transformed.x+=.011*uv.y*uv.y*sin(breeze*1.7+instanceMatrix[3].x*.7+instanceMatrix[3].z*.24);
 `)
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
 #include <normal_fragment_begin>
 normal=normalize(mat3(viewMatrix)*vec3(.14,1.,.2)+normal*.31);
 diffuseColor.rgb*=.58+.84*vMapUv.y;
 `)
 }
 plantMats.set(g,mat);return g
})
const tuft=new T.PlaneGeometry(1,1)
const bladeMap=texture(512,128,(p)=>{
 let n=36,r=()=>((n=n*16807%2147483647)/2147483647)
 for(let j=0;j<1200;j++){
 let a=r()*512,b=126-r()*20,h=16+r()**2*(73+23*sin(a*.06)),lean=(r()-.5)*39
 let shade=p.createLinearGradient(a,b,a,b-h)
 shade.addColorStop(0,'#34341c');shade.addColorStop(1,['#bab273','#929344','#818d46','#b8bc71'][j%4])
 p.fillStyle=shade;p.beginPath();p.moveTo(a-2,b+20);p.quadraticCurveTo(a-1,b-h*.57,a+lean,b-h);p.quadraticCurveTo(a+3,b-h*.48,a+2,b+20);p.fill()
 }
})
const bladeMat=plantMats.get(plants[0]).clone();bladeMat.map=bladeMat.emissiveMap=bladeMap;bladeMat.onBeforeCompile=plantMats.get(plants[0]).onBeforeCompile;plantMats.set(tuft,bladeMat)
const masonry=[13,14].map(i=>new T.MeshStandardMaterial({map:imageMap(i),roughness:.72}))
const lawn=new T.MeshStandardMaterial({map:imageMap(7),color:0x88a760})
function sprout(x,y,z,i,h){
 let a=random()*pi,c=pick([0xf4ffe5,0xe9edb5,0xe1efde,0xffffff])
 for(let j=0;j<(i>=2?3:2);j++)shape(plants[i],c,x,y+h*.48,z,h*ratios[i],h,1,0,a+pi*j/(i>=2?3:2))
}
function tree(x,z){
 let h=6+random()*6
 if(!city&&random()<.29){
 shape(round,0x775542,x,h/2,z,.38,h,.38)
 for(let j=0;j<11;j++)shape(frond,j%2?0x347338:0x6f9b29,x,h,z,.87+random()*.2,1,1,0,j*2.4,.78*random()-.38)
 }else sprout(x,.2,z,random()>.42?3:4,h)
 sprout(x,.22,z,2,.83+random()*.63)
}
// Urban spine, quays, hillside fans and the south park loop.
const inner=[
 [[-503,0],[-400,0],[-168,0],[0,0],[192,0],[400,0],[503,0]],
 [[-503,-200],[-400,-200],[-245,-200],[0,-200],[210,-200],[400,-200],[503,-200]],
 [[0,-502],[0,-400],[0,-300],[0,-200],[0,0],[0,100],[0,200],[0,286],[-34,380],[0,502]],
 [[-428,-400],[-400,-300],[-400,-200],[-400,0],[-396,78],[-325,166],[-264,212],[-166,232],[0,200]],
 [[400,-502],[432,-408],[465,-298],[400,-200],[400,0],[389,93],[330,180],[300,200],[221,227],[99,330],[45,430],[0,502]],
 [[-503,-400],[-400,-400],[-270,-406],[-113,-395],[0,-400],[156,-400],[325,-419],[400,-400],[503,-400]],
 [[-503,100],[-400,100],[-236,101],[-120,92],[0,100],[135,103],[263,86],[400,100],[503,100]],
 [[-503,-300],[-400,-300],[-272,-310],[-155,-250],[0,-300],[147,-316],[300,-280],[465,-298],[503,-300]],
 [[-503,200],[-410,184],[-325,166],[-236,101],[-168,0]],
 [[-503,300],[-375,302],[-264,212],[-190,156],[-120,92],[-65,0]],
 [[-503,400],[-391,395],[-319,448],[-200,450],[-120,366],[-76,291],[0,286],[119,284],[221,227],[267,154],[263,86],[192,0]],
 [[-503,500],[-391,395],[-375,302],[-325,166]],
 [[-400,502],[-319,448],[-280,341],[-264,212]],
 [[-200,502],[-200,450],[-200,380],[-199,315],[-166,232],[-190,156]],
 [[-100,502],[-120,366],[-199,315],[-280,341],[-375,302]],
 [[100,502],[99,330],[105,215],[133,156],[135,103],[104,0]],
 [[300,502],[300,418],[300,300],[300,200],[402,204],[503,200]],
 [[400,502],[380,390],[426,309],[503,300]],
 [[503,400],[380,390],[300,418],[206,407],[99,330],[0,286]],
 [[503,500],[396,458],[300,418],[200,450],[100,502]],
 [[503,400],[443,367],[426,309],[402,204],[389,93]],
 [[503,300],[426,309],[300,300],[198,327],[119,284],[105,215],[0,200]],
 [[-503,-500],[-400,-464],[-270,-406],[-272,-310],[-245,-200]],
 [[-400,-502],[-400,-400],[-300,-350],[-272,-310]],
 [[-300,-502],[-270,-406],[-170,-337],[-155,-250],[-88,-200]],
 [[-100,-502],[-113,-395],[-170,-337],[-300,-350],[-400,-300]],
 [[200,-502],[156,-400],[147,-316],[210,-200]],
 [[503,-500],[432,-408],[325,-419],[300,-280],[344,-200]],
 [[0,-400],[57,-337],[147,-316],[240,-368],[325,-419]],
 [[205,502],[200,450],[198,327],[221,227]]
]
const downtownStart=55
const panels=['中央通り','深夜食堂','カラオケ','東口駅前','映画館','南風商店','青空市場','東京電気','港ホテル','ゲーム館','ラーメン','銀河劇場'].map((name,i)=>{
 let t=texture(192,896,(p,w,h)=>{
 let fg=['#fff9c0','#ffdd44','#ffffff','#bcffff'][i%4]
 p.fillStyle=['#b91324','#223a69','#aa1653','#00766b','#c43119'][i%5];p.fillRect(0,0,w,h)
 p.lineWidth=6;p.strokeStyle=fg;p.strokeRect(10,10,w-20,h-20)
 p.fillStyle=fg;p.font='900 136px sans-serif';p.textAlign='center';p.textBaseline='middle';p.shadowColor=fg;p.shadowBlur=9
 Array.from(name).forEach((ch,j)=>p.fillText(ch,96,(j+.5)*h/name.length,155))
 })
 let g=new T.BoxGeometry(),m=new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:1.45})
 plantMats.set(g,m);return g
})
const pedestrians=[]
const junctions=[[0,100],[0,200],[0,-400],[0,-300],[-400,-300],[300,300],[300,200]]
let signals=[]
const signalMat=[0xff2c13,0x21ff9c].map(c=>new T.MeshBasicMaterial({color:c,toneMapped:false}))
function crossings(){
 signals=[]
 for(let [x,z] of junctions)for(let axis=0;axis<2;axis++)for(let sign of [-1,1]){
 let dx=axis?sign:0,dz=axis?0:sign
 let setback=z===-300&&x===0?15.2:11.9
 let a=x-dx*17-dz*setback,b=z-dz*17+dx*setback
 let pole=streetLamp(a,b,dz,-dx,6.4,true)
 let u=a+dz*7,v=b-dx*7
 for(let i=0;i<2;i++){
 let o=new T.Mesh(round,signalMat[i])
 o.position.set(u-dx*.23+dz*(i-.5)*.95,6.04,v-dz*.23-dx*(i-.5)*.95)
 o.scale.set(.38,.12,.38);o.rotation.set(pi/2,axis*pi/2,0,'YXZ')
 world.add(o);signals.push({o,axis,i,pole})
 }
 }
 flush()
 for(let line of roadNet.slice(downtownStart)){
 line.lights=[]
 for(let [x,z] of junctions){
 let j=line.findIndex(([u,v])=>hypot(u-x,v-z)<2)
 if(j<1||j>=line.length-1)continue
 let [u,v]=line[j-1],[a,b]=line[j+1]
 line.lights.push({at:j/(line.length-1),axis:Number(abs(a-u)>abs(b-v))})
 }
 }
}
function green(axis){return Number(time%13>=6.5)===axis}

function streetDetails(){
 crossings()
 for(let i=downtownStart;i<roadNet.length;i++){
 let line=roadNet[i]
 for(let k=2;k<line.length-2;k+=2){
 let [a,b]=line[k],[u,v]=line[k+1],l=hypot(u-a,v-b),dx=(u-a)/l,dz=(v-b)/l,rot=Math.atan2(dx,dz)
 if(b< -11&&b> -189)continue
 for(let sign of [-1,1]){
 let x=a+dz*sign*13.1,z=b-dx*sign*13.1
 if(onTarmac(x,z)||z< -9&&z> -191||abs(x)<15&&z>0&&z<95)continue
 if(k%12===2){
 let path=[]
 for(let j=k;j<min(k+11,line.length-1);j++){
 let [xx,zz]=line[j],[nx,nz]=line[j+1],len=hypot(xx-nx,zz-nz)
 xx+=(nz-zz)*sign*12.75/len;zz-=(nx-line[j][0])*sign*12.75/len
 if(onTarmac(xx,zz)||zz< -9&&zz> -191)break
 path.push([xx,zz])
 }
 if(path.length>=5)pedestrians.push(path)
 }
 if(k%14===4&&random()>.35){
 box(0x303a47,x,.55,z,1.45,.76,3.78,0,rot)
 sprout(x,.87,z,2,1.32);sprout(x,.9,z,3,6+random()*4)
 rail(x-dx*1.22,z-dz*1.22,x+dx*1.22,z+dz*1.22,.71,trunkAt(x,z),.98)
 }
 }
 }
 flush()
 }
 for(let [a,b,rot] of [[0,100,0],[0,0,0],[0,200,0],[0,-400,0],[-400,-300,0],[0,-300,0],[300,200,0],[300,300,0]]){
 for(let s of [-1,1])for(let j=-9;j<=9;j+=1.65){
 box(0xeee8db,a+j,.084,b+s*15,.69,.012,3.65)
 box(0xeee8db,a+s*15,.084,b+j,3.65,.013,.69)
 }
 }
 flush()
}

const avenues=[
 [[499,200],[645,211],[807,262],[1010,350],[1180,392],[1358,320],[1520,244],[1630,185],[1780,271]],
 [[499,500],[615,524],[739,574],[903,542],[1018,471],[1170,524],[1326,495],[1478,409],[1700,440],[1860,391]],
 [[655,100],[645,211],[665,310],[720,429],[739,574],[700,725],[600,895]],
 [[1280,815],[1160,698],[1170,524],[1180,392],[1138,258],[1010,186]],
 [[1460,744],[1527,611],[1478,409],[1520,244],[1490,74]],
 [[499,-500],[661,-529],[800,-400],[1020,-300]],
 [[467,-715],[627,-759],[837,-771],[1040,-653],[1215,-713],[1390,-595],[1550,-358]],
 [[-499,300],[-601,293],[-744,205],[-915,139],[-1010,186],[-1082,325],[-1225,453],[-1420,409],[-1560,270],[-1610,130],[-1720,0]],
 [[-499,500],[-599,505],[-720,429],[-900,324],[-1082,325],[-1280,270],[-1420,161],[-1520,55]],
 [[-655,100],[-744,205],[-755,322],[-720,429],[-820,571],[-1020,640],[-1160,583],[-1225,453],[-1280,270],[-1320,130]],
 [[-1010,186],[-900,324],[-898,463],[-820,571],[-599,682]],
 [[-1280,815],[-1355,667],[-1420,409],[-1420,161]],
 [[-499,-300],[-654,-347],[-800,-400],[-902,-580],[-1062,-817]],
 [[-499,-400],[-612,-461],[-638,-533],[-739,-694],[-844,-760]],
 [[-300,-499],[-322,-667],[-488,-749],[-739,-694],[-902,-580],[-1060,-530],[-1210,-423],[-1370,-279]],
 [[-100,-499],[-130,-705],[-322,-667],[-440,-873],[-592,-961],[-720,-1010]],
 [[0,-640],[-130,-705],[-209,-900],[-440,-873],[-638,-1052],[-815,-1133],[-950,-1140]],
 [[-100,499],[-113,586],[-215,605],[-345,570],[-500,500]],
 [[100,499],[141,653],[318,628],[453,562],[615,524]]
]
const centers=[[175,125,295],[-362,-340,190],[-204,348,202],[841,267,360],[1280,389,361],[-939,340,464],[-496,-622,373],[-1300,-492,350],[206,610,245]]
function density(a,b){
 let q=0
 for(let [x,z,r] of centers)q=max(q,1-smooth(0,r,hypot(x-a,z-b)))
 return q
}
const glassTowers=[]
for(let i=0;i<4;i++){
 let tex=texture(1024,1024,(p)=>{
 let pane=['#395974','#607678','#5f646e','#314356'][i]
 p.fillStyle=pane;p.fillRect(0,0,1024,1024)
 for(let y=0;y<1024;y+=128)for(let x=0;x<1024;x+=64){
 let g=p.createLinearGradient(0,y,0,y+128)
 g.addColorStop(0,'#aec4d5');g.addColorStop(1,'#121d29')
 p.globalAlpha=.3+random()*.46;p.fillStyle=random()<.034?'#ffdf97':g;p.fillRect(x+2,y+4,60,108)
 p.globalAlpha=1;p.fillStyle='#142537';p.fillRect(x,y+111,64,17)
 p.fillStyle='#dae0e455';p.fillRect(x,y,2,128);p.fillRect(x,y+114,64,2)
 if(random()<.28){p.fillStyle='#d3c7ab50';p.fillRect(x+4,y+6,56,random()*68)}
 }
 })
 let m=new T.MeshStandardMaterial({map:tex,roughness:.21,metalness:.48,envMapIntensity:1.34})
 let g=new T.BoxGeometry(1,1,1)
 litWindows(m,true);plantMats.set(g,m);glassTowers.push(g)
}
const shopSigns=['SOLAR   CLUB','PACIFIC','TERRA   CAFE','GRAND   HOTEL','ARCADIA','WEST   MARKET','GARAGE  09','EAST   BANK'].map((s,i)=>{
 let g=new T.BoxGeometry(1,1,1);plantMats.set(g,signage(s,['#144746','#912a1d','#1c2433','#c1945e'][i%4],'#fff8d8',61));return g
})
function highrise(x,y,z,w,d,rot,n){
 let g=pick(glassTowers),floors=1+Math.floor(n*2.6*random()),inset=random()*.18+.045
 let baseY=y+9.7
 for(let i=0;i<floors;i++){
 let width=w*(1-i*inset),depth=d*(1-i*inset),h=22+random()*13
 shape(g,0xffffff,x,baseY+h/2,z,width,h,depth,0,rot)
 for(let side of [-1,1])for(let edge of [-1,1]){
 let u=side*width*.499,v=edge*depth*.499
 box(0xa4a6a3,x+u*cos(rot)+v*sin(rot),baseY+h/2,z-u*sin(rot)+v*cos(rot),.38,h,.38,0,rot)
 }
 baseY+=h;box(0x323a42,x,baseY,z,width+.55,.68,depth+.55,0,rot)
 }
 box(0x838788,x,baseY+1.54,z,7,3,6,0,rot)
 if(floors>=3){box(0x74747a,x,baseY+8,z,.3,16,.3);box(0xff3216,x,baseY+16,z,.41,.41,.41)}
 return baseY-y+17
}
function sidewalks(){
 for(let [i,line] of roadNet.entries()){
 if(i<26)continue
 let half=i>=36?11:7
 for(let k=1;k<line.length-2;k++){
 let [a,b]=line[k],[c,d]=line[k+1],l=hypot(c-a,d-b),dx=(c-a)/l,dz=(d-b)/l,rot=Math.atan2(dx,dz)
 for(let sign of [-1,1]){
 let u=(a+c)*.5+sign*dz*(half+1.8),v=(b+d)*.5-sign*dx*(half+1.8)
 if(onTarmac(u,v)||v< -10&&v> -190||flat(u,v)<8||altitude(u,v)<-.1)continue
 let h=altitude(u,v),grade=Math.atan2(altitude(u,v)-altitude(u+dx,v+dz),1)
 let bank=Math.atan2(altitude(u+dz,v-dx)-h,1)
 let m=new T.Quaternion().setFromEuler(new T.Euler(grade,rot,bank,'YXZ'))
 let e=new T.Euler().setFromQuaternion(m)
 box(0xb8b3a7,u,h-.125,v,3.7,.64,l+.22,e.x,e.y,e.z)
 box(0xe4ddd0,u-dz*sign*1.68,h+.1-bank*sign*1.68,v+dx*sign*1.68,.29,.135,l+.23,e.x,e.y,e.z)
 if(k%10===0&&hypot(u+298,v+364)>4){
 streetLamp(u,v,-dz*sign,dx*sign)
 }
 }
 if(k%90===0)flush()
 }
 flush()
 }
}

function districts(){
 let store=new T.BoxGeometry(1,1,1);plantMats.set(store,shop)
 let blocks=masonry.map((m,i)=>[2,3,4,5].map(f=>{
 let g=new T.BoxGeometry(1,1,1),uv=g.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*4,uv.getY(j)*f)
 plantMats.set(g,m);return g
 }))
 for(let [index,line] of roadNet.entries()){
 for(let j=2;j<line.length-2;j++){
 let [a,b]=line[j],dx=line[j+1][0]-a,dz=line[j+1][1]-b,l=hypot(dx,dz)
 dx/=l;dz/=l
 for(let sign of [-1,1]){
 let offset=sign*((index>=36?15.6:index>=26?11:11.6)+random()*3.6)
 let u=a+dz*offset,v=b-dx*offset
 if(onTarmac(u,v)||v<0&&v>-200||coast(u,v)<5)continue
 let h=altitude(u,v);if(h<-.15)continue
 if(distanceOut(u,v)>520&&flat(u,v)>6)for(let k=0;k<3;k++){
 let xx=u+dz*sign*k*1.65,zz=v-dx*sign*k*1.65
 shape(tuft,0xffffff,xx,altitude(xx,zz)+.08,zz,3.65,.54+.32*random(),1,0,Math.atan2(-dz,dx)+random()*.72-.36)
 }
 if(j%5===0&&distanceOut(u,v)>530){
 let xx=u+dz*sign*2,zz=v-dx*sign*2
 if(!alpine(xx,zz)&&!seaside(xx,zz)&&!farm(xx,zz)&&!onTarmac(xx,zz)&&flat(xx,zz)>12&&random()<(index>=26?.8:.36)){
 sprout(xx,altitude(xx,zz)-.21,zz,h>50?5:3+j%2,6+random()*7)
 trunkAt(xx,zz)
 }}
 if(sin(a*.044)+cos(b*.066)+random()>.1){
 if(random()<.13)sprout(u,h-.18,v,2,.68+random()*1.18)
 else for(let k=0;k<4;k++)sprout(u+random()-.5,h-.14,v+random()-.5,k%2,.34+random()*.52)
 }
 if(farm(a,b)||alpine(a,b)||seaside(a,b)||j%9!==1||distanceOut(a,b)>1760)continue
 if(random()<(index>=26?.048:.14))continue;let off=sign*((index>=55?24:index>=36?26:23)+random()*2),x=a+dz*off,z=b-dx*off
 if(index<26&&density(x,z)<.01&&hypot(x+260,z+110)>900&&hypot(x-1030,z-320)>410&&hypot(x+1120,z+600)>400)continue
 if(abs(x)<42&&z>3&&z<95&&city&&x>0||flat(x,z)<18||z<18&&z>-218||plots.some(([u,v])=>(u-x)**2+(v-z)**2<23**2))continue
 let ok=true
 for(let p of [-11,0,11])for(let q of [-10,0,10])if(onTarmac(x+p*dx+q*dz,z+p*dz-q*dx))ok=false
 if(!ok)continue
 let rot=Math.atan2(-dz,dx),w=15+random()*5,d=13+random()*4,f=2+Math.floor(random()*(distanceOut(x,z)>990?2:4)),height=f*4
 let y=altitude(x,z),m=pick([0,1]),n=density(x,z),skyscraper=n>.15&&random()<n*.71
 let roof=height+5
 if(skyscraper){f=3;height=10;roof=highrise(x,y,z,w,d,rot,n)}
 if(index>=55){
 if(abs(x)<487&&abs(z)<487)blockers.push([x,z,skyscraper?48:height])
 if(random()<.72){
 let cx=x-sign*dz*(d/2+1.32)+dx*w*.35,cz=z+sign*dx*(d/2+1.32)+dz*w*.35
 box(0x1c2432,cx,8,cz,.41,9.5,2.37,0,rot)
 shape(pick(panels),0xffffff,cx,8,cz,2.2,8.94,.48,0,rot+pi*.5)
 }
 }
 if(index>=26&&random()<.55)shape(pick(shopSigns),0xffffff,x-sign*dz*(d/2+.39),y+4.68,z+sign*dx*(d/2+.39),w*.52,1.67,.35,0,rot)
 plots.push([x,z,w,d,rot])
 shape(blocks[m][f-2],pick([0xffffff,0xdbebf9,0xeac8b8,0xb9b7ad]),x,y+height*.5-1,z,w,height+2,d,0,rot)
 let front=d/2+.14
 let px=x-sign*dz*front,pz=z+sign*dx*front
 box(0x28272a,px,y+.65,pz,w*.93,4.4,.46,0,rot)
 shape(store,0xffffff,px-sign*dz*.28,y+1.41,pz+sign*dx*.28,w*.88,2.58,.22,0,rot)
 box(pick([0x8a4233,0xf7e4ba,0x25534c]),px,y+3.19,pz,w*.92,.38,2.4,0,rot)
 if(!m)for(let k=1;k<f;k++){
 let yy=y-2+k*(height+2)/f
 box(0xaaa29a,px,yy,pz,w*.86,.21,2.25,0,rot)
 box(0x252728,px-sign*dz,yy+.99,pz+sign*dx,w*.85,.09,.1,0,rot)
 for(let p=-6;p<=6;p++)box(0x2d2e30,px+p*dx-sign*dz,yy+.5,pz+p*dz+sign*dx,.07,1,.07,0,rot)
 }
 box(0x424142,x,y+height,z,w+.7,.55,d+.8,0,rot)
 if(!skyscraper)box(0x8c8580,x+1,y+height+.88,z,5,1.6,4,0,rot)
 for(let k of [-1,1]){
 let xx=x+k*dz*d/2,zz=z-k*dx*d/2
 box(0x383438,xx,y+3.7,zz,w+.5,.22,1.5,0,rot)
 rail(xx-dx*w/2,zz-dz*w/2,xx+dx*w/2,zz+dz*w/2,.09)
 let aa=x+k*dx*w/2,bb=z+k*dz*w/2
 rail(aa-dz*d/2,bb+dx*d/2,aa+dz*d/2,bb-dx*d/2,.09)
 }
 register(obstacles,[x,z,w*.5,d*.5,dx,dz,roof],21)
 }
 if(j%75===0)flush()
 }
 flush()
 }
}
const grass=imageMap(6),grassNear=imageMap(7),granite=imageMap(8),sand=imageMap(9)
const bound=2400,ring=2090,roadNet=[],cells=new Map(),periphery=[],obstacles=new Map()
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>min(b,max(a,x)),smooth=(lo,hi,v)=>{let q=clamp((v-lo)/(hi-lo),0,1);return q*q*(3-2*q)}
function distanceOut(x,z){return max(abs(x),abs(z))}
function coast(x,z){
 return min(2250+sin(z*.006)*59+cos(z*.012)*25-abs(x),
 (3800-abs(x)-abs(z)+63*sin(x*.009+z*.004)+26*cos(z*.024))*.707,
 2310-abs(z)+50*sin(x*.006)+19*cos(x*.013+z*.007))
}
function inlet(x,z){
 let d=abs(x)
 let blend=smooth(512,840,d)*(1-smooth(1410,1700,d))+smooth(1750,2130,d)
 return abs(z+100)-100+blend*(39*sin(x*.009)+17*cos(x*.023)+15*sin(x*.004)*Math.sign(z+100)+12)
}
function flat(x,z){return max(abs(x-947)-113,abs(z-725)-99)}
// Distance to the seaward edge of the actual highway.
let shore=null
function traceShore(){
 shore=new Float32Array(2501)
 let l=roadNet[14]
 for(let j=1;j<l.length;j++){
 let [a,b]=l[j-1],[u,v]=l[j]
 if(a<1750||b>=-380||b< -1600)continue
 for(let i=Math.ceil(b);i<=v;i++)shore[-i]=mix(a,u,(i-b)/(v-b))
 }
}
function coastEdge(a,b){
 if(!shore||a<1650||b< -1470||b> -470)return 0
 let i=Math.floor(-b),road=mix(shore[i],shore[i+1],-b-i)
 return smooth(-1460,-1180,b)*(1-smooth(-620,-470,b))*smooth(17,45+8*sin(.047*b)+4*cos(.12*b),a-road)
}
function farm(a,b){return hypot((a-428)*.84,b-1435)<323}
function alpine(a,b){return hypot(a+1320,b+1380)<550}
function seaside(a,b){return a>1760&&b< -488&&b> -1530}
function inRoad(a,b,pad){
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 let bin=cells.get(key(a+i*pad,b+j*pad))
 if(bin?.some(([u,v,r])=>(a-u)**2+(b-v)**2<(r+pad)**2))return true
 }
 return false
}
function cluster(range=530){
 let n=world.children.length;flush()
 for(let i=n;i<world.children.length;i++){
 let m=world.children[i];m.computeBoundingSphere()
 let {center:p,radius:r}=m.boundingSphere
 periphery.push([m,p.x,p.z,range+r])
 }
}
const outcrop=new T.IcosahedronGeometry(.5,2)
{
 const p=outcrop.attributes.position,uv=outcrop.attributes.uv
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 let f=1+.11*sin(x*12+y*6+z*19)+.063*cos(z*36+y*10)+.048*sin(x*40+y*42)
 p.setXYZ(i,x*f+.18*y,f*y,z*f)
 uv.setXY(i,1.4*(x+.58*z),1.3*(y+z*.56))
 }
 outcrop.computeVertexNormals()
 plantMats.set(outcrop,new T.MeshStandardMaterial({map:granite,roughness:.95,bumpMap:granite,bumpScale:.26}))
}
const bark=new T.CylinderGeometry(.38,.68,1,9)
const needles=texture(768,384,(p)=>{
 let seed=853,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function twig(x,y,ang,len,d){
 let u=x+cos(ang)*len,v=y+sin(ang)*len
 p.beginPath();p.moveTo(x,y);p.lineTo(u,v)
 p.lineWidth=[1.3,3,5,8][d];p.strokeStyle=d>1?'#665b41':'#58734e';p.stroke()
 if(d){
 let n=d===3?39:d===2?14:6
 for(let j=0;j<n;j++){
 let f=(j+rand())/n
 twig(mix(x,u,f),mix(y,v,f),ang+(j%2?1:-1)*(.35+rand()*.77),len*(d===3?.224:.43)*(1.05-.69*f)*(.67+.61*rand()),d-1)
 }
 }else{
 for(let j=0;j<14;j++){
 let a=ang+(rand()-.5)*1.7,t=rand()
 p.beginPath();p.moveTo(mix(x,u,t),mix(y,v,t));p.lineTo(mix(x,u,t)+cos(a)*13,mix(y,v,t)+sin(a)*13)
 p.strokeStyle='hsl('+(94+rand()*38)+', '+(14+rand()*24)+'%, '+(23+rand()*29)+'%)';p.lineWidth=1.7;p.stroke()
 }
 }
 }
 twig(3,192,0,729,3)
})
const firNeedles=new T.MeshStandardMaterial({map:needles,side:T.DoubleSide,alphaTest:.26,roughness:1})
function makeFir(variant){
 let pos=[],uv=[],col=[],idx=[]
 for(let j=0;j<135;j++){
 let t=j/135,az=j*2.4+variant*.53,h=.115+.88*t
 let w=(.18+.036*sin(j*12.32+variant))*(1-t)**.68+.012,base=pos.length/3
 for(let k=0;k<=2;k++)for(let side of [-1,1]){
 let x=w*k*.5,z=side*w*(k===1?.52:.32),y=h+x*(t*.71-.39+.24*sin(j))+(k===2?.01:0)-abs(z)*.44+side*w*.39*sin(j*7)
 pos.push(x*cos(az)+z*sin(az),y,-x*sin(az)+z*cos(az))
 uv.push(k/2,(side+1)/2)
 let c=(.31+.34*k)*(.65+.42*t)*(.91+.2*cos(j*9));col.push(c*.88,c,c*.95)
 }
 for(let i=base;i<base+4;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2)
 }
 let g=new T.BufferGeometry()
 for(let [n,a,l] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,l))
 g.setIndex(idx);g.computeVertexNormals();firNeedles.vertexColors=true;plantMats.set(g,firNeedles);return g
}
const firs=[makeFir(0),makeFir(1),makeFir(2)]
function pineAt(a,b,h){
 let y=altitude(a,b)
 shape(bark,0x514437,a,y+h*.46-.27,b,h*.015,h*.95,h*.015)
 for(let i=0;i<2;i++)shape(plants[5],0x90baa5,a,y+h*.43,b,h*.44,h*.94,1,0,i*pi/2+a)

 let w=h*(.77+.48*random())
 shape(pick(firs),pick([0xd5eae3,0xadd1c9,0xeef0c2,0xb3cbb1]),a,y-.25,b,w,h,w,0,random()*pi)
 trunkAt(a,b)
}
function ridges(){
 let pts=[],idx=[],colors=[],uv=[]
 let noise=(x,y)=>{let q=sin(x*249.9+y*78.42)*12343;return q-Math.floor(q)}
 function layer(x,y){
 let a=Math.floor(x),b=Math.floor(y),r=smooth(0,1,x-a),s=smooth(0,1,y-b)
 return mix(mix(noise(a,b),noise(a+1,b),r),mix(noise(a,b+1),noise(a+1,b+1),r),s)
 }
 for(let j=0;j<=92;j++)for(let i=0;i<=240;i++){
 let x=-3100+i*4,z=-2840+j*32
 let a=x+sin(z*.006)*101+sin(z*.08+x*.03)*12
 let v=0
 for(let k=1;k<=64;k*=2)v+=abs(layer(a*k/530,z*k/480)-.5)/k**.73
 let h=(138+640*v+120*cos(z*.006))*(1-smooth(-2790,-2250,x))-25
 let snow=smooth(359,408,h+74*sin(x*.028+z*.032)+37*cos(z*.24))
 let c=new T.Color(0x465163).lerp(new T.Color(0x91a2ab),smooth(0,460,h)).lerp(new T.Color(0xeef7ff),snow)
 let n=pts.length/3;pts.push(x,h,z);uv.push(x/118,z/125);colors.push(c.r,c.g,c.b)
 if(i*j)idx.push(n-242,n-1,n,n-242,n,n-241)
 }
 let g=new T.BufferGeometry()
 for(let [n,a,l] of [['position',pts,3],['color',colors,3],['uv',uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,l))
 g.setIndex(idx);g.computeVertexNormals()
 let m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,fog:false})
 m.onBeforeCompile=s=>{s.uniforms.rockM={value:granite};s.fragmentShader='uniform sampler2D rockM;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 pWorld=cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
 outgoingLight*=.45+2.5*texture2D(rockM,pWorld.zy*.014+pWorld.x*.003).rgb;
 float dst=length(vViewPosition);
 vec3 nn=inverseTransformDirection(normal,viewMatrix);
 outgoingLight*=.61+.34*smoothstep(.0,.73,nn.y);
 outgoingLight=mix(outgoingLight,vec3(.42,.535,.66),smoothstep(200.,2500.,dst)*.83+.13);
 #include <opaque_fragment>`)}
 let o=new T.Mesh(g,m);world.add(o)
}
function alpinePass(){
 ridges()
 for(let a=-1830;a< -820;a+=125)for(let b=-1880;b< -850;b+=125){
 if(!alpine(a+62,b+62))continue
 for(let k=0;k<54;k++){
 let x=a+random()*125,z=b+random()*125,y=altitude(x,z)
 if(inRoad(x,z,3)||obstacles.has(key(x,z)))continue
 if(k%7===0){
 shape(outcrop,0x9a979a,x,y-.28,z,6+random()*10,2+random()*7,5+random()*8,.24,random()*6,.2)
 continue
 }
 if(sin(x*.044)+cos(z*.027)+random()*.83<.35)continue
 pineAt(x,z,8+random()*17)
 if(k%2)sprout(x+1,y-.46,z,2,1.5+random()*1.9)
 }
 cluster(355)
 }
 for(let [j,[x,z]] of roadNet[6].entries()){
 if(!alpine(x,z)||j%2||!roadNet[6][j+1])continue
 let [u,v]=roadNet[6][j+1],a=(v-z)/3,b=(x-u)/3
 for(let side of [-1,1]){
 let r=side*(14+random()*5),xx=x+a*r,zz=z+b*r
 if(inRoad(xx,zz,3))continue
 if(side<0&&sin(j*.077)>.0){
 let h=8+11*sin(j*.077)+random()*5
 shape(outcrop,0xaaa49c,xx,altitude(xx,zz)+h*.15,zz,8+random()*3,h,8,.17,random()*pi,.15)

 }else if(random()<.66)pineAt(xx,zz,8+random()*14)
 }
 if(j%40===0)cluster()
 }
 cluster()
}
const sail=new T.BufferGeometry()
sail.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,1,0,1,.13,0],3));sail.computeVertexNormals()
plantMats.set(sail,new T.MeshStandardMaterial({side:T.DoubleSide}))
function yachts(){
 for(let [x,z,size] of [[2182,-780,1.1],[2228,-890,1.45],[2195,-936,.84],[2250,-1040,1.24],[2140,-680,.92],[2282,-710,.93],[2268,-845,.69]]){
 let ang=1.12+random()
 shape(rock,0xeee8cf,x,-1.1,z,16*size,2.3,4.56*size,0,ang)
 box(0x24374a,x,-.32,z,8*size,1.12,3.32,0,ang)
 shape(round,0xdbd7be,x,10*size-1,z,.16,20*size,.16)
 shape(sail,0xffefd4,x,.1,z,7*size,18*size,1,0,ang)
 shape(sail,0xe8dfc7,x,.4,z,6*size,15*size,1,0,ang+pi+.32)
 }
}
function lighthouse(x,z){
 let stone=0xf2e6cd,red=0xb43423
 for(let j=0;j<26;j++){
 let a=j*2.4,d=4+random()*15
 shape(outcrop,0xa69385,x+cos(a)*d,1+random()*3,z+sin(a)*d,13,10+random()*9,12,.2,a)
 }
 shape(outcrop,0x9f9582,x,6,z,32,20,28)
 shape(round,stone,x,15,z,15,4,15)
 for(let i=0;i<5;i++){
 let g=new T.CylinderGeometry(5.36-.44*(i+1),5.36-.44*i,6.1,32)
 shape(g,i%2?red:stone,x,20+i*6,z,1,1,1)
 }
 for(let i=0;i<16;i++){
 let a=i*pi/8
 shape(round,0x243039,x+cos(a)*4.7,48,z+sin(a)*4.7,.11,2,.11)
 if(i%2===0)box(0x142533,x+cos(a)*2.91,50,z+sin(a)*2.91,.19,5,.19)
 if(i%4===0)for(let j=0;j<3;j++)box(0x142530,x+sin(a)*(5.25-j*.95),21+j*10,z+cos(a)*(5.25-j*.95),1,1.89,.35,0,a)
 }
 for(let y of [47,52.6])shape(round,0x29323c,x,y,z,9.9,.79,9.9)
 shape(round,0xffcf75,x,50,z,5.68,5,5.68)
 shape(cone,red,x,54.85,z,9.5,4.6,9.5)
 shape(round,black,x,58,z,.16,4,.16)
 for(let y of [48.4,49])shape(new T.TorusGeometry(4.7,.08,6,32),black,x,y,z,1,1,1,pi/2)
}
const vineTex=texture(512,256,(p)=>{
 let seed=9943,r=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<2400;i++){
 let x=r()*512,y=35+155*r()+20*sin(x*.036)+12*sin(x*.185),c=27+26*r()+.095*(130-y)
 p.fillStyle='hsl('+(60+30*r())+', '+(30+28*r())+'%, '+c+'%)'
 let a=r()*pi
 p.beginPath();p.ellipse(x,y,5+10*r(),4+7*r(),a,0,pi*2);p.fill()
 p.strokeStyle='#ecf7a833';p.beginPath();p.moveTo(x,y);p.lineTo(x+10*cos(a),y+10*sin(a));p.stroke()
 }
 for(let i=0;i<13;i++){
 let x=r()*490,y=120+r()*48
 for(let j=0;j<19;j++){
 let u=x+(r()-.5)*(19-j),v=y+j*1.34
 p.fillStyle=j%2?'#452646':'#341d39';p.beginPath();p.arc(u,v,3.7,0,pi*2);p.fill()
 p.fillStyle='#d8a0d566';p.fillRect(u-1,v-2,2,1.3)
 }}
})
let hedge=new T.PlaneGeometry(1,1),hedgeM=new T.MeshStandardMaterial({map:vineTex,side:T.DoubleSide,alphaTest:.36,roughness:.99})
plantMats.set(hedge,hedgeM)
let tile=texture(512,256,p=>{
 p.fillStyle='#743524';p.fillRect(0,0,512,256)
 for(let y=0;y<256;y+=16)for(let x=0;x<512;x+=8){
 let g=p.createLinearGradient(x,y,x+8,y)
 g.addColorStop(0,'#733221');g.addColorStop(.65,'#d28a5c');g.addColorStop(1,'#b25936')
 p.fillStyle=g;p.fillRect(x,y,8,15)
 }
})
let roofTile=new T.BoxGeometry();plantMats.set(roofTile,new T.MeshStandardMaterial({map:tile,bumpMap:tile,bumpScale:.12}))
const estate=new T.BoxGeometry(),plaster=imageMap(5)
plantMats.set(estate,new T.MeshStandardMaterial({map:plaster,roughness:.91,emissiveMap:plaster,emissive:0xffdb9a,emissiveIntensity:.43}))
function estateHouse(x,z,w,d,h){
 let y=altitude(x,z)
 shape(estate,0xffe9be,x,y+h*.5-2,z,w,h+4,d)
 for(let s of [-1,1]){
 shape(roofTile,0xffffff,x,y+h+.025*d,z+s*d*.25,w+1.38,.37,d*.54+.78,-s*-.32)
 for(let xx=-w/2+2;xx<w/2-1;xx+=3.6){
 for(let yy=2;yy<h-1;yy+=3.55){
 box(0xecd9ab,x+xx,y+yy,z+s*(d*.5+.08),1.72,2.44,.18)
 box(0x263441,x+xx,y+yy,z+s*(d*.5+.22),1.42,2.21,.17)
 box(0xbaa579,x+xx,y+yy,z+s*(d*.5+.35),.056,2.2,.056)
 for(let k of [-1,1])box(0x375044,x+xx+k*1.11,y+yy,z+s*(d*.5+.14),.54,2.12,.16)
 }}
 for(let zz=-d/2+1.8;zz<d/2-1;zz+=3.4)for(let yy=2;yy<h-1;yy+=3.55){
 box(0x3e403e,x+s*(w*.5+.09),y+yy,z+zz,.17,1.94,1.32)
 box(0xe5d2ad,x+s*(w*.5+.15),y+yy-1,z+zz,.38,.14,1.76)
 }
 box(0xa96541,x+w*.29*s,y+h+1.4,z,1.16,3.6,1.12)
 rail(x-w/2,z+s*d/2,x+w/2,z+s*d/2,.12)
 rail(x+s*w/2,z-d/2,x+s*w/2,z+d/2,.12)
 }
 register(obstacles,[x,z,w/2,d/2],max(w,d)/2+4)
 plots.push([x,z,w,d,0])
}
function cypress(x,z,h){
 let y=altitude(x,z)
 shape(bark,0x684437,x,y+1.3,z,.29,3,.29)
 for(let j=0;j<3;j++)shape(plants[3],0x869f74,x,y+h*.44,z,h*.28,h,1,0,j*1.047)
 trunkAt(x,z)
}
const stripeBalloon=texture(512,256,(p,w,h)=>{
 for(let i=0;i<16;i++){
 let x=i*32
 p.fillStyle=i%2?'#f6cb87':'#a53821';p.fillRect(x,0,32,h)
 p.fillStyle='#213f49'
 for(let j of [54,66,176,188])p.fillRect(x,j,32,7)
 let g=p.createLinearGradient(x,0,x+32,0);g.addColorStop(0,'#39110688');g.addColorStop(.5,'#ffc19620');g.addColorStop(1,'#34190766');p.fillStyle=g;p.fillRect(x,0,32,h)
 }
})
const balloon=new T.LatheGeometry([[1.7,0],[3.7,3.8],[7.1,8],[9,12],[9.5,16],[9,19],[7.3,21.6],[4,23],[0,23.6]].map(p=>new T.Vector2(...p)),48)
plantMats.set(balloon,new T.MeshStandardMaterial({map:stripeBalloon,emissiveMap:stripeBalloon,emissive:0xffbc79,emissiveIntensity:.24}))
function tour(x,y,z){
 shape(balloon,0xffffff,x,y,z,1,1,1)
 box(0x735539,x,y-3.5,z,2.2,1.38,2.2)
 for(let i of [-1,1])for(let j of [-1,1])box(0x302822,x+i,y-1.6,z+j,.09,3.2,.09)
}
const signFaces=new Map()
function marker(line,px,pz,label,bg,side=1){
 let k=1
 for(let i=2;i<line.length-1;i++)if(hypot(line[i][0]-px,line[i][1]-pz)<hypot(line[k][0]-px,line[k][1]-pz))k=i
 let [x,z]=line[k],[a,b]=line[k+1],rot=Math.atan2(a-x,b-z)
 if(line===roadNet[14])rot+=pi
 let u=x+side*cos(rot)*13.7,v=z-side*sin(rot)*13.7,y=altitude(u,v)
 if(inRoad(u,v,1))return
 let g=signFaces.get(label)
 if(!g){
 g=new T.BoxGeometry();signFaces.set(label,g)
 let t=texture(768,256,(p,w,h)=>{
 p.fillStyle=bg;p.fillRect(0,0,w,h);p.strokeStyle='#fff5d9';p.lineWidth=7;p.strokeRect(12,12,w-24,h-24)
 p.fillStyle='#fff5d9';p.textAlign='center';p.font='bold 39px Arial';p.fillText('B A Y   /   S C E N I C   R O U T E',384,82)
 p.font='bold 89px Arial';p.fillText(label,384,183,692)
 })
 plantMats.set(g,new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xfff2db,emissiveIntensity:.36}))
 }
 for(let s of [-1,1]){
 let a=u+s*2.17*cos(rot),b=v-s*2.17*sin(rot)
 box(0x58544c,a,y+1.63,b,.15,4.43,.15,0,rot);rail(a,b,a,b,.1,null,4.2)
 }
 shape(g,0xffffff,u,y+3.12,v,6.1,2.04,.21,0,rot)
}
function countryside(){
 for(let [x,z,w,d,h] of [[2030,-810,20,14,8],[2011,-817,12,10,6],[2044,-852,32,12,9],[2057,-881,13,16,6],[2024,-876,18,12,5],[2047,-912,21,14,11],[2051,-944,29,18,8],[2060,-1032,24,14,9],[2030,-1041,25,15,7]]){
 estateHouse(x,z,w,d,h)
 for(let s of [-1,1])sprout(x+s*w*.5,altitude(x+s*w*.5,z+11)-.25,z+11,4,8.7)
 }
 marker(roadNet[14],2070,-775,'Lightkeeper Point','#1b5766',1)
 marker(roadNet[24],441,1371,'Vineyards','#714036',1)
 marker(roadNet[6],-1360,-1337,'Summit Pass','#16483a',-1)
 tour(412,81,1244);tour(536,99,1163)
 cluster(900)
}

function vineyard(){
 for(let [x,z,w,d,h] of [[513,1387,27,15,8],[531,1388,9,10,16],[546,1387,22,14,8],[486,1406,14,11,8],[341,1305,21,13,8],[354,1312,8,8,12],[315,1320,17,10,5],[596,1504,33,15,8]]){
 estateHouse(x,z,w,d,h)
 }
 cluster(840)
 const farms=[[331,1456,.38,32,33],[541,1489,-.47,34,30],[453,1286,-.59,39,27],[646,1332,.45,26,28],[298,1214,-.2,22,26],[540,1631,.58,30,30],[236,1606,-.58,28,25]]
 for(let [x,z,dir,rows,cols] of farms){
 let dx=cos(dir),dz=sin(dir)
 for(let i=-rows;i<rows;i++){
 let paint=pick([0xadb969,0xb9cc81,0xd5c577,0xc6cd72,0x90ad68])
 for(let j=-cols;j<cols;j++){
 let a=x+i*3.42*dz+j*dx*3.21,b=z-i*3.42*dx+j*dz*3.21
 if(!farm(a,b)||inRoad(a,b,5.4)||obstacles.get(key(a,b))?.some(([u,v,w,d])=>abs(u-a)<w+4&&abs(v-b)<d+4))continue
 if(farms.some(([u,v])=>(a-u)**2+(b-v)**2<(a-x)**2+(b-z)**2))continue
 let h=altitude(a,b),angle=Math.atan2(altitude(a+dx*1.6,b+dz*1.6)-altitude(a-dx*1.6,b-dz*1.6),3.2)
 for(let side of [-1,1])shape(hedge,paint,a+side*dz*.21,h+1.09,b-side*dx*.21,3.4,1.69+random()*.25,1,0,-dir,angle)
 shape(hedge,0xc9d08d,a,h+1.62,b,3.35,.89,1,pi/2,0,dir)
 box(0x65432a,a,h+.69,b,.104,2.14,.106)
 }
 if(i%10===0)cluster(360)
 }
 cluster(360)
 }
 let line=roadNet[24],last=[null,null],wood=[]
 for(let i=2;i<line.length-1;i++){
 let [a,b]=line[i],[x,z]=line[i+1],dx=(x-a)/3,dz=(z-b)/3
 if(!farm(a,b)||i%2)continue
 for(let sign of [-1,1]){
 let u=a+dz*sign*12.4,v=b-dx*sign*12.4,k=(sign+1)/2
 if(inRoad(u,v,2)||i%38===0){last[k]=null;continue}
 let h=altitude(u,v)
 if(i%6===0)cypress(u+dz*sign*1.45,v-dx*sign*1.45,8+random()*7)
 let offset=batches.get(cube)?.length||0;box(0x7b6244,u,h+.54,v,.22,1.78,.22)
 let prev=last[k]
 if(prev){
 let [p,q,y]=prev,piece={slots:[],offset,x:u,z:v,wood:true}
 wood.push(piece);sections.push(piece);rail(p,q,u,v,.09,piece)
 let angle=Math.atan2(u-p,v-q),l=hypot(u-p,v-q),tilt=-Math.atan2(h-y,l)
 for(let dy of [.47,1.02])box(0x9f7850,(u+p)/2,(y+h)/2+dy,(v+q)/2,.14,.17,hypot(h-y,l)+.1,tilt,angle)
 }
 last[k]=[u,v,h]
 }
 }
 let source=batches.get(cube),n=world.children.length;cluster()
 for(let p of wood){
 p.mesh=world.children.slice(n).find(o=>o.geometry===cube)
 for(let k=p.offset;k<p.offset+3;k++)p.slots.push([k,source[k][0]])
 }
}

function seafront(){
 lighthouse(2142,-815);yachts()
 let l=roadNet[14]
 for(let i=2;i<l.length-1;i++){
 let [x,z]=l[i];if(!seaside(x,z))continue
 let [u,v]=l[i+1],dx=(z-v)/3,dz=(u-x)/3
 if(i%2===0){
 let r=22+random()*12,a=x-dx*r,b=z-dz*r
 shape(outcrop,0xaaa090,a,altitude(a,b)-3,b,9+random()*9,12+random()*10,12,.13,random()*4)
 if(i%6===0)sprout(a,altitude(a,b)-.3,b,3,6+random()*6)
 }
 if(i%5===0){
 let d=16+random()*6,a=x+dx*d,b=z+dz*d,y=altitude(a,b)
 if(!inRoad(a,b,4)){
 let h=7+random()*6
 shape(bark,0x796449,a,y+h*.48,b,.39,h+.65,.39)
 for(let k=0;k<15;k++)shape(frond,k%3?0x54823b:0x7d9b41,a,y+h,b,.79+random()*.29,1,.82,0,k*2.4,.9*random()-.55)
 trunkAt(a,b)
 sprout(a,y-.23,b,2,1.6)
 }}
 if(i%3===0){
 let d=21+random()*5,a=x+dx*d,b=z+dz*d
 if(random()>.39)shape(outcrop,0xd6b992,a,altitude(a,b)-.94,b,4+random()*6,2+random()*6,7,0,i)
 for(let k=0;k<4;k++)sprout(a+k,altitude(a+k,b)-.29,b+k*.4,2,1+random()*2.3)
 }
 if(i%70===0)cluster()
 }
 cluster(720)
}

// Round the joins in the elevation field without moving the shoreline or road centres.
function roundedGrade(a,b){
 let h=max(a,b),r=min(84,h*.7)
 if(r<=0)return h
 let w=max(0,r-abs(a-b))
 return h+w*w/(4*r)
}
function rawHeight(x,z){
 let d=distanceOut(x,z)
 if(d<=520||flat(x,z)<0)return 0
 if(abs(x)>510&&abs(z+100)<198&&abs(abs(x)-1720)>12)return -smooth(0,14,-inlet(x,z))*4
 let edge=coast(x,z)
 if(edge>0&&edge<650){
 let a=2250+sin(z*.006)*59+cos(z*.012)*25-abs(x)
 let b=(3800-abs(x)-abs(z)+63*sin(x*.009+z*.004)+26*cos(z*.024))*.707
 let c=2310-abs(z)+50*sin(x*.006)+19*cos(x*.013+z*.007)
 let r=min(90,edge*.7,(650-edge)*.7)
 let blend=(p,q)=>min(p,q)-max(0,r-abs(p-q))**2/(4*r)
 edge=blend(blend(a,b),c)
 }
 let u=x*(city?-1:1)
 let ridge=52+25*sin(u*.0022+z*.003)+18*cos(z*.0036-u*.0017)+5*sin(u*.009+z*.005)+2*cos(z*.015)*sin(u*.004)
 let hill=115*Math.exp(-((u+1270)**2+(z+1510)**2)/450000)
 return smooth(0,640,roundedGrade(abs(x)-520,abs(z)-520))*smooth(0,495,roundedGrade(abs(x-947)-113,abs(z-725)-99))*smooth(200,745,abs(z+100))*smooth(0,650,edge)*(ridge+hill)-smooth(0,65,-edge)*12
}
const landMat=new T.MeshStandardMaterial({roughness:.96})
landMat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{meadow:{value:grass},closeUp:{value:grassNear},crags:{value:granite},beach:{value:sand}})
 s.vertexShader='varying vec3 terrainPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainPos=position;')
 s.fragmentShader='varying vec3 terrainPos;uniform sampler2D meadow,closeUp,crags,beach;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec2 uv=terrainPos.xz;
 float steep=1.-max(0.,inverseTransformDirection(normalize(vNormal),viewMatrix).y);
 vec3 grassTone=texture2D(meadow,uv/81.).rgb*(.55+texture2D(closeUp,uv/6.).rgb*2.8);
 vec3 rock=texture2D(crags,uv/18.).rgb;
 vec3 dune=texture2D(beach,uv/21.).rgb;
 float stone=smoothstep(.025,.16,steep)+.17*smoothstep(95.,220.,terrainPos.y);
 grassTone*=mix(vec3(.94,1.07,.83),vec3(.46,.79,.72),smoothstep(68.,125.,terrainPos.y));
 grassTone*=.85+.27*texture2D(meadow,uv/29.).r+vec3(.03,.08,.013)*sin(uv.x*.121+uv.y*.085);
 
 diffuseColor.rgb=mix(mix(grassTone*mix(vec3(.41,1.04,.46),vec3(.99,1.08,.61),.5+.25*sin(uv.x*.041+sin(uv.y*.021)*3.)+.25*cos(uv.y*.069)),rock,clamp(stone,0.,1.)),dune*.71,1.-smoothstep(-.83,-.14,terrainPos.y));
 `)
}
const highway=new T.MeshStandardMaterial({map:roadMat.map,roughness:.77,normalMap:roadMat.normalMap,normalScale:new T.Vector2(.225,.225),color:0x898989})
highway.onBeforeCompile=s=>{
 s.uniforms.wetness=wetness
 s.fragmentShader='uniform float wetness;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 roughnessFactor=mix(.82,.26,smoothstep(.58,1.,wetness));
 `).replace('#include <map_fragment>',`
 #include <map_fragment>
 diffuseColor.rgb*=1.-.34*smoothstep(.67,1.,wetness);
 float stripe=abs(vMapUv.x-.5);
 float dashed=(1.-smoothstep(.003,.009,abs(stripe-.276)))*smoothstep(.05,.12,fract(vMapUv.y))*smoothstep(-.53,-.48,-fract(vMapUv.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.64,.52),dashed*.83);
 float edge=1.-smoothstep(.004,.011,abs(stripe-.448));
 float center=(1.-smoothstep(.0028,.007,abs(stripe-.009)));
 float wear=.55+.45*diffuseColor.g;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.74,.61)*wear,edge);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.58,.072)*wear,center);
 diffuseColor.rgb*=1.-.23*(1.-smoothstep(.012,.066,abs(abs(stripe-.235)-.063)));
 `)
}
const wetCity=roadMat.clone()
indirect(wetCity,'road')
const wetHook=wetCity.onBeforeCompile
wetCity.customProgramCacheKey=()=>'urban'
wetCity.onBeforeCompile=s=>{
 wetHook(s)
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 float edgeRoad=abs(vMapUv.x-.5);
 float divider=1.-smoothstep(.002,.005,abs(edgeRoad-.008));
 float dashed=(1.-smoothstep(.002,.006,abs(edgeRoad-.256)))*step(.53,fract(vMapUv.y));
 float margin=1.-smoothstep(.003,.009,abs(edgeRoad-.47));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.63,.16),divider*.89);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.81,.70),max(dashed,margin)*.86);
 `).replace('vec2 lane=abs(mod(wp.xz+50.,100.)-50.);','vec2 lane=vec2(edgeRoad*22.,25.);')
}
const terrainVec=new V()
function sector(obj,range=750){
 obj.geometry.computeBoundingSphere()
 let b=obj.geometry.boundingSphere
 periphery.push([obj,b.center.x,b.center.z,range+b.radius])
 world.add(obj)
}
function patch(x,z){
 let v=[],idx=[]
 for(let j=0;j<=50;j++)for(let i=0;i<=50;i++){
 let u=x+5*i,w=z+5*j,a=j*51+i
 v.push(u,abs(u)>510&&abs(w+100)<200?-smooth(0,14,-inlet(u,w))*4-.125:altitude(u,w)-.27,w)
 if(j*i)idx.push(a-52,a-1,a,a-52,a,a-51)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
 let o=new T.Mesh(g,landMat);o.receiveShadow=true;sector(o,1150)
}
function key(a,b){return Math.floor(a/32)+Math.floor(b/32)*512}
function register(table,p,r){
 for(let a=p[0]-r;a<=p[0]+r+31;a+=32)for(let b=p[1]-r;b<=p[1]+r+31;b+=32){
 let k=key(a,b);if(!table.has(k))table.set(k,[]);table.get(k).push(p)
 }
}
function onTarmac(x,z){
 if(flat(x,z)<0)return true
 let a=cells.get(key(x,z))
 return !!a&&a.some(([u,v,r])=>(u-x)**2+(v-z)**2<=r*r)
}
function road(path,w=17){
 let curve=new T.CatmullRomCurve3(path.map(([a,b])=>new V(a,0,b)))
 curve.arcLengthDivisions=1500
 let pts=curve.getSpacedPoints(Math.ceil(curve.getLength()/3)),verts=[],uv=[],ids=[],dist=0,line=[]
 for(let j=0;j<pts.length;j++){
 let p=pts[j],v=pts[min(j+1,pts.length-1)].clone().sub(pts[max(j-1,0)]).normalize()
 let a=verts.length/3
 if(j)dist+=p.distanceTo(pts[j-1])
 for(let k=0;k<=5;k++){
 let t=k/5-.5,u=p.x+v.z*w*t,z=p.z-v.x*w*t
 verts.push(u,altitude(u,z)+(roadNet.length>=downtownStart?.018+(roadNet.length-downtownStart)*.0018:.012+roadNet.length*.0015),z);uv.push(t+.5,dist/14)
 if(k&&j){let n=a+k;ids.push(n-7,n,n-6,n-7,n-1,n)}
 }
 register(cells,[p.x,p.z,w*.5],w*.5+2);line.push([p.x,p.z])
 }
 if(!gradeGrid){roadNet.push(line);return}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
 let o=new T.Mesh(g,roadNet.length>=downtownStart?wetCity:highway);if(roadNet.length>=downtownStart)ground.push(o);o.receiveShadow=true;sector(o);roadNet.push(line)
}
function outskirts(){
 gradeGrid=null;let pass=0;function layout(){
 periphery.length=roadNet.length=0;cells.clear();obstacles.clear()
 for(let a=-2500;a<2500;a+=250)for(let b=-2500;b<2500;b+=250){
 if(abs(a+125)<500&&abs(b+125)<500)continue
 
 if(pass)patch(a,b)
 }
 // North and south approaches, outer ring, two sweeping coastal expressways.
 road([[0,-499],[0,-640],[116,-814],[172,-980],[48,-1100],[-234,-1218],[-432,-1430],[-265,-1650],[0,-1860],[0,-2090]],21)
 road([[0,499],[0,750],[-150,972],[-77,1200],[166,1380],[215,1610],[43,1820],[0,2090]],19)
 for(let s of [-1,1]){
 let r=(path,w)=>road(path.map(([u,v])=>{
 if(s<0&&v>510){v+=sin((u-500)*.006)*min(136,(v-510)*.3);u+=sin(v*.006)*min(90,u*.17)}
 if(s>0&&v<-620&&u>0&&u<1950){v+=sin(u*.0058)*min(145,(-v-620)*.31);u+=sin(v*.008)*min(85,u*.2)}
 return [s*u,v]}),w)
 r([[0,-2090],[510,-2060],[940,-2110],[1360,-2040],[1700,-1870],[1980,-1560],[2100,-1160],[2050,-720],[1830,-465],[1720,-260],[1720,-204],[1720,-100],[1720,-3],[1720,0],[1780,271],[2010,540],[2110,915],[2000,1340],[1780,1680],[1420,1820],[980,2020],[500,2100],[0,2090]],22)
 r([[499,-400],[800,-400],[1060,-530],[1360,-446],[1550,-358],[1720,-260]],18)
 r([[499,400],[720,429],[947,725],[1280,815],[1460,744],[1720,532],[2010,540]],18)
 r([[400,499],[445,800],[720,1130],[1220,1270],[1470,1490],[1780,1680]])
 r([[400,-499],[467,-715],[720,-1010],[950,-1140],[1110,-1330],[1310,-1370],[1510,-1190],[1690,-1260],[1750,-1570],[1700,-1870]])
 r([[499,100],[655,100],[1010,186],[1320,130],[1720,0]],23)
 r([[499,-300],[1020,-300],[1370,-279],[1720,-260]],17)
 r([[800,-400],[844,-760],[720,-1010],[631,-1352],[825,-1680],[940,-2110]])
 r([[1360,-446],[1440,-687],[1270,-870],[1110,-910],[950,-1140]])
 r([[510,-2060],[480,-1800],[203,-1560],[133,-1290],[48,-1100]])
 r([[500,2100],[590,1780],[420,1420],[720,1130],[947,725],[1010,186]])
 r([[980,2020],[965,1612],[1220,1270],[1280,815],[1320,130]])
 if(!pass)continue
 for(let t of [-1,1]){
 let z=t>0?125:-225
 
 }
 for(let k of [-1,1]){
 let u=s*1720+k*11;rail(u,-200,u,0,.28,null,1.14)
 box(0xadb1ac,u,.55,-100,.54,1.14,200)
 for(let z=-200;z<0;z+=18)streetLamp(u-k*.48,z,-k,0)
 }
 box(0x47484e,s*1720,-.72,-100,23,1.4,200)
 }
 for(let route of [
 [[-499,200],[-610,200],[-755,322],[-900,324],[-1010,186]],
 [[-200,499],[-215,605],[-352,711],[-599,682],[-720,429]],
 [[-500,500],[-578,540],[-599,682],[-541,823],[-360,887],[0,750]],
 [[200,-499],[208,-612],[323,-693],[467,-715],[640,-575],[800,-400]],
 [[-499,-500],[-638,-533],[-844,-760],[-1062,-817],[-1280,-720],[-1360,-446]],
 [[-1020,-300],[-1060,-530],[-1062,-817],[-950,-1140]],
 [[499,300],[665,310],[838,392],[1010,350],[1010,186]],
 [[720,429],[838,392],[1018,471],[1180,392],[1320,130]],
 [[1180,392],[1326,495],[1460,744]],
 [[300,499],[318,628],[445,800],[600,895],[720,1130]]
 ])road(route,14)
 for(let path of avenues)road(path,22)
 for(let path of inner)road(path,22)
 }
 // Crescent streets climb from the port to the hill towns
 layout();traceShore();grade();pass=1;layout();highwayFurniture()
 surface(roadMat,947,0,725,226,198,10)
 for(let k=-4;k<=4;k++)for(let side of [-1,1]){
 if(!(side===1&&k===2)){rail(947+side*110,721.2+k*22,947+side*110,728.8+k*22,.7,null,1.1);box(0xf7ab36,947+side*110,.55,725+k*22,1.4,1.1,9)}
 if(side===-1&&(k===-4||k===1)||side===1&&k===-2)continue
 rail(943.2+k*22,725+side*97,950.8+k*22,725+side*97,.7,null,1.1);
 box(0xf7ab36,947+k*22,.55,725+side*97,9,1.1,1.4)
 }
 flush()
}
// Sculpt a level road bed through cross-slopes, blending its verges into the terrain.
let gradeGrid=null
function grade(){
 let n=1251,sz=n*n,correction=new Float32Array(sz),weight=new Float32Array(sz)
 for(let line of roadNet){
 for(let j=0;j<line.length;j++){
 let [x,z]=line[j],dx=line[min(line.length-1,j+1)][0]-line[max(0,j-1)][0],dz=line[min(line.length-1,j+1)][1]-line[max(0,j-1)][1]
 let len=hypot(dx,dz);dx/=len;dz/=len
 let gx=(rawHeight(x+1,z)-rawHeight(x-1,z))/2,gz=(rawHeight(x,z+1)-rawHeight(x,z-1))/2
 let slope=clamp(gx*dz-gz*dx,-.46,.46)
 for(let a=Math.round(x/4)-12;a<=Math.round(x/4)+12;a++)for(let b=Math.round(z/4)-12;b<=Math.round(z/4)+12;b++){
 let u=a*4-x,v=b*4-z,along=u*dx+v*dz,side=u*dz-v*dx
 if(abs(along)>7||abs(side)>48)continue
 let w=(1-smooth(1,7,abs(along)))*(1-smooth(1,48,abs(side)))**3
 let k=a+625+(b+625)*n
 correction[k]+=-.89*side*slope*(1-smooth(12,48,abs(side)))*w;weight[k]+=w
 }
 }}
 for(let i=0;i<sz;i++)if(weight[i]>.00001)correction[i]/=weight[i]
 // Filter short changes where the grading of two roads overlaps.
 for(let pass=0;pass<2;pass++){
 for(let i=2*n;i<sz-2*n;i++)weight[i]=(correction[i-2]+4*correction[i-1]+6*correction[i]+4*correction[i+1]+correction[i+2])/16
 for(let i=2*n;i<sz-2*n;i++)correction[i]=(weight[i-n*2]+4*weight[i-n]+6*weight[i]+4*weight[i+n]+weight[i+n*2])/16
 }
 gradeGrid=correction
}
function altitude(x,z){
 let h=rawHeight(x,z)
 if(!gradeGrid||abs(x)>=2499||abs(z)>=2499||h<=0)return h
 let u=x*.25+625,v=z*.25+625,i=Math.floor(u),j=Math.floor(v),k=i+j*1251,g=gradeGrid
 let graded=h+mix(mix(g[k],g[k+1],u-i),mix(g[k+1251],g[k+1252],u-i),v-j)*smooth(0,3,h)
 return mix(graded,-5,coastEdge(x,z))
}
const firMap=texture(512,1024,(p)=>{
 let rng=122,rand=()=>((rng=rng*16807%2147483647)/2147483647)
 p.fillStyle='#423733';p.beginPath();p.moveTo(256,1);p.lineTo(268,1019);p.lineTo(246,1019);p.fill()
 function branch(x,y,len,angle,n){
 let u=x+cos(angle)*len,v=y+sin(angle)*len
 p.beginPath();p.lineWidth=n*1.46;p.strokeStyle=n>2?'#433c34':'#5a653c';p.moveTo(x,y);p.lineTo(u,v);p.stroke()
 if(n>0){
 for(let j=0;j<6;j++){
 let t=.12+j*.158,sign=j%2?1:-1
 branch(mix(x,u,t),mix(y,v,t),len*(.34+.12*rand())*(1-.59*t),angle+sign*(.42+rand()*.76)-.1,n-1)
 }
 }else{
 p.fillStyle='hsl('+(68+rand()*29)+', '+(17+rand()*22)+'%, '+(24+rand()*38)+'%)'
 p.beginPath();p.ellipse(u,v,5+rand()*6,2+rand()*4,angle,0,pi*2);p.fill()
 }
 }
 for(let j=155;j>0;j--){
 let y=j*5.57,side=j%2?1:-1
 branch(256,y,(y*.213+9)*(.62+rand()*.57),side>0?rand()*.64-.18:pi-rand()*.64+.18,3)
 }
})
const firMat=new T.MeshStandardMaterial({map:firMap,alphaTest:.43,side:T.DoubleSide,roughness:.92})
function highwayFurniture(){
 flush()
 for(let [i,line] of roadNet.entries()){
 let run=[];for(let j=0;j<line.length-1;j++){
 let [x,z]=line[j],[a,b]=line[j+1]
 if(abs(x)<1920&&abs(z)<1900)continue
 let angle=Math.atan2(a-x,b-z),dx=cos(angle)*Math.sign(x||1)*12.3,dz=-sin(angle)*Math.sign(x||1)*12.3
 if(abs(z)>1900&&abs(x)<1920){dx=cos(angle)*12.3*Math.sign(-sin(angle)*z);dz=-sin(angle)*12.3*Math.sign(-sin(angle)*z)}
 else if(x*dx<0){dx*=-1;dz*=-1}
 let u=x+dx,v=z+dz,yy=altitude(u,v),height=altitude(a+dx,b+dz)-yy
 if(onTarmac(u,v))continue
 let piece={slots:[],offset:batches.get(cube)?.length||0,x:u,z:v}
 if(run.length&&hypot(u-run.at(-1).x,v-run.at(-1).z)<4){piece.prev=run.at(-1);piece.prev.next=piece}
 run.push(piece);sections.push(piece)
 rail(u,v,a+dx,b+dz,.16,piece);box(0x63696d,u,yy+.35,v,.14,1.45,.19,0,angle)
 for(let q of [.62,.82])box(0xa9b5b4,u+(a-x)/2,yy+q+height/2,v+(b-z)/2,.135,.147,hypot(a-x,b-z,height)+.28,-Math.atan2(height,3),angle)
 }
 let data=batches.get(cube);flush()
 for(let p of run){
 p.mesh=world.children.at(-1)
 for(let k=p.offset;k<p.offset+3;k++)p.slots.push([k,data[k][0]])
 }
 }
}

function scenery(){
 const trunk=new T.CylinderGeometry(.17,.29,1,6),crown=new T.ConeGeometry(1,1,7),roof=new T.ConeGeometry(1,1,4)
 const pine=new T.MeshStandardMaterial({roughness:1}),more=[]
 for(let a=-2400;a<2400;a+=400)for(let b=-2400;b<2400;b+=400){
 const geos=new Map()
 function put(geo,material,x,y,z,w,h,d,color,ang=0){
 if(geo===foliage)rockCollider(x,z,w,h,d,ang)
 let key=geo.uuid+material.uuid
 if(!geos.has(key))geos.set(key,[geo,material,[]])
 base.position.set(x,y,z);base.rotation.set(0,ang,0);base.scale.set(w,h,d);base.updateMatrix()
 geos.get(key)[2].push([base.matrix.clone(),new T.Color(color)])
 }
 for(let j=0;j<259;j++){
 let x=a+random()*400,z=b+random()*400,h=altitude(x,z)
 if(farm(x,z)||alpine(x,z)||seaside(x,z)||distanceOut(x,z)<550||coast(x,z)<30||h<-.1||onTarmac(x,z)||flat(x,z)<22)continue
 
 if(cells.get(key(x,z))?.some(([u,v,r])=>hypot(u-x,v-z)<r+7))continue
 if(obstacles.has(key(x,z))&&obstacles.get(key(x,z)).some(([u,v])=>hypot(u-x,v-z)<18))continue
 if(sin(x*.015)+cos(z*.012)+random()>-.16){
 let type=h>55||sin(x*.007)+cos(z*.006)>.65?5+j%2:3+j%2,height=7+random()*(type>=5?17:8)
 let g=plants[type],tint=pick([0xf2f2dc,0xc7d5ab,0xffedc4,0xffffff])
 for(let k=0;k<3;k++)put(g,plantMats.get(g),x,h+height*.48-.13,z,height*ratios[type],height,1,tint,j+k*1.047)
 trunkAt(x,z)
 }else if(j%3===0)put(foliage,stoneMaterial,x,h,z,3+random()*8,2+random()*3,7,0x948471,j)
 }
 for(let [geo,m,items] of geos.values()){
 let inst=new T.InstancedMesh(geo,m,items.length);items.forEach(([t,c],i)=>{inst.setMatrixAt(i,t);inst.setColorAt(i,c)})
 inst.computeBoundingSphere();inst.castShadow=inst.receiveShadow=true;world.add(inst)
 let c=inst.boundingSphere.center;periphery.push([inst,c.x,c.z,870+inst.boundingSphere.radius])
 }
 }
 // Distance markers and road furniture
 for(let line of roadNet){
 for(let j=4;j<line.length-4;j+=8){
 let [a,b]=line[j],dx=line[j+1][0]-a,dz=line[j+1][1]-b,l=hypot(dx,dz)
 for(let sign of [-1,1]){
 let u=a+sign*dz*12.4/l,v=b-sign*dx*12.4/l
 if(onTarmac(u,v)||v<0&&v>-200||density(u,v)>.04)continue
 let h=altitude(u,v);box(0xf4ead9,u,h+.32,v,.18,1.45,.18);box(0x21232a,u,h+.8,v,.19,.32,.19);box(0xffb328,u,h+.82,v,.192,.123,.193)
 }}
 flush()
 }
}

const cones=[],flying=[]
function setCone(c){
 let m=new T.Matrix4().makeTranslation(c.a,c.h,c.b).multiply(new T.Matrix4().makeRotationY(c.yaw)).multiply(new T.Matrix4().makeRotationX(c.roll))
 for(let [mesh,local] of c.parts){
 mesh.setMatrixAt(c.id,new T.Matrix4().multiplyMatrices(m,local))
 mesh.instanceMatrix.needsUpdate=true
 }
}
function resetCones(){
 flying.length=0
 for(let c of cones){
 c.broken=false;c.a=c.x;c.b=c.z;c.roll=c.yaw=0;c.h=.395
 setCone(c)
 }
}
function placeCones(){
 let parts=[]
 for(let [g,tint,y,w,h,d] of [[cone,0xf95b17,0,.52,.8,.52],[round,white,.024,.26,.103,.26],[cube,0x28282e,-.36,.59,.075,.59]]){
 let mesh=new T.InstancedMesh(g,mat,40)
 mesh.castShadow=mesh.receiveShadow=true;world.add(mesh)
 for(let i=0;i<40;i++)mesh.setColorAt(i,new T.Color(tint))
 parts.push([mesh,new T.Matrix4().makeScale(w,h,d).setPosition(0,y,0)])
 }
 for(let [u,v] of [[855,678],[866,714],[906,785],[985,775],[1000,698]])for(let j=0;j<8;j++){
 let ang=j*pi/4,x=u+5*sin(ang),z=v+5*cos(ang)
 let c={cone:true,x,z,id:cones.length,parts}
 cones.push(c);rail(x,z,x,z,.255,c)
 }
 resetCones()
}
function hitCone(c,nx,nz){
 c.broken=true;c.age=0
 let v=min(15,abs(speed)*.32+1),side=Math.sign(speed)
 c.vx=v*(side*sin(travel)-nx*.35);c.vz=v*(-side*cos(travel)-nz*.35)
 c.vy=min(6,v*.45);c.yaw=Math.atan2(c.vx,c.vz)
 flying.push(c);if(abs(speed)>4)crashSound('wood',6)
}
function coneStep(dt){
 for(let i=flying.length-1;i>=0;i--){
 let c=flying[i]
 c.age+=dt;c.a+=dt*c.vx;c.b+=dt*c.vz;c.vy-=19*dt;c.h+=dt*c.vy
 c.roll=min(pi*.5,c.roll+dt*6)
 let floor=.28+.115*cos(c.roll)
 if(c.h<floor){c.h=floor;c.vy*=-.31;c.vx*=.7;c.vz*=.7}
 setCone(c)
 if(c.age>2.6)flying.splice(i,1)
 }
}

function streetLife(){
 // Roadside banners, industrial drift paddock and vineyard trellises.
 let fabric=new T.BoxGeometry(.12,1,1)
 for(let s of [-1,1])for(let k=-4;k<=4;k++){
 let z=725+k*22
 if(k!==0&&!(s===1&&k===2)){
 let a=947+s*109
 rail(a,z,a,z,.09);box(0x30333c,a,4,z,.125,8,.125)
 box(k%2?0xe85d20:0x213544,a,5.9,z+.67,.075,4.18,1.26)
 for(let j=0;j<3;j++)box(white,a,6.12+j*.34,z+.66,.087,.14,1.26,.21)
 }
 }
 placeCones()
 for(let i=-7;i<=7;i++){
 let x=947+i*13
 if(abs(i)<2)continue
 for(let z of [631,818]){
 if(z===631&&(abs(x-870)<12||abs(x-974)<10)||z===818&&abs(x-908)<9)continue
 streetLamp(x,z,0,z<700?1:-1,8.5)
 }
 }
 flush()
}
const smokeG=new T.BufferGeometry(),smokePoints=new Float32Array(108*3)
smokeG.setAttribute('position',new T.BufferAttribute(smokePoints,3))
const haze=new T.Points(smokeG,new T.PointsMaterial({size:2.25,transparent:true,opacity:.116,color:0xbec3c9,depthWrite:false}))
haze.frustumCulled=false;scene.add(haze)
let noiseGain
function rubberFX(){
 let f=clamp((abs(slip)-.13)*2,0,1)*clamp(speed/15,0,1)
 if(y>.2||state==='menu')f=0
 if(noiseGain)noiseGain.gain.setTargetAtTime(sound&&state==='play'?f*.21:0,ctx.currentTime,.08)
 haze.visible=f>.02
 if(!haze.visible)return
 haze.material.opacity=.161*f
 for(let i=0;i<108;i++){
 let q=(time*1.94+i*.618)%1,d=q*min(speed*.25,6),s=(i%2?1:-1)*fleet[idx][4]*.403+q*sin(i*13)*1.16
 smokePoints[i*3]=x+cos(heading)*s-sin(heading)*fleet[idx][5]*.31-d*sin(travel)
 smokePoints[i*3+2]=z+sin(heading)*s+cos(heading)*fleet[idx][5]*.31+d*cos(travel)
 smokePoints[i*3+1]=car.position.y+.16+q*(.62+.56*cos(i*19))
 }
 smokeG.attributes.position.needsUpdate=true
}

// Keep movable objects and breakable meshes intact. Bin all fixed instances by
// material, size and world cell so frustum tests can reject complete batches.
function tileScenery(){
 const dynamic=new Set([...sections.map(s=>s.mesh),...ground])
 for(let c of cones)for(let [m] of c.parts)dynamic.add(m)
 let bins=new Map(),old=new Set()
 for(let obj of world.children){
 if(!obj.isInstancedMesh||!obj.instanceColor||dynamic.has(obj))continue
 old.add(obj)
 let g=obj.geometry,m=obj.material,arr=obj.instanceMatrix.array
 for(let i=0;i<obj.count;i++){
 let j=i*16,a=arr[j+12],b=arr[j+14]
 let span=max(hypot(arr[j],arr[j+1],arr[j+2]),hypot(arr[j+4],arr[j+5],arr[j+6]),hypot(arr[j+8],arr[j+9],arr[j+10]))
 let grass=g===tuft||plants.slice(0,3).includes(g)
 let tier=grass?0:g===cube&&span<4.5?1:g===cube&&span<14?2:3
 if(firs.includes(g))tier=4
 else if(g===outcrop||g===bark||g===foliage)tier=5
 let width=[128,112,175,280,104,190][tier]
 let id=[g.id,m.id,tier,Math.floor(a/width),Math.floor(b/width)].join('/')
 let bin=bins.get(id)
 if(!bin){bin={g,m,tier,items:[]};bins.set(id,bin)}
 bin.items.push(obj,i)
 }
 }
 for(let i=periphery.length-1;i>=0;i--)if(old.has(periphery[i][0]))periphery.splice(i,1)
 world.children=world.children.filter(o=>!old.has(o))
 for(let {g,m,tier,items} of bins.values()){
 let mesh=new T.InstancedMesh(g,m,items.length/2)
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.count*3),3)
 for(let i=0;i<items.length;i+=2){
 let src=items[i],k=items[i+1]
 mesh.instanceMatrix.array.set(src.instanceMatrix.array.subarray(k*16,k*16+16),i*8)
 mesh.instanceColor.array.set(src.instanceColor.array.subarray(k*3,k*3+3),i*1.5)
 }
 mesh.computeBoundingSphere()
 let {center:p,radius:r}=mesh.boundingSphere
 mesh.castShadow=tier!==0;mesh.receiveShadow=true
 mesh.userData.tier=tier
 world.add(mesh)
 periphery.push([mesh,p.x,p.z,r+[85,145,325,720,155,420][tier]])
 }
 for(let o of old){o.parent=null;o.dispose()}
 // These object transforms are stationary. Animated instances still update
 // their own buffers when cones or rails move.
 world.updateMatrixWorld(true)
 world.matrixAutoUpdate=false
 for(let o of world.children){o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false}
}

// Place launches on straight approaches, using the actual road tangent on each map.
function buildJumps(){
 ramps.length=6
 function place(i,tx,tz,dir,region){
 let line=roadNet[i],best=Infinity,choice
 for(let j=36;j<line.length-36;j+=2){
 let [a,b]=line[j],range=hypot(a-tx,b-tz)
 if(range>165||stops.some(([,u,v])=>hypot(u-a,v-b)<40)||ramps.some(([u,v])=>hypot(u-a,v-b)<145))continue
 for(let direction of [dir,-dir]){
 let [u,v]=line[j-3*direction],[p,q]=line[j+3*direction],length=hypot(p-u,q-v)
 let fx=(p-u)/length,fz=(q-v)/length,score=range*.095+(direction===dir?0:16)
 // Offset the ramp towards the right lane, leaving a bypass.
 let offset=i===14?2.35:1.25
 let rx=a-fz*offset,rz=b+fx*offset
 for(let k of [-55,-20,0,20,45,75,105]){
 let x=rx+fx*k,z=rz+fz*k
 let r=line[j+direction*Math.round(k/3)],error=hypot(x-r[0],z-r[1])
 score+=max(0,error-2)*(k===105?.4:1.4)
 if(!valid(x,z)||!onTarmac(x,z))score+=k===105?12:90
 if(k>=0&&k<=75)for(let [ox,oz,dx,dz,radius] of fences.get(key(x,z))||[]){
 let t=clamp(((x-ox)*dx+(z-oz)*dz)/(dx*dx+dz*dz||1),0,1)
 if(hypot(x-ox-t*dx,z-oz-t*dz)<radius+2.6)score+=30
 }
 }
 // Favor a long unobstructed flight path, especially beside the water.
 for(let k=110;k<=480;k+=3){
 let x=rx+fx*k,z=rz+fz*k
 if(!valid(x,z)){score+=135-.16*k;break}
 }
 if(score<best){best=score;choice=[rx,rz,Math.atan2(fx,-fz),region]}
 }
 }
 if(choice)ramps.push(choice)
 }
 for(let [x,z,d] of [[-760,-1040,1],[-1020,-1240,1],[-1340,-1350,1],[-1550,-1210,-1],[-1730,-1510,1],[-1710,-1770,-1]])place(6,x,z,d,'Summit')
 for(let [x,z,d] of [[1860,-500,1],[2080,-840,-1],[2090,-1110,-1],[2030,-1410,1],[1930,-1650,-1],[1730,-1840,1]])place(14,x,z,d,'Coast')
 for(let [i,x,z,d] of [[0,140,-955,1],[0,-220,-1470,-1],[1,-135,1010,1],[12,-540,1610,1],[24,550,1540,-1],[17,1090,1180,1],[2,-2020,590,1],[14,2060,1030,1],[19,1170,83,-1],[8,-1140,-300,-1],[2,-1030,-2060,1],[5,-920,1050,1]])place(i,x,z,d,'Outskirts')
 for(let [x,z,angle=0] of ramps){
 let fx=sin(angle),fz=-cos(angle),bank=orientation(x,z,angle)[1]
 let pitch=Math.atan((altitude(x+fx*6,z+fz*6)-altitude(x-fx*6,z-fz*6))/12+.18)
 let q=new T.Quaternion().setFromEuler(new T.Euler(pitch,-angle,bank,'YXZ'))
 let e=new T.Euler().setFromQuaternion(q)
 function panel(color,side,h,along,w,thick,len,tilt=0){
 let pos=new V(side,h,-along).applyQuaternion(q)
 let rot=tilt?new T.Euler().setFromQuaternion(q.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),tilt))):e
 box(color,x+pos.x,altitude(x,z)+1.08+pos.y,z+pos.z,w,thick,len,rot.x,rot.y,rot.z)
 }
 panel(0xd9460c,0,0,0,7,.22,12.2)
 for(let side of [-1,1]){
 panel(0x222533,3.28*side,.12,0,.42,.045,12.2)
 for(let k=-5;k<=5;k+=2)panel(0xffbc2a,3.28*side,.158,k,.4,.035,.94)
 for(let k of [-3.9,-.6,2.7])panel(0xfff7bf,side*1.23,.135,k,2.91,.044,.47,-side*.5)
 }
 }
}

// Static batches share the tree impact animation. Keep each post's instance
// indices together so its arm and housing pivot at the same anchor.
const lampPosts=[],poleSteel=new T.MeshStandardMaterial({color:0x333e4c,metalness:.42,roughness:.51})
const bulbMaterial=new T.MeshBasicMaterial(),lampTint=new T.Color()
function streetLamp(a,b,u,v,h=7.9,signal=false){
 let p={a,b,u,v,h,signal,pole:true,tree:true,slots:[],broken:false}
 lampPosts.push(p);rail(a,b,a,b,.15,p,h)
 return p
}
function buildPoles(){
 for(let id of [6,14]){
 let line=roadNet[id]
 for(let j=13;j<line.length;j+=17){
 let [a,b]=line[j],[x,z]=line[j-1],len=hypot(a-x,b-z),sign=j%2?1:-1
 let u=sign*(b-z)/len,v=sign*(x-a)/len
 for(let d=8;d<16;d++){
 let px=a-u*d,pz=b-v*d
 if(onTarmac(px,pz)||!valid(px,pz))continue
 if(abs(altitude(px,pz)-altitude(a,b))<2)streetLamp(px,pz,u,v)
 break
 }
 }
 }
 let zones=new Map()
 for(let p of lampPosts){
 let zone=Math.floor(p.a/640)+16*Math.floor(p.b/640)
 if(!zones.has(zone))zones.set(zone,[])
 zones.get(zone).push(p)
 }
 for(let batch of zones.values()){
 let n=batch.length,steel=new T.InstancedMesh(cube,poleSteel,n*4),lights=new T.InstancedMesh(cube,bulbMaterial,n)
 steel.count=lights.count=0
 for(let p of batch){
 let {a,b,u,v,h,signal}=p,y=altitude(a,b)
 function part(mesh,d,height,w,l,t){
 base.position.set(a+d*u,y+height,b+d*v);base.scale.set(w,l,t)
 base.rotation.set(0,Math.atan2(-v,u),0);base.updateMatrix()
 let i=mesh.count++
 mesh.setMatrixAt(i,base.matrix);p.slots.push([mesh,i])
 }
 part(steel,0,h*.5,.155,h,.155)
 part(steel,0,.37,.315,.84,.315)
 part(steel,signal?4:1.16,h-.07,signal?8:2.43,.14,.16)
 if(signal)part(steel,7,h-.36,1.65,.68,.4)
 else{
 part(steel,2.3,h-.05,1.18,.16,.46)
 p.lens=lights.count
 part(lights,2.3,h-.19,1.09,.14,.4)
 lights.setColorAt(p.lens,lampTint.setScalar(1))
 p.light=new V(a+2.3*u,y+h-.32,b+2.3*v)
 }
 }
 steel.castShadow=steel.receiveShadow=true;world.add(steel,lights)
 }
}
const nearLights=[]
function nightFrame(){
 glow.visible=!!night.value
 if(!night.value)return
 carBeam.value.set(0,.87,-fleet[idx][5]*.46).applyQuaternion(car.quaternion).add(car.position)
 beamDir.value.set(0,-.052,-1).applyQuaternion(car.quaternion).normalize()
 let near=nearLights;near.length=0
 for(let p of lampPosts)if(p.light&&!p.broken&&abs(p.a-cam.position.x)<303&&abs(p.b-cam.position.z)<303){
 p.dist=p.light.distanceToSquared(cam.position)
 if(p.dist<300*300)near.push(p)
 }
 near.sort((a,b)=>a.dist-b.dist)
 for(let i=0;i<pools.value.length;i++){
 if(i<near.length)pools.value[i].copy(near[i].light)
 else pools.value[i].set(0,-999,0)
 }
 let pos=glow.geometry.attributes.position,n=min(near.length,pos.count)
 for(let i=0;i<n;i++){let v=near[i].light;pos.setXYZ(i,v.x,v.y,v.z)}
 glow.geometry.setDrawRange(0,n);pos.needsUpdate=true
}

let rampMeshes=[],rampMix=0
function rampsActive(){return mode===3||mode===0&&options.ramps===1}
function syncRamps(){
 for(let o of rampMeshes)o.visible=rampsActive()
 mapTick=-10
}
function build(){
 restoreRails();lampPosts.length=0;trees.clear();cones.length=flying.length=0;routes=null;sections.length=0;fences.clear();plots.length=pedestrians.length=0;
 ground.length=blockers.length=0;
 scene.remove(world);world.children.forEach(m=>m.isInstancedMesh?m.dispose():m.geometry.dispose());world=new T.Group();scene.add(world);seed=city+31
 let road=city?0x575363:0x495063,stone=city?0xc5aaa0:0xe1d8bf,red=city?0x216780:0xaf3418
 surface(sea,0,-1.4,0,8000,8000,1)

 for(let z of [-350,250])surface(roadMat,0,0,z,1024,z<0?324:524,12)
 for(let z of [-350,250])box(road,0,-.63,z,1024,1.25,z<0?324:524)
 for(let x of bridges){
 surface(roadMat,x,0,-100,24,176,12);box(road,x,-.66,-100,24,1.3,178)
 for(let s of [-1,1]){
 let u=x+s*11;rail(u,-188,u,-12,.36,null,1.8)
 box(stone,u,.48,-100,.7,1,176)
 for(let k=0;k<43;k++)box(black,u,1.32,-184+4*k,.085,.81,.1)
 box(black,u,1.72,-100,.12,.13,176)
 for(let k=0;k<8;k++){
 let zz=-184+k*24
 streetLamp(u-s*.56,zz,-s,0)
 }
 for(let z of [-158,-42]){
 box(red,u,23,z,2.25,48,3.4)
 for(let dx of [-1,1])for(let dz of [-1,1])box(red,u+dx*1.14,23,z+dz*1.65,.36,48,.43)
 for(let k=0;k<4;k++)box(red,u,k*11+3,z,2.76,.31,3.81)
 rail(u,z-.94,u,z+.94,city?2.42:1.43,null,45);box(stone,u,1.9,z,3,3.8,4.26)
 for(let j=0;j<3;j++){
 box(red,u,13.98+j*14,z,2.76,.28,3.84)
 if(s===1)for(let k=0;k<7;k++)box(red,x+3*k-9,13+j*14,z+.98,.18,3.48,.2,0,0,k%2?.99:-.99)
 }
 
 if(city){box(stone,u,16,z,5,32,7);shape(cone,0x264763,u,39,z,9,16,9)}
 if(s===1)for(let y of [13,27,41])box(red,x,y,z,22,1.7,2)
 }
 let ht=j=>9+36*((j+100)/58)**2
 for(let j=-158;j<-42;j+=4){let dy=ht(j+4)-ht(j);box(red,u,ht(j)+dy/2,j+2,.5,.5,hypot(4,dy),-Math.atan2(dy,4));box(red,u,ht(j)/2,j,.15,ht(j),.15)}
 }}
 if(city){
 rail(27,22,27,36,.3);rail(41,22,41,36,.3);rail(27,22,41,22,.3);rail(27,36,41,36,.3);box(0xd1ab76,34,32,29,13,64,13);
 for(let y of [2,4,15,28,41,46,48,62,64]){
 box(0x96704d,34,y,29,14.3,.72,14.3);box(0xffdc99,34,y+.57,29,14.6,.42,14.6)
 }
 for(let a of [-1,1])for(let b of [-1,1]){
 box(0xe4cc9c,34+6.27*a,32,29+6.27*b,1.38,64,1.38)
 shape(cone,0x234559,34+6.27*a,67,29+6.27*b,2,7,2)
 }
 for(let a of [-1,1])for(let j=-4;j<=4;j+=2){
 box(0x523727,34+j,26,29+a*6.52,.83,41,.15);box(0x523727,34+a*6.52,26,29+j,.15,41,.83)
 }
 shape(cone,0x315569,34,77,29,19,27,19)
 for(let s of [-1,1])for(let k of [0,1]){
 let x=34+6.55*s*k,z=29+6.55*s*(1-k)
 shape(round,white,x,55,z,10,.25,10,(1-k)*pi/2,0,k*pi/2)
 box(black,x,57,z,.64,4,.64);box(black,x+1.5*(1-k),55,z+1.5*k,3.4-2.8*k,.59,.6+2.8*k)
 }}
 railway();frontage();outskirts();sidewalks();districts();streetDetails();bake();scenery();streetLife();residents();indexCrowd();alpinePass();seafront();vineyard();countryside();atlasDraw()
 tileScenery();bindTrees();buildPoles()
 localObjects=[]
 const tracked=new Set(periphery.map(p=>p[0]))
 for(let o of world.children)if(!tracked.has(o)&&o.isInstancedMesh){
 o.computeBoundingSphere()
 let {center:c,radius}=o.boundingSphere
 localObjects.push([o,c.x,c.z,420+radius])
 }
 flush();let startOfRamps=world.children.length
 buildJumps()
 flush()
 rampMeshes=world.children.slice(startOfRamps);syncRamps()
}
let keys={},speed=0,x=4,z=60,y=0,vy=0,heading=0,steer=0,time=0,cp=0,target,course,boost=false,view=0,best=0,air=0,notice='',until=0,sound=true,ctx,finish=0
const gate=new T.Mesh(new T.TorusGeometry(7,.48,8,48),new T.MeshBasicMaterial({color:0x46ffdb}));scene.add(gate);gate.visible=false
function select(id,n,fn){[...$(id).children].forEach((b,j)=>{b.classList.toggle('active',j===n);b.onclick=()=>fn(j)})}
function choose(i,color){
 if(car)remove(car);idx=(i+fleet.length)%fleet.length
 let [name,type,v,c,w,l,h]=fleet[idx];paint=color??c;car=vehicle(idx,paint);stow()
 $('num').textContent=String(idx+1).padStart(2,'0')+' / '+fleet.length+'　 •　'+type
 $('name').textContent=name;$('spec').textContent=v+' km/h　 •　 '+Math.round(v*1.45)+' km/h with nitro'+(idx===22?' · Fly in Free Roam':idx===manta?' · Auto water jets':'')
 $('swatches').replaceChildren()
 for(let col of new Set([c,0xff4718,0xffc600,0x3ce9cd,0x4889ff,0xee50b4,0xffffff,0x242836])){
 let b=document.createElement('button');b.style.background='#'+col.toString(16).padStart(6,'0');b.title='Paint '+b.style.background;b.className=col===paint?'active':'';b.onclick=()=>choose(idx,col);$('swatches').append(b)}
 select('cars',idx,j=>{choose(j);$('list').hidden=true})
 car.position.set(4,0,48);car.rotation.y=-1.32
 if(mode===0)driveHint()
}
fleet.forEach(([name,type,v,c],i)=>{let b=document.createElement('button');b.innerHTML=name+'<small>'+type+' · '+v+' km/h</small>';b.style.setProperty('--paint','#'+c.toString(16).padStart(6,'0'));$('cars').append(b)})
$('garage').onclick=()=>$('list').hidden=false;$('close').onclick=()=>$('list').hidden=true
$('prev').onclick=()=>choose(idx-1);$('next').onclick=()=>choose(idx+1)
function mapSelect(n){if(ready&&city===n)return;streetsGraph=null;mirrorAge=1;city=n;select('city',city,mapSelect);build();reflect();setSky()}
function driveHint(){
 $('hint').textContent=idx===manta?'Start in City and drive straight into the bay. Water jets engage automatically.':mobile?'Tap the map to travel. Hold Brake to reverse.':'Press G for the map and nine fast-travel stops.'
}
function setMode(n){mode=n;syncRamps();trafficUI();select('modes',mode,setMode);$('spawn').hidden=n!==0;$('hint').textContent=['','Beat three rivals through the green rings. Follow the arrow and cut corners where you can.','Reach three fares and their destinations in 3 minutes. Slow below 35 km/h inside each ring.','Get the longest jump in 90 seconds. Follow the orange ramp arrows and use nitro.',mobile?'Steer and hold Drift. Slide back to Gas to regain grip.':'Turn and tap Space to slide. Keep the throttle on and countersteer to hold the drift.'][n];if(n===0)driveHint()}
let mixBus=null
function audio(){
 if(!sound)return
 if(ctx){ctx.resume().catch(()=>{});return}
 try{ctx=new AudioContext()}catch{sound=false;$('sound').innerText='Sound unavailable';return}
 const level=(dest,value=0)=>{
 let g=ctx.createGain();g.gain.value=value;g.connect(dest);return g
 }
 const compressor=ctx.createDynamicsCompressor()
 compressor.threshold.value=-14;compressor.ratio.value=5;compressor.connect(ctx.destination)
 const master=level(compressor),motor=level(master),fx=level(master)
 const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 let f=noise.getChannelData(0)
 for(let i=0;i<f.length;i++)f[i]=Math.random()*2-1
 const filter=(type,hz,q,to)=>{
 let eq=ctx.createBiquadFilter();eq.type=type;eq.frequency.value=hz;eq.Q.value=q;eq.connect(to);return eq
 }
 function bed(hz,q,to=fx){
 let g=level(to),eq=filter('bandpass',hz,q,g),src=ctx.createBufferSource();src.buffer=noise;src.loop=true;src.connect(eq);src.start(0,Math.random()*2)
 return {g:g.gain,hz:eq.frequency}
 }
 const low=filter('lowpass',550,.62,motor)
 const bank=[]
 for(let ratio of [.5,1,1.015,2,3,4.02,6.04]){
 let amp=level(low),o=ctx.createOscillator()
 o.type=ratio===1?'triangle':'sine';o.frequency.value=60*ratio;o.connect(amp);o.start()
 bank.push({hz:o.frequency,g:amp.gain,ratio})
 }
 let pan=ctx.createStereoPanner();pan.connect(fx)
 mixBus={master:master.gain,motor:motor.gain,fx,bank,filter:low.frequency,noise,filterNode:filter,road:bed(270,.66),air:bed(920,.8),rain:bed(4200,.54),boost:bed(1360,3.1),pass:bed(310,.7,pan),pan:pan.pan,rumble:bed(130,.84,motor),tire:bed(1300,2.3),gear:1,shift:0}
 noiseGain={gain:mixBus.tire.g}
 ctx.resume()
}
function crashSound(kind,strength){
 if(!mixBus||!sound||state!=='play')return
 const b=mixBus,now=ctx.currentTime
 let metal=kind==='metal',wood=kind==='wood',a=clamp(strength/33,.22,1)
 function burst(freq,duration,amp,tone=false){
 let source=tone?ctx.createOscillator():ctx.createBufferSource(),gain=ctx.createGain()
 if(tone){
 source.frequency.setValueAtTime(freq,now);source.frequency.exponentialRampToValueAtTime(freq*(metal?.77:.39),now+duration)
 source.connect(gain)
 }else{
 source.buffer=b.noise;source.connect(b.filterNode('bandpass',freq,.83,gain))
 }
 gain.connect(b.fx);gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(amp*a,now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
 source.start(now);source.stop(now+duration+.02)
 }
 if(kind==='water'){burst(220,.68,.95);burst(1400,1.25,.81);burst(4600,1.7,.46);return}
 burst(110,.29,.5,true);burst(wood?690:320,.25,.86)
 burst(metal?3600:wood?2350:1200,metal?.42:.16,.47)
 if(metal){burst(723,.36,.106,true);burst(1170,.23,.055,true)}
}
function mixAudio(dt){
 if(hornSound&&(!sounding()||!sound))releaseHorn()
 if(!mixBus)return
 const b=mixBus,now=ctx.currentTime
 const muted=!sound||state!=='play'||time<0
 if(b.muted&&muted)return
 b.muted=muted
 function tune(p,v,t=.052){p.setTargetAtTime(v,now,t)}
 tune(b.master,sound&&state==='play'&&time>=0?options.volume*.01:0,.021)
 tune(b.motor,options.motors*.01);tune(b.fx.gain,options.effectsVol*.01)
 if(state!=='play'||!sound)return
 let v=abs(speed),throttle=Number(!!(keys.KeyW||keys.ArrowUp||held.gas||held.nitro||held.drift||speed<0&&(keys.KeyS||keys.ArrowDown||held.brake)))
 let heavy=[14,16,17,18].includes(idx),sports=[0,2,19,20].includes(idx)
 let top=fleet[idx][2]/3.6,band=[0,.205,.325,.48,.65,.82,1,1.21,1.54]
 let gear=b.gear
 if(gear<8&&v>top*band[gear])gear++
 else if(gear>1&&v<top*band[gear-1]*.83)gear--
 if(b.gear!==gear){b.gear=gear;b.shift=.125}
 b.shift=max(0,b.shift-dt)
 let rev=clamp(v/(top*band[gear])+abs(slip)*.15+((keys.Space||held.drift)?.16:0),0,1)
 let pitch=(heavy?28:sports?45:37)+(heavy?82:sports?189:128)*rev+throttle*10+sin(now*13)*1.1
 let load=(.43+.38*throttle+.25*rev)*(b.shift>0?.55:1)
 let volumes=heavy?[.27,.26,.13,.09,.055,.018,.01]:sports?[.12,.205,.09,.087,.06,.042,.033]:[.15,.2,.068,.08,.052,.023,.012]
 b.bank.forEach(({hz,g,ratio},i)=>{tune(hz,pitch*ratio,.049);tune(g,volumes[i]*load)})
 tune(b.filter,370+rev*1160+throttle*480)
 tune(b.rumble.g,load*.37);tune(b.rumble.hz,pitch*1.19)
 tune(b.road.g,afloat?0:.25*min(1,v/48)*(onTarmac(x,z)?1:1.65))
 tune(b.air.g,.14*min(1,v/97));tune(b.boost.g,boost?.14:0)
 tune(b.tire.hz,970+abs(slip)*760+sin(now*39)*46)
 tune(b.rain.g,(options.weather===3?.109:0)+(afloat?.21*min(1,v/36):0))
 let closest=38,side=0,passV=0
 for(let {t} of pool)if(t?.visible){
 let a=t.x-x,c=t.z-z,d=hypot(a,c)
 if(d<closest){
 closest=d;side=(a*cos(heading)+c*sin(heading))/max(d,1)
 passV=((sin(travel)*speed-sin(t.rot)*t.v)*a+(-cos(travel)*speed+cos(t.rot)*t.v)*c)/max(d,1)
 }}
 tune(b.pan,clamp(side,-1,1))
 tune(b.pass.hz,clamp(430+passV*4,190,860))
 tune(b.pass.g,(1-closest/38)**2*(.106+min(.22,abs(passV)*.004)))
}

function toggle(){sound=!sound;$('settingsMute').textContent=sound?'M to mute':'Muted · M to unmute';$('sound').innerText=sound?'Sound on':'Sound off';if(sound)audio()}
$('sound').onclick=toggle
function screen(s){
 redraw=true
 if(s==='play')last=performance.now()
 hornUntil=-1;releaseHorn()
 $('personal').hidden=true
 releasePads();$('photoBtns').hidden=s!=='photo'
 $('options').hidden=s!=='menu';$('pauseOptions').hidden=s!=='pause';$('photo').hidden=true;dragging=null;$('region').hidden=s!=='atlas';state=s;keys={};$('hud').hidden=s!=='play';$('menu').hidden=$('sound').hidden=s!=='menu';$('end').hidden=s!=='pause'&&s!=='done';$('resume').hidden=s!=='pause'
 if(s!=='play'){boost=false;mixAudio(0)}
 trafficUI();if(s==='pause'){$('title').textContent='Paused';$('result').textContent=fleet[idx][0]}
}
function stop(t,r,value){
 screen('done');$('title').textContent=t;$('result').textContent=r
 let label=bestResult(value)
 $('personal').hidden=!label;$('personal').textContent=label
}
function clear(){chase=arm=null;lastBlock=-10;rebound=0;contactUntil=-1;lastImpact=-10;traffic.length=localCars.length=visibleCars.length=0;pool.forEach(t=>t.m.visible=false);drivers.forEach(d=>remove(d.m));drivers=[];gate.visible=false}
let travel=0,spin=0,slip=0,loss=0,chain=0,driftSum=0,grace=0,prevSkid=null
const wrap=a=>Math.atan2(sin(a),cos(a))
function drivetrain(dt,gas,brake,hand,turn,paved){
 const v=abs(speed),wheelbase=fleet[idx][5]*.59,heavy=wheelbase>3.4,tune=idx===21?1.73:idx===22?1.44:idx===manta?1.37:1,grip=(paved?1:.60)*tune
 const steerMax=clamp(.68/(1+v*.072),.075,.63)
 let steerAngle=steer*steerMax*Math.sqrt(tune)
 let breakaway=hand&&v>6&&speed>0
 let throttleSlip=gas&&v>10&&abs(steer)>.56&&abs(slip)>.17
 let targetLoss=breakaway?1:throttleSlip?.79:gas&&abs(slip)>.21?.58:0
 loss+=(targetLoss-loss)*(1-Math.exp(-dt*(breakaway?8:gas?1.38:3.1)))
 // Let the front wheels turn out of a pinned contact while throttle is held.
 const wheelSpeed=time-lastBlock<.08&&v<.5&&(gas||brake)?(gas?1:-1)*3.25:speed
 const base=wheelSpeed*Math.tan(steerAngle)/wheelbase
 const sideLimit=tune*(paved?23:12)/(v+2)
 let wanted=clamp(base,-sideLimit,sideLimit)
 if(speed>0){
 const counter=steer*slip<0
 wanted+=loss*(steer*(counter?1.85:1.29)+slip*.68)*(heavy?.63:1)
 if(abs(slip)>.68)wanted-=Math.sign(slip)*(abs(slip)-.68)*4.8
 }
 spin+=(wanted-spin)*(1-Math.exp(-dt*(heavy?4.6:8.9*Math.sqrt(tune))))
 heading=wrap(heading+spin*dt)
 let delta=wrap(heading-travel)
 let force=grip*(1-loss*.83)
 // Momentum changes direction only as fast as lateral grip permits.
 let correction=clamp(delta*(12.4-8.7*loss)*grip,-(36*force/max(v,4)+loss*.57),36*force/max(v,4)+loss*.57)
 travel=wrap(travel+dt*correction)
 if(v<3||speed<0){travel=heading;loss=0}
 slip=wrap(heading-travel)
 speed*=Math.exp(-dt*((breakaway?.55:hand?2.8:0)+abs(sin(slip))*.46+(paved?0:.32)))
 if(!paved&&speed>31)speed=max(31,speed-dt*52)
 if(y<.1&&speed>8&&abs(slip)>.185){
 chain+=v*abs(sin(slip))*dt*4.2;grace=1.05
 }else if(grace>0){
 grace-=dt
 if(grace<=0){driftSum+=Math.floor(chain);if(chain>15&&mode===0)say('+'+Math.floor(chain)+' drift');chain=0}
 }
}
function resetSlide(){spin=loss=slip=grace=chain=0;travel=heading;prevSkid=null}
function elevation(a,b){
 if(abs(a)<512&&abs(b)<512)return .079
 return altitude(a,b)+(onTarmac(a,b)?.07:0)
}
function orientation(a,b,angle){
 if(abs(a)<514&&abs(b)<514)return [0,0]
 let u=sin(angle)*1.52,v=-cos(angle)*1.52
 return [Math.atan((altitude(a+u,b+v)-altitude(a-u,b-v))/3.04),Math.atan((altitude(a-v,b+u)-altitude(a+v,b-u))/3.04)]
}
// A jump carries world-space height and launch velocity across changing terrain.
// y stays road-relative for the collision, camera and flight systems.
let jump=null,settledUntil=0,gradeCheck=0,rampPitch=0,landingAt=-1,compression=0
// The city channel is cut out of an otherwise flat height field. Keep the
// bridge decks dry, and sample the graded beach elsewhere.
const seaLevel=-1.4
function channel(a,b){
 return abs(a)<512&&b< -11.9&&b> -188.1&&!bridges.some(u=>abs(u-a)<12)
}
function depthAt(a,b){
 return channel(a,b)?4:max(0,seaLevel-altitude(a,b)+.2)
}
let afloat=null,splash=null
function leaveWater(){
 afloat=splash=null
 sea.uniforms.impact.value.z=-1;sea.uniforms.wake.value.w=0
}
function swim(dt,depth){
 if(!afloat){
 let power=clamp(hypot(speed*.42,vy)/38,.18,1)
 splash={a:x,b:z,t:time,power,vx:sin(travel)*speed,vz:-cos(travel)*speed}
 afloat={height:seaLevel,deep:0,pitch:clamp(vy*.012,-.22,0)}
 crashSound('water',power*33)
 if(air>5)best=max(best,air)
 jump=null;air=rampPitch=0;vy=clamp(vy,-6,0)
 resetSlide()
 }
 let immersion=min(1,depth/.73)
 if(idx!==manta)speed/=1+dt*immersion*(1.36+.064*abs(speed))
 let bob=.065*sin(time*4.3+x*.08)+.04*sin(time*6.1+z*.12)
 let plane=idx===manta?smooth(3,31,abs(speed)):0
 let target=seaLevel+(idx===manta?-.39+.183*plane:-.42)+bob*(1-.6*plane)
 vy+=((target-afloat.height)*39-vy*6.8)*dt
 afloat.height=max(seaLevel-depth,afloat.height+dt*vy)
 afloat.pitch=mix(afloat.pitch,.044*sin(time*3.9)+.04*min(1,abs(speed)/18),1-Math.exp(-dt*3.6))
 y=afloat.height-elevation(x,z)
 afloat.deep=depth>.84?afloat.deep+dt:0
 // Lift the bow against the last few metres of the quay before the tires meet land.
 if(idx===manta&&channel(x,z)){
 let side=Math.sign(z+100),rise=smooth(79,88.1,abs(z+100))
 afloat.height=max(afloat.height,mix(seaLevel-.33,.079,rise))
 afloat.pitch=mix(afloat.pitch,sin(pi*rise)*(-side*cos(heading))*.24,rise)
 y=afloat.height-elevation(x,z)
 }
 if(idx!==manta&&afloat.deep>2.8){reset();say('Back on the road')}
}
function marineGear(dt){
 let gear=car.userData
 let target=afloat?min(1,depthAt(x,z)*1.8)*(channel(x,z)?1-smooth(74,87,abs(z+100)):1):0
 if(state==='play'||dt===1)gear.deployed=(gear.deployed||0)+clamp(target-(gear.deployed||0),-dt*3.6,dt*2.5)
 let k=smooth(0,1,gear.deployed||0)
 for(let p of gear.pods){
 p.position.x=Math.sign(p.position.x)*(.922+.337*k)
 p.position.y=.416-.139*k
 }
 for(let p of gear.pumps)p.rotation.y=steer*.33*k
 for(let w of gear.wheels){
 w.position.y=.393+.143*k
 w.position.x=Math.sign(w.position.x)*(.884-.25*k)
 w.scale.setScalar(1-.42*k)
 }
}

function waterFrame(){
 let age=splash?time-splash.t:9
 let {impact,wake}=sea.uniforms
 if(splash&&age<3)impact.value.set(splash.a,splash.b,age,splash.power)
 else impact.value.z=-1
 wake.value.set(x,z,heading,afloat?clamp(speed/12,-1,1):0)
 drops.visible=age<1.35&&age>=0
 if(!drops.visible)return
 let {a,b,power,vx,vz}=splash,points=drops.geometry.attributes.position
 for(let i=0;i<points.count;i++){
 let t=max(0,age-.11*(i%11)/11),angle=i*2.39996
 let r=1+t*(2+power*9*(.5+.5*sin(i*39.2)))
 let h=t*(1.7+power*10*(.5+.5*cos(i*75.4))-10*t)
 let drift=(1-Math.exp(-t*4))*.067
 points.setXYZ(i,a+r*sin(angle)+vx*drift,seaLevel+h,b+r*cos(angle)+vz*drift)
 }
 points.needsUpdate=true
}
function clearJump(){
 leaveWater()
 jump=null;air=vy=y=rampPitch=settledUntil=gradeCheck=compression=0;landingAt=-1
}
function launchJump(height,vertical,gravity,pitch){
 jump={height,gravity,pitch,roll:car.rotation.z}
 vy=vertical;air=0;prevSkid=null
}
function crestVelocity(){
 if(speed<20||time<settledUntil||distanceOut(x,z)<521||abs(slip)>.42)return 0
 // Compare the incoming and outgoing grades across the wheel path.
 let span=18,u=sin(travel)*span,v=-cos(travel)*span,h=altitude(x,z)
 let before=(h-altitude(x-u,z-v))/span,after=(altitude(x+u,z+v)-h)/span
 let bend=before-after
 if(before<.007||bend<.014||after>.58*before||speed*speed*bend/span<2.7)return 0
 let tangent=(altitude(x+u*.2,z+v*.2)-altitude(x-u*.2,z-v*.2))/(.4*span)
 let lift=clamp(speed*(.094+bend*.56),3,10)+7*smooth(38,115,speed)
 return speed*max(0,tangent)+lift
}
function rideStep(dt,oldX,oldZ){
 let ground=elevation(x,z),distance=hypot(x-oldX,z-oldZ),deck=0
 let depth=depthAt(x,z)
 if(depth>0){
 if(!jump&&!afloat&&channel(x,z))launchJump(elevation(oldX,oldZ),0,19,0)
 if(!jump||jump.height+vy*dt<=seaLevel){swim(dt,depth);return}
 }else if(afloat){
 afloat=null;vy=y=0;settledUntil=time+.55
 }
 let face=0
 if(rampsActive())for(let [a,b,angle=0] of ramps){
 if(abs(x-a)>9||abs(z-b)>9)continue
 let fx=sin(angle),fz=-cos(angle),side=(x-a)*(-fz)+(z-b)*fx
 if(abs(side)>3.5)continue
 let along=(x-a)*fx+(z-b)*fz,prev=(oldX-a)*fx+(oldZ-b)*fz
 if(along>=-6&&along<=6){deck=(along+6)*.18;face=angle}
 if(!jump&&prev<6&&along>=6&&along-prev>dt*10&&y>=1.75){
 let approach=(along-prev)/dt,fast=smooth(36,115,approach)
 let slope=(altitude(x+fx*3,z+fz*3)-altitude(x-fx*3,z-fz*3))/6
 let impulse=min(46,approach*(.255+fast*.095))
 launchJump(ground+2.16,impulse+clamp(slope*approach,-impulse*.45,12),29-6*fast,.18+Math.atan(slope))
 }
 }
 if(!jump&&y>deck+.15&&deck===0)launchJump(ground+y,0,22,0)
 if(!jump&&deck===0&&time>=gradeCheck){
 gradeCheck=time+.025
 // A crest immediately before a ramp should not skip its launch surface.
 let runway=rampsActive()&&ramps.some(([a,b,r=0])=>abs(x-a)<24&&abs(z-b)<24&&abs((x-a)*cos(r)+(z-b)*sin(r))<6)
 let takeoff=runway?0:crestVelocity()
 if(takeoff)launchJump(ground,takeoff,18+max(0,speed-75)*.26,car.rotation.x)
 }
 rampPitch=mix(rampPitch,deck>0?.178*cos(heading-face):0,1-Math.exp(-dt*17))
 if(!jump){y=deck;vy=0;return}
 let g=jump.gravity
 jump.height+=vy*dt-.5*g*dt*dt;vy-=g*dt
 air+=distance
 y=jump.height-elevation(x,z)
 jump.pitch=mix(jump.pitch,clamp(Math.atan2(vy,max(12,abs(speed))),-.37,.34),1-Math.exp(-dt*7))
 jump.roll*=Math.exp(-dt*3.5)
 if(vy<0&&y<1.35){
 let [pitch,roll]=orientation(x,z,heading),blend=1-smooth(.05,1.35,y-deck)
 jump.pitch=mix(jump.pitch,pitch+rampPitch,blend)
 jump.roll=mix(jump.roll,roll,blend)
 }
 if(depth===0&&y<=deck){
 let [pitch]=orientation(x,z,heading)
 compression=clamp((speed*Math.tan(pitch)-vy)*.005,.015,.083)
 landingAt=time;settledUntil=time+.55;y=deck;vy=0;jump=null
 if(air>5){best=max(best,air);say(Math.round(air)+' m jump!')}
 air=0
 }
}

function positionCar(){
 let [pitch,bank]=orientation(x,z,heading)
 if(afloat){
 car.position.set(x,afloat.height,z)
 car.rotation.set(afloat.pitch,-heading,.032*sin(time*4.5)+(idx===manta?steer*clamp(speed*.006,-.14,.14):0),'YXZ')
 return
 }
 let settle=clamp((time-landingAt)/.24,0,1)
 let dip=jump?0:compression*sin(pi*settle)
 car.position.set(x,elevation(x,z)+y-dip,z)
 car.rotation.set(jump?jump.pitch:pitch+rampPitch,-heading,jump?jump.roll:bank+steer*min(abs(speed)*.00145,.052),'YXZ')
}
const skidGeo=new T.BufferGeometry(),rubberMarks=new Float32Array(18*1500)
skidGeo.setAttribute('position',new T.BufferAttribute(rubberMarks,3).setUsage(T.DynamicDrawUsage))
const streaks=new T.Mesh(skidGeo,new T.MeshBasicMaterial({color:0x0b0b0f,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));streaks.frustumCulled=false;scene.add(streaks)
let segment=0
function tracks(){
 if(afloat||jump||y>.13||abs(speed)<4||abs(slip)<.14&&!keys.Space&&!held.drift){prevSkid=null;return}
 let back=fleet[idx][5]*.303
 let a=x-sin(heading)*back,b=z+cos(heading)*back
 if(prevSkid&&hypot(a-prevSkid.a,b-prevSkid.b)<.17)return
 let pairs=[-1,1].map(s=>[-.102,.102].map(o=>{
 let d=s*fleet[idx][4]*.405+o,u=a+cos(heading)*d,v=b+sin(heading)*d
 return [u,elevation(u,v)+.043,v]}))
 if(prevSkid&&hypot(a-prevSkid.a,b-prevSkid.b)<12)for(let k=0;k<2;k++){
 let [p,q]=prevSkid.pairs[k],[r,t]=pairs[k]
 rubberMarks.set([...p,...q,...t,...p,...t,...r],18*segment);segment=(segment+1)%1500
 skidGeo.attributes.position.needsUpdate=true
 }
 prevSkid={a,b,pairs}
}

// A pointer belongs to its original pad. Moving between adjacent keys never releases the other thumb.
const fingers=new Map(),buttons=[...document.querySelectorAll('[data-pad]')]
let held={}
function readPads(){
 held={}
 for(let f of fingers.values())if(f.name)held[f.name]=true
 for(let b of buttons)b.classList.toggle('down',!!held[b.dataset.pad])
}
function releasePads(){fingers.clear();readPads()}
function enableTouch(){
 $('map').onclick=openAtlas
 $('map').setAttribute('aria-label','Open map')
 $('map').setAttribute('role','button')
 if(!mobile)return
 document.documentElement.classList.add('touch')
 $('atlasBack').textContent='Resume'
 $('pauseDrive').onclick=()=>screen('pause')
 $('resetCar').onclick=()=>{if(time>=0)reset()}
 $('switchCam').onclick=()=>{view=(view+1)%3}
 $('photoMode').onclick=$('leavePhoto').onclick=photo
 $('zoomPlus').onclick=()=>zoom=max(3,zoom/1.22)
 $('zoomMinus').onclick=()=>zoom=min(23,zoom*1.22)
 for(let b of buttons){
 b.onpointerdown=e=>{
 if(state!=='play'||e.button!==0)return
 e.preventDefault()
 if(b.dataset.pad==='horn')honk()
 b.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{group:b.parentElement,name:b.dataset.pad})
 readPads()
 }
 b.onpointermove=e=>{
 let f=fingers.get(e.pointerId)
 if(!f)return
 let el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pad]')
 let next=el?.parentElement===f.group?el.dataset.pad:null
 if(!next){
 let r=f.group.getBoundingClientRect()
 if(e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12)return
 }
 if(f.name!==next){f.name=next;readPads()}
 }
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{if(fingers.delete(e.pointerId))readPads()}
 b.oncontextmenu=e=>e.preventDefault()
 }
 matchMedia('(orientation:portrait)').addEventListener('change',releasePads)
 for(let pad of buttons)pad.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
 document.addEventListener('dblclick',e=>{if(e.target.closest('button,#map,#view'))e.preventDefault()})
}
function pauseOnBlur(){
 releasePads();keys={}
 if($('settings').open&&lastState==='play')lastState='pause'
 if(state==='play'){screen('pause');mixAudio(0)}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pauseOnBlur()
 })

// Vertical takeoff, altitude hold and precision landing. y remains terrain-relative.
let flight='',cruise=0,wingSpan=0
function stow(){
 clearJump()
 if(flight)until=0
 flight='';wingSpan=0
 if(car?.userData.wings)for(let w of car.userData.wings)w.visible=false
 if(car?.userData.ao)car.userData.ao.visible=true
 if(idx===manta&&car)marineGear(1)
}
function landingClear(){
 if(!onTarmac(x,z)||!valid(x,z)||traffic.some(t=>hypot(t.x-x,t.z-z)<5))return false
 for(let s of [-1,1])for(let d of [-1,1]){
 let a=x+2.15*s*sin(heading)+d*cos(heading),b=z-2.15*s*cos(heading)+d*sin(heading)
 if(!valid(a,b)||abs(elevation(a,b)-elevation(x,z))>1)return false
 }
 for(let [a,b,u,v,r,,piece] of fences.get(key(x,z))||[]){
 if(piece?.broken)continue
 let t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
 if(hypot(x-a-u*t,z-b-v*t)<2.45+r)return false
 }
 return true
}
function toggleFlight(){
 if(afloat||idx!==22||state!=='play'||mode!==0)return
 if(!flight){
 jump=null;rampPitch=0;flight='launch';cruise=145;resetSlide();air=vy=speed=rebound=0;chase=arm=null;say('Vertical takeoff')
 }else if(flight==='landing'){
 flight='launch';cruise=max(y,60);say('Climbing')
 }else{
 speed=0
 if(!landingClear()){say('Find a clear road');return}
 flight='landing';say('Landing')
 }
}
$('fly').onclick=toggleFlight
function flyStep(dt,brake){
 let ground=elevation(x,z),height=ground+y
 if(flight==='cruise'){
 let climb=Number(!!(keys.KeyJ||held.up))-Number(!!(keys.KeyQ||held.down))
 cruise=clamp(cruise+climb*dt*60,26,320)
 if(brake||keys.Space)speed=max(0,speed-65*dt)
 speed=max(0,speed)
 heading=wrap(heading+steer*dt*1.72/(1+speed*.006));travel=heading
 let a=x+sin(heading)*speed*dt,b=z-cos(heading)*speed*dt
 if(abs(a)>2315||abs(b)>2325){speed=0;say('Map edge • Turn back')}
 else{
 let roof=0
 for(let [u,v,w,d,c=1,s=0,top=24] of obstacles.get(key(a,b))||[]){
 if(abs((u-a)*c+(v-b)*s)<w+4&&abs((v-b)*c-(u-a)*s)<d+4)roof=max(roof,top+5)
 }
 if(roof>height-elevation(a,b)&&speed>0){speed=0;cruise=max(cruise,roof+4);say('Climbing above roof')}
 else{x=a;z=b;cruise=max(cruise,roof)}
 }
 }else{speed=0;boost=false}
 ground=elevation(x,z)
 let land=flight==='landing'
 if(land&&y<5&&!landingClear()){flight='launch';cruise=32;land=false;say('Landing area blocked')}
 let goal=land?0:cruise
 let desired=clamp((goal-(height-ground))*2.2,-56,65)
 vy=mix(vy,desired,1-Math.exp(-dt*7))
 y=max(flight==='cruise'?24:0,height-ground+vy*dt)
 if(flight==='launch'&&y>=min(40,goal*.9)){flight='cruise';say('Green means clear to land')}
 if(land&&y<.12){stow();vy=y=steer=0;resetSlide();say('Touchdown')}
 wingSpan=clamp(wingSpan+(flight&&y>6?1:-1)*dt*2.2,0,1)
 for(let w of car.userData.wings){w.visible=wingSpan>.01;w.scale.x=max(.01,wingSpan)}
 advanceTraffic(dt);car.userData.ao.visible=!afloat&&y<.22
 if(!flight){positionCar();return}
 car.position.set(x,ground+y,z)
 car.rotation.set(vy*.003,-heading,-steer*.49*wingSpan,'YXZ')
}

// Use the graded road centrelines for both the gates and the competitors.
// Keep the ends of each straight so a tight turn cannot cut a city block.
function circuit(){
 const side=city?1:-1,outer=city?14:2,core=roadNet.length-inner.length
 const track=[]
 function leg(points){
 let last=track.at(-1)??[0,60]
 for(let i=0;i<points.length;i++){
 let p=points[i],gap=hypot(p[0]-last[0],p[1]-last[1])
 if(gap<62&&i<points.length-1)continue
 if(gap<33&&track.length)track.pop()
 track.push(p);last=p
 }
 }
 function slice(i,from,to){
 let line=roadNet[i]
 function index([u,v]){
 let best=Infinity,at=0
 for(let j=0;j<line.length;j++){
 let d=(line[j][0]-u)**2+(line[j][1]-v)**2
 if(d<best){best=d;at=j}
 }
 return at
 }
 let a=index(from),b=index(to)
 leg(a<b?line.slice(a,b+1):line.slice(b,a+1).reverse())
 }
 slice(core+2,[0,60],[0,-400])
 slice(core+5,[0,-400],[side*503,-400])
 leg(roadNet[outer+1])
 leg([-195,-130,-65,0].map(z=>[side*1720,z]))
 leg(roadNet[outer+5].slice().reverse())
 slice(core+6,[side*503,100],[0,100])
 leg([[0,60]])
 return track
}
function rivalPoint(i,lane){
 const [a,b]=course[i],p=course[i-1]||[0,60],q=course[i+1]||[0,40]
 let dx=q[0]-p[0],dz=q[1]-p[1],k=lane/max(1,hypot(dx,dz))
 // Hold the lane until the rear wheels have cleared the bridge rail.
 if(abs(abs(a)-1720)<1&&b===0)return [a-lane,b+7]
 return [a-dz*k,b+dx*k]
}
function racePlace(){
 if(mode!==1)return 1
 let place=1
 for(let d of drivers){
 let p=d.m.position
 if(d.n>cp||d.n===cp&&target&&hypot(p.x-target[0],p.z-target[1])<hypot(x-target[0],z-target[1]))place++
 }
 return place
}

// A small downtown road graph. Solve once per fare, then follow the
// decreasing distances from the nearest road after a turn or a missed exit.
let streetsGraph=null,cabPath=[],cabTarget=null,cabNext=0
function cabGraph(){
 const nodes=[],grid=new Map()
 function link(a,b,d){a.links.push([b,d]);b.links.push([a,d])}
 for(let line of roadNet.slice(-inner.length)){
 let prev=null
 for(let i=0;i<line.length;i+=3){
 let [a,b]=line[i],p={a,b,line,links:[]}
 if(!valid(a,b)){prev=null;continue}
 if(prev)link(prev,p,hypot(prev.a-a,prev.b-b))
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
 for(let q of grid.get(key(a+u*32,b+v*32))||[]){
 if(q.line===line)continue
 let d=hypot(q.a-a,q.b-b)
 if(d<10&&valid((q.a+a)/2,(q.b+b)/2))link(q,p,max(.01,d))
 }
 }
 let k=key(a,b)
 if(!grid.has(k))grid.set(k,[])
 grid.get(k).push(p);nodes.push(p);prev=p
 }
 }
 return nodes
}
function nearestStreet(a,b){
 let nearest,best=Infinity
 for(let p of streetsGraph){
 let d=(p.a-a)**2+(p.b-b)**2
 if(d<best){nearest=p;best=d}
 }
 return nearest
}
function cabDirections(){
 if(mode!==2||!target)return
 if(cabTarget===target&&time<cabNext)return
 streetsGraph??=cabGraph()
 if(cabTarget!==target){
 cabTarget=target
 for(let p of streetsGraph){p.cost=Infinity;p.next=null}
 let end=nearestStreet(...target),queue=[end]
 end.cost=0
 for(let i=0;i<queue.length;i++){
 let p=queue[i]
 for(let [other,d] of p.links)if(p.cost+d<other.cost){
 other.cost=p.cost+d;other.next=p;queue.push(other)
 }
 }
 }
 cabNext=time+.24
 cabPath.length=0
 for(let p=nearestStreet(x,z);p&&Number.isFinite(p.cost);p=p.next)cabPath.push([p.a,p.b])
 cabPath.push(target)
}
function recordKey(){return 'bayshift.best.1.'+city+'.'+mode}
function bestResult(value){
 if(!value||!mode)return ''
 let key=recordKey(),old=0
 try{old=Number(localStorage.getItem(key))}catch{}
 let improved=!(old>0)||(mode<=2?value<old:value>old)
 if(improved)try{localStorage.setItem(key,String(value))}catch{return ''}
 let score=improved?value:old
 return (improved?'New best':'Best')+'  '+(mode<=2?score.toFixed(2)+' s':Math.floor(score)+(mode===3?' m':' pts'))
}

function start(){
 stow()
 if(!ready)return
 mapTick=-10;segment=0;prevTask="";if(mixBus){mixBus.gear=1;mixBus.shift=0}
 clear();restoreRails();audio();screen('play');speed=heading=steer=y=vy=cp=best=air=finish=0;x=mode===3||mode===2?4:3;z=mode===3?270:60;boost=false;time=mode===1?-3:0;notice='';until=0
 course=mode===2?[[0,0],[-400,0],[-400,-300],[0,-300],[0,200],[300,200]]:[]
 if(mode===1)course=circuit()
 cabPath=[];cabTarget=null;cabNext=0
 target=course[0];car.position.set(x,0,z);car.rotation.set(0,0,0)
 rubberMarks.fill(0);skidGeo.attributes.position.needsUpdate=true;driftSum=0;resetSlide()
 if(mode===0)spawnAt(launch===4?9:launch)
 if(mode===4)spawnAt(3)
 if(mode===1)for(let i=0;i<3;i++){let m=vehicle([1,3,5][i], [0x23cfaa,0x5394ff,0xffcc00][i],true);m.position.set([-7,-3,7][i],0,60);drivers.push({m,n:0,v:0,limit:31+i*5,lane:m.position.x*.78})}
 else if(mode===0||mode===2)populate()
}
$('go').onclick=$('retry').onclick=start;$('resume').onclick=()=>screen('play');$('back').onclick=()=>{clear();screen('menu');choose(idx,paint)}
// Check space for the whole car, including long vehicles and both bumpers.
function recoveryClear(a,b,angle){
 const r=fleet[idx][4]*.5+.18,len=fleet[idx][5]*.5-r
 const fx=sin(angle),fz=-cos(angle)
 if(!onTarmac(a,b)||rampsActive()&&ramps.some(([u,v])=>abs(a-u)<11&&abs(b-v)<11))return false
 for(let t of traffic)if(abs(t.x-a)<12&&abs(t.z-b)<12&&hypot(t.x-a,t.z-b)<len+6)return false
 for(let d of drivers)if(hypot(d.m.position.x-a,d.m.position.z-b)<len+6)return false
 let n=max(1,Math.ceil(len))
 for(let i=-n;i<=n;i++){
 let u=a+fx*i*len/n,v=b+fz*i*len/n
 if(!valid(u,v)||depthAt(u,v)||!valid(u+fz*r,v-fx*r)||!valid(u-fz*r,v+fx*r))return false
 for(let [p,q,dx,dz,radius,,piece] of fences.get(key(u,v))||[]){
 if(piece?.broken)continue
 let k=clamp(((u-p)*dx+(v-q)*dz)/(dx*dx+dz*dz||1),0,1)
 if((u-p-dx*k)**2+(v-q-dz*k)**2<(radius+r)**2)return false
 }
 }
 return true
}
function reset(){
 stow()
 // Test nearby samples first. Avoid a full traffic scan for every road vertex.
 let spots=[]
 for(let radius of [45,210,900,6400]){
 for(let line of roadNet)for(let i=1;i<line.length;i++){
 let [a,b]=line[i]
 if(abs(a-x)>radius||abs(b-z)>radius)continue
 let d=(a-x)**2+(b-z)**2
 if(d<=radius*radius)spots.push({line,i,a,b,d})
 }
 spots.sort((a,b)=>a.d-b.d)
 let spot=spots.find(p=>{
 let [u,v]=p.line[p.i-1]
 p.angle=Math.atan2(p.a-u,v-p.b)
 return recoveryClear(p.a,p.b,p.angle)
 })
 if(spot){
 x=spot.a;z=spot.b;heading=wrap(spot.angle+(cos(spot.angle-heading)<0?pi:0))
 break
 }
 spots.length=0
 }
 speed=steer=rebound=0;boost=false;resetSlide()
 chase=arm=null;lastBlock=lastImpact=-10;contactUntil=-1;mapTick=-10;cabNext=0
 positionCar();refreshCars();scanWait=0
}
onkeydown=e=>{
 if(e.repeat||!ready)return
 let k=e.code
 if((k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&state!=='play')return
 if($('settings').open){if(k==='KeyM')toggle();if(k==='KeyH')setOption('weather',(options.weather+1)%weatherNames.length);if(k==='KeyO'){e.preventDefault();closeOptions()}return}
 if(k==='KeyO'&&$('list').hidden){openOptions();return}
 if(k==='KeyH'&&ready){setOption('weather',(options.weather+1)%weatherNames.length);if(state==='play')say(weatherNames[options.weather]);return}
 if(['Space','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault()
 keys[k]=true
 if(k==='KeyE')honk();if(k==='KeyM')toggle();if(ready&&(k==='KeyT'||k==='KeyY'))adjustTraffic(k==='KeyY')
 if(k==='Tab'&&(state==='play'||state==='atlas')||k==='KeyG'||state==='atlas'&&k==='Escape'){e.preventDefault();openAtlas();return}
 if(state==='atlas'&&mode===0&&/^Digit[1-9]$/.test(k)){$('travel').children[Number(k.slice(-1))-1].click();return}
 if(k==='KeyP'||k==='Escape'&&state==='photo'){photo();return}
 if(!ready)return
 if(state==='menu'){
 if(k==='Escape')$('list').hidden=true
 else if($('list').hidden){if(k==='Enter')start();if(k==='ArrowLeft')choose(idx-1);if(k==='ArrowRight')choose(idx+1)}
 }else if(state==='play'){
 if(k==='Escape')screen('pause');if(k==='KeyF'){e.preventDefault();toggleFlight()};if(k==='KeyR'&&time>=0)reset();if(k==='KeyC')view=(view+1)%3
 }else if(state==='pause'&&(k==='Escape'||k==='Enter'))screen('play')
 else if(state==='done'&&k==='Enter')start()
}
onkeyup=e=>keys[e.code]=false;onblur=pauseOnBlur
let lastBlock=-10,blockedSign=1,arm=null
let cameraGrade=0,chase=null,densityIndex=2,paceIndex=1,rebound=0,contactUntil=-1
const amounts=['Off','Light','Normal','Busy'],paces=['Slow','Normal','Fast']
function trafficUI(){
 for(let o of document.querySelectorAll('.trafficControls'))o.hidden=!(mode===0||mode===2)||state==='done'
 for(let b of document.querySelectorAll('.density'))b.textContent='Traffic · '+amounts[densityIndex]
 for(let b of document.querySelectorAll('.pace')){b.textContent='Pace · '+paces[paceIndex];b.disabled=!densityIndex}
}
function adjustTraffic(pace){
 if(![0,2].includes(mode)||!['play','menu','pause'].includes(state))return
 if(pace){if(!densityIndex)return;paceIndex=(paceIndex+1)%3}
 else{densityIndex=(densityIndex+1)%4;if(state!=='menu')populateAgain()}
 trafficUI()
 if(state==='play')say(pace?'Traffic pace · '+paces[paceIndex]:'Traffic · '+amounts[densityIndex])
}
for(let b of document.querySelectorAll('.density,.pace'))b.onclick=()=>{adjustTraffic(b.classList.contains('pace'));b.blur()}
const fences=new Map(),pool=[],traffic=[]
const sections=[],fragments=[]
function restoreRails(){
 restoreTrees();resetCrowd();hornUntil=-1;releaseHorn()
 resetCones()
 for(let piece of sections){
 if(piece.broken)for(let [id,m] of piece.slots){piece.mesh.setMatrixAt(id,m);piece.mesh.instanceMatrix.needsUpdate=true}
 piece.broken=false
 }
 for(let d of fragments)scene.remove(d.obj)
 fragments.length=0
}
function shatter(piece,nx,nz){
 if(!piece||piece.broken||!piece.mesh)return
 piece.broken=true
 for(let [id,m] of piece.slots){
 let obj=new T.Mesh(cube,mat)
 obj.material=piece.wood?timber:brokenMetal
 m.decompose(obj.position,obj.quaternion,obj.scale)
 obj.castShadow=true;scene.add(obj)
 fragments.push({obj,age:0,x:-nx*(4+Math.random()*7),z:-nz*(4+Math.random()*7),vy:3+Math.random()*5,roll:Math.random()*8-4})
 piece.mesh.setMatrixAt(id,new T.Matrix4().makeScale(0,0,0))
 }
 piece.mesh.instanceMatrix.needsUpdate=true
}
const timber=new T.MeshStandardMaterial({color:0x885f39})
const brokenMetal=new T.MeshStandardMaterial({color:0x929b9e,roughness:.53,metalness:.55})
function debrisStep(dt){
 treeStep()
 coneStep(dt)
 for(let i=fragments.length-1;i>=0;i--){
 let d=fragments[i],o=d.obj,p=o.position
 d.age+=dt;d.vy-=20*dt;p.x+=dt*d.x;p.z+=dt*d.z;p.y+=d.vy*dt
 let floor=altitude(p.x,p.z)+.15
 if(p.y<floor){p.y=floor;d.vy*= -.24;d.x*=.65;d.z*=.65;d.roll*=.54}
 o.rotation.y+=d.roll*dt;o.rotation.x+=d.roll*dt*.63
 if(d.age>2)o.scale.multiplyScalar(Math.exp(-dt*5))
 if(d.age>3){scene.remove(o);fragments.splice(i,1)}
 }
}

function rail(a,b,c,d,r,piece=null,top=8){
 let count=Math.ceil(hypot(c-a,d-b)/12)||1
 for(let i=0;i<count;i++){
 let u=mix(a,c,i/count),v=mix(b,d,i/count),dx=(c-a)/count,dz=(d-b)/count
 register(fences,[u,v,dx,dz,r,null,piece,top],max(abs(dx),abs(dz))+8)
 }
}

function moveBody(dx,dz){

 let n=Math.ceil(hypot(dx,dz)/.43)||1
 for(let i=0;i<n;i++){
 if(valid(x+dx/n,z,true))x+=dx/n;else{deflect(-Math.sign(dx),0);break}
 if(valid(x,z+dz/n,true))z+=dz/n;else{deflect(0,-Math.sign(dz));break}
 let old=speed
 contacts()
 if(old!==speed)break
 }
}
let lastImpact=-10,flashX=0,flashZ=0,flashY=0,flashForce=0
const debris=new T.BufferGeometry(),sparks=new Float32Array(36*6)
debris.setAttribute('position',new T.BufferAttribute(sparks,3))
const scrape=new T.LineSegments(debris,new T.LineBasicMaterial({color:0xffc069,transparent:true,blending:T.AdditiveBlending}))
scrape.frustumCulled=false;scene.add(scrape)
function impacts(){
 let t=time-lastImpact
 scrape.visible=state==='play'&&t>=0&&t<.46
 if(!scrape.visible)return
 cam.position.y+=flashForce*.024*sin(t*44)*Math.exp(-t*14)
 scrape.material.opacity=1-t/.46
 for(let i=0;i<36;i++)for(let k=0;k<2;k++){
 let u=t+.021*k,j=i*6+k*3
 sparks[j]=flashX+sin(i*4.24)*u*(3+i%9)
 sparks[j+1]=flashY+u*(2+i%5)-12*u*u
 sparks[j+2]=flashZ+cos(i*4.24)*u*(3+i%9)
 }
 debris.attributes.position.needsUpdate=true
}
// One impulse per contact. Keep the rolling direction locked to the wheels.

function deflect(nx,nz,t=null){
 const sign=Math.sign(speed),v=abs(speed)
 if(v<.01)return
 let ax=sin(heading)*sign,az=-cos(heading)*sign
 let approach=clamp(-ax*nx-az*nz,0,1)
 if(approach<.001)return
 let along=ax*nz-az*nx
 if(t){
 let alignment=sin(t.rot)*ax-cos(t.rot)*az
 let closing=max(0,v-t.v*alignment)
 if(alignment>.65){
 // A rear tap transfers momentum to the lead car, even in a stopped queue.
 let push=closing*.58*approach
 t.v+=push;t.yield=clamp((t.yield||0)+min(1.35,push*.075),-1.8,1.8)
 speed=sign*max(0,v-closing*.48*approach)
 resetSlide();return
 }
 // Push away from the point of contact. A side hit overrides horn yielding.
 let lateral=-nx*cos(t.rot)-nz*sin(t.rot)
 if(time>=(t.impactUntil||0)){
 t.v*=.63
 t.impactUntil=time+.28
 t.moveUntil=0;t.margin=0
 let shove=abs(lateral)>.15?lateral:1
 t.yield=clamp((t.offset||0)+shove*clamp(closing*approach*.058,.45,1.65),-1.8,1.8)
 }
 }
 if(abs(along)<=.36&&!t){
 let pinned=time-lastBlock<1.25&&blockedSign===sign&&v<18
 lastBlock=time;blockedSign=sign
 if(pinned||v<=3.4){
 speed=0;slip=loss=0;travel=heading
 return
 }
 }else if(time<contactUntil)return
 // Resolve the blocked component in position space. Leave orientation to steering.
 if(abs(along)>.36){
 speed=sign*v*(.97-.47*approach*approach)
 }else if(v>3.4){
 speed=-sign*min(9,v*(t?.24:.20))
 rebound=.23
 }else speed*=.56
 contactUntil=time+.32;resetSlide()
}
function contacts(){
 if(y>60)return
 let rad=fleet[idx][4]*.49,len=fleet[idx][5]*.49-rad,steps=Math.ceil(len/.58)
 let sx=sin(heading),sz=-cos(heading)
 function check(a,b,dx,dz,r,t,piece,top=t?2:8){
 if(y>(piece?.tree?top:piece?(piece.cone?.79:piece.wood?1.24:.96):top))return
 if(piece?.broken)return
 let push=0,nx=0,nz=0
 for(let i=-steps;i<=steps;i++){
 let u=x-a+sx*i*len/steps,v=z-b+sz*i*len/steps
 let q=clamp((u*dx+v*dz)/(dx*dx+dz*dz||1),0,1)
 u-=dx*q;v-=dz*q
 let l=u*u+v*v
 if(l>=(rad+r)**2)continue
 l=Math.sqrt(l)||.001
 if(rad+r-l>push){push=rad+r-l;nx=u/l;nz=v/l}
 }
 if(!push)return
 if(piece?.tree){if(abs(speed)>.12)fell(piece);return}
 if(piece?.cone){if(abs(speed)>.05)hitCone(piece,nx,nz);return}
 let vx=sin(travel)*speed,vz=-cos(travel)*speed,impact=-(nx*vx+nz*vz)
 // Release the whole bay before pushing the car back, including tangential scrapes.
 let shear=abs(vx*nz-vz*nx)
 let snap=piece&&impact>=-.05&&hypot(max(0,impact),shear*.65)>(piece.wood?4.6:7.8)
 if(snap){
 for(let p of [piece.prev,piece,piece.next])shatter(p,nx,nz)
 if(time-lastImpact>.105){
 lastImpact=time;flashForce=min(.8,abs(speed)/45);flashX=x-nx*rad;flashZ=z-nz*rad;flashY=elevation(x,z)+.64
 crashSound(piece.wood?'wood':'metal',abs(speed))
 speed*=1-(piece.wood?.07:.17)*(.48+.52*max(0,impact)/max(.1,abs(speed)))
 }
 resetSlide();return
 }
 let correction=t?min(.19,push):push
 let ax=x+nx*correction,az=z+nz*correction
 if(valid(ax,az)){x=ax;z=az}
 if(t&&impact<=0)t.v*=.85
 if(impact<=0)return
 if(impact>3&&time-lastImpact>.28&&(t||time-lastBlock>=1.25||abs(speed)>=18)){
 lastImpact=time;flashForce=min(1,impact/25);flashX=x-nx*rad;flashZ=z-nz*rad;flashY=elevation(x,z)+.64
 crashSound(t?'car':'solid',impact)
 }
 deflect(nx,nz,t)
 }
 for(let f of fences.get(key(x,z))||[])check(...f)
 for(let t of (traffic.length>40?visibleCars:traffic))if(t.visible!==false&&abs(t.x-x)<11&&abs(t.z-z)<11){
 let u=sin(t.rot)*(t.len??1.24),v=-cos(t.rot)*(t.len??1.24)
 check(t.x-u,t.z-v,2*u,2*v,t.rad??1,t)
 }
}
// Match road ends to nearby junctions and give every incoming lane one outgoing lane.
// The resulting circuits preserve distance, lane position and heading through wraparound.
let routes=null
function makeRoutes(){
 const nodes=[],cuts=roadNet.map(()=>[]),edges=[]
 for(let line of roadNet)for(let [a,b] of [line[0],line.at(-1)]){
 if(!nodes.some(n=>hypot(n.a-a,n.b-b)<12))nodes.push({a,b,arms:[]})
 }
 for(let [i,line] of roadNet.entries()){
 for(let n of nodes){
 let best=12,k=-1
 for(let j=0;j<line.length;j++){
 let u=line[j][0]-n.a,v=line[j][1]-n.b
 if(abs(u)>best||abs(v)>best)continue
 let d=hypot(u,v)
 if(d<best){best=d;k=j}
 }
 if(k>=0)cuts[i].push({k,n})
 }
 let ends=cuts[i].sort((a,b)=>a.k-b.k)
 for(let j=1;j<ends.length;j++){
 let l=ends[j-1],r=ends[j]
 if(r.k-l.k<4)continue
 function arm(from,to,dir){
 let pts=[],pad=min(4,Math.floor((r.k-l.k-2)/2))
 for(let k=from.k+pad*dir;k!==to.k+(1-pad)*dir;k+=dir){
 let [a,b]=line[k],u=line[min(line.length-1,k+1)],v=line[max(0,k-1)]
 let dx=dir*(u[0]-v[0]),dz=dir*(u[1]-v[1]),L=hypot(dx,dz)||1
 dx/=L;dz/=L
 let light=line.lights?.find(o=>Math.round(o.at*(line.length-1))===k)
 pts.push({x:a-dz*3.65,z:b+dx*3.65,dx,dz,limit:i<26?22:14,axis:light?.axis})
 }
 let arm={pts,i,from,to}
 from.n.arms.push(arm);edges.push(arm)
 return arm
 }
 let a=arm(l,r,1),b=arm(r,l,-1);a.rev=b;b.rev=a
 }
 }
 for(let n of nodes){
 const angle=e=>Math.atan2(e.pts[0].dz,e.pts[0].dx)
 n.arms.sort((a,b)=>angle(a)-angle(b))
 let N=n.arms.length
 for(let [i,out] of n.arms.entries())out.rev.next=n.arms[(i+Math.floor(N/2))%N]
 }
 let lines=[]
 for(let edge of edges){
 if(edge.done)continue
 let e=edge,path=[],load=0
 do{
 e.done=true
 let a=e.pts.at(-1),b=e.next.pts[0],uturn=e.next===e.rev
 let len=uturn?5.05:clamp(hypot(b.x-a.x,b.z-a.z)*.49,4,12)
 path.push(...e.pts)
 load+=e.pts.length*3/(e.i===2||e.i===14?124:e.i>=55?119:e.i>=26?112:206)
 let dot=a.dx*b.dx+a.dz*b.dz
 for(let j=1;j<15;j++){
 let k=j/15,q=1-k
 let bez=(u,v,du,dv)=>u*q*q*q+3*(u+du*len)*q*q*k+3*(v-dv*len)*q*k*k+v*k*k*k
 path.push({x:bez(a.x,b.x,a.dx,b.dx),z:bez(a.z,b.z,a.dz,b.dz),limit:uturn?4.2:dot<.73?7:14})
 }
 e=e.next
 }while(e!==edge)
 // Align bridge lanes to the actual straight deck, including the tower clearance.
 for(let p of path){
 let c=Math.sign(p.x)*400
 if(abs(p.x-c)<15&&p.z<0&&p.z>-200){
 let f=1-smooth(68,99,abs(p.z+100))
 p.x=mix(p.x,c+(p.dz>0?-3.65:3.65),f)
 }
 if(abs(abs(p.x)-1720)<30&&abs(p.z)<10){
 let f=(1-smooth(10,30,abs(abs(p.x)-1720)))*(1-smooth(1,10,abs(p.z)))
 p.z+=f*3.6
 }
 }
 // Give stunt ramps a clear shoulder. Shift each passing lane smoothly before the ramp.
 for(let [u,v,yaw=0] of ramps){
 let L=path.length,visits=[]
 for(let j=0;j<L;j++){
 let p=path[j]
 if(abs(p.x-u)>12||abs(p.z-v)>12)continue
 let d=hypot(p.x-u,p.z-v),prev=path[(j+L-1)%L],next=path[(j+1)%L]
 if(d<=hypot(prev.x-u,prev.z-v)&&d<hypot(next.x-u,next.z-v))visits.push(j)
 }
 for(let j of visits){
 let before=path[(j+L-1)%L],after=path[(j+1)%L]
 let angle=Math.atan2(after.x-before.x,before.z-after.z),nx=cos(angle),nz=sin(angle)
 let offset=(path[j].x-u)*nx+(path[j].z-v)*nz
 let delta=Math.sign(offset||1)*max(0,3.6*abs(cos(angle-yaw))+6*abs(sin(angle-yaw))+2.1-abs(offset))
 for(let k=-26;k<=26;k++){
 let p=path[(j+k+L)%L],f=1-smooth(11,35,hypot(p.x-u,p.z-v))
 p.rampX=(p.rampX||0)+nx*delta*f;p.rampZ=(p.rampZ||0)+nz*delta*f
 }
 }
 }
 let total=0,L=path.length
 for(let j=0;j<L;j++){
 let p=path[j],prev=path[(j+L-1)%L],next=path[(j+1)%L]
 p.at=total;p.len=hypot(next.x-p.x,next.z-p.z)
 p.rot=Math.atan2(next.x-prev.x,prev.z-next.z)
 total+=p.len
 }
 // Brake into a curve rather than snapping to the next segment's yaw.
 for(let k=L*2-1;k>=0;k--){
 let p=path[k%L],n=path[(k+1)%L]
 p.limit=min(p.limit,Math.sqrt(n.limit*n.limit+9*p.len))
 }
 lines.push({path,size:total,load})
 }
 return lines
}
function locate(t){
 let {path,size}=t.route,j=t.j
 if(path[j].at>t.dist)j=0
 while(j+1<path.length&&path[j+1].at<=t.dist)j++
 let a=path[j],b=path[(j+1)%path.length],s=clamp((t.dist-a.at)/max(.0001,a.len),0,1)
 t.j=j
 let rot=a.rot+wrap(b.rot-a.rot)*s
 t.curve=clamp(wrap(b.rot-a.rot)*2,-.27,.27);t.rot=rot
 t.x=mix(a.x,b.x,s)+cos(rot)*t.offset;t.z=mix(a.z,b.z,s)+sin(rot)*t.offset
 if(rampMix>0&&(a.rampX||a.rampZ||b.rampX||b.rampZ)){
 let dx=(b.rampX||0)-(a.rampX||0),dz=(b.rampZ||0)-(a.rampZ||0)
 t.x+=((a.rampX||0)+dx*s)*rampMix;t.z+=((a.rampZ||0)+dz*s)*rampMix
 t.rot+=Math.atan2((cos(rot)*dx+sin(rot)*dz)*rampMix,max(.1,a.len))
 }
}
function populateAgain(){traffic.length=0;populate()}
function populate(){
 rampMix=Number(rampsActive())
 localCars.length=visibleCars.length=0;trafficClock=distantIndex=0
 pool.forEach(p=>{p.t=null;p.m.visible=false})
 if(!densityIndex)return
 scanWait=0;lastImpact=-10
 if(!pool.length)for(let i=0;i<40;i++){
 let n=[6,10,4,8,11,7,14,5,3,9,13,1,12,15,2,6][i%16]
 let m=vehicle(n,i<16?factory[n]:[0x9c1624,0x384761,0xc9c7bd,0x212631,0xb7b9c5][i%5],true)
 m.visible=false;pool.push({m,n,t:null})
 }
 routes??=makeRoutes()
 let occupied=new Map()
 for(let route of routes){
 let {size,path}=route,cars=[],n=max(1,Math.round(route.load*[0,.44,1,1.75][densityIndex])),spacing=size/n
 for(let i=0;i<n;i++){
 let t={id:traffic.length,route,size,j:0,style:.89+random()*.22,offset:0,margin:0,moveUntil:0,yield:0,wait:0,visible:false}
 for(let k=0;k<7;k++){
 t.dist=(i+.12+random()*.76)*spacing;locate(t)
 if(hypot(t.x-x,t.z-z)<38||hypot(t.x,t.z)<17||junctions.some(([a,b])=>abs(a-t.x)<16&&abs(b-t.z)<16)||!valid(t.x,t.z))continue
 if(occupied.get(key(t.x,t.z))?.some(c=>hypot(c[0]-t.x,c[1]-t.z)<7))continue
 t.v=path[t.j].limit*[.65,1,1.35][paceIndex]
 cars.push(t);traffic.push(t);register(occupied,[t.x,t.z],8)
 break
 }
 }
 cars.forEach((t,i)=>t.next=cars[(i+1)%cars.length])
 }
 refreshCars()
}

let scanWait=0,trafficClock=0,distantIndex=0
const localCars=[],visibleCars=[]
function refreshCars(){
 localCars.length=0
 for(let t of traffic){
 t.local=abs(t.x-x)<325&&abs(t.z-z)<325
 if(t.local)localCars.push(t)
 }
}
// Sample actual curved paths, including offset lanes, before assigning priority.
function forecast(t){
 const sample=t.probe??={route:t.route}
 sample.j=t.j;sample.offset=t.offset
 let points=t.future??=new Float32Array(12)
 for(let k=0;k<6;k++){
 sample.dist=(t.dist+t.v*(k+1)*.25)%t.size;locate(sample)
 points[2*k]=sample.x;points[2*k+1]=sample.z
 }
 t.closeCars??=[];t.closeCars.length=0
}
function anticipate(){
 const nearby=localCars.filter(t=>abs(t.x-x)<172&&abs(t.z-z)<172)
 for(let t of nearby)forecast(t)
 for(let t of nearby){
 t.cap=Infinity
 if(sounding()||y<2&&speed>t.v+12&&cos(t.rot-heading)>.85&&abs(t.x-x)+abs(t.z-z)<45)giveRoom(t)
 // Predict crossing conflicts with the player. Brake before the paths overlap.
 if(y<2){
 let a=x-t.x,b=z-t.z,u=sin(t.rot),v=-cos(t.rot)
 let along=a*u+b*v,across=a*v-b*u
 if(along>0&&along<68&&abs(across)<52){
 let vx=sin(travel)*speed,vz=-cos(travel)*speed
 let lateral=vx*v-vz*u
 if(across*lateral<0&&abs(lateral)>1.5){
 let eta=-across/lateral,at=along+(vx*u+vz*v)*eta
 if(eta<2.7&&at>0&&abs(at-t.v*eta)<8+t.v*.45)t.cap=min(t.cap,Math.sqrt(max(0,24*(at-6.5))))
 }
 let closing=t.v-(vx*u+vz*v)
 if(abs(across)<2.55&&closing>0&&cos(heading-t.rot)>.45){
 let room=along-3.2-fleet[idx][5]*.5
 t.cap=min(t.cap,max(0,t.v-closing+max(0,room-t.v*.7)*.78))
 }
 }
 }
 let path=t.route.path
 for(let k=0;k<32;k++){
 let p=path[(t.j+k)%path.length]
 let stop=(p.at-t.dist+t.size)%t.size
 if(k&&stop>65)break
 if(p.axis!=null&&stop>16&&!green(p.axis))t.cap=min(t.cap,Math.sqrt(max(0,11*(stop-17))))
 }
 let dx=sin(t.rot),dz=-cos(t.rot)
 if(t.giveWay){
 let o=t.giveWay
 if(time>t.holdUntil||hypot(o.x-t.conflictX,o.z-t.conflictZ)>t.conflictRange+3)t.giveWay=null
 else t.cap=min(t.cap,max(0,(hypot(t.x-t.conflictX,t.z-t.conflictZ)-5.7)*.72))
 }
 for(let other of nearby){
 if(t===other)continue
 let u=other.x-t.x,v=other.z-t.z,long=u*dx+v*dz,lat=u*dz-v*dx
 if(abs(u)<12&&abs(v)<12)t.closeCars.push(other)
 if(long<=0||long>48||abs(lat)>26)continue
 if(abs(lat)<17&&long<40){
 for(let j=0;j<12;j+=2){
 let a=t.future[j]-other.future[j],b=t.future[j+1]-other.future[j+1]
 if(a*a+b*b>25)continue
 let crossing=u*sin(other.rot)-v*cos(other.rot)
 if(long> -crossing+.4||abs(long+crossing)<=.4&&t.id>other.id)
 t.cap=min(t.cap,max(0,t.v-6/(.25+j*.125)))
 break
 }
 }
 let alignment=cos(t.rot-other.rot)
 if(abs(lat)<2.45&&alignment>.52)t.cap=min(t.cap,max(0,other.v*alignment+(long-7-t.v*.72)*.93))
 else if(abs(lat)<2.4&&long<8&&alignment>-.65)t.cap=min(t.cap,max(0,(long-5)*.85))
 else if(abs(alignment)<.77&&long>3&&!t.giveWay&&other.giveWay!==t){
 let ox=sin(other.rot),oz=-cos(other.rot)
 let otherDist=lat/(dx*oz-dz*ox),ownDist=long+alignment*otherDist
 if(otherDist< -3.4||ownDist<3||otherDist>38)continue
 let arrival=ownDist/max(2,t.v),crossing=otherDist/max(2,other.v)
 if(other.v>1&&crossing<arrival+(t.id>other.id?.16:0)&&arrival-crossing<1.9){
 t.giveWay=other;t.conflictX=t.x+ownDist*dx;t.conflictZ=t.z+ownDist*dz
 t.conflictRange=max(0,otherDist);t.holdUntil=time+clamp(crossing+.55,.35,2.6)
 t.cap=min(t.cap,max(0,(ownDist-5.7)*.72))
 }

 }
 }
 }
}
function advanceTraffic(dt){
 rampMix+=clamp(Number(rampsActive())-rampMix,-dt*1.5,dt*1.5)
 if(!traffic.length)return
 scanWait-=dt
 if(dt&&scanWait<=0){scanWait=.1;refreshCars();anticipate()}
 const rate=[.65,1,1.35][paceIndex]
 // Only cars close enough to enter the view need a full physics tick.
 // Advance the rest in rotating groups using their actual elapsed time.
 trafficClock+=dt
 for(let i=distantIndex;i<traffic.length;i+=24){
 let t=traffic[i]
 if(t.local)continue
 let elapsed=trafficClock-(t.stamp||0);t.stamp=trafficClock
 let {size,next,route}=t
 t.moveUntil=0;t.margin=t.offset=t.yield=0
 let diff=route.path[t.j].limit*t.style*rate-t.v
 t.v+=clamp(diff,-elapsed*9,elapsed*4.6)
 let free=next===t?size:(next.dist-t.dist+size)%size
 t.dist=(t.dist+min(t.v*elapsed,max(0,free-6)))%size
 locate(t)
 }
 distantIndex=(distantIndex+1)%24
 for(let t of localCars){
 let elapsed=trafficClock-(t.stamp||0);t.stamp=trafficClock
 let {size,next,route}=t
 let gap=next===t?size:(next.dist-t.dist+size)%size
 let close=abs(t.x-x)<170&&abs(t.z-z)<170
 let target=min(route.path[t.j].limit*t.style*rate,close?(t.cap??Infinity):Infinity,max(0,next.v+(gap-6-t.v*.88)*1.1))
 if(close&&y<2){
 let u=x-t.x,v=z-t.z
 if(abs(u*cos(t.rot)+v*sin(t.rot))<2.4&&u*sin(t.rot)-v*cos(t.rot)>0)target=min(target,max(0,speed*cos(heading-t.rot))*.91+max(0,hypot(u,v)-6-t.v*.63))
 }
 t.braking=target<t.v-1||target<1
 t.v+=clamp(target-t.v,-elapsed*(gap<10||target<1||t.giveWay?18:8.5),elapsed*4.6)
 let delta=min(t.v*elapsed,max(0,gap-5.9))
 if(close&&t.closeCars?.length){
 let fx=sin(t.rot),fz=-cos(t.rot)
 for(let o of t.closeCars){
 let dx=o.x-t.x,dz=o.z-t.z,a=dx*fx+dz*fz,b=dx*fz-dz*fx
 if(a<=0||abs(b)>3.45)continue
 let space=Math.sqrt(3.45**2-b*b)
 delta=min(delta,max(0,a-space))
 }
 if(delta<t.v*elapsed*.8){t.v=delta/max(.00001,elapsed);t.braking=true}
 }
 t.dist=(t.dist+delta)%size

 t.yield=(t.yield||0)*Math.exp(-elapsed*1.25)
 // Hold an existing pull-over only. An impact can also displace the car,
 // but has no horn target and must never create an undefined lane position.
 if(t.margin>0&&time>=t.moveUntil){
 if(t.offset>.5&&y<2&&abs(t.x-x)<10&&abs(t.z-z)<10)t.moveUntil=time+.5
 else t.margin=0
 }
 let goal=time<t.moveUntil&&t.margin>0?t.margin:t.yield
 if(goal&&close){
 let a=t.x+cos(t.rot)*(goal-t.offset),b=t.z+sin(t.rot)*(goal-t.offset)
 if(!onTarmac(a,b)||!valid(a,b))goal=0
 }
 t.offset+=clamp(goal-t.offset,-elapsed*3.6,elapsed*3.6)
 locate(t)
 }
}
function showTraffic(dt){
 if(!traffic.length)return
 // Keep an assigned vehicle until it leaves the wider exit radius. A nearby
 // vehicle can replace a distant one, never another car in the player's path.
 let near=visibleCars;near.length=0
 for(let t of localCars){
 if(abs(x-t.x)>270||abs(z-t.z)>270)continue
 t.range=(x-t.x)**2+(z-t.z)**2
 if(t.range<(t.visible?270:225)**2)near.push(t)
 }
 near.sort((a,b)=>a.range*(a.visible?.64:1)-b.range*(b.visible?.64:1))
 near.length=min(pool.length,near.length)
 for(let t of near)t.inView=true
 for(let p of pool)if(p.t&&!p.t.inView){p.t.visible=false;p.t=null;p.m.visible=false}
 for(let t of near){
 t.inView=false
 let p=pool.find(p=>p.t===t)||pool.find(p=>!p.t)
 if(!p.t){
 p.t=t;t.visible=true;t.rad=fleet[p.n][4]*.49;t.len=fleet[p.n][5]*.49-t.rad
 }
 p.m.visible=true
 let [pitch,roll]=orientation(t.x,t.z,t.rot)
 p.m.position.set(t.x,elevation(t.x,t.z),t.z);p.m.rotation.set(pitch,-t.rot,roll,'YXZ');animateTraffic(p.m,t.v,t.braking,dt,t.curve)
 }
}

function valid(a,b,driving=false){
 if(abs(a)>2320||abs(b)>2330)return false
 if(driving&&channel(a,b))return true
 if(!driving&&altitude(a,b)<-.85)return false
 if(distanceOut(a,b)>510||b>=-10||b<=-190){
 if(abs(b+100)<100&&abs(abs(a)-1720)<12)return abs(abs(a)-1720)<10.65
 let nearby=obstacles.get(key(a,b))
 return !nearby||!nearby.some(([u,v,w,d,c=1,s=0])=>abs((u-a)*c+(v-b)*s)<w&&abs((v-b)*c-(u-a)*s)<d)
 }
 if(b< -10&&b> -190)return driving&&(b>=-11.9||b<=-188.1)||bridges.some(n=>abs(n-a)<10.6)
 return onTarmac(a,b)
}
function say(s){notice=s;until=time+1.6}
function update(dt){
 time+=dt;if(time<0)return
 let forward=(!held.brake&&(keys.KeyW||keys.ArrowUp||held.gas||held.nitro||held.drift)),reverse=keys.KeyS||keys.ArrowDown||held.brake,drift=keys.Space||held.drift
 boost=(keys.ShiftLeft||keys.ShiftRight||held.nitro)&&forward
 let limit=fleet[idx][2]/3.6*(boost?1.45:1),acc=(boost?42:21)*(idx===21?1.75:idx===22?1.42:idx===manta?1.29:1)
 if(afloat&&idx===manta){
 // Water jets reverse thrust under braking and keep some glide off throttle.
 let goal=reverse?-13:forward?(boost?78:54):0
 let rate=drift?42:reverse&&speed>0?39:forward?(boost?28:19):reverse?12:4+.14*abs(speed)
 if(drift)goal=0
 speed+=clamp(goal-speed,-dt*rate,dt*rate)
 }else if(afloat){
 boost=false
 let thrust=forward?1:reverse?-1:0
 speed+=dt*thrust*(afloat.deep?3:12)
 }else if(jump){speed*=Math.exp((boost?0:-.025)*dt)}else if(rebound>0){rebound-=dt;speed*=Math.exp(-dt*1.1)}else if(forward)speed=min(max(speed,limit),speed+dt*(speed<0?48:acc));else if(reverse)speed-=dt*(speed>0?(idx===21?91:idx===22?72:53):17);else speed*=Math.exp(-dt*.58)
 if(!jump&&speed>limit&&forward)speed=max(limit,speed-32*dt);speed=max(-24,speed)
 
 let turn=Number(!!(keys.KeyD||keys.ArrowRight||held.right))-Number(!!(keys.KeyA||keys.ArrowLeft||held.left))
 steer+=(turn-steer)*min(1,dt*(idx>=21?17:12))
 if(flight){flyStep(dt,reverse);return}
 if(afloat&&idx===manta){
 heading=wrap(heading+steer*dt*clamp(speed*.21,-1,1)*2.25/(1+abs(speed)*.017))
 travel=wrap(travel+wrap(heading-travel)*(1-Math.exp(-dt*6.7)))
 }else if(afloat){heading=wrap(heading+steer*dt*clamp(speed*.125,-.8,.8));travel=heading}
 else if(!jump)drivetrain(dt,forward,reverse,drift,turn,onTarmac(x,z))
 let dx=sin(travel)*speed*dt,dz=-cos(travel)*speed*dt
 let oldX=x,oldZ=z
 moveBody(dx,dz);streetContact(oldX,oldZ)
 rideStep(dt,oldX,oldZ)
 advanceTraffic(dt);car.userData.ao.visible=!afloat&&!jump&&y<.22;positionCar();tracks()
 for(let d of drivers){
 let p=d.m.position
 if(mode===1){
 if(d.n===course.length){
 // Clear the finish line instead of leaving three stationary cars on the gate.
 if(p.z>21){d.v=max(0,d.v-dt*7);p.z=max(21,p.z-d.v*dt);d.m.rotation.y*=Math.exp(-dt*9)}
 else d.v=0
 continue
 }
 let [a,b]=d.goal??=rivalPoint(d.n,d.lane),u=a-p.x,v=b-p.z
 let remaining=hypot(u,v),next=course[d.n+1]
 let bend=next?abs(wrap(Math.atan2(next[0]-a,b-next[1])-Math.atan2(u,-v))):0
 let turnSpeed=d.limit/(1+min(1.7,bend)*1.24)
 let limit=min(d.limit,Math.sqrt(turnSpeed**2+24*max(0,remaining-4)))
 d.braking=d.v>limit+.5
 d.v+=clamp(limit-d.v,-dt*16,dt*14)
 d.m.rotation.y+=wrap(Math.atan2(-u,-v)-d.m.rotation.y)*(1-Math.exp(-dt*10))
 let step=min(1,d.v*dt/max(.001,remaining))
 p.x+=step*u;p.z+=step*v;p.y=elevation(p.x,p.z)
 if(remaining<1.45){d.n++;d.goal=null;if(d.n===course.length)finish++}
 }
 if(y<1&&hypot(x-p.x,z-p.z)<2.45&&time>=(d.hitUntil??0)){
 let l=hypot(x-p.x,z-p.z)||1
 deflect((x-p.x)/l,(z-p.z)/l);d.hitUntil=time+.45
 }
 }
 if(mode===2&&time>=180){stop('Time up',Math.floor(cp/2)+' of 3 fares complete');return}
 if(target&&hypot(x-target[0],z-target[1])<13&&!afloat&&y<9){
 if(mode===2&&abs(speed)*3.6>=35)say('Slow below 35 km/h')
 else{cp++;target=course[cp];say(mode===1?'Checkpoint':cp%2?'Passenger aboard':'Fare complete')
 if(!target)stop(mode===1?['1st place','2nd place','3rd place','4th place'][finish]:'All fares complete',time.toFixed(2)+' seconds',+time.toFixed(2))}
 }
 if(state!=='play')return
 if(mode===4&&time>=120)stop((driftSum+Math.floor(chain))+' pts','Drift session',driftSum+Math.floor(chain))
 if(mode===3&&time>=90)stop(Math.round(best)+' m','Longest jump',Math.round(best))
}
const stops=[['Waterfront',3,60,0],['Coast road',2050,-720,.29],['Summit',-1310,-1370,-1.81],['Drift park',947,778,0],['Vineyards',420,1420,.7],['Expressway',530,-300,pi/2],['Mill Hill',-638,-533,-1.05],['East Bank',645,211,1.83],['West Market',-900,324,-1.7]]
const board=document.createElement('canvas');board.width=board.height=1800
function atlasDraw(){
 let m=board.getContext('2d');m.setTransform(.36,0,0,.36,900,900);m.fillStyle='#16475c';m.fillRect(-2500,-2500,5000,5000)
 for(let a=-2350;a<2350;a+=12)for(let b=-2350;b<2350;b+=12){
 if(altitude(a,b)<-1||abs(a)<512&&b<0&&b>-200||abs(a)>510&&inlet(a,b)<0)continue
 let h=altitude(a,b);m.fillStyle=h>140?'#706857':h>90?'#505f4c':h>45?'#3b574f':'#2a4545';m.fillRect(a,b,13,13)
 }
 for(let [u,v,w,d,r] of plots)if(abs(u)>500||abs(v)>500){
 m.fillStyle='#263539';m.beginPath();m.arc(u,v,44,0,pi*2);m.fill()
 }
 for(let [u,v,w,d,r] of plots){m.save();m.translate(u,v);m.rotate(-r);m.fillStyle='#182933';m.fillRect(-w/2-4,-d/2-4,w+8,d+8);m.restore()}
 m.lineJoin=m.lineCap='round'
 for(let w of [27,15]){
 m.lineWidth=w;m.strokeStyle=w>20?'#192b32':'#d0d7ce'
 for(let line of roadNet){m.beginPath();for(let p of line)m.lineTo(...p);m.stroke()}
 }
 m.fillStyle='#b48449';m.fillRect(834,626,226,198)

}
function navigate(full=false){
 let canvas=full?$('atlas'):$('map'),m=canvas.getContext('2d'),size=canvas.width,span=full?5000:1120
 let u=full?0:x,v=full?0:z
 m.setTransform(1,0,0,1,0,0);m.fillStyle='#16475c';m.fillRect(0,0,size,size)
 m.drawImage(board,(u-span/2+2500)*.36,(v-span/2+2500)*.36,span*.36,span*.36,0,0,size,size)
 m.setTransform(size/span,0,0,size/span,size*.5-u*size/span,size*.5-v*size/span)
 if(mode===2&&target){
 cabDirections()
 m.lineJoin='round';m.lineCap='round'
 m.strokeStyle='#ffbc59';m.lineWidth=full?23:14;m.beginPath();m.moveTo(x,z)
 for(let p of cabPath)m.lineTo(...p)
 m.stroke()
 }
 if(mode===1){
 m.strokeStyle='#ffbc59';m.lineWidth=full?23:13;m.beginPath();m.moveTo(x,z);for(let i=cp;i<course.length;i++)m.lineTo(...course[i]);m.stroke()
 m.fillStyle='#ff4858';drivers.forEach(d=>m.fillRect(d.m.position.x-15,d.m.position.z-15,30,30))
 }
 if(rampsActive()){
 m.fillStyle='#ff812e';m.strokeStyle='#351f11';m.lineWidth=5
 for(let [a,b,angle=0] of ramps){
 m.save();m.translate(a,b);m.rotate(angle);m.beginPath();m.moveTo(0,-26);m.lineTo(-19,16);m.lineTo(0,9);m.lineTo(19,16);m.closePath();m.fill();m.stroke();m.restore()
 }
 }
 if(!full){m.fillStyle='#d8eded';for(let p of pool)if(p.t&&p.m.visible)m.fillRect(p.t.x-6,p.t.z-6,12,12)}
 if(target){m.strokeStyle='#6fffd2';m.lineWidth=13;m.beginPath();m.arc(...target,40,0,pi*2);m.stroke()}
 if(full){
 m.font='bold 75px Arial';m.textAlign='center';m.lineWidth=17;m.strokeStyle='#0c1b23';m.fillStyle='white'
 for(let [i,[name,a,b]] of stops.entries()){
 m.strokeText((i+1)+'  '+name,a,b-74);m.fillText((i+1)+'  '+name,a,b-74)
 m.beginPath();m.arc(a,b,33,0,pi*2);m.stroke();m.fill()
 }}
 m.translate(x,z);m.rotate(heading);if(full)m.scale(2,2);m.fillStyle='#ff7137';m.strokeStyle='#fff';m.lineWidth=6;m.beginPath();m.moveTo(0,-46);m.lineTo(30,31);m.lineTo(0,20);m.lineTo(-30,31);m.closePath();m.fill();m.stroke()
}
let launch=4
function spawnAt(i){
 stow()
 mapTick=-10;cabNext=0
 chase=arm=null;lastBlock=-10;rebound=0;contactUntil=-1;
 if(i===9){
 let l=roadNet[61],k=Math.floor(l.length*.646)
 ;[x,z]=l[k];heading=Math.atan2(l[k+1][0]-x,z-l[k+1][1]);x+=cos(heading)*3.35;z+=sin(heading)*3.35
 speed=y=vy=steer=air=0;resetSlide();positionCar();return
 }

 ;[,x,z,heading]=stops[i]
 // Aim down a clear launch lane, away from the bridge.
 if(idx===manta&&i===0){x=100;z=8}
 speed=y=vy=steer=air=0;resetSlide();positionCar();if(traffic.length)populateAgain()
}
function openAtlas(){
 if(state==='atlas'){screen('play');return}
 if(state!=='play')return
 screen('atlas');navigate(true);$('travel').hidden=mode!==0
}
stops.forEach(([name],i)=>{
 let b=document.createElement('button');b.textContent=(i+1)+'　'+name;b.onclick=()=>{if(state!=='atlas'||mode!==0)return;spawnAt(i);screen('play')};$('travel').append(b)
})
$('atlasBack').onclick=openAtlas
function selectPoint(i){launch=i;[...$('spawn').querySelectorAll('button')].forEach((b,k)=>{b.classList.toggle('active',k===i);b.onclick=()=>selectPoint(k)})}
selectPoint(4)

const pen=$('map').getContext('2d')
let mapTick=-10,prevTask=''
function hudText(id,value){
 let el=$(id),label=String(value)
 if(el.textContent!==label)el.textContent=label
}
function hud(){
 $('flight').hidden=idx!==22||mode!==0
 if(idx===22&&mode===0){
 $('fly').classList.toggle('ready',flight==='cruise'&&landingClear())
 hudText('fly',(mobile?'':'F  ')+(flight==='landing'?'Cancel':flight?'Land':'Fly'))
 $('altKeys').hidden=!flight
 hudText('heightRead',flight?Math.round(y)+' m':'')
 }
 if(time<mapTick||time-mapTick>=.04||mode===2&&target!==cabTarget){navigate();mapTick=time}
 gate.visible=!!target;$('arrow').hidden=!target
 if(target){
 let [a,b]=target
 let [gx,gz]=mode===2&&hypot(x-a,z-b)>32?cabPath.find(([u,v])=>hypot(u-x,v-z)>30)||target:target
 gate.position.set(a,elevation(a,b)+3,b);gate.rotation.y=Math.atan2(x-a,z-b)
 $('arrow').style.transform='rotate('+(Math.atan2(gx-x,z-gz)-heading)+'rad)'
 }
 hudText('driftRead',chain>3?'DRIFT   '+Math.floor(chain)+'   /   '+Math.round(abs(slip)*180/pi)+'°':'')
 hudText('vel',Math.round(abs(speed)*3.6));hudText('boost',afloat&&idx===manta?(boost?'⚡ JET BOOST':speed<0?'JET REVERSE':'WATER JETS'):boost?'⚡ NITRO ACTIVE':speed<0?'REVERSE':mobile?'∞ NITRO':'SHIFT • ∞ NITRO')
 let taskHTML='<small class=mint>'+['Free roam','Race · '+racePlace()+'/4 · '+max(0,time).toFixed(1)+' s','Cab run','Stunts · '+Math.ceil(90-time)+' s','Drift · '+Math.ceil(120-time)+' s'][mode]+'</small><br>'+[city?'Crown Quay':'Sunset Bay','Gate '+(cp+1)+' / '+course.length,(cp%2?'Drop off':'Pick up')+'　'+Math.ceil(180-time)+' s','Best '+Math.round(best)+' m　 '+Math.ceil(90-time)+' s',driftSum+' pts　'+Math.ceil(120-time)+' s'][mode]+(target?'　'+Math.round(hypot(target[0]-x,target[1]-z))+' m':'')
 if(taskHTML!==prevTask){$('task').innerHTML=taskHTML;prevTask=taskHTML}
 hudText('message',time<0?Math.ceil(-time):mode===1&&time<.8?'GO!':time<until?notice:'')
}
const halo=texture(128,128,(p)=>{
 let g=p.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.15,'#ffffffbd');g.addColorStop(.48,'#ffffff33');g.addColorStop(1,'#ffffff00');p.fillStyle=g;p.fillRect(0,0,128,128)
})
const glow=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:halo,color:0xffb464,size:4,opacity:.44,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
glow.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(384),3))
glow.frustumCulled=false;glow.visible=false;scene.add(glow)
const drops=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({map:halo,size:.175,color:0xc3edff,transparent:true,opacity:.63,depthWrite:false}))
drops.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(1800),3))
drops.frustumCulled=false;drops.visible=false;scene.add(drops)
haze.material.map=halo;const effects=[]
for(let s of [-1,1])for(let nitro of [true,false]){
 let a=new T.Sprite(new T.SpriteMaterial({map:halo,color:nitro?0x42ccff:0xff1510,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(a);effects.push({a,s,nitro})
}
function lamps(){
 let [,,,c,w,l,h]=fleet[idx],heavy=idx===14||idx>=16&&idx<=18
 for(let {a,s,nitro} of effects){
 let braking=keys.KeyS||keys.ArrowDown||keys.Space||held.brake||held.drift
 a.visible=!!(!nitro||state==='play'&&boost)
 if(!a.visible)continue
 a.position.set(s*w*(idx===0?(nitro?.082:.39):nitro?.33:heavy?.43:.35),idx===0?(nitro?.31:.8):nitro?.255:heavy?.74:h*.49,l*.5+(nitro?.23:idx===0?-.19:.01))
 a.position.applyQuaternion(car.quaternion).add(car.position)
 a.scale.set(nitro?1.3:braking?1.86:.94,nitro?1.14:braking?.94:.42,1)
 a.material.opacity=nitro?.78+.21*sin(time*45):braking?.85:night.value?.64:.25
 }
}
let photoAngle=0,tilt=.26,zoom=8,dragging=null
function photo(){
 if(state==='photo'){screen('play');return}
 if(state!=='play')return
 photoAngle=heading+.58;tilt=.195;zoom=(fleet[idx][5]*1.45+1.7)*(mobile?max(1,.91/cam.aspect):1)
 screen('photo');gate.visible=false
 $('photo').hidden=false
}
let photoX=0,photoY=0
$('view').onpointerdown=e=>{
 if(state!=='photo'||dragging!==null)return
 e.currentTarget.setPointerCapture(e.pointerId)
 dragging=e.pointerId;photoX=e.clientX;photoY=e.clientY;$('photo').hidden=true
}
$('view').onlostpointercapture=onpointercancel=onpointerup=e=>{if(e.pointerId===dragging)dragging=null}
onpointermove=e=>{if(dragging===e.pointerId&&state==='photo'){photoAngle+=(e.clientX-photoX)*.006;tilt=max(.015,min(1.36,tilt+(e.clientY-photoY)*.004));photoX=e.clientX;photoY=e.clientY}}
onwheel=e=>{if(state==='photo'){zoom=max(3,min(23,zoom*Math.exp(.0018*e.deltaY)));$('photo').hidden=true}}
function pose(){
 let h=fleet[idx][6]*.54+elevation(x,z)
 cam.fov=39;cam.position.set(x-sin(photoAngle)*zoom*cos(tilt),y+h+zoom*sin(tilt),z+cos(photoAngle)*zoom*cos(tilt));cam.lookAt(x,y+h,z)
}
const mistGeo=new T.BufferGeometry(),mistPos=new Float32Array(3*410)
mistGeo.setAttribute('position',new T.BufferAttribute(mistPos,3))
const mist=new T.Points(mistGeo,new T.PointsMaterial({size:.057,color:0xc2d7f4,transparent:true,map:halo,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}))
mist.frustumCulled=false;scene.add(mist)
function spray(){
 // Twin spray plumes follow the water jets. Reuse the tire spray buffer.
 if(idx===manta&&afloat&&speed>3&&view!==2&&state!=='menu'){
 mist.visible=true
 let power=min(1,speed/52)
 mist.material.size=.092;mist.material.opacity=.29+.39*power
 for(let i=0;i<410;i++){
 let f=(time*2.45+i*.61803)%1,side=i%2?1:-1
 let r=side*(.655+f*(.91+.55*sin(i*53)))+steer*f*.41
 let d=2.44+f*(1.16+5.6*power)
 mistPos[3*i]=x+cos(heading)*r-sin(heading)*d
 mistPos[3*i+1]=seaLevel+.065+(.2+.57*power)*sin(pi*f)*(.58+.52*cos(i*13))
 mistPos[3*i+2]=z+sin(heading)*r+cos(heading)*d
 }
 mistGeo.attributes.position.needsUpdate=true;return
 }
 mist.material.size=.057
 mist.visible=!afloat&&!jump&&wetness.value>.45&&state!=='menu'&&abs(speed)>9&&y<.15&&view!==2
 if(!mist.visible)return
 mist.material.opacity=min(.68,abs(speed)*.009*wetness.value)
 for(let i=0;i<410;i++){
 let f=(time*3+i*.61803)%1,side=i%2?1:-1,offset=side*(fleet[idx][4]*.4+f*(.52+.64*sin(i*2.25)))
 let tail=fleet[idx][5]*.33+f*(1.4+.03*abs(speed))
 mistPos[3*i]=x+cos(heading)*offset-sin(heading)*tail
 mistPos[3*i+1]=car.position.y+.08+sin(f*pi*.8)*(.32+.31*cos(i*71))
 mistPos[3*i+2]=z+sin(heading)*offset+cos(heading)*tail
 }
 mistGeo.attributes.position.needsUpdate=true
}

let slow=0,fast=0,res=min(1.6,devicePixelRatio,2150/innerWidth)
let last=performance.now()
function frame(now){
 let dt=clamp((now-last)/1000,0,.1);last=now;let stepTime=dt
 // Keep a still frame beneath menus. Settings and resize invalidate it.
 if(!redraw&&(state==='pause'||state==='atlas'||state==='done')){
 requestAnimationFrame(frame);return
 }
 redraw=false
 if((state==='done'||state==='pause'||state==='photo')&&renderer.getPixelRatio()!==res)renderer.setPixelRatio(res)
 if(state==='play'&&options.quality===0){
 slow=dt>.021?slow+min(3,dt/.017):max(0,slow-.35);fast=dt<.018?fast+1:0
 if(slow>16&&res>renderScale()*.61){res=max(renderScale()*.6,res*.83);renderer.setPixelRatio(res);slow=0}
 if(fast>240&&res<renderScale()){res=min(renderScale(),res+.1);renderer.setPixelRatio(res);fast=0}
 }else if(state==='menu'&&res!==renderScale()){res=renderScale();renderer.setPixelRatio(res);slow=0}
 let l=fleet[idx][5],h=fleet[idx][6]
 if(state==='menu'){
 angle+=dt*.24;let dist=(l*1.28+1.54+(h>2?1.18:0))*max(1,1.62/cam.aspect)
 if(mobile&&cam.aspect<1){
 let shift=innerHeight<=735?.335:clamp(.5-(innerHeight-440)*.48/innerHeight,0.15,.31)
 dist=(l*1.28+1.54+(h>2?1.18:0))*(innerHeight<=735?1.22:1.02)/cam.aspect
 cam.fov=41;let az=.43+sin(angle)*.08;cam.position.set(4-sin(az)*dist,h*.77+.57+dist*.09,48+cos(az)*dist);cam.lookAt(4,h*.55+.02-dist*shift*.74,48)
 }else{
 if(mobile&&innerWidth<=740)dist*=1.18;cam.fov=41;let az=.43+sin(angle)*.08;cam.position.set(4-sin(az)*dist,h*.78+.73,48+cos(az)*dist);cam.lookAt(4-dist*(mobile&&innerWidth<=740?.235:.205)*min(1,cam.aspect/1.55)*cos(az),h*.53+.34,48-dist*.205*sin(az))}
 }else if(state==='play'){
 for(let n=Math.ceil(dt*120);n>0&&state==='play';n--){update(dt/n);dt-=dt/n}
 let d=[l*.68+3.9+(h>3?2:0),l+8,0][view],height=[h+1.87,h+5.9,h+.35][view]
 let desired=heading-slip*.64
 let fresh=chase==null
 if(fresh)chase=desired
 chase=wrap(chase+wrap(desired-chase)*(1-Math.exp(-stepTime*17)))
 let look=chase
 if(mobile&&cam.aspect<1&&d>0){d*=min(1.65,.86/cam.aspect+.18);height+=1.18}
 if(d>0){
 // Sweep the arm from the driver out, then ease back to chase distance.
 let reach=d
 for(let i=.45;i<d+.45;i+=.45){
 if(!flight&&!afloat&&!jump&&y<2&&!valid(x-min(i,d)*sin(look),z+min(i,d)*cos(look),true)){reach=max(.1,i-.68);break}
 }
 arm=arm==null?reach:min(reach,arm+(reach-arm)*(1-Math.exp(-stepTime*5.8)))
 height+=min(1.28,(d-arm)*.28);d=arm
 }else arm=null
 let px=x-d*sin(look),pz=z+d*cos(look),cy=altitude(x,z)
 let slope=afloat?0:jump?jump.pitch*.6:orientation(x,z,look)[0]
 cameraGrade=fresh?slope:mix(cameraGrade,slope,1-Math.exp(-stepTime*8))
 let incline=flight?-(mobile&&cam.aspect>1?.22:.33)*wingSpan:cameraGrade
 if(flight&&d>0){d+=wingSpan*3;height+=wingSpan*(mobile&&cam.aspect>1?.45:1.3)}
 cam.position.set(px,max(channel(px,pz)?seaLevel+1.12:max(seaLevel,altitude(px,pz))+1.12,height+y+cy-d*Math.tan(incline)),pz);cam.lookAt(x+sin(look)*11,y+cy+h*.5+11*Math.tan(incline)-(flight&&mobile&&cam.aspect>1?2.6*wingSpan:0),z-cos(look)*11);let goal=(boost?78:66)+(mobile&&cam.aspect<1?10:0)
 cam.fov=cam.fov<60?goal:mix(cam.fov,goal,1-Math.exp(-stepTime*9));hud()
 }
 lens.emissiveIntensity=keys.KeyS||keys.Space||held.brake||held.drift?2.8:.38;if(state==='photo')pose();streaks.visible=state!=='menu'
 rainFrame(now*.001);spray();rubberFX();impacts();if(state==="play")debrisStep(stepTime)
 for(let {o,axis,i,pole} of signals)o.visible=!pole.broken&&green(axis)===!!i;walk();showTraffic(state==='play'?stepTime:0);for(let d of drivers){d.m.visible=hypot(x-d.m.position.x,z-d.m.position.z)<205;if(d.m.visible)animateTraffic(d.m,d.v,d.braking,state==='play'?stepTime:0)}
 mixAudio(stepTime)
 if(state==='play'&&!flight&&!(idx===manta&&afloat))for(let w of car.userData.wheels){w.rotation.order='YXZ';w.rotation.x-=speed*Math.min(.05,stepTime)/Math.max(.21,w.position.y);w.rotation.y=w.position.z<0?-steer*.31:0}
 if(idx===manta)marineGear(stepTime)
 if(idx===21)car.userData.tail.position.y=state==='menu'?0:clamp((abs(speed)-18)/60,0,1)*.14
 fillLight();lamps();nightFrame();waterFrame();lighting(car.position.x,car.position.z);wind.value=sea.uniforms.clock.value=now*.001;cam.updateProjectionMatrix();sky.position.copy(cam.position);draw();if(!ready){ready=true;$('splash').hidden=true}requestAnimationFrame(frame)
}
onresize=resize;resize();enableTouch();initOptions();prepareAuto();let ready=false;Promise.all(pending).then(()=>{mapSelect(0);setMode(0);choose(21);requestAnimationFrame(frame)})
