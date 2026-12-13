import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import {
  ANCHOR_OUTCOMES,
  ANCHOR_OUTCOME_LABELS,
  CHECK_IN_LABELS,
  CHECK_IN_SLOTS,
  type AnchorOutcome,
  type DailyLog,
  type LeakDef,
  type LightSettings,
} from "../../types/log";
import { formatDisplayDate, shiftDate } from "../../utils/date";
import {
  formatMinutes,
  summarizeLightWeek,
  weekStartOf,
} from "../../utils/lightMode";

interface LightWeekViewProps {
  dailyLogs: Record<string, DailyLog>;
  light: LightSettings;
  todayDate: string;
  onUpdateLight: (patch: Partial<LightSettings>) => void;
}

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900";

const OUTCOME_BAR: Record<AnchorOutcome, string> = {
  done: "bg-emerald-500",
  shrunk: "bg-teal-400",
  moved: "bg-amber-400",
  missed: "bg-rose-500",
};

function formatLeakValue(leak: LeakDef, v: number): string {
  if (leak.measure === "time") return formatMinutes(v);
  if (leak.measure === "yesno") return `${v}×`;
  return String(v);
}

/** Weekly review for light mode: leaks, anchors, reasons, and one change. */
export function LightWeekView({
  dailyLogs,
  light,
  todayDate,
  onUpdateLight,
}: LightWeekViewProps) {
  const thisWeek = weekStartOf(todayDate);
  const [weekStart, setWeekStart] = useState(thisWeek);
  const summary = useMemo(
    () => summarizeLightWeek(dailyLogs, light, weekStart, todayDate),
    [dailyLogs, light, weekStart, todayDate],
  );
  const nextWeek = shiftDate(weekStart, 7);
  const savedFix =
    light.weeklyFix?.weekStart === nextWeek ? light.weeklyFix.text : "";
  const [fixDraft, setFixDraft] = useState<{
    week: string;
    text: string;
  } | null>(null);
  const fixText = fixDraft?.week === weekStart ? fixDraft.text : savedFix;

  const { byOutcome, reasons } = summary.anchors;
  const logged = ANCHOR_OUTCOMES.reduce((s, o) => s + byOutcome[o], 0);
  const kept = byOutcome.done + byOutcome.shrunk;
  const lastWeeksFix =
    light.weeklyFix?.weekStart === weekStart ? light.weeklyFix.text : "";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous week"
          onClick={() => setWeekStart(shiftDate(weekStart, -7))}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h2 className="text-base font-bold">
          {weekStart === thisWeek
            ? "This week"
            : `Week of ${formatDisplayDate(weekStart)}`}
        </h2>
        <button
          type="button"
          aria-label="Next week"
          disabled={weekStart >= thisWeek}
          onClick={() => setWeekStart(shiftDate(weekStart, 7))}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {lastWeeksFix && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-100">
          <span className="font-semibold">
            The change you picked for this week:
          </span>{" "}
          {lastWeeksFix}
        </div>
      )}

      {/* Leaks */}
      <section className={card}>
        <h3 className="mb-3 text-sm font-bold">Leaks</h3>
        {summary.leaks.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No active leaks.
          </p>
        ) : (
          <div className="space-y-4">
            {summary.leaks.map(({ leak, total, bySlot, daysAnswered }) => {
              const max = Math.max(1, ...CHECK_IN_SLOTS.map((s) => bySlot[s]));
              return (
                <div key={leak.id}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold">{leak.name}</span>
                    <span className="text-sm font-bold tabular-nums">
                      {leak.measure === "time" ? "about " : ""}
                      {formatLeakValue(leak, total)}
                    </span>
                  </div>
                  <p className="mb-2 text-[11px] text-slate-500 dark:text-slate-400">
                    Answered on {daysAnswered} day
                    {daysAnswered === 1 ? "" : "s"}
                  </p>
                  <div className="space-y-1">
                    {CHECK_IN_SLOTS.map((s) => (
                      <div
                        key={s}
                        className="flex items-center gap-2 text-[11px]"
                      >
                        <span className="w-16 text-slate-500 dark:text-slate-400">
                          {CHECK_IN_LABELS[s]}
                        </span>
                        <div className="h-2 flex-1 rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-2 rounded-full bg-blue-500"
                            style={{ width: `${(bySlot[s] / max) * 100}%` }}
                          />
                        </div>
                        <span className="w-14 text-right tabular-nums">
                          {formatLeakValue(leak, bySlot[s])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Anchors */}
      <section className={card}>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-sm font-bold">Anchors</h3>
          {logged > 0 && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {kept} of {logged} kept (shrunk counts)
            </span>
          )}
        </div>
        {logged === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No anchors marked this week.
          </p>
        ) : (
          <>
            <div className="flex h-3 overflow-hidden rounded-full">
              {ANCHOR_OUTCOMES.map((o) =>
                byOutcome[o] ? (
                  <div
                    key={o}
                    className={OUTCOME_BAR[o]}
                    style={{ width: `${(byOutcome[o] / logged) * 100}%` }}
                  />
                ) : null,
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              {ANCHOR_OUTCOMES.map((o) => (
                <span key={o} className="inline-flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-full ${OUTCOME_BAR[o]}`} />
                  {ANCHOR_OUTCOME_LABELS[o]} {byOutcome[o]}
                </span>
              ))}
            </div>
          </>
        )}
        {reasons.length > 0 && (
          <div className="mt-4">
            <h4 className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Why slots slipped
            </h4>
            <ul className="space-y-1 text-xs">
              {reasons.slice(0, 5).map((r) => (
                <li key={r.reason} className="flex justify-between gap-2">
                  <span>{r.reason}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {r.count}× · {[...new Set(r.anchors)].join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* One change */}
      <section className={card}>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-bold">
          <Lightbulb className="h-4 w-4 text-amber-500" />
          One change for next week
        </h3>
        {summary.hotspot && (
          <p className="mb-2 text-xs text-slate-600 dark:text-slate-300">
            Biggest leak:{" "}
            <span className="font-semibold">{summary.hotspot.leak.name}</span>{" "}
            around the {CHECK_IN_LABELS[summary.hotspot.slot].toLowerCase()}{" "}
            check-in
            {reasons[0] ? (
              <>
                . Top miss reason:{" "}
                <span className="font-semibold">{reasons[0].reason}</span>
              </>
            ) : null}
            . Pick one small fix for that.
          </p>
        )}
        <textarea
          aria-label="One change for next week"
          rows={2}
          placeholder="e.g. Phone stays in the kitchen after 9 PM"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          value={fixText}
          onChange={(e) =>
            setFixDraft({ week: weekStart, text: e.target.value })
          }
          onBlur={() => {
            if (fixDraft?.week !== weekStart) return;
            const text = fixDraft.text.trim();
            if (text === savedFix) return;
            onUpdateLight({ weeklyFix: { weekStart: nextWeek, text } });
          }}
        />
        <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
          Saved when you leave the box. It shows at the top of next week's
          review.
        </p>
      </section>
    </div>
  );
}
