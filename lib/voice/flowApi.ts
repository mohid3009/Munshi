// Optional Wispr Flow Voice API adapter (ADR-001): records in the browser,
// encodes 16 kHz WAV, and posts through /api/stt (the key never leaves the
// server). Off unless /api/health reports wisprApi: true.
import { bufferToBase64, encodeWav, FLOW_SAMPLE_RATE } from './wav'
import type { VoiceError } from './types'
import { mapMediaError, normaliseLevel } from './voiceLogic'

export interface FlowApiTranscription {
  text: string
  detectedLanguage?: string
}

/** POST the recorded audio to our key-gated proxy. */
export async function transcribeViaFlowApi(options: {
  audioBase64: string
  languages: string[]
  dictionaryContext: string[]
  beforeText?: string
  afterText?: string
  signal?: AbortSignal
}): Promise<FlowApiTranscription> {
  let response: Response
  try {
    response = await fetch('/api/stt', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        audio: options.audioBase64,
        language: options.languages,
        dictionaryContext: options.dictionaryContext,
        beforeText: options.beforeText ?? '',
        afterText: options.afterText ?? '',
      }),
      signal: options.signal,
    })
  } catch {
    throw { code: 'network' } satisfies VoiceError
  }
  if (!response.ok) {
    let detail = 'stt failed'
    try {
      const body = (await response.json()) as { error?: string }
      if (body.error) detail = body.error
    } catch {
      // keep default detail
    }
    throw { code: 'api', message: detail } satisfies VoiceError
  }
  const body = (await response.json()) as { text?: string; detectedLanguage?: string }
  return { text: body.text ?? '', detectedLanguage: body.detectedLanguage }
}

/**
 * Records from the microphone, downsamples to 16 kHz mono, and hands back a
 * base64 WAV ready for the Flow API. ScriptProcessorNode is deprecated but is
 * the only zero-dependency path that works across Chrome versions.
 */
export class FlowApiRecorder {
  private stream: MediaStream | null = null
  private context: AudioContext | null = null
  private processor: ScriptProcessorNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private analyser: AnalyserNode | null = null
  private levelBuffer: Float32Array<ArrayBuffer> | null = null
  private chunks: Float32Array[] = []

  async start(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (error) {
      throw mapMediaError(error)
    }
    const Context = window.AudioContext
    this.context = new Context({ sampleRate: FLOW_SAMPLE_RATE })
    this.chunks = []
    this.source = this.context.createMediaStreamSource(this.stream)
    this.processor = this.context.createScriptProcessor(4096, 1, 1)
    this.processor.onaudioprocess = (event) => {
      this.chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)))
    }
    // The processor only fires while connected to the graph.
    const silent = this.context.createGain()
    silent.gain.value = 0
    this.analyser = this.context.createAnalyser()
    this.analyser.fftSize = 1024
    this.levelBuffer = new Float32Array(this.analyser.fftSize)
    this.source.connect(this.analyser)
    this.source.connect(this.processor)
    this.processor.connect(silent)
    silent.connect(this.context.destination)
  }

  /** Current input level, 0..1 (RMS of the latest samples, lifted for display). 0 when not recording. */
  getLevel(): number {
    if (!this.analyser || !this.levelBuffer) return 0
    this.analyser.getFloatTimeDomainData(this.levelBuffer)
    let sum = 0
    for (const sample of this.levelBuffer) sum += sample * sample
    return normaliseLevel(Math.sqrt(sum / this.levelBuffer.length))
  }

  /** Stop and return the recording as base64 16 kHz WAV. */
  async stop(): Promise<string> {
    this.processor?.disconnect()
    this.source?.disconnect()
    this.analyser = null
    await this.context?.close()
    this.stream?.getTracks().forEach((track) => track.stop())
    this.processor = null
    this.source = null
    this.context = null
    this.stream = null

    const total = this.chunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const merged = new Float32Array(total)
    let offset = 0
    for (const chunk of this.chunks) {
      merged.set(chunk, offset)
      offset += chunk.length
    }
    this.chunks = []
    const wav = encodeWav(merged, FLOW_SAMPLE_RATE)
    return bufferToBase64(wav)
  }
}
