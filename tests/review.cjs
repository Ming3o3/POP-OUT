const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path');
(async ()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const files=process.argv.slice(3),page=await browser.newPage({viewport:{width:1440,height:Math.ceil(files.length/2)*405}});
 const base='preview/'+process.argv[2]+'.html';
 require('fs').writeFileSync(base,'<meta charset="utf-8"><style>*{margin:0}body{display:grid;grid-template-columns:1fr 1fr;}img{width:720px;height:405px;object-fit:contain}</style>'+files.map(k=>'<img src="'+k+'.png">').join(''));
 await page.goto(pathToFileURL(path.resolve(base)).href);
 await page.screenshot({path:'preview/'+process.argv[2]+'.png'});
 } finally{await browser.close()}
})();
