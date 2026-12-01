/* Procedural 3D robot. No external model, CDN, tracking, or Python execution. */
(()=>{
const canvas=document.getElementById('robot-canvas'),story=document.querySelector('.robot-story');
if(!canvas||!story)return;
const chapters=[...story.querySelectorAll('[data-robot-stage]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const phases=[
 {name:'PLAN',file:'plan.py',activity:'Mapping business workflow',code:'def build_solution(business):\n    workflow = map_workflow(business)\n    return design_system(workflow)'},
 {name:'BUILD',file:'models.py',activity:'Assembling Odoo business modules',code:'class BusinessOrder(models.Model):\n    _name = "business.order"\n    customer_id = fields.Many2one("res.partner")\n    total = fields.Monetary()'},
 {name:'CONNECT',file:'automation.py',activity:'Connecting AI, APIs and analytics',code:'async def automate(order):\n    result = await analyze(order)\n    await sync_to_erp(result)\n    return generate_report(result)'},
 {name:'LAUNCH',file:'deploy.yml',activity:'Testing and delivering software',code:'steps:\n  - run: pytest\n  - run: docker build -t business-app .\n  - run: deploy --environment production'}
];
let stage=0,progress=0,active=true,dirty=true,frame=0,clock=0,last=0,pose=0,renderReady=false;
function setStage(i){
 stage=i;
 const p=phases[i];document.getElementById('robot-stage-counter').textContent='0'+(i+1)+' / 04';
 document.getElementById('robot-file').textContent=p.file;
 document.getElementById('robot-terminal-label').textContent=p.name;
 document.getElementById('robot-activity').textContent=p.activity;
 document.getElementById('robot-code').textContent=p.code;
 chapters.forEach((el,n)=>el.classList.toggle('current',n===i));
}
function scrollState(){
 const stageBox=story.querySelector('.robot-stage').getBoundingClientRect();
 const marker=innerWidth<=850?Math.min(innerHeight-20,stageBox.bottom+Math.max(30,(innerHeight-stageBox.bottom)*.52)):innerHeight*.52;
 let nearest=0,min=Infinity;
 for(let i=0;i<chapters.length;i++){const b=chapters[i].getBoundingClientRect(),d=Math.abs(b.top+b.height*.5-marker);if(d<min){min=d;nearest=i}}
 const first=chapters[0].getBoundingClientRect(),lastBox=chapters[3].getBoundingClientRect();
 progress=Math.min(1,Math.max(0,(marker-first.top)/(lastBox.bottom-first.top||1)));
 if(stage!==nearest)setStage(nearest);
 document.getElementById('robot-progress-bar').style.width=Math.max(6,progress*100)+'%';
 dirty=true;start();
}
let pending=false;function scheduleScroll(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;scrollState()})}}
addEventListener('scroll',scheduleScroll,{passive:true});addEventListener('resize',scheduleScroll,{passive:true});
setStage(0);
let gl=null;try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false})}catch{}
if(!gl){scrollState();return}
const vertex='attribute vec3 aP;attribute vec3 aN;uniform mat4 uM;uniform mat4 uVP;uniform mat3 uN;varying vec3 vN;varying vec3 vP;void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=normalize(uN*aN);gl_Position=uVP*w;}';
const fragment='precision mediump float;varying vec3 vN;varying vec3 vP;uniform vec3 uColor;uniform float uGlow;void main(){vec3 n=normalize(vN);vec3 l=normalize(vec3(-.65,1.,1.4));vec3 v=normalize(vec3(1.,2.9,8.)-vP);float d=max(dot(n,l),0.);float spec=pow(max(dot(n,normalize(l+v)),0.),34.);float rim=pow(1.-max(dot(n,v),0.),2.);vec3 color=uColor*(.30+.70*d)+vec3(.62,.78,1.)*spec*.36+vec3(.27,.64,.65)*rim*.21;color=mix(color,uColor,uGlow);gl_FragColor=vec4(color,1.);}';
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Robot shader');return s}
let program;try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Robot program')}catch{scrollState();return}
gl.useProgram(program);const loc={p:gl.getAttribLocation(program,'aP'),n:gl.getAttribLocation(program,'aN'),m:gl.getUniformLocation(program,'uM'),vp:gl.getUniformLocation(program,'uVP'),normal:gl.getUniformLocation(program,'uN'),color:gl.getUniformLocation(program,'uColor'),glow:gl.getUniformLocation(program,'uGlow')};
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
function translate(x,y,z){const m=I();m[12]=x;m[13]=y;m[14]=z;return m}
function scale(x,y,z){const m=I();m[0]=x;m[5]=y;m[10]=z;return m}
function rx(a){const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]}
function ry(a){const c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]}
function rz(a){const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)};
function look(eye,at){const z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]}
function normalMat(m){const a=[m[0],m[1],m[2]],b=[m[4],m[5],m[6]],c=[m[8],m[9],m[10]];const d=dot(a,cross(b,c))||1;return [...cross(b,c),...cross(c,a),...cross(a,b)].map(x=>x/d)}
function mesh(p,n,idx){const positions=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(p),gl.STATIC_DRAW);const normals=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,normals);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(n),gl.STATIC_DRAW);const indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);return {positions,normals,indices,count:idx.length}}
function superShape(e=1){const p=[],n=[],idx=[],rows=20,cols=32,sp=(x,v)=>Math.sign(x)*Math.pow(Math.abs(x),v);
 for(let i=0;i<=rows;i++){const a=-Math.PI/2+Math.PI*i/rows,ca=Math.cos(a),sa=Math.sin(a);for(let j=0;j<=cols;j++){const b=j*2*Math.PI/cols,cb=Math.cos(b),sb=Math.sin(b);p.push(sp(ca,e)*sp(cb,e),sp(sa,e),sp(ca,e)*sp(sb,e));n.push(...norm([sp(ca,2-e)*sp(cb,2-e),sp(sa,2-e),sp(ca,2-e)*sp(sb,2-e)]))}}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const k=i*(cols+1)+j;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}return mesh(p,n,idx)
}
function torus(){const p=[],n=[],idx=[],aN=48,bN=10;for(let i=0;i<=aN;i++){const a=i*2*Math.PI/aN;for(let j=0;j<=bN;j++){const b=j*2*Math.PI/bN,ra=1+.055*Math.cos(b);p.push(ra*Math.cos(a),.055*Math.sin(b),ra*Math.sin(a));n.push(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b))}}for(let i=0;i<aN;i++)for(let j=0;j<bN;j++){const k=i*(bN+1)+j;idx.push(k,k+1,k+bN+1,k+1,k+bN+2,k+bN+1)}return mesh(p,n,idx)}
const rounded=superShape(.38),sphere=superShape(1),ring=torus();
const white=[.88,.87,.94],metal=[.48,.52,.65],purple=[.37,.20,.51],dark=[.045,.055,.10],teal=[.12,.91,.80],ice=[.58,1,.93],base=[.14,.12,.23];
function draw(shape,parent,x,y,z,sx,sy,sz,color,glow=0,rotation=I()){const m=mul(mul(mul(parent,translate(x,y,z)),rotation),scale(sx,sy,sz));gl.uniformMatrix4fv(loc.m,false,m);gl.uniformMatrix3fv(loc.normal,false,normalMat(m));gl.uniform3fv(loc.color,color);gl.uniform1f(loc.glow,glow);gl.bindBuffer(gl.ARRAY_BUFFER,shape.positions);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,shape.normals);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,shape.indices);gl.drawElements(gl.TRIANGLES,shape.count,gl.UNSIGNED_SHORT,0)}
function box(parent,x,y,z,sx,sy,sz,c,g=0,rot=I()){draw(rounded,parent,x,y,z,sx,sy,sz,c,g,rot)}
function ball(parent,x,y,z,sx,sy,sz,c,g=0,rot=I()){draw(sphere,parent,x,y,z,sx,sy,sz,c,g,rot)}
const eye=[1.15,2.75,8.2],at=[0,1.6,0];let aspect=1;
function resize(){const b=canvas.parentElement.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.max(1,Math.round(b.width*d));canvas.height=Math.max(1,Math.round(b.height*d));aspect=canvas.width/canvas.height;gl.viewport(0,0,canvas.width,canvas.height);dirty=true;start()}
function render(){
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);
 const fov=aspect<1.15?.85:.70;gl.uniformMatrix4fv(loc.vp,false,mul(perspective(fov,aspect,.1,40),look(eye,at)));
 const root=mul(translate(0,.03*Math.sin(clock*.9),0),ry(-.14+Math.sin(clock*.32)*.12+pose*.045));
 const still=I();
 draw(ring,still,0,.025,0,1.75,.55,1.75,teal,.78);
 draw(ring,still,0,.018,0,1.95,.33,1.95,purple,.45);
 ball(still,0,-.03,0,1.52,.13,.94,base);
 // Legs, feet and waist.
 for(const side of [-1,1]){const x=side*.32;ball(root,x,.57,0,.19,.23,.19,metal);box(root,x,.32,0,.17,.24,.18,white);box(root,x,.12,.11,.25,.11,.34,white);box(root,x,.12,.407,.14,.036,.035,teal,.9)}
 box(root,0,.82,0,.43,.20,.31,purple);box(root,0,1.19,0,.61,.46,.37,white);box(root,0,1.22,.365,.38,.28,.065,dark);box(root,0,1.23,.43,.26,.04,.02,teal,.8);box(root,0,1.11,.429,.14,.023,.02,ice,.8);
 ball(root,0,1.65,0,.23,.19,.2,metal);
 // Head: ceramic shell, dark visor, luminous eyes and antenna.
 const head=mul(mul(root,translate(0,1.99,0)),ry(Math.sin(clock*.65)*.10));
 box(head,0,0,0,.76,.53,.48,white);box(head,0,.005,.451,.64,.38,.087,dark);
 const blink=(Math.sin(clock*1.1)>0.997)?.12:1;
 for(const side of [-1,1]){box(head,side*.27,.08,.541,.17,.068*blink,.025,teal,1);ball(head,side*.76,0,0,.105,.23,.21,metal);ball(head,side*.835,0,0,.06,.13,.13,teal,.8)}
 box(head,0,-.15,.542,.11,.018,.02,ice,.8);
 ball(head,0,.59,0,.045,.12,.045,metal);ball(head,0,.73,0,.085,.085,.085,teal,.95);
 // Articulated arms change their pose and type on a holographic workstation.
 for(const side of [-1,1]){
  const swing=Math.sin(clock*6+side*1.7)*.065*(pose<2.5?1:.3);
  const upper=mul(mul(root,translate(side*.65,1.38,0)),mul(rz(side*(.35+.10*pose)),rx(-.26-.08*pose+swing)));
  ball(upper,0,0,0,.19,.19,.19,purple);box(upper,0,-.25,0,.145,.28,.15,white);ball(upper,0,-.5,0,.145,.145,.145,metal);
  const fore=mul(mul(upper,translate(0,-.5,0)),rx(-1.17+Math.sin(clock*5+side)*.08));
  box(fore,0,-.21,0,.13,.23,.14,white);ball(fore,0,-.45,0,.15,.15,.13,dark);box(fore,0,-.47,.11,.10,.045,.04,teal,.85)
 }
 // Floating keyboard.
 const desk=mul(translate(0,.94,.83),rx(-.29));
 box(desk,0,0,0,.87,.045,.30,purple);for(let i=0;i<3;i++)for(let j=0;j<9;j++)box(desk,(j-4)*.16,.05,(i-1)*.15,.055,.025,.045,(i+j+Math.floor(clock*5))%9===0?ice:teal,.65);
 // Four modules emerge as the user scrolls; completed modules remain visible.
 const moduleColors=[purple,[.17,.49,.66],[.19,.62,.52],teal];
 const slots=[[-1.64,.76,-.12],[1.60,1.27,-.12],[-1.64,1.92,-.18],[1.56,2.43,-.20]];
 for(let i=0;i<4;i++){
   const k=Math.max(0,Math.min(1,pose-i+1));if(k<.02)continue;const [x,y,z]=slots[i],bob=.045*Math.sin(clock*1.6+i);
   const unit=mul(mul(translate(x,y+bob,z),ry(-.12+Math.sin(clock*.8+i)*.16)),scale(k,k,k));
   box(unit,0,0,0,.32,.26,.14,base);box(unit,0,0,.145,.28,.21,.025,moduleColors[i],.35);
   if(i===0){for(let j=0;j<3;j++)box(unit,0,.105-j*.10,.18,.20-j*.04,.018,.012,ice,.8)}
   if(i===1){for(let j=0;j<3;j++)for(let m=0;m<2;m++)box(unit,(j-1)*.14,(m-.5)*.14,.18,.045,.045,.018,ice,.9)}
   if(i===2){for(let j=0;j<3;j++)ball(unit,(j-1)*.14,Math.sin(j*2)*.07,.19,.043,.043,.043,ice,1);box(unit,0,-.09,.18,.19,.012,.012,ice,.7)}
   if(i===3){box(unit,-.06,-.03,.18,.04,.10,.015,ice,1,rz(.76));box(unit,.06,.04,.18,.04,.16,.015,ice,1,rz(-.7))}
 }
}
function loop(now){frame=0;if(!active||document.hidden)return;const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;if(!reduced.matches){clock+=dt;pose+=(stage-pose)*Math.min(1,dt*6);render();frame=requestAnimationFrame(loop)}else if(dirty){pose=stage;render();dirty=false}}
function start(){if(renderReady&&active&&!document.hidden&&!frame){last=0;frame=requestAnimationFrame(loop)}}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;if(frame)cancelAnimationFrame(frame);frame=0;canvas.parentElement.classList.remove('has-3d')});
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{active=entries[0].isIntersecting;if(active){dirty=true;start()}else if(frame){cancelAnimationFrame(frame);frame=0}},{rootMargin:'100px'});observer.observe(canvas.parentElement);}
if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas.parentElement);else addEventListener('resize',resize,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0}else start()});
reduced.addEventListener('change',()=>{dirty=true;start()});
renderReady=true;canvas.parentElement.classList.add('has-3d');resize();scrollState();
})();
