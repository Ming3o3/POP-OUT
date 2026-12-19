/* Build one self-contained page. Runtime uses zero network requests. */
const fs=require('fs'),path=require('path');
process.chdir(path.join(__dirname,'..'));
const read=f=>fs.readFileSync(f,'utf8'),url=(m,f)=>'data:'+m+';base64,'+fs.readFileSync(f).toString('base64');
const html = read('src/template.html'), css=read('src/game.css');
const scripts=['physics','ink','pages','stage','effects','sound','poster','game']
  .map(name=>read('src/'+name+'.js')).join('\n\n');
new Function(scripts);
const assets={};
for(const name of ['bobo','poses','title','toys','bosses','extras','skyline','wardrobe','bonus'])
  assets[name]=url('image/png','art/'+name+'.png');
const latin='@font-face{font-family:Bangers;font-weight:400;src:url('+url('font/woff2','fonts/Bangers.woff2')+') format("woff2");}\n';
function chineseFonts(){
const bundle='tools/node_modules/@fontsource/noto-sans-sc', cache='fonts/PopCN.css';
if(!fs.existsSync(bundle+'/900.css'))return read(cache);
let fonts='';
const codes=[...new Set([...html+scripts].map(s=>s.codePointAt(0)).filter(n=>n>=0x3000&&n<=0xffff))];
const type=read(bundle+'/900.css');
for (const [,file,ranges] of type.matchAll(/src: url\(\.\/(files\/[\w.-]+\.woff2)\)[^\n]+\n\s+unicode-range: ([^\n;]+)/g)){
  const all=ranges.replaceAll('U+','').split(',').map(part=>part.split('-').map(a=>parseInt(a,16)));
  const used=codes.filter(cp=>all.some(([a,b=a])=>cp>=a&&cp<=b));
  if (!used.length)continue;
  fonts+='@font-face{font-family:PopCN;font-weight:900;src:url('+url('font/woff2',bundle+'/'+file)+') format("woff2");unicode-range:'+used.map(n=>'U+'+n.toString(16)).join(',')+';}\n';
}
if(!fonts)throw Error('No CJK font blocks selected');
fs.writeFileSync(cache,fonts);
return fonts;
}
const fonts=latin+chineseFonts();
const licenses=[
  read('LICENSE').trimEnd(),
  ...['Bangers','NotoSansSC'].map(font=>font+'\n'+read('fonts/'+font+'-OFL.txt'))
].join('\n\n');
const data='const ASSETS = '+JSON.stringify(assets)+';\n';
const out=html.replace('/* STYLE */',()=>fonts+css).replace('/* DATA */',()=>data)
  .replace('/* SOURCE */',()=>scripts).replace('<!-- LICENSES -->',()=>'<!--\n'+licenses+'\n-->');
fs.writeFileSync('index.html',out);
console.log('index.html',Math.round(Buffer.byteLength(out)/1024)+' KB. Fonts',Math.round(fonts.length/1024)+' KB.');
