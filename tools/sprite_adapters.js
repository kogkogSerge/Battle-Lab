// Адаптеры спрайтов: как рисунок с концепта двигается в бою.
// Каждый блок «//@@ имя» вставляется сборщиком (tools/build_sprites.py) внутрь модуля этого бойца,
// после кода рисования со страницы concepts/<имя>-anim.html — поэтому здесь доступны её функции и данные.
// В блоке задаются: init(u) — состояние анимации бойца, step(u,A,dt,t) — пружины и фазы от состояния в бою,
// params(u,A,t) — снимок позы (берётся 12 раз в секунду, ступеньками), render(o,u,A) — сам рисунок.
// A.v — скорость вперёд в единицах эскиза в секунду, A.acc — её изменение.

//@@ amoeba
const NJ=SPOTS.length+2+RINGS.length;
function init(){return{str:0,sv:0,sy:1,syv:0,slosh:0,slv:0,mouth:.08,bump:0,bx:0,dg:0,jel:Array.from({length:NJ},()=>({ox:0,oy:0,vx:0,vy:0,a:0,av:0}))}}
function step(u,A,dt,t){let strT=0,syT=1+.015*Math.sin(t*2.2),mouthT=.08;
 // ползёт рывками: вытянулась — подтянулась (в бою двигается, только пока тянется)
 const gate=u.walking?(u.gate||0):0;strT=.22*gate;syT-=.05*gate;
 // укус: молча замахнулась — и вдруг огромная пасть, захлоп
 if(u.atkT>0){const k=1-u.atkT/.3;if(k<.5){mouthT=.12;syT=1.12;strT=-.06}else{mouthT=.12;strT=.26;syT=.92}}
 // проглотила: комок проходит по телу и остаётся внутри, пока переваривается
 if(u.dig){if(!A.dgOn){A.dgOn=1;A.dg=0}A.dg+=dt;const k=Math.min(1,A.dg/1.3);A.bump=Math.max(.5,Math.sin(Math.min(1,k*1.4)*Math.PI*.5));A.bx=lerp(240,-40,ease(k))*(u.f||1)}
 else{A.dgOn=0;A.bump=Math.max(0,A.bump-dt*3)}
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.syv-=3;A.slv+=(Math.random()<.5?-1:1)*600}}else A.hurt=0;
 A.sv+=(-80*(A.str-strT)-9*A.sv)*dt;A.str+=A.sv*dt;
 A.syv+=(-120*(A.sy-syT)-10*A.syv)*dt;A.sy=clamp(A.sy+A.syv*dt,.8,1.22);
 const vx=clamp(A.v,-800,800),sloT=-vx*.25-A.sv*60;A.slv+=(-50*(A.slosh-sloT)-5*A.slv)*dt;A.slosh+=A.slv*dt;
 A.jel.forEach((q,i)=>{const lag=.55+.5*((i*37)%10)/10,tx=A.slosh*lag+Math.sin(t*(.45+.07*(i%5))+i*1.7)*16,ty=Math.cos(t*(.38+.06*(i%4))+i*2.3)*12-(A.sy-1)*80*lag;
  q.vx+=(-(14+3*(i%4))*(q.ox-tx)-2.2*q.vx)*dt;q.vy+=(-(16+3*(i%3))*(q.oy-ty)-2.2*q.vy)*dt;q.ox+=q.vx*dt;q.oy+=q.vy*dt;
  q.av+=(-(10)*q.a+q.vx*.0016-1.5*q.av)*dt;q.a+=q.av*dt});
 A.mouth=mouthT>A.mouth?lerp(A.mouth,mouthT,Math.min(1,dt*30)):lerp(A.mouth,mouthT,Math.min(1,dt*34))}
function params(u,A,t){return{t,st:A.str,sy:A.sy,sx:1/Math.sqrt(A.sy),sl:A.slosh*.3,mouth:A.mouth,bump:A.bump,bx:A.bx,jel:A.jel.map(q=>({ox:q.ox,oy:q.oy,a:q.a}))}}
function render(o){drawAmoeba(o)}
SPR.amoeba=_sp.make({COL,K:.062,H:880,init,step,params,render,setG,setLW,setTurn});
// приманка: оторванный кусок амёбы, дрожит, как кисель
SPR.decoy=_sp.make({COL,K:.1,H:180,init:()=>({}),step(){},params:(u,A,t)=>({t}),render:o=>blob(0,-70,105,o.t),setG,setLW,setTurn});

//@@ paramecium
const STRIDE=130,LIFT=50,VRUN=520,SF=.55,FREQ=VRUN*SF/STRIDE;
function init(u){return{sting:-1,pcd2:u.cd2||0,ph:0,wvT:0,lean:0,lv:0,sq:0,sqv:0,str:0,strv:0,slx:0,sly:0,svx:0,svy:0,drag:0,fl:0,mo:0,hitAt:-9,threads:[],blinkAt:2+Math.random()*3,
 el:Array.from({length:9},(_,i)=>({x:0,y:0,vx:0,vy:0,k:40+(i*29)%75,c:3.5+(i%3)*1.8,f:.026+(i%4)*.008}))}}
function legsNow(A,t){const vL=A.v,v=Math.abs(vL),wv=v/VRUN,rate=FREQ*Math.min(2.2,Math.max(1,wv/1.4)),sv=clamp(vL*SF/rate,-STRIDE*1.4,STRIDE*1.4),hk=(t-A.hitAt)/.3;
 return LEGS.map((L,i)=>{const fx=L[L.length-1][0],p=((A.ph+(-(fx/600)*.62))%1+1)%1;let r,l=0;
  if(p<SF)r=sv*(.5-p/SF);else{const q=(p-SF)/(1-SF);r=sv*(-.5+ease(q));l=Math.sin(Math.PI*q)*LIFT*Math.min(1,wv*1.6)}
  if(hk>0&&hk<1)l+=Math.sin(Math.PI*hk)*(i%2?30:12);return{r,lift:l}})}
