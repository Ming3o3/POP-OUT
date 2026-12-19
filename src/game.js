(() => {
  const $=s=>document.querySelector(s);
  const book=$('#book'), canvas=$('#page'), c=canvas.getContext('2d');
  const hud=$('#hud'), overlay=$('#overlay'), number=$('#number'), name=$('#name'), pts=$('#pts');
  const {W,H,DT,clamp,levels,launch,count}=Physics;
  const {K,F,B,P,Y}=Ink;
  const pad=(value,len=2)=>String(value).padStart(len,'0');
  const db='pop-out.bobo.v1';
  let game,view='',from='',rotated=false,sx=1,sy=1,prev=0,lag=0,toastTime=0,print=null;
  let targetScale=1, motionScale=1, pixelScale=0, frameSeconds=0, samples=0;
  let persistent=true;
  const stored=(()=>{
    try{return JSON.parse(localStorage.getItem(db))||{}}
    catch{persistent=false;return {}}
  })();
  const records=levels.map((_,i)=>{
    const last=stored.stages?.[i];
    return {score:Math.max(0,Number(last?.score)||0),stars:clamp(Number(last?.stars)||0,0,3)};
  });
  let audio=stored.audio!==false,music=stored.music!==false;
  const totalStars=()=>records.reduce((n,r)=>n+r.stars,0);
  const totalWins=()=>records.filter(r=>r.score>0).length;
  const wardrobe=['bobo','chef','dj','cosmo','boxer','super','skates','crown'];
  const dressNames=['经典','主厨','打碟手','宇航员','拳王','闪电队长','轮滑高手','金冠王'];
  const unlock=[0,0,0,0,0,0,9,18];
  let outfit=wardrobe.includes(stored.outfit)&&totalStars()>=unlock[wardrobe.indexOf(stored.outfit)]?stored.outfit:'auto';
  const costume=index=>outfit==='auto'?wardrobe[index]:outfit;
  function save(){
    try{localStorage.setItem(db,JSON.stringify({stages:records,audio,music,outfit}))}
    catch{persistent=false}
  }
  const fresh=index=>({index,phase:'ready',mask:0,shot:null,tries:3,score:0,bestCombo:0,
    holes:[],bumps:[],tail:[],roll:0,squish:0,gHit:0,hover:0,entered:0,t:0,
    vector:null,guide:null,freeze:0,pointer:null,usedHint:false,routes:[],endTime:0,
    newBest:false,overCat:false,skin:costume(index),newSkin:''});
  function resize() {
    const w=window.innerWidth,h=window.innerHeight;
    rotated=h>w;
    const vw=rotated?h:w,vh=rotated?w:h;
    const s=Math.min(vw/W,vh/H);
    sx=Math.min(vw/W,s*1.09);sy=Math.min(vh/H,s*1.09);
    book.style.transform='translate(-50%,-50%) '+(rotated?'rotate(90deg) ':'')+'scale('+sx+','+sy+')';
    targetScale=clamp(Math.max(sx,sy)*devicePixelRatio,.85,2);
    motionScale=targetScale;frameSeconds=samples=0;
    setScale(targetScale);
    Stage.prepare(game.index,Math.round(targetScale*W));
    if(game.pointer) cancelAim();
    render();
  }
  // Keep type and printed scenery at full density even under sustained GPU load.
  function setScale(scale) {
    if(pixelScale===scale)return;
    pixelScale=scale;
    canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='medium';
  }
  function frameBudget(dt){
    if(!dt||dt>.07||game.entered<.22)return;
    frameSeconds+=dt;
    if(++samples<35)return;
    const fps=samples/frameSeconds;
    if(fps<47)motionScale=Math.max(Math.min(targetScale,.90),motionScale*.82);
    if(fps>76)motionScale=Math.min(targetScale,motionScale*1.09);
    FX.quality(fps<47);
    frameSeconds=samples=0;
    if(game.phase==='flight')setScale(motionScale);
  }
  function hudSync() {
    number.textContent=pad(game.index+1);
    name.textContent=levels[game.index].title;
    pts.textContent=pad(game.score,5);
    for(let i=0;i<3;i++) $('#tries').children[i].style.opacity=game.tries>i?'1':'.24';
    $('#tries').setAttribute('aria-label',game.tries+' 次');
    book.classList.toggle('air',game.phase==='flight');
    if(!game.pointer)canvas.style.cursor=game.phase==='ready'?(game.overCat?'grab':'crosshair'):'default';
  }
  function initHUD(){
    for(let j=0;j<3;j++) {
      const face=Ink.surface(124,124);Ink.draw(face,'face',62,62,136,136,-.06,true);
      $('#tries').appendChild(face.canvas);
    }
    soundSync();hudSync();syncFull();
  }
  function notify(msg,duration=1600) {
    const toast=$('#toast');clearTimeout(toastTime);
    toast.textContent=msg;toast.classList.toggle('on',!!msg);
    if(msg)toastTime=setTimeout(()=>toast.classList.remove('on'),duration);
  }
  function reset(index=game.index,flip=false){
    closeAll();notify('');lag=0;print=null;game=fresh(index);
    setScale(targetScale);
    FX.reset(flip);Sound.level(index);Stage.prepare(index,Math.round(W*targetScale));hudSync();render();
  }
  function preview(vector) {
    game.vector=vector; game.usedHint=game.tries===1;
    game.guide=Physics.trace(game.index,vector,game.mask,game.usedHint?4.7:1.56);
    game.phase='aim';
  }
  function cancelAim(){
    if(game.phase!=='aim')return;
    game.phase='ready';game.pointer=null;game.vector=game.guide=null;
    game.usedHint=false;hudSync();
  }
  function fire() {
    if(game.phase!=='aim'||!game.vector||game.tries<1)return;
    const g=game,v=g.vector;
    notify('');g.pointer=null;g.tries--;g.phase='flight';g.freeze=0;
    g.shot=Physics.makeShot(g.index,v.vx,v.vy,g.mask);
    g.routes.push({path:[{...launch}],hits:[]});
    g.vector=null;g.guide=null;g.usedHint=false;
    g.tail=[{...launch}];lag=0;
    setScale(motionScale);
    FX.launch(launch.x,launch.y);Sound.effect('fire');hudSync();
  }
  function collide(e){
    const g=game,{kind,detail,x,y,earned,combo}=e;
    const L=levels[g.index], o=L.pads[detail];
    const route=g.routes.at(-1);
    route.hits.push(e);g.score+=earned;g.mask=g.shot.mask;
    g.bestCombo=Math.max(combo,g.bestCombo);
    if(kind==='tear'){
      g.holes.push({i:detail,y});
    }
    if(kind==='pad'){
      g.bumps[detail]=1;g.squish=1;g.freeze=.052;
      if(o.kind==='disc'||o.kind==='peel')g.roll=.42;
      if(o.kind==='gate'){g.tail=[];route.path.push({x,y,skip:true})}
    }
    if(kind==='wall'){g.squish=.82;g.freeze=.022}
    if(kind==='shield'){g.squish=1;g.gHit=1;g.freeze=.075}
    if(kind==='star' && count(g.mask)===L.need && L.need)g.gHit=.69;
    if(kind==='win'||kind==='miss'){
      g.phase=kind==='win'?'won':'missed';
      route.path.push({x,y});
      if(kind==='win'){
        g.freeze=.085;
        g.score+=g.tries*500;
        if(!g.holes.some(h=>h.i===1&&Math.abs(h.y-y)<115))g.holes.push({i:1,y:L.goal.y});
        const before=totalStars();g.justCleared=totalWins()===5&&!records[g.index].score;
        const record=records[g.index];
        g.newBest=g.score>record.score;
        record.score=Math.max(record.score,g.score);
        record.stars=Math.max(record.stars,count(g.mask));save();
        const newly=unlock.findIndex(n=>n>before && n<=totalStars());
        if(newly>=0)g.newSkin=dressNames[newly];
      }
      g.endTime=kind==='win'?1.36:.85;
    }
    Sound.effect(kind==='pad'?o.kind:kind,count(g.mask)-1);
    FX.contact(e,g);hudSync();
  }
  function simulate(dt) {
    const g=game;
    g.t+=dt;g.entered+=dt;
    g.hover+=((g.overCat?1:0)-g.hover)*Math.min(1,dt*12);
    FX.update(dt);
    if(g.freeze>0){g.freeze-=dt;return}
    g.roll=Math.max(0,g.roll-dt);
    g.squish=Math.max(0,g.squish-dt*5.6);
    g.gHit=Math.max(0,g.gHit-dt*4.6);
    for(let i=0;i<g.bumps.length;i++)g.bumps[i]=Math.max(0,(g.bumps[i]||0)-dt*4.5);
    if(g.phase==='flight'){
      lag+=dt*.83;
      const b=g.shot;
      while(lag>=DT&&!b.end){
        Physics.step(b,collide);lag-=DT;
        if(b.step%2===0){
          const p={x:b.x,y:b.y};
          g.tail.push(p);if(g.tail.length>21)g.tail.shift();
          if(b.step%4===0)g.routes.at(-1).path.push(p);
        }
        if(g.freeze>0){lag=0;break}
      }
    }else if(g.phase==='won'||g.phase==='missed'){
      g.endTime-=dt;
      if(g.endTime<=0){
        setScale(targetScale);
        if(g.phase==='won'||g.tries===0) {
          if(g.phase==='missed') Sound.effect('lose');
          g.phase='result';
          print=Poster.create(g);
          show('result');
        }else{
          const short=levels[g.index].need-count(g.mask);
          notify(g.tries===1?'最后一发，瞄准时显示完整轨迹':short>0?'还差 '+short+' 颗星，加油！':'再试一次，还有 '+g.tries+' 发！',1350);
          g.shot=null;g.tail=[];g.entered=0;g.phase='ready';hudSync();
        }
      }
    }
  }
  function render() {
    const g=game,t=g.t;
    c.clearRect(0,0,W,H);
    c.save();FX.camera(c);Stage.world(c,t,g);
    FX.under(c);FX.speed(c,g);
    if(g.phase==='aim')Stage.trajectory(c,t,g);
    Stage.player(c,t,g);
    if(g.shot)Stage.flying(c,t,g);
    FX.over(c,g);c.restore();FX.flip(c);
    Stage.finish(c);
  }
  function run(now){
    const dt=Math.min(.075,(now-(prev||now))/1000);prev=now;
    if(!document.hidden && !view){
      frameBudget(dt);simulate(dt);Sound.tick();render();
    }
    requestAnimationFrame(run);
  }
  function worldPoint(e){
    const dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2;
    return {x:W/2+(rotated?dy:dx)/sx,y:H/2+(rotated?-dx:dy)/sy};
  }
  function drag(e){
    const p=worldPoint(e),g=game;
    if(!g.pointer){
      if(g.phase==='ready') {
        g.overCat=Math.hypot(p.x-launch.x,p.y-launch.y)<182;
        canvas.style.cursor=g.overCat?'grab':'crosshair';
      }
      return;
    }
    const a=g.pointer;
    if(a.id!==e.pointerId || view)return;
    const dx=a.x-p.x,dy=p.y-a.y,len=Math.hypot(dx,dy);
    a.distance=len;
    // A forward swipe is also accepted. A short vertical pull always aims high.
    const forward=dx<-10;
    const angle=clamp(Math.atan2(forward?-dy:dy,Math.abs(dx)),-1.34,1.525);
    preview(Physics.aim(angle,Math.min(1,len/172)));
  }
  function startDrag(e){
    const g=game;
    if(e.button!==0 || view || g.pointer || !['ready','aim'].includes(g.phase))return;
    e.preventDefault();canvas.focus({preventScroll:true});Sound.unlock();Sound.effect('pull');
    notify('');g.usedHint=false;
    g.pointer={...worldPoint(e),id:e.pointerId,distance:0};
    canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
    preview(Physics.aim(.53,0));
  }
  function stopDrag(e){
    if(game.pointer?.id!==e.pointerId)return;
    drag(e);
    if(game.pointer.distance<15){cancelAim();notify('按住向左下拖动，瞄准后松手',1300)}
    else fire();
  }
  function suspend(){
    if(game.pointer)cancelAim();
    if(!view&&game.phase==='flight')show('pause');
  }
  function useKeys(e){
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const code=e.code;
    if(e.repeat&&!code.startsWith('Arrow'))return;
    if(code==='Escape'||code==='KeyP'){
      e.preventDefault();
      if(view)back();
      else if(game.phase==='aim')cancelAim();
      else show('pause');
      return;
    }
    if(code==='KeyM'){action('audio');return}
    if(code==='KeyF'){action('full');return}
    if(e.key==='Tab' && view) {
      const list=[...overlay.querySelectorAll('button:not([disabled])')];
      if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1)?.focus()}
      else if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0]?.focus()}
      return;
    }
    if(code==='KeyR' && (!view||['pause','result'].includes(view))){action('reset');return}
    if(view||game.pointer||e.target.closest('button')&&['Space','Enter'].includes(code))return;
    if(!['ready','aim'].includes(game.phase))return;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(code))return;
    e.preventDefault();Sound.unlock();
    if(game.phase==='ready'){
      canvas.focus({preventScroll:true});
      preview(Physics.aim(.52,.79));
      if(code==='Space'||code==='Enter'){notify('方向键调整，空格发射',1250);return}
    }
    const v=game.vector,da=e.shiftKey?.003:Math.PI/180,dp=e.shiftKey?.004:.02;
    let a=v.angle,p=v.power;
    if(code==='ArrowUp')a+=da;
    if(code==='ArrowDown')a-=da;
    if(code==='ArrowLeft')p-=dp;
    if(code==='ArrowRight')p+=dp;
    if(code==='Space'||code==='Enter'){fire();return}
    preview(Physics.aim(clamp(a,-1.34,1.525),clamp(p,.08,1)));
  }
  function attach(){
    canvas.addEventListener('pointerdown',startDrag);
    canvas.addEventListener('pointermove',drag);
    canvas.addEventListener('pointerup',stopDrag);
    canvas.addEventListener('pointerleave',()=>{game.overCat=false});
    for(const key of ['pointercancel','lostpointercapture'])
      canvas.addEventListener(key,e=>{if(game.pointer?.id===e.pointerId)cancelAim()});
    book.addEventListener('contextmenu',e=>{e.preventDefault();cancelAim()});
    document.addEventListener('keydown',useKeys);
    window.addEventListener('resize',resize);
    window.addEventListener('blur',suspend);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
    document.addEventListener('fullscreenchange',syncFull);
    book.addEventListener('click',e=>{
      const b=e.target.closest('button[data-act]');
      if(b){e.preventDefault();action(b.dataset.act,b)}
      else if(e.target===overlay)back();
    });
  }
  const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const btn=(act,title,i,cls='')=>'<button data-act="'+act+'" class="action '+cls+'">'+(i?icon(i):'')+title+'</button>';
  const stars=n=>'<span class="rating" aria-label="'+n+' 颗星">'+[0,1,2].map(i=>'<span class="'+(n>i?'lit':'')+'">'+icon('star')+'</span>').join('')+'</span>';
  const xButton='<button class="round close" data-act="back" title="返回" aria-label="返回">'+icon('close')+'</button>';
  const heading=(title,en)=>'<header><h1>'+title+'</h1><em>'+en+'</em></header>';
  function soundSync(){
    Sound.configure(audio,music);
    $('#audio').innerHTML=icon(audio?'sound':'muted');
    $('#audio').setAttribute('aria-label',audio?'关闭声音':'打开声音');
    const toggle=$('#tune');
    if(toggle) toggle.textContent=music?'音乐开':'音乐关';
    const fx=$('#sfx');if(fx)fx.textContent=audio?'声音开':'声音关';
  }
  function syncFull(){
    $('#full').hidden=!document.fullscreenEnabled;
    $('#full').innerHTML=icon(document.fullscreenElement?'exit':'full');
    $('#full').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'进入全屏');
  }
  function closeAll(){
    view='';from='';overlay.hidden=true;overlay.replaceChildren();
    Sound.pause(false);prev=0;hud.inert=false;canvas.inert=false;canvas.focus({preventScroll:true});
  }
  function back(){
    if(view==='print'||view==='collection'){show('result');return}
    if(view==='result')return;
    if(from){const a=from;from='';show(a);return}
    closeAll();
  }
  function frame(kind,body,closable=true){
    view=kind;
    overlay.innerHTML='<section class="sheet '+kind+'">'+body+(closable?xButton:'')+'</section>';
    overlay.hidden=false;Sound.pause(true);canvas.inert=true;hud.inert=true;
    const first=overlay.querySelector('.primary')||overlay.querySelector('button');
    first?.focus({preventScroll:true});
  }
  function mini(key,w=340,h=w,a=0){
    const cx=Ink.surface(w,h,1.25);
    Ink.draw(cx,key,w/2,h/2,w*.94,h*.94,a,true);
    return cx.canvas;
  }
  function show(kind){
    if(game.pointer)cancelAim();
    notify('');
    const g=game,L=levels[g.index];
    if(kind==='pause'){
      frame(kind,heading('暂停一下','TIME OUT!')+
        '<div class="pause-body"><button id="buddy" data-act="skins" aria-label="更换造型"><span>换装</span></button><div><div class="setting">'+
        '<button id="sfx" data-act="audio"></button><button id="tune" data-act="music"></button></div>'+
        btn('back','继续游戏','play','primary')+
        btn('reset','重新开始','retry')+
        '<div class="duo">'+btn('levels','选关','grid')+btn('help','玩法','help')+'</div></div></div>');
      $('#buddy').append(mini(g.skin,370,370,-.12));soundSync();
    }else if(kind==='skins'){
      const cards=wardrobe.map((id,i)=>{
        const locked=totalStars()<unlock[i],active=id===outfit;
        return '<button class="look" data-act="wear'+i+'" aria-pressed="'+active+'" '+(locked?'disabled':'')+'><span></span>'+
          (locked?unlock[i]+' 星解锁':dressNames[i])+(active?' ✓':'')+'</button>';
      }).join('');
      frame(kind,heading('换个造型','DRESS UP!')+'<div class="progress">'+icon('star')+'<b>'+totalStars()+' / 18</b></div><div class="looks">'+cards+
        '</div><footer><p>选「跟随关卡」自动换上主题装扮</p>'+btn('auto',outfit==='auto'?'已跟随关卡':'跟随关卡','retry','primary')+'</footer>');
      wardrobe.forEach((id,i)=>$('[data-act=wear'+i+'] span').append(mini(id,197)));
    }else if(kind==='levels'){
      const cards=levels.map((l,i)=>'<button class="tile t'+i+(g.index===i?' current':'')+'" data-act="level'+i+'" style="--bg:'+Pages.colors[i][2]+';--spot:'+Pages.colors[i][3]+'">'+
        '<b>'+pad(i+1)+'</b><div class="art"></div><div class="tile-info"><span>'+l.title+'</span>'+stars(records[i].stars)+'</div>'+
        '<div class="tile-score">'+(records[i].score?'最高分 <em>'+pad(records[i].score,5)+'</em>':'未通关')+'</div></button>').join('');
      frame(kind,heading('选择关卡','COMIC BOOK')+'<div class="progress">'+icon('star')+'<b>'+totalStars()+' / 18</b></div><div class="grid">'+cards+'</div>');
      levels.forEach((l,i)=>{
        const k=i===0?'lips':l.goal.kind;
        $('.t'+i+' .art').append(mini(k,240,240,-.14));
      });
    }else if(kind==='help'){
      const list=[['face','向后拉','按住黑猫向左下拖动。<br>拉得越远，飞得越快。'],
        ['disc','看虚线','松手发射。碰到黑胶会反弹，汽水罐能加速。'],
        ['winner','撞目标','每关三发，星星跨发保留。星星够了再撞目标。']];
      frame(kind,heading('怎么玩？','HOW TO PLAY')+'<div class="lessons">'+list.map(([id,t,n],i)=>
        '<div><div id="lesson'+i+'"></div><h2><b>0'+(i+1)+'</b> '+t+'</h2><p>'+n+'</p></div>').join('')+
        '</div><div class="tip">'+L.hint+'</div>'+
        '<footer><p>上下调角度，左右调力度，空格发射<br>按住 Shift 微调，Esc 取消瞄准或暂停</p>'+btn('back','知道了','play','primary')+'</footer>');
      list.forEach(([id],i)=>$('#lesson'+i).append(mini(id,148,148,-.12)));
    }else if(kind==='result'){
      const ok=g.shot.end==='win', last=g.index===levels.length-1,all=totalWins()===levels.length,completed=g.justCleared||last&&all;
      const msg=!ok?'再来一发！':count(g.mask)===3?'三星通关！':'成功出格！';
      const sub=ok?(g.newBest?'刷新纪录！':'挑战成功'):'弹射用尽';
      const poster='<div class="poster-box"><button class="thumb" data-act="print" aria-label="查看海报"></button><span>点击查看本局海报</span></div>';
      const info='<div class="reflect"><div class="result-title"><b>'+sub+'</b><span>第 '+pad(g.index+1)+' 关 · '+L.title+'</span></div><h1>'+msg+'</h1>'+
        stars(count(g.mask))+'<div class="stats"><div><span>得分</span><em>'+pad(g.score,5)+'</em></div><div><span>最高连击</span><em>'+g.bestCombo+' HIT!</em></div></div>'+
        '<p>'+(g.newSkin?'新造型「'+g.newSkin+'」已解锁，暂停时可换装':ok?'通关 '+totalWins()+' / 6　·　 星星 '+totalStars()+' / 18':L.hint)+'</p></div>';
      frame(kind,'<div class="result-main">'+poster+info+'</div><footer>'+
        btn('levels','选关','grid')+btn('save','保存海报','save')+(ok?btn('reset','再玩一次','retry'):'')+
        (ok?btn(completed?'collection':'next',completed?'通关纪念':last?'继续闯关':'下一关','next','primary'):btn('reset','再试一次','retry','primary'))+'</footer>',false);
      $('.thumb').append(print);
      if(!persistent)notify('本次进度仅保留在当前页面');
    }else if(kind==='print'){
      frame(kind,'<div id="print"></div><footer>'+btn('save','保存海报','save','primary')+btn('back','返回结算','close')+'</footer>',false);
      $('#print').append(print);
    }else if(kind==='collection'){
      const sum=records.reduce((s,r)=>s+r.score,0);
      frame(kind,'<div class="finish"><div id="hero"></div><div>'+heading('六关全破！','THE END')+
        '<p>最佳总分 <b>'+sum+'</b></p><p>收集星星 <b>'+totalStars()+' / 18</b></p>'+
        btn('levels','回到漫画册','book','primary')+btn('first','从头再玩','retry')+'</div></div>',false);
      $('#hero').append(mini('winner',420));
    }
  }
  function action(act,button){
    if(act==='audio'){audio=!audio;soundSync();save()}
    Sound.unlock();Sound.effect('click');
    if(act==='music'){music=!music;if(music)audio=true;soundSync();save()}
    if(act==='full'){
      const task=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
      task?.catch(()=>notify('浏览器暂不支持全屏'));
    }
    if(act==='reset')reset();
    if(act==='first')reset(0,true);
    if(act==='next')reset(game.index<5?game.index+1:Math.max(0,records.findIndex(r=>!r.score)),true);
    if(act==='pause'||act==='print'||act==='collection')show(act);
    if(act==='levels'||act==='help'||act==='skins'){from=view;show(act)}
    if(act==='auto'||/^wear[0-7]$/.test(act)){
      outfit=act==='auto'?'auto':wardrobe[Number(act.slice(-1))];
      game.skin=costume(game.index);save();render();back();
    }
    if(act==='back')back();
    if(/^level[0-5]$/.test(act))reset(Number(act.slice(-1)),true);
    if(act==='save' && print) {
      try{Poster.save(print,game);notify('海报已生成，查看浏览器下载',1700)}
      catch{notify('未能下载，请打开大图后保存')}
    }
    if(!view && button)canvas.focus({preventScroll:true});
  }
  async function main(){
    game=fresh(0);
    await Promise.all([Ink.load(ASSETS),document.fonts.load('60px Bangers'),document.fonts.load('900 40px PopCN','出格泡泡危机向后拉松手剩余弹射撞破还差颗星吃掉汉堡舞球飞碟沙袋炸弹')]);
    initHUD();resize();attach();
    await document.fonts.ready;
    book.style.visibility='visible';$('#loader').remove();requestAnimationFrame(run);
  }
  main().catch(e=>{console.error(e);$('#loader').textContent='游戏载入失败，请刷新页面重试'});
})();
