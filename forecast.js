/* A song's 30-second preview read as a year: 48 strength steps, four for each month.
   The same song always gives the same year. */
const Forecast=(()=>{
  const climax={
    money:'통장이 제일 신나는 달',love:'심장이 제일 빨리 뛰는 달',health:'몸이 제일 가벼운 달',
    happiness:'제일 많이 웃는 달',jackpot:'크게 한 번 터지는 달',connection:'반가운 사람을 만나는 달',
    exam:'애쓴 만큼 돌아오는 달',career:'일이 술술 풀리는 달',travel:'훌쩍 떠나기 좋은 달',
    fame:'다들 나를 찾는 달',success:'제일 높이 올라가는 달',reunion:'그리운 얼굴을 보는 달',
    rainbow:'소원이 한꺼번에 오는 달',triple:'행운이 세 번 겹치는 달',wild:'아무도 예상 못 한 달'
  };
  const lines={
    openLow:['조용히 문을 열어요','몸부터 천천히 풀어요','살금살금 시작해요'],
    openHigh:['첫 주부터 바빠요','시작부터 볼륨이 커요','문 열자마자 신나요'],
    up:['슬슬 흥이 올라요','발걸음이 빨라져요','좋은 소식이 들려요','하나둘 풀리기 시작해요','할 일이 재미있어져요'],
    down:['잠깐 숨을 골라요','한 박자 쉬어 가요','느긋하게 걸어요','속도를 조금 늦춰요','주말이 반가워져요'],
    high:['기세가 이어져요','신나는 날이 계속돼요','하는 일마다 박자가 맞아요','달력이 꽉 차요'],
    low:['잔잔하게 흘러가요','조용히 힘을 모아요','별일 없어서 좋아요','차분하게 준비해요'],
    rest:['올해 제일 고요한 달이에요','푹 쉬어 가는 달이에요'],
    before:['곧 제일 좋은 때가 와요','다음 달을 기대해도 돼요'],
    after:['여운이 오래가요','좋은 기운이 남아 있어요'],
    endHigh:['끝까지 신나게 달려요','축제처럼 마무리해요'],
    endLow:['조용히 웃으며 끝나요','느긋하게 마무리해요']
  };
  const weeks=['첫째','둘째','셋째','넷째'];
  const hash=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0;};
  function invent(seed){
    // Used only when a song has no measured preview.
    const out=[];let v=6;
    for(let i=0;i<48;i++){seed=Math.imul(seed,1664525)+1013904223>>>0;v+=(seed/2**32-.47)*5;v=Math.max(3,Math.min(13,v));out.push(Math.round(v));}
    out[20+seed%22]=15;
    return out;
  }
  const cache=new Map();
  function read(song){
    if(cache.has(song.id))return cache.get(song.id);
    const levels=song.levels||(song.preview?[...song.preview.wave].map(c=>parseInt(c,16)):invent(hash(song.id)));
    let peak=0,best=-1;
    levels.forEach((v,i)=>{const e=v*3+(levels[i-1]??v)+(levels[i+1]??v);if(e>best){best=e;peak=i;}});
    const mean=Array.from({length:12},(_,m)=>levels.slice(m*4,m*4+4).reduce((a,b)=>a+b)/4);
    const average=mean.reduce((a,b)=>a+b)/12, top=Math.floor(peak/4);
    const quiet=mean.indexOf(Math.min(...mean));
    const used=new Map(), seed=hash(song.artist+song.title);
    const say=(kind,m)=>{
      const list=lines[kind], n=used.get(kind)??(seed>>>m)%list.length;
      used.set(kind,(n+1)%list.length);
      return list[n%list.length];
    };
    const months=mean.map((v,m)=>{
      const change=m?v-mean[m-1]:0;
      if(m===top)return climax[song.key]+'이에요';
      if(m===0)return say(v>average?'openHigh':'openLow',m);
      if(m===11)return say(v>average?'endHigh':'endLow',m);
      if(m===quiet)return say('rest',m);
      if(m===top-1)return say('before',m);
      if(m===top+1)return say('after',m);
      if(change>1.4)return say('up',m);
      if(change<-1.4)return say('down',m);
      return say(v>=average?'high':'low',m);
    });
    const result={levels,months,peak,month:top,when:(top+1)+'월 '+weeks[peak%4]+' 주'};
    cache.set(song.id,result);
    return result;
  }
  // A track of the listener's own is measured here, the same way the previews were.
  function measure(buffer){
    const n=buffer.length, size=n/48, bins=[];
    const a=buffer.getChannelData(0), b=buffer.numberOfChannels>1?buffer.getChannelData(1):a;
    const hop=Math.max(1,Math.floor(n/480000));
    for(let i=0;i<48;i++){
      let sum=0,count=0;
      for(let k=Math.floor(i*size);k<Math.floor((i+1)*size);k+=hop){const v=(a[k]+b[k])/2;sum+=v*v;count++;}
      bins.push(10*Math.log10(sum/Math.max(1,count)+1e-7));
    }
    const sorted=bins.slice().sort((x,y)=>x-y), low=Math.max(sorted[2],sorted[45]-22), high=sorted[47];
    return bins.map(v=>Math.max(1,Math.min(15,Math.round(2+13*(v-low)/Math.max(1,high-low)))));
  }
  function own(song,buffer){cache.delete(song.id);song.levels=measure(buffer);}

  // The graph, used by the window and by the saved card. One unit is one pixel of the art.
  function paint(g,{x=0,y=0,u,view,colors,done=0,bar=-1,digits=0}){
    const [bright,soft]=colors, at=done*48, base=36, now=bar<0?-1:Math.floor(bar/4);
    const rect=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a*u,y+b*u,w*u,h*u);};
    for(let i=0;i<48;i++){
      const m=Math.floor(i/4), px=i*3+m, h=view.levels[i]*2, on=i<at, best=i===view.peak;
      rect(px,base-h,2,h,best?(on?'#fff09d':'#b5812f'):i===bar?'#ffffff':on?bright:'#64293a');
      rect(px,base-h,2,1,best?(on?'#ffffff':'#ffc83d'):on?soft:'#8f3f50');
      if(best){
        const c=on?'#ffffff':'#ffc83d', top=base-h-5;
        const left=Math.max(1,px);   // Stays whole on the very first bar.
        rect(left,top-1,2,4,c);rect(left-1,top,4,2,c);
      }
    }
    g.textAlign='center';g.textBaseline='alphabetic';
    // Digits stay on Galmuri's own grid: whole multiples of 12 device pixels.
    const size=digits||Math.max(12,Math.floor(9.2*u/12)*12);
    g.font='400 '+size+'px Galmuri';
    for(let m=0;m<12;m++){
      const left=m*13;
      if(m===now){rect(left,37.5,11,10.5,bright);g.fillStyle='#0d060c';}
      else g.fillStyle=m*4<at?'#fff3dc':'#b08a80';
      g.fillText(String(m+1),Math.round(x+(left+5.5)*u),Math.round(y+42.75*u+size*.36));
    }
  }
  return {read,own,paint};
})();
