// Run the actual contact solver against isolated, repeatable road fixtures.
const fs=require('fs'),{abs,sin,cos,hypot,max,min}=Math
for(const file of ['src/game.js']){
 const s=fs.readFileSync(file,'utf8'),part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
 eval(part('let fleet=','let idx=')+part('fleet.push([','function customize(')+part('function moveBody','let lastImpact')+part('function deflect','// Match road ends')+`

const clamp=(x,a,b)=>max(a,min(b,x)),key=()=>0,valid=()=>true,elevation=()=>0,fences=new Map(),traffic=[],pi=Math.PI,wrap=a=>Math.atan2(sin(a),cos(a))
let lastBlock=-10,blockedSign=1,time=1,x,z,y=0,heading,travel,speed,slip=0,idx=0,lastImpact=-10,flashForce,flashX,flashZ,flashY,chain,contactUntil=-1,rebound=0,steer=0,spin=0,loss=0,breaks=0
function resetSlide(){slip=0;travel=heading}
function shatter(piece){if(piece&&!piece.broken){piece.broken=true;breaks++}}
function crashSound(){}
let count=0,fail=0,miss=0,maxYaw=0,jumps=0,cross=0
for(idx=0;idx<fleet.length;idx++)for(let type of ['rail','wood','wall','pole','rear','oncoming'])for(let v of [12,33,65,110])for(let deg of [2,5,12,30,55,73,90]){
 speed=v;heading=type==='rear'||type==='oncoming'?0:(90-deg)*pi/180;travel=heading;x=-sin(heading)*10;z=cos(heading)*10+(type==='pole'||type==='rear'||type==='oncoming'?0:fleet[idx][4]*.48)
 time+=2;contactUntil=-1;rebound=0;traffic.length=0;fences.clear()
 const piece=type==='rail'||type==='wood'?{wood:type==='wood',broken:false}:null
 if(type==='rear'||type==='oncoming')traffic.push({x:0,z:0,rot:type==='rear'?0:pi,v:type==='rear'?6:12,yield:0})
 else fences.set(0,[type==='pole'?[0,0,0,0,.32]:[-200,0,400,0,.16,null,piece]])
 let impact=false,after=0,px=0,pz=0,steps=0,ok=true
 for(let i=0;i<220;i++){
 time+=1/120;let prev=speed,h=heading,a=x,b=z
 moveBody(sin(travel)*speed/120,-cos(travel)*speed/120)
 maxYaw=max(maxYaw,abs(wrap(heading-h))*180/pi)
 if(hypot(x-a,z-b)>abs(prev)/120+.6)jumps++
 if(type==='wall'&&z<0)cross++
 if(!impact&&prev!==speed){impact=true;px=x;pz=z;after=speed}
 if(impact&&++steps>=24)break
 if(traffic.length){let t=traffic[0];t.z-=cos(t.rot)*t.v/120}
 if(abs(slip)>.01||!Number.isFinite(speed+x+z))ok=false
 }
 if(piece&&!piece.broken)miss++
 if(!impact||!ok||hypot(x-px,z-pz)<.14)fail++
 count++
}
console.log(file,{count,breaks,miss,maxYaw,jumps,fail,cross})
if(fleet.length<24||fail||miss||maxYaw||jumps||cross)throw Error('Collision regression')
`)
}
