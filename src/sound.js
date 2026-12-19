/* Original score. Sequenced locally, no recordings or remote assets. */
const Sound=(()=>{
  let ac,master,noise,step=0,when=0,enabled=true,music=true,paused=false,stage=0;
  function unlock() {
    if(!enabled)return;
    if(!ac) {
      try{
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ac=new Audio();
        master=ac.createGain();master.gain.value=.55;
        const limit=ac.createDynamicsCompressor();
        limit.threshold.value=-13;limit.knee.value=9;limit.ratio.value=6;
        master.connect(limit);limit.connect(ac.destination);
        noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.6),ac.sampleRate);
        const ch=noise.getChannelData(0);
        for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
      }catch{ac=null;return}
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{});
  }
  const hz=n=>440*2**((n-69)/12);
  function note(wave,f,to,d,g,delay=0) {
    if(!enabled||!ac)return;
    const at=ac.currentTime+delay, osc=ac.createOscillator(),env=ac.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(f,at);
    if(to)osc.frequency.exponentialRampToValueAtTime(to,at+d);
    env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(g,at+.006);
    env.gain.exponentialRampToValueAtTime(.0001,at+d+.009);
    osc.connect(env);env.connect(master);osc.start(at);osc.stop(at+d+.025);
    osc.onended=()=>{osc.disconnect();env.disconnect()};
  }
  function shh(freq,d,g,delay=0) {
    if(!enabled||!ac)return;
    const at=ac.currentTime+delay,src=ac.createBufferSource(),f=ac.createBiquadFilter(),env=ac.createGain();
    src.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.6;
    env.gain.setValueAtTime(g,at);env.gain.exponentialRampToValueAtTime(.0001,at+d);
    src.connect(f);f.connect(env);env.connect(master);src.start(at);src.stop(at+d+.02);
    src.onended=()=>{src.disconnect();env.disconnect();f.disconnect()};
  }
  function chord(notes,d,g,type='triangle') {
    notes.forEach((n,i)=>note(type,hz(n),0,.34,g,i*d));
  }
  function effect(kind,n=0) {
    if(!enabled||!ac)return;
    switch(kind){
      case 'click':note('sine',461,752,.08,.2);break;
      case 'pull':note('triangle',180,422,.17,.14);break;
      case 'fire':shh(4100,.2,.33);note('sawtooth',130,870,.21,.063);note('sine',311,73,.22,.38);break;
      case 'star':{
        const f=hz([74,78,81][Math.min(n,2)]);
        note('sine',f,0,.22,.35);note('triangle',f*1.5,0,.35,.19,.058);break;
      }
      case 'tear':shh(1650,.16,.59);note('triangle',410,75,.12,.18);break;
      case 'wall':note('triangle',175,46,.18,.27);break;
      case 'win':
        shh(2100,.37,.69);note('sine',810,45,.26,.58);
        chord([62,66,69,74,78,81,86],.075,.21);
        note('square',hz(74),0,.6,.097,.48);break;
      case 'miss':note('triangle',380,97,.32,.24);break;
      case 'lose':chord([65,62,60,55],.12,.19);break;
      case 'shield':note('square',234,109,.2,.12);shh(400,.18,.3);break;
      case 'disc':shh(2100,.19,.31);note('sawtooth',715,133,.16,.086);note('sawtooth',182,567,.16,.063,.11);break;
      case 'can':shh(6200,.57,.55);note('sine',380,1050,.21,.21);break;
      case 'gate':chord([63,70,75,82],.04,.13,'sine');break;
      case 'peel':note('triangle',237,1203,.28,.22);break;
      default:shh(882,.27,.49);note('sine',228,36,.23,.54);note('sawtooth',97,39,.14,.09);
    }
  }
  const patterns=[
    [0,null,4,7,null,9,7,null,12,null,11,7,null,4,2,null],
    [7,9,null,4,7,null,12,null,16,14,12,null,9,null,4,null],
    [0,12,null,7,9,null,7,4,null,2,4,null,7,null,11,9],
    [12,null,7,null,4,9,null,11,null,16,14,null,7,null,2,null],
    [0,null,0,7,null,4,7,null,12,null,7,4,null,2,4,7],
    [9,12,7,null,4,7,9,12,null,14,11,null,7,4,2,null]
  ];
  function tick() {
    if(!ac||!enabled||!music||paused||document.hidden||ac.state!=='running')return;
    const now=ac.currentTime;
    if(when<now-.09)when=now+.012;
    const d=30/[115,124,128,107,133,138][stage];
    while(when<now+.086) {
      const lag=Math.max(.001,when-now),k=step%16,bar=Math.floor(step/16)%4;
      const root=[38,41,43,36,40,42][stage]+[0,-3,2,-5][bar];
      if(k%4===0||k===11)note('sine',138,42,.24,.23,lag);
      if(k%4===2){shh(2200,.17,.086,lag);note('triangle',161,89,.13,.091,lag)}
      if(k%2||stage===2)shh(8200,.069,k%4===1?.049:.027,lag);
      if([0,3,4,6,8,9,12,14].includes(k))note('triangle',hz(root+(k%4?12:0)),0,.26,.16,lag);
      const n=patterns[stage][k];
      if(n!==null)note(stage===3?'sine':'triangle',hz(root+24+n),0,.22,.06,lag+.012);
      if(k%4===1)for(const off of [12,16,19])note('square',hz(root+off),0,.13,.012,lag);
      step++;when+=d;
    }
  }
  function configure(on,tune) {
    enabled=on;music=tune;
    if(master)master.gain.setTargetAtTime(on?.55:0,ac.currentTime,.015);
  }
  function level(i){stage=i;step=0;when=0}
  function pause(on){paused=on}
  return {unlock,effect,tick,configure,level,pause};
})();
