// The camera stops once, but the light and dust keep their own clock.
// Keep the clocks when returning to #intro within this document.
const duration=21;
let elapsed=0,total=0,manuallyPaused=false;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 size;
uniform sampler2D scene,grove;
uniform float travel,seconds,aspect;
out vec4 pixel;
float ease(float a){return smoothstep(0.,1.,a);}
float sat(float a){return clamp(a,0.,1.);}
float hash1(int x){
 uint h=uint(x);h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;h^=h>>16;return float(h&65535u)/65535.;
}
float grainAt(float x,float y){
 ivec2 i=ivec2(floor(vec2(x,y))); int m=i.x+i.y*913;
 vec2 f=smoothstep(vec2(0),vec2(1),fract(vec2(x,y)));
 return mix(mix(hash1(m),hash1(m+1),f.x),mix(hash1(m+913),hash1(m+914),f.x),f.y);
}
vec3 roomAt(float x,float y){
 return textureLod(scene,(vec2(x,y)+.5)/vec2(1672,941),0.).rgb*255.;
}
vec3 treesAt(float x,float y){
 return textureLod(grove,(vec2(x,y)+.5)/vec2(1536,1024),0.).rgb*255.;
}
const float vx=1002.,vy=475.,L=127.,R=213.;
const float dividers[9]=float[9](229.,530.,647.,726.,777.,813.,837.,855.,868.);
vec3 joinery(vec3 col,float dx,float dy,float x,float y,float k){
 // Individually project the uprights and their returns 18 mm forward of the stack.
 float edge=600.+(875.-x)*1.051;
 if(y>(x-679.)*1.502 && y<edge-17.){
 int j=x<380.?0:x<590.?1:x<688.?2:x<751.?3:x<794.?4:x<825.?5:x<846.?6:x<861.?7:8;
 float center=dividers[j],width=(vx-center)*.011;
 float z=k*(vx-center)/L;
 float xx=vx+dx*(1.-z),yy=vy+dy*(1.-z);
 float side=xx-center;
 float extrude=.60*(vx-center)/L;
 if(side > -width-extrude && side<width){
 float shadow=ease((side+width+extrude)/(1.+extrude));
 vec3 wood=roomAt(center+clamp(side,-width*.32,width*.32),yy);
 float highlight=.8+.2*ease((side+width)/2.)+.19*ease((side-width+1.25)/1.3);
 col=mix(col,wood*highlight,shadow*.55*ease((width-side)*1.45)*ease((edge-y-17.)/10.)*ease((y-(x-679.)*1.502)/14.));
 }
 }
 return col;
}

