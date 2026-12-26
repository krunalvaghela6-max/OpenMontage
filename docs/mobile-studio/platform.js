// A self-contained player. The HTML exporter includes this function unchanged.
function playPlatform(level, closeEditor) {
  const portal = document.createElement('dialog');
  portal.id='player';
  portal.innerHTML=`<style>
    #player{border:0;margin:0;padding:0;width:100%;max-width:none;height:100%;max-height:none;background:#101420;color:white;font:600 16px system-ui;overscroll-behavior:none;touch-action:none;user-select:none}
    #player[open]{display:grid;place-items:center}
    #player *{box-sizing:border-box}
    #player .wrap{width:min(96vw,860px,calc((100dvh - 166px)*14/9));min-width:248px}
    #player .bar,#player .keys{display:flex;align-items:center;gap:8px}
    #player .bar{margin:0 0 10px}#player .keys{margin:14px 0 0}
    #player .name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
    #player .score{white-space:nowrap;color:#ffcf69}
    #player button{display:grid;place-items:center;color:white;background:#29334e;border:1px solid #495474;font:600 15px system-ui;border-radius:12px;padding:0 12px;height:44px;cursor:pointer;touch-action:none;user-select:none;-webkit-touch-callout:none}
    #player .keys button{height:62px;width:24%;font-size:24px}
    #player button.action{background:#78ead4;color:#122334;margin-left:auto;width:37%;font-size:17px}
    #player button:active,#player button.held{background:#555592;color:white}
    #player .window{position:relative}
    #player .viewport{width:100%;aspect-ratio:14/9;overflow:hidden;border-radius:12px}
    #player canvas{display:block!important;width:100%!important;height:100%!important;image-rendering:pixelated}
    #player .result{position:absolute;inset:0;background:#101420b5;display:grid;place-content:center;justify-items:center;gap:12px;text-align:center;border-radius:12px}
    #player .result[hidden]{display:none}#player strong{font-size:clamp(23px,4vw,38px)}
    #player .note{text-align:center;color:#ccd5f3;font-size:13px;margin-top:9px;line-height:18px}
    @media(orientation:landscape) and (max-height:560px){
      #player .wrap{width:min(72vw,calc((100dvh - 85px)*14/9))}
      #player .keys{position:absolute;bottom:12vh;left:2vw;width:96vw;pointer-events:none}
      #player .keys button{width:11vw;height:15vh;min-height:44px;pointer-events:auto}
      #player .keys button:nth-child(2){position:absolute;bottom:calc(15vh + 10px)}
      #player .keys .action{width:11vw;padding:0;font-size:15px}
    }
    </style>
    <div class="wrap">
      <div class="bar"><span class="name"></span><span class="score"></span>
      <button class="retry" aria-label="Restart" title="Restart">↻</button><button class="exit">Edit</button></div>
      <div class="window"><div class="viewport"></div>
        <div class="result" hidden><strong></strong><button>Play again</button></div>
      </div>
      <div class="keys"><button aria-label="Left">◀</button><button aria-label="Right">▶</button><button class="action">Jump</button></div>
      <div class="note" role="status"></div>
    </div>`;
  document.body.append(portal);
  const el=s=>portal.querySelector(s), result=el('.result'), note=el('.note');
  el('.name').textContent=level.title||'Untitled game';
  if(!closeEditor) el('.exit').remove();
  const prev=document.body.style.overflow;
  document.body.style.overflow='hidden';
  portal.showModal();
  const {draw}=buildWorld();
  const total=level.cells.filter(x=>x==='gem').length;
  const goal=level.collect&&total?'Collect every gem and reach the flag.':'Reach the flag. Watch out for spikes!';
  const held=[new Set(),new Set(),new Set()];
  let scene,done=false,queued=0,closed=false;
  const buttons=[...portal.querySelectorAll('.keys button')];
  const keymap={ArrowLeft:0,KeyA:0,ArrowRight:1,KeyD:1,ArrowUp:2,KeyW:2,Space:2};
  function control(i,key,active){
    if(active && !done){
      if(i===2&&!held[i].size)queued=performance.now()+150;
      held[i].add(key);
    }else held[i].delete(key);
    buttons[i].classList.toggle('held',held[i].size>0);
  }
  function clear(){
    queued=0;
    held.forEach((set,i)=>{set.clear();buttons[i].classList.remove('held')});
  }
  buttons.forEach((b,i)=>{
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);control(i,e.pointerId,true);
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>control(i,e.pointerId,false);
    b.oncontextmenu=e=>e.preventDefault();
  });
  function key(e){
    if(e.code==='KeyR'&&e.type==='keydown'&&!e.repeat)restart();
    if(done || !(e.code in keymap))return;
    e.preventDefault();
    if(!e.repeat)control(keymap[e.code],e.code,e.type==='keydown');
  }
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',clear);
  const score=n=>{el('.score').textContent='◆ '+n+' / '+total};
  function finish(won){
    if(done)return;
    done=true;clear();scene.physics.pause();
    result.hidden=false;
    el('strong').textContent=won?'Level complete!':'Try again';
    note.textContent=won?'You reached the flag!':'Jump over spikes and gaps.';
    el('.result button').textContent=won?'Play again':'Retry';
    el('.result button').focus({preventScroll:true});
  }
  function restart(){
    if(!scene)return;
    clear();done=true;result.hidden=true;scene.scene.restart();scene=null;
  }
  el('.retry').onclick=el('.result button').onclick=restart;
  class Run extends Phaser.Scene {
    create(){
      scene=this;done=false;clear();score(0);note.textContent=goal;this.gems=0;this.grace=0;
      for(const k of ['sky','cat','block','flag','gem','spike']){
        if(!this.textures.exists(k))this.textures.addCanvas(k,draw(level.theme,k));
      }
      this.add.image(0,0,'sky').setOrigin(0).setScale(2);
      const terrain=this.physics.add.staticGroup();
      const objects=this.physics.add.staticGroup();
      level.cells.forEach((kind,i)=>{
        if(!kind)return;
        const x=i%14*48+24,y=Math.floor(i/14)*48+24;
        if(kind==='cat'){
          this.cat=this.physics.add.sprite(x,y,kind).setScale(2).setDepth(5);
          this.cat.body.setSize(15,21).setOffset(5,3);
        }else{
          const entity=(kind==='block'?terrain:objects).create(x,y,kind).setScale(2).refreshBody();
          if(kind==='spike')entity.body.setSize(40,23).setOffset(4,25);
          if(kind==='gem'){
            entity.body.setSize(31,34).setOffset(8,7);
            this.tweens.add({targets:entity,y:y-4,duration:800,yoyo:true,repeat:-1});
          }
        }
      });
      this.physics.add.collider(this.cat,terrain);
      this.physics.add.overlap(this.cat,objects,(cat,item)=>{
        if(done)return;
        if(item.texture.key==='spike')finish(false);
        if(item.texture.key==='gem'){
          item.disableBody(true,true);score(++this.gems);
          note.textContent=this.gems===total?'All gems collected! Reach the flag.':goal;
          for(let i=0;i<8;i++){
            const spark=this.add.rectangle(item.x,item.y,5,5,0xffed8e);
            this.tweens.add({targets:spark,x:item.x+Math.cos(i*.785)*32,y:item.y+Math.sin(i*.785)*32,
              alpha:0,duration:350,onComplete:()=>spark.destroy()});
          }
        }
        if(item.texture.key==='flag'){
          if(level.collect && this.gems<total)note.textContent='Find '+(total-this.gems)+' more to unlock the flag.';
          else finish(true);
        }
      });
    }
    update(){
      if(done)return;
      const cat=this.cat,now=performance.now();
      if(cat.y>462){finish(false);return}
      cat.x=Phaser.Math.Clamp(cat.x,16,656);
      const dir=Number(held[1].size>0)-Number(held[0].size>0);
      cat.setVelocityX(level.speed*dir);
      if(dir)cat.flipX=dir<0;
      if(cat.body.blocked.down && cat.body.velocity.y>=0)this.grace=now+95;
      if(queued>now&&this.grace>now){
        cat.setVelocityY(-Math.sqrt(2*1150*(level.jump*48+7)));
        this.grace=queued=0;
      }
    }
  }
  const game=new Phaser.Game({type:Phaser.CANVAS,width:672,height:432,parent:el('.viewport'),
    pixelArt:true,banner:false,audio:{noAudio:true},input:{keyboard:false,touch:false,mouse:false},
    physics:{default:'arcade',arcade:{gravity:{x:0,y:1150},debug:false}},scene:Run});
  function exit(){
    if(closed||!closeEditor)return;
    closed=true;clear();game.destroy(true);
    window.removeEventListener('keydown',key);
    window.removeEventListener('keyup',key);
    window.removeEventListener('blur',clear);
    portal.close();portal.remove();document.body.style.overflow=prev;
    closeEditor();
  }
  if(closeEditor)el('.exit').onclick=exit;
  portal.oncancel=e=>{e.preventDefault();exit()};
}
