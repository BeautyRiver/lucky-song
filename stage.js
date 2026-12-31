/* The room, the machine and the close-up, all on one low-resolution canvas.
   show.js decides what happens; this file only moves and draws it. */
const Stage=(()=>{
  const canvas=document.querySelector('#stage'), ctx=canvas.getContext('2d');
  const bloom=document.querySelector('#bloom'), bctx=bloom.getContext('2d');
  // The device decides how much moves, until the visitor chooses in the guide window.
  const wish=matchMedia('(prefers-reduced-motion: reduce)');
  const calm={choice:null,get matches(){return this.choice??wish.matches;},choose(v){this.choice=v;mark();}};
  const mark=()=>document.documentElement.classList.toggle('calm',calm.matches);
  wish.addEventListener?.('change',mark);mark();
  const {body,glass,reel,button,lamp,bulbs,paper,drum,smear,keys,beacons}=Cabinet;
  const {symbols}=Art;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mixHex=(a,b,t)=>{
    const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
    return [16,8,0].map(s=>((x>>s&255)+((y>>s&255)-(x>>s&255))*t));
  };
  const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const ease={
    linear:t=>t,
    in:t=>t*t*t,
    out:t=>1-(1-t)**3,
    both:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,
    back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,
    snap:t=>1-2**(-10*t)
  };

  // ---------- Geometry ----------
  const view={W:195,H:332,k:1,px:2,ox:9,oy:92,floor:300,cx:97};
  let rooms={},lights={},screens=[],ready=false;
  function resize(){
    const dpr=window.devicePixelRatio||1;
    const w=Math.max(280,innerWidth),h=Math.max(340,innerHeight);
    let k=Math.min(w*dpr/187,h*dpr/300);
    k=k>=2?Math.floor(k):Math.max(1,Math.floor(k*4)/4);
    const px=k/dpr, W=Math.ceil(w/px), H=Math.ceil(h/px);
    const nav=Math.ceil(46/px)+2;
    const spare=Math.max(0,H-nav-Cabinet.size.h-62);
    const oy=Math.round(H-nav-Cabinet.size.h-spare*.3);
    Object.assign(view,{W,H,k,px,cx:Math.round(W/2)-3,ox:Math.round(W/2)-3-88,oy,floor:oy+205});
    if(canvas.width!==W||canvas.height!==H){
      canvas.width=W;canvas.height=H;
      bloom.width=Math.ceil(W/4);bloom.height=Math.ceil(H/4);
      rooms={};lights={};screens=[];
      for(const c of [canvas,bloom]){c.style.width=W*px+'px';c.style.height=H*px+'px';}
      layoutScreens();
    }
    const root=document.documentElement.style;
    root.setProperty('--px',px+'px');
    root.setProperty('--ox',view.ox*px+'px');
    root.setProperty('--oy',view.oy*px+'px');
    // Pixel type is crisp only when one dot covers whole device pixels.
    const crisp=(dots,target)=>{
      const step=dots/dpr, n=Math.max(1,Math.round(target/step)), size=n*step;
      return Math.abs(size-target)/target<.18?size:target;
    };
    root.setProperty('--body',crisp(15,15)+'px');
    root.setProperty('--small',crisp(12,12)+'px');
    root.setProperty('--mid',crisp(12,18)+'px');
    root.setProperty('--large',crisp(12,24)+'px');
    root.setProperty('--act',dpr>1.4?'700 '+crisp(12,16)+'px/1.1 Galmuri':'400 15px/1.1 Galmuri14');
    ready=true;
  }

  // ---------- The dark arcade: a wall of switched-off sets ----------
  const CW=58,CH=48;
  function layoutScreens(){
    const {W,cx,floor}=view, half=Math.ceil(W/2/CW)+1;
    for(let r=0;floor-(r+1)*CH>-CH;r++)for(let c=-half;c<=half;c++){
      const x=cx+c*CW-CW/2, y=floor-(r+1)*CH;
      if(x>W||x+CW<0)continue;
      const seed=Math.abs((c*73+r*151)%97)/97;
      screens.push({x,y,c,r,seed,near:Math.hypot(c*1.1,(y+24-view.oy-52)/CH),open:0,want:0,blink:seed*4});
    }
  }
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const lamplight={
    fear:['#1c0b1e','#741426','#ff3a34'],cozy:['#0a1a2e','#0b6f6c','#2be0b0'],
    crush:['#230f30','#8e1c5e','#ff5f98'],gold:['#1e0f14','#7c4412','#ffb02c'],
    all:['#1a1030','#5a2a80','#d070e0']
  };
  function lightOf(tone){
    return lights[tone]??=glow(view.W,view.H,view.cx,view.oy+58,tone);
  }
  function glow(W,H,cx,cy,tone,size=1){
    const c=sheet(W,H), g=c.getContext('2d'), image=g.createImageData(W,H), d=image.data, steps=13;
    const [a,b,t]=lamplight[tone].map(hex=>mixHex(hex,hex,0));
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const u=(x-cx)/128/size, v=(y-cy)/(y<cy?122:170)/size;
      let e=Math.exp(-(u*u+v*v)*1.15), h=Math.exp(-(((x-cx)/86/size)**2+((y-cy)/64/size)**2));
      const n=(bayer[(y&3)*4+(x&3)]+.5)/16/steps;
      e=Math.floor((e+n)*steps)/steps;h=Math.floor((h+n)*steps)/steps;
      const i=(y*W+x)*4;
      for(let k=0;k<3;k++)d[i+k]=a[k]+(b[k]-a[k])*e+(t[k]-b[k])*h*.72;
      d[i+3]=255;
    }
    g.putImageData(image,0,0);
    return c;
  }
  const setSprite=[0,1].map(kind=>Art.surface(CW-3,CH-3,({rect})=>{
    const R=(x,y,w,h,r,c)=>Cabinet.rounded(rect,x,y,w,h,r,c);
    R(0,0,55,45,4,'#241c26');R(1,1,53,42,4,'#8c7a88');R(1,2,53,41,4,'#6f5f6c');R(2,4,51,37,3,'#5c4d5a');
    rect(5,1,45,1,'#cbb8c2');rect(1,5,1,30,'#a08e9b');
    R(4,5,kind?47:41,31,5,'#1d151e');R(5,6,kind?45:39,29,4,'#0f0a11');
    for(let i=0;i<9;i++)rect(8+i,9+(8-i),1,1,'#3b2f3c');
    for(let i=0;i<5;i++)rect(8+i,9+(4-i),2,1,'#4a3c4a');
    if(kind)for(let i=0;i<6;i++)rect(8+i*3,38,2,2,'#2b212b');
    else{rect(47,8,4,4,'#2b212b');rect(48,8,2,2,'#a08e9b');rect(47,15,4,4,'#2b212b');rect(48,15,2,2,'#a08e9b');for(let i=0;i<5;i++)rect(47,23+i*2,4,1,'#352a35');}
    rect(kind?46:48,39,2,1,'#c05050');
  }));
  function roomOf(tone){
    if(rooms[tone])return rooms[tone];
    const {W,H,floor}=view, c=sheet(W,H), g=c.getContext('2d');
    g.fillStyle='#4a3c4a';g.fillRect(0,0,W,H);
    for(const s of screens)g.drawImage(setSprite[s.seed>.5?1:0],s.x+1,s.y+2);
    // Skirting and a tiled floor
    g.fillStyle='#6b5a68';g.fillRect(0,floor-2,W,1);g.fillStyle='#1a121a';g.fillRect(0,floor-1,W,2);
    g.fillStyle='#3a2e3a';g.fillRect(0,floor+1,W,H-floor);
    for(let y=floor+1,i=0;y<H;i++){
      const h=3+i*3;
      for(let x=-1;x<W/(18+i*8)+1;x++){
        const w=18+i*8, off=view.cx-Math.ceil(view.cx/w)*w;
        if((x+i)%2===0){g.fillStyle='#54445a';g.fillRect(Math.round(off+x*w-w/2),y,w,h);}
      }
      g.fillStyle='#251c26';g.fillRect(0,y,W,1);
      y+=h;
    }
    g.globalCompositeOperation='multiply';
    g.drawImage(lightOf(tone),0,0);
    g.globalCompositeOperation='source-over';
    // Shade the title area a little so the enamel stays readable.
    const shade=g.createLinearGradient(0,0,0,view.oy);
    shade.addColorStop(0,'rgba(5,2,8,.62)');shade.addColorStop(1,'rgba(5,2,8,.12)');
    g.fillStyle=shade;g.fillRect(0,0,W,view.oy);
    return rooms[tone]=c;
  }
  // ---------- State ----------
  const strip=['money','love','health','happiness','jackpot','connection','exam','career','travel','fame','success','reunion'];
  const reels=[0,1,2].map(i=>({i,pos:i*4,speed:0,path:null,set:new Map(),order:[],hit:-9,glow:0,lit:1,last:0}));
  const s={
    tone:'fear',room:'fear',tube:0,lit:1,snow:0,dark:1,title:0,lampMode:'off',latched:0,beacon:0,wall:0,wallTone:'fear',
    pull:0,press:0,shake:0,flash:0,flashColor:'#fff',tear:0,win:0,rays:0,dim:0,static:0,beam:0,blackout:0,
    face:{mood:'sleep',passing:'calm',until:0,shut:0,blink:0,nextBlink:2,dx:0,dy:0,tx:0,ty:0,say:0,open:0,sing:false,pop:0,shiver:0,follow:true}
  };
  const caption={plates:[],t:0,shake:0,visible:false,low:false,shine:true};
  const big={on:false,canvas:sheet(8,8),f:2,y:0,light:0,mood:'calm',shut:0,open:0,sing:false,dx:0,dy:0,pop:0,tone:'fear',levels:null,grid:0,card:0,rays:0,bars:0,mark:0,shine:0,goal:null,leave:0};
  const bits=[];
  let clock=0,frameId=0,pointer=null,frameCount=0,lift=0;

  // ---------- Small tween engine. skip() finishes everything that is waiting. ----------
  const tweens=new Set(), timers=new Set();
  let hurry=false;
  function tween(target,props,ms,how='out'){
    return new Promise(resolve=>{
      const from=Object.fromEntries(Object.keys(props).map(k=>[k,target[k]]));
      if(hurry||ms<=0){Object.assign(target,props);resolve();return;}
      for(const t of tweens)if(t.target===target)for(const k of Object.keys(props))delete t.props[k];
      tweens.add({target,props:{...props},from,ms,t:0,how:ease[how]||ease.out,resolve});
    });
  }
  function wait(ms){
    return new Promise(resolve=>{
      if(hurry||ms<=0){resolve();return;}
      timers.add({left:ms,resolve});
    });
  }
  function until(test,limit=6000){
    return new Promise(resolve=>{
      if(hurry||test())return resolve(true);
      timers.add({left:limit,test,resolve});
    });
  }
  function hurryUp(on=true){
    hurry=on;
    if(!on)return;
    for(const t of [...tweens]){Object.assign(t.target,t.props);tweens.delete(t);t.resolve();}
    for(const t of [...timers]){timers.delete(t);t.resolve(true);}
  }
  function advance(dt){
    for(const t of [...tweens]){
      t.t+=dt*1000;
      const u=t.how(clamp(t.t/t.ms));
      for(const k of Object.keys(t.props))t.target[k]=t.from[k]+(t.props[k]-t.from[k])*u;
      if(t.t>=t.ms){Object.assign(t.target,t.props);tweens.delete(t);t.resolve();}
    }
    for(const t of [...timers]){
      t.left-=dt*1000;
      if(t.test&&t.test()){timers.delete(t);t.resolve(true);}
      else if(t.left<=0){timers.delete(t);t.resolve(!t.test);}
    }
  }

  // ---------- Reels ----------
  const PITCH=46, FAST=15;
  const symbolAt=(r,n)=>r.set.get(n)??r.order[((n%r.order.length)+r.order.length)%r.order.length];
  function shuffle(list){
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  for(const r of reels){r.order=shuffle(strip);r.set.set(r.pos,['money','jackpot','love'][r.i]);}
  function spinUp(){
    for(const r of reels){
      const keep=symbolAt(r,Math.round(r.pos));
      r.pos=Math.round(r.pos);r.order=shuffle(strip);r.set.clear();r.set.set(r.pos,keep);
      r.hit=-9;r.glow=0;r.lit=1;
      const t0=clock+r.i*.07, p0=r.pos;
      r.path=t=>{
        const u=Math.max(0,t-t0);
        return p0-(u<.13?.16*Math.sin(u/.13*Math.PI):0)+(u<.42?FAST*u*u/.84:FAST*(u-.21));
      };
      r.stop=null;
    }
  }
  const other=(...avoid)=>{let k;do k=strip[Math.floor(Math.random()*strip.length)];while(avoid.includes(k));return k;};
  // Brings one reel to rest on `key`. The mode decides how.
  function halt(i,key,{mode='quick',seconds=.3,onBeat}={}){
    const r=reels[i], p0=r.path?r.path(clock):r.pos, t0=clock;
    const events=[];
    let end,target;
    const place=(n,k)=>r.set.set(n,k);
    if(mode==='quick'||mode==='dark'){
      const d=mode==='dark'?seconds:Math.max(.2,seconds);
      target=Math.max(Math.ceil(p0)+2,Math.round(p0+FAST*d/2));
      place(target,key);place(target+1,other(key));place(target-1,other(key));
      r.path=t=>{const u=clamp((t-t0)/d);return p0+(target-p0)*(2*u-u*u);};
      end=t0+d;
    }else{
      // A long brake with a near miss. Both variants cover about eleven symbols.
      const A=1.15,B=mode==='rewind'?1.0:1.45,v1=2.5,hang=mode==='rewind'?.95:.62;
      const span=(FAST+v1)/2*A+v1/2*B, stop=Math.max(Math.ceil(p0)+8,Math.round(p0+span)), f=(stop-p0)/span;
      target=mode==='rewind'?stop-1:stop+1;
      const near=other(key);
      for(let n=Math.ceil(p0)+1;n<=stop+2;n++)place(n,other(symbolAt(r,n-1),key));
      place(stop,near);place(target,key);
      if(mode==='rewind')place(stop+1,other(near,key));else place(stop+2,other(key));
      r.path=t=>{
        const u=t-t0;
        if(u<A)return p0+f*(FAST*u-(FAST-v1)*u*u/(2*A));
        const w=u-A, pa=f*(FAST+v1)/2*A;
        if(w<B)return p0+pa+f*(v1*w-v1*w*w/(2*B));
        const h=w-B;
        if(h<hang)return stop+(mode==='crawl'?.07:-.05)*Math.sin(h*26)*Math.exp(-h*3.4);
        const c=clamp((h-hang)/(mode==='rewind'?.34:.15));
        return stop+(target-stop)*(mode==='rewind'?ease.both(c):c*c);
      };
      events.push([t0+A+B,'near']);
      end=t0+A+B+hang+(mode==='rewind'?.34:.15);
    }
    return new Promise(resolve=>{
      r.stop={end,target,events,onBeat,resolve,key};
    });
  }
  function land(r){
    const {target,resolve,key}=r.stop;
    r.pos=target;r.path=null;r.stop=null;r.hit=clock;r.set.set(target,key);
    resolve();
  }
  function setReels(keys){
    reels.forEach((r,i)=>{r.path=null;r.stop=null;r.pos=Math.round(r.pos);r.set.set(r.pos,keys[i]);});
  }
  function swap(i,key){
    const r=reels[i];
    r.path=null;r.stop=null;r.pos=Math.round(r.pos);r.set.set(r.pos,key);r.hit=clock;
  }
  function moveReels(){
    for(const r of reels){
      if(!r.path)continue;
      const before=r.pos;
      r.pos=r.path(clock);
      r.speed=(r.pos-before);
      if(r.stop){
        while(r.stop.events.length&&clock>=r.stop.events[0][0])r.stop.onBeat?.(r.stop.events.shift()[1]);
        if(clock>=r.stop.end||hurry){land(r);continue;}
      }
      const n=Math.floor(r.pos+.5);
      if(n!==r.last){r.last=n;api.onTick?.(r.i,!!r.stop);}
    }
  }
  const strips=sheet(reel.w,reel.h), rx=strips.getContext('2d');
  function drawReel(r){
    const x=view.ox+reel.x[r.i], y=view.oy+reel.y, age=clock-r.hit;
    rx.globalAlpha=1;rx.drawImage(paper,0,0);
    const quick=r.path&&(!r.stop||clock-r.stop.end<-.5)&&Math.abs(r.speed)>.12;
    const bounce=age<.24&&!calm.matches?Math.round(5*Math.sin(age/.24*Math.PI*2)*(1-age/.24)):0;
    const base=Math.floor(r.pos);
    for(let n=base-1;n<=base+2;n++){
      const sprite=symbolAt(r,n), top=Math.round((r.pos-n)*PITCH)+7+bounce;
      if(top>reel.h||top<-60)continue;
      if(quick)rx.drawImage(smear[sprite],4,top-11);
      else rx.drawImage(symbols[sprite],4,top);
    }
    if(age<.26){rx.globalAlpha=(1-age/.26)*.85;rx.fillStyle='#fffbe0';rx.fillRect(0,0,reel.w,reel.h);rx.globalAlpha=1;}
    if(s.win&&!r.path){
      const on=Math.floor(clock*5.6+r.i*.5)%2===0;
      rx.fillStyle=Face.tones[s.tone].glow;
      rx.globalAlpha=on?.95:.4;
      rx.fillRect(0,0,reel.w,2);rx.fillRect(0,reel.h-2,reel.w,2);rx.fillRect(0,0,2,reel.h);rx.fillRect(reel.w-2,0,2,reel.h);
      rx.globalAlpha=1;
    }
    rx.drawImage(drum,0,0);
    ctx.drawImage(strips,x,y);
    // Four-point glints as the reel locks
    if(age<.34&&!calm.matches){
      const u=age/.34, size=Math.round(5*Math.sin(Math.PI*u));
      for(const [dx,dy] of [[-17,-15],[17,-13],[-15,15],[16,16]])
        sparkle(x+22+Math.round(dx*(.9+.5*u)),y+25+Math.round(dy*(.9+.5*u)),size,'#fff8c8');
    }
  }
  function sparkle(x,y,r,color){
    if(r<1)return;
    ctx.fillStyle=color;
    ctx.fillRect(x,y-r,1,2*r+1);ctx.fillRect(x-r,y,2*r+1,1);
    if(r>2)ctx.fillRect(x-1,y-1,3,3);
  }

  // ---------- The face on the tube ----------
  const face=s.face;
  // Both run from -1 to 1. The reels are straight down.
  function lookAt(x,y){face.tx=clamp(x,-1,1);face.ty=clamp(y,-1,1);}
  // With a time the feeling passes by itself. Without one it stays.
  function feel(mood,ms=0){
    if(ms){face.passing=mood;face.until=clock+ms/1000;}
    else{face.mood=mood;face.until=0;}
  }
  const mood=()=>clock<face.until?face.passing:face.mood;
  // A singing mouth follows the voice in the song, or the drums while the reels turn.
  function lips(){
    const v=Sound.voice();
    if(v!=null)return v;
    const p=api.beat?.();
    return p==null?0:.12+.62*Math.max(0,Math.cos(p%1*Math.PI*2));
  }
  function moveFace(dt){
    if(face.follow){
      if(pointer&&clock-pointer.t<3.5){
        const dx=pointer.x-view.cx, dy=pointer.y-(view.oy+glass.y+26), d=Math.hypot(dx,dy)||1, reach=Math.min(1,d/90);
        lookAt(dx/d*reach,dy/d*reach);
      }else{
        const hop=Math.floor(clock*.32)%8;
        lookAt([0,-.8,0,.75,.2,-.3,0,.9][hop],[0,.2,0,-.3,.7,0,.4,.2][hop]);
      }
    }
    const k=1-Math.exp(-dt*12);
    face.dx+=(face.tx-face.dx)*k;face.dy+=(face.ty-face.dy)*k;
    face.open+=((face.sing?lips():face.say)-face.open)*(1-Math.exp(-dt*26));
    face.pop*=Math.exp(-dt*8);face.shiver*=Math.exp(-dt*3.2);
    face.blink=Math.max(0,face.blink-dt/.2);
    if(clock>face.nextBlink){face.nextBlink=clock+1.8+Math.random()*3.6;face.blink=1;}
  }
  const lids=f=>Math.max(f.shut,f.blink>0?Math.sin(f.blink*Math.PI)**.6:0);
  // Loose static for the tube. The face stays visible between the dots.
  const fog=[0,1].map(()=>{
    const c=sheet(192,96),g=c.getContext('2d'),ink=['#fff3dc','#fff3dc','#c9303a','#c9303a','#3b0d18'];
    for(let i=0;i<192*96*.34;i++){
      const v=Math.random();
      g.fillStyle=ink[Math.floor(v*5)];
      g.fillRect(Math.floor(Math.random()*192),Math.floor(Math.random()*96),v<.2?3:1,1);
    }
    return c;
  });
  const tube=sheet(glass.w,glass.h), tubeCtx=tube.getContext('2d'), faceSheet=sheet(glass.w,glass.h);
  const corner=[5,3,2,1,1];
  function drawTube(){
    const x=view.ox+glass.x,y=view.oy+glass.y-lift,{w,h}=glass;
    ctx.fillStyle='#050206';ctx.fillRect(x+2,y,w-4,h);ctx.fillRect(x,y+2,w,h-4);
    if(s.tube>0){
      const u=clamp(s.tube), tall=Math.max(1,Math.round(h*(u<.5?.03+u*.06:ease.out((u-.5)*2)))), wide=Math.max(2,Math.round(w*(u<.5?ease.out(u*2):1)));
      const X=x+Math.round((w-wide)/2),Y=y+Math.round((h-tall)/2);
      if(tall<=4){ctx.fillStyle='#fff3dc';ctx.fillRect(X,Y,wide,tall);}
      else{
        const shake=face.shiver>.05&&!calm.matches?(frameCount>>1&1?1:-1)*Math.min(1.4,face.shiver):0;
        tubeCtx.drawImage(Face.screen(s.tone,w,h),0,0);
        tubeCtx.drawImage(Face.paint(faceSheet,{x:61+shake,y:24,name:s.tone,mood:mood(),dx:face.dx,dy:face.dy,shut:lids(face),open:face.open,pop:face.pop}),0,0);
        tubeCtx.fillStyle='rgba(70,10,30,.13)';
        for(let j=Math.floor(clock*9)&1;j<h;j+=3)tubeCtx.fillRect(0,j,w,1);
        // Rounded like the glass in front of it
        tubeCtx.fillStyle='#050206';
        corner.forEach((n,i)=>{for(const j of [i,h-1-i]){tubeCtx.fillRect(0,j,n,1);tubeCtx.fillRect(w-n,j,n,1);}});
        // The picture can be turned down like a lamp instead of being switched off.
        if(s.lit<1){tubeCtx.fillStyle='rgba(5,2,6,'+(1-clamp(s.lit)).toFixed(3)+')';tubeCtx.fillRect(0,0,w,h);}
        ctx.drawImage(tube,0,0,w,h,X,Y,wide,tall);
      }
    }
    if(s.snow>.01){
      ctx.globalAlpha=Math.min(1,s.snow*1.4);
      ctx.drawImage(fog[frameCount%2],Math.floor(Math.random()*70),Math.floor(Math.random()*42),w-2,h,x+1,y,w-2,h);
      ctx.globalAlpha=1;
    }
    // Glass reflection
    ctx.globalAlpha=s.tube>.7?.2:.1;ctx.fillStyle='#fffaf0';
    for(let i=0;i<11;i++)ctx.fillRect(x+6+11-i,y+3+i,7,1);
    ctx.globalAlpha=s.tube>.7?.13:.06;
    for(let i=0;i<11;i++)ctx.fillRect(x+17+11-i,y+3+i,2,1);
    ctx.globalAlpha=1;
  }

  // ---------- Sparks, hearts and coins ----------
  const shapes={
    heart:['..xx...xx..','.x##x.x##x.','x#oo#x####x','x#o#######x','x#########x','.x#######x.','..x#####x..','...x###x...','....x#x....','.....x.....'],
    star:['.....x.....','....x#x....','....x#x....','xxxx#o#xxxx','.x##oo###x.','..x#o###x..','..x#####x..','.x##xxx##x.','.x#x...x#x.','.xx.....xx.'],
    note:['...xxxxxxx','...x#####x','...xxxxx#x','...x#x.x#x','...x#x.x#x','...x#x.x#x','.xxx#xxx#x','x#o#xx#o#x','x###xx###x','.xxx..xxx.'],
    glint:['...#...','...#...','..###..','#######','..###..','...#...','...#...']
  };
  // A coin turning over: four widths of the same disc.
  const coinFrames=[6,5,3,1].map(half=>{
    const c=sheet(13,13),g=c.getContext('2d');
    for(let y=0;y<13;y++){
      const v=(y-6)/6.4, reach=Math.sqrt(Math.max(0,1-v*v))*(half+.4);
      const n=Math.round(reach);
      if(reach<.3)continue;
      g.fillStyle='#8b3216';g.fillRect(6-n,y,n*2+1,1);
      if(n<1||y<1||y>11)continue;
      g.fillStyle='#ffcf45';g.fillRect(6-n+1,y,n*2-1,1);
      g.fillStyle='#fff09d';g.fillRect(6-n+1,y,Math.max(1,Math.round(n/2.5)),1);
      if(half>2&&y>3&&y<9){g.fillStyle='#d0660f';g.fillRect(6-(half>4?1:0),y,half>4?2:1,1);}
    }
    return c;
  });
  const inked=new Map();
  function sticker(kind,color){
    const key=kind+color;
    if(inked.has(key))return inked.get(key);
    const map=shapes[kind], c=sheet(map[0].length,map.length), g=c.getContext('2d');
    const tint={'#':color,o:'#fffdec',x:'#2a0713'};
    map.forEach((row,y)=>[...row].forEach((m,x)=>{if(m!=='.'){g.fillStyle=tint[m];g.fillRect(x,y,1,1);}}));
    inked.set(key,c);
    return c;
  }
  const palettes={
    fear:['#ff272d','#ff920e','#ffdc52','#fff09d'],cozy:['#4ef1ba','#a0ffcb','#ffe284','#e3fff2'],
    crush:['#ff519a','#ff9eba','#ffdfcc','#ffadba'],gold:['#ffce3a','#fff09d','#ff9f1c','#ffffff'],
    all:['#ff272d','#ffdc52','#4ef1ba','#ff83ae']
  };
  // style: burst (thrown out), rain (falls past the machine), rise (drifts up like balloons), sing (floats up above the singer)
  function burst({x=view.cx,y=view.oy+155,count=40,tone=s.tone,kinds=['bit','star'],power=1,up=1,style='burst',over=1.3}={}){
    const {W,H}=view, colors=palettes[tone]||palettes.fear, reach=Math.max(1,Math.min(1.8,W/230));
    count=calm.matches?Math.min(10,count):Math.round(count*reach);
    for(let i=0;i<count&&bits.length<420;i++){
      const kind=kinds[Math.floor(Math.random()*kinds.length)], color=colors[i%colors.length], spin=Math.random()*6;
      if(style==='rain')bits.push({x:Math.random()*W,y:-14-Math.random()*20,vx:(Math.random()-.5)*20,vy:60+Math.random()*90,kind,color,t:-Math.random()*over,life:3,spin});
      else if(style==='sing'){
        // From above the head, so the face stays free
        const side=Math.random()*2-1;
        bits.push({x:x+side*42*closeUp().f,y:y-20*closeUp().f-Math.random()*8,vx:side*22,vy:-(20+Math.random()*30)*power,kind,color,t:-i*.11,life:1.5+Math.random()*.9,spin,float:true});
      }
      else if(style==='rise')bits.push({x:Math.random()*W,y:H+10,vx:(Math.random()-.5)*16,vy:-(90+Math.random()*120),kind,color,t:-Math.random()*over,life:3.4,spin,float:true});
      else{
        const a=Math.random()*Math.PI*2, v=(50+Math.random()*130)*power;
        bits.push({x:x+(Math.random()-.5)*30,y,vx:Math.cos(a)*v*reach,vy:Math.sin(a)*v*.6-130*up*power,kind,color,t:0,life:1.1+Math.random()*1.2,spin});
      }
    }
  }
  function drawBits(dt){
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];
      b.t+=dt;
      if(b.t<0)continue;
      if(b.t>b.life||b.y>view.H+16||(b.float&&b.y<-16)){bits.splice(i,1);continue;}
      b.vy+=(b.float?-4:250)*dt;b.vx*=1-1.1*dt;b.x+=b.vx*dt+(b.float?Math.sin(b.t*3+b.spin)*.35:0);b.y+=b.vy*dt;
      const x=Math.round(b.x),y=Math.round(b.y);
      if(b.life-b.t<.3&&Math.floor(b.t*18)%2)continue;
      if(b.kind==='bit'){ctx.fillStyle=b.color;ctx.fillRect(x,y,2,2);continue;}
      const art=b.kind==='coin'?coinFrames[[0,1,2,3,2,1][Math.floor(b.t*13+b.spin)%6]]:sticker(b.kind,b.color);
      ctx.drawImage(art,x-(art.width>>1),y-(art.height>>1));
    }
  }
  const dust=Array.from({length:26},(_,i)=>({x:Math.random(),y:Math.random(),v:.004+Math.random()*.012,p:i*1.7}));
  function drawDust(dt){
    ctx.fillStyle=Face.tones[s.room].glow;
    for(const d of dust){
      d.y-=d.v*dt*3;if(d.y<0)d.y+=1;
      const x=d.x*view.W+Math.sin(clock*.4+d.p)*6, y=d.y*view.floor;
      const near=Math.exp(-(((x-view.cx)/100)**2+((y-view.oy-60)/110)**2));
      ctx.globalAlpha=near*(.35+.35*Math.sin(clock*1.3+d.p))*(1-s.dark);
      ctx.fillRect(Math.round(x),Math.round(y),1,1);
    }
    ctx.globalAlpha=1;
  }

  // ---------- Title and captions share the space above the machine ----------
  function drawTitle(){
    if(s.title<.01)return;
    const {W,cx,oy}=view, top=4, slide=Math.round((1-s.title)*-18);
    ctx.globalAlpha=clamp(s.title*1.4-.4);
    const shine=(clock*.22)%1*2.2-.4;
    if(oy>=84){
      const a=Letters.plate('올해의',{scale:2,face:'gold'}), b=Letters.plate('행운송',{scale:3,face:'red'});
      const h=a.height+b.height-9, y=top+Math.max(6,Math.round((oy-4-h)*.62))+slide;
      const yr=Letters.plate(String(api.year),{scale:1,face:'cream'});
      const row=a.width+5+yr.width, x=cx-Math.round(row/2);
      Letters.draw(ctx,a,x,y,shine,ctx.globalAlpha);
      ctx.globalAlpha=clamp(s.title*1.4-.4);
      Letters.draw(ctx,yr,x+a.width+4,y+a.height-yr.height-3,null,ctx.globalAlpha);
      ctx.globalAlpha=clamp(s.title*1.4-.4);
      Letters.draw(ctx,b,cx-(b.width>>1),y+a.height-7,shine-.12,ctx.globalAlpha);
    }else{
      const a=Letters.plate('올해의',{scale:2,face:'gold'}), b=Letters.plate('행운송',{scale:2,face:'red'});
      const row=a.width+b.width+3, x=cx-(row>>1), y=Math.max(3,Math.round((oy-a.height)/2)+4)+slide;
      const yr=Letters.plate(String(api.year),{scale:1,face:'cream'});
      if(oy>58)Letters.draw(ctx,yr,cx-(yr.width>>1),y-yr.height-1,null,ctx.globalAlpha);
      ctx.globalAlpha=clamp(s.title*1.4-.4);
      Letters.draw(ctx,a,x,y,shine,ctx.globalAlpha);
      ctx.globalAlpha=clamp(s.title*1.4-.4);
      Letters.draw(ctx,b,x+a.width+3,y,shine-.14,ctx.globalAlpha);
    }
    ctx.globalAlpha=1;
  }
  function say(text,{face='cream',scale,low=false,shake=0,shine=true}={}){
    if(!text){caption.visible=false;return;}
    const lines=[].concat(text).map(line=>typeof line==='string'?{text:line}:line);
    caption.plates=lines.map(line=>{
      const f=line.face||face;
      let n=line.scale||scale||3, p=Letters.plate(line.text,{scale:n,face:f});
      while(n>1&&p.width>view.W-10)p=Letters.plate(line.text,{scale:--n,face:f});
      return p;
    });
    Object.assign(caption,{visible:true,t:0,low,shake,shine});
  }
  function drawCaption(dt){
    if(!caption.visible)return;
    caption.t+=dt;
    const {cx,oy,H,W}=view, h=caption.plates.reduce((a,p)=>a+p.height-3,3);
    const u=clamp(caption.t/.2), pop=calm.matches?0:Math.round((1-ease.back(u))*9);
    let y=caption.low?H-h-Math.round(26/view.px)-6:Math.max(4,Math.round((oy-h)/2)+3);
    if(!big.on&&s.dark<.6){
      // A dark plate with stepped edges keeps the words clear of the sets behind them.
      const wide=Math.max(...caption.plates.map(p=>p.width)), a=clamp(u*2.5)*(1-.6*s.rays);
      ctx.fillStyle='#08030a';
      for(const [n,alpha] of [[11,.34],[8,.42],[5,.5],[2,.55]]){
        ctx.globalAlpha=alpha*a;
        ctx.fillRect(cx-(wide>>1)-n*2,y-n,wide+n*4,h+n*2-2);
      }
      ctx.globalAlpha=1;
    }
    for(const p of caption.plates){
      const jitter=caption.shake&&!calm.matches?Math.round((Math.random()-.5)*2*caption.shake):0;
      const mid=caption.low?Math.round(W/2):cx;
      Letters.draw(ctx,p,mid-(p.width>>1)+jitter,y-pop,caption.shine?clamp((caption.t-.12)/.7):null,clamp(u*3));
      y+=p.height-3;
    }
  }

  // ---------- The machine in its room ----------
  function drawRays(){
    // A slow sunburst and a pulse of light behind the winning machine.
    const {W,H,cx,oy}=view, y=oy+52, r=Math.hypot(W,H), beat=calm.matches?.5:.5+.5*Math.cos(phase()*Math.PI*2);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=(.16+.2*beat)*s.rays;ctx.drawImage(lightOf(s.tone),0,0);
    const [,mid,top]=lamplight[s.tone], turn=calm.matches?0:clock*.22;
    for(let i=0;i<14;i++){
      const a=turn+i*Math.PI/7, w=.105;
      ctx.fillStyle=i%2?mid:top;ctx.globalAlpha=(i%2?.3:.17)*s.rays*(.7+.3*beat);
      ctx.beginPath();ctx.moveTo(cx,y);
      ctx.lineTo(cx+Math.cos(a-w)*r,y+Math.sin(a-w)*r);ctx.lineTo(cx+Math.cos(a+w)*r,y+Math.sin(a+w)*r);
      ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  }
  // Beats come from the drum build-up or from the song. Otherwise the machine just breathes.
  function phase(){
    const p=api.beat?.();
    return p==null?clock*.32:p;
  }
  // The other sets join in: smiles, this year's signs and small equalizers. Each is painted once per pose.
  const charm={
    fear:[['star','#ffdc52'],['coin']],gold:[['coin'],['star','#fffbe0']],cozy:[['note','#ffe284'],['star','#ffe284']],
    crush:[['heart','#ff2f78'],['note','#ff2f78']],all:[['heart','#ff4f88'],['star','#ffc832'],['note','#22c7a0'],['coin']]
  };
  const shade={fear:'#a03048',gold:'#a86a30',cozy:'#2f8f8c',crush:'#b04686',all:'#8a5cb0'};
  const pictures=new Map();
  function picture(tone,seed,step,w=41,h=29){
    const n=Math.floor(seed*97), kind=n%3, key=[tone,n%12,step,w].join('|');
    if(pictures.has(key))return pictures.get(key);
    const c=sheet(w,h), g=c.getContext('2d'), t=Face.tones[tone], hop=step%2;
    g.drawImage(Face.screen(tone,w,h),0,0);
    if(kind===0){
      const X=w>>1, Y=10-hop;
      g.fillStyle=t.lineHex;
      for(const s of [-1,1])for(const [x,y] of [[-4,2],[-3,1],[-2,0],[-1,0],[0,0],[1,0],[2,1],[3,2]])g.fillRect(X+s*10+x,Y+y,1,2);
      if(hop){g.fillRect(X-4,Y+6,8,1);g.fillRect(X-3,Y+7,6,3);g.fillRect(X-2,Y+10,4,1);g.fillStyle='#ff8193';g.fillRect(X-2,Y+8,4,2);}
      else{g.fillRect(X-4,Y+6,1,1);g.fillRect(X-3,Y+7,2,1);g.fillRect(X-1,Y+6,2,1);g.fillRect(X+1,Y+7,2,1);g.fillRect(X+3,Y+6,1,1);}
      g.fillStyle=t.cheekHex;for(const s of [-1,1])g.fillRect(X+s*16-2,Y+5,4,2);
    }else if(kind===1){
      const list=charm[tone], [what,color]=list[(n>>2)%list.length], art=what==='coin'?coinFrames[step%4]:sticker(what,color);
      g.imageSmoothingEnabled=false;
      g.drawImage(art,Math.round(w/2-art.width),Math.round(h/2-art.height)-(hop?2:0)+1,art.width*2,art.height*2);
    }else{
      for(let i=0;i<7;i++){
        const v=4+Math.round(9*(1+Math.sin(i*1.9+step*2.2+n))+(i+step)%3);
        const x=Math.round(w/2-20)+i*6;
        g.fillStyle=t.eyeHex[3];g.fillRect(x,h-2-v,4,v);
        g.fillStyle=t.lineHex;g.fillRect(x,h-3-v,4,1);
      }
    }
    pictures.set(key,c);
    return c;
  }
  function drawWall(dt){
    const tone=s.wallTone, lit=1-s.dark*.96, p=phase()*2;
    for(const e of screens){
      e.want=s.wall>0&&e.near*.13+e.seed*.24<s.wall?1:0;
      e.open+=(e.want-e.open)*(1-Math.exp(-dt*(7+e.seed*9)));
      if(e.open<.04)continue;
      const kind=e.seed>.5?1:0, gw=kind?45:39, gx=e.x+6, gy=e.y+8, gh=29;
      const step=calm.matches?0:Math.floor(p+(e.c+e.r&1))%4;
      ctx.globalAlpha=(.3+.7*e.open)*Math.max(.16,lit);
      ctx.fillStyle='#0a0409';ctx.fillRect(gx,gy,gw,gh);
      ctx.drawImage(picture(tone,e.seed,step,gw-2,gh-2),gx+1,gy+1);
      // Kept darker than the machine in front, more so with distance
      ctx.globalCompositeOperation='multiply';
      ctx.globalAlpha*=clamp(.5+e.near*.05,0,.86);
      ctx.fillStyle=shade[tone];ctx.fillRect(gx+1,gy+1,gw-2,gh-2);
      ctx.globalCompositeOperation='source-over';
      if(e.open<.8&&!calm.matches){
        ctx.fillStyle='#ffe8d0';
        for(let i=0;i<26;i++)ctx.fillRect(gx+Math.floor(Math.random()*(gw-2)),gy+Math.floor(Math.random()*gh),2,1);
      }
    }
    ctx.globalAlpha=1;
  }
  function drawLamps(){
    const tone=bulbs[s.tone]?s.tone:'warm';
    for(let i=0;i<12;i++){
      const {x,y}=lamp(i);
      let b=bulbs.off;
      if(s.lampMode==='idle')b=(Math.floor(clock*5)-i+240)%6<1?bulbs.warm:bulbs.off;
      else if(s.lampMode==='chase')b=i<s.latched?bulbs[tone]:(i-Math.floor(clock*17)%4+40)%4<2?bulbs.warm:bulbs.off;
      else if(s.lampMode==='win')b=(i+Math.floor(clock*5.4))%2?bulbs[tone]:bulbs.warm;
      else if(s.lampMode==='hold')b=i<s.latched?bulbs[tone]:bulbs.off;
      ctx.drawImage(b,view.ox+x-4,view.oy+y-4);
    }
  }
  function drawBeacon(){
    const on=s.beacon>0&&(calm.matches||Math.floor(clock/.19)%2===0);
    ctx.drawImage(beacons[on?1:0],view.ox+76,view.oy-1-lift);
    if(!on)return;
    const x=view.cx,y=view.oy+6-lift;
    ctx.fillStyle='#ff272d';
    for(let i=0;i<46;i+=2){
      ctx.globalAlpha=.2*(1-i/46)*s.beacon;
      const h=3+Math.floor(i*.32);
      ctx.fillRect(x+12+i,y-(h>>1),2,h);ctx.fillRect(x-14-i,y-(h>>1),2,h);
    }
    ctx.globalAlpha=1;
  }
  function drawMachine(){
    const {ox,oy,floor,H}=view;
    const beat=api.beat?.(), turn=phase()%1;
    // The head nods with the music. At rest it moves one dot, slowly.
    lift=calm.matches?0:beat==null?(turn<.5?0:1):Math.round((s.win?4:3)*Math.sin(Math.PI*turn)**.8);
    // A shallow reflection on the floor
    if(H>floor+2){
      const depth=Math.min(H-floor-1,34);
      ctx.save();ctx.globalAlpha=.24;
      ctx.beginPath();ctx.rect(0,floor+1,view.W,depth);ctx.clip();
      ctx.translate(0,2*(oy+212)-3);ctx.scale(1,-1);
      ctx.drawImage(body,ox,oy);
      ctx.restore();
      ctx.fillStyle='rgba(4,2,7,.62)';ctx.fillRect(ox-2,floor+6,182,2);
    }
    drawBeacon();
    ctx.drawImage(body,0,98,176,114,ox,oy+98,176,114);
    ctx.drawImage(body,0,95,176,3,ox,oy+95-lift,176,3+lift);
    ctx.drawImage(body,0,0,176,95,ox,oy-lift,176,95);
    const name=Letters.plate('WHATIF.EXE',{scale:1,face:'cream'});
    ctx.drawImage(name,ox+88-(name.width>>1),oy+101);
    drawLamps();
    for(const r of reels)drawReel(r);
    ctx.drawImage(keys[s.press>.4?1:0],ox+button.x,oy+button.y);
    Cabinet.lever(ctx,ox,oy,s.pull);
    // Standby light
    ctx.fillStyle=s.tube>.5?'#ff272d':Math.floor(clock*1.2)%2?'#7d1020':'#2c060c';
    ctx.fillRect(ox+100,oy+87-lift,3,2);
  }

  // ---------- Close-up ----------
  const tileCache=new Map();
  function levelsFrom(image){
    // Halve first so a tiny mosaic averages the cover instead of picking single pixels.
    const w=image.naturalWidth||image.width, mid=sheet(64,64), m=mid.getContext('2d');
    m.imageSmoothingEnabled=!!w&&w>64;m.imageSmoothingQuality='high';
    const half=sheet(256,256), h=half.getContext('2d');
    h.imageSmoothingEnabled=w>64;h.imageSmoothingQuality='high';h.drawImage(image,0,0,256,256);
    m.drawImage(half,0,0,64,64);
    return [4,7,12,22,48].map(n=>{
      const c=sheet(n,n),g=c.getContext('2d');
      g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
      g.drawImage(mid,0,0,n,n);
      return c;
    });
  }
  function levelsFromSymbol(key,tone){
    const c=sheet(64,64),g=c.getContext('2d'),[a,b]=[lamplight[tone][1],lamplight[tone][2]];
    g.fillStyle=a;g.fillRect(0,0,64,64);g.fillStyle=b;
    for(let y=0;y<64;y+=8)for(let x=(y/8&1)*8;x<64;x+=16)g.fillRect(x,y,8,8);
    g.imageSmoothingEnabled=false;g.drawImage(symbols[key],5,5,54,54);
    return levelsFrom(c);
  }
  // A record behind its sleeve. Twelve turns are painted once.
  const discs=new Map();
  function disc(R,tone,turn){
    const key=R+tone;
    if(!discs.has(key)){
      const pack=hex=>{const n=parseInt(hex.slice(1),16);return (0xff000000|(n&255)<<16|n&0xff00|n>>16)>>>0;};
      const [edge,base,groove,shine,label,ring]=['#0b050c','#1d1420','#2b1f30','#5a4866',Face.tones[tone].glow,Face.tones[tone].eyeHex[2]].map(pack);
      discs.set(key,Array.from({length:12},(_,k)=>{
        const c=sheet(2*R,2*R), g=c.getContext('2d'), image=g.createImageData(2*R,2*R), d=new Uint32Array(image.data.buffer);
        for(let y=0;y<2*R;y++)for(let x=0;x<2*R;x++){
          const u=x+.5-R, v=y+.5-R, r=Math.hypot(u,v);
          if(r>R)continue;
          const beam=Math.abs(Math.sin(Math.atan2(v,u)-k*Math.PI/12))<.17;
          d[y*2*R+x]=r>R-1.2||r<1.7?edge:r<R*.3?label:r<R*.35?ring:beam?shine:Math.floor(r)%4===0?groove:base;
        }
        g.putImageData(image,0,0);
        return c;
      }));
    }
    return discs.get(key)[((turn%12)+12)%12];
  }
  // Everything in the close-up is placed from the height of the picture.
  function closeUp(){
    const {W,H}=view, C=Math.round(Math.min(W*.5,H*.3)/2)*2, f=Math.min(W/106,H/152);
    return {f,C,x:W/2,y:Math.round(H*.32),cover:Math.round(H*.32+27*f+C/2),left:Math.round(W/2-C*.62)};
  }
  // The bright screen behind the singer
  function drawGlow(){
    const {W,H}=view, b=big, at=closeUp(), x=at.x, y=at.y+b.y, tone=Face.tones[b.tone];
    ctx.drawImage(Face.screen(b.tone,W,H),0,0);
    if(b.rays>.02){
      // A slow sunburst behind the singer
      const r=Math.hypot(W,H), turn=calm.matches?0:clock*.16;
      ctx.fillStyle=tone.screen[0];ctx.globalAlpha=.5*b.rays;
      for(let i=0;i<9;i++){
        const a=turn+i*Math.PI*2/9;
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.lineTo(x+Math.cos(a-.16)*r,y+Math.sin(a-.16)*r);ctx.lineTo(x+Math.cos(a+.16)*r,y+Math.sin(a+.16)*r);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    if(b.bars>.02){
      // The song's own spectrum dances along the lower edge.
      const n=Math.min(32,Math.floor(W/11)), bands=Sound.bands(n), unit=W/n;
      for(let i=0;i<n;i++){
        const side=i<n/2?n/2-1-i:i-n/2, v=bands[Math.min(n-1,Math.floor(side*2))];
        const tall=Math.round((4+H*.27*v)*b.bars), X=Math.round(i*unit)+1, w=Math.round(unit)-2;
        ctx.fillStyle=b.tone==='all'?palettes.all[i%4]:tone.screen[3];ctx.fillRect(X,H-tall,w,tall);
        ctx.fillStyle=tone.eyeHex[3];ctx.fillRect(X,H-tall,w,2);
      }
    }
  }
  // The record: middle x and y, size, the three lines of its frame, and how far the disc looks out.
  function drawRecord(x,y,C,[outer,cream,inner],out){
    const X=Math.round(x-C/2), Y=Math.round(y-C/2), R=Math.round(big.discR), edge=(n,color)=>{ctx.fillStyle=color;ctx.fillRect(X-n,Y-n,C+2*n,C+2*n);};
    if(out>.02){
      const r=Math.round(C*.46);
      ctx.drawImage(disc(R,big.tone,calm.matches?0:Math.floor(clock*11)),Math.round(X+C*(.5+.42*out))-r,Y+(C>>1)-r,2*r,2*r);
    }
    edge(outer,'#12060f');edge(cream,'#fff3dc');edge(inner,'#12060f');
    if(big.levels)ctx.drawImage(big.levels[Math.min(big.levels.length-1,big.grid)],X,Y,C,C);
  }
  // The face gets its own small sheet, so a large screen costs no more than a small one.
  function drawSinger(x,y,f,gap,rim){
    const b=big, at=closeUp(), w=Math.min(view.W,Math.ceil(at.f*1.16*100/2)*2), h=Math.ceil(at.f*1.16*64);
    if(b.canvas.width!==w||b.canvas.height!==h){b.canvas.width=w;b.canvas.height=h;}
    Face.paint(b.canvas,{x:w/2,y:Math.round(h*.45),f,gap,name:b.tone,mood:b.mood,dx:b.dx,dy:b.dy,shut:Math.max(b.shut,b.mark?0:lids(face)),open:b.open,pop:b.pop,rim});
    ctx.drawImage(b.canvas,Math.round(x-w/2),Math.round(y-Math.round(h*.45)));
  }
  const logo=()=>Letters.plate('WHATIF.EXE',{scale:view.W>=190?2:1,face:'cream',wordmark:true});
  function drawBig(dt){
    const {W,H}=view, b=big, at=closeUp(), C=at.C;
    b.discR=C*.46;
    drawGlow();
    // Notes and confetti fly behind the singer, never across the eyes or the cover.
    drawBits(dt);
    if(b.card>.01)drawRecord(at.left+C/2,at.cover+(1-b.card)*(H-at.cover+C)+(calm.matches?0:b.pop*2),C,[4,3,1],1);
    drawSinger(at.x,at.y+b.y,b.f*at.f,23,Math.max(1,Math.round(at.f)));
    if(b.light<1){
      // Low light keeps the colour of the year instead of turning grey.
      const deep=mixHex(lamplight[b.tone][1],lamplight[b.tone][1],0), u=clamp(b.light);
      ctx.globalCompositeOperation='multiply';
      ctx.fillStyle='rgb('+deep.map(v=>Math.round(u<.35?v*u/.35:v+(255-v)*(u-.35)/.65)).join(',')+')';
      ctx.fillRect(0,0,W,H);
      ctx.globalCompositeOperation='source-over';
    }
    if(b.mark>0){
      const name=logo();
      Letters.draw(ctx,name,Math.round(at.x)-(name.width>>1),Math.round(at.cover-name.height/2),b.shine,clamp(b.mark));
    }
  }
  // ---------- No picture simply stops ----------
  // The close-up moves into a frame of the next scene: the TV of the machine or the head of the answer window.
  // goal, in screen pixels: x, y, w, h of the frame; fx, fy, f, gap of the face; cover {x, y, s}; plate, where the logo goes.
  const film=sheet(8,8), filmCtx=film.getContext('2d');
  async function settle(goal,ms){
    if(calm.matches){dissolve(Math.max(700,ms));big.on=false;return;}
    const u=1/view.px, of=o=>o&&Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k==='gap'?v:typeof v==='object'?of(v):v*u]));
    Object.assign(big,{goal:of(goal),leave:0});
    tween(big,{rays:0},ms);
    await tween(big,{leave:1},ms,'both');
    Object.assign(big,{on:false,goal:null,leave:0,mark:0});
  }
  function keepFilm(){
    const {W,H}=view;
    if(film.width!==W||film.height!==H){film.width=W;film.height=H;}
    drawGlow();
    filmCtx.globalCompositeOperation='copy';filmCtx.drawImage(canvas,0,0);
  }
  function drawFilm(){
    const {W,H}=view, b=big, at=closeUp(), g=b.goal, q=b.leave, to=(from,goal)=>from+(goal-from)*q;
    const X=Math.round(to(0,g.x)), Y=Math.round(to(0,g.y)), w=Math.round(to(W,g.x+g.w))-X, h=Math.round(to(H,g.y+g.h))-Y;
    ctx.save();
    ctx.beginPath();ctx.rect(X,Y,w,h);ctx.clip();
    ctx.drawImage(film,0,0,W,H,X,Y,w,h);
    // Towards the end the glow takes over the grain of the small TV, so its dots do not flicker.
    if(!g.cover&&q>.5){ctx.globalAlpha=(q-.5)*2;ctx.drawImage(Face.screen(b.tone,Math.round(g.w),Math.round(g.h)),X,Y,w,h);ctx.globalAlpha=1;}
    drawSinger(to(at.x,g.fx),to(at.y+b.y,g.fy),to(b.f*at.f,g.f),to(23,g.gap),to(Math.max(1,at.f),0));
    if(b.card>.01&&g.cover){
      const C=Math.round(to(at.C,g.cover.s)), line=2/view.px;
      drawRecord(to(at.left+at.C/2,g.cover.x),to(at.cover,g.cover.y),C,[to(4,3*line),to(3,2*line),to(1,line)].map(Math.round),1-q);
    }
    ctx.restore();
    if(b.mark>0&&g.plate){
      const name=logo(), k=to(1,g.plate.w/name.width), pw=name.width*k, ph=name.height*k;
      ctx.globalAlpha=clamp((1-q)*4);
      ctx.drawImage(name,Math.round(to(at.x,g.plate.x)-pw/2),Math.round(to(at.cover,g.plate.y)-ph/2),Math.round(pw),Math.round(ph));
      ctx.globalAlpha=1;
    }
  }
  // Where the TV of the machine is, in screen pixels
  function socket(){
    const {ox,oy,px}=view, name=Letters.plate('WHATIF.EXE',{scale:1,face:'cream'});
    const o={x:ox+glass.x,y:oy+glass.y-lift,w:glass.w,h:glass.h,f:1,fx:ox+glass.x+61,fy:oy+glass.y-lift+24};
    for(const k of Object.keys(o))o[k]*=px;
    return {...o,gap:23,plate:{x:(ox+88)*px,y:(oy+101+name.height/2)*px,w:name.width*px}};
  }
  // The last picture stays and fades over whatever comes next.
  const old=sheet(8,8), oldCtx=old.getContext('2d');
  let melt=null;
  function dissolve(ms=600){
    const {W,H}=view;
    if(old.width!==W||old.height!==H){old.width=W;old.height=H;}
    oldCtx.globalCompositeOperation='copy';oldCtx.drawImage(canvas,0,0);
    melt={from:clock,long:ms/1000};
  }
  function drawOld(){
    const u=(clock-melt.from)/melt.long;
    if(u>=1||old.width!==view.W||old.height!==view.H){melt=null;return;}
    ctx.globalAlpha=1-ease.both(clamp(u));ctx.drawImage(old,0,0);ctx.globalAlpha=1;
  }

  // ---------- Power-on: a beam, then static over the whole picture ----------
  const SW=192,SH=128;
  const snowTiles=[0,1,2,3].map(()=>{
    const c=sheet(SW,SH),g=c.getContext('2d'),image=g.createImageData(SW,SH),d=new Uint32Array(image.data.buffer);
    const ink=[0xffdcf3ff,0xff2000d3,0xff1a0537,0xff06020a,0xff06020a,0xff3b0d18>>>0,0xff6fb0e8];
    for(let i=0;i<d.length;){
      const color=ink[Math.floor(Math.random()*ink.length)];
      for(let n=1+Math.floor(Math.random()*3);n--&&i<d.length;)d[i++]=color;
    }
    g.putImageData(image,0,0);
    return c;
  });
  function drawStatic(){
    const {W,H}=view, tile=snowTiles[frameCount%4], dx=-Math.floor(Math.random()*SW), dy=-Math.floor(Math.random()*SH);
    ctx.globalAlpha=Math.min(calm.matches?.35:1,s.static);
    for(let y=dy;y<H;y+=SH)for(let x=dx;x<W;x+=SW)ctx.drawImage(tile,x,y);
    ctx.globalAlpha=1;
  }
  function drawBeam(){
    // s.beam 0-1 draws the line, 1-2 opens it into a picture.
    const {W,H}=view, u=s.beam, y=Math.round(H*.46);
    const wide=Math.round(W*ease.out(clamp(u))), tall=u<=1?1:Math.round(H*(u-1)**2);
    ctx.globalAlpha=u<=1?1:clamp(2-u);
    ctx.fillStyle='#ff6a4f';ctx.fillRect((W-wide)>>1,y-(tall>>1)-1,wide,tall+3);
    ctx.fillStyle='#fff6dc';ctx.fillRect((W-wide)>>1,y-(tall>>1),wide,tall+1);
    ctx.globalAlpha=1;
  }

  // ---------- Frame ----------
  const torn=sheet(8,8), tctx=torn.getContext('2d');
  function tearLines(){
    const {W,H}=view, n=Math.round(4+9*s.tear);
    // One copy for all strips. Drawing a canvas onto itself would copy it every time.
    if(torn.width!==W||torn.height!==H){torn.width=W;torn.height=H;}
    tctx.globalCompositeOperation='copy';tctx.drawImage(canvas,0,0);
    for(let i=0;i<n;i++){
      const y=Math.floor(Math.random()*H), h=1+Math.floor(Math.random()*7), dx=Math.round((Math.random()-.5)*34*s.tear);
      ctx.drawImage(torn,0,y,W,h,dx,y,W,h);
      ctx.fillStyle=Math.random()>.5?'#ff272d':'#ffdc52';ctx.globalAlpha=.8;
      if(Math.random()>.5)ctx.fillRect(dx>0?0:W+dx,y,Math.abs(dx),h);
      ctx.globalAlpha=1;
    }
  }
  // Prepares colours and lettering in small slices while the reels spin, so nothing stutters later.
  const chores=[];
  function warm(tones,plates=[]){
    for(const tone of new Set(tones))chores.push(()=>lightOf(tone),()=>roomOf(tone),()=>Face.screen(tone,view.W,view.H),()=>disc(Math.round(closeUp().C*.46),tone,0));
    for(const [text,options] of plates)chores.push(()=>Letters.plate(text,options));
  }
  let previous=0;
  function frame(stamp){
    frameId=requestAnimationFrame(frame);
    // Fast monitors do not need more than about 75 pictures a second.
    if(!ready||stamp-previous<12)return;
    frameCount++;
    const dt=Math.min(.05,(stamp-previous)/1000||.016);
    previous=stamp;clock+=dt;
    advance(dt);moveReels();moveFace(dt);
    if(big.on&&big.sing)big.open+=(lips()-big.open)*(1-Math.exp(-dt*26));
    api.onFrame?.(dt,clock);
    for(const end=performance.now()+2;chores.length&&performance.now()<end;)chores.shift()();
    s.flash=Math.max(0,s.flash-dt*3.4);
    s.shake=Math.max(0,s.shake-dt*4.2);
    s.tear=Math.max(0,s.tear-dt*1.6);
    big.pop*=Math.exp(-dt*8);
    const {W,H}=view;
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.imageSmoothingEnabled=false;
    if(big.on&&!big.goal)drawBig(dt);
    else{
      const leaving=big.on;
      if(leaving)keepFilm();
      const jolt=calm.matches?0:s.shake;
      const jx=Math.round((Math.random()-.5)*7*jolt), jy=Math.round((Math.random()-.5)*6*jolt);
      ctx.fillStyle='#050206';ctx.fillRect(0,0,W,H);
      ctx.drawImage(roomOf(s.room),Math.round(jx/2),Math.round(jy/2));
      drawWall(dt);
      if(s.rays>.01)drawRays();
      ctx.save();ctx.translate(jx,jy);
      drawMachine();
      if(s.dark>.01){ctx.fillStyle='rgba(4,2,6,'+(s.dark*.97).toFixed(3)+')';ctx.fillRect(-9,-9,W+18,H+18);}
      drawTube();
      ctx.restore();
      drawDust(dt);
      if(s.dim>.01){ctx.fillStyle='rgba(4,2,6,'+(s.dim).toFixed(3)+')';ctx.fillRect(0,0,W,H);}
      drawTitle();
      if(leaving)drawFilm();
      drawBits(dt);
    }
    if(melt)drawOld();
    drawCaption(dt);
    if(s.static>.01)drawStatic();
    if(s.beam>0&&s.beam<2)drawBeam();
    if(s.tear>.02&&!calm.matches)tearLines();
    if(s.blackout>.01){ctx.fillStyle='rgba(5,2,6,'+Math.min(1,s.blackout).toFixed(3)+')';ctx.fillRect(0,0,W,H);}
    if(s.flash>.01){ctx.globalAlpha=Math.min(calm.matches?.25:.9,s.flash);ctx.fillStyle=s.flashColor;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
    // Soft light: a quarter-size copy, squared so only the bright parts spill.
    bctx.globalCompositeOperation='copy';bctx.imageSmoothingEnabled=true;
    bctx.drawImage(canvas,0,0,bloom.width,bloom.height);
    bctx.globalCompositeOperation='multiply';
    bctx.drawImage(bloom,0,0);
  }
  const api={
    view,state:s,face,big,caption,reels,calm,ease,closeUp,year:new Date().getFullYear(),
    onTick:null,onFrame:null,onBeat:null,beat:null,
    tween,wait,until,hurry:hurryUp,get hurrying(){return hurry;},
    get clock(){return clock;},
    spinUp,halt,swap,setReels,settle,dissolve,socket,glow,sticker,palettes,burst,say,lookAt,feel,levelsFrom,levelsFromSymbol,resize,
    clear(){for(const b of bits)b.life=Math.min(b.life,Math.max(0,b.t)+Math.random()*.35);},
    flash(v=.8,color='#fff6dc'){s.flash=v;s.flashColor=color;},
    shake(v=1){s.shake=Math.max(s.shake,v);},
    tear(v=1){s.tear=Math.max(s.tear,v);},
    point(x,y){pointer={x:x/view.px,y:y/view.px,t:clock};},
    warm,
    start(){resize();if(!frameId)frameId=requestAnimationFrame(frame);},
    redraw(){rooms={};lights={};Letters.forget();}
  };
  addEventListener('resize',resize);
  return api;
})();
