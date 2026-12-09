// sprites.js — собран tools/build_sprites.py из concepts/*-anim.html и tools/sprite_adapters.js.
// Руками не править: правки рисунка — на страницах концептов, правки движения в бою — в адаптерах.
'use strict';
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
  if(!FOE){g.ellipse(x,y,rx,ry,rot,0,TAU);g.fillStyle=INK;g.fill();return}
  const k=1.3;g.ellipse(x,y,rx*k,ry*k,rot,0,TAU);g.fillStyle='#FFD23F';g.fill();g.lineWidth=lw;g.strokeStyle=INK;g.stroke();
  g.beginPath();g.ellipse(x,y,rx*.3,ry*k*.8,rot,0,TAU);g.fillStyle=INK;g.fill()}

 // ----- спрайт: состояние анимации живёт в бойце (u._spr), физика 60 к/с, поза 12 к/с ступеньками -----
 // SIZE — общий масштаб бойцов относительно чаши
 const api={FPS:12,SIZE:.85,VS,eye,foeHex,ownHex,get foe(){return FOE},make};
 function make(c){const{COL,H,init,step,params,render,setG,setLW,setTurn}=c,mirror=!!c.mirror,K=c.K*api.SIZE,RAW=Object.assign({},COL),tone=TONE[ALIAS[c.id]||c.id]||[110,300],mh=mainHue(RAW),COL0={},COLF={},id={};
  const ov=tone[3]||{},fv=tone[4]||{};for(const k in RAW){const v=RAW[k],hs=typeof v==='string'&&v[0]==='#',vh=hs?hsl(hx(v))[0]:0;COL0[k]=hs&&k in ov?remap(v,vh,ov[k],0,tone[2]):remap(v,mh,tone[0],0,tone[2]);COLF[k]=hs&&k in fv?remap(v,vh,fv[k],1,tone[5]):remap(v,mh,tone[1],1,tone[5]);if(hs&&!REG[v.toUpperCase()])REG[v.toUpperCase()]=[mh,tone,k in ov?COL0[k]:0,k in fv?COLF[k]:0]}Object.assign(COL,COL0);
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

// ===== amoeba (concepts/amoeba-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={body:'#22C2B2',nuc:'#078C80',spot:'#109A8E',star:'#A6F2DC',ring:'#C49CEB',mouth:'#1E0820',tooth:'#FBEBD2'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=INK;g.fill()}

// всё обведено по эскизу; начало координат — земля под серединой тела
const BODY=[[31,-853],[-3,-846],[-37,-830],[-70,-801],[-92,-767],[-102,-733],[-107,-699],[-120,-665],[-152,-643],[-186,-649],[-220,-667],[-254,-676],[-288,-672],[-322,-656],[-353,-625],[-370,-591],[-374,-557],[-363,-523],[-334,-490],[-317,-456],[-330,-422],[-364,-413],[-398,-428],[-432,-444],[-466,-449],[-500,-443],[-534,-426],[-566,-395],[-585,-361],[-594,-327],[-592,-293],[-577,-259],[-545,-232],[-511,-226],[-477,-234],[-443,-242],[-409,-229],[-400,-195],[-423,-163],[-457,-150],[-491,-133],[-521,-101],[-530,-67],[-521,-33],[-491,-2],[-457,13],[-423,16],[-389,10],[-355,-4],[-321,-17],[-287,-22],[-253,-16],[-219,2],[-185,20],[-151,28],[-117,29],[-83,24],[-49,10],[-15,-7],[19,-14],[53,-7],[87,10],[121,22],[155,24],[189,16],[223,-1],[257,-8],[291,4],[325,8],[359,-2],[388,-32],[419,-50],[453,-51],[487,-61],[521,-83],[549,-116],[564,-150],[567,-184],[560,-218],[539,-252],[505,-277],[477,-308],[474,-342],[495,-375],[522,-408],[534,-442],[533,-476],[517,-510],[484,-536],[450,-542],[416,-533],[382,-506],[348,-485],[314,-488],[290,-519],[293,-553],[307,-587],[313,-621],[306,-655],[280,-688],[246,-701],[212,-697],[179,-672],[153,-640],[119,-641],[112,-674],[136,-708],[150,-742],[151,-776],[136,-810],[104,-838],[70,-850],[36,-853]];
const NUC=[[70,-557],[51,-554],[32,-548],[13,-540],[-6,-528],[-25,-513],[-42,-494],[-54,-475],[-61,-456],[-64,-437],[-61,-418],[-50,-399],[-32,-386],[-13,-383],[6,-385],[25,-393],[44,-408],[63,-424],[82,-434],[101,-439],[120,-449],[137,-467],[146,-486],[147,-505],[142,-524],[127,-542],[108,-552],[89,-556]].map(([x,y])=>[x-229,y+40]); // ядро — на прежнее место звёздочки
const SPOTS=[[[-450,-370],[-457,-369],[-464,-367],[-471,-365],[-478,-361],[-485,-357],[-492,-352],[-498,-345],[-502,-338],[-503,-331],[-501,-324],[-495,-319],[-488,-317],[-481,-316],[-474,-317],[-467,-318],[-460,-320],[-453,-323],[-446,-326],[-439,-329],[-432,-334],[-425,-339],[-421,-346],[-419,-353],[-422,-360],[-428,-366],[-435,-368],[-442,-370],[-449,-370]],[[-337,-149],[-342,-147],[-347,-145],[-352,-142],[-357,-139],[-362,-135],[-366,-130],[-369,-125],[-372,-120],[-374,-115],[-375,-110],[-374,-105],[-373,-100],[-369,-96],[-364,-93],[-359,-92],[-354,-92],[-349,-93],[-344,-95],[-339,-97],[-334,-101],[-329,-105],[-325,-110],[-321,-115],[-319,-120],[-317,-125],[-316,-130],[-317,-135],[-318,-140],[-322,-145],[-327,-148],[-332,-149]],[[-105,-91],[-108,-90],[-111,-89],[-114,-88],[-117,-86],[-120,-84],[-123,-82],[-125,-79],[-126,-76],[-127,-73],[-127,-70],[-126,-67],[-124,-64],[-121,-62],[-118,-61],[-115,-61],[-112,-60],[-109,-60],[-106,-61],[-103,-61],[-100,-62],[-97,-63],[-94,-65],[-91,-66],[-88,-69],[-85,-72],[-83,-75],[-83,-78],[-83,-81],[-83,-84],[-85,-87],[-88,-89],[-91,-90],[-94,-91],[-97,-91],[-100,-91],[-103,-91]],[[-306,-242],[-309,-241],[-312,-240],[-315,-239],[-318,-238],[-321,-235],[-324,-232],[-326,-229],[-327,-226],[-327,-223],[-327,-220],[-326,-217],[-324,-214],[-321,-211],[-318,-210],[-315,-209],[-312,-209],[-309,-209],[-306,-210],[-303,-211],[-300,-212],[-297,-214],[-294,-217],[-292,-220],[-290,-223],[-289,-226],[-289,-229],[-290,-232],[-291,-235],[-293,-238],[-296,-240],[-299,-241],[-302,-241],[-305,-242]],[[211,-606],[208,-605],[205,-604],[202,-602],[199,-600],[197,-597],[195,-594],[194,-591],[194,-588],[194,-585],[195,-582],[197,-579],[200,-578],[201,-575],[204,-573],[207,-572],[210,-572],[213,-572],[216,-572],[219,-573],[222,-575],[225,-577],[227,-580],[229,-583],[230,-586],[230,-589],[230,-592],[229,-595],[227,-598],[225,-601],[222,-603],[219,-604],[216,-605],[213,-605]],[[-22,-149],[-25,-148],[-28,-148],[-31,-147],[-34,-145],[-37,-144],[-39,-141],[-41,-138],[-42,-135],[-43,-132],[-43,-129],[-42,-126],[-39,-123],[-36,-121],[-33,-120],[-30,-119],[-27,-119],[-24,-119],[-21,-120],[-18,-120],[-15,-121],[-12,-123],[-9,-125],[-7,-128],[-6,-131],[-5,-134],[-5,-137],[-6,-140],[-7,-143],[-10,-146],[-13,-147],[-16,-148],[-19,-149]],[[52,-761],[49,-760],[46,-759],[43,-758],[40,-756],[37,-753],[35,-750],[33,-747],[33,-744],[34,-741],[36,-738],[39,-736],[42,-735],[45,-735],[48,-735],[51,-735],[54,-736],[57,-736],[60,-738],[63,-739],[66,-741],[68,-744],[70,-747],[70,-750],[70,-753],[69,-756],[67,-758],[64,-760],[61,-761],[58,-761],[55,-761]],[[-347,-328],[-349,-327],[-351,-326],[-353,-325],[-355,-323],[-357,-321],[-358,-319],[-358,-317],[-358,-315],[-358,-313],[-358,-311],[-357,-309],[-356,-307],[-355,-305],[-353,-304],[-351,-303],[-349,-302],[-347,-302],[-345,-302],[-343,-302],[-341,-302],[-339,-303],[-337,-304],[-335,-305],[-333,-307],[-331,-309],[-331,-311],[-330,-313],[-330,-315],[-330,-317],[-331,-319],[-332,-321],[-333,-323],[-335,-325],[-337,-326],[-339,-327],[-341,-328],[-343,-328],[-345,-328]],[[205,-108],[203,-107],[201,-106],[199,-104],[197,-102],[196,-100],[195,-98],[195,-96],[195,-94],[195,-92],[196,-90],[197,-88],[199,-86],[201,-84],[203,-83],[205,-83],[207,-82],[209,-83],[211,-83],[213,-83],[215,-84],[217,-86],[219,-88],[220,-90],[221,-92],[222,-94],[222,-96],[222,-98],[221,-100],[221,-102],[219,-104],[217,-106],[215,-107],[213,-108],[211,-108],[209,-108],[207,-108]],[[-110,-325],[-112,-324],[-114,-322],[-116,-320],[-117,-318],[-118,-316],[-119,-314],[-119,-312],[-119,-310],[-118,-308],[-117,-306],[-115,-304],[-113,-303],[-111,-302],[-109,-302],[-107,-302],[-105,-302],[-103,-303],[-101,-303],[-99,-304],[-97,-306],[-96,-308],[-95,-310],[-94,-312],[-94,-314],[-94,-316],[-94,-318],[-95,-320],[-96,-322],[-98,-323],[-100,-324],[-102,-325],[-104,-325],[-106,-325],[-108,-325]],[[144,-71],[142,-70],[140,-70],[138,-69],[136,-68],[134,-66],[133,-64],[132,-62],[132,-60],[132,-58],[133,-56],[134,-54],[136,-52],[138,-51],[140,-50],[142,-50],[144,-50],[146,-50],[148,-50],[150,-50],[152,-51],[154,-52],[156,-54],[158,-56],[159,-58],[159,-60],[159,-62],[158,-64],[157,-66],[155,-68],[153,-69],[151,-70],[149,-70],[147,-71],[145,-71]],[[-81,-558],[-83,-557],[-85,-555],[-87,-554],[-88,-552],[-89,-550],[-90,-548],[-90,-546],[-91,-544],[-91,-542],[-90,-540],[-89,-538],[-87,-536],[-85,-535],[-83,-535],[-81,-535],[-79,-535],[-77,-536],[-75,-536],[-73,-537],[-71,-539],[-69,-541],[-68,-543],[-67,-545],[-67,-547],[-67,-549],[-67,-551],[-67,-553],[-68,-555],[-70,-557],[-72,-558],[-74,-558],[-76,-558],[-78,-558],[-80,-558]]];
const STAR=[[-139,-552],[-196,-476],[-255,-506],[-235,-437],[-301,-397],[-244,-376],[-281,-301],[-214,-335],[-192,-265],[-163,-352],[-98,-336],[-135,-405],[-83,-457],[-148,-463]].map(([x,y])=>[x+269,y-140]); // звёздочка над лицом, ближе к центру
const RINGS=[[-120,-612,31,66,58,16],[-203,-160,44,65,58,17]]; // кольцо у самой пасти убрано
const MOUTH=[[203,-295],[180,-294],[157,-293],[134,-291],[111,-286],[89,-276],[68,-255],[58,-232],[58,-209],[68,-186],[90,-170],[112,-164],[135,-161],[158,-162],[181,-161],[204,-161],[227,-162],[250,-166],[273,-162],[296,-162],[319,-165],[342,-163],[365,-162],[388,-163],[411,-163],[434,-170],[455,-190],[464,-213],[462,-236],[452,-259],[431,-279],[408,-288],[385,-292],[365,-293],[342,-294],[319,-294],[296,-295],[273,-295],[251,-294],[228,-292],[205,-295]];
const CX=BODY.reduce((s,p)=>s+p[0],0)/BODY.length,CY=BODY.reduce((s,p)=>s+p[1],0)/BODY.length;
const TOP_T=[[122,42],[180,36],[229,38],[294,45],[358,42],[418,44]],BOT_T=[[116,47],[185,50],[258,48],[330,53],[393,50]];
const MTOP=-295,MBOT=-161,MMID=-228;

// тело: каждая точка контура плавно гуляет; ложноножка тянет перёд; st — растяжение вперёд, sy — по высоте, bump — проглоченный комок
function bodyPts(o){const t=o.t||0;return BODY.map(([x,y])=>{const dx=x-CX,dy=y-CY,a=Math.atan2(dy,dx),r=Math.hypot(dx,dy);
 let k=1+.034*Math.sin(3*a+t*1.1)+.024*Math.sin(4*a-t*1.6+1)+.014*Math.sin(7*a+t*2.3); // по краю бегут мягкие волны
 let X=CX+dx*k,Y=CY+dy*k;
 const front=Math.max(0,dx*FS()/600);X+=FS()*o.st*front*front*420+o.st*dx*.15;          // ложноножка вперёд
 Y=Y*o.sy;X=CX+(X-CX)*o.sx;
 if(o.bump>0){const d=Math.abs(X-o.bx);if(d<260){const f=.5+.5*Math.cos(d/260*Math.PI),l=r||1;X+=dx/l*f*o.bump*34;Y+=Math.min(0,dy)/l*f*o.bump*34}} // комок мягко раздувает бока
 return[X,Math.min(Y,8+Math.max(0,y))]})}
function drawAmoeba(o){const P=bodyPts(o),t=o.t||0,sl=o.sl||0;
 g.beginPath();cr(P,true);g.fillStyle=COL.body;g.fill();
 g.save();g.beginPath();cr(P,true);g.clip();
 // начинка: плещется против движения и тянется за ложноножкой
 g.save();g.translate(sl+o.st*90*FS(),0);g.translate(0,-0);g.scale(o.sx,o.sy);
 // каждая крошка начинки висит в теле, как в киселе: своё медленное плавание и своя задержка при толчках
 const J=o.jel||[],jo=i=>J[i]||{ox:0,oy:0,a:0};
 const shape=(pts,i,col)=>{const q=jo(i),cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cy=pts.reduce((a,p)=>a+p[1],0)/pts.length,w=1+.05*Math.sin(t*1.3+i*1.9),h=2-w;
  g.save();g.translate(cx+q.ox,cy+q.oy);g.rotate(q.a);g.scale(w,h);g.beginPath();cr(pts.map(([x,y])=>[x-cx,y-cy]),true);g.fillStyle=col;g.fill();g.restore()};
 SPOTS.forEach((sp,i)=>shape(sp,i,COL.spot));
 shape(NUC,SPOTS.length,COL.nuc);
 {const i=SPOTS.length+1,q=jo(i),sx=STAR.reduce((a,p)=>a+p[0],0)/STAR.length,sy=STAR.reduce((a,p)=>a+p[1],0)/STAR.length;g.save();g.translate(sx+q.ox,sy+q.oy);g.rotate(.15*Math.sin(t*.8)+q.a);g.beginPath();g.moveTo(STAR[0][0]-sx,STAR[0][1]-sy);for(const p of STAR)g.lineTo(p[0]-sx,p[1]-sy);g.closePath();g.fillStyle=COL.star;g.fill();g.restore()}
 RINGS.forEach(([x,y,rx,ry,a,th],k)=>{const q=jo(SPOTS.length+2+k),w=1+.06*Math.sin(t*1.5+k*2.3);g.beginPath();g.ellipse(x+q.ox,y+q.oy,rx*w,ry*(2-w),a*Math.PI/180+q.a,0,TAU);g.lineWidth=th;g.strokeStyle=COL.ring;g.stroke()});
 if(o.bump>0){g.beginPath();g.ellipse(o.bx,-300,60*o.bump,48*o.bump,0,0,TAU);g.fillStyle=COL.nuc;g.globalAlpha=.55;g.fill();g.globalAlpha=1}
 g.restore();
 g.restore();
 g.beginPath();cr(P,true);strokeNow();
 // лицо: глаза и пасть сидят на переднем крае и уезжают вместе с ложноножкой
 const fx=o.st*260*FS()-211+60*(TURN-1),fy=(o.sy-1)*-300;
 g.save();g.translate(fx,fy);
 dot(170,-318,32);dot(372,-318,32);
 const op=o.mouth,MCX=271,LL=120;
 if(op<.22){g.beginPath();g.moveTo(MCX-LL/2,MMID);g.lineTo(MCX+LL/2,MMID);strokeNow(LWR*2.2)} // закрыта — просто линия
 else{const k=clamp((op-.22)/.5,0,1),sxm=lerp(LL/406,1,ease(k)),vy=op;
  const tf=([x,y])=>[MCX+(x-MCX)*sxm,MMID+(y-MMID)*vy],top=MMID+(MTOP-MMID)*vy,bot=MMID+(MBOT-MMID)*vy;
  const M=MOUTH.map(tf);
  g.beginPath();cr(M,true);g.fillStyle=COL.mouth;g.fill();
  g.save();g.beginPath();cr(M,true);g.clip();g.fillStyle=COL.tooth;
  const th=clamp((op-.3)*1.4,0,1);
  if(th>0){for(const[x,w]of TOP_T){const X=MCX+(x-MCX)*sxm;g.beginPath();g.moveTo(X-w/2,top-4);g.lineTo(X+w/2,top-4);g.lineTo(X,top+40*th*Math.min(1.25,vy));g.closePath();g.fill()}
   for(const[x,w]of BOT_T){const X=MCX+(x-MCX)*sxm;g.beginPath();g.moveTo(X-w/2,bot+4);g.lineTo(X+w/2,bot+4);g.lineTo(X,bot-44*th*Math.min(1.25,vy));g.closePath();g.fill()}}
  g.restore();g.beginPath();cr(M,true);strokeNow()}
 g.restore()}
function blob(x,y,r,t){const P=[];for(let i=0;i<14;i++){const a=i/14*TAU,k=1+.12*Math.sin(3*a+t*2)+.08*Math.sin(5*a-t*3);P.push([x+Math.cos(a)*r*k,Math.min(y+Math.sin(a)*r*k*.8,4)])}
 g.beginPath();cr(P,true);g.fillStyle=COL.body;g.fill();strokeNow()}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.amoeba=_sp.make({id:'amoeba',COL,K:.062,H:880,init,step,params,render,setG,setLW,setTurn});
// приманка: оторванный кусок амёбы, дрожит, как кисель
SPR.decoy=_sp.make({id:'decoy',COL,K:.1,H:180,init:()=>({}),step(){},params:(u,A,t)=>({t}),render:o=>blob(0,-70,105,o.t),setG,setLW,setTurn});
})();

// ===== paramecium (concepts/paramecium-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={rim:'#9BE6FD',body:'#36BCEB',light:'#73D4F4',dark:'#2AA4D6',leg:'#43C5F4',cil:'#2CA9E0',mouth:'#2E102F',tooth:'#FDF6E9',shadow:'#14112B'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=INK;g.fill()}
function sampleCR(P,n){const N=P.length,at=i=>P[clamp(i,0,N-1)],out=[];
 for(let k=0;k<=n;k++){const u=k/n*(N-1),i=Math.min(N-2,Math.floor(u)),f=u-i,a=at(i-1),b=at(i),c2=at(i+1),d=at(i+2),f2=f*f,f3=f2*f;
  out.push([0,1].map(j=>.5*(2*b[j]+(-a[j]+c2[j])*f+(2*a[j]-5*b[j]+4*c2[j]-d[j])*f2+(-a[j]+3*b[j]-3*c2[j]+d[j])*f3)))}return out}
