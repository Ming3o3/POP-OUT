const run=require('./check.cjs'),assert=require('node:assert/strict');
run({},async(p,snap)=>{
  p.setDefaultTimeout(9000);
  const btn=id=>p.locator('[data-act="'+id+'"]:visible').last().click();
  const key=key=>p.keyboard.press(key);
  const shot=async name=>{await p.waitForTimeout(770);await snap(name)};
  const points=()=>p.locator('#pts').innerText();
  await key('Escape');await btn('skins');await shot('outfits');
  assert.equal(await p.locator('.look:disabled').count(),2);await btn('wear4');await btn('back');await shot('chosen');
  await p.reload();await p.locator('#book').waitFor();await key('Escape');await btn('skins');
  assert.equal(await p.locator('[aria-pressed=true]').getAttribute('data-act'),'wear4');
  await btn('auto');await btn('back');console.log('costumes, unlocks, auto setting & reload OK');
  await key('f');await p.waitForTimeout(400);assert.equal(await p.locator('#full').getAttribute('aria-label'),'退出全屏');
  await key('f');await p.waitForTimeout(300);await key('m');assert.equal(await p.locator('#audio').getAttribute('aria-label'),'打开声音');
  await key('m');await key('ArrowUp');await key('Escape');await key('ArrowDown');await key('Space');
  await p.waitForTimeout(105);await key('Escape');
  const saved=await points();await p.waitForTimeout(1150);assert.equal(saved,await points());
  await btn('back');await p.locator('.sheet.result').waitFor();console.log('fullscreen, keyboard shot, resume OK');
  await btn('levels');await btn('level5');await p.waitForTimeout(650);
  async function play(a,power){
    await p.mouse.move(245,596);await p.mouse.down();
    await p.mouse.move(245-Math.cos(a*Math.PI/180)*power*1.72,596+Math.sin(a*Math.PI/180)*power*1.72,{steps:4});
    await p.mouse.up();
    await p.waitForFunction(()=>!document.querySelector('.air')&&(!document.querySelector('#overlay').hidden||document.querySelector('#page').style.cursor!=='default'));
    await p.waitForTimeout(330);
  }
  await play(28,80);console.log('shot 1',await points());
  await play(64,62);console.log('shot 2',await points());
  if(await p.locator('#overlay').isHidden()){
    await p.mouse.move(260,600);await p.mouse.down();await p.mouse.move(220,776);
    await snap('last');await p.mouse.up();await p.locator('.sheet.result').waitFor({timeout:11000});
  }
  console.log(await p.locator('.reflect h1').innerText(),await p.locator('.reflect .lit').count());
  await snap('threeShots');await btn('levels');await btn('back');await btn('reset');
  await p.mouse.move(270,595);await p.mouse.down();await p.mouse.move(100,672);
  await key('Escape');await p.mouse.up();assert.equal(await points(),'00000');
  console.log('multi shot and cancel OK');
}).catch(e=>{console.error(e);process.exitCode=1})
