/* Songs, records and settings. The show itself is in show.js. */
(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const year=Stage.year;
  const {themes,special,rare}=Fortunes;
  const store=window.SONG_PREVIEWS;
  function previewOf(name){
    const row=store?.songs[name];
    if(!row)return null;
    const [apple,audio,cover,page,wave,beat,first,gain]=row;
    return {apple,audio:store.audio+audio,cover:store.cover+cover+'/600x600bb.jpg',page:store.store+page,
      wave,period:beat/1000,first:first/1000,gain};
  }
  const songs=Object.entries(window.FORTUNE_SONGS).flatMap(([key,entries])=>entries.map((info,index)=>{
    const name=info.artist+' - '+info.title;
    return {...info,id:key+'-'+index,key,fate:themes[key][0],tone:Show.tones[key],year,
      page:window.OFFICIAL_PAGES[name],preview:previewOf(name)};
  }));
  const byId=new Map(songs.map(song=>[song.id,song]));
  const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('lucky.'+key))??fallback;}catch{return fallback;}};
  const set=(key,value)=>{try{localStorage.setItem('lucky.'+key,JSON.stringify(value));return true;}catch{return false;}};
  const known=id=>byId.has(id);

  // ---------- What this browser remembers ----------
  const recent=get('recent.'+year,[]).filter(known);
  let first=get('first.'+year,null);
  if(!known(first))first=recent.at(-1)||null;
  let count=Math.max(get('count.'+year,0),recent.length);
  Show.draws=count;
  const bagKey='decks.'+year, bags=get(bagKey,{});
  const foundKey='collection.'+year, found=get(foundKey,{});
  const linked=SongFiles.create(songs);
  const videoEnabled=location.protocol==='http:'||location.protocol==='https:';
  const uploads=get('uploads',{})||{};
  const isID=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(value);
  const videoFor=id=>videoEnabled&&isID(uploads[id])?uploads[id]:null;
  const isLinked=id=>linked.has(id)||!!videoFor(id);
  const linkedIDs=()=>songs.filter(s=>isLinked(s.id)).map(s=>s.id);
  const poolSwitch=$('#onlyConnected');
  poolSwitch.checked=get('onlyConnected',false);
  function activePool(){
    const selected=poolSwitch.checked?songs.filter(s=>isLinked(s.id)):[];
    return Fortunes.pools(selected.length?selected:songs);
  }

  // ---------- Sound source: own file, then the 30-second preview, then our own jingle ----------
  if(location.protocol==='file:'&&!window.LOCAL_THEMES){
    const source=document.createElement('script');
    source.src='assets/local-themes.js';
    document.head.append(source);
  }
  const jingles=new Map();
  function jingle(key){
    // Phones refuse long data: addresses in a media element, so turn them into blobs.
    if(jingles.has(key))return jingles.get(key);
    const data=window.LOCAL_THEMES?.[key];
    let url='assets/audio/'+key+'.mp3';
    if(data){
      const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
      url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
    }
    jingles.set(key,url);
    return url;
  }
  let casting=0;
  // Runs inside the tap, so the same element may start again later without one.
  async function cast(song){
    const mine=++casting;
    Sound.song.drop(.6);
    song.loading=true;
    try{return await load(song,mine);}
    finally{if(mine===casting)song.loading=false;}
  }
  async function load(song,mine){
    song.own=linked.has(song.id);song.silent=false;song.fallback=false;
    Sound.song.player.loop=false;
    if(song.own){
      if(await Sound.song.arm(linked.url(song.id),-4))return true;
      if(mine!==casting)return false;
      song.own=false;
    }
    if(song.preview){
      const level=song.preview.gain-2.5;
      if(await Sound.song.arm(song.preview.audio,level))return true;
      if(mine!==casting)return false;
      // Apple moves files now and then. Ask once for the current address.
      const fresh=await renew(song);
      if(mine!==casting)return false;
      if(fresh&&await Sound.song.arm(fresh,level))return true;
      if(mine!==casting)return false;
    }
    song.fallback=true;
    Sound.song.player.loop=true;
    const ok=await Sound.song.arm(jingle(song.key),-6);
    if(mine===casting)song.silent=!ok;
    return ok;
  }
  async function renew(song){
    try{
      const reply=await fetch('https://itunes.apple.com/lookup?country=KR&id='+song.preview.apple,{signal:AbortSignal.timeout?.(2500),referrerPolicy:'no-referrer'});
      const url=(await reply.json()).results?.[0]?.previewUrl;
      if(url&&new URL(url).hostname.endsWith('.apple.com')){song.preview.audio=url;return url;}
    }catch{}
    return null;
  }
  function loadArt(song){
    if(song.art||!song.preview)return;
    song.artUsed=false;
    const image=new Image();
    image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
    image.onload=()=>{song.art=image;};
    image.src=song.preview.cover;
  }
  // An own file is a whole song, so its year is measured from the whole song.
  async function measureOwn(song){
    if(!linked.has(song.id)||song.levels)return;
    try{
      const bytes=await (await fetch(linked.url(song.id))).arrayBuffer();
      const Engine=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      Forecast.own(song,await new Engine(1,1,16000).decodeAudioData(bytes));
    }catch{}
  }
  const creditOf=song=>song.own?'내 음악 파일을 재생하고 있어요.':song.silent?'':song.fallback?'원곡 미리듣기 대신 운세 테마곡이 나와요.':'미리듣기 제공: iTunes';
  const badgeOf=(song,n)=>song.id===first?year+'년 첫 곡':n?n+'번째로 뽑은 곡':'다시 듣기';

  // ---------- Links under the answer ----------
  const melon=song=>'https://www.melon.com/search/total/index.htm?q='+encodeURIComponent(song.artist+' '+song.title);
  function links(song){
    $('#youtube').href=song.page.url;
    $('#youtube').title=song.page.title+' · '+song.page.channel+' (새 탭)';
    $('#apple').hidden=!song.preview;
    if(song.preview)$('#apple').href=song.preview.page;
    $('#melon').href=melon(song);
    $('#linkResult').textContent=isLinked(song.id)?'음원 연결됨':'내 음원';
    const video=$('#video'), id=videoFor(song.id);
    video.replaceChildren();video.hidden=!id;
    if(!id)return;
    const frame=document.createElement('iframe');
    frame.title=song.title+' · '+song.artist;
    frame.allow='encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src='https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&controls=1';
    video.append(frame);
  }
  // Leaving for another player, or starting the embedded one, stops the clip.
  for(const link of document.querySelectorAll('#youtube,#apple,#melon'))link.addEventListener('click',()=>Sound.song.pause(.7));
  addEventListener('blur',()=>{if(document.activeElement?.tagName==='IFRAME')Sound.song.pause();});

  // ---------- Drawing ----------
  let current=null,loading=true,filesReady,settled;
  const opened=()=>$('dialog[open]:not(.closing)'), idle=()=>Show.phase==='idle'&&!opened();
  async function draw({hidden=null,via='button'}={}){
    if(!idle())return;
    Sound.unlock();
    if(loading&&poolSwitch.checked&&!hidden){
      // Only linked songs may come up, so give the browser a moment to read them.
      await Promise.race([filesReady,new Promise(resolve=>setTimeout(resolve,3000))]);
      if(!idle())return;
    }
    if(hidden){
      Sound.song.drop();
      Show.run({key:hidden},{preview:true,via}).catch(error=>{console.error(error);return true;}).then(done=>{if(!done)return;Show.rest();showCollection();});
      return;
    }
    const song=byId.get(Fortunes.take(activePool(),bags,recent[0]));
    const details={};
    current=song;
    const sound=cast(song);
    details.ready=sound.then(()=>{details.credit=creditOf(song);});
    loadArt(song);measureOwn(song);
    // The first draw is this year's song. Later ones are extra.
    const number=count+1, opening=!first;
    details.badge=opening?year+'년 첫 곡':song.id===first?year+'년 첫 곡':number+'번째로 뽑은 곡';
    details.credit=creditOf(song);
    links(song);
    Show.run(song,{details,via,short:!opening&&count>1}).catch(error=>{
      // Whatever goes wrong on stage, the drawn song still gets its answer.
      console.error(error);
      if(current===song&&!Result.dialog.open)open(song);
    });
    // Remember it now: the song is decided even if the page is closed halfway.
    count=number;set('count.'+year,count);
    if(opening){first=song.id;set('first.'+year,first);}
    recent.unshift(song.id);recent.length=Math.min(30,recent.length);
    set('recent.'+year,recent);set(bagKey,bags);
    if(special(song.key)){found[song.key]=song.id;set(foundKey,found);}
  }
  // Opens an earlier song directly, without the reels.
  function open(song,badge=badgeOf(song,0)){
    current=song;
    Sound.unlock();
    measureOwn(song);
    const ready=cast(song);
    links(song);
    Show.stand(song);
    Result.show(song,{badge,credit:creditOf(song)});
    ready.then(async ok=>{
      if(!Result.dialog.open||Result.song!==song)return;
      $('#credit').textContent=creditOf(song);$('#credit').hidden=!creditOf(song);
      if(ok)await Sound.song.cue(3.5);
    });
  }
  // Nothing could be loaded earlier. The play button tries once more.
  Result.onRetry=async()=>{
    const song=current, ok=await cast(song);
    if(!Result.dialog.open||Result.song!==song)return;
    $('#credit').textContent=creditOf(song);$('#credit').hidden=!creditOf(song);
    if(ok)Sound.song.cue(3.5);else Result.tell('노래를 불러오지 못했어요');
  };
  function leave({fade=1.8,home=null}={}){
    casting++;
    Sound.song.drop(fade);
    $('#video').replaceChildren();
    updateCollection();
    Show.rest({home});
  }
  // Closing lets the song and the lights die away together. The next draw is in more of a hurry.
  function shut({fade,fly=true}={}){
    if(!Result.dialog.open||Result.dialog.classList.contains('closing'))return;
    leave({fade,home:Result.fold({fly})});
  }
  Result.dialog.addEventListener('cancel',e=>{e.preventDefault();shut();});
  Result.dialog.addEventListener('close',()=>{
    if(Show.phase==='answer'||Show.phase==='result')leave();
    if(Show.phase==='idle')$('#spin').focus({preventScroll:true});
  });
  Result.dialog.addEventListener('pointerdown',()=>Show.press());
  // The next draw has to start inside this tap, while the window is still fading.
  $('#again').onclick=()=>{shut({fade:.8,fly:false});draw({via:'button'});};
  $('#spin').onclick=()=>draw();
  $('#poke').onclick=()=>Show.poke();

  // The lever follows the finger. Past halfway it draws.
  {
    const lever=$('#lever');
    let from=null,pulled=0;
    lever.addEventListener('pointerdown',e=>{
      if(e.button||!idle())return;
      from=e.clientY;pulled=0;
      lever.setPointerCapture(e.pointerId);
    });
    lever.addEventListener('pointermove',e=>{
      if(from===null)return;
      pulled=Math.max(0,Math.min(1,(e.clientY-from)/(74*Stage.view.px)));
      Stage.state.pull=pulled;
    });
    const release=()=>{if(from===null)return;from=null;if(pulled>.08&&pulled<=.45)Stage.tween(Stage.state,{pull:0},260,'back');};
    lever.addEventListener('pointerup',release);
    lever.addEventListener('pointercancel',release);
    lever.addEventListener('click',()=>{if(pulled<=.08||pulled>.45)draw({via:'lever'});pulled=0;});
  }
  document.addEventListener('keydown',e=>{
    if((e.code!=='Space'&&e.code!=='Enter')||e.altKey||e.ctrlKey||e.metaKey)return;
    if(Show.phase==='answer'){e.preventDefault();Show.press();return;}
    if(opened()||Show.phase==='off'||Show.phase==='boot')return;
    if(Show.phase!=='idle'){e.preventDefault();if(!e.repeat)Show.press();return;}
    if(e.target.closest('button,a,input,select'))return;
    e.preventDefault();
    if(!e.repeat)draw();
  });
  // The ring around the chosen button is for people who use the keyboard.
  addEventListener('keydown',()=>document.documentElement.classList.add('keys'),true);
  addEventListener('pointerdown',()=>document.documentElement.classList.remove('keys'),true);
  addEventListener('pointermove',e=>Stage.point(e.clientX,e.clientY),{passive:true});
  addEventListener('pointerdown',e=>Stage.point(e.clientX,e.clientY),{passive:true});

  $('#saveCard').onclick=async()=>{
    const button=$('#saveCard'), info=$('#saveInfo');
    button.disabled=true;
    const said={saved:'카드를 저장했어요.',shared:'카드를 공유했어요.',cancelled:'',shown:'',failed:'카드를 만들지 못했어요. 다시 눌러 주세요.'};
    info.textContent=said[await Card.save(current,{first:current.id===first}).catch(()=>'failed')];
    button.disabled=false;
    if(info.textContent)info.scrollIntoView({block:'nearest'});
  };

  // How much moves follows the device, until the visitor chooses here.
  {
    const less=$('#less'), chosen=get('calm',null);
    if(typeof chosen==='boolean')Stage.calm.choose(chosen);
    less.checked=Stage.calm.matches;
    less.onchange=()=>{Stage.calm.choose(less.checked);set('calm',less.checked);};
  }

  // ---------- Dialogs ----------
  const show=dialog=>{if(!dialog.open)dialog.showModal();};
  for(const dialog of document.querySelectorAll('dialog')){
    const close=dialog===Result.dialog?()=>shut():()=>dialog.close();
    dialog.querySelector('.close').onclick=close;
    dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  }
  for(const mark of document.querySelectorAll('.mark'))Face.badge(mark);
  {
    // Kept out of the graphics chip, so reading the icon back does not hold up the page.
    const plain={willReadFrequently:true}, icon=document.createElement('canvas'), small=document.createElement('canvas');
    icon.width=icon.height=40;
    const g=icon.getContext('2d',plain);small.getContext('2d',plain);
    g.imageSmoothingEnabled=false;
    g.drawImage(Face.badge(small),0,4,40,32);
    $('link[rel=icon]').href=icon.toDataURL();
  }
  function badge(key){
    const canvas=document.createElement('canvas');
    Art.stamp(canvas,Art.symbols[key]);
    canvas.setAttribute('aria-hidden','true');
    return canvas;
  }
  for(const [key,[name]] of Object.entries(themes)){
    if(special(key))continue;
    const span=document.createElement('span');
    span.append(badge(key),name);
    $('#legend').append(span);
  }
  $('#helpButton').onclick=()=>show($('#guide'));

  Sound.enabled=get('sound',true);
  function soundUI(){
    $('#sound').setAttribute('aria-pressed',String(Sound.enabled));
    $('#sound').title=Sound.enabled?'소리 끄기':'소리 켜기';
    $('#sound use').setAttribute('href',Sound.enabled?'#volume':'#muted');
  }
  soundUI();
  $('#sound').onclick=()=>{
    Sound.enabled=!Sound.enabled;
    set('sound',Sound.enabled);soundUI();
    Sound.unlock();Sound.pop();
  };
  Result.onWake=()=>{if(!Sound.enabled){Sound.enabled=true;set('sound',true);soundUI();}};

  // ---------- Hidden fortunes ----------
  function updateCollection(){
    const unlocked=rare.filter(key=>known(found[key])).length;
    $('#unlocked').textContent=unlocked+'/'+rare.length;
    $('#rareSummary').textContent=year+'년에 '+rare.length+'개 중 '+unlocked+'개를 찾았어요.';
  }
  function showCollection(){
    updateCollection();
    const pool=activePool(), gallery=$('#badges');
    gallery.replaceChildren();
    for(const key of rare){
      const saved=byId.get(found[key]);
      const row=document.createElement('div');
      row.className='secret'+(saved?' collected':'');
      const text=document.createElement('div'), title=document.createElement('b'), about=document.createElement('small');
      title.textContent=themes[key][0];
      const rate=pool.available.includes(key)?Number((pool.chance*100).toFixed(1))+'% 확률':'지금은 안 나와요';
      about.textContent=saved?saved.artist+' · '+saved.title:rate;
      text.append(title,about);
      const preview=document.createElement('button');
      preview.className='line';preview.textContent='연출 보기';
      preview.setAttribute('aria-label',themes[key][0]+' 연출 보기');
      preview.onclick=()=>{$('#secrets').close();draw({hidden:key});};
      row.append(badge(key),text,preview);
      gallery.append(row);
    }
    const total=Math.round(pool.available.length*pool.chance*100);
    $('#chances').textContent=total===3?'세 가지를 합친 확률은 3%예요. 연출 보기는 기록에 남지 않아요.':'지금 히든이 나올 확률은 '+total+'%예요. 연결한 곡과 뽑기 설정에 따라 달라져요.';
    show($('#secrets'));
  }
  $('#collection').onclick=showCollection;

  // ---------- Song list with short previews ----------
  let category='all',playing=null,playingRow=null;
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const icon=name=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'), use=document.createElementNS('http://www.w3.org/2000/svg','use');
    use.setAttribute('href','#'+name);svg.append(use);return svg;
  };
  function quiet(){
    if(!playing)return;
    playing=null;casting++;
    Sound.song.drop(.6);
    if(playingRow){
      playingRow.classList.remove('on');
      playingRow.querySelector('.legal')?.remove();
      playingRow.querySelector('.hear use')?.setAttribute('href','#play');
    }
    playingRow=null;
  }
  async function hear(song,row){
    if(playing===song){quiet();return;}
    quiet();
    Sound.unlock();
    playing=song;playingRow=row;
    row.classList.add('on');
    row.querySelector('.hear use').setAttribute('href','#pause');
    const ok=await cast(song);
    if(playing!==song)return;
    const legal=document.createElement('p');
    legal.className='legal';
    if(!ok)legal.textContent='재생하지 못했어요. 인터넷 연결을 확인해 주세요.';
    else{
      legal.append(creditOf(song)+' ');
      if(song.preview&&!song.own&&!song.fallback){
        const link=document.createElement('a');
        link.href=song.preview.page;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Apple Music에서 듣기';
        legal.append(link);
      }
      Sound.song.cue(1.6);
    }
    row.append(legal);
  }
  Sound.song.on(type=>{if(type==='ended'&&playing)quiet();});
  $('#catalog').addEventListener('close',quiet);
  function names(song){
    const box=document.createElement('button');
    box.className='name';
    const title=document.createElement('b'), artist=document.createElement('span');
    title.textContent=song.title;artist.textContent=song.artist;
    box.append(title,artist);
    return box;
  }
  function track(song){
    const row=document.createElement('div');
    row.className='track';
    const box=names(song), listen=document.createElement('button'), link=document.createElement('a');
    listen.className='act hear';listen.append(icon('play'));
    listen.setAttribute('aria-label',song.title+' 미리듣기');
    box.onclick=listen.onclick=()=>hear(song,row);
    link.className='act';link.href=song.page.url;link.target='_blank';link.rel='noopener noreferrer';
    link.title='YouTube · '+song.page.channel;link.setAttribute('aria-label',song.title+' YouTube에서 열기');
    link.append(icon('out'));
    link.addEventListener('click',quiet);
    row.append(badge(song.key),box,listen,link);
    return row;
  }
  function renderTracks(){
    quiet();
    const needle=normalize($('#search').value);
    const matches=songs.filter(s=>(category==='all'||category===s.key)&&normalize(s.title+s.artist+s.page.channel).includes(needle));
    $('#tracks').replaceChildren(...matches.map(track));
    if(!matches.length)$('#tracks').append(nothing('찾는 곡이 없어요. 곡명이나 가수 이름을 다시 확인해 보세요.'));
    $('#tracks').scrollTop=0;
    for(const filter of $('.filters').children)filter.setAttribute('aria-pressed',String(filter.dataset.key===category));
  }
  function nothing(text){
    const p=document.createElement('p');
    p.className='empty';p.textContent=text;
    return p;
  }
  for(const [key,[name]] of Object.entries({all:['전체'],...themes})){
    const el=document.createElement('button');
    el.textContent=name;el.dataset.key=key;
    el.onclick=()=>{category=key;renderTracks();};
    $('.filters').append(el);
  }
  $('.filters').addEventListener('wheel',e=>{if(e.deltaY){e.currentTarget.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
  $('#search').oninput=renderTracks;
  $('#library').onclick=()=>{
    category='all';$('#search').value='';
    $('#catalogTitle').textContent='전체 노래 '+songs.length+'곡';
    renderTracks();summary();
    show($('#catalog'));
  };

  // ---------- Earlier songs ----------
  function past(song,label){
    const row=document.createElement('div');
    row.className='track past';
    const box=names(song), tag=document.createElement('span');
    tag.className='tag';tag.textContent=label;
    box.onclick=()=>{$('#records').close();open(song);};
    row.append(badge(song.key),box,tag);
    return row;
  }
  $('#history').onclick=()=>{
    const top=$('#firstSong'), song=byId.get(first);
    top.replaceChildren();
    if(song){
      const small=document.createElement('small');
      small.textContent=year+'년 첫 곡';
      top.append(small,past(song,song.fate));
    }
    const rest=recent.slice();
    // The first song has its own place above. Drop only that one entry.
    if(song&&rest.at(-1)===first&&count<=30)rest.pop();
    $('#past').replaceChildren(...rest.map(id=>past(byId.get(id),byId.get(id).fate)));
    if(!song)$('#past').append(nothing('아직 뽑은 곡이 없어요. 첫 곡이 올해를 정해요.'));
    else if(!rest.length)$('#past').append(nothing('첫 곡 하나로 충분했어요.'));
    show($('#records'));
  };

  // ---------- The listener's own files and videos. They stay in this browser. ----------
  const hint=$('#fileHint'), pick=$('#pickSong'), sources=$('#sources'), videoURL=$('#videoURL');
  let changed=false;
  function summary(){
    const n=linkedIDs().length, only=poolSwitch.checked&&n>0;
    $('#fileSummary').textContent=n?'내 음원 '+n+'곡 연결됨':'곡을 누르면 30초를 들려줘요';
    $('#poolHint').textContent=only?'연결한 '+n+'곡 안에서만 뽑아요.':'전체 '+songs.length+'곡에서 뽑아요.';
    $('#clearFiles').disabled=loading||!linked.size;
    poolSwitch.disabled=!n;
  }
  function pending(value){
    loading=value;
    if(value)filesReady=new Promise(resolve=>{settled=resolve;});else settled();
    for(const target of ['#chooseFiles','#chooseFolder','#clearFiles'])$(target).disabled=value;
    summary();
  }
  pending(true);
  linked.restore().finally(()=>pending(false));
  poolSwitch.onchange=()=>{set('onlyConnected',poolSwitch.checked);summary();};
  function loadChoice(){
    videoURL.value=videoFor(pick.value)?'https://youtu.be/'+videoFor(pick.value):'';
    $('#unlinkVideo').disabled=!videoFor(pick.value);
    $('#videoStatus').textContent='';
  }
  function settings(song){
    quiet();
    changed=false;
    if(Result.dialog.open)Sound.song.pause();
    $('#videoSettings').open=false;
    hint.textContent=linked.size?'이 브라우저에 '+linked.size+'곡을 연결해 뒀어요.':'파일은 이 브라우저에만 저장돼요. 어디에도 올라가지 않아요.';
    $('#listReport').textContent='';
    if(song)pick.value=song.id;
    const theme=$('#saveTheme');
    theme.hidden=!song;
    if(song){
      theme.href=jingle(song.key);
      theme.download='행운송_'+song.fate+'_테마.mp3';
      theme.textContent=song.fate+' 테마곡 MP3 저장';
    }
    loadChoice();summary();
    show(sources);
  }
  sources.addEventListener('close',()=>{
    if(!Result.dialog.open||!changed)return;
    // Play the answer again with the newly linked file.
    delete current.levels;
    open(current,$('#badge').textContent);
  });
  $('#openSources').onclick=()=>settings();
  $('#linkResult').onclick=()=>settings(current);
  async function importFiles(files){
    if(loading||!files.length)return;
    pending(true);
    hint.textContent='파일 이름을 확인하고 있어요.';
    try{
      const {matched,skipped,saved}=await linked.add(files);
      changed=changed||matched>0;
      if(matched)for(const song of songs)delete song.levels;
      hint.textContent=matched?matched+'곡을 연결했어요.'+(skipped?' 맞지 않는 파일 '+skipped+'개는 뺐어요.':'')+(saved?'':' 저장 공간이 없어 이 탭에서만 쓸 수 있어요.'):'맞는 곡이 없어요. 파일 이름을 ‘아이유 - Blueming.mp3’처럼 바꿔 주세요.';
      loadChoice();
    }catch{
      hint.textContent='파일을 읽지 못했어요. 음악 파일을 다시 선택해 주세요.';
    }finally{pending(false);}
  }
  $('#chooseFiles').onclick=()=>$('#files').click();
  $('#chooseFolder').onclick=()=>$('#folderFiles').click();
  for(const el of [$('#files'),$('#folderFiles')])el.onchange=()=>{
    const files=Array.from(el.files);
    el.value='';
    importFiles(files);
  };
  const drop=$('#filedrop');
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag');};
  drop.ondragleave=()=>drop.classList.remove('drag');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');importFiles([...e.dataTransfer.files]);};
  $('#clearFiles').onclick=async()=>{
    if(loading||!confirm('이 브라우저에 저장한 음원 연결을 모두 해제할까요? 원본 파일은 그대로 남아요.'))return;
    pending(true);
    changed=true;
    const cleared=await linked.clear();
    for(const song of songs)delete song.levels;
    hint.textContent=cleared?'파일 연결을 모두 해제했어요.':'이 탭에서는 해제했어요. 브라우저 저장소를 지우지 못했어요.';
    pending(false);loadChoice();
  };

  for(const [key,[name]] of Object.entries(themes)){
    const group=document.createElement('optgroup');
    group.label=name;
    for(const song of songs.filter(s=>s.key===key))group.append(new Option(song.artist+' - '+song.title,song.id));
    pick.append(group);
  }
  pick.onchange=loadChoice;
  $('#videoHint').textContent=videoEnabled?'내가 올린 영상이 결과 창 안에 함께 나와요. 퍼가기를 허용한 영상만 재생돼요.':'파일로 열면 YouTube 영상을 넣을 수 없어요. ‘행운송 웹 실행.cmd’로 열어 주세요.';
  for(const control of [pick,videoURL,$('#storeVideo')])control.disabled=!videoEnabled;
  function readVideoId(url){
    try{
      const u=new URL(url.trim());
      if(u.protocol!=='https:'||u.username||u.password)return null;
      const host=u.hostname.replace(/^(www\.|m\.)/,'');
      let id;
      if(host==='youtu.be')id=u.pathname.slice(1);
      if(host==='youtube.com'||host==='youtube-nocookie.com'){
        id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})\/?$/)?.[1];
      }
      return isID(id)?id:null;
    }catch{return null;}
  }
  function updateVideo(id){
    if(!videoEnabled)return;
    if(id)uploads[pick.value]=id;
    else delete uploads[pick.value];
    set('uploads',uploads);
    changed=true;
    loadChoice();summary();
    $('#videoStatus').textContent=id?'영상을 연결했어요.':'영상 연결을 해제했어요.';
  }
  $('#storeVideo').onclick=()=>{
    const id=readVideoId(videoURL.value);
    if(id)updateVideo(id);
    else $('#videoStatus').textContent='YouTube 영상 주소를 확인해 주세요.';
  };
  $('#unlinkVideo').onclick=()=>updateVideo(null);

  // Import only explicit, well-formed YouTube addresses. Nothing is loaded while importing.
  $('#importList').disabled=!videoEnabled;
  $('#saveList').onclick=()=>{
    const rows=songs.map(song=>[song.id,song.fate,song.artist,song.title,
      videoFor(song.id)?'https://youtu.be/'+videoFor(song.id):''].join('\t'));
    const blob=new Blob(['\uFEFF코드\t운세\t가수\t곡명\tYouTube URL\r\n'+rows.join('\r\n')],{type:'text/tab-separated-values;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='내 영상 링크.tsv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('#importList').onclick=()=>$('#linksFile').click();
  $('#linksFile').onchange=async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!videoEnabled||!file)return;
    const report=$('#listReport');
    if(file.size>1024*1024){report.textContent='1MB 이하의 TSV 파일을 골라 주세요.';return;}
    let text;
    try{text=await file.text();}catch{report.textContent='목록 파일을 읽지 못했어요.';return;}
    let skipped=0;
    const entries=new Map();
    const unquote=s=>s.trim().replace(/^"(.*)"$/,'$1').replaceAll('""','"');
    for(const row of text.split(/\r?\n/)){
      const [id,,artist,title,url]=row.split('\t').map(unquote);
      if(!url||id==='코드')continue;
      const song=byId.get(id),videoId=readVideoId(url);
      if(!song||!videoId||title!==song.title||artist!==song.artist||entries.has(id)){skipped++;continue;}
      entries.set(id,videoId);
    }
    if(!entries.size){report.textContent='연결할 주소를 찾지 못했어요. 양식의 마지막 열을 확인해 주세요.';return;}
    for(const [id,videoId] of entries)uploads[id]=videoId;
    const saved=set('uploads',uploads);
    changed=true;
    pick.value=entries.keys().next().value;
    loadChoice();summary();
    report.textContent=entries.size+'곡을 연결했어요.'+(skipped?' 잘못된 행 '+skipped+'개는 뺐어요.':'')+(saved?'':' 저장 공간이 없어 이 탭에서만 쓸 수 있어요.');
  };

  // ---------- Start ----------
  updateCollection();
  if(first){
    const note=$('.ask small'), title=byId.get(first).title;
    note.textContent='내 '+year+'년 첫 곡은 〈'+title+'〉';
  }
  // The last letter also fetches the two hanja that the bold face borrows from the regular one.
  const fonts=Promise.all(['700 48px Galmuri','400 48px Galmuri','400 15px Galmuri14'].map(f=>document.fonts.load(f,'올해의 행운송英'))).catch(()=>{});
  fonts.then(()=>{
    Stage.redraw();Stage.start();
    // Prepare the largest letters now, so nothing stutters during the first draw.
    for(const face of ['gold','red','mint','pink'])Letters.plate('하나 남았다!',{scale:2,face});
  });
  // The TV is asleep until the program is run.
  const bed=$('#bed'), pillow=bed.getContext('2d'), sleeper=document.createElement('canvas');
  sleeper.width=bed.width;sleeper.height=bed.height;
  const zed=['1111','0001','0010','0100','1111'];
  function doze(time,awake=0){
    const w=bed.width, h=bed.height, breath=Math.sin(time*1.7);
    pillow.drawImage(Face.screen('fear',w,h),0,0);
    if(!awake){pillow.globalCompositeOperation='multiply';pillow.fillStyle='#b4606e';pillow.fillRect(0,0,w,h);pillow.globalCompositeOperation='source-over';}
    Face.paint(sleeper,{x:w/2,y:21+(awake?0:Math.round(breath*.8)),mood:awake?'wow':'sleep',open:awake?.6:.15+.2*Math.max(0,breath),pop:awake});
    pillow.drawImage(sleeper,0,0);
    if(awake)return;
    // Three letters z on their way up
    for(let i=0;i<3;i++){
      const u=(time*.3+i/3)%1, x=Math.round(w/2+43+u*18+Math.sin(u*7+i)*2), y=Math.round(17-u*17), big=u>.45?1:0;
      pillow.fillStyle='rgba(255,243,220,'+Math.min(1,(1-u)*2.4,u*6).toFixed(2)+')';
      zed.forEach((row,j)=>[...row].forEach((c,k)=>{if(c==='1')pillow.fillRect(x+k,y+j,1+(big&&(j===0||j===4)&&k===3?1:0),1);}));
    }
  }
  const still=Stage.calm.matches, dream=setInterval(()=>doze(performance.now()/1000),still?1e6:110);
  doze(still?1:performance.now()/1000);
  $('#run').onclick=async()=>{
    const gate=$('#gate');
    if($('#run').disabled)return;
    $('#run').disabled=true;
    clearInterval(dream);
    // Unlocks the sound inside this tap. Later parts of the show start it without one.
    Sound.unlock().then(()=>Sound.peep('wow'));
    for(const pop of [1,.5,0]){doze(0,pop||.01);await new Promise(resolve=>setTimeout(resolve,90));}
    gate.classList.add('leaving');
    await fonts;
    await new Promise(resolve=>setTimeout(resolve,210));
    gate.remove();
    await Show.boot();
    $('#spin').focus({preventScroll:true});
  };
  $('#run').focus({preventScroll:true});
})();