function step(u,A,dt,t){const v=Math.abs(A.v),wv=v/VRUN,run=Math.min(1.5,wv);
 A.ph+=FREQ*Math.min(2.2,Math.max(1,wv/1.4))*dt;A.wvT+=dt*(2.2+6*Math.min(1.5,wv));
 let leanT=.015*Math.sin(t*1.3)+.05*Math.min(1,run)*Math.sign(A.v),sqT=0,strT=.35*Math.min(1,run),dragT=Math.min(1,run)*Math.sign(A.v||1),moT=0;
 // налёт: на подлёте пасть распахивается — укус-захлоп
 if(u.atkT>0){const k=1-u.atkT/.3,fd=u.f||1;if(k<.45){moT=2;leanT=.12*fd;strT=1;dragT=1.3*fd}else{moT=0;leanT=.05*fd;if(!A.bit){A.bit=1;A.sqv+=10;A.lv+=1.4*fd}}}else A.bit=0;
 // кто ударил вплотную — сжалась и выстрелила стрекательными нитями
 const cd2=u.cd2||0;if(cd2>A.pcd2+1){A.sting=0;A.fired=0}A.pcd2=cd2;
 if(A.sting>=0){A.sting+=dt;const k=A.sting;if(k<.18){sqT=.9;A.fl=Math.max(A.fl,.6)}
  else if(!A.fired){A.fired=1;A.sqv-=16;A.fl=1.3;
   for(let i=0;i<18;i++){const j=Math.floor(BODY.length*(.02+i/18*.96)),a=BODY[(j+BODY.length-1)%BODY.length],b=BODY[(j+1)%BODY.length],p=BODY[j];let nx=b[1]-a[1],ny=-(b[0]-a[0]);const m=Math.hypot(nx,ny);nx/=m;ny/=m;if((p[0]-CX)*nx+(p[1]-CY)*ny<0){nx=-nx;ny=-ny}
    if(ny>.6)continue;const sp=900+Math.random()*400;A.threads.push({x:p[0]+nx*30,y:p[1]+ny*30,vx:nx*sp,vy:ny*sp,t:0,a:Math.atan2(ny,nx)})}}
  if(k>1)A.sting=-1}
 for(const th of A.threads){th.t+=dt;const dr=Math.exp(-dt*5);th.vx*=dr;th.vy=th.vy*dr+1400*dt*Math.min(1,th.t*2);th.x+=th.vx*dt;th.y+=th.vy*dt;th.a=lerp(th.a,Math.atan2(th.vy,th.vx),Math.min(1,dt*4))}
 A.threads=A.threads.filter(th=>th.t<1);
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.lv+=(Math.random()<.5?-1:1)*2.2;A.sqv+=9;A.fl=1;A.hitAt=t}}else A.hurt=0;
 // содержимое плещется по инерции: у каждого элемента своя пружина
 const ax=clamp(A.acc,-60000,60000);
 A.svx+=(-70*A.slx-7*A.svx-ax*.035)*dt;A.slx=clamp(A.slx+A.svx*dt,-45,45);
 for(const e of A.el){e.vx+=(-e.k*e.x-e.c*e.vx-ax*e.f)*dt;e.x=clamp(e.x+e.vx*dt,-50,50);e.vy+=(-e.k*e.y-e.c*e.vy)*dt;e.y=clamp(e.y+e.vy*dt,-38,38)}
 A.lv+=(-120*(A.lean-leanT)-11*A.lv)*dt;A.lean+=A.lv*dt;
 A.sqv+=(-150*(A.sq-sqT)-10*A.sqv)*dt;A.sq=clamp(A.sq+A.sqv*dt,-.6,1.1);
 A.strv+=(-110*(A.str-strT)-10*A.strv)*dt;A.str+=A.strv*dt;
 A.drag+=(dragT-A.drag)*Math.min(1,dt*8);A.fl=Math.max(0,A.fl-dt*1.6);
 A.mo+=(moT-A.mo)*Math.min(1,dt*(moT>A.mo?30:36));
 if(t>A.blinkAt+.14)A.blinkAt=t+2.5+Math.random()*2.5}
function params(u,A,t){const run=Math.min(1.5,Math.abs(A.v)/VRUN),bl=t>A.blinkAt&&t<A.blinkAt+.14?.12:1;
 return{t,lean:A.lean,sq:A.sq,str:A.str,bx:0,by:0,wave:.2+.08*run,waveT:A.wvT,drag:A.drag,fl:A.fl,slx:A.slx,sly:A.sly,blink:bl,mo:A.mo,
  el:A.el.map(e=>({x:e.x,y:e.y})),air:0,mdir:Math.sign(A.v||1),wig:5+6*run,wigW:2+8*run,legs:legsNow(A,t),threads:A.threads.map(th=>({...th}))}}
function render(o){
 // стрекательные нити — за телом, вылетают из-под края
 for(const th of o.threads){const f=th.t<.75?1:1-(th.t-.75)/.25,Ln=105,dx=Math.cos(th.a)*Ln,dy=Math.sin(th.a)*Ln;g.globalAlpha=f;g.beginPath();g.moveTo(th.x-dx,th.y-dy);g.lineTo(th.x,th.y);strokeNow(LWR*1.5);g.beginPath();g.arc(th.x,th.y,8,0,TAU);g.fillStyle=COL.light;g.fill();g.lineWidth=LWR;g.stroke();g.globalAlpha=1}
 drawPara(o)}
SPR.param=_sp.make({COL,K:.058,H:900,init,step,params,render,setG,setLW,setTurn});