// лента вдоль средней линии C с полушириной w(k); кончик круглый
function ribbon(C,wf){const Lp=[],Rp=[];for(let k=0;k<C.length;k++){const a=C[Math.max(0,k-1)],b=C[Math.min(C.length-1,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,w=wf(k/(C.length-1));
  Lp.push([C[k][0]+nx*w,C[k][1]+ny*w]);Rp.push([C[k][0]-nx*w,C[k][1]-ny*w])}
 const e=C[C.length-1],q=C[C.length-2],ang=Math.atan2(e[1]-q[1],e[0]-q[0]),we=wf(1);
 g.beginPath();g.moveTo(Lp[0][0],Lp[0][1]);for(const p of Lp)g.lineTo(p[0],p[1]);g.arc(e[0],e[1],we,ang+Math.PI/2,ang-Math.PI/2,true);for(let k=Rp.length-1;k>=0;k--)g.lineTo(Rp[k][0],Rp[k][1]);g.closePath()}
// многоугольник со скруглёнными углами (звезда)
function roundPoly(P,r){const n=P.length;g.beginPath();const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];const s=m(P[n-1],P[0]);g.moveTo(s[0],s[1]);for(let i=0;i<n;i++){const b=P[i],d=P[(i+1)%n];g.arcTo(b[0],b[1],(b[0]+d[0])/2,(b[1]+d[1])/2,r)}g.closePath()}

// обведено по эскизу; начало координат — земля посередине ножек
const BODY=[[77,-887],[41,-881],[6,-870],[-26,-854],[-56,-833],[-85,-809],[-114,-785],[-144,-762],[-175,-741],[-207,-723],[-240,-707],[-273,-690],[-304,-670],[-333,-647],[-358,-619],[-379,-589],[-395,-556],[-407,-521],[-413,-485],[-414,-449],[-409,-412],[-399,-378],[-383,-345],[-362,-315],[-337,-288],[-308,-265],[-276,-247],[-243,-232],[-208,-220],[-171,-212],[-133,-207],[-95,-204],[-57,-202],[-18,-203],[21,-206],[59,-210],[96,-216],[133,-223],[169,-233],[204,-245],[238,-259],[270,-277],[300,-298],[327,-322],[351,-350],[372,-380],[389,-413],[401,-447],[410,-484],[413,-521],[413,-558],[408,-595],[399,-631],[386,-666],[370,-699],[352,-731],[330,-761],[306,-790],[280,-815],[251,-838],[220,-857],[186,-872],[151,-882],[114,-887]];
const INNER=[[77,-834],[46,-828],[17,-817],[-12,-802],[-39,-784],[-66,-764],[-92,-743],[-118,-724],[-146,-706],[-173,-689],[-202,-673],[-230,-658],[-257,-641],[-283,-622],[-306,-601],[-326,-576],[-342,-549],[-354,-520],[-361,-490],[-363,-459],[-359,-428],[-350,-399],[-337,-371],[-319,-346],[-297,-323],[-272,-304],[-245,-288],[-216,-275],[-185,-266],[-153,-259],[-121,-254],[-88,-251],[-54,-251],[-21,-251],[12,-254],[45,-257],[78,-262],[110,-268],[141,-276],[172,-286],[202,-298],[230,-313],[257,-330],[282,-350],[304,-373],[323,-398],[339,-426],[351,-456],[359,-486],[363,-518],[363,-550],[360,-581],[353,-613],[342,-643],[329,-672],[313,-701],[295,-727],[274,-752],[251,-774],[225,-794],[198,-811],[169,-824],[139,-832],[108,-836]];
const NUC=[[-261,-575],[-263,-564],[-268,-554],[-276,-547],[-285,-545],[-294,-547],[-302,-554],[-307,-564],[-309,-575],[-307,-586],[-302,-596],[-294,-603],[-285,-605],[-276,-603],[-268,-596],[-263,-586]];
const SPOTS=[[179,-415,41,66,74],[280,-543,25,34,81],[17,-335,26,40,88],[53,-770,19,19,0]];
const DOTS=[[12,-490,25]];
const EYES=[[-21,-672,33],[224,-679,33]];
const MOUTH0=[[512,-538],[497,-536],[482,-533],[468,-529],[454,-523],[441,-516],[429,-507],[419,-495],[411,-482],[407,-468],[407,-453],[410,-439],[417,-426],[428,-415],[441,-407],[454,-401],[469,-398],[484,-396],[500,-396],[516,-397],[531,-400],[545,-404],[559,-410],[572,-417],[584,-426],[594,-438],[601,-450],[605,-465],[606,-480],[602,-495],[595,-507],[584,-518],[571,-526],[557,-532],[543,-535],[528,-537]];
const TEETH0=[[[506,-536],[521,-491],[537,-534]],[[469,-527],[485,-490],[500,-535]],[[545,-534],[559,-490],[573,-522]],[[462,-525],[436,-510],[449,-482]],[[559,-447],[546,-406],[572,-419]],[[450,-441],[436,-412],[462,-401]],[[537,-404],[522,-441],[507,-398]],[[486,-439],[469,-399],[499,-399]]];
const LEGS=[[[-268,-288,12.5],[-268,-266,12.5],[-266,-244,12.3],[-264,-221,12],[-263,-199,11.8],[-265,-177,11.5],[-270,-154,11.3],[-276,-132,11],[-283,-110,10.8],[-288,-87,10.6],[-290,-65,10.4],[-289,-43,10.2],[-287,-20,8.5],[-286,2,5.5]],[[-152,-254,12.5],[-152,-235,12.5],[-154,-215,12.3],[-157,-195,12],[-163,-176,11.8],[-171,-156,11.5],[-180,-136,11.3],[-188,-116,11],[-192,-97,10.8],[-194,-77,10.6],[-194,-57,10.4],[-193,-37,10.2],[-194,-18,8.5],[-198,2,5.5]],[[-50,-247,12.5],[-52,-228,12.5],[-56,-209,12.3],[-63,-190,12],[-71,-171,11.8],[-78,-151,11.5],[-82,-132,11.3],[-84,-113,11],[-83,-94,10.8],[-81,-75,10.6],[-80,-56,10.4],[-82,-36,10.2],[-86,-17,8.5],[-92,2,5.5]],[[64,-256,12.5],[64,-236,12.5],[63,-216,12.3],[62,-196,12],[62,-176,11.8],[66,-157,11.5],[72,-137,11.3],[80,-117,11],[87,-97,10.8],[92,-77,10.6],[94,-57,10.4],[94,-38,10.2],[92,-18,8.5],[92,2,5.5]],[[164,-277,12.5],[163,-255,12.5],[163,-234,12.3],[166,-212,12],[172,-191,11.8],[179,-169,11.5],[186,-148,11.3],[192,-127,11],[195,-105,10.8],[194,-84,10.6],[192,-62,10.4],[191,-41,10.2],[191,-19,8.5],[194,2,5.5]],[[272,-323,12.5],[272,-298,12.5],[274,-273,12.3],[278,-248,12],[283,-223,11.8],[287,-198,11.5],[288,-173,11.3],[286,-148,11],[282,-123,10.8],[278,-98,10.6],[275,-73,10.4],[274,-48,10.2],[276,-23,8.5],[280,2,5.5]]];
const CIL=[[[441,-705],[426,-713],[414,-730],[397,-743],[380,-747]],[[397,-693],[382,-703],[366,-719],[349,-728],[332,-730]],[[355,-678],[340,-685],[322,-701],[304,-709],[286,-710]],[[313,-657],[296,-664],[278,-678],[261,-685],[243,-686]],[[267,-632],[250,-641],[233,-653],[216,-660],[199,-661]],[[224,-607],[210,-613],[195,-629],[180,-638],[164,-641]],[[181,-587],[169,-596],[160,-610],[146,-624],[131,-631]],[[119,-569],[127,-581],[121,-597],[111,-612],[95,-624]],[[85,-566],[83,-577],[77,-594],[66,-610],[50,-622]],[[50,-566],[38,-579],[31,-596],[19,-613],[2,-626]],[[2,-568],[-10,-580],[-18,-597],[-32,-613],[-49,-624]],[[-45,-568],[-57,-580],[-67,-596],[-83,-611],[-100,-620]],[[-88,-565],[-104,-572],[-119,-591],[-138,-604],[-157,-609]],[[-140,-555],[-158,-565],[-176,-581],[-195,-591],[-214,-592]],[[-186,-540],[-206,-547],[-226,-560],[-246,-567],[-266,-567]],[[-228,-520],[-247,-526],[-267,-537],[-287,-541],[-307,-539]],[[-265,-497],[-284,-501],[-304,-509],[-324,-511],[-344,-507]],[[-300,-469],[-319,-470],[-339,-473],[-359,-471],[-379,-463]],[[-329,-439],[-349,-434],[-370,-435],[-390,-431],[-411,-420]],[[-356,-403],[-375,-395],[-394,-393],[-413,-387],[-432,-374]],[[-376,-360],[-392,-353],[-409,-350],[-425,-343],[-442,-329]],[[-385,-307],[-402,-312],[-419,-305],[-436,-292],[-448,-274]],[[-383,-290],[-392,-276],[-410,-264],[-426,-247],[-434,-229]],[[-359,-244],[-374,-245],[-390,-234],[-404,-218],[-412,-202]],[[-329,-223],[-347,-220],[-365,-206],[-380,-188],[-389,-170]],[[-286,-212],[-306,-206],[-326,-188],[-341,-168],[-351,-148]],[[-249,-214],[-263,-206],[-272,-190],[-284,-175],[-300,-161]],[[-209,-222],[-222,-211],[-228,-195],[-236,-178],[-249,-163]],[[-171,-234],[-184,-223],[-189,-207],[-198,-192],[-210,-177]],[[-132,-248],[-146,-236],[-152,-222],[-161,-208],[-173,-195]],[[-91,-262],[-105,-251],[-111,-238],[-119,-223],[-130,-210]],[[-49,-273],[-62,-264],[-69,-251],[-77,-237],[-88,-223]],[[-6,-280],[-19,-273],[-27,-261],[-35,-247],[-47,-233]],[[41,-284],[27,-279],[17,-269],[8,-255],[-6,-242]],[[88,-283],[74,-280],[63,-270],[53,-256],[38,-244]],[[136,-279],[121,-278],[109,-269],[98,-255],[83,-242]],[[183,-277],[168,-276],[156,-266],[146,-251],[131,-237]],[[226,-276],[216,-273],[205,-261],[196,-246],[182,-232]],[[269,-279],[263,-272],[255,-260],[248,-245],[235,-230]],[[312,-284],[311,-276],[304,-263],[298,-249],[286,-234]],[[354,-291],[358,-282],[353,-268],[347,-254],[336,-240]],[[396,-300],[405,-290],[402,-276],[397,-262],[387,-248]],[[436,-311],[447,-304],[445,-291],[442,-278],[434,-264]],[[475,-324],[486,-317],[485,-304],[482,-291],[475,-277]],[[510,-338],[523,-334],[523,-321],[522,-308],[517,-295]],[[546,-356],[557,-352],[560,-339],[559,-326],[555,-313]],[[593,-385],[591,-374],[596,-363],[598,-352],[595,-340]],[[620,-408],[620,-399],[624,-390],[628,-381],[630,-371]],[[632,-418],[642,-420],[654,-416],[666,-416],[678,-418]],[[664,-457],[667,-445],[681,-444],[694,-445],[707,-452]],[[681,-486],[689,-477],[702,-478],[714,-481],[727,-489]],[[697,-524],[704,-514],[717,-517],[730,-523],[741,-533]],[[703,-581],[709,-596],[724,-606],[735,-620],[740,-636]],[[694,-618],[701,-632],[713,-647],[719,-662],[719,-678]],[[678,-649],[683,-664],[689,-679],[691,-694],[688,-710]],[[656,-673],[656,-688],[660,-704],[660,-719],[654,-735]],[[613,-698],[625,-707],[626,-723],[623,-739],[614,-755]],[[581,-708],[589,-720],[586,-735],[580,-750],[568,-764]],[[569,-710],[552,-718],[547,-736],[538,-754],[521,-768]],[[539,-714],[519,-714],[507,-732],[496,-752],[475,-766]],[[501,-714],[480,-713],[464,-729],[447,-750],[425,-760]]];
const STAR=[[-74,-510],[-120,-443],[-184,-479],[-153,-412],[-224,-371],[-143,-369],[-148,-294],[-100,-359],[-26,-328],[-64,-391],[1,-434],[-75,-433]].map(([x,y])=>[x-76,y-28]); // звёздочка — слева внизу, как на эскизе // 6 лучей: вершина, впадина, …
const CX=BODY.reduce((s,p)=>s+p[0],0)/BODY.length,CY=BODY.reduce((s,p)=>s+p[1],0)/BODY.length;
const M0=[MOUTH0.reduce((s,p)=>s+p[0],0)/MOUTH0.length,MOUTH0.reduce((s,p)=>s+p[1],0)/MOUTH0.length],MSH=[106-M0[0],-605-M0[1]];
const MOUTH=MOUTH0.map(([x,y])=>[x+MSH[0],y+MSH[1]]),TEETH=TEETH0.map(T=>T.map(([x,y])=>[x+MSH[0],y+MSH[1]]));
// поворот: TURN=1 — как на эскизе, холмик-голова справа; TURN=-1 — холмик и лицо перетекают влево
let TURN=1;const FACE_X=102;
// перетекание: у каждой точки контура свой луч из середины; радиус плавно меняется от эскиза к зеркальному
const BC=[0,-545];
function rayR(P,ang){let best=0;const dx=Math.cos(ang),dy=Math.sin(ang);for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ax=a[0]-BC[0],ay=a[1]-BC[1],ex=b[0]-a[0],ey=b[1]-a[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const tt=(ax*ey-ay*ex)/den,uu=(ax*dy-ay*dx)/den;if(tt>0&&uu>=0&&uu<=1&&tt>best)best=tt}return best}
function morphData(P){return P.map(([x,y])=>{const ang=Math.atan2(y-BC[1],x-BC[0]),r=Math.hypot(x-BC[0],y-BC[1]),rm=rayR(P.map(([u,v])=>[-u,v]),ang);return{ang,r,rm}})}
const BODY_M=morphData(BODY),INNER_M=morphData(INNER);
const morph=(D,w)=>D.map(d=>{const r=d.rm+(d.r-d.rm)*w;return[BC[0]+Math.cos(d.ang)*r,BC[1]+Math.sin(d.ang)*r]});
const PX=0,PY=-230;
// тень на ножках: всё, что выше косой линии (слева ниже, справа выше), в тени
const SH_A=[-350,-112],SH_B=[420,-168],shY=x=>SH_A[1]+(x-SH_A[0])*(SH_B[1]-SH_A[1])/(SH_B[0]-SH_A[0]);
const LSH=[[-700,-760],[800,-760],[800,shY(800)],[-700,shY(-700)]]; // точка, вокруг которой наклоняется тело (над ножками)
const EYE_DY=0,MOUTH_DY=0; // глаза опущены, рот поднят — ближе друг к другу
const MC=[MOUTH.reduce((s,p)=>s+p[0],0)/MOUTH.length,MOUTH.reduce((s,p)=>s+p[1],0)/MOUTH.length+MOUTH_DY];
// реснички: растут по краю тела (кроме низа, где ножки), длина и изгиб у каждой свои
const CILN=BODY.map((p,i)=>i).filter(i=>BODY[i][1]<-285);
// преобразование тела: желе, сплющивание/вытягивание, наклон, подъём
function bodyT(o){const cs=Math.cos(o.lean),sn=Math.sin(o.lean),sx=1+o.str*.1+o.sq*.07,sy=1-o.str*.06-o.sq*.11,t=o.t;
 const J=o.jel??1;return ([x,y],jel=1)=>{const dx=x-CX,dy=y-CY,a=Math.atan2(dy,dx),k=1+J*jel*(.011*Math.sin(3*a+t*1.7)+.008*Math.sin(5*a-t*2.4));
  let X=CX+dx*k,Y=CY+dy*k;X=PX+(X-PX)*sx;Y=PY+(Y-PY)*sy;const rx=X-PX,ry=Y-PY;return[PX+rx*cs-ry*sn+o.bx,PY+rx*sn+ry*cs+o.by]}}

function drawPara(o){const T=bodyT(o),t=o.t;
 const w=(TURN+1)/2,BM=morph(BODY_M,w),IM=morph(INNER_M,w);
 // реснички по краю: лежат под телом, бегут волной
 const wA=o.wave,wS=o.waveT,n=BM.length;
 for(const k of CILN){const b=BM[k],a=BM[(k+n-1)%n],d=BM[(k+1)%n];let tx=d[0]-a[0],ty=d[1]-a[1];const m=Math.hypot(tx,ty);tx/=m;ty/=m;let nx=ty,ny=-tx;if((b[0]-BC[0])*nx+(b[1]-BC[1])*ny<0){nx=-nx;ny=-ny}
  const s0=k/n,len=(150+26*Math.sin(k*2.7))*(1+o.fl*.18),curl=.35*Math.sin(k*1.9),rot=wA*Math.sin(wS-s0*TAU*7)+o.drag*ny*.9+o.fl*.15*Math.sin(t*40+s0*50);
  const pts=[];for(let j=0;j<=4;j++){const u=j/4,an=Math.atan2(ny,nx)+(rot+curl*u)*Math.pow(u,1.1),q=[b[0]-nx*10+Math.cos(an)*len*u,b[1]-ny*10+Math.sin(an)*len*u];pts.push(T(q))}
  ribbon(sampleCR(pts,12),u=>lerp(12.5,2.6,Math.pow(u,.9)));g.fillStyle=COL.cil;g.fill()}
 // ножки-реснички: верх прячется под телом, стопы стоят на земле
 LEGS.forEach((L,i)=>{const lg=o.legs[i],n=L.length,pts=[];
  for(let k=0;k<n;k++){const u=k/(n-1),s=ease(u),top=T(L[k],0),foot=[L[k][0]+lg.r+lg.lift*.35*u*u*o.mdir,L[k][1]-lg.lift*u*u+o.air];
   const wig=o.wig*Math.sin(u*TAU*.9-t*o.wigW+i*1.3)*Math.sin(Math.PI*u);pts.push([lerp(top[0],foot[0],s)+wig,lerp(top[1],foot[1],s)])}
  const C=sampleCR(pts,3*n),wf=u=>{const f=u*(n-1),k=Math.min(n-2,Math.floor(f)),q=f-k;return lerp(L[k][2],L[k+1][2],q)};
  ribbon(C,wf);g.fillStyle=COL.leg;g.fill();strokeNow();
  // косая тень от тела: привязана к телу и стоит на месте, ножки проходят сквозь неё
  g.save();g.beginPath();LSH.map(p=>T(p,0)).forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip();ribbon(C,wf);g.fillStyle=INK;g.fill();strokeNow();g.restore()});
 // тело: светлая кайма, внутри синее
 const BP=BM.map(p=>T(p)),IP=IM.map(p=>T(p));
 g.beginPath();cr(BP,true);g.fillStyle=COL.rim;g.fill();
 g.beginPath();cr(IP,true);g.fillStyle=COL.body;g.fill();
 // содержимое: каждый элемент сам по себе медленно плавает, как в желе, и по-своему запаздывает при рывках
 g.save();g.beginPath();cr(IP,true);g.clip();
 const dA=o.drift??1,EL=o.el||[];
 const off=i=>{const e=EL[i]||{x:0,y:0},ph=i*2.399,f=.55+(i%4)*.13;
  return[e.x+dA*(9*Math.sin(t*f+ph)+4*Math.sin(t*f*2.3+ph*1.7)),e.y+dA*(7*Math.cos(t*f*.83+ph*1.3)+3*Math.sin(t*f*1.9+ph*.6))]};
 const CSH=(TURN-1)*28,sl=(i,p)=>{const d=off(i);return T([p[0]+d[0]+CSH,p[1]+d[1]])};
 // ядро: плывёт и мягко меняет форму
 {const nc=[NUC.reduce((s,p)=>s+p[0],0)/NUC.length,NUC.reduce((s,p)=>s+p[1],0)/NUC.length];
  const P=NUC.map(([x,y],j)=>{const a=Math.atan2(y-nc[1],x-nc[0]),k=1+dA*(.045*Math.sin(2*a+t*1.1)+.03*Math.sin(3*a-t*1.6));return sl(0,[nc[0]+(x-nc[0])*k,nc[1]+(y-nc[1])*k])});
  g.beginPath();cr(P,true);g.fillStyle=COL.dark;g.fill()}
 SPOTS.forEach(([x,y,a,b,ang],i)=>{const[X,Y]=sl(1+i,[x,y]),q=t*(1.3+i*.35)+i*2;g.beginPath();g.ellipse(X,Y,a*(1+dA*.07*Math.sin(q)),b*(1-dA*.05*Math.sin(q)),ang*Math.PI/180+o.lean+dA*.12*Math.sin(t*.7+i*1.9),0,TAU);g.fillStyle=COL.light;g.fill()});
 {const sc=[STAR.reduce((s,p)=>s+p[0],0)/12,STAR.reduce((s,p)=>s+p[1],0)/12],e=EL[4]||{x:0},ra=e.x*.004+dA*.07*Math.sin(t*.6);
  const P=STAR.map(([x,y])=>{const dx=x-sc[0],dy=y-sc[1];return sl(4,[sc[0]+dx*Math.cos(ra)-dy*Math.sin(ra),sc[1]+dx*Math.sin(ra)+dy*Math.cos(ra)])});g.beginPath();g.moveTo(P[0][0],P[0][1]);for(const q of P)g.lineTo(q[0],q[1]);g.closePath();g.fillStyle=COL.light;g.fill();g.lineWidth=5;g.lineJoin='round';g.strokeStyle=COL.light;g.stroke()}
 DOTS.forEach(([x,y,r],i)=>{const[X,Y]=sl(5+i,[x,y]);g.beginPath();g.arc(X,Y,r,0,TAU);g.fillStyle=COL.dark;g.fill()});
 g.restore();g.beginPath();cr(BP,true);strokeNow();
 // глаза моргают
 const FD=(TURN-1)*FACE_X;
 for(const[x,y,r]of EYES){const[X,Y]=T([x+FD,y+EYE_DY]);_sp.eye(g,X,Y,r,r*o.blink,LWR,o.lean)}
 // рот: закрыт — короткая линия; при налёте резко распахивается зубастая пасть
 const mo=o.mo;
 const MCx=MC[0]+FD;
 if(mo<.1){const a=T([MCx-46,MC[1]-2]),b=T([MCx+46,MC[1]-2]),m=T([MCx,MC[1]-12]);g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(m[0],m[1],b[0],b[1]);strokeNow(LWR*1.8)}
 else{const mx=.55+.45*mo,my=mo,mp=([x,y])=>T([MCx+(x-MC[0])*mx,MC[1]+(y+MOUTH_DY-MC[1])*my]);
  const P=MOUTH.map(mp);g.beginPath();cr(P,true);g.fillStyle=COL.mouth;g.fill();
  g.save();g.beginPath();cr(P,true);g.clip();for(const Tt of TEETH){const Q=Tt.map(mp);g.beginPath();g.moveTo(Q[0][0],Q[0][1]);g.lineTo(Q[1][0],Q[1][1]);g.lineTo(Q[2][0],Q[2][1]);g.closePath();g.fillStyle=COL.tooth;g.fill()}g.restore();
  g.beginPath();cr(P,true);strokeNow()}}

const REST={jel:0,drift:0,t:0,lean:0,sq:0,str:0,bx:0,by:0,wave:.2,waveT:0,drag:0,fl:0,slx:0,sly:0,blink:1,mo:0,air:0,mdir:1,wig:5,wigW:2,legs:LEGS.map(()=>({r:0,lift:0}))};
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.param=_sp.make({id:'param',COL,K:.058,H:900,init,step,params,render,setG,setLW,setTurn});
})();

// ===== phage (concepts/phage-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={head:'#D886EA',facet:'#6E2488',neck:'#B45FCF',ring1:'#C67BD9',ring2:'#BA68CF',leg:'#D27FE8',needle:'#FBF4E4'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function strokeNow(w,col){g.lineWidth=w||LWR;g.strokeStyle=col||INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=INK;g.fill()}
function rrect(x0,y0,x1,y1,r){g.beginPath();g.moveTo(x0+r,y0);g.lineTo(x1-r,y0);g.arcTo(x1,y0,x1,y0+r,r);g.lineTo(x1,y1-r);g.arcTo(x1,y1,x1-r,y1,r);g.lineTo(x0+r,y1);g.arcTo(x0,y1,x0,y1-r,r);g.lineTo(x0,y0+r);g.arcTo(x0,y0,x0+r,y0,r);g.closePath()}

// снято с эскиза; начало координат — земля под центром (x=607, y=1140 на эскизе)
const P=(x,y)=>[x-607,y-1140];
const HEAD=[P(615,35),P(833,223),P(810,458),P(650,550),P(578,550),P(407,458),P(367,240)];
const FACETS=[[P(367,240),P(530,238),P(703,237),P(833,223)],[P(615,48),P(530,238)],[P(615,48),P(703,237)],[P(402,405),P(615,405),P(812,405)],
 [P(530,238),P(402,405)],[P(530,238),P(615,405)],[P(703,237),P(615,405)],[P(703,237),P(812,405)],[P(615,405),P(612,548)],[P(402,405),P(585,548)],[P(812,405),P(642,548)]];
const EYES=[P(623,308),P(759,308)],NEEDLE={b:P(768,391),h:33,tip:P(1052,394)};
const COLLAR=[P(503,548),P(720,622)],RINGS=[[622,676],[676,732],[732,788],[788,844]].map(([a,b])=>[P(525,a),P(697,b)]),PLATE=[P(462,844),P(752,932)];
// шипы воротника: по три с каждой стороны, ровные и симметричные — веером из середины боковины
const SPIKES=(()=>{const out=[],cy=585-1140;for(const side of[-1,1]){const ex=side<0?503-607+14:720-607-14;
 for(const[k,dy]of[[-1,-22],[0,0],[1,22]]){const a=(side<0?Math.PI:0)+side*k*.42,bx=ex,by=cy+dy,ca=Math.cos(a),sa=Math.sin(a),L=78,w=10;
  out.push([[bx-sa*w,by+ca*w],[bx+ca*L,by+sa*L],[bx+sa*w,by-ca*w]])}}return out})();
// ноги: бедро — колено — сгиб — ступня
const LEGS=[[P(465,872),P(225,790),P(100,935),P(62,1140)],[P(470,858),P(355,720),P(240,890),P(180,1140)],[P(465,895),P(380,900),P(350,945),P(325,1140)],
 [P(745,858),P(893,722),P(1055,865),P(1138,1140)],[P(750,872),P(880,835),P(958,920),P(1012,1140)],[P(750,895),P(840,890),P(865,930),P(878,1140)]];
const GROUP=[0,1,0,1,0,1];
// тени: прямой косой срез на каждой детали [nx,ny,t] — в тени всё, где nx*x+ny*y<t; привязаны к деталям и двигаются с ними
const SH={head:[0.454, -0.891, 548.5],collar:[0.643, -0.766, 401.5],plate:[0.259, -0.966, 208.0],plateR:[-1, 0, -135],rings:[[0.574, -0.819, 365.9], [0.515, -0.857, 343.5], [0.469, -0.883, 305.7], [0.485, -0.875, 252.9]],legs:[[0.574, 0.819, 45.7], [1, 0, 36.0], [0.643, 0.766, 26.1], [0.995, -0.105, 47.9], [0.783, -0.623, 11.8], [0.829, -0.559, 32.7]],needle:[[150,-724],[212,-727],[205,-686]]};
// полуплоскость для заливки тени (внутри клипа детали)
function hp([nx,ny,t]){const qx=nx*t,qy=ny*t,dx=-ny*3000,dy=nx*3000;g.beginPath();g.moveTo(qx-dx,qy-dy);g.lineTo(qx+dx,qy+dy);g.lineTo(qx+dx-nx*3000,qy+dy-ny*3000);g.lineTo(qx-dx-nx*3000,qy-dy-ny*3000);g.closePath()}     // тройки ног для бега: 0 — первая, 1 — вторая

// нога — сужающаяся лента с острыми суставами, от бедра к ступне
function leg(pts,shd){const n=pts.length,W=[40,46,32,7],L=[],R=[];
 for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c2=pts[Math.min(n-1,i+1)];
  let t1=[b[0]-a[0],b[1]-a[1]],t2=[c2[0]-b[0],c2[1]-b[1]];const l1=Math.hypot(...t1)||1,l2=Math.hypot(...t2)||1;t1=[t1[0]/l1,t1[1]/l1];t2=[t2[0]/l2,t2[1]/l2];
  if(i===0)t1=t2;if(i===n-1)t2=t1;let tx=t1[0]+t2[0],ty=t1[1]+t2[1];const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;
  const nx=-ty,ny=tx,m=1/Math.max(.35,nx*-t1[1]+ny*t1[0]),w=W[i]/2*Math.min(m,2.2);L.push([b[0]+nx*w,b[1]+ny*w]);R.push([b[0]-nx*w,b[1]-ny*w])}
 const path=()=>{g.beginPath();g.moveTo(L[0][0],L[0][1]);for(const q of L)g.lineTo(q[0],q[1]);for(let k=R.length-1;k>=0;k--)g.lineTo(R[k][0],R[k][1]);g.closePath()};
 path();g.fillStyle=COL.leg;g.fill();
 if(shd){const H=pts[0],K=pts[1],l=Math.hypot(K[0]-H[0],K[1]-H[1])||1,ux=(K[0]-H[0])/l,uy=(K[1]-H[1])/l,vx=-uy,vy=ux,Nx=shd[0]*ux+shd[1]*vx,Ny=shd[0]*uy+shd[1]*vy;
  // только у бедра: коробка вдоль первого отрезка ноги
  const U=Math.min(l*.8,150),box=[[-90,-90],[U,-90],[U,90],[-90,90]].map(([a,b])=>[H[0]+ux*a+vx*b,H[1]+uy*a+vy*b]);
  g.save();path();g.clip();g.beginPath();box.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip();g.restore()}
 path();strokeNow()}

