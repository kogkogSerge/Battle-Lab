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
 // ----- цвета команд -----
 // Свои — оттенки от бирюзового до жёлтого, чужие — от фиолетового до розового.
 // У каждого бойца свой тон в этих пределах: [наш, вражеский]. Остальные цвета рисунка сдвигаются вместе с главным.
 // третье число — насколько наш боец светлее (+) или темнее (−) остальных: чтобы зелёные различались не только тоном
 // [оттенок своих, оттенок врагов, сдвиг светлоты своих, оттенки отдельных деталей своих, то же у врагов, сдвиг светлоты врагов]
 const TONE={didi:[24,366,.05,0,0,.04],slime:[66,342,.04,{stem:74,stripe:80,blob:60},{stem:340,stripe:334,blob:338},.14],eugl:[48,354,.04,{chl:36,spot:6,spotHi:10},{chl:350,spot:362,spotHi:366},.1],volvox:[160,286,.06,{kid:80,spot:164,inner:170},{kid:336,spot:282,inner:272,hi:292},.11],phage:[188,278,-.04,0,0,.02],radio:[84,330,-.09,{hole:96,face:100},{hole:332,face:334},-.02],tryp:[47,348,-.05,{mem:34,dot:38},{mem:344,dot:340},.04],vamp:[28,362,-.01,0,0,.02],param:[198,270,.04,0,0,-.06],amoeba:[168,300],stentor:[120,316],diatom:[172,276]};
 // точные палитры по референсам: [свои, враги] — цвет каждой детали задан прямо; чего здесь нет, красится формулой по TONE
 const PAL={
  param:[{rim:'#89E1FA',body:'#33B5EC',light:'#6CCBF5',dark:'#2196DC',leg:'#2E9BE0',cil:'#2A9DF0'},{rim:'#BE98D7',body:'#8150AE',light:'#A17BC2',dark:'#6F42A0',leg:'#7A4CA6',cil:'#8E5CC0'}],
  phage:[{head:'#43D3E4',facet:'#13A3C3',neck:'#1496BB',ring1:'#0E9AC2',ring2:'#10A2CC',leg:'#24B4D4',needle:'#FAF7D3'},{head:'#A368BF',facet:'#7C4A9C',neck:'#8851A6',ring1:'#864BA4',ring2:'#8C53AA',leg:'#9961B6',needle:'#F6EBDD'}],
  volvox:[{body:'#73E6BE',spot:'#37CDA1',hi:'#9CF4D2',inner:'#1DBF9D',kid:'#BEF358'},{body:'#C88FCB',spot:'#A870B8',hi:'#E3C1DE',inner:'#7E4B9E',kid:'#E8A0C8'}],
  radio:[{body:'#B4EC4C',hole:'#6CC116',face:'#74C81C',hi:'#D4F784',spike:'#F9F3C5',spikeSh:'#D3CC96'},{body:'#E995BD',hole:'#C3518B',face:'#BF4F89',hi:'#F4C4DA',spike:'#F8EDDF',spikeSh:'#D9C3BE'}],
  slime:[{cap:'#E0F12D',blob:'#C6E00D',hi:'#F6F6C2',stem:'#D6E820',stripe:'#84B00A'},{cap:'#FD7A9E',blob:'#F65989',hi:'#FDD0DC',stem:'#F85B8C',stripe:'#CC3F72'}],
  tryp:[{body:'#FBCE24',mem:'#E69F0C',drill:'#F5EFC0',dot:'#EDB418'},{body:'#FD7188',mem:'#E65083',drill:'#F8E8D1',dot:'#EE5A7C'}],
  eugl:[{body:'#FACC22',chl:'#F0A81C',spot:'#F03A1E',spotHi:'#FF8A6A',light:'#FFF6C8'},{body:'#FDA9A9',chl:'#E44865',spot:'#E8324A',spotHi:'#FF8A8A',light:'#FFE9E4'}],
  didi:[{body:'#FD974A',nuc:'#FD8B31',spot:'#FEB563',cream:'#FDDC94',cil:'#40162F',ball:'#FED27A'},{body:'#FC776B',nuc:'#FB665F',spot:'#FD9488',cream:'#FCD9B9',cil:'#330D1B',ball:'#FDBE9E'}],
  vamp:[{body:'#FC9D4F',light:'#FDB068',dark:'#EE8438',hi:'#FDD9A8',tube:'#F7D29A',drop:'#FC9D4F'},{body:'#FB6361',light:'#FD817B',dark:'#F85055',hi:'#FDB4A8',tube:'#FBDEC6',drop:'#FB6361'}]};
 const ALIAS={mini:'phage',kid:'volvox',decoy:'amoeba'},RNG=[[4,214],[258,378]],REG={};
 function remap(c,main,tone,ti,dl){if(typeof c!=='string'||c[0]!=='#')return c;const[H,S,L]=hsl(hx(c));if(L<.16||S<.12)return c;
  const[lo,hi]=RNG[ti];let h=tone+((H-main+540)%360)-180,L1=L;
  // цвет выпал из пределов: чуть-чуть — отражаем обратно, сильно (акцент, вроде глазка или иглы) — ставим на дальний край
  if(h<lo||h>hi){const over=h<lo?lo-h:h-hi;if(over<=30){h=h<lo?lo+over*.8:hi-over*.8;L1=L*(1-.012*over)}else h=tone-lo<hi-tone?hi:lo} // отражённый цвет чуть темнее, чтобы не слился с соседним
  // обе команды светлые и насыщенные, но не кислотные: насыщенность в меру, светлота собрана к середине
  if(L>.89)return H>=22&&H<=66?c:hex(h,.5,.86);if(!ti)return hex(h,clamp(S*.95,.55,.84),clamp(.24+L1*.55+(dl||0),.14,.82));return hex(h,clamp(S*.9,.5,.8),clamp(.26+L1*.55+(dl||0),.14,.84))}
 const mainHue=COL=>{for(const k in COL){const c=COL[k];if(typeof c==='string'&&c[0]==='#'){const[H,S,L]=hsl(hx(c));if(L>=.16&&S>=.12)return H}}return 0};
 // одиночный цвет вне рисунка (кровь, эффекты): если он из чьей-то палитры — красим как у того бойца
 function one(c,ti){if(typeof c!=='string'||c[0]!=='#')return c;const r=REG[c.toUpperCase()];if(r){if(r[2+ti])return r[2+ti];return remap(c,r[0],r[1][ti],ti,r[1][ti?5:2])}const H=hsl(hx(c))[0];return remap(c,H,RNG[ti][0]+H/360*(RNG[ti][1]-RNG[ti][0]),ti)}
 const foeHex=c=>one(c,1),ownHex=c=>one(c,0);

 // ----- глаза: у своих — чёрные, у чужих — жёлтые с вертикальной щелью -----
 function eye(g,x,y,rx,ry,lw,rot){rot=rot||0;g.beginPath();
  if(!FOE||!api.FOE_EYES){g.ellipse(x,y,rx,ry,rot,0,TAU);g.fillStyle=INK;g.fill();return} // по референсу глаза у врагов тоже чёрные; жёлтые со щелью включаются _sp.FOE_EYES=1
  const k=1.3;g.ellipse(x,y,rx*k,ry*k,rot,0,TAU);g.fillStyle='#FFD23F';g.fill();g.lineWidth=lw;g.strokeStyle=INK;g.stroke();
  g.beginPath();g.ellipse(x,y,rx*.3,ry*k*.8,rot,0,TAU);g.fillStyle=INK;g.fill()}

 // ----- спрайт: состояние анимации живёт в бойце (u._spr), физика 60 к/с, поза 12 к/с ступеньками -----
 // SIZE — общий масштаб бойцов относительно чаши
 const api={FPS:12,SIZE:.85,VS,eye,foeHex,ownHex,get foe(){return FOE},make};
 function make(c){const{COL,H,init,step,params,render,setG,setLW,setTurn}=c,mirror=!!c.mirror,K=c.K*api.SIZE,RAW=Object.assign({},COL),tone=TONE[ALIAS[c.id]||c.id]||[110,300],mh=mainHue(RAW),COL0={},COLF={},id={};
  const ov=tone[3]||{},fv=tone[4]||{},P=PAL[ALIAS[c.id]||c.id]||[{},{}];for(const k in RAW){const v=RAW[k],hs=typeof v==='string'&&v[0]==='#',vh=hs?hsl(hx(v))[0]:0;COL0[k]=hs&&P[0][k]||(hs&&k in ov?remap(v,vh,ov[k],0,tone[2]):remap(v,mh,tone[0],0,tone[2]));COLF[k]=hs&&P[1][k]||(hs&&k in fv?remap(v,vh,fv[k],1,tone[5]):remap(v,mh,tone[1],1,tone[5]));if(hs&&!REG[v.toUpperCase()])REG[v.toUpperCase()]=[mh,tone,P[0][k]||(k in ov?COL0[k]:0),P[1][k]||(k in fv?COLF[k]:0)]}Object.assign(COL,COL0);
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
