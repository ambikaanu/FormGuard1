import React, { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  HeartPulse,
  Printer,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_JOINTS,
  JOINT_LABELS,
  type ActivityRecord,
} from '../types';
import {
  formatDuration,
  formatFullDateTime,
  formatTimer,
  getRiskBadgeClasses,
  getScoreColor,
  getScoreTextClass,
} from '../utils/format';
import { ActivityBadge } from './ActivityIcon';
import { ScoreRing } from './ScoreRing';

interface ActivityDetailDrawerProps {
  activity: ActivityRecord | null;
  onClose: () => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onDelete: (id: string) => void;
  onOpenDebrief?: (activity: ActivityRecord) => void;
}

export const ActivityDetailDrawer: React.FC<ActivityDetailDrawerProps> = ({
  activity,
  onClose,
  onUpdateNotes,
  onDelete,
  onOpenDebrief,
}) => {
  const [notesDraft, setNotesDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNotesDraft(activity?.notes ?? '');
    setConfirmDelete(false);
  }, [activity]);

  useEffect(() => {
    if (!activity) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activity, onClose]);

  if (!activity) return null;

  const risk = getRiskBadgeClasses(activity.riskStatus);
  const jointBars = ALL_JOINTS.map((j) => ({
    joint: JOINT_LABELS[j],
    score: activity.jointMetrics[j],
    color: getScoreColor(activity.jointMetrics[j]),
  }));

  const notesDirty = notesDraft !== activity.notes;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2B231D]/30 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${activity.title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-[#FBF9F6] border-l border-[#EAE4DC] shadow-[-12px_0_40px_rgba(43,36,29,0.12)] flex flex-col overflow-hidden animate-fg-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EDE7DE] flex items-start justify-between gap-3 bg-[#FFFFFF]">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <ActivityBadge type={activity.type} />
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${risk.bg} ${risk.border} ${risk.text}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                {risk.label}
              </span>
            </div>
            <h2 className="font-editorial text-2xl font-medium text-[#2B231D] leading-tight truncate">
              {activity.title}
            </h2>
            <p className="text-xs text-[#968677]">{formatFullDateTime(activity.date)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#968677] hover:text-[#2B231D] hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Score + Core Metrics */}
          <div className="fg-card rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
            <ScoreRing
              score={activity.formScore}
              size={110}
              strokeWidth={8}
              label="Form"
              sublabel={`Sym ${activity.symmetryScore}%`}
            />
            <div className="flex-1 w-full grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677] flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Duration
                </div>
                <div className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5 tabular-nums">
                  {formatDuration(activity.durationMin)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677] flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#C88338]" /> Energy
                </div>
                <div className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5 tabular-nums">
                  {activity.calories} kcal
                </div>
              </div>
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677] flex items-center gap-1">
                  <HeartPulse className="w-3 h-3 text-[#B85A38]" /> Heart Rate
                </div>
                <div className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5 tabular-nums">
                  {activity.avgHeartRate}{' '}
                  <span className="text-[11px] font-sans text-[#968677]">
                    / {activity.maxHeartRate} max
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Fatigue
                </div>
                <div
                  className={`font-editorial text-xl font-medium mt-0.5 tabular-nums ${
                    activity.fatigueLevel >= 8
                      ? 'text-[#B85A38]'
                      : activity.fatigueLevel >= 5
                        ? 'text-[#9C6223]'
                        : 'text-[#4D5A43]'
                  }`}
                >
                  {activity.fatigueLevel} / 10
                </div>
              </div>
            </div>
          </div>

          {/* Activity-specific metrics badges */}
          <div className="flex flex-wrap gap-2 text-xs">
            {activity.distanceKm !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Distance: <strong className="text-[#2B231D]">{activity.distanceKm} km</strong>
              </span>
            )}
            {activity.cadence !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Cadence:{' '}
                <strong className="text-[#2B231D]">
                  {activity.cadence} {activity.type === 'running' ? 'spm' : 'rpm'}
                </strong>
              </span>
            )}
            {activity.avgPowerW !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Avg Power: <strong className="text-[#2B231D]">{activity.avgPowerW} W</strong>
              </span>
            )}
            {activity.reps !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Total Reps: <strong className="text-[#2B231D]">{activity.reps}</strong>
              </span>
            )}
            {activity.depthScore !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Depth Score:{' '}
                <strong className={getScoreTextClass(activity.depthScore)}>
                  {activity.depthScore}%
                </strong>
              </span>
            )}
            {activity.posesCompleted !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Poses Held: <strong className="text-[#2B231D]">{activity.posesCompleted}</strong>
              </span>
            )}
            {activity.stabilityScore !== undefined && (
              <span className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#EAE4DC] text-[#6B5E53] tabular-nums">
                Stability:{' '}
                <strong className={getScoreTextClass(activity.stabilityScore)}>
                  {activity.stabilityScore}%
                </strong>
              </span>
            )}
          </div>

          {/* Biomechanical Metrics (when captured by AI Camera Coach or Quick Timer reps) */}
          {(activity.avgAsymmetryPct !== undefined ||
            activity.avgTempo ||
            activity.fatigueIndex !== undefined) && (
            <div className="fg-card rounded-xl p-5 space-y-4">
              <div className="pb-3 border-b border-[#F0EAE0] flex items-center justify-between">
                <div>
                  <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    Biomechanical Engine
                  </p>
                  <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                    Asymmetry, Tempo &amp; Fatigue
                  </h3>
                </div>
                {activity.avgAsymmetryPct !== undefined && activity.avgAsymmetryPct > 10 && (
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[#FAF1E4] border border-[#E9D4B6] text-[#9C6223]">
                    {activity.avgAsymmetryPct}% L/R shift
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                  <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    Avg Asymmetry
                  </div>
                  <div
                    className={`font-editorial text-xl font-medium mt-0.5 tabular-nums ${
                      (activity.avgAsymmetryPct ?? 0) > 10 ? 'text-[#9C6223]' : 'text-[#4D5A43]'
                    }`}
                  >
                    {activity.avgAsymmetryPct ?? 0}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                  <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    Avg Tempo
                  </div>
                  <div className="font-mono text-xs font-semibold text-[#2B231D] mt-1.5 tabular-nums">
                    {activity.avgTempo ?? '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                  <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    Fatigue Index
                  </div>
                  <div
                    className={`font-editorial text-xl font-medium mt-0.5 tabular-nums ${
                      (activity.fatigueIndex ?? 0) >= 60
                        ? 'text-[#B85A38]'
                        : (activity.fatigueIndex ?? 0) >= 35
                          ? 'text-[#9C6223]'
                          : 'text-[#4D5A43]'
                    }`}
                  >
                    {activity.fatigueIndex ?? 0}
                  </div>
                </div>
              </div>

              {activity.repLogs && activity.repLogs.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-[#EDE7DE] text-[10px] uppercase tracking-wider text-[#968677]">
                        <th className="py-1.5 pr-2">Rep</th>
                        <th className="py-1.5 px-2">L / R Angle</th>
                        <th className="py-1.5 px-2">Asym</th>
                        <th className="py-1.5 px-2">Ecc / P / Con</th>
                        <th className="py-1.5 pl-2 text-right">Form</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAE0] text-[#2B231D]">
                      {activity.repLogs.map((r) => (
                        <tr key={r.rep}>
                          <td className="py-1.5 pr-2 font-medium">#{r.rep}</td>
                          <td className="py-1.5 px-2 font-mono text-[#6B5E53]">
                            {r.leftAngle}° / {r.rightAngle}°
                          </td>
                          <td
                            className={`py-1.5 px-2 font-medium ${
                              r.asymmetryPct > 10 ? 'text-[#9C6223]' : 'text-[#4D5A43]'
                            }`}
                          >
                            {r.asymmetryPct}%
                          </td>
                          <td className="py-1.5 px-2 font-mono text-[#6B5E53]">
                            {r.eccentricSec}s / {r.pauseSec}s / {r.concentricSec}s
                          </td>
                          <td className={`py-1.5 pl-2 text-right font-semibold ${getScoreTextClass(r.formScore)}`}>
                            {r.formScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Session Timeline Chart */}
          <div className="fg-card rounded-xl p-5">
            <div className="mb-3 pb-3 border-b border-[#F0EAE0]">
              <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Progression
              </p>
              <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                Session Form Timeline
              </h3>
            </div>
            <div className="h-[175px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activity.timeline} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="drawerRustGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B85A38" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#B85A38" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0EAE0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#968677', fontSize: 10 }} axisLine={{ stroke: '#EDE7DE' }} tickLine={false} />
                  <YAxis domain={[40, 100]} tick={{ fill: '#968677', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <ReferenceLine y={75} stroke="#B85A38" strokeDasharray="3 3" strokeOpacity={0.45} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload;
                      return (
                        <div className="rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] px-3 py-2 text-xs tabular-nums shadow-[0_6px_16px_-4px_rgba(43,36,29,0.12)]">
                          <div className="font-editorial font-medium text-[#2B231D]">{label}</div>
                          <div className="text-[#91462A]">Form: {row.formScore}</div>
                          <div className="text-[#6B5E53]">HR: {row.heartRate} bpm</div>
                          <div className="text-[#9C6223]">Fatigue: {row.fatigue}/10</div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="formScore"
                    stroke="#B85A38"
                    strokeWidth={2}
                    fill="url(#drawerRustGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Joint Breakdown Bar Chart */}
          <div className="fg-card rounded-xl p-5">
            <div className="mb-3 pb-3 border-b border-[#F0EAE0]">
              <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Biomechanics
              </p>
              <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                Joint Alignment Breakdown
              </h3>
            </div>
            <div className="h-[165px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={jointBars} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0EAE0" vertical={false} />
                  <XAxis dataKey="joint" tick={{ fill: '#6B5E53', fontSize: 11 }} axisLine={{ stroke: '#EDE7DE' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#968677', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(235, 227, 214, 0.35)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] px-3 py-1.5 text-xs shadow-[0_6px_16px_-4px_rgba(43,36,29,0.12)]">
                          <span className="text-[#6B5E53]">{d.joint}: </span>
                          <span className="font-semibold tabular-nums" style={{ color: d.color }}>
                            {d.score}
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {jointBars.map((entry) => (
                      <Cell key={entry.joint} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Alerts & Coaching Cues */}
          <div className="fg-card rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#F0EAE0]">
              <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                Form Alerts &amp; Cues
              </h3>
              <span className="text-xs font-mono text-[#968677] tabular-nums">
                {activity.alerts.length}
              </span>
            </div>
            {activity.alerts.length === 0 ? (
              <div className="flex items-center gap-2.5 text-xs text-[#3D4C3A] bg-[#F2F5EF] border border-[#CFD7C7] rounded-xl p-3">
                <CheckCircle2 className="w-4 h-4 text-[#6E7D62] shrink-0" />
                Good Form — zero biomechanical warnings logged during this session.
              </div>
            ) : (
              <div className="space-y-2">
                {activity.alerts.map((al) => {
                  const isCrit = al.severity === 'alert';
                  return (
                    <div
                      key={al.id}
                      className={`p-3 rounded-xl border text-xs ${
                        isCrit
                          ? 'bg-[#FBF3EE] border-[#E6C9BD]'
                          : 'bg-[#FAF1E4] border-[#E9D4B6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`font-semibold inline-flex items-center gap-1.5 ${
                            isCrit ? 'text-[#91462A]' : 'text-[#9C6223]'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {JOINT_LABELS[al.joint]}
                        </span>
                        <span className="font-mono text-[10px] text-[#968677] tabular-nums">
                          @ {formatTimer(al.timestampSec)}
                        </span>
                      </div>
                      <p className="text-[#2B231D] font-medium">{al.message}</p>
                      <p className="text-[#6B5E53] mt-1">Cue: {al.cue}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Editable Notes */}
          <div className="fg-card rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="drawer-notes"
                className="font-editorial text-lg font-medium text-[#2B231D]"
              >
                Session Notes
              </label>
              {notesDirty && (
                <button
                  type="button"
                  onClick={() => onUpdateNotes(activity.id, notesDraft)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#B85A38] text-[#FBF9F6] text-xs font-medium hover:bg-[#A34D2E] cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  Save
                </button>
              )}
            </div>
            <textarea
              id="drawer-notes"
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Add observations about soreness, gear, or form cues..."
              className="w-full px-3 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38] resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#EDE7DE] bg-[#FFFFFF] flex items-center justify-between gap-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#91462A] hover:bg-[#FBF3EE] border border-transparent hover:border-[#E6C9BD] transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4 stroke-[1.75]" />
              Delete Session
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#91462A] font-medium">Delete permanently?</span>
              <button
                type="button"
                onClick={() => {
                  onDelete(activity.id);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#B85A38] text-[#FBF9F6] text-xs font-medium hover:bg-[#A34D2E] cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1.5 rounded-lg text-xs text-[#6B5E53] hover:text-[#2B231D] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            {onOpenDebrief && (
              <button
                type="button"
                onClick={() => onOpenDebrief(activity)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#F5EFE6] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 stroke-[1.75]" />
                Report
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-sm font-medium text-[#2B231D] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
