'use strict';
const by=id=>document.getElementById(id);
const icons={
  play:'M7 4l12 8-12 8Z',back:'M20 12H4m7-7-7 7 7 7',
  grid:'M3 3h18v18H3zM3 12h18M12 3v18',edit:'M4 16L16 4l4 4L8 20H4zM13 7l4 4',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',open:'M3 19V5h7l2 3h9v11z',
  undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',redo:'M15 5l6 6-6 6m5-6H10q-7 0-7 8',
  close:'M5 5l14 14M19 5 5 19'
};
document.querySelectorAll('[data-icon]').forEach(node=>{
  node.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="'+
    (node.dataset.icon==='play'?'currentColor':'none')+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[node.dataset.icon]+'"/></svg>');
});
const art=buildWorld(), key='openmontage.platform.v1';
const tools={block:'Block',gem:'Gem',spike:'Spike',cat:'Player',flag:'Flag',erase:'Erase'};
const worlds=['Dusk','Sunset','Dawn'];
const iconsByTheme=worlds.map((_,i)=>Object.fromEntries(['sky',...Object.keys(tools)].map(k=>[k,art.draw(i,k)])));
function starter(title,theme,rows) {
  const cells=Array(126).fill('');
  const symbols={'#':'block','*':'gem','^':'spike','@':'cat','!':'flag'};
  rows.forEach((line,row)=>[...line].forEach((ch,x)=>{cells[(9-rows.length+row)*14+x]=symbols[ch]||''}));
  return {version:1,title,theme,speed:220,jump:2.5,collect:true,cells};
}
const starters=[
  starter('Moonrise Run',0,[
    '......*.......',
    '.....###......',
    '.@.*.....^.*!.',
    '##############']),
  starter('Ember Steps',1,[
    '...........*!.',
    '..........####',
    '......*.......',
    '.....###......',
    '.@.*.^..^^....',
    '##############']),
  starter('Sky Islands',2,[
    '.......*......',
    '......###.....',
    '....*......*.!',
    '...##.....####',
    '.@............',
    '###...........'])
];
function valid(v){
  return v && v.version===1 && typeof v.title==='string' && v.title.length<=40 &&
    Number.isInteger(v.theme)&&v.theme>=0&&v.theme<=2 && typeof v.collect==='boolean' &&
    Number.isInteger(v.speed)&&v.speed>=120&&v.speed<=320&&v.speed%10===0 &&
    Number.isInteger(v.jump*2)&&v.jump>=2&&v.jump<=4&&typeof v.jump==='number' &&
    Array.isArray(v.cells)&&v.cells.length===126 &&
    v.cells.every(k=>k===''||['cat','flag','block','gem','spike'].includes(k)) &&
    ['cat','flag'].every(type=>v.cells.filter(k=>k===type).length===1);
}
const copy=v=>JSON.parse(JSON.stringify(v));
let level=copy(starters[0]),tool='block',grid=true,playing=false;
let past=[],future=[],stroke=null;
try{
  const v=JSON.parse(localStorage.getItem(key));
  if(valid(v))level=v;
}catch{}
function save(){
  try{localStorage.setItem(key,JSON.stringify(level));by('saved').textContent='✓ Saved locally'}
  catch{by('saved').textContent='Storage unavailable · Export JSON'}
}
const board=art.make(672,432);
board.tabIndex=0;
board.setAttribute('aria-label','Level map. Use arrow keys and Enter to place a tile.');
by('board').append(board);
function render(canvas,project,lines=false){
  const g=canvas.getContext('2d'),sprites=iconsByTheme[project.theme],s=canvas.width/14;
  g.imageSmoothingEnabled=false;
  g.drawImage(sprites.sky,0,0,canvas.width,canvas.height);
  project.cells.forEach((kind,i)=>{
    if(kind)g.drawImage(sprites[kind],(i%14)*s,Math.floor(i/14)*s,s,s);
  });
  if(lines){
    g.fillStyle='rgba(235,243,255,.22)';
    for(let i=1;i<14;i++)g.fillRect(i*s,0,1,canvas.height);
    for(let i=1;i<9;i++)g.fillRect(0,i*s,canvas.width,1);
  }
}
const redraw=()=>render(board,level,grid);
function option(root,label,canvas,action){
  const b=document.createElement('button');
  b.append(canvas,document.createTextNode(label));b.onclick=action;by(root).append(b);
  return b;
}
const brushes=Object.entries(tools).map(([name,label])=>
  option('tools',label,art.draw(0,name),()=>{
    tool=name;
    by('hint').textContent={
      cat:'Tap an empty tile to move the player. Place a block below it.',
      flag:'Tap a tile to move the finish flag.',
      erase:'Drag to erase. Move the player or flag with its own tool.',
      block:'Tap or drag to build platforms. Use Erase to open gaps.',
      gem:'Place gems on the route. Set the finish rule in Game settings.',
      spike:'Put spikes on the ground for the player to jump over.'
    }[tool];refresh();
  }));
