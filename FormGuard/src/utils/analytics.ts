import {
  ACTIVITY_META,
  ALL_ACTIVITY_TYPES,
  ALL_JOINTS,
  JOINT_LABELS,
  type ActivityRecord,
  type ActivityType,
  type JointKey,
} from '../types';
import { formatShortDate } from './format';

export type InjuryRiskLevel = 'Low' | 'Moderate' | 'High';

export interface SmartInsight {
  id: string;
  severity: 'alert' | 'warning' | 'optimal';
  title: string;
  metricBadge: string;
  recommendation: string;
  actionLabel?: string;
  targetActivity?: ActivityRecord;
  targetView?: 'live' | 'log';
}

export interface DailyLoadRecoveryPoint {
  dateKey: string;
  label: string;
  trainingLoad: number;
  recoveryScore: number;
  avgForm: number | null;
  minutes: number;
  sessions: number;
}

export interface ActivityBreakdownRow {
  type: ActivityType;
  label: string;
  minutes: number;
  sessions: number;
  load: number;
  avgForm: number;
  sharePct: number;
  color: string;
}

export interface DashboardAnalytics {
  weeklyActiveMinutes: number;
  prevWeeklyMinutes: number;
  weeklyMinutesDelta: number;
  weeklyLoad: number;
  prevWeeklyLoad: number;
  loadChangePct: number;
  currentStreak: number;
  avgFormScore: number;
  prevAvgFormScore: number;
  formScoreDelta: number;
  acwr: number;
  acuteLoad: number;
  chronicLoad: number;
  injuryRiskLevel: InjuryRiskLevel;
  injuryRiskReason: string;
  dailySeries: DailyLoadRecoveryPoint[];
  activityBreakdown: ActivityBreakdownRow[];
  weakestJoint: { key: JointKey; label: string; score: number } | null;
  smartInsights: SmartInsight[];
  optimalPct: number;
  totalSessions14: number;
  totalAlerts14: number;
  criticalAlerts14: number;
  readinessScore: number;
}

/** Standard session-RPE training load heuristic (arbitrary units, AU) */
export function computeSessionLoad(activity: ActivityRecord): number {
  return Math.round(activity.durationMin * activity.fatigueLevel);
}

function toLocalDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function computeDashboardAnalytics(
  activities: ActivityRecord[],
  now: Date = new Date()
): DashboardAnalytics {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayMs = startOfToday.getTime();
  const dayMs = 86_400_000;

  // 7-day rolling windows: Recent (days 0..6 ago) vs Previous (days 7..13 ago)
  const recentCutoff = todayMs - 6 * dayMs;
  const prevCutoff = todayMs - 13 * dayMs;

  const recent7 = activities.filter((a) => new Date(a.date).getTime() >= recentCutoff);
  const prev7 = activities.filter((a) => {
    const t = new Date(a.date).getTime();
    return t >= prevCutoff && t < recentCutoff;
  });

  const sum = (arr: ActivityRecord[], fn: (a: ActivityRecord) => number) =>
    arr.reduce((acc, item) => acc + fn(item), 0);
  const avg = (arr: ActivityRecord[], fn: (a: ActivityRecord) => number) =>
    arr.length ? arr.reduce((acc, item) => acc + fn(item), 0) / arr.length : 0;

  const weeklyActiveMinutes = sum(recent7, (a) => a.durationMin);
  const prevWeeklyMinutes = sum(prev7, (a) => a.durationMin);
  const weeklyMinutesDelta = weeklyActiveMinutes - prevWeeklyMinutes;

  const weeklyLoad = sum(recent7, computeSessionLoad);
  const prevWeeklyLoad = sum(prev7, computeSessionLoad);
  const loadChangePct =
    prevWeeklyLoad > 0 ? Math.round(((weeklyLoad - prevWeeklyLoad) / prevWeeklyLoad) * 100) : 0;

  // Chronic load = 2-week rolling weekly average
  const acuteLoad = weeklyLoad;
  const chronicLoad = Math.round((weeklyLoad + prevWeeklyLoad) / 2);
  const acwr = chronicLoad > 0 ? Number((acuteLoad / chronicLoad).toFixed(2)) : 1.0;

  // Average Form Score (14-day overall + 7d delta)
  const avgFormScore = activities.length ? Math.round(avg(activities, (a) => a.formScore)) : 0;
  const recentAvgForm = recent7.length ? avg(recent7, (a) => a.formScore) : avgFormScore;
  const prevAvgFormScore = prev7.length ? Math.round(avg(prev7, (a) => a.formScore)) : Math.round(recentAvgForm);
  const formScoreDelta = prev7.length ? Number((recentAvgForm - avg(prev7, (a) => a.formScore)).toFixed(1)) : 0;

  const recentCriticalCount = sum(
    recent7,
    (a) => a.alerts.filter((al) => al.severity === 'alert').length
  );

  // ACWR Injury Risk heuristic (with acute form-alert adjustment)
  let injuryRiskLevel: InjuryRiskLevel = 'Low';
  let injuryRiskReason = 'Acute load is well aligned with your 14-day baseline.';
  if (acwr > 1.35 || (acwr >= 1.2 && recentCriticalCount >= 2)) {
    injuryRiskLevel = 'High';
    injuryRiskReason =
      acwr > 1.35
        ? `ACWR ${acwr.toFixed(2)} exceeds the 1.35 spike zone.`
        : `Elevated ACWR (${acwr.toFixed(2)}) combined with ${recentCriticalCount} critical alerts.`;
  } else if (acwr > 1.15 || recentCriticalCount >= 1) {
    injuryRiskLevel = 'Moderate';
    injuryRiskReason =
      acwr > 1.15
        ? `Load is ramping moderately (ACWR ${acwr.toFixed(2)}). Monitor fatigue.`
        : `Balanced load, but ${recentCriticalCount} critical form alert logged this week.`;
  }

  // Consecutive-day streak ending today (or yesterday if not logged yet today)
  const dateSet = new Set(activities.map((a) => toLocalDateKey(new Date(a.date))));
  let currentStreak = 0;
  const cursor = new Date(startOfToday);
  if (!dateSet.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(toLocalDateKey(cursor))) {
    currentStreak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Daily Training Load vs. Recovery Score series (14 days)
  const dailySeries: DailyLoadRecoveryPoint[] = [];
  let rollingRecovery = 88;
  for (let i = 13; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(startOfToday.getDate() - i);
    const dateKey = toLocalDateKey(d);
    const dayActs = activities.filter((a) => toLocalDateKey(new Date(a.date)) === dateKey);
    const dayLoad = sum(dayActs, computeSessionLoad);
    const dayMinutes = sum(dayActs, (a) => a.durationMin);
    const dayAvgForm = dayActs.length ? Math.round(avg(dayActs, (a) => a.formScore)) : null;
    const dayAlerts = sum(dayActs, (a) => a.alerts.filter((al) => al.severity === 'alert').length);

    if (dayActs.length === 0) {
      // Rest day recovery bounce
      rollingRecovery = Math.min(97, rollingRecovery + 8);
    } else {
      // Load fatigue drag balanced by quality/yoga recovery boost
      const hasOnlyYoga = dayActs.every((a) => a.type === 'yoga');
      const loadPenalty = hasOnlyYoga ? -4 : Math.min(26, dayLoad * 0.048);
      const formFactor = ((dayAvgForm ?? 82) - 80) * 0.45;
      const alertPenalty = dayAlerts * 5;
      const targetRecovery = Math.max(
        42,
        Math.min(96, 86 - loadPenalty + formFactor - alertPenalty)
      );
      rollingRecovery = Math.round(rollingRecovery * 0.3 + targetRecovery * 0.7);
    }

    dailySeries.push({
      dateKey,
      label: i === 0 ? 'Today' : formatShortDate(d.toISOString()),
      trainingLoad: dayLoad,
      recoveryScore: Math.round(rollingRecovery),
      avgForm: dayAvgForm,
      minutes: dayMinutes,
      sessions: dayActs.length,
    });
  }

  // Horizontal activity type breakdown (always include the 4 core types, plus any logged new ones)
  const totalMinutes14 = sum(activities, (a) => a.durationMin);
  const coreTypes: ActivityType[] = ['running', 'squats', 'yoga', 'cycling'];
  const activityBreakdown: ActivityBreakdownRow[] = ALL_ACTIVITY_TYPES.map((type) => {
    const list = activities.filter((a) => a.type === type);
    const minutes = sum(list, (a) => a.durationMin);
    return {
      type,
      label: ACTIVITY_META[type].label,
      minutes,
      sessions: list.length,
      load: sum(list, computeSessionLoad),
      avgForm: list.length ? Math.round(avg(list, (a) => a.formScore)) : 0,
      sharePct: totalMinutes14 > 0 ? Math.round((minutes / totalMinutes14) * 100) : 0,
      color: ACTIVITY_META[type].color,
    };
  })
    .filter((row) => row.sessions > 0 || coreTypes.includes(row.type))
    .sort((a, b) => b.minutes - a.minutes);

  // Weakest joint across the 14-day window
  const jointAverages = ALL_JOINTS.map((key) => ({
    key,
    label: JOINT_LABELS[key],
    score: activities.length ? Math.round(avg(activities, (a) => a.jointMetrics[key])) : 0,
  }));
  const weakestJoint = jointAverages.length
    ? [...jointAverages].sort((a, b) => a.score - b.score)[0]
    : null;

  // Dynamic Smart Insights generator — always surfaces the top 3 actionable recommendations
  const candidates: Array<{ priority: number; insight: SmartInsight }> = [];

  // 1. Weekly load spike / drop rule
  if (prevWeeklyLoad > 0 && loadChangePct > 20) {
    candidates.push({
      priority: 100,
      insight: {
        id: 'load-spike-high',
        severity: loadChangePct > 35 ? 'alert' : 'warning',
        title: `Training load spiked +${loadChangePct}% this week`,
        metricBadge: `ACWR ${acwr.toFixed(2)}`,
        recommendation:
          'Swap your next high-intensity session for a 30-min low-impact mobility or easy Zone 2 recovery day to keep tendon strain in check.',
        actionLabel: 'Start Recovery Flow',
        targetView: 'live',
      },
    });
  } else if (prevWeeklyLoad > 0 && loadChangePct < -20) {
    candidates.push({
      priority: 62,
      insight: {
        id: 'load-deload',
        severity: 'optimal',
        title: `Weekly training load tapered ${loadChangePct}%`,
        metricBadge: `${weeklyLoad} AU`,
        recommendation:
          'Recovery capacity is elevated after a lighter week. You are cleared to gradually reintroduce progressive intensity (+10% max).',
        actionLabel: 'Start Live Session',
        targetView: 'live',
      },
    });
  } else {
    candidates.push({
      priority: 55,
      insight: {
        id: 'load-steady',
        severity: 'optimal',
        title: `Training load is steady (${loadChangePct >= 0 ? '+' : ''}${loadChangePct}% WoW)`,
        metricBadge: `ACWR ${acwr.toFixed(2)}`,
        recommendation:
          'Your acute workload stays inside the safe sweet spot relative to baseline—ideal conditions for steady aerobic and strength gains.',
        actionLabel: 'Inspect Activity Log',
        targetView: 'log',
      },
    });
  }

  // 2. Weakest joint / recurring alert cue
  const alertCountsByJoint = new Map<JointKey, number>();
  let latestAlertSession: ActivityRecord | undefined;
  for (const act of activities) {
    if (act.alerts.some((al) => al.severity === 'alert') && !latestAlertSession) {
      latestAlertSession = act;
    }
    for (const al of act.alerts) {
      alertCountsByJoint.set(al.joint, (alertCountsByJoint.get(al.joint) ?? 0) + 1);
    }
  }
  const topAlertJointEntry = [...alertCountsByJoint.entries()].sort((a, b) => b[1] - a[1])[0];

  if (topAlertJointEntry && topAlertJointEntry[1] >= 2) {
    const [jointKey, count] = topAlertJointEntry;
    const jointLabel = JOINT_LABELS[jointKey];
    const jointScore = jointAverages.find((j) => j.key === jointKey)?.score ?? 80;
    const drillMap: Record<JointKey, string> = {
      knees: 'Add banded lateral walks and tempo split squats to curb inward knee valgus before your next heavy leg day.',
      spine: 'Prioritize dead-bugs, bird-dogs, and 360° bracing drills during warm-ups to hold neutral lumbar alignment.',
      hips: 'Include single-leg glute bridges and side planks to stabilize pelvic drop on longer efforts.',
      shoulders: 'Schedule thoracic openers and scapular wall slides to release upper-trap tension mid-session.',
      ankles: 'Spend 5 minutes on knee-to-wall dorsiflexion mobilizations before squats and threshold runs.',
    };
    candidates.push({
      priority: 92,
      insight: {
        id: `joint-pattern-${jointKey}`,
        severity: jointScore < 80 ? 'alert' : 'warning',
        title: `${jointLabel} triggered ${count} form cues`,
        metricBadge: `${jointLabel}: ${jointScore}`,
        recommendation: drillMap[jointKey],
        actionLabel: latestAlertSession ? 'Review Flagged Log' : undefined,
        targetActivity: latestAlertSession,
      },
    });
  } else if (weakestJoint && weakestJoint.score < 88) {
    candidates.push({
      priority: 72,
      insight: {
        id: 'weakest-joint',
        severity: 'warning',
        title: `Focus opportunity: ${weakestJoint.label} stability`,
        metricBadge: `${weakestJoint.score} / 100`,
        recommendation: `Your ${weakestJoint.label.toLowerCase()} scored lowest among all tracked zones. Adding 8–10 minutes of targeted mobility will lift your overall form score.`,
        actionLabel: 'Open Activity Log',
        targetView: 'log',
      },
    });
  }

  // 3. Recovery / mobility mix insight
  const yogaRow = activityBreakdown.find((r) => r.type === 'yoga');
  const yogaShare = yogaRow?.sharePct ?? 0;
  if (yogaShare < 15 && weeklyActiveMinutes > 120) {
    candidates.push({
      priority: 80,
      insight: {
        id: 'mobility-balance',
        severity: 'warning',
        title: `Low mobility share (${yogaShare}% of volume)`,
        metricBadge: `${yogaRow?.minutes ?? 0}m Yoga`,
        recommendation:
          'Active recovery makes up under 15% of your training time. Slot in one 25-minute yoga decompression flow this week to accelerate recovery score.',
        actionLabel: 'Start Yoga Flow',
        targetView: 'live',
      },
    });
  } else if (recentAvgForm > prevAvgFormScore + 1.5) {
    candidates.push({
      priority: 76,
      insight: {
        id: 'form-momentum',
        severity: 'optimal',
        title: `Form quality improved +${formScoreDelta} pts`,
        metricBadge: `${Math.round(recentAvgForm)} avg`,
        recommendation:
          'Your last 7 days show stronger biomechanical efficiency and fewer late-session breakdowns. Keep pacing hard efforts with a 5-min form warm-up.',
        actionLabel: 'Inspect Recent Logs',
        targetView: 'log',
      },
    });
  }

  // 4. Fallback high-value insight if we need a 3rd card
  const latestRecovery = dailySeries[dailySeries.length - 1]?.recoveryScore ?? 85;
  candidates.push({
    priority: 50,
    insight: {
      id: 'recovery-window',
      severity: latestRecovery >= 80 ? 'optimal' : latestRecovery >= 65 ? 'warning' : 'alert',
      title:
        latestRecovery >= 80
          ? `Recovery score primed at ${latestRecovery}%`
          : `Recovery score dipped to ${latestRecovery}%`,
      metricBadge: `${currentStreak}d Streak`,
      recommendation:
        latestRecovery >= 80
          ? 'Fresh tissue readiness makes today a great window for cadence running drills or paused strength sets with live tracking.'
          : 'Prioritize sleep, hydration, and light zone-1 movement today before stacking another high-fatigue session.',
      actionLabel: 'Open Live Session',
      targetView: 'live',
    },
  });

  const smartInsights = candidates
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3)
    .map((c) => c.insight);

  const optimalSessions = activities.filter((a) => a.riskStatus === 'optimal').length;
  const totalAlerts14 = sum(activities, (a) => a.alerts.length);
  const criticalAlerts14 = sum(
    activities,
    (a) => a.alerts.filter((al) => al.severity === 'alert').length
  );

  const avgFatigue7 = recent7.length ? avg(recent7, (a) => a.fatigueLevel) : 4;
  const readinessScore = Math.max(
    45,
    Math.min(99, Math.round(recentAvgForm * 0.88 + (10 - avgFatigue7) * 2.2))
  );

  return {
    weeklyActiveMinutes,
    prevWeeklyMinutes,
    weeklyMinutesDelta,
    weeklyLoad,
    prevWeeklyLoad,
    loadChangePct,
    currentStreak,
    avgFormScore,
    prevAvgFormScore,
    formScoreDelta,
    acwr,
    acuteLoad,
    chronicLoad,
    injuryRiskLevel,
    injuryRiskReason,
    dailySeries,
    activityBreakdown,
    weakestJoint,
    smartInsights,
    optimalPct: activities.length ? Math.round((optimalSessions / activities.length) * 100) : 0,
    totalSessions14: activities.length,
    totalAlerts14,
    criticalAlerts14,
    readinessScore,
  };
}
