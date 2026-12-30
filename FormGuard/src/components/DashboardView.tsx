import React, { useMemo, useState } from 'react';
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
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { ACTIVITY_META, type ActivityRecord, type NavView } from '../types';
import { computeDashboardAnalytics, type InjuryRiskLevel } from '../utils/analytics';
import {
  formatDuration,
  formatRelativeDay,
  getRiskBadgeClasses,
  getScoreTextClass,
} from '../utils/format';
import { ActivityBadge } from './ActivityIcon';

interface DashboardViewProps {
  activities: ActivityRecord[];
  readinessScore: number;
  streakDays: number;
  onNavigate: (view: NavView) => void;
  onInspectActivity: (activity: ActivityRecord) => void;
}

type BreakdownMetric = 'minutes' | 'sessions' | 'load';

export const DashboardView: React.FC<DashboardViewProps> = ({
  activities,
  onNavigate,
  onInspectActivity,
}) => {
  const [breakdownMetric, setBreakdownMetric] = useState<BreakdownMetric>('minutes');

  const analytics = useMemo(() => computeDashboardAnalytics(activities), [activities]);

  const riskStyle = useMemo(() => {
    const map: Record<
      InjuryRiskLevel,
      { text: string; bg: string; border: string; icon: React.ReactNode; bar: string }
    > = {
      Low: {
        text: 'text-[#3D4C3A]',
        bg: 'bg-[#F2F5EF]',
        border: 'border-[#CFD7C7]',
        icon: <ShieldCheck className="w-4 h-4 text-[#6E7D62] stroke-[1.75]" />,
        bar: '#6E7D62',
      },
      Moderate: {
        text: 'text-[#9C6223]',
        bg: 'bg-[#FAF1E4]',
        border: 'border-[#E9D4B6]',
        icon: <AlertTriangle className="w-4 h-4 text-[#C88338] stroke-[1.75]" />,
        bar: '#C88338',
      },
      High: {
        text: 'text-[#91462A]',
        bg: 'bg-[#FBF3EE]',
        border: 'border-[#E6C9BD]',
        icon: <ShieldAlert className="w-4 h-4 text-[#B85A38] stroke-[1.75]" />,
        bar: '#B85A38',
      },
    };
    return map[analytics.injuryRiskLevel];
  }, [analytics.injuryRiskLevel]);

  const acwrBarPct = Math.max(8, Math.min(100, ((analytics.acwr - 0.5) / 1.3) * 100));
  const recentSessions = useMemo(() => activities.slice(0, 5), [activities]);

  const formatMetricValue = (val: number) => {
    if (breakdownMetric === 'minutes') return formatDuration(val);
    if (breakdownMetric === 'load') return `${val.toLocaleString()} AU`;
    return `${val} session${val === 1 ? '' : 's'}`;
  };

  if (activities.length === 0) {
    return (
      <div className="fg-card rounded-xl p-10 sm:p-14 text-center max-w-xl mx-auto my-8 space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[#F2F5EF] border border-[#CFD7C7] flex items-center justify-center mx-auto text-[#6E7D62]">
          <Activity className="w-6 h-6 stroke-[1.75]" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-editorial text-2xl font-medium text-[#2B231D]">No entries recorded yet</h2>
          <p className="text-sm text-[#6B5E53] leading-relaxed">
            Begin a Live Session or log a workout to generate your ACWR injury risk score,
            training load curves, and Smart Insights.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-sm font-medium cursor-pointer transition-colors"
          >
            Start Session
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('log')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-[#2B231D] text-sm font-medium cursor-pointer transition-colors"
          >
            Open Activity Log
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial Section Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#968677]">
            Fortnight Summary · 14 Days
          </p>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-medium tracking-tight text-[#2B231D] mt-1 leading-tight">
            {analytics.injuryRiskLevel === 'Low'
              ? 'Steady rhythm, well balanced load.'
              : analytics.injuryRiskLevel === 'Moderate'
                ? 'Mind your cadence and recovery window.'
                : 'Elevated workload — prioritize restoration.'}
          </h2>
        </div>
        <span className="text-xs text-[#6B5E53] tabular-nums">
          {analytics.totalSessions14} logged sessions · {analytics.optimalPct}% optimal form
        </span>
      </div>

      {/* Top 4 KPI Cards — Clean 2x2 Grid on Mobile */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. Weekly Active Minutes */}
        <div className="fg-card fg-card-hover rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10px] tracking-wider uppercase font-semibold text-[#968677] leading-tight">
              Weekly Minutes
            </span>
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8A7E72] stroke-[1.6] shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-editorial text-[28px] sm:text-[34px] font-medium tracking-tight text-[#2B231D] tabular-nums leading-none">
              {analytics.weeklyActiveMinutes}
            </span>
            <span className="text-[11px] sm:text-xs text-[#968677] tabular-nums">
              min
            </span>
          </div>
          <div
            className={`pt-2 border-t border-[#F0EAE0] inline-flex items-center gap-1 text-[11px] sm:text-xs ${
              analytics.weeklyMinutesDelta >= 0 ? 'text-[#4D5A43]' : 'text-[#9C6223]'
            }`}
          >
            {analytics.weeklyMinutesDelta >= 0 ? (
              <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[1.75] shrink-0" />
            ) : (
              <TrendingDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[1.75] shrink-0" />
            )}
            <span className="tabular-nums truncate">
              {analytics.weeklyMinutesDelta >= 0 ? '+' : ''}
              {analytics.weeklyMinutesDelta}m vs. prior 7d
            </span>
          </div>
        </div>

        {/* 2. Current Streak */}
        <div className="fg-card fg-card-hover rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10px] tracking-wider uppercase font-semibold text-[#968677] leading-tight">
              Current Streak
            </span>
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C88338] stroke-[1.6] shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-editorial text-[28px] sm:text-[34px] font-medium tracking-tight text-[#2B231D] tabular-nums leading-none">
              {analytics.currentStreak}
            </span>
            <span className="text-[11px] sm:text-xs text-[#968677]">
              day{analytics.currentStreak === 1 ? '' : 's'}
            </span>
          </div>
          <div className="pt-2 border-t border-[#F0EAE0] text-[11px] sm:text-xs text-[#6B5E53] tabular-nums truncate">
            {analytics.totalSessions14} sessions / 14d
          </div>
        </div>

        {/* 3. Avg Form Score */}
        <div className="fg-card fg-card-hover rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10px] tracking-wider uppercase font-semibold text-[#968677] leading-tight">
              Avg Form Score
            </span>
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#6E7D62] stroke-[1.6] shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-editorial text-[28px] sm:text-[34px] font-medium tracking-tight text-[#2B231D] tabular-nums leading-none">
              {analytics.avgFormScore}
            </span>
            <span className="text-[11px] sm:text-xs text-[#968677] tabular-nums">/ 100</span>
          </div>
          <div
            className={`pt-2 border-t border-[#F0EAE0] inline-flex items-center gap-1 text-[11px] sm:text-xs ${
              analytics.formScoreDelta >= 0 ? 'text-[#4D5A43]' : 'text-[#9C6223]'
            }`}
          >
            {analytics.formScoreDelta >= 0 ? (
              <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[1.75] shrink-0" />
            ) : (
              <TrendingDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[1.75] shrink-0" />
            )}
            <span className="tabular-nums truncate">
              {analytics.formScoreDelta >= 0 ? '+' : ''}
              {analytics.formScoreDelta} pts · 7d shift
            </span>
          </div>
        </div>

        {/* 4. Injury Risk Level (ACWR) */}
        <div className="fg-card fg-card-hover rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9.5px] sm:text-[10px] tracking-wider uppercase font-semibold text-[#968677] leading-tight">
              Injury Risk
            </span>
            {riskStyle.icon}
          </div>
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <span className="font-editorial text-[25px] sm:text-[32px] font-medium tracking-tight text-[#2B231D] leading-none">
              {analytics.injuryRiskLevel}
            </span>
            <span
              className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-mono font-medium border tabular-nums ${riskStyle.bg} ${riskStyle.border} ${riskStyle.text}`}
              title={`Acute load (${analytics.acuteLoad} AU) ÷ Chronic avg (${analytics.chronicLoad} AU)`}
            >
              {analytics.acwr.toFixed(2)}
            </span>
          </div>
          <div className="pt-2 border-t border-[#F0EAE0] space-y-1">
            <div className="h-1.5 rounded-full bg-[#F0EAE0] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${acwrBarPct}%`, backgroundColor: riskStyle.bar }}
              />
            </div>
            <p className="text-[10.5px] sm:text-[11px] text-[#968677] truncate tabular-nums">
              ACWR {analytics.acuteLoad}/{analytics.chronicLoad}
            </p>
          </div>
        </div>
      </section>

      {/* Main Analytics Row: Daily Load vs Recovery Score + Smart Insights */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Daily Training Load vs. Recovery Score Area Chart */}
        <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-8 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-[#F0EAE0]">
            <div>
              <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Workload Rhythm
              </p>
              <h3 className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5 sm:whitespace-nowrap">
                Training Load vs. Recovery
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[#6B5E53]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#B85A38]" />
                Load (AU)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6B5E53]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#6E7D62]" />
                Recovery (%)
              </span>
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics.dailySeries}
                margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="rustLoadGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B85A38" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#B85A38" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="oliveRecoveryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6E7D62" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#6E7D62" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EAE0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#968677', fontSize: 10 }}
                  axisLine={{ stroke: '#EDE7DE' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  yAxisId="load"
                  orientation="left"
                  width={34}
                  tick={{ fill: '#B85A38', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="recovery"
                  orientation="right"
                  width={36}
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tick={{ fill: '#6E7D62', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <div className="rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] px-3.5 py-2.5 shadow-[0_6px_18px_-4px_rgba(43,36,29,0.12)] text-xs">
                        <div className="font-editorial text-sm font-medium text-[#2B231D] mb-1.5">
                          {label}
                        </div>
                        <div className="space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[#91462A]">Training Load</span>
                            <span className="font-semibold text-[#2B231D]">
                              {row.trainingLoad} AU
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[#4D5A43]">Recovery Score</span>
                            <span className="font-semibold text-[#2B231D]">
                              {row.recoveryScore}%
                            </span>
                          </div>
                          {row.avgForm !== null && (
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[#968677]">Avg Form</span>
                              <span className={`font-semibold ${getScoreTextClass(row.avgForm)}`}>
                                {row.avgForm} / 100
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#F0EAE0] text-[#968677]">
                            <span>
                              {row.sessions === 0
                                ? 'Rest day'
                                : `${row.sessions} session${row.sessions === 1 ? '' : 's'}`}
                            </span>
                            <span>{row.minutes}m</span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  yAxisId="load"
                  type="monotone"
                  dataKey="trainingLoad"
                  stroke="#B85A38"
                  strokeWidth={2}
                  fill="url(#rustLoadGrad)"
                  dot={false}
                  activeDot={{ r: 4.5, fill: '#B85A38', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Area
                  yAxisId="recovery"
                  type="monotone"
                  dataKey="recoveryScore"
                  stroke="#6E7D62"
                  strokeWidth={2.2}
                  fill="url(#oliveRecoveryGrad)"
                  dot={{ r: 2.5, fill: '#FFFFFF', stroke: '#6E7D62', strokeWidth: 1.75 }}
                  activeDot={{ r: 5, fill: '#6E7D62', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Smart Insights Card — 3 Dynamic Editorial Notes */}
        <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-4 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4 pb-4 border-b border-[#F0EAE0]">
            <div>
              <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677] flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#C88338]" />
                Coaching Notes
              </p>
              <h3 className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5">
                Smart Insights
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-[#F5EFE6] text-[#6B5E53] border border-[#E2D9CD]">
              Live
            </span>
          </div>

          <div className="space-y-3 flex-1">
            {analytics.smartInsights.map((item) => {
              const isAlert = item.severity === 'alert';
              const isWarn = item.severity === 'warning';
              const style = isAlert
                ? {
                    card: 'bg-[#FBF3EE] border-[#E6C9BD]',
                    icon: <ShieldAlert className="w-4 h-4 text-[#B85A38] stroke-[1.75] shrink-0 mt-0.5" />,
                    badge: 'bg-[#FFFFFF] text-[#91462A] border-[#E6C9BD]',
                    cta: 'text-[#91462A] hover:text-[#B85A38]',
                  }
                : isWarn
                  ? {
                      card: 'bg-[#FAF1E4] border-[#E9D4B6]',
                      icon: <AlertTriangle className="w-4 h-4 text-[#C88338] stroke-[1.75] shrink-0 mt-0.5" />,
                      badge: 'bg-[#FFFFFF] text-[#9C6223] border-[#E9D4B6]',
                      cta: 'text-[#9C6223] hover:text-[#7D4D1A]',
                    }
                  : {
                      card: 'bg-[#F2F5EF] border-[#CFD7C7]',
                      icon: <CheckCircle2 className="w-4 h-4 text-[#6E7D62] stroke-[1.75] shrink-0 mt-0.5" />,
                      badge: 'bg-[#FFFFFF] text-[#3D4C3A] border-[#CFD7C7]',
                      cta: 'text-[#2F3E32] hover:text-[#4D5A43]',
                    };

              return (
                <div key={item.id} className={`rounded-xl border p-3.5 flex flex-col gap-2 ${style.card}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {style.icon}
                      <h4 className="text-[12.5px] font-semibold text-[#2B231D] leading-snug">
                        {item.title}
                      </h4>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border shrink-0 tabular-nums ${style.badge}`}
                    >
                      {item.metricBadge}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C5248] leading-relaxed pl-6">{item.recommendation}</p>
                  {item.actionLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        if (item.targetActivity) {
                          onInspectActivity(item.targetActivity);
                        } else if (item.targetView) {
                          onNavigate(item.targetView);
                        }
                      }}
                      className={`self-start pl-6 inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${style.cta}`}
                    >
                      {item.actionLabel}
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Row: Activity Breakdown Horizontal Bar Chart + Latest Sessions */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Horizontal Bar Chart */}
        <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-7 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-[#F0EAE0]">
            <div>
              <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Discipline Mix
              </p>
              <h3 className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5">
                Activity Type Breakdown
              </h3>
            </div>

            <div className="inline-flex items-center gap-1 bg-[#F5EFE6] border border-[#E2D9CD] p-1 rounded-xl self-start">
              {(
                [
                  { id: 'minutes', label: 'Minutes' },
                  { id: 'sessions', label: 'Sessions' },
                  { id: 'load', label: 'Load' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBreakdownMetric(opt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    breakdownMetric === opt.id
                      ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                      : 'text-[#6B5E53] hover:text-[#2B231D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[235px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.activityBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EAE0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#968677', fontSize: 11 }}
                  axisLine={{ stroke: '#EDE7DE' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={84}
                  tick={{ fill: '#2B231D', fontSize: 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(235, 227, 214, 0.35)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] px-3.5 py-2.5 shadow-[0_6px_18px_-4px_rgba(43,36,29,0.12)] text-xs">
                        <div className="font-editorial text-sm font-medium text-[#2B231D] mb-1 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                          {d.label}
                        </div>
                        <div className="space-y-0.5 tabular-nums text-[#6B5E53]">
                          <div>
                            {formatDuration(d.minutes)} total ({d.sharePct}%)
                          </div>
                          <div>
                            {d.sessions} sessions · {d.load.toLocaleString()} AU load
                          </div>
                          <div className={`font-semibold pt-0.5 ${getScoreTextClass(d.avgForm)}`}>
                            Avg form: {d.avgForm} / 100
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey={breakdownMetric}
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                  background={{ fill: '#F5EFE6', radius: 6 }}
                >
                  {analytics.activityBreakdown.map((entry) => (
                    <Cell key={entry.type} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-[#F0EAE0]">
            {analytics.activityBreakdown.map((row) => (
              <div
                key={row.type}
                className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] px-3 py-2 text-xs min-w-0"
              >
                <div className="flex items-center justify-between gap-2 mb-0.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[#2B231D] font-medium min-w-0 flex-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: ACTIVITY_META[row.type].color }}
                    />
                    <span className="truncate">{ACTIVITY_META[row.type].shortLabel}</span>
                  </span>
                  <span className={`font-semibold tabular-nums shrink-0 ${getScoreTextClass(row.avgForm)}`}>
                    {row.avgForm}
                  </span>
                </div>
                <div className="text-[11px] text-[#968677] tabular-nums truncate">
                  {formatMetricValue(row[breakdownMetric])}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Latest Sessions Ledger */}
        <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-5 flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-[#F0EAE0]">
            <div>
              <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Recent Entries
              </p>
              <h3 className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5">
                Latest Sessions
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="text-xs font-medium text-[#2F3E32] hover:text-[#B85A38] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              View ledger
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#F0EAE0] flex-1">
            {recentSessions.map((act) => {
              const risk = getRiskBadgeClasses(act.riskStatus);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onInspectActivity(act)}
                  className="w-full text-left py-3 first:pt-0 last:pb-0 hover:bg-[#FBF9F6] -mx-2 px-2 rounded-lg transition-colors cursor-pointer flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <ActivityBadge type={act.type} />
                      <span className="text-[11px] text-[#968677]">{formatRelativeDay(act.date)}</span>
                    </div>
                    <div className="text-[13.5px] font-medium text-[#2B231D] truncate">
                      {act.title}
                    </div>
                    <div className="text-[11px] text-[#968677] mt-0.5 tabular-nums flex items-center gap-2">
                      <span>{act.durationMin}m</span>
                      <span>·</span>
                      <span>{act.durationMin * act.fatigueLevel} AU</span>
                      <span>·</span>
                      <span className={`inline-flex items-center gap-1 font-medium ${risk.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                        {risk.label}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-editorial text-2xl font-medium tabular-nums leading-none ${getScoreTextClass(
                        act.formScore
                      )}`}
                    >
                      {act.formScore}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-[#968677] mt-0.5">
                      Form
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
