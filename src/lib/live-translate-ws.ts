import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { Modality, type LiveServerMessage } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";
import { liveAi } from "./gemini-live";

const ATTACHED_SERVERS = new WeakSet<object>();
const ALLOWED_PRESET_VOICES = new Set(["Kore", "Puck", "Zephyr", "Aoede"]);

type ClientWs = WebSocket;

function safeSend(ws: ClientWs, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachLiveTranslateWs(httpServer: {
  on: (
    event: "upgrade",
    listener: (req: IncomingMessage, socket: Duplex, head: Buffer) => void,
  ) => unknown;
} | null | undefined): void {
  if (!httpServer || ATTACHED_SERVERS.has(httpServer)) return;
  ATTACHED_SERVERS.add(httpServer);

  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (req, socket, head) => {
    try {
      const host = req.headers.host || "localhost";
      const parsed = new URL(req.url ?? "/", `http://${host}`);
      if (parsed.pathname !== "/api/live-translate") {
        return;
      }

      wss.handleUpgrade(req, socket, head, (clientWs) => {
        wss.emit("connection", clientWs, req);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs: ClientWs, req: IncomingMessage) => {
    let closed = false;
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    if (!process.env.GEMINI_API_KEY?.trim()) {
      safeSend(clientWs, {
        error: "Server Gemini API key is not configured. Check Settings > Secrets.",
      });
      clientWs.close();
      return;
    }

    const host = req.headers.host || "localhost";
    const url = new URL(req.url ?? "/api/live-translate", `http://${host}`);
    const rawTarget = url.searchParams.get("target") === "en" ? "en" : "hi";
    const rawVoice = url.searchParams.get("voice") ?? "mirror";
    const presetVoice = ALLOWED_PRESET_VOICES.has(rawVoice) ? rawVoice : null;

    try {
      session = await liveAi.live.connect({
        model: "gemini-4-live-translate",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode: rawTarget,
            echoTargetLanguage: false,
          },
          ...(presetVoice
            ? {
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: presetVoice },
                  },
                },
              }
            : {}),
        },
        callbacks: {
          onopen: () => {
            if (!closed) {
              safeSend(clientWs, { type: "ready", targetLanguageCode: rawTarget });
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              safeSend(clientWs, { inputTranscript: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              safeSend(clientWs, { outputTranscript: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend(clientWs, { audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              safeSend(clientWs, { interrupted: true });
            }
            if (content?.turnComplete) {
              safeSend(clientWs, { turnComplete: true });
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : "Live translation stream error";
            safeSend(clientWs, { error: msg });
          },
          onclose: () => {
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to connect to Gemini Live Translate";
      safeSend(clientWs, { error: msg });
      clientWs.close();
      return;
    }

    clientWs.on("message", (raw) => {
      if (closed || !session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string };
        if (typeof parsed.audio === "string" && parsed.audio.length > 0) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" },
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid audio frame";
        safeSend(clientWs, { error: msg });
      }
    });

    clientWs.on("close", () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
      session = null;
    });
  });
}