// A continuous piece of glazing in world coordinates. The canopy is behind
// the glass, along a second vertical plane, so it stays fixed between panes.
vec3 sky(float dx,float dy,float k,float t){
 float f=1./(1.+k*dx/1000.);
 float u=111.+dx*1.70*f,v=518.+dy*1.025*f;
 float phase=.46*t+.0062*v+.011*u;
 float drift=sin(phase+.51*sin(t*.27+u*.013))+.25*sin(.84*t+.021*v);
 float ax=u+.89*drift,ay=v+.46*sin(.58*t+.024*u+drift*.3);
 vec3 c=treesAt(ax,ay)*.45+(treesAt(ax-.62,ay-.43)+treesAt(ax+.62,ay+.43)+treesAt(ax+.45,ay-.64)+treesAt(ax-.45,ay+.64))*.1375;
 float l=dot(c,vec3(.28,.60,.12));
 return mix(vec3(l),c,.66)*vec3(1.054,1.025,.996)+vec3(13.,11.,9.);
}
vec3 glass(float dx,float dy,float k,float t,vec3 sceneColor){
 float screen=dx*(1.-k)-R;
 if(screen< -1.)return sceneColor;
 float q=1./(1.+k*dx/R);
 float d=dx*q,y=dy*q;
 float along=1780.*(1./238.-1./d),index=floor(along+.5);
 float s=(along-index)*d/1780.;
 float top=dy+dx*175./213., bottom=dx*123./213.-dy;
 // Smooth plaster all the way to the reveal. No source-frame mullions.
 if(top<1.){
  float v=sat((y+475.)/380.);
  vec3 plaster=mix(vec3(203.,174.,145.),vec3(185.,151.,119.),v);
  plaster+=vec3(3.*grainAt(d*.018,y*.02)+1.0*grainAt(d*.35,y*.33));
  float f=ease((screen+1.)/33.)*ease((top+191.)/72.);
  sceneColor=mix(sceneColor,plaster,f);
  if(top< -1.)return sceneColor;
 }
 if(bottom< -1.)return sceneColor;
 float yRatio=dy/dx;
 float w=1.28/dx;
 float face=32.5+2.1*grainAt(d*.8,y*.027)+4.6*ease((yRatio+.8)/1.2);
 float nearEdge=ease(.5+(s+.022)/w),side=ease(.5+(s-.004)/w);
 vec3 metal=vec3(1.04,1.,.94)*(face*(.56+.59*nearEdge+.91*side-.87*ease(.5+(s-.016)/w)));
 metal+=vec3(30.,27.,23.)*ease(1.-abs(s-.012)/(.0022+w));
 float stop=max(-s-.030,s-.021);
 float aperture=ease(.5+stop/w)*ease((top-.035*dx)*.8)*ease((.462*dx-dy)*.8);
 float trim=min(top/dx,.479-yRatio);
 float bevel=30.+16.*ease(trim*94.)+9.*ease((trim-.011)*260.)-29.*ease((trim-.014)*520.);
 vec3 result=mix(vec3(1.06,1.,.91)*bevel,metal,ease((.041-abs(s))/.014));
 if(aperture>0.){
  vec3 c=sky(dx,dy,k,t);
  float mirror=1./(1.+k*dx/(L+2.*R));
  vec3 refl=roomAt(vx-dx*mirror,vy+dy*mirror);
  float r=.042+.091*ease((520.-d)/297.);
  c=mix(c,refl,r);
  c=mix(c,vec3(251.,244.,226.),.083+.06*ease((.25-yRatio)*1.15));
  c*=.895+.105*ease(stop*21.);
  result=mix(result,c,aperture);
 }
 float jamb=dx-238.*(1.+k*dx/R);
 if(jamb<1.){
  vec3 wall=mix(vec3(183.,152.,123.),vec3(213.,201.,181.),ease((yRatio+.85)*.92));
  wall*=.81+.19*ease(screen/11.)-.15*ease((jamb+11.)/11.);
  result=mix(wall,result,ease((jamb+1.)*.5));
 }
 float cap=dy-.479*dx;
 if(cap> -1.){
  float h=cap/(.09846*dx);
  float grain=grainAt(d*.31,y*.74);
  float seal=ease((.030-abs(s))*32.);
  vec3 ledge=mix(vec3(170.,154.,132.),vec3(214.,201.,173.),ease(h*1.85));
  ledge*=.87+.053*grain-.24*(1.-sat(h*1.45))*seal;
  ledge+=vec3(12.)*ease(1.-abs(h-.522)*30.);
  vec3 plinth=vec3(107.,80.,59.)*(.80+.066*grain-.24*ease((h-.79)*5.));
  vec3 stone=mix(ledge,plinth,ease(.5+(h-.56)*dx*.061));
  stone*=.79+.21*ease(screen/17.);
  result=mix(result,stone,ease(.5+cap*.62));
 }
 return mix(sceneColor,result,ease(.5+min(min(top,bottom),screen)*.55));
}

