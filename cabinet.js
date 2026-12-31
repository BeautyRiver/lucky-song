/* The slot machine with a face. Every part is painted once on an integer grid and then moved. */
const Cabinet=(()=>{
  const {surface,symbols}=Art;
  const ink='#100413';
  const red=['#22060f','#470919','#770e21','#a8182a','#d82c33','#ff6a4f','#ffb591'];
  const gold=['#4a1d0e','#8b3216','#d0660f','#ff9f1c','#ffcf45','#fff09d','#fffbe0'];
  const size={w:176,h:212};
  const glass={x:27,y:25,w:122,h:54};
  const reel={x:[18,66,114],y:130,w:44,h:50};
  const button={x:34,y:185,w:108,h:22};
  const lamp=i=>({x:22+12*i,y:121});

  function rounded(rect,x,y,w,h,r,color){
    for(let j=0;j<h;j++){
      const edge=Math.min(j,h-1-j);
      const inset=edge<r?Math.round(r-Math.sqrt(r*r-(r-edge-.5)**2)):0;
      rect(x+inset,y+j,w-2*inset,1,color);
    }
  }
  const rivet=(rect,x,y)=>{
    rect(x-1,y-2,3,5,ink);rect(x-2,y-1,5,3,ink);
    rect(x-1,y-1,3,3,gold[2]);rect(x-1,y-1,2,2,gold[4]);rect(x-1,y-1,1,1,gold[6]);
  };

  const body=surface(size.w,size.h,({rect,line})=>{
    const R=(...a)=>rounded(rect,...a);
    // Rabbit ears
    for(const s of [0,1]){
      const X=(x,w)=>s?176-x-w:x;
      for(let i=0;i<15;i++){const x=43+i,y=4+Math.round(i*.62);rect(X(x-1,4),y-1,4,4,ink);}
      for(let i=0;i<15;i++){const x=43+i,y=4+Math.round(i*.62);rect(X(x,2),y,2,2,'#cdb4b4');rect(X(x,2),y,2,1,'#fff3ea');}
      rect(X(38,7),1,7,5,ink);rect(X(39,5),0,5,7,ink);rect(X(39,5),1,5,5,gold[3]);rect(X(39,5),1,5,2,gold[5]);rect(X(40,2),1,2,1,gold[6]);
    }
    // Beacon collar on top of the head
    rect(72,9,32,4,ink);rect(74,9,28,3,gold[2]);rect(74,9,28,1,gold[5]);rect(74,11,28,1,gold[1]);
    // Neck, behind both shells
    rect(56,90,64,12,ink);rect(59,92,58,7,'#1b0a14');
    for(let x=62;x<116;x+=5)rect(x,92,2,7,'#3a1522');
    // Head shell
    R(10,12,156,82,14,ink);
    R(11,13,154,80,13,red[1]);
    R(11,13,154,77,13,red[3]);
    R(12,14,152,72,12,red[4]);
    R(13,16,150,71,12,red[3]);
    rect(26,14,124,1,red[6]);rect(20,15,8,1,red[5]);rect(148,15,8,1,red[5]);
    rect(17,17,4,1,red[5]);rect(14,21,1,6,red[5]);rect(15,18,1,3,red[5]);
    rect(162,30,1,44,red[2]);rect(161,34,2,38,red[2]);
    R(18,19,140,66,11,gold[0]);
    R(19,19,138,65,11,gold[1]);
    R(19,19,138,64,11,gold[3]);
    R(20,19,136,3,2,gold[5]);
    R(21,21,134,61,10,gold[1]);
    R(22,22,132,59,10,'#16080f');
    R(23,23,130,57,10,'#2c1420');
    R(24,23,128,56,10,'#0b0509');
    R(25,24,126,55,10,'#050206');
    rivet(rect,20,30);rivet(rect,155,30);rivet(rect,20,74);rivet(rect,155,74);
    // Ventilation and standby light under the glass
    for(let i=0;i<6;i++){rect(34+i*5,87,3,2,red[1]);rect(34+i*5,89,3,1,red[4]);}
    for(let i=0;i<4;i++){rect(116+i*5,87,3,2,red[1]);rect(116+i*5,89,3,1,red[4]);}
    // Body shell and its stepped shoulders
    R(2,98,172,110,8,ink);
    R(3,99,170,108,7,red[1]);
    R(3,99,170,105,7,red[3]);
    R(4,100,168,96,6,red[4]);
    R(5,102,166,98,6,red[3]);
    rect(12,100,152,1,red[6]);rect(8,101,5,1,red[5]);rect(163,101,5,1,red[5]);
    rect(5,107,1,84,red[5]);rect(6,107,1,70,red[4]);
    rect(169,108,2,90,red[2]);
    // Name recess
    R(15,102,146,15,4,gold[1]);R(16,103,144,13,3,ink);
    rect(18,115,140,1,'#4a1420');
    for(const s of [0,1])for(let i=0;i<4;i++){
      const x=s?145+i*3:29-i*3;
      rect(x,106+i,1,7-i*2,i%2?gold[2]:gold[4]);
    }
    // Reel window with a gold frame
    R(11,126,154,58,4,ink);
    R(12,127,152,56,3,gold[1]);
    R(12,127,152,55,3,gold[3]);
    rect(15,127,146,1,gold[5]);rect(12,130,1,48,gold[5]);
    R(14,129,148,52,2,gold[0]);
    R(15,129,146,52,2,'#0a0408');
    for(const x of [63,111]){
      rect(x,129,2,52,gold[2]);rect(x,129,1,52,gold[4]);rect(x+1,131,1,48,gold[1]);
    }
    // Payline pointers
    for(let i=0;i<5;i++){
      rect(11+i,151+i,1,9-i*2,gold[i<3?5:4]);
      rect(164-i,151+i,1,9-i*2,gold[i<3?5:4]);
    }
    // Control deck
    rect(8,186,160,1,red[1]);rect(8,187,160,1,red[5]);
    for(const x of [10,146]){
      for(let i=0;i<4;i++){rect(x,190+i*4,20,2,red[0]);rect(x,192+i*4,20,1,red[5]);}
    }
    rivet(rect,8,104);rivet(rect,167,104);
    // Plinth
    rect(0,206,176,6,ink);rect(1,207,174,3,gold[2]);rect(1,207,174,1,gold[5]);rect(1,210,174,1,gold[0]);
    for(let x=8;x<170;x+=16)rect(x,207,2,3,gold[1]);
  });

  const key=down=>surface(button.w,button.h+2,({rect,box})=>{
    const {w,h}=button, y=down?3:0;
    box(0,3,w,h-1,ink,4);
    if(!down){box(1,h-5,w-2,6,gold[0],3);box(1,h-6,w-2,5,gold[1],3);}
    box(1,y,w-2,h-4,ink,4);
    box(2,y+1,w-4,h-6,gold[2],3);
    box(2,y+1,w-4,h-7,gold[4],3);
    rect(6,y+1,w-12,1,gold[6]);rect(4,y+2,w-8,2,gold[5]);
    rect(4,y+h-9,w-8,2,gold[3]);
    rect(4,y+4,1,h-13,gold[5]);
  });
  const keys=[key(false),key(true)];

  // Lamps: off, warm, latched for each genre colour.
  const bulb=(face,lit)=>surface(9,9,({rect,box})=>{
    box(0,0,9,9,ink,2);box(1,1,7,7,lit?gold[1]:'#3a1018',2);
    const c=lit?face:['#6d1c22','#8b2a2a','#a84638'];
    box(2,2,5,5,c[0]);rect(3,2,3,4,c[1]);rect(3,3,2,2,c[2]);
  });
  const bulbs={off:bulb(null,false),warm:bulb(['#ff9b18','#ffdc37','#fffbe0'],true),
    fear:bulb(['#f4142c','#ff6844','#ffe9b8'],true),cozy:bulb(['#11c7ac','#8dffc9','#f4fff0'],true),
    crush:bulb(['#ff519a','#ffa3bf','#fff3dc'],true),gold:bulb(['#ffae05','#ffe978','#ffffff'],true)};

  const paper=surface(reel.w,reel.h,({rect})=>{
    const tone=['#fff5cf','#fffbe2','#fffdec'];
    for(let y=0;y<reel.h;y++){
      const d=Math.abs(y-reel.h/2+.5)/(reel.h/2);
      rect(0,y,reel.w,1,d>.86?'#e8b878':d>.7?'#fbdca0':d>.5?tone[0]:d>.28?tone[1]:tone[2]);
    }
    rect(0,0,1,reel.h,'#d59a62');rect(1,0,1,reel.h,'#f6cf94');
    rect(reel.w-1,0,1,reel.h,'#d59a62');rect(reel.w-2,0,1,reel.h,'#f6cf94');
  });
  // Round the strip like a drum, over the moving symbols.
  const drum=surface(reel.w,reel.h,({ctx})=>{
    for(let y=0;y<reel.h;y++){
      const d=Math.abs(y-reel.h/2+.5)/(reel.h/2);
      const a=d<.55?0:Math.pow((d-.55)/.45,1.7)*.88;
      ctx.fillStyle='rgba(38,6,18,'+a.toFixed(3)+')';
      ctx.fillRect(0,y,reel.w,1);
    }
  });
  // A vertical smear for each symbol, used only at full speed.
  const smear=Object.fromEntries(Object.entries(symbols).map(([name,sprite])=>[name,surface(37,59,({ctx})=>{
    for(let i=0;i<12;i++){ctx.globalAlpha=1/(i+1);ctx.drawImage(sprite,0,i*2);}
  })]));

  const beacon=on=>surface(24,14,({rect,ring})=>{
    const c=on?['#a5001e','#ff272d','#ff7a5a','#fff0c8']:['#3a0713','#6d0f20','#8b2230','#c06a5a'];
    for(let y=0;y<11;y++){
      const n=y<9?Math.round(9*Math.sqrt(1-((9-y)/9.4)**2)):9;
      rect(12-n-1,y,2*n+2,1,ink);
      if(y)rect(12-n,y,2*n,1,y<8?c[1]:c[0]);
    }
    rect(7,3,4,1,c[2]);rect(5,5,3,3,c[2]);rect(6,4,2,2,c[3]);
    rect(12,4,2,6,on?'#fff6d0':c[2]);
  });
  const beacons=[beacon(false),beacon(true)];

  const mount=surface(12,30,({rect,box})=>{
    box(0,0,11,30,ink,3);box(0,2,9,26,red[2],2);rect(0,3,8,2,red[5]);rect(0,24,8,2,red[1]);
    box(2,9,9,12,ink,2);box(3,10,7,10,gold[2],1);rect(4,10,4,2,gold[5]);rect(4,17,5,2,gold[1]);
  });
  const rod=surface(7,46,({rect,box})=>{
    box(0,0,7,46,ink,1);rect(1,1,5,44,'#7a4a55');rect(2,1,3,44,'#e6cfc4');rect(2,1,1,44,'#fffdf4');rect(5,1,1,44,'#4c2430');
  });
  const knob=surface(17,17,({rect,ring})=>{
    ring(8,8,8,ink);ring(8,8,6,'#8c0a22');ring(8,7,6,'#f4142c');ring(7,6,5,'#ff5a4a');
    rect(4,3,4,2,'#ffd9b8');rect(3,5,2,3,'#ffd9b8');rect(5,3,2,2,'#fff');
  });
  // pull runs 0 → 1 → 0. The ball stays round while the shaft turns on its axle.
  function lever(ctx,x,y,pull){
    const axle=y+154, tip=Math.round(y+112+74*pull), length=Math.max(4,Math.abs(axle-tip));
    ctx.drawImage(mount,x+172,y+139);
    ctx.drawImage(rod,0,0,7,Math.min(46,length),x+177,Math.min(tip,axle),7,length);
    ctx.drawImage(knob,x+172,tip-8);
  }
  return {size,glass,reel,button,lamp,ink,red,gold,body,keys,bulbs,paper,drum,smear,beacons,lever,rounded};
})();
