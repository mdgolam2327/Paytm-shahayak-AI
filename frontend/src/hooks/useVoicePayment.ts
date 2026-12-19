import { useCallback, useEffect, useRef, useState } from "react";
import { api, destination, type Draft, type Reply } from "../lib/api";
import { prepareAudio, responseClick } from "../lib/sound";
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  abort(): void;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};
type Engine = new () => Recognition;
function engine() {
  const w = window as Window & {
    SpeechRecognition?: Engine;
    webkitSpeechRecognition?: Engine;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
export function recognitionLocale(languages: readonly string[]) {
  for (const lang of languages) {
    const code = lang.split("-")[0];
    if (code && ["bn", "hi", "kn", "en"].includes(code)) return code + "-IN";
  }
  return "en-IN";
}
export function useVoicePayment(
  enabled: boolean,
  onDraft: (route: ReturnType<typeof destination>, draft: Draft) => void,
) {
  const [text, setText] = useState(""),
    [reply, setReply] = useState<Reply | null>(null),
    [error, setError] = useState("");
  const [listening, setListening] = useState(false),
    [busy, setBusy] = useState(false);
  const mic = useRef<Recognition | null>(null),
    pending = useRef<AbortController | null>(null);
  const locale = useRef(recognitionLocale(navigator.languages));
  const retry = useRef<{ text: string; key: string } | null>(null);
  const stopMic = useCallback(() => {
    const r = mic.current;
    mic.current = null;
    if (r) {
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      try {
        r.abort();
      } catch {}
    }
    setListening(false);
  }, []);
  const terminate = useCallback(() => {
    stopMic();
    pending.current?.abort();
    pending.current = null;
    window.speechSynthesis?.cancel();
    retry.current = null;
    locale.current = recognitionLocale(navigator.languages);
    setText("");
    setReply(null);
    setError("");
    setBusy(false);
  }, [stopMic]);
  useEffect(() => {
    if (!enabled) terminate();
  }, [enabled, terminate]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) terminate();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      terminate();
    };
  }, [terminate]);
  async function submit(input = text) {
    const value = input.trim();
    if (!enabled || pending.current || !value) return;
    stopMic();
    window.speechSynthesis?.cancel();
    setReply(null);
    setError("");
    if (
      /^(?:\d[\s-]*){4,}$|\b(?:otp|pin|password|cvv)\b|पिन|ओटीपी|পিন|ওটিপি|ಪಿನ್|ಒಟಿಪಿ/i.test(
        value,
      )
    ) {
      setText("");
      setError(
        "Keep codes and passwords private. Enter a payment request instead.",
      );
      return;
    }
    prepareAudio();
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    try {
      if (retry.current?.text !== value)
        retry.current = { text: value, key: crypto.randomUUID() };
      const result = await api.parse(
        value,
        controller.signal,
        retry.current.key,
      );
      if (controller.signal.aborted) return;
      retry.current = null;
      setReply(result);
      setText("");
      locale.current = result.detectedLocale;
      responseClick();
      if (
        window.speechSynthesis &&
        typeof SpeechSynthesisUtterance !== "undefined"
      ) {
        const phrase = new SpeechSynthesisUtterance(
          result.confirmationQuestion,
        );
        phrase.lang = result.detectedLocale;
        window.speechSynthesis.speak(phrase);
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error ? e.message : "Please type your request again.",
        );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  function listen() {
    if (!enabled || pending.current) return;
    if (mic.current) {
      stopMic();
      return;
    }
    const Recognition = engine();
    if (!Recognition) {
      setError("Voice input is unavailable here. Type your request below.");
      return;
    }
    window.speechSynthesis?.cancel();
    prepareAudio();
    setError("");
    setReply(null);
    try {
      const r = new Recognition();
      mic.current = r;
      r.lang = locale.current;
      r.continuous = false;
      r.interimResults = false;
      r.onresult = (e) => {
        if (mic.current !== r) return;
        const value = e.results[0]?.[0]?.transcript ?? "";
        stopMic();
        setText(value);
        void submit(value);
      };
      r.onerror = () => {
        if (mic.current === r) {
          stopMic();
          setError(
            "Could not hear you. Check microphone access or type your request.",
          );
        }
      };
      r.onend = () => {
        if (mic.current === r) {
          mic.current = null;
          setListening(false);
        }
      };
      r.start();
      setListening(true);
    } catch {
      stopMic();
      setError("Microphone unavailable. Please use text.");
    }
  }
  function review() {
    if (reply && "intent" in reply && enabled) {
      const draft = reply;
      terminate();
      onDraft(destination(draft.intent), draft);
    }
  }
  return {
    text,
    setText,
    reply,
    listening,
    busy,
    error,
    terminate,
    submit,
    listen,
    review,
  };
}
