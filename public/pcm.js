// Samler mikrofonens små bidder til 0,25 sekunds 16-bit lyd.
registerProcessor('pcm', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Int16Array(4000); this.n = 0; this.top = 0; }
  process([kanaler]) {
    const l = kanaler?.[0]?.length ?? 0;
    for (let i = 0; i < l; i++) {
      let v = 0; for (const k of kanaler) v += k[i]; v = Math.max(-1, Math.min(1, v / kanaler.length)); this.top = Math.max(this.top, Math.abs(v));
      this.b[this.n++] = v * 32767;
      if (this.n === this.b.length) { this.port.postMessage({ lyd: this.b.buffer, top: this.top }, [this.b.buffer]); this.b = new Int16Array(4000); this.n = 0; this.top = 0; }
    }
    return true;
  }
});
