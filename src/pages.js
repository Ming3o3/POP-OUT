const Pages = (() => {
  const {K,F,Y,R,B,P,TAU,draw,surface,shape,poly,line,circle,oval,rounded,txt,label,rng,
    glint,star,burst,bolt,dots,rays,darts,cloud,splat} = Ink;
  const {W,H,seams,clamp}=Physics;
  const colors=[
    ['#ffea2c','#ffb000','#16c6ff','#75edff','#0062c7','#ff5094','#ea1459'],
    ['#fff146','#ffae00','#ff5537','#ff9353','#911532','#95ef3a','#29943f'],
    ['#ff75ce','#e2419f','#441bb7','#8b43f4','#181060','#0ce6f7','#127cfb'],
    ['#bcff39','#5dd31f','#14144c','#432497','#057aec','#00eab2','#008daa'],
    ['#43eaff','#19aee8','#ff383d','#ff7255','#a9132f','#ffe31f','#ff9327'],
    ['#ffe717','#ff9a00','#fb2999','#ff76ab','#b41065','#7141f9','#3916a2']
  ];
  const themes=['Bubble Trouble','Snack Attack','Disco Panic','Alien Pop','Knock Out','Total Chaos'];
  function seamX(i,y){return seams[i][0]+seams[i][1]*y}
  function panel(c,i) {
    const l=y=>i?seamX(i-1,y):-75;
    const r=y=>i<2?seamX(i,y):W+75;
    c.beginPath();c.moveTo(l(-70),-70);c.lineTo(r(-70),-70);c.lineTo(r(H+70),H+70);c.lineTo(l(H+70),H+70);c.closePath();c.clip();
  }
  function strip(c,x,y,w,h,color,cell=36,skew=0) {
    c.save();c.translate(x,y);c.transform(1,0,skew,1,0,0);c.fillStyle=color;
    for(let i=0;i<w/cell;i++)for(let j=0;j<h/cell;j++)if((i+j)%2===1)c.fillRect(i*cell,j*cell,cell+.4,cell+.4);
    c.restore();
  }
  function discoFloor(c) {
    const x=874,y=626;
    c.fillStyle='#170d4d';c.fillRect(180,y,1200,340);
    for(let i=0;i<14;i++) {
      const xx=280+i*83;
      const h=55+135*(1+Math.cos(i*2.85))/2;
      for(let j=0;j<h;j+=20){
        c.fillStyle=j<h*.48?'#fd32b4':j<h*.83?'#ff84d6':'#ffda70';
        c.fillRect(xx,y-j-10,58,10);
      }
    }
    for(let i=0;i<9;i++){
      const dy=6*i+3.8*i*i;
      line(c,[260,y+dy,1240,y+dy],'#b652f2',3);
    }
    for(let i=-10;i<=10;i++)
      line(c,[x+i*39,y,x+i*158,960],'#37cdf4',3);
  }
  function ring(c) {
    for(let i=0;i<3;i++){
      const y=515+127*i;
      line(c,[300,y+31,1300,y-24],K,29);
      line(c,[300,y+31,1300,y-24],i===1?F:'#3377fb',21);
      line(c,[300,y+24,1300,y-31],'#fffefaaf',4);
    }
    c.fillStyle='#325cc3';c.fillRect(250,785,1100,180);
    strip(c,100,789,1450,150,'#172970',40,-.4);
  }
  function cosmos(c) {
    const rand=rng(8392);
    for(let i=0;i<250;i++) {
      const x=360+rand()*1000,y=rand()*950;
      if(i%13===0)glint(c,x,y,5+rand()*6,'#fbf5ffa6',null);
      else circle(c,x,y,rand()*3,'#d9f2ff9f');
    }
    c.save();c.translate(689,1034);c.rotate(-.24);
    circle(c,0,0,355,'#7140ce','#21eaff',8);
    c.clip();
    for(let i=0;i<20;i++)
      oval(c,rand()*740-370,rand()*300-352,12+rand()*69,7+rand()*16,'#452993','#ae73ef',4,-.05);
    c.restore();
    line(c,[1200,10,951,160],'#fff7',3);line(c,[1296,23,1176,98],'#efe7',7);
  }
  function left(c,index,pal) {
    const [base,accent]=pal;
    c.fillStyle=base;c.fillRect(-80,-80,740,1060);
    rays(c,242,589,accent+'8c',21,.005);
    dots(c,-40,-20,680,990,10.8,accent,(x,y)=>clamp(5.8-Math.hypot(x+72,y-114)/93,0,4.9));
    dots(c,-40,299,680,690,12.8,K+'32',(x,y)=>clamp((y-590)/53+(x-430)/73,0,5.9));
    const rand=rng(4629);
    for(let i=0;i<30;i++){
      const a=rand()*TAU,r1=100+rand()*136,r2=r1+120+rand()*260;
      const dx=Math.cos(a),dy=Math.sin(a);
      const b=rand()*6+1;
      poly(c,[242+dx*r1,589+dy*r1,242+dx*r2-b*dy,589+dy*r2+b*dx,242+dx*r2+b*dy,589+dy*r2-b*dx],i%3===2?K+'bf':F);
    }
    strip(c,-70,864,600,82,K+'ce',23,.43);
    glint(c,60,122,26,F,K,4);
    glint(c,98,422,20,F,K,4,-.24);
    bolt(c,28,357,55,146,-.19,F,K,5);
    glint(c,401,710,17,F,K,4);
    splat(c,2,693,37,K,127);
  }
  function center(c,index,pal) {
    const [,,base,lighter,deep]=pal;
    c.fillStyle=base;c.fillRect(180,-75,1320,1050);
    rays(c,433,518,lighter+'97',24,.011,15);
    dots(c,290,-38,1100,490,11,deep+'91',(x,y)=>clamp((230-y)/42+(x-960)/177,0,5.3));
    dots(c,300,410,950,550,10,deep+'73',(x,y)=>clamp((Math.hypot(x-722,y-423)-340)/38,0,4.6));
    if(index===0||index===5){
      cloud(c,264,553,418,222,F,'#a4edff','#174a93');
      cloud(c,850,580,490,244,F,'#82e2fa','#174a93');
      cloud(c,502,639,420,234,F,'#b1f2ff','#174a93');
      draw(c,'skyline',788,718,881,386);
      if(index===5){
        splat(c,445,756,132,Y,282);
        splat(c,970,877,66,K,308);
        burst(c,1261,106,128,133,Y,K,6);
      }
    }
    if(index===1){
      strip(c,93,642,1280,370,'#ad122a',70,-.64);
      strip(c,23,642,1280,370,'#ffedbf',70,-.64);
      line(c,[275,642,1290,642],K,8);
      for(let j=0;j<3;j++)splat(c,691+152*j,843+(j===1?-30:30),48+17*j,'#e72724',212+j);
    }
    if(index===2)discoFloor(c);
    if(index===3)cosmos(c);
    if(index===4)ring(c);
    for(let i=0;i<16;i++) {
      const x=672+i*35;
      poly(c,[x,0,x+4,0,443+(x-443)*.78,103],i%3?deep+'56':F+'55');
    }
  }
  function right(c,index,pal) {
    const [,,,,,base,dark]=pal;
    c.fillStyle=base;c.fillRect(940,-60,780,1050);
    rays(c,1393,414,dark+'91',18,.024,10);
    dots(c,985,-40,735,1000,12.2,dark,(x,y)=>clamp((Math.hypot(x-1400,y-375)-150)/38,0,5.8));
    for(let i=0;i<6;i++){
      const x=1020+i*13;
      poly(c,[x,935,x+9,935,1290+(x-1090)*.7,671+i*22],K+'8c');
    }
    if(index===0){
      burst(c,1510,326,325,234,F,K,6,19,74,.7);
      burst(c,1490,326,306,215,Y,null,0,19,74,.66);
      glint(c,1515,572,26,F,K,5);
      glint(c,1495,715,16,F,K,3);
      bolt(c,1183,724,62,120,.01,Y,K,6);
      darts(c,1544,629,.91,.2);
      glint(c,1243,735,12,F,K,3);
    } else {
      const g=Physics.levels[index].goal;
      burst(c,g.x,g.y,228,206,F,K,6,18,217,.55);
      burst(c,g.x,g.y,203,188,index===4?R:Y,null,0,18,217,.49);
      glint(c,1494,723,26,F,K,4);
      bolt(c,1147,846,55,145,.34,F,K,5);
    }
  }
  function print(index,scale) {
    const c=surface(W,H,scale),pal=colors[index];
    [left,center,right].forEach((paint,i)=>{c.save();panel(c,i);paint(c,index,pal);c.restore()});
    return c.canvas;
  }
  function frame(c) {
    c.save();c.lineJoin='miter';
    c.lineWidth=30;c.strokeStyle=F;c.strokeRect(0,0,W,H);
    c.lineWidth=7;c.strokeStyle=K;c.strokeRect(16,16,W-32,H-32);
    c.restore();
  }
  function borders(c,holes) {
    c.save();
    for(let i=0;i<2;i++) {
      c.save();c.translate(seamX(i,0),0);c.transform(1,0,seams[i][1],1,0,0);
      const ys=holes.filter(h=>h.i===i).map(h=>h.y).sort((a,b)=>a-b);
      let lo=-80;
      for(let j=0;j<=ys.length;j++) {
        const top=j<ys.length?ys[j]-69:980;
        if(top>lo){
          c.lineCap='butt';line(c,[0,lo,0,top],K,27);line(c,[0,lo,0,top],F,14);
          for (const side of [-1,1]){
            const y=side<0?lo:top;
            if(y<0||y>H)continue;
            poly(c,[-12,y,-34,y+side*31,-2,y+side*10,17,y+side*34,12,y],F,K,4);
          }
        }
        lo=ys[j]+69;
      }
      c.restore();
    }
    c.restore();
  }
  function grain() {
    const c=surface(256,256),im=c.createImageData(256,256),rand=rng(4422);
    for(let i=0;i<im.data.length;i+=4){
      im.data[i]=im.data[i+1]=im.data[i+2]=rand()>.45?255:10;im.data[i+3]=rand()*13;
    }
    c.putImageData(im,0,0);return c.canvas;
  }
  return {print,frame,panel,grain,borders,colors,seamX};
})();
