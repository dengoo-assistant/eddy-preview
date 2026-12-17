import { getHoldBoost } from '../hero/hold-and-morph.js';
import type { createHero } from '../hero.js';
import type { RenderCamera, SectionPose } from './types.js';

interface SceneOptions {
  sceneEl: HTMLElement;
  isM: boolean;
  FF: boolean;
  reduce: boolean;
  STATS: boolean;
  hero: () => ReturnType<typeof createHero>;
  onScrollUI: () => void;
}

import { diagnostics } from "../diagnostics.js";
import { createCamera, INTRO_END } from "./camera.js";
import { createFallback } from "./fallback.js";
import { createWebGLRenderer } from "./render.js";
import { YMIN } from "./engine.js";

export function createVortexScene({ sceneEl, isM, FF, reduce, STATS, hero, onScrollUI }: SceneOptions) {
  /* per-section staging: 0 hero, 1 studio, 2 capabilities, 3 work, 4 process, 5 stack, 6 why, 7 contact */
  var SEC=[
    {d:20.5,e:0.14,tx: 0.00,tz: 0.00,en:0.10,lm:0.10},
    {d:15.0,e:0.34,tx: 0.12,tz:-0.06,en:0.16,lm:0.17},
    {d:13.0,e:0.50,tx:-0.16,tz: 0.09,en:0.28,lm:0.27},
    {d:16.5,e:0.10,tx: 0.07,tz:-0.12,en:0.19,lm:0.14},
    {d:12.0,e:0.26,tx: 0.22,tz:-0.07,en:0.38,lm:0.32},
    {d:15.5,e:0.46,tx:-0.09,tz: 0.13,en:0.14,lm:0.12},
    {d:22.0,e:0.55,tx: 0.04,tz: 0.00,en:0.06,lm:0.06},
    {d:14.5,e:0.20,tx: 0.15,tz:-0.10,en:0.23,lm:0.25}
  ];
  var cur: SectionPose = {d:20.5,e:0.14,tx:0,tz:0,en:0.10,lm:0.10};
  var tgt=SEC[0];

  /* ================================================================
     WebGL
     ================================================================ */
  var GLQ=location.search;
  var GLFORCE = /[?&]gl=1\b/.test(GLQ) ? 1 : (/[?&]gl=0\b/.test(GLQ) ? 0 : -1);
  var USEVIDEO = isM && GLFORCE===-1;
  var VX = (GLFORCE===0 || USEVIDEO) ? null : (function(){ try{ return createWebGLRenderer(isM); }catch(e){ diagnostics.__vxErr=String(e&&e.stack||e); return null; } })();
  diagnostics.__vxPath = VX ? '3d' : (USEVIDEO ? 'video' : '2d');
  diagnostics.__vxWhy = USEVIDEO ? 'mobile-loop' : (GLFORCE===0 ? 'forced-gl0' : (VX ? 'ok' : (diagnostics.__vxErr?'shader':'nogl')));
  var sceneDead=false, frameNo=0;
  var FB: ReturnType<typeof createFallback> | null = null;
  if(VX){ diagnostics.__vx=VX; }
  FB = (VX || USEVIDEO) ? null : createFallback(isM);
  var VIDEL: HTMLVideoElement | null = null;
  if(USEVIDEO){
    VIDEL=document.createElement('video');
    VIDEL.muted=true; VIDEL.defaultMuted=true; VIDEL.autoplay=true; VIDEL.loop=true;
    VIDEL.setAttribute('muted',''); VIDEL.setAttribute('playsinline',''); VIDEL.setAttribute('webkit-playsinline','');
    VIDEL.setAttribute('preload','auto'); VIDEL.setAttribute('aria-hidden','true');
    VIDEL.poster=new URL('../../../poster.jpg', import.meta.url).href;
    VIDEL.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;opacity:0;transition:opacity .9s ease;pointer-events:none';
    var vs1=document.createElement('source'); vs1.src=new URL('../../../loop.webm', import.meta.url).href; vs1.type='video/webm';
    var vs2=document.createElement('source'); vs2.src=new URL('../../../loop.mp4', import.meta.url).href; vs2.type='video/mp4';
    VIDEL.appendChild(vs1); VIDEL.appendChild(vs2);
    var vhost=document.getElementById('scene')||document.body;
    vhost.insertBefore(VIDEL,vhost.firstChild);
    VIDEL.addEventListener('error',function(){ dropScene('video-error'); },true);
    VIDEL.addEventListener('loadeddata',function(){ VIDEL.style.opacity='1'; });
    try{ var vp=VIDEL.play(); if(vp&&vp.catch) vp.catch(function(){}); }catch(e){}
  }
  function dropScene(why: string){
    if(sceneDead || GLFORCE===1) return;
    sceneDead=true;
    diagnostics.__vxPath='2d'; diagnostics.__vxWhy=why||'blank';
    try{ console.log('[vortex] 2d fallback: '+(why||'blank')); }catch(e){}
    try{ diagnostics.__vx=null; }catch(e){}
    VX=null;
    if(VIDEL){ try{ VIDEL.pause(); if(VIDEL.parentNode) VIDEL.parentNode.removeChild(VIDEL); }catch(e){} VIDEL=null; }
    if(!FB) FB=createFallback(isM);
    document.body.classList.add('novx');
  }
  diagnostics.__onVXLost=function(){ dropScene('context-lost'); };

  var introT=0, introDone=false, started=false;
  var energy=0.10, kick=0, pulse=0, pulseY=0;
  var T=0, lastT=performance.now(), raf=0;

  const camera = createCamera(isM);

  var FREEZE=false;
  diagnostics.__vxFreeze=function(v?: boolean){ FREEZE=(v!==false); };
  diagnostics.__halt=function(){ cancelAnimationFrame(raf); };
  function frame(now: number){
    raf=requestAnimationFrame(frame);
    var raw=(now-lastT)/1000; if(raw>0.3)raw=0.3;
    var dt=Math.min(0.05,raw); lastT=now;
    if(document.hidden) return;
    if(FREEZE) dt=0;
    diagnostics.__vxState={introT:introT,introDone:introDone,fps:diagnostics.__fps||0,sec:curSec};
    T+=dt;
    fpsAcc+=dt; fpsN++; if(fpsAcc>0.5){ diagnostics.__fps=Math.round(fpsN/fpsAcc); fpsAcc=0; fpsN=0; if(statsEl) statsEl.textContent=diagnostics.__fps+' fps / '+NPd+' streaks'; }

    /* energy */
    kick*=Math.exp(-dt*2.3);
    pulse*=Math.exp(-dt*2.0);
    if(pulse>0.001) pulseY+=dt*11.0;
    var enT=cur.en+kick*0.75+pulse*0.55+getHoldBoost();
    energy+=(enT-energy)*Math.min(1,dt*(enT>energy?4.2:1.7));

    /* section easing */
    cur.d+=(tgt.d-cur.d)*Math.min(1,dt*1.5);
    cur.e+=(tgt.e-cur.e)*Math.min(1,dt*1.5);
    cur.tx+=(tgt.tx-cur.tx)*Math.min(1,dt*1.2);
    cur.tz+=(tgt.tz-cur.tz)*Math.min(1,dt*1.2);
    cur.en+=(tgt.en-cur.en)*Math.min(1,dt*1.5);
    cur.lm+=(tgt.lm-cur.lm)*Math.min(1,dt*1.5);

    var cam: RenderCamera, flash=0, expo=1.0;
    if(!introDone){
      introT+=raw;
      if(introT>=0.35 && !hero().isShown()) hero().show();
      if(introT>=INTRO_END) introDone=true;
      var ic=camera.introCam(Math.min(introT,INTRO_END));
      cam={cx:ic.cx,cy:ic.cy,cz:ic.cz,lx:ic.lx,ly:ic.ly,lz:ic.lz,fov:ic.fov,en:energy,tx:cur.tx,tz:cur.tz};
      flash=ic.flash;
      expo=1.0+ic.flash*0.55;
      if(introT>4.9 && introT<5.6) flash*=0.55;
    } else {
      cam=Object.assign(camera.sectionCam(cur,T), { en: energy, tx: cur.tx, tz: cur.tz });
    }

    const { ptrX, ptrY, ptrZ, ptrPow, ptrField } = camera.updatePointer(cam,dt,introDone,!!VX);
    if(VX && !sceneDead){
      var t0=performance.now();
      VX.step(dt,T,energy,cur.lm,cam,ptrX,ptrY,ptrZ,ptrPow,ptrField);
      VX.upload();
      var cpuMs=performance.now()-t0;
      diagnostics.__cpu=(diagnostics.__cpu?diagnostics.__cpu*0.9:0)+cpuMs*0.1;
      var lightAmt=(0.10+energy*0.26)*(introDone?1.0:1.5);
      cam.en=energy; cam.tx=cur.tx; cam.tz=cur.tz;
      VX.draw(cam,flash,lightAmt,expo);
      frameNo++;
    } else if(FB){
      FB.draw(now,energy);
    }
  }

  function skipIntro(){
    if(!introDone && started){ introT=Math.max(introT,INTRO_END-0.45); }
  }

  var curSec=-2;
  function setSection(i: number){
    if(i===curSec)return;
    curSec=i;
    tgt=SEC[Math.max(0,Math.min(SEC.length-1,i+1))];
    pulse=1; pulseY=YMIN;
  }

  /* stats HUD */
  var statsEl: HTMLDivElement | null = null;
  if(STATS){
    statsEl=document.createElement('div');
    statsEl.className='mono';
    statsEl.style.cssText='position:fixed;left:16px;bottom:16px;z-index:99;color:#C9FF3D;font-size:10px;letter-spacing:.14em;pointer-events:none;opacity:.85';
    document.body.appendChild(statsEl);
  }
  var NPd = VX? VX.NP : 0;
  var fpsAcc=0,fpsN=0;

  /* boot */
  function boot(){
    started=true;
    sceneEl.classList.add('on');
    var skipEl: HTMLDivElement | null = null;
    if(!(FF||reduce||!VX)){
      skipEl=document.createElement('div');
      skipEl.className='mono';
      skipEl.setAttribute('role','button');
      skipEl.setAttribute('tabindex','0');
      skipEl.textContent='skip the opening';
      skipEl.style.cssText=isM
        ? 'position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:80;color:rgba(201,255,61,.80);background:none;border:0;border-bottom:1px solid rgba(201,255,61,.34);font-family:var(--mono);font-size:9px;letter-spacing:.24em;text-transform:uppercase;padding:2px 1px 4px;cursor:pointer;transition:opacity .4s'
        : 'position:fixed;left:50%;transform:translateX(-50%);bottom:120px;z-index:80;color:#0B0B0C;background:#C9FF3D;font-family:var(--mono);font-size:11px;letter-spacing:.20em;text-transform:uppercase;padding:14px 22px;border:0;cursor:pointer;transition:opacity .4s,transform .3s;box-shadow:0 0 40px rgba(201,255,61,.35)';
      skipEl.addEventListener('click',function(){ introT=INTRO_END; introDone=true; hero().show(); if(skipEl)skipEl.style.opacity='0'; });
      skipEl.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ introT=INTRO_END; introDone=true; hero().show(); } });
      document.body.appendChild(skipEl);
      setTimeout(function(){ if(skipEl) skipEl.style.opacity='0'; },3400);
      setTimeout(function(){ if(skipEl&&skipEl.parentNode) skipEl.parentNode.removeChild(skipEl); },4400);
    }
    /* hard safety: content appears no matter what the render loop does */
    setTimeout(function(){ if(!hero().isShown()) hero().show(); },700);
    setTimeout(function(){ introT=INTRO_END; introDone=true; if(!hero().isShown()) hero().show(); },4200);
    if(FF || reduce || !VX){ introT=INTRO_END; introDone=true; hero().show(); }
    setTimeout(hero().force,4000);

    try{ console.log('[vortex] path='+diagnostics.__vxPath+' why='+diagnostics.__vxWhy+' np='+(VX?VX.NP:0)); }catch(e){}
    lastT=performance.now();
    raf=requestAnimationFrame(frame);
    onScrollUI();
    if(!FF && !reduce && VX){
      var ih=document.getElementById('ihint');
      if(ih){ ih.classList.add('on'); setTimeout(function(){ ih.classList.remove('on'); },6400); }
    }
  }
  /* offline frame grabber for the mobile loop video (?grab=1) */
  if(/[?&]grab=1/.test(location.search)){
    diagnostics.__grab=function(steps?: number){
      const { ptrX, ptrY, ptrZ, ptrPow } = camera.getPointer();
      if(!VX) return -1;
      steps=steps||1;
      for(var i=0;i<steps;i++){
        var dt=1/30; T+=dt;
        cur.en+=(0.14-cur.en)*Math.min(1,dt*1.5);
        cur.lm+=(0.10-cur.lm)*Math.min(1,dt*1.5);
        energy+=(cur.en-energy)*Math.min(1,dt*4.2);
        var gcam = Object.assign(camera.sectionCam(cur,T), { en: energy, tx: cur.tx, tz: cur.tz });
        VX.step(dt,T,energy,cur.lm,gcam,ptrX,ptrY,ptrZ,ptrPow,null);
        VX.upload();
        VX.draw(gcam,0,(0.10+energy*0.26),1.0);
      }
      return T;
    };
  }
  addEventListener('visibilitychange',function(){
    if(!document.hidden && started){ lastT=performance.now(); }
  });
  return {
    boot, skipIntro, selectSection: setSection,
    isIntroDone: () => introDone,
    getEnergy: () => energy,
    addKick: (amount: number) => { kick = Math.min(1.7, kick + amount); },
    setKick: (amount: number) => { kick = amount; },
  };
}
