// Send 100 ms frames at the AudioContext's actual sample rate.
class PCM extends AudioWorkletProcessor {
  frame = new Int16Array(Math.round(sampleRate / 10))
  offset = 0
  process(inputs) {
    const samples = inputs[0]?.[0]
    if (samples) for (const v of samples) {
      this.frame[this.offset++] = Math.max(-32768, Math.min(32767, Math.round(v * 32768)))
      if (this.offset === this.frame.length) {
        this.port.postMessage(this.frame)
        this.offset = 0
      }
    }
    return true
  }
}
registerProcessor('pcm', PCM)
