// The same animated grafts are used in the incubator, in battle and in hit flashes.
// Each host supplies an anchor in its original drawing coordinates.
const Graft = (() => {
  const tau=Math.PI*2, ink='#14112B'
  function ellipse(g,x,y,w,h,color,stroke=true,a=0){
    g.beginPath()
    g.ellipse(x,y,w,h,a,0,tau)
    g.fillStyle=color
    g.fill()
    if(stroke)g.stroke()
  }
  function tube(g,x,y,mx,my,w,c){
    const lw=g.lineWidth
    g.beginPath()
    g.moveTo(0,0)
    g.quadraticCurveTo(mx,my,x,y)
    g.lineWidth=w+2*lw
    g.stroke()
    g.strokeStyle=c
    g.lineWidth=w
    g.stroke()
    g.lineWidth=lw
    g.strokeStyle=ink
  }

  const organs={
    volvox(g,p,t,lw,q){
      // A translucent brood pouch. A daughter leaves during the attack.
      const r=10.4-1.6*q
      tube(g,-7,-7,-7,0,6,p.inner)
      g.translate(-10,-9)
      ellipse(g,0,0,r,r,p.body)
      ellipse(g,.6,.7,r*.79,r*.78,p.inner,false)
      ellipse(g,-5,-6,3,1.1,p.hi,false,-.7)
      for(let i=0;i<8;i++){
        g.save()
        g.rotate(i*tau/8+t*.36)
        g.beginPath()
        g.moveTo(0,-r)
        g.bezierCurveTo(3,-r-1,-3+Math.sin(4*t+i),-r-3,0,-r-5)
        g.stroke()
        g.restore()
      }
      for(let i=0;i<2;i++){
        if(q>.65&&i===1)continue
        g.save()
        g.translate(i?3:-3.3,(i?6:1)+.8*Math.sin(t*3+i*3))
        const s=(8.5-q*1.6)/(SPR.kid.H*SPR.kid.K)
        g.scale(s,s)
        SPR.kid.draw(g,{f:1,dist:0,team:0},t,lw/s)
        g.restore()
      }
    },
    phage(g,p,t,lw,q){
      g.translate(-10,-12)
      g.rotate(-.53+.12*Math.sin(2*t))
      SPR.phage.graft(g,lw,q)
    },
    radio(g,p,t,lw,q){
      g.translate(-6,-5)
      for(let i=0;i<5;i++){
        g.save()
        g.rotate(-3.48+i*.81+.09*Math.sin(t*2))
        g.translate(5,0)
        const s=(i%2?1.26:1.55)*(1-.83*q)
        g.scale(s,1.35)
        SPR.radio.needle(g,lw/1.35,0)
        g.restore()
      }
      g.beginPath()
      g.moveTo(-9,-1);g.lineTo(0,-8);g.lineTo(9,-1);g.lineTo(0,7);g.closePath()
      g.fillStyle=p.body;g.fill();g.stroke()
      g.beginPath();g.moveTo(-8,-1);g.lineTo(8,-1);g.lineTo(0,6);g.closePath()
      g.fillStyle=p.hole;g.fill()
      ellipse(g,-1,-4,2,1.4,p.hi,false)
    },
    slime(g,p,t,lw,q){
      for(const i of [-1,1]){
        g.save()
        g.translate(i>0?0:-4,0)
        g.rotate((i>0?-.04:-1.04)+.09*Math.sin(t*2+i))
        const s=i>0?1.18:.85
        g.scale(s,s*(1-q*.25))
        SPR.slime.graft(g,lw/s,t+i)
        g.restore()
      }
    },
    holo(g,p,t,lw,q){
      g.translate(-3,-1)
      SPR.holo.graft(g,lw,t,q)
    },
    eugl(g,p,t,lw,q){
      const x=-8+2*Math.sin(2*t),y=-14-2*q
      tube(g,x,y,-14,-2,4.4,p.chl)
      g.translate(x,y)
      g.beginPath()
      g.moveTo(-2,-6)
      g.bezierCurveTo(-3,-19,-19,-8,-14,-3+3*Math.sin(t*3))
      g.bezierCurveTo(-17,-9,-6,-15,1,-6)
      g.fillStyle=p.body
      g.fill()
      g.stroke()
      ellipse(g,0,0,7.3,8,p.body)
      ellipse(g,1,-1,4.1+q,4.1+q,p.spot)
      ellipse(g,0,-2,1.45,1.45,q>.4?'#fff':p.spotHi,false)
      ellipse(g,-3,4,1.7,1,p.chl,false)
    },
    tryp(g,p,t,lw,q){
      g.rotate(-.67+.12*Math.sin(2*t))
      tube(g,0,-9,4,-4,9,p.body)
      for(let i=0;i<3;i++)ellipse(g,-4,-1-i*3.4,2.1,2.4,p.mem)
      const tip=-24-5*q
      g.beginPath()
      g.moveTo(-5,-9)
      g.lineTo(0,tip)
      g.lineTo(5,-9)
      g.quadraticCurveTo(0,-7,-5,-9)
      g.fillStyle=p.drill
      g.fill()
      g.stroke()
      for(let i=0;i<4;i++){
        const d=(i+(t*1.3)%1)/4
        const y=-9+(tip+9)*d, w=5*(1-d)
        g.beginPath()
        g.moveTo(-w,y)
        g.lineTo(w*.8,y-w*.62)
        g.stroke()
      }
    },
    vamp(g,p,t,lw,q){
      const x=-15+Math.cos(t*2),y=-9+2*Math.sin(t*2)
      ellipse(g,-5,-2,6,6,p.dark)
      ellipse(g,-10,-6,6,6,p.light)
      ellipse(g,x,y,6.6,6.6,p.body)
      ellipse(g,x-2,y-2,2,1,p.hi,false,-.45)
      g.translate(x,y-4)
      g.rotate(Math.sin(2*t)*.2)
      tube(g,8,-9-5*q,-2,-13,4,p.tube)
      ellipse(g,8,-9-5*q,2.5,3.2,p.tube)
      ellipse(g,8,-9-5*q,1.25,1.7,ink,false)
      ellipse(g,10,-7-5*q,1.4,2.1,p.sip)
    },
    param(g,p,t,lw,q){
      g.translate(-5,-4)
      g.rotate(-.73)
      for(let i=-5;i<=5;i++){
        g.save()
        g.rotate(i*.28+.15*Math.sin(5*t+i*.72))
        const y=-18+Math.abs(i)*1.5-6*q
        g.beginPath()
        g.moveTo(-1,-3)
        g.quadraticCurveTo(-4,y*.67,1,y)
        g.quadraticCurveTo(0,y*.5,1,-3)
        g.fillStyle=i%2?p.rim:p.body
        g.fill()
        g.stroke()
        g.restore()
      }
      ellipse(g,0,0,9,5.5,p.body)
      ellipse(g,0,-1,4,2.3,p.light,false)
    }
  }

  function draw(g,u,t,lw){
    const sp=SPR[u.k]
    sp.draw(g,u,t,lw)
    if(!u.hybrid)return
    const [x,y]=sp.graftPoint(u._spr._o)
    const p=SPR[u.hybrid].pal(0)
    const q=Math.min(1,Math.max(0,1-(t-(u.graftAt??-5))/.55))
    g.save()
    g.translate(x*sp.K,y*sp.K)
    g.rotate((sp.graftAngle||0)+.056*Math.sin(2.6*t)+.18*q*Math.sin(24*q))
    g.lineWidth=lw
    g.lineJoin=g.lineCap='round'
    g.strokeStyle=ink
    organs[u.hybrid](g,p,t,lw,q)
    g.restore()
  }
  return {draw}
})()