const themes=worlds.map((name,i)=>option('worlds',name,art.draw(i,'sky'),()=>change(v=>v.theme=i)));
starters.forEach((v,i)=>{
  const thumb=art.make(168,108);render(thumb,v);
  option('templates',['Meadow','Steps','Islands'][i],thumb,()=>replace(copy(v)));
});
function refresh(){
  by('title').value=level.title;
  by('title').style.width=Math.max(5,(level.title.length||13)+1)+'ch';
  by('speed').value=level.speed;by('speedOut').textContent=level.speed+' px/s';
  by('jump').value=level.jump;by('jumpOut').textContent=level.jump+' tiles';
  by('collect').checked=level.collect;
  by('undo').disabled=!past.length;by('redo').disabled=!future.length;
  brushes.forEach((b,i)=>{
    const name=Object.keys(tools)[i];
    b.setAttribute('aria-pressed',String(tool===name));
    b.firstChild.replaceWith(art.draw(level.theme,name));
  });
  themes.forEach((b,i)=>b.setAttribute('aria-pressed',String(level.theme===i)));
  redraw();
}
function remember(old){
  if(JSON.stringify(level)!==JSON.stringify(old)){
    past.push(old);if(past.length>60)past.shift();future=[];save();
  }
  refresh();
}
function replace(v){const old=level;level=v;remember(old)}
function change(fn){const next=copy(level);fn(next);replace(next)}
function historyMove(from,to){
  if(!from.length||stroke)return;
  to.push(level);level=from.pop();save();refresh();
}
by('undo').onclick=()=>historyMove(past,future);
by('redo').onclick=()=>historyMove(future,past);
by('grid').onclick=()=>{grid=!grid;by('grid').setAttribute('aria-pressed',String(grid));redraw()};
for(const field of ['speed','jump','title']){
  const input=by(field);
  let start=null;
  input.oninput=()=>{
    if(start===null)start=level[field];
    level[field]=field==='title'?input.value:Number(input.value);
    if(field!=='title')by(field+'Out').textContent=input.value+(field==='speed'?' px/s':' tiles');
    save();
  };
  input.onchange=input.onblur=()=>{
    if(start!==null){remember({...copy(level),[field]:start});start=null}
  };
}
by('collect').onchange=e=>change(v=>v.collect=e.target.checked);
function paint(i){
  const cells=level.cells;
  if(cells[i]==='cat'||cells[i]==='flag')return;
  if(tool==='cat'||tool==='flag')cells[cells.indexOf(tool)]='';
  cells[i]=tool==='erase'?'':tool;
}
function locate(e){
  const r=board.getBoundingClientRect();
  const x=Math.floor(14*(e.clientX-r.left)/r.width),y=Math.floor(9*(e.clientY-r.top)/r.height);
  return x>=0&&x<14&&y>=0&&y<9?y*14+x:-1;
}
board.onpointerdown=e=>{
  if(stroke||e.button!==0)return;
  e.preventDefault();
  const i=locate(e);if(i<0)return;
  board.setPointerCapture(e.pointerId);
  stroke={id:e.pointerId,old:copy(level),last:i};paint(i);redraw();
};
board.onpointermove=e=>{
  if(!stroke||e.pointerId!==stroke.id)return;
  const i=locate(e);if(i<0||i===stroke.last)return;
  if(tool==="flag"||tool==="cat")return;
  const x=stroke.last%14,y=Math.floor(stroke.last/14),dx=i%14-x,dy=Math.floor(i/14)-y;
  const steps=Math.max(Math.abs(dx),Math.abs(dy));
  for(let s=1;s<=steps;s++)paint(Math.round(x+dx*s/steps)+14*Math.round(y+dy*s/steps));
  stroke.last=i;redraw();
};
board.onlostpointercapture=board.onpointercancel=board.onpointerup=e=>{
  if(stroke&&stroke.id===e.pointerId){
    const old=stroke.old;stroke=null;remember(old);
  }
};
board.oncontextmenu=e=>e.preventDefault();
let cursor=0;
function highlight(){
  redraw();const g=board.getContext('2d');
  g.strokeStyle='#fff6aa';g.lineWidth=3;
  g.strokeRect(cursor%14*48+2,Math.floor(cursor/14)*48+2,44,44);
}
board.onfocus=highlight;board.onblur=redraw;
board.onkeydown=e=>{
  const moves={ArrowRight:1,ArrowLeft:-1,ArrowUp:-14,ArrowDown:14};
  if(e.key==='Enter'||e.key===' '){
    const old=copy(level);paint(cursor);remember(old);
  }else if(e.key in moves)cursor=Math.max(0,Math.min(125,cursor+moves[e.key]));
  else return;
  e.preventDefault();highlight();
};
document.addEventListener('keydown',e=>{
  if(playing||by('transfer').open||e.target.tagName==='INPUT')return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();by(e.shiftKey?'redo':'undo').click();
  }
});
const transfer=by('transfer'),message=by('message');
by('files').onclick=()=>transfer.showModal();
by('close').onclick=()=>transfer.close();
by('open').onclick=()=>by('upload').click();
by('upload').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>32768)throw Error();
    const v=JSON.parse(await file.text());
    if(!valid(v))throw Error();
    replace({version:1,title:v.title,theme:v.theme,jump:v.jump,speed:v.speed,collect:v.collect,cells:v.cells});
    transfer.close();by('hint').textContent='Project opened. Undo restores the previous map.';
  }catch{message.textContent='Invalid project. Choose a Game Creator JSON file.'}
};
function download(data,type,ext){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const a=document.createElement('a');
  a.href=url;a.download=(level.title.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,48)||'game')+'.'+ext;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
