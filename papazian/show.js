import {Watch,PIECES as P,NP,T,TOOL} from './render.js';
import {about,TOOLS} from './names.js';
const $=i=>document.getElementById(i),{min,max,abs,sin,cos,PI,round,floor,exp,hypot,atan2,random}=Math,TAU=PI*2,clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,k)=>a+(b-a)*k,ez=t=>{t=clamp(t);return t*t*t*(t*(6*t-15)+10)},span=(u,a,b)=>ez((u-a)/(b-a)),bump=(u,a,b,c,d)=>span(u,a,b)*(1-span(u,c,d));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,upright=()=>innerWidth<innerHeight,phone=matchMedia('(pointer:coarse)').matches&&min(screen.width,screen.height)<900;
const w=new Watch($('watch'),{dpr:2,phone}),Q=T.Quaternion,V=T.Vector3;let W=0,H=0,ready=false;
/* ------------------------------------------------ the story, in screens of scrolling */
const END=13.3,OFF=.9,TOT=END+OFF;
/* colour of the day: [from, colour, dark ink?] */
const DAY=[[-9,'#0a0a0b',0]];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);DAY.forEach(d=>d[1]=hex(d[1]));
const SAY={fix:[-9,-.36],sea:[.14,.78],arch:[1.1,1.76],tray:[2.42,3.18],in:[3.66,4.1],layers:[4.42,5.14],red:[5.84,6.74],weight:[7.05,7.8],wheels:[7.92,8.75],ruby:[8.86,9.38],heart:[9.95,10.6],night:[11.15,11.75],now:[12.3,99]};
/* the parts are laid out on a mat of their own, to the left of the stand */
const TRAY=[0,0];
const CAM=[[-.9,{at:[0,0,0],w:17,tilt:6,turn:-24,roll:0,fx:.69}],[-.42,{at:[0,0,0],w:17,tilt:6,turn:-22,roll:0,fx:.69}],[.16,{at:[0,0,0],w:15.5,tilt:12,turn:38,roll:-4,fx:.69}],[.78,{at:[0,0,0],w:15,tilt:6,turn:54,roll:-2,fx:.69}],[1.1,{at:[0,0,0],w:15,tilt:6,turn:152,roll:3,fx:.31}],[1.76,{at:[0,0,0],w:16,tilt:3,turn:196,roll:0,fx:.31}],[2.46,{tb:TRAY,w:33,tilt:-58,turn:360,roll:0,fx:.69,tray:1}],[3.2,{tb:TRAY,w:31.5,tilt:-54,turn:360,roll:0,fx:.69,tray:1}],[3.72,{at:[0,0,2.6],w:22,tilt:4,turn:292,roll:0,fx:.68,dist:34}],[4.1,{at:[0,0,2.6],w:21.5,tilt:6,turn:297,roll:0,fx:.68,dist:34}],[4.45,{at:[0,0,2.6],w:21,tilt:12,turn:306,roll:0,fx:.68,dist:32}],[5.1,{at:[0,0,2.4],w:21,tilt:14,turn:322,roll:0,fx:.68,dist:30}],[5.84,{at:[0,0,0],w:19,tilt:4,turn:346,roll:-3,fx:.69,dist:24}],[6.74,{at:[0,0,0],w:18,tilt:8,turn:378,roll:2,fx:.69,dist:24}],[7.2,{at:[0,0,0],w:18,tilt:18,turn:334,roll:0,fx:.68,dist:26}],[8.6,{at:[0,0,0],w:17,tilt:14,turn:382,roll:0,fx:.68,dist:26}],[9.35,{at:[0,0,0],w:16,tilt:12,turn:368,roll:0,fx:.68,dist:24}],[9.95,{at:[0,-.7,.25],w:12,tilt:30,turn:378,roll:0,fx:.34,dist:13}],[10.6,{at:[0,-.7,.25],w:11.2,tilt:24,turn:352,roll:0,fx:.34,dist:12}],[11.15,{at:[0,0,.1],w:15,tilt:6,turn:340,roll:2,fx:.68}],[11.75,{at:[0,0,.1],w:14,tilt:2,turn:354,roll:0,fx:.68}],[12.3,{at:[0,-.35,0],w:18,tilt:5,turn:344,roll:0,fx:.5}],[13.2,{at:[0,-.35,0],w:18,tilt:5,turn:344,roll:0,fx:.5}],[13.9,{at:[0,0,0],w:17,tilt:6,turn:336,roll:0,fx:.69}],[99,{at:[0,0,0],w:17,tilt:6,turn:336,roll:0,fx:.69}]];
/* the table under the watch: how far it leans from the watch's own plane, and where the ball of the stand joins it */
const PHI=u=>u<4?61:mix(mix(61,26,span(u,6.7,7.2)),87,span(u,10.6,11.1)),J=new T.Vector3(0,0,-3.75),BALL=5.1,TQ=new T.Quaternion(),TM4=new T.Matrix4(),TN=new T.Vector3(),XX=new T.Vector3(1,0,0),ONE=new T.Vector3(1,1,1);let sink=0;
function lean(u){TQ.setFromAxisAngle(XX,-PHI(u)*PI/180);TN.set(0,0,1).applyQuaternion(TQ)}
const onTable=v=>{v.z-=BALL+sink;return v.applyQuaternion(TQ).add(J)},tv=new T.Vector3();
/* one instrument after the other */
/* how much the page is still on its first screen */
const first=u=>1-span(u,-.36,.1);
let birth=0,invT=0,invK=0,inv=0,invI=0,invY=0;
function tourCam(){const i0=clamp(invI,0,LIST.length-1),i=i0;let x=0,y=0,n=0,r=0;LIST.forEach((k,j)=>{const g=exp(-((j-i)**2)/.22);x+=MX[k][0]*g;y+=MX[k][1]*g;r+=MX[k][2]*g;n+=g});return{tb:[x/n,y/n],w:mix(24,52,clamp((r/n-2)/12)),tilt:-24,turn:-4,roll:0,fx:.69,fy:.5,dist:40}}
function show(i){inv=(i+LIST.length)%LIST.length;const[h,l]=TOOLS[LIST[inv]];$('tname').textContent=h;$('tjob').textContent=l;$('tnum').textContent=`${inv+1} of ${LIST.length}`}
let toolsOn=0;function trip(on,i=0){if(!ready)return;if(on&&!TS){if(!toolsOn){toolsOn=1;$('look').textContent='One moment';w.tools().then(()=>{setup();$('look').textContent='See his tools';w.nocull=w.still=true;w.bench=true;w.draw();w.nocull=w.still=false;trip(1,i)}).catch(()=>{toolsOn=0;$('look').textContent='See his tools'})}return}if(on&&scrollY>H*4){scrollTo(0,0);cur=0}drop();if(on&&!invT){invI=i;show(i)}invT=on?1:0;invY=scrollY;document.body.classList.toggle('side',!!on)}
const FLY0=4.2,FLY1=5.2,flyz=u=>mix(17.6,-2.6,clamp((u-FLY0)/(FLY1-FLY0)));
const camAt=(k,u)=>{if(k.fly){const z=flyz(u);return{at:[0,0,z-2.2],w:3.7,tilt:0,turn:0,roll:mix(-30,34,(u-FLY0)/(FLY1-FLY0)),dist:2.2,fx:.5,fy:.5,fly:1}}if(k.tb){tv.set(k.tb[0],k.tb[1],0);onTable(tv);k={...k,at:[tv.x,tv.y,tv.z]}}return{dist:26,fy:.5,...k}};
function blend(a,b,k){const o={};for(const q of['w','tilt','turn','roll','dist','fx','fy'])o[q]=q==='w'||q==='dist'?exp(mix(Math.log(a[q]),Math.log(b[q]),k)):mix(a[q],b[q],k);o.at=a.at.map((v,j)=>mix(v,b.at[j],k));o.fly=mix(a.fly||0,b.fly||0,k);o.tray=mix(a.tray||0,b.tray||0,k);const p=a.tb||a.tb2||[3,4],q=b.tb||b.tb2||[3,4];o.tb2=[mix(p[0],q[0],k),mix(p[1],q[1],k)];return o}
function camera(u){let i=0;while(i<CAM.length-2&&u>CAM[i+1][0])i++;let o=blend(camAt(CAM[i][1],u),camAt(CAM[i+1][1],u),ez((u-CAM[i][0])/(CAM[i+1][0]-CAM[i][0])));if(invK>.001)o=blend(o,camAt(tourCam(),u),ez(invK));
 if(upright()){const s=W/H;o.fx=.5;o.fy=mix(mix(.3,.315,o.tray),.43,o.fly);o.w*=mix(mix(.62,.57,o.tray),.62,o.fly);o.roll+=52*bump(u,3.3,3.7,4.1,4.5);const tall=o.w/s;if(tall<o.w*1.5)o.w*=1.1;o.w*=mix(1,.84,ez(invK))}else{const s=W/H;if(s<1.7)o.w*=mix(1,s/1.7,.0)+(1.7-s)*.05}return o}
