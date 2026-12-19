/* All the screen printing, type and shapes are drawn at the page scale. */
const Ink = (() => {
  const K='#100e13', F='#fff9e8', Y='#ffe923', R='#fa263d', B='#04ccff', P='#ff3696', TAU=2*Math.PI;
  const {W,H,clamp}=Physics;
  const sprites={}, images={}, accents={};
  const sheetMap = {
    toys:['lips','can','disc','glove'],
    bosses:['burger','disco','ufo','bomb'],
    poses:['face','dizzy','winner','loser'],
    extras:['peel','speaker','fries','bag'],
    wardrobe:['chef','dj','cosmo','boxer'],
    bonus:['super','crown','skates','ball']
  };
  function surface(w,h,s=1) {
    const el=document.createElement('canvas');
    el.width=Math.round(w*s);el.height=Math.round(h*s);
    const c=el.getContext('2d');c.scale(s,s);
    c.lineJoin='round';c.lineCap='round';
    c.imageSmoothingQuality='high';
    return c;
  }
  async function load(data) {
    await Promise.all(Object.entries(data).map(async ([key,url])=>{
      const im=new Image(); im.src=url; await im.decode(); images[key]=im;
      const keys=sheetMap[key]||[key], n=keys.length===1?1:2;
      const w=im.width/n,h=im.height/n;
      keys.forEach((name,i)=>{
        sprites[name]=[im,i%2*w,Math.floor(i/2)*h,w,h];
      });
    }));
    /* Prepare the cut-out silhouettes once. No per-frame blur filters. */
    for (const key of Object.keys(sprites).filter(k=>k!=='title'&&k!=='skyline')) {
      const side=key==='bobo'?880:512;
      const base=surface(side,side), layer=surface(side+64,side+64);
      base.drawImage(...sprites[key],0,0,side,side);
      base.globalCompositeOperation='source-in';base.fillStyle=F;base.fillRect(0,0,side,side);
      const rad=key==='bobo'?12:key==='disc'?9:8;
      for(let i=0;i<24;i++){
        const a=TAU*i/24;
        layer.drawImage(base.canvas,32+Math.cos(a)*rad,32+Math.sin(a)*rad);
      }
      layer.drawImage(...sprites[key],32,32,side,side);
      accents[key]=[layer.canvas,side];
    }
  }
  function draw(c,name,x,y,w,h=w,a=0,cut=false) {
    c.save();c.translate(x,y);if(a)c.rotate(a);
    if(cut && accents[name]){
      const [el,s]=accents[name],f=el.width/s;
      c.drawImage(el,-w*f/2,-h*f/2,w*f,h*f);
    }else c.drawImage(...sprites[name],-w/2,-h/2,w,h);
    c.restore();
  }
  function shape(c,fill,stroke,sw=4) {
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=sw;c.strokeStyle=stroke;c.stroke()}
  }
  function poly(c,pts,fill,stroke,sw) {
    c.beginPath();for(let i=0;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
    c.closePath();shape(c,fill,stroke,sw);
  }
  function line(c,pts,stroke,sw) {
    c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    shape(c,null,stroke,sw);
  }
  function oval(c,x,y,rx,ry,fill,stroke,sw=4,angle=0) {
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);shape(c,fill,stroke,sw);
  }
  function circle(c,x,y,r,fill,stroke,sw) {
    c.beginPath();c.arc(x,y,r,0,TAU);shape(c,fill,stroke,sw);
  }
  function rounded(c,x,y,w,h,r,fill,stroke,sw) {
    c.beginPath();c.roundRect(x,y,w,h,r);shape(c,fill,stroke,sw);
  }
  function txt(c,s,x,y,size,fill=K,stroke='',sw=5,cn=false,align='center',max=1480) {
    c.font=cn?'900 '+size+'px PopCN, "Microsoft YaHei", sans-serif':size+'px Bangers, Impact, sans-serif';
    c.textAlign=align;c.textBaseline='middle';
    if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.strokeText(s,x,y,max)}
    c.fillStyle=fill;c.fillText(s,x,y,max);
  }
  function label(c,s,x,y,size,fill=F,angle=-.09,cn=false,sw=Math.max(4,size*.14)) {
    c.save();c.translate(x,y);c.rotate(angle);
    if(cn)c.transform(1,0,-.13,1,0,0);
    txt(c,s,2,sw*.55,size,K,K,sw,cn);
    txt(c,s,0,0,size,fill,K,sw,cn);c.restore();
  }
  function rng(seed) {
    let n=seed>>>0;
    return function(){n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296};
  }
  function glint(c,x,y,r,fill=F,stroke=K,sw=3,a=.2) {
    c.save();c.translate(x,y);c.rotate(a);c.beginPath();
    c.moveTo(0,-1.22*r);c.quadraticCurveTo(.08*r,-.08*r,r,0);
    c.quadraticCurveTo(.08*r,.08*r,0,1.22*r);
    c.quadraticCurveTo(-.08*r,.08*r,-r,0);
    c.quadraticCurveTo(-.08*r,-.08*r,0,-1.22*r);
    shape(c,fill,stroke,sw);c.restore();
  }
  function star(c,x,y,r,rot=0,lit=true) {
    c.save();c.translate(x,y);c.rotate(rot);c.scale(r/40,r/40);
    const pts=[];
    for(let i=0;i<10;i++){
      const a=(i-2.5)*TAU/10, d=i%2?21:40;
      pts.push(d*Math.cos(a),d*Math.sin(a));
    }
    c.save();c.translate(1.5,4);poly(c,pts,K,K,8);c.restore();
    poly(c,pts,lit?'#ffb300':'#847e91',K,7);
    c.save();c.clip();c.translate(-3,-6);poly(c,pts,lit?'#fff433':'#aea8ba');c.restore();
    if(lit){
      poly(c,[-26,-9,-10,-11,-2,-26,-6,-7],F);
      oval(c,-3,-11,2.4,4.1,'white',null,0,.35);
    }
    c.restore();
  }
  function burst(c,x,y,w,h,fill=Y,stroke=K,sw=5,n=15,seed=123,cut=.61) {
    const random=rng(seed), pts=[];
    for(let i=0;i<n*2;i++){
      const a=(i+random()*.46)*Math.PI/n;
      const m=i%2?cut+random()*.08:.82+random()*.25;
      pts.push(x+Math.cos(a)*w*m,y+Math.sin(a)*h*m);
    }
    poly(c,pts,fill,stroke,sw);
  }
  function bolt(c,x,y,w,h,a,fill=Y,stroke=K,sw=5) {
    c.save();c.translate(x,y);c.rotate(a);
    poly(c,[-.05*w,-h*.53,-.53*w,.05*h,-.08*w,.04*h,-.48*w,h*.56,.59*w,-.13*h,.12*w,-.09*h,.55*w,-.54*h],fill,stroke,sw);c.restore();
  }
  function dots(c,x,y,w,h,spacing,color,radius) {
    c.fillStyle=color;
    for(let j=0;j<h/spacing;j++){
      c.beginPath();
      for(let i=0;i<w/spacing;i++){
        const sx=x+(i+j%2*.5)*spacing, sy=y+j*spacing;
        const r=radius(sx,sy);
        if(r>.22){c.moveTo(sx+r,sy);c.arc(sx,sy,r,0,TAU)}
      }
      c.fill();
    }
  }
  function rays(c,x,y,color,n,offset=0,inner=20) {
    for(let i=0;i<n;i++) {
      const a=(i/n+offset)*TAU, b=a+3/n;
      poly(c,[x+Math.cos(a)*inner,y+Math.sin(a)*inner,x+Math.cos(a)*2000,y+Math.sin(a)*2000,x+Math.cos(b)*2000,y+Math.sin(b)*2000],color);
    }
  }
  function darts(c,x,y,size,a=0,color=K) {
    c.save();c.translate(x,y);c.rotate(a);c.scale(size,size);
    poly(c,[0,-9,48,-29,54,-13],color);poly(c,[3,1,70,-2,67,10],color);
    poly(c,[0,9,44,26,36,32],color);c.restore();
  }
  function cloud(c,x,y,w,h,base=F,shade='#88e6fa',ink=K) {
    c.save();c.translate(x,y);c.scale(w/300,h/130);
    const puff=new Path2D('M-14 119Q-22 49 22 59C16 11 80 -2 105 42C128 -26 223 0 211 58C236 32 274 53 268 81Q313 63 314 129L314 163L-14 163Z');
    c.fillStyle=shade;c.fill(puff);
    c.save();c.clip(puff);c.translate(-2,-12);c.fillStyle=base;c.fill(puff);c.restore();
    c.strokeStyle=ink;c.lineWidth=4;c.stroke(puff);
    c.beginPath();c.moveTo(114,63);c.quadraticCurveTo(117,33,144,28);
    c.moveTo(235,87);c.quadraticCurveTo(209,61,185,89);
    c.moveTo(50,92);c.quadraticCurveTo(82,65,99,99);
    c.lineWidth=2.5;c.stroke();c.restore();
  }
  function splat(c,x,y,r,color,seed=1) {
    const rand=rng(seed);
    c.save();c.translate(x,y);c.scale(r,r);
    circle(c,0,0,.67,color);
    for (let i=0;i<36;i++) {
      const a=rand()*TAU,d=.45+rand()*1.22,rr=(1.85-d)*rand()*.21+.03;
      const xx=Math.cos(a)*d,yy=Math.sin(a)*d;
      circle(c,xx,yy,rr,color);
      if(i%3===1)poly(c,[-Math.cos(a)*.1,0,xx+Math.sin(a)*rr,yy-Math.cos(a)*rr,xx-Math.sin(a)*rr,yy+Math.cos(a)*rr],color);
    }
    c.restore();
  }
  return {K,F,Y,R,B,P,TAU,load,draw,surface,images,shape,poly,line,circle,oval,rounded,txt,label,
    rng,glint,star,burst,bolt,dots,rays,darts,cloud,splat};
})();
