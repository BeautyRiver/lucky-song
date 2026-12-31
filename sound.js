/* Machine sounds are synthesised here. The three bell notes are the channel's own motif (C#, G#, C#).
   Songs run through two <audio> elements, so one can fade away while the next one is already starting. */
const Sound=(()=>{
  const motif=[0,7,12].map(n=>277.18263*2**(n/12));
  let ctx=null,master,fx,music,analyser,noise,enabled=true;
  const samples={};

  function build(){
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine)return null;
    try{ctx=new Engine({latencyHint:'interactive'});}catch{return null;}
    try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-10;limiter.ratio.value=10;limiter.attack.value=.002;limiter.release.value=.14;
    // Rounds off the last peaks when song and effects meet, so nothing crackles.
    const soft=ctx.createWaveShaper(), curve=new Float32Array(2049);
    for(let i=0;i<2049;i++){const x=(i-1024)/1024*1.6, a=Math.abs(x);curve[i]=Math.sign(x)*(a<.7?a:.7+.27*Math.tanh((a-.7)/.27));}
    soft.curve=curve;
    const trimIn=ctx.createGain();trimIn.gain.value=1/1.6;
    master=ctx.createGain();master.gain.value=enabled?1:0;
    master.connect(trimIn).connect(soft).connect(ctx.destination);
    // Only the machine's own noises are limited. The song keeps its own dynamics.
    fx=ctx.createGain();fx.gain.value=.62;fx.connect(limiter).connect(master);
    music=ctx.createGain();   // Both decks meet here.
    analyser=ctx.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.5;
    analyser.minDecibels=-82;analyser.maxDecibels=-14;
    music.connect(analyser).connect(master);
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    for(const [name,url] of Object.entries(window.BRAND_FX||{}))
      fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{samples[name]=b;}).catch(()=>{});
    return ctx;
  }
  function unlock(){
    prime();
    if(!ctx&&!build())return Promise.resolve(false);
    if(ctx.state!=='running')return ctx.resume().then(()=>true,()=>false);
    return Promise.resolve(true);
  }
  const live=()=>ctx&&ctx.state==='running';
  const now=()=>ctx?ctx.currentTime:performance.now()/1000;
  function envelope(t,v,a,d){
    const g=ctx.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);
    g.gain.exponentialRampToValueAtTime(.0001,t+a+d);
    g.connect(fx);
    return g;
  }
  function tone(t,{f,to=f,type='sine',v=.2,a=.004,d=.2}){
    if(!live())return;
    const o=ctx.createOscillator();
    o.type=type;o.frequency.setValueAtTime(f,t);
    if(to!==f)o.frequency.exponentialRampToValueAtTime(to,t+a+d);
    o.connect(envelope(t,v,a,d));o.start(t);o.stop(t+a+d+.03);
  }
  function hiss(t,{f=1800,to=f,q=.8,v=.3,a=.002,d=.05,type='bandpass'}){
    if(!live())return;
    const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    s.buffer=noise;s.loop=true;
    filter.type=type;filter.Q.value=q;filter.frequency.setValueAtTime(f,t);
    if(to!==f)filter.frequency.exponentialRampToValueAtTime(to,t+a+d);
    s.connect(filter).connect(envelope(t,v,a,d));
    s.start(t,Math.random()*.7);s.stop(t+a+d+.03);
  }
  function sample(name,v=.9,t=now()){
    if(!live()||!samples[name])return false;
    const s=ctx.createBufferSource(),g=ctx.createGain();
    s.buffer=samples[name];g.gain.value=v;s.connect(g).connect(fx);s.start(t);
    return true;
  }
  const tone1=(t,f)=>tone(t,{f,type:'square',v:.15,d:.13});
  function bell(step,t=now(),v=.26){
    if(!live())return;
    const f=motif[step];
    const carrier=ctx.createOscillator(),mod=ctx.createOscillator(),depth=ctx.createGain();
    carrier.frequency.value=f*2;mod.frequency.value=f*2*1.414;
    depth.gain.setValueAtTime(f*2.6,t);depth.gain.exponentialRampToValueAtTime(f*.02,t+.5);
    mod.connect(depth).connect(carrier.frequency);
    carrier.connect(envelope(t,v,.003,1.15));
    for(const o of [carrier,mod]){o.start(t);o.stop(t+1.3);}
    tone(t,{f,type:'triangle',v:v*.8,d:.7});
    tone(t,{f:f/2,v:v*.7,d:.42});
  }
  const crackle=(t,d,v=.3)=>{
    for(let at=0;at<d;at+=.012+Math.random()*.045)
      hiss(t+at,{f:900+Math.random()*5200,q:.5,v:v*(.35+Math.random()*.65),d:.008+Math.random()*.03});
  };

  // ---- A drum build-up at the song's own tempo, so the machine hands over in time. ----
  const groove={on:false,t0:0,b:.5,level:0,step:0};
  function hit(n,t){
    const {b,level}=groove, beat=n%4===0, half=n%2===0, bar=Math.floor(n/4)%4;
    if(beat)tone(t,{f:level>1?126:104,to:40,v:level>1?.86:.66,a:.002,d:.2});
    if(level>0&&n%4===2)hiss(t,{f:7600,q:.7,v:.12,d:.035});
    if(level>1&&!half)hiss(t,{f:9200,q:.7,v:.06,d:.02});
    if(level>1&&beat&&bar%2===1){hiss(t,{f:1900,q:.6,v:.2,d:.1});tone(t,{f:210,to:150,type:'triangle',v:.13,d:.08});}
    if(level>2)hiss(t,{f:2300+(n%16)*160,q:.8,v:.045+(n%16)*.007,d:.03});
    if(half||level>1){
      const root=69.2957*(level>2?2**(5/12):level>1?2**(3/12):1);
      const o=ctx.createOscillator(),filter=ctx.createBiquadFilter();
      o.type='sawtooth';o.frequency.value=half?root:root*2;
      filter.type='lowpass';filter.Q.value=5;
      filter.frequency.setValueAtTime(260+level*230,t);filter.frequency.exponentialRampToValueAtTime(90,t+b*.24);
      o.connect(filter).connect(envelope(t,.22+level*.045,.004,b*.24));o.start(t);o.stop(t+b*.3);
    }
  }
  function pump(){
    if(!groove.on||!live()||document.hidden)return;
    const ahead=ctx.currentTime+.13;
    while(true){
      const t=groove.t0+groove.step*groove.b/4;
      if(t>ahead)break;
      if(t>ctx.currentTime-.03)hit(groove.step,Math.max(t,ctx.currentTime));
      groove.step++;
    }
  }
  setInterval(pump,30);

  // ---- The song. ----
  const decks=[0,1].map(()=>{
    const player=new Audio();
    player.crossOrigin='anonymous';player.preload='auto';
    player.setAttribute('playsinline','');
    return {player,gain:null,trim:1,ramp:{a:0,b:0,t0:0,t1:0,bend:1},fading:0,stopping:0,
      loops:0,last:0,tail:0,ending:false,over:false,leaving:false};
  });
  let deck=decks[0],token=0,state='empty',wanted=false,swell=.02,primed=false;
  const listeners=new Set();
  const report=type=>{for(const f of listeners)f(type);};
  for(const d of decks)for(const type of ['play','pause','ended','error','playing'])d.player.addEventListener(type,()=>{
    if(d!==deck||state==='arming')return;
    if(type==='ended')d.over=true;
    report(type);
  });
  // iPhones let an element start later on its own only if it was touched inside a tap.
  function prime(){
    if(primed)return;
    primed=true;
    for(const d of decks)if(!d.player.hasAttribute('src'))d.player.load();
  }
  function wire(){
    if(!ctx)return;
    for(const d of decks)if(!d.gain)try{
      const g=ctx.createGain();g.gain.value=0;
      ctx.createMediaElementSource(d.player).connect(g).connect(music);
      d.gain=g;
    }catch{}
  }
  // Volume of a deck. Every change starts from wherever the last one has got to.
  // A bend of about 1.5 makes a rise sound even to the ear, and lets a fall die away instead of dropping.
  const levelAt=(t,d=deck)=>{
    const {a,b,t0,t1,bend}=d.ramp, u=t1>t0?Math.max(0,Math.min(1,(t-t0)/(t1-t0))):1;
    return b<a?b+(a-b)*(1-u)**bend:a+(b-a)*u**bend;
  };
  function loud(v,seconds=.03,{from=null,bend=1,on=deck}={}){
    const t=now();
    on.ramp={a:from===null?levelAt(t,on):from*on.trim,b:v*on.trim,t0:t,t1:t+Math.max(.005,seconds),bend};
    clearInterval(on.fading);
    const {t1}=on.ramp;
    if(on.gain){
      const g=on.gain.gain, steps=bend===1?1:16;
      g.cancelScheduledValues(t);g.setValueAtTime(on.ramp.a,t);
      for(let i=1;i<=steps;i++){const at=t+(t1-t)*i/steps;g.linearRampToValueAtTime(levelAt(at,on),at);}
      return;
    }
    const step=()=>{const at=now();on.player.volume=Math.max(0,Math.min(1,levelAt(at,on)));if(at>=t1)clearInterval(on.fading);};
    step();on.fading=setInterval(step,40);
  }
  // A long swell starts at a whisper. A short one only takes the edge off.
  const grow=()=>swell>.5?loud(1,swell,{from:.1,bend:1.5}):loud(1,swell,{from:0});

  // A short tune repeats until half a minute is full. Time and seeking count in that whole length.
  const length=(d=deck)=>Number.isFinite(d.player.duration)&&d.player.duration>0?d.player.duration:30;
  const whole=(d=deck)=>d.player.loop?Math.max(30,length(d)):length(d);
  const played=(d=deck)=>(d.player.currentTime||0)+d.loops*length(d);
  // Most previews are cut off at full volume. Here every song dies away over its last seconds.
  const TAIL=4.6;
  function watch(){
    const d=deck,{player}=d;
    if(state!=='playing'||player.paused||d.leaving)return;
    if(player.loop&&player.currentTime<d.last-.6)d.loops++;
    d.last=player.currentTime;
    const left=whole(d)-played(d);
    if(player.loop&&left<.06){d.over=true;player.pause();report('ended');return;}
    if(!d.ending&&left<d.tail){d.ending=true;loud(0,Math.max(.1,left-.12),{bend:1.8});}
  }
  setInterval(watch,50);
  function seek(p){
    const d=deck, n=length(d), at=Math.max(0,Math.min(whole(d)-.4,p*whole(d)));
    d.loops=d.player.loop?Math.floor(at/n):0;d.last=0;d.over=d.ending=false;
    try{d.player.currentTime=at-d.loops*n;}catch{}
  }

  // Call inside a tap. The song starts silently, then waits at 0 for its cue.
  // If the cue came while it was still loading, it simply starts as soon as it can.
  function arm(url,gain=0){
    const mine=++token, d=deck, {player}=d;
    clearTimeout(d.stopping);
    Object.assign(d,{trim:10**(gain/20),loops:0,last:0,tail:TAIL,ending:false,over:false,leaving:false});
    state='arming';
    wire();loud(0,.001);
    player.src=url;
    player.muted=!d.gain&&!enabled;
    const ready=new Promise(resolve=>{
      const finish=ok=>{
        if(mine!==token)return resolve(false);
        if(ok){
          if(!wanted)player.pause();
          try{player.currentTime=0;}catch{}
        }
        state=!ok?'failed':wanted?'playing':'armed';
        if(ok&&wanted){grow();report('play');}
        resolve(ok);
      };
      const p=player.play();
      if(p&&p.then)p.then(()=>finish(true),()=>finish(false));
      else finish(true);
    });
    return ready;
  }
  // seconds: how long the song takes to reach its full volume.
  async function cue(seconds=.02){
    const mine=token, d=deck;
    wanted=true;swell=seconds;
    if(state!=='armed'&&state!=='playing')return false;
    clearTimeout(d.stopping);
    state='playing';d.leaving=false;
    loud(0,.001);
    try{await d.player.play();}
    catch{if(mine===token)state='blocked';return false;}
    if(mine!==token)return false;
    grow();   // Counted from the first sound, not from the tap.
    return true;
  }
  function pause(fade=.35){
    const d=deck;
    if(d.player.paused||d.leaving)return;
    d.leaving=true;
    loud(0,fade,{bend:1.6});
    clearTimeout(d.stopping);
    d.stopping=setTimeout(()=>{if(d===deck)d.player.pause();},fade*1000+20);
    report('pause');   // The button answers at once. The sound takes a moment longer.
  }
  function resume(){
    const d=deck,{player}=d;
    clearTimeout(d.stopping);
    const again=d.over||player.ended||whole(d)-played(d)<.1;
    if(again)seek(0);
    const left=whole(d)-played(d);
    // Close to the end there is only time for a shorter goodbye.
    Object.assign(d,{leaving:false,over:false,ending:false,tail:Math.min(TAIL,Math.max(.5,(left-.6)*.7))});
    state='playing';
    if(again)loud(1,2.6,{from:.1,bend:1.5});else loud(1,.5);
    return player.play().then(()=>true,()=>false);
  }
  function clear(d){
    clearTimeout(d.stopping);clearInterval(d.fading);
    d.ending=d.over=false;
    d.player.pause();
    if(d.player.hasAttribute('src')){d.player.removeAttribute('src');d.player.load();}
  }
  // The song that is on fades away on its own deck. Whatever comes next gets the other one.
  function drop(fade=.9){
    token++;wanted=false;
    if(state==='empty')return;
    const old=deck, heard=!old.player.paused&&levelAt(now(),old)>.002;
    state='empty';
    deck=decks[old===decks[0]?1:0];
    clear(deck);
    if(!heard||!fade){clear(old);return;}
    loud(0,fade,{bend:1.8,on:old});
    old.stopping=setTimeout(()=>clear(old),fade*1000+60);
  }
  const spectrum=new Uint8Array(512);
  function energy(){
    if(!deck.gain||deck.player.paused)return {bass:0,all:0};
    analyser.getByteFrequencyData(spectrum);
    let bass=0,all=0;
    for(let i=1;i<5;i++)bass+=spectrum[i];
    for(let i=2;i<160;i++)all+=spectrum[i];
    return {bass:bass/4/255,all:all/158/255};
  }
  // How far a singing mouth opens, 0 to 1: the middle of the spectrum against its own recent level.
  let usualVoice=.4;
  function voice(){
    if(!deck.gain||deck.player.paused)return null;
    analyser.getByteFrequencyData(spectrum);
    let v=0;
    for(let i=7;i<64;i++)v+=spectrum[i];
    v/=57*255;
    usualVoice+=(v-usualVoice)*.03;
    const full=Math.min(1,levelAt(now())/deck.trim);
    return Math.max(0,Math.min(1,.42+(v-usualVoice)*6))*(.35+.65*full)*Math.min(1,v*6);
  }
  // n strength values from low to high notes. Without a live song they fall back to a soft wave.
  const held=new Float32Array(32), usual=new Float32Array(32).fill(.5);
  function bands(n){
    const on=deck.gain&&!deck.player.paused;
    if(on)analyser.getByteFrequencyData(spectrum);
    const out=[];
    for(let i=0;i<n;i++){
      let v;
      if(on){
        const a=Math.floor(2*Math.pow(110,i/n)), b=Math.max(a+1,Math.floor(2*Math.pow(110,(i+1)/n)));
        let top=0;
        for(let k=a;k<b;k++)top=Math.max(top,spectrum[k]);
        // Show each band against its own recent level, or loud masters stay flat.
        const x=top/255;
        usual[i]+=(x-usual[i])*.02;
        v=x<.02?0:Math.max(0,.42+(x-usual[i])*3.4);
      }else v=.35+.25*Math.sin(performance.now()/180+i*1.7);
      held[i]=Math.max(v,held[i]*.84);
      out.push(Math.min(1,held[i]));
    }
    return out;
  }
  const api={
    unlock,now,live,bands,bell,sample,crackle,energy,voice,
    get enabled(){return enabled;},
    set enabled(v){enabled=v;if(master)master.gain.setTargetAtTime(v?1:0,ctx.currentTime,.02);for(const d of decks)if(!d.gain)d.player.muted=!v;},
    press(){const t=now();hiss(t,{f:2600,v:.22,d:.03});tone(t,{f:554.4,type:'square',v:.05,d:.05});tone(t+.055,{f:831.6,type:'square',v:.05,d:.1});},
    lever(){const t=now();for(let i=0;i<7;i++)hiss(t+i*.022,{f:1500+i*190,v:.12,d:.012});tone(t+.17,{f:150,to:60,v:.5,d:.16});hiss(t+.17,{f:900,v:.3,d:.05});},
    spin(){const t=now();hiss(t,{f:300,to:2600,q:.7,v:.16,a:.2,d:.3});},
    tick(v=1){hiss(now(),{f:3400,q:1.6,v:.05*v,d:.009});tone(now(),{f:1240,to:820,type:'square',v:.014*v,d:.014});},
    lock(step,t=now()){tone(t,{f:168,to:44,v:.8,a:.002,d:.24});hiss(t,{f:1400,q:.5,v:.42,d:.055});hiss(t,{f:5200,q:.6,v:.14,d:.03});bell(step,t);},
    miss(){const t=now();tone(t,{f:220,to:104,type:'sawtooth',v:.13,d:.42});tone(t,{f:120,to:48,v:.5,d:.22});hiss(t,{f:800,v:.24,d:.06});},
    heart(t=now()){tone(t,{f:74,to:38,v:.8,a:.006,d:.17});tone(t+.19,{f:62,to:34,v:.55,a:.006,d:.2});},
    // A rising chord for the fortune. Each colour has its own last note and shimmer.
    fanfare(mood,big=false,t=now()){
      const chord=mood==='fear'?[0,3,7,12,15,19]:mood==='crush'?[0,4,9,12,16,21]:[0,4,7,12,16,19];
      const run=big?[...chord,...chord.map(n=>n+12)]:chord, step=big?.05:.058;
      run.forEach((n,i)=>{
        const f=277.18263*2**(n/12);
        tone1(t+i*step,f);
        if(i%2===0)tone(t+i*step,{f:f*2,type:'triangle',v:.16,d:.18});
      });
      const end=t+run.length*step;
      for(const n of chord.slice(1,5)){
        const f=277.18263*2**((n+(big?12:0))/12);
        for(let k=0;k<(big?9:6);k++)tone(end+k*.085,{f:f*(k%2?1:1.004),type:'square',v:.085*(1-k/(big?11:8)),d:.085});
      }
      for(let i=0;i<(big?26:14);i++)
        tone(end+.06+i*.055+Math.random()*.03,{f:1108.73*2**([0,7,12,16,19,24][Math.floor(Math.random()*6)]/12),type:'triangle',v:.1*(1-i/(big?32:20)),d:.1});
    },
    powerdown(t=now()){tone(t,{f:1500,to:46,type:'triangle',v:.24,d:.42});hiss(t,{f:6200,to:260,q:.6,v:.14,d:.34});tone(t,{f:96,to:30,v:.6,d:.3});},
    relay(t=now()){hiss(t,{f:2100,q:.9,v:.2,d:.018});tone(t,{f:92,to:60,v:.24,d:.05});},
    riser(d,v=1,t=now()){hiss(t,{f:280,to:7600,q:1.1,v:.2*v,a:d*.94,d:.05});tone(t,{f:104,to:416,type:'sawtooth',v:.055*v,a:d*.94,d:.05});},
    boom(t=now()){tone(t,{f:104,to:28,v:.95,a:.002,d:.7});hiss(t,{f:420,to:90,q:.4,v:.3,d:.3});},
    stamp(v=1,t=now()){tone(t,{f:150,to:52,v:.6*v,a:.002,d:.13});hiss(t,{f:1700,q:.5,v:.26*v,d:.04});},
    // The TV talks in tiny chirps.
    peep(mood='happy'){
      const t=now(), say=(at,f,to,d,v=.07)=>tone(t+at,{f,to,type:'square',v,a:.006,d});
      if(mood==='happy'){say(0,1108.7,1318.5,.05);say(.075,1661.2,1760,.08);}
      else if(mood==='wow')say(0,880,1760,.11);
      else if(mood==='worry'){say(0,740,659.3,.09);say(.13,659.3,554.4,.13);}
      else if(mood==='ouch')say(0,1480,494,.13,.08);
      else if(mood==='shout'){say(0,988,1318.5,.06,.09);say(.08,1318.5,880,.14,.09);}
      else if(mood==='yawn')say(0,494,392,.3,.04);
    },
    // The year is over: the channel's three notes backwards, very softly.
    goodnight(t=now()){[2,1,0].forEach((n,i)=>{tone(t+i*.21,{f:motif[n]*2,type:'triangle',v:.085-.012*i,a:.012,d:.55+.35*i});tone(t+i*.21,{f:motif[n]*4,v:.022,a:.008,d:.4});});},
    // The lights sink: a low, falling hum without a click.
    dim(t=now()){tone(t,{f:277.18,to:92.5,type:'triangle',v:.13,a:.09,d:.72});tone(t,{f:138.59,to:46.25,v:.16,a:.12,d:.8});},
    // The picture flies off into its new frame.
    swoop(d=.45,t=now()){hiss(t,{f:420,to:2600,q:1.1,v:.075,a:d*.6,d:d*.5});tone(t,{f:277.18,to:554.37,type:'triangle',v:.05,a:d*.5,d:d*.5});},
    // A quick breath in before singing.
    breath(t=now()){hiss(t,{f:700,to:2100,q:1.3,v:.085,a:.34,d:.07});},
    // The picture comes back on softly.
    dawn(t=now()){[0,7,12,19].forEach((n,i)=>tone(t+i*.09,{f:554.37*2**(n/12),type:'triangle',v:.05,a:.03,d:.5}));},
    type(){hiss(now(),{f:4200,q:2.4,v:.028,d:.008});},
    pop(){tone(now(),{f:620,to:930,type:'triangle',v:.08,d:.06});},
    groove:{
      start(period,t=now()+.05){while(period<.34)period*=2;while(period>.68)period/=2;Object.assign(groove,{on:true,t0:t,b:period,level:0,step:0});return period;},
      level(n){groove.level=n;},
      stop(){groove.on=false;},
      get on(){return groove.on;},
      get beat(){return groove.b;},
      get phase(){return groove.on?Math.max(0,(now()-groove.t0)/groove.b):0;},
      // First subdivision of a beat that is at least `wait` seconds away.
      next(wait,division=2){
        if(!groove.on||!live())return now()+wait;
        const unit=groove.b/division;
        return groove.t0+Math.ceil((now()+wait-groove.t0)/unit)*unit;
      }
    },
    song:{
      arm,cue,pause,resume,drop,seek,
      get player(){return deck.player;},
      on:f=>{listeners.add(f);return ()=>listeners.delete(f);},
      get state(){return state;},
      // 0 to 1: how far the song has grown towards its full volume.
      get level(){return Math.min(1,levelAt(now())/deck.trim);},
      get time(){return deck.player.currentTime||0;},
      get progress(){return Math.min(1,played()/whole());},
      get playing(){return state==='playing'&&!deck.player.paused&&!deck.player.ended&&!deck.leaving;},
      get over(){return deck.over||deck.player.ended;},
      // 0 while the song is on, rising to 1 through its last seconds.
      get ending(){return deck.over?1:deck.ending?Math.max(0,Math.min(1,1-(whole()-played())/deck.tail)):0;}
    }
  };
  // A sound that fails must never stop the show.
  for(const name of ['bell','sample','crackle','press','lever','spin','tick','lock','miss','heart','fanfare','powerdown','relay','riser','dim','swoop','boom','stamp','type','pop','peep','breath','dawn','goodnight']){
    const play=api[name];
    api[name]=(...a)=>{try{return play(...a);}catch(error){console.warn(name,error);}};
  }
  return api;
})();