/* ------------------------------------------------ where a piece can be */
const I0=1,GO={'Third wheel':0,'Third pinion':0,'Fourth wheel':.35,'Fourth pinion':.35,'Centre wheel':.75,'Centre pinion':.75,'Escape wheel':1.2,'Escape pinion':1.2,'Pallet fork':1.5,'Ruby pallet stone':1.5,'Banking pin':1.4,'Turning wheel':.5,'Winding wheel':.9};
let seed=9;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
P.forEach((p,i)=>{if(/^(Row|End)/.test(p.n))w.P[(2*NP+i)*4+3]=1});P.filter(p=>p.R<.12).sort((a,b)=>atan2(a.c[1],a.c[0])-atan2(b.c[1],b.c[0])).forEach((p,i)=>p.o=i%14);
/* when each piece goes home, in screens */
function when(p){const n=p.n,o=p.o||0,s=t=>7.2+t*.142;
 if(p.ch===9)return n==='Bezel'?[11.72,.34]:n==='Glass'?[11.86,.34]:[6.62,.5];
 if(/Heavy gold rim|Gold weight|Weight bearing|Bearing screw/.test(n)||p.ch===2&&p.z<-.45)return[s(0),.3];if(p.ch===2&&/bridge$/.test(n))return[s({'Barrel bridge':.9,'Train bridge':1.5,'Winding bridge':2.1}[n]),.26];if(p.ch===2)return[s(2.6+.07*o),.2];
 if(p.ch===4)return[s(5+1.6*(GO[n]??.5)),.26];if(p.ch===3)return[s(8+{'Barrel drum':0,'Mainspring':.8,'Barrel cover':1.6,'Barrel arbor':2.1}[n]),.26];if(p.ch===5)return[s(10.6),.32];if(p.ch===6)return[s(11.9+.07*o+(/screw/.test(n)?.5:0)),.22];
 if(p.ch===7)return[s(13)+.1*({'Balance axle':0,'Front heart, balance wheel':0,'Balance weight':0,'Balance spring':.7,'Spring collar':.7,'Spring stud':1.2,'Stud screw':1.4,'Front heart bridge':2,'Heart bridge screw':3,'Heart ruby':3.1,'Gold shock spring':3.4}[n]??1),.26];
 if(/Hour wheel|Hour tube/.test(n))return[10.62,.2];if(/Small seconds|Seconds hand/.test(n))return[10.68,.22];if(n==='Hour ring')return[10.74,.26];if(n.startsWith('Hour marker'))return[10.9+.026*+n.split(' ').pop(),.2];if(n==='Hour hand')return[11.3,.24];if(n==='Minute hand')return[11.42,.24];return[11.56,.2]}
