import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import {
  ANCHOR_OUTCOMES,
  ANCHOR_OUTCOME_LABELS,
  CHECK_IN_LABELS,
  CHECK_IN_SLOTS,
  TIME_BUCKETS,
  TIME_BUCKET_LABELS,
  type AnchorLog,
  type AnchorOutcome,
  type CheckInSlot,
  type LeakAnswer,
  type LeakDef,
  type LightDay,
  type LightSettings,
  type LogMode,
} from "../../types/log";
import { formatDisplayDate, shiftDate } from "../../utils/date";
import {
  checkInForHour,
  clockMinutes,
  formatClock,
  formatMinutes,
  leakAnswerValue,
  weekStartOf,
} from "../../utils/lightMode";

interface LightLogViewProps {
  date: string;
  todayDate: string;
  light: LightSettings;
  day?: LightDay;
  onChangeDate: (date: string) => void;
  onSetAnchor: (anchorId: string, log: AnchorLog | null) => void;
  onSetLeak: (
    leakId: string,
    slot: CheckInSlot,
    answer: LeakAnswer | null,
  ) => void;
  onSwitchMode: (mode: LogMode) => void;
  onOpenSettings: () => void;
  routines?: ReactNode;
}

const OUTCOME_ACTIVE: Record<AnchorOutcome, string> = {
  done: "bg-emerald-600 text-white",
  shrunk: "bg-teal-600 text-white",
  moved: "bg-amber-500 text-white",
  missed: "bg-rose-600 text-white",
};

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900";
const segBase =
  "flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition";
const segIdle =
  "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800";

