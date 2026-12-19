const P=require('../src/physics.js');
const demo=[];
for (let lvl=0;lvl<6;lvl++) {
  let stars=[0,0,0,0],hits=[0,0,0], best=[],all=0,maxMask=0;
  let wins=[];
  for(let a=5;a<=80;a+=1) for(let p=15;p<=100;p+=2.5) {
    let v=P.aim(a*Math.PI/180,p/100);
    let b=P.makeShot(lvl,v.vx,v.vy);
    while(!b.end) P.step(b);
    for (let j=0;j<3;j++) if ((b.mask>>j)&1) hits[j]++;
    all++;
    if (b.end==='win') { stars[P.count(b.mask)]++;wins.push({a,p,t:+b.t.toFixed(2),m:b.mask,c:b.combo}) }
    maxMask|=b.mask;
  }
  for (let w of wins) {
    if (w.m!==7) continue;
    let score=0;
    for(let da=-4;da<=4;da+=2) for(let dp=-4;dp<=4;dp+=2) {
      let v=P.aim((w.a+da)*Math.PI/180,Math.min(1,(w.p+dp)/100));
      let b=P.makeShot(lvl,v.vx,v.vy);
      while(!b.end) P.step(b);
      if (b.end==='win') score+=b.mask===7?1:.1;
    }
    best.push({...w,score});
  }
  best.sort((a,b)=>b.score-a.score || a.t-b.t);
  console.log(lvl+1,all,hits,stars,'perfect',best[0], 'fast win',wins.sort((a,b)=>a.t-b.t)[0]);
  demo.push(best[0] || wins[0]);
}
if(process.argv.includes('--save'))require('fs').writeFileSync('tests/routes.json',JSON.stringify(demo,null,2))
