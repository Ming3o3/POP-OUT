const run=require('./check.cjs'),assert=require('node:assert/strict');
run({width:844,height:390,mobile:true,deviceScaleFactor:1},async(p,snap)=>{
 p.setDefaultTimeout(9000);
 const session=await p.context().newCDPSession(p);
 async function input(x,y,end=false,move=false){
   await session.send('Input.dispatchTouchEvent',{type:end?'touchEnd':move?'touchMove':'touchStart',
     touchPoints:end?[]:[{x,y,id:1,radiusX:5,radiusY:5}]});
 }
 async function play(prefix){
   const r=await p.locator('#page').boundingBox();
   function xy(x,y){
     if(r.width<r.height)return [r.x+r.width*(1-y/900),r.y+r.height*x/1600];
     return [r.x+r.width*x/1600,r.y+r.height*y/900];
   }
   console.log(prefix,r);
   await snap(prefix);
   await input(...xy(245,596));
   await input(...xy(57,671),false,true);
   await snap(prefix+'-aim');
   await input(0,0,true);
   await p.waitForSelector('.sheet.result');await p.waitForTimeout(700);await snap(prefix+'-result');
   assert.equal(await p.locator('.reflect h1').innerText(),'三星通关！');
   const retry=p.locator('.result [data-act=reset]');await retry.tap();
   console.log(prefix,'tap drag release & retry ok');
 }
 await play('touch');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(680);
 await play('portrait');
 await p.setViewportSize({width:667,height:375});await p.waitForTimeout(550);
 await p.locator('#chapter').tap();await p.waitForTimeout(690);await snap('phone-book');
 await p.locator('.t5').tap();await p.waitForTimeout(800);
 await p.locator('#help').tap();await p.waitForTimeout(530);await snap('phone-help');
}).catch(e=>{console.log(e);process.exitCode=1});
