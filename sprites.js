/* The prize symbols, header mark and cabinet all share an integer pixel grid. */
const Art = (() => {
  const ink = '#200e39';
  function surface(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const rect = (x,y,w,h,color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function box(x,y,w,h,color,cut=1) {
      rect(x+cut,y,w-2*cut,h,color);
      rect(x,y+cut,w,h-2*cut,color);
      if (cut>=3) {
        rect(x+1,y+2,w-2,h-4,color);
        rect(x+2,y+1,w-4,h-2,color);
      }
    }
    function ring(cx,cy,r,color,ry=r) {
      for (let y=-ry;y<=ry;y++) {
        const n = Math.floor((r+.45)*Math.sqrt(1-y*y/((ry+.3)**2)));
        rect(cx-n,cy+y,n*2+1,1,color);
      }
    }
    function line(x,y,X,Y,color,size=1) {
      const steps = Math.max(Math.abs(X-x),Math.abs(Y-y),1);
      for(let i=0;i<=steps;i++) rect(x+(X-x)*i/steps,y+(Y-y)*i/steps,size,size,color);
    }
    function sparkle(x,y,r,color='#fff') {
      rect(x,y-r,1,r*2+1,color); rect(x-r,y,r*2+1,1,color);
      if (r>2) rect(x-1,y-1,3,3,color);
    }
    function map(rows, colors, x=0, y=0, zoom=1) {
      rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
        if(colors[ch]) rect(x+zoom*i,y+zoom*j,zoom,zoom,colors[ch]);
      }));
    }
    paint({ctx,rect,box,ring,line,sparkle,map});
    return canvas;
  }

  const money = surface(37,37,({rect,ring,map,sparkle})=>{
    ring(18,19,14,'#5d2532',15);
    ring(18,19,12,'#ca5615',14);
    for(let x=10;x<28;x+=3) rect(x,27,1,Math.floor(5-(x-18)**2/16),'#ffad16');
    ring(18,17,14,'#652239');
    ring(18,17,12,'#fda51b',13);
    ring(18,16,12,'#fff784');
    ring(18,17,11,'#ffcf17');
    ring(18,17,10,'#ffed48');
    ring(18,17,9,'#c56a13');
    ring(18,18,8,'#ffb519');
    ring(18,19,7,'#ffcf1d');
    const dollar = ['...##...','..####..','.######.','##....##','##......','.###....','..####..','....###.','......##','##....##','.######.','..####..','...##...'];
    map(dollar,{'#':'#fff56e'},15,12);
    map(dollar,{'#':'#ab4a12'},15,10);
    rect(18,9,2,3,'#ab4a12');rect(18,21,2,3,'#ab4a12');
    rect(10,9,2,2,'#fffdd0'); rect(12,7,3,1,'#fff');
    rect(21,27,3,1,'#fff999'); sparkle(8,10,3);
    sparkle(31,25,2,'#ffef71');
  });

  const love = surface(37,37,({rect,sparkle})=>{
    const rows=['6,11','4,13','3,14','2,15','1,16','1,16','0,16','0,16','0,16','0,16','0,16','1,16','1,16','2,16','2,16','3,16','4,16','5,16','6,16','7,16','8,16','10,16','11,16','12,16','13,16','14,16','15,16'];
    const half=(x,y)=>rows[y] && x>=+rows[y].split(',')[0]&&x<=+rows[y].split(',')[1];
    const inside=(x,y)=>!!half(16-Math.abs(x-16),y);
    const core=(x,y)=>inside(x-2,y)&&inside(x+2,y)&&inside(x,y-2)&&inside(x,y+2)&&inside(x-1,y-1)&&inside(x+1,y-1)&&inside(x-1,y+1)&&inside(x+1,y+1);
    for(let y=0;y<27;y++)for(let x=0;x<33;x++) {
      if(!inside(x,y))continue;
      const c=!core(x,y)?'#531637':!core(x+2,y+3)?'#c21743':!core(x+4,y+5)?'#f82b59':!core(x-1,y-2)?'#ffacc2':y<=8?'#ff7899':'#ff4f79';
      rect(x+2,y+6,1,1,c);
    }
    rect(8,12,3,2,'#fff4f6'); rect(10,11,3,2,'#fff');
    rect(7,14,2,3,'#fff'); rect(24,11,3,1,'#ffd8e8');
    sparkle(27,13,2);rect(11,24,1,1,'#ffb6c4');
  });

  const health = surface(37,37,({map,rect,sparkle})=>{
    const leaf = [
      '...ooooo......','..ogggggooo...','.oghhhhggggo..','oghwllllhggo..',
      'ogwlgggglhhgo.','oghlgggggllgo.','oghlggggggggo.','ogglggggggdgo.',
      '.odglggggddgo.','.oddggggdddo..','..oddddddddo..','....ooodddoo..',
      '.......oooooo.','............oo'
    ];
    const colors={o:'#123a3c',g:'#32d262',h:'#afff77',l:'#65f077',d:'#06a367',w:'#eeffbf'};
    const stem=['.....ooo','....oggo','....ogo.','...oggo.','..ogdo..','.oggo...','ogdo....','ooo.....'];
    map(stem,colors,11,27);
    for(let turn=0;turn<4;turn++){
      leaf.forEach((row,y)=>[...row].forEach((c,x)=>{
        if(!colors[c])return;
        let X=x-13,Y=y-13;
        for(let n=0;n<turn;n++) [X,Y]=[-Y,X];
        rect(18+X,17+Y,1,1,colors[c]);
      }));
    }
    rect(16,15,5,5,'#106348');rect(17,16,3,3,'#6eff89');
    sparkle(10,10,2);sparkle(25,21,1,'#afff77');
  });

  const jackpot = surface(37,37,({rect,sparkle})=>{
    const widths=[1,2,2,3,3,4,4,5,5,9,15,16,16,15,14,13,12,11,10,10,10,10,11,11,11,12,12,12,11,10];
    function inside(x,y){return Math.abs(x)<=widths[y] && (y<24 || Math.abs(x)>=(y-23)*1.45);}
    function core(x,y){return inside(x+2,y)&&inside(x-2,y)&&inside(x,y+2)&&inside(x,y-2)&&inside(x+1,y-1)&&inside(x-1,y-1);}
    widths.forEach((w,y)=>{
      for(let x=-w;x<=w;x++)if(inside(x,y))
        rect(x+18,y+3,1,1,!core(x,y)?'#653029':!core(x+1,y+3)?'#ff961e':!core(x-1,y-2)?'#fff9a1':'#ffda27');
    });
    for(let x of [14,21]){rect(x,17,2,4,'#612143');rect(x,17,1,1,'#fff');}
    rect(17,22,3,1,'#bc573a');sparkle(16,13,2);
  });

  const happiness = surface(37,37,({ring,rect,line,sparkle})=>{
    ring(18,18,15,'#692935');ring(18,18,13,'#f99428');
    ring(18,17,13,'#fff477');ring(18,18,12,'#ffd634');
    for (const x of [11,21]) {
      rect(x,14,5,2,'#54233b');rect(x+1,13,3,2,'#54233b');
      rect(x-1,16,2,1,'#54233b'); rect(x+4,16,2,1,'#54233b');
      rect(x-2,19,5,2,'#ff9557');
    }
    line(13,21,16,24,'#54233b',2);line(16,24,20,24,'#54233b',2);line(20,24,23,21,'#54233b',2);
    rect(24,19,5,2,'#ff9557');sparkle(11,10,2);
  });

  const connection = surface(37,37,({rect,line,sparkle})=>{
    for(let y=0;y<26;y++){
      const w=Math.min(16,10+Math.floor(y*.85),25-y);
      for(let x=-w;x<=w;x++){
        const ax=Math.abs(x);
        const color=y<2||ax>=w-1?'#251e67':
          y<9?ax>10-y*.65?'#4fa4fe':ax>y*.72?'#d0ffff':'#63e9ff':
          y<11?'#2860d3':ax>(24-y)*.42?'#3381f2':'#90fbff';
        rect(18+x,6+y,1,1,color);
      }
    }
    line(5,14,31,14,'#efffff');line(11,15,18,27,'#dbffff');
    line(25,15,19,27,'#5cdafc');sparkle(10,13,3);sparkle(27,7,2);
  });

  // Even–odd scanlines keep diagonal silhouettes on the same grid as the reels.
  function polygon(rect,points,color){
    const rows=points.map(p=>p[1]);
    for(let y=Math.min(...rows);y<Math.max(...rows);y++){
      const edges=[];
      points.forEach(([x1,y1],i)=>{
        const [x2,y2]=points[(i+1)%points.length];
        if((y1<=y)!==(y2<=y))edges.push(Math.round(x1+(x2-x1)*(y+.5-y1)/(y2-y1)));
      });
      edges.sort((a,b)=>a-b);
      for(let i=0;i<edges.length;i+=2)rect(edges[i],y,edges[i+1]-edges[i],1,color);
    }
  }

  const exam = surface(37,37,({rect,line,sparkle})=>{
    const edge='#252153';
    polygon(rect,[[5,3],[6,2],[21,2],[29,10],[29,33],[27,35],[7,35],[5,33]],edge);
    polygon(rect,[[7,4],[20,4],[27,11],[27,33],[7,33]],'#8fa6e8');
    polygon(rect,[[7,4],[19,4],[25,10],[25,31],[7,31]],'#fffdf2');
    rect(7,28,18,3,'#deeaff');
    polygon(rect,[[18,2],[27,11],[18,11]],edge);
    polygon(rect,[[20,4],[25,9],[20,9]],'#b2e7ff');
    rect(9,7,7,2,'#5d70ca');
    for(const [y,w] of [[12,13],[16,9],[20,12],[24,10]])rect(9,y,w,1,'#9dc9ec');
    const mark=(x,y,w,c)=>{
      line(11+x,19+y,17+x,25+y,c,w);
      line(17+x,25+y,30+x,10+y,c,w);
    };
    mark(-1,-1,5,'#771c42');mark(0,0,3,'#ff3561');mark(0,0,1,'#ff98a4');
    sparkle(30,8,2,'#ffa725');
  });

  const career = surface(37,37,({rect,box,line,sparkle})=>{
    const edge='#231d4d';
    box(10,4,17,10,edge,3);box(12,6,13,7,'#6982c4');
    rect(13,6,10,1,'#c8eeff');rect(14,8,9,4,edge);rect(16,9,5,2,'#fff5b8');
    box(2,10,33,23,edge,3);box(4,12,29,19,'#2c3980',2);
    rect(5,16,25,13,'#5064b4');
    box(3,11,31,13,edge,3);box(4,12,29,10,'#4b68d0',2);
    rect(5,12,26,7,'#6688f0');rect(6,12,23,1,'#accfff');
    line(7,18,11,14,'#87adff');line(10,18,14,14,'#87adff');
    for(const x of [7,26]){
      rect(x,12,3,19,'#282763');rect(x,12,1,18,'#3649a2');
      rect(x,12,3,2,'#fca630');rect(x,12,2,1,'#fff580');
      rect(x,27,3,2,'#fca630');rect(x,27,2,1,'#fff580');
    }
    box(13,18,11,10,edge);box(15,20,7,6,'#fb8b27');
    rect(15,20,6,5,'#ffce47');rect(16,20,5,1,'#fffbd5');rect(17,22,3,2,edge);
    sparkle(28,11,2);
  });

  const travel = surface(37,37,({rect,line,sparkle})=>{
    const fill=(p,c)=>polygon(rect,p,c);
    rect(2,19,6,1,'#ff942c');rect(4,17,7,1,'#ffca41');rect(16,31,5,1,'#ff942c');
    fill([[3,24],[6,21],[12,22],[17,16],[3,11],[8,7],[23,10],[29,4],[34,3],[34,9],[27,16],
      [30,30],[25,34],[20,21],[15,26],[16,32],[13,35],[9,29]],'#17214f');
    fill([[7,11],[9,9],[24,12],[20,15]],'#a1ddff');
    fill([[9,10],[23,12],[20,13]],'#fff');
    fill([[22,19],[26,15],[28,29],[26,31]],'#379be4');
    fill([[23,20],[25,17],[27,29]],'#bcfaff');
    fill([[6,24],[13,24],[14,32]],'#ff5574');
    fill([[8,27],[29,6],[32,5],[32,8],[11,29]],'#53b7f2');
    fill([[8,27],[29,6],[32,5],[32,7],[11,28]],'#fffef7');
    line(26,9,27,10,'#0364b0',2);line(26,8,27,9,'#17214f');
    for(let i=0;i<3;i++)rect(22-i*3,14+i*3,1,2,'#145090');
    sparkle(18,5,2,'#fcb82a');
  });

  const fame = surface(37,37,({rect,ring,line,sparkle})=>{
    const edge='#421948';
    line(5,30,2,33,edge,2);
    polygon(rect,[[3,27],[17,11],[27,21],[9,34],[4,32]],edge);
    polygon(rect,[[5,28],[17,14],[24,21],[9,32],[6,31]],'#8143bd');
    line(7,28,17,17,'#e589f0',2);line(9,30,21,20,'#5c268b');
    line(8,26,11,29,edge,2);line(10,25,13,28,'#ffb647');
    ring(23,13,10,edge);ring(23,13,8,'#bf176f');ring(22,12,7,'#ff5ba7');
    for(let x=15;x<=30;x++)for(let y=5;y<=20;y++){
      if((x-23)**2+(y-13)**2<=55&&(x+y)%3===0)rect(x,y,1,1,'#ae1b76');
    }
    line(17,6,29,18,edge,2);line(17,6,29,18,'#ffbddb');
    line(15,18,18,21,edge,2);line(15,19,18,22,'#ffce4d');
    sparkle(20,12,2);sparkle(25,7,1);
    sparkle(9,9,3,'#ffad23');sparkle(29,26,2,'#ed579c');
  });

  const success = surface(37,37,({rect,box,ring,sparkle})=>{
    const edge='#69302d';
    polygon(rect,[[2,11],[12,17],[18,5],[24,17],[35,11],[31,31],[6,31]],edge);
    polygon(rect,[[5,15],[13,20],[18,9],[23,20],[32,15],[29,29],[8,29]],'#ff9922');
    polygon(rect,[[5,15],[13,20],[18,9],[23,20],[32,15],[28,25],[8,25]],'#ffda23');
    polygon(rect,[[6,16],[11,19],[10,24],[8,24]],'#fff38a');
    polygon(rect,[[14,20],[18,10],[18,14]],'#fffca3');
    box(5,25,27,7,edge);rect(7,27,23,3,'#ff9e24');rect(7,27,23,1,'#fff683');
    for(const [x,y] of [[5,11],[18,6],[31,11]]){
      ring(x,y,3,edge);ring(x,y,2,'#ffad16');ring(x,y-1,1,'#fffa94');rect(x-1,y-1,1,1,'white');
    }
    for(const x of [10,26]){ring(x,22,2,'#995022');ring(x,22,1,'#22e6d2');}
    for(let y=-5;y<=5;y++){
      const n=Math.floor((5-Math.abs(y))*.88);
      rect(18-n,20+y,n*2+1,1,edge);
      if(n>0)rect(19-n,20+y,n*2-1,1,y>0?'#cd1845':'#ff447a');
    }
    sparkle(17,19,1);sparkle(30,8,2);
  });

  const reunion = surface(37,37,({rect,box,line,map,sparkle})=>{
    box(1,7,35,24,'#612059',3);box(3,9,31,20,'#e88aae');
    rect(4,10,29,17,'#ffe0d0');
    for(const sign of [1,-1]){
      const x=sign===1?3:32;
      line(x,26,x+sign*13,16,'#b75289',2);
      line(x,28,x+sign*13,18,'#fff9da');
      line(x,10,x+sign*14,21,'#a73972',2);
      line(x,12,x+sign*13,22,'#f595b3');
    }
    polygon(rect,[[4,9],[33,9],[18,20]],'#fffbe1');
    map(['..ooo...ooo..','.opppooopppo.','opwwppoppprro','opwppppppprro','opppppppprrro',
      '.opppppprrro.','..opppprrro..','...opprrro...','....oprro....','.....oro.....','......o......'],
      {o:'#6c1c49',p:'#ff4782',r:'#d61953',w:'#fff'},12,14);
    sparkle(8,8,2);sparkle(26,29,2,'#ffcc64');
  });

  const rainbow = surface(37,37,({rect,ring,sparkle})=>{
    const bands=['#2c1959','#383160','#b34cf1','#b34cf1','#31a5ff','#31a5ff','#3adb84',
      '#3adb84','#ffdf2d','#ffdf2d','#ff9820','#ff5362','#ff5362','#471e56','#471e56'];
    for(let y=0;y<=17;y++)for(let x=-17;x<=17;x++){
      const c=bands[Math.round(Math.hypot(x,y))-3];
      if(c)rect(18+x,22-y,1,1,c);
    }
    for(const x of [8,28]){
      for(const [inset,c] of [[0,'#2a2259'],[2,'#9ab5ff']]){
        ring(x,23,6-inset,c);
        ring(x-3,26,5-inset,c);
        ring(x+3,26,5-inset,c);
        rect(x-4,24,9,8-inset,c);
      }
      ring(x,23,4,'#fffdeb');ring(x-3,25,3,'#fffdeb');ring(x+3,25,3,'#fffdeb');
      rect(x-4,26,9,2,'#d7f8ff');
    }
    sparkle(13,11,2);sparkle(27,13,1);sparkle(18,24,2,'#ffad24');
  });

  const triple = surface(37,37,({rect,line,sparkle})=>{
    const fill=(p,c)=>polygon(rect,p,c);
    fill([[4,3],[31,3],[33,5],[33,13],[28,18],[24,24],[22,34],[8,34],[10,25],[14,18],
      [18,14],[14,14],[13,17],[4,17]],'#551630');
    fill([[6,5],[30,5],[31,6],[31,12],[23,22],[20,32],[10,32],[12,25],[17,17],[22,12],
      [12,12],[11,15],[6,15]],'#bb1035');
    fill([[6,5],[30,5],[30,10],[21,21],[18,30],[11,30],[13,24],[17,18],[24,10],
      [11,10],[10,14],[6,14]],'#ff3345');
    rect(6,5,23,2,'#ff8862');rect(6,7,2,6,'#ff9967');
    line(13,27,16,21,'#ff945a',2);line(16,21,22,14,'#ff9967');
    rect(9,6,9,1,'#fff8a5');rect(13,29,4,1,'#ff7253');
    sparkle(9,8,3);sparkle(19,20,2);sparkle(28,26,3,'#ffbb1a');
  });

  const wild = surface(37,37,({rect,ring,sparkle})=>{
    const edge='#271849';
    polygon(rect,[[15,22],[22,22],[27,33],[10,33]],'#3180b1');
    polygon(rect,[[16,23],[21,23],[25,33],[12,33]],'#5bf2dc');
    polygon(rect,[[18,23],[20,23],[21,33],[16,33]],'#dcff9c');
    ring(18,22,11,edge,6);ring(18,23,9,'#6041a3',3);
    ring(18,19,17,edge,6);ring(18,19,15,'#9350de',4);ring(18,18,14,'#e19fff',3);
    ring(18,15,10,edge,11);ring(18,15,8,'#299eda',9);ring(17,14,7,'#55f8ea',8);
    ring(18,14,5,'#12748c',5);ring(18,14,4,'#b3ff71',4);
    rect(15,13,2,3,edge);rect(20,13,2,3,edge);
    rect(11,17,15,2,edge);rect(13,19,11,1,'#c298ff');
    for(const [x,y] of [[6,19],[12,21],[18,22],[24,21],[30,19]]){
      ring(x,y,2,'#58288f');ring(x,y,1,'#ffdf42');rect(x,y-1,1,1,'#fff');
    }
    sparkle(13,10,2);sparkle(30,7,2,'#ffae1d');sparkle(6,27,2,'#fa66b1');
  });

  const eye = surface(43,21,({rect,line,ring,sparkle})=>{
    for(let x=-18;x<=18;x++){
      const y=Math.floor(8.8*(1-(Math.abs(x)/19)**1.42));
      rect(21+x,11-y,1,y*2-1,'#ffedac');
      rect(21+x,9-y,1,1,'#ffc842');
    }
    line(5,7,13,3,'#ffcf55');rect(0,7,6,1,'#ffd342');rect(5,4,5,1,'#ffd342');
    rect(36,14,7,1,'#e78b30');rect(31,17,7,1,'#ffc842');
    ring(21,10,8,'#381935');ring(21,10,7,'#22bfac');ring(21,9,6,'#71ffe1');
    ring(21,10,4,'#160f2c');sparkle(24,7,1);
  });
  function stamp(canvas,sprite) {
    canvas.width=sprite.width;canvas.height=sprite.height;
    canvas.getContext('2d').drawImage(sprite,0,0);
  }
  return {ink,surface,stamp,eye,symbols:{money,love,health,happiness,jackpot,connection,
    exam,career,travel,fame,success,reunion,rainbow,triple,wild}};
})();
