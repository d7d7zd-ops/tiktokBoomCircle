/** 弹幕模拟台：测试阶段代替直播间 */
export function mountPanel(root, { game, sim, bus, audio, stage }) {
  root.innerHTML = `<button class="x" id="p-x">收起</button><h1>弹幕模拟台</h1><p>尚未接入直播 API，观众由程序模拟。</p>
  <form id="p-f"><input type="text" id="p-t" maxlength="40" placeholder="以“我”的身份发弹幕" autocomplete="off" aria-label="弹幕内容"><button class="g">发送</button></form>
  <h2>快捷弹幕</h2><div class="grid" style="--n:2"><button class="h" data-s="1">1 加入人类</button><button class="z" data-s="2">2 加入丧尸</button></div>
  <div class="grid" style="margin-top:8px"><button data-s="A">投 A</button><button data-s="B">投 B</button><button data-s="C">投 C</button></div>
  <h2>模拟观众</h2><div class="grid" style="--n:2"><button id="p-auto" class="on">自动弹幕：开</button><button id="p-wave">涌入 20 人</button><button id="p-gift" style="grid-column:1/-1">随机一人送礼（昵称常驻 10 秒）</button></div>
  <label>弹幕热度<input type="range" id="p-rate" min="0.2" max="4" step="0.1" value="1"><output>1.0×</output></label>
  <label>人类占比<input type="range" id="p-bias" min="0" max="1" step="0.05" value="0.5"><output>50%</output></label>
  <h2>导演台</h2><div class="grid" style="--n:2"><button data-d="vote">触发投票</button><button data-d="blood">跳到血月</button><button data-d="pig">黄金宝箱猪</button><button data-d="barrel">炸药滚筒</button><button data-d="endH">人类获胜</button><button data-d="endZ">丧尸获胜</button><button data-d="next">开始 / 重开</button><button data-d="q">画质：自动</button></div>
  <small id="p-info"></small><small>直播推流画面请在网址后加 #clean，只保留游戏画面。</small>`;
  const $ = (s) => root.querySelector(s), ME = { id: 'me', name: '我' }, say = (t) => bus.emit({ type: 'chat', user: ME, text: t });
  $('#p-f').onsubmit = (e) => { e.preventDefault(); const v = $('#p-t').value.trim(); if (v) say(v); $('#p-t').value = ''; };
  root.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => say(b.dataset.s)));
  $('#p-auto').onclick = (e) => { sim.on = !sim.on; e.target.textContent = '自动弹幕：' + (sim.on ? '开' : '关'); e.target.classList.toggle('on', sim.on); };
  let w = 0; $('#p-wave').onclick = () => { for (let i = 0; i < 20; i++) setTimeout(() => bus.emit({ type: 'chat', user: { id: 'wave' + ++w, name: 'Guest' + (1000 + w) }, text: Math.random() < sim.bias ? '1' : '2' }), i * 70); };
  $('#p-gift').onclick = () => { const l = [...game.users.values()].filter((u) => u.side); if (l.length) bus.emit({ type: 'gift', user: l[Math.random() * l.length | 0] }); };
  $('#p-rate').oninput = (e) => { sim.rate = +e.target.value; e.target.nextSibling.textContent = sim.rate.toFixed(1) + '×'; }; $('#p-bias').oninput = (e) => { sim.bias = +e.target.value; e.target.nextSibling.textContent = Math.round(sim.bias * 100) + '%'; };
  const Q = ['自动', '极致', '高', '中', '低']; let q = 0; const D = {
    vote: () => { if (game.state === 'play' && !game.vote) game.startVote(); }, blood: () => { if (game.state === 'lobby') game.start(); if (game.state === 'play') game.time = Math.max(game.time, 109.5); }, pig: () => game.state === 'play' && game.events.start('pig'), barrel: () => game.state === 'play' && game.events.start('barrel'),
    endH: () => { if (game.state === 'play') { game.hpZ = 0; game.finish('human'); } }, endZ: () => { if (game.state === 'play') { game.hpH = 0; game.finish('zombie'); } }, next: () => (game.state === 'lobby' ? game.start() : game.toLobby()),
    q: (b) => { q = (q + 1) % 5; stage.auto = q === 0; if (q) stage.setQuality(q - 1); b.textContent = '画质：' + Q[q]; } };
  root.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => D[b.dataset.d](b)));
  $('#p-x').onclick = () => root.classList.remove('open'); let n = 0, t = performance.now();
  return () => { if (++n < 30) return; const now = performance.now(); $('#p-info').textContent = `${Math.round(n * 1000 / (now - t))} FPS · 人类 ${game.squad.list.length} · 精英 ${game.horde.count(true)} · 尸潮 ${game.horde.list.length} · 击杀 ${game.kills}`; n = 0; t = now; };
}