const outer=p=>/^(Case|Bezel|Glass|Crown|Row|End)/.test(p.n),rim=p=>outer(p)&&p.n!=='Case back'||p.n==='Hour ring'||p.n.startsWith('Hour marker');
P.forEach((p,i)=>{p.i=i;p.v=new V(...p.c);p.when=when(p);const r=rnd,big=p.R>.9;p.orb=[big?mix(4.6,6,r()):mix(1.7,4.4,r()),r()*TAU,mix(-1.4,1.4,r()),mix(-1.3,1.3,r()),mix(-1.3,1.3,r()),mix(-1,1,r()),r()];const h=hypot(p.c[0],p.c[1]);p.dir=h>.12?atan2(p.c[1],p.c[0]):r()*TAU;p.far=h>.5?0:.5;p.d=r();p.tq=new Q().setFromAxisAngle(new V(0,0,1),p.ra).multiply(new Q(...p.rq));p.grab=0;p.gl=0;p.pos=new V();p.q=new Q()});
const inTray=p=>!/^(Row|End)/.test(p.n)&&p.n!=='Glass'&&p.n!=='Case back';
const a=new V(),b=new V(),qa=new Q(),qb=new Q(),I=new Q(),Z=new V(0,0,1),eu=new T.Euler(),turn90=new Q().setFromAxisAngle(Z,PI/2);
let alive=0,beat=0,run=0,wound=0,openK=0,openT=0;
function place(p,u,t){const c=p.v;let lift=0,scale=1,vis=1;a.copy(c);qa.identity();
 /* 1 the tray */
 const k1=ez((u-1.86-.18*p.d)/.42),k2=ez((u-3.2-.12*p.d)/.4);
 if(k1>0&&u<3.8){if(inTray(p)){b.set(...p.ring);b.z=.16+max(0,b.z*.3);qb.copy(p.tq);if(upright()){b.set(-b.y,b.x,b.z);qb.premultiply(turn90)}b.x+=TRAY[0];b.y+=TRAY[1];onTable(b);qb.premultiply(TQ);a.lerp(b,k1);a.addScaledVector(TN,sin(PI*k1)*(3+p.d*5));qa.slerp(qb,k1)}if(!inTray(p)){const q=k1*(1-k2);if(p.n==='Glass')a.x+=26*q;else if(p.n==='Case back')a.x-=26*q;else a.y+=(c.y<0?-1:1)*24*q}lift=inTray(p)?k1:0}
 /* 2 the long row, then the flight */
 if(u>3.15&&u<6.1){let z=p.lv>I0?.7+(p.lv-I0)*.34:p.lv<I0?-1.1:0,x=0,y=0,r=0;b.set(c.x+x,c.y+y,c.z+z);qb.setFromAxisAngle(Z,r);a.lerp(b,k2);qa.slerp(qb,k2);scale=mix(scale,1,k2);lift=max(lift,k2)}
 /* 3 the storm, until its turn comes to go home */
 if(u>5.2){const[t0,d]=p.when,h=(u-t0)/d,k3=ez((u-5.2-.1*p.d)/.34);if(h<1){const o=p.orb,g=mix(1,1.5,span(u,6.7,7.3))*mix(1,2.6,span(u,9.4,9.8)),an=o[1]+(t*.16+u*2.1)/o[0]**.4;b.set(o[0]*g*cos(an),o[2]*g+.28*o[0]*g*sin(an+1),o[0]*g*sin(an)*.9);qb.setFromEuler(eu.set(o[3]*(t*.35+u*2),o[4]*(t*.35+u*2),o[5]*3+t*.2));
   if(p.ch===9&&!/Bezel|Glass/.test(p.n)){b.copy(c);{const q=1-ez(h);b.x+=13*q;b.y+=4*q;b.z+=8*sin(PI*min(1,q*1.1)*.5)}qb.identity();scale=max(.001,ez(h));lift=1-ez(h);a.copy(b);qa.identity()}
   else{if(t0>10.5&&u>9.7)b.lerp(side.set(c.x+3.2+p.d*2,c.y+1.2+p.d*1.6,c.z+7+p.d*3),span(u,9.7,10.1));else{{const q=tv.copy(b).sub(J).dot(TN)+BALL;if(q<1.6)b.addScaledVector(TN,(1.6-q)*.9)}keep(b)}a.lerp(b,k3);qa.slerp(qb,k3);lift=1;if(h>0){const s=ez(h/.62),q=1-ez((h-.34)/.66);b.set(c.x,c.y,c.z);a.x=mix(a.x,c.x,s);a.y=mix(a.y,c.y,s);a.z=mix(a.z,c.z+1.5,s)*1;if(s>=1||q<1)a.z=mix(c.z,a.z,q);qa.slerp(I,s);lift=1-span(h,.5,1)}}}else{a.copy(c);qa.identity();lift=0;scale=1}}
 /* on arrival every piece comes in out of the dark and finds its place */
 if(birth<1&&u<.4){const d=outer(p)?.16+.3*p.d:.02+.42*(p.lv/24)+.12*p.d,k=1-ez((birth-d*.72)/.44);if(k>0){const o=p.orb,an=o[1]+1.5*k;b.set(c.x*1.4+o[0]*2.1*cos(an)*k,c.y*1.4+o[2]*4.2*k+(p.ch===9?(c.y<0?-9:9)*k:0),c.z+(6+9*p.d)*k);keep(b);qb.setFromEuler(eu.set(o[3]*2.4*k,o[4]*2.4*k,o[5]*2*k));a.lerp(b,min(1,k*1.15));qa.slerp(qb,k);lift=max(lift,k);scale=1}}
 if(p.n==='Case'&&u>5.5&&u<12.1)lift=max(lift,1-span(u,11.86,12.04));
 /* 4 opened by hand at the end */
 if(openK>.001){const e=ez(clamp(openK*1.25-.25*p.lv/24));a.z+=(p.lv>I0?(p.lv-I0)*.36+.35:p.lv<I0?-1.4:0)*e;a.z-=3.4*openK;lift=max(lift,e)}
 /* what turns, turns */
 let ang=0;if(alive>0&&p.on){if(p.osc)ang=2.3*sin(beat*TAU)*p.osc*alive;else if(p.fork)ang=.13*Math.sign(sin(beat*TAU+1.2))*alive;else if(p.esc)ang=floor(beat*2)*(TAU/30)+ez((beat*2%1)/.25)*(TAU/30)}
 const g=SPIN[p.n];if(g)ang+=g*run;if(p.n==='Gold weight'||p.n==='Heavy gold rim')ang+=swing;if(p.n in HAND)ang+=HAND[p.n];
 if(ang){const x=p.pv[0],y=p.pv[1];qb.setFromAxisAngle(Z,ang);b.set(c.x-x,c.y-y,0).applyQuaternion(qb);a.x+=x+b.x-c.x;a.y+=y+b.y-c.y;qa.multiply(qb)}
 /* a piece in your fingers */
 if(p.grab>.001){const k=ez(p.grab),cam=w.cam;b.set(0,0,-1).applyQuaternion(cam.quaternion);const D=p.R>1?.55:.72,s=clamp(.62/p.R,.35,3.2)*shotW/9;b.multiplyScalar(cam.position.distanceTo(a)*D).add(cam.position);side.set(1,0,0).applyQuaternion(cam.quaternion).multiplyScalar(0);b.add(side);qb.copy(cam.quaternion).multiply(new Q().setFromEuler(eu.set(-.5,.75*sin(t*.9),0)));a.lerp(b,k);qa.slerp(qb,k);scale=mix(scale,s,k);lift=mix(lift,1,k)}
if(u>6&&u<9.9&&upright()&&/^(Row|End)/.test(p.n))scale=.001;a.x+=WO.x;a.y+=WO.y;a.z+=WO.z;
 p.pos.copy(a);const B=w.P,i=p.i;B[i*4]=a.x;B[i*4+1]=a.y;B[i*4+2]=a.z;B[i*4+3]=lift;const j=(NP+i)*4;B[j]=qa.x;B[j+1]=qa.y;B[j+2]=qa.z;B[j+3]=qa.w;const m=(3*NP+i)*4;B[m+1]=p.gl;B[m+2]=1-lift*.0;B[m+3]=scale*vis}
/* ------------------------------------------------ the desk and everything on it. x, y, turn, size */
const WO=new V(),SL={loupe:[-6.2,11,0],dish:[-.8,15.2,0],stand:[11,23,0],bell:[22,23,0],chest:[41,26,0],lathe:[8,38,0],staking:[32,41,0],lamp:[-17,27,-18,.72],
 driver:[6.6,-5.6,0],tweezers:[9,-5.6,0],tweezers2:[11.6,-5.6,0],oiler:[13.9,-5.6,0],pinvice:[16,-5.6,0],pegwood:[18.5,-5.3,0],brush:[21.6,5.7,0],pliers:[25.6,-5.5,0],calipers:[30.6,2.2,90],
 oils:[38.4,-2.2,0],holder:[39,5.2,0],opener:[39,11.8,0],block:[46.6,-2.6,0],blower:[46.9,8.4,0],hammer:[54,12.4,0]};
