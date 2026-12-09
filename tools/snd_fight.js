// прогон боя с настоящим звуком: игра идёт по подставным часам, звук пишется в офлайн-контекст, на выходе WAV
const {chromium}=require('playwright');const fs=require('fs');
const DUR=+(process.argv[3]||48),OUT=process.argv[2]||'snd.wav',FR=process.argv[4]||'';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text())});
 await p.addInitScript(()=>{let T=0;Object.defineProperty(performance,'now',{value:()=>T});window.requestAnimationFrame=cb=>{window.__cb=cb;return 1};
  window.__adv=ms=>{T+=ms;const cb=window.__cb;window.__cb=null;cb&&cb(T)}});
 await p.goto('file:///home/claude/battle-lab/zones.html');await p.waitForTimeout(500);
 await p.evaluate(D=>{window.__ctx=new OfflineAudioContext(2,44100*D,44100);SND.mute(false);SND.boot(__ctx,()=>performance.now()/1000);
  Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(11)},DUR);
 if(FR){fs.rmSync(FR,{recursive:true,force:true});fs.mkdirSync(FR,{recursive:true})}
 let n=0,t=0;const clip={x:0,y:60,width:390,height:600},FPS=FR?30:60;
 const adv=async sec=>{for(let i=0;i<Math.round(sec*FPS);i++){await p.evaluate(ms=>__adv(ms),1000/FPS);t+=1/FPS;if(FR)await p.screenshot({path:`${FR}/${String(n++).padStart(5,'0')}.png`,clip})}};
 await p.evaluate(()=>{S.pick=['phage','param','volvox','eugl'];prep();S.units=S.units.filter(u=>u.team===0);placeTeam(['radio','slime','didi','vamp'],1);S.enemy=['radio','slime','didi','vamp'];ui()});
 await adv(3);await p.evaluate(()=>togglePick('tryp'));await adv(.6);await p.evaluate(()=>togglePick('tryp'));await adv(.6);await p.evaluate(()=>togglePick('eugl'));await adv(1.8);
 await p.evaluate(()=>fight());const t0=t;let te=0;
 while(t<DUR-.2){await adv(.5);if(!te&&await p.evaluate(()=>S.st==='end')){te=t}if(te&&t>te+6)break}
 console.log('fight',t0.toFixed(1),'→',te.toFixed(1),'total',t.toFixed(1),'errs:',JSON.stringify(errs.slice(0,8)));
 const r=await p.evaluate(async len=>{const buf=await __ctx.startRendering(),N=Math.min(buf.length,Math.floor(len*44100)),L=buf.getChannelData(0),Rr=buf.getChannelData(1);
  let pk=0;for(let i=0;i<N;i++){const a=Math.max(Math.abs(L[i]),Math.abs(Rr[i]));if(a>pk)pk=a}
  const ab=new ArrayBuffer(44+N*4),dv=new DataView(ab),ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  ws(0,'RIFF');dv.setUint32(4,36+N*4,true);ws(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,44100,true);dv.setUint32(28,44100*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,N*4,true);
  for(let i=0;i<N;i++){dv.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);dv.setInt16(46+i*4,Math.max(-1,Math.min(1,Rr[i]))*32767,true)}
  const u8=new Uint8Array(ab);let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return{pk,b64:btoa(s)}},t);
 fs.writeFileSync(OUT,Buffer.from(r.b64,'base64'));console.log('peak',r.pk.toFixed(3),'frames',n,'t0',t0,'te',te);await b.close()})();
