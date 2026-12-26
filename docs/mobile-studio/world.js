// All art is drawn at half resolution and scaled with nearest-neighbour sampling.
function buildWorld() {
  const palettes = [
    ['#161738','#424588','#fb99a0','#fff3c1','#5f5796','#373776','#242452','#151938','#75e0c3','#329788','#373057','#53476e'],
    ['#552c60','#cc5267','#ffc274','#fff0a3','#c46263','#8e435f','#552c54','#301e41','#ffcc70','#d37543','#47283d','#6a384b'],
    ['#123867','#368dc1','#d5f6df','#fffbd5','#66b6c1','#4183a9','#265177','#132f55','#c2f397','#53b388','#254865','#316283']
  ];
  function make(w,h) {
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    return c;
  }
  function draw(theme,kind) {
    const bg=kind==='sky', c=make(bg?336:24,bg?216:24), g=c.getContext('2d');
    const p=palettes[theme];
    let seed=47+theme*11;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    const box=(x,y,w,h,color)=>{
      g.fillStyle=color; g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    };
    function disk(x,y,r,color) {
      for(let i=-r;i<=r;i++){
        const w=Math.floor(Math.sqrt(r*r-i*i));
        box(x-w,y+i,2*w+1,1,color);
      }
    }
    function pine(x,y,h,color){
      box(x-1,y-h,2,h,color);
      for(let j=0;j<4;j++){
        for(let i=0;i<h*.41;i++){
          const w=Math.floor(i*.44);
          box(x-w,y-h+j*h*.18+i,w*2+1,1,color);
        }
      }
    }
    if(bg) {
      const grad=g.createLinearGradient(0,0,0,151);
      [0,1,2].forEach(i=>grad.addColorStop(i/2,p[i]));
      box(0,0,336,216,grad);
      for(let i=0;i<139;i++){
        const x=rnd()*336,y=rnd()*98;
        box(x,y,1,1,i%3?p[3]+'a0':'#fff');
        if(i%13===0){box(x-1,y,3,1,p[3]);box(x,y-2,1,5,p[3]);}
      }
      for(const r of [46,36,30,26])disk(216,54,r,p[3]+'12');
      disk(216,54,23,p[3]);
      disk(216,54,21,'#fffeeb66');
      for(let i=0;i<7;i++)disk(216+rnd()*26-13,54+rnd()*28-14,1+i%4,'#f6bb8d38');
      for(let i=0;i<18;i++){
        const x=rnd()*336,y=40+rnd()*65;
        for(let j=0;j<5;j++)box(x+rnd()*18,y+j*2,rnd()*43,2,'#ffdeca35');
      }
      for(let j=0;j<3;j++){
        const trace=[];
        for(let x=0;x<336;x++){
          let y=104+j*18+Math.sin(x*.045+j*4)*11+Math.sin(x*.114)*3+
            (0.5-Math.abs(x/54%2-1))*18+Math.min(x,336-x)*.105+rnd()*2;
          y-=Math.max(0,65-Math.min(x,336-x))*.55;
          trace.push(y);
          box(x,y,1,216,p[j+4]);
          if(j===0 && x%54<26)box(x,y,1,2+rnd()*5,'#f9c7cb65');
        }
        if(j>0)for(let i=0;i<105;i++){
          const x=Math.floor(rnd()*336);
          pine(x,trace[x]+3,6+rnd()*(j===1?10:17),p[j+4]);
        }
      }
      const lake=g.createLinearGradient(0,152,0,216);
      lake.addColorStop(0,p[4]); lake.addColorStop(1,p[6]);
      box(0,152,336,64,lake);
      for(let i=0;i<190;i++){
        const y=rnd()*63,x=i%3?215+(rnd()-.5)*(y+25):rnd()*336;
        box(x,152+y,rnd()*13,1,i%3?p[3]+'60':p[1]+'90');
      }
      for(let i=0;i<116;i++){
        const x=i%2?rnd()*108:335-rnd()*88;
        const d=Math.max(0,100-Math.min(x,336-x));
        pine(x,218,16+d*(.45+rnd()),p[7]);
      }
      for(let i=0;i<36;i++)box(rnd()*336,140+rnd()*66,1,1,p[8]);
    } else if(kind==='block') {
      box(0,0,24,24,p[7]);box(0,2,24,20,p[10]);
      for(let i=0;i<23;i++)box(rnd()*21,6+rnd()*14,2+rnd()*2,1+rnd()*2,i%3?p[11]:p[7]);
      box(0,0,24,6,p[9]); box(0,0,24,3,p[8]);
      for(let i=0;i<8;i++){
        box(i*3,3,2,2+rnd()*5,p[9]);box(i*3,1,2,rnd()*4,p[8]);
      }
      box(2,0,6,1,'#faffce');box(15,0,3,1,'#faffce');
    } else if(kind==='cat') {
      const ink='#221937',fur='#fff7de';
      box(4,5,16,12,ink);box(6,15,12,9,ink);
      for(const x of [4,15]){
        box(x,1,5,6,ink);box(x+1,2,3,5,fur);box(x+2,4,1,3,'#f6969b');
      }
      box(5,6,14,10,fur);box(7,5,2,2,fur);box(15,5,2,2,fur);
      box(8,9,2,4,ink);box(16,9,2,4,ink);box(12,13,2,1,ink);
      box(6,13,3,1,'#ff9a9e');box(17,13,2,1,'#ff9a9e');
      box(7,17,10,6,fur);box(10,21,4,3,ink);
      box(5,16,14,3,'#f44365');box(6,16,11,1,'#ffb45e');box(1,17,6,3,'#e63359');box(0,15,3,3,'#ff7d62');
    } else if(kind==='gem'){
      disk(12,12,11,'#ffd35c23');disk(12,12,9,'#ffd35c36');
      for(let i=-8;i<=8;i++){
        const w=Math.floor((8-Math.abs(i))*.75);
        box(12-w,12+i,2*w+1,1,'#81374d');box(12-w,11+i,2*w+1,1,'#fff4a5');
        if(w>1){box(13-w,11+i,w,1,'#ffce3d');box(13,11+i,w-1,1,'#ff8637');}
      }
      box(10,9,2,4,'#fff');box(16,4,5,1,'#fff');box(18,2,1,5,'#fff');
    } else if(kind==='spike'){
      for(let x of [6,17])for(let i=0;i<15;i++){
        const w=Math.floor(i*.36);
        box(x-w,8+i,w*2+1,1,'#ff5574');box(x-w,8+i,Math.max(1,w),1,'#ffc4c8');
      }
      box(0,22,24,2,'#922455');
    } else if(kind==='flag'){
      box(4,2,3,22,p[7]);box(5,2,1,22,'#fff');disk(5,2,2,'#fff4a5');
      box(7,4,15,10,'#ff5068');box(7,4,13,2,'#ffb576');
      box(10,7,4,4,'#fff4cc');box(14,8,2,2,'#fff4cc');box(2,22,8,2,'#fff');
    } else {
      g.translate(12,12);g.rotate(-.78);
      box(-9,-5,19,11,'#131529');box(-8,-4,9,9,'#ff97ae');box(1,-4,8,9,'#ccdbff');
    }
    return c;
  }
  return {draw,make};
}
