const run=require('./check.cjs'),assert=require('node:assert/strict'),routes=require('./routes.json');
const fs=require('fs'), path=require('path');
const P=require('../src/physics.js');
async function shoot(p,a,pow,waitAim=null) {
 const len=pow>=100?197:pow*1.72, theta=a*Math.PI/180;
 const dx=len*Math.cos(theta), dy=len*Math.sin(theta);
 await p.mouse.move(245,596);await p.mouse.down();
 await p.mouse.move(245-dx,596+dy,{steps:6});
 if(waitAim)await waitAim();await p.mouse.up();
}
const mode=process.argv[2]||'all';
run({browserId:Number(process.argv[3]||0)},async(p,snap)=>{
 p.setDefaultTimeout(7000);
 const btn=a=>p.locator('button[data-act="'+a+'"]:visible').last().click();
 const wait=ms=>p.waitForTimeout(ms);
 const shot=async a=>{await wait(420);await snap(a)};
 const result=async()=>{await p.locator('.sheet.result').waitFor({timeout:14500});await wait(660)};
 if(['menus','all'].includes(mode)){
 await btn('pause');await shot('pause');await btn('music');await btn('audio');await btn('help');await shot('help');
 await btn('back');await p.locator('.sheet.pause').waitFor();await btn('levels');await shot('levels');
 await btn('level0');await wait(630);await btn('audio');
 console.log('menus ok');
 }
 if(['play','all'].includes(mode)){
 for(let i=0;i<6;i++){
   const {a,p:pw}=routes[i];
   await wait(850);await snap('stage'+(i+1));
   await shoot(p,a,pw,i===0?()=>snap('aim'):null);
   if(i===0){await wait(326);await snap('fly');await wait(500);await snap('pop')}
   await result();
   const message=await p.locator('.reflect h1').innerText(),score=await p.locator('.stats em').allInnerTexts();
   console.log('level',i+1,message,score);
   await snap('result'+(i+1));
   if(message!=='三星通关！') throw Error('wrong outcome');
   const shotData=P.trace(i,P.aim(a*Math.PI/180,pw/100),0).b;
   assert.equal(Number(score[0]),shotData.points+1000);
   assert.equal(score[1],shotData.combo+' HIT!');
   if(i===0){
     await btn('print');await shot('print');
     const job=p.waitForEvent('download');await btn('save');
     const dl=await job;const out='preview/海报样张.png';await dl.saveAs(out);
     const data=fs.readFileSync(out);assert.equal(data.readUInt32BE(16),2400);assert.equal(data.readUInt32BE(20),1350);
     console.log('poster',data.length);await btn('back');
   }
   if(i<5)await btn('next');
 }
 await btn('collection');await shot('collection');
 await p.reload();await wait(760);await btn('levels');await shot('completed');
 assert.equal(await p.locator('.progress b').innerText(),'18 / 18');
 await btn('back');await btn('pause');await btn('skins');
 assert.equal(await p.locator('.look:disabled').count(),0);await btn('wear7');await btn('back');
 await shot('crown');await btn('pause');await btn('skins');await btn('auto');await btn('back');await btn('levels');
 console.log('all levels completed & saved');
 }
 if(['lose','all'].includes(mode)){
   if(mode==='all')await btn('level0');
   for(let i=0;i<3;i++){
     await shoot(p,-64,26);
     if(i<2) await p.waitForFunction(()=>document.querySelector('#page').style.cursor!=='default' && !document.querySelector('.air'),null,{timeout:6200});
   }
   await result();await snap('lose');await btn('reset');await wait(350);
   assert.equal(await p.locator('#pts').innerText(),'00000');console.log('loss & retry ok');
 }
}).catch(e=>{console.error(e);process.exitCode=1});
