/**
 * 弹幕总线 —— 游戏只认识这一种消息：
 *   { type: 'chat', user: { id: string, name: string, avatar?: string }, text: string }
 *   { type: 'gift', user }   —— 昵称常驻 10 秒；丧尸玩家 45 秒内重生升格为巨尸
 * 接入真实 TikTok 直播时，写一个适配器把平台事件转成上述结构后 bus.emit(msg) 即可，
 * 或在页面外部直接调用 window.BoomCircle.chat(id, name, text)。
 */
export class DanmakuBus {
  constructor() { this.fns = []; }
  on(fn) { this.fns.push(fn); }
  emit(m) { for (const f of this.fns) f(m); }
}
