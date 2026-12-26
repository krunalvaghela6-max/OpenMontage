function RallyScene(T,art,rules,canvas){
  const {sky,seeded,put,pbr,basic}=art, PI=Math.PI, sin=Math.sin,cos=Math.cos;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.12,630);
  const car=art.car();scene.add(car.root);
  const sun=new T.DirectionalLight(0xffddb0,3),hemi=new T.HemisphereLight(0xd6eaff,0xb98f75,1.6);
  scene.add(hemi,sun,sun.target);
  let renderer;
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  }catch(e){return null}
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:100});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;
  const asphalt=art.asphalt(),roadMat=pbr(0xffffff,.06,.78);roadMat.map=asphalt;
  let land,items,route=-1,light=-1,markers=[],high,mode='auto',shift=0,frameCount=0,smooth=0;
  const center=s=>Math.sin(s/[53,37,64][route])*[14,10,19][route]+sin(s/24)*3.6;
  const heading=s=>-Math.atan((center(s+1)-center(s-1))*.5);
  function remove(g){
    if(!g)return;
    scene.remove(g);
    const all=new Set();
    g.traverse(m=>{if(m.geometry)all.add(m.geometry);if(m.material&&m.material!==roadMat)all.add(m.material);if(m.isInstancedMesh)m.dispose()});
    all.forEach(x=>x.dispose());
  }
  function mesh(root,points,triangles,mat,colors,uv){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(triangles);
    if(colors){mat.vertexColors=true;geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))}
    if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();mat.side=T.DoubleSide;
    return put(root,geo,mat);
  }
  function createLand(){
    remove(land);land=new T.Group();scene.add(land);
    const rng=seeded(257),snow=route===2,mesa=route===1;
    function strip(x,w,h,mat,paint){
      const pos=[],tri=[],uv=[],col=[];
      for(let s=-50;s<935;s+=2){
        const a=pos.length/3,cc=new T.Color(paint?paint(s):0xffffff);
        for(const d of [s,s+2]){
          for(const offset of [x-w/2,x+w/2]){
            pos.push(center(d)+offset,h,-d);col.push(cc.r,cc.g,cc.b);uv.push(offset>x?1:0,d/12);
          }
        }
        tri.push(a,a+1,a+2,a+1,a+3,a+2);
      }
      const m=mesh(land,pos,tri,mat,paint?col:null,uv);m.receiveShadow=true;
    }
    strip(0,15,-.065,pbr(snow?0xb7d3de:0x766458));
    strip(0,11,0,roadMat);
    const chalk=pbr(0xf7ead0);
    for(let side of [-1,1]){
      strip(side*5.22,.139,.013,chalk);
      strip(side*5.73,.48,.012,pbr(0xffffff),s=>s%4===0?0xe9ded0:0xce341a);
    }
    const batches={};
    function stamp(type,x,y,z,w,h,d,a=0,color=0xffffff){
      (batches[type]??=[]).push([x,y,z,w,h,d,a,color]);
    }
    for(let s=-38;s<905;s+=4){
      for(const side of [-1,1]){
        const x=center(s),a=heading(s),len=4.08/cos(a);
        if(s%8===2)stamp('white',x+side*1.725,.014,-s,.116,.012,3.46,a);
        stamp('pole',x+side*6.48,.4,-s,.13,.85,.14,a);
        stamp('rail',x+side*6.41,.55,-s,.115,.32,len,a);
        stamp('white',x+side*6.41,.74,-s,.135,.065,len,a);
        if(s%12===2)stamp('red',x+side*6.33,.58,-s,.18,.135,.4,a);
      }
    }
    // Tessellated terrain with separate foothill, ridge and snow bands.
    function height(x,s,side){
      const m=Math.max(0,x-8);
      const f=sin(s*.048+side*4)+.65*sin(x*.202+s*.084)+.34*cos(s*.31-x*.2);
      const rise=Math.min(1,m/75);
      return -.12+Math.max(.03,m*.175+m*.115*f)+rise*(12+9*sin(s*.027+side)+7*sin(x*.064+s*.065)+3*sin(s*.22+x*.15));
    }
    function rockColor(y,s){
      let c=mesa?(y>24?0xcf8960:y>5?0xaa5940:0xb58255):snow?(y>1?0xdfedfa:0xafc7d4):
        y>35+sin(s*.17)*5?0xc6d0d4:y>13?0x635e53:y>4?0x65643a:0x878349;
      return new T.Color(c).multiplyScalar(.72+rng()*.45);
    }
    for(let side of [-1,1]){
      const pos=[],tri=[],col=[],offsets=[7.3,9,12,16,21,27,33,40,49,59,72,86,104,120,149,178,211,253,308];
      for(let s=-120;s<=1090;s+=4){
        offsets.forEach((x,j)=>{
          const d=s+(j<2?0:rng()*3);
          let h=height(x,d,side)+(j<2?0:rng()*Math.min(7,x*.05));
          const c=rockColor(h,s),a=pos.length/3;
          pos.push(center(d)+side*x,h,-d);col.push(c.r,c.g,c.b);
          if(s>-120&&j){const b=a-offsets.length;
            if(side===1)tri.push(b-1,b,a,b-1,a,a-1);else tri.push(b-1,a,b,b-1,a-1,a)}
        });
      }
      const mountain=mesh(land,pos,tri,new T.MeshLambertMaterial({flatShading:true}),col);mountain.receiveShadow=true;
      for(let i=0;i<1200;i++){
        const x=8+rng()**2*66,d=rng()*960-40,y=height(x,d,side)-.32,xx=center(d)+side*x;
        const h=1+rng()*3;
        if(mesa||i%4===1){
          const size=mesa?h*1.4:h*.73;
          stamp('rock',xx,y,-d,size*.75,size*(mesa?1:.5),size,rng()*6,mesa?0xbd7250:snow?0xbad1dc:0x807869);
        }else{
          if(x<10||sin(d*.085+side*3)<-.65)continue;
          const k=h*2.55;
          stamp('trunk',xx,y+k*.28,-d,k*.045,k*.64,k*.045);
          const green=new T.Color(i%2?0x183528:0x273e2d).multiplyScalar(.72+rng()*.6);
          for(let j=0;j<4;j++){
            const w=k*(.23-.036*j);
            stamp('pine',xx,y+k*(.38+j*.153),-d,w,k*(.54-j*.042),w,i*.36+j*.94,
              snow&&(j===3||j===1)?0xabc4c9:green);
          }
        }
      }
    }
    // A truss with a checkerboard finish line.
    const end=rules.length,bx=center(end);
    for(const side of [-1,1])stamp('pole',bx+side*5.72,3,-end,.34,6,.34);
    for(let i=0;i<24;i++)for(let j=0;j<3;j++){
      stamp((i+j)%2?'white':'dark',bx-5.75+i*.5,5+j*.5,-end,.505,.505,.26);
      stamp((i+j)%2?'white':'dark',bx-5.75+i*.5,.023,-end-j*.5,.507,.018,.507);
    }
    const mats={white:pbr(0xf6eee0),dark:pbr(0x171921),pole:pbr(0x42454b,.42),rail:pbr(0xa5a4a5,.45),red:basic(0xff4c16),
      trunk:pbr(0x4c372a),pine:new T.MeshLambertMaterial(),rock:pbr(0xffffff)};
    const obj=new T.Object3D();
    for(const [type,arr] of Object.entries(batches)){
      const geo=type==='pine'?new T.ConeGeometry(1,1,7):type==='rock'?new T.DodecahedronGeometry(1,0):new T.BoxGeometry();
      const batch=new T.InstancedMesh(geo,mats[type],arr.length);
      batch.castShadow=['rail','pole','trunk','pine','rock'].includes(type);batch.receiveShadow=true;
      arr.forEach(([x,y,z,w,h,d,a,color],i)=>{
        obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=a;obj.updateMatrix();
        batch.setMatrixAt(i,obj.matrix);if(type==='pine'||type==='rock')batch.setColorAt(i,new T.Color(color));
      });
      land.add(batch);
    }
  }
  function createItems(level){
    remove(items);items=new T.Group();scene.add(items);markers=[];
    const amber=basic(0xffaa0c),glint=basic(0xfff3a0),red=pbr(0xee3612),stripe=pbr(0xffedd2),mint=basic(0x2df4d9),dark=pbr(0x203444);
    const cube=new T.BoxGeometry(),ring=new T.TorusGeometry(.9,.105,8,40),inner=new T.TorusGeometry(.83,.027,6,40);
    level.cells.forEach((kind,i)=>{
      if(!kind)return;
      const n=i%10,s=rules.gate(n),root=new T.Group();root.position.set(center(s)+(Math.floor(i/10)-1)*rules.lane,0,-s);
      root.rotation.y=heading(s);items.add(root);markers.push({root,n,kind});
      const box=(m,x,y,z,w,h,d)=>{const mesh=put(root,cube,m,x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;return mesh};
      if(kind===1){
        put(root,ring,amber,0,1.32);put(root,inner,glint,0,1.32,.082);
      }else if(kind===2){
        box(red,0,.53,0,2.75,1.06,.66);
        for(let j=-2;j<3;j++)box(stripe,j*.53,.56,.343,.26,.79,.018).rotation.z=-.37;
        for(let j of [-1,1])box(amber,j*1.12,1.13,0,.21,.15,.22);
      }else{
        box(dark,0,.045,0,2.85,.07,5.5);
        for(let j=-1;j<=1;j++)for(let k of [-1,1])box(mint,k*.57,.091,j*1.55,1.48,.023,.31).rotation.y=-k*.56;
      }
    });
  }
  let layout='';
  function setup(level){
    if(route!==level.route){route=level.route;createLand();layout=''}
    if(light!==level.light){
      light=level.light;
      const env=sky(light);if(scene.background)scene.background.dispose();
      scene.background=scene.environment=env;
      scene.fog=new T.FogExp2([0xe4b699,0xbad9e9,0x846980][light],.0054);
      sun.color.set([0xffd2a0,0xfff1df,0xff9a74][light]);sun.intensity=[3.4,3.25,1.62][light];
      hemi.intensity=[1.48,1.88,1.14][light];
      hemi.color.set([0xfff3ed,0xe7f5ff,0xa7bcff][light]);
    }
    const key=level.cells.join('');
    if(key!==layout){layout=key;createItems(level)}
    car.body.color.set(art.colors[level.paint]);
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    const ratio=Math.min(high?2:1,devicePixelRatio||1,Math.sqrt((high?2100000:770000)/(w*h)));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
  }
  function quality(q,forceLow=false){
    mode=q;high=q==='high'||(q==='auto'&&!forceLow);
    renderer.shadowMap.enabled=high;renderer.shadowMap.autoUpdate=high;
    scene.traverse(obj=>{if(obj.material)obj.material.needsUpdate=true});
    resize();frameCount=0;smooth=0;
  }
  function draw(state,playing,angle,dt,now){
    const {s,x,speed}=state,xx=center(s)+x,yaw=heading(s);
    const steer=playing?(state.lane*rules.lane-x)*.055:0;
    car.root.position.set(xx,0,-s);car.root.rotation.y=yaw-steer;car.root.rotation.z=steer*.17;
    car.wheels.forEach(w=>{w.wheel.rotation.x=-s/.367;if(w.front)w.pivot.rotation.y=-steer});
    const portrait=camera.aspect<1;
    if(playing){
      const distance=portrait?8.4:7.3;
      camera.position.set(xx+sin(yaw)*distance,portrait?4:3.02,-s+cos(yaw)*distance);
      camera.lookAt(center(s+10)+x*.72,portrait?.23:.52,-s-10);
      camera.fov=(portrait?67:56)+(state.boost>0?6:0)+speed*.04;
    }else{
      const dist=portrait?7.6:5.85;
      camera.position.set(xx+dist*sin(yaw+angle),1.69,-s+dist*cos(yaw+angle));
      camera.lookAt(xx-.65*sin(yaw),.99,-s-.65*cos(yaw));
      camera.fov=portrait?58:43;
    }
    camera.updateProjectionMatrix();
    sun.position.set(xx-22,light===1?39:15,-s-26);sun.target.position.set(xx,0,-s-3);
    markers.forEach(({root,n,kind})=>{
      root.visible=(!playing||n>=state.next)&&Math.abs(rules.gate(n)-s)<190;
      if(kind===1)root.position.y=.125*sin(now*.003+n);
    });
    renderer.render(scene,camera);
    if(mode==='auto'&&high&&playing&&dt>0){
      smooth+=Math.min(dt,.2);
      if(++frameCount>=55){
        if(smooth/frameCount>.039)quality('auto',true);
        else{frameCount=0;smooth=0}
      }
    }
  }
  return {setup,resize,quality,draw,qualityName:()=>high?'High':'Eco',center,heading};
}
