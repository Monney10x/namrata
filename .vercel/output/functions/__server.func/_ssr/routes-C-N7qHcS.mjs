import { o as __toESM } from "../_runtime.mjs";
import { Ht as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { A as Droplets, B as ArrowRight, C as Megaphone, E as Lightbulb, F as Cctv, H as Armchair, M as Clock, O as Languages, P as Check, S as Menu, U as AirVent, V as ArrowLeftRight, _ as Phone, a as Volume2, b as MicOff, d as ShieldCheck, g as Plus, h as Scale, i as VolumeX, k as GraduationCap, n as Wifi, p as Send, t as X, u as Sparkles, v as Minus, w as MapPin, y as Mic, z as ArrowUpRight } from "../_libs/lucide-react.mjs";
import { b as unlockSound, c as isSoundEnabled, d as playSuccessChime, f as playTapSound, m as readPublicLibraryInfo, n as OrbitLoader, u as playBubbleSound, v as setSoundEnabled } from "./orbit-loader-BpH1ncsN.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-C-N7qHcS.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function downsampleTo16k(input, inRate) {
	if (inRate === 16e3) return input;
	const ratio = inRate / 16e3;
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
function float32ToBase64Pcm16(samples) {
	const bytes = new Uint8Array(samples.length * 2);
	const view = new DataView(bytes.buffer);
	for (let i = 0; i < samples.length; i++) {
		const clamped = Math.max(-1, Math.min(1, samples[i]));
		const int16 = clamped < 0 ? clamped * 32768 : clamped * 32767;
		view.setInt16(i * 2, Math.round(int16), true);
	}
	let binary = "";
	const chunkSize = 16384;
	for (let i = 0; i < bytes.length; i += chunkSize) binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	return btoa(binary);
}
function base64Pcm24ToFloat32(base64) {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	const sampleCount = Math.floor(bytes.length / 2);
	const floats = new Float32Array(sampleCount);
	const view = new DataView(bytes.buffer);
	for (let i = 0; i < sampleCount; i++) floats[i] = view.getInt16(i * 2, true) / 32768;
	return floats;
}
var COPY = {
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
		closeLabel: "Close translator"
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
		closeLabel: "अनुवादक बंद करें"
	}
};
function LiveTranslator({ open, onClose, uiLang }) {
	const [targetLang, setTargetLang] = (0, import_react.useState)(uiLang === "hi" ? "hi" : "en");
	const [voice, setVoice] = (0, import_react.useState)("mirror");
	const [status, setStatus] = (0, import_react.useState)("idle");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)("");
	const [micLevel, setMicLevel] = (0, import_react.useState)(0);
	const [turns, setTurns] = (0, import_react.useState)([]);
	const [liveSpoken, setLiveSpoken] = (0, import_react.useState)("");
	const [liveTranslated, setLiveTranslated] = (0, import_react.useState)("");
	const wsRef = (0, import_react.useRef)(null);
	const micStreamRef = (0, import_react.useRef)(null);
	const micCtxRef = (0, import_react.useRef)(null);
	const playCtxRef = (0, import_react.useRef)(null);
	const processorRef = (0, import_react.useRef)(null);
	const nextStartTimeRef = (0, import_react.useRef)(0);
	const activeSourcesRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const turnCounterRef = (0, import_react.useRef)(1);
	const liveSpokenRef = (0, import_react.useRef)("");
	const liveTranslatedRef = (0, import_react.useRef)("");
	const targetLangRef = (0, import_react.useRef)(targetLang);
	const scrollRef = (0, import_react.useRef)(null);
	targetLangRef.current = targetLang;
	const t = COPY[uiLang];
	const stopQueuedAudio = (0, import_react.useCallback)(() => {
		for (const node of activeSourcesRef.current) try {
			node.stop();
		} catch {}
		activeSourcesRef.current.clear();
		nextStartTimeRef.current = 0;
	}, []);
	const stopSession = (0, import_react.useCallback)(() => {
		stopQueuedAudio();
		if (processorRef.current) {
			try {
				processorRef.current.disconnect();
			} catch {}
			processorRef.current.onaudioprocess = null;
			processorRef.current = null;
		}
		if (micStreamRef.current) {
			for (const track of micStreamRef.current.getTracks()) track.stop();
			micStreamRef.current = null;
		}
		if (micCtxRef.current) {
			micCtxRef.current.close().catch(() => void 0);
			micCtxRef.current = null;
		}
		if (playCtxRef.current) {
			playCtxRef.current.close().catch(() => void 0);
			playCtxRef.current = null;
		}
		if (wsRef.current) {
			try {
				wsRef.current.close();
			} catch {}
			wsRef.current = null;
		}
		if (liveSpokenRef.current.trim() || liveTranslatedRef.current.trim()) {
			const spoken = liveSpokenRef.current.trim();
			const translated = liveTranslatedRef.current.trim();
			const id = turnCounterRef.current++;
			const dir = targetLangRef.current;
			setTurns((prev) => [...prev, {
				id,
				spoken,
				translated,
				target: dir
			}]);
			liveSpokenRef.current = "";
			liveTranslatedRef.current = "";
			setLiveSpoken("");
			setLiveTranslated("");
		}
		setMicLevel(0);
		setStatus((prev) => prev === "error" ? "error" : "idle");
	}, [stopQueuedAudio]);
	(0, import_react.useEffect)(() => {
		if (!open) stopSession();
	}, [open, stopSession]);
	(0, import_react.useEffect)(() => {
		return () => {
			stopSession();
		};
	}, [stopSession]);
	(0, import_react.useEffect)(() => {
		if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
	}, [
		turns,
		liveSpoken,
		liveTranslated
	]);
	const schedulePcmPlayback = (0, import_react.useCallback)((base64Audio) => {
		const playCtx = playCtxRef.current;
		if (!playCtx) return;
		if (playCtx.state === "suspended") playCtx.resume().catch(() => void 0);
		const floats = base64Pcm24ToFloat32(base64Audio);
		if (floats.length === 0) return;
		const buffer = playCtx.createBuffer(1, floats.length, 24e3);
		buffer.getChannelData(0).set(floats);
		const source = playCtx.createBufferSource();
		source.buffer = buffer;
		source.connect(playCtx.destination);
		const startAt = Math.max(playCtx.currentTime + .02, nextStartTimeRef.current);
		source.start(startAt);
		nextStartTimeRef.current = startAt + buffer.duration;
		activeSourcesRef.current.add(source);
		source.onended = () => {
			activeSourcesRef.current.delete(source);
		};
	}, []);
	const startSession = (0, import_react.useCallback)(async (overrideTarget, overrideVoice) => {
		stopSession();
		setErrorMsg("");
		setStatus("connecting");
		const chosenTarget = overrideTarget ?? targetLang;
		const chosenVoice = overrideVoice ?? voice;
		try {
			const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
			if (!AudioCtxCtor) throw new Error("Web Audio API is not supported in this browser");
			const stream = await navigator.mediaDevices.getUserMedia({ audio: {
				channelCount: 1,
				echoCancellation: true,
				noiseSuppression: true,
				autoGainControl: true
			} });
			micStreamRef.current = stream;
			const micCtx = new AudioCtxCtor({ sampleRate: 16e3 });
			const playCtx = new AudioCtxCtor({ sampleRate: 24e3 });
			micCtxRef.current = micCtx;
			playCtxRef.current = playCtx;
			await Promise.all([micCtx.state === "suspended" ? micCtx.resume() : Promise.resolve(), playCtx.state === "suspended" ? playCtx.resume() : Promise.resolve()]);
			const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/api/live-translate?target=${encodeURIComponent(chosenTarget)}&voice=${encodeURIComponent(chosenVoice)}`;
			const ws = new WebSocket(wsUrl);
			wsRef.current = ws;
			ws.onmessage = (event) => {
				try {
					const payload = JSON.parse(event.data);
					if (payload.error) {
						setErrorMsg(payload.error);
						setStatus("error");
						stopSession();
						return;
					}
					if (payload.type === "ready") setStatus("live");
					if (payload.interrupted) stopQueuedAudio();
					if (payload.inputTranscript) {
						liveSpokenRef.current += payload.inputTranscript;
						setLiveSpoken(liveSpokenRef.current);
					}
					if (payload.outputTranscript) {
						liveTranslatedRef.current += payload.outputTranscript;
						setLiveTranslated(liveTranslatedRef.current);
					}
					if (payload.audio) schedulePcmPlayback(payload.audio);
					if (payload.turnComplete) {
						const spoken = liveSpokenRef.current.trim();
						const translated = liveTranslatedRef.current.trim();
						if (spoken || translated) {
							const id = turnCounterRef.current++;
							const dir = targetLangRef.current;
							setTurns((prev) => [...prev, {
								id,
								spoken,
								translated,
								target: dir
							}]);
						}
						liveSpokenRef.current = "";
						liveTranslatedRef.current = "";
						setLiveSpoken("");
						setLiveTranslated("");
					}
				} catch {}
			};
			ws.onerror = () => {
				setErrorMsg("Unable to connect live translation stream");
				setStatus("error");
			};
			ws.onclose = () => {
				if (wsRef.current === ws) {
					wsRef.current = null;
					setStatus((prev) => prev === "error" ? "error" : "idle");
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
				for (let i = 0; i < rawChannel.length; i += 8) sumSq += rawChannel[i] * rawChannel[i];
				const rms = Math.sqrt(sumSq / Math.max(1, Math.floor(rawChannel.length / 8)));
				setMicLevel(Math.min(1, rms * 6));
				const base64 = float32ToBase64Pcm16(downsampleTo16k(rawChannel, micCtx.sampleRate));
				activeWs.send(JSON.stringify({ audio: base64 }));
			};
			source.connect(processor);
			processor.connect(muteGain);
			muteGain.connect(micCtx.destination);
			processorRef.current = processor;
		} catch (err) {
			const message = err instanceof DOMException && err.name === "NotAllowedError" ? t.micDenied : err instanceof Error ? err.message : "Failed to start microphone";
			setErrorMsg(message);
			setStatus("error");
			stopSession();
		}
	}, [
		schedulePcmPlayback,
		stopQueuedAudio,
		stopSession,
		t.micDenied,
		targetLang,
		voice
	]);
	function handleDirectionChange(next) {
		playTapSound();
		setTargetLang(next);
		if (status === "live" || status === "connecting") startSession(next, voice);
	}
	function handleVoiceChange(next) {
		playTapSound();
		setVoice(next);
		if (status === "live" || status === "connecting") startSession(targetLang, next);
	}
	if (!open) return null;
	const isRunning = status === "live" || status === "connecting";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 grid place-items-center bg-forest-deep/80 p-3 backdrop-blur-xs sm:p-6",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": t.badge,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber/40 bg-white text-[#1b241b] shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-4 bg-forest px-5 py-4 text-white sm:px-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-0.5 text-[11px] font-bold text-forest-deep uppercase",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Languages, {
								className: "size-3.5",
								"aria-hidden": true
							}), t.badge]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mt-2 text-xl font-extrabold tracking-tight sm:text-2xl",
							children: t.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-white/80",
							children: t.subtitle
						})
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							playTapSound();
							stopSession();
							onClose();
						},
						"aria-label": t.closeLabel,
						className: "grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-amber hover:text-forest-deep",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4.5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-b border-[#e7e4db] bg-soft px-5 py-3.5 sm:px-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex rounded-full border border-[#dfd9c8] bg-white p-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleDirectionChange("hi"),
								className: `rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${targetLang === "hi" ? "bg-forest text-white shadow-xs" : "text-[#475047] hover:text-forest-deep"}`,
								children: t.dirEnToHi
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleDirectionChange("en"),
								className: `rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${targetLang === "en" ? "bg-forest text-white shadow-xs" : "text-[#475047] hover:text-forest-deep"}`,
								children: t.dirHiToEn
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs font-bold text-[#3b423b]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, {
									className: "size-3.5 text-forest",
									"aria-hidden": true
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									children: t.voiceLabel
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: voice,
									onChange: (e) => handleVoiceChange(e.target.value),
									className: "rounded-full border border-[#dfd9c8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1b241b]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "mirror",
											children: t.voiceMirror
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Kore",
											children: "Kore"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Puck",
											children: "Puck"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Zephyr",
											children: "Zephyr"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "Aoede",
											children: "Aoede"
										})
									]
								})
							]
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					ref: scrollRef,
					className: "min-h-56 flex-1 space-y-3 overflow-y-auto bg-white p-5 sm:p-6",
					children: [
						errorMsg ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800",
							children: errorMsg
						}) : null,
						turns.length === 0 && !liveSpoken && !liveTranslated && !errorMsg ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid min-h-44 place-items-center rounded-2xl border border-dashed border-[#dedad0] bg-soft/60 p-6 text-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto grid size-12 place-items-center rounded-full bg-amber/20 text-forest",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, {
									className: "size-5",
									"aria-hidden": true
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 max-w-sm text-sm font-medium text-[#475047]",
								children: t.readyHint
							})] })
						}) : null,
						turns.map((turn) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 rounded-2xl border border-[#e7e4db] bg-soft p-4",
							children: [turn.spoken ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold tracking-wider text-[#5c635b] uppercase",
								children: t.spokenLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-sm font-medium text-[#1b241b]",
								children: turn.spoken
							})] }) : null, turn.translated ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-[#e2dfd4] pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] font-bold tracking-wider text-forest uppercase",
									children: [
										t.translatedLabel,
										" (",
										turn.target === "hi" ? "हिंदी" : "English",
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-base font-bold text-forest-deep",
									children: turn.translated
								})]
							}) : null]
						}, turn.id)),
						liveSpoken || liveTranslated ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 rounded-2xl border-2 border-amber bg-amber/10 p-4",
							children: [liveSpoken ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-bold tracking-wider text-[#5c635b] uppercase",
								children: t.spokenLabel
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-sm font-medium text-[#1b241b]",
								children: liveSpoken
							})] }) : null, liveTranslated ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-amber/30 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-bold tracking-wider text-forest uppercase",
									children: t.translatedLabel
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-base font-bold text-forest-deep",
									children: liveTranslated
								})]
							}) : null]
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-3 border-t border-[#e7e4db] bg-soft px-5 py-4 sm:px-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-3",
						children: isRunning ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs font-bold text-forest",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "relative flex size-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "relative inline-flex size-3 rounded-full bg-forest" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: status === "connecting" ? t.connecting : t.listening }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "ml-1 flex h-4 items-end gap-0.5",
									"aria-hidden": true,
									children: [
										.35,
										.7,
										1,
										.6
									].map((mult, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-1 rounded-full bg-forest transition-all duration-75",
										style: { height: `${Math.max(4, Math.round((micLevel * mult + .15) * 14))}px` }
									}, idx))
								})
							]
						}) : turns.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								playTapSound();
								setTurns([]);
							},
							className: "rounded-full border border-[#d6d3c9] bg-white px-4 py-2 text-xs font-bold text-[#475047] hover:text-forest-deep",
							children: t.clear
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-semibold text-[#5c635b]",
							children: "16kHz PCM → 24kHz Audio"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							playTapSound();
							if (isRunning) stopSession();
							else startSession();
						},
						className: `press inline-flex items-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-bold shadow-md transition-colors ${isRunning ? "bg-red-600 text-white hover:bg-red-700" : "bg-forest text-white hover:bg-forest-deep"}`,
						children: [isRunning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, {
							className: "size-4",
							"aria-hidden": true
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, {
							className: "size-4 text-amber",
							"aria-hidden": true
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isRunning ? t.stopBtn : t.startBtn })]
					})]
				})
			]
		})
	});
}
var SITE_COPY = {
	en: {
		nav: [
			{
				href: "#home",
				label: "Home"
			},
			{
				href: "#facilities",
				label: "Facilities"
			},
			{
				href: "#about",
				label: "About"
			},
			{
				href: "#spaces",
				label: "Spaces"
			},
			{
				href: "#plans",
				label: "Plans"
			},
			{
				href: "#contact",
				label: "Contact"
			}
		],
		ribbon: [
			"High Speed WiFi",
			"CCTV Security",
			"AC & Non AC Rows",
			"Private Desk Lamps",
			"6 AM to 11 PM Open",
			"Peaceful Study Hall"
		],
		hero: {
			badge: "Admission Open in Jamui",
			titleTop: "A Peaceful",
			titleItalic: "Study Hall",
			titleBottom: "Built for Serious Focus",
			descPrefix: "Near MBS Mall Jhajha Bus Stand Jamui",
			descMiddle: " step into quiet private desks with bright lamp lighting high speed WiFi 24/7 CCTV safety and comfortable ",
			descHighlight: "AC & Non AC",
			descSuffix: " seating",
			ctaPlans: "Explore Seat Plans",
			ctaCall: "Call",
			ctaVoice: "Voice Translate",
			hoursBadgeTop: "6 AM to 11 PM",
			hoursBadgeBottom: "Open Daily",
			pillPeaceful: "Peaceful Environment",
			pillZones: "AC & Non AC Rows"
		},
		facilities: {
			eyebrow: "Facilities",
			titleItalic: "Facilities",
			titleRest: "We Provide",
			checkAvail: "Check Availability",
			items: [
				{
					title: "High Speed WiFi",
					detail: "Stable broadband across every row for online classes mock tests and PDF notes",
					actionLabel: "Check desk speed",
					href: "#contact"
				},
				{
					title: "CCTV & Discipline",
					detail: "Round the clock camera coverage and a calm hall where students study without disturbance",
					actionLabel: "Read house rules",
					href: "#routine"
				},
				{
					title: "AC & Non AC Rows",
					detail: "Choose air conditioned comfort or airy non AC seating with bright individual lamps",
					actionLabel: "Explore seat plans",
					href: "#plans"
				}
			]
		},
		director: {
			eyebrow: "Our Leadership",
			titlePrefix: "Meet Our",
			titleItalic: "Director",
			role: "Director – Namrata Study Library",
			name: "Niraj Kumar",
			subtitle: "Law Student | Aspiring Legal Professional",
			bio: "Guiding a focused, disciplined, and peaceful study environment at Namrata Study Library for every board and competitive exam aspirant in Jamui."
		},
		about: {
			eyebrow: "About the Hall",
			titlePrefix: "Why",
			titleItalic: "Namrata Study Library?",
			body: "Located near MBS Mall at Jhajha Bus Stand in Jamui Namrata Study Library was created for giving board and competitive exam students a calm disciplined desk from early morning to late night Sit for ten minutes at the front desk first and keep your seat only when the hall feels right",
			tags: [
				"UPSC / BPSC",
				"Board Exams",
				"SSC & Railway",
				"WiFi & CCTV"
			],
			metrics: [
				{
					value: "6 to 11",
					label: "AM to PM Daily Hours"
				},
				{
					value: "2 Zones",
					label: "AC & Non AC Rows"
				},
				{
					value: "10 Min",
					label: "Free Trial Sit In"
				}
			],
			cta: "Visit Front Desk"
		},
		essentials: {
			eyebrow: "Inside Every Row",
			titleItalic: "Exploring What Powers",
			titleBottom: "Long Study Hours",
			items: [
				{
					stat: "Fast",
					label: "Hall WiFi"
				},
				{
					stat: "24/7",
					label: "CCTV Watch"
				},
				{
					stat: "2 Zones",
					label: "AC & Non AC"
				},
				{
					stat: "Bright",
					label: "Desk Light"
				},
				{
					stat: "Clean",
					label: "RO Water"
				},
				{
					stat: "Zero",
					label: "Hall Noise"
				}
			]
		},
		spaces: {
			eyebrow: "Look Inside",
			titlePrefix: "Our",
			titleItalic: "Study Spaces",
			viewPoster: "View Admission Poster",
			items: [
				{
					tags: [
						"Quiet Row",
						"Individual Carrels",
						"Bright Lights"
					],
					title: "Main Reading Hall Individual Study Cubicles",
					caption: "Main study hall with dedicated partitions and comfortable seating"
				},
				{
					tags: [
						"Front Desk",
						"Admission",
						"Seat Check"
					],
					title: "Reception Desk Admission & Seat Allocation",
					caption: "Front desk reception near MBS Mall Jhajha Bus Stand Jamui"
				},
				{
					tags: [
						"Private Desk",
						"Study Lamp",
						"Power Socket"
					],
					title: "Dedicated Carrel Personal Lamp & Privacy Divider",
					caption: "Wide desk space with focused lamp lighting for long revision sessions"
				},
				{
					tags: [
						"Evening Shift",
						"Air Conditioned",
						"Calm Zone"
					],
					title: "Evening & Late Study Zone Calm Atmosphere",
					caption: "Clean evening aisles open until 11 PM for late night preparation"
				}
			],
			posterCaption: "Official Admission Notice Study Focus Discipline"
		},
		routine: {
			eyebrow: "Discipline & Timings",
			titleStart: "Daily",
			titleItalic: "Routine & Library",
			titleEnd: "Rules",
			scheduleTitle: "Daily Hall Schedule",
			scheduleSub: "Open 6:00 AM to 11:00 PM every day",
			schedule: [
				{
					time: "6:00 AM",
					title: "Doors Open & Hall Prep",
					desc: "Lights on fresh water filled and desks wiped clean before early morning students arrive"
				},
				{
					time: "8:00 AM",
					title: "Morning Focus Shift",
					desc: "School board and competitive exam students settle into quiet uninterrupted study"
				},
				{
					time: "2:00 PM",
					title: "Afternoon Deep Work",
					desc: "Calm afternoon hours suited for full mock tests answer writing and revision"
				},
				{
					time: "11:00 PM",
					title: "Closing Bell",
					desc: "Last desk lights turn off at 11 PM so the hall rests ready for 6 AM the next day"
				}
			],
			rulesTitle: "House Rules",
			rulesSub: "Simple habits that keep every row quiet",
			rules: [
				{
					tag: "Seat Policy",
					title: "One Student One Desk",
					desc: "Monthly desks are never double booked and your books and spot stay reserved for you"
				},
				{
					tag: "Audio Discipline",
					title: "Phones Stay Silent",
					desc: "Voice calls happen outside the reading zone and inside only pages turn quietly"
				},
				{
					tag: "Cleanliness",
					title: "No Food at the Desk",
					desc: "Clean drinking water is available near the front desk so desks stay neat for study"
				},
				{
					tag: "Movement",
					title: "Calm Entry & Exit",
					desc: "Walk softly along the aisle during breaks so fellow students keep their focus"
				}
			]
		},
		plans: {
			eyebrow: "Seat Options",
			titlePrefix: "Flexible",
			titleItalic: "Study Plans",
			askFee: "Ask Fee at Desk",
			items: [
				{
					id: "day",
					name: "Day Pass",
					badge: "Walk In",
					headline: "1 Day",
					sub: "Flexible Desk",
					highlighted: false,
					cta: "Enquire for Day Seat",
					features: [
						"Full day reading hall access",
						"High speed WiFi included",
						"Individual desk lighting & plug",
						"Clean RO drinking water",
						"Quote shared directly at desk"
					]
				},
				{
					id: "month",
					name: "Monthly Seat",
					badge: "Most Popular",
					headline: "30 Days",
					sub: "Reserved Carrel",
					highlighted: true,
					cta: "Reserve Monthly Seat",
					features: [
						"Dedicated fixed personal desk",
						"Choice of AC or Non AC row",
						"6 AM to 11 PM hall access",
						"Keep study books neatly on desk",
						"Best monthly value at front desk"
					]
				},
				{
					id: "season",
					name: "Exam Season",
					badge: "Long Term",
					headline: "90 Days",
					sub: "Exam Cycle",
					highlighted: false,
					cta: "Reserve Exam Seat",
					features: [
						"Priority quiet row placement",
						"Unbroken 3 month seat hold",
						"Full WiFi & 24/7 CCTV watch",
						"Ideal for UPSC BPSC & SSC",
						"Discounted quarterly desk rate"
					]
				}
			],
			footnote: "Exact seat fees depend on AC or Non AC row and are shared transparently at the front desk or on WhatsApp"
		},
		contact: {
			eyebrow: "Visit or Enquire",
			titleStart: "Let’s Reserve",
			titleItalic: "Your Study",
			titleEnd: "Seat Today",
			desc: "Walk in for a free 10 minute trial sit in or call ahead and we will keep a desk ready for you to inspect",
			hoursLine: "6:00 AM to 11:00 PM Open All Week",
			examsLine: "Boards School & Competitive Exams",
			whatsappBtn: "WhatsApp Us",
			mapsBtn: "Google Maps",
			instaBtn: "Instagram",
			voiceHelpBtn: "Live Voice Help",
			formName: "Your Name *",
			formNamePh: "Rahul Kumar",
			formPhone: "Mobile Number *",
			formPhonePh: "10 digit number",
			formCourse: "Preparing For *",
			courses: [
				"Competitive exams (UPSC BPSC SSC)",
				"Board exams (10th & 12th)",
				"Railway Police & Banking",
				"College & Self Study"
			],
			formPlan: "Seat Plan *",
			formNote: "Preferred Row or Question",
			formNotePh: "Mention AC or Non AC preference or when you plan to visit",
			submitBtn: "Submit Seat Enquiry",
			savedTitle: "Seat note saved for",
			savedDesc: "Show this at the desk when you walk in or send it directly on WhatsApp",
			sendWa: "Send on WhatsApp",
			errName: "Please enter your full name so we can reserve a seat preview for you",
			errPhone: "Please enter a valid 10 digit Indian mobile number"
		},
		faq: {
			eyebrow: "FAQs",
			titlePrefix: "Questions?",
			titleItalic: "Look here",
			items: [
				{
					q: "Can I visit and try a desk before taking admission?",
					a: "Yes walk in near MBS Mall Jhajha Bus Stand and sit at an open desk for ten minutes first Take a seat only if the lighting chair and silence feel right for your study"
				},
				{
					q: "Do you offer both AC and Non AC seating rows?",
					a: "Yes both AC and ventilated Non AC rows are open daily You can pick whichever row fits your comfort and budget when confirming your shift at the front desk"
				},
				{
					q: "What are the daily opening and closing timings?",
					a: "Namrata Study Library opens at 6:00 AM every morning and stays open until 11:00 PM at night giving early risers and late evening learners full flexibility"
				},
				{
					q: "Are WiFi CCTV and power sockets available at the desk?",
					a: "Every study zone is covered by high speed hall WiFi and CCTV cameras and study carrels are equipped with bright lighting and charging access for laptops or tablets"
				},
				{
					q: "How are monthly seat fees decided?",
					a: "Fees depend on whether you select an AC or Non AC row and your chosen shift duration Call or WhatsApp us or visit the front desk for exact current seat rates"
				}
			]
		},
		footer: {
			headingStart: "Let’s",
			headingItalic: "Connect",
			headingEnd: "there",
			callBtn: "Call for Admission",
			blurb: "Quiet private desks bright lighting WiFi CCTV and AC & Non AC comfort in the heart of Jamui",
			navTitle: "Navigation",
			contactTitle: "Contact",
			hoursDaily: "6:00 AM to 11:00 PM Daily",
			quickTitle: "Quick Visit",
			quickDesc: "Message us on WhatsApp before visiting to check AC or Non AC seat availability",
			quickWa: "Message on WhatsApp",
			rights: "Namrata Study Library Jamui All Rights Reserved",
			motto: "Study Focus Discipline"
		},
		topbar: {
			whatsapp: "WhatsApp",
			call: "Call",
			translateShort: "Voice",
			loaderLabel: "Loading"
		},
		notice: {
			label: "Notice",
			defaultText: "Admission Open · AC & Non-AC Seats Available · Free 10-Min Trial Visit Daily",
			dismissLabel: "Dismiss notice"
		}
	},
	hi: {
		nav: [
			{
				href: "#home",
				label: "होम"
			},
			{
				href: "#facilities",
				label: "सुविधाएं"
			},
			{
				href: "#about",
				label: "परिचय"
			},
			{
				href: "#spaces",
				label: "स्टडी हॉल"
			},
			{
				href: "#plans",
				label: "प्लान्स"
			},
			{
				href: "#contact",
				label: "संपर्क"
			}
		],
		ribbon: [
			"तेज़ वाईफाई",
			"सीसीटीवी सुरक्षा",
			"AC और Non AC सीटें",
			"अलग डेस्क लैंप",
			"सुबह 6 से रात 11 बजे",
			"शांत पढ़ाई का माहौल"
		],
		hero: {
			badge: "जमुई में प्रवेश शुरू",
			titleTop: "एक शांत",
			titleItalic: "स्टडी हॉल",
			titleBottom: "गंभीर पढ़ाई के लिए",
			descPrefix: "एमबीएस मॉल झाझा बस स्टैंड जमुई के पास",
			descMiddle: " शांत निजी डेस्क तेज डेस्क लाइट हाई स्पीड वाईफाई 24/7 सीसीटीवी सुरक्षा और आरामदायक ",
			descHighlight: "AC और Non AC",
			descSuffix: " सीटिंग का अनुभव करें",
			ctaPlans: "सीट प्लान देखें",
			ctaCall: "कॉल करें",
			ctaVoice: "आवाज़ अनुवाद",
			hoursBadgeTop: "सुबह 6 से रात 11",
			hoursBadgeBottom: "प्रतिदिन खुला",
			pillPeaceful: "शांत वातावरण",
			pillZones: "AC और Non AC ज़ोन"
		},
		facilities: {
			eyebrow: "सुविधाएं",
			titleItalic: "हमारी प्रमुख",
			titleRest: "सुविधाएं",
			checkAvail: "सीट उपलब्धता देखें",
			items: [
				{
					title: "हाई स्पीड वाईफाई",
					detail: "ऑनलाइन क्लास मॉक टेस्ट और PDF नोट्स के लिए हर कतार में स्थिर ब्रॉडबैंड इंटरनेट",
					actionLabel: "डेस्क स्पीड पूछें",
					href: "#contact"
				},
				{
					title: "सीसीटीवी और अनुशासन",
					detail: "24 घंटे कैमरा निगरानी और शांत माहौल ताकि छात्र बिना किसी शोर के पढ़ाई कर सकें",
					actionLabel: "हॉल नियम पढ़ें",
					href: "#routine"
				},
				{
					title: "AC और Non AC कतारें",
					detail: "अपनी पसंद के अनुसार वातानुकूलित या हवादार Non AC सीट और निजी लैंप चुनें",
					actionLabel: "सीट प्लान देखें",
					href: "#plans"
				}
			]
		},
		director: {
			eyebrow: "हमारा नेतृत्व",
			titlePrefix: "हमारे",
			titleItalic: "निदेशक से मिलें",
			role: "निदेशक – नम्रता स्टडी लाइब्रेरी",
			name: "नीरज कुमार",
			subtitle: "लॉ स्टूडेंट | भावी विधिक पेशेवर",
			bio: "जमुई में बोर्ड और प्रतियोगी परीक्षाओं की तैयारी करने वाले हर छात्र के लिए शांत, अनुशासित और एकाग्र अध्ययन का माहौल बनाने के लिए समर्पित।"
		},
		about: {
			eyebrow: "लाइब्रेरी परिचय",
			titlePrefix: "क्यों चुनें",
			titleItalic: "नम्रता स्टडी लाइब्रेरी?",
			body: "जमुई के झाझा बस स्टैंड स्थित एमबीएस मॉल के पास नम्रता स्टडी लाइब्रेरी को बोर्ड और प्रतियोगी परीक्षाओं की तैयारी करने वाले छात्रों के लिए बनाया गया है पहले दस मिनट डेस्क पर बैठकर माहौल जांचें और पसंद आने पर ही सीट पक्की करें",
			tags: [
				"UPSC / BPSC",
				"बोर्ड परीक्षा",
				"SSC और रेलवे",
				"वाईफाई और CCTV"
			],
			metrics: [
				{
					value: "6 से 11",
					label: "सुबह से रात समय"
				},
				{
					value: "2 ज़ोन",
					label: "AC और Non AC"
				},
				{
					value: "10 मिनट",
					label: "फ्री ट्रायल सिटिंग"
				}
			],
			cta: "रिसेप्शन पर मिलें"
		},
		essentials: {
			eyebrow: "हर कतार में शामिल",
			titleItalic: "लगातार लंबी पढ़ाई",
			titleBottom: "के लिए जरूरी सुविधाएं",
			items: [
				{
					stat: "तेज़",
					label: "हॉल वाईफाई"
				},
				{
					stat: "24/7",
					label: "CCTV निगरानी"
				},
				{
					stat: "2 ज़ोन",
					label: "AC और Non AC"
				},
				{
					stat: "उजाला",
					label: "निजी डेस्क लाइट"
				},
				{
					stat: "शुद्ध",
					label: "RO पानी"
				},
				{
					stat: "शून्य",
					label: "हॉल शोर"
				}
			]
		},
		spaces: {
			eyebrow: "अंदर की झलक",
			titlePrefix: "हमारा",
			titleItalic: "स्टडी स्पेस",
			viewPoster: "प्रवेश पोस्टर देखें",
			items: [
				{
					tags: [
						"शांत कतार",
						"निजी केबिन",
						"तेज़ रोशनी"
					],
					title: "मुख्य रीडिंग हॉल और निजी स्टडी केबिन",
					caption: "अलग पार्टीशन और आरामदायक कुर्सी के साथ मुख्य अध्ययन कक्ष"
				},
				{
					tags: [
						"फ्रंट डेस्क",
						"एडमिशन",
						"सीट चयन"
					],
					title: "रिसेप्शन डेस्क प्रवेश और सीट आवंटन",
					caption: "एमबीएस मॉल झाझा बस स्टैंड जमुई के पास फ्रंट डेस्क"
				},
				{
					tags: [
						"प्राइवेट डेस्क",
						"स्टडी लैंप",
						"चार्जिंग पॉइंट"
					],
					title: "पर्सनल लैंप और प्राइवेसी डिवाइडर डेस्क",
					caption: "लंबे रिवीजन और लैपटॉप पढ़ाई के लिए चौड़ा निजी डेस्क"
				},
				{
					tags: [
						"शाम की शिफ्ट",
						"एयर कंडीशन",
						"शांत ज़ोन"
					],
					title: "शाम और देर रात पढ़ाई का शांत माहौल",
					caption: "रात 11 बजे तक खुली साफ सुथरी और सुरक्षित कतारें"
				}
			],
			posterCaption: "आधिकारिक प्रवेश सूचना पढ़ाई एकाग्रता अनुशासन"
		},
		routine: {
			eyebrow: "अनुशासन और समय",
			titleStart: "दैनिक",
			titleItalic: "समय सारिणी और",
			titleEnd: "नियम",
			scheduleTitle: "दैनिक हॉल समय",
			scheduleSub: "प्रतिदिन सुबह 6:00 से रात 11:00 बजे तक खुला",
			schedule: [
				{
					time: "6:00 AM",
					title: "हॉल खुलना और सफाई",
					desc: "सुबह छात्रों के आने से पहले सभी डेस्क साफ और ताज़ा RO पानी तैयार"
				},
				{
					time: "8:00 AM",
					title: "सुबह की मुख्य शिफ्ट",
					desc: "स्कूल बोर्ड और प्रतियोगी परीक्षा के छात्र शांत पढ़ाई में जुटते हैं"
				},
				{
					time: "2:00 PM",
					title: "दोपहर गहन अध्ययन",
					desc: "मॉक टेस्ट उत्तर लेखन और रिवीजन के लिए शांत दोपहर का समय"
				},
				{
					time: "11:00 PM",
					title: "हॉल बंद समय",
					desc: "रात 11 बजे डेस्क बंद होकर अगले दिन सुबह 6 बजे के लिए तैयार होते हैं"
				}
			],
			rulesTitle: "लाइब्रेरी नियम",
			rulesSub: "सरल आदतें जो हर कतार को शांत रखती हैं",
			rules: [
				{
					tag: "सीट नीति",
					title: "एक छात्र एक डेस्क",
					desc: "मासिक सीट कभी डबल बुक नहीं होती और आपकी जगह सुरक्षित रहती है"
				},
				{
					tag: "ध्वनि नियम",
					title: "फोन साइलेंट रखें",
					desc: "कॉल रीडिंग हॉल के बाहर करें ताकि अंदर केवल पन्ने पलटने की आवाज़ रहे"
				},
				{
					tag: "स्वच्छता",
					title: "डेस्क पर भोजन नहीं",
					desc: "डेस्क साफ रखने के लिए फ्रंट डेस्क के पास शुद्ध पीने का पानी उपलब्ध है"
				},
				{
					tag: "आवाजाही",
					title: "शांत प्रवेश और निकास",
					desc: "ब्रेक के दौरान गलियारे में धीरे चलें ताकि साथियों की एकाग्रता बनी रहे"
				}
			]
		},
		plans: {
			eyebrow: "सीट विकल्प",
			titlePrefix: "सुविधाजनक",
			titleItalic: "स्टडी प्लान्स",
			askFee: "डेस्क पर शुल्क पूछें",
			items: [
				{
					id: "day",
					name: "डे पास",
					badge: "वॉक इन",
					headline: "1 दिन",
					sub: "लचीला डेस्क",
					highlighted: false,
					cta: "डे सीट की जानकारी लें",
					features: [
						"पूरे दिन रीडिंग हॉल एक्सेस",
						"हाई स्पीड वाईफाई शामिल",
						"निजी डेस्क लाइट और प्लग",
						"शुद्ध RO पीने का पानी",
						"डेस्क पर सीधे शुल्क जानकारी"
					]
				},
				{
					id: "month",
					name: "मासिक सीट",
					badge: "सबसे लोकप्रिय",
					headline: "30 दिन",
					sub: "आरक्षित केबिन",
					highlighted: true,
					cta: "मासिक सीट बुक करें",
					features: [
						"स्थायी निजी फिक्स्ड डेस्क",
						"AC या Non AC चुनने का विकल्प",
						"सुबह 6 से रात 11 बजे तक प्रवेश",
						"किताबें डेस्क पर सुरक्षित रखें",
						"फ्रंट डेस्क पर सबसे बेहतर मासिक प्लान"
					]
				},
				{
					id: "season",
					name: "परीक्षा सत्र",
					badge: "दीर्घकालिक",
					headline: "90 दिन",
					sub: "एग्जाम साइकिल",
					highlighted: false,
					cta: "एग्जाम सीट बुक करें",
					features: [
						"शांत कतार में प्राथमिकता सीट",
						"लगातार 3 महीने सीट आरक्षित",
						"फुल वाईफाई और 24/7 CCTV सुरक्षा",
						"UPSC BPSC और SSC के लिए श्रेष्ठ",
						"तिमाही प्लान पर विशेष छूट"
					]
				}
			],
			footnote: "सटीक शुल्क AC या Non AC कतार और शिफ्ट पर निर्भर करता है जिसे फ्रंट डेस्क या व्हाट्सएप पर बताया जाता है"
		},
		contact: {
			eyebrow: "आएं या संपर्क करें",
			titleStart: "आज ही अपनी",
			titleItalic: "स्टडी सीट",
			titleEnd: "आरक्षित करें",
			desc: "10 मिनट के मुफ्त ट्रायल के लिए सीधे आएं या पहले कॉल करें हम आपके देखने के लिए डेस्क तैयार रखेंगे",
			hoursLine: "सुबह 6:00 से रात 11:00 बजे पूरे सप्ताह खुला",
			examsLine: "बोर्ड स्कूल और प्रतियोगी परीक्षाएं",
			whatsappBtn: "व्हाट्सएप करें",
			mapsBtn: "गूगल मैप्स",
			instaBtn: "इंस्टाग्राम",
			voiceHelpBtn: "आवाज़ अनुवाद सहायता",
			formName: "आपका नाम *",
			formNamePh: "राहुल कुमार",
			formPhone: "मोबाइल नंबर *",
			formPhonePh: "10 अंकों का नंबर",
			formCourse: "तैयारी का विषय *",
			courses: [
				"प्रतियोगी परीक्षा (UPSC BPSC SSC)",
				"बोर्ड परीक्षा (10वीं और 12वीं)",
				"रेलवे पुलिस और बैंकिंग",
				"कॉलेज और सेल्फ स्टडी"
			],
			formPlan: "सीट प्लान *",
			formNote: "पसंदीदा कतार या प्रश्न",
			formNotePh: "AC या Non AC पसंद या आने का समय लिखें",
			submitBtn: "सीट पूछताछ भेजें",
			savedTitle: "सीट नोट सुरक्षित हो गया",
			savedDesc: "आने पर यह रिसेप्शन पर दिखाएं या सीधे व्हाट्सएप पर भेजें",
			sendWa: "व्हाट्सएप पर भेजें",
			errName: "कृपया अपना पूरा नाम लिखें ताकि हम सीट प्रीव्यू रख सकें",
			errPhone: "कृपया सही 10 अंकों का भारतीय मोबाइल नंबर डालें"
		},
		faq: {
			eyebrow: "सामान्य प्रश्न",
			titlePrefix: "सवाल हैं?",
			titleItalic: "यहाँ देखें",
			items: [
				{
					q: "क्या मैं एडमिशन लेने से पहले सीट पर बैठकर देख सकता हूँ?",
					a: "जी हाँ एमबीएस मॉल झाझा बस स्टैंड के पास आकर पहले 10 मिनट खाली डेस्क पर बैठकर देख लें रोशनी कुर्सी और शांति पसंद आने पर ही एडमिशन लें"
				},
				{
					q: "क्या यहाँ AC और Non AC दोनों तरह की सीटें उपलब्ध हैं?",
					a: "जी हाँ दोनों AC और हवादार Non AC कतारें प्रतिदिन खुली रहती हैं आप फ्रंट डेस्क पर अपनी सुविधा और बजट के अनुसार सीट चुन सकते हैं"
				},
				{
					q: "लाइब्रेरी खुलने और बंद होने का समय क्या है?",
					a: "नम्रता स्टडी लाइब्रेरी हर सुबह 6:00 बजे खुलती है और रात 11:00 बजे तक खुली रहती है"
				},
				{
					q: "क्या डेस्क पर वाईफाई CCTV और चार्जिंग सुविधा मिलती है?",
					a: "हर स्टडी ज़ोन हाई स्पीड वाईफाई और CCTV से जुड़ा है और हर केबिन में डेस्क लाइट व लैपटॉप मोबाइल चार्जिंग सॉकेट मौजूद है"
				},
				{
					q: "मासिक सीट शुल्क कैसे तय होता है?",
					a: "शुल्क AC या Non AC कतार और आपकी शिफ्ट पर निर्भर करता है सटीक दर जानने के लिए कॉल व्हाट्सएप या फ्रंट डेस्क पर संपर्क करें"
				}
			]
		},
		footer: {
			headingStart: "आइए",
			headingItalic: "जुड़ें",
			headingEnd: "हमसे",
			callBtn: "एडमिशन के लिए कॉल करें",
			blurb: "जमुई के बीचोबीच शांत निजी डेस्क तेज रोशनी वाईफाई CCTV और AC व Non AC की सुविधा",
			navTitle: "नेविगेशन",
			contactTitle: "संपर्क",
			hoursDaily: "सुबह 6:00 से रात 11:00 प्रतिदिन",
			quickTitle: "त्वरित विज़िट",
			quickDesc: "आने से पहले AC या Non AC सीट की उपलब्धता जानने के लिए व्हाट्सएप पर संदेश भेजें",
			quickWa: "व्हाट्सएप पर संदेश भेजें",
			rights: "नम्रता स्टडी लाइब्रेरी जमुई सर्वाधिकार सुरक्षित",
			motto: "अध्ययन एकाग्रता अनुशासन"
		},
		topbar: {
			whatsapp: "व्हाट्सएप",
			call: "कॉल",
			translateShort: "अनुवाद",
			loaderLabel: "लोडिंग"
		},
		notice: {
			label: "सूचना",
			defaultText: "एडमिशन शुरू · AC व Non-AC सीट उपलब्ध · प्रतिदिन 10 मिनट का फ्री ट्रायल",
			dismissLabel: "सूचना बंद करें"
		}
	}
};
var DEFAULT_PLACE = "Near MBS Mall Jhajha Bus Stand Jamui Bihar";
var DEFAULT_PHONE = "9341377075";
var DEFAULT_PHONE_PRETTY = "93413 77075";
var MAP_URL = "https://maps.app.goo.gl/PGb2fobTKrXJexem6?g_st=iw";
var INSTAGRAM_URL = "https://www.instagram.com/namratalibrary/";
var FACILITY_ICONS = [
	Wifi,
	Cctv,
	AirVent
];
var ESSENTIAL_ICONS = [
	Wifi,
	Cctv,
	AirVent,
	Lightbulb,
	Droplets,
	VolumeX
];
var SPACE_IMAGES = [
	{
		src: "/library/real-hall-hd.jpg",
		alt: "Namrata Study Library main reading hall with individual cubicles"
	},
	{
		src: "/library/real-reception-hd.jpg",
		alt: "Namrata Library reception counter and wooden backdrop"
	},
	{
		src: "/library/desk.jpg",
		alt: "Private study desk with warm reading lamp and privacy partition"
	},
	{
		src: "/library/reception-clean.jpg",
		alt: "Evening study hall atmosphere with calm warm lighting"
	}
];
var POSTER_IMAGE = {
	src: "/library/poster-hd.jpg",
	alt: "Namrata Study Library admission poster with Jamui address and contact details"
};
var EMPTY_FORM = {
	name: "",
	phone: "",
	course: "Competitive exams (UPSC BPSC SSC)",
	plan: "month",
	note: ""
};
function LibrarySite() {
	const [lang, setLang] = (0, import_react.useState)("en");
	const [translatorOpen, setTranslatorOpen] = (0, import_react.useState)(false);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const [photoIndex, setPhotoIndex] = (0, import_react.useState)(null);
	const [openFaq, setOpenFaq] = (0, import_react.useState)(1);
	const [form, setForm] = (0, import_react.useState)(EMPTY_FORM);
	const [error, setError] = (0, import_react.useState)("");
	const [sentEnquiry, setSentEnquiry] = (0, import_react.useState)(null);
	const [loaderVisible, setLoaderVisible] = (0, import_react.useState)(true);
	const [loaderSliding, setLoaderSliding] = (0, import_react.useState)(false);
	const [soundOn, setSoundOn] = (0, import_react.useState)(true);
	const [phone, setPhone] = (0, import_react.useState)(DEFAULT_PHONE);
	const [phonePretty, setPhonePretty] = (0, import_react.useState)(DEFAULT_PHONE_PRETTY);
	const [place, setPlace] = (0, import_react.useState)(DEFAULT_PLACE);
	const [year, setYear] = (0, import_react.useState)(2026);
	const [noticeInfo, setNoticeInfo] = (0, import_react.useState)(null);
	const [noticeDismissed, setNoticeDismissed] = (0, import_react.useState)(false);
	const t = SITE_COPY[lang];
	const liveNoticeText = noticeDismissed ? "" : noticeInfo !== null ? noticeInfo.active ? noticeInfo.text : "" : t.notice.defaultText;
	const allGalleryPhotos = [...SPACE_IMAGES.map((img, i) => ({
		...img,
		caption: t.spaces.items[i]?.caption ?? ""
	})), {
		...POSTER_IMAGE,
		caption: t.spaces.posterCaption
	}];
	(0, import_react.useEffect)(() => {
		setYear((/* @__PURE__ */ new Date()).getFullYear());
		try {
			const savedLang = localStorage.getItem("namrata-lang");
			if (savedLang === "hi" || savedLang === "en") setLang(savedLang);
		} catch {}
	}, []);
	(0, import_react.useEffect)(() => {
		setSoundOn(isSoundEnabled());
		const unlock = () => {
			if (isSoundEnabled()) {
				unlockSound();
				playBubbleSound(1.05);
			}
			window.removeEventListener("pointerdown", unlock);
			window.removeEventListener("keydown", unlock);
		};
		window.addEventListener("pointerdown", unlock, { passive: true });
		window.addEventListener("keydown", unlock, { passive: true });
		return () => {
			window.removeEventListener("pointerdown", unlock);
			window.removeEventListener("keydown", unlock);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
		const seen = (() => {
			try {
				return window.sessionStorage.getItem("namrata-splash-seen") === "1";
			} catch {
				return false;
			}
		})();
		if (reduce || seen) {
			setLoaderVisible(false);
			return;
		}
		try {
			window.sessionStorage.setItem("namrata-splash-seen", "1");
		} catch {}
		const slideTimer = window.setTimeout(() => setLoaderSliding(true), 420);
		const hideTimer = window.setTimeout(() => setLoaderVisible(false), 900);
		return () => {
			window.clearTimeout(slideTimer);
			window.clearTimeout(hideTimer);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		readPublicLibraryInfo().then((info) => {
			if (!info) return;
			const digits = info.phone?.replace(/\D/g, "").slice(-10);
			if (digits && /^[0-9]{10}$/.test(digits)) {
				setPhone(digits);
				setPhonePretty(`${digits.slice(0, 5)} ${digits.slice(5)}`);
			}
			if (info.place?.trim()) setPlace(info.place.trim());
			if (typeof info.noticeActive === "boolean") setNoticeInfo({
				active: info.noticeActive,
				text: (info.noticeText ?? "").trim()
			});
		}).catch(() => void 0);
	}, []);
	(0, import_react.useEffect)(() => {
		if (photoIndex === null) return;
		const total = SPACE_IMAGES.length + 1;
		const onKey = (event) => {
			if (event.key === "Escape") setPhotoIndex(null);
			if (event.key === "ArrowRight") setPhotoIndex((i) => i === null ? null : (i + 1) % total);
			if (event.key === "ArrowLeft") setPhotoIndex((i) => i === null ? null : (i + total - 1) % total);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [photoIndex]);
	function switchLanguage(next) {
		playTapSound();
		setLang(next);
		setForm((prev) => ({
			...prev,
			course: SITE_COPY[next].contact.courses[0]
		}));
		try {
			localStorage.setItem("namrata-lang", next);
		} catch {}
	}
	function toggleSound() {
		const next = !soundOn;
		setSoundEnabled(next);
		setSoundOn(next);
		if (next) {
			unlockSound();
			playBubbleSound(1.2);
		}
	}
	function openGalleryPhoto(index) {
		playTapSound();
		setPhotoIndex(index);
	}
	function selectPlanAndScroll(planId) {
		playTapSound();
		setForm((current) => ({
			...current,
			plan: planId
		}));
		setSentEnquiry(null);
		setError("");
		document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" });
	}
	function handleSubmit(event) {
		event.preventDefault();
		const cleanName = form.name.trim();
		const cleanPhone = form.phone.replace(/\D/g, "").slice(-10);
		if (cleanName.length < 2) {
			setError(t.contact.errName);
			return;
		}
		if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
			setError(t.contact.errPhone);
			return;
		}
		const entry = {
			...form,
			name: cleanName,
			phone: cleanPhone,
			at: (/* @__PURE__ */ new Date()).toISOString()
		};
		try {
			const prev = JSON.parse(localStorage.getItem("namrata-enquiries") || "[]");
			localStorage.setItem("namrata-enquiries", JSON.stringify([entry, ...prev].slice(0, 20)));
		} catch {}
		playSuccessChime();
		setError("");
		setSentEnquiry(entry);
		setForm({
			...EMPTY_FORM,
			course: t.contact.courses[0]
		});
	}
	const whatsappDirectUrl = `https://wa.me/91${phone}?text=${encodeURIComponent("Namaste, mujhe Namrata Study Library (Jamui) mein seat ke baare mein jaankari chahiye.")}`;
	const whatsappSubmittedUrl = sentEnquiry ? `https://wa.me/91${phone}?text=${encodeURIComponent(`Namaste, mera naam ${sentEnquiry.name} (${sentEnquiry.phone}) hai. Main ${sentEnquiry.course} ke liye ${t.plans.items.find((p) => p.id === sentEnquiry.plan)?.name ?? "Monthly"} seat dekhna chahta hoon.${sentEnquiry.note ? ` Note: ${sentEnquiry.note}` : ""}`)}` : whatsappDirectUrl;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "font-site min-h-svh overflow-x-clip bg-white text-[#1b241b]",
		children: [
			loaderVisible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `fixed inset-0 z-50 border-b-4 border-amber bg-white shadow-[0_24px_60px_-15px_rgba(29,50,27,0.28)] transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${loaderSliding ? "-translate-y-full pointer-events-none" : "translate-y-0"}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrbitLoader, { label: t.topbar.loaderLabel })
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: loaderVisible ? `transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${loaderSliding ? "translate-y-0" : "translate-y-8"}` : void 0,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
						className: "sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `mx-auto max-w-6xl bg-forest px-4 py-2.5 text-white shadow-lg shadow-forest/15 transition-[border-radius] duration-200 sm:px-6 ${menuOpen ? "rounded-3xl" : "rounded-full"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: "#home",
										className: "flex shrink-0 items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid size-9 place-items-center overflow-hidden rounded-full bg-[#12110e] p-1 shadow-xs ring-1 ring-[#e5c779]/60",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: "/namrata-logo-mark.png",
												alt: "Namrata Library logo",
												className: "size-full object-contain"
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-lg font-extrabold tracking-tight text-white",
											children: lang === "hi" ? "नम्रता" : "Namrata"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
										className: "hidden items-center gap-6 lg:flex",
										"aria-label": "Primary navigation",
										children: t.nav.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: item.href,
											className: "text-sm font-medium text-white/85 transition-colors hover:text-amber",
											children: item.label
										}, item.href))
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: toggleSound,
												"aria-label": soundOn ? "Mute sound effects" : "Unmute sound effects",
												title: soundOn ? "Sound On" : "Sound Off",
												className: "grid size-9 place-items-center rounded-full border border-white/20 text-white/90 transition-colors hover:border-amber hover:text-amber",
												children: soundOn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Volume2, {
													className: "size-4 text-amber",
													"aria-hidden": true
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, {
													className: "size-4",
													"aria-hidden": true
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: `tel:+91${phone}`,
												onClick: () => playTapSound(),
												className: "press hidden items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-forest-deep shadow-xs transition-colors hover:bg-amber md:inline-flex",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
													className: "size-3.5",
													"aria-hidden": true
												}), phonePretty]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												className: "grid size-9 place-items-center rounded-full bg-white/10 text-white lg:hidden",
												"aria-expanded": menuOpen,
												"aria-label": menuOpen ? "Close menu" : "Open menu",
												onClick: () => {
													playTapSound();
													setMenuOpen((prev) => !prev);
												},
												children: menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-5" })
											})
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `menu-panel lg:hidden ${menuOpen ? "open" : ""}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
									className: "mt-3 space-y-1 border-t border-white/15 pt-3 pb-2",
									"aria-label": "Mobile navigation",
									children: [t.nav.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
										href: item.href,
										className: "block rounded-xl px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10",
										onClick: () => setMenuOpen(false),
										children: item.label
									}, item.href)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: whatsappDirectUrl,
											target: "_blank",
											rel: "noreferrer",
											className: "flex-1 rounded-full border border-white/25 px-4 py-2.5 text-center text-xs font-semibold whitespace-nowrap text-white",
											onClick: () => {
												playTapSound();
												setMenuOpen(false);
											},
											children: t.topbar.whatsapp
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: `tel:+91${phone}`,
											className: "flex-1 rounded-full bg-amber px-4 py-2.5 text-center text-xs font-bold whitespace-nowrap text-forest-deep",
											onClick: () => {
												playTapSound();
												setMenuOpen(false);
											},
											children: [
												t.topbar.call,
												" ",
												phonePretty
											]
										})]
									})]
								}) })
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							id: "home",
							className: "bg-white pt-6 pb-14 sm:pt-10 sm:pb-20",
							children: [liveNoticeText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto mb-6 max-w-6xl px-4 sm:mb-8 sm:px-6",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-3 rounded-2xl border border-amber/60 bg-soft px-3.5 py-2.5 sm:px-4 sm:py-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex min-w-0 items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid size-8 shrink-0 place-items-center rounded-xl bg-forest text-amber",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Megaphone, {
												className: "size-4",
												"aria-hidden": true
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "min-w-0 text-xs leading-snug font-medium text-[#1b241b] sm:text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-bold text-forest-deep",
												children: [t.notice.label, " · "]
											}), liveNoticeText]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setNoticeDismissed(true),
										"aria-label": t.notice.dismissLabel,
										className: "grid size-8 shrink-0 place-items-center rounded-lg text-[#5c635b] transition-colors hover:bg-white hover:text-[#1b241b]",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
											className: "size-4",
											"aria-hidden": true
										})
									})]
								})
							}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative inline-flex items-center gap-2 border border-amber/70 bg-amber/10 px-4 py-1.5 text-sm font-semibold text-forest-deep",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute -top-1 -left-1 size-2 bg-forest",
													"aria-hidden": true
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute -top-1 -right-1 size-2 bg-forest",
													"aria-hidden": true
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute -bottom-1 -left-1 size-2 bg-forest",
													"aria-hidden": true
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "absolute -bottom-1 -right-1 size-2 bg-forest",
													"aria-hidden": true
												}),
												t.hero.badge
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
											className: "mt-6 text-4xl leading-[1.12] font-bold tracking-tight text-[#1b241b] sm:text-5xl lg:text-[3.25rem]",
											children: [
												t.hero.titleTop,
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-accent-italic relative inline-block text-amber underline decoration-amber/60 decoration-2 underline-offset-6",
													children: t.hero.titleItalic
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
												t.hero.titleBottom
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-5 max-w-xl text-[16.5px] leading-[1.72] font-normal text-[#475047]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-forest-deep",
													children: t.hero.descPrefix
												}),
												t.hero.descMiddle,
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium text-[#1b241b]",
													children: t.hero.descHighlight
												}),
												t.hero.descSuffix
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-8 flex flex-wrap items-center gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: "#plans",
												className: "press inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-2 pl-6 text-sm font-semibold text-white shadow-md shadow-forest/20 hover:bg-forest-deep",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.hero.ctaPlans }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "grid size-9 place-items-center rounded-full bg-amber text-forest-deep",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
														className: "size-4",
														"aria-hidden": true
													})
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: `tel:+91${phone}`,
												className: "press inline-flex items-center gap-2 rounded-full border border-[#d6d3c9] bg-white px-6 py-3 text-sm font-semibold text-[#1b241b] hover:border-forest hover:bg-soft",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
													className: "size-4 text-forest",
													"aria-hidden": true
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													t.hero.ctaCall,
													" ",
													phonePretty
												] })]
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "relative mx-auto w-full max-w-md lg:col-span-6 lg:max-w-none",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative mx-auto aspect-[4/3] w-full max-w-lg px-1 sm:px-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "absolute -top-3 right-0 bottom-3 left-3 rounded-[44%_56%_58%_42%/46%_42%_58%_54%] bg-amber sm:-top-4 sm:-right-3 sm:bottom-4 sm:left-6",
												"aria-hidden": true
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "relative z-10 h-full w-full overflow-hidden rounded-[1.75rem] border-4 border-white bg-soft shadow-xl sm:rounded-[2rem]",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: "/library/real-reception-hd.jpg",
													alt: "Namrata Study Library front reception desk in Jamui",
													fetchPriority: "high",
													decoding: "async",
													className: "h-full w-full object-cover"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "absolute -top-3 right-2 z-20 hidden rounded-full border-2 border-white bg-forest px-3.5 py-2 text-center text-[11px] font-bold tracking-wider text-white uppercase shadow-md sm:block",
												children: [t.hero.hoursBadgeTop, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block text-[10px] font-medium text-amber",
													children: t.hero.hoursBadgeBottom
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "absolute right-3 bottom-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-amber px-3 py-1 text-[11px] font-bold text-forest-deep shadow-md sm:right-4 sm:bottom-3 sm:gap-2 sm:px-4 sm:py-1.5 sm:text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
													className: "size-3 sm:size-3.5",
													"aria-hidden": true
												}), t.hero.pillPeaceful]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-forest px-3 py-1 text-[11px] font-bold text-white shadow-md sm:top-auto sm:bottom-3 sm:left-2 sm:gap-2 sm:px-4 sm:py-1.5 sm:text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AirVent, {
													className: "size-3 text-amber sm:size-3.5",
													"aria-hidden": true
												}), t.hero.pillZones]
											})
										]
									})
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-hidden border-y border-amber/40 bg-amber py-3.5 text-forest-deep",
							"aria-label": "Key amenities",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "ribbon-track items-center gap-8 text-sm font-extrabold tracking-wide uppercase sm:text-base",
								children: [
									...t.ribbon,
									...t.ribbon,
									...t.ribbon
								].map((tag, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex shrink-0 items-center gap-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tag }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
										className: "size-4 shrink-0 text-forest-deep",
										"aria-hidden": true
									})]
								}, `${tag}-${i}`))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "facilities",
							className: "bg-white py-16 sm:py-22",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-6xl px-4 sm:px-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-end justify-between gap-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-widest text-forest uppercase",
										children: t.facilities.eyebrow
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-accent-italic text-amber",
												children: t.facilities.titleItalic
											}),
											" ",
											t.facilities.titleRest
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: "#contact",
										className: "press inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-5 text-xs font-semibold text-white hover:bg-forest-deep",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.facilities.checkAvail }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid size-8 place-items-center rounded-full bg-amber text-forest-deep",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
												className: "size-3.5",
												"aria-hidden": true
											})
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-10 grid gap-5 md:grid-cols-3",
									children: t.facilities.items.map((item, idx) => {
										const Icon = FACILITY_ICONS[idx] ?? Wifi;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
											className: "group flex flex-col rounded-2xl border border-[#e7e4db] bg-soft p-6 transition-all duration-200 hover:-translate-y-1 hover:border-amber/60 hover:bg-white hover:shadow-lg",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid size-12 place-items-center rounded-full bg-white text-forest shadow-xs ring-1 ring-[#e6e3da]",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
														className: "size-5 text-forest",
														"aria-hidden": true
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "mt-5 text-lg font-bold text-[#1b241b]",
													children: item.title
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-2 flex-1 text-sm leading-relaxed text-[#5c635b]",
													children: item.detail
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: item.href,
													className: "mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-forest-deep group-hover:text-amber",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.actionLabel }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
														className: "size-3.5",
														"aria-hidden": true
													})]
												})
											]
										}, item.title);
									})
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "director",
							className: "border-t border-[#e7e4db] bg-soft py-14 sm:py-20",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-6xl px-4 sm:px-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold tracking-widest text-forest uppercase",
									children: t.director.eyebrow
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl",
									children: [
										t.director.titlePrefix,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-accent-italic text-amber",
											children: t.director.titleItalic
										})
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-8 grid items-center gap-8 rounded-3xl border border-[#e3dfd4] bg-white p-6 shadow-sm sm:grid-cols-12 sm:gap-10 sm:p-8",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mx-auto w-full max-w-[240px] sm:col-span-5 sm:max-w-[300px] lg:col-span-4",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "aspect-[1067/1474] overflow-hidden rounded-2xl border-2 border-amber/70 bg-[#0b1f3a] shadow-md",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
												src: "/assets/aistudio/image_177da7f7.png",
												alt: "Niraj Kumar — Director, Namrata Study Library",
												className: "h-full w-full object-cover",
												loading: "lazy",
												decoding: "async"
											})
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-7 lg:col-span-8",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-bold tracking-widest text-amber-deep uppercase",
												children: t.director.role
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "mt-2 text-2xl font-extrabold tracking-tight text-[#1b241b] sm:text-3xl",
												children: t.director.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-2 inline-flex items-center gap-2 text-sm font-semibold text-forest sm:text-base",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, {
													className: "size-4 shrink-0 text-amber-deep",
													"aria-hidden": true
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.director.subtitle })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-5 h-px w-full bg-[#e7e4db]" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "max-w-2xl text-[15px] leading-relaxed text-[#475047] sm:text-base",
												children: t.director.bio
											})
										]
									})]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "about",
							className: "bg-forest py-16 text-white sm:py-24",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative mx-auto w-full max-w-md lg:col-span-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "relative aspect-square overflow-hidden rounded-full border-8 border-amber bg-forest-deep shadow-2xl",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: "/library/real-hall-hd.jpg",
											alt: "Rows of study desks inside Namrata Study Library",
											className: "h-full w-full object-cover",
											loading: "lazy",
											decoding: "async"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-5 flex flex-wrap justify-center gap-2 lg:mt-4",
										children: t.about.tags.map((tag, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: idx % 2 === 0 ? "rounded-full bg-amber px-3.5 py-1 text-xs font-bold text-forest-deep" : "rounded-full bg-forest-mid px-3.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20",
											children: tag
										}, tag))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-7",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold tracking-widest text-amber uppercase",
											children: t.about.eyebrow
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
											className: "mt-2 text-3xl leading-tight font-extrabold sm:text-4xl",
											children: [
												t.about.titlePrefix,
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-accent-italic text-amber",
													children: t.about.titleItalic
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-4 max-w-2xl text-base leading-relaxed text-white/80",
											children: t.about.body
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-8 grid grid-cols-3 gap-2.5 border-y border-white/15 py-5 sm:gap-4 sm:py-6",
											children: t.about.metrics.map((metric) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-extrabold text-amber sm:text-3xl",
												children: metric.value
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-[11px] leading-snug text-white/75 sm:text-xs",
												children: metric.label
											})] }, metric.label))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-7 flex flex-wrap items-center gap-6",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: "#contact",
												className: "press inline-flex items-center gap-3 rounded-full bg-amber py-1.5 pr-2 pl-6 text-sm font-bold text-forest-deep hover:bg-amber-soft",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.about.cta }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "grid size-8 place-items-center rounded-full bg-forest text-white",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
														className: "size-4",
														"aria-hidden": true
													})
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-accent-italic text-3xl text-amber",
												children: lang === "hi" ? "नम्रता" : "Namrata"
											})]
										})
									]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							className: "bg-white py-16 sm:py-20",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-6xl px-4 sm:px-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-widest text-forest uppercase",
										children: t.essentials.eyebrow
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-accent-italic text-amber",
												children: t.essentials.titleItalic
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
											t.essentials.titleBottom
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6",
									children: t.essentials.items.map((item, idx) => {
										const Icon = ESSENTIAL_ICONS[idx] ?? Wifi;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col items-center rounded-[2rem] border border-[#e7e4db] bg-soft px-4 py-6 text-center transition-colors hover:border-amber/70 hover:bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid size-14 place-items-center rounded-full bg-white text-forest shadow-xs ring-1 ring-[#e6e3da]",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
														className: "size-6 text-forest",
														"aria-hidden": true
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-4 text-lg font-extrabold text-[#1b241b]",
													children: item.stat
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs font-medium text-[#5c635b]",
													children: item.label
												})
											]
										}, item.label);
									})
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "spaces",
							className: "border-t border-[#efede6] bg-white py-16 sm:py-20",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-6xl px-4 sm:px-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-end justify-between gap-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-widest text-forest uppercase",
										children: t.spaces.eyebrow
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl",
										children: [
											t.spaces.titlePrefix,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-accent-italic text-amber",
												children: t.spaces.titleItalic
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openGalleryPhoto(SPACE_IMAGES.length),
										className: "press inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-5 text-xs font-semibold text-white hover:bg-forest-deep",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.spaces.viewPoster }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid size-8 place-items-center rounded-full bg-amber text-forest-deep",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, {
												className: "size-3.5",
												"aria-hidden": true
											})
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-10 grid gap-6 md:grid-cols-2",
									children: SPACE_IMAGES.map((img, idx) => {
										const copy = t.spaces.items[idx];
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
											className: "group overflow-hidden rounded-3xl border border-[#e7e4db] bg-soft p-4 transition-all hover:border-amber/60 hover:bg-white hover:shadow-lg",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => openGalleryPhoto(idx),
												className: "block w-full overflow-hidden rounded-2xl bg-white text-left",
												"aria-label": `Zoom image: ${copy.title}`,
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: img.src,
													alt: img.alt,
													className: "aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]",
													loading: "lazy",
													decoding: "async"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-4 flex items-end justify-between gap-4 px-1 pb-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "flex flex-wrap gap-1.5",
													children: copy.tags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "rounded-full bg-amber px-2.5 py-0.5 text-[11px] font-bold text-forest-deep",
														children: tag
													}, tag))
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
													className: "mt-2.5 text-base font-bold text-[#1b241b] sm:text-lg",
													children: copy.title
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => openGalleryPhoto(idx),
													"aria-label": `Open ${copy.title}`,
													className: "grid size-10 shrink-0 place-items-center rounded-full bg-forest text-white transition-colors group-hover:bg-amber group-hover:text-forest-deep",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, {
														className: "size-4",
														"aria-hidden": true
													})
												})]
											})]
										}, img.src);
									})
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "routine",
							className: "border-t border-[#efede6] bg-white py-16 sm:py-20",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-6xl px-4 sm:px-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-widest text-forest uppercase",
										children: t.routine.eyebrow
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "mt-2 text-3xl font-extrabold tracking-tight text-[#1b241b] sm:text-4xl",
										children: [
											t.routine.titleStart,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-accent-italic text-amber",
												children: t.routine.titleItalic
											}),
											" ",
											t.routine.titleEnd
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-10 grid gap-6 md:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-3xl border border-[#e7e4db] bg-soft p-6 sm:p-8",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3.5 border-b border-[#e2dfd4] pb-5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "grid size-12 place-items-center rounded-full bg-amber text-forest-deep shadow-xs",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
													className: "size-5",
													"aria-hidden": true
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-xl font-extrabold text-[#1b241b]",
												children: t.routine.scheduleTitle
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-[#5c635b]",
												children: t.routine.scheduleSub
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
											className: "mt-6 space-y-5",
											children: t.routine.schedule.map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "border-l-2 border-amber pl-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-bold tracking-wide text-forest uppercase",
														children: slot.time
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-0.5 text-base font-bold text-[#1b241b]",
														children: slot.title
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 text-xs leading-relaxed text-[#5c635b]",
														children: slot.desc
													})
												]
											}, slot.time))
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-3xl border border-[#e7e4db] bg-soft p-6 sm:p-8",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3.5 border-b border-[#e2dfd4] pb-5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "grid size-12 place-items-center rounded-full bg-amber text-forest-deep shadow-xs",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
													className: "size-5",
													"aria-hidden": true
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-xl font-extrabold text-[#1b241b]",
												children: t.routine.rulesTitle
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-medium text-[#5c635b]",
												children: t.routine.rulesSub
											})] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
											className: "mt-6 space-y-5",
											children: t.routine.rules.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "border-l-2 border-forest pl-4",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs font-bold tracking-wide text-amber-deep uppercase",
														children: rule.tag
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-0.5 text-base font-bold text-[#1b241b]",
														children: rule.title
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 text-xs leading-relaxed text-[#5c635b]",
														children: rule.desc
													})
												]
											}, rule.title))
										})]
									})]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "plans",
							className: "bg-forest py-16 text-white sm:py-24",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-6xl px-4 sm:px-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-end justify-between gap-6",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold tracking-widest text-amber uppercase",
											children: t.plans.eyebrow
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
											className: "mt-2 text-3xl font-extrabold sm:text-4xl",
											children: [
												t.plans.titlePrefix,
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-accent-italic text-amber",
													children: t.plans.titleItalic
												})
											]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: "#contact",
											className: "press inline-flex items-center gap-3 rounded-full bg-amber py-1.5 pr-1.5 pl-5 text-xs font-bold text-forest-deep hover:bg-amber-soft",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.plans.askFee }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "grid size-8 place-items-center rounded-full bg-forest text-white",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
													className: "size-3.5",
													"aria-hidden": true
												})
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-10 grid gap-6 lg:grid-cols-3",
										children: t.plans.items.map((plan) => {
											const isGold = plan.highlighted;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
												className: `flex flex-col rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1 sm:p-7 ${isGold ? "bg-amber text-forest-deep shadow-2xl ring-2 ring-amber-soft" : "border border-white/15 bg-forest-mid/80 text-white"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-start justify-between gap-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase ${isGold ? "bg-forest text-amber" : "bg-white/10 text-amber"}`,
															children: plan.badge
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "mt-3 text-xl font-extrabold",
															children: plan.name
														})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => selectPlanAndScroll(plan.id),
															"aria-label": `Enquire for ${plan.name}`,
															className: `grid size-10 shrink-0 place-items-center rounded-full ${isGold ? "bg-forest text-white" : "bg-amber text-forest-deep"}`,
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, {
																className: "size-4",
																"aria-hidden": true
															})
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: `mt-4 flex items-baseline gap-2 border-b pb-5 ${isGold ? "border-forest/20" : "border-white/15"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `text-4xl font-extrabold ${isGold ? "text-forest-deep" : "text-amber"}`,
															children: plan.headline
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `text-sm font-medium ${isGold ? "text-forest-deep/80" : "text-white/70"}`,
															children: ["/ ", plan.sub]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
														className: "mt-5 flex-1 space-y-3",
														children: plan.features.map((feat) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
															className: "flex items-start gap-2.5 text-sm",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${isGold ? "bg-forest text-amber" : "bg-amber text-forest-deep"}`,
																children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
																	className: "size-3",
																	strokeWidth: 3,
																	"aria-hidden": true
																})
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: isGold ? "font-medium text-forest-deep" : "text-white/90",
																children: feat
															})]
														}, feat))
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => selectPlanAndScroll(plan.id),
														className: `press mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold ${isGold ? "bg-forest text-white hover:bg-forest-deep" : "bg-amber text-forest-deep hover:bg-amber-soft"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Armchair, {
															className: "size-4",
															"aria-hidden": true
														}), plan.cta]
													})
												]
											}, plan.id);
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-6 text-center text-xs text-white/75",
										children: t.plans.footnote
									})
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "contact",
							className: "bg-white py-16 sm:py-22",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold tracking-widest text-forest uppercase",
											children: t.contact.eyebrow
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
											className: "mt-2 text-3xl leading-tight font-extrabold text-[#1b241b] sm:text-4xl",
											children: [
												t.contact.titleStart,
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-accent-italic text-amber",
													children: t.contact.titleItalic
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
												t.contact.titleEnd
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-4 text-sm leading-relaxed text-[#5c635b]",
											children: t.contact.desc
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
											className: "mt-7 space-y-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
													className: "flex items-center gap-3.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
															className: "size-4",
															"aria-hidden": true
														})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: `tel:+91${phone}`,
														className: "text-sm font-bold text-[#1b241b] hover:text-forest",
														children: ["+91 ", phonePretty]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
													className: "flex items-center gap-3.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
															className: "size-4",
															"aria-hidden": true
														})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-medium text-[#3b423b]",
														children: t.contact.hoursLine
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
													className: "flex items-center gap-3.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, {
															className: "size-4",
															"aria-hidden": true
														})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-medium text-[#3b423b]",
														children: t.contact.examsLine
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
													className: "flex items-start gap-3.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "grid size-10 shrink-0 place-items-center rounded-full bg-amber text-forest-deep",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
															className: "size-4",
															"aria-hidden": true
														})
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "pt-2 text-sm font-medium text-[#3b423b]",
														children: place
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-7 flex flex-wrap gap-2.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: whatsappDirectUrl,
													target: "_blank",
													rel: "noreferrer",
													className: "press inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-bold text-white hover:bg-forest-deep",
													children: t.contact.whatsappBtn
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: MAP_URL,
													target: "_blank",
													rel: "noreferrer",
													className: "press inline-flex items-center gap-2 rounded-full border border-[#d6d3c9] px-5 py-2.5 text-xs font-bold text-[#1b241b] hover:bg-soft",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
														className: "size-3.5",
														"aria-hidden": true
													}), t.contact.mapsBtn]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
													href: INSTAGRAM_URL,
													target: "_blank",
													rel: "noreferrer",
													className: "press inline-flex items-center gap-2 rounded-full border border-[#d6d3c9] px-5 py-2.5 text-xs font-bold text-[#1b241b] hover:bg-soft",
													children: t.contact.instaBtn
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														playTapSound();
														setTranslatorOpen(true);
													},
													className: "press inline-flex items-center gap-2 rounded-full border border-amber bg-amber/15 px-5 py-2.5 text-xs font-bold text-forest-deep hover:bg-amber",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Languages, {
														className: "size-3.5 text-forest",
														"aria-hidden": true
													}), t.contact.voiceHelpBtn]
												})
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleSubmit,
									className: "rounded-3xl border border-[#e7e4db] bg-soft p-6 sm:p-8 lg:col-span-7",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid gap-4 sm:grid-cols-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "block text-xs font-bold text-[#1b241b]",
													children: [t.contact.formName, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														required: true,
														placeholder: t.contact.formNamePh,
														autoComplete: "name",
														value: form.name,
														onChange: (e) => setForm({
															...form,
															name: e.target.value
														}),
														className: "mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b] placeholder:text-[#9a9e97]"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "block text-xs font-bold text-[#1b241b]",
													children: [t.contact.formPhone, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "tel",
														required: true,
														inputMode: "numeric",
														autoComplete: "tel",
														placeholder: t.contact.formPhonePh,
														value: form.phone,
														onChange: (e) => setForm({
															...form,
															phone: e.target.value
														}),
														className: "mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b] placeholder:text-[#9a9e97]"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "block text-xs font-bold text-[#1b241b]",
													children: [t.contact.formCourse, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
														value: form.course,
														onChange: (e) => setForm({
															...form,
															course: e.target.value
														}),
														className: "mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b]",
														children: t.contact.courses.map((course) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: course,
															children: course
														}, course))
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "block text-xs font-bold text-[#1b241b]",
													children: [t.contact.formPlan, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
														value: form.plan,
														onChange: (e) => setForm({
															...form,
															plan: e.target.value
														}),
														className: "mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b]",
														children: t.plans.items.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
															value: plan.id,
															children: [
																plan.name,
																" (",
																plan.headline,
																")"
															]
														}, plan.id))
													})]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "mt-4 block text-xs font-bold text-[#1b241b]",
											children: [t.contact.formNote, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
												rows: 4,
												placeholder: t.contact.formNotePh,
												value: form.note,
												onChange: (e) => setForm({
													...form,
													note: e.target.value
												}),
												className: "mt-1.5 w-full rounded-xl border border-[#e0ddd2] bg-white px-4 py-3 text-sm font-medium text-[#1b241b] placeholder:text-[#9a9e97]"
											})]
										}),
										error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-3 text-xs font-semibold text-red-700",
											children: error
										}) : null,
										sentEnquiry ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-4 rounded-2xl border border-forest/25 bg-white p-4 text-xs text-forest-deep",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-bold",
													children: [
														t.contact.savedTitle,
														" ",
														sentEnquiry.name
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 text-[#5c635b]",
													children: t.contact.savedDesc
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: whatsappSubmittedUrl,
													target: "_blank",
													rel: "noreferrer",
													className: "mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-amber px-4 py-2 font-bold text-forest-deep",
													children: [
														t.contact.sendWa,
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
															className: "size-3.5",
															"aria-hidden": true
														})
													]
												})
											]
										}) : null,
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "submit",
											className: "press mt-5 inline-flex items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-6 text-sm font-bold text-white hover:bg-forest-deep",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.contact.submitBtn }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "grid size-8 place-items-center rounded-full bg-amber text-forest-deep",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, {
													className: "size-3.5",
													"aria-hidden": true
												})
											})]
										})
									]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							id: "faq",
							className: "bg-forest py-16 text-white sm:py-22",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto max-w-4xl px-4 sm:px-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-widest text-amber uppercase",
										children: t.faq.eyebrow
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "mt-2 text-3xl font-extrabold sm:text-4xl",
										children: [
											t.faq.titlePrefix,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-accent-italic text-amber",
												children: t.faq.titleItalic
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-10 space-y-3.5",
									children: t.faq.items.map((faq, idx) => {
										const isOpen = openFaq === idx;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `overflow-hidden rounded-2xl transition-colors ${isOpen ? "bg-amber text-forest-deep shadow-lg" : "border border-white/12 bg-forest-mid/70 text-white hover:border-white/25"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												"aria-expanded": isOpen,
												onClick: () => {
													playTapSound();
													setOpenFaq(isOpen ? -1 : idx);
												},
												className: "flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold sm:px-6 sm:text-base",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: faq.q }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "grid size-7 shrink-0 place-items-center rounded-full bg-black/10",
													children: isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, {
														className: "size-4",
														"aria-hidden": true
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
														className: "size-4",
														"aria-hidden": true
													})
												})]
											}), isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "px-5 pb-5 text-xs leading-relaxed font-medium text-forest-deep/90 sm:px-6 sm:text-sm",
												children: faq.a
											}) : null]
										}, faq.q);
									})
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-hidden border-y border-amber/40 bg-amber py-3.5 text-forest-deep",
							"aria-hidden": "true",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "ribbon-track items-center gap-8 text-sm font-extrabold tracking-wide uppercase sm:text-base",
								children: [
									...t.ribbon,
									...t.ribbon,
									...t.ribbon
								].map((tag, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex shrink-0 items-center gap-6",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tag }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 shrink-0 text-forest-deep" })]
								}, `bottom-${tag}-${i}`))
							})
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
						className: "bg-white text-[#1b241b]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mx-auto max-w-6xl px-4 py-14 sm:px-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-4 border-b border-[#e7e4db] pb-8",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-3xl font-extrabold sm:text-4xl",
									children: [
										t.footer.headingStart,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-accent-italic text-amber",
											children: t.footer.headingItalic
										}),
										" ",
										t.footer.headingEnd
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: `tel:+91${phone}`,
									onClick: () => playTapSound(),
									className: "press inline-flex shrink-0 items-center gap-3 rounded-full bg-forest py-1.5 pr-1.5 pl-5 text-xs font-bold whitespace-nowrap text-white hover:bg-forest-deep",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.footer.callBtn }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "grid size-8 place-items-center rounded-full bg-amber text-forest-deep",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
											className: "size-3.5",
											"aria-hidden": true
										})
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "lg:col-span-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "grid size-10 place-items-center overflow-hidden rounded-xl bg-[#12110e] p-1 shadow-xs ring-1 ring-[#c4a35a]/45",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: "/namrata-logo-mark.png",
													alt: "Namrata Library logo",
													className: "size-full object-contain"
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-lg font-extrabold",
												children: lang === "hi" ? "नम्रता" : "Namrata"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-3 text-xs leading-relaxed text-[#5c635b]",
											children: t.footer.blurb
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-wider text-amber-deep uppercase",
										children: t.footer.navTitle
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-3 space-y-2 text-xs font-medium text-[#3b423b]",
										children: t.nav.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
											href: item.href,
											className: "hover:text-forest",
											children: item.label
										}) }, item.href))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-bold tracking-wider text-amber-deep uppercase",
										children: t.footer.contactTitle
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
										className: "mt-3 space-y-2 text-xs text-[#3b423b]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: `tel:+91${phone}`,
												className: "font-bold text-forest hover:underline",
												children: ["+91 ", phonePretty]
											}) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: MAP_URL,
												target: "_blank",
												rel: "noreferrer",
												className: "inline-flex items-start gap-1.5 hover:text-forest hover:underline",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
													className: "mt-0.5 size-3.5 shrink-0 text-forest",
													"aria-hidden": true
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: place })]
											}) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: t.footer.hoursDaily })
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold tracking-wider text-amber-deep uppercase",
											children: t.footer.quickTitle
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-3 text-xs leading-relaxed text-[#5c635b]",
											children: t.footer.quickDesc
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: whatsappDirectUrl,
											target: "_blank",
											rel: "noreferrer",
											className: "press mt-3 inline-flex items-center gap-2 rounded-full bg-amber px-4 py-2 text-xs font-bold text-forest-deep",
											children: [t.footer.quickWa, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
												className: "size-3.5",
												"aria-hidden": true
											})]
										})
									] })
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bg-forest px-4 pt-4 pb-20 text-xs text-white/85 sm:pb-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 sm:px-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									"© ",
									year,
									" ",
									t.footer.rights
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-amber",
									children: t.footer.motto
								})]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `veil fixed inset-0 z-50 grid place-items-center bg-forest-deep/92 p-4 ${photoIndex !== null ? "show" : "pointer-events-none"}`,
						role: "dialog",
						"aria-modal": "true",
						"aria-hidden": photoIndex === null,
						"aria-label": photoIndex === null ? "Gallery preview" : allGalleryPhotos[photoIndex].alt,
						children: photoIndex !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "press absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white text-forest-deep shadow-md",
								onClick: () => setPhotoIndex(null),
								"aria-label": "Close gallery photo",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "press absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-amber text-forest-deep shadow-md",
								"aria-label": "Previous photo",
								onClick: () => setPhotoIndex((i) => i === null ? null : (i + allGalleryPhotos.length - 1) % allGalleryPhotos.length),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-5 rotate-180" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
								className: "max-h-full max-w-4xl",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: allGalleryPhotos[photoIndex].src,
									alt: allGalleryPhotos[photoIndex].alt,
									className: "max-h-[75vh] w-full rounded-2xl object-contain shadow-2xl"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", {
									className: "mt-3 text-center text-sm font-medium text-white/90",
									children: allGalleryPhotos[photoIndex].caption
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "press absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-amber text-forest-deep shadow-md",
								"aria-label": "Next photo",
								onClick: () => setPhotoIndex((i) => i === null ? null : (i + 1) % allGalleryPhotos.length),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-5" })
							})
						] }) : null
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveTranslator, {
						open: translatorOpen,
						onClose: () => setTranslatorOpen(false),
						uiLang: lang
					})
				]
			}),
			!loaderVisible ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full border border-amber/40 bg-forest/95 p-1.5 text-white shadow-xl shadow-forest-deep/25 backdrop-blur-sm sm:right-6 sm:bottom-6",
				role: "region",
				"aria-label": "Language and Voice Controls",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center rounded-full border border-white/15 bg-white/10 p-0.5 text-xs font-bold",
					role: "group",
					"aria-label": "Language switch",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => switchLanguage("en"),
						className: `rounded-full px-3 py-1.5 transition-colors ${lang === "en" ? "bg-amber text-forest-deep shadow-xs" : "text-white/85 hover:text-white"}`,
						children: "EN"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => switchLanguage("hi"),
						className: `rounded-full px-3 py-1.5 transition-colors ${lang === "hi" ? "bg-amber text-forest-deep shadow-xs" : "text-white/85 hover:text-white"}`,
						children: "हिं"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						playTapSound();
						setTranslatorOpen(true);
					},
					"aria-label": t.hero.ctaVoice,
					title: t.hero.ctaVoice,
					className: "press inline-flex items-center gap-1.5 rounded-full bg-amber px-3.5 py-1.5 text-xs font-bold text-forest-deep shadow-xs hover:bg-amber-soft",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Languages, {
						className: "size-3.5",
						"aria-hidden": true
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.topbar.translateShort })]
				})]
			}) : null
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LibrarySite, {});
}
export { Home as component };
