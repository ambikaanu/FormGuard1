import React, { useEffect, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Printer,
  X,
} from 'lucide-react';
import type { ActivityRecord } from '../types';
import {
  formatDuration,
  formatFullDateTime,
  formatTimer,
  getScoreTextClass,
} from '../utils/format';
import { ActivityBadge } from './ActivityIcon';

interface SessionDebriefModalProps {
  session: ActivityRecord | null;
  onClose: () => void;
}

export const SessionDebriefModal: React.FC<SessionDebriefModalProps> = ({
  session,
  onClose,
}) => {
  useEffect(() => {
    if (!session) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, onClose]);

  const repChartData = useMemo(() => {
    if (!session) return [];
    if (session.repLogs && session.repLogs.length > 0) {
      return session.repLogs.map((r) => ({
        label: `R${r.rep}`,
        rep: r.rep,
        formScore: r.formScore,
        depthAngle: r.minAngle,
        asymmetryPct: r.asymmetryPct,
        tempo: `${r.eccentricSec}s / ${r.pauseSec}s / ${r.concentricSec}s`,
      }));
    }
    // Graceful fallback timeline if no per-rep array (e.g., Plank / Yoga Flow)
    return session.timeline.map((pt, i) => ({
      label: pt.label || `${i + 1}`,
      rep: i + 1,
      formScore: pt.formScore,
      depthAngle: session.symmetryScore,
      asymmetryPct: session.avgAsymmetryPct ?? 0,
      tempo: '—',
    }));
  }, [session]);

  if (!session) return null;

  const hasRepLogs = Boolean(session.repLogs && session.repLogs.length > 0);
  const snapshots = session.snapshots ?? [];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#2B231D]/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Session Debrief Report"
      onClick={onClose}
    >
      <div
        id="formguard-debrief-report"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] bg-[#FFFFFF] border border-[#EAE4DC] rounded-xl shadow-[0_24px_60px_-16px_rgba(43,36,29,0.24)] flex flex-col overflow-hidden animate-fg-fade-up"
      >
        {/* Report Header */}
        <div className="px-6 py-5 border-b border-[#EDE7DE] bg-[#FBF9F6] flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[10px] tracking-[0.16em] uppercase font-semibold text-[#968677]">
                FormGuard / PhysTech &apos;27 · Session Debrief
              </span>
              <ActivityBadge type={session.type} />
            </div>
            <h2 className="font-editorial text-2xl sm:text-[28px] font-medium tracking-tight text-[#2B231D] leading-tight">
              {session.title}
            </h2>
            <p className="text-xs text-[#6B5E53]">
              {formatFullDateTime(session.date)} ·{' '}
              {session.mode === 'camera' ? 'AI Camera Coach (MediaPipe)' : 'Quick Timer / Manual'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print p-2 rounded-xl text-[#968677] hover:text-[#2B231D] hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
            aria-label="Close session debrief"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Report Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 print-avoid-break">
            <div className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Avg Form
              </div>
              <div className={`font-editorial text-2xl font-medium tabular-nums mt-0.5 ${getScoreTextClass(session.formScore)}`}>
                {session.formScore}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Duration
              </div>
              <div className="font-editorial text-2xl font-medium text-[#2B231D] tabular-nums mt-0.5">
                {session.durationSec ? formatTimer(session.durationSec) : formatDuration(session.durationMin)}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Reps
              </div>
              <div className="font-editorial text-2xl font-medium text-[#2B231D] tabular-nums mt-0.5">
                {session.reps ?? '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Asymmetry
              </div>
              <div
                className={`font-editorial text-2xl font-medium tabular-nums mt-0.5 ${
                  (session.avgAsymmetryPct ?? 0) > 10 ? 'text-[#9C6223]' : 'text-[#4D5A43]'
                }`}
              >
                {session.avgAsymmetryPct !== undefined ? `${session.avgAsymmetryPct}%` : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3 col-span-2 sm:col-span-1">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Fatigue Idx
              </div>
              <div
                className={`font-editorial text-2xl font-medium tabular-nums mt-0.5 ${
                  (session.fatigueIndex ?? 0) >= 60
                    ? 'text-[#B85A38]'
                    : (session.fatigueIndex ?? 0) >= 35
                      ? 'text-[#9C6223]'
                      : 'text-[#4D5A43]'
                }`}
              >
                {session.fatigueIndex !== undefined ? session.fatigueIndex : '—'}
              </div>
            </div>
          </div>

          {session.avgTempo && (
            <div className="rounded-xl bg-[#F5EFE6] border border-[#E2D9CD] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs print-avoid-break">
              <span className="text-[#6B5E53]">
                Average Rep Tempo <span className="text-[#968677]">(Eccentric / Pause / Concentric)</span>
              </span>
              <span className="font-mono font-semibold text-[#2B231D] tabular-nums">
                {session.avgTempo}
              </span>
            </div>
          )}

          {/* Rep-by-Rep Form Score & Joint Depth Line Chart */}
          <div className="rounded-xl border border-[#EAE4DC] p-5 bg-[#FFFFFF] print-avoid-break">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-[#F0EAE0]">
              <div>
                <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Biomechanical Curve
                </p>
                <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                  {hasRepLogs
                    ? 'Rep-by-Rep Form Score & Joint Depth'
                    : 'Session Form Score & Alignment Stability'}
                </h3>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#6B5E53]">
                  <span className="w-2.5 h-0.5 bg-[#6E7D62] rounded" />
                  Form Score
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#6B5E53]">
                  <span className="w-2.5 h-0.5 bg-[#B85A38] rounded" />
                  {hasRepLogs ? 'Joint Depth (°)' : 'Symmetry (%)'}
                </span>
              </div>
            </div>

            <div className="h-[225px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={repChartData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0EAE0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#968677', fontSize: 11 }}
                    axisLine={{ stroke: '#EDE7DE' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="form"
                    domain={[40, 100]}
                    tick={{ fill: '#6E7D62', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="depth"
                    orientation="right"
                    domain={[50, 180]}
                    tick={{ fill: '#B85A38', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (hasRepLogs ? `${v}°` : `${v}`)}
                  />
                  <ReferenceLine
                    yAxisId="form"
                    y={70}
                    stroke="#B85A38"
                    strokeDasharray="3 3"
                    strokeOpacity={0.45}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload;
                      return (
                        <div className="rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] px-3 py-2 text-xs shadow-[0_6px_18px_-4px_rgba(43,36,29,0.12)] tabular-nums">
                          <div className="font-editorial font-medium text-[#2B231D] mb-1">
                            {hasRepLogs ? `Rep ${row.rep}` : label}
                          </div>
                          <div className="text-[#4D5A43]">Form Score: {row.formScore}</div>
                          <div className="text-[#91462A]">
                            {hasRepLogs
                              ? `Min Depth Angle: ${row.depthAngle}°`
                              : `Symmetry: ${row.depthAngle}%`}
                          </div>
                          {hasRepLogs && (
                            <div className="text-[#6B5E53] pt-0.5 border-t border-[#F0EAE0] mt-0.5">
                              Asym: {row.asymmetryPct}% · {row.tempo}
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Line
                    yAxisId="form"
                    type="monotone"
                    dataKey="formScore"
                    stroke="#6E7D62"
                    strokeWidth={2.4}
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#6E7D62', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#6E7D62', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Line
                    yAxisId="depth"
                    type="monotone"
                    dataKey="depthAngle"
                    stroke="#B85A38"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                    dot={{ r: 3, fill: '#FFFFFF', stroke: '#B85A38', strokeWidth: 1.75 }}
                    activeDot={{ r: 5, fill: '#B85A38', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Form Breakdown Keyframe Snapshots */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#EDE7DE]">
              <div>
                <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Annotated Keyframes
                </p>
                <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                  Form Breakdown Snapshots ({snapshots.length}/4)
                </h3>
              </div>
              <span className="text-[11px] text-[#968677]">
                Auto-captured when Form &lt; 70 or Asymmetry &gt; 12%
              </span>
            </div>

            {snapshots.length === 0 ? (
              <div className="rounded-xl bg-[#F2F5EF] border border-[#CFD7C7] p-5 flex items-start gap-3 print-avoid-break">
                <CheckCircle2 className="w-5 h-5 text-[#6E7D62] shrink-0 mt-0.5" />
                <div className="text-xs text-[#3D4C3A] leading-relaxed">
                  <div className="font-semibold mb-0.5">No breakdown frames triggered</div>
                  {session.mode === 'camera'
                    ? 'Every tracked rep stayed above 70 form score and under 12% L/R asymmetry.'
                    : 'Keyframe skeleton snapshots are automatically captured during AI Camera Coach sessions whenever a rep drops below 70 form score or exceeds 12% asymmetry.'}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {snapshots.map((snap) => (
                  <figure
                    key={snap.id}
                    className="rounded-xl border border-[#EAE4DC] bg-[#FBF9F6] overflow-hidden print-avoid-break"
                  >
                    <div className="relative aspect-[4/3] bg-[#EFE8DD] overflow-hidden border-b border-[#EDE7DE]">
                      <img
                        src={snap.dataUrl}
                        alt={`Form breakdown snapshot for rep ${snap.rep}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#FFFFFF]/92 border border-[#E2D9CD] text-[10px] font-mono font-semibold text-[#2B231D] tabular-nums">
                        Rep #{snap.rep} · {formatTimer(snap.timestampSec)}
                      </span>
                    </div>
                    <figcaption className="p-3.5 space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#FBF3EE] border border-[#E6C9BD] text-[#91462A]">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        {snap.triggerMetric}
                      </div>
                      <p className="text-xs text-[#2B231D] leading-snug">{snap.cue}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>

          {/* Print-only footer note */}
          <div className="hidden print:block pt-4 border-t border-[#EDE7DE] text-[10px] text-[#968677]">
            <Camera className="w-3 h-3 inline mr-1" />
            FormGuard / PhysTech &apos;27 · Educational fitness tracking report only — not medical advice.
          </div>
        </div>

        {/* Action Footer (hidden in print) */}
        <div className="no-print px-6 py-4 border-t border-[#EDE7DE] bg-[#FBF9F6] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-sm font-medium text-[#2B231D] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 stroke-[1.75]" />
            Print / Save Biomechanical Report
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-sm font-medium transition-colors cursor-pointer"
          >
            Done · View Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