//@@ phage
const GRP=GROUP;
function init(){return{ph:0,by:0,bv:0,lean:0,lv:0,nd:0,pump:-1,flash:0,stab:-1,air:0,run:0,feet:LEGS.map(()=>({r:0,lift:0}))}}
function step(u,A,dt,t){let byT=8*Math.sin(t*2.4),leanT=.02*Math.sin(t*1.3),ndT=0;
 const v=Math.abs(A.v),walking=v>30&&!u.leap;A.run+=((walking?1:0)-A.run)*Math.min(1,dt*8);
 // бег тройками: одна тройка в воздухе, другая стоит
 if(walking){A.ph+=dt*Math.min(6,Math.max(2.6,v/120));const grp=Math.floor(A.ph)%2,k=A.ph%1,S=Math.sign(A.v||1)*Math.min(150,v*.2+60);
  A.feet.forEach((f,i)=>{if(GRP[i]===grp){f.r=lerp(-S/2,S/2,ease(k));f.lift=Math.sin(k*Math.PI)*38}else{f.r=S/2-S*k;f.lift=0}});byT=-12+6*Math.sin(A.ph*Math.PI*2);leanT=.04}
 else A.feet.forEach(f=>{f.r=lerp(f.r,0,Math.min(1,dt*10));f.lift=Math.min(30,Math.abs(f.r)*.8)});
 // прыжок: ноги поджаты, потом посадка — и сразу укол
 // прыжок: присел на замахе → толчок ногами, тело уходит вверх → в полёте ноги свисают вниз → приземлился на ноги и просел по инерции
 const leap=u.leapK!==undefined;A.air+=((leap?1:0)-A.air)*Math.min(1,dt*(leap?16:30));
 if(u.windT>0&&!leap)byT=-120;             // приседает перед прыжком или рывком
 if(leap)byT=u.leapK<.8?110:30;            // ноги выпрямлены, перед самой землёй чуть подбираются
 if(leap&&!A.wasLeap)A.bv+=1500;           // толчок
 if(A.wasLeap&&!leap){if(!u.leapBack)A.stab=.25;A.bv-=2600}A.wasLeap=leap; // посадка: тело по инерции проседает на согнутых ногах и пружинит обратно
 if(u.jab){if(!A.jab){A.jab=1;A.stab=.25}}else A.jab=0; // рывок: игла выставлена с первого шага разбега
 if(u.atkT>0&&!A.atk){A.atk=1;if(A.stab<0)A.stab=0}if(!(u.atkT>0))A.atk=0;
 // укол: голова наклоняется, игла выстреливает, хвост качает впрыск
 A.pump=-1;A.flash=Math.max(0,A.flash-dt*3);
 if(A.stab>=0){A.stab+=dt;const s=A.stab;
  if(s<.25){leanT=-.12*ease(s/.25);ndT=-25*ease(s/.25)}
  else if(s<.38){leanT=lerp(-.12,.28,ease((s-.25)/.13));ndT=lerp(-25,95,ease((s-.25)/.13));byT=-20}
  else if(s<1){leanT=.28;ndT=95;byT=-20;A.pump=clamp((s-.42)/.55*4.4,0,4.4);if(s<.5)A.flash=1}
  else if(s<1.25){const k=ease((s-1)/.25);leanT=lerp(.28,0,k);ndT=lerp(95,0,k)}else A.stab=-1}
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.bv+=400;A.lv+=(Math.random()<.5?-1:1)*3}}else A.hurt=0;
 A.bv+=(-140*(A.by-byT)-12*A.bv)*dt;A.by+=A.bv*dt;
 A.lv+=(-120*(A.lean-leanT)-10*A.lv)*dt;A.lean+=A.lv*dt;
 A.nd=lerp(A.nd,ndT,Math.min(1,dt*(ndT>A.nd?25:10)))}
function params(u,A){return{lean:A.lean*(u.f||1),nd:A.nd,pump:A.pump,flash:A.flash,by:-A.by,air:A.air,zU:u.zU||0,feet:A.feet.map(f=>({r:f.r,lift:f.lift}))}}
function render(o){const by=o.by;
 [1,0,2,4,3,5].forEach(i=>{const f=o.feet[i],L0=LEGS[i];const hip=[L0[0][0],L0[0][1]+by];let foot=[L0[3][0]+f.r,-f.lift]; // левая нога с высоким коленом рисуется первой — она на заднем плане, за крайней
  if(o.air>0){const hang=[L0[3][0]*.62,Math.min(150,o.zU)];foot=[lerp(foot[0],hang[0],o.air),o.zU>0?hang[1]:lerp(foot[1],0,1)]} // ступни не уходят под землю: на толчке ещё стоят, на посадке касаются первыми // в полёте ступни свисают ниже и ближе к телу — ноги вытянуты, а не поджаты
  leg(legPose(i,hip,foot),SH.legs[i])});
 g.save();g.translate(0,by);drawBody(o);g.restore()}
SPR.phage=_sp.make({COL,K:.046,H:1110,init,step,params,render,setG,setLW,setTurn});
// фажонок — тот же фаг, только маленький
SPR.mini=_sp.make({COL,K:.028,H:1110,init,step,params,render,setG,setLW,setTurn});

//@@ volvox
function init(u){return{th:0,ph:0,s:0,sv:0,q:0,qv:0,b:0,bv:0,bT:0,bAng:.76,nk:u.kids===undefined?3:Math.max(1,u.kids+1),
 kids:KID0.map(([x,y,r,hl])=>({x,y,r,hl,s:1,x0:x,y0:y,ox:0,oy:0,vx:0,vy:0,a:0,av:0}))}}
function step(u,A,dt,t){const vx=clamp(A.v,-700,700),acc=clamp(A.acc,-9000,9000);
 A.th+=vx*dt/RC;                                  // катится без проскальзывания
 const tgt=clamp(-acc*.06-vx*.05,-40,40);A.sv+=(-70*(A.s-tgt)-8*A.sv)*dt;A.s+=A.sv*dt;
 A.qv+=(-160*A.q-9*A.qv)*dt;A.q=clamp(A.q+A.qv*dt,-.2,.2);
 // сколько дочек внутри: на каждую выпущенную в бой — на одну меньше
 const want=u.kids===undefined?3:Math.max(1,u.kids+1);
 // дочь выкатилась наружу: место в оболочке пустеет, оболочка вздрагивает в её сторону
 if(want<A.nk){const k=A.kids[want];A.bAng=Math.atan2(k.y0,k.x0);A.b=90;A.bv=-900;A.qv+=4;A.nk=want}else if(want>A.nk)A.nk=want; // новая дочка подросла на месте выпущенной
 A.kids.forEach((k,i)=>{{const T=i<A.nk?1:0;if(!T){k.s=0;k.sv=0}else{k.sv=(k.sv||0)+(-200*(k.s-1)-9*(k.sv||0))*dt;k.s=Math.max(0,k.s+k.sv*dt)}} // новая дочка не возникает разом, а надувается с перелётом и пружинит до своего размера
 
  const tx=clamp(-acc*.1*(1+.35*i)-vx*.06,-45,45)+Math.sin(t*(.9+.41*i)+i*2.1)*14+Math.sin(t*(2.3+.5*i)+i)*4,
  ty=Math.sin(t*(1.2+.33*i)+i*1.3)*12+Math.cos(t*(2.7-.4*i)+i*2)*3+Math.min(25,Math.abs(acc)*.012);
  k.vx+=(-(22+7*i)*(k.ox-tx)-3.2*k.vx)*dt;k.vy+=(-(26+6*i)*(k.oy-ty)-3.2*k.vy)*dt;k.ox+=k.vx*dt;k.oy+=k.vy*dt;
  k.av+=(k.vx*.012-(7+2*i)*k.a-1.6*k.av)*dt;k.a+=k.av*dt;k.a=clamp(k.a,-.7,.7);
  const d=Math.hypot(k.ox,k.oy);if(d>48){k.ox*=48/d;k.oy*=48/d}});
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.qv+=5.5;const sg=Math.random()<.5?-1:1;A.sv+=sg*520;A.kids.forEach((k,i)=>{k.vx+=sg*(260+90*i);k.vy-=180+60*i})}}else A.hurt=0;
 A.bv+=(-120*(A.b-A.bT)-10*A.bv)*dt;A.b+=A.bv*dt;
 A.ph+=dt*(3+Math.abs(vx)/70)} // волна по ресничкам — неспешная
