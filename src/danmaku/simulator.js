import { rand, pick, irand } from '../util.js';
const NAMES = 'Mia_w,Luca,小辣椒,ゆうき,민준이,Carlos88,Fatima,Ngọc Anh,Oskar,Priya.K,JayJay,阿凯同学,Zoé,Mateus,Ahmed_7,Kwame,Sofía,はるか,지은,Dimitri,Layla,Tomás,Big_Ben,老王爱吃瓜,Chloe,Ravi,Emre,Nina,Hugo,Aisha,さくら,Liam_X,Isabela,BoomKing,NoodleCat,奶茶续命,Viktor,Amara,Paulo,Yuki99,도윤,Hana,Omar,Eli,Freya,Dewi,Budi,Somchai,Mali,Thảo,Pablo,Inés,Kofi,Zara,Leo,土豆成精,Noor,Rosa,Jin,Max_Power,Ivy,Sven,Lola,Taro,Wei,Gigi,PixelPete,Kai,Bella,ChickenGod,Momo,Rex,Dani,Suki,Nico,Asha,TofuBoss,Yara,Finn,Juno'.split(',');
const TALK = ['LOL', '😂😂😂', '🔥🔥🔥', 'GG', 'WOW', '🍕🍕', '666', 'hahaha', '🐔🐔🐔', '草wwww', 'ㅋㅋㅋㅋ', 'OMG', '🧟🧟', 'GO GO', '💥💥💥', '冲啊', 'jajaja', '🕺', 'nooo', '❤️', '保龄球！', 'kkkk', 'So good', '🛒💨'];

/** 模拟直播间观众：进场站队、投票、闲聊、应援 */
export class Simulator {
  constructor(bus, game) { this.bus = bus; this.g = game; this.on = true; this.rate = 1; this.bias = .5; this.acc = 0; this.pool = NAMES.map((name, i) => ({ id: 'sim' + i, name })); this.lean = new Map(); }
  say(u, text) { this.bus.emit({ type: 'chat', user: u, text }); }
  update(dt) {
    if (!this.on) return; const g = this.g, voting = !!g.vote, st = g.state, joined = [...g.users.values()].filter((u) => u.side), nJ = joined.length;
    const want = st === 'lobby' ? 34 : 34 + g.time * .28;
    const r = (st === 'lobby' ? 4.2 : voting ? 13 : 3) * this.rate; this.acc += dt * r;
    while (this.acc > 1) {
      this.acc--; const u = pick(this.pool), o = g.users.get(u.id);
      if (!o?.side) { if ((st === 'lobby' || st === 'play') && nJ < Math.min(want, this.pool.length)) { const nh = joined.filter((x) => x.side === 'human').length; const p = this.bias + (nJ > 6 ? (this.bias - nh / nJ) * 1.2 : 0); this.say(u, Math.random() < p ? pick(['1', '1', '1', 'H', 'h']) : pick(['2', '2', '2', 'Z', 'z'])); } else this.say(u, pick(TALK)); continue; }
      if (voting) { const k = g.voteIdx + (o.side === 'human' ? 7 : 3); let fav = this.lean.get(k); if (fav === undefined) this.lean.set(k, fav = irand(3)); this.say(u, 'ABC'[Math.random() < .42 ? fav : irand(3)]); }
      else if (Math.random() < .3) this.say(u, o.side === 'human' ? '1' : '2'); else this.say(u, pick(TALK));
    }
    if (st === 'results') this.lean.clear();
  }
}
