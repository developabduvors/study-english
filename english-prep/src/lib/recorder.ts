"use client";

import { recognizeWord } from "./speech";

const TARGET_SAMPLE_RATE = 16_000;
/** Peak amplitude below this means the microphone heard (almost) nothing. */
const SILENCE_PEAK = 0.02;

export interface Recording {
  /** 16 kHz mono 16-bit WAV, base64. */
  audio: string;
  browserHeard: string[];
  silent: boolean;
}

export class MicError extends Error {}

function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string): void => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  });
  return buffer;
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const CHUNK = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

/** Browser recordings are webm/ogg; AI services want WAV, so decode and resample to 16 kHz mono. */
async function blobToWav(blob: Blob): Promise<{ audio: string; peak: number }> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const length = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
    const offline = new OfflineAudioContext(1, length, TARGET_SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const samples = rendered.getChannelData(0);
    let peak = 0;
    for (const s of samples) peak = Math.max(peak, Math.abs(s));
    return { audio: toBase64(encodeWav(samples, TARGET_SAMPLE_RATE)), peak };
  } finally {
    void context.close();
  }
}

/** Starts recording the microphone (and browser speech recognition in parallel). */
export async function startRecording(): Promise<{ stop: () => Promise<Recording> }> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new MicError("Bu brauzer ovoz yozolmaydi. Chrome yoki Edge ishlat.");
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch {
    throw new MicError("Mikrofonga ruxsat berilmadi. Brauzer manzil satridagi 🎤 belgisini bosib, ruxsat ber.");
  }
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const recognition = recognizeWord();
  recorder.start();

  return {
    stop: async () => {
      const stopped = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });
      recorder.stop();
      const [browserHeard] = await Promise.all([recognition.stop(), stopped]);
      stream.getTracks().forEach((t) => t.stop());
      const { audio, peak } = await blobToWav(new Blob(chunks, { type: recorder.mimeType }));
      return { audio, browserHeard, silent: peak < SILENCE_PEAK };
    },
  };
}