function params(u,A,t){const sq=A.q+.012*Math.sin(t*2.4);
 return{t,th:A.th,ph:A.ph,amp:Math.abs(A.v)>40?.6:1,sl:[A.s,Math.abs(A.s)*.15,A.s*.0025],bulge:A.b,bulgeAng:A.bAng,sq,
  kids:A.kids.map(k=>({...k}))}}
function render(o){g.save();g.scale(1+o.sq,1-o.sq);g.translate(0,-RC);drawVolvox(o);g.restore()}
SPR.volvox=_sp.make({COL,K:.076,H:1030,init,step,params,render,setG,setLW,setTurn});
// дочь вольвокса: голый шарик без ресничек, катится
const KR0=KID0[0][2];
SPR.kid=_sp.make({COL,K:.13,H:KR0*2,init:()=>({th:0}),step(u,A,dt){A.th+=A.v*dt/KR0},params:(u,A)=>({th:A.th}),render:o=>kid(0,-KR0,KR0,1,o.th),setG,setLW,setTurn});

//@@ stentor
function init(){return{ph:0,bend:0,bv:0,tilt:0,tv:0,sy:1,syv:0,open:1,amp:1}}
function step(u,A,dt,t){let bendT=22*Math.sin(t*1.3),syT=1+.015*Math.sin(t*2.1),open=1+.05*Math.sin(t*1.9),amp=1,phs=4;
 if(Math.abs(A.v)>5){bendT+=30;phs=6}
 // вихрь: раструб раскрыт, реснички молотят, воронку раскачивает
 if(u.vort>0){open=1.35;amp=1.6;phs=14;bendT=40*Math.sin(t*9)}
 // укус: раскрыл пасть и отклонился — бросок вперёд и захлоп
 if(u.atkT>0){const k=1-u.atkT/.3;if(k<.45){open=1.4;bendT=-80;syT=1.04;amp=1.4;phs=10}else{open=.15;bendT=140;syT=1.06;phs=12}}
 // от удара сжался в комок
 if(u.con>0){syT=.72;open=.35;amp=.5;phs=2;bendT=0}
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.syv-=3;A.bv+=(Math.random()<.5?-1:1)*900}}else A.hurt=0;
 A.open+=(open-A.open)*Math.min(1,dt*14);A.amp+=(amp-A.amp)*Math.min(1,dt*6);
 bendT*=(u.f||1);A.bv+=(-90*(A.bend-bendT)-9*A.bv)*dt;A.bend+=A.bv*dt;
 const tiltT=clamp(-A.bv*.0005,-.2,.2);A.tv+=(-60*(A.tilt-tiltT)-6*A.tv)*dt;A.tilt+=A.tv*dt;
 A.syv+=(-150*(A.sy-syT)-12*A.syv)*dt;A.sy=clamp(A.sy+A.syv*dt,.66,1.12);A.ph+=dt*phs}
function params(u,A,t){return{bend:A.bend,lean:0,sy:A.sy,sw:1/Math.sqrt(A.sy),fw:1+(1-A.sy)*1.2,fh:A.sy,tilt:A.tilt,open:A.open,amp:A.amp,ph:A.ph,t}}
function render(o){drawStentor(o)}
SPR.stentor=_sp.make({COL,K:.062,H:1150,init,step,params,render,setG,setLW,setTurn});

//@@ radiolaria
const HOP=150; // длина одного прыжка-переката в единицах эскиза
function init(u){return{pcd:u.cd1||0,d:0,run:0,sy:1,syv:0,puff:1,spk:SPK.map(()=>1),shoot:-1}}
function step(u,A,dt,t){let syT=1+.012*Math.sin(t*2.4);const v=Math.abs(A.v);
 A.run+=((v>20?1:0)-A.run)*Math.min(1,dt*6);A.d+=A.v*dt;
 // залп во все стороны: надулся — выпустил иглы — они отрастают заново
 const cd=u.cd1||0;if(cd>A.pcd+2){A.shoot=0;A.fired=0}A.pcd=cd;
 if((u.volley||0)!==(A.vol||0)){A.vol=u.volley;A.shoot=.12;A.fired=0} // залп по команде игры: иглы слетают сразу
 A.idle=(A.idle||0)+dt*.45; // в покое медленно вращается
 if(A.shoot>=0){A.shoot+=dt;const s=A.shoot;if(s<.12)A.puff=1+.1*ease(s/.12);else if(!A.fired){A.fired=1;A.puff=.94;A.syv+=2.5;A.spk=A.spk.map(()=>0)}else{A.puff=lerp(A.puff,1,dt*6);if(s>1.2)A.shoot=-1}}
 A.spk=A.spk.map(x=>Math.min(1,x+dt*1.1));
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.syv-=4}}else A.hurt=0;
 A.syv+=(-170*(A.sy-syT)-12*A.syv)*dt;A.sy=clamp(A.sy+A.syv*dt,.82,1.15)}
