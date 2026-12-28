// Appended to the module only in the headless test build.
window.checkGame=id=>{
 function check(ok,label){if(!ok)throw Error('City '+id+' • '+label)}
 if(city!==id)mapSelect(id)
 check(options.scalePct>=60&&options.shadowSize>=1024,'bad saved graphics settings')
 densityIndex=0
 setMode(0)
 let starts=0
 for(let i=0;i<fleet.length;i++){
  choose(i);start()
  for(let j=0;j<10;j++){
   spawnAt(j)
   check(recoveryClear(x,z,heading),'blocked vehicle '+i+' at '+j)
   starts++
  }
  x=120;z=-100;reset()
  check(recoveryClear(x,z,heading)&&!speed,'unsafe reset '+i)
 }
 function drive(n,input={}){
  keys=input
  for(let j=0;j<n;j++)update(1/120)
  keys={}
 }
 choose(manta);start();spawnAt(0);drive(245,{KeyW:true})
 check(afloat,'water jets')
 drive(510)
 check(afloat,'amphibious recovery triggered')
 choose(22);start();spawnAt(0);toggleFlight();drive(600)
 check(flight==='cruise','takeoff')
 toggleFlight();drive(900)
 check(!flight&&!y,'landing')
 choose(21);start();x=127;z=-100;resetSlide();drive(460)
 check(!afloat&&valid(x,z)&&onTarmac(x,z),'water recovery')
 setMode(1);start()
 let gates=course.length
 for(let [i,[a,b]] of course.entries()){
  let [u,v]=course[i-1]||[x,z],gap=hypot(a-u,b-v)
  check(gap>26&&gap<105,'gate spacing '+i)
  for(let k=0;k<gap;k+=2){
   let h=mix(a,u,k/gap),w=mix(b,v,k/gap)
   check(valid(h,w)&&onTarmac(h,w),'race line '+i)
  }
 }
 for(let j=0;j<240*30&&finish<3;j++){
  update(1/30)
  for(let d of drivers){
   let p=d.m.position
   check(valid(p.x,p.z)&&onTarmac(p.x,p.z),'rival at '+p.x+', '+p.z+' gate '+d.n)
  }
 }
 check(finish===3,'rivals did not finish')
 // Isolate checkpoint, scoring and timer rules from driving skill.
 for(let m of [1,2,3,4]){
  setMode(m);start();time=0
  if(m<=2){
   for(let point of course){
    if(m===2){
     cabDirections()
     let previous=[x,z]
     for(let [a,b] of cabPath){
      check(valid(a,b)&&hypot(a-previous[0],b-previous[1])<16,'cab route '+cp)
      previous=[a,b]
     }
    }
    ;[x,z]=point;speed=0;time+=1;update(1/120)
   }
  }else{
   time=m===3?90:120;best=250;driftSum=300;update(1/120)
  }
  check(state==='done'&&!$('personal').hidden,'event result '+m)
  start()
  check(state==='play'&&!cp&&!best&&!driftSum&&$('personal').hidden,'restart '+m)
 }
 setMode(2);start();time=179.997;cp=5;target=course[5];[x,z]=target;update(1/120)
 check($('title').textContent==='Time up','late cab finish')
 clear();screen('menu');choose(21)
 return {city,starts,gates,events:4}
}
