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
      void api
        .reminders()
        .then((rows) => {
          const now = Date.now();
          const due = rows.filter(
            (r) =>
              r.status === "PENDING" &&
              Date.parse(r.due_at) >= now &&
              Date.parse(r.due_at) <= now + 604800000,
          ).length;
          if (live)
            setDetail(
              "1 pending · 1 failed · " +
                (1 + due) +
                " due · " +
                rows.length +
                " saved",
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