// ноги перестраиваются от бедра к ступне, сохраняя рисунок с эскиза: если ступня ближе — колени поднимаются выше
function legPose(i,hip,foot){const o=LEGS[i],H0=o[0],F0=o[3],dx0=F0[0]-H0[0],dy0=F0[1]-H0[1],d0=Math.hypot(dx0,dy0),ux0=dx0/d0,uy0=dy0/d0;
 const dx=foot[0]-hip[0],dy=foot[1]-hip[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,bulge=clamp(Math.pow(d0/d,1.4),.6,1.7);
 return o.map((p,k)=>{if(k===0)return hip;if(k===3)return foot;const px=p[0]-H0[0],py=p[1]-H0[1],u=(px*ux0+py*uy0)/d0,v=(-px*uy0+py*ux0);
  return[hip[0]+ux*u*d-uy*v*bulge,hip[1]+uy*u*d+ux*v*bulge]})}

// o: by — подъём тела, lean — наклон головы, nd — выдвижение иглы, pump — волна впрыска (0..4), squash
function drawBody(o){
 // тарелка, хвост, воротник
 const ring=(k)=>{const[[x0,y0],[x1,y1]]=RINGS[k],f=o.pump>=0?Math.max(0,1-Math.abs(o.pump-k)):0,sx=1+.12*f,sy=1-.25*f,cx=(x0+x1)/2,cy=(y0+y1)/2;
  const rr=()=>rrect(cx+(x0-cx)*sx,cy+(y0-cy)*sy,cx+(x1-cx)*sx,cy+(y1-cy)*sy,26);rr();g.fillStyle=k%2?COL.ring2:COL.ring1;g.fill();
  g.save();g.clip();g.translate(cx,cy);g.scale(sx,sy);g.translate(-cx,-cy);g.restore();rr();strokeNow()};
 for(let k=0;k<4;k++)ring(k);
 const pl=()=>rrect(PLATE[0][0],PLATE[0][1],PLATE[1][0],PLATE[1][1],30);pl();g.fillStyle=COL.neck;g.fill();
 g.save();g.clip();g.restore();pl();strokeNow();
 // голова с воротником наклоняются вокруг шеи
 const nk=[0,COLLAR[1][1]];g.save();g.translate(nk[0],nk[1]);g.rotate(o.lean);g.translate(-nk[0],-nk[1]);
 // голова — точно как на эскизе (воротник просто рисуется поверх её низа)
 g.save();
 g.beginPath();g.moveTo(...HEAD[0]);for(const p of HEAD)g.lineTo(...p);g.closePath();g.fillStyle=COL.head;g.fill();
 g.save();g.beginPath();g.moveTo(...HEAD[0]);for(const p of HEAD)g.lineTo(...p);g.closePath();g.clip();
 for(const f of FACETS){g.beginPath();g.moveTo(...f[0]);for(const p of f)g.lineTo(...p);strokeNow(2.4,COL.facet)}
 
 if(o.flash>0){g.globalAlpha=o.flash*.35;g.fillStyle='#fff';g.fillRect(-300,-1200,700,800);g.globalAlpha=1}
 g.restore();
 g.beginPath();g.moveTo(...HEAD[0]);for(const p of HEAD)g.lineTo(...p);g.closePath();strokeNow(LWR*1.2);
 {const HC=P(600,0)[0],FC=(EYES[0][0]+EYES[1][0])/2,ex=x=>HC+(FC-HC)*TURN+(x-FC)*(1-.14*Math.abs(TURN));dot(ex(EYES[0][0]),EYES[0][1],34);dot(ex(EYES[1][0]),EYES[1][1],34)}
 // игла
 g.save();{const HC=P(600,0)[0];g.translate(HC,0);g.scale(TURN,1);g.translate(-HC,0)}{const b=NEEDLE.b,t=NEEDLE.tip,h=NEEDLE.h,dx=Math.max(0,o.nd)*1.3,bx=Math.min(0,o.nd)*.4; // игла вытягивается из головы: основание на месте, кончик выстреливает
 g.beginPath();g.moveTo(b[0]+bx,b[1]-h);g.lineTo(t[0]+dx,t[1]);g.lineTo(b[0]+bx,b[1]+h);g.ellipse(b[0]+bx,b[1],14,h,0,Math.PI/2,Math.PI*1.5);g.closePath();g.fillStyle=COL.needle;g.fill();strokeNow();
}g.restore();
 g.restore();
 // воротник с шипами — поверх низа головы
 for(const s of SPIKES){g.beginPath();g.moveTo(...s[0]);g.lineTo(...s[1]);g.lineTo(...s[2]);g.closePath();g.fillStyle=INK;g.fill()}
 const cl=()=>rrect(COLLAR[0][0],COLLAR[0][1],COLLAR[1][0],COLLAR[1][1],36);cl();g.fillStyle=COL.neck;g.fill();
 g.save();g.clip();g.restore();cl();strokeNow();
 g.restore()}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
const GRP=GROUP;
function init(){return{ph:0,by:0,bv:0,lean:0,lv:0,nd:0,pump:-1,flash:0,stab:-1,air:0,run:0,feet:LEGS.map(()=>({r:0,lift:0}))}}
function step(u,A,dt,t){let byT=8*Math.sin(t*2.4),leanT=.02*Math.sin(t*1.3),ndT=0;
 const v=Math.abs(A.v),walking=v>30&&!u.leap;A.run+=((walking?1:0)-A.run)*Math.min(1,dt*8);
 // бег тройками: одна тройка в воздухе, другая стоит
 if(walking){A.ph+=dt*Math.min(6,Math.max(2.6,v/120));const grp=Math.floor(A.ph)%2,k=A.ph%1,S=Math.sign(A.v||1)*Math.min(150,v*.2+60);
  A.feet.forEach((f,i)=>{if(GRP[i]===grp){f.r=lerp(-S/2,S/2,ease(k));f.lift=Math.sin(k*Math.PI)*38}else{f.r=S/2-S*k;f.lift=0}});byT=-12+6*Math.sin(A.ph*Math.PI*2);leanT=.04}
 else A.feet.forEach(f=>{f.r=lerp(f.r,0,Math.min(1,dt*10));f.lift=Math.min(30,Math.abs(f.r)*.8)});
 // прыжок: ноги поджаты, потом посадка — и сразу укол
 const leap=u.leapK!==undefined;A.air+=((leap?1:0)-A.air)*Math.min(1,dt*(leap?14:20));if(leap)byT=10;
 if(A.wasLeap&&!leap){A.stab=.25;A.bv-=300}A.wasLeap=leap;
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
function params(u,A){return{lean:A.lean*(u.f||1),nd:A.nd,pump:A.pump,flash:A.flash,by:-A.by,air:A.air,feet:A.feet.map(f=>({r:f.r,lift:f.lift}))}}
function render(o){const by=o.by;
 o.feet.forEach((f,i)=>{const L0=LEGS[i];const hip=[L0[0][0],L0[0][1]+by];let foot=[L0[3][0]+f.r,-f.lift];
  if(o.air>0){const tuck=[L0[3][0]*.85,by-170];foot=[lerp(foot[0],tuck[0],o.air),lerp(foot[1],tuck[1],o.air)]}
  leg(legPose(i,hip,foot),SH.legs[i])});
 g.save();g.translate(0,by);drawBody(o);g.restore()}
SPR.phage=_sp.make({id:'phage',COL,K:.046,H:1110,init,step,params,render,setG,setLW,setTurn});
// фажонок — тот же фаг, только маленький
SPR.mini=_sp.make({id:'mini',COL,K:.028,H:1110,init,step,params,render,setG,setLW,setTurn});
})();

// ===== volvox (concepts/volvox-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',OL='#33501A',BG='#DDF2A0';
const COL={body:'#D2F62E',spot:'#A7E138',hi:'#E2FC72',inner:'#4CCB5B',kid:'#D2F62E'};
const R=384,FL=128,RC=R-4+FL-10;      // единицы эскиза
const S=.44,GROUND=610;let LWR=3;   // масштаб, линия земли; контур тонкий, реснички — толстые сужающиеся ленты

function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function fillPath(p,col){g.beginPath();cr(p,true);g.fillStyle=col;g.fill()}
function strokeNow(){g.lineWidth=LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,rx,ry){g.beginPath();g.ellipse(x,y,rx,ry||rx,0,0,TAU);g.fillStyle=INK;g.fill()}
// светлый серп внутри круга: круг минус сдвинутый круг
function crescent(x,y,r,ox,oy,col){g.beginPath();g.arc(x,y,r,0,TAU);g.arc(x+ox,y+oy,r,0,TAU,true);g.fillStyle=col;g.fill('evenodd')}

const SPOTS=[[82,-335,14],[215,-163,18],[-283,-105,31],[287,-17,13],[-200,-250,10],[250,240,12]];
const ZS=.96,KS=.9,KR=.76,ZC=[0,110],zt=([x,y],k)=>[ZC[0]+(x-ZC[0])*(k||ZS),ZC[1]+(y-ZC[1])*(k||ZS)];
// желудок: круглое «яйцо», чуть уже сверху
const INNER=Array.from({length:40},(_,i)=>{const f=i/40*TAU,sy=Math.sin(f),k=1-.08*(1-sy);return[-6+Math.cos(f)*270*k,100+sy*214]});
// дочки: x, y, r, куда смотрит блик
const KID0=[[-38,-15,112,1],[-147,177,113,-1],[122,168,117,1]].map(([x,y,r,h])=>[...zt([x,y],KS),r*KR,h]);
const KSPOT=[[.29,-.64,.12],[-.6,.33,.08],[-.12,.61,.14],[.5,.3,.1]];

// жгутик — просто волнистая линия, по ней бежит волна
// профиль реснички, обведённый по 22 ресничкам эскиза и усреднённый: [расстояние от тела, отклонение вбок]
const FT=[[0,0],[10,-4.4],[20,-5.9],[30,-4.9],[40,-1.6],[50,4],[60,10.1],[70,14.5],[80,16.4],[90,15.8],[100,12.7],[110,6.4],[120,-4.1],[128,-12.5]];
function ftAt(u){for(let i=1;i<FT.length;i++)if(u<=FT[i][0]){const[a0,b0]=FT[i-1],[a1,b1]=FT[i],t=(u-a0)/(a1-a0);return b0+(b1-b0)*t}return FT[FT.length-1][1]}
function flag(a,r0,len,amp,ph){if(len<4)return;
 const dx=Math.cos(a),dy=Math.sin(a),M=32,P=[[dx*r0,dy*r0]],k=(len-11)/128;
 for(const[U,V]of FT){const r=r0+11+U*k,o=(V*(1+.12*Math.sin(ph*.7))+4*amp*Math.sin(U/112*TAU-ph)*(U/128))*k;P.push([dx*r-dy*o,dy*r+dx*o])} // кривая сама сглаживает точки профиля
 // ресничка — сплошная чёрная лента: у основания толще, к кончику тоньше, кончик круглый (как у Стентора)
 const n=P.length,Lf=[],Rt=[],W0=5,W1=2.8;
 for(let i=0;i<n;i++){const A=P[Math.max(0,i-1)],B=P[Math.min(n-1,i+1)];let nx=-(B[1]-A[1]),ny=B[0]-A[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;const w=W0+(W1-W0)*(i/(n-1));Lf.push([P[i][0]+nx*w,P[i][1]+ny*w]);Rt.push([P[i][0]-nx*w,P[i][1]-ny*w])}
 const E=P[n-1],an=Math.atan2(Lf[n-1][1]-E[1],Lf[n-1][0]-E[0]);
 g.beginPath();cr(Lf,false);g.arc(E[0],E[1],W1,an,an+Math.PI,false);Rt.reverse();g.lineTo(Rt[0][0],Rt[0][1]);crRest(Rt);g.closePath();g.fillStyle=INK;g.fill()}
function crRest(p){const n=p.length,at=i=>p[Math.max(0,Math.min(n-1,i))];for(let i=0;i<n-1;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}}

function rBody(f,o){if(!o.bulge)return R;let d=f-o.bulgeAng;d=Math.atan2(Math.sin(d),Math.cos(d));return R+o.bulge*Math.exp(-d*d/.16)}
function bodyPath(o){const p=[];for(let k=0;k<48;k++){const f=k/48*TAU,r=rBody(f,o);p.push([Math.cos(f)*r,Math.sin(f)*r])}return p}

// дочка: круг, пятна (крутятся с rot), светлый серп, глаза-точки; лицо всегда вертикально
function kid(x,y,r,hl,rot){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=COL.kid;g.fill();
 g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();
 crescent(x,y,r,-hl*r*.13,hl*r*.16,COL.hi);
 g.save();g.translate(x,y);g.rotate(rot||0);for(const[u,v,s]of KSPOT){g.beginPath();g.arc(u*r,v*r,s*r,0,TAU);g.fillStyle=COL.spot;g.fill()}g.restore();
 g.restore();
 g.beginPath();g.arc(x,y,r,0,TAU);const lw0=LWR;LWR=lw0*.9;strokeNow();LWR=lw0; // на маленьком круге та же линия кажется толще — делаем тоньше
 dot(x-r*.37,y-r*.12,r*.115);dot(x+r*.37,y-r*.12,r*.115)}

// o: th — поворот оболочки, ph — фаза волны, amp — размах, sl — плеск содержимого, bulge — выпячивание, kids — дочки
// блики снятые с эскиза: [угол°, внутренний радиус] — светлая полоса от края тела внутрь, неровная, как на эскизе
const HI_A=[[-156,384],[-150,361],[-140,319],[-130,318],[-120,332],[-110,324],[-100,323],[-90,342],[-84,384]];
const HI_B=[[44,384],[50,362],[60,349],[70,331],[80,331],[90,369],[95,384]];
function hiBand(pr){const a0=pr[0][0]*Math.PI/180,a1=pr[pr.length-1][0]*Math.PI/180,P=pr.map(([a,r])=>[Math.cos(a*Math.PI/180)*r,Math.sin(a*Math.PI/180)*r]);
 g.beginPath();g.arc(0,0,R+4,a0,a1,false);const Q=P.slice().reverse();g.lineTo(Q[0][0],Q[0][1]);crRest(Q);g.closePath();g.fillStyle=COL.hi;g.fill()}
function drawVolvox(o){
 for(let i=0;i<24;i++){const a=i/24*TAU+o.th;flag(a,rBody(a,o)-4,FL,o.amp,o.ph+i*1.3)}
 const bp=bodyPath(o);
 g.beginPath();cr(bp,true);g.fillStyle=COL.body;g.fill();
 g.save();g.beginPath();cr(bp,true);g.clip();
 hiBand(HI_A);hiBand(HI_B);
 g.save();g.rotate(o.th);for(const[x,y,r]of SPOTS){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=COL.spot;g.fill()}g.restore();
 g.save();g.translate(o.sl[0],o.sl[1]);g.rotate(o.sl[2]);
 // живот как мягкое желе: весь контур деформируется одной плавной волной (сжатие-растяжение + 2-я и 3-я гармоники)
 {const t=o.t||0,cy=100,sl=(o.sl[0]||0),e=.04*Math.sin(t*1.6)+clamp(Math.abs(sl)*.002,0,.08);
  const P=INNER.map(([x,y])=>{const dx=x,dy=y-cy,f=Math.atan2(dy,dx),m=1+.03*Math.sin(2*f+t*1.1)+.02*Math.sin(3*f-t*1.45+1);
   return[dx*m*(1+e)+sl*.35+dy*sl*.0006,cy+dy*m*(1-e*.8)]});
  // шарики изнутри мягко выпячивают стенку живота: где дочка ближе к краю, чем на запас, край отходит наружу
  const cx0=-6,D=P.map(()=>0);
  for(const kd of (o.kids||[])){if(!(kd.s>.05))continue;const kx=kd.x+(kd.ox||0),ky=kd.y+(kd.oy||0),need=kd.r*kd.s+34;
   P.forEach((q,i)=>{const d=Math.hypot(q[0]-kx,q[1]-ky);if(d<need)D[i]=Math.max(D[i],(need-d))})}
  const Ds=D.map((v,i)=>.25*D[(i+D.length-1)%D.length]+.5*v+.25*D[(i+1)%D.length]),Ds2=Ds.map((v,i)=>.25*Ds[(i+Ds.length-1)%Ds.length]+.5*v+.25*Ds[(i+1)%Ds.length]);
  P.forEach((q,i)=>{const ux=q[0]-cx0,uy=q[1]-cy,l=Math.hypot(ux,uy)||1;q[0]+=ux/l*Ds2[i]*1.15;q[1]+=uy/l*Ds2[i]*1.15});
  fillPath(P,COL.inner)}
 g.restore();
 g.restore();
 g.beginPath();cr(bp,true);strokeNow();
 g.save();g.translate(o.sl[0],o.sl[1]);g.rotate(o.sl[2]);for(const k of o.kids)if(k.s>.03){g.save();g.translate(k.x+(k.ox||0),k.y+(k.oy||0));g.rotate(k.a||0);kid(0,0,k.r*k.s,k.hl,o.th);g.restore()}g.restore();
 // лицо матери: глаза-овалы и рот полоской
 g.save();g.translate(o.sl[0]*.5,o.sl[1]*.5);dot(fxs(-87,18,70),-211,29,31);dot(fxs(123,18,70),-211,29,31);
 g.beginPath();g.moveTo(fxs(-20,18,70),-186);g.lineTo(fxs(50,18,70),-186);{const l0=LWR;LWR=l0*1.8;strokeNow();LWR=l0}g.restore();
}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
 A.kids.forEach((k,i)=>{k.s=i<A.nk?1:0;
  const tx=clamp(-acc*.1*(1+.35*i)-vx*.06,-45,45)+Math.sin(t*(.9+.41*i)+i*2.1)*14+Math.sin(t*(2.3+.5*i)+i)*4,
  ty=Math.sin(t*(1.2+.33*i)+i*1.3)*12+Math.cos(t*(2.7-.4*i)+i*2)*3+Math.min(25,Math.abs(acc)*.012);
  k.vx+=(-(22+7*i)*(k.ox-tx)-3.2*k.vx)*dt;k.vy+=(-(26+6*i)*(k.oy-ty)-3.2*k.vy)*dt;k.ox+=k.vx*dt;k.oy+=k.vy*dt;
  k.av+=(k.vx*.012-(7+2*i)*k.a-1.6*k.av)*dt;k.a+=k.av*dt;k.a=clamp(k.a,-.7,.7);
  const d=Math.hypot(k.ox,k.oy);if(d>48){k.ox*=48/d;k.oy*=48/d}});
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.qv+=5.5;const sg=Math.random()<.5?-1:1;A.sv+=sg*520;A.kids.forEach((k,i)=>{k.vx+=sg*(260+90*i);k.vy-=180+60*i})}}else A.hurt=0;
 A.bv+=(-120*(A.b-A.bT)-10*A.bv)*dt;A.b+=A.bv*dt;
 A.ph+=dt*(4+Math.abs(vx)/50)}
function params(u,A,t){const sq=A.q+.012*Math.sin(t*2.4);
 return{t,th:A.th,ph:A.ph,amp:Math.abs(A.v)>40?.6:1,sl:[A.s,Math.abs(A.s)*.15,A.s*.0025],bulge:A.b,bulgeAng:A.bAng,sq,
  kids:A.kids.map(k=>({...k}))}}
function render(o){g.save();g.scale(1+o.sq,1-o.sq);g.translate(0,-RC);drawVolvox(o);g.restore()}
SPR.volvox=_sp.make({id:'volvox',COL,K:.076,H:1030,init,step,params,render,setG,setLW,setTurn});
// дочь вольвокса: голый шарик без ресничек, катится
const KR0=KID0[0][2];
SPR.kid=_sp.make({id:'kid',COL,K:.13,H:KR0*2,init:()=>({th:0}),step(u,A,dt){A.th+=A.v*dt/KR0},params:(u,A)=>({th:A.th}),render:o=>kid(0,-KR0,KR0,1,o.th),setG,setLW,setTurn});
})();

// ===== stentor (concepts/stentor-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={body:'#FA5A84',stripe:'#FB88A8',rim:'#F95682',hi:'#FBA6C2',mouth:'#30101A',tooth:'#FBEBD2',foot:'#FEEED2'};
let LWR=3; // контур тонкий, как на эскизе; реснички — отдельно, толще
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function crTo(p){const n=p.length,at=i=>p[Math.max(0,Math.min(n-1,i))];for(let i=0;i<n-1;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=INK;g.fill()}

// ресничка — тот же профиль, что у Вольвокса (обведён по эскизу)
const FT=[[0,0],[10,-4.4],[20,-5.9],[30,-4.9],[40,-1.6],[50,4],[60,10.1],[70,14.5],[80,16.4],[90,15.8],[100,12.7],[110,6.4],[120,-4.1],[128,-12.5]];
function cil(bx,by,a,len,amp,ph){const dx=Math.cos(a),dy=Math.sin(a),k=len/128,P=[[bx-dx*8,by-dy*8]];
 for(const[U,V]of FT){const r=U*k,o=(V*(1+.15*Math.sin(ph*.7))+5*amp*Math.sin(U/112*TAU-ph)*(U/128))*k;P.push([bx+dx*r-dy*o,by+dy*r+dx*o])}
 // ресничка — сплошная чёрная «лента»: у основания толще, к кончику тоньше, кончик круглый
 const n=P.length,Lf=[],Rt=[],W0=5,W1=2.8;
 for(let i=0;i<n;i++){const A=P[Math.max(0,i-1)],B=P[Math.min(n-1,i+1)];let nx=-(B[1]-A[1]),ny=B[0]-A[0];const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;const w=W0+(W1-W0)*(i/(n-1));Lf.push([P[i][0]+nx*w,P[i][1]+ny*w]);Rt.push([P[i][0]-nx*w,P[i][1]-ny*w])}
 const E=P[n-1],an=Math.atan2(Lf[n-1][1]-E[1],Lf[n-1][0]-E[0]);
 g.beginPath();cr(Lf,false);g.arc(E[0],E[1],W1,an,an+Math.PI,false);Rt.reverse();g.lineTo(Rt[0][0],Rt[0][1]);crTo(Rt);g.closePath();g.fillStyle=INK;g.fill()}

// осевая линия ствола (снята с эскиза): x, y, ширина. Начало координат — земля под присоской
const SP=[[-4,-100,272],[-7.5,-175,243],[-13.5,-235,235],[-33.5,-295,239],[-60,-355,250],[-80.5,-415,265],[-91.5,-475,283],[-88.5,-535,309],[-70.5,-595,339],[-37.5,-655,379],[-2.5,-715,425],[26,-790,500]]; // обведено по эскизу построчно
function spine(o){const n=SP.length,P=SP.map(([x,y,w],i)=>{const s=i/(n-1);return[x+o.bend*s*s+o.lean*s,y*o.sy,w*o.sw]});
 return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)];return[p[0],p[1],p[2],1,0]})} // ширина откладывается по горизонтали — так её и мерили по эскизу
function onSpine(S,f,v){const i=Math.min(S.length-2,Math.floor(f)),t=f-i,A=S[i],B=S[i+1];const x=lerp(A[0],B[0],t),y=lerp(A[1],B[1],t),w=lerp(A[2],B[2],t),nx=lerp(A[3],B[3],t),ny=lerp(A[4],B[4],t);return[x+nx*v*w/2,y+ny*v*w/2,nx,ny,w]}

function drawStentor(o){
 const S=spine(o),n=S.length;
 // ствол
 const L=S.map(p=>[p[0]-p[3]*p[2]/2,p[1]-p[4]*p[2]/2]),Rr=S.map(p=>[p[0]+p[3]*p[2]/2,p[1]+p[4]*p[2]/2]).reverse();
 const bodyPath=()=>{g.beginPath();g.moveTo(L[0][0],L[0][1]);crTo(L);g.lineTo(Rr[0][0],Rr[0][1]);crTo(Rr);g.closePath()};
 bodyPath();g.fillStyle=COL.body;g.fill();
 g.save();bodyPath();g.clip();
 // полосы: дуги, как на эскизе — у левого края круто, к правому положе (обвивают ствол); идут вместе с изгибом
 {const crv=(a,b,c2,d,t)=>.5*((2*b)+(-a+c2)*t+(2*a-5*b+4*c2-d)*t*t+(-a+3*b-3*c2+d)*t*t*t);
  const spAt=y=>{const N=S.length;for(let i=0;i<N-1;i++){const A=S[i],B=S[i+1];if(y<=A[1]&&y>=B[1]){const t=(A[1]-y)/(A[1]-B[1]),P0=S[Math.max(0,i-1)],P3=S[Math.min(N-1,i+2)];return[crv(P0[0],A[0],B[0],P3[0],t),crv(P0[2],A[2],B[2],P3[2],t)/2]}}const E=y>S[0][1]?S[0]:S[N-1];return[E[0],E[2]/2]}; // плавная (кубическая) ось — полосы без изломов
  const edge=(yk,d)=>{const P=[];const hk=spAt(yk)[1];for(let j=0;j<=24;j++){const u=-1.5+j*.125,y=yk-hk*(.8*u-.28*u*u)+d,[cx,hw]=spAt(y);P.push([cx+u*hw,y])}return P};
  for(let k=-1;k<6;k++){const yk=(-70-k*172)*o.sy,T=edge(yk,0),B=edge(yk,88*o.sy).reverse();
   g.beginPath();cr(T,false);g.lineTo(B[0][0],B[0][1]);crTo(B);g.closePath();g.fillStyle=COL.stripe;g.fill()}}
 g.restore();
 g.beginPath();g.moveTo(L[0][0],L[0][1]);crTo(L);strokeNow();
 g.beginPath();g.moveTo(Rr[0][0],Rr[0][1]);crTo(Rr);strokeNow();
 // глаза — на стволе, держатся оси
 {const e=onSpine(S,7.15,.1);dot(fxs(e[0]-72,e[0],30),e[1],33);dot(fxs(e[0]+72,e[0],30),e[1],33)}
 // присоска
 drawFoot(o);
 // воронка
 const top=S[n-1];
 // воронка крепится к верху ствола и поворачивается вокруг этого места
 g.save();g.translate(top[0],top[1]);g.rotate(clamp(o.bend*.0008+o.tilt,-.18,.18));g.translate(36,-92);drawFunnel(o);g.restore();
}

