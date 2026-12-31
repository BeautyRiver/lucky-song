/* A 9:16 card for stories. Our own pixel art only: no album cover, no lyrics. */
const Card=(()=>{
  const W=270,H=480,Z=4;
  const {wrap}=Letters;
  // The TV with the face it makes for this fortune. The same parts as on the stage.
  function portrait(tone){
    const {body,glass,beacons}=Cabinet, c=document.createElement('canvas');
    c.width=176;c.height=97;
    const g=c.getContext('2d'), x=glass.x, y=glass.y+2;
    g.drawImage(beacons[1],76,1);
    g.drawImage(body,0,0,176,94,0,2,176,94);
    g.fillStyle='#050206';g.fillRect(x,y,glass.w,glass.h);
    g.drawImage(Face.screen(tone,glass.w,glass.h),x,y);
    g.drawImage(Face.make(glass.w,glass.h,{x:61,y:24,name:tone,mood:Show.joy[tone],open:.85}),x,y);
    g.fillStyle='#050206';
    [5,3,2,1,1].forEach((n,i)=>{for(const j of [i,glass.h-1-i]){g.fillRect(x,y+j,n,1);g.fillRect(x+glass.w-n,y+j,n,1);}});
    g.globalAlpha=.2;g.fillStyle='#fffaf0';
    for(let i=0;i<11;i++)g.fillRect(x+17-i,y+3+i,7,1);
    return c;
  }
  async function make(song,{first=false,year=Stage.year}={}){
    await Promise.all([document.fonts.load('700 48px Galmuri',song.title+song.fate),document.fonts.load('400 48px Galmuri',song.fortune+song.artist)]);
    const tone=song.tone, face=Show.faces[tone], view=Forecast.read(song);
    const art=document.createElement('canvas');art.width=W;art.height=H;
    const g=art.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.fillStyle='#070309';g.fillRect(0,0,W,H);
    const midY=112;
    g.globalAlpha=.85;g.drawImage(Stage.glow(W,H,W/2,midY,tone,1.05),0,0);
    // A sunburst behind the TV
    g.fillStyle=Face.tones[tone].glow;g.globalAlpha=.16;
    for(let i=0;i<14;i++){
      const a=.11+i*Math.PI/7;
      g.beginPath();g.moveTo(W/2,midY);g.lineTo(W/2+Math.cos(a-.11)*H,midY+Math.sin(a-.11)*H);g.lineTo(W/2+Math.cos(a+.11)*H,midY+Math.sin(a+.11)*H);g.fill();
    }
    g.globalAlpha=1;
    // Confetti round the edges, always in the same places
    const colors=Stage.palettes[tone], kinds={fear:['star','glint'],gold:['star','glint'],cozy:['note','star'],crush:['heart','glint'],all:['heart','star','note','glint']}[tone];
    [[18,22],[60,14],[104,30],[168,18],[214,32],[250,14],[14,58],[256,52],[10,132],[36,150],[262,118],[238,142],[84,156],[186,154],[134,10]].forEach(([x,y],i)=>{
      const s=Stage.sticker(kinds[i%kinds.length],colors[i%colors.length]);
      g.drawImage(s,x-(s.width>>1),y-(s.height>>1));
    });
    const low=g.createLinearGradient(0,150,0,H);
    low.addColorStop(0,'rgba(7,3,9,0)');low.addColorStop(.12,'rgba(7,3,9,.8)');low.addColorStop(1,'rgba(7,3,9,.95)');
    g.fillStyle=low;g.fillRect(0,150,W,H-150);
    g.drawImage(portrait(tone),47,midY-55);
    g.drawImage(Art.symbols[song.key],5,midY-14);g.drawImage(Art.symbols[song.key],W-42,midY-30);

    // Title, as large as it can be on one or two lines.
    let lines,scale;
    for(scale of [4,3,2,1]){
      const measure=t=>Letters.plate(t,{scale,face:'gold'}).width;
      lines=wrap(measure,song.title,W-20);
      if(lines.length<=(scale>2?1:2)&&lines.every(t=>measure(t)<=W-20))break;
    }
    const plates=lines.map(t=>Letters.plate(t,{scale,face:'gold'})), name=Letters.plate(song.fate,{scale:2,face});

    const out=document.createElement('canvas');out.width=W*Z;out.height=H*Z;
    const c=out.getContext('2d');
    c.imageSmoothingEnabled=false;
    c.textAlign='center';c.textBaseline='alphabetic';
    c.font='400 48px Galmuri';
    const reading=wrap(t=>c.measureText(t).width,song.fortune,900);
    // Everything between the TV and the wordmark, spread over the room that is left.
    const u=6, tall=plates.reduce((sum,p)=>sum+p.height-2,0), top=176, bottom=H-29;
    const parts=[tall,13,name.height,reading.length*17,48*u/Z,10], gaps=[4,9,4,9,6];
    const spare=bottom-top-[...parts,...gaps].reduce((sum,v)=>sum+v,0), more=Math.max(-3,Math.min(8,spare/7));
    const at=[Math.round(top+Math.max(0,(spare-more*5)/2))];
    gaps.forEach((gap,i)=>at.push(Math.round(at[i]+parts[i]+gap+more)));
    let y=at[0];
    for(const p of plates){Letters.draw(g,p,(W-p.width)>>1,y);y+=p.height-2;}
    Letters.draw(g,name,(W-name.width)>>1,at[2]);
    c.drawImage(art,0,0,W*Z,H*Z);
    const say=(text,line,size,color,weight=400)=>{
      c.font=weight+' '+size+'px Galmuri';
      while(size>24&&c.measureText(text).width>W*Z-90)c.font=weight+' '+(size-=12)+'px Galmuri';
      c.fillStyle='#070309';
      for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4],[0,8]])c.fillText(text,W*Z/2+dx,line+dy);
      c.fillStyle=color;c.fillText(text,W*Z/2,line);
    };
    say(first?'나의 '+year+'년 첫 곡':year+'년 행운송',46*Z,48,'#fff3dc',700);
    say(song.artist,(at[1]+11)*Z,48,'#f0cdb8');
    reading.forEach((text,i)=>say(text,(at[3]+12+i*17)*Z,48,'#fff3dc'));
    Forecast.paint(c,{x:Math.round((W*Z-155*u)/2),y:at[4]*Z,u,view,colors:Result.colors[tone],done:1,digits:48});
    say('클라이맥스는 '+view.when,(at[5]+8)*Z,36,'#ffc83d');
    const logo=Letters.plate('WHATIF.EXE',{scale:1,face:'cream',wordmark:true});
    c.drawImage(logo,0,0,logo.width,logo.height,(W*Z-logo.width*Z)/2,H*Z-24*Z,logo.width*Z,logo.height*Z);
    return out;
  }
  // Browsers inside chat apps cannot save files. They show the card, ready for a long press or a screenshot.
  const boxed=/KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|\bLine\/|; wv\)/i.test(navigator.userAgent);
  function present(canvas,title){
    const view=document.querySelector('#cardView'), image=view.querySelector('img');
    image.src=canvas.toDataURL('image/png');image.alt=title+' 행운송 카드';
    if(!view.open)view.showModal();
  }
  async function save(song,options){
    const canvas=await make(song,options);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)return 'failed';
    const name=Stage.year+'_행운송_'+song.title.replace(/[\\/:*?"<>|]/g,'')+'.png';
    const file=new File([blob],name,{type:'image/png'});
    if(matchMedia('(pointer: coarse)').matches&&navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file]});return 'shared';}
      catch(error){if(error.name==='AbortError')return 'cancelled';}
    }
    if(boxed){present(canvas,song.title);return 'shown';}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    return 'saved';
  }
  return {make,save};
})();
