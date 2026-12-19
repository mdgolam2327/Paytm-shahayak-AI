import {calendar} from "../../lib/calendar";
import { useEffect, useRef, useState } from "react";
import type { Reminder, Suggestion } from "../../lib/contracts";
import { api } from "../../lib/api";
function localDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function Reminders({ suggestions }: { suggestions: Suggestion[] }) {
  const [rows, setRows] = useState<Reminder[]>([]),
    [edit, setEdit] = useState<Reminder | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notify, setNotify] = useState(false),
    [deleting, setDeleting] = useState("");
  const sent = useRef(new Set<string>()),
    form = useRef<HTMLFormElement>(null);
  async function run(work?: () => Promise<unknown>) {
    setError("");
    setBusy(true);
    try {
      if (work) await work();
      setRows(await api.reminders());
      setDeleting("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update reminders.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void run();
  }, []);
  useEffect(() => {
    if (!notify) return;
    function check() {
      for (const r of rows) {
        const id = r.id + r.due_at;
        if (
          r.status !== "PENDING" ||
          sent.current.has(id) ||
          Date.parse(r.due_at) > Date.now()
        )
          continue;
        try {
          new Notification("Rakshak reminder due", {
            body: "Open your business reminders for details.",
          });
          sent.current.add(id);
        } catch {
          setNotify(false);
          setError("This browser does not support desktop notifications.");
          return;
        }
      }
    }
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, [notify, rows]);
  async function notifications() {
    if (notify) {
      setNotify(false);
      return;
    }
    try {
      if (
        !("Notification" in window) ||
        (await Notification.requestPermission()) !== "granted"
      )
        throw Error();
      setNotify(true);
      setError("");
    } catch {
      setError("Notifications unavailable or permission declined.");
    }
  }
  return (
    <section className="panel reminders">
      <h2>Reminders</h2>
      {suggestions
        .filter(
          (s) =>
            !rows.some((r) => r.title === s.title && r.status === "PENDING"),
        )
        .map((s) => (
          <div key={s.title} className="notice">
            <small>
              Suggested · {new Date(s.due_at).toLocaleString("en-IN")}
            </small>
            <b>{s.title}</b>
            <button
              disabled={busy}
              className="textlink"
              onClick={() => run(() => api.createReminder(s))}
            >
              Save reminder
            </button>
          </div>
        ))}
      <form
        className="stack"
        ref={form}
        key={edit?.id ?? "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget),
            title = String(data.get("title")).trim(),
            date = new Date(String(data.get("due")));
          if (!title || !(date.getTime() > Date.now())) {
            setError("Enter a title and future time.");
            return;
          }
          const due_at = date.toISOString();
          if (
            await run(() =>
              edit
                ? api.editReminder(edit.id, {
                    title,
                    due_at,
                    status: "PENDING",
                  })
                : api.createReminder({
                    title,
                    due_at,
                    category: "CUSTOM",
                    source: "USER",
                  }),
            )
          ) {
            setEdit(null);
            form.current?.reset();
          }
        }}
      >
        <label>
          Reminder title
          <input
            name="title"
            required
            maxLength={150}
            defaultValue={edit?.title}
          />
        </label>
        <label>
          Due time
          <input
            type="datetime-local"
            required
            name="due"
            defaultValue={localDate(
              edit ? new Date(edit.due_at) : new Date(Date.now() + 3600000),
            )}
          />
        </label>
        <button disabled={busy} className="cyan-btn">
          {edit ? "Save changes" : "Add reminder"}
        </button>
        {edit && (
          <button type="button" onClick={() => setEdit(null)}>
            Cancel edit
          </button>
        )}
      </form>
      {error && (
        <p role="alert">
          {error} <button onClick={() => run()}>Refresh</button>
        </p>
      )}
      {rows.map((r) => (
        <article key={r.id}>
          <b>{r.title}</b>
          {r.status==="PENDING"&&<a download="Rakshak.ics" href={"data:text/calendar;charset=utf-8,"+encodeURIComponent(calendar(r.id,r.due_at))}>Save alert to calendar</a>}
          <small>
            {r.status} · {new Date(r.due_at).toLocaleString("en-IN")}
          </small>
          <div className="actions">
            {deleting === r.id ? (
              <>
                <button
                  disabled={busy}
                  onClick={() => {
                    setEdit(null);
                    void run(() => api.removeReminder(r.id));
                  }}
                >
                  Confirm delete
                </button>
                <button onClick={() => setDeleting("")}>Cancel</button>
              </>
            ) : (
              <>
                <button
                  disabled={busy}
                  onClick={() =>
                    run(() =>
                      api.editReminder(r.id, {
                        status: r.status === "DONE" ? "PENDING" : "DONE",
                      }),
                    )
                  }
                >
                  {r.status === "DONE" ? "Reopen" : "Done"}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setEdit(r);
                    requestAnimationFrame(() =>
                      form.current?.querySelector("input")?.focus(),
                    );
                  }}
                >
                  Edit
                </button>
                <button disabled={busy} onClick={() => setDeleting(r.id)}>
                  Delete
                </button>
              </>
            )}
          </div>
        </article>
      ))}
      <button
        className="textlink"
        aria-pressed={notify}
        onClick={notifications}
      >
        {notify ? "Disable" : "Enable"} notifications
      </button>
      <small>Only while this page is open.</small>
    </section>
  );
}
