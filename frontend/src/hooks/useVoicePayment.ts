import {numberFlow} from "./numberFlow";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, destination, type Draft, type Reply } from "../lib/api";
import { prepareAudio, responseClick } from "../lib/sound";
import {capture} from "../lib/audioCapture";
import {dialogue,clean} from "./dialogue";
import type {Checkout} from "../lib/services";
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: SpeechSegments }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechSegments = ArrayLike<ArrayLike<{ transcript: string }>>;
export const speechLanguages = [
  {value:"auto",label:"Auto · Groq cloud audio (15s)"},
  { value: "en-IN", label: "English (India)" },
  { value: "hi-IN", label: "हिन्दी / Hinglish" },
  { value: "bn-IN", label: "বাংলা" },
  { value: "kn-IN", label: "ಕನ್ನಡ" },
] as const;
// Recognition events include the current result list, not just the latest
// fragment. Rebuild it instead of appending duplicate interim hypotheses.
export function speechTranscript(results: SpeechSegments) {
  return Array.from(results)
    .map((result) => result[0]?.transcript?.trim() ?? "")
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}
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
  hands?:Checkout,
) {
  const [question,setQuestion]=useState("");
  const [text, setText] = useState(""),
    [reply, setReply] = useState<Reply | null>(null),
    [error, setError] = useState("");
  const [listening, setListening] = useState(false),
    [busy, setBusy] = useState(false);
  const mic = useRef<Recognition | null>(null),
    pending = useRef<AbortController | null>(null);
  const [speechLocale, setSpeechLocale] = useState(() =>
    recognitionLocale(navigator.languages),
  );
  const finishing = useRef(false);
  const transcript = useRef("");
  const captureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retry = useRef<{ text: string; key: string } | null>(null);
  const cloud=useRef<ReturnType<typeof capture>|null>(null);
  const stopMic = useCallback(() => {
    cloud.current?.cancel(); cloud.current=null;
    const r = mic.current;
    mic.current = null;
    finishing.current = false;
    if (captureTimer.current !== null) {
      clearTimeout(captureTimer.current);
      captureTimer.current = null;
    }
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
    setQuestion("");
    pending.current?.abort();
    pending.current = null;
    window.speechSynthesis?.cancel();
    retry.current = null;
    transcript.current = "";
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
  function ask(q:string,signal:AbortSignal,lang:string){
    setQuestion("Speaking · "+q);
    return new Promise<string>((resolve,reject)=>{
      const Engine=engine();
      if(!Engine||!window.speechSynthesis||typeof SpeechSynthesisUtterance==="undefined"){reject(Error("Voice prompts unavailable. Use manual review."));return}
      const phrase=new SpeechSynthesisUtterance(q);phrase.lang=lang;
      let r:Recognition|undefined,ended=false;
      const cancel=()=>end("");
      const timer=setTimeout(cancel,35000);
      function end(v:string){
        if(ended)return;ended=true;clearTimeout(timer);
        signal.removeEventListener("abort",cancel);
        phrase.onend=null;phrase.onerror=null;
        if(r){r.onresult=null;r.onerror=null;r.onend=null;try{r.abort()}catch{}}
        window.speechSynthesis.cancel();
        if(v==="__silence__")resolve("");else if(v)resolve(v);else reject(Error("No clear reply. Start again or use manual review."))
      }
      signal.addEventListener("abort",cancel,{once:true});
      phrase.onerror=cancel;
      phrase.onend=()=>{if(ended||signal.aborted)return;
        try{
        r=new Engine();r.lang=lang;r.continuous=false;r.interimResults=false;
        r.onresult=e=>{if((e.results[0] as {isFinal?:boolean})?.isFinal===true)end(speechTranscript(e.results))};
        r.onerror=e=>e.error==="no-speech"?end("__silence__"):cancel();
        r.onend=()=>end("__silence__");r.start();setQuestion("Listening · "+q)
        }catch{cancel()}
      };
      window.speechSynthesis.speak(phrase)
    })
  }
  async function submit(input = text, spoken=false) {
    const value = spoken ? input.trim().replace(/[.!?।]+$/u,"") : input.trim();
    if (!enabled || pending.current || cloud.current || mic.current || !value) return;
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
      if(spoken && hands){
        setText("");
        if(await numberFlow(value,controller.signal,q=>ask(q,controller.signal,speechLocale==="auto"?"en-IN":speechLocale),hands))return;
      }
      if (retry.current?.text !== value)
        retry.current = { text: value, key: crypto.randomUUID() };
      const result = await api.parse(
        value,
        controller.signal,
        retry.current.key,
      );
      if (controller.signal.aborted) return;
      retry.current = null;
      if(spoken && hands && "intent" in result && result.intent==="PAY_CONTACT" && !/\b(?:cancel|stop|not|never|don.t|no)\b|বাতিল|না |नहीं|मत /iu.test(clean(value))){
        const lang=speechLocale==="auto"?result.detectedLocale:speechLocale;
        setText("");
        await dialogue(result,lang,controller.signal,q=>ask(q,controller.signal,lang),hands);
        return
      }
      setReply(result);
      setText("");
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
      if(!controller.signal.aborted && spoken && hands && e instanceof Error && /^(High risk|Cancelled|Amount unclear|Contact not recognised|Recipient unclear|Confirmation unclear)/.test(e.message) && window.speechSynthesis){
          const notice=new SpeechSynthesisUtterance(e.message);notice.lang="en-IN";window.speechSynthesis.speak(notice)
        }
      if (!controller.signal.aborted)
        setError(
          e instanceof Error ? e.message : "Please type your request again.",
        );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setQuestion("");
        setBusy(false);
      }
    }
  }
  function listen() {
    if (!enabled || pending.current) return;
    if(cloud.current){cloud.current.finish();return}
    if(speechLocale==="auto"){
      if(!window.confirm("Send up to 15 seconds of voice to Groq for transcription? Never speak a PIN or OTP."))return;
      window.speechSynthesis?.cancel();setText("");setReply(null);setError("");setListening(true);
      cloud.current=capture((t,e)=>{cloud.current=null;setListening(false);setText(t);setError(e);if(t&&hands)void submit(t,true)});
      return
    }
    if (mic.current) {
      // Stop gracefully so Chrome can deliver its last final result.
      if (!finishing.current) {
        finishing.current = true;
        try {
          mic.current.stop();
        } catch {
          stopMic();
        }
      }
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
    transcript.current = "";
    setText("");
    try {
      const r = new Recognition();
      mic.current = r;
      finishing.current = false;
      r.lang = speechLocale;
      let finalText="";
      r.continuous = !hands;
      r.interimResults = true;
      r.onresult = (e) => {
        if (mic.current !== r) return;
        transcript.current = speechTranscript(e.results);
        setText(transcript.current);
        if(hands && Array.from(e.results).every(x=>(x as {isFinal?:boolean}).isFinal===true)) finalText=transcript.current;
      };
      r.onerror = (e) => {
        if (mic.current === r) {
          stopMic();
          const messages: Record<string, string> = {
            "not-allowed":
              "Microphone permission denied. Allow access in your browser.",
            "audio-capture":
              "No microphone detected. Check your microphone settings.",
            network:
              "Speech recognition network error. Check your internet connection.",
            "no-speech": "No speech detected. Try again or type your request.",
            "language-not-supported":
              "This speech language is unavailable in your browser. Choose another language.",
          };
          setError(
            messages[e.error] ??
              "Could not hear you. Try speaking again or type your request.",
          );
        }
      };
      r.onend = () => {
        if (mic.current === r) {
          mic.current = null;
          finishing.current = false;
          if (captureTimer.current !== null) {
            clearTimeout(captureTimer.current);
            captureTimer.current = null;
          }
          setListening(false);
          if(finalText && hands)void submit(finalText,true);
          else if (!transcript.current)
            setError("No speech detected. Tap the microphone to try again.");
        }
      };
      r.start();
      setListening(true);
      captureTimer.current = setTimeout(() => {
        if (mic.current === r && !finishing.current) {
          finishing.current = true;
          try {
            r.stop();
          } catch {
            stopMic();
          }
        }
      }, 30000);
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
    question,
    text,
    setText,
    reply,
    listening,
    busy,
    error,
    speechLocale,
    setSpeechLocale: (value: string) => {
      if (
        !mic.current &&
        speechLanguages.some((language) => language.value === value)
      )
        setSpeechLocale(value);
    },
    terminate,
    submit,
    listen,
    review,
  };
}
