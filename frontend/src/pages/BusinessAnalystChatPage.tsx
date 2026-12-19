import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { prepareAudio, responseClick } from "../lib/sound";
import { currency } from "../lib/services";
import type { Report } from "../lib/contracts";
import { Charts } from "../components/business/Charts";
import { Reminders } from "../components/business/Reminders";
type Turn = { question: string; answer: string; lang: string };
export function BusinessAnalystChatPage() {
  const [params] = useSearchParams();
  const start = Number(params.get("days"));
  const [days, setDays] = useState(
    Number.isInteger(start) && start >= 7 && start <= 365 ? start : 30,
  );
  const [report, setReport] = useState<Report | null>(null),
    [turns, setTurns] = useState<Turn[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [text, setText] = useState("");
  const current = useRef<AbortController | null>(null);
  async function load(n: number, question = "") {
    current.current?.abort();
    const ctrl = new AbortController();
    current.current = ctrl;
    setBusy(true);
    setError("");
    try {
      if (question) {
        prepareAudio();
        const res = await api.chat(question, n, ctrl.signal);
        if (ctrl.signal.aborted) return;
        responseClick();
        setText("");
        setTurns((prev) => [
          ...prev.slice(-4),
          { question, answer: res.answer, lang: res.detectedLocale },
        ]);
        if (res.analytics) {
          setReport(res.analytics);
          setDays(n);
        }
      } else {
        const r = await api.analytics(n, ctrl.signal);
        if (ctrl.signal.aborted) return;
        setReport(r);
        setDays(n);
        setTurns([]);
      }
    } catch (e) {
      if (!ctrl.signal.aborted)
        setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    void load(days);
    return () => current.current?.abort();
  }, []);
  function ask(q: string) {
    const match = q.match(/(\d+)\s*(?:days?|din|दिन|দিন|ದಿನ)/i);
    const n = match ? Number(match[1]) : days;
    if (n < 7 || n > 365) {
      setError("Choose 7–365 days.");
      return;
    }
    void load(n, q);
  }
  return (
    <>
      <div className="section-title">
        <div>
          <Link to="/business" className="textlink">
            ← Business overview
          </Link>
          <h1>Business analyst</h1>
          <p>Sample shop · ₹ INR · Forecasts are estimates</p>
        </div>
        <label>
          Time range
          <select
            disabled={busy}
            value={days}
            onChange={(e) => load(Number(e.target.value))}
          >
            {[...new Set([7, 30, 90, 180, 365, days])]
              .sort((a, b) => a - b)
              .map((d) => (
                <option key={d} value={d}>
                  {d} days
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="analyst">
        <section className="panel">
          <form
            className="command"
            onSubmit={(e) => {
              e.preventDefault();
              ask(text.trim());
            }}
          >
            <input
              aria-label="Ask about your business"
              maxLength={500}
              placeholder="Ask about sales or stock"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="cyan-btn" disabled={!text.trim() || busy}>
              Ask
            </button>
          </form>
          <div className="chips">
            {[
              "Last 30 Days Summary",
              "Profit/Loss Forecast",
              "Top Demand Products",
              "Slow-Moving Stock",
            ].map((s) => (
              <button disabled={busy} key={s} onClick={() => ask(s)}>
                {s}
              </button>
            ))}
          </div>
          {busy && <p role="status">Checking figures…</p>}
          {error && (
            <p role="alert">
              {error} <button onClick={() => load(days)}>Reload</button>
            </p>
          )}
          <div aria-live="polite">
            {turns.map((t, i) => (
              <div key={i} className="chat-turn">
                <div>{t.question}</div>
                <b lang={t.lang}>{t.answer}</b>
              </div>
            ))}
          </div>
          {report && (
            <div className="report">
              <h2>{report.days}-day report</h2>
              <p>
                GMV {currency(report.totals.gmv)} · Net profit{" "}
                {currency(report.totals.estimatedNetContribution)}
              </p>
              <Charts r={report} />
            </div>
          )}
        </section>
        <Reminders suggestions={report?.suggestions ?? []} />
      </div>
    </>
  );
}
