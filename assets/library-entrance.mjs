// The camera stops once, but the light and dust keep their own clock.
// Keep the clocks when returning to #intro within this document.
const duration=20;
let elapsed=0,total=0,manuallyPaused=false;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform float aspect;
out vec4 pixel;
uniform vec2 size;
uniform sampler2D scene;
uniform sampler2D titles;
uniform sampler2D shelves;
uniform float travel,seconds;
const vec2 dim=vec2(1672.,941.);
float hash(vec2 p){
 vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float band(float p,float l,float h){return smoothstep(l,l+3.,p)*(1.-smoothstep(h-3.,h,p));}
vec3 sampleScene(vec2 p){return textureLod(scene,p/dim,0.).rgb;}
float wave(vec2 v,float t){
 float theta=1.06*t+v.x*.077+v.y*.024+.42*sin(.83*t+v.y*.147);
 return .54*sin(theta)+.26*sin(theta*1.59+v.x*.11)+.2*sin(.85*t+v.y*.059);
}
float hull(float a,float b,float k){
 float v=max(k-abs(a-b),0.);
 return max(a,b)+v*v*.25/k;
}
float motes(vec2 q,float depth,float seed){
 float t=seconds;
 vec2 v=(q-vec2(1030.,471.)+vec2(121.*travel,0.))*(1.-depth*travel)+vec2(650.,430.);
 v+=vec2(5.5*t,-3.4*t)*depth*3.;
 vec2 grid=v/vec2(121.,106.)+seed;
 vec2 id=floor(grid);
 float r=hash(id),m=hash(id+14.2),f=hash(id+7.4);
 vec2 d=(fract(grid)-.5)*vec2(121.,106.)-(vec2(r,m)-.5)*76.;
 d+=vec2(9.*sin(t*.49+43.*m),7.*cos(t*.67+75.*r));
 float a=dot(d,d);
 float power=.5+.5*sin(t*(1.19+.72*m)+132.*r+.82*sin(t*.78+72.*f));
 float rad=.66+1.18*f*f;
 float mask=smoothstep(240.,1310.,q.x+.32*q.y)*(1.-smoothstep(580.,910.,q.y));
 return (.11+.88*mask)*(.42+.58*smoothstep(70.,245.,q.y))*(.048+.89*power*power*power)*(.81*exp(-a/(rad*rad))+.117*exp(-a/(12.*rad*rad)));
}
// Project the higher resolution bindings directly into the shelf bays.
// Each pair gives the horizontal extent, shelf height and spacing at both jambs.
vec3 bindings(vec2 p,vec3 base) {
 float x=p.x;
 vec2 bounds,level,pitch;
 float bay;
 if(x<229.){bounds=vec2(-313.,229.);bay=0.;}
 else if(x<532.){bounds=vec2(229.,532.);bay=1.;}
 else if(x<647.){bounds=vec2(532.,647.);bay=2.;}
 else if(x<726.){bounds=vec2(647.,726.);bay=3.;}
 else if(x<776.){bounds=vec2(726.,776.);bay=4.;}
 else if(x<811.){bounds=vec2(776.,811.);bay=5.;}
 else {bounds=vec2(811.,835.);bay=6.;}
 float along=(x-bounds.x)/(bounds.y-bounds.x);
 level=vec2(388.)+bounds*.096;
 pitch=(vec2(1003.)-bounds)*.314;
 float spacing=mix(pitch.x,pitch.y,along);
 float u=along*pitch.y/spacing;
 float row=(p.y-mix(level.x,level.y,along))/spacing;
 float index=floor(row);
 float v=fract(row);
 float pick=mod(bay*5.+index*7.+2.,18.);
 float strip=mod(pick,6.);
 float variant=floor(pick/6.);
 float overhang=min(u,1.-u);
 float s=clamp((u-.035)/.93,0.,1.);
 float start=strip<1.?23.:strip<2.?754.:strip<3.?38.:strip<4.?769.:strip<5.?22.:750.;
 float end=strip<1.?754.:strip<2.?1535.:strip<3.?769.:strip<4.?1535.:strip<5.?750.:1535.;
 float y0=strip<2.?2.:strip<4.?333.:672.;
 float y1=strip<2.?333.:strip<4.?672.:1015.;
 vec2 uv=vec2(mix(start+1.,end-1.,s),mix(y0,y1,v))/vec2(1536.,1024.);
 // Local derivatives prevent mipmap bleed between neighboring rows of the atlas.
 vec2 dx=vec2((end-start)*pitch.x*pitch.y/(spacing*spacing*(bounds.y-bounds.x)*.93*1536.),0.);
 vec2 dy=vec2(0.,(y1-y0)/(spacing*1024.));
 float slope=(level.x-level.y+row*(pitch.x-pitch.y))/(bounds.y-bounds.x);
 dx.y=dy.y*slope;
 vec2 gx=dx*dFdx(p.x)+dy*dFdx(p.y),gy=dx*dFdy(p.x)+dy*dFdy(p.y);
 float focus=1.01+smoothstep(755.,837.,x)*.54;
 gx*=focus;
 gy*=focus;
 vec3 paper=textureGrad(shelves,uv,gx,gy).rgb;
 vec2 small=vec2(1.,1./3.);
 float foil=textureGrad(titles,(uv+vec2(0.,variant))*small,gx*small,gy*small).r;
 float luma=dot(paper,vec3(.23,.65,.12));
 vec3 pigment=mix(vec3(.93,.82,.59),vec3(.115,.08,.044),smoothstep(.39,.60,luma));
 if(v>.81)pigment=vec3(.20,.14,.09);
 vec3 c=mix(paper,pigment,foil*.87);
 c=mix(c,vec3(dot(c,vec3(.27,.61,.12))),.17);
 float bounce=.92+.09*hash(vec2(index,bay));
 float shadow=.67+.33*smoothstep(.0,.23,v);
 shadow*=.62+.38*smoothstep(.025,.103,overhang);
 float lower=smoothstep(.957,.979,v)+1.-smoothstep(.01,.024,v);
 vec3 timber=vec3(.60,.35,.16)*(.81+paper.g*.50);
 c=mix(c*shadow,timber,lower);
 if(overhang<.041){
  float j=u<.5?u:u-1.;
  float grain=noise(vec2(x*4.,p.y*.035));
  float wood=.91+.14*grain+.09*sin(x*11.+.6*sin(p.y*.05));
  wood*=.68+.31*smoothstep(-.036,-.023,j)+.32*smoothstep(.013,.031,j);
  wood*=1.-.55*smoothstep(.032,.037,abs(j));
  vec3 beam=vec3(.54,.303,.142)*wood;
  c=mix(beam,c,smoothstep(.034,.040,overhang));
 }
 float spill=smoothstep(488.,755.,p.y)*(.27+.73*pow(.5+.5*sin(p.x*.065+p.y*.027),4.));
 float pool=exp(-pow(abs((p.y-725.+(p.x-627.)*.74)/51.),2.));
 spill+=pool*smoothstep(300.,700.,p.x)*(.83+.42*sin(p.x*.24));
 c*=1.-.14*smoothstep(742.,834.,p.x);
 c*=bounce*vec3(1.035,1.,.967);
 c+=vec3(.18,.132,.076)*spill;
 float ceiling=smoothstep(1.,6.,p.y-(x-659.)*1.378);
 float toe=1.-smoothstep(3.,3.052,row);
 if(row>=3.)c=vec3(.57,.324,.164)*(.94+.20*sin(x*.21)+spill*.48);
 return mix(base,c,ceiling*toe*(1.-smoothstep(833.,835.,x)));
}
vec3 shade(vec2 q){
 float t=seconds;
 float a=travel;
 vec2 vp=vec2(1020.,468.);
 vec2 slope=q-vp+vec2(121.*a,0.);
 float depth=hull(max(-slope.x/144.,slope.x/195.),max(-slope.y/232.,slope.y/154.),.16);
 float eye=.277*a;
 vec2 p=vp+slope/(1.+eye*hull(depth,1./(1.-eye),.37));
 vec3 c=sampleScene(p);
 vec3 adj=.25*(sampleScene(p+vec2(.84,0))+sampleScene(p-vec2(.84,0))+sampleScene(p+vec2(0,.84))+sampleScene(p-vec2(0,.84)));
 c+=clamp((c-adj)*(.5+.42*a),vec3(-.046),vec3(.049));
 if(p.x<835.)c=bindings(p,c);
 float pane=max(max(band(p.x,1536.,1612.),band(p.x,1647.,1673.)),max(band(p.x,1450.,1494.),band(p.x,1402.,1432.)));
 pane=max(pane,max(band(p.x,1314.,1328.),band(p.x,1346.,1358.)));
 pane*=1.-smoothstep(551.,591.,p.y);
 if(pane>.0){
  float w=wave(p,t);
  float leaf=smoothstep(.035,.12,c.g-c.b)*smoothstep(.31,.60,c.g)*(1.-smoothstep(.074,.172,c.r-c.g));
  float g=.5+.5*sin(t*.68+p.y*.064+.56*w);
  vec3 foliage=sampleScene(p+vec2(2.05*w+.5*sin(t*1.34+p.y*.06),.76*cos(t*1.27+p.x*.073)+.49*w));
  c=mix(c,foliage*(.96+.068*g+.041*w),leaf*pane*.85);
 }
 float floorArea=smoothstep(598.,668.,p.y)*smoothstep(5.,53.,p.x-875.+(p.y-594.)*.943)*(1.-smoothstep(-35.,-5.,p.x-1241.-(p.y-608.)*1.58));
 if(floorArea>.001){
  vec2 uv=vec2((p.x-1045.)/(p.y-468.),373./(p.y-468.))*192.;
  float w=wave(uv*1.12,t);
  float light=smoothstep(.56,.91,c.g);
  float flutter=noise(uv*.092+vec2(w*.55,.36*sin(t*1.4+uv.x*.09)));
  float flicker=(.047*w+.062*(flutter-.5))*(.21+.79*light);
  c+=vec3(1.,.92,.78)*flicker*floorArea;
 }
 float edge=dot((q-.5*dim)/dim,(q-.5*dim)/dim);
 float sun=exp(-dot((p-vec2(1430.,325.))/vec2(540.,416.),(p-vec2(1430.,325.))/vec2(540.,416.)));
 float mist=(.064+.011*sin(t*.74))*sun;
 c+=vec3(1.,.82,.58)*(1.-c)*mist;
 c=mix(c,vec3(dot(c,vec3(.25,.65,.1))),.086);
 c=(c-.43)*1.028+.43+vec3(.002,.011,.014)*(1.-smoothstep(.0,.54,c.g));
 c*=1.-.20*edge;
 return c;
}
vec3 render(vec2 xy){
 float ratio=aspect;
 vec2 viewport=dim*min(vec2(1.),vec2(ratio/(dim.x/dim.y),(dim.x/dim.y)/ratio));
 vec2 center=dim*.5+vec2((.211-.118*travel)*(dim.x-viewport.x),0.);
 vec2 p=center+(xy/size-.5)*viewport;
 vec3 c=shade(p);
 float dust=motes(p,.29,3.61)+motes(p,.57,7.09);
 return c+vec3(1.,.91,.73)*(1.-.54*c)*dust;
}

void main(){pixel=vec4(render(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)),1.);}`;

function hardware(canvas,source,type,books) {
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
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  [source,type,books].forEach((im,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    if(aniso&&i)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(loc(['scene','titles','shelves'][i]),i);
  });
  const time=loc('seconds'),a=loc('travel'),sz=loc('size'),ratio=loc('aspect');
  return {draw(t,k,w,h){
    const opened=document.body.dataset.stage!=='portrait',cw=opened?window.innerWidth:w,ch=opened?Math.max(440,window.innerHeight):h;
    const scale=Math.min(2,Math.max(1.25,window.devicePixelRatio),3840/cw,2304/ch,Math.sqrt(6500000/(cw*ch)));
    const W=Math.round(cw*scale),H=Math.round(ch*scale);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
    gl.uniform1f(time,t);gl.uniform1f(a,k);gl.uniform1f(ratio,w/h);gl.uniform2f(sz,W,H);
    gl.drawArrays(gl.TRIANGLES,0,3);
  },release(){gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}
// Keep the same bay and spine layout on devices without WebGL2.
function fallbackStacks(type,books){
  const tmp=document.createElement('canvas');
  tmp.width=1536;tmp.height=3072;
  const ink=tmp.getContext('2d',{willReadFrequently:true});
  ink.drawImage(type,0,0);
  const lines=ink.getImageData(0,0,1536,3072);
  ink.drawImage(books,0,0);
  const image=ink.getImageData(0,0,1536,1024).data;
  const pixels=lines.data;
  for(let i=0;i<pixels.length;i+=4){
    const j=i%image.length;
    const luma=.23*image[j]+.65*image[j+1]+.12*image[j+2];
    const alpha=pixels[i]*.87/255;
    const light=luma<121;
    for(let ch=0;ch<3;ch++){
      const pigment=light?231-ch*40:30-ch*8;
      pixels[i+ch]=(image[j+ch]*(1-alpha)+pigment*alpha)*(1-.026*ch);
    }
  }
  tmp.width=tmp.height=1;
  const joints=[-313,229,532,647,726,776,811,835];
  const strips=[[23,754,2,333],[754,1535,2,333],[38,769,333,672],[769,1535,333,672],[22,750,672,1015],[750,1535,672,1015]];
  return (x,y,out,i)=>{
    if(x>=835||y<(x-659)*1.378+3)return;
    const row=(y-388-x*.096)/((1003-x)*.314);
    if(row>=3)return;
    let bay=0;while(x>=joints[bay+1])bay++;
    const left=joints[bay],right=joints[bay+1];
    const u=(x-left)*(1003-right)/((right-left)*(1003-x));
    const edge=Math.min(u,1-u);
    const pick=(bay*5+Math.floor(row)*7+92)%18;
    const v=row-Math.floor(row);
    if(edge<.036||v>.973||v<.01){
      const f=edge<.036 ? .84+u*.19 : 1;
      out[i]=136*f;out[i+1]=78*f;out[i+2]=39*f;return;
    }
    const strip=strips[pick%6];
    const tx=strip[0]+1+(strip[1]-strip[0]-2)*(u-.035)/.93;
    const ty=strip[2]+v*(strip[3]-strip[2])+Math.floor(pick/6)*1024;
    const j=((tx|0)+(ty|0)*1536)*4,fx=tx%1,fy=ty%1;
    const shade=(.7+.3*Math.min(v*5,1))*(.63+.37*Math.min(edge*10,1));
    for(let c=0;c<3;c++){
      const n=j+c;
      out[i+c]=shade*((1-fy)*(pixels[n]*(1-fx)+pixels[n+4]*fx)+fy*(pixels[n+6144]*(1-fx)+pixels[n+6148]*fx));
    }
  };
}
function software(canvas,source,type,books) {
  const ctx=canvas.getContext('2d',{alpha:false}),buffer=document.createElement('canvas');
  buffer.width=1672;buffer.height=941;
  const b=buffer.getContext('2d',{willReadFrequently:true});
  b.drawImage(source,0,0);
  const paint=fallbackStacks(type,books);
  const data=b.getImageData(0,0,1672,941).data;
  const hull=(a,b,k)=>Math.max(a,b)+Math.max(k-Math.abs(a-b),0)**2*.25/k;
  let last=-1,frame,W=0,H=0,lastRatio;
  return {draw(t,k,w,h){
    const scale=Math.min(1.6,1920/w,1280/h,Math.sqrt(2073600/(w*h)));
    const width=Math.round(w*scale),height=Math.round(h*scale),aspect=w/h;
    if(!frame||width!==W||height!==H){
      canvas.width=W=width;canvas.height=H=height;
      frame=ctx.createImageData(W,H);frame.data.fill(255);last=-1;
    }
    const vx=Math.min(1672,941*aspect),vy=Math.min(941,1672/aspect);
    const ox=(1672-vx)*(.711-.118*k),oy=(941-vy)*.5;
    if(last!==k||lastRatio!==aspect){
      last=k;lastRatio=aspect;
      const out=frame.data, eye=.277*k, back=1/(1-eye);
      let i=0;
      for(let y=0;y<H;y++){
        const dy=oy+(y+.5)/H*vy-468,yd=Math.max(-dy/232,dy/154);
        for(let x=0;x<W;x++,i+=4){
          const dx=ox+(x+.5)/W*vx-1020+121*k;
          const d=1+eye*hull(hull(Math.max(-dx/144,dx/195),yd,.16),back,.37);
          const u=Math.max(0,Math.min(1670.99,1019.5+dx/d)),v=Math.max(0,Math.min(939.99,467.5+dy/d));
          const j=((u|0)+(v|0)*1672)*4,fu=u-(u|0),fv=v-(v|0);
          for(let c=0;c<3;c++){
            const n=j+c;
            out[i+c]=((1-fu)*data[n]+fu*data[n+4])*(1-fv)+((1-fu)*data[n+6688]+fu*data[n+6692])*fv;
          }
        }
      }
    }
    ctx.putImageData(frame,0,0);
    ctx.setTransform(W/vx,0,0,H/vy,-ox*W/vx,-oy*H/vy);
    for(let i=0;i<103;i++){
      const f=.5+.5*Math.sin(91*i),z=1-(.25+.3*f)*k;
      const x=1030-121*k+((i*1393.71+5000-t*(3+4*f))%1730-1030+10*Math.sin(i+t*.48))/z;
      const y=471+((i*513.39+t*(3+2*f))%1000-471+7*Math.cos(12*i+t*.53))/z;
      const g=ctx.createRadialGradient(x,y,0,x,y,4.5);
      g.addColorStop(0,'#fffae8');g.addColorStop(.34,'#fff2d34f');g.addColorStop(1,'#ffe3bd00');
      ctx.globalAlpha=(.45+.4*Math.sin(i*259+t*(1+f)))**2*Math.min(1,Math.max(.14,x/1020));
      ctx.fillStyle=g;ctx.fillRect(x-5,y-5,10,10);
    }
    ctx.globalAlpha=1;ctx.resetTransform();
  },release(){}};
}
export function mountLibrary(motion){
  let canvas=document.querySelector('#campus-video');
  const frame=canvas.parentElement,button=document.querySelector('#video-toggle');
  const ac=new AbortController(),opts={signal:ac.signal};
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
    const r=.16,x=Math.max(0,elapsed/duration);
    const k=x<r?x*x/(2*r*(1-r)):x>1-r?1-(1-x)**2/(2*r*(1-r)):(x-r*.5)/(1-r);
    const box=frame.getBoundingClientRect();
    renderer.draw(total,k,box.width,box.height);
    canvas.style.visibility='visible';dirty=false;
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
    dead=true;cancelAnimationFrame(handle);obs.disconnect();res.disconnect();ac.abort();renderer?.release();
  };
  sync();
  const source=frame.querySelector('img'),type=new Image(),books=new Image();
  type.src=new URL('./library-foil.png',import.meta.url).href;
  books.src=new URL('./library-bindings.png',import.meta.url).href;
  function fallback(){
    if(dead)return;
    const fresh=canvas.cloneNode(false);
    canvas.replaceWith(fresh);canvas=fresh;
    renderer=software(canvas,source,type,books);sync();
  }
  Promise.all([source.decode(),type.decode(),books.decode()]).then(()=>{
    if(dead)return;
    try{
      renderer=hardware(canvas,source,type,books);
      canvas.addEventListener('webglcontextlost',fallback,{signal:ac.signal,once:true});
      sync();
    }catch(e){console.warn(e);fallback()}
  }).catch(()=>{if(!dead){button.hidden=true;canvas.hidden=true}});
  return dispose;
}