const LIST=['loupe','driver','tweezers','tweezers2','oiler','pinvice','pegwood','brush','pliers','calipers','oils','holder','opener','block','blower','hammer','chest','bell','stand','staking','lathe','dish'];
const YY=new V(0,1,0),MX={};
const LONG=/driver|tweezers|oiler$|hammer|pegwood|brush|pinvice|pliers|calipers|blower/;let deskK=0,hero=0,passX=0,near='',TS=null;
/* who does what at the bench: each landing piece has a hand tool that brings it home */
const JOBS={driver:p=>/screw/i.test(p.n),tweezers:p=>!/screw/i.test(p.n)&&p.ch>1&&p.ch<6&&!/bridge|Weight|weight|rim/.test(p.n),oiler:p=>p.ch===6&&!/screw/i.test(p.n)};
const EV={};for(const k in JOBS){let l=-9;EV[k]=P.filter(p=>p.when[0]>7&&p.when[0]<9.5&&JOBS[k](p)).map(p=>({t:p.when[0]+p.when[1]*.86,t0:p.when[0],d:p.when[1],c:p.c})).sort((a,b)=>a.t-b.t).filter(e=>e.t-l>.045&&(l=e.t))}
const LEAN={driver:new V(.62,.46,.64).normalize(),tweezers:new V(.86,.16,.48).normalize(),oiler:new V(.70,.52,.50).normalize()};
function atWork(k,u,o){const E=EV[k];let pr=0,i=0;for(const e of E)pr=max(pr,bump(u,e.t-.24,e.t-.1,e.t+.05,e.t+.2));if(pr<=0)return 0;while(i<E.length-1&&E[i+1].t<u)i++;const A=E[i],B=E[min(i+1,E.length-1)],z=e=>e.c[2]+(k==='tweezers'?1.5*(1-ez(((u-e.t0)/e.d-.34)/.66)):0)+.06,q=B===A||u<A.t?0:ez((u-A.t)/(B.t-A.t));o.set(mix(A.c[0],B.c[0],q),mix(A.c[1],B.c[1],q),mix(u<A.t?z(A):A.c[2]+.06,z(B),q)+sin(PI*q)*.7);return pr}
function setup(){TS=TOOL.map(q=>({k:q.k,c:new V(...q.c),s:q.s,R:max(...q.s)/2,grab:0,up:0}));TS.forEach(o=>{const d=SL[o.k];if(!d)return;const r=d[2]*PI/180;MX[o.k]=[d[0]+o.c.x*cos(r)-o.c.y*sin(r),d[1]+o.c.x*sin(r)+o.c.y*cos(r),o.R]})}
function tools(u,t){hero=1-span(u,1.8,2.1);const tr=bump(u,1.95,2.35,3.15,3.5),lay=bump(u,-1.1,-.75,-.15,.15)*(1-ez(invK)),iv=ez(invK);deskK=iv;w.bench=iv>.002&&!!TS;w.scene.visible=iv<.8;if(w.gs)w.gs.visible=iv<.8;
 const nt=max(bump(u,10.75,11.1,11.75,12.05),dark),dm=deskK*(1-.72*openK)*(1-.985*nt)*(1-.55*bump(u,9.6,9.95,10.6,10.9));
 sink=u>12?6.5*max(ez(openK),ez(backK)):0;if(!w.deskM||!w.bench||!TS)return;const U=w.deskM.uniforms;U.dim.value=dm;w.TU.dim.value=dm;
 TM4.compose(onTable(tv.set(0,0,0)),TQ,ONE);U.dm.value.copy(TM4);w.desk.M=U.dm.value;{const c=w.deskAt||[3,4];U.mat.value.set(31,4,27,12.4);if(u<.95||u>3.55||iv>0)U.matB.value.set(999,999,1,1);else if(upright())U.matB.value.set(TRAY[0],TRAY[1],12.4,17);else U.matB.value.set(TRAY[0],TRAY[1],17,12.6);U.pool.value.set(c[0],c[1],26+28*lay+3*tr)}
 const best=invT?LIST[inv]:'';
 const n=TOOL.length,B=w.TP;
 TS.forEach((o,i)=>{const d=SL[o.k];o.up+=((o.k===best?1:0)-o.up)*.14;o.grab+=((held===o?1:0)-o.grab)*.13;if(o.grab<.001)o.grab=0;let s=d&&o.k!=='lamp'?d[3]||1:.0005,lift=o.up;
  
  if(o.k==='vhead'){a.copy(o.c);a.addScaledVector(TN,-sink);qa.identity()}else if(!d){a.copy(o.c);qa.copy(TQ);onTable(a)}
  else{const e=ez(o.up);qa.setFromAxisAngle(Z,d[2]*PI/180+e*.16*sin(t*.9));a.copy(o.c).multiplyScalar(s).applyQuaternion(qa);a.x+=d[0];a.y+=d[1];a.z+=e*(1.1+o.s[2]*.05);onTable(a);qa.premultiply(TQ)}
  if(o.k in EV&&u>6.9&&u<9.5){const k=atWork(o.k,u,b);if(k>0){const S=.86;qb.setFromUnitVectors(YY,LEAN[o.k]);if(o.k==='driver')qb.multiply(new Q().setFromAxisAngle(YY,u*46));side.set(0,o.c.y,0).multiplyScalar(S).applyQuaternion(qb);b.add(side);a.lerp(b,k);a.addScaledVector(TN,sin(PI*k)*2);qa.slerp(qb,k);s=mix(s,S,k);lift=max(lift,k)}}
  /* the loupe: you look through it on the way to the heart */
  if(o.k==='loupe'&&u>9.1&&u<9.95){const k=span(u,9.12,9.34),g=span(u,9.3,9.68),cm=w.cam;b.copy(w.look).sub(cm.position);const D=b.length();b.multiplyScalar(mix(.62,-.12,g)).add(cm.position);qb.copy(cm.quaternion);a.lerp(b,k);qa.slerp(qb,k);s=mix(1,shotW*mix(.30,.36,g)/2,k);lift=max(lift,k)}
  if(o.grab>0){const k=ez(o.grab),cm=w.cam,S=1.7/o.R*shotW/9*(upright()?.8:1);b.set(0,0,-1).applyQuaternion(cm.quaternion).multiplyScalar(cm.position.distanceTo(w.look)*.62).add(cm.position);qb.copy(cm.quaternion).multiply(LONG.test(o.k)?new Q().setFromEuler(eu.set(-.4,t*.7,-.8,'ZXY')):new Q().setFromEuler(eu.set(-1.05,0,t*.6,'XYZ')));eu.order='XYZ';a.lerp(b,k);qa.slerp(qb,k);s=mix(s,S,k);lift=max(lift,k)}
  B.set([a.x,a.y,a.z,min(1,lift)],i*4);B.set([qa.x,qa.y,qa.z,qa.w],(n+i)*4);B.set([0,iv*(o.k===best?.03*o.up:-.36),/lathe|staking|chest|stand|opener|lamp/.test(o.k)?0:1,s],(3*n+i)*4)})}
