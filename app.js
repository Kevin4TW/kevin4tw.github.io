const $=id=>document.getElementById(id)
function line(a,y){return '<polyline fill="none" stroke="#bcfa70" stroke-width="3" points="'+a.map((v,i)=>[6+i*488/(a.length-1),y(v)]).join(' ')+'"/>'}
const rows=[["11:58:30", "6.15", "1.72", "20.4", "22.0", "63.9", "20,735", "995", "Normal"], ["12:23:30", "6.18", "1.68", "20.6", "23.9", "58.8", "20,972", "918", "Normal"], ["14:03:30", "6.33", "1.56", "21.1", "24.8", "57.0", "21,246", "867", "Normal"], ["15:43:30", "6.22", "1.46", "21.1", "24.8", "55.9", "21,127", "849", "Low"], ["16:28:30", "6.34", "1.42", "21.0", "25.2", "58.5", "20,986", "870", "Normal"], ["17:23:30", "6.39", "1.77", "21.1", "25.1", "56.8", "21,029", "859", "Normal"], ["20:17:30", "6.11", "1.63", "21.4", "25.1", "57.3", "21,282", "860", "Normal"]] 
const names=['pH','Conductivity','Water temp','Air temp','Humidity','Light','CO₂','Water level'],units=['',' mS/cm',' °C',' °C',' % RH',' lux',' ppm','']
metric.innerHTML=names.map(n=>'<option>'+n+'</option>').join('');metric.selectedIndex=3
channels.innerHTML=names.map((n,i)=>'<button>'+n+'<b></b></button>').join('')
;[...channels.children].forEach((b,k)=>b.onclick=()=>{metric.selectedIndex=k;readings()})
function readings(){
let k=metric.selectedIndex,i=+sample.value,a=rows.map(r=>k===7?Number(r[8]==='Normal'):Number(r[k+1].replace(',',''))),y=v=>80-70*(v-Math.min(...a))/(Math.max(...a)-Math.min(...a))
val.textContent=rows[i][0]+' EST · '+rows[i][k+1]+units[k]
;[...channels.children].forEach((b,n)=>{b.lastChild.textContent=rows[i][n+1]+units[n];b.setAttribute('aria-pressed',n===k)})
log.innerHTML=line(a,y)+'<circle fill="white" r="6" cx="'+(6+i*488/6)+'" cy="'+y(a[i])+'"/>'}
metric.onchange=sample.oninput=readings;readings()
let changeHull=()=>{}
function depth(){
 const compact=version.selectedIndex,curve=curves[compact],h=curve.length-1,m=+mass.value
 let k=curve.findIndex(v=>v>=m)
 let d=k<1?h:k-1+(m-curve[k-1])/(curve[k]-curve[k-1])
 draft.textContent=k<1?'Rim submerged':d.toFixed(1)+' mm draft'
 water.setAttribute('y',140-110*d/h)
 profile.setAttribute('d',compact?'M115 30H385L379 140H121Z':'M25 30H475L423 115Q408 140 250 140T77 115Z')
 dimensions.textContent=compact?'V22 Compact · 194 × 170 × 100 mm':'V21 · 346 × 260 × 130 mm'
 marginText.textContent=k<1?'Outside the modeled displacement range.':(h-d).toFixed(1)+' mm to the rim at level trim'
 loadText.textContent=m.toFixed(2)+' kg'
 heel.hidden=!compact
 fishStill.src=compact?'compact.png':'finned.png'
}
function showDesign(){
 const compact=version.selectedIndex===1
 hullName.textContent=compact?'V22 Compact · Smaller print footprint':'V21 Original · Separate service hatches'
 hullCopy.innerHTML=compact?
 '<p>To fit a smaller print bed, I reduced the hull to 194 × 170 mm while keeping the electronics tray and both drives at full size. One lid carries the camera and dorsal fin. The tighter layout puts the motors under the tray.</p>':
 '<p>Separate hatches let me service the motors without opening the electronics compartment. The 346 × 260 mm hull leaves room for cables and shaft couplers, but needs a larger print bed than V22.</p>'
}
version.onchange=()=>{changeHull();depth();showDesign()}
showDesign()
fish.onclick=()=>{if(!insideBoat.hidden)return;sharkInfo.scrollIntoView({block:'nearest'})}
fish.tabIndex=0
fish.addEventListener('keydown',e=>{if(e.key==='Enter')fish.click()})
document.querySelector('.ocean').insertAdjacentHTML('beforeend','<small>Drag to rotate · Scroll to zoom</small>')
mass.oninput=depth;depth()

