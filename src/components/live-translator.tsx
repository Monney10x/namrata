import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Languages, Mic, MicOff, Volume2, X } from "lucide-react";
import { playTapSound } from "@/lib/sound-fx";

export type UiLang = "en" | "hi";
type TargetLang = "hi" | "en";
type VoiceChoice = "mirror" | "Kore" | "Puck" | "Zephyr" | "Aoede";
type ConnectionState = "idle" | "connecting" | "live" | "error";

interface TranscriptTurn {
  id: number;
  spoken: string;
  translated: string;
  target: TargetLang;
}

interface LiveTranslatorProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
}

function downsampleTo16k(input: Float32Array, inRate: number): Float32Array {
  if (inRate === 16000) return input;
  const ratio = inRate / 16000;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const pos = i * ratio;
    const low = Math.floor(pos);
    const high = Math.min(low + 1, input.length - 1);
    const frac = pos - low;
    output[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return output;
}

function float32ToBase64Pcm16(samples: Float32Array): string {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(i * 2, Math.round(int16), true);
  }
  let binary = "";
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm24ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.length / 2);
  const floats = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    floats[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floats;
}

const COPY = {
  en: {
    badge: "Live Voice Interpreter",
    title: "English & Hindi",
    subtitle: "Speak naturally at the front desk or while exploring seat plans",
    dirEnToHi: "English to Hindi",
    dirHiToEn: "Hindi to English",
    voiceLabel: "Output Voice",
    voiceMirror: "Mirror Speaker",
    startBtn: "Start Mic & Translate",
    stopBtn: "Stop Translation",
    connecting: "Connecting live audio",
    listening: "Listening & translating live",
    readyHint: "Tap Start and speak in English or Hindi to hear real time voice translation",
    spokenLabel: "You Said",
    translatedLabel: "Translation",
    clear: "Clear",
    micDenied: "Microphone permission was denied Allow mic access in browser settings to translate live speech",
    closeLabel: "Close translator",
  },
  hi: {
    badge: "लाइव वॉइस अनुवादक",
    title: "अंग्रेजी और हिंदी",
    subtitle: "रिसेप्शन या सीट प्लान की जानकारी के लिए सीधे बोलकर अनुवाद सुनें",
    dirEnToHi: "अंग्रेजी से हिंदी",
    dirHiToEn: "हिंदी से अंग्रेजी",
    voiceLabel: "आवाज़ चुनें",
    voiceMirror: "बोलने वाले जैसी आवाज़",
    startBtn: "माइक शुरू करें",
    stopBtn: "अनुवाद रोकें",
    connecting: "लाइव ऑडियो जुड़ रहा है",
    listening: "सुनकर अनुवाद हो रहा है",
    readyHint: "शुरू करें दबाएं और हिंदी या अंग्रेजी में बोलें",
    spokenLabel: "आपने कहा",
    translatedLabel: "अनुवाद",
    clear: "साफ करें",
    micDenied: "माइक्रोफ़ोन की अनुमति नहीं मिली ब्राउज़र सेटिंग से माइक अनुमति चालू करें",
    closeLabel: "अनुवादक बंद करें",
  },
} as const;

