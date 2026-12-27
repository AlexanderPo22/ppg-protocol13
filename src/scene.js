import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {vertex,surface,glass,fluid} from './shaders.js';

window.createLab=function(env,portrait,fallback,surfaceCanvas,context){
const renderer=new T.WebGLRenderer({canvas:surfaceCanvas,context,antialias:false,powerPreference:'low-power',alpha:false});
const canvas=renderer.domElement;
canvas.addEventListener('webglcontextlost',fallback);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.08,34);
scene.background=new T.Color(0x0c1211);
let seed=1313;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const PI=Math.PI,TAU=2*PI,V=(...a)=>new T.Vector3(...a);
function bitmap(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const dirt=bitmap(512,512,(c,w)=>{
 const pixels=c.createImageData(w,w);
 const noise=Array.from({length:w*w},rand);
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  let sum=0;
  for(let n=1;n<256;n*=2){
   const f=(i,j)=>noise[(i%w)+w*(j%w)];
   const a=x-x%n,b=y-y%n,k=x%n/n,l=y%n/n;
   sum+=((f(a,b)*(1-k)+f(a+n,b)*k)*(1-l)+(f(a,b+n)*(1-k)+f(a+n,b+n)*k)*l-.5);
  }
  pixels.data.set([128+sum*54,255*rand(),0,255],4*(x+y*w));
 }
 c.putImageData(pixels,0,0);
});
dirt.colorSpace=T.NoColorSpace;dirt.wrapS=dirt.wrapT=T.RepeatWrapping;
const uniforms={time:{value:0},phase:{value:0},dirt:{value:dirt}};
const shader=(fragmentShader,opts={})=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,...opts});
const metal=shader(surface);
const steel=0x596060,iron=0x313538,black=0x101417,rubber=0x0d1110,slate=0x43484a,white=0xc6cdc8,acid=0xc8ff96,red=0xff412a;
const mesh=(g,m,x=0,y=0,z=0,parent=scene)=>{
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj
};
let batch=[],group=scene;
function paint(g,x,y,z,c,k=0,r=[0,0,0]){
 g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r))).translate(x,y,z);
 const size=g.attributes.position.count, ink=new Float32Array(size*3), type=new Float32Array(size).fill(k);
 for(let i=0;i<size;i++)ink.set([(c>>16)/255,(c>>8&255)/255,(c&255)/255],i*3);
 g.setAttribute('ink',new T.BufferAttribute(ink,3));
 g.setAttribute('kind',new T.BufferAttribute(type,1));
 batch.push(g);
}
function flush(){
 if(batch.length){mesh(mergeGeometries(batch),metal,0,0,0,group);batch=[]}
}
const box=(x,y,z,w,h,d,c=steel,k,r)=>paint(new T.BoxGeometry(w,h,d),x,y,z,c,k,r);
const cyl=(x,y,z,r,h,c=steel,k,turn,seg=40)=>paint(new T.CylinderGeometry(r,r,h,seg),x,y,z,c,k,turn);
const cable=(points,rad=.04,c=rubber,k=5)=>paint(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(t=>V(...t))),Math.max(14,points.length*5),rad,7,false),0,0,0,c,k);
function plane(texture,x,y,z,w,h,opacity=1,angle=0,parent=group){
 const obj=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,opacity,depthWrite:false}),x,y,z,parent);
 obj.rotation.y=angle;return obj
}
function stencil(str,x,y,z,w,h,color,opacity=.7,angle=0){
 const tex=bitmap(512,256,(c,W,H)=>{
  c.fillStyle=color;c.textAlign='center';c.font='900 244px Arial';
  c.fillText(str,256,216,500);
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<5800;i++)c.fillRect(rand()*W,rand()*H,rand()*3,rand()*4);
 });
 return plane(tex,x,y,z,w,h,opacity,angle)
}
const soft=bitmap(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 [1,.47,.21,.08,.023,0].forEach((a,i)=>g.addColorStop(i/5,'rgba(255,255,255,'+a+')'));
 c.fillStyle=g;c.fillRect(0,0,128,128)
});
function glow(x,y,z,w,h,c,opacity){
 const s=plane(soft,x,y,z,w,h,opacity);
 s.material.color.set(c);s.material.blending=T.AdditiveBlending;s.renderOrder=3;return s
}
const alarms=[];
function beacon(x,y,z){
 box(x,y,z,.49,.3,.28,black);box(x,y,z+.145,.29,.118,.03,red,3);
 alarms.push(glow(x,y,z+.2,2.1,1.65,0xff3316,.75));
}
const face=[PI/2,0,0],across=[0,0,PI/2];
// Concrete shell and service runs, separated by bay for frustum culling.
for(let b=0;b<4;b++){
 const x=b*14;
 box(x,3.98,-5.43,14,9,.5,0x939993,1);
 box(x,-.1,0,14,.2,16,steel,2);
 box(x,8.05,0,14,.2,14,slate,1);
 box(x,.34,-4.97,14,.68,.38,slate);
 for(const side of [-1,1]){
  const X=x+side*5.7;
  box(X,3.95,-4.67,1.04,8,1,slate,1);
  box(X,3.96,-4,.71,8,.35,iron);
  for(let j=0;j<4;j++){
   cyl(X-.49+j*.29,4,-3.7,.08+.046*(j%2),8,j%2?steel:slate);
   box(X,1+j*1.9,-3.69,1.3,.16,.51,iron);
  }
  for(let j=0;j<4;j++)cyl(X+j*.35,7.53,-.2,.135,9,steel,0,face);
  box(X,7.01,0,1.8,.22,10,iron);
 }
 for(let j=0;j<5;j++){
  const y=6.5+j*.29;
  cyl(x,y,-4.85,.098,14,slate,0,across);
  for(let i=-6;i<7;i+=3)cyl(x+i,y,-4.85,.136,.065,steel,0,across);
 }
 for(let j=0;j<4;j++){
  const X=x+2.67+j*.3;
  cable([[X,8,-2.5],[X,6.6,-2.5],[X+.65,5.98,-2.5],[X+1.25,5.37,-2.5],[X+1.25,0,-2.5]],.106,j%2?iron:steel,0);
 }
 for(let j=0;j<3;j++){
  const X=x-3.28+j*.15;
  box(X,5.89,-4.83,1.93,.36,.25,iron);box(X,5.83,-4.66,1.75,.092,.04,0xc9efd7,3)
 }
 glow(x-3.1,5.79,-4.55,5,1.9,0xacffcd,.36);
 box(x+3.68,2.13,-3.44,1.1,4.26,.59,iron);
 beacon(x+3.68,4.2,-3.08);
 for(let j=0;j<18;j++)box(x+3.68,3.65-j*.158,-3.11,.88,.064,.08,j%4?black:slate);
 for(let j=0;j<5;j++)box(x+3.38+j*.132,3.72,-3.055,.046,.032,.035,j===1?red:0x9aca9c,3);
 for(let j=0;j<3;j++){
  cable([[x-5.3+j*.24,8,1],[x-3.6,6.57-j*.18,.73],[x-1,7.4-j*.12,0],[x+1,7.93,-.62]],.038+j*.015);
  cable([[x-5+j*.27,.04,2+j*.2],[x-3.2,.058,1+j*.31],[x-2,.06,1.5+j*.21],[x,.18,0]],.045);
 }
 for(let j=-5;j<=5;j++){
  box(x+j*1.04, .009,2.32,.68,.012,.075,0xb8bf9c,5);
  box(x+j*1.04, .008,-2.25,.68,.012,.07,0xb8bf9c,5);
 }
 flush();
}
stencil('13',2.62,3.56,-5.15,3.7,2.64,'#acb8a7',.36);
stencil('SECTOR',2.57,5.06,-5.14,1.7,.24,'#c7cfbc',.5);
for(const side of [-1,1]){
 for(let j=0;j<4;j++){
  const x=side*(1.12+j*.12),X=side*(2.15+j*.25);
  cable([[x,6.42,-.45],[x*1.5,6.9,-.72],[X,5.1+j*.32,-.78],[X+.65*side,5.35+j*.36,-.94],[side*4.18,7.9,-1.23]],.044+j*.013,black,0);
  cable([[x,.66,-.08],[X,.73+j*.06,-.31],[X+side*.53,.13,-.65],[side*4.9,.05,.22+j*.24]],.085,iron,0);
 }
}
for(let j=0;j<9;j++)cyl((j-4)*.24,7.53,0,.098,2.25,j%2?black:slate);
flush();
// A numbered bulkhead passes close to the camera between stations.
for(let j=0;j<3;j++){
 const x=7+14*j;
 box(x,4,2.4,1.66,8,.95,iron);
 box(x,4,2.91,1.22,8,.14,slate);
 for(const s of [-1,1]){
  const X=x+s*.79;
  box(X,4,2.97,.16,8,.21,black);
  box(X,2.21,3.083,.113,2,.028,0xdddfae,6);
  cyl(X+s*.54,4,1.58,.22,8,steel);
  for(let i=0;i<5;i++)cyl(X+s*.54,.5+i*1.52,1.58,.258,.146,slate);
 }
 box(x,3.55,3,1.05,1.02,.08,black);
 stencil('0'+(j+2),x,3.52,3.05,1.03,.73,'#ecf9e3',.84);
 box(x,4.24,3.02,1.02,.058,.081,j===1?red:acid,3);
 glow(x,4.18,3.09,2.8,1.24,j===1?0xfe3810:0xbffa99,.51);
 flush()
}
// Pressure vessel. Alternating flanges, bolts, seals, guard rails.
for(const top of [false,true]){
 const Y=t=>top?7-t:t;
 for(const [y,r,h,c,k] of [[.13,1.96,.26,iron],[.305,1.85,.12,steel],[.41,1.77,.12,black],[.62,1.79,.38,slate],[.745,1.802,.086,0xdeddb2,6],[.86,1.85,.126,iron],[.945,1.73,.062,steel],[1.008,1.624,.075,acid,3],[1.06,1.566,.037,black],[1.1,1.537,.036,acid,3]]){
  cyl(0,Y(y),0,r,h,c,k,undefined,80)
 }
 for(let i=0;i<32;i++){
  const a=i/32*TAU,s=Math.sin(a),c=Math.cos(a);
  box(s*1.8,Y(.591),c*1.8,.12,.43,.105,iron,0,[0,a,0]);
  cyl(s*1.87,Y(.594),c*1.87,.045,.04,steel,0,[PI/2,a,0],8);
  if(i%4===0)box(s*1.83,Y(.26),c*1.83,.47,.44,.28,slate,0,[0,a,0])
 }
 cyl(0,Y(1.13),0,1.32,.055,iron,4);
 cyl(0,Y(1.164),0,1.12,.025,0x67934d,3);
 cyl(0,Y(1.184),0,1.06,.02,black,4);
 glow(0,Y(1.05),1.75,4.8,1.05,0x88fa50,.47);
}
box(-.52,.535,1.835,.98,.323,.082,black);
stencil('P - 1 3',-.52,.526,1.883,.75,.22,'#d7e1d3',.95);
for(let j=0;j<3;j++)box(.22+.09*j,.5,1.827,.054,.096,.036,j===2?red:acid,3);
for(const side of [-1,1]){
 const X=side*1.68;
 cyl(X,3.5,-.35,.122,5.5,steel);
 cyl(X+side*.17,3.5,-.37,.056,5.5,iron);
 for(let j=0;j<=4;j++)cyl(X,1.25+1.13*j,-.35,.163,.182,iron);
 for(let i=0;i<37;i++){
  const a=side*1.02-.21;
  box(1.532*Math.sin(a),1.54+i*.107,1.532*Math.cos(a),i%4?.041:.122,.012,.012,0xadd886,3,[0,a,0])
 }
}
flush();
mesh(new T.CylinderGeometry(1.51,1.51,5,80,1,true),shader(fluid,{side:T.BackSide}),0,3.5,0);
const shell=mesh(new T.CylinderGeometry(1.526,1.526,4.94,80,1,true),shader(glass,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,3.5,0);
shell.renderOrder=2;
glow(0,3.65,1.7,7.65,9.5,0x86ff48,.093);
// Lead sockets below the vessel cap.
for(let j=-1;j<5;j++){
 const a=j<0?-.68:.32+j*.176;
 const z=j<0?-.15:-.32;
 cyl(a,5.84,z,.073,.22,black,4);
 cyl(a,5.735,z,.085,.044,slate,4)
}
flush();
// The subject and its sensor leads move as one assembly.
const subject=group=new T.Group();scene.add(subject);
const bone=0x9ca49a, light=0xb3baac, joint=0x434b41;
const piece=(x,y,z,w,h,d,c,angle=0)=>box(x,y,z,w,h,d,c,4,[0,0,angle]);
piece(.04,.564,0,.54,.79,.72,bone,.08);
piece(.064,.046,0,.43,.312,.57,bone,.11);
piece(.046,.195,0,.399,.087,.53,joint,.1);
piece(.014,-.195,0,.485,.32,.62,bone,-.137);
piece(-.04,.988,0,.282,.28,.33,joint,.29);
flush();
const head=new T.Group();subject.add(head);
head.position.set(-.195,1.343,0);head.rotation.z=.31;
group=head;
piece(0,0,0,.655,.645,.596,light);
piece(-.013,.335,0,.54,.07,.53,light);
piece(-.34,-.03,0,.062,.449,.54,light);
piece(-.1,-.324,0,.366,.075,.512,bone);
piece(-.341,.021,0,.068,.071,.613,black);
piece(-.245,.021,.303,.14,.08,.019,black);
piece(.33,.041,0,.091,.226,.286,joint);
piece(.228,-.08,.308,.112,.128,.057,bone);
flush();group=subject;
function limb(x1,y1,x2,y2,z,w,d,c=bone){
 piece((x1+x2)/2,(y1+y2)/2,z,w,Math.hypot(x1-x2,y1-y2),d,c,Math.atan2(x1-x2,y2-y1));
}
for(const s of [-1,1]){
 const z=s*.18,kx=s>0?-.41:-.67,ky=s>0?-1.03:-.93,fx=s>0?-.24:-.72,fy=s>0?-1.97:-1.85;
 limb(.02,-.25,kx,ky,z,.314,.286);
 piece(kx,ky,z,.27,.25,.25,joint);
 limb(kx,ky-.07,fx,fy,z,.246,.243,light);
 piece(fx-.063,fy-.065,z,.395,.178,.265,bone,s*.14+.18);
 const ax=s>0?.161:-.18,ay=s>0?.116:.232,bx=s>0?-.064:-.68,by=s>0?-.61:-.36;
 limb(.028,.824,ax,ay,z*2.39,.229,.233,light);
 piece(ax,ay,z*2.39,.202,.16,.199,joint);
 limb(ax,ay-.042,bx,by,z*2.39,.201,.217,bone);
 piece(bx-.038,by-.081,z*2.39,.177,.23,.198,bone,-.32);
}
for(let j=0;j<4;j++){
 const z=(j-2)*.195;
 cable([[.102,.67,z],[.63,.69-j*.15,z],[.97,.858+j*.28,z],[.62+j*.153,1.77,z],[.4+j*.186,2.77,z]],j===1?.06:.031,0x151b18,4);
}
cable([[.08,1.51,0],[.32,1.72,0],[.22,2.26,.085],[.35,2.9,.12]],.049,black,4);
cable([[-.16,1.02,-.21],[-.81,1.05,-.36],[-1.02,1.61,-.4],[-.64,2.7,-.5]],.032,black,4);
cable([[.15,-.13,.17],[.72,-.44,.37],[.83,-1.34,.4],[.64,-2.8,.46]],.035,black,4);
flush();group=scene;
subject.rotation.y=.54;subject.rotation.z=-.064;
const motes=[];
function particles(count,bubbles){
 const pos=[],sizes=[];
 for(let i=0;i<count;i++){
  const a=rand()*TAU,r=1.44*Math.sqrt(rand());
  pos.push(bubbles?r*Math.cos(a):rand()*58-7,rand()*(bubbles?4.8:8),bubbles?r*Math.sin(a):rand()*8-2);
  sizes.push(rand()**3*3+.6)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
 const points=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`uniform float time;attribute float size;varying float v;
 void main(){vec3 p=position;p.y=mod(p.y+time*(.05+size*.045),${bubbles?'4.8)+1.08':'8.)'};p.x+=.048*sin(time+p.y*2.);
 vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(size*10./(-q.z),1.,5.);v=.1+size*.19;}`,
 fragmentShader:`varying float v;void main(){float r=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(.8,1.,.62,v*step(r,.5)*${bubbles?'1.':'.28'});}`}));
 points.renderOrder=1;scene.add(points);motes.push(points)
}
particles(570,true);particles(1200,false);
// CRT readouts, drawn into local textures.
function screen(mode){
 return bitmap(512,384,(c,w,h)=>{
 c.fillStyle='#061d17';c.fillRect(0,0,w,h);
 c.fillStyle='#19422c';
 for(let i=0;i<w;i+=24)for(let j=0;j<h;j+=24)c.fillRect(i,j,2,2);
 c.fillStyle=c.strokeStyle='#a1f88b';c.lineWidth=3;
 c.shadowBlur=9;c.shadowColor='#69ff7d';
 const rect=(...args)=>c.fillRect(...args);
 c.font='bold 19px monospace';
 c.fillText(['P13 / LAB','P13 / SIM','P13 / ARG','P13 / LOG','CAM / 01','P13 / AUX'][mode],23,37);
 c.fillText('0'+(mode+1),459,37);rect(23,51,464,2);
 c.save();c.translate(256,199);
 if(mode===0){
  c.strokeRect(-152,-101,304,202);c.strokeRect(-137,-86,274,172);
  for(const x of [-60,59]){rect(x,-86,4,50);rect(x,35,4,50);rect(x-9,-36,22,4)}
  rect(-137,-20,74,4);rect(64,14,74,4);
  for(let i=0;i<4;i++){c.strokeRect(-32+i*18,-65,11,26);c.strokeRect(-32+i*18,39,11,26)}
  c.strokeRect(-17,-17,34,34);rect(-5,-5,10,10)
 }else if(mode===1||mode===5){
  c.beginPath();
  for(let i=-218;i<219;i++)c.lineTo(i,Math.sin(i*.065)*(85-35*Math.cos(i*.05))*Math.cos(i*.15));
  c.stroke();
 }else if(mode===2){
  for(let i=-2;i<=2;i++){c.strokeRect(i*67-23,-36,46,72);c.font='bold 39px monospace';c.fillText('?',i*67-12,13)}
 }else if(mode===3){
  c.lineWidth=7;c.strokeRect(-95,-41,190,115);rect(-95,-67,80,26);
  c.font='bold 36px monospace';c.fillText('00',-23,30)
 }else{
  c.strokeRect(-71,-99,142,202);
  rect(-12,-63,24,24);rect(-14,-32,28,57);rect(-14,28,11,56);rect(3,28,11,56);rect(-29,-32,10,65);rect(19,-32,10,65)
 }
 c.restore();rect(23,343,464,2);
 for(let i=0;i<54;i++)rect(23+i*5,357,rand()*4,12);
 c.fillText('SYS',450,370);
 c.shadowBlur=0;c.fillStyle='#01130877';for(let i=0;i<h;i+=4)rect(0,i,w,2);
 })
}
const screens=Array.from({length:6},(_,i)=>screen(i));let mainScreen;
function crt(x,y,z,scale,mode,angle){
 group=new T.Group();group.position.set(x,y,z);group.rotation.y=angle;group.scale.setScalar(scale);scene.add(group);
 box(0,0,-.17,3.8,2.83,1.95,iron);
 box(0,.09,.76,3.85,2.77,.25,0x818884);
 box(-.23,.1,.91,3.15,2.39,.15,slate);
 box(-.23,.1,1,2.96,2.2,.12,black);
 const scr=plane(screens[mode],-.23,.1,1.066,2.78,2.05);
 if(!mode)mainScreen=scr;
 glow(-.23,.1,1.09,5.6,4.6,0x58ff86,.17);
 for(let j=0;j<16;j++)box(1.619,1.239-j*.064,.901,.336,.031,.04,black);
 for(let j=0;j<3;j++){
  const y=-j*.42-.059;
  cyl(1.61,y,.932,.15,.13,black,0,face);
  cyl(1.61,y,1,.115,.08,steel,0,face);
  box(1.61,y,1.052,.138,.025,.02,white,0,[0,0,j*.9]);
 }
 box(1.61,-1.144,.91,.086,.055,.04,acid,3);
 box(0,-1.48,0,3.17,.179,1.6,black);
 flush();group=scene
}
for(const x of [14,42]){
 box(x,1.68,0,5.65,.23,3.17,steel);box(x,.82,0,4.93,1.61,2.56,iron);
 for(let j=0;j<3;j++){
  box(x-1.42,.34+j*.489,1.31,1.82,.422,.08,slate);box(x-1.42,.34+j*.489,1.41,.7,.09,.12,black)
 }
 for(let j=0;j<25;j++)box(x+.19+j*.08,.85,1.31,.048,1.15,.202,black);
 for(let j=0;j<8;j++){
  cable([[x-1,2.42,-.74],[x-2.8,2.11,-.44],[x-3.1,.37,j*.24],[x-2.91,.068,.76+j*.21],[x-1,.038,1.59+j*.15]],.038);
 }
 flush()
}
crt(14,3.43,-.24,1,0,.31);
crt(41,2.81,.16,.64,3,.41);crt(41.11,4.73,.11,.63,4,.34);crt(43.27,3.03,-.14,.758,5,-.05);
// Blast door and emergency control.
box(28,3.61,-2.51,10,7.44,1.45,slate,1);
for(const s of [-1,1]){
 const x=28+1.23*s;
 box(x,2.57,-1.57,2.43,5.14,.38,0x858886);
 for(let j=0;j<4;j++)box(x,.62+j*1.234,-1.32,2.16,1.17,.15,slate);
 box(28+2.55*s,2.68,-1.2,.55,5.53,.91,black);
 box(28+2.83*s,2.68,-1.1,.33,5.53,.88,0xe3d39e,6);
 box(28+.115*s,2.52,-1.22,.169,5,.25,black);
 box(28+1.14*s,3.88,-1.16,1.77,.48,.12,black);
 for(let j=-3;j<=3;j++)box(28+1.14*s+j*.236,3.88,-1.08,.036,.51,.044,steel);
 for(let j=0;j<4;j++)box(28+2.192*s,.7+j*1.23,-1.093,.61,.22,.33,iron);
}
box(28,5.37,-1.19,6.12,.62,.81,iron);
box(28,5.61,-.69,2.26,.34,.28,black);
box(28,5.61,-.53,1.96,.14,.04,red,3);
alarms.push(glow(28,5.61,-.4,6,3.2,0xff3316,1));
stencil('1',27.18,2.45,-1.185,2.21,1.75,'#dfded6');
stencil('3',28.82,2.45,-1.185,2.21,1.75,'#dfded6');
box(30.58,2.27,-.55,.65,1.06,.53,iron);beacon(30.58,2.52,-.25);
flush();