function slider(el,n,v,min,max,step,fn){let l=document.createElement('label');l.innerHTML=n+' <input type=range min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"> <output>'+v+'</output>';el.append(l);let r=l.firstElementChild;r.oninput=()=>{l.lastElementChild.value=r.value;fn()};return r}
let g=['P','I','D'].map((n,i)=>slider(gains,n,[3,.5,1][i],0,[8,2,5][i],.001,queueSimulation))
let pendingSimulation=0
function queueSimulation(){
 if(!pendingSimulation)pendingSimulation=requestAnimationFrame(()=>{pendingSimulation=0;simulate()})
}
let anim,points=[],time=.28,paused=false,last=0
const route=t=>85+34*Math.sin(t*7-1)
const pathFor=fn=>Array.from({length:241},(_,i)=>(i?'L':'M')+(24+452*i/240)+' '+fn(i/240)).join(' ')
track.innerHTML='<path d="'+pathFor(route)+'" stroke="#818482" stroke-width="80"/><path d="'+pathFor(route)+'" stroke="#343737" stroke-width="74"/><path d="'+pathFor(route)+'" stroke="#fff4bd" stroke-width="2" stroke-dasharray="9 8"/><path id="trail" stroke="#ffd43e" stroke-width="2"/><g id="car" fill="#121417"><rect x="-12" y="-13" width="14" height="26" rx="3"/><rect x="-15" y="-10" width="30" height="20" rx="3" fill="#2572dc" stroke="white"/><rect x="10" y="-6" width="6" height="12"/><circle r="6" fill="#ffc42b"/><path fill="orange" d="M4 -3L9 0L4 3Z"/></g>'
// Normalized lateral acceleration model in screen pixels. The reference lane
// is differentiated analytically. A constant cross-slope begins at t=2 s.
function drive([kp,ki,kd]){
 const dt=1/240,errors=[]
 let x=route(0)+22,v=0,integral=0
 for(let n=0;n<=2400;n++){
  const t=n*dt,e=route(t/10)-x,de=23.8*Math.cos(.7*t-1)-v
  if(n%10===0)errors.push(e)
  const raw=kp*e+ki*integral+kd*de
  const command=Math.max(-150,Math.min(150,raw))
  if(ki>0&&(command===raw||Math.sign(e)!==Math.sign(raw)))integral+=e*dt
  const acc=command-.85*v+(n>=480?28:0)
  x+=v*dt+.5*acc*dt*dt;v+=acc*dt
 }
 return errors
}
const rms=a=>Math.sqrt(a.reduce((r,e)=>r+e*e,0)/a.length)
const defaults=[3,.5,1],baseTrace=drive(defaults)
let trace=baseTrace
function frame(){
 const i=Math.min(240,Math.round(time*240)),x=24+452*i/240,y=points[i]
 const a=Math.max(0,i-1),b=Math.min(240,i+1)
 car.setAttribute('transform','translate('+x+' '+y+') rotate('+Math.atan2(points[b]-points[a],452*(b-a)/240)*180/Math.PI+')')
 traceCursor.setAttribute('x1',46+444*i/240);traceCursor.setAttribute('x2',46+444*i/240)
 liveValue.textContent=(i/24).toFixed(1)+' s · '+trace[i].toFixed(1)+' px'+(Math.abs(trace[i])>37?' · Off lane':'')
}
function advance(now){if(paused)return;if(last)time=(time+Math.min(now-last,100)/10000)%1;last=now;frame();anim=requestAnimationFrame(advance)}
function simulate(){
 g.forEach(r=>r.nextElementSibling.value=Number(r.value).toFixed(3))
 const gainsNow=g.map(r=>+r.value)
 trace=drive(gainsNow)
 points=trace.map((e,j)=>route(j/240)-e)
 trail.setAttribute('d',points.map((v,j)=>(j?'L':'M')+(24+452*j/240)+' '+v).join(' '))
 const max=Math.max(...trace.map(Math.abs),...baseTrace.map(Math.abs))
 const range=Math.max(40,max*1.05)
 const curve=(values,style)=>'<polyline style="'+style+'" fill="none" points="'+values.map((e,j)=>[46+444*j/240,80-e*62/range]).join(' ')+'"/>'
 let grid=''
 for(const n of [-1,-.5,0,.5,1]){
 const y=80-62*n
 grid+='<path opacity="'+(n===0?1:.27)+'" d="M46 '+y+'H490"/><text x="39" y="'+(y+5)+'" text-anchor="end">'+Number((n*range).toFixed(1))+'</text>'
 }
 for(let t=0;t<=10;t+=2){
 let x=46+44.4*t
 grid+='<path d="M'+x+' 18V142" opacity="'+(t===2?.85:.2)+'"/><text x="'+x+'" y="163" text-anchor="middle">'+t+'</text>'
 }
 plot.innerHTML='<g font-size="15" fill="#332305">'+grid+'<text x="141" y="13">Slope begins</text></g>'+curve(baseTrace,'stroke:#92401f!important;stroke-dasharray:5 5!important;stroke-width:3')+curve(trace,'stroke:#13232b!important;stroke-width:3')+'<line id="traceCursor" style="stroke:white;stroke-width:2" y1="18" y2="142"/>'
 const delta=rms(trace)-rms(baseTrace)
 score.textContent='RMS '+rms(trace).toFixed(2)+' px'
 settling.textContent='vs. default '+(delta>0?'+':'')+delta.toFixed(2)+' px · Last second '+rms(trace.slice(-24)).toFixed(2)+' px RMS'
 frame()
}
resetGains.onclick=()=>{g.forEach((r,i)=>{r.value=defaults[i];r.nextElementSibling.value=r.value});simulate()}

function run(){cancelAnimationFrame(anim);runBtn.textContent=paused?'Run':'Pause';last=0;if(!paused)anim=requestAnimationFrame(advance)}
runBtn.onclick=()=>{paused=!paused;run()}
paused=matchMedia('(prefers-reduced-motion: reduce)').matches;simulate();run()

