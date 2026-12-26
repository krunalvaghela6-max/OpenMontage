// Original procedural bodywork, wheels and environment textures.
function RallyArt(T){
  const PI=Math.PI,vec=(...p)=>new T.Vector3(...p);
  const colors=['#ff5c16','#e92c40','#00b59e','#326bff','#eef2f6','#282b36'];
  function seeded(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
  function surface(w,h,fn){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    fn(el.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  function sky(light){
    const rng=seeded(9),palette=[
      ['#294968','#7493ac','#ffb373','#ffe0b6','#55463d'],
      ['#13549b','#60a3df','#b7d7ec','#fffcdf','#5d6570'],
      ['#100f32','#33355e','#af7198','#ff9b78','#2b2743']
    ][light];
    const texture=surface(2048,1024,(ctx,w,h)=>{
      const grad=ctx.createLinearGradient(0,0,0,h);
      [0,.31,.47,.5,.62].forEach((n,i)=>grad.addColorStop(n,palette[i]));
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      // Several octaves of smooth noise stretch into high-altitude cirrus.
      const cloud=document.createElement('canvas');cloud.width=512;cloud.height=128;
      const cc=cloud.getContext('2d');
      for(let n=0;n<6;n++){
        const tiny=document.createElement('canvas');tiny.width=12<<n;tiny.height=5<<n;
        const c=tiny.getContext('2d');
        for(let x=0;x<tiny.width;x++)for(let y=0;y<tiny.height;y++){
          const v=Math.floor(rng()*256);c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(x,y,1,1);
        }
        cc.globalAlpha=1/(n+1);cc.drawImage(tiny,0,0,512,128);
      }
      const image=cc.getImageData(0,0,512,128),a=image.data;
      for(let i=0;i<a.length;i+=4){
        const t=Math.floor(i/2048)/128;
        a[i+3]=Math.max(0,(a[i]-123)*3.5)*Math.sin(t*PI);
        a[i]=255;a[i+1]=light===1?255:211;a[i+2]=light===1?255:189;
      }
      cc.putImageData(image,0,0);ctx.drawImage(cloud,0,180,w,329);
      const x=w*.273,y=light===1?346:439;
      const glow=ctx.createRadialGradient(x,y,3,x,y,175);
      glow.addColorStop(0,'#ffffef');glow.addColorStop(.075,'#ffebadba');
      glow.addColorStop(.28,light===1?'#ffffff41':'#ffb76077');glow.addColorStop(1,'#ffa25500');
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      ctx.beginPath();ctx.arc(x,y,8,0,PI*2);ctx.fillStyle='#fffde1';ctx.fill();
      // Dark bands below the horizon appear in paint and glass reflections.
      for(let i=0;i<w;i++){
        ctx.fillStyle='#1c2730';ctx.fillRect(i,528+Math.sin(i*.02)*10-rng()*22,1,100);
      }
    });
    texture.mapping=T.EquirectangularReflectionMapping;
    return texture;
  }
  function asphalt(){
    const rng=seeded(99);
    const tex=surface(1024,1024,(g,w,h)=>{
      const image=g.createImageData(w,h),a=image.data;
      for(let x=0;x<w;x++){
        const tire=24*Math.exp(-Math.pow((Math.abs((x%342)-171)-73)/26,2));
        const stripe=rng()*7+Math.sin(x*.05)*3;
        for(let y=0;y<h;y++){
          const i=4*(y*w+x),v=93+stripe-tire+50*(rng()-.5)+9*Math.sin(y/81+x/40);
          a[i]=v;a[i+1]=v+1;a[i+2]=v+5;a[i+3]=255;
        }
      }
      g.putImageData(image,0,0);
      for(let i=0;i<850;i++){
        g.fillStyle='#18192614';g.fillRect(rng()*w,rng()*h,1+rng()*2,4+rng()*127);
      }
    });
    tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
  }
  function put(parent,geo,material,x=0,y=0,z=0){
    const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
  }
  const basic=c=>new T.MeshBasicMaterial({color:c}),pbr=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
  function car(){
    const root=new T.Group(),body=pbr(colors[0],.46,.23),glass=pbr(0x152734,.68,.16),
      black=pbr(0x101319,.2,.48),satin=pbr(0x414853,.65,.3),rubber=pbr(0x17181b,0,.88),
      chrome=pbr(0xdce6ef,.86,.22),red=basic(0xff1c0a),white=basic(0xf5ffff);
    const wheels=[];
    // Body sections are specified from nose to tail. Each contour closes beneath the floor.
    function shell(sections,mat,roof=false){
      const pos=[],idx=[];
      sections.forEach(([z,w,y,bottom],j)=>{
        const half=roof?[[0,y],[.46,y-.018],[.9,y-.063],[1,bottom]] :
          [[0,y-.085],[.52,y-.073],[.76,y],[.94,y-.024],[1,y-.137],[.985,.48],[.91,bottom]];
        const points=half.slice(1).reverse().map(([a,b])=>[-a,b]).concat(half);
        const n=points.length;
        points.forEach(([px,py],i)=>{
          pos.push(px*w,py,z);
          if(j&&i){const v=j*n+i;idx.push(v-n-1,v-1,v,v-n-1,v,v-n)}
        });
      });
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setIndex(idx);geometry.computeVertexNormals();
      mat.side=T.DoubleSide;const mesh=put(root,geometry,mat);mesh.castShadow=true;
    }
    shell([[-2.28,.73,.52,.19],[-2.1,.94,.65,.18],[-1.75,1.01,.79,.18],[-1.35,1.03,.92,.19],
      [-1,.99,.88,.18],[-.6,.96,.84,.17],[.32,.96,.86,.17],[.95,1.05,.98,.17],
      [1.43,1.09,1.01,.17],[1.94,1.07,.96,.2],[2.16,1,.92,.21],[2.21,.96,.85,.22]],body);
    shell([[-1.22,.86,.85,.77],[-.44,.714,1.32,.79],[-.26,.705,1.37,.8],[.47,.728,1.362,.82],[.72,.74,1.31,.84],[1.56,.86,.94,.9]],glass,true);
    shell([[-.43,.716,1.34,1.259],[-.22,.715,1.385,1.305],[.44,.737,1.377,1.295],[.69,.751,1.338,1.25]],body,true);
    const cube=new T.BoxGeometry();
    function box(parent,mat,x,y,z,a,b,c){const m=put(parent,cube,mat,x,y,z);m.scale.set(a,b,c);return m}
    const line=(p,q,r,m)=>{
      const a=vec(...p),b=vec(...q),mid=a.clone().lerp(b,.5);
      const beam=put(root,new T.CylinderGeometry(r,r,a.distanceTo(b),8),m,...mid.toArray());
      beam.quaternion.setFromUnitVectors(vec(0,1,0),b.sub(a).normalize());
    };
    const tireGeo=new T.CylinderGeometry(.367,.367,.322,36),rimGeo=new T.CylinderGeometry(.263,.263,.33,32),
      hubGeo=new T.CylinderGeometry(.075,.075,.36,20),trim=new T.TorusGeometry(.268,.015,8,32);
    for(let side of [-1,1]){
      line([.86*side,.8,-1.2],[.711*side,1.29,-.4],.036,body);
      line([.73*side,1.28,.68],[.91*side,.92,1.56],.062,body);
      line([.755*side,1.31,.38],[.875*side,.84,.42],.047,black);
      box(root,black,side*.977,.21,0,.11,.135,2.17);
      box(root,body,side*.992,.29,0,.065,.048,2.08);
      box(root,black,side*1.002,.61,.85,.044,.255,.37).rotation.x=.25;
      line([.84*side,.89,-.71],[1.086*side,.99,-.68],.032,black);
      box(root,body,1.117*side,1,-.64,.26,.11,.175).rotation.y=.27*side;
      box(root,glass,1.115*side,1,-.547,.21,.08,.025);
      for(let z of [-1.4,1.39]){
        const x=side*(z<0?.928:.987);
        const pivot=new T.Group();pivot.position.set(x,.37,z);root.add(pivot);
        const wheel=new T.Group();pivot.add(wheel);wheels.push({pivot,wheel,front:z<0});
        for(let [geo,mat] of [[tireGeo,rubber],[rimGeo,black],[hubGeo,chrome]])put(wheel,geo,mat).rotation.z=PI/2;
        put(wheel,trim,satin,side*.17).rotation.y=PI/2;
        for(let i=0;i<7;i++){
          const a=i*PI*2/7;
          box(wheel,chrome,side*.172,.148*Math.cos(a),.148*Math.sin(a),.018,.23,.034).rotation.x=a+.21;
        }
        const arch=put(root,new T.TorusGeometry(.397,.041,7,30,PI),black,side*(Math.abs(x)+.147),.36,z);
        arch.rotation.y=PI/2;
      }
      box(root,white,side*.695,.596,-2.143,.4,.048,.095).rotation.y=-side*.26;
      box(root,black,side*.59,.753,2.21,.76,.156,.043);
      box(root,red,side*.607,.787,2.244,.718,.04,.029);
      for(let k=0;k<3;k++)box(root,red,side*(.74+.085*k),.732,2.248,.036,.076,.018).rotation.z=-.4*side;
      box(root,satin,.62*side,.972,1.85,.075,.2,.24).rotation.x=.35;
      for(let off of [-.09,.09]){
        put(root,new T.CylinderGeometry(.085,.085,.2,20),chrome,side*.71+off,.319,2.18).rotation.x=PI/2;
        put(root,new T.CircleGeometry(.068,20),black,side*.71+off,.319,2.283);
      }
    }
    box(root,black,0,.35,-2.238,1.7,.244,.125);
    box(root,black,0,.165,-2.21,1.95,.05,.225);
    box(root,body,0,.597,2.153,1.96,.535,.117);
    box(root,black,0,.335,2.17,1.91,.25,.154);
    for(let k=-3;k<=3;k++)box(root,satin,k*.15,.215,2.16,.028,.173,.25);
    box(root,black,0,1.087,1.922,2.174,.052,.278).rotation.x=-.1;
    box(root,red,0,.805,2.23,1.44,.019,.017);
    box(root,black,0,.59,2.225,.509,.154,.031);
    const label=surface(256,76,c=>{c.fillStyle='#16191e';c.fillRect(0,0,256,76);c.fillStyle='#faf4e6';c.font='bold italic 47px sans-serif';c.fillText('OM  83',38,55)});
    put(root,new T.PlaneGeometry(.5,.149),new T.MeshBasicMaterial({map:label}),0,.59,2.243);
    const shadow=surface(128,128,(c,w,h)=>{
      const grad=c.createRadialGradient(64,64,19,64,64,64);
      grad.addColorStop(0,'#000e');grad.addColorStop(.6,'#0009');grad.addColorStop(1,'#0000');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    });
    put(root,new T.PlaneGeometry(3.74,6.7),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),0,.023,0).rotation.x=-PI/2;
    // Keep the steering pivots separate, batch matching pieces of body trim.
    const trimGroups=new Map();
    for(const part of root.children){
      if(part.geometry!==cube)continue;
      if(!trimGroups.has(part.material))trimGroups.set(part.material,[]);
      trimGroups.get(part.material).push(part);
    }
    for(const [mat,parts] of trimGroups){
      if(parts.length<2)continue;
      const group=new T.InstancedMesh(cube,mat,parts.length);
      parts.forEach((part,i)=>{part.updateMatrix();group.setMatrixAt(i,part.matrix);root.remove(part)});
      root.add(group);
    }
    return {root,body,wheels};
  }
  return {colors,seeded,sky,asphalt,put,basic,pbr,car,surface};
}
