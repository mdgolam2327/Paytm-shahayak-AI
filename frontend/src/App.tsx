import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { SecurePinPage, type Receipt } from "./pages/SecurePinPage";
import { PrivacyConsentPage } from "./pages/PrivacyConsentPage";
import { BusinessPage } from "./pages/BusinessPage";
import { DisputePage } from "./pages/DisputePage";
import { lazy, Suspense } from "react";
const Scanner = lazy(() =>
  import("./pages/ScanPage").then((m) => ({ default: m.ScanPage })),
);
const Analyst = lazy(() =>
  import("./pages/BusinessAnalystChatPage").then((m) => ({
    default: m.BusinessAnalystChatPage,
  })),
);
import { HomePage } from "./pages/HomePage";
import type { Payment } from "./lib/services";
import { AuthPage } from "./pages/AuthPage";
import { PaytmHeader } from "./components/layout/PaytmHeader";
import { BottomNav } from "./components/layout/BottomNav";
import {
  demo,
  logout,
  watchLogout, restoreProfile,
  type Purpose,
  type Profile,
} from "./lib/supabase";
import { api, type Draft } from "./lib/api";
import { useVoicePayment } from "./hooks/useVoicePayment";
function message(e: unknown) {
  return e instanceof Error ? e.message : "Please try again.";
}
function Workspace({
  profile,
  exit,
  receipts,
  checkout,
}: {
  profile: Profile;
  exit: () => void;
  receipts: Receipt[];
  checkout: (p: Payment) => void;
}) {
  const nav = useNavigate(),
    location = useLocation();
  const [allowed, setAllowed] = useState<Set<Purpose>>(new Set()),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const voice = useVoicePayment(
    allowed.has("voice_assistant") &&
      ["/", "/scan"].includes(location.pathname),
    (route, data) => {
      if (route === "/business") {
        nav("/business/analyst?days=" + (data.extractedFields.days ?? 30));
        return;
      }
      nav(
        route === "/scan" && data.intent === "SCAN_DOCUMENT"
          ? "/scan#document"
          : route,
      );
      if (route === "/") setDraft(data);
    },
    location.pathname==="/" ? finish : undefined,
  );
  const { terminate } = voice;
  useEffect(() => {
    terminate();
    if (location.pathname !== "/") setDraft(null);

    window.scrollTo(0, 0);
    document.querySelector(".workspace")?.scrollTo(0, 0);
  }, [location.pathname, terminate]);
  useEffect(() => {
    if (location.pathname === "/" && location.hash === "#voice")
      input.current?.focus();
  }, [location]);
  async function load() {
    setLoading(true);
    setError("");
    try {
      const rows = await api.consents();
      setAllowed(
        new Set(rows.filter((r) => r.is_granted).map((r) => r.purpose)),
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function toggle(p: Purpose) {
    const checked = !allowed.has(p);
    if (p === "voice_assistant" && !checked) {
      terminate();
      setDraft(null);
    }
    setLoading(true);
    setError("");
    try {
      const row = await api.setConsent(p, checked);
      const next = new Set(allowed);
      if (row.is_granted) next.add(p);
      else next.delete(p);
      setAllowed(next);
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }
  const enabled = allowed.has("voice_assistant");
  function openVoice() {
    if (!enabled) {
      nav("/privacy");
      return;
    }
    if (location.pathname !== "/") {
      nav("/#voice");
      return;
    }
    input.current?.focus();
    voice.listen();
  }
  function finish(p: Payment) {
    terminate();
    setDraft(null);
    checkout(p);
  }
  if (location.pathname === "/scan")
    return (
      <Suspense fallback={<p>Opening scanner…</p>}>
        <Scanner
          allowed={allowed}
          toggle={toggle}
          voice={voice}
          finish={finish}
          loading={loading}
          problem={error}
        />
      </Suspense>
    );
  const home = (
    <HomePage
      input={input}
      voice={voice}
      draft={draft}
      clear={() => setDraft(null)}
      loading={loading}
      problem={error}
      allowed={allowed}
      toggle={toggle}
      finish={finish}
    />
  );
  return (
    <>
      <PaytmHeader
        profile={profile}
        exit={() => {
          terminate();
          exit();
        }}
      />
      <main className="workspace">
        <div className="mode">
          {demo ? "Single-user demo" : "Hackathon prototype"} · No real payments
        </div>
        {error && (
          <div className="notice" role="alert">
            {error}{" "}
            <button className="textlink" onClick={load}>
              Retry
            </button>
          </div>
        )}
        <Routes>
          <Route path="/" element={home} />
          <Route
            path="/privacy"
            element={
              <PrivacyConsentPage
                allowed={allowed}
                toggle={toggle}
                loading={loading}
              />
            }
          />
          <Route path="/business" element={<BusinessPage />} />
          <Route
            path="/business/analyst"
            element={
              <Suspense fallback={<p>Loading business analyst…</p>}>
                <Analyst />
              </Suspense>
            }
          />
          <Route
            path="/disputes"
            element={<DisputePage receipts={receipts} />}
          />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </main>
      <BottomNav voice={openVoice} />
    </>
  );
}
function Session() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [payment, setPayment] = useState<Pick<
      Receipt,
      "amount" | "name"
    > | null>(null),
    [receipts, setReceipts] = useState<Receipt[]>([]);
  function clear() {
    setProfile(null);
    setPayment(null);
    setReceipts([]);
  }
  const [loadingSession,loading]=useState(true);
  const [failure,fail]=useState(false);
  useEffect(()=>{
    let active=true;
    const stop=watchLogout(()=>{active=false;clear();fail(false);loading(false)});
    void restoreProfile().then(p=>{if(active)setProfile(p)}).catch(()=>{if(active)fail(true)}).finally(()=>{if(active)loading(false)});
    return ()=>{active=false;stop()}
  },[]);
  useEffect(() => {
    if (location.pathname !== "/secure-pin") setPayment(null);
  }, [location.pathname]);
  if(loadingSession)return <p role="status">Checking sign-in…</p>;
  if(failure)return <section className="panel"><p>Could not verify your session. Check your connection.</p><button onClick={()=>window.location.reload()}>Retry</button></section>;
  if (profile && location.pathname === "/secure-pin")
    return payment ? (
      <SecurePinPage
        payment={payment}
        close={(r) => {
          if (r) setReceipts((prev) => [r, ...prev].slice(0, 20));
          setPayment(null);
          navigate("/", { replace: true });
        }}
      />
    ) : (
      <Navigate to="/" replace />
    );
  if (!profile)
    return (
      <Routes>
        <Route
          path="/auth"
          element={
            <AuthPage
              signedIn={(p) => {
                setProfile(p);
                navigate("/", { replace: true });
              }}
            />
          }
        />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    );
  return (
    <Workspace
      profile={profile}
      receipts={receipts}
      checkout={(p) => {
        setPayment({ name: p.name, amount: p.amount });
        navigate("/secure-pin");
      }}
      exit={() => {
        loading(true);
        void logout().then(clear).catch(()=>window.alert("Logout failed. Reconnect and try again.")).finally(()=>loading(false));
      }}
    />
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Session />
    </BrowserRouter>
  );
}