let litCount=0, detector, samples, meterFrame, peak=0, lastPeak=0
let ac,filters
let redrawMixer=()=>{},haltBoard=()=>{},vocalGain,backGain
const pots=[['Bass',57,52,-12,12,0],['Treble',99,52,-12,12,0],['Vocals',99,33,0,100,100]].map(([title,x,y,min,max,value],i)=>{
 const group=document.createElement('div'),hit=document.createElement('div')
 group.innerHTML='<b>'+title+'</b><div class="dial"><span></span></div><output></output>'
 tone.append(group);hit.className='shaft';boardWrap.append(hit)
 const dial=group.querySelector('.dial'),read=group.querySelector('output')
 const pot={value,x,y,hit,dial}
 function set(n){
 pot.value=Math.max(min,Math.min(max,Math.round(n)))
 pot.angle=-135+270*(pot.value-min)/(max-min)
 const text=i===2?pot.value+'%':(pot.value>0?'+':'')+pot.value+' dB'
 read.value=text
 for(const el of [hit,dial]){
 el.style.setProperty('--deg',pot.angle+'deg')
 el.setAttribute('aria-valuenow',pot.value)
 el.setAttribute('aria-valuetext',text)
 el.title=title+' · '+text
 }
 if(ac){
  if(i===2){
   backGain.gain.setTargetAtTime(1,ac.currentTime,.012)
   vocalGain.gain.setTargetAtTime(pot.value/100,ac.currentTime,.012)
  }else filters[i].gain.setTargetAtTime(pot.value,ac.currentTime,.012)
 }
 redrawMixer()
 }
 for(const el of [hit,dial]){
 el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label',title);el.setAttribute('aria-valuemin',min);el.setAttribute('aria-valuemax',max)
 let drag
 function pointerAngle(e){
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  return Math.hypot(x,y)<drag.dead?null:Math.atan2(y,x)
 }
 el.onpointerdown=e=>{
  if(drag||e.button!==0)return
  e.preventDefault();haltBoard()
  const r=el.getBoundingClientRect()
  drag={id:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2,dead:Math.max(3,r.width*.09),angle:pot.angle}
  drag.last=pointerAngle(e)
  el.setPointerCapture(e.pointerId);group.classList.add('adjusting')
 }
 el.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const next=pointerAngle(e),prev=drag.last
  drag.last=next
  if(next===null||prev===null)return
  const delta=next-prev
  drag.angle=Math.max(-135,Math.min(135,drag.angle+Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI))
  set(min+(drag.angle+135)*(max-min)/270)
 }
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  drag=null;group.classList.remove('adjusting')
 }
 el.onkeydown=e=>{let step=i===2?5:1;const v={ArrowLeft:pot.value-step,ArrowDown:pot.value-step,ArrowRight:pot.value+step,ArrowUp:pot.value+step,Home:min,End:max}[e.key];if(v!==undefined){e.preventDefault();set(v)}}
 el.ondblclick=()=>set(value)
 }
 pot.set=set;set(value);return pot
})
const knobs=pots.slice(0,2)
resetMix.onclick=()=>pots.forEach((p,i)=>p.set(i===2?100:0))
const waveBars=Array.from({length:48},()=>$('audioWave').appendChild(document.createElement('i')))
function paintWave(active){
 const step=active?samples.length/waveBars.length:0
 waveBars.forEach((bar,i)=>{
  let value=0
  if(active){
   for(let j=Math.floor(i*step);j<Math.floor((i+1)*step);j++)value+=samples[j]**2
   value=Math.min(1,Math.sqrt(value/step)*4.4)
  }else if(!playing)value=.55*Math.abs(Math.sin(i*.49)*Math.cos(i*.17))
  bar.style.transform='scaleY('+(.12+.88*value)+')'
 })
}
const playerPlay=$('play'),scrub=$('scrub'),level=$('level')
let decoded,master,sources=[],playing=false,position=0,started=0,prevVolume=65
const duration=32.542375
paintWave(false)
function prepare(){
 ac=new AudioContext()
 filters=knobs.map((r,i)=>{const f=ac.createBiquadFilter();f.type=i?'highshelf':'lowshelf';f.frequency.value=i?1600:240;f.gain.value=r.value;return f})
 detector=ac.createAnalyser();detector.fftSize=2048;samples=new Float32Array(detector.fftSize)
 master=ac.createGain();master.connect(detector);master.gain.value=level.value/125

 filters[0].connect(filters[1]).connect(master).connect(ac.createDynamicsCompressor()).connect(ac.destination)
 backGain=ac.createGain();vocalGain=ac.createGain()
 backGain.gain.value=1;vocalGain.gain.value=pots[2].value/100
 backGain.connect(filters[0]);vocalGain.connect(filters[0])
 decoded=[musicTrack,voiceTrack].map(s=>{const raw=atob(s),buf=ac.createBuffer(1,raw.length/2,24000),data=buf.getChannelData(0);for(let j=0;j<data.length;j++)data[j]=((raw.charCodeAt(j*2)+256*raw.charCodeAt(j*2+1))<<16>>16)/32768;return buf})
}
function nowPlaying(){return playing?(position+Math.max(0,ac.currentTime-started))%duration:position}
function syncPlayer(){
 const t=nowPlaying()
 scrub.value=t
 $('elapsed').textContent='0:'+String(Math.floor(t)).padStart(2,'0')
 playerPlay.setAttribute('aria-label',playing?'Pause':'Play')
 playerPlay.title=playing?'Pause':'Play'
 document.body.classList.toggle('playing',playing)
}
function restart(){
 sources.forEach(source=>source.stop());sources=[]
 if(playing){
 started=ac.currentTime+.018
 sources=decoded.map((buffer,i)=>{const source=ac.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(i?vocalGain:backGain);source.start(started,position%duration);return source})
 }
 cancelAnimationFrame(meterFrame);peak=0;displayLevel(0);paintWave(false);if(playing)meterFrame=requestAnimationFrame(readMeter)
 syncPlayer()
}
function pauseAudio(){position=nowPlaying();playing=false;restart()}
const audioNotice=document.createElement('p')
audioNotice.setAttribute('role','status')
audioNotice.hidden=true
playerPlay.closest('.deck').after(audioNotice)
playerPlay.onclick=async()=>{
 if(playing)return pauseAudio()
 if(playerPlay.disabled)return
 playerPlay.disabled=true
 audioNotice.hidden=true
 try{
  // Request media playback on iOS while the tap still has user activation.
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  if(!ac)prepare()
  await Promise.race([ac.resume(),new Promise((_,reject)=>setTimeout(reject,3500))])
  if(ac.state!=='running')throw Error('Audio unavailable')
  if(document.hidden)return
  playing=true
  restart()
 }catch{
  playing=false
  syncPlayer()
  audioNotice.textContent='Audio couldn’t start. Check media volume and Silent Mode, then tap Play again.'
  audioNotice.hidden=false
 }finally{playerPlay.disabled=false}
}
function jump(t){position=Math.max(0,Math.min(duration,t));if(position===duration&&playing){playing=false;position=duration}restart()}
scrub.oninput=()=>jump(+scrub.value)
$('rewind').onclick=()=>jump(nowPlaying()-5)
$('forward').onclick=()=>jump(nowPlaying()+5)
level.oninput=()=>{
 const value=+level.value
 if(value)prevVolume=value
 if(master)master.gain.setTargetAtTime(value/125,ac.currentTime,.014)
 $('mute').setAttribute('aria-label',value?'Mute':'Unmute')
 $('mute').title=value?'Mute':'Unmute'
 $('loudness').textContent=value+'%'
}
$('mute').onclick=()=>{level.value=+level.value?0:prevVolume;level.oninput()}
setInterval(()=>{if(playing)syncPlayer()},120)
document.onvisibilitychange=()=>{if(document.hidden&&playing)pauseAudio()}
syncPlayer();level.oninput()

