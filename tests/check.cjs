const { chromium }=require('playwright-core');
const {pathToFileURL}=require('url');
const path=require('path'),fs=require('fs');
const browsers=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
async function run(options={},test) {
 const {width=1600,height=900,deviceScaleFactor=1,mobile=false,browserId=0}=options;
 const browser=await chromium.launch({executablePath:browsers[browserId],headless:true,args:['--no-first-run','--disable-background-networking','--disable-component-update']});
 try{
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 const page=await context.newPage(), errors=[];
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))});
 page.on('pageerror',e=>{errors.push(e.stack?.slice(0,500));console.log(e.message.slice(0,200))});
 page.on('request',r=>{if(r.url().startsWith('http'))errors.push('remote request: '+r.url().slice(0,200))});
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await page.waitForSelector('#book',{state:'visible',timeout:10000});
 await page.waitForTimeout(750);
 const snap=async(name)=>page.screenshot({path:'preview/'+name+'.png',timeout:10000});
 await test(page,snap);
 if(errors.length) throw Error(errors.join('\n'));
 }finally{await browser.close()}
}
module.exports=run;
if(require.main===module)run({width:+process.argv[3]||1600,height:+process.argv[4]||900},async(p,snap)=>snap(process.argv[2]||'start'));