let quality=1,slow=0,target=0;
let width,height,paused=true,request=0,previous=0,elapsed=0,progress=0,reduce=false,px=0,py=0,tx=0,ty=0;
function resize(){
 width=innerWidth;height=innerHeight;
 const limit=(width<760?1000000:2000000)*quality;
 const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(limit/(width*height)));
 renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false);
 schedule()
}
const mix=T.MathUtils.lerp;
function schedule(){if(!paused&&!request)request=requestAnimationFrame(render)}
function render(now){
 request=0;
 if(paused)return;
 const dt=Math.min(.09,(now-previous)/1000);
 if(!reduce&&dt<.025){schedule();return}
 previous=now;
 if(!reduce){
   elapsed+=dt;
   // Reduce fragment cost only after sustained slow frames.
   slow=dt>.054?slow+1:Math.max(0,slow-1);
   if(slow>=20&&quality>.35&&width*height>460000){quality*=.57;slow=0;resize()}
 }
 const follow=reduce||Math.abs(progress-target)>1.25?1:1-Math.exp(-dt*20);
 progress=mix(progress,target,follow);
 if(Math.abs(target-progress)<.0008)progress=target;
 uniforms.phase.value=progress;
 px=reduce?0:mix(px,tx,.085);py=reduce?0:mix(py,ty,.085);
 uniforms.time.value=elapsed;
 subject.position.set(.03,3.636+Math.sin(elapsed*.836)*.065,0);
 subject.rotation.z=-.064+.026*Math.sin(elapsed*.65);
 for(const a of alarms)a.material.opacity=.72+.18*Math.sin(elapsed*2);
 const i=Math.floor(progress),j=Math.min(i+1,3),t=progress-i;
 const v=T.MathUtils.smoothstep(t,.12,.88);
 const blend=a=>mix(a[i],a[j],v);
 const X=14*(i+v);
 const portraitMode=portrait.matches;
 const viewH=portraitMode?Math.max(14.55,5.75*height/width):Math.max(8.86,11.44*height/width);
 const z=blend([9.6,8.48,9,9.46])-Math.sin(t*PI)*1.25;
 const cx=blend([-2.14,2.4,-1.92,2.6])+.29*px;
 const cy=blend([2.62,3.84,2.34,3.46])+.174*py+Math.sin(t*TAU)*.54;
 camera.position.set(X+cx,cy,z);
 camera.lookAt(X,blend([3.49,3.23,2.94,3.18]),0);
 camera.fov=2*Math.atan(viewH/(2*9.85))*180/PI;
 camera.setViewOffset(width,height,portraitMode?0:width*blend([-.213,.23,-.21,.23]),portraitMode?height*blend([.193,.219,.208,.204]):0,width,height);
 renderer.render(scene,camera);
 if(!reduce)schedule();
}
addEventListener('pointermove',ev=>{
 if(ev.pointerType==='mouse'){tx=ev.clientX/width*2-1;ty=ev.clientY/height*2-1}
},{passive:true});
env.appendChild(canvas);
return {resize,seek(p,part,low,wheelActive){
 target=p;
 // Wheel motion is already eased on the page. Avoid a second lag in 3D.
 if(!previous||reduce||low||wheelActive)progress=p;
 reduce=low;mainScreen.material.map=screens[part];schedule()
},pause(flag){
 paused=flag;canvas.hidden=flag;
 if(!flag)schedule()
}};
};