const infos=[
['pH · SEN0161','The external pH probe plugs into the BNC board. Its protected analog signal reaches the ADS1115 converter, which sends readings to the Pi over I²C.',[-15322,-126,-1783]],
['EC · Bluelab Guardian','The lab’s external meter measures conductivity. The Pi requests readings through the Bluelab API once a minute. The EC board shown here is from the CAD layout, not the final data path.',[-10487,-1160,-1783]],
['Raspberry Pi 4B · Controller','The Pi reads sensors via I²C, 1-Wire and GPIO. It logs data locally in SQLite and syncs to Supabase.',[1111,6572,72]],
['Air temp, humidity & CO₂ · SCD41 (3-in-1)','One sensor measures air temperature (°C), relative humidity (% RH) and CO₂ concentration (ppm). The QT hub connects it to the Pi’s I²C bus on GPIO 2 and 3.',[-16219,-5104,3092]],
['Water level · SEN0204','The non-contact sensor sits outside the reservoir. The modeled cable carries 5 V, ground and output. Its digital signal reaches GPIO 17 through a voltage divider. A low reading triggers the refill sequence.',[3044,-19042,-24]],
['Light · VEML7700','The remote pod measures illuminance in lux. A QT cable carries I²C data to the hub and Raspberry Pi.',[-5296,-18721,-1096]],
['Water temperature · DS18B20','The waterproof probe sits in the reservoir. Its 1-Wire data line runs to GPIO 4 through the terminal board, with a 4.7 kΩ pull-up to 3.3 V.',[-1981,-23005,-1087]]]
function explain(i){
 tip.innerHTML='<b>'+infos[i][0]+'</b><br>'+infos[i][1]
 Array.from(keys.children).forEach((b,j)=>b.classList.toggle('selected',i===j))
}
const pins=infos.map(([title],i)=>{
 let b=document.createElement('button'),k=document.createElement('button')
 b.className='pin';b.textContent=i+1;b.setAttribute('aria-label',title);k.textContent=(i+1)+' '+title.split(' ·')[0]
 for(let x of [b,k])x.onclick=x.onfocus=x.onmouseenter=()=>explain(i)
 stage.append(b);keys.append(k);return b
})
explain(0)
// Coordinates from the two Z-up CAD assemblies, in millimeters.
for(const [assembly,offset,height,span,shaftX,propX,axis] of [
 [boatDataCuts,113.758,89,607.405,-274,-361.4,43],
 [compactDataCuts,110.7,71.6,410,-178,-265.4,26]
]){
 const scale=1.74/span*32000/32767
 for(const x of [shaftX,propX])for(const y of [-58,58])
  assembly.pins.push([(x+offset)*scale,y*scale,(axis-height)*scale])
}
const boatParts=[
 ['ESP32','The onboard ESP32 receives speed and steering over ESP-NOW, reads the I²C sensors and sends separate left and right commands to the motor driver.'],
 ['L298N','The dual H-bridge takes direction and speed signals from the ESP32 and switches battery power to each DC motor independently.'],
 ['Raspberry Pi','The Pi connects to the camera in the raised hood through a ribbon cable. This keeps imaging separate from the ESP32 steering loop.'],
 ['Buck converter','The converter steps down the switched battery supply for the low-voltage electronics. The motors draw power through the driver.'],
 ['Sensors','The BMP180 measures pressure, the AHT10 measures temperature and humidity, and the GY-271 measures magnetic field for heading. All three share the ESP32’s I²C clock and data lines.'],
 ['Starboard motor','Right DC motor · 49 mm long × 29 mm diameter in CAD. The L298N drives its 2.3 mm output shaft independently. More thrust on this side turns the boat to port.'],
 ['Port motor','Left DC motor · 49 mm long × 29 mm diameter in CAD. The other L298N channel drives this motor. Its 2.3 mm output turns the port propeller. More thrust here turns the boat to starboard.'],
 ['Battery','The sled holds the battery below the tray. Leads run through the power switch to the driver and buck converter. The lid connector lets the switch disconnect for servicing.'],
 ['Starboard shaft','A 2.3-to-4 mm coupler links the right motor to a 180 mm long, 4 mm diameter shaft. The shaft spins inside a stationary sleeve with a 9.5 mm outside diameter.'],
 ['Port shaft','The left shaft is 180 mm long and 4 mm in diameter. A 2.3-to-4 mm coupler connects it to the motor. The two shaft axes sit 116 mm apart.'],
 ['Right propeller','The three-blade propeller converts rotation into thrust. A spinner nut secures it to the starboard shaft. The driver can reverse the motor for reverse thrust.'],
 ['Left propeller','The three-blade port propeller runs on its own shaft. Matching forward thrust on both sides drives the boat straight. Unequal thrust steers it without a rudder.']
]
function inspectEnclosure(){
 if(rackSpin.textContent.includes('Pause'))rackSpin.click()
 enclosure.showModal()
 enclosure.scrollTop=0
}
boxMarker.onclick=inspectEnclosure
const rackParts=[
 ['Freshwater tank','Gravity feeds fresh water to the lower tote when the valve opens.'],
 ['Nutrient tank','A pump supplies the growing shelves. Excess solution drains back here.'],
 ['24 V solenoid','The Pi opens this normally closed valve when the level sensor reports low water.'],
 ['120 mm fan','Above 75 °F, the fan moves air across the plants on this shelf.'],
 ['USB webcam','Sends images of this shelf to the Raspberry Pi to track plant growth.']
]
const rackNote=document.createElement('div')
rackNote.id='rackNote';rackNote.hidden=true;rackNote.setAttribute('aria-live','polite')
rackStage.append(rackNote)
const rackMarkers=[]
function buildRackMarkers(){
 rackNote.hidden=true
 for(const m of rackMarkers)m.pin.remove()
 rackMarkers.length=0
 const big=rackChoice.selectedIndex===1,top=big?2140:1660
 function add(i,x,y,z,floor=''){
  const [label,detail]=rackParts[i],pin=document.createElement('button')
  pin.className='rackPin';pin.textContent=i+1
  pin.setAttribute('aria-label',label+floor)
  pin.onfocus=pin.onmouseenter=pin.onclick=()=>{
   for(const m of rackMarkers)m.pin.classList.toggle('chosen',m.pin===pin)
   rackNote.innerHTML='<b>'+label+floor+'</b> '+detail
   rackNote.classList.toggle('atTop',parseFloat(pin.style.top)>50)
   rackNote.hidden=false
  }
  rackMarkers.push({pin,x,y,z:z-(top+310)/2})
  rackStage.append(pin)
 }
 add(0,290,0,top+140);add(1,0,-210,260);add(2,563,-135,top-172)
 ;(big?[1000,1380,1760,2140]:[1140,1660]).forEach((h,j)=>{
  add(3,489,-145,h-71,' · Shelf '+(j+1))
  add(4,0,-293,h-80,' · Shelf '+(j+1))
 })
}
buildRackMarkers()
rackStage.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')rackNote.hidden=true})
rackModel.addEventListener('pointerdown',()=>rackNote.hidden=true)
rackStage.addEventListener('keydown',e=>{if(e.key==='Escape')rackNote.hidden=true})
closeBox.onclick=()=>enclosure.close()
enclosure.addEventListener('click',e=>{if(e.target===enclosure)enclosure.close()})
enclosure.addEventListener('close',()=>{if(spin.textContent.includes('Pause'))spin.click()})
function viewer(canvas,range,auto,boat){
 const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true})
 if(!gl){if(boat===4){canvas.parentElement.hidden=true;rackChoice.hidden=true;rackSpin.parentElement.hidden=true;return}if(boat===true)openBoat.hidden=true;if(boat===3)pots.forEach(p=>p.hit.hidden=true);canvas.hidden=true;$(boat===3?'boardStill':boat===2?'botStill':boat?'fishStill':'fallback').hidden=false;range.disabled=auto.disabled=true;if(!boat){swap.disabled=focusBox.disabled=true;pins.forEach(b=>b.hidden=true)};return}
 let tilt=boat===3?.86:boat?.32:1.05,zoom=boat===4?.94:boat===3?1.77:boat===2?1.17:boat?1.27:1.02,closed=true,timer
 const program=gl.createProgram()
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 shader(gl.VERTEX_SHADER,'layout(location=0) in vec3 pos;layout(location=1) in vec3 color;out vec3 col;out vec3 point;uniform vec2 angle;uniform float zoom;uniform float aspect;uniform vec3 turns;uniform bool mixer;uniform float lamps;out vec3 emission;uniform vec2 shift;uniform float originX;void main(){vec3 q=pos;q.x-=originX;emission=vec3(0.); if(mixer){  vec3 mm=pos*(32767./236.8)+vec3(51.,44.,6.);  float k=round((mm.x-23.)/9.);  float d=length(vec2(mm.x-23.-9.*k,mm.y-26.));  if(k>=0. && k<=3. && k<lamps && mm.z>1. && d<2.35)  emission=k<2.?vec3(.19,1.,.48):(k<3.?vec3(1.,.72,.06):vec3(1.,.13,.08)); if(mm.z>11.4){int shaft=mm.x<78.?0:(mm.y>42.?1:2);vec2 center=shaft==0?vec2(57.,52.):vec2(99.,shaft==1?52.:33.);vec2 rel=mm.xy-center;if(length(rel)<2.1){float t=turns[shaft];vec2 rotated=mat2(cos(t),sin(t),-sin(t),cos(t))*rel;q.xy+=(rotated-rel)*(236.8/32767.);}} } float c=cos(angle.x),s=sin(angle.x),u=cos(angle.y),v=sin(angle.y);float r=q.x*s+q.y*c;point=vec3(q.x*c-q.y*s,r*v+q.z*u,r*u-q.z*v);gl_Position=vec4(point*vec3(aspect*zoom,zoom,.6),1.);gl_Position.xy+=shift;col=color;}')
 shader(gl.FRAGMENT_SHADER,'precision highp float;in vec3 col;in vec3 point;in vec3 emission;out vec4 pixel;uniform float alpha;void main(){vec3 n=normalize(cross(dFdx(point),dFdy(point)));float l=.56+.58*max(0.,dot(n,normalize(vec3(-.6,.65,1.))));pixel=vec4(alpha<1.?vec3(.015,.095,.48)*l:(length(emission)>.01?emission*(.82+.32*l):col*l+.025),alpha);}')
 gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const buffers=(boat===4?[rackData,expandedRack]:boat===3?[pcbData]:boat===2?[botData]:boat?[boatData,compactData]:[fullData,lidData]).map(s=>{let raw=atob(s),bytes=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);return [b,bytes.length/12]})
 let layer=2,markers=[]
 const assembly=()=>version.selectedIndex?compactDataCuts:boatDataCuts
 function draw(){
 const origin=boat===true&&layer===1?(version.selectedIndex?.34:.14):0
 gl.uniform1f(gl.getUniformLocation(program,'originX'),origin)
 slider.value=100*zoom/base;amount.value=slider.value+"%";gl.uniform2f(gl.getUniformLocation(program,"shift"),dx,dy);let angle=range.value*Math.PI/180
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(gl.getUniformLocation(program,'aspect'),canvas.height/canvas.width);gl.uniform2f(gl.getUniformLocation(program,'angle'),angle,tilt);gl.uniform1f(gl.getUniformLocation(program,'zoom'),zoom)
 if(boat===3){
 gl.uniform1f(gl.getUniformLocation(program,'lamps'),litCount)
 gl.uniform1i(gl.getUniformLocation(program,'mixer'),1)
 gl.uniform3f(gl.getUniformLocation(program,'turns'),...pots.map(p=>(90-p.angle)*Math.PI/180))
 for(const p of pots){
 const scale=.0074*32000/32767,x=(p.x-51)*scale,y=(p.y-44)*scale,z=12.55*scale,c=Math.cos(angle),s=Math.sin(angle)
 const X=50+50*(dx+zoom*canvas.height/canvas.width*(x*c-y*s)),Y=50-50*(dy+zoom*((x*s+y*c)*Math.sin(tilt)+z*Math.cos(tilt)))
 p.hit.hidden=tilt<.28||X<2||X>98||Y<2||Y>98
 p.hit.style.left=X+'%';p.hit.style.top=Y+'%';p.hit.style.setProperty('--turn',range.value+'deg')
 }
 }
 buffers.forEach(([b,count],i)=>{
 if(boat===4?i!==rackChoice.selectedIndex:boat===true?i!==version.selectedIndex:i&&!closed)return
 gl.bindBuffer(gl.ARRAY_BUFFER,b)
 for(let k of [0,1]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.SHORT,true,12,k*6)}
 gl.uniform1f(gl.getUniformLocation(program,'alpha'),i&&!boat?.58:1)
 if(i&&!boat){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 gl.drawArrays(gl.TRIANGLES,0,boat===true?assembly().cuts[layer]:count);gl.disable(gl.BLEND)
 })
 if(boat===4){
 const expanded=rackChoice.selectedIndex===1
 const scale=1.68*32000/32767/(expanded?2450:1970)
 const x=(expanded?470:454)*scale,y=(expanded?-32:35)*scale,z=(expanded?260-1225:714-985)*scale
 const c=Math.cos(angle),sn=Math.sin(angle)
 const X=50+50*(dx+zoom*(x*c-y*sn)),Y=50-50*(dy+zoom*((x*sn+y*c)*Math.sin(tilt)+z*Math.cos(tilt)))
 boxMarker.style.left=X+'%';boxMarker.style.top=Y+'%'
 boxMarker.hidden=X<0||X>100||Y<0||Y>100
 const width=canvas.clientWidth,used=boxMarker.hidden?[]:[[X,Y]]
 for(const m of rackMarkers){
  let u=50+50*(dx+zoom*scale*(m.x*c-m.y*sn))
  let v=50-50*(dy+zoom*scale*((m.x*sn+m.y*c)*Math.sin(tilt)+m.z*Math.cos(tilt)))
  m.pin.hidden=u<0||u>100||v<0||v>100
  if(m.pin.hidden)continue
  const start=u,sign=u>50?-1:1
  for(let n=0;n<8&&used.some(([a,b])=>Math.hypot(u-a,v-b)*width<2050);n++)u+=sign*950/Math.max(width,1)
  m.pin.style.setProperty('--leader',Math.abs(start-u)*width/100+'px')
  m.pin.style.setProperty('--direction',sign<0?'0deg':'180deg')
  used.push([u,v])
  m.pin.style.left=u+'%';m.pin.style.top=v+'%'
 }
 }
 if(boat===true)markers.forEach(({pin,i})=>{
 const [x,y,z]=assembly().pins[i],c=Math.cos(angle),sn=Math.sin(angle)
 const X=50+50*(dx+zoom*canvas.height/canvas.width*((x-origin)*c-y*sn))
 const Y=50-50*(dy+zoom*(((x-origin)*sn+y*c)*Math.sin(tilt)+z*Math.cos(tilt)))
 pin.style.left=X+'%';pin.style.top=Y+'%'
 pin.hidden=tilt<.6||X<2||X>98||Y<3||Y>97
 })
 let used=[];if(!boat)pins.forEach((b,i)=>{
 let [x,y,z]=infos[i][2].map(v=>v/32767)
 
 let c=Math.cos(angle),s=Math.sin(angle),X=50+50*dx+35.4*zoom*(x*c-y*s),Y=50-50*dy-50*zoom*((x*s+y*c)*Math.sin(tilt)+z*Math.cos(tilt))
 b.dataset.x=X;b.dataset.y=Y;b.hidden=X<2||X>98||Y<2||Y>98;if(!b.hidden){let w=canvas.clientWidth,h=canvas.clientHeight;if(i>=4&&X<88)X+=2400/w
 for(let n=0;n<6&&used.some(([x,y])=>Math.hypot((X-x)*w/100,(Y-y)*h/100)<18);n++)Y+=Y>80?-1900/h:1900/h
 used.push([X,Y])}
 b.style.left=X+'%';b.style.top=Y+'%'
 })
 }
 if(boat===true){
 function reveal(next){
 layer=next
 sharkInfo.hidden=layer!==2
 openBoat.textContent=layer===2?'Remove lid':'Refit lid'
 openBoat.setAttribute('aria-expanded',layer!==2)
 liftTray.hidden=insideBoat.hidden=layer===2
 liftTray.textContent=layer?'Lift tray':'Refit tray'
 markers.forEach(m=>m.pin.remove());markers=[];boatKeys.replaceChildren()
 const ids=layer===2?[]:layer===0?[5,6,7,8,9,10,11]:[0,1,2,3,4]
 for(const i of ids){
 const [title,description]=boatParts[i],pin=document.createElement('button'),key=document.createElement('button')
 pin.className='partPin'+(i>=5&&i!==7?(i===5||i===8||i===10?' starPin':' portPin'):'');pin.textContent=i+1;pin.setAttribute('aria-label',title)
 key.textContent=(i+1)+' '+title
 function select(){
 boatNote.textContent=description
 for(const item of markers)for(const el of [item.pin,item.key])el.setAttribute('aria-pressed',item.i===i)
 }
 for(const el of [pin,key])el.onmouseenter=el.onfocus=el.onclick=select
 markers.push({pin,key,i});hullView.append(pin);boatKeys.append(key)
 }
 if(markers.length)markers[0].key.click()
 reset.click()
 }
 openBoat.onclick=()=>reveal(layer===2?1:2)
 liftTray.onclick=()=>reveal(layer?0:1)
 changeHull=()=>reveal(layer)
 }
 if(boat===4)rackChoice.onchange=()=>{buildRackMarkers();reset.click()}
 if(boat===3){redrawMixer=draw;haltBoard=pause}
 new ResizeObserver(draw).observe(canvas);function pause(){clearInterval(timer);timer=null;auto.textContent='Auto rotate'}
 auto.onclick=()=>{if(timer)return pause();auto.textContent='Ⅱ Pause';timer=setInterval(()=>{range.value=(+range.value+181)%360-180;draw()},60)}
 range.oninput=()=>{pause();draw()}
 const base=zoom, fingers=new Map()
 let dx=0,dy=0,pan=false
 const panel=document.createElement('div')
 panel.className='zoompanel'
 panel.innerHTML='<button aria-label="Zoom out">−</button><input type=range min=65 max=400 step=1 value=100 aria-label="Model zoom"><button aria-label="Zoom in">+</button><output>100%</output><button aria-pressed=false>Pan</button><button>Reset</button>'
 ;(boat===4?rackStage:boat===true?hullView:boat===3?boardWrap:boat?canvas:stage).after(panel)
 const [minus,slider,plus,amount,mode,reset]=panel.children
 if(boat===4||boat===true||!boat){
  const wrap=boat===4?rackStage.parentElement:boat===true?openBoat.closest('section'):enclosure
  const label=document.createElement('label')
  label.className='labelToggle'
  label.innerHTML='<input type="checkbox" checked> Show labels'
  label.firstChild.onchange=()=>{
   wrap.classList.toggle('noLabels',!label.firstChild.checked)
   if(boat===4)rackNote.hidden=true
   draw()
  }
  if(boat===4)rackChoice.after(label)
  else if(boat===true)liftTray.after(label)
  else panel.after(label)
 }
 function scaleBy(f,x=0,y=0,defer=false){
 pause()
 let old=zoom;zoom=base*Math.max(.65,Math.min(4,zoom/base*f))
 dx=x+(dx-x)*zoom/old;dy=y+(dy-y)*zoom/old
 if(!defer&&Math.abs(zoom-base)<.001)dx=dy=0
 if(!defer)draw()
 }
 slider.oninput=()=>scaleBy(+slider.value*base/(100*zoom))
 plus.onclick=()=>scaleBy(1.25);minus.onclick=()=>scaleBy(.8)
 range.step='0.01'
 let scrollTouch=false,frame=0
 const touchHelp=document.createElement('div')
 touchHelp.className='touchHelp'
 touchHelp.innerHTML='<span></span><button type="button"></button>'
 panel.after(touchHelp)
 const [hint,toggle]=touchHelp.children
 function updateTouch(){
  canvas.parentElement.classList.toggle('directTouch',!scrollTouch)
  canvas.style.setProperty('touch-action',scrollTouch?'pan-y pinch-zoom':'none','important')
  hint.textContent=scrollTouch?'Swipe to scroll the page.':(pan?'Drag to pan.':'Drag to rotate.')+' Pinch to zoom. Slide two fingers to pan.'
  toggle.textContent=scrollTouch?'Control model':'Scroll page'
 }
 toggle.onclick=()=>{scrollTouch=!scrollTouch;updateTouch()}
 mode.onclick=()=>{pan=!pan;scrollTouch=false;mode.setAttribute('aria-pressed',pan);canvas.style.cursor=pan?'move':'grab';updateTouch()}
 updateTouch()
 function requestDraw(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
 }
 reset.onclick=()=>{pause();zoom=base;dx=dy=0;range.value=boat===4?-24:boat===3?-12:boat===2?38:boat?-28:-20;tilt=boat===3?.86:boat?.32:1.05;if(boat===true&&layer<2){tilt=1.49;range.value=0;zoom=layer===0?1.34:(version.selectedIndex?1.85:1.97)}
 if(pan)mode.click();draw()}
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return
  const delta=e.deltaY||(e.shiftKey?e.deltaX:0)
  if(!delta||(delta>0&&zoom<=base*.65)||(delta<0&&zoom>=base*4))return
  e.preventDefault()
  const pixels=delta*(e.deltaMode===1?18:e.deltaMode===2?240:1)
  const r=canvas.getBoundingClientRect()
  scaleBy(Math.exp(-Math.max(-300,Math.min(300,pixels))*.0016),
   2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
 },{passive:false})
 let startXY,wasDrag=false;
 if(boat===4)canvas.addEventListener('click',e=>{
  const r=boxMarker.getBoundingClientRect()
  if(!boxMarker.hidden&&boxMarker.offsetWidth&&Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<Math.max(23,canvas.clientWidth*.07*zoom))inspectEnclosure()
 })
 canvas.addEventListener("click",e=>{if(wasDrag&&e.detail)e.stopImmediatePropagation()},true);canvas.onpointerdown=e=>{if(e.pointerType==="touch"&&scrollTouch)return;startXY=[e.clientX,e.clientY];wasDrag=fingers.size>0;pause();fingers.set(e.pointerId,[e.clientX,e.clientY]);e.target.setPointerCapture(e.pointerId)}
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>fingers.delete(e.pointerId)


 canvas.onpointermove=e=>{if(!boat&&!enclosure.classList.contains("noLabels")&&!canvas.hasPointerCapture(e.pointerId)){
 let best=22,idx=-1
 pins.forEach((b,i)=>{let d=Math.hypot(e.offsetX-b.dataset.x*canvas.clientWidth/100,e.offsetY-b.dataset.y*canvas.clientHeight/100);if(d<best){best=d;idx=i}})
 if(idx>=0)explain(idx)
 }
 if(!fingers.has(e.pointerId))return; if(Math.hypot(e.clientX-startXY[0],e.clientY-startXY[1])>5)wasDrag=true
 const [x,y]=fingers.get(e.pointerId),mx=e.clientX-x,my=e.clientY-y
 fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(fingers.size===2){
 let [u,v]=[...fingers.entries()].find(([id])=>id!==e.pointerId)[1]
 let r=canvas.getBoundingClientRect()
 scaleBy(Math.hypot(e.clientX-u,e.clientY-v)/Math.max(1,Math.hypot(x-u,y-v)),(x+u-2*r.left)/r.width-1,1-(y+v-2*r.top)/r.height,true)
 dx+=mx/r.width;dy-=my/r.height
 }else if(pan||e.shiftKey){dx+=2*mx/canvas.clientWidth;dy-=2*my/canvas.clientHeight}
 else{
  const touch=e.pointerType==='touch'
  const speed=touch?Math.min(.85,260/canvas.clientWidth):1
  range.value=(+range.value+540+mx*speed)%360-180
  tilt=Math.max(-1.5,Math.min(1.5,tilt+my*(touch?Math.min(.009,2.9/canvas.clientHeight):.01)))
 }
 requestDraw()}
 if(!boat||boat===4||boat===true){
  const surface=canvas.parentElement
  const marker=e=>e.target.closest('.pin,.rackPin,.partPin,#boxMarker')
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
   surface.addEventListener(type,e=>{
    if(e.pointerType==='touch'&&!scrollTouch&&marker(e)&&(type==='pointerdown'||fingers.has(e.pointerId)))canvas['on'+type](e)
   })
  }
  surface.addEventListener('click',e=>{
   if(e.pointerType==='touch'&&!scrollTouch&&marker(e)&&wasDrag)e.stopImmediatePropagation()
  },true)
 }
 if(!boat){
 swap.onclick=()=>{closed=!closed;swap.textContent=closed?'Remove lid':'Fit blue lid';draw()}
 focusBox.hidden=true
 pins.forEach(b=>b.addEventListener('mouseenter',pause))
 }
 draw()
}
viewer(model,rot,spin,false);viewer(rackModel,rackTurn,rackSpin,4);viewer(fish,fishTurn,fishSpin,true);viewer(bot,botTurn,botSpin,2);viewer(board,boardTurn,boardSpin,3)


