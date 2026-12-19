import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import type { Weekly } from "../lib/contracts";
import { NetAcceptanceCards } from "../components/business/NetAcceptanceCards";
import {ImportPanel} from "../lib/ImportPanel";
export function BusinessPage() {
  const [data, setData] = useState<Weekly | null>(null),
    [error, setError] = useState(false),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setError(false);
    void api
      .weekly()
      .then((v) => {
        if (live) setData(v);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  return (
    <section className="business">
      <div className="section-title">
        <div>
          <h1>Business overview</h1>
          <p>Last 7 days · Sample shop · INR</p>
        </div>
        <Link className="primary" to="/business/analyst">
          Open business analyst <ArrowRight size={18} />
        </Link>
      </div>
      <ImportPanel/>
      {data ? (
        <>
          <NetAcceptanceCards data={data} />
          <div className="notice">
            <ShieldCheck />
            {data.note}
          </div>
        </>
      ) : error ? (
        <button onClick={() => setAttempt(attempt + 1)}>
          Retry weekly report
        </button>
      ) : (
        <p>Loading weekly figures…</p>
      )}
    </section>
  );
}