function params(u,A,t){
 // катится прыжками: каждый прыжок — поворот на 45° и посадка на соседнюю иглу
 const p=A.d/HOP,k=p-Math.floor(p),hop=Math.sin(k*Math.PI)*120*A.run+14*(.5+.5*Math.sin(t*2.1)),rot=(Math.floor(p)+ease(k))*Math.PI/4+(A.idle||0);
 return{rot,spk:A.spk.slice(),t,air:hop,sy:A.sy*(1-.06*A.run*Math.sin(k*Math.PI*2)),puff:A.puff}}
function render(o){const sx=(2-o.sy)*o.puff,sy=o.sy*o.puff;g.save();g.translate(0,-o.air);g.scale(sx,sy);g.translate(0,-CH);drawRad(o);g.restore()}
SPR.radio=_sp.make({COL,K:.06,H:1120,init,step,params,render,setG,setLW,setTurn});
// игла залпа — та же игла, что на теле
SPR.radio.needle=(ctx,lw,team)=>SPR.radio.paint(ctx,.036,lw,team,()=>{g.translate(-560*.55,0);spike(0,560,1)});

//@@ slime
const STRIDE=52,LIFT=34,FREQ=1.2;
function init(){return{ph:0,wk:0,sway:0,swv:0,sq:0,sqv:0,hitAt:-9}}
function legsNow(A,t){const w=ease(A.wk),hk=(t-A.hitAt)/.35;
 return ROOTS.map(R=>{const p=((A.ph+R.off)%1+1)%1;let r,l=0;
  if(p<.7)r=STRIDE*(.5-p/.7);else{const q=(p-.7)/.3;r=STRIDE*(-.5+ease(q));l=Math.sin(Math.PI*q)*LIFT*Math.min(1,w*1.6)}
  r*=w*Math.sign(A.v||1);if(hk>0&&hk<1)l+=Math.sin(Math.PI*hk)*(R.i%2?24:10);return{r,lift:l}})}
function step(u,A,dt,t){const v=Math.abs(A.v);A.wk=clamp(A.wk+(v>8?1:-1)*dt/.35,0,1);const w=ease(A.wk);
 if(A.wk>0)A.ph+=FREQ*Math.min(3,Math.max(1,v/90))*dt;
 let swayT=18*Math.sin(t*1.2)*(1-w*.6)-16*w*Math.sign(A.v||1)+w*5*Math.sin(TAU*A.ph),sqT=0;
 // удар: шапка сжимается — у врага из-под земли выстреливает грибок
 if(u.atkT>0)sqT=1;
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.swv+=(Math.random()<.5?-1:1)*900;A.sqv+=8;A.hitAt=t}}else A.hurt=0;
 A.swv+=(-50*(A.sway-swayT)-5*A.swv)*dt;A.sway+=A.swv*dt;A.sqv+=(-140*(A.sq-sqT)-9*A.sqv)*dt;A.sq+=A.sqv*dt}
function params(u,A,t){const w=ease(A.wk),bob=w*4*(.5+.5*Math.sin(TAU*A.ph*2))-A.sq*6;return{t,sway:A.sway,sq:A.sq,legs:legsNow(A,t),bob}}
function render(o){g.save();g.translate(0,-LH-o.bob);drawShroom({t:o.t,sway:o.sway,sq:o.sq,legs:o.legs,gy:LH+o.bob});g.restore()}
SPR.slime=_sp.make({COL,K:.064,H:1250,init,step,params,render,setG,setLW,setTurn});
// грибок из-под земли под врагом: выстрелил — держится — уходит (k — 0..1 за время эффекта)
SPR.slime.sprout=(ctx,k,t,lw,team)=>SPR.slime.paint(ctx,.02,lw,team,()=>{
 const up=k<.25?ease(k/.25)*1.12:k<.38?lerp(1.12,1,(k-.25)/.13):k<.75?1:1-ease((k-.75)/.25);
 hole(0,230);g.save();g.beginPath();g.rect(-900,-1400,1800,1400);g.clip();g.translate(0,(1-up)*1150);drawShroom({t,sway:12*Math.sin(k*20)*(1-k),sq:0,noEyes:true});g.restore()});

//@@ trypanosome
const VC=210; // скорость ползания в единицах эскиза
function init(){return{ph:0,wk:0,sy:1,syv:0,sx:1,sxv:0,lean:0,lv:0,droop:0,dv:0,spin:0,spinV:1.2,memDrag:0,tired:0,blinkAt:2+Math.random()*3}}
function step(u,A,dt,t){const v=Math.abs(A.v);
 let syT=1+.015*Math.sin(t*1.6),sxT=1,leanT=.01*Math.sin(t*1.1),droopT=0,spinT=1.2,memDragT=0;
 const crawl=v>8&&!u.dash;A.wk=clamp(A.wk+(crawl?1:-1)*dt/.35,0,1);const w=ease(A.wk);
 // ползёт: пружина сжимается и толкает тело вперёд, по телу и гребню бежит волна
 if(A.wk>0){A.ph+=dt*1.5*Math.min(2.5,Math.max(1,v/VC));syT-=w*.06*(.5+.5*Math.cos(TAU*A.ph));leanT+=w*.07*Math.sin(TAU*A.ph);sxT+=w*.03*(.5+.5*Math.cos(TAU*A.ph))}
 // рывок-бур насквозь: наклон вперёд, сверло на полных оборотах
 if(u.dash){syT=.94;sxT=1.14;leanT=.2;spinT=30;memDragT=1}
 // после рывка отдыхает без сил: голова никнет, глаза полузакрыты, сверло стоит
 if(u.rest>0&&!u.dash){syT=.94;droopT=.16;spinT=0;A.tired=Math.min(1,A.tired+dt*5)}else A.tired=Math.max(0,A.tired-dt*5);
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.lv+=(Math.random()<.5?-1:1)*1.6;A.syv+=5;A.memDrag=-.6}}else A.hurt=0;
 A.syv+=(-120*(A.sy-syT)-9*A.syv)*dt;A.sy+=A.syv*dt;A.sxv+=(-120*(A.sx-sxT)-9*A.sxv)*dt;A.sx+=A.sxv*dt;
 A.lv+=(-90*(A.lean-leanT)-8*A.lv)*dt;A.lean+=A.lv*dt;A.dv+=(-60*(A.droop-droopT)-9*A.dv)*dt;A.droop+=A.dv*dt;
 A.spinV+=(spinT-A.spinV)*Math.min(1,dt*(spinT>A.spinV?6:3));A.spin+=A.spinV*dt*60;A.memDrag+=(memDragT-A.memDrag)*Math.min(1,dt*7);
 if(t>A.blinkAt+.14)A.blinkAt=t+2.5+Math.random()*2.5}