const side=new V(),kv=new V();let lim=null;
/* flying pieces turn back at the edge of the words, so nothing ever crosses them */
function keep(b){if(!lim)return;const c=w.cam;kv.copy(b).applyMatrix4(c.matrixWorldInverse);const d=max(.5,-kv.z)/shotD;if(upright()){const L=-lim*d;if(kv.y<L)kv.y=2*L-kv.y}else{const L=-lim*d;if(kv.x<L)kv.x=2*L-kv.x}b.copy(kv).applyMatrix4(c.matrixWorld)}
let shotD=12;let swing=0,shotW=9;
const SPIN={'Centre wheel':.2,'Centre pinion':.2,'Third wheel':-.75,'Third pinion':-.75,'Fourth wheel':2.4,'Fourth pinion':2.4,'Turning wheel':-1.2,'Winding wheel':1,'Crown':0};
const HAND={'Hour hand':0,'Minute hand':0,'Seconds hand':0};
/* pivots: wheels turn about their own axle, hands about the middle */
P.forEach(p=>{p.pv=p.on||[p.c[0],p.c[1]];if(/Hour hand|Minute hand|Gold weight|Heavy gold rim|Centre/.test(p.n))p.pv=[0,0];if(p.n==='Seconds hand')p.pv=P.find(q=>q.n==='Fourth pinion').c;if(p.n.startsWith('Fourth'))p.pv=P.find(q=>q.n==='Fourth pinion').c;if(p.n.startsWith('Third'))p.pv=P.find(q=>q.n==='Third pinion').c});
/* the time in Cairo */
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'numeric',minute:'numeric',second:'numeric',hour12:false}),spoken=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',hour:'numeric',minute:'2-digit'});let sec=0,secAt=-1e9,said='';
const wrap=x=>x-TAU*round(x/TAU);
function hands(k,now){if(now-secAt>20000){const[h,m,s]=clock.format(new Date()).split(':').map(Number);sec=(h%12)*3600+m*60+s+new Date().getMilliseconds()/1000;secAt=now}const s=sec+(now-secAt)/1000,st=floor(s*5)/5;HAND['Hour hand']=-k*wrap(s/43200*TAU-(10+9/60)/12*TAU);HAND['Minute hand']=-k*(wrap(s/3600*TAU-9/60*TAU)+(1-k)*TAU);HAND['Seconds hand']=-k*wrap(st/60*TAU-.62*TAU);
 const z=spoken.format(new Date());if(z!==said){said=z;$('cairo').textContent=`It’s ${z} in Cairo.`}}
/* ------------------------------------------------ light and colour */
const css=c=>`rgb(${c.map(v=>round(v*255)).join()})`,lin=v=>v**2.2,SKY={dusk:[1,.42,.20],moon:[.42,.60,1],sun:[1,.70,.40]};let bg=[0,0,0],dark=0,darkT=0,lastBg='',lx=0,ly=0,mx=0,my=0;
function light(u,t){const night=max(bump(u,10.75,11.1,11.75,12.05),dark),fly=bump(u,3.3,3.7,5.2,5.6),sea=bump(u,-.1,.2,.72,1.0)*(1-invK),arc=bump(u,.8,1.1,1.7,2.0)*(1-invK),tray=bump(u,1.95,2.35,3.15,3.5),tour=ez(invK),L=1-night*.965,mxr=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
 let rm=mxr([.022,.021,.022],[.012,.021,.038],sea*(1-night));rm=mxr(rm,[.05,.048,.047],tour);
 const moon=.45*max(bump(u,-.1,.25,.75,1.05),bump(u,3.3,3.8,5.1,5.5)*.8,bump(u,5.3,5.8,6.6,7)*.9)*(1-invK),dusk=0,sun=0,W=w.deskM&&w.deskM.uniforms.win.value;
 if(W){const c=[0,1,2].map(i=>SKY.dusk[i]*dusk*3.2+SKY.moon[i]*moon*2.6+SKY.sun[i]*sun*24);W.set(...c,0);const o=w.deskM.uniforms.wo.value;if(sun>0)o.set(mix(-26,-9,sun)+lx*.6,-3,.42);else if(moon>.01)o.set(mix(4,-6,clamp(u/6))-3+12*span(u,3,4),-4,.30);else o.set(-7+u*4,-6,.55)}
 rm=mxr(rm,[.030,.045,.085],moon);rm=mxr(rm,[.10,.066,.040],sun);w.U.room.value.set(...rm);w.U.floorc.value.set(rm[0]*.35,rm[1]*.33,rm[2]*.32);w.U.night.value=night;const dawn=u<.4?ez(birth*1.25):1;w.U.toneMappingExposure.value=1.95+1.0*max(span(u,11.9,12.4),first(u))+.15*(1-span(u,3.3,3.6))+.35*fly+(1.1*openK+2.4*backK)*(1-night);
 /* a studio for black watches: one big soft sheet high on the left, long thin strips that draw a clean line along every edge, warm light from behind */
 const ox=lx*4+sin(t*.35)*.8+2.6*sin(u*1.9),oy=ly*3,key=mxr(mxr([1,.95,.88],[.66,.80,1],moon),[1,.84,.62],sun),warm=[1,.64,.36],big=max(tour,tray);w.ls=1+2.2*tour+.9*tray;w.far=30+60*tour+24*tray;w.soft=mix(.34,.16,big);
 w.light(0,-6+ox,10+oy,8.5,8,6.5,mix(6.2,5.0,sea)*mix(1,1.25,big)*L,key);w.light(1,2.5+ox*.6,5,14,10,3.2,1.9*L,[1,.98,.96]);if(big>.01)w.light(1,mix(2.5,9,big)+ox*.6,mix(5,13,big),mix(14,8,big),mix(10,17,big),mix(3.2,13,big),mix(1.9,2.1,big)*L,[1,.97,.94]);w.light(2,ox*.5-1.5,-10.5,.6,7,5.2,3.6*L,[1,.90,.80]);w.light(3,0,11,-1.5,13,2.2,8*L,[1,.97,.93]);
 w.light(4,9.5,1.5+oy,4,1.1,12,13*L,[.95,.97,1]);w.light(5,-10,-.5+oy,2.5,1,11,(11+9*dusk+14*sun)*L,mxr([1,.97,.93],warm,max(sea,arc*.7,fly*.6,dusk,sun*.8)));
 w.light(6,4,-8,8,8,1.2+4*max(openK,backK),(1.5+1.2*max(openK,backK))*L,warm);w.light(7,-11,3,-7,3,14,3*L,warm);w.light(8,9,4,-8,3,12,3*L,[.9,.95,1]);
 w.light(9,mix(-7,mx*7,lamp),mix(7.5,my*5,lamp),mix(9,8.5,lamp),mix(1.5,2.2,lamp),mix(1.5,2.2,lamp),mix(24*L,night>.5?5:18,lamp),lamp>.5?[1,.88,.72]:[1,.95,.88]);
 const home=u>12.25,E=w.mE&&w.mE.uniforms;w.reach=u<4?mix(mix(10.5,15,tray),mix(27,15,ez(invK)),tour):mix(6.8,10.5,1-span(u,9.2,9.7));if(home)w.reach=10;w.reach=mix(w.reach,10,first(u));
 if(E){w.U.toneMappingExposure.value*=.35+.65*dawn;E.glow.value=.09+.05*night;const tb=0;E.halo.value.set(haloX,haloY,(.25+.75*dawn)*(1-night)*(1+.5*tray));E.dof.value.set(phone?0:tb*(1-max(openK,backK)),shotD*mix(1.12,1.22,u>12?1:0),shotD*.9)}}
