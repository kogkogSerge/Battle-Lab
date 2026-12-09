// Общая часть спрайтов: перекраска чужих, глаза, шаг анимации.
const SPR={};
const _sp=(()=>{
 const TAU=Math.PI*2,INK='#14112B',VS=1.22; // VS — во сколько раз бойцы крупнее координат чаши (как в drawUnit)
 const clamp=(v,a,b)=>v<a?a:v>b?b:v;
 let FOE=0;

 // ----- чужие: тёмные агрессивные цвета, внутри низкий контраст -----
 const hx=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
 function hsl([r,g,b]){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60}return[h,s,l]}
 function hex(h,s,l){const f=n=>{const k=(n+h/30)%12,a=s*Math.min(l,1-l);return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};
  return'#'+[f(0),f(8),f(4)].map(v=>v.toString(16).padStart(2,'0')).join('')}
 // синие и фиолетовые уходят в тёмно-фиолетовый, остальные — в винный; светлые детали (зубы, иглы) — в кость
 function foeHex(c){if(typeof c!=='string'||c[0]!=='#')return c;const[H,S,L]=hsl(hx(c));if(L<.16)return c;
  // три вражеских оттенка: тёмный ультрамарин (жёлтое и зелёное), фиолетовый (синее и лиловое), тёмно-розовый (красное и оранжевое); бордового нет
  const hue=H>=25&&H<170?232:H>=170&&H<300?272:322;if(L>.89)return hex(hue,.22,.62);return hex(hue,clamp(.38+S*.3,.38,.68),hue===322?.07+L*.25:.1+L*.31)}
 const foePal=COL=>{const o={};for(const k in COL)o[k]=foeHex(COL[k]);return o};

 // ----- глаза: у своих — чёрные, у чужих — жёлтые с вертикальной щелью -----
 function eye(g,x,y,rx,ry,lw,rot){rot=rot||0;g.beginPath();
  if(!FOE){g.ellipse(x,y,rx,ry,rot,0,TAU);g.fillStyle=INK;g.fill();return}
  const k=1.3;g.ellipse(x,y,rx*k,ry*k,rot,0,TAU);g.fillStyle='#FFD23F';g.fill();g.lineWidth=lw;g.strokeStyle=INK;g.stroke();
  g.beginPath();g.ellipse(x,y,rx*.3,ry*k*.8,rot,0,TAU);g.fillStyle=INK;g.fill()}

 // ----- спрайт: состояние анимации живёт в бойце (u._spr), физика 60 к/с, поза 12 к/с ступеньками -----
 // SIZE — общий масштаб бойцов относительно чаши
 const api={FPS:12,SIZE:.85,VS,eye,foeHex,get foe(){return FOE},make};
 function make(c){const{COL,H,init,step,params,render,setG,setLW,setTurn}=c,mirror=!!c.mirror,K=c.K*api.SIZE,COL0=Object.assign({},COL),COLF=foePal(COL0),id={};
  function paint(ctx,scale,lw,team,fn){setG(ctx);setLW(lw/scale);if(team){Object.assign(COL,COLF);FOE=1}
   ctx.save();ctx.scale(scale,scale);try{fn()}finally{ctx.restore();if(team){Object.assign(COL,COL0);FOE=0}}}
  return{K,H,mirror,pal:team=>team?COLF:COL0,paint,
   // ctx — холст, u — боец, t — время анимации (с), lw — толщина обводки в текущих координатах
   draw(ctx,u,t,lw){let A=u._spr;
    if(!A||A._id!==id){A=u._spr=init(u)||{};A._id=id;A._t=t;A._d=u.dist||0;A.v=0;A.acc=0;A._q=null;A._o=null;A._tn=u.f||1;A._tv=0;A._to=A._tn}
    const dt=Math.min(.1,Math.max(0,t-A._t));A._t=t;
    if(dt>0){// скорость вперёд — только из настоящей ходьбы (u.dist), толкотня в свалке ноги не дёргает
     const dd=(u.dist||0)-A._d;A._d=u.dist||0;const raw=dd/dt/(VS*K)*(mirror?1:(u.f||1)),pv=A.v;
     // лицо доворачивается к стороне взгляда на пружине
     A._tv+=(-220*(A._tn-(u.f||1))-26*A._tv)*dt;A._tn=Math.max(-1,Math.min(1,A._tn+A._tv*dt));A.v+=(raw-A.v)*Math.min(1,dt*10);A.acc=(A.v-pv)/dt;
     const n=Math.ceil(dt*60-1e-6),h=dt/n;for(let i=0;i<n;i++)step(u,A,h,t-dt+(i+1)*h)}
    const q=Math.floor(t*api.FPS);if(q!==A._q||!A._o){A._q=q;A._o=params(u,A,t);A._to=A._tn}
    if(setTurn)setTurn(mirror?1:A._to);paint(ctx,K,lw,u.team,()=>render(A._o,u,A))}}}
 return api})();