function params(u,A,t){const w=ease(A.wk),bl=t>A.blinkAt&&t<A.blinkAt+.14?.12:1,dash=!!u.dash;
 return{t,sx:A.sx,sy:A.sy,lean:A.lean,wf:1+(1-A.sy)*.35,waveA:9*w+(dash?6:0),waveP:t*(3+6*w),droop:A.droop,memA:1-A.tired*.8,memW:3+5*w+(A.spinV>5?6:0),
  memDrag:A.memDrag,tailA:10+14*w,tailW:4+5*w,eye:Math.min(bl,1-A.tired*.6),spin:A.spin,drillX:dash?14:0}}
function render(o){drawTryp(o)}
SPR.tryp=_sp.make({COL,K:.058,H:930,init,step,params,render,setG,setLW,setTurn,mirror:1});

//@@ euglena
const HOV=150; // висит над дном
function init(){return{rot:0,rv:0,ph:0,spot:1,charge:0,glow:0,shotT:-1,zap:0}}
function step(u,A,dt,t){const v=Math.abs(A.v);let rotT=.04*Math.sin(t*1.1),phs=4,spotT=1,charge=0;
 if(v>20){rotT=.16*Math.sign(A.v);phs=10}
 // выстрел: глазок вспыхивает, отдача назад
 if(u.atkT>0&&!A.atk){A.atk=1;A.shotT=0;A.rv-=2.2*(u.f||1)}if(!(u.atkT>0))A.atk=0;
 if(A.shotT>=0){A.shotT+=dt;const s=A.shotT;if(s<.08){charge=1;spotT=1.35}else{spotT=.55+.45*ease((s-.08)/.5)}if(s>.6)A.shotT=-1}
 // лечится на свету, если её давно не трогали
 const heal=u.lastHit>3&&u.hp<u.mhp;A.glow+=((heal?1:0)-A.glow)*Math.min(1,dt*3);if(heal)phs=2;
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.rv+=(Math.random()<.5?-1:1)*3}}else A.hurt=0;
 A.charge=lerp(A.charge,charge,Math.min(1,dt*20));A.spot=lerp(A.spot,spotT,Math.min(1,dt*14));
 // заряд: на замахе узоры наливаются белым, в миг выстрела горят полностью, потом гаснут
 {let z=0;if(u.wind>0)z=ease(u.wind);if(A.shotT>=0)z=Math.max(z,1-ease(A.shotT/.45));A.zap=z>A.zap?z:lerp(A.zap,z,Math.min(1,dt*10))}
 A.rv+=(-40*(A.rot-rotT)-6*A.rv)*dt;A.rot+=A.rv*dt;A.ph+=dt*phs}
function params(u,A,t){return{t,zap:A.zap,hair:Math.abs(A.v)>20?1.6:1,amp:Math.abs(A.v)>20?1:.6,ph:A.ph,spot:A.spot,charge:A.charge,glow:A.glow,rot:A.rot,bob:HOV}}
function render(o){g.save();g.translate(0,-o.bob);g.translate(CX,CY);g.rotate(o.rot);g.translate(-CX,-CY);drawEug(o);g.restore()}
SPR.eugl=_sp.make({COL,K:.058,H:1320,init,step,params,render,setG,setLW,setTurn});

//@@ diatom
const STRIDE=78,HALFW=72;
function init(){return{ph:0,run:0,rot:0,rv:0,drop:0,dv:0,sway:0,shine:-1,blk:0}}
function step(u,A,dt,t){const v=Math.abs(A.v);A.run+=((v>12?1:0)-A.run)*Math.min(1,dt*8);
 let rotT=0,dropT=6*Math.sin(t*2.4),swayT=0;
 // ходит вразвалку, щит несёт ровно, как омоновец
 if(A.run>.05){A.ph+=dt*Math.min(4,Math.max(1.6,v/150));const k=A.ph%1,sn=Math.sin(k*Math.PI);swayT=(Math.floor(A.ph)%2?1:-1)*10*sn*A.run;dropT=-14*sn*A.run}
 // поймал выстрел за своих: присел, щит до земли, блик
 if(u.blockT>0){dropT=62;if(A.shine<0)A.shine=0}
 if(A.shine>=0){A.shine+=dt/.5;if(A.shine>=1)A.shine=-1}
 // удар краем панциря
 if(u.atkT>0){const k=1-u.atkT/.3;rotT=(k<.4?-.06:.1)*(u.f||1);dropT=k<.4?30:-10}
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.rv+=(Math.random()<.5?-1:1)*2.5;A.dv+=200}}else A.hurt=0;
 A.rv+=(-110*(A.rot-rotT)-10*A.rv)*dt;A.rot+=A.rv*dt;A.sway=lerp(A.sway,swayT,Math.min(1,dt*12));
 // иногда выглядывает из домика: стоит, никого не бьёт — створки раздвигаются, внутри мягкий шарик смотрит по сторонам, трещит створками и прячется
 if(A.peek===undefined){A.peek=-1;A.peekIn=2+Math.random()*4;A.gap=0;A.look=0}
 const calm=v<12&&!(u.atkT>0)&&!(u.blockT>0)&&!(u.hurtT>0);let lookT=0;
 if(A.peek<0){if(calm){A.peekIn-=dt;if(A.peekIn<=0)A.peek=0}}
 else{if(!calm&&A.peek<1.8)A.peek=1.8;A.peek+=dt;const q=A.peek;
  if(q<.35)A.gap=ease(q/.35);else if(q<1.3){A.gap=1;lookT=q<.8?-1:1}else if(q<1.8)A.gap=.8+.2*Math.abs(Math.cos((q-1.3)*26));else A.gap=1-ease((q-1.8)/.28);
  if(q>2.1){A.peek=-1;A.peekIn=3+Math.random()*5;A.gap=0}}
 A.look+=(lookT-A.look)*Math.min(1,dt*9);
 A.dv+=(-140*(A.drop-dropT)-12*A.dv)*dt;A.drop+=A.dv*dt}