function scrollBar(){progress.style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%'}
addEventListener('scroll',scrollBar);scrollBar()

const thresholds=[.25,.5,1,1.5]
function displayLevel(volts){
 const count=thresholds.filter(v=>volts>=v).length
 if(count===litCount)return
 litCount=count

 document.querySelectorAll('#liveDiagram .indicator').forEach((lamp,i)=>lamp.classList.toggle('on',i%4<count))
 redrawMixer()
}
function readMeter(now){
 if(!playing)return
 detector.getFloatTimeDomainData(samples)
 let amplitude=0
 for(const sample of samples)amplitude=Math.max(amplitude,Math.abs(sample))
 paintWave(+level.value>0)
 peak=+level.value ? Math.max(amplitude*3.1,peak*Math.exp(-(now-lastPeak)/115)):0
 lastPeak=now
 displayLevel(peak)
 meterFrame=requestAnimationFrame(readMeter)
}

const garden=$('canopy')
garden.innerHTML='<svg width="0" height="0"><defs><g id="leaf" stroke="#133e2a" stroke-width="1.6" stroke-linejoin="round"><path fill="currentColor" fill-rule="evenodd" d="M0 3C-30 -6 -59 20 -54 46L-13 31Q-54 52 -43 73L-9 53Q-38 76 -26 94L-5 71Q-25 99 0 119Q23 105 12 82L26 96Q42 78 9 59L41 75Q55 50 13 36L53 49C61 19 30 -8 0 3ZM-13 15Q-31 20 -27 26Q-24 29 -13 15ZM15 48Q35 55 28 60Q25 61 15 48ZM13 12Q42 23 33 28Q30 29 13 12ZM-14 47Q-30 54 -27 58Q-24 61 -14 47Z"/><path d="M0 -12Q-6 39 0 112" fill="none"/></g><g id="fern" stroke="#123c28" stroke-width="1.4"><path d="M0 0Q-12 65 0 142" fill="none"/>'+Array.from({length:9},(_,i)=>'<g transform="translate(-5 '+i*14+') scale('+(1-i*.068)+')"><path fill="currentColor" d="M0 0Q-34 3 -39 33Q-14 24 0 0Q19 23 39 29Q30 3 0 0Z"/></g>').join('')+'</g></defs></svg>'
for(let side=0;side<4;side++){
 const edge=document.createElement('div');edge.className='edge e'+side;garden.append(edge)
 for(let n=0;n<=19;n++){
 let tree=document.createElementNS('http://www.w3.org/2000/svg','svg')
 let a=side*90+Math.sin(n*32+side)*38
 tree.setAttribute('viewBox','-160 -160 320 320')
 tree.innerHTML='<g transform="rotate('+a+')"><use href="#'+(n%3?'leaf':'fern')+'"/></g>'
 tree.style.cssText=(side%2?'top':'left')+':'+n*5+'%;color:'+['#397540','#206f5a','#508643','#194e36','#3b8359'][(side+n)%5]+';--size:'+(n%4===1?1:.72)+';animation-delay:-'+(n%7)+'s'
 edge.append(tree)
 }}

for(const edge of document.querySelectorAll('.edge'))for(let i=0;i<20;i++){
 let leaf=edge.children[2*i].cloneNode(true);leaf.style[edge.matches('.e1,.e3')?'top':'left']=(i*5+2.5)+'%';leaf.style.opacity=.88;leaf.style.setProperty('--size','.85');leaf.style.animationDelay=-i*.47+'s';edge.prepend(leaf)
}


function tvScale(){document.documentElement.style.setProperty('--tv',Math.max(1,innerWidth/1600))}
tvScale();addEventListener('resize',tvScale)

const stages=[
 ['Stereo subtraction','Four matched 7.5 kΩ resistors give the difference amplifier unity gain. A signal shared equally by both channels cancels, so centered instruments can drop out along with the lead vocal.'],
 ['Bass and treble','Two 100 kΩ potentiometers adjust the frequency-dependent feedback around the op-amp. The 47 nF and 100 pF capacitors shape how the two branches respond to frequency.'],
 ['Output level','The third potentiometer divides the tone stage’s output. Its wiper sends the same adjustable signal to the meter and the output amplifier in parallel.'],
 ['Four-step LED meter','A resistor ladder sets four comparator thresholds at 0.25, 0.50, 1.00 and 1.50 V. Play the song to see each threshold light as the peak rises. This simulated meter shows threshold crossings. The original negative-input wiring gives the opposite comparator polarity.'],
 ['Output attenuation','The inverting stage uses a 20 kΩ input resistor and 1 kΩ feedback resistor. Its ideal gain is −0.05, so a 1 V input becomes −50 mV within the linear range.']
]
let stageIndex=0
function showStage(i){
 stageIndex=i
 const [name,description]=stages[i]
 $('stageNumber').textContent='EE 210 / Block '+(i+1)+' of 5'
 $('stageTitle').textContent=name
 $('stageText').textContent=description
 const img=$('drawing')
 $('liveDiagram').hidden=i!==3
 img.hidden=i===3
 img.style.display=i===3?'none':'block'
 img.src='stage-'+(i+1)+'.svg'
 img.parentElement.href=img.src
 img.alt='Circuit schematic of '+name.toLowerCase()
 $('stageBack').disabled=i===0
 $('stageNext').textContent=i===4?'Finish':'Next →'
}
$('openCircuit').onclick=()=>{showStage(0);$('circuitGuide').showModal()}
$('closeCircuit').onclick=()=>$('circuitGuide').close()
$('stageBack').onclick=()=>showStage(stageIndex-1)
$('stageNext').onclick=()=>stageIndex===4?$('circuitGuide').close():showStage(stageIndex+1)
