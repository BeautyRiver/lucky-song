/* The director. One draw is a short film: reels, fortune, lights out, then the real song growing out of the quiet.
   No picture simply stops. It moves into a frame of the next one, or fades over it.
   The reels stop by themselves. Everything after them can be hurried with a tap.
   Nothing here decides which song was drawn. */
const Show=(()=>{
  const $=selector=>document.querySelector(selector);
  const {themes,special}=Fortunes;
  const s=Stage.state, face=Stage.face, big=Stage.big;
  const root=document.body.classList;
  const tones={
    money:'gold',jackpot:'fear',success:'gold',health:'cozy',happiness:'cozy',exam:'cozy',career:'cozy',travel:'cozy',
    love:'crush',connection:'crush',fame:'crush',reunion:'crush',rainbow:'all',triple:'gold',wild:'fear'
  };
  const faces={fear:'red',cozy:'mint',crush:'pink',gold:'gold',all:'gold'};
  // How the TV looks when a fortune of that colour comes up
  const joy={fear:'wow',gold:'star',cozy:'happy',crush:'love',all:'star'};
  const confetti={fear:['coin','star','bit'],gold:['coin','coin','coin','glint'],cozy:['note','star','glint','bit'],crush:['heart','heart','glint'],all:['star','heart','coin','note']};
  // Money falls, music and hearts float.
  const shower={fear:'rain',gold:'rain',cozy:'rise',crush:'rise',all:'rain'};
  const jolt=ms=>{try{if(Sound.enabled)navigator.vibrate?.(ms);}catch{}};
  const tell=text=>{$('#live').textContent=text;};
  const label=text=>{$('#spin span').textContent=text;};
  let phase='off',draws=0,lastTrick='',scene=0,glow=1;

  // Each phase starts unhurried. A tap finishes what is waiting in the current one only.
  function enter(name){Stage.hurry(false);phase=name;}
  const {tween,wait}=Stage;
  const both=(...jobs)=>Promise.all(jobs);

  // ---------- Power-on ident ----------
  function pose(o){Object.assign(big,{on:true,f:1,y:0,light:1,mood:'calm',shut:0,open:0,sing:false,dx:0,dy:0,pop:0,tone:'fear',levels:null,grid:0,card:0,rays:0,bars:0,mark:0,shine:0,goal:null,leave:0},o);}
  async function boot(){
    enter('boot');
    $('#catch').hidden=false;$('#catch').setAttribute('aria-label','건너뛰기');
    pose({mood:'sleep',light:0,f:.9,y:Math.round(Stage.view.H*.05)});
    s.blackout=0;s.beam=.01;
    const crack=setTimeout(()=>Sound.sample('boot',.95)||Sound.crackle(Sound.now(),.55,.34),70);
    await tween(s,{beam:1},130);
    s.static=1;
    await tween(s,{beam:2},140,'linear');
    s.beam=0;
    big.light=.45;
    await both(tween(s,{static:.5},200,'linear'),tween(big,{light:.7},200));
    s.tear=1;big.mood='wow';
    await both(tween(s,{static:.12},210,'linear'),tween(big,{f:1,light:1,open:.7},230,'back'));
    big.pop=1;big.mark=1;s.tear=.8;s.static=.35;
    Sound.stamp();
    tween(s,{static:0},260);
    tween(big,{shine:1},620,'linear');
    await wait(260);
    big.mood='calm';tween(big,{open:0,dx:-.7},120);await wait(240);
    tween(big,{dx:.7},140);await wait(260);
    big.mood='happy';big.pop=1;Sound.peep('happy');
    tween(big,{dx:0,open:.55},110);await wait(300);
    clearTimeout(crack);
    enter('handover');
    // The picture shrinks until the same face looks out of the machine's own TV.
    Object.assign(s,{dark:0,tube:1,lit:1,snow:0,static:0,wall:0,lampMode:'idle',title:0});
    Object.assign(face,{shut:0,say:0,sing:false,follow:true});
    Stage.feel('calm');Stage.feel('happy',1100);
    Sound.swoop(.5);
    await Stage.settle(Stage.socket(),560);
    face.pop=1;Sound.pop();
    await tween(s,{title:1},380,'back');
    root.remove('off');
    $('#catch').hidden=true;
    label(draws?'다시 뽑기':'올해의 곡 뽑기');
    enter('idle');
  }

  // ---------- Resting machine ----------
  let poked=0,pokeTimer=0;
  const plain=()=>{s.tone=s.room=s.wallTone='fear';};
  // home: a promise while the folded window is still on its way to the TV. The colour of the year stays until then.
  async function rest({home=null}={}){
    const mine=++scene;
    enter('idle');
    root.remove('busy','reveal','shown');
    $('#catch').hidden=true;
    Stage.say('');
    if(big.on)Stage.dissolve(500);
    Object.assign(big,{on:false,goal:null,levels:null,mark:0});
    Stage.beat=null;Stage.onBeat=null;
    Object.assign(s,{beacon:0,press:0,static:0,beam:0,blackout:0});
    Object.assign(face,{follow:true,sing:false,say:0,shut:0});
    Stage.feel('calm');
    label(draws?'다시 뽑기':'올해의 곡 뽑기');
    if(home){
      Stage.feel('happy',1500);
      tween(s,{dim:0},380);
      await home;
      if(mine===scene){
        // The TV shows the face first. Only then the window lets go of it, so there is no dark moment in between.
        s.lit=1;
        await wait(1);await wait(1);
      }
      Result.gone();
    }
    if(mine!==scene)return;
    if(s.tone!=='fear'||s.dark||s.dim||s.wall)Stage.dissolve(900);
    s.tone=s.room='fear';
    Object.assign(s,{win:0,lampMode:'idle',latched:0,rays:0,dark:0,dim:0,tube:1,lit:1,wall:0,title:1,snow:0});
  }
  // The room behind the window when an earlier song is opened from the list.
  function stand(song){
    scene++;
    enter('result');glow=1;
    const tone=tones[song.key];
    clearTimeout(pokeTimer);
    root.add('shown');
    Stage.say('');
    Stage.dissolve(500);
    Stage.setReels([song.key,song.key,song.key]);
    Object.assign(big,{on:false,goal:null,levels:null});
    Stage.beat=null;
    Object.assign(s,{rays:.7,title:0,dark:.42,dim:.35,tube:1,lit:Stage.calm.matches?1:0,wall:1.6,win:1,lampMode:'win',tone,room:tone,wallTone:tone});
    Object.assign(face,{shut:0,follow:true,sing:true});
    Stage.feel(joy[tone]);
  }
  const pokes=[['아야!','ouch'],[['볼은 왜','눌러요?'],'worry'],['버튼은 아래예요','calm'],[['헤헤,','간지러워요'],'happy']];
  function poke(){
    if(phase!=='idle')return;
    const [text,mood]=pokes[poked++%pokes.length];
    Sound.peep(mood==='calm'?'wow':mood);
    s.shake=.3;face.pop=1;face.shiver=mood==='ouch'||mood==='happy'?1.6:0;
    Stage.feel(mood,1250);
    face.follow=mood!=='calm';
    if(mood==='calm')Stage.lookAt(0,1);
    clearTimeout(pokeTimer);
    tween(s,{title:0},90);
    Stage.say(text,{face:'red',scale:mood==='ouch'?3:2,shake:mood==='ouch'?1:0});
    pokeTimer=setTimeout(()=>{if(phase==='idle'){Stage.say('');face.follow=true;tween(s,{title:1},220);}},1300);
  }

  // ---------- Reels ----------
  const reelLook=i=>Stage.lookAt((i-1)*.9,1);
  // Waits until it is time to brake, so that the reel comes to rest exactly on a beat of the drums.
  // after: seconds until the reel may stop at the earliest. slow: how long it brakes.
  async function brake(after,slow){
    const land=Sound.groove.next(after,1);
    await wait(Math.max(0,land-Sound.now()-slow)*1000);
    return Math.min(slow+.2,Math.max(.22,land-Sound.now()));
  }
  function lockIn(i,tone,{strong=false}={}){
    Sound.lock(i);
    if(strong)Sound.boom();
    s.latched=4*(i+1);
    s.shake=strong?1:.45;
    face.pop=1;
    if(strong){face.sing=false;Stage.feel(joy[tone]);}
    else Stage.feel(i?'wow':'happy',i?0:620);
    jolt(strong?[24,30,60]:18);
    if(i===0){
      // The first symbol already gives the colour of the year away.
      if(s.tone!==tone){Stage.dissolve(220);s.tear=.55;}
      s.tone=s.wallTone=s.room=tone;
    }
    // Every stop wakes more of the sets on the wall. Wide screens have more of them.
    s.wall=(Stage.view.W>300?[.52,.95,1.6]:[.36,.72,1.4])[i];
    Stage.burst({x:Stage.view.ox+[40,88,136][i],y:Stage.view.oy+155,count:strong?26:12,tone,power:.55,kinds:['bit'],up:.4});
  }
  function pickTrick(){
    const options=['snap','snap','crawl','crawl','rewind','dark'].filter(k=>k!==lastTrick);
    // The first draw of the year always gets a held breath.
    const list=draws?options:options.filter(k=>k==='crawl'||k==='rewind');
    return lastTrick=list[Math.floor(Math.random()*list.length)];
  }
  // Three reels, left to right, all by themselves. The third one takes its time.
  async function reels(shown,tone,name){
    const ink=faces[tone], pace=draws?.7:1;
    label('두구두구');
    Stage.say(draws?again():'올해의 운세는…',{face:'cream',scale:2});
    reelLook(0);
    await Stage.halt(0,shown,{seconds:await brake(1.7*pace,.62)});
    lockIn(0,tone);Sound.groove.level(1);
    Stage.say(name+'?',{face:ink,scale:3});tell('첫 번째 릴, '+name);

    reelLook(1);
    await Stage.halt(1,shown,{seconds:await brake(1.3*pace,.62)});
    lockIn(1,tone);Sound.groove.level(2);
    Stage.say('하나 남았다!',{face:ink,scale:2,shake:1});tell('두 번째 릴도 '+name);
    s.beacon=1;

    reelLook(2);
    Sound.groove.level(3);
    await wait(1500*pace);
    label('…');
    await last(shown,tone,pickTrick());
    lockIn(2,tone,{strong:true});
    Sound.groove.stop();
  }
  // Four ways to land the last reel. In three of them the TV can hardly watch.
  async function last(shown,tone,trick){
    if(trick==='snap'){
      Stage.say('');Stage.feel('o');
      await Stage.halt(2,shown,{seconds:await brake(1,.95)});
      return;
    }
    if(trick==='dark'){
      Sound.groove.stop();Sound.dim();
      Stage.say('');
      s.beacon=0;s.lampMode='hold';s.wall=0;
      face.sing=false;face.say=0;
      // The lights sink, and the TV does not like the dark.
      Stage.feel('worry');
      tween(s,{dark:1},520,'both');tween(s,{lit:.34},620,'both');
      const reel=Stage.halt(2,shown,{mode:'dark',seconds:1.9});
      await wait(700);
      Sound.heart();Sound.peep('worry');
      await wait(640);
      Sound.heart();
      await reel;
      Sound.relay();
      s.lampMode='chase';s.beacon=1;
      Stage.flash(.4);
      tween(s,{dark:0,lit:1},140);
      return;
    }
    const near=()=>{
      // It stopped on the wrong picture.
      Sound.groove.stop();
      Sound.miss();
      face.sing=false;face.say=0;
      Stage.feel('worry');
      s.wall=Stage.view.W>300?.95:.72;
      Stage.say(trick==='rewind'?'어?':'설마…',{face:'cream',scale:3});
      if(trick==='rewind')setTimeout(()=>{
        // The TV calls it back, and the reel turns round.
        if(phase!=='reels')return;
        Stage.say('돌아와!',{face:'red',scale:3,shake:2});
        Stage.feel('shout');face.say=1;face.pop=1;face.shiver=1.5;
        Sound.peep('shout');s.tear=.7;s.shake=.5;Sound.crackle(Sound.now(),.24,.24);
      },480);
      else setTimeout(()=>{
        // It cannot look, then peeks.
        if(phase!=='reels')return;
        Stage.feel('ouch');Sound.heart();
        setTimeout(()=>{if(phase==='reels')Stage.feel('wow');},330);
      },110);
    };
    Stage.say('천천히…',{face:faces[tone],scale:2});
    Stage.feel('o');
    await Stage.halt(2,shown,{mode:trick,onBeat:near});
  }
  const again=()=>['또요?',['이번엔','진짜죠?'],['첫 곡은','그대로인데요?'],'저야 좋아요'][(draws-1)%4];

  // ---------- The fortune ----------
  async function fate(song,{hidden,normal}){
    enter('fate');
    $('#catch').hidden=false;$('#catch').setAttribute('aria-label','건너뛰기');
    $('#catch').focus({preventScroll:true});
    const name=themes[song.key][0], tone=tones[song.key], genre=tone==='all'?'cozy':tone==='gold'?'fear':tone;
    label('당첨!');
    if(hidden){
      // Everything looks normal for a moment. Then the program breaks.
      Stage.flash(.4);
      Stage.say(themes[normal][0]+'!',{face:faces[tones[normal]],scale:3});
      s.win=1;s.lampMode='win';
      await wait(620);
      s.win=0;s.lampMode='hold';s.latched=0;s.beacon=0;s.wall=0;
      Sound.powerdown();
      s.tear=1.6;s.snow=1;face.say=0;Stage.feel('worry');
      tween(s,{dark:.55},140);
      Stage.say('');
      await wait(380);
      for(let i=0;i<3;i++){
        s.tear=1.1;s.shake=.6;
        Sound.crackle(Sound.now(),.13,.34);Sound.bell(i);
        Stage.swap(i,song.key);
        await wait(210);
      }
      s.tone=tone;s.room=s.wallTone=tone;s.snow=0;s.dark=0;
      s.wall=1.6;
    }
    s.win=1;s.lampMode='win';s.beacon=1;
    s.shake=1;s.rays=1;
    Object.assign(face,{pop:1,follow:false,sing:false,say:1});
    Stage.feel(joy[tone]);Stage.lookAt(0,0);
    Stage.flash(hidden?.7:.45,tone==='cozy'?'#dffff2':tone==='crush'?'#ffe3ea':'#fff0c8');
    Sound.sample(genre,1.2);Sound.fanfare(tone,hidden,Sound.now()+.1);
    const ink=faces[tone];
    Stage.say(hidden?[{text:'HIDDEN',face:'cream',scale:2},{text:name,face:ink,scale:3}]:name+'!',{face:ink,scale:4,shake:2});
    tell((hidden?'히든 운세, ':'')+name+' 당첨');
    Stage.burst({count:hidden?90:60,tone,kinds:confetti[tone],power:1.15});
    Stage.burst({count:hidden?110:60,tone,kinds:confetti[tone],style:shower[tone],over:hidden?1.6:1.1});
    if(hidden)jolt([30,40,30,40,90]);
    await wait(260);
    Stage.caption.shake=0;face.say=.7;
    if(hidden)Stage.burst({count:60,tone,kinds:confetti[tone],power:1.2,y:Stage.view.oy+60});
    await wait(hidden?1700:1250);
  }

  // ---------- Lights out ----------
  async function hush(tone,short,ready){
    enter('hush');
    root.add('reveal');
    s.win=0;s.beacon=0;s.lampMode='off';
    tween(s,{rays:0},420);Stage.clear();
    Sound.dim();
    Stage.say(['그럼,',short?'이번 곡은…':'올해의 곡은…'],{face:'cream',scale:2});
    s.wall=0;
    Stage.feel('calm');face.say=0;Stage.lookAt(0,0);
    tween(s,{dark:1},620,'both');
    await wait(short?460:860);
    // One breath in before it sings
    Stage.feel('o');face.say=.95;face.pop=.8;Sound.breath();
    await wait(short?360:470);
    // It closes its eyes and turns its own light down. The song grows out of this quiet.
    Stage.say('');face.say=0;Stage.feel('sleep');
    await tween(s,{lit:.1},short?420:640,'both');
    await wait(short?60:200);
    // On a slow line the dark lasts longer, and only a heart is heard.
    let set=!ready;
    ready?.then(()=>{set=true;});
    await wait(1);
    for(let n=0;n<7&&!set&&!Stage.hurrying;n++){Sound.heart();await Stage.until(()=>set,900);}
  }

  // ---------- The song ----------
  function clockFor(song){
    // Beats of the real recording. Falls back to the stage clock when no sound can play.
    const beat=song.preview?song.preview.period:.5, first=song.preview&&!song.own?song.preview.first:0;
    const started=Stage.clock;
    const running=()=>Sound.song.state==='playing'&&!Sound.song.player.paused;
    const time=()=>running()?Sound.song.time:Stage.clock-started;
    const period=beat<.36?beat*2:beat>.95?beat/2:beat;
    return {
      period,time,
      index:()=>Math.floor((time()-first)/period),
      phase:()=>Math.max(0,(time()-first)/period),
      after(seconds){
        const n=Math.ceil((seconds-first)/period-.02), at=first+n*period;
        return ()=>time()>=at-.012;
      }
    };
  }
  // Sound and light grow together: a hum with closed eyes first, a full stage at the end.
  async function drop(song,tone,short){
    enter('drop');
    const {W}=Stage.view, at=Stage.closeUp();
    const rise=short?4.5:6;
    Stage.dissolve(620);
    pose({tone,light:.05,f:.82,mood:'sleep',sing:true,
      levels:song.art?Stage.levelsFrom(song.art):Stage.levelsFromSymbol(song.key,tone)});
    const started=Sound.song.cue(rise);
    await Promise.race([started,wait(900)]);
    const clock=clockFor(song);
    Stage.beat=()=>clock.phase();
    Sound.dawn();
    tween(big,{light:.6,f:.9},short?500:1000,'out');
    let beat=clock.index(), loud=0;
    const pulse=()=>{
      const n=clock.index();
      loud=Math.max(.2,Math.min(1,(Stage.clock-from)/rise));
      if(n===beat)return;
      beat=n;
      big.pop=(.35+.65*loud)*(.65+Sound.energy().bass*.5);
      Stage.burst({x:W/2,y:at.y,count:loud>.5?3:loud>.3?2:1,tone,kinds:tone==='crush'?['note','heart']:['note'],style:'sing',power:.7+loud*.7});
      if(loud>.6)s.shake=Math.max(s.shake,.14);
    };
    const from=Stage.clock;
    Stage.onBeat=pulse;
    tell('노래가 시작됐어요');
    await Stage.until(clock.after(short?.2:.7),900);
    // It opens its eyes and brings up a record.
    big.mood='calm';big.pop=1;
    tween(big,{card:1},460,'back');tween(big,{dy:1},220);
    Sound.pop();
    const quiz=short?null:setTimeout(()=>{if(phase==='drop')Stage.say('무슨 노래게요?',{face:'cream',scale:2,low:true});},420);
    const steps=short?[.65,1.1,1.55]:[1.5,2.35,3.2];
    for(let i=0;i<steps.length;i++){
      await Stage.until(clock.after(steps[i]),1600);
      // Late artwork is swapped in as soon as it arrives.
      if(song.art&&!song.artUsed){big.levels=Stage.levelsFrom(song.art);song.artUsed=true;}
      big.grid=i+1;big.pop=1;
      Sound.pop();
      tween(big,{light:[.76,.9,1][i],f:[.95,1,1.04][i],rays:[.3,.65,1][i],bars:[.35,.7,1][i]},360);
      if(i===1){big.mood=joy[tone]==='happy'?'calm':'wow';tween(big,{dy:.2},200);}
      if(i===2){big.mood=joy[tone];tween(big,{dy:0},160);Stage.burst({x:W/2,y:at.y,count:30,tone,kinds:confetti[tone],power:1.05});}
    }
    await Stage.until(clock.after(short?2.05:4.15),1700);
    clearTimeout(quiz);
    Stage.say('');
    big.grid=4;
    Stage.onBeat=null;
    return clock;
  }

  // ---------- The answer window ----------
  async function answer(song,tone,clock,details){
    enter('answer');glow=1;
    const mine=scene, left=()=>mine!==scene;
    root.add('shown');root.remove('busy');
    s.blackout=0;
    Stage.beat=()=>clock.phase();
    // The singer is in one place at a time: the TV stays dark until the window closes.
    Object.assign(s,{rays:.7,dark:.42,tube:1,lit:Stage.calm.matches?1:0,wall:1.6,win:1,lampMode:'win',tone,room:tone,wallTone:tone,title:0,dim:.35});
    Object.assign(face,{shut:0,follow:true,sing:true});
    Stage.feel(joy[tone]);
    // The singer moves into the head of the answer window and lands there on the next beat.
    const ride=clock.period<.42?clock.period*2:clock.period;
    Result.show(song,{...details,staged:true});
    Sound.riser(ride*.92,.36);
    await Stage.settle(Result.head(),ride*1000);
    if(left())return;
    big.levels=null;
    Result.land();
    Sound.stamp(.4);jolt(40);
    Stage.burst({x:Stage.view.W/2,y:Stage.view.H*.3,count:24,tone,kinds:confetti[tone],power:.9});
    Result.reveal(Result.late.who);
    tell('');
    const next=clock.time();
    await Stage.until(clock.after(next+clock.period*1.5),1500);
    if(left())return;
    Result.reveal(Result.late.fate);Sound.stamp(.4);
    await Stage.until(clock.after(next+clock.period*2.6),1200);
    if(left())return;
    await Result.type();
    if(left())return;
    Result.reveal(Result.late.go);Result.reveal(Result.late.more);
    Result.finish();
    enter('result');
  }

  /* song: the drawn song with key, preview, art. Returns when the result window is ready. */
  async function run(song,{preview=false,details={},short=false,via='button'}={}){
    if(phase!=='idle')return false;
    enter('reels');
    scene++;
    if(s.tone!=='fear'||s.dark||s.dim)Stage.dissolve(360);
    plain();
    Object.assign(s,{dark:0,dim:0,tube:1,lit:1,wall:0,rays:0,snow:0});
    const hidden=special(song.key);
    const usual=Object.keys(themes).filter(k=>!special(k));
    const shown=hidden?usual[Math.floor(Math.random()*usual.length)]:song.key;
    const tone=tones[shown];
    root.add('busy');
    clearTimeout(pokeTimer);
    Sound.unlock();
    if(via==='lever')Sound.lever();else Sound.press();
    Sound.spin();
    s.press=1;tween(s,{press:0},170);
    tween(s,{title:0},140,'in');
    s.lampMode='chase';s.latched=0;s.win=0;
    tween(s,{pull:1},via==='lever'?60:150).then(()=>tween(s,{pull:0},340,'back'));
    Object.assign(face,{follow:false,sing:true,say:0,pop:1});
    Stage.feel('calm');Stage.feel('wow',560);Stage.lookAt(0,.4);
    s.shake=.4;
    Stage.spinUp();
    const name=themes[shown][0], end=tones[song.key];
    Stage.warm([tone,end],[[name+'?',{scale:3,face:faces[tone]}],['하나 남았다!',{scale:2,face:faces[tone]}],[name+'!',{scale:4,face:faces[tone]}],[name+'!',{scale:3,face:faces[tone]}],
      ...(hidden?[[themes[song.key][0],{scale:3,face:faces[end]}],['HIDDEN',{scale:2,face:'cream'}]]:[])]);
    Sound.groove.start(song.preview?song.preview.period:.5);
    Stage.beat=()=>Sound.groove.on?Sound.groove.phase:null;
    tell('릴이 돌고 있어요');
    label('');
    await wait(560);
    await reels(shown,tone,name);
    await fate(song,{hidden,normal:shown});
    if(preview){
      await wait(500);
      Sound.groove.stop();
      return true;
    }
    await hush(tones[song.key],short,details.ready);
    const clock=await drop(song,tones[song.key],short);
    draws++;
    await answer(song,tones[song.key],clock,details);
    return true;
  }
  Stage.onTick=(i,stopping)=>{
    // Only the leftmost moving reel is heard.
    const first=Stage.reels.findIndex(r=>r.path);
    if(i===first)Sound.tick(stopping?1.8:.8);
  };
  Stage.onFrame=(dt,clock)=>{
    Stage.onBeat?.();Result.frame(dt,clock);
    // It trembles while everything hangs on the last reel.
    if(phase==='reels'&&s.latched===8)face.shiver=Math.max(face.shiver,.75);
    // Behind the answer the room follows the song. Set by set, the wall goes dark as the year runs out.
    if(phase==='result'){
      const song=Sound.song, want=song.over?0:song.playing?1-song.ending*.9:song.state==='playing'?.55:1;
      glow+=(want-glow)*(1-Math.exp(-dt*(want>glow?5:2.2)));
      s.rays=.7*glow;s.wall=.42+1.18*glow;s.dark=.6-.18*glow;
      face.sing=song.playing;
    }
  };
  // A tap during the drop hurries the reveal along too.
  let tapped=0;
  const tapper=()=>{if(['boot','fate','hush','drop','answer'].includes(phase))Stage.hurry(true);};
  $('#catch').addEventListener('pointerdown',e=>{e.preventDefault();tapped=performance.now();tapper();});
  // Clicks without a pointer come from screen readers. A key press has already been handled in app.js.
  $('#catch').addEventListener('click',e=>{if(e.detail===0&&performance.now()-tapped>400)tapper();});
  return {
    boot,rest,run,stand,poke,tones,faces,joy,
    press(){tapped=performance.now();tapper();},
    get phase(){return phase;},
    get draws(){return draws;},set draws(v){draws=v;}
  };
})();
