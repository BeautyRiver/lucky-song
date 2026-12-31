/* Enamel lettering in the style of the WHATIF.EXE logo, built from Galmuri's own dots. */
const Letters=(()=>{
  // Top and bottom of the enamel, bevel light, side wall and cast shadow.
  const faces={
    gold:['#ffea76','#ffae05','#fff7b4','#b24b10','#611423'],
    red:['#ff5951','#fa052c','#ffba75','#a20528','#590825'],
    mint:['#acffdb','#2de3bb','#f2ffdc','#087f79','#092e40'],
    pink:['#ff9abd','#ff4189','#ffeed4','#b21b62','#6e1347'],
    cream:['#fffdec','#ffe6b0','#ffffff','#a8643c','#4a1a22']
  };
  const INK='#100413';
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const blend=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const probe=document.createElement('canvas');
  const pen=probe.getContext('2d',{willReadFrequently:true});

  // Read each dot from the middle of a 4x drawing, so the browser's text smoothing cannot fill thin gaps.
  const Z=4;
  function scan(text,bold){
    const font=(bold?700:400)+' '+12*Z+'px Galmuri';
    pen.font=font;
    const width=Math.ceil(pen.measureText(text).width/Z)+4, rows=20;
    probe.width=width*Z;probe.height=rows*Z;
    pen.font=font;pen.textBaseline='alphabetic';pen.fillStyle='#fff';
    pen.fillText(text,Z,14*Z);
    const {data}=pen.getImageData(0,0,width*Z,rows*Z);
    const on=(x,y)=>data[((y*Z+Z/2)*width*Z+x*Z+Z/2)*4+3]>127;
    let left=width,right=-1,top=rows,bottom=0;
    for(let y=0;y<rows;y++)for(let x=0;x<width;x++)if(on(x,y)){
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    if(right<left)return {w:1,h:1,on:()=>false};
    return {w:right-left+1,h:bottom-top+1,on:(x,y)=>x>=0&&y>=0&&x<=right-left&&y<=bottom-top&&on(x+left,y+top)};
  }

  // The wordmark uses the ident's hand-drawn block letters instead of a font.
  const logo={
    W:['11000100011','11000100011','11001110011','11001110011','11001110011','11011111011','11111011111','01111011110','01110001110','01110001110'],
    H:['11100111','11100111','11100111','11100111','11111111','11111111','11100111','11100111','11100111','11100111'],
    A:['00111100','01111110','11100111','11100111','11100111','11111111','11111111','11100111','11100111','11100111'],
    T:['11111111','11111111','00111100','00111100','00111100','00111100','00111100','00111100','00111100','00111100'],
    I:['11111','11111','01110','01110','01110','01110','01110','01110','11111','11111'],
    F:['1111111','1111111','1110000','1110000','1111110','1111110','1110000','1110000','1110000','1110000'],
    E:['11111111','11111111','11100000','11100000','11111110','11111110','11100000','11100000','11111111','11111111'],
    X:['111000111','111000111','011101110','001111100','000111000','000111000','001111100','011101110','111000111','111000111'],
    '.':['000','000','000','000','000','000','000','111','111','111'],' ':Array(10).fill('00')
  };
  function mark(text){
    const rows=Array.from({length:10},(_,y)=>[...text].map(c=>logo[c][y]).join('0'));
    return {w:rows[0].length,h:10,on:(x,y)=>rows[y]?.[x]==='1'};
  }

  // Breaks a line at spaces. Two lines are split where they come out most even.
  function wrap(measure,text,width){
    const words=text.split(' '), lines=[''];
    for(const word of words){
      const next=(lines.at(-1)+' '+word).trim();
      if(lines.at(-1)&&measure(next)>width)lines.push(word);
      else lines[lines.length-1]=next;
    }
    if(lines.length!==2)return lines;
    let best=lines, size=Infinity;
    for(let i=1;i<words.length;i++){
      const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')], wide=Math.max(...pair.map(measure));
      if(wide<size&&wide<=width){size=wide;best=pair;}
    }
    return best;
  }

  const cache=new Map();
  function plate(text,{scale=2,face='gold',bold=true,wordmark=false}={}){
    const key=[text,scale,face,bold,wordmark].join('|');
    if(cache.has(key))return cache.get(key);
    const dots=wordmark?mark(text):scan(text,bold), pad=2, wall=scale>2?2:1, drop=scale>2?4:scale>1?3:2;
    const w=dots.w*scale+pad*2, h=dots.h*scale+pad*2+drop;
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d'), image=ctx.createImageData(w,h);
    const mask=document.createElement('canvas');
    mask.width=w;mask.height=h;
    const mctx=mask.getContext('2d'), light=mctx.createImageData(w,h);
    const lit=(x,y)=>dots.on(Math.floor((x-pad)/scale),Math.floor((y-pad)/scale));
    const [top,low,hi,side,deep]=faces[face].map(rgb), ink=rgb(INK);
    const put=(x,y,c,a=255)=>{const i=(y*w+x)*4;image.data[i]=c[0];image.data[i+1]=c[1];image.data[i+2]=c[2];image.data[i+3]=a;};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(lit(x,y)){
        const tone=Math.floor(Math.min(1,Math.max(0,(y-pad)/(dots.h*scale)))*10)/10;
        let c=blend(top,low,tone);
        if(!lit(x,y-1))c=hi;
        else if(scale>1&&!lit(x-1,y))c=blend(c,hi,.6);
        else if(scale>1&&!lit(x,y+1))c=blend(low,side,.36);
        put(x,y,c);
        const i=(y*w+x)*4;
        light.data[i]=light.data[i+1]=light.data[i+2]=light.data[i+3]=255;
        continue;
      }
      let solid=null;
      for(let k=1;k<=drop&&!solid;k++)if(lit(x,y-k))solid=k<=wall?side:deep;
      if(solid){put(x,y,solid);continue;}
      let near=false;
      for(let v=-drop-1;v<=1&&!near;v++)for(let u=-1;u<=1&&!near;u++)near=lit(x+u,y+v);
      if(near)put(x,y,ink,244);
    }
    ctx.putImageData(image,0,0);
    mctx.putImageData(light,0,0);
    canvas.mask=mask;
    canvas.face=dots.h*scale;
    if(cache.size>140)cache.clear();
    cache.set(key,canvas);
    return canvas;
  }

  // One reflected light crosses the engraved letters, as in the ident.
  const glass=document.createElement('canvas'), gctx=glass.getContext('2d');
  function draw(ctx,sheet,x,y,shine=null,alpha=1){
    x=Math.round(x);y=Math.round(y);
    ctx.globalAlpha=alpha;
    ctx.drawImage(sheet,x,y);
    if(shine!==null&&shine>0&&shine<1){
      const w=sheet.width,h=sheet.height;
      if(glass.width<w||glass.height<h){glass.width=Math.max(w,glass.width);glass.height=Math.max(h,glass.height);}
      gctx.globalCompositeOperation='source-over';
      gctx.clearRect(0,0,glass.width,glass.height);
      const start=-h+shine*(w+h*2);
      for(let row=0;row<h;row++){
        const at=Math.round(start-row*.5);
        gctx.fillStyle='rgba(255,253,232,.62)';gctx.fillRect(at,row,4,1);
        gctx.fillStyle='rgba(255,253,232,.3)';gctx.fillRect(at+4,row,6,1);
      }
      gctx.globalCompositeOperation='destination-in';
      gctx.drawImage(sheet.mask,0,0);
      ctx.drawImage(glass,0,0,w,h,x,y,w,h);
    }
    ctx.globalAlpha=1;
  }
  return {plate,draw,faces,wrap,forget:()=>cache.clear()};
})();
