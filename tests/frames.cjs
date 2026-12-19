const run=require('./check.cjs');
const {performance}=require('node:perf_hooks');
const size={width:+process.argv[2]||1600,height:+process.argv[3]||900,deviceScaleFactor:+process.argv[4]||1};
run(size,async(p,snap)=>{
  const sample=ms=>p.evaluate(ms=>new Promise(resolve=>{
    const stamps=[];let start;
    function frame(t){
      if(!start) start=t;
      stamps.push(t);
      if(t-start<ms)return requestAnimationFrame(frame);
      const intervals=stamps.slice(1).map((x,i)=>x-stamps[i]).sort((a,b)=>a-b);
      resolve({fps:+(intervals.length*1000/(t-start)).toFixed(1),p50:Math.round(intervals[Math.floor(intervals.length/2)]),p95:Math.round(intervals[Math.floor(intervals.length*.95)]),frames:intervals.length});
    }
    requestAnimationFrame(frame);
  }),ms);
  console.log('Viewport',size);
  await p.locator('#chapter').click();console.log('paused',await sample(1100));
  await p.locator('.t5').click();await p.waitForTimeout(500);
  console.log('idle',await sample(1600));
  const r=await p.locator('#page').boundingBox();
  const move=(x,y)=>p.mouse.move(r.x+x*r.width/1600,r.y+y*r.height/900);
  await move(245,596);await p.mouse.down();await move(204,789);
  console.log('aim',await sample(1400));await p.mouse.up();
  console.log('flight',await sample(4100));
  console.log('end',await p.locator('#pts').innerText());
});
