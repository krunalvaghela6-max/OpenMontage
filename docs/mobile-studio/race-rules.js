// Track positions are in metres from the start. Each row represents one lane.
function RallyRules(){
  const length=770, lane=3.45, gate=i=>60+i*70;
  const initial=()=>({version:'om-rally-1',name:'Summit Sprint',route:0,light:0,paint:0,speed:150,target:24,
    cells:[0,1,0,2,0,3,0,2,1,0, 1,0,2,3,1,0,2,1,0,3, 0,2,1,0,2,1,0,3,2,1]});
  function valid(v){
    const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
    return v&&v.version==='om-rally-1'&&typeof v.name==='string'&&v.name.length<=36&&
      int(v.route,0,2)&&int(v.light,0,2)&&int(v.paint,0,5)&&int(v.speed,90,210)&&v.speed%10===0&&
      int(v.target,14,60)&&Array.isArray(v.cells)&&v.cells.length===30&&v.cells.every(n=>int(n,0,3));
  }
  function reset(){
    return {s:0,speed:0,x:0,lane:0,elapsed:0,bonus:0,rings:0,next:0,boost:0,cool:0,effect:'',until:0,done:false};
  }
  function step(state,level,dt,brake){
    if(state.done)return;
    state.elapsed+=dt;
    state.cool=Math.max(0,state.cool-dt);state.boost=Math.max(0,state.boost-dt);
    const limit=level.speed/3.6*(state.boost?1.5:1);
    const acceleration=brake?-28:state.speed>limit?-12:state.boost?27:13;
    state.speed=Math.max(0,Math.min(level.speed/2.4,state.speed+acceleration*dt));
    state.s=Math.min(length,state.s+state.speed*dt);
    state.x+=(state.lane*lane-state.x)*(1-Math.exp(-dt*6));
    if(state.next<10&&state.s>=gate(state.next)){
      const k=state.next++,l=Math.round(state.x/lane);
      const item=level.cells[(l+1)*10+k];
      if(item&&Math.abs(state.x-l*lane)<1.68){
        if(item===1){state.rings++; state.bonus-=2;state.effect='Ring  −2 s'}
        if(item===2){state.speed*=.32;state.boost=0;state.bonus+=3;state.effect='Impact  +3 s'}
        if(item===3){state.boost=2;state.effect='Speed pad'}
        state.until=state.elapsed+1.1;
      }
    }
    state.done=state.s>=length;
  }
  return {length,lane,gate,initial,valid,reset,step};
}