function drawFoot(o){const W=276*o.fw,H=125*o.fh;const h=x=>H*Math.sqrt(Math.max(0,1-(x/W)**2))*.96+6;
 const xs=[-W,-207/276*W,-115/276*W,-1,112/276*W,203/276*W,W];
 for(let i=0;i<6;i++){const xa=xs[i],xb=xs[i+1],ta=xa*.8,tb=xb*.8,m=(ta+tb)/2;
  g.beginPath();g.moveTo(xa,0);g.lineTo(xb,0);g.quadraticCurveTo(xb*.95,-h(xb)*.6,tb,-h(tb));g.quadraticCurveTo(m,-h(m)-26,ta,-h(ta));g.quadraticCurveTo(xa*.95,-h(xa)*.6,xa,0);g.closePath();
  g.fillStyle=COL.foot;g.fill();strokeNow()}}

function drawFunnel(o){const RX=373,RY=155+(o.open-1)*60,IX=316,IY=Math.max(8,105*o.open);
 // реснички по краю, кроме передней нижней части
 for(let i=0;i<36;i++){const th=i/36*TAU;if(Math.sin(th)>.62&&Math.abs(Math.cos(th))<.62)continue;
  const x=Math.cos(th)*RX,y=Math.sin(th)*RY,nx=Math.cos(th)/RX,ny=Math.sin(th)/RY;cil(x,y,Math.atan2(ny,nx),104,o.amp,o.ph+i*1.3)}
 g.beginPath();g.ellipse(0,0,RX,RY,0,0,TAU);g.fillStyle=COL.rim;g.fill();
 g.save();g.beginPath();g.ellipse(0,0,RX,RY,0,0,TAU);g.clip();g.beginPath();g.ellipse(-8,-4,RX-22,RY-18,0,Math.PI*1.06,Math.PI*1.32);g.lineWidth=20;g.strokeStyle=COL.hi;g.lineCap='round';g.stroke();g.restore();
 g.beginPath();g.ellipse(0,0,RX,RY,0,0,TAU);strokeNow();
 // пасть
 g.save();g.beginPath();g.ellipse(2,2,IX,IY,0,0,TAU);g.fillStyle=COL.mouth;g.fill();g.clip();
 g.fillStyle=COL.tooth;
 const tooth=(t,top)=>{t-=.04;const x=t*IX,e=Math.sqrt(1-t*t),by=2+(top?-1:1)*e*IY,h=72*(1-.45*t*t)*Math.min(1,o.open*1.3),w=30*(1-.3*t*t);g.beginPath();g.moveTo(x-w,by+(top?-6:6));g.lineTo(x+w,by+(top?-6:6));g.lineTo(x,by+(top?h:-h));g.closePath();g.fill()};
 for(const t of[-.86,-.6,-.3,0,.3,.6,.86])tooth(t,true);
 for(const t of[-.88,-.64,-.38,-.12,.14,.4,.65,.88])tooth(t,false);
 g.restore();
 g.beginPath();g.ellipse(2,2,IX,IY,0,0,TAU);strokeNow();
}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.stentor=_sp.make({id:'stentor',COL,K:.062,H:1150,init,step,params,render,setG,setLW,setTurn});
})();

// ===== radiolaria (concepts/radiolaria-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={body:'#E0B8F8',hole:'#B468C8',face:'#AD5CBF',hi:'#EBD3FE',spike:'#FBF6E2'};
let LWR=3;
const R=331,CH=548;                     // радиус тела и высота центра над землёй (стоит на игле)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=INK;g.fill()}

// пятна решётки и «маска» лица — обведены по эскизу (координаты от центра тела)
const FACE=[[191,-15],[172,24],[142,53],[111,73],[75,78],[39,66],[16,55],[0,52],[-17,59],[-41,72],[-77,82],[-112,75],[-144,55],[-176,25],[-190,-15],[-171,-54],[-141,-83],[-110,-103],[-74,-108],[-40,-98],[-16,-86],[0,-82],[17,-87],[42,-100],[78,-112],[114,-105],[145,-84],[176,-55]];
const HOLES=[[[72,-275],[48,-259],[29,-256],[19,-255],[10,-255],[2,-255],[-9,-256],[-28,-259],[-51,-275],[-29,-291],[-9,-294],[2,-295],[10,-295],[18,-295],[29,-294],[49,-291]],[[-95,-221],[-111,-208],[-122,-202],[-131,-197],[-141,-193],[-155,-188],[-179,-183],[-199,-197],[-188,-221],[-174,-234],[-163,-242],[-152,-247],[-141,-252],[-129,-251],[-109,-253],[-80,-246]],[[194,-219],[203,-195],[185,-179],[161,-180],[144,-185],[132,-190],[121,-196],[109,-205],[95,-219],[86,-243],[105,-259],[128,-258],[144,-254],[156,-248],[167,-242],[179,-234]],[[75,-180],[68,-154],[43,-141],[21,-137],[3,-136],[-15,-137],[-36,-141],[-61,-154],[-69,-180],[-55,-205],[-36,-220],[-17,-228],[3,-230],[22,-227],[41,-219],[60,-204]],[[-230,-146],[-235,-139],[-240,-135],[-244,-130],[-251,-124],[-264,-115],[-281,-117],[-278,-135],[-273,-146],[-268,-153],[-263,-158],[-259,-164],[-251,-171],[-239,-175],[-221,-177],[-223,-158]],[[274,-138],[279,-126],[283,-107],[269,-97],[252,-107],[243,-116],[237,-123],[233,-130],[229,-138],[224,-149],[221,-169],[235,-179],[252,-168],[260,-158],[265,-151],[270,-145]],[[-117,-131],[-128,-119],[-137,-112],[-145,-105],[-156,-98],[-173,-88],[-198,-88],[-203,-111],[-196,-131],[-186,-143],[-177,-152],[-167,-158],[-156,-164],[-140,-170],[-115,-172],[-104,-152]],[[205,-120],[210,-101],[204,-81],[183,-78],[165,-88],[155,-95],[147,-102],[137,-109],[127,-120],[114,-141],[127,-158],[150,-157],[165,-153],[176,-148],[186,-141],[196,-133]],[[-224,-50],[-228,-39],[-232,-27],[-240,-14],[-255,0],[-276,2],[-289,-16],[-290,-35],[-286,-50],[-282,-61],[-277,-72],[-269,-84],[-255,-99],[-233,-103],[-222,-83],[-222,-64]],[[289,-11],[289,2],[286,17],[278,39],[258,52],[238,35],[231,16],[228,1],[227,-11],[227,-24],[229,-40],[236,-62],[258,-73],[276,-56],[284,-38],[287,-23]],[[-206,88],[-204,104],[-205,125],[-217,148],[-241,142],[-258,127],[-267,113],[-273,101],[-278,88],[-282,71],[-280,49],[-264,34],[-241,33],[-224,46],[-215,61],[-210,75]],[[196,97],[188,109],[181,118],[172,126],[160,134],[142,140],[119,138],[114,116],[123,97],[132,86],[141,78],[149,70],[160,62],[178,52],[201,56],[203,79]],[[268,118],[263,127],[258,134],[252,142],[242,153],[224,162],[211,149],[211,131],[215,118],[219,108],[224,100],[231,92],[242,84],[258,79],[276,84],[273,105]],[[-90,144],[-83,165],[-90,187],[-113,190],[-133,185],[-147,178],[-158,170],[-168,159],[-175,144],[-180,125],[-174,102],[-153,95],[-133,102],[-119,111],[-108,120],[-99,130]],[[77,157],[65,180],[50,197],[30,208],[9,213],[-12,210],[-32,199],[-49,181],[-59,157],[-54,131],[-32,116],[-11,109],[9,107],[30,108],[53,113],[75,130]],[[182,208],[170,222],[159,231],[148,238],[136,245],[118,252],[91,253],[82,231],[92,208],[102,194],[112,184],[123,176],[136,169],[155,163],[179,165],[192,185]],[[-181,204],[-174,217],[-173,237],[-193,234],[-206,227],[-212,221],[-218,217],[-223,212],[-230,204],[-238,191],[-238,172],[-217,176],[-206,181],[-198,186],[-192,191],[-187,197]],[[-71,236],[-77,251],[-89,259],[-102,261],[-112,260],[-121,258],[-130,254],[-139,247],[-148,236],[-154,219],[-135,214],[-121,215],[-112,216],[-104,217],[-95,219],[-81,224]],[[60,267],[43,285],[18,287],[5,285],[-2,285],[-11,286],[-26,290],[-52,287],[-63,267],[-43,250],[-25,244],[-13,242],[-2,241],[8,241],[22,243],[42,248]]];
// иглы с эскиза: угол, длина до кончика
const SPK_RB=342; // основание игл ближе к краю тела, чтобы не наезжать на пятна
const SPK=[[-90,550],[-45,576],[0,554],[45,556],[90,554],[135,568],[180,548],[-135,578]];
const HI=[[-152,331],[-144,293],[-136,287],[-128,295],[-120,291],[-112,282],[-104,285],[-96,331]];

function spike(a,len,k){if(k<=.02)return;const rb=SPK_RB,L=rb+(len-rb)*k,hw=36*Math.min(1,.4+k*.6),ca=Math.cos(a),sa=Math.sin(a);
 const B1=[ca*rb-sa*hw,sa*rb+ca*hw],B2=[ca*rb+sa*hw,sa*rb-ca*hw],T=[ca*L,sa*L];
 // игла — отдельная деталь с полным контуром (вместе с основанием): её можно отстрелить
 // основание скруглено — игла как вставленный в тело шип
 const C=[ca*(rb-hw*.8),sa*(rb-hw*.8)];
 g.beginPath();g.moveTo(B1[0],B1[1]);g.lineTo(T[0],T[1]);g.lineTo(B2[0],B2[1]);g.bezierCurveTo(B2[0]-ca*hw*.75,B2[1]-sa*hw*.75,C[0]+sa*hw*.6,C[1]-ca*hw*.6,C[0],C[1]);g.bezierCurveTo(C[0]-sa*hw*.6,C[1]+ca*hw*.6,B1[0]-ca*hw*.75,B1[1]-sa*hw*.75,B1[0],B1[1]);g.closePath();g.fillStyle=COL.spike;g.fill();strokeNow()}

// o: rot — поворот решётки и игл, puff — надутость, spk — длина каждой иглы 0..1, t — время
function drawRad(o){const t=o.t||0;
 g.beginPath();g.arc(0,0,R,0,TAU);g.fillStyle=COL.body;g.fill();
 g.save();g.beginPath();g.arc(0,0,R,0,TAU);g.clip();
 // блик (свет — не крутится)
 {const P=HI.map(([a,r])=>[Math.cos(a*Math.PI/180)*r,Math.sin(a*Math.PI/180)*r]);g.beginPath();g.arc(0,0,R+4,HI[0][0]*Math.PI/180,HI[HI.length-1][0]*Math.PI/180);const Q=P.slice().reverse();g.lineTo(Q[0][0],Q[0][1]);for(const q of Q)g.lineTo(q[0],q[1]);g.closePath();g.fillStyle=COL.hi;g.fill()}
 // пятна крутятся вместе с оболочкой и чуть дышат
 g.save();g.rotate(o.rot);HOLES.forEach((h,i)=>{const cx=h.reduce((s,p)=>s+p[0],0)/h.length,cy=h.reduce((s,p)=>s+p[1],0)/h.length;
  // пятно, которое при повороте заезжает под лицо, плавно сжимается и снова вырастает за ним
  const wx=cx*Math.cos(o.rot)-cy*Math.sin(o.rot),wy=cx*Math.sin(o.rot)+cy*Math.cos(o.rot),e=(wx/235)**2+((wy+17)/140)**2,e0=(cx/235)**2+((cy+17)/140)**2,vis=e>=e0?1:ease((e-.55)/Math.max(.05,e0-.55));if(vis<.03)return;
  const k=(1+.035*Math.sin(t*2.2+i*1.7))*vis;
  g.beginPath();cr(h.map(([x,y])=>[cx+(x-cx)*k,cy+(y-cy)*k]),true);g.fillStyle=COL.hole;g.fill()});g.restore();
 g.restore();
 g.beginPath();g.arc(0,0,R,0,TAU);strokeNow();
 // иглы
 SPK.forEach(([a,len],i)=>spike(a*Math.PI/180+o.rot+.03*Math.sin(t*3+i),len,o.spk[i]));
 // лицо — всегда прямо
 {const k=1+.02*Math.sin(t*2.6);
  g.beginPath();cr(FACE.map(([x,y])=>[fxs(x*k,0,60),y*k]),true);g.fillStyle=COL.face;g.fill();dot(fxs(-86.5,0,60),-17,37.5);dot(fxs(89.5,0,60),-17,37.5)}
}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.radio=_sp.make({id:'radio',COL,K:.06,H:1120,init,step,params,render,setG,setLW,setTurn});
// игла залпа — та же игла, что на теле
SPR.radio.needle=(ctx,lw,team)=>SPR.radio.paint(ctx,.036,lw,team,()=>{g.translate(-560*.55,0);spike(0,560,1)});
})();

// ===== slime (concepts/slime-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={cap:'#FDD206',blob:'#FCAE02',hi:'#FDF79A',stem:'#F8890A',stripe:'#F06304',under:'#14112B',rootB:'#14112B'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function crTo(p){const n=p.length,at=i=>p[Math.max(0,Math.min(n-1,i))];for(let i=0;i<n-1;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=INK;g.fill()}

// обведено по эскизу; начало координат — земля посередине ножки
const CAP=[[-448,-639],[-437,-608],[-421,-593],[-408,-587],[-373,-584],[-353,-590],[-335,-601],[-322,-601],[-309,-585],[-308,-571],[-298,-550],[-279,-535],[-258,-529],[-235,-533],[-220,-542],[-199,-572],[-186,-584],[-134,-592],[-92,-612],[-79,-609],[-45,-591],[-3,-582],[29,-582],[53,-586],[80,-596],[102,-609],[120,-611],[144,-603],[166,-590],[225,-540],[246,-533],[275,-532],[308,-543],[330,-560],[347,-580],[363,-618],[369,-623],[379,-626],[407,-619],[439,-621],[455,-626],[481,-642],[506,-675],[515,-711],[514,-733],[506,-764],[491,-789],[462,-817],[423,-839],[420,-847],[419,-881],[406,-918],[389,-943],[356,-971],[324,-985],[298,-990],[260,-990],[216,-982],[204,-991],[194,-1008],[177,-1022],[145,-1032],[96,-1036],[58,-1069],[28,-1087],[-17,-1100],[-64,-1100],[-101,-1091],[-138,-1073],[-167,-1049],[-196,-1002],[-207,-991],[-223,-982],[-271,-970],[-316,-951],[-354,-924],[-384,-892],[-412,-850],[-431,-802],[-436,-774],[-435,-744],[-419,-699],[-435,-682],[-444,-665]];
const UNDER=[[-450,-633],[-447,-621],[-434,-600],[-418,-588],[-402,-582],[-391,-580],[-373,-581],[-353,-587],[-335,-598],[-322,-598],[-313,-587],[-310,-568],[-304,-554],[-290,-538],[-278,-531],[-264,-527],[-245,-527],[-225,-535],[-216,-542],[-186,-506],[-169,-481],[-148,-442],[-134,-406],[-144,-435],[-163,-473],[-189,-512],[-215,-542],[-202,-559],[143,-439],[145,-436],[133,-406],[144,-433],[169,-479],[195,-514],[219,-540],[234,-533],[251,-529],[274,-529],[300,-536],[318,-546],[340,-566],[351,-581],[358,-595],[363,-613],[369,-620],[382,-622],[400,-617],[427,-616],[453,-622],[466,-628],[483,-640],[498,-656],[503,-665],[495,-654],[475,-635],[456,-624],[441,-619],[403,-617],[380,-623],[369,-621],[363,-614],[358,-597],[348,-578],[324,-552],[300,-537],[276,-530],[249,-530],[223,-539],[212,-546],[167,-587],[141,-602],[122,-608],[111,-609],[102,-607],[85,-596],[58,-585],[15,-579],[-6,-580],[-33,-585],[-51,-591],[-80,-607],[-94,-609],[-139,-588],[-184,-583],[-196,-573],[-211,-549],[-224,-537],[-241,-529],[-265,-528],[-282,-534],[-298,-547],[-309,-566],[-313,-589],[-321,-598],[-326,-600],[-334,-599],[-357,-586],[-371,-582],[-393,-581],[-403,-583],[-423,-592],[-442,-612],[-450,-636],[-450,-649],[-446,-665],[-450,-654]];
const STEM=[[-203,-560],[-202,-530],[-182,-505],[-166,-480],[-152,-455],[-140,-430],[-131,-405],[-124,-380],[-119,-355],[-115,-330],[-112,-305],[-112,-280],[-112,-255],[-114,-230],[-117,-205],[-121,-180],[-125,-155],[-131,-130],[-137,-105],[-144,-80],[-151,-55],[-158,-30],[-163,6],[163,6],[159,-30],[150,-55],[141,-80],[134,-105],[127,-130],[122,-155],[117,-180],[113,-205],[110,-230],[108,-255],[108,-280],[108,-305],[111,-330],[115,-355],[122,-380],[130,-405],[140,-430],[160,-470],[190,-515],[220,-560]]; // ножка по замерам краёв эскиза
const STRIPES=[[[-123,-530],[-99,-486],[-86,-454],[-70,-397],[-65,-369],[-61,-325],[-63,-213],[-74,-117],[-93,-8],[-56,-8],[-44,-138],[-39,-240],[-39,-330],[-44,-394],[-54,-454],[-69,-510]],[[-22,-495],[-17,-444],[-14,-368],[-17,-8],[18,-8],[14,-339],[17,-423],[23,-479]],[[61,-465],[56,-450],[47,-402],[39,-329],[38,-250],[44,-135],[57,-9],[94,-8],[70,-143],[64,-195],[60,-263],[61,-322],[67,-370],[77,-414],[90,-454]]];
const BLOBS=[[[32,-1012],[18,-1028],[10,-1033],[-8,-1040],[-25,-1043],[-63,-1041],[-86,-1034],[-102,-1026],[-113,-1018],[-127,-1003],[-138,-984],[-149,-948],[-157,-931],[-168,-916],[-186,-900],[-206,-891],[-223,-888],[-264,-891],[-294,-889],[-320,-879],[-340,-865],[-362,-839],[-375,-812],[-379,-782],[-371,-758],[-357,-742],[-341,-733],[-318,-728],[-297,-729],[-275,-735],[-259,-743],[-245,-753],[-216,-782],[-203,-790],[-184,-795],[-148,-798],[-128,-806],[-109,-823],[-99,-841],[-93,-864],[-91,-893],[-84,-910],[-71,-923],[-58,-930],[-14,-939],[16,-954],[30,-969],[35,-980],[37,-994]],[[449,-738],[438,-760],[412,-781],[386,-789],[366,-790],[350,-788],[322,-777],[297,-756],[282,-747],[243,-739],[230,-733],[220,-724],[211,-710],[209,-687],[212,-679],[221,-669],[236,-663],[249,-663],[261,-666],[295,-686],[308,-689],[330,-687],[365,-674],[381,-672],[404,-673],[423,-680],[442,-698],[449,-714]],[[-16,-706],[-20,-714],[-27,-721],[-39,-726],[-54,-726],[-68,-721],[-94,-704],[-152,-704],[-165,-698],[-174,-689],[-179,-676],[-178,-662],[-173,-653],[-167,-648],[-153,-643],[-131,-645],[-107,-657],[-95,-660],[-68,-657],[-45,-659],[-30,-667],[-19,-680],[-15,-692]]];
const HIS=[[[-31,-1074],[-36,-1079],[-46,-1082],[-66,-1082],[-78,-1079],[-93,-1071],[-115,-1054],[-120,-1045],[-119,-1037],[-116,-1033],[-108,-1030],[-92,-1033],[-64,-1051],[-44,-1055],[-35,-1059],[-30,-1066]],[[70,-997],[72,-990],[79,-985],[118,-985],[132,-981],[159,-966],[168,-967],[173,-974],[172,-982],[158,-995],[143,-1003],[124,-1009],[84,-1009],[75,-1005]],[[-210,-954],[-219,-962],[-228,-962],[-233,-960],[-248,-948],[-256,-945],[-283,-944],[-297,-940],[-306,-935],[-314,-927],[-317,-919],[-316,-913],[-313,-908],[-304,-904],[-292,-904],[-285,-906],[-253,-905],[-236,-909],[-227,-914],[-213,-930],[-209,-940]],[[493,-732],[485,-733],[479,-728],[472,-700],[464,-687],[448,-673],[427,-665],[421,-660],[419,-652],[425,-644],[440,-643],[457,-648],[471,-656],[486,-671],[495,-688],[500,-710],[499,-723]],[[-360,-689],[-364,-692],[-371,-693],[-382,-690],[-393,-684],[-406,-670],[-407,-662],[-405,-658],[-399,-655],[-393,-656],[-377,-669],[-364,-675],[-359,-681]]];
const EYES=[[60,-872,36.7],[304,-872,36.7]]; // расставлены шире, рот посередине
const MOUTH_X=182,MOUTH_Y=-846;
const ROWS=[[-555,-203,-193],[-530,-202,-122],[-505,-182,-51],[-480,-166,19],[-455,-152,89],[-430,-140,140],[-405,-131,130],[-380,-124,122],[-355,-119,115],[-330,-115,111],[-305,-112,108],[-280,-112,108],[-255,-112,108],[-230,-114,110],[-205,-117,113],[-180,-121,117],[-155,-125,122],[-130,-131,127],[-105,-137,134],[-80,-144,141],[-55,-151,150],[-30,-158,159]];
const CCX=CAP.reduce((s,p)=>s+p[0],0)/CAP.length,CCY=CAP.reduce((s,p)=>s+p[1],0)/CAP.length;
const poly=(P)=>{g.beginPath();cr(P,true)};

// корни-ножки: передний ряд сливается с ножкой, задний темнее и стоит позади
const LH=130; // высота корней: от низа ножки до земли
const ROOTS=[];
[-88,-30,30,88].forEach(bx=>ROOTS.push({row:1,bx,fx:bx*1.98,w0:27,w1:8.5}));
[-108,-54,0,54,108].forEach(bx=>ROOTS.push({row:0,bx,fx:bx*1.92,w0:35,w1:10.5}));
ROOTS.forEach((r,i)=>{r.i=i;r.s=r.fx<0?-1:1;r.off=((-(r.fx/480)*1.5)%1+1)%1});
const FRONT=ROOTS.filter(r=>r.row===0).sort((a,b)=>Math.abs(b.fx)-Math.abs(a.fx));
function sampleCR(P,n){const N=P.length,at=i=>P[clamp(i,0,N-1)],out=[];
 for(let k=0;k<=n;k++){const u=k/n*(N-1),i=Math.min(N-2,Math.floor(u)),f=u-i,a=at(i-1),b=at(i),c2=at(i+1),d=at(i+2),f2=f*f,f3=f2*f;
  out.push([0,1].map(j=>.5*(2*b[j]+(-a[j]+c2[j])*f+(2*a[j]-5*b[j]+4*c2[j]-d[j])*f2+(-a[j]+3*b[j]-3*c2[j]+d[j])*f3)))}return out}
