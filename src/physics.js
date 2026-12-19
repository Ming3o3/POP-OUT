/* One 1600 × 900 comic page. The live shot and the trajectory both use step(). */
const Physics = (() => {
  const W = 1600, H = 900, DT = 1/180, GRAVITY = 960, R = 39;
  const launch = {x: 245, y: 596};
  const seams = [[571, -.225], [1380, -.341]];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const len = Math.hypot;
  const dot = (x,y,r,kind,extra={}) => ({x,y,r,kind,...extra});
  const pad = (type,x,y,r,ax,ay) => dot(x,y,r,type,{ax,ay});
  const level = (title, en, goal, need, stars, pads, hint) => ({
    title,en,goal,need,stars: stars.map(([x,y]) => dot(x,y,34,'star')), pads,hint
  });
  const levels = [
    level('泡泡危机','Bubble Trouble',dot(1218,392,138,'gum'),0,
      [[550,472],[781,414],[995,399]],
      [pad('disc',714,251,94),pad('can',917,665,75,900,-1090)],
      '把虚线对准粉色泡泡，顺路带走星星！'),
    level('快餐突袭','Snack Attack',dot(1363,488,134,'burger'),1,
      [[557,357],[871,246],[1138,336]],
      [pad('fries',743,470,76),pad('peel',1010,650,82,998,-706),pad('can',552,695,66,763,-1014)],
      '香蕉皮会让 BOBO 加速滑出，薯条则会减速。'),
    level('迪斯科狂欢','Disco Panic',dot(1350,325,130,'disco'),1,
      [[580,605],[847,400],[1118,270]],
      [pad('disc',682,339,105),pad('speaker',908,633,87,1000,-1060),pad('speaker',1033,181,66,1040,336)],
      '音箱会定向弹射，黑胶会沿碰撞角度反弹。'),
    level('外星入侵','Alien Pop',dot(1338,518,124,'ufo'),2,
      [[543,368],[854,605],[1137,278]],
      [pad('gate',715,252,72,1044,680),pad('gate',1044,680,72,715,252),
       pad('disc',908,363,92),pad('can',569,703,65,1000,-772)],
      '飞进传送门会从另一端飞出，方向保持不变。'),
    level('拳击之夜','Knock Out',dot(1367,360,104,'bag'),2,
      [[550,290],[890,524],[1192,637]],
      [pad('glove',727,655,96,1130,-902),pad('bag',865,241,82),
       pad('glove',1110,433,71,980,-645),pad('disc',545,507,62)],
      '用拳套借力冲刺，躲开空中悬挂的沙袋。'),
    level('全面失控','Total Chaos',dot(1341,430,118,'bomb'),3,
      [[540,502],[813,205],[1125,538]],
      [pad('bomb',695,322,68),pad('glove',823,686,80,1210,-845),
       pad('disc',1014,362,84),pad('can',564,717,59,1134,-994),pad('fries',1237,188,60)],
      '三颗星都要拿到，前两发收集的星星会保留。')
  ];
  function makeShot(index, vx, vy, mask=0) {
    return {index,x:launch.x,y:launch.y,vx,vy,mask,t:0,combo:0,bounce:0,spin:0,points:0,
      passed:0,padTimers:[], timeGoal:0, floor:0, end:'',step:0};
  }
  const count = m => (m&1)+((m>>1)&1)+((m>>2)&1);
  function aim(angle, power) {
    const v = 420 + power * 1230;
    return {vx: v*Math.cos(angle),vy:-v*Math.sin(angle),angle,power};
  }
  function step(b,emit) {
    if (b.end) return;
    const L = levels[b.index];
    function fire(kind, detail=null, points=0) {
      const earned = points ? Math.round(points * (1+Math.min(b.combo++,10)*.2)) : 0;
      b.points += earned;
      if (emit) emit({kind,detail,x:b.x,y:b.y,combo:b.combo,earned});
    }
    b.t+=DT; b.step++;
    b.vy += GRAVITY*DT;
    b.x += b.vx*DT; b.y += b.vy*DT;
    b.spin += b.vx*DT/130;
    function rebound(obj,dx,dy,d,elasticity) {
      if (!d) { dx=1; d=1; }
      const nx=dx/d, ny=dy/d, along=b.vx*nx+b.vy*ny;
      b.x=obj.x+nx*(R+obj.r+1);
      b.y=obj.y+ny*(R+obj.r+1);
      if (along<0) {
        b.vx-=(1+elasticity)*along*nx;
        b.vy-=(1+elasticity)*along*ny;
      }
    }
    for (let i=0; i<2; i++) {
      const seam = seams[i];
      if (!(b.passed & 1<<i) && b.x>=seam[0]+seam[1]*b.y) {
        b.passed|=1<<i;
        fire('tear',i,100);
      }
    }
    for (let i=0; i<3; i++) {
      if (b.mask & 1<<i) continue;
      const s = L.stars[i];
      if ((b.x-s.x)**2+(b.y-s.y)**2 < (s.r+R+5)**2) {
        b.mask|=1<<i;
        fire('star',i,350);
      }
    }
    for (let i=0; i<L.pads.length; i++) {
      const o = L.pads[i], dx=b.x-o.x,dy=b.y-o.y, reach=o.r+R;
      if (b.padTimers[i]>b.t || dx*dx+dy*dy>reach*reach) continue;
      b.padTimers[i]=b.t+.32;
      switch (o.kind) {
        case 'bag': case 'disc':
          rebound(o,dx,dy,len(dx,dy),o.kind==='disc'?1.055:.9);
          b.vy-=100;
          break;
        case 'fries':
          b.vx*=.74; b.vy*=.62; b.padTimers[i]=10;
          break;
        case 'gate':
          b.x=o.ax; b.y=o.ay;
          for(let k=0;k<L.pads.length;k++) if (L.pads[k].kind==='gate') b.padTimers[k]=b.t+.34;
          break;
        case 'bomb':
          b.vx=clamp(Math.abs(b.vx)*1.3,950,1730);
          b.vy=dy<0?-700:570; b.padTimers[i]=10;
          break;
        default:
          b.vx=o.ax; b.vy=o.ay;
          if (o.kind==='peel'||o.kind==='can') b.padTimers[i]=10;
      }
      fire('pad',i,200);
    }
    const g=L.goal, d=len(b.x-g.x,b.y-g.y);
    if (d<=R+g.r && b.t>b.timeGoal) {
      if (count(b.mask)>=L.need) {
        b.end='win'; fire('win',null,1000);return;
      }
      rebound(g,b.x-g.x,b.y-g.y,d,.92);
      b.timeGoal=b.t+.24;
      fire('shield', L.need-count(b.mask));
    }
    const edge = R+14;
    if (b.x<edge || b.x>W-edge) {
      b.vx=(b.x<edge?1:-1)*Math.abs(b.vx)*.88;
      b.x=clamp(b.x,edge,W-edge); b.bounce++; fire('wall','side',60);
    }
    if (b.y<edge) {
      b.vy=Math.abs(b.vy)*.85; b.y=edge; b.bounce++;fire('wall','top',60);
    }
    if (b.y>H-edge) {
      b.y=H-edge;
      if (!b.floor && b.vy>390) {
        b.vy=-b.vy*.72; b.vx*=.9; b.floor=1; b.bounce++; fire('wall','base',60);
      } else b.end='out';
    }
    if (b.bounce>5 || b.t>=4.6) b.end='out';
    if (b.end==='out') fire('miss');
  }
  function trace(index,vector,mask,seconds=4.7) {
    const b=makeShot(index,vector.vx,vector.vy,mask), events=[], path=[{x:b.x,y:b.y}];
    function event(e) {
      events.push(e);
      if (e.kind==='pad' && levels[index].pads[e.detail].kind==='gate') {
        path.push({x:b.x,y:b.y,skip:true});
      }
    }
    while (!b.end && b.t<seconds) {
      step(b,event);
      if (b.step%3===0 || b.end) path.push({x:b.x,y:b.y});
    }
    return {path,events,b};
  }
  return {W,H,DT,R,levels,seams,launch,makeShot,step,trace,aim,count,clamp};
})();
if(typeof module !== 'undefined' && module.exports) module.exports=Physics;