export function LiveTranslator({ open, onClose, uiLang }: LiveTranslatorProps) {
  const [targetLang, setTargetLang] = useState<TargetLang>(uiLang === "hi" ? "hi" : "en");
  const [voice, setVoice] = useState<VoiceChoice>("mirror");
  const [status, setStatus] = useState<ConnectionState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [liveSpoken, setLiveSpoken] = useState("");
  const [liveTranslated, setLiveTranslated] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const turnCounterRef = useRef<number>(1);
  const liveSpokenRef = useRef("");
  const liveTranslatedRef = useRef("");
  const targetLangRef = useRef<TargetLang>(targetLang);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  targetLangRef.current = targetLang;

  const t = COPY[uiLang];

  const stopQueuedAudio = useCallback(() => {
    for (const node of activeSourcesRef.current) {
      try {
        node.stop();
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const stopSession = useCallback(() => {
    stopQueuedAudio();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }

    if (micCtxRef.current) {
      void micCtxRef.current.close().catch(() => undefined);
      micCtxRef.current = null;
    }

    if (playCtxRef.current) {
      void playCtxRef.current.close().catch(() => undefined);
      playCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    if (liveSpokenRef.current.trim() || liveTranslatedRef.current.trim()) {
      const spoken = liveSpokenRef.current.trim();
      const translated = liveTranslatedRef.current.trim();
      const id = turnCounterRef.current++;
      const dir = targetLangRef.current;
      setTurns((prev) => [...prev, { id, spoken, translated, target: dir }]);
      liveSpokenRef.current = "";
      liveTranslatedRef.current = "";
      setLiveSpoken("");
      setLiveTranslated("");
    }

    setMicLevel(0);
    setStatus((prev) => (prev === "error" ? "error" : "idle"));
  }, [stopQueuedAudio]);

  useEffect(() => {
    if (!open) {
      stopSession();
    }
  }, [open, stopSession]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, liveSpoken, liveTranslated]);

  const schedulePcmPlayback = useCallback((base64Audio: string) => {
    const playCtx = playCtxRef.current;
    if (!playCtx) return;

    if (playCtx.state === "suspended") {
      void playCtx.resume().catch(() => undefined);
    }

    const floats = base64Pcm24ToFloat32(base64Audio);
    if (floats.length === 0) return;

    const buffer = playCtx.createBuffer(1, floats.length, 24000);
    buffer.getChannelData(0).set(floats);

    const source = playCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(playCtx.destination);

    const startAt = Math.max(playCtx.currentTime + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  }, []);

  const startSession = useCallback(
    async (overrideTarget?: TargetLang, overrideVoice?: VoiceChoice) => {
      stopSession();
      setErrorMsg("");
      setStatus("connecting");

      const chosenTarget = overrideTarget ?? targetLang;
      const chosenVoice = overrideVoice ?? voice;

      try {
        const AudioCtxCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtxCtor) {
          throw new Error("Web Audio API is not supported in this browser");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = stream;

        const micCtx = new AudioCtxCtor({ sampleRate: 16000 });
        const playCtx = new AudioCtxCtor({ sampleRate: 24000 });
        micCtxRef.current = micCtx;
        playCtxRef.current = playCtx;
        await Promise.all([
          micCtx.state === "suspended" ? micCtx.resume() : Promise.resolve(),
          playCtx.state === "suspended" ? playCtx.resume() : Promise.resolve(),
        ]);

        const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${wsProto}//${window.location.host}/api/live-translate?target=${encodeURIComponent(
          chosenTarget,
        )}&voice=${encodeURIComponent(chosenVoice)}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data as string) as {
              type?: string;
              error?: string;
              inputTranscript?: string;
              outputTranscript?: string;
              audio?: string;
              interrupted?: boolean;
              turnComplete?: boolean;
            };

            if (payload.error) {
              setErrorMsg(payload.error);
              setStatus("error");
              stopSession();
              return;
            }

            if (payload.type === "ready") {
              setStatus("live");
            }

            if (payload.interrupted) {
              stopQueuedAudio();
            }

            if (payload.inputTranscript) {
              liveSpokenRef.current += payload.inputTranscript;
              setLiveSpoken(liveSpokenRef.current);
            }

            if (payload.outputTranscript) {
              liveTranslatedRef.current += payload.outputTranscript;
              setLiveTranslated(liveTranslatedRef.current);
            }

            if (payload.audio) {
              schedulePcmPlayback(payload.audio);
            }

            if (payload.turnComplete) {
              const spoken = liveSpokenRef.current.trim();
              const translated = liveTranslatedRef.current.trim();
              if (spoken || translated) {
                const id = turnCounterRef.current++;
                const dir = targetLangRef.current;
                setTurns((prev) => [...prev, { id, spoken, translated, target: dir }]);
              }
              liveSpokenRef.current = "";
              liveTranslatedRef.current = "";
              setLiveSpoken("");
              setLiveTranslated("");
            }
          } catch {
            // Ignore malformed WS message
          }
        };

        ws.onerror = () => {
          setErrorMsg("Unable to connect live translation stream");
          setStatus("error");
        };

        ws.onclose = () => {
          if (wsRef.current === ws) {
            wsRef.current = null;
            setStatus((prev) => (prev === "error" ? "error" : "idle"));
          }
        };

        const source = micCtx.createMediaStreamSource(stream);
        const processor = micCtx.createScriptProcessor(2048, 1, 1);
        const muteGain = micCtx.createGain();
        muteGain.gain.value = 0;

        processor.onaudioprocess = (audioEvent) => {
          const activeWs = wsRef.current;
          if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;

          const rawChannel = audioEvent.inputBuffer.getChannelData(0);
          let sumSq = 0;
          for (let i = 0; i < rawChannel.length; i += 8) {
            sumSq += rawChannel[i] * rawChannel[i];
          }
          const rms = Math.sqrt(sumSq / Math.max(1, Math.floor(rawChannel.length / 8)));
          setMicLevel(Math.min(1, rms * 6));

          const resampled = downsampleTo16k(rawChannel, micCtx.sampleRate);
          const base64 = float32ToBase64Pcm16(resampled);
          activeWs.send(JSON.stringify({ audio: base64 }));
        };

        source.connect(processor);
        processor.connect(muteGain);
        muteGain.connect(micCtx.destination);
        processorRef.current = processor;
      } catch (err) {
        const message =
          err instanceof DOMException && err.name === "NotAllowedError"
            ? t.micDenied
            : err instanceof Error
              ? err.message
              : "Failed to start microphone";
        setErrorMsg(message);
        setStatus("error");
        stopSession();
      }
    },
    [schedulePcmPlayback, stopQueuedAudio, stopSession, t.micDenied, targetLang, voice],
  );

  function handleDirectionChange(next: TargetLang) {
    playTapSound();
    setTargetLang(next);
    if (status === "live" || status === "connecting") {
      void startSession(next, voice);
    }
  }

  function handleVoiceChange(next: VoiceChoice) {
    playTapSound();
    setVoice(next);
    if (status === "live" || status === "connecting") {
      void startSession(targetLang, next);
    }
  }

  if (!open) return null;

  const isRunning = status === "live" || status === "connecting";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-forest-deep/80 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.badge}
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber/40 bg-white text-[#1b241b] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 bg-forest px-5 py-4 text-white sm:px-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-0.5 text-[11px] font-bold text-forest-deep uppercase">
              <Languages className="size-3.5" aria-hidden />
              {t.badge}
            </div>
            <h2 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">{t.title}</h2>
            <p className="mt-0.5 text-xs text-white/80">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              playTapSound();
              stopSession();
              onClose();
            }}
            aria-label={t.closeLabel}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-amber hover:text-forest-deep"
          >
            <X className="size-4.5" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="border-b border-[#e7e4db] bg-soft px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-[#dfd9c8] bg-white p-1">
              <button
                type="button"
                onClick={() => handleDirectionChange("hi")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  targetLang === "hi"
                    ? "bg-forest text-white shadow-xs"
                    : "text-[#475047] hover:text-forest-deep"
                }`}
              >
                {t.dirEnToHi}
              </button>
              <button
                type="button"
                onClick={() => handleDirectionChange("en")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  targetLang === "en"
                    ? "bg-forest text-white shadow-xs"
                    : "text-[#475047] hover:text-forest-deep"
                }`}
              >
                {t.dirHiToEn}
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-[#3b423b]">
              <Volume2 className="size-3.5 text-forest" aria-hidden />
              <span className="hidden sm:inline">{t.voiceLabel}</span>
              <select
                value={voice}
                onChange={(e) => handleVoiceChange(e.target.value as VoiceChoice)}
                className="rounded-full border border-[#dfd9c8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1b241b]"
              >
                <option value="mirror">{t.voiceMirror}</option>
                <option value="Kore">Kore</option>
                <option value="Puck">Puck</option>
                <option value="Zephyr">Zephyr</option>
                <option value="Aoede">Aoede</option>
              </select>
            </label>
          </div>
        </div>

        {/* Transcript Feed */}
        <div ref={scrollRef} className="min-h-56 flex-1 space-y-3 overflow-y-auto bg-white p-5 sm:p-6">
          {errorMsg ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          ) : null}

          {turns.length === 0 && !liveSpoken && !liveTranslated && !errorMsg ? (
            <div className="grid min-h-44 place-items-center rounded-2xl border border-dashed border-[#dedad0] bg-soft/60 p-6 text-center">
              <div>
                <div className="mx-auto grid size-12 place-items-center rounded-full bg-amber/20 text-forest">
                  <ArrowLeftRight className="size-5" aria-hidden />
                </div>
                <p className="mt-3 max-w-sm text-sm font-medium text-[#475047]">{t.readyHint}</p>
              </div>
            </div>
          ) : null}

          {turns.map((turn) => (
            <div key={turn.id} className="space-y-2 rounded-2xl border border-[#e7e4db] bg-soft p-4">
              {turn.spoken ? (
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-[#5c635b] uppercase">
                    {t.spokenLabel}
                  </span>
                  <p className="mt-0.5 text-sm font-medium text-[#1b241b]">{turn.spoken}</p>
                </div>
              ) : null}
              {turn.translated ? (
                <div className="border-t border-[#e2dfd4] pt-2">
                  <span className="text-[11px] font-bold tracking-wider text-forest uppercase">
                    {t.translatedLabel} ({turn.target === "hi" ? "हिंदी" : "English"})
                  </span>
                  <p className="mt-0.5 text-base font-bold text-forest-deep">{turn.translated}</p>
                </div>
              ) : null}
            </div>
          ))}

          {liveSpoken || liveTranslated ? (
            <div className="space-y-2 rounded-2xl border-2 border-amber bg-amber/10 p-4">
              {liveSpoken ? (
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-[#5c635b] uppercase">
                    {t.spokenLabel}
                  </span>
                  <p className="mt-0.5 text-sm font-medium text-[#1b241b]">{liveSpoken}</p>
                </div>
              ) : null}
              {liveTranslated ? (
                <div className="border-t border-amber/30 pt-2">
                  <span className="text-[11px] font-bold tracking-wider text-forest uppercase">
                    {t.translatedLabel}
                  </span>
                  <p className="mt-0.5 text-base font-bold text-forest-deep">{liveTranslated}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e7e4db] bg-soft px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {isRunning ? (
              <div className="flex items-center gap-2 text-xs font-bold text-forest">
                <span className="relative flex size-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-75" />
                  <span className="relative inline-flex size-3 rounded-full bg-forest" />
                </span>
                <span>{status === "connecting" ? t.connecting : t.listening}</span>
                <div className="ml-1 flex h-4 items-end gap-0.5" aria-hidden>
                  {[0.35, 0.7, 1, 0.6].map((mult, idx) => (
                    <span
                      key={idx}
                      className="w-1 rounded-full bg-forest transition-all duration-75"
                      style={{ height: `${Math.max(4, Math.round((micLevel * mult + 0.15) * 14))}px` }}
                    />
                  ))}
                </div>
              </div>
            ) : turns.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  playTapSound();
                  setTurns([]);
                }}
                className="rounded-full border border-[#d6d3c9] bg-white px-4 py-2 text-xs font-bold text-[#475047] hover:text-forest-deep"
              >
                {t.clear}
              </button>
            ) : (
              <span className="text-xs font-semibold text-[#5c635b]">16kHz PCM → 24kHz Audio</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSound();
              if (isRunning) {
                stopSession();
              } else {
                void startSession();
              }
            }}
            className={`press inline-flex items-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-bold shadow-md transition-colors ${
              isRunning
                ? "bg-red-600 text-white hover:bg-red-700"
                : "bg-forest text-white hover:bg-forest-deep"
            }`}
          >
            {isRunning ? <MicOff className="size-4" aria-hidden /> : <Mic className="size-4 text-amber" aria-hidden />}
            <span>{isRunning ? t.stopBtn : t.startBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