// один корень: от низа ножки (спрятан под ней) до стопы на земле; кончик-пальчик смотрит наружу
function rootPath(R,L,gy,t){const fx=R.fx+L.r,fy=gy-L.lift,s=R.s,kx=fx-R.bx,wob=5*Math.sin(t*1.3+R.i*1.7);
 const C=sampleCR([[R.bx,-80],[R.bx+kx*.4,gy*.22],[R.bx+kx*.62+s*12+wob,gy*.62-L.lift*.55],[fx-s*3,fy-12],[fx+s*24,fy-L.lift*.25]],22);
 const Lp=[],Rp=[];for(let k=0;k<C.length;k++){const a=C[Math.max(0,k-1)],b=C[Math.min(C.length-1,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,tt=k/(C.length-1),w=R.w0+(R.w1-R.w0)*Math.pow(tt,.9);
  Lp.push([C[k][0]+nx*w,C[k][1]+ny*w]);Rp.push([C[k][0]-nx*w,C[k][1]-ny*w])}
 const e=C[C.length-1],q=C[C.length-2],ang=Math.atan2(e[1]-q[1],e[0]-q[0]);
 g.beginPath();g.moveTo(Lp[0][0],Lp[0][1]);for(const p of Lp)g.lineTo(p[0],p[1]);g.arc(e[0],e[1],R.w1,ang+Math.PI/2,ang-Math.PI/2,true);for(let k=Rp.length-1;k>=0;k--)g.lineTo(Rp[k][0],Rp[k][1]);g.closePath()}
function drawRoots(o,sp){const gy=o.gy,t=o.t||0;
 for(const R of ROOTS)if(R.row===1){rootPath(R,o.legs[R.i],gy,t);g.fillStyle=COL.rootB;g.fill();strokeNow()}
 // передний ряд + низ ножки одной заливкой: сначала толстый контур, потом заливка поверх — внутренние линии пропадают
 sp();strokeNow(LWR*2);
 // каждый корень со своим контуром (от краёв к центру), чтобы при шаге они не слипались; верх корней прячет ножка
 for(const R of FRONT){rootPath(R,o.legs[R.i],gy,t);strokeNow(LWR*2);g.fillStyle=COL.stem;g.fill()}}

// o: sway — наклон верха ножки, sq — сжатие шапки, t — время, legs — положение корней
function drawShroom(o){const t=o.t||0,sw=o.sway||0;
 // ножка гнётся: смещение растёт к верху
 const bend=([x,y])=>{const k=clamp(-y/560,0,1.25);return[x+sw*k*k,y]};
 const ST=STEM.map(bend),UN=UNDER.map(([x,y])=>bend([10-x,y])); // тень под шапкой отражена по горизонтали
 // путь ножки без скруглений по углам: левый край — низ — правый край — верх (под шапкой)
 const LE=o.legs?[...ST.slice(0,21),[-148,-22],[-126,4]]:ST.slice(0,23),RE=o.legs?[[126,4],[148,-22],...ST.slice(25)]:ST.slice(23), // с корнями низ ножки скруглён внутрь и спрятан за ними
 sp=()=>{g.beginPath();cr(LE,false);g.lineTo(RE[0][0],RE[0][1]);crTo(RE);g.closePath()};
 if(o.legs)drawRoots(o,sp);
 sp();g.fillStyle=COL.stem;g.fill();
 g.save();sp();g.clip();
 // вертикальные полоски по форме ножки
 const edge=y=>{for(let i=0;i<ROWS.length-1;i++){const A=ROWS[i],B=ROWS[i+1];if(y>=A[0]&&y<=B[0]){const k=(y-A[0])/(B[0]-A[0]);return[lerp(A[1],B[1],k),lerp(A[2],B[2],k)]}}return y<ROWS[0][0]?[ROWS[0][1]-40,ROWS[5][2]+80]:[ROWS[ROWS.length-1][1],ROWS[ROWS.length-1][2]]};
 for(const[u0,u1]of[[-.92,-.74],[-.5,-.32],[-.08,.1],[.34,.52],[.76,.94]]){const L=[],R=[];for(let y=-600;y<=10;y+=25){const[a,b]=edge(Math.max(-430,y));const w=y<-430?(-430-y)*.5:0;const cx=(a+b)/2,hw=(b-a)/2+w,m=(u0+u1)/2,tp=o.legs?clamp((10-y)/110,0,1):1;L.push(bend([cx+(m+(u0-m)*tp)*hw,y]));R.push(bend([cx+(m+(u1-m)*tp)*hw,y]))}
  g.beginPath();cr(L,false);R.reverse();g.lineTo(R[0][0],R[0][1]);for(const p of R)g.lineTo(p[0],p[1]);g.closePath();g.fillStyle=COL.stripe;g.fill()}
 g.restore();if(!o.legs){g.beginPath();cr(LE,false);strokeNow();g.beginPath();cr(RE,false);strokeNow()}
 // тень под шапкой (отражённая): косой край идёт снизу слева вверх направо, сверху её закрывает шапка
 {const LX=[[-215,-690],...LE],RX=[...RE,[235,-690]];g.save();g.beginPath();cr(LX,false);g.lineTo(RX[0][0],RX[0][1]);crTo(RX);g.closePath();g.clip();
  const D=[[-320,-700],[340,-700],bend([340,-560]),bend([-320,-372])]; // нижний край — одна ровная косая линия
  g.beginPath();g.moveTo(...D[0]);for(const p of D)g.lineTo(...p);g.closePath();g.fillStyle=COL.under;g.fill();g.restore();
  g.beginPath();cr([[-215,-690],...LE.slice(0,6)],false);strokeNow();g.beginPath();cr([...RE.slice(-6),[235,-690]],false);strokeNow()}
 // шапка: каждая точка мягко гуляет, как желе; при сжатии шапка приплющивается
 const sx=1+o.sq*.08,sy=1-o.sq*.12,tx=sw*1.05;
 const cp=([x,y])=>{const dx=x-CCX,dy=y-CCY,a=Math.atan2(dy,dx),k=1+.018*Math.sin(3*a+t*1.4)+.014*Math.sin(5*a-t*1.9);return[CCX+dx*k*sx+tx,CCY+dy*k*sy+(1-sy)*120]};
 const CP=CAP.map(cp);
 poly(CP);g.fillStyle=COL.cap;g.fill();
 g.save();poly(CP);g.clip();
 const inner=(P,col,i)=>{const c2=P.map(cp),cx=c2.reduce((s,p)=>s+p[0],0)/c2.length,cy=c2.reduce((s,p)=>s+p[1],0)/c2.length,k=1+.05*Math.sin(t*1.2+i*2);g.beginPath();cr(c2.map(([x,y])=>[cx+(x-cx)*k+5*Math.sin(t*.8+i),cy+(y-cy)*k]),true);g.fillStyle=col;g.fill()};
 BLOBS.forEach((b,i)=>inner(b,COL.blob,i));HIS.forEach((h,i)=>inner(h,COL.hi,i+3));
 g.restore();poly(CP);strokeNow();
 if(!o.noEyes){for(const[x,y,r]of EYES){const[ex,ey]=cp([SFX(x),y]);dot(ex,ey,r)}
  // рот между глазами, почти на их уровне, уголками чуть вниз
  const ma=cp([SFX(MOUTH_X-33),MOUTH_Y+4]),mb=cp([SFX(MOUTH_X+33),MOUTH_Y+4]),mm=cp([SFX(MOUTH_X),MOUTH_Y-8]);g.beginPath();g.moveTo(ma[0],ma[1]);g.quadraticCurveTo(mm[0],mm[1],mb[0],mb[1]);strokeNow(LWR*1.8)}}

// норка в земле
function hole(x,w){g.beginPath();g.ellipse(x,0,w,14,0,0,TAU);g.fillStyle=INK;g.fill()}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.slime=_sp.make({id:'slime',COL,K:.064,H:1250,init,step,params,render,setG,setLW,setTurn});
// грибок из-под земли под врагом: выстрелил — держится — уходит (k — 0..1 за время эффекта)
SPR.slime.sprout=(ctx,k,t,lw,team)=>SPR.slime.paint(ctx,.02,lw,team,()=>{
 const up=k<.25?ease(k/.25)*1.12:k<.38?lerp(1.12,1,(k-.25)/.13):k<.75?1:1-ease((k-.75)/.25);
 hole(0,230);g.save();g.beginPath();g.rect(-900,-1400,1800,1400);g.clip();g.translate(0,(1-up)*1150);drawShroom({t,sway:12*Math.sin(k*20)*(1-k),sq:0,noEyes:true});g.restore()});
})();

// ===== trypanosome (concepts/trypanosome-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={body:'#FD7FC0',mem:'#BF80FB',drill:'#FDF2D5',dot:'#E965A9',shadow:'#14112B'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function strokeNow(w,col){g.lineWidth=w||LWR;g.strokeStyle=col||INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r,col){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=col||INK;g.fill()}
function sampleCR(P,n){const N=P.length,at=i=>P[clamp(i,0,N-1)],out=[];
 for(let k=0;k<=n;k++){const u=k/n*(N-1),i=Math.min(N-2,Math.floor(u)),f=u-i,a=at(i-1),b=at(i),c2=at(i+1),d=at(i+2),f2=f*f,f3=f2*f;
  out.push([0,1].map(j=>.5*(2*b[j]+(-a[j]+c2[j])*f+(2*a[j]-5*b[j]+4*c2[j]-d[j])*f2+(-a[j]+3*b[j]-3*c2[j]+d[j])*f3)))}return out}

// обведено по эскизу; начало координат — земля под серединой нижнего витка (x=600, y=1112 на эскизе)
// тело — трубка вдоль средней линии CL (от хвоста к носу) с полушириной CW; детали заданы как [s — путь вдоль тела, d — отступ от оси]
const CL=[[-219.0,-76.0],[-209.0,-76.0],[-198.9,-76.0],[-188.9,-76.0],[-178.9,-76.0],[-168.9,-76.0],[-158.8,-76.0],[-148.8,-76.0],[-138.8,-76.0],[-128.7,-76.0],[-118.7,-76.0],[-108.7,-76.0],[-98.6,-76.0],[-88.6,-76.0],[-78.6,-76.0],[-68.6,-76.0],[-58.5,-76.0],[-48.5,-76.0],[-38.5,-76.0],[-28.4,-76.0],[-18.4,-76.0],[-8.4,-76.0],[1.6,-76.0],[11.7,-76.0],[21.7,-76.0],[31.7,-76.0],[41.8,-76.0],[51.8,-76.0],[61.8,-76.0],[71.9,-76.0],[81.9,-76.0],[91.9,-76.0],[101.9,-76.0],[112.0,-76.0],[122.0,-76.0],[132.0,-76.3],[142.1,-77.3],[152.0,-78.8],[161.8,-81.0],[171.4,-83.8],[180.9,-87.2],[190.1,-91.2],[199.1,-95.8],[207.7,-100.9],[216.0,-106.6],[224.0,-112.7],[231.5,-119.4],[238.6,-126.5],[245.3,-134.0],[251.4,-142.0],[257.1,-150.3],[262.2,-158.9],[266.8,-167.9],[270.8,-177.1],[274.2,-186.6],[277.0,-196.2],[279.2,-206.0],[280.7,-215.9],[281.7,-226.0],[282.0,-236.0],[281.7,-246.0],[280.7,-256.1],[279.2,-266.0],[277.0,-275.8],[274.2,-285.4],[270.8,-294.9],[266.8,-304.1],[262.2,-313.1],[257.1,-321.7],[251.4,-330.0],[245.3,-338.0],[238.6,-345.5],[231.5,-352.6],[224.0,-359.3],[216.0,-365.4],[207.7,-371.1],[199.1,-376.2],[190.1,-380.8],[180.9,-384.8],[171.4,-388.2],[161.8,-391.0],[152.0,-393.2],[142.1,-394.7],[132.0,-395.7],[122.0,-396.0],[111.8,-396.0],[101.6,-396.0],[91.3,-396.0],[81.1,-396.0],[70.9,-396.0],[60.7,-396.0],[50.4,-396.0],[40.2,-396.0],[30.0,-396.0],[19.8,-396.0],[9.6,-396.0],[-0.7,-396.0],[-10.9,-396.0],[-21.1,-396.0],[-31.3,-396.0],[-41.6,-396.0],[-51.8,-396.0],[-62.0,-396.0],[-72.0,-396.3],[-82.1,-397.3],[-92.0,-398.8],[-101.8,-401.0],[-111.4,-403.8],[-120.9,-407.2],[-130.1,-411.2],[-139.1,-415.8],[-147.7,-420.9],[-156.0,-426.6],[-164.0,-432.7],[-171.5,-439.4],[-178.6,-446.5],[-185.3,-454.0],[-191.4,-462.0],[-197.1,-470.3],[-202.2,-478.9],[-206.8,-487.9],[-210.8,-497.1],[-214.2,-506.6],[-217.0,-516.2],[-219.2,-526.0],[-220.7,-535.9],[-221.7,-546.0],[-222.0,-556.0],[-221.7,-566.0],[-220.7,-576.1],[-219.2,-586.0],[-217.0,-595.8],[-214.2,-605.4],[-210.8,-614.9],[-206.8,-624.1],[-202.2,-633.1],[-197.1,-641.7],[-191.4,-650.0],[-185.3,-658.0],[-178.6,-665.5],[-171.5,-672.6],[-164.0,-679.3],[-156.0,-685.4],[-147.7,-691.1],[-139.1,-696.2],[-130.1,-700.8],[-120.9,-704.8],[-111.4,-708.2],[-101.8,-711.0],[-92.0,-713.2],[-82.1,-714.7],[-72.0,-715.7],[-62.0,-716.0],[-51.9,-716.0],[-41.7,-716.0],[-31.6,-716.0],[-21.4,-716.0],[-11.3,-716.0],[-1.1,-716.0],[9.0,-716.0],[19.1,-716.0],[29.3,-716.0],[39.4,-716.0],[49.6,-716.0],[59.7,-716.0],[69.9,-716.0],[80.0,-716.0],[90.1,-716.0],[100.3,-716.0],[110.4,-716.0],[120.6,-716.0],[130.7,-716.0],[140.9,-716.0],[151.0,-716.0],[161.1,-716.0],[171.3,-716.0],[181.4,-716.0],[191.6,-716.0],[201.7,-716.0],[211.9,-716.0],[222.0,-716.0],[232.1,-716.0],[242.3,-716.0],[252.4,-716.0],[262.6,-716.0],[272.7,-716.0],[282.9,-716.0],[293.0,-716.0]];
const CW=[76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0,76.0];
const SCAL=[[1762.3,-100.3,70.0],[1639.1,-100.3,70.0],[1521.5,-100.3,70.0],[1445.6,-100.3,70.0],[1369.8,-100.3,70.0],[1294.1,-100.3,70.0],[1218.3,-100.3,70.0]];
const DOTS=[[1570.7,-39.5,8.1],[1430.1,3.8,6.9],[1278.9,-35.4,8.0],[1188.3,-28.4,7.1],[922.0,-15.2,8.1],[1047.7,-52.0,6.7],[677.7,-6.9,6.8],[572.2,17.7,8.1],[435.0,-18.5,7.3],[4.1,-36.5,7.0],[338.1,15.3,6.9],[122.9,24.5,8.0]];
const SEGS=[[[1522.2,-82.0],[1504.9,-61.5],[1492.5,-41.0],[1485.1,-20.5],[1482.6,0.0],[1485.1,20.5],[1492.5,41.0],[1504.9,61.5],[1522.2,82.0]],[[1129.3,-82.0],[1135.2,-61.5],[1139.4,-41.0],[1141.9,-20.5],[1142.8,0.0],[1141.9,20.5],[1139.4,41.0],[1135.2,61.5],[1129.3,82.0]],[[723.8,-82.0],[735.0,-61.5],[743.0,-41.0],[747.8,-20.5],[749.4,0.0],[747.8,20.5],[743.0,41.0],[735.0,61.5],[723.8,82.0]]];
const EYES=[[1694.6,0.5,28],[1814.6,0.5,28]];
const TAIL=[[84.3,11.9,8.0],[99.5,1.0,16.0],[118.0,-3.2,15.5],[135.4,-10.6,15.7],[150.7,-21.5,14.1],[163.5,-35.4,13.6],[172.9,-51.8,13.9],[179.1,-69.6,13.3],[183.3,-88.1,13.0],[189.3,-106.0,11.7],[199.1,-122.1,10.8],[212.2,-135.7,10.3],[228.3,-145.6,9.4],[246.3,-150.9,8.1],[265.2,-150.3,6.0],[283.6,-146.0,4.2]];
const DRILL={"top":[-0.7,-66.6],"bot":[2.2,64.4],"tip":[249.8,-2.0]};
const STRIPES=[[[60.8,-47.9],[23.0,53.9]],[[103.1,-34.8],[75.7,38.8]],[[146.3,-24.8],[128.3,21.6]],[[188.5,-13.7],[179.1,12.5]]];
const SL=[0];for(let i=1;i<CL.length;i++)SL.push(SL[i-1]+Math.hypot(CL[i][0]-CL[i-1][0],CL[i][1]-CL[i-1][1]));const LTOT=SL[SL.length-1];
const BOTTOM_END=640; // нижний виток (лежит на земле) — до этого места по телу

// деформированная средняя линия: волна вдоль тела, пружинное сжатие, наклон, опускание головы
function bodyLine(o){const t=o.t,P=CL.map((p,i)=>{const s=SL[i],a=CL[Math.max(0,i-1)],b=CL[Math.min(CL.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
  const env=ease((s-BOTTOM_END+120)/320),w=o.waveA*env*Math.sin(s*TAU/520-o.waveP);return[p[0]-ty*w,p[1]+tx*w]});
 // голова никнет (отдых): верхний виток поворачивается вниз вокруг левого изгиба
 if(o.droop){const s0=1250;let i0=SL.findIndex(s=>s>=s0);const pv=P[i0];for(let i=i0;i<P.length;i++){const a=o.droop*ease((SL[i]-s0)/(LTOT-s0)),dx=P[i][0]-pv[0],dy=P[i][1]-pv[1],cs=Math.cos(a),sn=Math.sin(a);P[i]=[pv[0]+dx*cs-dy*sn,pv[1]+dx*sn+dy*cs]}}
 // пружина: сжатие по высоте от земли, растяжение вширь, наклон верха вперёд-назад
 return P.map(([x,y])=>{const Y=y*o.sy;return[x*o.sx+o.lean*(-Y),Y]})}
function frames(P){return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;return{p,t:[tx,ty],n:[-ty,tx]}})}
function at(F,s){let i=1;while(i<SL.length-1&&SL[i]<s)i++;const f=clamp((s-SL[i-1])/(SL[i]-SL[i-1]),0,1),A=F[i-1],B=F[i];
 let nx=lerp(A.n[0],B.n[0],f),ny=lerp(A.n[1],B.n[1],f);const l=Math.hypot(nx,ny)||1;return{p:[lerp(A.p[0],B.p[0],f),lerp(A.p[1],B.p[1],f)],n:[nx/l,ny/l],t:[ny/l,-nx/l]}}
const pt=(F,s,d)=>{const q=at(F,s);return[q.p[0]+q.n[0]*d,q.p[1]+q.n[1]*d]};
const cwAt=s=>{let i=1;while(i<SL.length-1&&SL[i]<s)i++;return lerp(CW[i-1],CW[i],clamp((s-SL[i-1])/(SL[i]-SL[i-1]),0,1))};
const halfW=(s,o)=>{const w=cwAt(s)*o.wf,e=(s-(LTOT-58))/58;return e<=0?w:66+(w-66)*Math.max(0,1-e*e)}; // к носу трубка скругляется до основания сверла
const SS=(()=>{const a=[];for(let s=0;s<LTOT-60;s+=12)a.push(s);for(let s=LTOT-60;s<LTOT;s+=4)a.push(s);a.push(LTOT);return a})(); // к носу трубка сужается до основания сверла

function drawTryp(o){const t=o.t,P=bodyLine(o),F=frames(P);
 // хвостик: от конца тела назад, хлещет волной
 {const q=F[0],bx=-q.t[0],by=-q.t[1],nx=q.n[0],ny=q.n[1];
  const pts=TAIL.map(([u,v],k)=>{const f=k/(TAIL.length-1),wv=o.tailA*Math.sin(t*o.tailW-f*4)*Math.pow(f,1.2);return[q.p[0]+bx*u+nx*(v+wv),q.p[1]+by*u+ny*(v+wv)]});
  const C=sampleCR([[q.p[0]+bx*30,q.p[1]+by*30+0],...pts.slice(1)],48);const Lp=[],Rp=[];
  for(let k=0;k<C.length;k++){const a=C[Math.max(0,k-1)],b=C[Math.min(C.length-1,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,u=k/(C.length-1),w=u<.15?15:lerp(15,2.2,Math.pow((u-.15)/.85,1.2));
   Lp.push([C[k][0]-dy/m*w,C[k][1]+dx/m*w]);Rp.push([C[k][0]+dy/m*w,C[k][1]-dx/m*w])}
  g.beginPath();g.moveTo(Lp[0][0],Lp[0][1]);for(const p of Lp)g.lineTo(p[0],p[1]);const e=C[C.length-1];g.arc(e[0],e[1],2.2,0,Math.PI);for(let k=Rp.length-1;k>=0;k--)g.lineTo(Rp[k][0],Rp[k][1]);g.closePath();g.fillStyle=COL.body;g.fill();strokeNow()}
 // волнистая мембрана-гребень: кружки за телом, по ним бежит волна
 SCAL.forEach(([s,d,r],i)=>{const wv=Math.sin(t*o.memW-i*.9)*o.memA,s2=s-o.memDrag*28,d2=d-wv*9+o.memDrag*14;const[x,y]=pt(F,s2,d2*o.wf);g.beginPath();g.arc(x,y,r*(1+.05*wv),0,TAU);g.fillStyle=COL.mem;g.fill();strokeNow()});
 // тело-трубка: левый край, нос, правый край, скруглённый хвостовой конец
 {const L=[],R=[];for(const s of SS){const q=at(F,s),w=halfW(s,o);L.push([q.p[0]+q.n[0]*w,q.p[1]+q.n[1]*w]);R.push([q.p[0]-q.n[0]*w,q.p[1]-q.n[1]*w])}
  const q0=F[0],w0=halfW(0,o),a0=Math.atan2(q0.n[1],q0.n[0]),cap=[];for(let k=1;k<12;k++){const a=a0+Math.PI-Math.PI*k/12;cap.push([q0.p[0]+Math.cos(a)*w0,q0.p[1]+Math.sin(a)*w0])}
  // обход: левый край к носу, правый край к хвосту, полукруг хвоста
  const Ln=L[L.length-1],Rn=R[R.length-1],k1=[lerp(Ln[0],Rn[0],.03),lerp(Ln[1],Rn[1],.03)],k2=[lerp(Ln[0],Rn[0],.97),lerp(Ln[1],Rn[1],.97)],O=[...L,k1,k2,...R.reverse(),...cap]; /* точки у самых углов носа — острые углы без петель */
  g.beginPath();cr(O,true);g.fillStyle=COL.body;g.fill();
  g.save();g.beginPath();cr(O,true);g.clip();
  // поперечные линии сегментов и точки
  for(const S of SEGS){const Q=S.map(([s,d])=>pt(F,s,d*o.wf));g.beginPath();cr(Q,false);strokeNow(LWR*.75)}
  for(const[s,d,r]of DOTS){const[x,y]=pt(F,s,d*o.wf);dot(x,y,r,COL.dot)}
  g.restore();g.beginPath();cr(O,true);strokeNow()}
 // глаза: моргают, при отдыхе полуприкрыты
 for(const[s,d,r]of EYES){const[x,y]=pt(F,s,d*o.wf);_sp.eye(g,x,y,r,r*o.eye,LWR,0)}
 // сверло: конус на носу, полоски бегут по спирали при вращении
 {const q=F[F.length-1],T=q.t,N=q.n,h=q.p,M=([u,v])=>[h[0]+T[0]*u+N[0]*v,h[1]+T[1]*u+N[1]*v];
  const top=M(DRILL.top),bot=M(DRILL.bot),tip=M([DRILL.tip[0]+o.drillX,DRILL.tip[1]]);
  const cone=()=>{g.beginPath();g.moveTo(top[0],top[1]);g.lineTo(tip[0],tip[1]);g.lineTo(bot[0],bot[1]);g.closePath()};
  cone();g.fillStyle=COL.drill;g.fill();g.save();cone();g.clip();
  const UL=DRILL.tip[0]+o.drillX,H0=65.5,SP=47.5,K=.37;
  for(let k=-1;k<7;k++){const uc=((o.spin%SP)+SP)%SP+k*SP-6;if(uc<-10||uc>UL)continue;const hh=H0*(1-uc/UL);g.beginPath();const a=M([uc+K*hh*1.15,-hh*1.15]),b=M([uc-K*hh*1.15,hh*1.15]);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);strokeNow(LWR*.8)}
  g.restore();cone();strokeNow()}
 return F}

const REST={t:0,sx:1,sy:1,lean:0,wf:1,waveA:0,waveP:0,droop:0,memA:0,memW:3,memDrag:0,tailA:0,tailW:4,eye:1,spin:0,drillX:0};
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.tryp=_sp.make({id:'tryp',COL,K:.058,H:930,init,step,params,render,setG,setLW,setTurn,mirror:1});
})();

// ===== euglena (concepts/euglena-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={body:'#D6F45A',chl:'#55A010',spot:'#F41616',spotHi:'#FF7A6A',light:'#FFFBD0'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function crTo(p){const n=p.length,at=i=>p[Math.max(0,Math.min(n-1,i))];for(let i=0;i<n-1;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r,col){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=col||INK;g.fill()}

