import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ChevronRight } from "lucide-react";
import { api } from "../../lib/api";
export function WeeklyMoneyCheck({
  enabled,
  refresh,
}: {
  enabled: boolean;
  refresh: number;
}) {
  const [detail, setDetail] = useState("Loading…");
  useEffect(() => {
    let live = true;
    if (enabled)
      void Promise.all([api.reminders(),api.activity().catch(()=>undefined)])
        .then(([rows,a]) => {
          const now = Date.now();
          const due = rows.filter(
            (r) =>
              r.status === "PENDING" &&
              Date.parse(r.due_at) >= now &&
              Date.parse(r.due_at) <= now + 604800000,
          ).length;
          if (live)
            setDetail(
              rows.filter(r=>r.status==="PENDING" && Date.parse(r.due_at)<now).length + " overdue · " + due +
                " due · " +
                rows.length +
                " saved"+(a===undefined?" · Activity unavailable":a===null?"":" · "+(a.partial?"Partial · ":"")+a.pending+" pending · "+a.failed+" failed · "+a.refunded+" refunded · ₹"+a.success+" successful · ₹"+a.fees+" fees"),
            );
        })
        .catch(() => {
          if (live) setDetail("Reminder count unavailable");
        });
    return () => {
      live = false;
    };
  }, [enabled, refresh]);
  return (
    <Link className="weekly" to={enabled ? "/business/analyst" : "/privacy"}>
      <CalendarClock />
      <div>
        <b>Weekly Money Check</b>
        <small>{enabled ? detail : "Enable weekly summaries in Privacy"}</small>
      </div>
      <ChevronRight />
    </Link>
  );
}
