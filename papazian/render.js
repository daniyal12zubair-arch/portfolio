/* The watch, drawn live. Every piece has a number; its place and turn sit in a small texture, so all of it moves for the price of one drawing.
   The light is a real studio: soft panels standing round the watch, and every metal reflects them where they truly are. */
import * as T from './three.module.js';
import INFO from './watch.js';
export {T,INFO};export let TOOL=[];
export const PIECES=INFO.pieces,NP=PIECES.length,NL=10;
/* colour, metal, roughness, finish (0 plain, 1 straight brush x, 2 straight brush y, 3 circles, 4 blast), stretch */
const M={cer_b:[[.075,.074,.078],1,.19,1,.5],cer_bx:[[.060,.060,.064],1,.22,2,.5],cer_p:[[.20,.20,.21],1,.05,0,0],rho_b:[[.115,.12,.13],1,.26,1,.6],rho_p:[[.72,.73,.75],1,.06,0,0],coal_b:[[.0025,.0025,.003],0,.3,0,0,.02],coal_p:[[.12,.12,.125],1,.08,0,0],
steel_b:[[.56,.565,.58],1,.17,3,.4],steel_p:[[.62,.625,.64],1,.06,0,0],gold_b:[[.85,.54,.19],1,.23,3,.5],gold_p:[[.92,.62,.26],1,.08,0,0],rose_b:[[.80,.37,.225],1,.23,1,.5],rose_p:[[.88,.43,.27],1,.07,0,0],blue_b:[[.012,.045,.42],1,.12,0,0],blue_p:[[.03,.10,.62],1,.07,0,0],spring:[[.42,.43,.45],1,.2,0,0],hair:[[.012,.045,.40],1,.18,0,0],
pvd:[[.055,.056,.06],1,.2,0,0],dark:[[.004,.004,.005],0,.45,0,0,.04],rubber:[[.01,.01,.01],0,.6,0,0,.04],lume:[[.80,.83,.74],0,.42,4,0,.04],print:[[.72,.73,.74],0,.5,0,0,.04],printr:[[.80,.46,.32],0,.4,0,0,.04],cut:[[.2,.08,.05],1,.45,0,0],ruby:[[.62,.012,.05],0,.03,0,0,.075],gem:[[.6,.01,.045],0,.05,0,0,.075],cup:[[.8,.05,.1],0,.4,0,0,.04],glass:[[0,0,0],0,.02,0,0,.04]};
/* the instruments' own materials. finish 5 is wood grain */
const TM={steel_p:[[.62,.625,.64],1,.1,0,0],steel_b:[[.5,.505,.52],1,.26,1,.4],brass:[[.70,.47,.19],1,.21,0,0],gold_p:[[.92,.62,.26],1,.1,0,0],blue_p:[[.03,.1,.62],1,.1,0,0],ruby:[[.62,.012,.05],0,.05,0,0,.06],bak:[[.011,.010,.010],0,.2,0,0,.045],wood_d:[[.115,.042,.017],0,.3,5,0,.04],wood_l:[[.46,.27,.12],0,.45,5,0,.035],rubr:[[.21,.013,.010],0,.45,4,0,.04],enam:[[.007,.085,.045],0,.1,0,0,.05],ivory:[[.70,.63,.48],0,.35,0,0,.04],lamp:[[1,.75,.45],0,.5,0,0,.04],iron:[[.05,.05,.055],1,.4,4,0],hairs:[[.12,.08,.05],0,.7,0,0,.03],glass:[[0,0,0],0,.02,0,0,.04]};
Object.assign(TM,{ruby:[[.34,.006,.018],0,.05,0,0,.06],wood_d:[[.016,.009,.006],0,.10,5,0,.05],wood_l:[[.060,.026,.012],0,.22,5,0,.045],rubr:[[.010,.010,.011],0,.34,0,0,.045],brass:[[.86,.50,.25],1,.15,0,0],gold_p:[[.93,.55,.30],1,.07,0,0],steel_p:[[.70,.70,.72],1,.055,0,0],steel_b:[[.42,.42,.44],1,.2,1,.45],iron:[[.03,.03,.033],1,.25,0,0],bak:[[.007,.007,.008],0,.09,0,0,.05],ivory:[[.55,.50,.42],0,.25,0,0,.045]});
const VS=`precision highp float;precision highp int;
in vec4 position;in vec4 nor;in vec2 loc;in vec2 ao;uniform float S;uniform highp sampler2D pose;uniform mat4 projectionMatrix,viewMatrix;out vec3 vW,vN,vC;out vec2 vL;out vec2 vA;out vec3 vP;flat out int vI;flat out vec4 vQ;flat out vec4 vX;flat out float vR;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int i=int(position.w);vec4 a=texelFetch(pose,ivec2(i,0),0),q=texelFetch(pose,ivec2(i,1),0),c=texelFetch(pose,ivec2(i,2),0);vX=texelFetch(pose,ivec2(i,3),0);
vec3 p=position.xyz*S;vP=p;vW=rot(q,(p-c.xyz)*vX.w)+a.xyz;vN=rot(q,normalize(nor.xyz));vL=loc*S;vA=vec2(mix(ao.x,ao.y,a.w),a.w);vI=i;vQ=q;vC=c.xyz;vR=c.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const LIGHTS=`uniform vec4 lp[${NL}],lu[${NL}],lv[${NL}];uniform vec3 lc[${NL}];uniform vec3 room,floorc;uniform sampler2D env;uniform vec4 ectr;uniform highp sampler2D shad;uniform mat4 sm;uniform float shs,bsc;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float soft(float x,float h,float s){return clamp((x+h)/s+.5,0.,1.)-clamp((x-h)/s+.5,0.,1.);}
/* how much of the big light reaches a point: a wider, softer edge the further away the thing in the way is */
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lit(vec3 p,float bias){vec4 q=sm*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 1.;float a=ign(gl_FragCoord.xy)*6.283,z=0.,n=0.;s.z-=bias*bsc;
for(int i=0;i<4;i++){float r=sqrt((float(i)+.5)/4.),t=a+float(i)*2.4;float d=texture(shad,s.xy+vec2(cos(t),sin(t))*r*.030).r;if(d<s.z){z+=d;n+=1.;}}
if(n<.5)return 1.;float w=clamp((s.z-z/n)*shs,.0016,.045),o=0.;for(int i=0;i<6;i++){float r=sqrt((float(i)+.5)/6.),t=a+float(i)*2.4;o+=step(s.z,texture(shad,s.xy+vec2(cos(t),sin(t))*r*w).r);}return o/6.;}
vec2 oct(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);return d.z>=0.?d.xy:(1.-abs(d.yx))*vec2(d.x>=0.?1.:-1.,d.y>=0.?1.:-1.);}
vec3 slot(vec2 o,int i){vec2 b=i==0?vec2(0.):vec2(384.+128.*float((i-1)/3),128.*float((i-1)-3*((i-1)/3)));float z=i==0?384.:128.;return texture(env,(b+1.5+(o*.5+.5)*(z-3.))/vec2(640.,384.)).rgb;}
/* what a ray sees from here: the studio, a little shifted by where on the watch we stand */
vec3 see(vec3 p,vec3 d,float r){vec2 o=oct(normalize(d*ectr.w+p-ectr.xyz));float l=min(4.999,5.*pow(clamp(r,0.,1.),.625));int i=int(l);return mix(slot(o,i),slot(o,i+1),l-float(i));}
vec3 wash(vec3 p,vec3 n,float sh){vec3 c=slot(oct(n),6);vec3 l=lp[0].xyz-p;float d=dot(l,l);l/=sqrt(d);float f=max(0.,dot(n,l)*.85+.15)*max(0.,dot(l,-cross(lu[0].xyz,lv[0].xyz)));return c+lc[0]*(lp[0].w*lu[0].w*lv[0].w*4.*f/(3.14*d+3.)*sh);}`;
const ENV=`precision highp float;in vec2 uv;uniform vec4 lp[${NL}],lu[${NL}],lv[${NL}];uniform vec3 lc[${NL}];uniform vec3 room,floorc;uniform vec4 ectr;out vec4 O;
float soft(float x,float h,float s){return clamp((x+h)/s+.5,0.,1.)-clamp((x-h)/s+.5,0.,1.);}
/* what a ray sees: the panels, blurred by how rough the metal is, and the room behind them */
vec3 see(vec3 p,vec3 d,float r){vec3 c=mix(floorc,room,smoothstep(-.7,.7,d.y+.2*d.z));
for(int i=0;i<${NL};i++){if(lp[i].w<=0.)continue;vec3 u=lu[i].xyz,v=lv[i].xyz,n=cross(u,v);float k=dot(d,n);if(k>-.02)continue;float t=dot(lp[i].xyz-p,n)/k;if(t<0.)continue;vec3 h=p+d*t-lp[i].xyz;float s=t*r*(1.5+.8*r)/max(.35,-k);
float a=soft(dot(h,u),lu[i].w*.86,s+lu[i].w*.44),b=soft(dot(h,v),lv[i].w*.86,s+lv[i].w*.44);vec2 q=vec2(dot(h,u)/lu[i].w,dot(h,v)/lv[i].w);c+=lc[i]*(a*b*lp[i].w*(1.18-.62*min(1.,dot(q,q))));}return c;}
/* light arriving on a matt surface */
vec3 wash(vec3 p,vec3 n,float sh){vec3 c=room*.8;for(int i=1;i<${NL};i++){if(lp[i].w<=0.)continue;vec3 l=lp[i].xyz-p;float d=dot(l,l);l/=sqrt(d);float f=max(0.,dot(n,l)*.8+.2)*max(0.,dot(l,-cross(lu[i].xyz,lv[i].xyz)));c+=lc[i]*(lp[i].w*lu[i].w*lv[i].w*4.*f/(3.14*d+3.)*(i==0||i==9?sh:1.));}return c;}
void main(){vec2 f=uv*vec2(640.,384.);int i=0;vec2 b=vec2(0.);float z=384.;if(f.x>=384.){vec2 q=floor((f-vec2(384.,0.))/128.);i=1+int(q.x)*3+int(q.y);b=vec2(384.,0.)+q*128.;z=128.;}
vec2 e=((f-b-1.5)/(z-3.))*2.-1.;if(abs(e.x)>1.){e.x=sign(e.x)*(2.-abs(e.x));e.y=-e.y;}if(abs(e.y)>1.){e.y=sign(e.y)*(2.-abs(e.y));e.x=-e.x;}
vec3 d=vec3(e,1.-abs(e.x)-abs(e.y));if(d.z<0.)d.xy=(1.-abs(d.yx))*vec2(d.x>=0.?1.:-1.,d.y>=0.?1.:-1.);d=normalize(d);
O=vec4(min(i==6?wash(ectr.xyz,d,1.):see(ectr.xyz,d,pow(float(i)/5.,1.6)),vec3(60.)),1.);}`;
const FS=(o)=>`precision highp float;precision highp int;precision highp sampler2D;
in vec3 vW,vN,vP,vC;in vec2 vL,vA;flat in int vI;flat in float vR;flat in vec4 vQ,vX;uniform vec3 cameraPosition;uniform float dim,ff;uniform vec3 base;uniform float metal,rough,f0,night,aniso;uniform sampler2D noise;out vec4 O;
${LIGHTS}
void main(){vec3 N=normalize(vN);vec3 V=normalize(cameraPosition-vW);if((gl_FrontFacing?1.:-1.)*ff<0.)N=-N;vec3 col=base;float r=rough,A=vA.x;
/* every link of the bracelet is slightly domed, so each one carries its own line of light */if(vR>.5){vec3 lx=rot(vQ,vec3(1.,0.,0.)),tn=cross(N,lx);if(abs(dot(N,lx))<.5){tn=normalize(tn);N=normalize(N+tn*dot(rot(vQ,vP-vC),tn)*2.6);}}float sh=lit(vW+N*.02,.0016);
/* handled metal: faint smears, a little dust, hairline marks */
vec2 mu=vP.xy+vP.zx*.7;float sm1=texture(noise,mu*.017).r*.55+texture(noise,mu*.041+.3).g*.45;r=clamp(r+(sm1-.5)*.15,.03,1.);
{float h1=texture(noise,vec2(dot(mu,vec2(.92,.39))*5.,dot(mu,vec2(-.39,.92))*.10)).b,h2=texture(noise,vec2(dot(mu,vec2(-.5,.87))*6.,dot(mu,vec2(.87,.5))*.13)).r;N=normalize(N+rot(vQ,vec3(h1-.5,h2-.5,0.))*.010*(1.-smoothstep(.2,.4,r)));}
${o.wood?`{vec3 g3=vX.z>.5?vP.yxz:vP.xyz;vec2 gu=vec2(g3.x*.022,(g3.y+g3.z*.83)*.36);float w1=texture(noise,gu+texture(noise,gu*.21).rg*.05).r*.55+texture(noise,gu*vec2(1.7,3.1)+.4).g*.45,w2=texture(noise,vec2(g3.x*.12,(g3.y+g3.z*.83)*2.6)).b;col*=mix(.42,1.55,smoothstep(.3,.7,w1))*mix(.72,1.2,w2);r=clamp(r+(w2-.5)*.14,.05,1.);}`:''}
${o.fin?`vec2 L=vL;vec3 along;float g;
${o.fin==1?`g=texture(noise,vec2(L.x*.35,L.y*9.)).r+texture(noise,vec2(L.x*.9,L.y*27.)).g*.6-.8;along=vec3(1,0,0);`:o.fin==2?`g=texture(noise,vec2(L.x*9.,L.y*.35)).r+texture(noise,vec2(L.x*27.,L.y*.9)).g*.6-.8;along=vec3(0,1,0);`:o.fin==3?`float R=length(L);g=texture(noise,vec2(R*14.,.3)).r+texture(noise,vec2(R*39.,.7)).g*.6-.8;along=vec3(-L.y,L.x,0.)/max(R,1e-4);`:`g=texture(noise,L*9.).r-.5;along=vec3(1,0,0);`}
along=rot(vQ,along);vec3 across=normalize(cross(N,along)+1e-5);r=clamp(r+g*.10,.03,1.);float tilt=g*${o.fin==4?'.02':'.05'};`:''}
float nv=clamp(dot(N,V),0.,1.);vec3 F0=metal>.5?col:vec3(f0);vec3 F=F0+(max(vec3(1.-r),F0)-F0)*pow(1.-nv,5.);vec3 sp=vec3(0.);
${o.aniso?`for(int k=0;k<${o.n};k++){float x=(float(k)+.5)/${o.n}.*2.-1.;vec3 n=normalize(N+across*(x*aniso*.42+tilt));sp+=see(vW,reflect(-V,n),r*.75);}sp/=${o.n}.;`:`sp=see(vW,reflect(-V,${o.fin?'normalize(N+across*tilt)':'N'}),r);`}
/* deep inside, a ray meets the next piece of metal instead of the lights */
float so=clamp(pow(A,1.5)*1.18,0.,1.);so=mix(so,1.,.25*(1.-nv)*A);sp*=mix(.42,1.,sh);vec3 ws=wash(vW,N,sh);vec3 c=F*(sp*so+ws*(1.-so)*vec3(.20,.17,.15)*(.35+A));
if(metal<.5)c+=col*ws*A*A;
${o.jewel?`{vec3 t=refract(-V,N,.57);float d=pow(clamp(dot(-t,normalize(rot(vQ,vec3(0,0,1)))),0.,1.),2.);c+=col*(see(vW,reflect(t,rot(vQ,vec3(0,0,1))),.3)*.55*d+.10*ws)*(.4+.6*A);}`:''}
${o.lume?`c*=1.-night*.6;c+=vec3(.10,.85,.62)*night*1.5;`:''}
c+=vec3(.05,.55,.40)*night*.035*(1.-A)*F0;
c*=1.+vX.y*1.6;c+=max(0.,vX.y)*F0*vec3(1.,.55,.3)*(.25+pow(1.-nv,2.)*2.2);
${o.bulb?`c+=vec3(9.,5.6,2.6);`:''}c*=dim;
${o.glass?`float f=.04+.96*pow(1.-nv,5.);vec3 g=see(vW,reflect(-V,N),.10)*f*.30*vX.z;if(!(g.r+g.g+g.b<1e6))g=vec3(0.);O=vec4(sqrt(g/(1.+max(g.r,max(g.g,g.b))))*.42,0.);return;`:''}
if(!(c.r+c.g+c.b<1e6))c=vec3(0.);c=clamp(c,0.,50.);c=sqrt(c/(1.+max(c.r,max(c.g,c.b))));O=vec4(c+(ign(gl_FragCoord.xy+7.)-.5)/255.,1.);
}`;
/* the desk: old walnut, and a leather mat with a stitched edge. A real surface, lit and shadowed by the same lamp as the watch */
const DVS=`precision highp float;in vec3 position;uniform mat4 dm;uniform mat4 projectionMatrix,viewMatrix;out vec3 vW;out vec2 vD;void main(){vW=(dm*vec4(position,1.)).xyz;vD=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const DFS=`precision highp float;precision highp int;precision highp sampler2D;in vec3 vW;in vec2 vD;uniform mat4 dm;uniform vec3 cameraPosition;uniform float dim;uniform vec4 mat,matB;uniform vec3 pool;uniform vec4 win;uniform vec3 wo;uniform vec2 res;uniform sampler2D noise,wood,hide,mir;out vec4 O;
${LIGHTS}
float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 mr(vec2 u){vec3 c=texture(mir,u).rgb;c*=c;return c/(1.-min(max(c.r,max(c.g,c.b)),.982));}
void main(){vec3 V=normalize(cameraPosition-vW);float d=bx(vD-mat.xy,mat.zw,.7),d2=bx(vD-matB.xy,matB.zw,.7);vec4 mm=mat;if(d2<d){d=d2;mm=matB;}float aa=length(fwidth(vD))*.55+1e-4,on=1.-smoothstep(-aa,aa,d);vec2 su=gl_FragCoord.xy/res;
float n1=texture(noise,vD*.011).r*.6+texture(noise,vD*.027+.3).g*.4;
/* black lacquer over old wood */vec3 w=texture(wood,vD/26.).rgb;w=pow(w,vec3(1.25))*.42;vec3 col=w;vec3 N=vec3(0.,0.,1.);float r=.055+.05*n1,f0=.055,gl=.85;vec2 wob=vec2(0.);
if(on>0.){vec2 u=vD/4.4;float t=1.2/1024.;float a=texture(hide,u).r,b=texture(hide,u+vec2(t,0.)).r,g=texture(hide,u+vec2(0.,t)).r;vec3 L=vec3(.030,.027,.026)*mix(.9,1.1,n1)*mix(.6,1.15,a);vec3 M=normalize(vec3((a-b)*.75,(a-g)*.75,1.));
 vec2 q=vD-mm.xy,aq=abs(q)-mm.zw+.62;float run=aq.x>aq.y?q.y:q.x,acr=max(aq.x,aq.y),st=smoothstep(.34,.26,abs(fract(run/.5)-.5))*smoothstep(.07,.04,abs(acr));if(min(aq.x,aq.y)>-.4)st=0.;L*=1.-.5*smoothstep(.10,.0,abs(acr));L=mix(L,vec3(.62,.34,.19),st);
 float ed=smoothstep(-.17,-.13,d);L=mix(L,vec3(.80,.45,.25),ed);col=mix(col,L,on);N=normalize(mix(N,M,on*(1.-ed)));r=mix(r,mix(.40,.16,ed),on);f0=mix(f0,mix(.04,.5,ed),on);gl=mix(gl,.10,on*(1.-ed));wob=N.xy*.01;}
else col*=1.-.6*exp(-d*3.);
vec3 W=normalize(mat3(dm)*N);float sh=lit(vW+mat3(dm)[2]*.02,.0012),nv=clamp(dot(W,V),0.,1.),F=f0+(1.-f0)*pow(1.-nv,5.);F=min(F,.62);vec3 k=wash(vW,W,sh)*mix(.25,1.,sh);
vec3 refl=see(vW,reflect(-V,W),r)*mix(.5,1.,sh);vec3 m=(mr(su+wob+vec2(.0010,.0006))+mr(su+wob-vec2(.0010,.0006)))*.5;
vec3 wl=vec3(0.);if(win.r+win.g+win.b>.01){/* the window: six panes of light lying across the table */vec2 g=vD-wo.xy;g=vec2(g.x+g.y*wo.z,g.y*1.0);vec2 pn=vec2(13.,11.),q=abs(fract(g/pn)-.5)*pn;vec2 e=smoothstep(vec2(0.),vec2(1.3),pn*.5-.55-q);float im=e.x*e.y*step(0.,g.x+13.)*step(g.x,26.)*step(-11.,g.y)*step(g.y,33.);wl=win.rgb*im*sh*(.35+.65*clamp(W.y,0.,1.)+.3);}
float fall=length((vD-pool.xy)/pool.z),sp=mix(1.,.02,smoothstep(.2,1.3,fall));vec3 o=(col*k+refl*F*.40)*sp+wl*(col*.8+.006)+m*(F*gl*1.6+.02*gl);o*=dim*(1.-smoothstep(1.,1.9,fall));if(!(o.r+o.g+o.b<1e6))o=vec3(0.);o=sqrt(o/(1.+max(o.r,max(o.g,o.b))));O=vec4(o+(ign(gl_FragCoord.xy+7.)-.5)/255.,1.);}`;
/* the last step, like developing a photograph: soft contact shadows, glow round the brightest points, film colour, a breath of grain.
   Where there is no watch, only its shadow is left for the wall behind. */
const QV='in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const AO=`precision highp float;precision highp int;in vec2 uv;uniform mat4 cw;uniform vec3 cameraPosition;uniform vec4 wall;uniform float wsh;
${LIGHTS}
uniform highp sampler2D dep;uniform mat4 pi,pj;uniform vec2 px;uniform float rad;out vec4 O;
vec3 at(vec2 u){float z=texture(dep,u).r;vec4 p=pi*vec4(u*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}
void main(){float z=texture(dep,uv).r,sh=0.;if(z>=1.){O=vec4(1.,sh,0.,1.);return;}vec3 p=at(uv),a=at(uv+vec2(px.x,0.))-p,b=p-at(uv-vec2(px.x,0.)),c=at(uv+vec2(0.,px.y))-p,d=p-at(uv-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float t=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,s=rad*pj[1][1]*.5/max(.1,-p.z),o=0.;for(int i=0;i<9;i++){float k=(float(i)+.5)/9.,g=t+float(i)*2.4;vec2 e=vec2(cos(g)*px.x/px.y,sin(g))*s*sqrt(k);vec3 v=at(uv+e)-p;float l=length(v);o+=max(0.,dot(v,n)/max(l,1e-4)-.12)*max(0.,1.-l/(rad*1.6));}
O=vec4(clamp(1.-o/9.*2.1,0.,1.),sh,0.,1.);}`;
const GLOW=`precision highp float;in vec2 uv;uniform sampler2D img;uniform vec2 px;uniform float cut;uniform sampler2D dep;uniform mat4 pi;uniform vec3 dof;out vec4 O;void main(){vec3 c=vec3(0.);float w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){vec2 e=vec2(x,y);float g=exp(-dot(e,e)*.32);if(cut<0.){float zz=texture(dep,uv+e*px).r*2.-1.;g*=.004+clamp((-(pi[2][2]*zz+pi[3][2])/(pi[2][3]*zz+pi[3][3])-dof.y)/dof.z,0.,1.);}vec3 t=texture(img,uv+e*px).rgb;if(!(t.r+t.g+t.b<1e6))t=vec3(0.);if(cut!=0.)t*=t;if(cut!=0.){float mxx=min(max(t.r,max(t.g,t.b)),.982);t/=1.-mxx;}if(cut>0.)t=t*max(0.,max(t.r,max(t.g,t.b))-cut)/max(1.,max(t.r,max(t.g,t.b)));c+=t*g;w+=g;}O=vec4(min(c/w,vec3(20.)),1.);}`;
const END=`precision highp float;precision highp int;in vec2 uv;uniform sampler2D img,aot,g1,g2,dep,c1,c2;uniform vec2 apx,ipx;uniform mat4 pi;uniform float t,glow,veil,tall,crisp,flip;uniform vec3 halo;uniform float asp;uniform vec3 dof;out vec4 O;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float blur(vec2 u){float zz=texture(dep,u).r*2.-1.;return clamp((-(pi[2][2]*zz+pi[3][2])/(pi[2][3]*zz+pi[3][3])-dof.y)/dof.z,0.,1.);}
#include <tonemapping_pars_fragment>
FILM
void main(){vec4 im=texture(img,uv);vec3 c=im.rgb;
/* drawn a little smaller than the screen, then sharpened along its edges */
vec3 a1=texture(img,uv+vec2(ipx.x,0.)).rgb,a2=texture(img,uv-vec2(ipx.x,0.)).rgb,a3=texture(img,uv+vec2(0.,ipx.y)).rgb,a4=texture(img,uv-vec2(0.,ipx.y)).rgb;vec3 lo=min(c,min(min(a1,a2),min(a3,a4))),hi=max(c,max(max(a1,a2),max(a3,a4)));c=clamp(c+(c*4.-a1-a2-a3-a4)*crisp,lo,hi);
c*=c;c/=1.-min(max(c.r,max(c.g,c.b)),.982);
if(dof.x>0.){vec2 h=ipx*.5;float coc=(blur(uv+h)+blur(uv-h)+blur(uv+vec2(h.x,-h.y))+blur(uv+vec2(-h.x,h.y)))*.25*dof.x;if(coc>0.){vec3 s1=texture(c1,uv).rgb;c=coc<.45?mix(c,s1,coc/.45):mix(s1,texture(c2,uv).rgb,(coc-.45)/.55);}}
float a=(texture(aot,uv+apx*vec2(.5,1.)).r+texture(aot,uv+apx*vec2(-1.,.5)).r+texture(aot,uv+apx*vec2(-.5,-1.)).r+texture(aot,uv+apx*vec2(1.,-.5)).r)*.25;c*=mix(1.,a,.9);
c+=(texture(g1,uv).rgb*.6+texture(g2,uv).rgb*.4)*glow;
vec3 f=film(c);f=mix(f*12.92,1.055*pow(max(f,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,f));
/* a breath of light in the emptiness behind, so black metal keeps its outline */{vec2 q=(uv-halo.xy)*vec2(asp,1.);if(asp<1.)q=(uv-halo.xy)*vec2(1.,1./asp)*.9;float h=exp(-dot(q,q)*3.6);f+=(1.-im.a)*halo.z*h*vec3(.112,.104,.098);}
f+=(hash(uv*917.+fract(t)*vec2(3.1,7.7))-.5)*.02;
f*=1.-.5*smoothstep(.84,1.,uv.y);float x=tall>.5?uv.y:mix(uv.x,1.-uv.x,flip),v=tall>.5?mix(mix(1.,.95,clamp(x/.26,0.,1.)),0.,smoothstep(.26,.47,x)):mix(mix(.97,.92,clamp(x/.27,0.,1.)),0.,smoothstep(.26,.55,x));f=mix(f,vec3(.03,.027,.027),v*veil);
if(!(f.r+f.g+f.b<1e6))f=vec3(0.);O=vec4(max(f,vec3(.02)),1.);}`.replace('FILM',()=>`vec3 film(vec3 c){c=AgXToneMapping(c);c=clamp(c,0.,1.);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.22);c=pow(max(c,0.),vec3(1.32))*1.12;return c;}`);
/* put the triangles of one material in order of their piece, big pieces first, and remember where each begins */
function sorted(ix,pos,st,ct,rank){const n=ct/3,ids=new Int32Array(n),by=new Map();for(let k=0;k<n;k++){const id=pos[ix[st+k*3]*4+3];(by.get(id)||by.set(id,[]).get(id)).push(k)}const ks=[...by.keys()].sort((a,b)=>rank(b)-rank(a)),old=ix.slice(st,st+ct),out=[];let o=st;for(const id of ks){out.push([id,o,by.get(id).length*3]);for(const k of by.get(id)){ix[o++]=old[k*3];ix[o++]=old[k*3+1];ix[o++]=old[k*3+2]}}return out}
export class Watch{
 constructor(canvas,{dpr=2,phone=false}={}){this.phone=phone;const r=this.r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,depth:false,powerPreference:'high-performance'});r.setClearColor(0,0);r.toneMapping=T.AgXToneMapping;r.toneMappingExposure=1;this.maxDpr=dpr;this.dpr=Math.min(devicePixelRatio||1,dpr);
  this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(20,1,.05,200);this.cam.matrixAutoUpdate=true;
  this.P=new Float32Array(NP*4*4);this.tex=new T.DataTexture(this.P,NP,4,T.RGBAFormat,T.FloatType);this.tex.needsUpdate=true;
  PIECES.forEach((p,i)=>{this.P.set([...p.c,0],i*4);this.P.set([0,0,0,1],(NP+i)*4);this.P.set([...p.c,0],(2*NP+i)*4);this.P.set([0,0,1,1],(3*NP+i)*4)});
  const L=n=>Array.from({length:NL},()=>new n());this.L={lp:L(T.Vector4),lu:L(T.Vector4),lv:L(T.Vector4),lc:L(T.Vector3)};
  const n=256,d=new Uint8Array(n*n*4);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s&255}const nz=this.noise=new T.DataTexture(d,n,n);nz.wrapS=nz.wrapT=T.RepeatWrapping;nz.generateMipmaps=true;nz.minFilter=T.LinearMipmapLinearFilter;nz.magFilter=T.LinearFilter;nz.anisotropy=4;nz.needsUpdate=true;
  this.U={S:{value:INFO.scale},pose:{value:this.tex},noise:{value:nz},shad:{value:null},sm:{value:new T.Matrix4()},shs:{value:.9},bsc:{value:1},room:{value:new T.Vector3(.02,.021,.024)},floorc:{value:new T.Vector3(.02,.021,.024)},night:{value:0},dim:{value:1},ff:{value:1},env:{value:null},ectr:{value:new T.Vector4(0,0,0,11)},toneMappingExposure:{value:1},...Object.fromEntries(Object.entries(this.L).map(([k,v])=>[k,{value:v}]))}}
 async load(){const t=atob((await import('./parts.js')).default),z=new Uint8Array(t.length);for(let i=0;i<z.length;i++)z[i]=t.charCodeAt(i);const b=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const v=INFO.v,o1=v*8,o2=o1+INFO.i*4,o3=o2+v*4,o4=o3+v*4;const g=this.geo=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Int16Array(b,0,v*4),4,false));g.setAttribute('loc',new T.BufferAttribute(new Int16Array(b,o2,v*2),2,false));g.setAttribute('nor',new T.BufferAttribute(new Int8Array(b,o3,v*4),4,true));g.setAttribute('ao',new T.BufferAttribute(new Uint8Array(b,o4,v*2),2,true));g.boundingSphere=new T.Sphere(new T.Vector3(),1e3);
  const ia=new Uint32Array(b,o1,INFO.i),pa=new Int16Array(b,0,v*4),ix=new T.BufferAttribute(ia,1);this.mats={};this.wms=[];
  for(const[nm,st,ct]of INFO.mats){const rg=sorted(ia,pa,st,ct,i=>PIECES[i].R),q=new T.BufferGeometry();q.attributes=g.attributes;q.index=ix;q.setDrawRange(st,ct);q.boundingSphere=g.boundingSphere;const[c,me,ro,fin,an,f0=.04]=M[nm];
   const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:FS({fin,aniso:an>0,n:3,jewel:nm==='ruby'||nm==='gem',lume:nm==='lume',glass:nm==='glass'}),uniforms:{...this.U,base:{value:new T.Vector3(...c)},metal:{value:me},rough:{value:ro},aniso:{value:an},f0:{value:f0}},side:T.DoubleSide});
   if(nm==='glass'){m.transparent=true;m.depthWrite=false;m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor}
   const o=new T.Mesh(q,m);o.frustumCulled=false;o.renderOrder=nm[0]==='c'?0:1;this.wms.push({g:q,st,ct,rg});(nm==='glass'?(this.gs||=new T.Scene()):this.scene).add(o);this.mats[nm]=m}
  this.pickM=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;precision highp int;flat in int vI;out vec4 O;void main(){O=vec4(float(vI+1)/255.,0.,0.,1.);}',uniforms:this.U});this.pickT=new T.WebGLRenderTarget(1,1)}
 /* the instruments, on their own numbered list, drawn in a scene of their own */
 async tools(){const B=(await import('./bench.js')).default,t=atob(B.data),z=new Uint8Array(t.length);for(let i=0;i<z.length;i++)z[i]=t.charCodeAt(i);const b=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),v=B.v,o1=v*8,o2=o1+B.i*4,o3=o2+v*4,o4=o3+v*4,n=B.tools.length;TOOL=B.tools;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Int16Array(b,0,v*4),4,false));g.setAttribute('loc',new T.BufferAttribute(new Int16Array(b,o2,v*2),2,false));g.setAttribute('nor',new T.BufferAttribute(new Int8Array(b,o3,v*4),4,true));g.setAttribute('ao',new T.BufferAttribute(new Uint8Array(b,o4,v*2),2,true));const ia=new Uint32Array(b,o1,B.i),pa=new Int16Array(b,0,v*4),ix=new T.BufferAttribute(ia,1),bs=new T.Sphere(new T.Vector3(),1e3);
  this.TP=new Float32Array(n*16);this.ttex=new T.DataTexture(this.TP,n,4,T.RGBAFormat,T.FloatType);B.tools.forEach((q,i)=>{this.TP.set([0,0,0,1],(n+i)*4);this.TP.set([...q.c,0],(2*n+i)*4);this.TP.set([0,0,1,1],(3*n+i)*4)});
  const U=this.TU={...this.U,S:{value:B.scale},pose:{value:this.ttex},dim:{value:1}};this.ts=new T.Scene();this.tms=[];
  for(const[nm,st,ct]of B.mats){const[c,me,ro,fin,an,f0=.04]=TM[nm];const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:FS({fin:fin===5?0:fin,wood:fin===5,aniso:an>0,n:3,glass:nm==='glass',bulb:nm==='lamp'}),uniforms:{...U,base:{value:new T.Vector3(...c)},metal:{value:me},rough:{value:ro},aniso:{value:an},f0:{value:f0}},side:T.DoubleSide});if(nm==='glass'){m.transparent=true;m.depthWrite=false;m.blending=T.CustomBlending;m.blendSrc=T.OneFactor;m.blendDst=T.OneFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor}for(const[id,a0,n0]of sorted(ia,pa,st,ct,()=>0)){const q=new T.BufferGeometry();q.attributes=g.attributes;q.index=ix;q.setDrawRange(a0,n0);q.boundingSphere=bs;const o=new T.Mesh(q,m);o.frustumCulled=false;o.renderOrder=nm==='glass'?9:2;o.userData.glass=nm==='glass';o.userData.id=id;o.matrixAutoUpdate=false;this.ts.add(o);this.tms.push(o)}}this.rad=B.tools.map(q=>Math.hypot(...q.s)/2)
  this.MR={value:null};const tl=new T.TextureLoader(),[wd,hd]=await Promise.all(['wood.webp','leather.webp'].map(f=>tl.loadAsync(f)));for(const x of[wd,hd]){x.wrapS=x.wrapT=x===wd?T.MirroredRepeatWrapping:T.RepeatWrapping;x.anisotropy=8;x.generateMipmaps=true;x.minFilter=T.LinearMipmapLinearFilter}wd.colorSpace=T.SRGBColorSpace;
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(new Float32Array([-140,-90,0,170,-90,0,170,120,0,-140,-90,0,170,120,0,-140,120,0]),3));pg.boundingSphere=bs;const x=q=>({value:q});this.deskM=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:DVS,fragmentShader:DFS,uniforms:{...U,dm:x(new T.Matrix4()),mat:x(new T.Vector4(18,4.2,13.6,11.8)),pool:x(new T.Vector3(0,0,30)),win:x(new T.Vector4()),wo:x(new T.Vector3()),matB:x(new T.Vector4(-38,3,17,12.4)),wood:x(wd),hide:x(hd),mir:this.MR,res:x(new T.Vector2()),dim:x(1)}});this.desk=new T.Mesh(pg,this.deskM);this.desk.frustumCulled=false;this.desk.visible=false;this.desk.renderOrder=6;this.ts.add(this.desk);
  const f=(q,u=U)=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:q,uniforms:u,side:T.DoubleSide});this.tsh=f('precision highp float;out vec4 O;void main(){O=vec4(1.);}',{...U,shad:{value:null}});this.tpk=f('precision highp float;precision highp int;flat in int vI;out vec4 O;void main(){O=vec4(0.,float(vI+1)/255.,0.,1.);}')}
 bench=0;
 /* only the instruments a camera can really see are drawn for it */
 see(cam,px=0){const B=this.TP,n=TOOL.length,V=_vis;_fr.setFromProjectionMatrix(_r.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(let i=0;i<n;i++){const s=B[(3*n+i)*4+3];_sp.center.set(B[i*4],B[i*4+1],B[i*4+2]);_sp.radius=this.rad[i]*s;V[i]=this.nocull||s>.01&&_sp.radius>px&&_fr.intersectsSphere(_sp)}for(const o of this.tms)o.visible=V[o.userData.id]}
 /* small pieces are left out of the shadow and the mirror, where nobody could tell */
 big(r){for(const m of this.wms){let n=0;if(!r)n=m.ct;else for(const[id,,c]of m.rg){if(PIECES[id].R<r)break;n+=c}m.g.setDrawRange(m.st,n)}}
 extra(m,cam){if(!this.bench||!this.desk)return;this.see(cam);if(m){this.desk.visible=false;for(const o of this.tms)if(o.userData.glass)o.visible=false;this.ts.overrideMaterial=m}this.r.autoClear=false;this.r.render(this.ts,cam);this.ts.overrideMaterial=null;this.desk.visible=!!this.table}
 /* a soft panel: where it stands, how big, how strong, where it looks, its colour */
 light(i,x,y,z,w,h,pw,c=[1,1,1],lx=0,ly=0,lz=0){const ls=this.ls||1;x*=ls;y*=ls;z*=ls;w*=ls;h*=ls;lx*=ls;ly*=ls;lz*=ls;const lo=this.lo||_zero;const a=this.yaw||0,ca=Math.cos(a),sa=Math.sin(a);[x,z]=[x*ca+z*sa,z*ca-x*sa];[lx,lz]=[lx*ca+lz*sa,lz*ca-lx*sa];const p=this.L.lp[i];p.set(x+lo.x,y+lo.y,z+lo.z,pw);const d=_a.set(lx-x,ly-y,lz-z).normalize(),u=_b.set(0,1,0);if(Math.abs(d.y)>.98)u.set(0,0,-1);const r=_c.crossVectors(u,d).normalize(),v=_d.crossVectors(d,r);this.L.lu[i].set(r.x,r.y,r.z,w/2);this.L.lv[i].set(v.x,v.y,v.z,h/2);this.L.lc[i].set(...c)}
 LV=this.phone?[1,.8,.64]:[1,.84,.7,.58];lev=2;
 size(w,h){this.w=w;this.h=h;this.r.setPixelRatio(this.dpr);this.r.setSize(w,h,false);const W=Math.round(w*this.dpr),H=Math.round(h*this.dpr),hf={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
  if(!this.sets){const n=this.phone?1024:2048;this.shT=new T.WebGLRenderTarget(n,n,{type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(n,n,T.UnsignedIntType)});this.U.shad.value=this.shT.depthTexture;this.shC=new T.OrthographicCamera(-7,7,7,-7,1,60);
   const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.quad=new T.Mesh(tri);this.quad.frustumCulled=false;this.qs=new T.Scene();this.qs.add(this.quad);const v=x=>({value:x}),mk=(f,u,o={})=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:QV,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,...o});
   this.mcam=new T.PerspectiveCamera();this.mcam.matrixAutoUpdate=false;this.mcam.matrixWorldAutoUpdate=false;this.envT=new T.WebGLRenderTarget(640,384,{...hf});this.U.env.value=this.envT.texture;this.mV=mk(ENV,{...this.U,env:v(null),shad:v(null)});
   this.mAO=mk(AO,{dep:v(null),pi:v(this.cam.projectionMatrixInverse),pj:v(this.cam.projectionMatrix),px:v(new T.Vector2()),rad:v(.42),...this.U,env:v(null),shad:v(null)});this.mG=mk(GLOW,{img:v(null),px:v(new T.Vector2()),cut:v(0),dep:v(null),pi:v(this.cam.projectionMatrixInverse),dof:v(new T.Vector3(0,0,1))});
   this.mE=mk(END,{toneMappingExposure:this.U.toneMappingExposure,img:v(null),aot:v(null),g1:v(null),g2:v(null),apx:v(new T.Vector2()),ipx:v(new T.Vector2()),pi:v(this.cam.projectionMatrixInverse),t:v(0),glow:v(.10),dof:v(new T.Vector3(0,0,1)),dep:v(null),c1:v(null),c2:v(null),veil:v(0),tall:v(0),flip:v(0),halo:v(new T.Vector3(.5,.5,1)),asp:v(1.7),crisp:v(.12)},{blending:T.NoBlending});
   this.shM=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;out vec4 O;void main(){O=vec4(1.);}',uniforms:{...this.U,shad:{value:null}},side:T.DoubleSide})}
  (this.sets||[]).forEach(q=>Object.values(q).forEach(t=>{t.depthTexture?.dispose();t.dispose()}));this.mirOn=0;
  this.sets=this.LV.map(k=>{const a=Math.round(W*k),b=Math.round(H*k),u8={minFilter:T.LinearFilter,magFilter:T.LinearFilter};return{main:new T.WebGLRenderTarget(a,b,{...hf,type:T.UnsignedByteType,depthBuffer:true,samples:4,depthTexture:new T.DepthTexture(a,b,T.UnsignedIntType)}),aoT:new T.WebGLRenderTarget(a>>1,b>>1,{...u8,depthBuffer:false}),b1:new T.WebGLRenderTarget(a>>2,b>>2,hf),b2:new T.WebGLRenderTarget(a>>4,b>>4,hf),c1:new T.WebGLRenderTarget(a>>2,b>>2,hf),c2:new T.WebGLRenderTarget(a>>3,b>>3,hf)}});
  this.mirT?.dispose();this.mirT=new T.WebGLRenderTarget(Math.round(W*.33),Math.round(H*.33),{minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.level(this.lev)}
 level(i){this.lev=i=Math.max(0,Math.min(this.LV.length-1,i));const q=this.sets[i];Object.assign(this,q);const E=this.mE.uniforms,A=this.mAO.uniforms,W=q.main.width,H=q.main.height;E.img.value=q.main.texture;E.dep.value=A.dep.value=q.main.depthTexture;E.aot.value=q.aoT.texture;E.g1.value=q.b1.texture;E.g2.value=q.b2.texture;E.c1.value=q.c1.texture;E.c2.value=q.c2.texture;E.ipx.value.set(1/W,1/H);E.asp.value=W/H;E.crisp.value=[.06,.12,.13,.12][i+(this.phone?1:0)]||.12;A.px.value.set(1/W,1/H);E.apx.value.set(2/W,2/H)}
 /* the photographer: what to look at, how wide the frame is there, tilt, turn, lean, how far away, and where the subject sits in the frame */
 look=new T.Vector3();shoot({at=[0,0,0],w=9,tilt=15,turn=0,roll=0,dist=26,fx=.5,fy=.5}){this.look.set(...at);const c=this.cam,a=tilt*D2R,b=turn*D2R,d=_a.set(Math.sin(b)*Math.cos(a),-Math.sin(a),Math.cos(a)*Math.cos(b));c.position.set(at[0],at[1],at[2]).addScaledVector(d,dist);const x=_b.crossVectors(_up,d).normalize(),y=_c.crossVectors(d,x);_m.makeBasis(x,y,d);c.quaternion.setFromRotationMatrix(_m);if(roll)c.quaternion.multiply(_q.setFromAxisAngle(_z,roll*D2R));
  const asp=this.w/this.h,n=Math.max(.03,dist*.02),k=n/dist*w/2;c.projectionMatrix.makePerspective(-k-(fx-.5)*2*k,k-(fx-.5)*2*k,k/asp-(.5-fy)*2*k/asp,-k/asp+(fy-.5)*2*k/asp,n,dist+60);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.updateMatrixWorld(true)}
 pass(m,to){this.quad.material=m;this.r.setRenderTarget(to);this.r.render(this.qs,this.cam)}
 draw(){this.tex.needsUpdate=true;if(!this.mats)return;if(this.ttex&&this.bench)this.ttex.needsUpdate=true;const r=this.r,c=this.look,odd=(this.tick=(this.tick||0)+1)&1,all=this.still||!this.warm;this.warm=1;r.autoClear=false;
  /* 1 on one frame the shadow, on the next the studio and the table's reflection */
  const s=this.shC,p=this.L.lp[0],R=this.reach||7;
  if(all||!odd){s.left=s.bottom=-R;s.right=s.top=R;s.position.set(p.x,p.y,p.z).sub(c).setLength(this.far||30).add(c);s.near=1;s.far=2*(this.far||30);this.U.bsc.value=59/(s.far-1);s.up.set(0,1,0);s.lookAt(c);s.updateProjectionMatrix();s.updateMatrixWorld();this.U.sm.value.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse);this.U.shs.value=(s.far-1)/(2*R)*(this.soft||.55);
   const np=[];for(const o of this.scene.children)if(o.visible&&(o.userData.nopick||o.isGroup)){np.push(o);o.visible=false}this.big(R*.011);this.scene.overrideMaterial=this.shM;r.setRenderTarget(this.shT);r.clear();r.render(this.scene,s);this.extra(this.tsh,s);this.scene.overrideMaterial=null;for(const o of np)o.visible=true}
  if(all||odd||!this.mirOn){this.U.ectr.value.set(c.x,c.y,c.z,11*(this.ls||1));this.pass(this.mV,this.envT);
   if(!this.mirOn){this.mirOn=1}if(this.table&&this.bench&&this.desk){const D=this.desk.M;this.MR.value=this.mirT.texture;_n.setFromMatrixColumn(D,2);const k=-_n.dot(_a.setFromMatrixPosition(D)),{x:a,y:b,z:q}=_n;_r.set(1-2*a*a,-2*a*b,-2*a*q,-2*a*k,-2*a*b,1-2*b*b,-2*b*q,-2*b*k,-2*a*q,-2*b*q,1-2*q*q,-2*q*k,0,0,0,1);const mc=this.mcam;mc.projectionMatrix.copy(this.cam.projectionMatrix);mc.matrixWorld.multiplyMatrices(_r,this.cam.matrixWorld);mc.matrixWorldInverse.copy(mc.matrixWorld).invert();this.U.ff.value=-1;r.setRenderTarget(this.mirT);r.clear();
    this.big(R*.03);this.see(mc,.5);for(const o of this.tms)if(TOOL[o.userData.id].k==='lamp')o.visible=false;this.desk.visible=false;r.render(this.ts,mc);r.render(this.scene,mc);this.desk.visible=true;this.U.ff.value=1;this.deskM.uniforms.res.value.set(1,1)}}
  /* 2 the picture */this.big(0);const g=this.mG.uniforms,W=this.main.width,H=this.main.height;if(this.deskM)this.deskM.uniforms.res.value.set(W,H);r.setRenderTarget(this.main);r.clear();r.render(this.scene,this.cam);this.extra(null,this.cam);r.render(this.gs,this.cam);
  /* 3 contact shadows, glow, film */this.pass(this.mAO,this.aoT);
  g.img.value=this.main.texture;g.px.value.set(2/W,2/H);g.cut.value=1.6;this.pass(this.mG,this.b1);g.img.value=this.b1.texture;g.px.value.set(10/W,10/H);g.cut.value=0;this.pass(this.mG,this.b2);
  const E=this.mE.uniforms;if(E.dof.value.x>0.){g.img.value=this.main.texture;g.px.value.set(2/W,2/H);g.cut.value=-1;g.dep.value=this.main.depthTexture;g.dof.value=E.dof.value;this.pass(this.mG,this.c1);g.img.value=this.c1.texture;g.px.value.set(4/W,4/H);g.cut.value=0;this.pass(this.mG,this.c2)}
  E.t.value=performance.now()/1000%1;this.pass(this.mE,null);r.autoClear=true}
 pick(x,y){const c=this.cam,m=c.projectionMatrix.clone(),px=x/this.w*2-1,py=1-y/this.h*2,k=this.w/2,q=this.h/2;const z=new T.Matrix4().set(k,0,0,-px*k,0,q,0,-py*q,0,0,1,0,0,0,0,1);c.projectionMatrix.premultiply(z);const gl=this.mats.glass,vis=[];this.scene.traverse(o=>{if(o.isMesh&&o.material===gl||o.isPoints||o.userData.nopick){vis.push([o,o.visible]);o.visible=false}});this.scene.overrideMaterial=this.pickM;this.r.setRenderTarget(this.pickT);this.r.autoClear=false;this.r.clear();this.r.render(this.scene,c);this.extra(this.tpk,c);this.r.autoClear=true;const b=new Uint8Array(4);this.r.readRenderTargetPixels(this.pickT,0,0,1,1,b);this.r.setRenderTarget(null);this.scene.overrideMaterial=null;vis.forEach(([o,v])=>o.visible=v);c.projectionMatrix.copy(m);return b[3]?(b[1]?999+b[1]:b[0]-1):-1}
}
const _fr=new T.Frustum(),_sp=new T.Sphere(),_vis=[];const _zero=new T.Vector3(),_n=new T.Vector3(),_r=new T.Matrix4();const D2R=Math.PI/180,_a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_d=new T.Vector3(),_up=new T.Vector3(0,1,0),_z=new T.Vector3(0,0,1),_m=new T.Matrix4(),_q=new T.Quaternion();
/* the same studio the photographs were taken in */
export function studio(w,k=1){w.light(0,-1.5,8.5,9,11,8,4.2*k,[1,.985,.96]);w.light(1,-.8,4.2,13,9,7,1.1*k,[1,.99,.97]);w.light(2,0,-10,2.6,10,1.6,5.5*k,[1,.97,.93]);w.light(3,0,11,2.2,10,1.8,6*k,[.97,.98,1]);w.light(4,9,1.5,5,1.5,10,6.5*k,[.93,.97,1]);w.light(5,-9,-1,4,2.4,9,3.2*k,[.95,.98,1]);w.light(6,1,-9,4,9,2,.9*k,[1,.95,.9]);w.light(7,-13,1,-5,5,16,1.6*k,[.95,.97,1]);w.light(8,-6,-11,6,14,3,2.2*k,[1,.96,.92],0,0,4);w.light(9,-5.5,6.5,10,1.6,1.6,30*k,[1,.96,.9])}
