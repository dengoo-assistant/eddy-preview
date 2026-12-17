import { startContact } from './contact.js';
import { startCursor } from './cursor/logo.js';
import { createHero } from './hero.js';
import { startHoldAndMorph } from './hero/hold-and-morph.js';
import { startLanguageSwitch } from './i18n.js';
import { startMarquee } from './marquee.js';
import { startNote } from './note.js';
import { startPointerDebug } from './pointer-debug.js';
import { startPreloader } from './preloader.js';
import { bindScrollInput, createScrollUI, startSectionCounters } from './scroll.js';
import { startSectionReveals } from './sections.js';
import { createVortexScene } from './vortex/scene.js';

document.body.classList.add('lock');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isM = innerWidth < 760;
const FF = /[?&]ff=1/.test(location.search);
const STATS = /[?&]stats=1/.test(location.search);
const sceneEl = document.getElementById('scene');

startPreloader({ isM, sceneEl, boot: () => vortex.boot() });
const vortex = createVortexScene({
  sceneEl, isM, FF, STATS, reduce,
  hero: () => hero,
  onScrollUI: () => onScrollUI(),
});
bindScrollInput({ skipIntro: vortex.skipIntro, addKick: vortex.addKick, onScrollUI: () => onScrollUI() });
const hero = createHero({ reduce, isIntroDone: vortex.isIntroDone });
startSectionReveals();
startMarquee(vortex.getEnergy);
const onScrollUI = createScrollUI({ sceneEl, hero, reduce, selectSection: vortex.selectSection });
startSectionCounters();
startContact({ setKick: vortex.setKick });
startNote();
startLanguageSwitch();
startPointerDebug();
startCursor();
startHoldAndMorph();