let lamp=0;
/* ------------------------------------------------ fingers */
let yaw=0,pit=0,vy=0,hold=null,held=null,lastTap=0;const cv=$('watch');
cv.addEventListener('pointerdown',e=>{hold={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),mv:0};if(e.pointerType==='mouse')cv.setPointerCapture(e.pointerId);$('stage').classList.add('held')});
addEventListener('pointermove',e=>{mx=e.clientX/W*2-1;my=1-e.clientY/H*2;if(e.pointerType==='mouse')lampT=1;if(!hold)return;const dx=e.clientX-hold.x,dy=e.clientY-hold.y;hold.mv=max(hold.mv,hypot(e.clientX-hold.x0,e.clientY-hold.y0));yaw-=dx*.38*(900/max(600,W));vy=-dx*.38;if(e.pointerType==='mouse')pit=clamp(pit+dy*.2,-50,50);hold.x=e.clientX;hold.y=e.clientY},{passive:true});
let lampT=0;document.documentElement.addEventListener('pointerleave',()=>lampT=0);
const up=e=>{if(!hold)return;const h=hold;hold=null;$('stage').classList.remove('held');if(e.type==='pointerup'&&h.mv<9&&performance.now()-h.t<500)tap(e.clientX,e.clientY)};addEventListener('pointerup',up);addEventListener('pointercancel',up);
function tap(x,y){if(!ready)return;const pad=phone?9:4;let i=-1;for(const[dx,dy]of[[0,0],[pad,0],[-pad,0],[0,pad],[0,-pad]]){const k=w.pick(x+dx,y+dy);if(k>=0){i=k;break}}
 const n=i>=1000?(TS&&TOOLS[TS[i-1000].k]?TS[i-1000]:null):P[i];if(i<0||!n||n===held||n.grab>.3){drop();return}drop();if(fault)unfault();held=n;const[h,l]=n.k?TOOLS[n.k]:about(n.n);$('card').hidden=false;$('card').querySelector('h3').textContent=h;$('card').querySelector('p').textContent=l;document.body.classList.add('holding');tick2(2600,.2)}
