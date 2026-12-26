import * as THREE from './vendor/three-160.js';

function mountRally(T,standalone){
  const el=id=>document.getElementById(id);
  const rules=RallyRules(),art=RallyArt(T);
  const copy=v=>({...v,cells:v.cells.slice()});
  const draft='om.rally.draft.1';
  let level=standalone||rules.initial(),mode='auto';
  if(!standalone)try{
    const saved=JSON.parse(localStorage.getItem(draft));
    if(rules.valid(saved))level=saved;
    const q=localStorage.getItem('om.rally.graphics');
    if(['auto','eco','high'].includes(q))mode=q;
  }catch{}
  const view=el('view');
  const scene=RallyScene(T,art,rules,view);
  if(!scene){
    el('status').textContent='3D requires WebGL. Try Chrome with hardware acceleration or open the 2D creator.';
    return;
  }
  const previous=[],next=[],inputs=new Set();
  let state=rules.reset(),brush=1,angle=.69,drag=null,playing=false,paused=false;
  let last=0,dirty=true,position=0;
  function resize(){scene.resize();dirty=true}
  const buttons=(key)=>[...document.querySelectorAll('[data-'+key+']')];
  function selected(key,value){
    buttons(key).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(value))));
  }
  function save(){
    if(standalone)return;
    try{
      localStorage.setItem(draft,JSON.stringify(level));localStorage.setItem('om.rally.graphics',mode);
      el('saveNote').textContent='✓ Saved on device';
    }catch{el('saveNote').textContent='Use Export to save'}
  }
  const marks=['','ring','barrier','pad'],names=['Empty','Ring','Barrier','Boost'];
  function preview(n){
    position=Number(n);el('seek').value=position;
    state=rules.reset();
    if(position){state.s=rules.gate(position-1)-12;angle=.07}else angle=.69;
    [...el('map').querySelectorAll('button')].forEach((b,i)=>{
      b.classList.toggle('selected',i%10===position-1);
    });
    dirty=true;
  }
  function sync(){
    scene.setup(level);dirty=true;
    if(standalone)return;
    el('name').value=level.name;el('target').value=level.target;el('speed').value=level.speed;
    el('speedVal').textContent=level.speed+' km/h';el('targetVal').textContent=level.target+' s';
    for(const key of ['route','light','paint'])selected(key,level[key]);
    selected('mode',mode);selected('brush',brush);
    el('undo').disabled=!previous.length;el('redo').disabled=!next.length;
    el('quality').textContent=scene.qualityName()+' · '+(position?'Gate '+position:'Start');
    [...el('map').querySelectorAll('button')].forEach((b,i)=>{
      const k=level.cells[i];
      b.innerHTML=k?'<i class="'+marks[k]+'"></i>':'';
      b.title=['Left','Centre','Right'][Math.floor(i/10)]+' · Gate '+(i%10+1)+' · '+names[k];
      b.setAttribute('aria-label',b.title);
    });
    save();
  }
  function change(value){
    if(JSON.stringify(value)!==JSON.stringify(level)){
      previous.push(copy(level));if(previous.length>60)previous.shift();next.length=0;level=value;
    }
    sync();
  }
  function history(from,to){
    if(!from.length)return;
    to.push(copy(level));level=from.pop();preview(0);sync();
  }
  function setupEditor(){
    const paints=['Tangerine','Scarlet','Jade','Cobalt','Pearl','Graphite'];
    art.colors.forEach((color,i)=>{
      const b=document.createElement('button');b.dataset.paint=i;
      b.title=paints[i];b.setAttribute('aria-label',paints[i]);b.style.setProperty('--paint',color);
      el('paints').append(b);
    });
    for(const key of ['paint','route','light'])buttons(key).forEach(b=>{
      b.onclick=()=>change({...level,[key]:Number(b.dataset[key])});
    });
    buttons('mode').forEach(b=>b.onclick=()=>{
      mode=b.dataset.mode;scene.quality(mode);sync();
    });
    buttons('brush').forEach(b=>b.onclick=()=>{
      brush=Number(b.dataset.brush);selected('brush',brush);
      el('tip').textContent=['Tap a lane cell to clear it.','Each ring removes 2 seconds from your time.',
        'A barrier slows the car and adds 3 seconds.','A speed pad gives a two-second burst.'][brush];
    });
    for(let i=0;i<30;i++){
      if(i%10===0){
        const label=document.createElement('span');label.textContent=['L','C','R'][i/10];el('map').append(label);
      }
      const cell=document.createElement('button');el('map').append(cell);
      cell.onclick=()=>{
        const v=copy(level);v.cells[i]=brush;
        if(brush===2&&[0,10,20].every(offset=>v.cells[offset+i%10]===2)){
          el('tip').textContent='Leave at least one lane open at this checkpoint.';return;
        }
        preview(i%10+1);change(v);
        el('tip').textContent='Gate '+position+' · '+rules.gate(position-1)+' m. Tap the camera to return to the start.';
      };
    }
    el('undo').onclick=()=>history(previous,next);el('redo').onclick=()=>history(next,previous);
    el('reset').onclick=()=>{preview(0);change(rules.initial());el('tip').textContent='Default race restored. Undo brings back your edits.'};
    el('seek').oninput=e=>{preview(e.target.value);sync()};
    el('camera').onclick=()=>{preview(0);sync()};
    el('name').onchange=e=>change({...level,name:e.target.value.trim()||'My race'});
    for(const key of ['speed','target']){
      el(key).oninput=e=>el(key+'Val').textContent=e.target.value+(key==='speed'?' km/h':' s');
      el(key).onchange=e=>change({...level,[key]:Number(e.target.value)});
    }
    view.onpointerdown=e=>{
      if(playing||drag)return;
      view.setPointerCapture(e.pointerId);drag={x:e.clientX,angle,id:e.pointerId};
    };
    view.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      angle=drag.angle-(e.clientX-drag.x)*5.5/view.clientWidth;dirty=true;
    };
    view.onpointerup=view.onlostpointercapture=view.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};
    el('play').onclick=start;
    el('files').onclick=()=>el('transfer').showModal();
    el('close').onclick=()=>el('transfer').close();
    el('json').onclick=()=>download(JSON.stringify(level,null,2),'json');
    el('open').onclick=()=>el('upload').click();
    el('upload').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';
      if(!file)return;
      try{
        if(file.size>16384)throw Error();
        const raw=JSON.parse(await file.text());
        if(!rules.valid(raw))throw Error();
        const v=rules.initial();for(const k in v)v[k]=raw[k];
        preview(0);change(v);el('transfer').close();
      }catch{el('message').textContent='Choose a valid 3D Game Creator JSON project.'}
    };
    el('html').onclick=async()=>{
      el('html').disabled=true;
      try{
        const [engine,license,css]=await Promise.all(['vendor/three-160.js','vendor/THREE-LICENSE.txt','rally.css'].map(async path=>{
          const res=await fetch('./'+path);if(!res.ok)throw Error();return res.text();
        }));
        if(!engine.includes('three.js authors')||!license.includes('MIT License'))throw Error();
        const data=JSON.stringify(level).replace(/</g,'\\u003c');
        const stage=el('stage').cloneNode(true);
        stage.querySelectorAll('.editor').forEach(x=>x.remove());
        stage.querySelector('#status').hidden=false;
        const code=[RallyRules,RallyArt,RallyScene,mountRally].map(fn=>fn.toString()).join("\n").replaceAll("</"+"script","<\\/script");
        const bundle=JSON.stringify(engine).replace(/</g,'\\u003c');
        const result=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>OpenMontage Rally</title>
          <style>${css}</style><body>${stage.outerHTML}<script type="module">/*! ${license} */
          ${code}
          const url=URL.createObjectURL(new Blob([${bundle}],{type:'text/javascript'}));
          const THREE=await import(url); URL.revokeObjectURL(url);
          mountRally(THREE,${data});</script></body></html>`;
        download(result,'html');el('message').textContent='Game ready. Open the HTML file in a WebGL browser.';
      }catch{el('message').textContent='Could not package the game. Reconnect or save an editable project.'}
      finally{el('html').disabled=false}
    };
    el('play').disabled=false;
  }
  function download(text,ext){
    const a=document.createElement('a');
    a.download=(level.name.replace(/[^\p{L}\p{N}_-]+/gu,'-')||'Rally')+'.'+ext;
    const url=URL.createObjectURL(new Blob([text],{type:ext==='html'?'text/html;charset=utf-8':'application/json'}));
    a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function clear(){
    inputs.clear();buttons('action').forEach(b=>b.classList.remove('held'));
  }
  function start(){
    clear();state=rules.reset();playing=true;paused=false;last=0;
    document.body.classList.add('racing');
    el('hud').hidden=false;el('overlay').hidden=true;el('edit').hidden=!!standalone;
    el('pause').disabled=false;resize();dashboard();
  }
  function exit(){
    clear();playing=false;paused=false;document.body.classList.remove('racing');
    el('hud').hidden=true;el('overlay').hidden=true;preview(0);sync();resize();
  }
  function menu(done){
    clear();paused=true;
    el('overlay').hidden=false;el('continue').hidden=done;el('pause').disabled=true;
    const score=Math.max(0,state.elapsed+state.bonus);
    el('headline').textContent=done?(score<=level.target?'Target beaten!':'Finish line'):(level.name||'Race paused');
    el('outcome').textContent=done?'Final '+score.toFixed(2)+' s · Target '+level.target+' s\n'+state.rings+' rings · Net adjustment '+state.bonus+' s':
      'Reach the finish in '+level.target+' s. Rings save 2 s. Barriers add 3 s. Tap arrows to change lanes. Hold Brake to slow down.';
  }
  function resume(){
    last=0;paused=false;el('overlay').hidden=true;el('pause').disabled=false;
  }
  function action(a,on){
    if(!playing||paused)return;
    if(on&&!inputs.has(a)){
      if(a==='left'||a==='right')state.lane=Math.max(-1,Math.min(1,state.lane+(a==='left'?-1:1)));
      if(a==='nitro'&&!state.cool){state.cool=6;state.boost=2;state.effect='Boost';state.until=state.elapsed+1}
    }
    if(on)inputs.add(a);else inputs.delete(a);
    document.querySelector('[data-action="'+a+'"]').classList.toggle('held',on);
  }
  buttons('action').forEach(b=>{
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);action(b.dataset.action,true)};
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>action(b.dataset.action,false);
    b.onclick=e=>{if(e.detail===0){action(b.dataset.action,true);action(b.dataset.action,false)}};
    b.oncontextmenu=e=>e.preventDefault();
  });
  const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'nitro',ArrowUp:'nitro'};
  function key(e){
    if(!playing)return;
    if(e.code==='Escape'&&e.type==='keydown'&&!e.repeat&&!state.done){paused?resume():menu(false);return}
    if(keys[e.code]&&!paused){e.preventDefault();if(!e.repeat)action(keys[e.code],e.type==='keydown')}
  }
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  window.addEventListener('blur',()=>{if(playing&&!paused)menu(false)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!paused)menu(false)});
  el('restart').onclick=start;el('continue').onclick=resume;el('edit').onclick=exit;el('pause').onclick=()=>menu(false);
  const nitro=document.querySelector('[data-action="nitro"]');
  function dashboard(){
    el('km').textContent=Math.round(state.speed*3.6);
    el('timer').textContent=Math.max(0,state.elapsed+state.bonus).toFixed(2);
    el('gems').textContent=state.rings+(state.rings===1?' ring':' rings');
    el('meter').style.width=100*state.s/rules.length+'%';
    el('toast').textContent=state.until>state.elapsed?state.effect:state.elapsed<3.9?'Beat '+level.target+' s · Tap arrows to steer':'';
    nitro.textContent=state.cool?Math.ceil(state.cool)+' s':'Boost';
  }
  function frame(time){
    let dt=last?Math.min((time-last)/1000,.15):0;last=time;
    if(!document.hidden&&(dirty||(playing&&!paused))){
      if(playing&&!paused){
        for(let t=dt;t>0;t-=1/90)rules.step(state,level,Math.min(t,1/90),inputs.has('brake'));
        dashboard();if(state.done)menu(true);
      }
      scene.draw(state,playing,angle,dt,time);dirty=false;
      el('status').hidden=true;
    }
    requestAnimationFrame(frame);
  }
  if(!standalone)setupEditor();
  scene.quality(mode);sync();window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(el('stage'));
  if(standalone){
    document.title=level.name;start();menu(false);el('continue').textContent='Race';
  }
  requestAnimationFrame(frame);
}
mountRally(THREE,null);
