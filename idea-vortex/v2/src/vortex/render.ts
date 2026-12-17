import type { Mat4, PointerField, RenderCamera } from './types.js';
import { diagnostics } from "../diagnostics.js";
import { createParticleEngine } from "./engine.js";
import { persp, look, mul, model } from "./projection.js";

export function createWebGLRenderer(isM: boolean) {
  var NP = isM? 1000 : 5600;
  var cv=document.querySelector<HTMLCanvasElement>('#cv');
  var opts={alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'high-performance'};
  var gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try{ gl=cv.getContext('webgl2',opts) as WebGL2RenderingContext | null; }catch(e){}
  if(!gl){ try{ gl=cv.getContext('webgl',opts) as WebGLRenderingContext | null; }catch(e){} }
  if(!gl){ try{ gl=cv.getContext('experimental-webgl',opts) as WebGLRenderingContext | null; }catch(e){} }
  if(!gl) return null;
  cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); if(diagnostics.__onVXLost) diagnostics.__onVXLost(); },false);
  var IS2 = typeof WebGL2RenderingContext!=='undefined' && gl instanceof WebGL2RenderingContext;
  var inst: ANGLE_instanced_arrays | null = null;
  if(!IS2){
    inst=gl.getExtension('ANGLE_instanced_arrays');
    if(!inst) return null;
  }
  function setDiv(loc: number, d: number){ if(IS2) (gl as WebGL2RenderingContext).vertexAttribDivisor(loc,d); else inst.vertexAttribDivisorANGLE(loc,d); }
  function drawInst(mode: number, first: number, count: number, n: number){ if(IS2) (gl as WebGL2RenderingContext).drawArraysInstanced(mode,first,count,n); else inst.drawArraysInstancedANGLE(mode,first,count,n); }

  function sh(type: number, src: string){
    var s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){ throw new Error('shader: '+gl.getShaderInfoLog(s)); }
    return s;
  }
  function prog(vs: string, fs: string){
    var p=gl.createProgram();
    gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));
    gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error('link: '+gl.getProgramInfoLog(p));
    var o={p:p,u:{} as Record<string, WebGLUniformLocation | null>,a:{} as Record<string, number>};
    var na=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);
    for(var i=0;i<na;i++){ var ai=gl.getActiveAttrib(p,i); o.a[ai.name]=gl.getAttribLocation(p,ai.name); }
    var nu=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
    for(var j=0;j<nu;j++){ var ui=gl.getActiveUniform(p,j); o.u[ui.name]=gl.getUniformLocation(p,ui.name); }
    return o;
  }

  /* ---- streak program ---- */
  var pStreak=prog(
    'attribute vec3 a_head;attribute vec3 a_mid;attribute vec3 a_tail;'+
    'attribute float a_alpha;attribute float a_lime;attribute float a_w;attribute vec2 a_corner;'+
    'uniform mat4 u_vp;uniform mat4 u_model;uniform vec2 u_res;'+
    'varying float v_a;varying float v_l;varying float v_s;varying float v_y;'+
    'void main(){'+
      'v_a=0.0;v_l=a_lime;v_s=a_corner.x;v_y=a_corner.y;'+
      'vec4 h=u_vp*u_model*vec4(a_head,1.0);'+
      'vec4 m=u_vp*u_model*vec4(a_mid,1.0);'+
      'vec4 t=u_vp*u_model*vec4(a_tail,1.0);'+
      'if(h.w<0.06||m.w<0.06||t.w<0.06){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}'+
      'vec2 hs=h.xy/h.w*0.5*u_res;'+
      'vec2 ms=m.xy/m.w*0.5*u_res;'+
      'vec2 ts=t.xy/t.w*0.5*u_res;'+
      'float al=a_corner.y;'+
      'vec4 A;vec4 B;vec2 d;float k;'+
      'if(al<0.5){A=t;B=m;k=al*2.0;d=ms-ts;}else{A=m;B=h;k=(al-0.5)*2.0;d=hs-ms;}'+
      'float L=length(d);'+
      'vec2 dir=L>0.0001?d/L:vec2(0.0,1.0);'+
      'vec2 nrm=vec2(-dir.y,dir.x);'+
      'vec4 base=mix(A,B,k);'+
      'vec2 off=nrm*(a_corner.x*a_w)+dir*((k*2.0-1.0)*a_w*0.45);'+
      'base.xy+=off/(0.5*u_res)*base.w;'+
      'gl_Position=base;v_a=a_alpha;'+
    '}',
    'precision mediump float;'+
    'varying float v_a;varying float v_l;varying float v_s;varying float v_y;'+
    'uniform vec3 u_paper;uniform vec3 u_lime;'+
    'void main(){'+
      'float e=1.0-abs(v_s);'+
      'float a=v_a*smoothstep(0.0,0.55,e)*(0.05+0.95*v_y*v_y);'+
      'if(a<=0.002)discard;'+
      'vec3 c=mix(u_paper,u_lime,v_l);'+
      'gl_FragColor=vec4(c*a,a);'+
    '}'
  );

  /* ---- fullscreen quad program ---- */
  var pQuad=prog(
    'attribute vec2 a_p;varying vec2 v_uv;'+
    'void main(){v_uv=a_p*0.5+0.5;gl_Position=vec4(a_p,0.0,1.0);}',
    'precision mediump float;'+
    'varying vec2 v_uv;'+
    'uniform sampler2D u_tex;uniform sampler2D u_glow;'+
    'uniform vec2 u_dir;uniform float u_mode;'+
    'uniform float u_glowAmt;uniform vec2 u_light;uniform float u_lightAmt;'+
    'uniform float u_aspect;uniform float u_expo;uniform float u_flash;uniform float u_grain;'+
    'float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}'+
    'void main(){'+
      'vec3 c;'+
      'if(u_mode<0.5){'+
        'c=texture2D(u_tex,v_uv).rgb;'+
      '}else if(u_mode<1.5){'+
        'c=texture2D(u_tex,v_uv).rgb*0.2270;'+
        'c+=texture2D(u_tex,v_uv+u_dir*1.3846).rgb*0.3162;'+
        'c+=texture2D(u_tex,v_uv-u_dir*1.3846).rgb*0.3162;'+
        'c+=texture2D(u_tex,v_uv+u_dir*3.2308).rgb*0.0702;'+
        'c+=texture2D(u_tex,v_uv-u_dir*3.2308).rgb*0.0702;'+
      '}else if(u_mode>2.5){'+
        'c=vec3(v_uv,0.6);'+
      '}else{'+
        'c=texture2D(u_tex,v_uv).rgb*u_expo;'+
        'c+=texture2D(u_glow,v_uv).rgb*u_glowAmt;'+
        'float d=length((v_uv-u_light)*vec2(u_aspect,1.0));'+
        'c+=vec3(0.788,1.0,0.239)*u_lightAmt*exp(-d*d*7.0);'+
        'c+=vec3(0.788,1.0,0.239)*u_flash*(0.35+0.65*exp(-d*d*2.2));'+
        'float vg=smoothstep(0.40,1.02,length((v_uv-0.5)*vec2(u_aspect,1.0)));'+
        'c*=1.0-0.60*vg;'+
        'c+=(hash(v_uv*vec2(1920.0,1080.0))-0.5)*u_grain;'+
      '}'+
      'gl_FragColor=vec4(c,1.0);'+
    '}'
  );

  /* ---- haze point program ---- */
  var pPoint=prog(
    'attribute vec3 a_head;attribute float a_alpha;attribute float a_lime;attribute float a_w;'+
    'uniform mat4 u_vp;uniform mat4 u_model;uniform vec2 u_res;uniform float u_pscale;'+
    'varying float v_a;varying float v_l;'+
    'void main(){'+
      'v_a=0.0;v_l=a_lime;'+
      'vec4 p=u_vp*u_model*vec4(a_head,1.0);'+
      'if(p.w<0.06||a_alpha<=0.001){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}'+
      'gl_Position=p;'+
      'gl_PointSize=clamp(a_w*u_pscale,2.0,44.0);'+
      'v_a=a_alpha;'+
    '}',
    'precision mediump float;'+
    'varying float v_a;varying float v_l;'+
    'uniform vec3 u_paper;uniform vec3 u_lime;'+
    'void main(){'+
      'vec2 q=gl_PointCoord-0.5;float d=length(q)*2.0;'+
      'if(d>1.0)discard;'+
      'float f=1.0-d;f*=f;'+
      'float a=v_a*f;'+
      'if(a<=0.002)discard;'+
      'vec3 c=mix(u_paper,u_lime,v_l);'+
      'gl_FragColor=vec4(c*a,a);'+
    '}'
  );

  /* ---- buffers ---- */
  var quadBuf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 1,-1, -1,1, 1,1]),gl.STATIC_DRAW);

  var cornerBuf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,cornerBuf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,0, 1,0, -1,0.5, 1,0.5, -1,1, 1,1]),gl.STATIC_DRAW);

  function dyn(n: number){ var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,n*4,gl.DYNAMIC_DRAW); return b; }
  var bHead=dyn(NP*3*4), bMid=dyn(NP*3*4), bTail=dyn(NP*3*4), bAlpha=dyn(NP*4), bLime=dyn(NP*4), bW=dyn(NP*4);
  var bHaze=dyn(NP*4);

  /* ---- targets ---- */
  var fbA: ReturnType<typeof mkFB> | null = null, fbB: typeof fbA = null, fbC: typeof fbA = null;
  var txA: WebGLTexture | null = null, txB: typeof txA = null, txC: typeof txA = null;
  var TW=1,TH=1,HW=1,HH=1;
  function mkFB(w: number, h: number){
    var tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    var fb=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {fb:fb,tex:tex};
  }
  function resize(){
    var DPR=isM?Math.min(1.25, devicePixelRatio||1):Math.min(2, devicePixelRatio||1);
    var sc=isM?0.85:1.0;
    TW=Math.max(2,Math.floor(innerWidth*DPR*sc)); TH=Math.max(2,Math.floor(innerHeight*DPR*sc));
    cv.width=TW; cv.height=TH;
    HW=Math.max(2,Math.floor(TW/2)); HH=Math.max(2,Math.floor(TH/2));
    if(fbA){ gl.deleteFramebuffer(fbA.fb); gl.deleteTexture(fbA.tex); }
    if(fbB){ gl.deleteFramebuffer(fbB.fb); gl.deleteTexture(fbB.tex); }
    if(fbC){ gl.deleteFramebuffer(fbC.fb); gl.deleteTexture(fbC.tex); }
    fbA=mkFB(TW,TH); fbB=mkFB(HW,HH); fbC=mkFB(HW,HH);
    txA=fbA.tex; txB=fbB.tex; txC=fbC.tex;
  }
  resize();
  addEventListener('resize',function(){ resize(); });

  /* ---- matrices ---- */
  var VP=new Float32Array(16), PJ=new Float32Array(16), VW=new Float32Array(16), MD=new Float32Array(16);

  var { HEAD, MID, TAIL, AL, LM, WD, HZB, step, px, py, pz } = createParticleEngine({ isM, NP });

  function draw(cam: RenderCamera, mdl: Mat4, flash: number, lightAmt: number, expo: number, lightUV: number[]){
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbA.fb);
    gl.viewport(0,0,TW,TH);
    gl.clearColor(0.043,0.043,0.047,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);

    gl.useProgram(pStreak.p);
    gl.bindBuffer(gl.ARRAY_BUFFER,cornerBuf);
    var lc=gl.getAttribLocation(pStreak.p,'a_corner');
    gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc,2,gl.FLOAT,false,0,0); setDiv(lc,0);
    var a1=pStreak.a;
    gl.bindBuffer(gl.ARRAY_BUFFER,bHead); gl.enableVertexAttribArray(a1.a_head); gl.vertexAttribPointer(a1.a_head,3,gl.FLOAT,false,0,0); setDiv(a1.a_head,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bMid); gl.enableVertexAttribArray(a1.a_mid); gl.vertexAttribPointer(a1.a_mid,3,gl.FLOAT,false,0,0); setDiv(a1.a_mid,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bTail); gl.enableVertexAttribArray(a1.a_tail); gl.vertexAttribPointer(a1.a_tail,3,gl.FLOAT,false,0,0); setDiv(a1.a_tail,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bAlpha); gl.enableVertexAttribArray(a1.a_alpha); gl.vertexAttribPointer(a1.a_alpha,1,gl.FLOAT,false,0,0); setDiv(a1.a_alpha,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bLime); gl.enableVertexAttribArray(a1.a_lime); gl.vertexAttribPointer(a1.a_lime,1,gl.FLOAT,false,0,0); setDiv(a1.a_lime,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bW); gl.enableVertexAttribArray(a1.a_w); gl.vertexAttribPointer(a1.a_w,1,gl.FLOAT,false,0,0); setDiv(a1.a_w,1);
    gl.uniformMatrix4fv(pStreak.u.u_vp,false,VP);
    gl.uniformMatrix4fv(pStreak.u.u_model,false,MD);
    gl.uniform2f(pStreak.u.u_res,TW,TH);
    gl.uniform3f(pStreak.u.u_paper,0.957,0.953,0.937);
    gl.uniform3f(pStreak.u.u_lime,0.788,1.0,0.239);
    drawInst(gl.TRIANGLE_STRIP,0,6,NP);

    /* soft haze points: the liquid body */
    gl.useProgram(pPoint.p);
    var a2=pPoint.a;
    gl.bindBuffer(gl.ARRAY_BUFFER,bHead); gl.enableVertexAttribArray(a2.a_head); gl.vertexAttribPointer(a2.a_head,3,gl.FLOAT,false,0,0); setDiv(a2.a_head,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bHaze); gl.enableVertexAttribArray(a2.a_alpha); gl.vertexAttribPointer(a2.a_alpha,1,gl.FLOAT,false,0,0); setDiv(a2.a_alpha,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bLime); gl.enableVertexAttribArray(a2.a_lime); gl.vertexAttribPointer(a2.a_lime,1,gl.FLOAT,false,0,0); setDiv(a2.a_lime,1);
    gl.bindBuffer(gl.ARRAY_BUFFER,bW); gl.enableVertexAttribArray(a2.a_w); gl.vertexAttribPointer(a2.a_w,1,gl.FLOAT,false,0,0); setDiv(a2.a_w,1);
    gl.uniformMatrix4fv(pPoint.u.u_vp,false,VP);
    gl.uniformMatrix4fv(pPoint.u.u_model,false,MD);
    gl.uniform2f(pPoint.u.u_res,TW,TH);
    gl.uniform1f(pPoint.u.u_pscale,isM?1.6:2.1);
    gl.uniform3f(pPoint.u.u_paper,0.957,0.953,0.937);
    gl.uniform3f(pPoint.u.u_lime,0.788,1.0,0.239);
    drawInst(gl.POINTS,0,1,NP);

    /* bloom: downsample + blur */
    gl.disable(gl.BLEND);
    gl.useProgram(pQuad.p);
    gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
    var lp=pQuad.a.a_p;
    gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0); setDiv(lp,0);
    gl.uniform1f(pQuad.u.u_grain,0.0);
    gl.uniform2f(pQuad.u.u_light,0.5,0.5);
    gl.uniform1f(pQuad.u.u_lightAmt,0.0);
    gl.uniform1f(pQuad.u.u_flash,0.0);
    gl.uniform1f(pQuad.u.u_glowAmt,0.0);
    gl.uniform1f(pQuad.u.u_expo,1.0);

    gl.bindFramebuffer(gl.FRAMEBUFFER,fbB.fb);
    gl.viewport(0,0,HW,HH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,txA);
    gl.uniform1i(pQuad.u.u_tex,0);
    gl.uniform1f(pQuad.u.u_mode,0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);

    if(!isM){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbC.fb);
      gl.bindTexture(gl.TEXTURE_2D,txB);
      gl.uniform1f(pQuad.u.u_mode,1.0);
      gl.uniform2f(pQuad.u.u_dir,1.0/HW,0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);

      gl.bindFramebuffer(gl.FRAMEBUFFER,fbB.fb);
      gl.bindTexture(gl.TEXTURE_2D,txC);
      gl.uniform2f(pQuad.u.u_dir,0.0,1.0/HH);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }

    /* composite */
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,TW,TH);
    gl.bindTexture(gl.TEXTURE_2D,txA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,txB);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(pQuad.u.u_tex,0);
    gl.uniform1i(pQuad.u.u_glow,1);
    gl.uniform1f(pQuad.u.u_mode,2.0);
    gl.uniform1f(pQuad.u.u_glowAmt,isM?1.00:1.45);
    gl.uniform1f(pQuad.u.u_aspect,TW/TH);
    gl.uniform1f(pQuad.u.u_expo,expo);
    gl.uniform1f(pQuad.u.u_flash,flash);
    gl.uniform1f(pQuad.u.u_grain,0.035);
    gl.uniform2f(pQuad.u.u_light,lightUV[0],lightUV[1]);
    gl.uniform1f(pQuad.u.u_lightAmt,lightAmt);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,null);
  }

  return {
    gl:gl,
    upload:function(){
      gl.bindBuffer(gl.ARRAY_BUFFER,bHead); gl.bufferSubData(gl.ARRAY_BUFFER,0,HEAD);
      gl.bindBuffer(gl.ARRAY_BUFFER,bMid); gl.bufferSubData(gl.ARRAY_BUFFER,0,MID);
      gl.bindBuffer(gl.ARRAY_BUFFER,bTail); gl.bufferSubData(gl.ARRAY_BUFFER,0,TAIL);
      gl.bindBuffer(gl.ARRAY_BUFFER,bAlpha); gl.bufferSubData(gl.ARRAY_BUFFER,0,AL);
      gl.bindBuffer(gl.ARRAY_BUFFER,bLime); gl.bufferSubData(gl.ARRAY_BUFFER,0,LM);
      gl.bindBuffer(gl.ARRAY_BUFFER,bW); gl.bufferSubData(gl.ARRAY_BUFFER,0,WD);
      gl.bindBuffer(gl.ARRAY_BUFFER,bHaze); gl.bufferSubData(gl.ARRAY_BUFFER,0,HZB);
    },
    step:function(dt: number, T: number, en: number, lm: number, cam: RenderCamera, px2: number, py2: number, pz2: number, pp: number, fld: PointerField | null){
      step(dt,T,en,lm,cam,px2,py2,pz2,pp,fld,TH); },
    draw:function(cam: RenderCamera, flash: number, light: number, expo: number){
      persp(PJ,cam.fov*Math.PI/180,TW/TH,0.08,220);
      look(VW,cam.cx,cam.cy,cam.cz,cam.lx,cam.ly,cam.lz,0,1,0);
      mul(VP,PJ,VW);
      model(MD,1.0+0.09*cam.en,1.0+0.05*cam.en,cam.tx,cam.tz);
      diagnostics.__VP=VP.slice?VP.slice(0):Array.prototype.slice.call(VP);
      diagnostics.__MD=Array.prototype.slice.call(MD);
      var wx=0,wy=-2.6,wz=0;
      var cxp=VP[0]*wx+VP[4]*wy+VP[8]*wz+VP[12];
      var cyp=VP[1]*wx+VP[5]*wy+VP[9]*wz+VP[13];
      var cwp=VP[3]*wx+VP[7]*wy+VP[11]*wz+VP[15];
      var lu=[0.5,0.5];
      if(cwp>0.05){ lu[0]=cxp/cwp*0.5+0.5; lu[1]=cyp/cwp*0.5+0.5; }
      if(lu[0]<-0.4||lu[0]>1.4||lu[1]<-0.4||lu[1]>1.4){ lu[0]=0.5; lu[1]=0.55; }
      draw(cam,MD,flash,light,expo,lu);
    },
    NP:NP,
    probe3:function(){
      try{
        var w=32,h=32,a=new Uint8Array(w*h*4),out=[];
        var pts=[[0.50,0.50],[0.50,0.26],[0.50,0.74],[0.30,0.38],[0.70,0.38]];
        function mxOf(){ var m=0; for(var i=0;i<a.length;i+=4){ if(a[i]>m)m=a[i]; if(a[i+1]>m)m=a[i+1]; if(a[i+2]>m)m=a[i+2]; } return m; }
        for(var q=0;q<pts.length;q++){
          var px=Math.max(0,Math.min(TW-w,Math.floor(TW*pts[q][0]-w/2)));
          var py=Math.max(0,Math.min(TH-h,Math.floor(TH*pts[q][1]-h/2)));
          gl.bindFramebuffer(gl.FRAMEBUFFER,fbA.fb);
          gl.readPixels(px,py,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
          var m1=mxOf();
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);
          gl.readPixels(px,py,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
          var m2=mxOf();
          out.push(m1>m2?m1:m2);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        return out;
      }catch(e){ return null; }
    },
    probe:function(){
      try{
        var w=16,h=16,a=new Uint8Array(w*h*4);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.readPixels(Math.max(0,Math.floor(TW/2)-8),Math.max(0,Math.floor(TH/2)-8),w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
        var mx=0; for(var i=0;i<a.length;i+=4){ if(a[i]>mx)mx=a[i]; if(a[i+1]>mx)mx=a[i+1]; if(a[i+2]>mx)mx=a[i+2]; }
        return mx;
      }catch(e){ return -1; }
    },
    _dbg:{
      fbStatus:function(){ gl.bindFramebuffer(gl.FRAMEBUFFER,fbA.fb); var st=gl.checkFramebufferStatus(gl.FRAMEBUFFER); gl.bindFramebuffer(gl.FRAMEBUFFER,null); return st; },
      err:function(){ return gl.getError(); },
      info:function(){ return {tw:TW,th:TH,vp:Array.from(gl.getParameter(gl.VIEWPORT)),err:gl.getError()}; },
      readPix:function(){ gl.bindFramebuffer(gl.FRAMEBUFFER,fbA.fb); var a=new Uint8Array(4*400); gl.readPixels(Math.floor(TW/2)-10,Math.floor(TH/2)-10,20,20,gl.RGBA,gl.UNSIGNED_BYTE,a); var s=0; for(var i=0;i<a.length;i++)s+=a[i]; gl.bindFramebuffer(gl.FRAMEBUFFER,null); return s; },
      sample:function(){ var out=[]; for(var i=0;i<NP;i+=Math.floor(NP/8)){ out.push([+px[i].toFixed(2),+py[i].toFixed(2),+pz[i].toFixed(2),+AL[i].toFixed(2),+WD[i].toFixed(2)]); } return out; },
      clearGreen:function(){ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,TW,TH); gl.clearColor(0,1,0,1); gl.clear(gl.COLOR_BUFFER_BIT); },
      uvtest:function(){ diagnostics.__vx._dbg.copy(3); },
      copy:function(mode: number){ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,TW,TH); gl.disable(gl.BLEND); gl.useProgram(pQuad.p); gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf); var lp=pQuad.a.a_p; gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0); setDiv(lp,0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,txA); gl.uniform1i(pQuad.u.u_tex,0); gl.uniform1f(pQuad.u.u_mode,mode||0.0); gl.uniform2f(pQuad.u.u_dir,0,0); gl.uniform1f(pQuad.u.u_glowAmt,0); gl.uniform1f(pQuad.u.u_lightAmt,0); gl.uniform1f(pQuad.u.u_flash,0); gl.uniform1f(pQuad.u.u_grain,0); gl.uniform1f(pQuad.u.u_expo,1); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); return gl.getError(); },
      progs:function(){ return {sk:Object.keys(pStreak.a),skU:Object.keys(pStreak.u),q:Object.keys(pQuad.a),qU:Object.keys(pQuad.u)}; }
    }
  };
}
