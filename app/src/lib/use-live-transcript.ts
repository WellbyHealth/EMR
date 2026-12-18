"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Live speech to text for the scribe and dictation. Streams the microphone to ElevenLabs realtime Scribe when the
 * server has ELEVENLABS_API_KEY (/api/voice/scribe-token). Otherwise it uses the browser's own speech recognition
 * (Chrome, Edge, Safari), so the demo still listens for real. Finished utterances arrive in `lines`; the words being
 * said right now are in `partial`.
 */
export type TranscriptEngine = "elevenlabs" | "browser" | null;

interface SpeechRec {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
}

export function useLiveTranscript(keyterms: string[] = []) {
  const [lines, setLines] = useState<string[]>([]);
  const [partial, setPartial] = useState("");
  const [listening, setListening] = useState(false);
  const [engine, setEngine] = useState<TranscriptEngine>(null);
  const [error, setError] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  const wantRef = useRef(false);

  const push = useCallback((t: string) => { const x = t.trim(); if (x) setLines((l) => [...l, x]); setPartial(""); }, []);

  const startBrowser = useCallback(() => {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) { setError("This browser can't transcribe speech. Try Chrome or Safari, or paste a transcript."); return false; }
    const rec = new Ctor();
    rec.continuous = true; rec.interimResults = true; rec.lang = "en-US";
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) push(r[0].transcript); else interim += r[0].transcript;
      }
      setPartial(interim);
    };
    rec.onerror = (e) => { if (e.error === "not-allowed") { setError("Microphone access was blocked. Allow it in the address bar and try again."); wantRef.current = false; } };
    // Browsers end recognition after a pause; keep going until stopped.
    rec.onend = () => { if (wantRef.current) { try { rec.start(); } catch { /* already running */ } } else setListening(false); };
    rec.start();
    stopRef.current = () => { wantRef.current = false; rec.stop(); };
    setEngine("browser");
    return true;
  }, [push]);

  const start = useCallback(async () => {
    setError("");
    wantRef.current = true;
    setListening(true);
    try {
      const r = await fetch("/api/voice/scribe-token", { method: "POST" });
      if (r.ok) {
        const { token, model } = (await r.json()) as { token: string; model: string };
        const { Scribe, RealtimeEvents, CommitStrategy } = await import("@elevenlabs/client");
        const conn = Scribe.connect({
          token, modelId: model, commitStrategy: CommitStrategy.VAD, vadSilenceThresholdSecs: 1.2, languageCode: "en",
          keyterms: keyterms.filter((k) => k.length <= 20).slice(0, 50),
          microphone: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        conn.on(RealtimeEvents.PARTIAL_TRANSCRIPT, (m: { text: string }) => setPartial(m.text));
        conn.on(RealtimeEvents.COMMITTED_TRANSCRIPT, (m: { text: string }) => push(m.text));
        conn.on(RealtimeEvents.ERROR, () => setError("The transcription service dropped. Press Start to pick up again."));
        conn.on(RealtimeEvents.CLOSE, () => setListening(false));
        stopRef.current = () => { wantRef.current = false; try { conn.commit(); } catch { /* closed */ } conn.close(); };
        setEngine("elevenlabs");
        return;
      }
    } catch { /* fall through to the browser */ }
    if (!startBrowser()) { setListening(false); wantRef.current = false; }
  }, [keyterms, push, startBrowser]);

  const stop = useCallback(() => { stopRef.current?.(); stopRef.current = null; setListening(false); setPartial(""); }, []);
  const reset = useCallback(() => { setLines([]); setPartial(""); }, []);

  useEffect(() => () => { stopRef.current?.(); }, []);
  return { lines, partial, listening, engine, error, start, stop, reset, setLines };
}
