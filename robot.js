/* Procedural 3D robot. No external model, CDN, tracking, or Python execution. */
(()=>{
const canvas=document.getElementById('robot-canvas'),story=document.querySelector('.robot-story');
if(!canvas||!story)return;
const chapters=[...story.querySelectorAll('[data-robot-stage]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
let stage=0,progress=0,active=true,dirty=true,frame=0,clock=0,last=0,pose=0,renderReady=false;
function setStage(i){
 stage=i;
 chapters.forEach((el,n)=>el.classList.toggle('current',n===i));
}
function scrollState(){
 const stageBox=story.querySelector('.robot-stage').getBoundingClientRect();
 const marker=innerHeight*.52;
 let nearest=0,min=Infinity;
 for(let i=0;i<chapters.length;i++){const b=chapters[i].getBoundingClientRect(),d=Math.abs(b.top+b.height*.5-marker);if(d<min){min=d;nearest=i}}
 const first=chapters[0].getBoundingClientRect(),lastBox=chapters[3].getBoundingClientRect();
 progress=Math.min(1,Math.max(0,(marker-first.top)/(lastBox.bottom-first.top||1)));
 if(stage!==nearest)setStage(nearest);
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
const eye=[.65,2.55,8.6],at=[0,1.95,0];let aspect=1;
function resize(){const b=canvas.parentElement.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.max(1,Math.round(b.width*d));canvas.height=Math.max(1,Math.round(b.height*d));aspect=canvas.width/canvas.height;gl.viewport(0,0,canvas.width,canvas.height);dirty=true;start()}
function render(){
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);
 const fov=Math.min(1.18,Math.max(.58,2*Math.atan(.18/aspect)));gl.uniformMatrix4fv(loc.vp,false,mul(perspective(fov,aspect,.1,40),look(eye,at)));
 const smooth=Math.max(0,Math.min(3,pose));
 const root=mul(translate(0,.022*Math.sin(clock*1.8),0),ry(-.19+Math.sin(clock*.45)*.055+smooth*.10));
 // Human-proportioned articulated legs, with separate hips, knees and ankles.
 for(const side of [-1,1]){
   const hip=mul(mul(root,translate(side*.255,1.92,0)),rz(side*.042));
   ball(hip,0,0,0,.20,.22,.19,metal);
   box(hip,0,-.35,0,.19,.34,.20,white);
   box(hip,0,-.37,.199,.075,.22,.018,purple);
   ball(hip,0,-.74,0,.145,.13,.15,metal);
   const knee=mul(hip,translate(0,-.74,0));
   box(knee,0,-.34,0,.14,.32,.15,white);
   box(knee,0,-.30,.148,.055,.18,.012,teal,.75);
   ball(knee,0,-.69,0,.12,.11,.13,metal);
   box(knee,0,-.76,.09,.17,.10,.26,white);
   box(knee,0,-.83,.11,.17,.035,.27,dark);
 }
 // Pelvis, flexible waist and sculpted thorax.
 box(root,0,1.99,0,.39,.22,.28,white);box(root,0,2.14,0,.30,.13,.24,dark);
 for(let i=0;i<3;i++)box(root,0,2.20+i*.09,0,.31+i*.022,.052,.235,metal);
 box(root,0,2.59,0,.48,.32,.29,white);
 box(root,0,2.60,.271,.24,.22,.045,dark);
 box(root,0,2.69,.318,.14,.026,.013,teal,.95);
 box(root,0,2.57,.32,.062,.052,.012,purple);
 box(root,0,2.48,.31,.10,.012,.012,ice,.75);
 // Anatomical neck and helmet, no antenna or cartoon proportions.
 ball(root,0,2.94,0,.13,.15,.13,metal);
 const head=mul(mul(root,translate(0,3.26,0)),mul(ry(Math.sin(clock*.65)*.07+smooth*.026),rx(.065*Math.sin(smooth*1.6))));
 ball(head,0,.035,0,.275,.36,.259,white);
 box(head,0,-.14,.061,.205,.16,.203,white);
 box(head,0,.062,.226,.237,.135,.069,dark);
 const blink=(Math.sin(clock*1.1)>.997)?.12:1;
 for(const side of [-1,1]){
   box(head,side*.106,.083,.292,.077,.023*blink,.012,teal,1);
   ball(head,side*.267,.005,0,.042,.095,.087,metal);
   ball(head,side*.307,.005,0,.018,.048,.043,teal,.75);
 }
 box(head,0,-.165,.252,.071,.01,.011,metal);
 // Scroll poses: contemplate, type, connect, present. Only the character is rendered.
 const type=Math.max(0,1-Math.abs(smooth-1)),connect=Math.max(0,1-Math.abs(smooth-2)),launch=Math.max(0,smooth-2);
 for(const side of [-1,1]){
   const wave=side===1?launch:0,gesture=side===1?connect:connect*.2;
   const upper=mul(mul(root,translate(side*.50,2.73,0)),mul(rz(side*(.14+gesture*.72+wave*.44)),rx(-.16-type*.46-gesture*.28-wave*.13+Math.sin(clock*2.1+side)*.025)));
   ball(upper,0,0,0,.18,.185,.18,metal);box(upper,0,-.245,0,.133,.23,.15,white);
   ball(upper,0,-.50,0,.11,.11,.115,dark);
   const bend=.18+type*.98+gesture*.87+wave*1.2+(type*.05)*Math.sin(clock*7+side);
   const fore=mul(mul(upper,translate(0,-.50,0)),rx(-bend));
   box(fore,0,-.21,0,.113,.205,.122,white);box(fore,0,-.20,.12,.053,.13,.013,teal,.75);
   ball(fore,0,-.43,0,.078,.071,.077,metal);
   const hand=mul(mul(fore,translate(0,-.54,0)),rz(side*-.055));
   box(hand,0,0,0,.094,.112,.060,white);
   for(let j=0;j<4;j++){const x=(j-1.5)*.044;box(hand,x,-.126,0,.018,.066-(Math.abs(j-1.5)*.007),.022,metal)}
   box(hand,-side*.093,-.024,.017,.024,.068,.027,white,rz(side*.45));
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