// обведено по эскизу; начало координат — земля под телом
const BODY=[[31.6,-1054.0],[30.9,-1055.3],[30.2,-1056.6],[29.8,-1057.9],[29.1,-1059.2],[28.4,-1060.5],[26.9,-1063.7],[25.5,-1066.9],[23.7,-1069.8],[21.9,-1073.0],[20.2,-1075.8],[18.4,-1078.7],[16.7,-1081.6],[14.9,-1084.5],[12.8,-1087.0],[10.7,-1089.9],[8.7,-1092.4],[6.6,-1094.9],[4.5,-1097.5],[2.1,-1100.0],[-0.3,-1102.5],[-2.7,-1105.0],[-5.4,-1107.5],[-8.2,-1110.0],[-10.9,-1112.2],[-13.6,-1114.4],[-16.3,-1116.2],[-19.0,-1118.1],[-21.7,-1119.9],[-24.4,-1121.8],[-27.4,-1123.3],[-30.4,-1125.1],[-33.5,-1126.6],[-36.5,-1128.1],[-39.8,-1129.6],[-43.1,-1130.8],[-46.5,-1132.0],[-49.8,-1133.1],[-53.1,-1134.3],[-56.4,-1135.1],[-59.8,-1136.0],[-63.1,-1136.8],[-66.4,-1137.7],[-69.7,-1138.2],[-73.0,-1138.7],[-76.3,-1139.2],[-79.6,-1139.4],[-82.9,-1139.6],[-86.1,-1139.8],[-89.4,-1140.0],[-92.7,-1140.1],[-96.0,-1140.0],[-99.3,-1139.9],[-102.5,-1139.7],[-105.8,-1139.3],[-107.1,-1139.2],[-108.4,-1139.1],[-115.0,-1138.7],[-109.6,-1135.5],[-108.5,-1134.9],[-105.8,-1133.0],[-102.8,-1131.2],[-100.1,-1129.3],[-97.4,-1127.2],[-94.7,-1125.3],[-92.0,-1123.1],[-89.3,-1121.0],[-86.5,-1118.4],[-83.8,-1115.9],[-81.1,-1113.4],[-78.3,-1110.9],[-75.9,-1108.4],[-73.9,-1105.9],[-71.5,-1103.4],[-69.4,-1100.8],[-67.3,-1098.3],[-65.2,-1095.8],[-63.2,-1093.2],[-61.1,-1090.4],[-59.3,-1087.5],[-57.5,-1084.6],[-55.8,-1081.8],[-54.0,-1078.9],[-52.2,-1075.7],[-50.8,-1072.5],[-49.3,-1069.2],[-47.9,-1066.0],[-46.4,-1062.8],[-45.3,-1059.6],[-44.5,-1056.3],[-43.4,-1053.1],[-42.6,-1049.9],[-41.8,-1046.6],[-41.4,-1043.4],[-40.6,-1040.1],[-40.4,-1036.9],[-39.9,-1033.6],[-43.2,-1033.8],[-46.2,-1035.3],[-49.3,-1037.1],[-52.6,-1038.6],[-56.0,-1040.1],[-59.3,-1041.3],[-62.6,-1042.5],[-65.9,-1043.3],[-69.2,-1044.1],[-72.6,-1045.0],[-75.9,-1045.5],[-79.2,-1046.0],[-82.4,-1046.2],[-85.7,-1046.4],[-89.0,-1046.6],[-92.3,-1046.8],[-95.6,-1046.6],[-98.8,-1046.5],[-102.1,-1046.0],[-105.4,-1045.9],[-108.6,-1045.4],[-111.9,-1044.9],[-115.1,-1044.1],[-118.4,-1043.3],[-121.6,-1042.5],[-124.8,-1041.4],[-128.1,-1040.3],[-131.3,-1039.2],[-134.5,-1037.7],[-137.7,-1036.3],[-140.9,-1034.8],[-143.8,-1033.1],[-146.7,-1031.3],[-149.6,-1029.5],[-152.4,-1027.5],[-155.0,-1025.4],[-155.9,-1024.4],[-156.9,-1023.7],[-162.2,-1018.7],[-156.3,-1018.4],[-155.0,-1018.5],[-151.7,-1018.6],[-148.4,-1018.4],[-145.2,-1018.3],[-141.9,-1018.1],[-138.6,-1017.9],[-135.3,-1017.7],[-132.0,-1017.2],[-128.7,-1016.7],[-125.4,-1016.2],[-122.1,-1015.6],[-118.8,-1015.1],[-115.5,-1014.3],[-112.2,-1013.5],[-108.9,-1012.6],[-105.5,-1011.8],[-102.2,-1010.6],[-98.9,-1009.1],[-95.5,-1007.9],[-92.5,-1006.4],[-89.5,-1004.9],[-86.8,-1003.1],[-83.8,-1001.2],[-81.1,-999.4],[-78.4,-997.2],[-75.6,-994.7],[-73.6,-992.8],[-72.6,-991.9],[-71.9,-990.9],[-71.2,-990.0],[-70.2,-989.0],[-69.5,-988.1],[-68.8,-987.1],[-68.1,-986.2],[-68.7,-985.2],[-69.6,-984.5],[-70.6,-983.8],[-71.5,-983.1],[-79.9,-975.9],[-87.6,-968.0],[-95.2,-959.9],[-102.3,-951.5],[-109.0,-942.7],[-115.3,-933.6],[-121.0,-924.2],[-126.3,-914.5],[-131.2,-904.6],[-135.8,-894.5],[-140.0,-884.3],[-144.0,-874.0],[-147.7,-863.6],[-151.3,-853.1],[-154.8,-842.6],[-158.2,-832.1],[-161.7,-821.6],[-165.0,-811.1],[-168.3,-800.5],[-171.5,-790.0],[-174.5,-779.3],[-177.3,-768.6],[-179.9,-757.9],[-182.2,-747.1],[-184.0,-736.2],[-185.5,-725.2],[-186.6,-714.2],[-187.3,-703.2],[-187.7,-692.2],[-187.9,-681.1],[-188.0,-670.1],[-188.0,-659.0],[-188.0,-648.0],[-188.0,-636.9],[-187.9,-625.9],[-187.7,-614.8],[-187.3,-603.8],[-186.6,-592.7],[-185.6,-581.7],[-184.2,-570.8],[-182.7,-559.8],[-180.9,-548.9],[-179.0,-538.0],[-177.0,-527.1],[-174.9,-516.3],[-172.6,-505.5],[-170.1,-494.7],[-167.4,-484.0],[-164.5,-473.3],[-161.6,-462.7],[-158.4,-452.1],[-155.2,-441.5],[-151.8,-431.0],[-148.3,-420.5],[-144.8,-410.0],[-141.1,-399.6],[-137.4,-389.2],[-133.6,-378.8],[-129.7,-368.5],[-125.8,-358.2],[-121.7,-347.9],[-117.5,-337.6],[-113.3,-327.5],[-108.9,-317.3],[-104.4,-307.2],[-99.9,-297.1],[-95.4,-287.0],[-90.8,-277.0],[-86.2,-266.9],[-81.7,-256.8],[-77.1,-246.8],[-72.5,-236.7],[-68.0,-226.6],[-63.5,-216.5],[-59.0,-206.4],[-54.7,-196.3],[-50.3,-186.1],[-46.1,-175.9],[-42.0,-165.6],[-38.0,-155.3],[-34.1,-145.0],[-30.3,-134.6],[-26.7,-124.1],[-23.3,-113.6],[-20.0,-103.1],[-16.9,-92.5],[-14.0,-81.8],[-11.1,-71.1],[-8.4,-60.4],[-5.7,-49.7],[-3.0,-39.0],[-0.1,-49.7],[2.7,-60.4],[5.6,-71.0],[8.5,-81.7],[11.6,-92.3],[14.7,-102.9],[18.0,-113.5],[21.4,-124.0],[25.1,-134.4],[28.9,-144.8],[32.9,-155.1],[37.0,-165.4],[41.3,-175.6],[45.7,-185.7],[50.2,-195.8],[54.7,-205.9],[59.2,-216.0],[63.8,-226.1],[68.3,-236.2],[72.9,-246.2],[77.4,-256.3],[82.0,-266.4],[86.5,-276.5],[91.0,-286.6],[95.6,-296.6],[100.1,-306.7],[104.6,-316.8],[109.1,-326.9],[113.6,-337.0],[117.9,-347.2],[122.1,-357.4],[126.2,-367.7],[130.2,-378.0],[134.1,-388.4],[137.9,-398.7],[141.6,-409.2],[145.2,-419.6],[148.7,-430.1],[152.1,-440.6],[155.4,-451.2],[158.5,-461.8],[161.6,-472.4],[164.5,-483.1],[167.2,-493.8],[169.8,-504.5],[172.2,-515.3],[174.6,-526.1],[176.7,-537.0],[178.8,-547.8],[180.9,-558.7],[182.9,-569.6],[184.8,-580.5],[186.6,-591.4],[188.3,-602.3],[189.7,-613.3],[190.9,-624.3],[191.9,-635.3],[192.7,-646.3],[193.2,-657.3],[193.6,-668.4],[193.7,-679.4],[193.6,-690.5],[193.2,-701.5],[192.6,-712.6],[191.6,-723.6],[190.3,-734.6],[188.8,-745.5],[186.9,-756.4],[184.8,-767.3],[182.4,-778.1],[179.9,-788.8],[177.2,-799.6],[174.4,-810.3],[171.4,-820.9],[168.4,-831.5],[165.2,-842.1],[161.8,-852.6],[158.2,-863.1],[154.3,-873.4],[150.1,-883.7],[145.6,-893.8],[140.7,-903.7],[135.4,-913.4],[129.7,-922.9],[123.6,-932.1],[117.2,-941.1],[110.3,-949.7],[103.1,-958.1],[95.5,-966.1],[87.6,-973.9],[79.6,-981.5],[71.1,-988.6],[70.1,-989.5],[69.1,-990.1],[68.1,-990.7],[67.1,-991.3],[66.1,-991.9],[65.4,-992.9],[66.3,-993.9],[67.2,-994.9],[67.9,-996.0],[68.8,-997.0],[69.7,-998.0],[70.7,-999.0],[72.5,-1001.7],[74.4,-1004.4],[76.2,-1007.1],[78.1,-1009.8],[79.6,-1012.8],[81.4,-1015.9],[82.9,-1018.9],[84.4,-1021.9],[85.9,-1025.2],[87.1,-1028.6],[88.3,-1031.9],[89.4,-1035.2],[90.6,-1038.6],[91.4,-1041.9],[92.3,-1045.2],[93.1,-1048.5],[93.6,-1051.8],[94.2,-1055.1],[94.7,-1058.4],[95.2,-1061.7],[95.4,-1065.0],[95.6,-1068.3],[95.7,-1071.6],[95.9,-1074.8],[96.1,-1078.1],[96.0,-1081.4],[95.8,-1084.7],[95.7,-1087.9],[95.6,-1091.2],[95.1,-1094.5],[94.6,-1097.7],[94.1,-1101.0],[93.7,-1104.2],[93.2,-1107.5],[92.4,-1110.7],[91.6,-1114.0],[90.8,-1117.2],[90.0,-1120.5],[88.9,-1123.7],[88.1,-1126.9],[86.7,-1130.2],[85.5,-1133.4],[84.1,-1136.6],[82.6,-1139.8],[80.9,-1143.0],[79.1,-1146.2],[78.0,-1148.1],[77.3,-1149.1],[73.7,-1155.2],[75.7,-1149.4],[74.4,-1148.6],[73.8,-1147.3],[73.9,-1144.0],[73.8,-1140.7],[73.2,-1137.4],[73.1,-1134.2],[72.5,-1130.9],[72.0,-1127.6],[71.5,-1124.3],[71.0,-1121.0],[70.2,-1117.7],[69.3,-1114.3],[68.5,-1111.0],[67.6,-1107.7],[66.5,-1104.4],[65.3,-1101.1],[63.8,-1097.7],[62.6,-1094.4],[61.1,-1091.4],[59.6,-1088.4],[58.1,-1085.3],[56.3,-1082.3],[54.4,-1079.3],[52.6,-1076.3],[50.8,-1073.6],[48.9,-1070.9],[46.7,-1068.1],[44.6,-1065.4],[42.0,-1062.7],[39.5,-1060.0],[38.3,-1058.9],[37.3,-1057.9],[36.4,-1057.2],[35.4,-1056.2],[34.5,-1055.5],[33.5,-1054.8]];
const FLAG=[[-1.5,-992.0,60.0],[-3.9,-1021.5,58.1],[-7.7,-1050.8,55.9],[-13.1,-1079.9,53.6],[-20.2,-1108.6,51.3],[-29.4,-1136.7,48.8],[-40.8,-1164.0,46.4],[-54.7,-1190.1,43.8],[-71.4,-1214.5,41.3],[-90.9,-1236.7,38.7],[-113.2,-1256.1,36.1],[-138.0,-1272.1,33.4],[-165.0,-1284.2,30.8],[-193.5,-1292.1,28.1],[-222.8,-1295.8,25.3],[-252.3,-1295.4,22.6],[-281.6,-1291.1,19.9],[-310,-1283,17.1],[-341,-1267,17.1],[-372,-1245,17.0],[-401,-1217,15.6],[-423,-1186,15.2],[-437,-1155,15.2],[-445,-1124,16.0],[-446,-1093,14.6],[-439,-1062,13.4],[-424,-1032,11.7],[-400,-1001,11.7],[-371,-971,11.3],[-343,-940,10.0],[-326,-909,10.0],[-317,-878,8.9],[-316,-847,10.0],[-325,-816,7.2],[-348,-785,5.7],[-379,-770,2.0]];
const CHL=[[[-135,-740],[-146,-732],[-153,-721],[-158,-710],[-162,-699],[-165,-688],[-166,-677],[-167,-666],[-167,-655],[-167,-644],[-166,-633],[-163,-622],[-159,-611],[-151,-613],[-146,-624],[-139,-635],[-133,-646],[-127,-657],[-123,-668],[-120,-679],[-117,-690],[-116,-701],[-117,-712],[-119,-723],[-124,-734],[-134,-740]],[[153,-726],[143,-714],[137,-701],[132,-688],[126,-675],[123,-662],[121,-649],[122,-636],[126,-623],[133,-610],[141,-597],[145,-584],[151,-573],[159,-584],[164,-597],[167,-610],[169,-623],[171,-636],[172,-649],[172,-662],[172,-675],[171,-688],[169,-701],[166,-714],[158,-726]],[[-71,-662],[-95,-649],[-116,-625],[-129,-601],[-138,-577],[-143,-553],[-145,-529],[-144,-505],[-140,-481],[-135,-457],[-127,-433],[-116,-409],[-101,-385],[-85,-397],[-82,-421],[-75,-445],[-64,-469],[-52,-493],[-42,-517],[-34,-541],[-29,-565],[-27,-589],[-28,-613],[-34,-637],[-51,-659]],[[72,-625],[51,-609],[41,-587],[36,-565],[35,-543],[39,-521],[45,-499],[54,-477],[59,-455],[59,-433],[55,-411],[55,-389],[72,-378],[93,-396],[106,-418],[116,-440],[123,-462],[128,-484],[131,-506],[132,-528],[130,-550],[124,-572],[115,-594],[99,-616],[77,-625]],[[-29,-449],[-48,-433],[-58,-412],[-64,-391],[-66,-370],[-67,-349],[-65,-328],[-61,-307],[-55,-286],[-48,-265],[-40,-244],[-30,-223],[-16,-203],[3,-211],[10,-232],[15,-253],[19,-274],[22,-295],[24,-316],[24,-337],[23,-358],[20,-379],[14,-400],[5,-421],[-9,-441]],[[74,-339],[64,-332],[56,-322],[50,-312],[45,-302],[41,-292],[38,-282],[36,-272],[34,-262],[33,-252],[33,-242],[33,-232],[37,-224],[44,-234],[50,-244],[56,-254],[61,-264],[66,-274],[71,-284],[75,-294],[79,-304],[81,-314],[83,-324],[83,-334]]];
const SPOT=[15,-891,34.7],EYES=[[-71,-801,34.7],[100,-801,34.8]],CX=10,CY=-800;

// жгутик: лента по снятой с эскиза осевой; по нему бежит волна, основание неподвижно
function flagellum(o){const n=FLAG.length,P=[];let acc=0;
 for(let i=0;i<n;i++){const[x,y,w]=FLAG[i];const s=i/(n-1);
  const a=FLAG[Math.max(0,i-1)],b=FLAG[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
  const off=o.amp*Math.sin(s*7-o.ph)*s*s*60;P.push([x-ty*off,y+tx*off,Math.max(3,w)])}
 const L=[],R=[];for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;const w=P[i][2]/2;L.push([P[i][0]-ty*w,P[i][1]+tx*w]);R.push([P[i][0]+ty*w,P[i][1]-tx*w])}
 const E=P[n-1];R.reverse();
 const outline=()=>{g.beginPath();cr(L,false);g.lineTo(E[0],E[1]);g.lineTo(R[0][0],R[0][1]);crTo(R)};
 outline();g.closePath();g.fillStyle=COL.body;g.fill();outline();strokeNow()} // основание без контура — жгутик вырастает из тела без шва

// волоски-рожки на макушке колышутся: точки выше шеи гуляют тем сильнее, чем ближе к кончику; у основания жгутика спокойно
function bodyPts(o){const t=o.t||0,a=o.hair===undefined?1:o.hair;return BODY.map(([x,y])=>{if(y>-990)return[x,y];
 const sx=clamp(Math.abs(x-17)/90,0,1),w=Math.pow(clamp((-990-y)/160,0,1),1.3)*(.15+.85*sx*sx*(3-2*sx))*a,ph=t*3.1+x*.007;return[x+w*24*Math.sin(ph),y+w*7*Math.cos(ph*1.3)]})}
function drawEug(o){const t=o.t||0,BP=bodyPts(o);
 flagellum(o);
 g.beginPath();cr(BP,true);g.fillStyle=COL.body;g.fill();
 g.save();g.beginPath();cr(BP,true);g.clip();
 if(o.glow>0){g.globalAlpha=o.glow*.5;g.fillStyle=COL.light;g.fillRect(-500,-1400,1000,1400);g.globalAlpha=1}
 CHL.forEach((p,i)=>{const cx=p.reduce((a,q)=>a+q[0],0)/p.length,cy=p.reduce((a,q)=>a+q[1],0)/p.length,k=1+.04*Math.sin(t*1.6+i*1.3)+o.glow*.06*Math.sin(t*8+i);
  g.beginPath();cr(p.map(([x,y])=>[cx+(x-cx)*k+3*Math.sin(t*.9+i*2),cy+(y-cy)*k+3*Math.cos(t*.8+i)]),true);g.fillStyle=o.glow>0?mix(COL.chl,_sp.foe?_sp.foeHex('#8FD43A'):'#8FD43A',o.glow):COL.chl;g.fill()});
 g.restore();
 // контур тела закрыт: между хохолками галочка, жгутик уходит за голову
 g.beginPath();cr(BP,true);strokeNow();
 // красный глазок — оружие
 {const SX=fxs(SPOT[0],14,35),r=SPOT[2]*o.spot;dot(SX,SPOT[1],r,COL.spot);if(o.charge>0){dot(SX,SPOT[1],r*.55*o.charge,COL.spotHi);g.beginPath();g.arc(SX,SPOT[1],r+14*o.charge,0,TAU);g.lineWidth=6;g.strokeStyle=COL.spot;g.globalAlpha=.5*o.charge;g.stroke();g.globalAlpha=1}}
 for(const[x,y,r]of EYES)dot(fxs(x,14,35),y,r)}
function mix(a,b,k){const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16),f=(s)=>Math.round(((A>>s)&255)*(1-k)+((B>>s)&255)*k);return'rgb('+f(16)+','+f(8)+','+f(0)+')'}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
const HOV=150; // висит над дном
function init(){return{rot:0,rv:0,ph:0,spot:1,charge:0,glow:0,shotT:-1}}
function step(u,A,dt,t){const v=Math.abs(A.v);let rotT=.04*Math.sin(t*1.1),phs=4,spotT=1,charge=0;
 if(v>20){rotT=.16*Math.sign(A.v);phs=10}
 // выстрел: глазок вспыхивает, отдача назад
 if(u.atkT>0&&!A.atk){A.atk=1;A.shotT=0;A.rv-=2.2*(u.f||1)}if(!(u.atkT>0))A.atk=0;
 if(A.shotT>=0){A.shotT+=dt;const s=A.shotT;if(s<.08){charge=1;spotT=1.35}else{spotT=.55+.45*ease((s-.08)/.5)}if(s>.6)A.shotT=-1}
 // лечится на свету, если её давно не трогали
 const heal=u.lastHit>3&&u.hp<u.mhp;A.glow+=((heal?1:0)-A.glow)*Math.min(1,dt*3);if(heal)phs=2;
 if(u.hurtT>0){if(!A.hurt){A.hurt=1;A.rv+=(Math.random()<.5?-1:1)*3}}else A.hurt=0;
 A.charge=lerp(A.charge,charge,Math.min(1,dt*20));A.spot=lerp(A.spot,spotT,Math.min(1,dt*14));
 A.rv+=(-40*(A.rot-rotT)-6*A.rv)*dt;A.rot+=A.rv*dt;A.ph+=dt*phs}
function params(u,A,t){return{t,hair:Math.abs(A.v)>20?1.6:1,amp:Math.abs(A.v)>20?1:.6,ph:A.ph,spot:A.spot,charge:A.charge,glow:A.glow,rot:A.rot,bob:HOV}}
function render(o){g.save();g.translate(0,-o.bob);g.translate(CX,CY);g.rotate(o.rot);g.translate(-CX,-CY);drawEug(o);g.restore()}
SPR.eugl=_sp.make({id:'eugl',COL,K:.058,H:1320,init,step,params,render,setG,setLW,setTurn});
})();

// ===== diatom (concepts/diatom-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
const COL={shell:'#C3F8F6',stripe:'#0EA898',dot:'#80D9D1',leg:'#FFF7E4',hi:'#F2FFFE',cav:'#0E5E57',ball:'#FFB98A',ballHi:'#FFD2B0'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r,col){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=col||INK;g.fill()}

