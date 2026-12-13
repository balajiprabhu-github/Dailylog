import { useState } from "react";
import { Feather, Plus, Trash2, X } from "lucide-react";
import {
  CHECK_IN_LABELS,
  CHECK_IN_SLOTS,
  MAX_ACTIVE_LEAKS,
  type AnchorDef,
  type LeakDef,
  type LeakMeasure,
  type LightSettings,
} from "../../types/log";
import { canActivateLeak, newLightId } from "../../utils/lightMode";

interface LightSettingsSectionProps {
  light: LightSettings;
  onUpdate: (patch: Partial<LightSettings>) => void;
}

const cardClass =
  "rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900";
const inputClass =
  "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800";
const subHeading =
  "text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400";
const addBtn =
  "inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";
const iconBtn =
  "rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950";

const MEASURE_LABELS: Record<LeakMeasure, string> = {
  time: "Time",
  yesno: "Yes / No",
  count: "Count",
};

/** Settings for light mode: anchors, leaks to watch, miss reasons. */
export function LightSettingsSection({
  light,
  onUpdate,
}: LightSettingsSectionProps) {
  const [newReason, setNewReason] = useState("");

  const setAnchor = (id: string, patch: Partial<AnchorDef>) =>
    onUpdate({
      anchors: light.anchors.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  const setLeak = (id: string, patch: Partial<LeakDef>) =>
    onUpdate({
      leaks: light.leaks.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });

  const addReason = () => {
    const r = newReason.trim();
    if (!r || light.missReasons.includes(r)) return;
    onUpdate({ missReasons: [...light.missReasons, r] });
    setNewReason("");
  };

  return (
    <section className={cardClass} aria-label="Light mode">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Feather className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Light mode
        </h2>
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(["light", "audit"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onUpdate({ logMode: m })}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                light.logMode === m
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {m === "light" ? "Light (default)" : "Hour by hour"}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Three check-ins a day instead of every hour. Use hour by hour for an
        occasional audit day.
      </p>

      {/* Anchors */}
      <div className="mt-5 space-y-2">
        <h3 className={subHeading}>Anchors</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          The few planned blocks that matter most. Three is plenty.
        </p>
        {light.anchors.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Anchor name"
              className={`${inputClass} w-full sm:w-auto sm:min-w-32 sm:flex-1`}
              value={a.title}
              onChange={(e) => setAnchor(a.id, { title: e.target.value })}
              onBlur={(e) => {
                if (!e.target.value.trim())
                  setAnchor(a.id, { title: "Untitled" });
              }}
            />
            <div className="flex items-center gap-2">
              <input
                aria-label="Start time"
                type="time"
                className={inputClass}
                value={a.start}
                onChange={(e) =>
                  e.target.value && setAnchor(a.id, { start: e.target.value })
                }
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                aria-label="End time"
                type="time"
                className={inputClass}
                value={a.end}
                onChange={(e) =>
                  e.target.value && setAnchor(a.id, { end: e.target.value })
                }
              />
              <button
                type="button"
                aria-label={`Delete ${a.title}`}
                className={iconBtn}
                onClick={() =>
                  onUpdate({
                    anchors: light.anchors.filter((x) => x.id !== a.id),
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className={addBtn}
          onClick={() =>
            onUpdate({
              anchors: [
                ...light.anchors,
                {
                  id: newLightId("anchor"),
                  title: "New anchor",
                  start: "09:00",
                  end: "10:00",
                },
              ],
            })
          }
        >
          <Plus className="h-3.5 w-3.5" /> Add anchor
        </button>
      </div>

      {/* Leaks */}
      <div className="mt-6 space-y-2">
        <h3 className={subHeading}>Leaks to watch</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Up to {MAX_ACTIVE_LEAKS} active at a time. Pause one to watch another.
        </p>
        {light.leaks.map((l) => {
          const canTurnOn = l.active || canActivateLeak(light.leaks);
          return (
            <div
              key={l.id}
              className={`space-y-2 rounded-lg border p-3 ${
                l.active
                  ? "border-slate-200 dark:border-slate-700"
                  : "border-dashed border-slate-200 opacity-70 dark:border-slate-700"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  aria-label="Leak name"
                  className={`${inputClass} min-w-32 flex-1`}
                  value={l.name}
                  onChange={(e) => setLeak(l.id, { name: e.target.value })}
                  onBlur={(e) => {
                    if (!e.target.value.trim())
                      setLeak(l.id, { name: "Untitled" });
                  }}
                />
                <select
                  aria-label="Measure"
                  className={inputClass}
                  value={l.measure}
                  onChange={(e) =>
                    setLeak(l.id, { measure: e.target.value as LeakMeasure })
                  }
                >
                  {(Object.keys(MEASURE_LABELS) as LeakMeasure[]).map((m) => (
                    <option key={m} value={m}>
                      {MEASURE_LABELS[m]}
                    </option>
                  ))}
                </select>
                <label
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    canTurnOn ? "" : "cursor-not-allowed text-slate-400"
                  }`}
                  title={
                    canTurnOn
                      ? undefined
                      : `Only ${MAX_ACTIVE_LEAKS} can be active`
                  }
                >
                  <input
                    type="checkbox"
                    checked={l.active}
                    disabled={!canTurnOn}
                    onChange={(e) =>
                      setLeak(l.id, { active: e.target.checked })
                    }
                  />
                  Active
                </label>
                <button
                  type="button"
                  aria-label={`Delete ${l.name}`}
                  className={iconBtn}
                  onClick={() =>
                    onUpdate({
                      leaks: light.leaks.filter((x) => x.id !== l.id),
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ask at
                </span>
                {CHECK_IN_SLOTS.map((s) => {
                  const on = l.askAt.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setLeak(l.id, {
                          askAt: on
                            ? l.askAt.filter((x) => x !== s)
                            : CHECK_IN_SLOTS.filter(
                                (x) => x === s || l.askAt.includes(x),
                              ),
                        })
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        on
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {CHECK_IN_LABELS[s]}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <button
          type="button"
          className={addBtn}
          onClick={() =>
            onUpdate({
              leaks: [
                ...light.leaks,
                {
                  id: newLightId("leak"),
                  name: "New leak",
                  measure: "time",
                  askAt: [...CHECK_IN_SLOTS],
                  active: canActivateLeak(light.leaks),
                },
              ],
            })
          }
        >
          <Plus className="h-3.5 w-3.5" /> Add leak
        </button>
      </div>

      {/* Miss reasons */}
      <div className="mt-6 space-y-2">
        <h3 className={subHeading}>Miss reasons</h3>
        <div className="flex flex-wrap gap-1.5">
          {light.missReasons.map((r) => (
            <span
              key={r}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 py-0.5 pl-2.5 pr-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              {r}
              <button
                type="button"
                aria-label={`Remove ${r}`}
                className="rounded-full p-0.5 text-slate-400 hover:text-rose-600"
                onClick={() =>
                  onUpdate({
                    missReasons: light.missReasons.filter((x) => x !== r),
                  })
                }
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addReason();
          }}
        >
          <input
            aria-label="New reason"
            placeholder="Add a reason"
            className={`${inputClass} flex-1`}
            value={newReason}
            onChange={(e) => setNewReason(e.target.value)}
          />
          <button type="submit" className={addBtn}>
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </form>
      </div>
    </section>
  );
}
