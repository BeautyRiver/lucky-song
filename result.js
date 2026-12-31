/* The result window: the TV's face with the cover where its mouth would be, and the song's 30 seconds as a year. */
const Result=(()=>{
  const $=selector=>document.querySelector(selector);
  const dialog=$('#result'), cover=$('#cover'), emblem=$('#emblem'), gaze=$('#gaze'), wave=$('#wave'), month=$('#month');
  const tones={fear:['#ff5a4a','#ffb591'],cozy:['#4ef1ba','#a0ffcb'],crush:['#ff83ae','#ffc8d8'],gold:['#ffce3a','#ffe978'],all:['#ffce3a','#a0ffcb']};
  const face={dx:0,dy:0,tx:0,ty:0,pop:0,blink:0,next:2,joy:0,bars:0};
  let song=null,view=null,unit=2,clock=0,shownMonth=-2,shownBar=-1,shownEnd=false,loops=0,lastTime=0,limit=30,note='',typing=0,waiting=false;

  // Large screens get a larger window with a bigger title and graph.
  const roomy=()=>innerWidth>=900&&innerHeight>=840;
  function measure(){
    dialog.classList.toggle('roomy',roomy());
    const dpr=devicePixelRatio||1, box=dialog.querySelector('.window').getBoundingClientRect();
    if(!box.width)return;
    const tall=Math.min(box.width/139,(innerHeight-12)*.262/65);
    // A phone on its side has to scroll anyway, so the face never gets smaller than two dots.
    const cell=Math.max(Math.ceil(2*dpr),Math.floor(tall*dpr))/dpr;
    dialog.style.setProperty('--eye',cell+'px');
    gaze.width=Math.ceil(box.width/cell/2)*2;gaze.height=60;
    gaze.style.width=gaze.width*cell+'px';gaze.style.height=60*cell+'px';
    const inner=wave.parentElement.clientWidth;
    unit=Math.max(1,Math.floor(inner*dpr/155));
    wave.width=155*unit;wave.height=48*unit;
    wave.style.width=wave.width/dpr+'px';wave.style.height=wave.height/dpr+'px';wave.style.margin='0 auto';
    shownBar=-1;
    drawTitle();
    // On a low screen the face gives a little of its height, then the title, so nothing needs scrolling.
    const hero=$('#hero'), scroll=dialog.querySelector('.scroll'), over=()=>scroll.scrollHeight-scroll.clientHeight;
    const shrink=()=>{hero.style.height='';const n=over();if(n>0)hero.style.height=Math.max(51.5*cell,59*cell-n)+'px';};
    shrink();
    if(over()>0){drawTitle(2.1);shrink();}
  }
  // The title is the answer, so it gets the largest enamel letters that fit.
  function drawTitle(most=roomy()?4.1:3.1){
    if(!song)return;
    const dpr=devicePixelRatio||1, width=$('#who').clientWidth-4, face=Show.faces[song.tone];
    const sizes=[];
    for(const scale of [4,3,2])for(let cell=1;cell<=5;cell++){
      const dot=scale*cell/dpr;
      if(dot>=1.6&&dot<=most)sizes.push({scale,cell,dot});
    }
    sizes.sort((p,q)=>q.dot-p.dot||Math.abs(p.scale-3)-Math.abs(q.scale-3));
    const room=o=>width*dpr/o.cell, wide=(text,o)=>Letters.plate(text,{scale:o.scale,face}).width;
    const wrap=o=>Letters.wrap(line=>wide(line,o),song.title,room(o));
    const fits=o=>wrap(o).every(line=>wide(line,o)<=room(o));
    const pick=sizes.find(o=>wide(song.title,o)<=room(o))||sizes.find(o=>o.dot<=2.4&&wrap(o).length<=2&&fits(o))||sizes.at(-1);
    const plates=wrap(pick).map(line=>Letters.plate(line,{scale:pick.scale,face}));
    const canvas=$('#songTitle canvas'), gap=pick.scale;
    canvas.width=Math.max(...plates.map(p=>p.width));
    canvas.height=plates.reduce((sum,p)=>sum+p.height+gap,-gap);
    canvas.style.width=canvas.width*pick.cell/dpr+'px';canvas.style.height=canvas.height*pick.cell/dpr+'px';
    canvas.style.maxWidth='100%';
    const g=canvas.getContext('2d');
    let y=0;
    for(const p of plates){g.drawImage(p,(canvas.width-p.width)>>1,y);y+=p.height+gap;}
  }
  const progress=()=>{
    const total=Sound.song.length, once=limit>total?limit:total;
    return Math.min(1,(Sound.song.time+loops*total)/once);
  };
  function drawWave(done,live){
    if(!view)return;
    const g=wave.getContext('2d');
    g.clearRect(0,0,wave.width,wave.height);
    Forecast.paint(g,{u:unit,view,colors:tones[song.tone],done,bar:live?Math.min(47,Math.floor(done*48)):-1});
  }
  function tell(text,label){
    month.replaceChildren();
    if(label){const b=document.createElement('b');b.textContent=label;month.append(b);}
    month.append(text);
  }
  function rest(){
    if(!view)return;
    if(note)tell(note);
    else if(song.silent)tell('노래를 불러오지 못했어요');
    else if(Sound.song.state==='blocked')tell('앨범을 누르면 노래가 나와요');
    else tell('클라이맥스는 '+view.when+'예요');
  }
  const sheet=document.createElement('canvas');
  function drawFace(dt,playing){
    const g=gaze.getContext('2d'), w=gaze.width, h=gaze.height, tone=Face.tones[song.tone];
    face.pop*=Math.exp(-dt*7);
    face.joy=Math.max(0,face.joy-dt);
    face.next-=dt;
    if(face.next<0){
      const look=Math.floor(Math.random()*5);
      face.next=2.2+Math.random()*3;face.blink=1;
      face.tx=[0,0,.2,-.2,0][look];face.ty=[0,0,.2,.2,-.4][look];
    }
    face.blink=Math.max(0,face.blink-dt/.2);
    const k=1-Math.exp(-dt*9);
    face.dx+=(face.tx-face.dx)*k;face.dy+=(face.ty-face.dy)*k;
    face.bars+=((playing?1:.12)-face.bars)*(1-Math.exp(-dt*5));
    g.drawImage(Face.screen(song.tone,w,h),0,0);
    const n=Math.floor(w/6), bands=Sound.bands(Math.min(32,Math.ceil(n/2)));
    for(let i=0;i<n;i++){
      // Low notes next to the cover, high notes at the edges
      const side=Math.abs(i-(n-1)/2), v=bands[Math.min(bands.length-1,Math.floor(side))], tall=Math.round(2+17*v*face.bars), x=Math.round(w/2+(i-n/2)*6)+1;
      g.fillStyle=song.tone==='all'?Stage.palettes.all[i%4]:tone.screen[3];g.fillRect(x,59-tall,4,tall);
      g.fillStyle=tone.eyeHex[3];g.fillRect(x,59-tall,4,1);
    }
    if(sheet.width!==w||sheet.height!==h){sheet.width=w;sheet.height=h;}
    const shut=face.blink>0&&!Stage.calm.matches?Math.sin(face.blink*Math.PI)**.6:0;
    Face.paint(sheet,{x:w/2,y:24,gap:35,name:song.tone,mood:face.joy>0?Show.joy[song.tone]:'calm',dx:face.dx,dy:face.dy,shut,pop:face.pop,mouth:false});
    g.drawImage(sheet,0,0);
  }
  let beatIndex=-1;
  function frame(dt,time){
    if(!dialog.open||!song)return;
    clock=time;
    const player=Sound.song.player, playing=!player.paused&&!player.ended&&Sound.song.state==='playing';
    if(playing){
      if(player.currentTime<lastTime-.6&&player.loop)loops++;
      lastTime=player.currentTime;
      const {period,first}=song.preview||{period:.5,first:0};
      const n=Math.floor((player.currentTime-first)/period);
      if(n!==beatIndex){beatIndex=n;face.pop=(.5+Sound.energy().bass*.6)*Sound.song.level;}
      if(progress()>=1&&player.loop){Sound.song.pause();}
    }
    drawFace(dt,playing);
    const loading=song.loading||Sound.song.state==='arming';
    if(loading!==waiting){waiting=loading;if(loading)tell('노래를 불러오고 있어요');else if(!playing)rest();}
    const p=song.silent?0:progress(), bar=Math.floor(p*48);
    const started=p>0&&!song.silent;
    if(bar!==shownBar||playing!==shownEnd){
      shownBar=bar;shownEnd=playing;
      drawWave(started?p:0,playing);
    }
    if(playing){
      const m=Math.min(11,Math.floor(p*12));
      if(m!==shownMonth){shownMonth=m;tell(view.months[m],(m+1)+'월');if(m===view.month){face.pop=1.3;face.joy=2.6;}}
    }
  }
  function playState(){
    const playing=!Sound.song.player.paused&&!Sound.song.player.ended;
    $('#toggle use').setAttribute('href',playing?'#pause':'#play');
    $('#toggle').setAttribute('aria-label',playing?'노래 멈추기':'노래 듣기');
  }
  Sound.song.on(type=>{
    playState();
    if(!dialog.open||!song)return;
    if(type==='ended'){
      shownMonth=-2;face.joy=2.6;tell('여기까지가 '+song.year+'년이에요');
      setTimeout(()=>{if(dialog.open&&Sound.song.player.ended)rest();},2600);
    }
    if(type==='pause'&&!Sound.song.player.ended){shownMonth=-2;rest();}
  });
  $('#toggle').onclick=async()=>{
    if(!song||waiting||song.loading)return;
    if(song.silent){api.onRetry?.();return;}
    const player=Sound.song.player;
    if(!player.paused&&!player.ended){Sound.song.pause();return;}
    if(progress()>=1)loops=0;
    await Sound.unlock();
    api.onWake?.();
    if(!await Sound.song.resume())tell('노래를 불러오지 못했어요');
  };
  wave.onpointerdown=async e=>{
    if(!song||song.silent)return;
    const box=wave.getBoundingClientRect(), m=Math.max(0,Math.min(11,Math.floor((e.clientX-box.left)/box.width*12)));
    loops=0;
    await Sound.unlock();
    api.onWake?.();
    const total=Sound.song.length;
    try{Sound.song.player.currentTime=Math.min(total-.2,m/12*total);}catch{}
    shownMonth=-2;lastTime=0;
    Sound.song.resume();
  };

  const late=['#who','#fate','#reading','.go','.more'].map(s=>$('#result '+s));
  function reveal(el){el.classList.remove('late');el.classList.add('hit');}
  function show(next,{staged=false,badge='',credit='',message=''}={}){
    song=next;view=Forecast.read(song);note=message;loops=0;lastTime=0;shownMonth=-2;shownBar=-1;beatIndex=-1;waiting=false;
    limit=30;face.joy=staged?4:2;face.next=3;face.tx=face.ty=0;
    const [a,b]=tones[song.tone];
    dialog.style.setProperty('--tone',a);dialog.style.setProperty('--tone2',b);
    $('#songTitle .sr').textContent=song.title;
    $('#yearName').textContent='노래로 보는 '+song.year+'년';
    $('#artist').textContent=song.artist;
    $('#fortuneName').textContent=song.fate;
    $('#reading').textContent=song.fortune;
    $('#badge').textContent=badge;$('#badge').hidden=!badge;
    $('#credit').textContent=credit;$('#credit').hidden=!credit;
    $('#saveInfo').textContent='';
    Art.stamp(emblem,Art.symbols[song.key]);
    emblem.hidden=!!song.preview;cover.hidden=!song.preview;
    if(song.preview){cover.alt=song.title+' 앨범 표지';if(cover.getAttribute('src')!==song.preview.cover)cover.src=song.preview.cover;}
    wave.setAttribute('aria-label',song.year+'년 흐름 그래프. 클라이맥스는 '+view.when);
    for(const el of late){el.classList.toggle('late',staged);el.classList.remove('hit');}
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('.scroll').scrollTop=0;
    $('#songTitle').focus({preventScroll:true});
    measure();playState();drawWave(0,false);
    if(!staged)rest();else tell('');
  }
  cover.onerror=()=>{cover.hidden=true;emblem.hidden=false;};
  addEventListener('resize',()=>{if(dialog.open)measure();});
  // Types the fortune like a program printing its answer.
  async function type(){
    const el=$('#reading'), text=song.fortune, mine=++typing;
    el.classList.remove('late');
    el.style.minHeight=el.offsetHeight+'px';
    const ghost=document.createElement('span'), done=document.createElement('span');
    ghost.style.opacity='0';
    const letters=[...text];
    for(let i=1;i<=letters.length;i++){
      done.textContent=letters.slice(0,i).join('');ghost.textContent=letters.slice(i).join('');
      el.replaceChildren(done,ghost);
      if(letters[i-1]!==' '&&i%2)Sound.type();
      if(Stage.hurrying)break;
      await Stage.wait(/[.?!]/.test(letters[i-1])?210:34);
      if(mine!==typing)return;
    }
    el.textContent=text;el.style.minHeight='';
  }
  function finish(){for(const el of late)el.classList.remove('late');typing++;if(!song)return;$('#reading').textContent=song.fortune;$('#reading').style.minHeight='';if(!waiting&&Sound.song.state!=='playing')rest();}
  const api={show,reveal,type,finish,frame,dialog,late:{who:late[0],fate:late[1],go:late[3],more:late[4]},onWake:null,onRetry:null,tell,
    get song(){return song;},colors:tones};
  return api;
})();
