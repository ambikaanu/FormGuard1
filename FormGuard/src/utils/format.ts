import type { ActivityRecord, RiskStatus } from '../types';

export function deriveRiskStatus(formScore: number, alertCount = 0, criticalCount = 0): RiskStatus {
  if (formScore < 72 || criticalCount >= 1) return 'alert';
  if (formScore < 84 || alertCount >= 2) return 'caution';
  return 'optimal';
}

export function getScoreColor(score: number): string {
  if (score >= 85) return '#6E7D62'; // Sage / Olive
  if (score >= 72) return '#C88338'; // Warm Ochre / Amber
  return '#B85A38'; // Muted Terracotta / Rust
}

export function getScoreTextClass(score: number): string {
  if (score >= 85) return 'text-[#4D5A43]';
  if (score >= 72) return 'text-[#A06423]';
  return 'text-[#B85A38]';
}

export function getScoreBarClass(score: number): string {
  if (score >= 85) return 'bg-[#6E7D62]';
  if (score >= 72) return 'bg-[#C88338]';
  return 'bg-[#B85A38]';
}

export function getRiskBadgeClasses(risk: RiskStatus): {
  label: string;
  text: string;
  bg: string;
  border: string;
  dot: string;
} {
  switch (risk) {
    case 'optimal':
      return {
        label: 'Optimal',
        text: 'text-[#4D5A43]',
        bg: 'bg-[#EFF2EC]',
        border: 'border-[#CFD7C7]',
        dot: 'bg-[#6E7D62]',
      };
    case 'caution':
      return {
        label: 'Caution',
        text: 'text-[#9C6223]',
        bg: 'bg-[#FAF1E4]',
        border: 'border-[#E9D4B6]',
        dot: 'bg-[#C88338]',
      };
    case 'alert':
      return {
        label: 'Alert',
        text: 'text-[#9A4729]',
        bg: 'bg-[#F8ECE7]',
        border: 'border-[#E6C9BD]',
        dot: 'bg-[#B85A38]',
      };
  }
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeDay(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfTarget) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7 && diffDays > 1) return `${diffDays}d ago`;
  return formatShortDate(iso);
}

export function exportActivitiesToCsv(activities: ActivityRecord[]): void {
  const headers = [
    'ID',
    'Date',
    'Title',
    'Type',
    'Duration (min)',
    'Calories',
    'Avg HR',
    'Max HR',
    'Form Score',
    'Symmetry %',
    'Fatigue (1-10)',
    'Risk Status',
    'Alerts Count',
    'Knees',
    'Spine',
    'Hips',
    'Shoulders',
    'Ankles',
    'Notes',
  ];

  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = activities.map((a) => [
    a.id,
    new Date(a.date).toISOString(),
    a.title,
    a.type,
    a.durationMin,
    a.calories,
    a.avgHeartRate,
    a.maxHeartRate,
    a.formScore,
    a.symmetryScore,
    a.fatigueLevel,
    a.riskStatus,
    a.alerts.length,
    a.jointMetrics.knees,
    a.jointMetrics.spine,
    a.jointMetrics.hips,
    a.jointMetrics.shoulders,
    a.jointMetrics.ankles,
    a.notes,
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `formguard-activity-log-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
