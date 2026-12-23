"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Volume2 } from "lucide-react";
import { VOICE_KEY, englishVoices, isTtsSupported, speakLines } from "@/lib/speech";
import { useStored } from "@/lib/storage";

const TEST_PHRASE = "dark. three. sheep. weather. clothes.";
const NO_VOICE: string | null = null;
const EMPTY: SpeechSynthesisVoice[] = [];

let cachedVoices: SpeechSynthesisVoice[] = EMPTY;

function subscribe(callback: () => void): () => void {
  if (!isTtsSupported()) return () => undefined;
  const update = (): void => {
    cachedVoices = englishVoices();
    callback();
  };
  update();
  window.speechSynthesis.addEventListener("voiceschanged", update);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", update);
}

function useEnglishVoices(): SpeechSynthesisVoice[] {
  return useSyncExternalStore(
    subscribe,
    () => cachedVoices,
    () => EMPTY,
  );
}

/** Lets the learner pick the clearest English voice — some browser voices clip short words. */
export function VoicePicker(): ReactNode {
  const voices = useEnglishVoices();
  const [chosen, setChosen] = useStored<string | null>(VOICE_KEY, NO_VOICE);
  if (voices.length === 0) {
    // Without an English voice Chrome reads English with e.g. the Russian voice: "dark" sounds like "dap".
    return (
      <div role="alert" className="alert alert-warning alert-soft items-start text-sm">
        <div>
          <p className="font-bold">⚠️ Kompyuterda inglizcha ovoz topilmadi — soʻzlar notoʻgʻri oʻqilishi mumkin!</p>
          <p className="mt-1">Windowsʼga bepul inglizcha ovoz oʻrnat (2 daqiqa):</p>
          <ol className="mt-1 list-inside list-decimal">
            <li>
              <b>Пуск → Параметры → Время и язык → Речь</b> (Settings → Time &amp; Language → Speech)
            </li>
            <li>
              <b>Добавить голоса</b> (Add voices) → <b>English (United Kingdom)</b> va <b>English (United States)</b>
            </li>
            <li>Chromeʼni toʻliq yopib, qayta och va shu sahifani yangila.</li>
          </ol>
        </div>
      </div>
    );
  }
  const current = voices.find((v) => v.voiceURI === chosen) ?? voices[0];

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-base-content/70">🗣 Ovoz:</span>
      <select
        className="select select-bordered select-xs max-w-64"
        value={current.voiceURI}
        onChange={(e) => {
          setChosen(e.target.value);
          speakLines([{ text: TEST_PHRASE }], { rate: 0.9 });
        }}
        aria-label="Inglizcha ovoz"
      >
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name.replace(/^Microsoft |^Google /, "")} ({v.lang})
          </option>
        ))}
      </select>
      <button type="button" className="btn btn-ghost btn-xs gap-1" onClick={() => speakLines([{ text: TEST_PHRASE }], { rate: 0.9 })}>
        <Volume2 className="size-3.5" /> Sinab koʻr
      </button>
      <span className="text-xs text-base-content/50">Soʻzlar aniq eshitiladigan ovozni tanla.</span>
    </div>
  );
}