function LeakControl({
  leak,
  answer,
  onChange,
}: {
  leak: LeakDef;
  answer: LeakAnswer | undefined;
  onChange: (a: LeakAnswer | null) => void;
}) {
  if (leak.measure === "time") {
    return (
      <div className="flex gap-1 rounded-xl bg-slate-50 p-1 dark:bg-slate-800/60">
        {TIME_BUCKETS.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => onChange(answer === b ? null : b)}
            className={`${segBase} ${answer === b ? "bg-blue-600 text-white" : segIdle}`}
          >
            {TIME_BUCKET_LABELS[b]}
          </button>
        ))}
      </div>
    );
  }
  if (leak.measure === "yesno") {
    return (
      <div className="flex gap-1 rounded-xl bg-slate-50 p-1 dark:bg-slate-800/60">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            onClick={() => onChange(answer === v ? null : v)}
            className={`${segBase} ${answer === v ? "bg-blue-600 text-white" : segIdle}`}
          >
            {v ? "Yes" : "No"}
          </button>
        ))}
      </div>
    );
  }
  const n = typeof answer === "number" ? answer : 0;
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Less ${leak.name}`}
        onClick={() =>
          onChange(answer === undefined ? 0 : n === 0 ? null : n - 1)
        }
        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-bold tabular-nums">
        {answer === undefined ? "–" : n}
      </span>
      <button
        type="button"
        aria-label={`More ${leak.name}`}
        onClick={() => onChange(n + 1)}
        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

export function LightLogView({
  date,
  todayDate,
  light,
  day,
  onChangeDate,
  onSetAnchor,
  onSetLeak,
  onSwitchMode,
  onOpenSettings,
  routines,
}: LightLogViewProps) {
  const isToday = date === todayDate;
  const [now] = useState(() => new Date());
  const [slot, setSlot] = useState<CheckInSlot>(() =>
    isToday ? checkInForHour(now.getHours()) : "night",
  );
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const activeLeaks = light.leaks.filter((l) => l.active);
  const askedNow = activeLeaks.filter((l) => l.askAt.includes(slot));
  const anchors = [...light.anchors].sort(
    (a, b) => clockMinutes(a.start) - clockMinutes(b.start),
  );

  const leakTotal = (leak: LeakDef) =>
    CHECK_IN_SLOTS.reduce((sum, s) => {
      const a = day?.leaks[leak.id]?.[s];
      return a === undefined ? sum : sum + leakAnswerValue(leak.measure, a);
    }, 0);

  const formatTotal = (leak: LeakDef) => {
    const t = leakTotal(leak);
    if (leak.measure === "time") return `about ${formatMinutes(t)}`;
    if (leak.measure === "yesno")
      return t ? `yes at ${t} check-in${t > 1 ? "s" : ""}` : "no";
    return String(t);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Date header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => onChangeDate(shiftDate(date, -1))}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="text-base font-bold">
            {isToday ? "Today" : formatDisplayDate(date)}
          </h2>
          <button
            type="button"
            aria-label="Next day"
            disabled={date >= todayDate}
            onClick={() => onChangeDate(shiftDate(date, 1))}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {!isToday && (
            <button
              type="button"
              onClick={() => onChangeDate(todayDate)}
              className="ml-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Back to today
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => onSwitchMode("audit")}
          className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
        >
          Switch to hour-by-hour (audit day)
        </button>
      </div>

      {light.weeklyFix?.text &&
        light.weeklyFix.weekStart === weekStartOf(date) && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-100">
            <span className="font-semibold">This week&apos;s one change:</span>{" "}
            {light.weeklyFix.text}
          </div>
        )}

      {/* Check-in */}
      <section className={card}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Check-in</h3>
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {CHECK_IN_SLOTS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSlot(s)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  slot === s
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {CHECK_IN_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        {activeLeaks.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No leaks to watch yet.{" "}
            <button
              type="button"
              onClick={onOpenSettings}
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Add one in Settings
            </button>
          </p>
        ) : askedNow.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nothing to ask at this check-in.
          </p>
        ) : (
          <div className="space-y-3">
            {askedNow.map((leak) => (
              <div key={leak.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {leak.measure === "time"
                      ? `${leak.name} since last check-in`
                      : leak.measure === "yesno"
                        ? `${leak.name}?`
                        : `${leak.name} (how many)`}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Today: {formatTotal(leak)}
                  </span>
                </div>
                <LeakControl
                  leak={leak}
                  answer={day?.leaks[leak.id]?.[slot]}
                  onChange={(a) => onSetLeak(leak.id, slot, a)}
                />
              </div>
            ))}
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              A rough guess is enough.
            </p>
          </div>
        )}
      </section>

      {/* Anchors */}
      <section className={card}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold">Anchors</h3>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-xs font-medium text-slate-500 hover:underline dark:text-slate-400"
          >
            Edit
          </button>
        </div>
        {anchors.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No anchors yet. Add up to three planned blocks in Settings.
          </p>
        ) : (
          <div className="space-y-3">
            {anchors.map((anchor) => {
              const log = day?.anchors[anchor.id];
              const running =
                isToday &&
                nowMin >= clockMinutes(anchor.start) &&
                nowMin < clockMinutes(anchor.end);
              return (
                <div
                  key={anchor.id}
                  className={`rounded-xl border p-3 ${
                    running
                      ? "border-blue-400 ring-2 ring-blue-200 dark:border-blue-500 dark:ring-blue-900"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {anchor.title}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatClock(anchor.start)} – {formatClock(anchor.end)}
                      {running ? " · now" : ""}
                    </span>
                  </div>
                  <div className="flex gap-1 rounded-xl bg-slate-50 p-1 dark:bg-slate-800/60">
                    {ANCHOR_OUTCOMES.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() =>
                          onSetAnchor(
                            anchor.id,
                            log?.outcome === o ? null : { outcome: o },
                          )
                        }
                        className={`${segBase} ${
                          log?.outcome === o ? OUTCOME_ACTIVE[o] : segIdle
                        }`}
                      >
                        {ANCHOR_OUTCOME_LABELS[o]}
                      </button>
                    ))}
                  </div>
                  {log &&
                    (log.outcome === "missed" || log.outcome === "moved") && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="self-center text-[11px] text-slate-500 dark:text-slate-400">
                          Why?
                        </span>
                        {light.missReasons.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() =>
                              onSetAnchor(
                                anchor.id,
                                log.reason === r
                                  ? { outcome: log.outcome }
                                  : { outcome: log.outcome, reason: r },
                              )
                            }
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                              log.reason === r
                                ? "border-slate-800 bg-slate-800 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    )}
                  {log?.outcome === "shrunk" && (
                    <p className="mt-2 text-[11px] text-teal-700 dark:text-teal-300">
                      Did a small version. It still counts.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {routines}

      <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
        No streaks here. A missed day is just data.
      </p>
    </div>
  );
}
