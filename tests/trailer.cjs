/* Render a deterministic browser playthrough. UI, effects and sound are from the
   release page. The offline audio clock keeps the synthesizer in step with video. */
const run=require('./check.cjs');
const {spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events');
const path=require('path'), fs=require('fs');
const ffmpeg=path.resolve(__dirname,'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe');
const quick=process.argv.includes('--proof'),fps=quick?30:60;
const silent='tests/silent.mp4',pcm='tests/offline.pcm';
const output=quick?'tests/proof.mp4':'preview/POP-OUT.mp4';
const routes=require('./routes.json');
run({width:quick?960:1600,height:quick?540:900},async(p,snap)=>{
 const faults=[];
 p.on('pageerror',e=>faults.push(e.message));
 await p.addInitScript(()=>{
   const raf=window.requestAnimationFrame;
   window.playTime=0;
   window.requestAnimationFrame=callback=>{
     if(callback.name==='run'){window.doFrame=callback;return 8831}
     return raf.call(window,callback);
   };
   const old=new WeakMap();
   window.clearAnimations=()=>{
     document.getAnimations().forEach(a=>{
       if(!old.has(a)){old.set(a,playTime);a.pause()}
       a.currentTime=(playTime-old.get(a))*1000;
     });
   };
   window.AudioContext=class extends OfflineAudioContext{
     constructor(){
       super(1,Math.floor(48000*56),48000);
       window.offline=this;
     }
     get currentTime(){return window.playTime}
     get state(){return 'running'}
   };
   window.getWav=async(duration)=>{
     const buffer=await offline.startRendering();
     const data=buffer.getChannelData(0);
     const int=new Int16Array(Math.floor(48000*duration));
     let peak=0;
     for(let i=0;i<int.length;i++)peak=Math.max(peak,Math.abs(data[i]));
     if(peak<.01)throw new Error('Silent audio mix');
     const gain=.88*32767/peak;
     for(let i=0;i<int.length;i++)int[i]=data[i]*gain;
     const bytes=new Uint8Array(int.buffer);let raw='';
     for(let k=0;k<bytes.length;k+=16384)raw+=String.fromCharCode(...bytes.slice(k,k+16384));
     return btoa(raw);
   };
 });
 await p.reload();
 await p.waitForFunction(()=>!!window.doFrame);
 await p.evaluate(()=>document.fonts.ready);
 const enc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec',quick?'mjpeg':'png','-framerate',''+fps,'-i','pipe:0','-vf','scale=out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf',quick?'20':'15','-threads','4','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',silent],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const done=once(enc,'close');
 let frame=0;
 const act=async id=>p.evaluate(a=>{
   const btn=[...document.querySelectorAll('button[data-act="'+a+'"]')].find(b=>b.offsetWidth);
   if(!btn)throw Error('Missing button '+a);
   btn.click();
 },id);
 async function capture(name){
   if(faults.length)throw Error(faults.join(';'));
   const info=await p.evaluate(({frame,fps})=>{
     for(let i=0;i<60/fps;i++){
       window.playTime=frame/fps+i/60;
       doFrame(1000*playTime+1000);
     }
     clearAnimations();
     return !document.querySelector('#overlay').hidden;
   },{frame,fps});
   const im=await p.screenshot(quick?{type:'jpeg',quality:91}:{type:'png'});
   if(name)fs.writeFileSync('preview/'+name+'.'+(quick?'jpg':'png'),im);
   if(!enc.stdin.write(im))await once(enc.stdin,'drain');
   frame++;
   if(frame%(fps*2)===0)console.log('captured',frame/fps+'s');
   return info;
 }
 async function hold(sec){for(let i=0;i<Math.round(sec*fps);i++)await capture()}
 async function play(i){
   const a=routes[i].a*Math.PI/180,l=routes[i].p*1.72;
   const target=Math.round(fps*.53);
   await p.mouse.move(245*(quick?.6:1),596*(quick?.6:1));await p.mouse.down();
   for(let k=1;k<=target;k++){
     const t=k/target,e=1-(1-t)**2.3;
     const angle=a+.19*(1-t);
     const x=245-l*e*Math.cos(angle), y=596+l*e*Math.sin(angle);
     await p.mouse.move(x*(quick?.6:1),y*(quick?.6:1));
     await capture();
   }
   await hold(.32);await p.mouse.up();
   let complete=false;
   for(let j=0;j<9*fps;j++){
     const name=i===0&&j===Math.round(fps*.43)?'midshot':i===0&&j===Math.round(fps*1.34)?'hero-win':null;
     if(await capture(name)){complete=true;break}
   }
   if(!complete)throw Error('Shot did not win, stage '+i);
   console.log('stage',i+1,await p.locator('.stats').innerText());
   await hold(1.05);
 }
 try {
   await hold(1.23);
   await play(0);
   await act('print');await hold(1.57);await act('back');await hold(.38);
   if(!quick){
     await act('levels');await hold(1.05);await act('level3');
     await hold(1.14);await play(3);
     await act('next');await hold(1.16);await play(4);
   }
 }finally{
   enc.stdin.end();const [code]=await done;if(code)throw Error('encoder failed '+code);
 }
 const duration=frame/fps,audio=await p.evaluate(sec=>getWav(sec),duration);
 fs.writeFileSync(pcm,Buffer.from(audio,'base64'));
 const res=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',silent,'-f','s16le','-ac','1','-ar','48000','-i',pcm,'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','-metadata','title=POP OUT!','-shortest',output],{windowsHide:true,stdio:'inherit'});
 if(res.status!==0)throw Error('mux failed');
 console.log('exported',output,duration,fs.statSync(output).size);
}).catch(e=>{console.error(e);process.exitCode=1});
