/* The TV's face: two glossy eyes, pink cheeks and a small mouth on a bright screen.
   Every size is painted from the same few shapes, one screen dot at a time.
   One unit is one dot of the machine when f is 1. */
const Face=(()=>{
  const pack=hex=>{
    const n=parseInt(hex.slice(1),16);
    return (0xff000000|(n&255)<<16|n&0xff00|n>>16)>>>0;
  };
  // screen: middle to rim. eye: rim, top, middle, low, glow. The four colours of the channel, and all of them together.
  const tone=(glow,screen,eye,cheek,line,glint='round')=>({glow,screen,glint,screenRGB:screen.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))),
    eye:eye.map(pack),eyeHex:eye,cheek:pack(cheek),cheekHex:cheek,line:pack(line),lineHex:line});
  const tones={
    fear:tone('#ff6a52',['#ffc2a6','#ff9d86','#fb7a6c','#dd5050'],['#3a0716','#6b0a21','#ab1430','#e8394a','#ff8f78'],'#ff4d68','#4a0a1b'),
    cozy:tone('#4ef1ba',['#d4ffec','#9ff6d8','#62dfbd','#36b99f'],['#04222c','#063c48','#07727a','#15b49e','#8bf5cd'],'#ff93a6','#06323c'),
    crush:tone('#ff7fae',['#ffe3ea','#ffc0d3','#ff97b8','#ea6a96'],['#390829','#651045','#a81d5c','#ea4a8a','#ffa6c2'],'#ff4f8c','#4c0d36','heart'),
    gold:tone('#ffcb45',['#fff8c9','#ffe88e','#ffcf55','#f0a52c'],['#33110a','#5e220a','#a34c0c','#e68a16','#ffd45e'],'#ff7d63','#43180a','star'),
    all:tone('#e6b4ff',['#fff0c4','#ffc9d6','#c7e9ff','#b79cf0'],['#1f0b38','#3c1762','#6a2f9c','#b05fd6','#ffb0dc'],'#ff6f9e','#2d114c','star')
  };
  const WHITE=pack('#ffffff'),CREAM=pack('#fffbe8'),MOUTH=pack('#8f1233'),TONGUE=pack('#ff8193'),DROP=[pack('#8fe0ff'),pack('#e9fbff')];

  // ---- A bright screen with a dithered glow. Rainbow fortunes get soft bands. ----
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const screens=new Map();
  function screen(name,w,h){
    const key=name+w+'x'+h;
    if(screens.has(key))return screens.get(key);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d'),image=g.createImageData(w,h),d=image.data,ramp=(tones[name]||tones.fear).screenRGB;
    const bands=['#ffb9b0','#ffd6a3','#fff2a6','#bff5cf','#b4e4ff','#d8c4ff'].map(x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const n=(bayer[(y&3)*4+(x&3)]+.5)/16, i=(y*w+x)*4;
      let c3;
      if(name==='all'){
        const v=(x/w*.55+y/h*.75)*5.2;
        c3=bands[Math.min(5,Math.max(0,Math.floor(v+(n-.5)*.7)))];
      }else{
        const u=(x+.5-w/2)/(w*.6),v=(y+.5-h*.46)/(h*.74), r=Math.hypot(u,v)*3.1;
        c3=ramp[Math.min(3,Math.max(0,Math.floor(r+(n-.5)*.9)))];
      }
      d[i]=c3[0];d[i+1]=c3[1];d[i+2]=c3[2];d[i+3]=255;
    }
    g.putImageData(image,0,0);
    if(screens.size>40)screens.clear();
    screens.set(key,c);
    return c;
  }

  // ---- Heart and star glints ----
  const lobes=[6,7,8,8,8,8,7,6,5,4,3,2,1], cleft=[2.1,1.2,.6];
  const inHeart=(x,y,w)=>{
    const h=w*13/16,row=Math.floor((y+h/2)/h*13);
    if(row<0||row>12)return false;
    const u=Math.abs(x)*16/w;
    return u<=lobes[row]&&u>=(cleft[row]||0);
  };
  const inStar=(x,y,r)=>{
    const a=Math.atan2(x,-y),k=Math.PI/5,m=Math.abs(((a%(2*k))+2*k)%(2*k)-k)/k;
    return Math.hypot(x,y)<r*(.44+.56*m**1.5);
  };

  const images=new WeakMap();
  /* o: x, y middle between the eyes; f size; name colour; dx, dy where it looks (-1 to 1);
     mood; shut 0-1 for blinking; open 0-1 for the mouth; pop 0-1 a beat; rim draws a pale outline. */
  function paint(canvas,o){
    const w=canvas.width,h=canvas.height,g=canvas.getContext('2d');
    let image=images.get(canvas);
    if(!image||image.width!==w||image.height!==h){
      image=g.createImageData(w,h);
      image.px=new Uint32Array(image.data.buffer);
      images.set(canvas,image);
    }
    const px=image.px;
    px.fill(0);
    draw(px,w,h,o);
    g.putImageData(image,0,0);
    return canvas;
  }
  function draw(px,w,h,{x,y,f=1,name='fear',dx=0,dy=0,mood='calm',shut=0,open=0,pop=0,rim=0,gap=23,cheeks=true,mouth=true,glint=null,size=1}){
    const c=tones[name]||tones.fear, line=c.line, shape=mood==='love'||mood==='star'||mood==='wow'?glint||c.glint:'round';
    const put=(i,j,color)=>{if(i>=0&&j>=0&&i<w&&j<h)px[j*w+i]=color;};
    const oval=(cx,cy,rx,ry,paint,top=-1e9,low=1e9)=>{
      const fn=typeof paint==='function';
      for(let j=Math.max(0,Math.floor(cy-ry));j<=Math.min(h-1,Math.ceil(cy+ry));j++){
        if(j<top||j>=low)continue;
        const v=(j+.5-cy)/ry;
        if(v*v>=1)continue;
        const n=rx*Math.sqrt(1-v*v),a=Math.max(0,Math.round(cx-n)),b=Math.min(w,Math.round(cx+n));
        for(let i=a;i<b;i++){const color=fn?paint(i+.5-cx,j+.5-cy):paint;if(color)px[j*w+i]=color;}
      }
    };
    // A thick stroke through points (x,y) given for t from 0 to 1.
    const stroke=(at,thick,color)=>{
      const n=Math.max(1,Math.round(thick)),steps=Math.ceil(60*f)+12;
      for(let k=0;k<=steps;k++){
        const [a,b]=at(k/steps),i0=Math.round(a-n/2),j0=Math.round(b-n/2);
        for(let j=0;j<n;j++)for(let i=0;i<n;i++){
          if(n>3&&(i===0||i===n-1)&&(j===0||j===n-1))continue;
          put(i0+i,j0+j,color);
        }
      }
    };
    const big=mood==='wow'||mood==='love'||mood==='star'?1.1:mood==='worry'?.6:1;
    const squash=1+.07*pop, look=8.2*f, X=x+dx*look, Y=y+dy*4.6*f-pop*1.6*f;
    const rx=10.6*f*big*size*(2-squash), ry=12.6*f*big*size*squash;
    const pen=Math.max(1,1.35*f), bold=Math.max(1,2.6*f);

    function shapes(grow,only){
      const ink=only||line;
      // Eyes
      for(const s of [-1,1]){
        const ex=X+s*gap*f, ey=Y, closed=Math.max(shut,mood==='sleep'?1:0);
        if(mood==='happy'){
          stroke(t=>{const u=t*2-1;return [ex+u*9.6*f,ey+(-5.4+9.2*u*u)*f];},bold+grow*2,ink);continue;
        }
        if(mood==='ouch'){
          stroke(t=>{const u=t<.5?1-t*2:t*2-1;return [ex+s*(u*8-4)*f,ey+(t-.5)*13*f];},bold+grow*2,ink);continue;
        }
        if(closed>.8){
          stroke(t=>{const u=t*2-1;return [ex+u*9.4*f,ey+(5.4-5*u*u)*f];},bold+grow*2,ink);continue;
        }
        const tall=ry*(1-closed*.86), cy=ey+closed*3*f;
        if(only){oval(ex,cy,rx+grow,tall+grow,only);continue;}
        oval(ex,cy,rx,tall,c.eye[0]);
        const irx=Math.max(1,rx-Math.max(1,.95*f)), iry=Math.max(1,tall-Math.max(1,.95*f));
        oval(ex,cy,irx,iry,(u,v)=>{
          const t=v/iry+.3*(u/irx)**2;
          return t>.78?c.eye[4]:t>.44?c.eye[3]:t>-.02?c.eye[2]:c.eye[1];
        });
        if(closed>.4)continue;
        if(mood==='worry'){oval(ex-rx*.32,cy-tall*.38,rx*.36,rx*.36,WHITE);continue;}
        if(shape==='heart'){
          const m=rx*1.5;
          for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++)if(inHeart(i+.5,j+.5,m*1.02))put(Math.floor(ex+i),Math.floor(cy+j),WHITE);
        }else if(shape==='star'){
          const m=rx*.95;
          for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++)if(inStar(i+.5,j+.5,m))put(Math.floor(ex+i),Math.floor(cy+j),CREAM);
        }else{
          // Light from the upper left, the same in both eyes
          oval(ex-rx*.3,cy-tall*.4,rx*.42,tall*.34,WHITE);
          oval(ex+rx*.36,cy+tall*.4,rx*.21,tall*.17,WHITE);
          if(mood==='wow')oval(ex+rx*.42,cy-tall*.46,rx*.15,tall*.12,WHITE);
        }
      }
      // Cheeks
      if(cheeks)for(const s of [-1,1]){
        const bx=x+dx*look*.45+s*(gap+17.4)*f, by=y+dy*2*f+11.4*f;
        oval(bx,by,6.2*f+grow,3.2*f+grow,only||c.cheek);
      }
      // Brows
      if(mood==='worry'||mood==='shout')for(const s of [-1,1]){
        const ex=X+s*gap*f, tilt=mood==='worry'?-1:1;
        stroke(t=>[ex+(t*2-1)*7*f,Y-(mood==='worry'?12.5:15.5)*f+s*tilt*-(t*2-1)*2.7*f],Math.max(1,1.9*f)+grow*2,ink);
      }
      if(!mouth)return;
      const mx=x+dx*look*1.12, my=y+dy*4.6*f+9.6*f-pop*f;
      const wideOpen=Math.max(0,Math.min(1,open));
      if(mood==='worry'||mood==='ouch'){
        stroke(t=>[mx+(t*2-1)*6*f,my+1.6*f+Math.sin(t*Math.PI*3)*1.5*f],pen+grow*2,ink);
      }else if(mood==='o'||(mood==='sleep'&&wideOpen>.02)){
        const r=(1.9+2.1*wideOpen)*f;
        oval(mx,my+2.4*f,r+pen*.8+grow,r*1.12+pen*.8+grow,ink);
        if(!only)oval(mx,my+2.4*f,r,r*1.12,MOUTH);
      }else if(wideOpen>.06||mood==='happy'||mood==='shout'||mood==='wow'||mood==='love'||mood==='star'){
        const a=Math.max(wideOpen,mood==='calm'?0:.3), hw=(5.2+2.6*a)*f, hh=(4+7.4*a)*f, top=my-.4*f;
        oval(mx,top,hw+pen+grow,hh+pen+grow,ink,Math.round(top-pen-grow));
        if(!only){
          oval(mx,top,hw,hh,MOUTH,Math.round(top));
          oval(mx,top+hh*1.02,hw*.7,hh*.52,(u,v)=>{const q=(v+hh*1.02)/hh,p=u/hw;return p*p+q*q<.94?TONGUE:0;},Math.round(top));
        }
      }else{
        // A small cat smile: two bows side by side
        for(const s of [-1,1])stroke(t=>{const u=t*2-1;return [mx+s*3.1*f+u*3.1*f,my+(2.9-2.9*u*u)*f];},pen+grow*2,ink);
      }
      if(mood==='worry'&&!only){
        // One drop of sweat
        const sx=X+(gap+14)*f, sy=Y-13*f;
        oval(sx,sy+2.6*f,2.7*f,3*f,DROP[0]);stroke(t=>[sx,sy-2.6*f+t*3*f],Math.max(1,1.7*f),DROP[0]);oval(sx-.9*f,sy+2.4*f,Math.max(.8,.9*f),Math.max(.8,1.2*f),DROP[1]);
      }
    }
    if(rim)shapes(rim,CREAM);
    shapes(0,0);
  }
  function make(w,h,o){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return paint(canvas,o);}

  // ---- A tiny television for title bars and the tab icon ----
  function badge(canvas,{name='fear',mood='calm'}={}){
    canvas.width=20;canvas.height=16;
    const g=canvas.getContext('2d'),r=(a,b,c,d,color)=>{g.fillStyle=color;g.fillRect(a,b,c,d);};
    const {screen:s,lineHex,cheekHex}=tones[name];
    r(6,0,1,2,'#ffcf45');r(13,0,1,2,'#ffcf45');r(5,0,1,1,'#fff09d');r(14,0,1,1,'#fff09d');
    r(1,2,18,13,'#1b0710');r(0,3,20,11,'#1b0710');
    r(1,3,18,11,'#ffcf45');r(2,2,16,13,'#ffcf45');r(1,3,18,1,'#fff09d');
    r(2,4,16,9,s[1]);r(3,3,14,11,s[1]);r(4,4,12,5,s[0]);
    for(const x of [5,13]){
      if(mood==='happy'){r(x-1,7,1,2,lineHex);r(x,6,2,1,lineHex);r(x+2,7,1,2,lineHex);}
      else{r(x,5,2,4,lineHex);r(x,5,1,1,'#fff');}
    }
    r(3,9,2,1,cheekHex);r(15,9,2,1,cheekHex);
    r(8,9,1,1,lineHex);r(9,10,2,1,lineHex);r(11,9,1,1,lineHex);
    return canvas;
  }
  return {tones,paint,draw,make,screen,badge};
})();
