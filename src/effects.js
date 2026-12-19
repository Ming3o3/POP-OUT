const FX=(()=>{
  const {K,F,Y,R,B,P,TAU,draw,surface,shape,poly,line,circle,oval,rounded,txt,label,rng,
    glint,star,burst,bolt,dots,rays,darts,cloud,splat}=Ink;
  const {W,H,levels,clamp}=Physics;
  const inks=[F,Y,R,B,P,K];
  const actions={disc:'WHIZ!',peel:'SLIP!',bag:'BAM!',can:'FIZZ!',fries:'CRUNCH!',glove:'POW!',bomb:'BOOM!',speaker:'BASS!',gate:'ZIP!'};
  let pieces=[],words=[],ripples=[],shocks=[],flash=0,shake=0,comboTime=0,turn=0,zoom=0,focus=[0,0];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let lite=false;
  function quality(busy){lite=busy}
  const random=(min,max)=>min+(max-min)*Math.random();
  function reset(pageTurn) {
    pieces=[];words=[];ripples=[];shocks=[];
    flash=shake=comboTime=zoom=0;turn=pageTurn&&!reduced.matches?.46:0;
  }
  function text(str,x,y,kind,color=Y,scale=1,delay=0,dur=.65) {
    words.push({str,x,y,kind,color,scale,rot:random(-.24,-.06),t:-delay,dur});
    if(words.length>13)words.shift();
  }
  function pop(x,y,power) {
    if(!reduced.matches){
      flash=Math.max(flash,power*.09);shake=Math.max(shake,power*13);zoom=Math.max(zoom,power*.049);
    }
    focus=[x,y];ripples.push({x,y,t:0,power});
  }
  function scatter(x,y,n,kind,fill,force=1) {
    if(reduced.matches)n=Math.ceil(n/3);
    else if(lite)n=Math.ceil(n*.63);
    for(let i=0;i<n;i++) {
      const dir=Math.random()*TAU,v=random(160,835)*force;
      pieces.push({x,y,vx:Math.cos(dir)*v,vy:Math.sin(dir)*v-185,t:0,dur:random(.48,1.09),
       rot:random(0,TAU),spin:random(-12,12),r:random(4,19),color:fill||inks[i%6],kind});
    }
    if(pieces.length>245) pieces.splice(0,pieces.length-245);
  }
  function launch(x,y) {
    scatter(x,y,22,'paper',F,.75);pop(x,y,.38);text('GO!',275,425,1,Y,.93);
  }
  function contact(e,g) {
    const {kind,combo,x,y,detail,earned}=e;
    const L=levels[g.index];
    if(combo>=2 && earned) comboTime=.89;
    if(kind==='tear') {
      const xx=Pages.seamX(detail,y);
      scatter(xx,y,26,'paper',F);pop(xx,y,.36);
      text('RIP!',xx+26,y+95,1,F,.61,0,.45);
    }
    if(kind==='star'){
      const s=L.stars[detail];
      scatter(s.x,s.y,11,'star',Y,.76);
      pop(s.x,s.y,.28);text('+'+earned,s.x,s.y-43,0,Y,.81,0,.52);
    }
    if(kind==='pad'){
      const o=L.pads[detail];
      pop(o.x,o.y,.82);scatter(o.x,o.y,18,'ink',o.kind==='can'?B:o.kind==='fries'?R:P);
      if(o.kind==='gate')scatter(x,y,18,'star',Y);
      const dir=o.y<285?1:-1;
      text(actions[o.kind],o.x+26,o.y+dir*73,1,o.kind==='bomb'?R:Y,.86);
      shocks.push({x:o.x,y:o.y,t:0,color:o.kind==='fries'?R:K,r:random(39,62)});
    }
    if(kind==='wall'){
      pop(x,y,.39);scatter(x,y,8,'paper',null,.56);
    }
    if(kind==='shield'){
      text('还差 '+detail+' 颗星！',L.goal.x-15,L.goal.y+55,2,F,1,0,.9);pop(x,y,.65);scatter(x,y,15,'star',Y,.72);
    }
    if(kind==='miss'){
      text('OUCH!',x,y-103,1,R,1);
      scatter(x,y,10,'star',Y,.57);
    }
    if(kind==='win'){
      const goal=L.goal;
      pop(x,y,1.24);
      scatter(Pages.seamX(1,goal.y),goal.y,40,'paper',F,1.37);
      scatter(goal.x,goal.y,78,'ink',g.index===0?P:R,1.38);
      scatter(goal.x,goal.y,36,'star',Y,1.15);scatter(x,y,48,'paper',null,1.5);
      shocks.push({x:goal.x,y:goal.y,t:0,color:g.index===0?P:Y,r:193});
      text(['POP!','YUM!','WOW!','ZAP!','K.O.!','BOOM!'][g.index],goal.x-78,goal.y-20,1,R,2.1,0,1.35);
    }
    if(e.combo===10 && earned) text('暴走！',818,315,2,Y,1.27,.04,.85);
  }
  function update(dt) {
    turn=Math.max(0,turn-dt);flash=Math.max(0,flash-dt);
    shake=Math.max(0,shake-dt*64);zoom=Math.max(0,zoom-dt*.25);comboTime=Math.max(0,comboTime-dt);
    for(const p of pieces) {
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=1300*dt;p.vx*=1-dt*1.38;p.rot+=p.spin*dt;p.t+=dt;
    }
    for(const a of [words,ripples,shocks]) for(const p of a)p.t+=dt;
    pieces=pieces.filter(p=>p.t<p.dur);
    words=words.filter(p=>p.t<p.dur);
    ripples=ripples.filter(p=>p.t<.36);
    shocks=shocks.filter(p=>p.t<.6);
  }
  function camera(c) {
    if (zoom>0||shake>0){
      const s=1+zoom;
      c.translate(focus[0]*(1-s)+random(-shake,shake),focus[1]*(1-s)+random(-shake,shake));
      c.scale(s,s);
    }
  }
  function under(c) {
    for(const h of shocks){
      c.save();c.globalAlpha=clamp(1-h.t/.62,0,1);
      splat(c,h.x,h.y,h.r*(1+h.t*.65),h.color,703);c.restore();
    }
    for(const p of ripples) {
      c.save();c.translate(p.x,p.y);
      const k=1-p.t/.36;
      const r=32+(1-k*k)*p.power*229;
      c.globalAlpha=.84*k;circle(c,0,0,r,null,F,16*k);
      circle(c,0,0,r+10,null,K,5*k);
      for(let i=0;i<18;i++) {
        const rr=r+20+i%5*7;
        c.rotate(TAU/18);
        poly(c,[rr,-2,rr+66*k*p.power,2.5,rr,5],i%3?F:K);
      }
      c.restore();
    }
  }
  function speed(c,g) {
    const b=g.shot;
    if(!b || b.end || b.combo<3 || reduced.matches)return;
    const intensity=clamp((b.combo-2)/7,0,1);
    const rand=rng(671);
    c.save();c.globalAlpha=.3+intensity*.57;
    for(let k=0;k<(lite?24:48);k++){
      const x=rand()*(W+300)-160,y=rand()*(H+250)-125;
      if(x>106&&x<W-106&&y>110&&y<H-110)continue;
      const d=.08+rand()*.18+.095*Math.sin(g.t*19+k);
      poly(c,[x,y,x+(b.x-x)*d,y+(b.y-y)*d,x+12*intensity,y+15*intensity],k%3?F:b.combo>=10?R:K);
    }
    c.restore();
  }
  function over(c,g){
    if(flash>0){c.fillStyle='rgba(255,252,224,'+flash*3.7+')';c.fillRect(0,0,W,H)}
    for(const p of pieces) {
      const k=1-p.t/p.dur;
      const r=p.r*Math.min(1,k*3);
      c.save();c.translate(p.x,p.y);c.rotate(p.rot);
      if(p.kind==='paper')poly(c,[-r,-.4*r,r*.5,-r*.7,r*.86,r*.62,0,r*.78],p.color,K,2);
      if(p.kind==='star')glint(c,0,0,r,p.color,K,2);
      if(p.kind==='ink')oval(c,0,0,r,r*.57,p.color,K,2);
      c.restore();
    }
    for(const w of words) {
      if(w.t<0)continue;
      const u=w.t/w.dur,k=clamp(8*u,0,1);
      const s=w.scale*(1+2.4*(k-1)**3+1.4*(k-1)**2);
      const cap=w.kind===1?131*w.scale:105;
      c.save();c.translate(clamp(w.x,cap,W-cap),clamp(w.y-53*u,140,H-88));
      c.rotate(w.rot);c.scale(s,s);c.globalAlpha=clamp((1-u)*4,0,1);
      if(w.kind===1) {
        burst(c,3,5,150,102,K,K,6,15,125);
        burst(c,0,0,144,94,w.color===R?Y:P,K,5,15,125);
        burst(c,0,0,118,72,F,K,3,13,148);
        txt(c,w.str,3,7,79,K,K,13,false,'center',209);
        txt(c,w.str,0,1,79,w.color,K,10,false,'center',209);
      }
      if(w.kind===2)label(c,w.str,0,0,48,w.color,0,true,10);
      if(w.kind===0)label(c,w.str,0,0,57,w.color,0,false,11);
      c.restore();
    }
    if(comboTime>0 && g.shot) {
      const combo=g.shot.combo;
      c.save();c.translate(255,591);c.rotate(-.14);c.globalAlpha=clamp(comboTime*5,0,1);
      const sc=1+.12*clamp((comboTime-.77)*8,0,1);
      c.scale(sc,sc);
      burst(c,0,0,192,124,combo>=10?P:F,K,6,17,831);
      label(c,combo+' HIT!',0,-8,95,combo>=10?Y:R,.01,false,14);
      label(c,combo>=10?'FEVER!':'COMBO',-1,57,41,Y,.04,false,9);
      c.restore();
    }
  }
  function flip(c) {
    if(turn<=0)return;
    const x=(turn/.46)*(W+480)-430;
    poly(c,[x-220,0,x+120,0,x-128,H,x-460,H],F,K,6);
    poly(c,[x,0,x+385,0,x+50,H,x-241,H],Y,K,10);
    label(c,'NEXT!',x+42,H/2,118,R,-.23);
  }
  return {reset,text,launch,contact,update,camera,under,speed,over,flip,quality};
})();
