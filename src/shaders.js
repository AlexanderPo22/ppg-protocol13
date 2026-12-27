// Values are art-directed display colours, composed directly in sRGB.
export const vertex=`
attribute vec3 ink;
attribute float kind;
varying vec3 P,N,C;
varying float K;
varying vec2 V;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 P=w.xyz;N=mat3(modelMatrix)*normal;C=ink;K=kind;V=uv;
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const surface=`
uniform sampler2D dirt;
uniform float time;
uniform float phase;
varying vec3 P,N,C;
varying float K;
varying vec2 V;
float sq(float x){return x*x;}
float sat(float v){return clamp(v,0.,1.);}
vec3 green=vec3(.67,1.,.59);
vec3 red=vec3(1.,.13,.052);
void main(){
 vec3 n=normalize(N),e=normalize(cameraPosition-P);
 vec3 a=abs(n);
 vec2 uv=a.y>.65?P.xz:(a.x>.69?P.zy:P.xy);
 vec3 grain=texture2D(dirt,uv*.42).rgb;
 float grime=texture2D(dirt,uv*vec2(.31,.057)).r;
 float rough=(grain.r-.5)*.51+(grain.g-.5)*.23+(grime-.5)*.38;
 float dist=length(cameraPosition-P);
 float side=dot(n,normalize(vec3(.44,.8,.42)));
 float edge=pow(1.-sat(dot(n,e)),3.);
 vec3 ref=reflect(-e,n);
 float h=P.y;
 float rad=length(P.xz);
 float tank=exp(-.43*max(0.,rad-1.6));
 float lit=sat(dot(n,normalize(vec3(-P.x,3.8-h,-P.z))));
 float pulse=(.95+.05*sin(time*1.6))*(1.-.6*smoothstep(.04,.51,phase));
 float emergency=(.8+.2*sin(time*2.))*(1.+.67*exp(-sq(3.*(phase-2.))));
 vec3 cold=vec3(.78,.89,.92);
 vec3 light=cold*(.084+max(0.,side)*.18+.055*n.y);
 light+=green*tank*(.19+lit*.92)*pulse;
 float bay=floor((P.x+7.)/14.);
 float x=P.x-14.*bay;
 float wallLight=exp(-.45*abs(x+3.3)-.14*sq(5.5-h))*(1.-smoothstep(-4.8,-2.,P.z));
 light+=vec3(.73,.88,.79)*wallLight*1.45;
 float danger=length(vec3(P.x-28.,h-5.73,P.z+1.6));
 float alarm=length(vec3(x-3.68,h-4.2,P.z+3.1));
 light+=red*(2.45*exp(-1.11*danger)+1.85*exp(-1.9*alarm))*emergency;
 float bench=exp(-.46*length(vec3(abs(P.x-28.)-14.,h-3.,P.z)));
 light+=vec3(.53,.86,.75)*bench*(.35+.46*sat(n.z)+.68*sat(n.y));
 light+=cold*exp(-.42*length(vec3(P.x-28.,h-4.,P.z+1.6)))*.56;
 vec3 tint=C*max(.1,1.+rough);
 vec3 col=tint*light;
 if(K<.5){
 // Roll-formed metal. Break up long reflection bands with pitting.
 float strip=pow(max(0.,.5+.5*sin(ref.x*14.+ref.z*3.+rough*.4)),9.);
 float spec=(.05+.6*strip)*(.24+.76*abs(n.y-.8));
 col+=(.46+tint)*light*(spec*.58+edge*.38+pow(sat(ref.y),10.)*.53)*(.65+.55*grain.g);
 col+=green*tank*(.25+.75*strip)*.54*(exp(-abs(h-1.07)*9.)+exp(-abs(h-5.97)*9.));
 }else if(K<1.5){
 // Board-formed concrete with recesses, drips and casting seams.
 vec2 tile=fract((uv+vec2(.0,.2))/vec2(2.42,1.56));
 vec2 d=min(tile,1.-tile);
 float seam=min(d.x*1.6,d.y);
 col*=.56+.44*smoothstep(.001,.013,seam);
 col*=.7+.3*smoothstep(.02,.035,length((d-vec2(.057,.085))*vec2(1.6,1.)));
 col*=.58+.42*sat(h);
 }else if(K<2.5){
 // Wet floor. Distorted light reflected below each station.
 vec2 tiles=fract(uv/1.26);
 float line=min(min(tiles.x,1.-tiles.x),min(tiles.y,1.-tiles.y));
 float streak=texture2D(dirt,uv*vec2(.17,1.9)).r;
 float r=x+P.z*(cameraPosition.x-14.*bay)/max(cameraPosition.z,1.)*.37+(streak-.5)*.94;
 col*=.35+.65*smoothstep(.001,.018,line);
 float base=bay==0.?1.85:2.1;
 vec3 lamp=bay==0.?green:(bay==2.?red:vec3(.41,.82,.67));
 float f=exp(-sq(r*.64))*smoothstep(.75,2.4,P.z);
 col+=lamp*(.19+.44*streak+rough)*f*(.39+.34*edge)*exp(-.21*abs(P.z-2.));
 col+=vec3(.24,.32,.3)*pow(streak,2.)*sat(P.z*.6);
 col*=.33+.67*smoothstep(base-.2,base+.5,length(vec2(x,P.z)));
 }else if(K<3.5){
 col=C*(.95+.05*sin(time*2.7));
 }else if(K<4.5){
 // Suspended test dummy, mostly backlit.
 float top=sat(dot(n,normalize(vec3(.48,.83,.33))));
 float rim=sat(dot(n,normalize(vec3(-.84,.12,-.78))));
 col=tint*(vec3(.16,.19,.175)+green*(top*1.12+rim*.59+edge*.23));
 col+=green*.018;
 col*=1.-.38*smoothstep(5.52,5.94,h);
 }else if(K<5.5){
 col*=.55;
 }else{
 float hazard=step(.51,fract((P.x+P.z*.53-h*.85)*2.9));
 col=mix(col*.125,col,hazard);
 }
 float fog=1.-exp(-.049*max(0.,dist-8.));
 vec3 dust=vec3(.072,.102,.095)+vec3(.15,.23,.14)*tank;
 col=mix(col,dust,fog);
 gl_FragColor=vec4(col,1.);
}`;
export const glass=`
uniform float time;
uniform sampler2D dirt;
varying vec3 P,N;
void main(){
 vec3 e=normalize(cameraPosition-P);
 vec3 n=normalize(N);
 float f=max(0.,dot(e,n)), rim=1.-f;
 float x=cross(e,n).y;
 float h=(P.y-1.)/5.;
 float a=atan(P.x,P.z);
 vec3 stains=texture2D(dirt,vec2(a*.83,P.y*.25)).rgb;
 float beam=pow(.5+.5*sin(a*22.+sin(a*15.)),7.);
 float ends=pow(abs(h-.5)*2.,4.);
 float glow=.052+rim*.5+ends*.23+beam*.075*h+(stains.r-.5)*.16;
 vec3 col=vec3(.39,.76,.32)*glow;
 col+=vec3(.24,.36,.26)*(pow(rim,2.)+ends*.36);
 float strip=.59*exp(-abs(x-.71)*48.)+.62*exp(-abs(x+.79)*67.)+.17*exp(-abs(x+.73)*21.);
 strip+=.7*exp(-abs(x+.92)*110.)+.54*exp(-abs(x-.92)*140.);
 strip+=.13*step(.80,x)*step(x,.87);
 col+=vec3(.68,.92,.72)*strip*(.5+stains.r);
 col+=vec3(.43,.64,.29)*exp(-abs(h-.965)*110.);
 gl_FragColor=vec4(col,1.);
}`;
export const fluid=`
varying vec3 P;
uniform float time;
uniform sampler2D dirt;
void main(){
 float h=clamp((P.y-1.)/5.,0.,1.);
 float a=atan(P.x,P.z);
 float grain=texture2D(dirt,vec2(a*2.,P.y*.18-time*.016)).r;
 float light=pow(abs(h-.42)*1.7,2.)+.5*pow(.5+.5*cos(a*13.+time*.15),4.)*h;
 vec3 col=vec3(.118,.25,.136)+vec3(.4,.65,.36)*(light*.73+.47*grain);
 gl_FragColor=vec4(col,1.);
}`;
