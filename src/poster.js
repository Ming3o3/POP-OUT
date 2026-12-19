const Poster=(()=>{
  const {W,H,levels,clamp,count}=Physics;
  const {K,F,Y,R,B,P,TAU,draw,surface,shape,poly,line,circle,oval,rounded,txt,label,rng,
    glint,star,burst,bolt,dots,rays,darts,cloud,splat}=Ink;
  function create(g) {
    const c=surface(W,H,1.5),L=levels[g.index],ok=g.shot?.end==='win';
    const badge=['POP!','YUM!','BAM!','ZAP!','K.O.!','BOOM!'][g.index];
    const n=('0'+(g.index+1)).slice(-2);
    Stage.world(c,g.t,{...g,bumps:[],shot:null,gHit:0},true);
    // Project the player's actual simulated polylines and hit positions onto a print.
    for (const [i,route] of g.routes.entries()) {
      const last=i===g.routes.length-1;
      const color=[R,'#0ef0c0',Y][i];
      c.save();c.globalAlpha=last?.92:.66;
      for(const [ink,width] of [[K,last?29:17],[F,last?21:11],[color,last?14:7]]){
        c.beginPath();
        let prev=route.path[0];
        for(const p of route.path) {
          if(p.skip||Math.hypot(prev.x-p.x,prev.y-p.y)>140)c.moveTo(p.x,p.y);
          else c.lineTo(p.x,p.y);
          prev=p;
        }
        shape(c,null,ink,width);
      }
      c.restore();
      for(let j=0;j<route.hits.length;j++) {
        const e=route.hits[j];
        if (e.kind==='star'){
          const s=L.stars[e.detail];
          burst(c,s.x,s.y,70,70,F,K,3,12,j+1);
          star(c,s.x,s.y,44,-.16);
        }else if(e.kind==='pad'||e.kind==='wall'||e.kind==='tear'){
          c.save();c.globalAlpha=.83;
          splat(c,e.x,e.y,e.kind==='pad'?42:24,color,j+12*i+1);c.restore();
          if(e.kind==='pad' && j<7)label(c,'POW!',e.x,e.y-9,56,Y,-.22);
        }
      }
    }
    draw(c,ok?(g.skin==='bobo'?'winner':g.skin):'loser',228,598,406,406,-.08,true);
    const last=g.routes[g.routes.length-1].path.at(-1);
    const x=clamp(last.x,582,1302),y=clamp(last.y,312,596);
    splat(c,x,y,152,ok?P:K,2113);
    burst(c,x,y,241,167,Y,K,8,16,64);
    burst(c,x,y,201,128,F,K,5,14,41);
    label(c,ok?badge:'OOPS!',x,y,128,R,-.22,false,16);
    c.save();c.translate(1038,91);c.rotate(-.035);
    poly(c,[-443,-47,474,-47,435,50,-480,50],K,K,4);
    txt(c,'NO. '+n,-376,2,50,Y);
    txt(c,L.title,-190,-2,40,F,null,0,true);
    txt(c,L.en.toUpperCase(),178,4,57,Y,null,0,false,'center',434);
    c.restore();
    c.save();c.translate(847,798);c.rotate(-.04);
    poly(c,[-383,-58,527,-58,492,64,-423,64],F,K,7);
    txt(c,'SCORE',-328,-5,32,K);
    txt(c,String(g.score).padStart(5,'0'),-149,1,76,R,K,6);
    line(c,[-11,-38,-31,43],K,5);
    txt(c,g.bestCombo+' HIT!',99,3,59,K);
    for(let i=0;i<3;i++)star(c,263+i*86,0,40,i*.17-.15,i<count(g.mask));
    c.restore();
    label(c,'BOBO',215,816,69,Y,-.12);
    glint(c,100,835,26,F,K,5);
    glint(c,334,794,15);
    // A different print code makes each physical shot sequence recognizable.
    const code=rng(g.score*89+g.routes.reduce((z,r)=>z+r.path.length,0));
    c.save();c.translate(1473,783);c.rotate(.08);rounded(c,-74,-52,148,115,3,F,K,4);
    for(let xx=-62;xx<61;){
      const w=1+Math.floor(code()*5);c.fillStyle=K;c.fillRect(xx,-37,w,54);xx+=w+2+Math.floor(code()*2);
    }
    txt(c,'POP OUT!  '+n,0,37,26);c.restore();
    Stage.finish(c);
    return c.canvas;
  }
  function save(print,game){
    const a=document.createElement('a');
    a.download='POP-OUT-0'+(game.index+1)+'-'+game.score+'.png';
    a.href=print.toDataURL('image/png');
    document.body.appendChild(a);a.click();a.remove();
  }
  return {create,save};
})();