// всё обведено по эскизу; начало координат — земля посередине между ног
const EDGE=[[23,-1115],[78,-1065],[121,-1015],[158,-965],[190,-915],[217,-865],[241,-815],[260,-765],[274,-715],[283,-665],[286,-615],[284,-565],[276,-515],[264,-465],[246,-415],[224,-365],[197,-315],[166,-265],[130,-215],[90,-165],[48,-115],[25,-90]];
const STRIPES=[[[-29.6,-994.7],[-29.8,-991.7],[-29.6,-988.5],[-29.9,-985.1],[-29.6,-980.9],[-29.5,-975.6],[-29.8,-968.8],[-31.8,-961.7],[-37.3,-960.0],[-43.2,-960.6],[-48.6,-963.7],[-53.2,-965.5],[-57.4,-967.6],[-61.3,-969.7],[-65.4,-971.6],[-69.5,-973.8],[-74.5,-975.9],[-77.1,-980.2],[-78.1,-985.1],[-77.2,-990.1],[-73.1,-994.7],[-71.3,-998.3],[-69.1,-1001.3],[-67.3,-1004.2],[-65.2,-1006.7],[-63.5,-1009.5],[-61.5,-1012.5],[-59.5,-1016.1],[-56.6,-1019.4],[-53.3,-1024.3],[-48.6,-1030.2],[-42.3,-1034.2],[-36.1,-1033.2],[-30.9,-1029.4],[-29.8,-1020.6],[-29.5,-1013.8],[-29.6,-1008.5],[-29.9,-1004.2],[-29.6,-1000.9],[-29.8,-997.7]],[[76.1,-994.9],[79.2,-990.4],[80.1,-985.3],[78.7,-980.6],[75.7,-976.7],[71.5,-974.1],[67.4,-971.9],[63.3,-970.0],[59.4,-967.8],[55.2,-965.8],[50.6,-963.9],[45.4,-961.8],[39.2,-959.7],[33.6,-961.5],[31.8,-969.0],[31.5,-975.8],[31.6,-981.1],[31.9,-985.4],[31.6,-988.7],[31.8,-991.9],[31.6,-994.9],[31.8,-997.9],[31.6,-1001.1],[31.9,-1004.4],[31.6,-1008.7],[31.5,-1014.0],[31.8,-1020.8],[33.6,-1028.3],[38.1,-1033.4],[44.3,-1034.4],[50.6,-1030.4],[55.4,-1025.0],[58.5,-1019.2],[61.5,-1016.3],[63.2,-1012.3],[65.5,-1009.8],[67.2,-1007.0],[69.3,-1004.4],[71.0,-1001.6],[73.3,-998.5]],[[115.2,-911.0],[111.2,-904.5],[103.0,-900.3],[97.4,-897.1],[92.9,-894.5],[88.6,-892.6],[84.9,-890.7],[81.1,-889.6],[77.8,-887.7],[74.2,-885.8],[70.2,-884.0],[65.6,-881.8],[59.7,-878.6],[51.8,-874.9],[40.3,-869.7],[33.1,-873.8],[31.8,-883.0],[31.9,-891.4],[31.7,-898.5],[31.7,-904.9],[31.7,-911.0],[31.7,-917.1],[33.6,-922.9],[38.2,-927.3],[44.7,-929.5],[49.7,-931.5],[54.1,-933.2],[57.7,-935.5],[62.0,-936.2],[65.9,-938.1],[70.2,-939.5],[75.0,-941.1],[81.0,-944.3],[88.2,-946.2],[97.3,-948.2],[103.5,-944.2],[107.4,-938.0],[110.3,-931.4],[112.1,-924.6],[115.2,-918.1]],[[-29.7,-910.5],[-29.7,-904.4],[-29.7,-897.9],[-29.5,-890.6],[-29.9,-882.3],[-30.9,-872.7],[-39.9,-870.9],[-51.0,-875.8],[-58.4,-878.7],[-64.2,-881.9],[-68.7,-883.5],[-72.6,-885.8],[-76.4,-886.8],[-79.8,-888.7],[-83.4,-890.3],[-87.5,-891.8],[-91.4,-894.1],[-96.3,-896.5],[-102.5,-899.6],[-112.2,-903.6],[-115.2,-910.5],[-114.2,-917.7],[-111.0,-924.3],[-108.4,-930.7],[-105.1,-937.0],[-101.6,-943.4],[-95.5,-947.3],[-86.9,-946.2],[-79.4,-943.3],[-73.6,-941.2],[-68.7,-939.0],[-64.5,-937.2],[-60.4,-936.2],[-56.7,-934.1],[-52.3,-933.2],[-47.9,-931.4],[-42.8,-929.3],[-35.7,-927.3],[-30.7,-922.9],[-29.7,-916.7]],[[148.5,-826.0],[134.9,-818.5],[125.0,-813.8],[117.8,-810.6],[112.1,-808.1],[108.0,-805.5],[103.3,-804.2],[99.5,-802.4],[95.7,-800.8],[91.8,-798.9],[87.5,-796.5],[82.4,-793.9],[76.3,-791.8],[67.9,-787.7],[56.0,-782.7],[37.3,-775.8],[31.6,-785.5],[31.8,-797.7],[31.8,-808.0],[31.7,-817.2],[32.0,-826.0],[34.1,-834.5],[43.2,-840.4],[53.6,-843.3],[59.6,-846.3],[65.2,-848.3],[69.8,-850.3],[74.5,-851.4],[78.7,-853.1],[82.8,-855.2],[87.5,-856.0],[92.5,-858.1],[98.9,-861.2],[107.0,-864.3],[118.0,-868.1],[132.7,-871.3],[141.3,-865.1],[145.4,-855.5],[148.3,-845.8],[151.2,-836.1]],[[-29.9,-825.5],[-29.6,-816.6],[-29.8,-807.2],[-29.8,-796.9],[-29.7,-784.6],[-36.1,-775.6],[-54.2,-781.8],[-66.6,-787.6],[-75.0,-791.7],[-80.9,-793.9],[-85.9,-797.0],[-90.3,-797.8],[-94.3,-799.8],[-98.0,-801.9],[-101.8,-803.6],[-105.7,-805.7],[-110.6,-807.5],[-117.1,-809.6],[-123.0,-813.4],[-135.3,-817.6],[-147.4,-825.5],[-150.1,-835.6],[-147.3,-845.4],[-143.4,-854.8],[-139.3,-864.3],[-130.8,-870.4],[-116.2,-867.1],[-105.2,-863.3],[-97.2,-860.2],[-90.9,-857.1],[-85.9,-856.5],[-81.4,-854.1],[-77.3,-852.1],[-72.8,-851.3],[-68.6,-849.3],[-64.0,-847.4],[-58.4,-845.5],[-50.7,-843.4],[-42.7,-839.5],[-31.6,-834.1]],[[169.3,-735.7],[149.2,-728.0],[138.4,-723.3],[130.2,-720.5],[125.0,-717.8],[120.5,-715.5],[116.2,-713.9],[112.1,-712.5],[108.4,-711.0],[104.5,-709.5],[100.3,-706.7],[95.4,-704.6],[89.7,-702.9],[82.0,-699.6],[70.7,-694.8],[51.2,-686.6],[34.4,-687.8],[31.7,-700.7],[31.9,-713.4],[31.7,-724.8],[32.8,-735.7],[45.0,-744.5],[58.0,-749.4],[67.4,-752.5],[73.2,-755.4],[78.8,-757.3],[83.6,-758.8],[87.9,-760.2],[91.7,-762.3],[96.0,-763.4],[100.3,-764.2],[105.2,-766.3],[110.8,-768.0],[118.5,-771.3],[129.1,-775.3],[145.9,-781.3],[163.4,-781.5],[170.3,-771.3],[174.0,-759.6],[176.4,-747.7]],[[-30.8,-735.3],[-29.7,-724.5],[-29.9,-713.1],[-29.7,-700.4],[-31.6,-686.8],[-49.5,-686.5],[-68.9,-694.9],[-80.2,-699.7],[-87.7,-702.5],[-93.5,-704.7],[-98.3,-706.8],[-102.6,-708.7],[-106.4,-710.6],[-110.4,-711.7],[-113.9,-713.9],[-118.1,-715.5],[-122.6,-717.7],[-129.1,-719.7],[-136.4,-723.0],[-147.7,-727.5],[-165.3,-735.3],[-174.4,-747.4],[-172.0,-759.3],[-168.3,-771.0],[-161.8,-781.5],[-143.2,-780.2],[-126.5,-774.2],[-116.0,-770.1],[-109.0,-768.1],[-103.3,-766.4],[-98.3,-764.3],[-94.0,-762.5],[-89.8,-761.5],[-85.6,-760.3],[-81.6,-758.4],[-77.5,-756.2],[-72.0,-754.4],[-64.9,-752.4],[-55.5,-749.2],[-41.5,-744.3]],[[-36.6,-522.6],[-55.7,-515.0],[-66.5,-510.4],[-73.8,-507.2],[-79.4,-504.7],[-84.3,-502.8],[-88.2,-500.8],[-91.8,-498.6],[-96.0,-497.9],[-99.9,-496.0],[-104.1,-493.6],[-109.0,-491.5],[-115.0,-488.9],[-122.9,-485.6],[-134.6,-480.6],[-155.0,-471.7],[-174.1,-471.8],[-179.4,-484.3],[-182.1,-497.3],[-182.1,-510.3],[-165.1,-522.6],[-150.5,-530.0],[-140.2,-534.4],[-133.0,-537.4],[-128.3,-540.3],[-123.9,-542.4],[-119.4,-543.7],[-115.7,-545.3],[-112.1,-547.4],[-108.3,-549.3],[-104.1,-551.1],[-99.2,-553.2],[-93.1,-556.4],[-85.5,-559.2],[-73.8,-564.3],[-52.5,-574.2],[-31.7,-575.2],[-29.7,-560.5],[-29.9,-546.7],[-29.5,-534.4]],[[167.3,-522.6],[184.3,-510.2],[183.3,-497.4],[180.2,-484.7],[175.4,-472.1],[156.7,-471.7],[137.0,-479.8],[124.6,-485.7],[116.8,-488.9],[110.7,-491.5],[105.8,-493.6],[101.6,-496.0],[97.6,-497.4],[93.5,-498.6],[89.9,-500.8],[86.0,-502.8],[81.1,-504.7],[74.6,-506.7],[68.7,-510.6],[57.9,-515.0],[39.8,-522.6],[31.7,-534.4],[31.6,-546.7],[31.9,-560.3],[33.8,-574.9],[54.2,-574.2],[74.9,-565.1],[87.2,-559.2],[94.8,-556.4],[101.0,-553.2],[105.8,-551.1],[110.0,-549.3],[113.8,-547.4],[117.4,-545.4],[121.4,-544.1],[125.3,-542.1],[129.3,-539.7],[134.8,-537.4],[141.9,-534.4],[151.2,-529.8]],[[-29.5,-433.0],[-37.7,-424.5],[-49.7,-419.4],[-57.2,-415.6],[-63.6,-412.8],[-69.3,-410.8],[-73.6,-408.4],[-78.1,-406.8],[-82.3,-404.5],[-86.8,-402.9],[-91.5,-399.5],[-97.1,-398.0],[-104.1,-394.5],[-113.1,-390.7],[-126.8,-384.5],[-143.9,-380.7],[-153.4,-388.1],[-157.5,-399.5],[-161.4,-410.3],[-162.2,-421.9],[-151.0,-433.0],[-138.5,-440.5],[-128.2,-444.9],[-121.8,-448.5],[-116.6,-451.3],[-111.7,-453.2],[-108.3,-456.1],[-104.5,-458.4],[-100.3,-460.2],[-96.2,-462.2],[-91.5,-464.0],[-86.1,-467.1],[-79.2,-471.1],[-69.5,-476.3],[-54.2,-484.4],[-33.2,-491.4],[-29.7,-478.0],[-29.6,-464.6],[-29.7,-453.1],[-29.8,-442.8]],[[152.3,-433.1],[164.5,-421.8],[162.8,-410.5],[158.8,-399.7],[154.4,-388.7],[145.7,-380.7],[128.6,-384.5],[114.9,-390.7],[105.9,-394.5],[99.0,-397.5],[93.3,-400.6],[88.6,-402.9],[84.1,-404.5],[79.9,-406.8],[75.7,-408.8],[71.1,-410.8],[65.4,-412.8],[59.0,-415.6],[52.0,-419.6],[39.5,-424.5],[32.8,-433.1],[31.6,-442.8],[31.5,-453.2],[31.9,-464.4],[31.9,-477.7],[35.0,-491.4],[56.0,-484.4],[71.3,-476.3],[81.0,-471.1],[87.9,-467.1],[93.3,-464.1],[98.0,-462.2],[102.1,-460.2],[106.3,-458.5],[109.5,-455.3],[113.5,-453.2],[118.4,-451.3],[123.2,-448.3],[130.4,-445.1],[139.3,-440.3]],[[-29.6,-344.0],[-30.7,-337.5],[-33.6,-331.6],[-41.4,-328.5],[-46.6,-325.7],[-51.5,-323.8],[-55.5,-321.7],[-59.4,-319.9],[-63.1,-317.8],[-67.2,-315.8],[-71.6,-313.0],[-76.9,-310.9],[-83.7,-306.9],[-92.8,-302.5],[-102.2,-301.9],[-109.5,-306.1],[-113.3,-313.7],[-117.1,-320.8],[-120.2,-328.2],[-122.0,-336.0],[-119.1,-344.0],[-109.2,-349.9],[-103.0,-354.2],[-97.9,-357.4],[-93.5,-359.8],[-89.3,-361.6],[-86.3,-364.2],[-83.0,-366.2],[-79.4,-367.7],[-75.8,-370.1],[-71.6,-372.5],[-66.7,-375.1],[-60.2,-379.2],[-50.5,-385.4],[-35.8,-393.3],[-29.6,-386.0],[-29.6,-374.5],[-29.8,-365.3],[-29.8,-357.6],[-29.7,-350.6]],[[118.2,-344.2],[121.1,-336.4],[119.2,-328.9],[116.3,-321.7],[112.2,-315.1],[108.6,-307.8],[103.0,-301.7],[93.3,-302.7],[84.4,-306.6],[77.5,-310.6],[72.2,-313.7],[67.6,-315.5],[63.5,-317.6],[59.7,-319.7],[55.7,-321.5],[51.7,-323.7],[47.9,-326.5],[41.9,-328.7],[36.5,-332.6],[32.7,-337.9],[31.7,-344.2],[31.7,-350.6],[31.7,-357.3],[31.6,-364.8],[31.7,-373.6],[31.5,-384.8],[36.6,-393.1],[50.8,-386.1],[60.7,-379.4],[67.1,-376.3],[72.2,-373.2],[76.3,-370.4],[80.0,-368.4],[83.3,-366.0],[86.3,-363.6],[90.2,-362.2],[93.2,-359.5],[98.0,-357.3],[103.1,-354.2],[109.2,-350.0]],[[-29.8,-265.1],[-29.5,-262.4],[-29.7,-259.7],[-29.8,-256.7],[-29.7,-253.0],[-29.7,-248.5],[-29.6,-242.0],[-30.9,-234.8],[-35.5,-231.8],[-40.8,-230.5],[-46.3,-232.6],[-50.6,-237.9],[-54.2,-240.8],[-56.8,-244.6],[-59.3,-247.3],[-61.2,-250.2],[-63.3,-252.7],[-65.5,-255.3],[-68.2,-258.0],[-70.0,-261.3],[-72.3,-265.1],[-73.5,-269.4],[-71.0,-273.1],[-68.6,-276.4],[-65.3,-278.9],[-62.2,-281.0],[-59.5,-283.3],[-56.5,-285.1],[-53.6,-287.4],[-50.3,-290.3],[-46.3,-293.1],[-41.2,-297.2],[-34.9,-300.3],[-30.0,-297.2],[-29.6,-288.1],[-29.7,-281.7],[-29.7,-277.1],[-29.8,-273.5],[-29.7,-270.5],[-29.5,-267.8]],[[73.3,-265.0],[71.5,-261.3],[68.2,-258.4],[66.5,-255.5],[64.4,-253.0],[62.3,-250.5],[60.4,-247.7],[58.2,-244.6],[55.4,-241.7],[52.1,-237.9],[47.8,-232.5],[42.4,-231.0],[37.0,-231.8],[32.8,-235.6],[31.6,-242.8],[31.5,-248.8],[31.6,-253.3],[31.8,-256.9],[31.6,-259.8],[32.0,-262.5],[31.8,-265.0],[32.0,-267.5],[31.6,-270.3],[31.8,-273.2],[31.6,-276.8],[31.5,-281.3],[31.6,-287.3],[31.9,-296.2],[36.4,-300.2],[42.7,-297.1],[47.8,-293.0],[51.8,-290.2],[55.1,-287.4],[58.0,-285.1],[61.0,-283.2],[63.3,-280.6],[66.4,-278.6],[70.1,-276.4],[72.0,-272.9],[73.5,-269.1]],[[-29.7,-185.1],[-29.8,-183.2],[-29.8,-181.2],[-29.7,-179.0],[-29.6,-176.3],[-29.7,-173.1],[-29.6,-168.5],[-30.6,-163.3],[-33.8,-160.8],[-37.9,-160.9],[-41.7,-163.6],[-44.6,-166.8],[-46.6,-169.9],[-48.5,-171.7],[-50.2,-173.4],[-51.2,-175.6],[-53.4,-176.6],[-54.2,-178.7],[-55.5,-180.6],[-58.0,-182.5],[-59.2,-185.1],[-60.5,-188.1],[-60.2,-191.1],[-59.1,-194.0],[-56.3,-195.7],[-54.1,-197.5],[-51.4,-198.5],[-49.4,-200.2],[-47.3,-202.2],[-44.6,-203.4],[-41.7,-205.1],[-38.2,-207.3],[-34.1,-208.4],[-30.8,-206.5],[-29.6,-201.7],[-29.7,-197.1],[-29.6,-193.9],[-29.7,-191.2],[-29.8,-189.0],[-29.8,-187.0]],[[60.3,-185.5],[58.1,-183.1],[57.1,-181.0],[55.3,-179.4],[54.2,-177.6],[53.2,-175.6],[51.2,-174.6],[50.3,-171.7],[48.4,-169.8],[46.3,-166.7],[43.3,-164.0],[39.4,-160.8],[35.6,-161.7],[32.6,-164.6],[31.6,-169.3],[31.6,-173.8],[31.6,-177.0],[31.7,-179.6],[31.9,-181.8],[31.9,-183.7],[31.8,-185.5],[31.9,-187.3],[31.9,-189.2],[31.7,-191.4],[31.6,-194.0],[31.6,-197.2],[31.6,-201.7],[32.6,-206.4],[35.9,-208.3],[39.9,-207.2],[43.3,-205.5],[46.1,-203.3],[48.4,-201.2],[50.8,-200.2],[53.3,-199.2],[55.3,-197.5],[58.3,-196.4],[60.2,-194.1],[61.4,-191.4],[61.1,-188.3]]];
const DOTS=[[-93,-1007,9.8],[119,-969,9.7],[-133,-951,9.6],[174,-935,3.6],[148,-918,13.3],[-177,-871,9.9],[183,-863,9.6],[-197,-831,13.2],[207,-821,9.4],[228,-709,16.4],[-223,-702,16.4],[182,-646,16.6],[-188,-652,9.4],[250,-617,13.5],[-245,-610,13.3],[-174,-605,16.3],[-279,-608,3.8],[66,-594,3.6],[219,-551,16.5],[-223,-547,16.5],[-224,-456,11.7],[227,-458,9.4],[211,-410,13.5],[-193,-408,9.4],[-196,-376,9.3],[180,-354,9.7],[131,-280,9.6],[-130,-267,11.8],[-87,-221,9.3],[72,-216,9.3]];
// правая створка: шов (x=4) — верхний кончик — правый край — нижний кончик
const HALF=[[0,-1086],[3,-1104],[11,-1114],[21,-1114],...EDGE.slice(1),[0,-66]]; // створки сходятся встык по шву (без щели), верх скруглён
const HIP=[[-143,-232],[145,-232]];          // где ножки уходят под панцирь
const HIPY=-232,LEGW=52;

// створка: side −1 левая, +1 правая; sh — блик (0..1 проход), open — насколько разошлись
function valve(side,sh,cav){const P=HALF.map(([x,y])=>[x*side,y]);
 const path=()=>{g.beginPath();g.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)g.lineTo(P[i][0],P[i][1]);g.closePath()};
 const sm=()=>{g.beginPath();cr(P.slice(1,P.length-1),false);g.lineTo(P[P.length-1][0],P[P.length-1][1]);g.lineTo(P[0][0],P[0][1]);g.closePath()};
 if(cav){sm();g.fillStyle=COL.cav;g.fill();return} // тёмная полость домика
 sm();g.fillStyle=COL.shell;g.fill();
 g.save();sm();g.clip();
 for(const[x,y,r]of DOTS)if(Math.sign(x)===side)dot(x,y,r,COL.dot);
 for(const s of STRIPES){const cx=s.reduce((a,p)=>a+p[0],0)/s.length;if(Math.sign(cx)!==side)continue;g.beginPath();cr(s,true);g.fillStyle=COL.stripe;g.fill()}
 if(sh>0&&sh<1){const y=lerp(-1150,-40,sh);g.beginPath();g.moveTo(-500,y+140);g.lineTo(500,y-140);g.lineTo(500,y-80);g.lineTo(-500,y+200);g.closePath();g.fillStyle=COL.hi;g.globalAlpha=.75;g.fill();g.globalAlpha=1}
 g.restore();sm();strokeNow();
 // небольшой шип на створке (там, где раньше были глаза): торчит наружу и чуть вверх
 {const bx=side*124,by=-640,dx=side*Math.cos(.5),dy=-Math.sin(.5),nx=-dy,ny=dx,L=80,w=24;
  g.beginPath();g.moveTo(bx+nx*w,by+ny*w);g.quadraticCurveTo(bx+dx*L*.45+nx*w*.55,by+dy*L*.45+ny*w*.55,bx+dx*L,by+dy*L);g.quadraticCurveTo(bx+dx*L*.45-nx*w*.55,by+dy*L*.45-ny*w*.55,bx-nx*w,by-ny*w);g.closePath();
  g.fillStyle=COL.stripe;g.fill();
  // светлая грань — шип объёмный
  g.beginPath();g.moveTo(bx+nx*w*.15,by+ny*w*.15);g.lineTo(bx+dx*L*.92,by+dy*L*.92);g.lineTo(bx-nx*w*.8,by-ny*w*.8);g.closePath();g.fillStyle=COL.dot;g.globalAlpha=.55;g.fill();g.globalAlpha=1;
  g.beginPath();g.moveTo(bx+nx*w,by+ny*w);g.quadraticCurveTo(bx+dx*L*.45+nx*w*.55,by+dy*L*.45+ny*w*.55,bx+dx*L,by+dy*L);g.quadraticCurveTo(bx+dx*L*.45-nx*w*.55,by+dy*L*.45-ny*w*.55,bx-nx*w,by-ny*w);g.closePath();strokeNow()}}

// нога: от бедра (в системе панциря) до ступни (на земле), ступня носком в сторону взгляда
// нога: от бедра до ступни одним куском — сначала общий контур ноги и стопы, потом общая заливка, поэтому у щиколотки нет шва
function leg(hx,hy,fx,fy,dir){const ax=fx,ay=fy-26;
 const foot=()=>{g.save();g.translate(fx,fy);g.scale(dir,1);g.beginPath();g.moveTo(-LEGW/2,-34);g.lineTo(-LEGW/2,12);g.lineTo(40,12);g.quadraticCurveTo(70,12,68,-14);g.quadraticCurveTo(66,-40,40,-40);g.lineTo(LEGW/2,-40);g.lineTo(LEGW/2,-34);g.closePath();g.restore()};
 g.lineCap='round';g.lineJoin='round';
 g.beginPath();g.moveTo(hx,hy);g.lineTo(ax,ay);g.lineWidth=LEGW+2*LWR;g.strokeStyle=INK;g.stroke();
 foot();g.lineWidth=2*LWR;g.strokeStyle=INK;g.stroke();
 g.beginPath();g.moveTo(hx,hy);g.lineTo(ax,ay);g.lineWidth=LEGW;g.strokeStyle=COL.leg;g.stroke();
 foot();g.fillStyle=COL.leg;g.fill()}

// панцирь — твёрдый домик на ножках; внутри живёт мягкий шарик: глазки и прямой ротик, видно, только когда створки раздвинуты
const BALL={x:0,y:-590,r:235}; // крупный: края прячутся за створками
function eyeB(x,y,r,k){_sp.eye(g,x,y,r,r*k,LWR,0)}
// o: gap — насколько раскрыт (0..1), shine — блик, look — куда смотрит жилец (-1..1), blink, t — время для мягкого колыхания
function drawHouse(o){const gap=o.gap||0,gp=gap*72,ra=gap*.12,t=o.t||0;
 if(gap>.005){

  // мягкий шарик: край всё время чуть колышется, при раскрытии привстаёт и вытягивается
  const by=BALL.y-30*gap,st=1+.06*gap,P=[];for(let i=0;i<22;i++){const a=i/22*TAU,k=1+.035*Math.sin(3*a+t*2.1)+.025*Math.sin(5*a-t*3.2)+.015*Math.sin(2*a+t*1.3);P.push([BALL.x+Math.cos(a)*BALL.r*k/Math.sqrt(st),by+Math.sin(a)*BALL.r*k*st])}
  g.beginPath();cr(P,true);g.fillStyle=COL.ball;g.fill();
  g.save();g.beginPath();cr(P,true);g.clip();g.beginPath();g.ellipse(-80,by-120,58,36,-.5,0,TAU);g.fillStyle=COL.ballHi;g.fill();g.restore();
  g.beginPath();cr(P,true);strokeNow();
  const lx=(o.look||0)*42;eyeB(lx-58,by-34,28,o.blink??1);eyeB(lx+58,by-34,28,o.blink??1);
  g.beginPath();g.moveTo(lx-32,by+34);g.lineTo(lx+32,by+34);strokeNow(LWR*1.8)}
 g.save();g.translate(-gp,0);g.rotate(-ra);valve(-1,o.shine);g.restore();
 g.save();g.translate(gp,0);g.rotate(ra);valve(1,o.shine);g.restore()}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.diatom=_sp.make({id:'diatom',COL,K:.062,H:1120,init,step,params,render,setG,setLW,setTurn});
})();