void main(){
 vec2 dim=vec2(1670.,939.375);
 vec2 viewport=dim*min(vec2(1.),vec2(aspect/(16./9.),(16./9.)/aspect));
 vec2 center=dim*.5+vec2((.211-.118*travel)*(dim.x-viewport.x),0.);
 vec2 pos=center+(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size-.5)*viewport;
 float p=travel,t=seconds,k=.155*p;
 float dx=pos.x+.5-vx+34.*p,dy=pos.y+1.-vy;
 float horizontal=max(-dy/175.,dy/123.);
float side=max(-dx/L,dx/R);
float floorDist=(dy+8.5)/(133.5-8.5*k);
float ceilingDist=(-dy+11.8)/(190.75-11.8*k);
float horizontalD=max(ceilingDist,floorDist);
float blend=ease((dx+141.)/345.);
horizontalD=horizontalD+(horizontal-horizontalD)*blend;
float d=max(max(side,horizontalD),1./(1.-k));
float f=1./(1.+k*d);
float x=vx+dx*f,y=vy+dy*f;
float wallX=x,wallY=y;
if(x>900.&&x<1176.&&y>334.&&y<596.){
 // Recessed reading area. Vertical returns meet the shelf at either end.
 float innerX=(x-1038.)/138., innerY=(y-465.)/131.;
 float depth=1.+.08*k*ease((596.-y)/19.);
 x=1038.+innerX*138.*depth;
 y=465.+innerY*131.*depth;
 x=clamp(x,900.,1175.); y=clamp(y,334.,596.);
}
float floorMask=ease((y-595.)/42.)*ease((x-875.+(y-597.)*.944)/45.)*ease((1215.+(y-598.)*1.73-x)/49.);
if(x>vx && y>597.){
 float by=(y-597.);
 float delta=.292*by*ease((x-vx)/210.);
 x-=delta;
}
vec3 c=roomAt(x,y);
if(wallY>582.&&wallY<608.&&wallX>898.&&wallX<1178.){
 float wt=ease((wallY-582.)/9.)*ease((608.-wallY)/8.)*ease((wallX-898.)/6.)*ease((1178.-wallX)/6.);
 vec3 filtered=(roomAt(x,y-.65)+roomAt(x,y+.65))*.5;
 c=mix(c,filtered,.52*wt);
}
if(wallX<875.){
 c=joinery(c,dx,dy,wallX,wallY,k);
 float detail=sat((870.-x)/300.)*(.16+.34*p);
 c+=clamp((c-(roomAt(x-1.18,y)+roomAt(x+1.18,y))*.5)*detail,vec3(-9.),vec3(9.));
}
if(y>600. && x>1190.){
 float ramp=ease((y-600.)/34.)*ease((x-1190.)/160.);
 vec3 fill=(roomAt(x-8.,y-1.)+roomAt(x+8.,y+1.)+roomAt(x-4.,y)+roomAt(x+4.,y))*.25;
 c=mix(c,fill,ramp*.49);
}
if(dx>211.)c=glass(dx,dy,k,t,c);
if(floorMask>.001){

 float u0=(x-vx)*216./(y-vy),v0=48500./(y-vy);
 float wind=.59*sin(.54*t+.020*u0+.026*v0)+.41*sin(.32*t-.027*u0+.014*v0);
 float breeze=.46*sin(.76*t+.053*u0+.12*v0+wind);
 vec3 grad=roomAt(x+1.3,y+.46)-roomAt(x-1.3,y-.46);
 vec3 delta=clamp(grad*(.33*wind+.10*breeze),vec3(-8.),vec3(8.));
 c+=(delta+vec3(1.,.93,.78)*(wind*3.5+breeze)*ease((c.y-110.)/100.))*floorMask;
}
if(dx>198.&&dy>dx*123./213.){
 float below=(dy-dx*123./213.)/(1.+k*dy/123.);
 c*=1.-.24*ease((dx*(1.-k)-R)/17.)*ease(1.-below/19.);
}

 vec2 edge=pos/dim-.5;
 c=mix(vec3(dot(c,vec3(.268,.618,.114))),c,.92);
 c=(c-119.)*1.018+vec3(119,120,121);
 pixel=vec4(c*(1.-.142*dot(edge,edge))/255.,1.);
}`;
function hardware(canvas,source,grove) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL2');
  const program=gl.createProgram();
  function shader(kind,str){
    const s=gl.createShader(kind);
    gl.shaderSource(s,str);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
  void main(){
    vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    gl_Position=vec4(2.*v-1.,0.,1.);
  }`);
  shader(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=n=>gl.getUniformLocation(program,n);
  [source,grove].forEach((im,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);

    gl.uniform1i(loc(['scene','grove'][i]),i);
  });
  const time=loc('seconds'),a=loc('travel'),sz=loc('size'),ratio=loc('aspect');
  return {draw(t,k,w,h){
    const opened=document.body.dataset.stage!=='portrait',cw=opened?window.innerWidth:w,ch=opened?Math.max(440,window.innerHeight):h;
    const scale=Math.min(2,Math.max(1.25,window.devicePixelRatio),3840/cw,2304/ch,Math.sqrt(3200000/(cw*ch)));
    const W=Math.round(cw*scale),H=Math.round(ch*scale);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
    gl.uniform1f(time,t);gl.uniform1f(a,k);gl.uniform1f(ratio,w/h);gl.uniform2f(sz,W,H);
    gl.drawArrays(gl.TRIANGLES,0,3);
  },release(){gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}

// Particle coordinates use the same field of view as the room.
// Wrap outside the frame so the light never runs out after the dolly stops.
function hash(x){
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))&65535)/65535;
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const wrap=(x,n)=>x-n*Math.floor(x/n);
const specks=Array.from({length:465},(_,i)=>({
 seed:hash(i+711),m:hash(i+160),phase:hash(i+46),depth:i%2?.57:.29,
 x:hash(i+103)*1860,y:hash(i+210)*1110
}));
function atmosphere(frame){
 const layer=document.createElement('canvas');
 layer.setAttribute('aria-hidden','true');
 frame.querySelector('canvas').after(layer);
 const ctx=layer.getContext('2d');
 const sprite=document.createElement('canvas');
 sprite.width=sprite.height=64;
 const ink=sprite.getContext('2d'),g=ink.createRadialGradient(32,32,0,32,32,32);
 for(let i=0;i<=32;i++){
   const d=(i/4)**2;
   g.addColorStop(i/32,'rgba(255,232,186,'+(.81*Math.exp(-d)+.117*Math.exp(-d/12))+')');
 }
 ink.fillStyle=g;ink.fillRect(0,0,64,64);
 return {draw(t,p,w,h){
   const scale=Math.min(2,window.devicePixelRatio||1,2048/w,1440/h);
   const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
   if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H}
   ctx.resetTransform();ctx.clearRect(0,0,W,H);
   const vw=Math.min(1670,939.375*w/h),vh=Math.min(939.375,1670*h/w);
   ctx.scale(W/vw,H/vh);
   ctx.translate(-(.711-.118*p)*(1670-vw),-(939.375-vh)/2);
   for(const a of specks){
     const z=1-.155*p*a.depth*2.54;
     const x=1002-34*p+(wrap(a.x-t*16.5*a.depth,1860)-1030-9*Math.sin(t*.49+43*a.m))/z;
     const y=475+(wrap(a.y+t*10.2*a.depth,1110)-610-7*Math.cos(t*.67+75*a.phase))/z;
     if(x< -20||x>1690||y< -20||y>960)continue;
     const mask=ease((x+.32*y-240)/1070)*(1-ease((y-580)/330));
     const power=.5+.5*Math.sin(t*(1.19+.72*a.m)+132*a.phase+.82*Math.sin(t*.78+72*a.seed));
     const alpha=(.11+.88*mask)*(.42+.58*ease((y-70)/175))*(.048+.89*power**3);
     if(alpha<.005)continue;
     const r=8*(.66+1.18*a.seed**2);
     ctx.globalAlpha=alpha;ctx.drawImage(sprite,x-r,y-r,2*r,2*r);
   }
 },release(){layer.remove()}};
}
// Low power fallback uses the composited opening frame, never the raw texture.
function software(canvas,poster){
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('Missing canvas');
 return {draw(t,p,w,h){
   const W=Math.ceil(w),H=Math.ceil(h);
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   const s=Math.max(W/1920,H/1080)*(1+.19*p);
   ctx.drawImage(poster,(W-1920*s)*(.711-.08*p),(H-1080*s)/2,1920*s,1080*s);
 },release(){}};
}
export function mountLibrary(motion){
  let canvas=document.querySelector('#campus-video');
  const frame=canvas.parentElement,button=document.querySelector('#video-toggle');
  const ac=new AbortController(),opts={signal:ac.signal};
  const dust=atmosphere(frame);
  let renderer,handle=0,active=true,dead=false,override=false;
  let prev=0,dirty=true;
  const stopped=()=>manuallyPaused||(motion.matches&&!override);
  function request(){
    if(dead||!renderer||handle||!active||document.hidden)return;
    handle=requestAnimationFrame(tick);
  }
  function tick(now){
    handle=0;
    if(dead||!active||document.hidden)return;
    const paused=stopped();
    if(!dirty&&paused){prev=0;return}
    const moving=elapsed<duration;
    if(!dirty&&document.body.dataset.stage!=='expanding'&&!moving&&prev&&now-prev<32){request();return}
    const dt=paused||!prev?0:Math.min(.12,(now-prev)*.001);
    prev=paused?0:now;
    total+=dt;
    elapsed=Math.min(duration,elapsed+dt);
    const r=.168,u=elapsed/duration,b=Math.min(u,1-u),m=b/r;
    const e=b<r?r*m*m*m*(1-.5*m)/(1-r):(b-r*.5)/(1-r);
    const k=u<.5?e:1-e;
    const box=frame.getBoundingClientRect();
    if(!box.width||!box.height)return;
    renderer.draw(total,k,box.width,box.height);
    dust.draw(total,k,box.width,box.height);
    // Reveal only a fully drawn frame, never the uncomposited source.
    if(!frame.hasAttribute('data-ready')){
      frame.setAttribute('data-ready','');
      button.disabled=false;
    }
    dirty=false;
    if(!paused)request();
  }
  function sync(){
    const freeze=stopped();
    button.title=freeze?'영상 재생':'영상 일시정지';
    button.setAttribute('aria-label',button.title);
    button.textContent=freeze?'▶':'Ⅱ';
    prev=0;dirty=true;request();
  }
  button.addEventListener('click',()=>{manuallyPaused=!stopped();override=!manuallyPaused;sync()},opts);
  motion.addEventListener('change',()=>{override=false;sync()},opts);
  document.addEventListener('visibilitychange',sync,opts);
  const obs=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync()});
  const res=new ResizeObserver(()=>{dirty=true;request()});
  obs.observe(frame);res.observe(frame);
  const dispose=()=>{
    dead=true;cancelAnimationFrame(handle);obs.disconnect();res.disconnect();ac.abort();dust.release();renderer?.release();
  };
  sync();
  const poster=frame.querySelector('img'),source=new Image(),grove=new Image();
  grove.src=new URL('./canopy.jpg',import.meta.url).href;
  source.src=new URL('./sunroom.jpg',import.meta.url).href;
  function posterOnly(){
    if(dead)return;
    button.hidden=true;
    canvas.hidden=true;
    poster.hidden=false;
  }
  function fallback(){
    if(dead)return;
    const fresh=canvas.cloneNode(false);
    canvas.replaceWith(fresh);canvas=fresh;
    if(!poster.naturalWidth){poster.decode().then(()=>{if(!dead)fallback()}).catch(posterOnly);return}
    try{renderer=software(canvas,poster);sync()}
    catch{posterOnly()}
  }
  Promise.all([source.decode(),grove.decode()]).then(()=>{
    if(dead)return;
    try{
      renderer=hardware(canvas,source,grove);
      canvas.addEventListener('webglcontextlost',fallback,{signal:ac.signal,once:true});
      sync();
    }catch(e){console.warn(e);fallback()}
  }).catch(()=>{if(!dead)poster.decode().then(()=>{if(!dead)fallback()}).catch(posterOnly)});
  return dispose;
}