function params(u,A,t){const feet=[0,1].map(i=>{const p=((A.ph+i*.5)%1+1)%1;let r,l=0;const S=STRIDE*A.run*Math.sign(A.v||1);
  if(p<.5)r=S*(.5-p/.5);else{const q=(p-.5)/.5;r=S*(-.5+ease(q));l=Math.sin(Math.PI*q)*40*A.run}return{x:(i?HALFW:-HALFW)+r,lift:l}});
 return{rot:A.rot,drop:A.drop,sway:A.sway,shine:A.shine,feet,crack:u.hp!==undefined&&u.mhp?u.hp/u.mhp:1,spread:u.blockT>0?1:0,gap:A.gap||0,look:A.look||0,blink:t%3.7<.13?.12:1,t}}
function render(o){const bx=o.sway,by=o.drop,rot=o.rot;
 const piv=[bx,by-66],hipW=([hx,hy])=>{const x=hx,y=hy+66,ca=Math.cos(rot),sa=Math.sin(rot);return[piv[0]+x*ca-y*sa,piv[1]+x*sa+y*ca]};
 o.feet.forEach((f,i)=>{const h=hipW(HIP[i]);leg(h[0],h[1],f.x+(i?1:-1)*o.spread*30,-f.lift,1)});
 g.save();g.translate(piv[0],piv[1]);g.rotate(rot);g.translate(0,66);
 drawHouse({gap:o.gap,shine:o.shine,look:clamp(o.look+TURN*.55,-1,1),blink:o.blink,t:o.t});
 // трещины по стеклу, когда силы на исходе
 if(o.crack<.6&&o.gap<.05){g.beginPath();g.moveTo(-170,-760);g.lineTo(-110,-700);g.lineTo(-150,-610);g.lineTo(-95,-540);if(o.crack<.3){g.moveTo(160,-430);g.lineTo(105,-370);g.lineTo(150,-300);g.lineTo(100,-240)}strokeNow(LWR*1.3)}
 g.restore()}
SPR.diatom=_sp.make({COL,K:.062,H:1120,init,step,params,render,setG,setLW,setTurn});

//@@ didinium
// тренога: ступни переставляются по очереди, пока бочонок едет вперёд; стоящая ступня не скользит
const SW=90,SF=.67;
function init(u){return{cyc:0,run:0,lean:0,lv:0,sy:1,syv:0,drop:0,dv:0,bend:0,bv:0,ln:1,lnv:0,cph:0,amp:1,flare:0,nucA:0,nav:0,
 dir:1,shots:u.fired||0,blinkAt:2+Math.random()*3,jel:Array.from({length:NJ},()=>({ox:0,oy:0,vx:0,vy:0}))}}
function feetNow(A){return FEET.map(([x,y],i)=>{const p=((A.cyc+i/3)%1+1)%1;let r,l=0;
 if(p<SF)r=SW*(.5-p/SF);else{const q=(p-SF)/(1-SF);r=SW*(-.5+ease(q));l=Math.sin(Math.PI*q)*26}
 return[x+r*A.run*A.dir,y-l*A.run]})}
function step(u,A,dt,t){const v=Math.abs(A.v);if(v>6)A.dir=Math.sign(A.v);A.run+=((v>6?1:0)-A.run)*Math.min(1,dt*5);A.cyc+=v*dt/(SW/SF);
 let leanT=.012*Math.sin(t*1.2),syT=1+.012*Math.sin(t*2),dropT=0,bendT=.04*Math.sin(t*1.3),amp=1,phs=v>6?6:3;
 if(A.run>.05){const f=feetNow(A);leanT+=((f[0][1]-FEET[0][1])-(f[2][1]-FEET[2][1]))/26*-.012*A.run;dropT=4*A.run*Math.abs(Math.sin(A.cyc*TAU*3))}
 // наводка и заряд: ствол гнётся к цели, по нему снизу вверх идёт утолщение
 A.bul=-1;if(u.aim>0&&u.aimD){const k=1-u.aim/u.aimD,fd=u.f||1;bendT=fd*.32*ease(k/.45);leanT=-fd*.03*ease(k/.45);syT=1-.04*ease(k/.45);
  if(k>.45){const q=(k-.45)/.55;A.bul=.08+.72*ease(q);A.bulA=30*Math.sin(Math.PI*Math.min(1,q*1.05));amp=1.6;phs=9}}
 // выстрел: ствол сжимается и пружинит, бочонок откидывается, начинка плещется
 const n=u.fired||0;if(n>A.shots){A.shots=n;const fd=u.f||1;A.lnv-=7;A.lv-=2.2*fd;A.syv-=3.5;A.bv-=6*fd;A.flare=1;A.nav-=2*fd;A.jel.forEach((q,i)=>{q.vx-=(380+40*(i%4))*fd;q.vy+=120})}
 if(u.rec>0)bendT=(u.f||1)*.32*Math.min(1,u.rec/.35);
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.lv+=(Math.random()<.5?-1:1)*1.2;A.syv-=2;A.jel.forEach(q=>{q.vx+=(Math.random()-.5)*400;q.vy-=160})}}else A.hurt=0;
 A.flare=Math.max(0,A.flare-dt*2.2);
 A.lv+=(-90*(A.lean-leanT)-9*A.lv)*dt;A.lean=clamp(A.lean+A.lv*dt,-.2,.2);
 A.syv+=(-140*(A.sy-syT)-11*A.syv)*dt;A.sy=clamp(A.sy+A.syv*dt,.82,1.12);
 A.dv+=(-150*(A.drop-dropT)-14*A.dv)*dt;A.drop+=A.dv*dt;
 A.bv+=(-110*(A.bend-bendT)-9*A.bv)*dt;A.bend+=A.bv*dt;
 A.lnv+=(-160*(A.ln-1)-10*A.lnv)*dt;A.ln=clamp(A.ln+A.lnv*dt,.72,1.12);
 A.cph+=dt*phs;A.amp+=(amp-A.amp)*Math.min(1,dt*5);
 const ax=clamp(A.acc,-40000,40000);
 A.jel.forEach((q,i)=>{const k=26+7*(i%5),tx=Math.sin(t*(.6+.09*(i%5))+i*1.7)*7,ty=Math.cos(t*(.5+.07*(i%4))+i*2.3)*6+(1-A.sy)*90*(.5+.1*(i%5));
  q.vx+=(-k*(q.ox-tx)-2.6*q.vx-ax*(.02+.004*(i%4)))*dt;q.vy+=(-k*(q.oy-ty)-2.6*q.vy)*dt;q.ox=clamp(q.ox+q.vx*dt,-38,38);q.oy=clamp(q.oy+q.vy*dt,-30,30)});
 A.nav+=(-30*A.nucA-2.2*A.nav-ax*.00008)*dt;A.nucA=clamp(A.nucA+A.nav*dt,-.12,.12);
 if(t>A.blinkAt+.13)A.blinkAt=t+2.5+Math.random()*2.5}