// ===== didinium (concepts/didinium-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
// рисунок на теле приглушён: ядро и гранулы ближе к цвету тела
const COL={body:'#FE8258',nuc:'#F26A34',spot:'#FEAE70',cream:'#FEE7B6',cil:'#37021A',ball:'#FEDA80'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function crTo(p){const n=p.length,at=i=>p[Math.max(0,Math.min(n-1,i))];g.lineTo(p[0][0],p[0][1]);for(let i=0;i<n-1;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r,col){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=col||INK;g.fill()}

// всё обведено по эскизу; начало координат — земля под серединой
const BODY=[[0,-936],[88,-930],[150,-915],[192,-890],[214.5,-858],[233,-828],[245,-808],[257,-788],[265,-768],[272.5,-748],[279,-728],[285,-708],[289.5,-688],[293.5,-668],[296.5,-648],[299.5,-628],[300.5,-608],[301.5,-588],[301.5,-568],[301,-548],[299,-528],[297,-508],[294.5,-488],[292,-468],[289,-448],[286,-428],[283,-408],[279.5,-388],[275.5,-368],[270.5,-348],[264.5,-328],[257.5,-308],[249,-288],[239.5,-268],[228.5,-248],[215,-228],[199.5,-208],[181,-188],[158.5,-168],[130,-148],[111,-138],[86.5,-128],[58,-120],[31,-115],[0,-113],[-31,-115],[-58,-120],[-86.5,-128],[-111,-138],[-130,-148],[-158.5,-168],[-181,-188],[-199.5,-208],[-215,-228],[-228.5,-248],[-239.5,-268],[-249,-288],[-257.5,-308],[-264.5,-328],[-270.5,-348],[-275.5,-368],[-279.5,-388],[-283,-408],[-286,-428],[-289,-448],[-292,-468],[-294.5,-488],[-297,-508],[-299,-528],[-301,-548],[-301.5,-568],[-301.5,-588],[-300.5,-608],[-299.5,-628],[-296.5,-648],[-293.5,-668],[-289.5,-688],[-285,-708],[-279,-728],[-272.5,-748],[-265,-768],[-257,-788],[-245,-808],[-233,-828],[-214.5,-858],[-192,-890],[-150,-915],[-88,-930]];
const NUC=[[-40,-663],[-63,-659],[-84,-650],[-101,-634],[-109,-612],[-103,-589],[-87,-572],[-66,-562],[-43,-557],[-19,-554],[4,-551],[26,-544],[45,-529],[54,-508],[46,-486],[27,-472],[5,-467],[-20,-466],[-44,-468],[-68,-467],[-92,-463],[-114,-456],[-134,-445],[-152,-428],[-156,-405],[-163,-383],[-167,-360],[-166,-336],[-156,-315],[-141,-296],[-122,-281],[-101,-272],[-77,-270],[-55,-278],[-41,-296],[-39,-319],[-48,-340],[-66,-356],[-68,-378],[-55,-391],[-34,-396],[-10,-396],[15,-395],[40,-394],[65,-395],[88,-399],[110,-408],[128,-425],[144,-442],[156,-462],[164,-484],[166,-508],[163,-531],[156,-553],[144,-574],[130,-592],[112,-610],[93,-624],[74,-636],[53,-646],[31,-654],[9,-660],[-15,-663]];
const YEL=[[228,-689,13.3],[-204,-675,14.9],[193,-645,25.9],[-236,-630,25.7],[-182,-614,14.9],[220,-597,14.9],[-126,-562,12.8],[-183,-504,25.9],[-82,-509,12.9],[32,-248,61.1]];
const DOTS=[[-228,-732],[258,-643],[-223,-555],[210,-528],[-21,-509],[136,-285],[-188,-276],[172,-256],[130,-199],[-45,-170]],DOTR=11.4;
const ELL=[-117.5,-216.5,18.9,34.8,125.2*Math.PI/180];
const EYES=[[-114.5,-612],[114.5,-612]],EYER=30.5;
// пояски ресничек: верхний — по краю воротничка, средний — по шву бочонка
const COLLAR={y:-890,a:190,b:57},TOPR={y:-890,a:190,b:57,n:24,len:185,w:28,kb:2.6,back:.8,bstep:1},BAND={y:-495,a:295,b:86,n:40,len:172,w:28,kb:2.6,back:1,bstep:2};
// хоботок: ширина по высоте над основанием (основание — овал на воротничке)
const PB={y:-893,len:231,base:110,bb:20,rim:34,hole:[34,16]};
const PW=[[0,110],[7,92],[25,78],[45,68],[65,62],[85,58],[107,56],[231,55.5]];
// ножки-лафет: бёдра в теле, ступни на земле (передняя ближе к нам — ниже)
const HIPS=[[-151,-230],[0,-118],[151,-230]],FEET=[[-206,-2],[0,17],[206,-2]],LEGW=72;
// косая тень от бочонка на ножках: всё выше линии (слева ниже, справа выше) в тени; привязана к телу и стоит на месте, ножки проходят сквозь неё
const LSH=[[-500,-400],[500,-400],[500,-190],[-500,-30]];
const NJ=YEL.length+DOTS.length+1;

function bodyPath(){g.beginPath();cr(BODY,true)}
function pw(h){if(h<=0)return PW[0][1];for(let i=1;i<PW.length;i++)if(h<=PW[i][0]){const[a,wa]=PW[i-1],[b,wb]=PW[i],k=(h-a)/(b-a);return wa+(wb-wa)*k}return PW[PW.length-1][1]}

// ресничка: от основания по направлению d, сужается к кончику; дугой загибается вниз — чем выше торчит, тем сильнее
function cilium(x,y,dx,dy,len,w){const a0=Math.atan2(dy,dx),k=(dx>=0?1:-1)*1.25*(1-dy)/2,N=7,Lp=[],Rp=[];let px=x,py=y;
 for(let i=0;i<=N;i++){const f=i/N,a=a0+k*f,hw=w/2*(1-f);if(i>0){px+=Math.cos(a0+k*(f-.5/N))*len/N;py+=Math.sin(a0+k*(f-.5/N))*len/N}
  Lp.push([px-Math.sin(a)*hw,py+Math.cos(a)*hw]);Rp.push([px+Math.sin(a)*hw,py-Math.cos(a)*hw])}
 g.beginPath();cr(Lp.concat(Rp.reverse().slice(1)),false);g.closePath();g.fill()}
// поясок: front — передняя половина (свисает на тело) или задняя (торчит из-за тела); ph — волна биения
function fringe(R,front,ph,amp,flare){g.fillStyle=COL.cil;
 for(let i=0;i<R.n;i++){const th=(i+.5)/R.n*TAU,sn=Math.sin(th);if((sn>=0)!==front||(sn<0&&i%R.bstep))continue;
  const x=R.a*Math.cos(th),y=R.y+R.b*sn,kb=sn>=0?1:R.kb;let dx=Math.cos(th)/R.a,dy=sn/(R.b*kb);const m=Math.hypot(dx,dy);dx/=m;dy/=m;
  const da=amp*.17*Math.sin(ph-th*4)+flare*.25*Math.sign(Math.cos(th))*Math.abs(sn),ca=Math.cos(da),sa=Math.sin(da);
  cilium(x,y,dx*ca-dy*sa,dx*sa+dy*ca,R.len*(sn<0?R.back:1)*(1+.22*Math.pow(Math.abs(Math.cos(th)),3))*(1+flare*.15),R.w)}}

// хоботок-ствол: bend — изгиб к цели, ln — длина (сжатие при выстреле), bul — где сейчас заряд (0..1), bulA — его толщина
function proboscis(bend,ln,bul,bulA){const N=26,L=PB.len*ln,fat=1/Math.sqrt(ln),R=[],Lf=[];let x=0,y=PB.y,a=0;
 for(let i=0;i<=N;i++){const h=i/N*L,f=h/L;if(i>0){const dh=L/N;a=bend*ease((f-.12)/.88);x+=Math.sin(a)*dh;y-=Math.cos(a)*dh}
  let w=pw(f*PB.len)*(f<.2?1:fat);if(bul>=0)w+=bulA*Math.exp(-Math.pow((f-bul)/.2,2))*Math.min(1,(1-f)/.25);
  const nx=Math.cos(a),ny=Math.sin(a);R.push([x+nx*w,y+ny*w]);Lf.push([x-nx*w,y-ny*w])}
 const tip={x,y,a,w:pw(PB.len)*fat};
 // заливка: правый край — край отверстия — левый край — овал основания
 const rim=()=>{g.ellipse(x,y,tip.w,PB.rim*fat,a,0,-Math.PI,true)};
 const Lr=Lf.slice().reverse();
 g.beginPath();g.moveTo(R[0][0],R[0][1]);crTo(R);rim();crTo(Lr);
 g.ellipse(0,PB.y,PB.base,PB.bb,0,Math.PI,0,true);g.closePath();g.fillStyle=COL.cream;g.fill();
 g.beginPath();g.moveTo(R[0][0],R[0][1]);crTo(R);rim();crTo(Lr);strokeNow();
 g.beginPath();g.ellipse(x,y,tip.w,PB.rim*fat,a,0,TAU);strokeNow();
 g.beginPath();g.ellipse(x,y-2,PB.hole[0]*fat,PB.hole[1]*fat,a,0,TAU);g.fillStyle=COL.cil;g.fill();
 return tip}

function leg(hx,hy,fx,fy,sh){g.lineCap='round';g.beginPath();g.moveTo(hx,hy);g.lineTo(fx,fy);g.lineWidth=LEGW;g.strokeStyle=INK;g.stroke();g.lineWidth=LEGW-2*LWR;g.strokeStyle=COL.cream;g.stroke();
 if(sh){g.save();g.beginPath();sh.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip();g.beginPath();g.moveTo(hx,hy);g.lineTo(fx,fy);g.lineWidth=LEGW;g.strokeStyle=INK;g.stroke();g.restore()}}

// o: bx,by — сдвиг тела; lean — наклон вокруг низа; sx,sy — сплющивание; feet — ступни [x,y] (Л, П, Пр) в тех же координатах;
// bend,ln,bul,bulA — ствол; ph,amp,flare — реснички; jel — смещения гранул; nuc — смещение ядра; blink — глаза
function drawDid(o){const PV=-113,ca=Math.cos(o.lean),sa=Math.sin(o.lean);
 const M=([x,y])=>{const X=x*o.sx,Y=(y-PV)*o.sy;return[o.bx+X*ca-Y*sa,o.by+PV+X*sa+Y*ca]};
 const into=()=>{g.save();g.translate(o.bx,o.by+PV);g.rotate(o.lean);g.scale(o.sx,o.sy);g.translate(0,-PV)};
 // задние реснички среднего пояска и боковые ножки — за телом
 into();fringe(BAND,false,o.ph,o.amp,o.flare);g.restore();
 const SHW=LSH.map(M);
 for(const i of[0,2]){const h=M(HIPS[i]);leg(h[0],h[1],o.feet[i][0],o.feet[i][1],SHW)}
 into();
 bodyPath();g.fillStyle=COL.body;g.fill();
 g.save();bodyPath();g.clip();
 const J=o.jel||[],jo=i=>J[i]||{ox:0,oy:0};
 const nj=jo(NJ-1);g.save();g.translate(nj.ox,nj.oy);g.translate(0,-470);g.rotate(o.nucA||0);g.translate(0,470);g.beginPath();cr(NUC,true);g.fillStyle=COL.nuc;g.fill();g.restore();
 YEL.forEach(([x,y,r],i)=>{const q=jo(i);dot(x+q.ox,y+q.oy,r,COL.spot)});
 DOTS.forEach(([x,y],i)=>{const q=jo(YEL.length+i);dot(x+q.ox,y+q.oy,DOTR,COL.nuc)});
 {const q=jo(YEL.length-1);g.beginPath();g.ellipse(ELL[0]+q.ox*.8,ELL[1]+q.oy*.8,ELL[2],ELL[3],ELL[4],0,TAU);g.fillStyle=COL.nuc;g.fill()}
 g.restore();
 bodyPath();strokeNow();
 // передние реснички среднего пояска свисают на низ бочонка (по бокам — за край), шов поверх
 fringe(BAND,true,o.ph,o.amp,o.flare);
 g.beginPath();g.ellipse(0,BAND.y,BAND.a,BAND.b,0,0,Math.PI);strokeNow();
 // верхний поясок — из-под воротничка
 fringe(TOPR,false,o.ph+1,o.amp,o.flare);fringe(TOPR,true,o.ph+1,o.amp,o.flare);
 g.beginPath();g.ellipse(0,COLLAR.y,COLLAR.a,COLLAR.b,0,0,TAU);g.fillStyle=COL.body;g.fill();strokeNow();
 const tip=proboscis(o.bend,o.ln,o.bul,o.bulA);
 for(const[x,y]of EYES){_sp.eye(g,fxs(x,0,55),y,EYER,EYER*o.blink,LWR,0)}
 g.restore();
 // передняя ножка — поверх низа
 {const h=M(HIPS[1]);leg(h[0],h[1],o.feet[1][0],o.feet[1][1],SHW)}
 // где дуло в общих координатах — отсюда вылетает ядро
 const T=M([tip.x,tip.y]);return{x:T[0],y:T[1],a:tip.a+o.lean}}

// ядро: жёлтая гранула с обводкой
function ball(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=COL.ball;g.fill();strokeNow();g.beginPath();g.arc(x-r*.35,y-r*.35,r*.22,0,TAU);g.fillStyle='#FFF4D2';g.fill()}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
let TURN=1;function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.didi=_sp.make({id:'didi',COL,K:.064,H:1180,init,step,params,render,setG,setLW,setTurn});
// ядро — жёлтая гранула из его начинки
SPR.didi.ball=(ctx,lw,team)=>SPR.didi.paint(ctx,.14,lw,team,()=>ball(0,0,44));
})();

// ===== colpodella (concepts/colpodella-anim.html) =====
(()=>{
let g=null;const TAU=Math.PI*2;
const INK='#14112B',BG='#DDF2A0';
// рисунок на теле приглушён (пятна близко к цвету тела), яркий только блик — он показывает объём
const COL={body:'#F57AA4',light:'#F99CBC',dark:'#E5679D',hi:'#FDDDE6',tube:'#FCE5CB',hole:'#2A0E1C',drop:'#F57AA4'};
let LWR=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cr(p,closed){const n=p.length,at=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];g.moveTo(p[0][0],p[0][1]);const m=closed?n:n-1;for(let i=0;i<m;i++){const a=at(i-1),b=at(i),d=at(i+1),e=at(i+2);g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(closed)g.closePath()}
function strokeNow(w){g.lineWidth=w||LWR;g.strokeStyle=INK;g.lineCap='round';g.lineJoin='round';g.stroke()}
function _dot0(x,y,r,col){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=col||INK;g.fill()}
// лента вдоль средней линии C с полушириной wf(u), кончик круглый
function ribbon(C,wf){const Lp=[],Rp=[];for(let k=0;k<C.length;k++){const a=C[Math.max(0,k-1)],b=C[Math.min(C.length-1,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,w=wf(k/(C.length-1));
  Lp.push([C[k][0]+nx*w,C[k][1]+ny*w]);Rp.push([C[k][0]-nx*w,C[k][1]-ny*w])}
 const e=C[C.length-1],q=C[C.length-2],ang=Math.atan2(e[1]-q[1],e[0]-q[0]),we=wf(1);
 g.beginPath();g.moveTo(Lp[0][0],Lp[0][1]);for(const p of Lp)g.lineTo(p[0],p[1]);g.arc(e[0],e[1],we,ang+Math.PI/2,ang-Math.PI/2,true);for(let k=Rp.length-1;k>=0;k--)g.lineTo(Rp[k][0],Rp[k][1]);g.closePath()}

// по эскизу: два состояния — худая (f=0) и сытая-шарик (f=1); всё между ними плавно. Начало координат — земля под серединой
// сегменты — эллипсы [x, y, полуширина, полувысота]
const SEG_T=[[26.4,-1018.8,150,150],[0,-754.8,118.8,114],[0,-520.8,117.6,120]],SEG_F=[[8.4,-1021.2,180,180],[-1.2,-733.2,244.8,223.2],[0,-478.8,224.4,186]],SEG_B=[[4,-975,205,200],[0,-770,318,290],[0,-585,300,255]];
const FMID=2/3; // сытость, при которой она как на эскизе справа; дальше — круглый шарик
// пятна: сегмент, вид, худая [dx,dy,по горизонтали,по вертикали,наклон°] в долях радиуса сегмента, сытая — то же
const SPOTS=[[0,'hi',[-.464,-.592,.336,.12,-35],[-.527,-.713,.28,.107,-33]],[0,'lt',[-.744,.032,.12,.176,12],[-.7,-.187,.12,.167,22]],[0,'lt',[-.376,.536,.096,.096,0],[-.347,.087,.093,.093,0]],
 [0,'dk',[-.456,-.176,.08,.08,0],[-.413,-.407,.073,.08,0]],[0,'dk',[-.448,0,.08,.08,0],[-.38,-.173,.067,.067,0]],[0,'dk',[-.448,.248,.08,.08,0],[-.38,-.173,0,0,0]],
 [1,'lt',[.303,-.152,.333,.374,-5],[.27,-.206,.417,.279,0]],[1,'dk',[-.404,.131,.192,.303,-18],[-.701,.025,.123,.206,19]],
 [1,'lt',[-.162,-.606,0,0,0],[-.525,-.431,.078,.083,0]],[1,'lt',[-.061,.525,0,0,0],[-.377,.191,.074,.074,0]],[1,'lt',[.646,.404,0,0,0],[.755,.284,.083,.083,0]],
 [2,'lt',[.357,.143,.306,.347,6],[.285,-.059,.414,.323,0]],[2,'dk',[-.429,.245,.143,.163,-5],[-.64,.118,.14,.237,-25]],[2,'lt',[-.286,-.541,.153,.153,0],[-.425,-.446,.086,.086,0]],[2,'lt',[-.061,.765,0,0,0],[-.29,.414,.081,.081,0]]];
// лицо смотрит вправо в три четверти; глаза и трубочка — в долях радиуса головы
const FACE={eyes:[[[.048,-.072],[.704,-.08]],[[.16,-.347],[.727,-.367]]],er:[.172,.147],tb:[[.376,.36],[.513,.047]],tt:[[1.328,.872],[1.673,.193]]};
const NJ=SPOTS.length+1;
let TURN=1; // 1 — смотрит вправо, -1 — влево: лицо, трубочка и голова перетекают на другую сторону

// ресничка — профиль с эскиза Вольвокса: сплошная чёрная лента, у основания толще, к кончику тоньше
const FT=[[0,0],[10,-4.4],[20,-5.9],[30,-4.9],[40,-1.6],[50,4],[60,10.1],[70,14.5],[80,16.4],[90,15.8],[100,12.7],[110,6.4],[120,-4.1],[128,-12.5]];
function flagAt(bx,by,nx,ny,len,amp,ph){const k=(len-11)/128,P=[[bx,by]];
 for(const[U,V]of FT){const r=11+U*k,o=(V*(1+.12*Math.sin(ph*.7))+4*amp*Math.sin(U/112*TAU-ph)*(U/128))*k;P.push([bx+nx*r-ny*o,by+ny*r+nx*o])}
 const n=P.length,Lf=[],Rt=[],W0=6,W1=3;
 for(let i=0;i<n;i++){const A=P[Math.max(0,i-1)],B=P[Math.min(n-1,i+1)];let ax=-(B[1]-A[1]),ay=B[0]-A[0];const l=Math.hypot(ax,ay)||1;ax/=l;ay/=l;const w=W0+(W1-W0)*(i/(n-1));Lf.push([P[i][0]+ax*w,P[i][1]+ay*w]);Rt.push([P[i][0]-ax*w,P[i][1]-ay*w])}
 const E=P[n-1],an=Math.atan2(Lf[n-1][1]-E[1],Lf[n-1][0]-E[0]);Rt.reverse();
 g.beginPath();cr(Lf,false);g.arc(E[0],E[1],W1,an,an+Math.PI,false);g.lineTo(Rt[0][0],Rt[0][1]);for(let i=0;i<Rt.length-1;i++){const a=Rt[Math.max(0,i-1)],b=Rt[i],d=Rt[i+1],e=Rt[Math.min(Rt.length-1,i+2)];g.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}g.closePath();g.fillStyle=INK;g.fill()}
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k/4};
function segsAt(f){return f<=FMID?SEG_T.map((s,i)=>s.map((v,j)=>lerp(v,SEG_F[i][j],f/FMID))):SEG_F.map((s,i)=>s.map((v,j)=>lerp(v,SEG_B[i][j],(f-FMID)/(1-FMID))))}
// контур: три круга слиты мягкими перешейками (гладкий максимум полуширин)
function outline(S,K){const top=S[0][1]-S[0][3],bot=S[2][1]+S[2][3],N=72,R=[],L=[];
 for(let i=0;i<=N;i++){const y=top+(bot-top)*(1-Math.cos(Math.PI*i/N))/2;let rr=-1e4,ll=-1e4;
  // вне круга по высоте полуширина отрицательная — так соседний круг не раздувает торцы, а в перешейке складывается мягкая перемычка
  for(const[x,cy,rx,ry]of S){const q=(y-cy)/ry,w=Math.abs(q)<1?rx*Math.sqrt(1-q*q):-(Math.abs(y-cy)-ry)*3;rr=smax(rr,x+w,K);ll=smax(ll,-(x-w),K)}
  const cx=(rr-ll)/2,hw=Math.max(1.5,(rr+ll)/2);R.push([cx+hw,y]);L.push([cx-hw,y])}
 return R.concat(L.reverse().slice(1,-1))}

// o: f — сытость 0..1; t; sx,sy — сплющивание; lean — наклон; by — высота парения; ph — фаза волн; trail — хвостики отстают при полёте;
// ext — насколько выдвинута трубочка (1 — в покое), aim — наклон трубочки, gul (0..1, от кончика ко рту) и gulA — глоток в трубочке; drops — капли; blink; jel — смещения пятен
function drawVamp(o){const f=clamp(o.f,0,1.15),S=segsAt(Math.min(1,f)),t=o.t,T=TURN;
 if(f>1){const k=1+(f-1)*.6;S.forEach(s=>{s[2]*=k;s[3]*=k})}
 const fs=Math.min(1,f/FMID); // для пятен, лица, хвостиков: 0 — худая, 1 — как на эскизе и толще
 S[0][0]*=T; // голова чуть смещена к лицу
 const PV=S[2][1];
 g.save();g.translate(0,-o.by);g.translate(0,PV);g.rotate(o.lean);g.scale(o.sx,o.sy);g.translate(0,-PV);
 // хвостики снизу: тянутся волной, при полёте отстают
 const r3=S[2][2],hb=S[2][1]+S[2][3]*.72,TL=lerp(300,200,fs)-Math.max(0,f-FMID)*200;
 for(let i=0;i<5;i++){const bx=(i-2)*r3*lerp(.22,.27,fs),P=[];
  for(let j=0;j<=8;j++){const u=j/8,w=(14+8*u)*Math.sin(u*TAU*.9-t*3.2*o.wig-i*1.1)*u;P.push([bx+(i-2)*u*18+w-o.trail*u*u*90,hb+TL*u+(Math.abs(i-2)===2?-18*u:0)])}
  ribbon(P,u=>lerp(15,5,u));g.fillStyle=COL.body;g.fill();strokeNow()}
 const P=outline(S,f<=FMID?lerp(150,30,fs):lerp(30,90,(f-FMID)/(1-FMID))); // худая — мягкие перешейки, сытая — складки между шарами
 // реснички как у Вольвокса: толстенькие сужающиеся ленты с S-изгибом, растут по нормали к краю — повторяют форму тела, бегут волной
 {const n=P.length;for(let i=1;i<n;i+=4){const b=P[i],a=P[(i+n-1)%n],d=P[(i+1)%n];if(b[1]>S[2][1]+S[2][3]*.5)continue;let tx=d[0]-a[0],ty=d[1]-a[1];const m=Math.hypot(tx,ty);tx/=m;ty/=m;let nx=ty,ny=-tx;
  const cc=S.reduce((q,s)=>Math.abs(s[1]-b[1])<Math.abs(q[1]-b[1])?s:q,S[0]);if(nx*(b[0]-cc[0])+ny*(b[1]-cc[1])<0){nx=-nx;ny=-ny}
  flagAt(b[0]-nx*6,b[1]-ny*6,nx,ny,92,o.amp,t*4*o.amp+i*.45)}}
 // тело
 g.beginPath();cr(P,true);g.fillStyle=COL.body;g.fill();
 g.save();g.beginPath();cr(P,true);g.clip();const J=o.jel||[];
 SPOTS.forEach(([si,kind,a,b],i)=>{const s=S[si],q=J[i]||{x:0,y:0},ff=fs,v=a.map((x,j)=>lerp(x,b[j],ff));if(v[2]<.005)return;
  g.beginPath();g.ellipse(s[0]+v[0]*s[2]+q.x,s[1]+v[1]*s[3]+q.y,v[2]*s[2],v[3]*s[3],v[4]*Math.PI/180,0,TAU);g.fillStyle=kind==='dk'?COL.dark:kind==='hi'?COL.hi:COL.light;g.fill()});
 for(const k of[1,2]){const s=S[k];g.beginPath();g.ellipse(s[0]-s[2]*.5,s[1]-s[3]*.55,s[2]*.22,s[3]*.09,-.6,0,TAU);g.fillStyle=COL.hi;g.globalAlpha=.75;g.fill();g.globalAlpha=1}
 g.restore();g.beginPath();cr(P,true);strokeNow();
 // лицо и трубочка
 const h=S[0],ff=fs,FC=lerp(.376,.44,ff)*h[2],fx=x=>x*h[2]-FC+FC*T;
 const tb=[lerp(FACE.tb[0][0],FACE.tb[1][0],ff),lerp(FACE.tb[0][1],FACE.tb[1][1],ff)],tt=[lerp(FACE.tt[0][0],FACE.tt[1][0],ff),lerp(FACE.tt[0][1],FACE.tt[1][1],ff)];
 const B=[h[0]+fx(tb[0]),h[1]+tb[1]*h[2]],dx0=(tt[0]-tb[0])*h[2]*T,dy0=(tt[1]-tb[1])*h[2],L0=Math.hypot(dx0,dy0),a0=Math.atan2(dy0,dx0)+(o.aim||0)*T,Lt=L0*(o.ext||1);
 const E=[B[0]+Math.cos(a0)*Lt,B[1]+Math.sin(a0)*Lt],C=[];for(let j=0;j<=14;j++){const u=j/14;C.push([lerp(B[0],E[0],u),lerp(B[1],E[1],u)+Math.sin(Math.PI*u)*10*(o.ext||1)])}
 const gw=u=>{let w=lerp(30,20,u);if(o.gul>=0)w+=(o.gulA||0)*Math.exp(-Math.pow((u-(1-o.gul))/.1,2));return w};
 ribbon(C,gw);g.fillStyle=COL.tube;g.fill();strokeNow();
 // кончик-присоска: кольцо и тёмное отверстие
 g.beginPath();g.ellipse(E[0],E[1],31,36,a0,0,TAU);g.fillStyle=COL.tube;g.fill();strokeNow();g.beginPath();g.ellipse(E[0]+Math.cos(a0)*6,E[1]+Math.sin(a0)*6,12,16,a0,0,TAU);g.fillStyle=COL.hole;g.fill();
 for(const[ex,ey]of[0,1].map(k=>[lerp(FACE.eyes[0][k][0],FACE.eyes[1][k][0],ff),lerp(FACE.eyes[0][k][1],FACE.eyes[1][k][1],ff)])){const er=lerp(FACE.er[0],FACE.er[1],ff)*h[2];
  _sp.eye(g,h[0]+fx(ex),h[1]+ey*h[2],er,er*(o.blink??1),LWR,0)}
 g.restore();
 // где кончик трубочки в общих координатах (для капель)
 const ca=Math.cos(o.lean),sa=Math.sin(o.lean),X=E[0]*o.sx,Y=(E[1]-PV)*o.sy;return{x:X*ca-Y*sa,y:PV+X*sa+Y*ca-o.by}}
function dot(x,y,r,a4){if(_sp.foe&&typeof a4!=='string')return _sp.eye(g,x,y,r,a4===undefined?r:a4,LWR);_dot0(x,y,r,a4)}
function setG(x){g=x}
function setLW(x){LWR=x}
// поворот лица в три четверти: TURN от -1 (смотрит влево) до 1 (вправо)
function SFX(x){return x-182+7+TURN*(TURN>0?175:200)}const FS=()=>TURN<0?-1:1,fxs=(x,c,sh)=>c+(x-c)*(1-.14*Math.abs(TURN))+TURN*sh;function setTurn(x){TURN=x}

// --- в бою ---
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
SPR.vamp=_sp.make({id:'vamp',COL,K:.055,H:1300,init,step,params,render,setG,setLW,setTurn});
})();