by('json').onclick=()=>download(JSON.stringify(level,null,2),'application/json','json');
by('html').onclick=async()=>{
  by('html').disabled=true;
  try{
    const [engine,license]=await Promise.all(['phaser-arcade-3.90.0.min.js','PHASER-LICENSE.txt'].map(async file=>{
      const res=await fetch('./vendor/'+file);
      if(!res.ok)throw Error();
      return res.text();
    }));
    if(!engine.startsWith('!function')||!license.includes('MIT License'))throw Error();
    const data=JSON.stringify(level).replace(/</g,'\\u003c');
    const html=`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Platform game</title>
    <body style="margin:0;background:#101420"><script>/*! Phaser 3.90.0\n${license} */\n${engine}</script>
    <script>${buildWorld.toString()}\n${playPlatform.toString()}\nconst level=${data}; document.title=level.title; playPlatform(level);</script></body></html>`;
    download(html,'text/html;charset=utf-8','html');message.textContent='Game file prepared. Open it in your browser to play.';
  }catch{message.textContent='The engine file is unavailable. Check your connection or save the editable project.'}
  finally{by('html').disabled=false}
};
refresh();save();
if(window.Phaser){
  by('loading').hidden=true;
  by('play').disabled=by('html').disabled=false;
  by('play').onclick=()=>{
    if(playing)return;
    playing=true;
    playPlatform(copy(level),()=>{playing=false;by('play').focus({preventScroll:true})});
  };
}else{
  by('loading').remove();
  by('hint').textContent='Game engine unavailable. You can still edit or save JSON. Reload to play.';
}