function params(u,A,t){return{t,bx:0,by:A.drop,lean:A.lean,sx:1/Math.sqrt(A.sy),sy:A.sy,feet:feetNow(A),bend:A.bend,ln:A.ln,bul:A.bul,bulA:A.bulA||0,
 ph:A.cph,amp:A.amp,flare:A.flare,jel:A.jel.map(q=>({ox:q.ox,oy:q.oy})),nucA:A.nucA,blink:t>A.blinkAt&&t<A.blinkAt+.13?.12:1}}
function render(o){drawDid(o)}
SPR.didi=_sp.make({COL,K:.064,H:1180,init,step,params,render,setG,setLW,setTurn});
// ядро — жёлтая гранула из его начинки
SPR.didi.ball=(ctx,lw,team)=>SPR.didi.paint(ctx,.14,lw,team,()=>ball(0,0,44));

//@@ colpodella
// парит над дном; с каждым глотком толстеет (u.full: 0..3), при отдаче сдувается и капает
function init(u){return{f:0,fv:0,sy:1,syv:0,lean:0,lv:0,trail:0,ext:1,aim:0,gul:-1,gulA:0,full:u.full||0,drops:[],blinkAt:2+Math.random()*3,jel:Array.from({length:NJ},()=>({x:0,y:0,vx:0,vy:0}))}}
function step(u,A,dt,t){const v=A.v,fd=u.f||1;
 let leanT=clamp(v/600*.12,-.14,.14),syT=1+.015*Math.sin(t*2.2),extT=1,aimT=0;A.gul=-1;
 // укол-глоток: трубочка выстреливает к жертве, по ней бежит глоток
 if(u.suckT>0){const s=1-u.suckT/(u.suckD||1);aimT=.35;
  if(u.suckD&&u.suckD<.25)extT=s<.7?2.4:1; /* быстрый укол: хоботок выстреливает сразу */ else if(s<.15)extT=1;else if(s<.32)extT=lerp(1,2.4,ease((s-.15)/.17));else if(s<.75){extT=2.4;const k=(s-.32)/.43;A.gul=k;A.gulA=16*Math.sin(Math.PI*Math.min(1,k*1.1))}else extT=lerp(2.4,1,ease((s-.75)/.25))}
 // отдаёт: трубочка вниз, высосанное капает своему
 if(u.giveT>0){const s=1.75-u.giveT;aimT=1;extT=s<.25?lerp(1,1.6,ease(s/.25)):s<1.4?1.6:lerp(1.6,1,ease((s-1.4)/.3));
  if(s>.25&&s<1.4&&Math.random()<dt*14&&A.tip)A.drops.push({x:A.tip.x,y:A.tip.y,vx:fd*(40+Math.random()*60),vy:60,t:0})}
 const full=u.full||0;if(full>A.full){A.fv+=2.5;A.syv-=2;A.jel.forEach((q,i)=>{q.vx+=(i%2?1:-1)*120;q.vy-=160})}A.full=full;
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.lv+=(Math.random()<.5?-1:1)*1.2;A.syv-=3;A.fv+=1;A.jel.forEach(q=>{q.vx+=(Math.random()-.5)*400;q.vy-=150})}}else A.hurt=0;
 A.fv+=(-60*(A.f-full/3)-5*A.fv)*dt;A.f+=A.fv*dt;
 A.lv+=(-60*(A.lean-leanT)-7*A.lv)*dt;A.lean+=A.lv*dt;
 A.syv+=(-140*(A.sy-syT)-10*A.syv)*dt;A.sy=clamp(A.sy+A.syv*dt,.82,1.15);
 A.ext+=(extT-A.ext)*Math.min(1,dt*(extT>A.ext?(u.suckD<.25?90:22):(u.suckD<.25?30:12)));A.aim+=(aimT-A.aim)*Math.min(1,dt*10);
 A.trail+=(clamp(v/400,-1,1)-A.trail)*Math.min(1,dt*4);
 const ax=clamp(A.acc,-4000,4000);
 A.jel.forEach((q,i)=>{const k=24+6*(i%5);q.vx+=(-k*q.x-2.4*q.vx-ax*(.02+.004*(i%4)))*dt;q.vy+=(-k*q.y-2.4*q.vy)*dt;q.x=clamp(q.x+q.vx*dt,-25,25);q.y=clamp(q.y+q.vy*dt,-20,20)});
 for(const d of A.drops){d.t+=dt;d.vy+=900*dt;d.x+=d.vx*dt;d.y+=d.vy*dt}A.drops=A.drops.filter(d=>d.y<0&&d.t<2);
 if(t>A.blinkAt+.13)A.blinkAt=t+2.5+Math.random()*2.5}
function params(u,A,t){const fm=Math.min(1,A.f);return{f:A.f,t,sx:1/Math.sqrt(A.sy),sy:A.sy,lean:A.lean,by:120+lerp(18,10,fm)*Math.sin(t*1.7)-lerp(0,60,fm),ph:t,amp:1,wig:1,trail:A.trail,
 ext:A.ext,aim:A.aim,gul:A.gul,gulA:A.gulA,blink:t>A.blinkAt&&t<A.blinkAt+.13?.12:1,jel:A.jel.map(q=>({x:q.x,y:q.y})),drops:A.drops.map(d=>({...d}))}}
function render(o,u,A){A.tip=drawVamp(o);for(const d of o.drops){g.beginPath();g.ellipse(d.x,d.y,11,15,0,0,TAU);g.fillStyle=COL.drop;g.fill();strokeNow(LWR*.8)}}
SPR.vamp=_sp.make({COL,K:.055,H:1300,init,step,params,render,setG,setLW,setTurn});
