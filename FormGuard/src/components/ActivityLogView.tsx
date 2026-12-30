import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  Download,
  Plus,
  Search,
  Trash2,
  X,
  Clock,
  Flame,
  HeartPulse,
  ArrowUpDown,
} from 'lucide-react';
import {
  ACTIVITY_META,
  ALL_ACTIVITY_TYPES,
  type ActivityRecord,
  type ActivityType,
  type RiskStatus,
} from '../types';
import {
  deriveRiskStatus,
  exportActivitiesToCsv,
  formatDuration,
  formatRelativeDay,
  formatShortDate,
  getRiskBadgeClasses,
  getScoreBarClass,
  getScoreTextClass,
} from '../utils/format';
import { ActivityBadge, ActivityIcon } from './ActivityIcon';

interface ActivityLogViewProps {
  activities: ActivityRecord[];
  onInspectActivity: (activity: ActivityRecord) => void;
  onAddActivity: (activity: ActivityRecord) => void;
  onDeleteActivity: (id: string) => void;
}

type SortKey = 'newest' | 'oldest' | 'form-desc' | 'form-asc' | 'duration-desc' | 'calories-desc';

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({
  activities,
  onInspectActivity,
  onAddActivity,
  onDeleteActivity,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');
  const [riskFilter, setRiskFilter] = useState<RiskStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [showAddModal, setShowAddModal] = useState(false);

  const visibleFilterTypes = useMemo(() => {
    const core: ActivityType[] = ['running', 'squats', 'yoga', 'cycling'];
    const used = new Set(activities.map((a) => a.type));
    return ALL_ACTIVITY_TYPES.filter((t) => core.includes(t) || used.has(t));
  }, [activities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activities.filter((a) => {
      if (typeFilter !== 'all' && a.type !== typeFilter) return false;
      if (riskFilter !== 'all' && a.riskStatus !== riskFilter) return false;
      if (q) {
        const hay = [
          a.title,
          a.type,
          a.notes,
          ...a.alerts.map((al) => `${al.joint} ${al.message} ${al.cue}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'oldest':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'form-desc':
          return b.formScore - a.formScore;
        case 'form-asc':
          return a.formScore - b.formScore;
        case 'duration-desc':
          return b.durationMin - a.durationMin;
        case 'calories-desc':
          return b.calories - a.calories;
        case 'newest':
        default:
          return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
    });
  }, [activities, search, typeFilter, riskFilter, sortKey]);

  const summary = useMemo(() => {
    const count = filtered.length;
    const avgForm = count ? Math.round(filtered.reduce((s, a) => s + a.formScore, 0) / count) : 0;
    const totalMin = filtered.reduce((s, a) => s + a.durationMin, 0);
    const alertCount = filtered.reduce((s, a) => s + a.alerts.length, 0);
    return { count, avgForm, totalMin, alertCount };
  }, [filtered]);

  const hasFilters = search.trim() !== '' || typeFilter !== 'all' || riskFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Compact Filtered Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="fg-card rounded-xl p-4">
          <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
            Matching Sessions
          </div>
          <div className="font-editorial text-3xl font-medium text-[#2B231D] tabular-nums mt-1 leading-none">
            {summary.count}
          </div>
        </div>
        <div className="fg-card rounded-xl p-4">
          <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
            Avg Form Score
          </div>
          <div
            className={`font-editorial text-3xl font-medium tabular-nums mt-1 leading-none ${
              summary.count ? getScoreTextClass(summary.avgForm) : 'text-[#968677]'
            }`}
          >
            {summary.count ? summary.avgForm : '—'}
          </div>
        </div>
        <div className="fg-card rounded-xl p-4">
          <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
            Total Duration
          </div>
          <div className="font-editorial text-3xl font-medium text-[#2B231D] tabular-nums mt-1 leading-none">
            {formatDuration(summary.totalMin)}
          </div>
        </div>
        <div className="fg-card rounded-xl p-4">
          <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
            Logged Alerts
          </div>
          <div
            className={`font-editorial text-3xl font-medium tabular-nums mt-1 leading-none ${
              summary.alertCount > 0 ? 'text-[#B85A38]' : 'text-[#4D5A43]'
            }`}
          >
            {summary.alertCount}
          </div>
        </div>
      </section>

      {/* Filter & Actions Toolbar */}
      <section className="fg-card rounded-xl p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#968677] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions, notes, joints, or alerts..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#968677] hover:text-[#2B231D] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#968677] absolute left-3 pointer-events-none" />
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                aria-label="Sort activities"
                className="pl-8 pr-3 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs sm:text-sm text-[#2B231D] focus:outline-none focus:border-[#B85A38] cursor-pointer"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="form-desc">Highest Form</option>
                <option value="form-asc">Lowest Form</option>
                <option value="duration-desc">Longest Duration</option>
                <option value="calories-desc">Most Calories</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => exportActivitiesToCsv(filtered)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-xs sm:text-sm font-medium text-[#2B231D] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[1.75]" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2]" />
              Log Session
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F0EAE0]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-[#2F3E32] text-[#FBF9F6] border-[#2F3E32]'
                  : 'bg-[#F5EFE6] text-[#6B5E53] border-[#E2D9CD] hover:text-[#2B231D]'
              }`}
            >
              All Types
            </button>
            {visibleFilterTypes.map((type) => {
              const meta = ACTIVITY_META[type];
              const active = typeFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? `${meta.bgClass} ${meta.borderClass} ${meta.accentClass}`
                      : 'bg-[#FBF9F6] text-[#6B5E53] border-[#EDE7DE] hover:border-[#D8CFC3]'
                  }`}
                >
                  <ActivityIcon type={type} className="w-3 h-3 stroke-[1.75]" />
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Risk', activeClass: 'bg-[#2F3E32] text-[#FBF9F6] border-[#2F3E32]' },
                { id: 'optimal', label: 'Optimal', activeClass: 'bg-[#F2F5EF] text-[#3D4C3A] border-[#CFD7C7]' },
                { id: 'caution', label: 'Caution', activeClass: 'bg-[#FAF1E4] text-[#9C6223] border-[#E9D4B6]' },
                { id: 'alert', label: 'Alert', activeClass: 'bg-[#FBF3EE] text-[#91462A] border-[#E6C9BD]' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRiskFilter(r.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  riskFilter === r.id
                    ? r.activeClass
                    : 'bg-[#FBF9F6] text-[#6B5E53] border-[#EDE7DE] hover:border-[#D8CFC3]'
                }`}
              >
                {r.label}
              </button>
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setRiskFilter('all');
                }}
                className="px-2 py-1 text-xs font-medium text-[#2F3E32] hover:text-[#B85A38] underline underline-offset-2 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="fg-card rounded-xl p-10 sm:p-12 text-center space-y-3">
          <Search className="w-8 h-8 text-[#B5A89B] stroke-[1.5] mx-auto" />
          <div>
            <h3 className="font-editorial text-xl font-medium text-[#2B231D]">
              {activities.length === 0 ? 'Your Activity Log is empty' : 'No matching sessions'}
            </h3>
            <p className="text-sm text-[#6B5E53] mt-1">
              {activities.length === 0
                ? 'Log a workout manually, finish a Live Session, or click Reset Demo Data in the header.'
                : 'Try adjusting your search or filter chips to find earlier sessions.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setRiskFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-xs font-medium text-[#FBF9F6] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Session
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Editorial Ledger Table (tuned to fit cleanly at 1280px without horizontal scroll) */}
          <div className="hidden md:block fg-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EDE7DE] text-[10px] font-semibold uppercase tracking-wider text-[#968677] bg-[#FAF7F2]">
                    <th className="py-3 px-4">Session</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Duration</th>
                    <th className="py-3 px-3">Energy / HR</th>
                    <th className="py-3 px-3">Form</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {filtered.map((act) => {
                    const risk = getRiskBadgeClasses(act.riskStatus);
                    return (
                      <tr
                        key={act.id}
                        onClick={() => onInspectActivity(act)}
                        className="group hover:bg-[#FBF9F6] transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ActivityBadge type={act.type} />
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-medium text-[#2B231D] group-hover:text-[#B85A38] transition-colors truncate max-w-[205px]">
                                {act.title}
                              </div>
                              <div className="text-[11px] text-[#968677] truncate max-w-[205px]">
                                {act.distanceKm
                                  ? `${act.distanceKm} km · `
                                  : act.reps !== undefined
                                    ? `${act.reps} reps · `
                                    : act.posesCompleted
                                      ? `${act.posesCompleted} poses · `
                                      : ''}
                                Sym {act.symmetryScore}%
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="text-xs font-medium text-[#2B231D]">
                            {formatRelativeDay(act.date)}
                          </div>
                          <div className="text-[11px] text-[#968677]">{formatShortDate(act.date)}</div>
                        </td>
                        <td className="py-3 px-3 text-xs font-medium text-[#2B231D] tabular-nums whitespace-nowrap">
                          {formatDuration(act.durationMin)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <div className="text-xs text-[#2B231D]">{act.calories} kcal</div>
                          <div className="text-[11px] text-[#968677]">{act.avgHeartRate} avg bpm</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold tabular-nums w-6 ${getScoreTextClass(
                                act.formScore
                              )}`}
                            >
                              {act.formScore}
                            </span>
                            <div className="w-14 h-1.5 rounded-full bg-[#F0EAE0] overflow-hidden hidden lg:block">
                              <div
                                className={`h-full rounded-full ${getScoreBarClass(act.formScore)}`}
                                style={{ width: `${act.formScore}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${risk.bg} ${risk.border} ${risk.text}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                            {risk.label}
                            {act.alerts.length > 0 && (
                              <span className="ml-0.5 text-[10px] opacity-80">
                                ({act.alerts.length})
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div
                            className="inline-flex items-center gap-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => onDeleteActivity(act.id)}
                              className="p-1.5 rounded-lg text-[#968677] hover:text-[#91462A] hover:bg-[#FBF3EE] transition-colors cursor-pointer"
                              title="Delete session"
                              aria-label={`Delete ${act.title}`}
                            >
                              <Trash2 className="w-4 h-4 stroke-[1.75]" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspectActivity(act)}
                              className="p-1.5 rounded-lg text-[#6B5E53] hover:text-[#2F3E32] hover:bg-[#F2F5EF] transition-colors cursor-pointer"
                              title="Inspect session details"
                              aria-label={`Inspect ${act.title}`}
                            >
                              <ChevronRight className="w-4 h-4 stroke-[1.75]" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {filtered.map((act) => {
              const risk = getRiskBadgeClasses(act.riskStatus);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onInspectActivity(act)}
                  className="w-full text-left fg-card rounded-xl p-4 space-y-3 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <ActivityBadge type={act.type} />
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${risk.bg} ${risk.border} ${risk.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                          {risk.label}
                        </span>
                      </div>
                      <h4 className="text-sm font-medium text-[#2B231D] truncate">{act.title}</h4>
                      <div className="text-xs text-[#968677]">
                        {formatRelativeDay(act.date)} · {formatShortDate(act.date)}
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
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-[#F0EAE0] text-xs text-[#6B5E53] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 stroke-[1.75]" /> {formatDuration(act.durationMin)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#C88338] stroke-[1.75]" /> {act.calories} kcal
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <HeartPulse className="w-3.5 h-3.5 text-[#B85A38] stroke-[1.75]" /> {act.avgHeartRate}
                    </span>
                    {act.alerts.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#91462A] font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" /> {act.alerts.length}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {showAddModal && (
        <LogSessionModal
          onClose={() => setShowAddModal(false)}
          onSubmit={(record) => {
            onAddActivity(record);
            setShowAddModal(false);
          }}
        />
      )}
    </div>
  );
};

interface LogSessionModalProps {
  onClose: () => void;
  onSubmit: (record: ActivityRecord) => void;
}

const LogSessionModal: React.FC<LogSessionModalProps> = ({ onClose, onSubmit }) => {
  const [type, setType] = useState<ActivityType>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [durationMin, setDurationMin] = useState(35);
  const [calories, setCalories] = useState(320);
  const [formScore, setFormScore] = useState(88);
  const [fatigueLevel, setFatigueLevel] = useState(5);
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const score = Math.max(40, Math.min(100, Number(formScore) || 80));
    const dur = Math.max(5, Number(durationMin) || 30);
    const cal = Math.max(20, Number(calories) || 250);
    const fat = Math.max(1, Math.min(10, Number(fatigueLevel) || 5));

    const dt = new Date(`${date}T12:00:00`);
    const baseHr = type === 'yoga' ? 102 : type === 'squats' || type === 'pushups' ? 132 : type === 'cycling' ? 148 : 150;
    const jitter = (offset: number) => Math.max(50, Math.min(99, Math.round(score + offset)));

    const alerts =
      score < 72
        ? [
            {
              id: `man-al-${Date.now()}`,
              timestampSec: Math.round(dur * 60 * 0.7),
              joint: type === 'squats' ? ('knees' as const) : ('hips' as const),
              severity: 'alert' as const,
              message: `Form score dropped below threshold (${score}) during session.`,
              cue: 'Reduce intensity slightly on your next session and focus on controlled tempo.',
            },
          ]
        : score < 84
          ? [
              {
                id: `man-al-${Date.now()}`,
                timestampSec: Math.round(dur * 60 * 0.75),
                joint: 'spine' as const,
                severity: 'warning' as const,
                message: 'Minor postural fatigue drift logged late in workout.',
                cue: 'Reinforce core bracing and add mobility cooldown.',
              },
            ]
          : [];

    const riskStatus = deriveRiskStatus(
      score,
      alerts.length,
      alerts.filter((a) => a.severity === 'alert').length
    );

    const timeline = Array.from({ length: 8 }, (_, i) => {
      const p = i / 7;
      const m = Math.round(p * dur);
      return {
        minute: m,
        label: `${m}m`,
        formScore: Math.max(50, Math.min(99, Math.round(score + 3 - p * (fat * 0.9)))),
        heartRate: Math.round(baseHr - 14 + Math.sin(p * Math.PI * 0.7) * 28),
        fatigue: Number((1.5 + p * (fat - 1.2)).toFixed(1)),
      };
    });

    onSubmit({
      id: `fg-manual-${Date.now()}`,
      title: title.trim() || `${ACTIVITY_META[type].label} Session`,
      type,
      date: dt.toISOString(),
      durationMin: dur,
      calories: cal,
      avgHeartRate: baseHr,
      maxHeartRate: baseHr + 22,
      formScore: score,
      symmetryScore: Math.min(99, Math.max(70, score + 4)),
      fatigueLevel: fat,
      riskStatus,
      distanceKm:
        type === 'running'
          ? Number((dur * 0.165).toFixed(1))
          : type === 'cycling'
            ? Number((dur * 0.48).toFixed(1))
            : undefined,
      cadence: type === 'running' ? 174 : type === 'cycling' ? 88 : undefined,
      avgPowerW: type === 'cycling' ? 205 : undefined,
      reps: type === 'squats' || type === 'pushups' ? Math.round(dur * 1.6) : undefined,
      depthScore: type === 'squats' || type === 'pushups' ? jitter(2) : undefined,
      posesCompleted: type === 'yoga' ? Math.max(6, Math.round(dur * 0.45)) : undefined,
      stabilityScore: type === 'yoga' || type === 'plank' ? jitter(1) : undefined,
      jointMetrics: {
        knees: jitter(-2),
        spine: jitter(1),
        hips: jitter(-1),
        shoulders: jitter(2),
        ankles: jitter(0),
      },
      alerts,
      timeline,
      notes: notes.trim() || 'Manually logged session.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B231D]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Log New Activity"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="fg-card w-full max-w-lg rounded-xl p-6 space-y-4 shadow-[0_20px_50px_-15px_rgba(43,36,29,0.22)] animate-fg-fade-up"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0EAE0]">
          <div>
            <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
              Manual Entry
            </p>
            <h3 className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5">
              Log New Session
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#968677] hover:text-[#2B231D] hover:bg-[#F5EFE6] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_ACTIVITY_TYPES.map((t) => {
            const m = ACTIVITY_META[t];
            const active = type === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2F3E32] text-[#FBF9F6] border-[#2F3E32]'
                    : 'bg-[#FBF9F6] border-[#EDE7DE] text-[#6B5E53] hover:border-[#D8CFC3]'
                }`}
              >
                <ActivityIcon type={t} className="w-3.5 h-3.5 stroke-[1.75]" />
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1" htmlFor="log-title">
              Title
            </label>
            <input
              id="log-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g., Evening ${ACTIVITY_META[type].label}`}
              className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38]"
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1" htmlFor="log-date">
              Date
            </label>
            <input
              id="log-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] focus:outline-none focus:border-[#B85A38]"
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1" htmlFor="log-duration">
              Duration (min)
            </label>
            <input
              id="log-duration"
              type="number"
              min={5}
              max={300}
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] tabular-nums focus:outline-none focus:border-[#B85A38]"
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1" htmlFor="log-calories">
              Calories (kcal)
            </label>
            <input
              id="log-calories"
              type="number"
              min={20}
              max={3000}
              value={calories}
              onChange={(e) => setCalories(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] tabular-nums focus:outline-none focus:border-[#B85A38]"
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1" htmlFor="log-fatigue">
              Fatigue (1–10)
            </label>
            <input
              id="log-fatigue"
              type="number"
              min={1}
              max={10}
              value={fatigueLevel}
              onChange={(e) => setFatigueLevel(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] tabular-nums focus:outline-none focus:border-[#B85A38]"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]" htmlFor="log-form">
                Estimated Form Score
              </label>
              <span className={`text-sm font-semibold tabular-nums ${getScoreTextClass(formScore)}`}>
                {formScore}
              </span>
            </div>
            <input
              id="log-form"
              type="range"
              min={45}
              max={99}
              value={formScore}
              onChange={(e) => setFormScore(Number(e.target.value))}
              className="w-full accent-[#B85A38] cursor-pointer"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1" htmlFor="log-notes">
              Notes
            </label>
            <textarea
              id="log-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How did your joints and breathing feel?"
              className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38] resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-[#F5EFE6] text-[#2B231D] hover:bg-[#ECE3D6] border border-[#E2D9CD] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-sm font-medium cursor-pointer"
          >
            Save Session
          </button>
        </div>
      </form>
    </div>
  );
};
