// живой контекст: касание включает звук, бой идёт, ошибок нет
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=user-gesture-required']});const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
 const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CON '+m.text())});
 await p.goto('file:///home/claude/battle-lab/zones.html');await p.waitForTimeout(500);
 console.log('до касания:',await p.evaluate(()=>SND.ctx?SND.ctx.state:'нет контекста'));
 await p.tap('#roster .rc:nth-child(5)');await p.waitForTimeout(1500);
 console.log('после касания:',await p.evaluate(()=>SND.ctx?SND.ctx.state+' t='+SND.ctx.currentTime.toFixed(2):'нет контекста'));
 await p.screenshot({path:'snd-ui.png',clip:{x:0,y:700,width:390,height:144}});
 await p.tap('#bGo');await p.waitForTimeout(6000);
 console.log('в бою:',await p.evaluate(()=>S.st+' t='+S.t.toFixed(1)+' ctx='+SND.ctx.state+' '+SND.ctx.currentTime.toFixed(2)));
 await p.tap('#bSnd');await p.waitForTimeout(300);console.log('кнопка звука → muted:',await p.evaluate(()=>SND.muted+' ctx='+SND.ctx.state+' '+document.getElementById('bSnd').className));
 await p.tap('#bSnd');await p.waitForTimeout(200);console.log('ещё раз → muted:',await p.evaluate(()=>SND.muted+' ctx='+SND.ctx.state));
 await p.evaluate(()=>{S.spd=3});await p.waitForTimeout(9000);console.log('конец:',await p.evaluate(()=>S.st+' t='+S.t.toFixed(1)+' живых '+S.units.filter(u=>u.alive&&!u.team).length+':'+S.units.filter(u=>u.alive&&u.team).length));
 console.log('errs:',JSON.stringify(errs.slice(0,8)));await b.close()})();
