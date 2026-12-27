(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement, env=$('#environment'), sections=all('main section');
const reduced=$('#reduced'), lite=$('#lite'), media=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-aspect-ratio: 1/1)');
function read(key){try{return localStorage.getItem('p13-'+key)}catch{return null}}
function save(key,v){try{localStorage.setItem('p13-'+key,String(v))}catch{}}
reduced.checked=media.matches||read('reduce')==='true';
lite.checked=read('lite')==='true';
const grain=document.createElement('canvas'),ctx=grain.getContext('2d');
grain.width=grain.height=256;
const pixels=ctx.createImageData(256,256);
for(let i=0;i<pixels.data.length;i+=4){
 const n=Math.random()*255;
 pixels.data.set([n,n,n,255],i);
}
ctx.putImageData(pixels,0,0);
root.style.setProperty('--noise','url('+grain.toDataURL()+')');
for(let i=0;i<pixels.data.length;i+=4){
 const n=pixels.data[i];pixels.data[i+3]=n<3?n*40:212+n*.2;
}
ctx.putImageData(pixels,0,0);
for(let i=0;i<175;i++)ctx.clearRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random());
root.style.setProperty('--wear','url('+grain.toDataURL()+')');
let current=-1, positions, bounds, fx, loading=false, failed=false, part=0;
const stills=sections.map(()=>$('.stills').appendChild(document.createElement('div')));
function image(){
 const dir=portrait.matches?'m':'d';
 const bg=stills[current];
 bg.style.backgroundImage='url("assets/'+dir+current+(current===1?'-'+part:'')+'.webp")';
}
function select(i){
 current=i;
 root.classList.toggle('flip',i%2===1);
 root.classList.toggle('last',i===3);
 all('nav a,.rail a').forEach((a,j)=>{if(j%4===i)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 $('#cam').textContent='CAM 0'+(i+1);
 $('#place').textContent=['Криокамера','Терминал','Шлюз','Архив'][i];
 $('#scroll').href='#'+sections[(i+1)%4].id;
 $('#scroll span').textContent=i===3?'К началу':'Листайте вниз';
 stills.forEach((s,j)=>s.classList.toggle('active',i===j));
 if(!fx||lite.checked)image();
}
function update(){
 const y=Math.max(0,scrollY);
 let j=0;
 while(j<3&&y>=positions[j+1])j++;
 const pos=j===3?3:j+Math.min(1,(y-positions[j])/(positions[j+1]-positions[j]));
 const i=Math.round(pos);
 const offset=Math.min(.5,Math.abs(pos-i));
 root.style.setProperty('--moving',Math.min(.99,.16+offset*4));
 for(let k=0;k<sections.length;k++){
  const distance=Math.abs(pos-k);
  const a=distance<=.26?1:Math.max(.64,1-(distance-.26)*1.45);
  sections[k].style.opacity=reduced.checked?1:a;
 }
 if(i!==current)select(i);
 const foot=y+innerHeight-Math.max(58,innerHeight*.09);
 const overlaps=bounds.some(([top,bottom])=>top<y+innerHeight&&bottom>foot);
 $('.hud').classList.toggle('obscured',overlaps);
 fx?.seek(reduced.checked?i:pos,part,reduced.checked,wheelFrame!==0);
}
function measure(){
 positions=sections.map(s=>s.offsetTop);
 bounds=sections.map((s,k)=>{
  const content=s.querySelector('.copy');
  const top=positions[k]+content.offsetTop;
  return [top,top+content.offsetHeight];
 });
 if(current!==-1&&(!fx||lite.checked))image();
 fx?.resize();
 update();
}
function fallback(){
 failed=true;
 lite.checked=lite.disabled=true;
 $('#reason').textContent='3D недоступно. Вы видите облегчённую версию со всеми разделами.';
 image();
 fx?.pause(true);
}
function configure(){
 root.classList.toggle('reduce',reduced.checked);
 configureWheel();
 if(lite.checked) image();
 fx?.pause(lite.checked);
 if(!lite.checked&&!fx&&!loading&&!failed){
   loading=true;
   const surface=document.createElement('canvas');
   let context;
   try{context=surface.getContext('webgl2',{antialias:false,powerPreference:'low-power'})}catch{}
   if(!context){fallback();return}
   const script=document.createElement('script');
   script.src='assets/lab.js';
   script.onerror=fallback;
   script.onload=()=>{
    try{
     fx=window.createLab(env,portrait,fallback,surface,context);
     fx.pause(lite.checked);measure();
    }catch(error){console.warn(error);fallback()}
   };
   document.head.appendChild(script);
 }
 update();
}
// Smooth only vertical desktop wheel input. Native scrollY remains the
// single source of truth for the camera, navigation and keyboard controls.
const desktop=matchMedia('(hover: hover) and (pointer: fine)');
let wheelFrame=0, destination=0, position=0, lastTime=0, written=0;
function stopWheel(){
 if(wheelFrame)cancelAnimationFrame(wheelFrame);
 wheelFrame=0;
}
function advanceWheel(now){
 wheelFrame=0;
 // A scrollbar drag, focus jump or browser navigation takes precedence.
 if(Math.abs(scrollY-written)>1)return;
 const dt=lastTime?Math.min(72,now-lastTime):16;
 lastTime=now;
 position+=(destination-position)*(1-Math.exp(-dt/92));
 if(Math.abs(destination-position)<.5)position=destination;
 scrollTo({top:position,behavior:'instant'});
 written=scrollY;
 if(position!==destination)wheelFrame=requestAnimationFrame(advanceWheel);
}
function onWheel(e){
 if(e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||
    !e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||e.target.closest?.('#panel,nav.open')){
  stopWheel();
  return;
 }
 const unit=e.deltaMode===1?parseFloat(getComputedStyle(root).fontSize):e.deltaMode===2?innerHeight:1;
 const delta=e.deltaY*unit;
 const limit=Math.max(0,root.scrollHeight-root.clientHeight);
 // Drop the remaining travel immediately on reversal.
 if(!wheelFrame||Math.abs(scrollY-written)>1||delta*(destination-position)<0){
  stopWheel();
  destination=position=written=scrollY;
  lastTime=0;
 }
 destination=Math.max(0,Math.min(limit,destination+delta));
 if(destination===position)return;
 e.preventDefault();
 if(!wheelFrame)wheelFrame=requestAnimationFrame(advanceWheel);
}
function configureWheel(){
 stopWheel();
 removeEventListener('wheel',onWheel);
 if(desktop.matches&&!media.matches&&!reduced.checked){
  addEventListener('wheel',onWheel,{passive:false});
 }
}
desktop.addEventListener('change',configureWheel);
for(const name of ['keydown','pointerdown','touchstart','click','resize','hashchange','popstate','blur','pagehide']){
 addEventListener(name,stopWheel,{capture:true,passive:true});
}
document.addEventListener('visibilitychange',stopWheel);
measure();configure();
if('ResizeObserver' in window){
 const observer=new ResizeObserver(measure);
 all('.copy').forEach(el=>observer.observe(el));
 observer.observe($('main'));
}
addEventListener('resize',measure);
addEventListener('scroll',update,{passive:true});
media.addEventListener('change',()=>{reduced.checked=media.matches||read('reduce')==='true';configure()});
reduced.onchange=()=>{save('reduce',reduced.checked);configure()};
lite.onchange=()=>{save('lite',lite.checked);configure()};
const menu=$('#menu'), options=$('#options'), panel=$('#panel'), nav=$('nav');
function pop(el){
 panel.hidden=el!==options;
 nav.classList.toggle('open',el===menu);
 if(el===menu)nav.querySelector('[aria-current]').focus();
 if(el===options)$('#dismiss').focus();
 for(const button of [menu,options])button.setAttribute('aria-expanded',el===button);
}
for(const button of [menu,options])button.onclick=()=>pop(button.getAttribute('aria-expanded')==='true'?null:button);
$('#dismiss').onclick=()=>{pop();options.focus()};
document.addEventListener('click',e=>{if(!e.target.closest('#panel,#menu,#options'))pop()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!panel.hidden)options.focus();else if(nav.classList.contains('open'))menu.focus();
  pop();
 }
});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))pop()});
all('details').forEach((d,i)=>d.addEventListener('toggle',()=>{
 if(!d.open)return;
 all('details').forEach(other=>{if(other!==d)other.open=false});
 part=i;if(!fx||lite.checked)image();measure();
}));
let audio,playing=false;
const sound=$('#audio');
sound.onclick=async()=>{
 try{
 if(!audio){
  audio=new AudioContext();
  const buffer=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate);
  const a=buffer.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=310;gain.gain.value=.29;
  noise.connect(filter).connect(gain).connect(audio.destination);noise.start();
  for(const f of [49.8,50.2,100]){
   const hum=audio.createOscillator(),level=audio.createGain();hum.frequency.value=f;level.gain.value=.018;
   hum.connect(level).connect(audio.destination);hum.start();
  }
 }
 if(playing)await audio.suspend();else await audio.resume();
 playing=!playing;sound.setAttribute('aria-pressed',playing);
 }catch{sound.disabled=true;sound.title='Звук недоступен';sound.setAttribute('aria-label',sound.title)}
};
document.addEventListener('visibilitychange',()=>{
 if(playing)document.hidden?audio.suspend():audio.resume();
 fx?.pause(document.hidden||lite.checked);
});
})();
