import { shuffle, pick } from '../util.js';
/** need: 前置武器；max: 可叠层数；w: 抽取权重 */
export const HUMAN_CARDS = {
  pizza:     { max: 2, name: '烈焰披萨回旋锯', weapon: 1 },
  speaker:   { max: 2, name: '重低音冲击炮', weapon: 1 },
  plunger:   { max: 2, name: '马桶搋子集束雷', weapon: 1 },
  bounce:    { max: 2, name: '弹墙折射' },
  size2:     { max: 2, name: '体型 ×2' },
  scatter:   { max: 2, name: '扇形散射 +4' },
  lightning: { max: 2, name: '连锁闪电' },
  orbit:     { max: 2, name: '公转数量 +5', need: 'pizza' },
  fire:      { max: 1, name: '火焰拖尾' },
  blackhole: { max: 1, name: '黑洞吸附', need: 'speaker' },
  freeze:    { max: 1, name: '冰冻碎裂', need: 'speaker' },
  cluster:   { max: 2, name: '分裂子母弹', need: 'plunger' },
};
export const ZOMBIE_CARDS = {
  cart:   { max: 3, name: '超市购物车飙车' },
  pogo:   { max: 3, name: '弹簧高跷空降兵' },
  fridge: { max: 3, name: '双开门大冰箱' },
  split:  { max: 3, name: '俄罗斯套娃分裂' },
  belly:  { max: 3, name: '蹦迪毒气大肚皮' },
};
export const newMods = (side) => Object.fromEntries(Object.keys(side === 'human' ? HUMAN_CARDS : ZOMBIE_CARDS).map((k) => [k, 0]));

export function draw(side, mods, n = 3) {
  const defs = side === 'human' ? HUMAN_CARDS : ZOMBIE_CARDS;
  const ok = Object.keys(defs).filter((k) => mods[k] < defs[k].max && (!defs[k].need || mods[defs[k].need]));
  if (side === 'zombie') { // 优先给出尚未解锁的变异
    const s = shuffle(ok); s.sort((a, b) => (mods[a] > 0) - (mods[b] > 0) + (Math.random() - .5) * .9); return s.slice(0, n);
  }
  const weapons = shuffle(ok.filter((k) => defs[k].weapon && !mods[k])), rest = shuffle(ok.filter((k) => !weapons.includes(k)));
  const total = Object.values(mods).reduce((a, b) => a + b, 0);
  const out = total === 0 ? [weapons[0], weapons[1], pick(['bounce', 'scatter', 'lightning'])] : [weapons[0], ...rest];
  return shuffle([...new Set(out.filter(Boolean).concat(weapons))].slice(0, n));
}
