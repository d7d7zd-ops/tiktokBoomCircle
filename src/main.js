import '@fontsource/bungee/latin-400.css';
import './style.css';
import { Stage } from './render/stage.js';
import { FX } from './render/fx.js';
import { Words } from './render/words.js';
import { Env } from './render/env.js';
import { renderIcons } from './render/icons.js';
import { U } from './render/shared.js';
import { Game } from './game/game.js';
import { DanmakuBus } from './danmaku/bus.js';
import { Simulator } from './danmaku/simulator.js';
import { Audio } from './audio/audio.js';
import { Hud } from './ui/hud.js';
import { Labels } from './ui/labels.js';
import { mountPanel } from './ui/panel.js';
import { BPM } from './config.js';

const $ = (s) => document.querySelector(s), tick = () => new Promise((r) => setTimeout(r, 16)), bar = async (p) => { $('#boot i').style.width = p + '%'; await tick(); };
document.body.classList.toggle('clean', location.hash === '#clean');

async function boot() {
  await bar(10); const stage = new Stage($('#gl'), $('#stage')), audio = new Audio();
  await bar(25); const icons = renderIcons();
  await bar(55); const fx = new FX(stage.scene), env = new Env(stage.scene);
  await bar(75); const words = new Words(stage.scene), ui = new Hud(icons, audio), game = new Game({ scene: stage.scene, fx, words, env, audio, ui, stage });
  const bus = new DanmakuBus(), sim = new Simulator(bus, game), labels = new Labels($('#labels'), stage);
  bus.on((m) => { if (m.type === 'gift') return game.onGift(m); const cmd = game.onChat(m); ui.chat(m, cmd, game.user(m.user)); });
  const info = mountPanel($('#panel'), { game, sim, bus, audio, stage });
  window.BoomCircle = { game, sim, bus, stage, fx, audio, chat: (id, name, text) => bus.emit({ type: 'chat', user: { id: String(id), name: String(name) }, text: String(text) }) };
  window.BoomCircle.gift = (id, name) => bus.emit({ type: 'gift', user: { id: String(id), name: String(name) } });
  await bar(90); stage.renderer.compile(stage.scene, stage.camera);

  /* 声音：浏览器要求先有一次点击 */
  const snd = $('#sound'); snd.classList.add('muted'); const unlock = (e) => { if (audio.ctx) return; audio.init(); snd.classList.remove('muted'); if (e.target.closest?.('#sound')) unlock.skip = true; };
  addEventListener('pointerdown', unlock); addEventListener('keydown', unlock); snd.onclick = () => { if (unlock.skip) { unlock.skip = false; return; } if (!audio.ctx) return unlock({ target: snd }); snd.classList.toggle('muted', !audio.toggle()); };
  $('#gear').onclick = () => $('#panel').classList.toggle('open');

  const step = (rdt) => { const sub = rdt > 1 / 40 ? 2 : 1; for (let i = 0; i < sub; i++) { const r = rdt / sub, dt = r * game.timeScale; U.uTime.value += dt; sim.update(r); game.update(dt, r); } const dt = rdt * game.timeScale; words.update(rdt * Math.max(.45, game.timeScale)); env.update(dt, U.uTime.value); fx.density = stage.density; fx.update(dt, rdt); };
  window.BoomCircle.step = step; // 供自动化测试快进
  let last = performance.now(); const loop = (now) => {
    requestAnimationFrame(loop); const ms = now - last; last = now; if (window.BoomCircle.paused) return; const rdt = Math.min(.05, Math.max(.001, ms / 1000));
    U.uReal.value = now / 1000; U.uBeat.value = now / 1000 * BPM / 60; stage.fu.uTint.value.set(game.lowH ? .55 : .12, game.lowH ? .02 : .04 + .4 * (1 - U.uBlood.value), game.lowH ? .08 : .05 + .5 * U.uBlood.value); U.uAlarm.value = (game.lowH || game.lowZ) && game.fever <= 0 ? 1 : 0; stage.fu.uDesat.value = game.state === 'finale' ? .12 : 0;
    step(rdt); game.lights(U.uTime.value, rdt); game.render(U.uTime.value); stage.render(fx, now / 1000, rdt); labels.draw(game); ui.frame(game, rdt); info(); if (ms < 250) stage.tune(ms);
  };
  requestAnimationFrame(loop); await bar(100); $('#boot').style.opacity = 0; setTimeout(() => $('#boot').remove(), 500);
}
boot().catch((e) => { console.error(e); $('#boot').innerHTML = '<p>无法启动 3D 画面</p><small>请使用支持 WebGL 2 的浏览器并开启硬件加速</small>'; });