function drop(){held=null;$('card').hidden=true;document.body.classList.remove('holding')}$('shut').onclick=drop;
$('look').onclick=()=>trip(1);$('tback').onclick=()=>trip(0);$('tnext').onclick=()=>{drop();show(inv+1)};$('tprev').onclick=()=>{drop();show(inv-1)};addEventListener('keydown',e=>{if(!invT)return;if(e.key==='ArrowRight')show(inv+1);if(e.key==='ArrowLeft')show(inv-1);if(e.key==='Escape')trip(0)});
/* ------------------------------------------------ the bench */
const FAULTS=[['It stopped','Mainspring','Wind it first. If it still won’t go, the mainspring may have snapped. It is the coil that drives everything else.','The mainspring'],['It runs slow','Third wheel','Oil dries out after five to ten years, and the wheels start to drag. It needs cleaning and fresh oil.','The wheels and their oil'],['It runs fast','Balance spring','A magnet can make the coils of this spring stick together. A watchmaker can take the magnetism out.','The balance spring'],['The glass is cracked','Glass','Stop wearing it until the glass is replaced. Dust and water get in through a crack.','The glass'],['It rattles','Gold weight','Something has come loose inside. Here it could be the weight that winds the watch.','A loose screw or weight']];
let fault=null,again=null,touched=0,settle=0;FAULTS.forEach(f=>{const e=f.e=document.createElement('button');e.textContent=f[0];e.setAttribute('aria-pressed',false);e.onclick=()=>{if(fault===f){touched=1;unfault()}else pick(f,e)};$('faults').append(e)});
function unfault(){fault=null;drop();openT=0;for(const e of $('faults').children)e.setAttribute('aria-pressed',false);$('why').textContent='Pick one and this watch shows you where to look.';$('take').hidden=true;$('note').hidden=true}
function pick(f,e){unfault();fault=f;e.setAttribute('aria-pressed',true);$('why').textContent=f[2];$('take').hidden=false;held=P.find(p=>p.n===f[1]);openT=.62;document.body.classList.add('holding');tick2(2600,.2)}
$('take').onclick=()=>{if(!fault)return;$('nwhat').textContent=fault[0];$('nwhere').textContent=fault[3];$('nday').textContent=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});$('note').hidden=false};$('nshut').onclick=()=>{$('note').hidden=true};
/* the note, ready to send to anyone */
$('ncopy').onclick=async()=>{const s=`Papazian, Attaba Square, Cairo\n${$('nwho').value?`Whose watch: ${$('nwho').value}\n`:''}What it does: ${$('nwhat').textContent}\nWhere to look: ${$('nwhere').textContent}\nWritten: ${$('nday').textContent}`;let ok=0;try{await navigator.clipboard.writeText(s);ok=1}catch{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;top:0;opacity:0';document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch{}a.remove()}$('ncopy').textContent=ok?'Copied':'Could not copy';setTimeout(()=>$('ncopy').textContent='Copy the note',1800)};
const pull=$('pull');pull.oninput=()=>{openT=pull.value/100;drop()};
$('dark').onclick=()=>{darkT=darkT?0:1;$('dark').setAttribute('aria-pressed',!!darkT);$('dark').textContent=darkT?'Lights on':'Lights off'};
let winding=0;const wb=$('wind');for(const k of['pointerdown','keydown'])wb.addEventListener(k,e=>{if(k==='keydown'&&!/^( |Enter)$/.test(e.key))return;winding=1;wb.classList.add('go2')});for(const k of['pointerup','pointercancel','pointerleave','keyup','blur'])wb.addEventListener(k,()=>{winding=0;wb.classList.remove('go2')});wb.oncontextmenu=e=>e.preventDefault();
/* a name on the back: gold letters round the ring */
const ec=document.createElement('canvas');ec.width=ec.height=1024;const et=new T.CanvasTexture(ec);et.anisotropy=4;let backT=0,backK=0,ring;
function engrave(s){const c=ec.getContext('2d'),R=1.84;c.clearRect(0,0,1024,1024);c.save();c.translate(512,512);c.fillStyle='#f3c3a4';c.font=`${s.length>16?64:74}px Newsreader,serif`;c.textAlign='center';c.textBaseline='middle';const r=512*1.662/R,wd=[...s].map(q=>c.measureText(q).width+4),tot=wd.reduce((a,b)=>a+b,0);let an=-tot/2/r;[...s].forEach((q,i)=>{const m=an+wd[i]/2/r;c.save();c.rotate(m);c.translate(0,-r);c.fillText(q,0,0);c.restore();an+=wd[i]/r});c.restore();et.needsUpdate=true}
function makeRing(){const R=1.84,g=new T.PlaneGeometry(2*R,2*R);ring=new T.Mesh(g,new T.MeshBasicMaterial({map:et,color:0xffffff,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));ring.rotation.y=PI;ring.renderOrder=4;ring.userData.nopick=1;ring.frustumCulled=false;const h=new T.Group();h.add(ring);w.scene.add(h);ring.host=h;ring.position.z=-.712}
$('name').onclick=()=>{const o=$('engrave').hidden;$('engrave').hidden=!o;$('name').setAttribute('aria-expanded',o);backT=o?1:0;pull.value=0;openT=0;drop();if(o)setTimeout(()=>$('who').focus({preventScroll:true}),50)};
$('who').oninput=()=>engrave($('who').value);$('engrave').onsubmit=e=>{e.preventDefault();$('who').blur();$('engrave').hidden=true;$('name').setAttribute('aria-expanded',false);setTimeout(()=>backT=0,1600)};
/* ------------------------------------------------ sound, only when asked for */
let A=null,loud=false,wind=null,uWas=0,tickAt=0;
function tick2(f,v,len=.09){if(!A||!loud)return;const t=A.currentTime,o=A.createOscillator(),g=A.createGain(),b=A.createBufferSource(),B=A.createBuffer(1,A.sampleRate*.03|0,A.sampleRate),d=B.getChannelData(0),h=A.createBiquadFilter(),n=A.createGain();for(let i=0;i<d.length;i++)d[i]=(random()*2-1)*(1-i/d.length)**5;b.buffer=B;h.type='bandpass';h.frequency.value=f*1.6;n.gain.value=v*1.6;b.connect(h).connect(n).connect(A.destination);b.start(t);o.frequency.value=f;g.gain.setValueAtTime(v*.35,t);g.gain.exponentialRampToValueAtTime(1e-4,t+len);o.connect(g).connect(A.destination);o.start(t);o.stop(t+len)}
function air(v,on){if(!wind){const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=b.getChannelData(0);let q=0;for(let i=0;i<d.length;i++){q=q*.985+(random()*2-1)*.015;d[i]=q*6}const s=A.createBufferSource(),l=A.createBiquadFilter(),g=A.createGain();s.buffer=b;s.loop=true;l.type='bandpass';l.frequency.value=260;g.gain.value=0;s.connect(l).connect(g).connect(A.destination);s.start();wind={g,l}}wind.g.gain.setTargetAtTime(loud?on*(.05+.3*v):0,A.currentTime,.18);wind.l.frequency.setTargetAtTime(220+520*v,A.currentTime,.2)}
$('sound').onclick=()=>{loud=!loud;if(loud){A||=new(window.AudioContext||webkitAudioContext);A.resume()}$('sound').textContent=loud?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',loud)};
const LAND=P.map(p=>p.when[0]+p.when[1]*.95).sort((a,b)=>a-b);
/* ------------------------------------------------ size, speed */
let warm=0;
function size(force){const r=$('stage').getBoundingClientRect();if(!force&&phone&&r.width===W)return;W=r.width;H=r.height;w.dpr=min(devicePixelRatio||1,2,Math.sqrt((phone?1.1e6:1.9e6)/(W*H)));w.size(W,H);w.mE.uniforms.tall.value=upright()?1:0;$('road').style.height=(TOT+1)*H+'px'}
addEventListener('resize',()=>{const u=scrollY/H,in_=u<TOT;size();if(in_&&abs(u-scrollY/H)>.01)scrollTo(0,u*H)});
/* how long the graphics chip really needs is measured. While the page moves it draws a little smaller, when it rests it draws sharper. The sizes are all kept ready, so nothing stops to change */
const gl=w.r.getContext(),tq=gl.getExtension('EXT_disjoint_timer_query_webgl2'),cost=[],qs=[];let qi=0,fps=60,swap=0,rest=0,late=0;
const timed=f=>{if(!tq||qs.length>5||document.hidden)return f();const q=gl.createQuery();gl.beginQuery(tq.TIME_ELAPSED_EXT,q);f();gl.endQuery(tq.TIME_ELAPSED_EXT);qs.push([q,w.lev])};
function learn(l,ms){cost[l]=cost[l]===undefined?ms:cost[l]+(ms-cost[l])*(ms>cost[l]?.2:.06);const A=w.LV[l]**2;for(let i=0;i<w.LV.length;i++)if(i!==l){const g=cost[l]*(.3+.7*w.LV[i]**2/A);cost[i]=cost[i]===undefined?g:cost[i]+(g-cost[i])*.02}}
function judge(dt,now,moving){if(dt>.25)return;fps+=(1/dt-fps)*.06;while(qs.length&&gl.getQueryParameter(qs[0][0],gl.QUERY_RESULT_AVAILABLE)){const[q,l]=qs.shift();if(!gl.getParameter(tq.GPU_DISJOINT_EXT))learn(l,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)}
 late+=((dt>.0205?1:0)-late)*.08;if(!tq)learn(w.lev,late>.3?dt*1000:8);
 rest=moving?0:rest+dt;const cap=rest>.5?15:11;if(now-swap>(rest>.5?900:250)&&cost[0]!==undefined){let l=0;while(l<w.LV.length-1&&cost[l]>cap*(l<w.lev?.86:1))l++;if(late>.45&&l<=w.lev)l=min(w.LV.length-1,w.lev+1);if(l!==w.lev){w.level(l);swap=now;late*=.5}}
 if(tag)tag.textContent=`${round(fps)} fps, ${(cost[w.lev]||0).toFixed(1)} ms, size ${w.LV[w.lev]}`}
let tag=null;addEventListener('keydown',e=>{if(e.key==='`'){if(tag){tag.remove();tag=null}else{tag=document.createElement('b');tag.style='position:fixed;left:30%;top:30px;z-index:9;color:#fff;font:600 20px sans-serif';document.body.append(tag)}}});
/* ------------------------------------------------ every frame */
/* the page may be thrown, the watch is not: it follows with its own weight, and its speed has a ceiling */
let cur=0,curV=0,t0=0,on='',done=false;const say=Object.keys(SAY).map(k=>[$('s-'+k),...SAY[k]]);
function frame(ms){requestAnimationFrame(frame);const dt=min(.05,(ms-t0)/1000),real=(ms-t0)/1000;t0=ms;const t=ms/1000,goal=min(scrollY/H,TOT+.6);if(calm||scrollY>(TOT+1)*H){cur=goal;curV=0}else for(let h=min(.1,real);h>0;h-=.008){const e=min(h,.008),d=goal-cur,cap=1.5+.34*max(0,abs(d)-2);curV+=(clamp(d*(phone?6.5:5),-cap,cap)-curV)*(1-exp(-e*(phone?26:20)));cur+=curV*e}if(abs(goal-cur)<2e-4&&abs(curV)<.004){cur=goal;curV=0}const u=min(cur-OFF,END);
 let rd=0;for(const[e,a,z]of say){const o=!invT&&abs(curV)<3&&(birth>.02||e.id!=='s-fix')&&u>=a&&u<=z&&!(held&&upright()&&!fault)&&!(openT>.04&&e.id==='s-now'&&!upright());if(e.on!==o){e.on=o;e.classList.toggle('on',o)}if(o)rd=1}$('s-tools').classList.toggle('on',!!invT&&!(held&&upright()));if(invT)rd=1;{const R=!invT&&!upright()&&(u>.9&&u<2||u>9.7&&u<10.85)?1:0;if(R!==flip&&veil<.06)flip=R;if(R!==flip)rd=0;w.mE.uniforms.flip.value=flip}veil+=(rd-veil)*(1-exp(-dt*(rd?6:11)));w.mE.uniforms.veil.value=veil;if(invT&&abs(scrollY-invY)>.12*H)trip(0);invK+=(invT-invK)*(1-exp(-dt*4.2));if(abs(invT-invK)<.001)invK=invT;invI+=(inv-invI)*(1-exp(-dt*5));
 const home=u>12.25,top0=u<-.2;if(!top0&&fault){again=fault;unfault()}if(top0&&!fault&&birth===1&&!held&&!hold&&!touched){const f=again||FAULTS[2];if((settle+=dt)>(again?.25:.5)){settle=0;pick(f,f.e)}}else if(top0)settle=0;if(home!==done){done=home;$('bench').classList.toggle('on',home);$('bench').inert=!home;if(!home){pull.value=0;if(!fault)openT=0;darkT=0;backT=0;$('dark').setAttribute('aria-pressed',false);$('dark').textContent='Lights off';$('engrave').hidden=true;$('name').setAttribute('aria-expanded',false)}}
 document.body.classList.toggle('gone',scrollY>.12*H||birth<1);const past=scrollY>(TOT+.94)*H;if(past!==frame.p){frame.p=past;document.body.classList.toggle('past',past);document.documentElement.style.setProperty('--hink','')}
 const top=(TOT+1)*H-scrollY;if(top<60)header(scrollY);else if(hd){hd='';const h=document.querySelector('header').style;h.setProperty('--hink','var(--ink)');h.setProperty('--hbg','var(--bg)')}
 if(top<-40){$('stage').style.visibility='hidden';return}$('stage').style.visibility='';
 const f=1-exp(-dt*5);dark+=(darkT-dark)*f;openK+=(openT-openK)*(1-exp(-dt*9));backK+=(backT-backK)*(1-exp(-dt*3.2));lamp+=(lampT-lamp)*(1-exp(-dt*3));lx+=(mx-lx)*(1-exp(-dt*3));ly+=(my-ly)*(1-exp(-dt*3));wound+=((winding?1:0)-wound)*(1-exp(-dt*1.6));
 if(!hold){yaw+=vy*dt*30;vy*=exp(-dt*4);const s=home&&openK<.01?.25:1.1;yaw*=exp(-dt*s);pit*=exp(-dt*s)}
 alive=span(u,9.3,9.7);const rate=1.6+wound*7;beat+=dt*rate*(alive>0?1:0);run+=dt*(alive*.12+wound*5);swing=sin(t*1.1)*.05*span(u,7.6,7.9)+wound*0+(swingV+=((winding?-9:0)-swingV)*dt*2,swingA+=swingV*dt);if(u>12.25)hands(span(u,12.0,12.5),ms);else hands(0,ms);
 if(ready&&warm&&birth<1)birth=calm?1:min(1,birth+dt/2.8);lean(u);if(TS&&!MX.x){}const c=camera(u);c.turn+=sin(t*.4)*2*(1-c.fly)*(1-c.tray)*(1-invK)+yaw*(1-c.fly);c.tilt=clamp(c.tilt+pit*(1-c.fly),-80,u>12.25?0:u<3.4?8:60);
 if(u>12.25||u<.1){const o=ez(openK),F=u<.1?1:0;c.turn=mix(c.turn,344-62+yaw,o);c.w*=mix(1,upright()?1.75:mix(1.85,1.9,F),o);c.fx=mix(c.fx,upright()?.5:mix(.43,.69,F),o);if(upright())c.roll+=38*o;c.tilt=mix(c.tilt,-4,o);c.turn-=mix(0,176,ez(backK));c.w*=mix(1,1.14,ez(backK));if(upright()){const g=u<.1?first(u):1;const tx=F?$('s-fix').offsetTop:0,sz=F?clamp(222/max(90,tx-62)*W/390,.7,2.3):max(1,780/H);c.w*=mix(1,.832*mix(1.72,1,F?o:1)*sz,g);c.fy=mix(c.fy,F?(62+tx)/2/H:.31,g)}}
 shotW=c.w*(upright()?1.6:1);w.yaw=c.turn*PI/180;{haloX=c.fx;haloY=1-c.fy;const k=1-span(u,5.2,5.6);w.lo=(w.lo||new V()).set(...c.at).multiplyScalar(k)}light(u,t);w.shoot(c);w.cam.updateMatrixWorld();shotD=c.dist;w.deskAt=c.tb2;tools(u,t);lim=u>5.4&&u<10||birth<1&&u<.4?(upright()?(.56-c.fy)*c.w*H/W:max(.5,(c.fx-.47)*c.w)):null;if(c.fx<.6&&!upright())lim=null;P.forEach(p=>{p.grab=clamp(p.grab+(p===held?dt/.85:-dt/.7),0,1);p.gl=p===held?.12*p.grab:0;place(p,u,t)});
 if(ring){const i=P.findIndex(p=>p.n==='Case back'),p=P[i],B=w.P;ring.host.position.set(B[i*4]-p.c[0],B[i*4+1]-p.c[1],B[i*4+2]-p.c[2]);ring.visible=!!$('who').value&&u>12.25;}
 if(ready){if(!warm)prewarm();timed(()=>w.draw());if(!document.hidden)judge(real,ms,abs(goal-cur)>.0015||invK>0&&invK<1)}
 if(A){const v=min(1,abs(u-uWas)/max(dt,.01)/2.2);air(v,max(bump(u,3.9,4.2,5.4,5.7),bump(u,5.4,5.7,7,7.4)));if(u>uWas&&u-uWas<.3){let n=0;for(const h of LAND)if(h>uWas&&h<=u&&n++<2)tick2(1900+random()*900,.13,.15)}if(alive>.5){const b2=floor(beat*2);if(b2!==tickAt){tickAt=b2;tick2(b2%2?3300:3900,.09,.035)}}}uWas=u}
/* everything is drawn once before the curtain opens, so nothing has to be prepared while you scroll */
function prewarm(){warm=1;const b=w.bench,l=w.lev;w.bench=w.nocull=w.still=true;const E=w.mE.uniforms.dof.value,x=E.x;E.x=1;for(let i=0;i<w.LV.length;i++){w.level(i);w.draw()}const s=w.pick(W/2,H/2);E.x=x;w.level(l);w.bench=b;w.nocull=w.still=false;requestAnimationFrame(()=>document.body.classList.add('up'))}
let haloX=.5,haloY=.5,veil=0,flip=0,vh='',swingV=0,swingA=0,hd='';function header(){const y=40;for(const s of document.querySelectorAll('#after>section')){const r=s.getBoundingClientRect();if(r.top<=y&&r.bottom>y){const c=getComputedStyle(s).color;if(c!==hd){hd=c;const h=document.querySelector('header').style;h.setProperty('--hink',c);h.setProperty('--hbg',getComputedStyle(s).backgroundColor)}return}}}
for(const a of document.querySelectorAll('header a,.do a,.btn.two'))a.onclick=e=>{e.preventDefault();const q=a.getAttribute('href').slice(1);const y=a.dataset.u?(+a.dataset.u+OFF)*H:q==='top'?0:$(q).getBoundingClientRect().top+scrollY;scrollTo({top:y,behavior:abs(y-scrollY)>3*H?'instant':'smooth'});if(abs(y-scrollY)>3*H){cur=min(y/H,TOT);curV=0}};
window.__={w,trip,show,cost,get names(){return TOOL.map(q=>q.k)},P,CAM,go:u=>{scrollTo(0,(u+OFF)*H);cur=u+OFF;curV=0},SL,st:()=>({u:cur-OFF,dpr:w.dpr,held:held?.n,open:openK,yaw})};
size(true);requestAnimationFrame(frame);const get=n=>w.load().then(()=>{makeRing();ready=true}).catch(()=>{if(n)setTimeout(()=>get(n-1),2500)});get(3);