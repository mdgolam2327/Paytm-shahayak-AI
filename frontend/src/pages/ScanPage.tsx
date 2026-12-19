import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Image,
  Flashlight,
  QrCode,
  UserRound,
  Mic,
  Square,
  X,
  Camera,
} from "lucide-react";
import {
  speechLanguages,
  type useVoicePayment,
} from "../hooks/useVoicePayment";
import { api } from "../lib/api";
import { amount, type Payment, type Checkout } from "../lib/services";
import { demoQr } from "../lib/mockData";
import type { Purpose } from "../lib/supabase";
import type { ScanData } from "../lib/contracts";
import { DocScanConfirmCard } from "../components/payment/DocScanConfirmCard";
import { Review } from "../components/services/Review";
import { readFile, readFrame } from "../lib/scan";
type Mode =
  | "camera"
  | "mine"
  | "gallery"
  | "voice"
  | "mobile"
  | "reading"
  | "document"
  | "review";
type Props = {
  voice: ReturnType<typeof useVoicePayment>;
  allowed: Set<Purpose>;
  toggle: (purpose: Purpose) => Promise<void>;
  finish: Checkout;
  problem: string;
  loading: boolean;
};
export function ScanPage({
  voice,
  allowed,
  toggle,
  finish,
  problem,
  loading,
}: Props) {
  const nav = useNavigate(),
    location = useLocation();
  const [mode, setMode] = useState<Mode>(
    location.hash === "#document" ? "gallery" : "camera",
  );
  const [active, setActive] = useState(false),
    [hidden, setHidden] = useState(document.hidden),
    [torch, setTorch] = useState(false),
    [zoom, setZoom] = useState(false);
  const [error, setError] = useState(""),
    [qr, setQr] = useState(""),
    [text, setText] = useState(""),
    [mobile, setMobile] = useState(""),
    [sum, setSum] = useState("");
  const [doc, setDoc] = useState<ScanData | null>(null),
    [payment, setPayment] = useState<Payment | null>(null);
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    job = useRef<AbortController | null>(null);
  const permitted = allowed.has("doc_scan");
  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }
  function change(m: Mode) {
    if (m === "camera" && mode === "camera") return;
    stop();
    job.current?.abort();
    voice.terminate();
    setError("");
    setActive(false);
    setTorch(false);
    setZoom(false);
    setMode(m);
    if (m === "camera") {
      setText("");
      setDoc(null);
      setPayment(null);
      setSum("");
    }
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") change("camera");
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [mode]);
  useEffect(() => {
    function visibility() {
      if (document.hidden) stop();
      setHidden(document.hidden);
    }
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stop();
      job.current?.abort();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (location.hash === "#document") change("gallery");
    else if (location.key !== "default") change("camera");
  }, [location.key]);
  useEffect(() => {
    if (mode !== "mine") return;
    void import("qrcode")
      .then((q) =>
        q.toDataURL("upi://pay?pa=me.demo%40ptsbi&cu=INR", {
          width: 260,
          margin: 2,
        }),
      )
      .then(setQr)
      .catch(() => setError("QR unavailable"));
  }, [mode]);
  async function decode(value: string | File) {
    if (!permitted || (job.current && !job.current.signal.aborted)) return;
    change("reading");
    const ctrl = new AbortController();
    job.current = ctrl;
    const timer = setTimeout(() => {
      ctrl.abort();
      setError("Processing timed out. Paste the payment fields instead.");
      setMode("gallery");
    }, 45000);
    ctrl.signal.addEventListener("abort", () => clearTimeout(timer));
    try {
      const raw =
        typeof value === "string" ? value : await readFile(value, ctrl.signal);
      ctrl.signal.throwIfAborted();
      if (
        !raw.trim() ||
        raw.length > 16000 ||
        /\b(?:otp|pin|password|cvv)\b/i.test(raw)
      )
        throw Error("Use a clear, short bill without private codes.");
      const result = await api.document(raw, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setText("");
      setDoc(result);
      setMode("document");
    } catch (e) {
      if (!ctrl.signal.aborted) {
        setMode("gallery");
        setError(
          e instanceof Error
            ? e.message
            : "Cannot read file. Try pasting the text.",
        );
      }
    } finally {
      clearTimeout(timer);
      if (job.current === ctrl) job.current = null;
    }
  }
  useEffect(() => {
    if (mode !== "camera" || !permitted || hidden) return;
    let ended = false,
      interval = 0;
    async function begin() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (ended || !video.current) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.current = s;
        const el = video.current;
        el.srcObject = s;
        await el.play();
        if (ended || stream.current !== s) return;
        setActive(true);
        setError("");
        interval = window.setInterval(() => {
          if (
            ended ||
            stream.current !== s ||
            !el.videoWidth ||
            el.readyState < 2
          )
            return;
          try {
            const code = readFrame(el, el.videoWidth, el.videoHeight);
            if (code) void decode(code);
          } catch {
            setError("Cannot decode this frame. Use Gallery.");
          }
        }, 380);
      } catch {
        if (!ended) {
          stop();
          setError("Camera unavailable. Use Gallery or enter a mobile number.");
        }
      }
    }
    void begin();
    return () => {
      ended = true;
      clearInterval(interval);
      stop();
      setActive(false);
      setTorch(false);
    };
  }, [mode, permitted, hidden]);
  async function light() {
    try {
      const t = stream.current?.getVideoTracks()[0];
      if (
        !t ||
        !(t.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          .torch
      )
        throw Error();
      await t.applyConstraints({
        advanced: [{ torch: !torch } as MediaTrackConstraintSet],
      });
      setTorch(!torch);
      setError("");
    } catch {
      setError("Torch unavailable on this device.");
    }
  }
  function review(p: Payment) {
    change("review");
    setPayment(p);
  }
  const consent = (
    <>
      <p>
        Allow Document Scan to extract payment details. Images stay in this
        browser. Only decoded text goes to the backend. Use sample documents
        without secrets.
      </p>
      <button
        className="cyan-btn"
        disabled={loading}
        onClick={() => toggle("doc_scan")}
      >
        Enable Document Scan
      </button>
    </>
  );
  return (
    <main className="scanner">
      <div className="finder" inert={mode !== "camera"}>
        <video
          muted
          playsInline
          ref={video}
          style={{ transform: zoom ? "scale(2)" : "none" }}
        />
        <div className="scan-top">
          <button
            aria-label="Back"
            onClick={() => {
              change("camera");
              nav("/");
            }}
          >
            <ArrowLeft />
          </button>
          <strong>Scan any QR code</strong>
          <button className="ask" onClick={() => change("voice")}>
            Ask Rakshak AI
          </button>
        </div>
        <div className="aim">
          {!permitted ? (
            consent
          ) : active ? (
            <span>Align the QR inside the frame</span>
          ) : (
            <>
              <Camera size={32} />
              <button onClick={() => change("gallery")}>
                Choose a QR or bill
              </button>
            </>
          )}
          {(error || problem) && <p role="alert">{error || problem}</p>}
        </div>
        <div className="scan-actions">
          <button onClick={() => change("mine")}>
            <i>
              <QrCode />
            </i>
            My QR
          </button>
          <button onClick={() => change("gallery")}>
            <i>
              <Image />
            </i>
            Gallery
          </button>
          <button aria-pressed={torch} onClick={light}>
            <i>
              <Flashlight />
            </i>
            Torch
          </button>
          <button
            onClick={() =>
              active ? setZoom(!zoom) : setError("Zoom needs an active camera.")
            }
          >
            <i>{zoom ? "2x" : "1x"}</i>Zoom
          </button>
        </div>
      </div>
      <footer inert={mode !== "camera"}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            change("mobile");
          }}
        >
          <UserRound />
          <input
            aria-label="Enter Mobile Number to Pay"
            required
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            inputMode="numeric"
            placeholder="Enter Mobile Number to Pay"
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
          />
          <button aria-label="Continue with mobile">
            <ArrowRight />
          </button>
        </form>
        <b>paytm</b> | POWERED BY <em>UPI</em>
      </footer>
      {mode !== "camera" && (
        <div className="scan-overlay">
          <section className="panel" role="dialog" aria-label="Scanner tools">
            <button
              className="icon close-scan"
              aria-label="Close"
              onClick={() => change("camera")}
            >
              <X />
            </button>
            {(error || problem) && <p role="alert">{error || problem}</p>}
            {mode === "mine" && (
              <>
                <h2>My QR</h2>
                {qr && (
                  <img className="mx-auto" src={qr} alt="Demo receiving QR" />
                )}
                <p>me.demo@ptsbi · Demo only</p>
              </>
            )}
            {mode === "gallery" && (
              <>
                <h2>Read a QR or bill</h2>
                {!permitted ? (
                  consent
                ) : (
                  <div className="stack">
                    <label>
                      QR image, bill photo, text PDF or text file
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,text/plain,application/pdf,.pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void decode(file);
                        }}
                      />
                    </label>
                    <small>
                      English OCR · PNG, JPG, WebP or TXT · up to 8 MB
                    </small>
                    <textarea
                      aria-label="QR or bill text"
                      placeholder="Paste a UPI QR or bill text"
                      maxLength={16000}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                    />
                    <button
                      className="cyan-btn"
                      disabled={!text.trim()}
                      onClick={() => decode(text)}
                    >
                      Inspect details
                    </button>
                    <button onClick={() => decode(demoQr)}>
                      Try sample QR
                    </button>
                  </div>
                )}
              </>
            )}
            {mode === "reading" && (
              <p role="status">Reading payment details…</p>
            )}
            {mode === "document" && doc && (
              <DocScanConfirmCard
                data={doc}
                yes={review}
                no={() => change("camera")}
              />
            )}
            {mode === "voice" && (
              <>
                <h2>Ask Rakshak AI</h2>
                {!allowed.has("voice_assistant") ? (
                  <>
                    <p>
                      Allow voice and typed requests. Your browser may process
                      audio remotely. Masked text may go to configured
                      providers.
                    </p>
                    <button
                      className="cyan-btn"
                      disabled={loading}
                      onClick={() => toggle("voice_assistant")}
                    >
                      Enable Voice Assistant
                    </button>
                  </>
                ) : (
                  <>
                    <label className="flex flex-wrap items-center gap-2 text-sm">
                      Voice language
                      <select
                        className="rounded border border-slate-300 bg-white px-2 py-1"
                        value={voice.speechLocale}
                        disabled={voice.listening || voice.busy}
                        onChange={(e) => voice.setSpeechLocale(e.target.value)}
                      >
                        {speechLanguages.map(({ value, label }) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <form
                      className="command"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void voice.submit();
                      }}
                    >
                      <button
                        type="button"
                        aria-label={
                          voice.listening ? "Stop listening" : "Start listening"
                        }
                        disabled={voice.busy}
                        onClick={voice.listen}
                      >
                        {voice.listening ? <Square /> : <Mic />}
                      </button>
                      <input
                        aria-label="Scanner assistant"
                        placeholder={
                          voice.listening ? "Listening…" : "Send ₹10 to Ramu"
                        }
                        value={voice.text}
                        readOnly={voice.listening}
                        maxLength={500}
                        onChange={(e) => voice.setText(e.target.value)}
                      />
                      <button
                        disabled={
                          voice.busy || voice.listening || !voice.text.trim()
                        }
                      >
                        Go
                      </button>
                    </form>
                    {voice.listening && (
                      <p role="status">
                        Speak, then tap the microphone again to stop. Review the
                        text before pressing Go.
                      </p>
                    )}
                    {voice.error && <p role="alert">{voice.error}</p>}
                    {voice.reply && (
                      <>
                        <p lang={voice.reply.detectedLocale}>
                          {voice.reply.confirmationQuestion}
                        </p>
                        {"intent" in voice.reply && (
                          <button className="cyan-btn" onClick={voice.review}>
                            Review details →
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}
              </>
            )}
            {mode === "mobile" && (
              <>
                <h2>Mobile payment</h2>
                <p>+91 •••••• {mobile.slice(-4)} · Unverified demo recipient</p>
                <label>
                  Amount (₹)
                  <input
                    inputMode="decimal"
                    value={sum}
                    onChange={(e) => setSum(e.target.value)}
                  />
                </label>
                <button
                  className="cyan-btn"
                  disabled={!amount(sum)}
                  onClick={() =>
                    review({
                      name: "Mobile ending " + mobile.slice(-4),
                      amount: amount(sum),
                      vpa: "mobile" + mobile.slice(-4) + "@ptsbi",
                      verified: false,
                      detail: "Simulated mobile mapping",
                    })
                  }
                >
                  Check risk
                </button>
              </>
            )}
            {mode === "review" && payment && (
              <Review
                payment={payment}
                enabled={allowed.has("fraud_shield")}
                enable={() => toggle("fraud_shield")}
                finish={(p) => {
                  stop();
                  voice.terminate();
                  finish(p);
                }}
                back={() => change("camera")}
              />
            )}
          </section>
        </div>
      )}
    </main>
  );
}
