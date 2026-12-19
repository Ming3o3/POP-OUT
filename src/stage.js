const Stage = (() => {
  const {K,F,Y,R,B,P,TAU,draw,surface,shape,poly,line,circle,oval,rounded,txt,label,rng,
    glint,star,burst,bolt,dots,rays,darts,cloud,splat}=Ink;
  const {W,H,clamp,levels,launch,count}=Physics;
  const names=['泡泡','汉堡','舞球','飞碟','沙袋','炸弹'];
  const verbs=['撞破','吃掉','撞碎','击落','击倒','引爆'];
  const texture=Pages.grain();
  let backdrop,curIndex=-1,resolution=0;
  function prepare(index,width) {
    const s=clamp(width/W,.75,2);
    if(curIndex===index && resolution===s)return;
    resolution=s;curIndex=index;backdrop=Pages.print(index,s);
    const paper=backdrop.getContext('2d');
    paper.fillStyle=paper.createPattern(texture,'repeat');
    paper.fillRect(0,0,W,H);
    backdrop.id='print-layer';
    if(document.getElementById('print-layer'))document.getElementById('print-layer').replaceWith(backdrop);
    else document.getElementById('book').prepend(backdrop);
  }
  function dotBubble(){
    const c=surface(310,310,2);
    c.save();c.translate(155,155);
    const g=c.createRadialGradient(-47,-66,5,-10,-14,158);
    g.addColorStop(0,'#ffbee8');g.addColorStop(.57,'#ff7dc5');
    g.addColorStop(.84,'#ff48a0');g.addColorStop(1,'#df196b');
    circle(c,0,0,138,g);c.save();c.clip();
    dots(c,-141,-141,290,295,7,'#bc065882',(x,y)=>clamp((Math.hypot(x+35,y+55)-114)*.057,0,3.3));
    c.beginPath();c.arc(0,0,130,.02,1.92);shape(c,null,'#ff9ecd',6);
    c.beginPath();c.arc(-1,-1,131,2.71,5.71);shape(c,null,'#ffb0dc',6);
    oval(c,-62,-77,49,20,'#fffafa',null,1,-.69);
    oval(c,-107,-25,8,15,'#fff',null,1,.33);
    oval(c,66,84,29,7,'#fff5f8',null,1,-.73);
    oval(c,97,56,6,6,'#fff5f8');c.restore();
    circle(c,0,0,138,null,K,7);c.restore();return c.canvas;
  }
  const gum=dotBubble();
  function logo(c,t,small=false) {
    c.save();
    const scale=small?.86:1;
    c.translate(272,204+Math.sin(1.77*t)*4);c.rotate(Math.sin(t*1.77)*.012);
    c.scale(scale,scale);
    draw(c,'title',-5,-11,486,324);
    c.save();c.translate(133,102);c.rotate(-.18);
    burst(c,3,4,91,56,K,K,5,13,72,.66);
    burst(c,0,0,90,54,F,K,4,13,72,.66);
    c.transform(1,0,-.13,1,0,0);
    txt(c,'出格!',0,-1,38,K,K,1,true);c.restore();c.restore();
  }
  function arrow(c,x,y,rot,scale=1,fill=K) {
    const curve = new Path2D('M-18 112Q51 82 22 21L41 23L-4 -6L-9 44L6 31Q32 82 -18 112Z');
    c.save();c.translate(x,y);c.rotate(rot);c.scale(scale,scale);
    c.strokeStyle=F;c.lineWidth=11;c.stroke(curve);
    c.fillStyle=fill;c.fill(curve);c.restore();
  }
  function intro(c,t,game) {
    const {index,tries,mask}=game;
    const L=levels[index],g=L.goal;
    c.save();
    c.translate(225,800+Math.sin(t*3.3)*5);c.rotate(-.065);
    const pts=[-179,-35,-64,-35,-54,-70,-23,-35,183,-35,164,37,-190,37];
    c.save();c.translate(5,8);poly(c,pts,K,K,7);c.restore();
    poly(c,pts,F,K,6);
    c.transform(1,0,-.11,1,0,0);
    const dx=7*Math.sin(t*4);
    for(let i=0;i<2;i++){
      const x=-147+dx+21*i;
      poly(c,[x+20,-19,x,-1,x+20,19,x+37,19,x+17,-1,x+37,-19],i===1?'#ff771b':R,K,3);
    }
    txt(c,'向后拉，松手！',44,0,34,K,K,1.1,true);
    c.restore();
    const need=L.need-count(mask);
    const yy=g.y+g.r;
    if(index===0){
      arrow(c,1324,yy-13,.14,.95);
      label(c,'撞破泡泡！',1367,yy+127+Math.sin(3*t)*4,46,F,-.115,true,10);
    } else {
      const y=yy+(index===4?86:66);
      c.save();c.translate(g.x,y+3*Math.sin(3.5*t));c.rotate(-.091);
      const w=need>0?139:123;
      const tag=[-w+12,-33,-9,-33,18,-56,25,-33,w,-33,w-10,34,-w,34];
      c.save();c.translate(4,6);poly(c,tag,K,K,6);c.restore();
      poly(c,tag,need>0?F:Y,K,5);
      if(need>0){
        txt(c,'还差 '+need+'  颗',-18,-2,31,K,K,.6,true);star(c,78,-1,22,.1);
      }else txt(c,verbs[index]+names[index]+'！',3,-2,33,K,K,.8,true);
      c.restore();
    }
  }
  function stars(c,t,game) {
    const L=levels[game.index];
    for(let i=0;i<3;i++) {
      const s=L.stars[i],r=t*2.5+i*1.6;
      if (game.mask&1<<i)continue;
      const x=s.x, y=s.y+5*Math.sin(r);
      star(c,x,y,s.r*1.11,.13*Math.sin(r*.75)-.05);
      glint(c,x-28,y-28,9+3*Math.sin(r*2),F,K,2,.24);
      if(Math.cos(r)>0)glint(c,x+31,y+9,9*Math.cos(r),F,null);
    }
  }
  function actionLines(c,x,y,r,t,dir) {
    c.save();c.translate(x,y);c.rotate(t*dir*.44);
    for (let i=0;i<2;i++) {
      c.rotate(Math.PI);
      c.beginPath();c.arc(0,0,r+.04*r,.14,1.48);shape(c,null,K,5);
      c.beginPath();c.arc(0,0,r+.14*r,-.06,.94);shape(c,null,F,6);
      c.beginPath();c.arc(0,0,r+.14*r,1.04,1.28);shape(c,null,F,4);
    }
    c.restore();
  }
  function noise(c,x,y,a,t,n) {
    c.save();c.translate(x,y);c.rotate(a);
    for(let j=0;j<n;j++){
      const d=(t*.7+j/n)%1;
      circle(c,(18+5*j)*Math.sin(7*j+d),-10-d*76,3+(1-d)*7,F,K,2);
    }
    c.restore();
  }
  function pad(c,o,t,i,game) {
    let {kind,x,y,r}=o;
    const boost=game.bumps[i]||0;
    const shot=game.shot;
    if(shot&&shot.padTimers[i]>7)return;
    const bob=Math.sin(t*2.6+i*2);
    c.save(); c.translate(x,y+3*bob);
    if(boost>0)c.scale(1+.14*boost,1-.12*boost);
    const s=r*2;
    switch(kind) {
      case 'disc': {
        actionLines(c,0,0,r,t,-1);
        draw(c,kind,0,0,2.18*r,2.18*r,t*.87,true);
        glint(c,-.85*r,-.56*r,14+3*bob);
        if(game.index===0){
          c.save();c.translate(1.44*r,-.55*r+7*bob);c.rotate(.19);
          oval(c,-4,5,12,8,K,null,0,-.3);line(c,[6,5,6,-27,31,-36,31,-9],K,6);
          oval(c,22,-6,12,8,K,null,0,-.3);line(c,[8,-20,29,-28],K,5);
          c.restore();
        }
        break;
      }
      case 'can':
        noise(c,.45*r,-.99*r,.5,t,6);
        if(game.index===0)darts(c,-.98*r,-.7*r,.71,Math.PI+.41);
        draw(c,kind,0,0,r*2.84,r*2.84,.081*bob-.1,true);
        glint(c,.66*r,.8*r,15+4*bob);
        break;
      case 'gate':
        c.scale(.8,1.15);actionLines(c,0,0,r,t,2);
        circle(c,0,0,r,K,F,6);
        for(let k=0;k<7;k++) {
          c.rotate(t*.9+k);
          oval(c,0,0,r*(1-k*.132),r*(.93-k*.132),null,k%2?'#b8ff04':'#12ecff',4.3);
        }
        break;
      case 'bag':
        line(c,[0,-240,0,-r*1.42],K,9);
        draw(c,kind,0,0,3*r,3*r,.08*bob,true);break;
      case 'glove':
        c.rotate(Math.atan2(o.ay,o.ax)+.8);
        poly(c,[-.68*r,.51*r,-1.89*r,1.97*r,-.47*r,1.15*r,.04*r,.67*r],K,K,4);
        line(c,[-.2*r,.3*r,-.92*r,1.26*r],F,10);
        draw(c,kind,0,0,s*1.27,s*1.27,0,true);break;
      case 'bomb':
        draw(c,kind,r*.2,-r*.16,s*1.32,s*1.32,.06*bob,true);
        glint(c,r*.99,-1.21*r,13+4*bob,Y,K,3);break;
      default:
        if(kind==='speaker')darts(c,.97*r,-.27*r,.52+Math.sin(7*t)*.16,-.48);
        draw(c,kind,0,0,r*2.28,r*2.28,bob*.063-.16,true);
    }
    c.restore();
  }
  function goal(c,t,game) {
    const {index,mask}=game,g=levels[index].goal;
    let {x,y,r,kind}=g;
    const idle=Math.sin(t*2.9);
    c.save();c.translate(x,y+idle*4);
    if(kind==='gum')draw(c,'lips',237,-64,370+idle*4,356-idle*5,-.14+.031*idle);
    if(game.shot?.end==='win'){
      c.restore();return;
    }
    const k=game.gHit||0;
    c.scale(1+k*.07,1-k*.13);
    if (kind==='gum') {
      c.save();c.translate(45,0);c.scale(1+.028*idle,1+.035*idle);
      c.drawImage(gum,-200,-155,310,310);c.restore();
      glint(c,-.73*r,-.82*r,20+5*idle,F,K,4,-.07);
      glint(c,-.38*r,-1.14*r,11,F,K,2,.1);
    } else {
      if(kind==='bag'){
        line(c,[0,-410,0,-162],K,11);
        draw(c,kind,0,-11,r*3.27,r*3.27,.061*idle,true);
      }else if(kind==='ufo'){
        c.save();c.rotate(-.1);
        poly(c,[-r*.3,r*.29,r*.3,r*.31,r,2.2*r,-r,2.2*r],'#eefe5980');
        c.restore();draw(c,kind,0,0,2.62*r,2.62*r,.042*idle,true);
      }else if(kind==='bomb')draw(c,kind,r*.2,-r*.19,2.7*r,2.7*r,idle*.05,true);
      else draw(c,kind,0,0,2.27*r,2.27*r,kind==='disco'?.46*t:idle*.035-.08,true);
      glint(c,-r*.76,-r*.8,22+idle*7,F,K,4,-.04);
      if(count(mask)<levels[index].need){
        c.save();c.rotate(.38*t);c.setLineDash([18,12]);circle(c,0,0,r+19,null,K,8);
        circle(c,0,0,r+19,null,F,4);c.restore();
      }
    }
    c.restore();
  }
  function world(c,t,game,poster=false) {
    const {index}=game;
    if(poster)c.drawImage(backdrop,0,0,W,H);
    Pages.borders(c,game.holes);
    if(index===0){
      glint(c,1000,222,19+3*Math.sin(t*3),F,K,3,-.09);
      glint(c,1033,195,9,F,K,2);
      glint(c,576,607,20+2*Math.cos(t*4),F,K,3,.2);
      glint(c,540,649,10,F,K,2);
      glint(c,1084,625,12,F,K,3);
      bolt(c,647,755,48,108,-.13,Y,K,5);
    }
    for(let i=0;i<levels[index].pads.length;i++)pad(c,levels[index].pads[i],t,i,game);
    goal(c,t,game);
    stars(c,t,game);
    c.save();
    if(!poster && (game.phase==='aim'||(game.phase==='flight'&&game.shot.x<563&&game.shot.y<407)))c.globalAlpha=.36;
    logo(c,t);c.restore();
    if(!poster && game.phase==='ready') intro(c,t,game);
  }
  function player(c,t,game) {
    const {phase,vector:v}=game,aim=phase==='aim';
    let x=launch.x,y=launch.y;
    const a=t*2.92;
    if (aim) {
      const pull=35+v.power*90;
      x-=Math.cos(v.angle)*pull;y+=Math.sin(v.angle)*pull;
      const size=170-v.power*56;
      c.save();c.translate(x,y);c.rotate(-v.angle);
      for(let i=0;i<3;i++)poly(c,[size*.08,-26+26*i,65+pull,-39+26*i,65+pull,-24+26*i],i===1?K:F,K,3);
      c.restore();
      draw(c,'ball',x,y,size*1.44,size*1.44,-v.angle*.5,true);
      return;
    }
    if(phase!=='ready')return;
    y+=Math.sin(a)*9;
    let z=1+game.hover*.045;
    c.save();c.translate(x,y);
    const appear=clamp(game.entered*2.6,0,1);
    z*=.38+.62*(1-(1-appear)**3+1.4*appear*(1-appear)**2);
    c.scale(z,z);
    darts(c,-141,-63,.62,3.6);
    glint(c,-123,60,13+5*Math.cos(t*3),Y,K,4);
    glint(c,153,-29,12+3*Math.cos(t*3),F,K,3);
    const size=game.skin==='bobo'?327:354;
    draw(c,game.skin,0,-12,size,size,-.052+Math.sin(a+.4)*.038,true);
    c.restore();
  }
  function trajectory(c,t,game) {
    const {vector:v,guide}=game;
    if(!guide)return;
    const {path}=guide;
    const max=path.length;
    c.save();
    let left=25+(t*90)%35;
    for(let i=1;i<max;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
      if(b.skip)continue;
      const l=Math.hypot(dx,dy);
      if(i>95)c.globalAlpha=.64;
      while(left<l){
        const f=left/l,x=a.x+dx*f,y=a.y+dy*f;
        const r=8-2.8*i/max;
        circle(c,x,y,r+2,K,F,2.5);
        circle(c,x-1,y-1,r-2,i%5===0?Y:F);
        left+=35;
      }
      left-=l;
    }
    c.restore();
    const end=path[max-1];
    if(guide.b.end==='win' && max===path.length) {
      circle(c,end.x,end.y,28+Math.sin(t*6)*4,null,K,7);
      circle(c,end.x,end.y,28+Math.sin(t*6)*4,null,Y,4);
      line(c,[end.x-12,end.y,end.x-4,end.y+9,end.x+14,end.y-11],K,12);
      line(c,[end.x-12,end.y,end.x-4,end.y+9,end.x+14,end.y-11],Y,6);
    } else circle(c,end.x,end.y,14,F,K,5);
    c.save();c.translate(223,823);c.rotate(-.06);
    poly(c,[-154,-28,166,-28,154,32,-166,32],K,K,7);
    const p=Math.round(100*v.power);
    rounded(c,-136,-7,181,15,7,'#62575b');
    if(p>0)rounded(c,-136,-7,181*p/100,15,7,p>92?R:Y);
    txt(c,p+'%',98,2,36,F);
    c.restore();
  }
  function trail(c,pts,combo) {
    if(pts.length<2)return;
    const thick=combo>7?1.19:1;
    const palette=combo>=10?[K,P,B,Y,F]:combo>=6?[K,R,Y,F]:combo>=3?[K,B,P,F]:[K,R,Y];
    const widths=palette.length===5?[64,54,40,24,9]:palette.length===4?[58,47,30,12]:[54,43,23];
    c.save();
    for(let j=0;j<palette.length;j++) {
      for(let i=1;i<pts.length;i++){
        const a=pts[i-1],b=pts[i];
        if(b.skip||Math.abs(b.x-a.x)>160||Math.abs(b.y-a.y)>160)continue;
        line(c,[a.x,a.y,b.x,b.y],palette[j],(.5+widths[j]*i/pts.length)*thick);
      }
    }
    c.restore();
  }
  function flying(c,t,game) {
    const b=game.shot;
    if(!b)return;
    if(b.end==='win'){
      const progress=clamp((1.31-game.endTime)/.75,0,1);
      if(progress<=0)return;
      const v=1-(1-progress)**3;
      const x=b.x+(721-b.x)*v, y=b.y+(502-b.y)*v-101*Math.sin(Math.PI*progress);
      const size=90+320*v+40*Math.sin(Math.PI*progress);
      draw(c,'winner',x,y,size,size,-.08+.6*(v-1),true);
      if(progress>.53){
        glint(c,x+147,y-132,18+6*Math.cos(11*t),Y,K,4);
        glint(c,x-182,y+43,23+5*Math.sin(10*t),F,K,4);
      }
      return;
    }
    const {x,y}=b;
    if(!b.end)trail(c,game.tail,b.combo);
    c.save();c.translate(x,y);
    const d=b.vx<0?-1:1;
    c.scale(d,1);
    const spin=game.roll>0?b.spin:Math.atan2(b.vy,Math.abs(b.vx))*.56;
    c.rotate(spin);
    const flatten=game.squish;
    const dizzy=flatten>.7||b.end;
    if(b.end){
      const sq=clamp(.85-game.endTime,0,.2);
      c.scale(1+sq*1.6,1-sq*1.44);
    }
    const size=dizzy?111:135;
    draw(c,dizzy?'dizzy':'ball',0,0,size+16*flatten,size-26*flatten,0,true);
    c.restore();
  }
  function finish(c) {Pages.frame(c)}
  return {prepare,world,trajectory,player,flying,finish,logo,trail,names,verbs};
})();
