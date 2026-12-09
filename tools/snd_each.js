const {chromium}=require('playwright');const fs=require('fs');
const L=[['hit',{m:10}],['hit',{m:30,ak:'param'}],['hit',{m:14,ak:'phage'}],['hit',{m:14,ak:'tryp'}],['hit',{m:5,ak:'mini'}],['hit',{m:8,ak:'radio'}],['hit',{m:14,ak:'eugl'}],['guard',{}],['dodge',{}],['volley',{}],['death',{k:'volvox'}],['death',{k:'vamp'}],['death',{mini:1}],['hatch',{}],
 ['wind',{k:'eugl'}],['wind',{k:'volvox'}],['wind',{k:'radio'}],['wind',{k:'slime'}],['wind',{k:'phage'}],['jump',{}],['kidOut',{}],['land',{}],['bounce',{n:1}],['bounce',{n:6}],['kidPop',{}],['leap',{}],['aim',{}],['lob',{}],['boom',{}],['dash',{}],['beam',{}],['jab',{}],['suck',{}],['heal',{}],['plus',{}],['sprout',{sz:.6}],['sprout',{sz:1.15}],['spray',{}],['pass',{}],['ui',{on:1}],['ui',{on:0}],['tap',{}],['tick',{}],['start',{}],['win',{}],['lose',{}]];
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file:///home/claude/battle-lab/index.html');await p.waitForTimeout(400);
 const r=await p.evaluate(async L=>{let T=0;const SL=4,ctx=new OfflineAudioContext(2,44100*SL*L.length,44100);SND.mute(false);SND.boot(ctx,()=>T,true);
  const E=[];const P=SND.play;L.forEach(([n,o],i)=>{T=i*SL+.1;try{SND.play(n,Object.assign({x:0},o))}catch(e){E.push(n+': '+e.message)}});
  const buf=await ctx.startRendering(),A=buf.getChannelData(0),B=buf.getChannelData(1),out=[];
  for(let i=0;i<L.length;i++){let pk=0,sq=0,lastI=0,first=-1;const o=i*SL*44100;for(let k=0;k<SL*44100;k++){const a=Math.max(Math.abs(A[o+k]),Math.abs(B[o+k]));if(a>pk)pk=a;sq+=A[o+k]*A[o+k];if(a>.003){lastI=k;if(first<0)first=k}}
   out.push([L[i][0]+' '+JSON.stringify(L[i][1]),pk,(lastI-first)/44100])}
  const N=buf.length,ab=new ArrayBuffer(44+N*4),dv=new DataView(ab),ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  ws(0,'RIFF');dv.setUint32(4,36+N*4,true);ws(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,44100,true);dv.setUint32(28,44100*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,N*4,true);
  for(let i=0;i<N;i++){dv.setInt16(44+i*4,Math.max(-1,Math.min(1,A[i]))*32767,true);dv.setInt16(46+i*4,Math.max(-1,Math.min(1,B[i]))*32767,true)}
  const u8=new Uint8Array(ab);let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return{out,E,b64:btoa(s)}},L);
 fs.writeFileSync('each.wav',Buffer.from(r.b64,'base64'));
 for(const[n,pk,d]of r.out)console.log(n.padEnd(34),'pk',pk.toFixed(2),'len',d.toFixed(2)+'s',pk<.02?'  <<< ТИХО':pk>.95?'  <<< ГРОМКО':'');
 console.log('errs',JSON.stringify(errs),JSON.stringify(r.E));await b.close()})();
