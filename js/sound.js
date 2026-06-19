"use strict";

/* =================== SOUND EFFECTS (Web Audio API) =================== */
let _sfxCtx=null;
function _ctx(){ if(!_sfxCtx) try{ _sfxCtx=new(window.AudioContext||window.webkitAudioContext)(); }catch(e){} return _sfxCtx; }
function sfx(freq,dur,vol=0.22,type="square",slide=0){
  try{ const ctx=_ctx(); if(!ctx) return;
    if(ctx.state==="suspended") ctx.resume();
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.connect(g); g.connect(ctx.destination); o.type=type;
    o.frequency.setValueAtTime(freq,ctx.currentTime);
    if(slide) o.frequency.exponentialRampToValueAtTime(slide,ctx.currentTime+dur);
    g.gain.setValueAtTime(vol,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+dur);
    o.start(); o.stop(ctx.currentTime+dur);
  }catch(e){} }

const SFX={
  cardPlay:  ()=>{ sfx(520,0.06,0.18,"triangle"); setTimeout(()=>sfx(660,0.06,0.12,"triangle"),40); },
  attack:    (cls)=>{ const f=cls==="ghost"?160:cls==="chaos"?200:240; sfx(f,0.18,0.35,"sawtooth",f*0.4); },
  heroHit:   ()=>{ sfx(90,0.25,0.45,"sawtooth",55); },
  unitDeath: ()=>{ sfx(180,0.15,0.28,"sawtooth",80); },
  lifesteal: ()=>{ sfx(660,0.12,0.18,"sine"); setTimeout(()=>sfx(880,0.10,0.12,"sine"),70); },
  shield:    ()=>{ sfx(1200,0.08,0.20,"square"); },
  endTurn:   ()=>{ sfx(350,0.08,0.15,"square"); setTimeout(()=>sfx(440,0.10,0.12,"square"),80); },
  win:       ()=>{ [0,100,200,350,500].forEach((d,i)=>setTimeout(()=>sfx([523,659,784,1047,1319][i],0.18,0.25,"sine"),d)); },
  lose:      ()=>{ sfx(330,0.4,0.3,"sawtooth",110); },
  terror:    ()=>{ sfx(220,0.15,0.25,"square",180); },
  coin:      ()=>{ sfx(880,0.06,0.15,"sine"); setTimeout(()=>sfx(1100,0.06,0.10,"sine"),50); },
};
