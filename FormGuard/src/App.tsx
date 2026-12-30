import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import type {
  ActivityRecord,
  FormAlert,
  JointMetrics,
  LiveExerciseType,
  NavView,
  RepBiomechanics,
  WorkoutPlan,
} from './types';
import { computeFatigueIndex, formatAvgTempo, type TempoPhase } from './utils/poseMath';
import { voiceCoach } from './utils/voiceCoach';
import {
  getActiveUser,
  loadUserActivities,
  loadUserWorkouts,
  resetUserToDemoActivities,
  saveUserActivities,
  saveUserWorkouts,
  setActiveUserId,
  updateUserAccount,
  type UserAccount,
} from './utils/authStorage';
import { formatTimer } from './utils/format';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import {
  LiveSessionView,
  type LiveSessionState,
  type SessionMode,
} from './components/LiveSessionView';
import { ActivityLogView } from './components/ActivityLogView';
import { ActivityDetailDrawer } from './components/ActivityDetailDrawer';
import { SessionDebriefModal } from './components/SessionDebriefModal';
import { WorkoutsView } from './components/WorkoutsView';
import { FaqView } from './components/FaqView';
import { AuthWelcomeScreen } from './components/AuthWelcomeScreen';
import { OnboardingModal } from './components/OnboardingModal';

function getVoiceFormCue(
  exercise: LiveExerciseType,
  flaggedJoint: FormAlert['joint'] | null,
  asymmetryPct: number,
  asymmetrySide: 'L' | 'R' | 'even'
): string {
  if (asymmetryPct > 10 && asymmetrySide !== 'even') {
    const sideWord = asymmetrySide === 'L' ? 'left' : 'right';
    if (exercise === 'squats') return `Watch your ${sideWord} knee alignment.`;
    if (exercise === 'pushups') return `Press evenly through your ${sideWord} side.`;
    return `Balance weight evenly on both sides.`;
  }
  if (flaggedJoint === 'spine') {
    return exercise === 'squats' ? 'Keep your chest up.' : 'Keep your back straight.';
  }
  if (flaggedJoint === 'hips') {
    return 'Lower your hips slightly.';
  }
  return 'Reset your posture and breathe.';
}

function createInitialLiveSession(
  activityType: LiveExerciseType = 'squats',
  mode: SessionMode = 'manual'
): LiveSessionState {
  const baseHr =
    activityType === 'yoga'
      ? 96
      : activityType === 'plank'
        ? 108
        : activityType === 'pushups'
          ? 126
          : activityType === 'squats'
            ? 122
            : 118;
  return {
    status: 'idle',
    mode,
    activityType,
    customExerciseName: '',
    audioEnabled: false,
    voiceCoachEnabled: false,
    elapsedSec: 0,
    tick: 0,
    formScore: 92,
    symmetryScore: 95,
    heartRate: baseHr,
    maxHeartRate: baseHr,
    hrSum: 0,
    hrCount: 0,
    formSum: 0,
    formCount: 0,
    calories: 0,
    reps: 0,
    cadence: 0,
    avgPowerW: 0,
    distanceKm: 0,
    posesCompleted: 0,
    postureStatus: 'good',
    postureBadge: 'Good Form',
    postureCue: 'Press Start Session to track timer, reps, and posture quality.',
    primaryAngleLabel:
      activityType === 'squats'
        ? 'Knee Angle'
        : activityType === 'pushups'
          ? 'Elbow Angle'
          : activityType === 'plank'
            ? 'Body Line'
            : 'Alignment',
    primaryAngleDeg: null,
    secondaryAngleLabel: 'Symmetry',
    secondaryAngleDeg: null,
    leftAngleDeg: null,
    rightAngleDeg: null,
    asymmetryPct: 0,
    asymmetrySide: 'even',
    tempoPhase: 'ready',
    avgTempo: '—',
    fatigueIndex: 0,
    repLogs: [],
    manualFormPreset: 'good',
    jointMetrics: { knees: 92, spine: 93, hips: 91, shoulders: 94, ankles: 90 },
    alerts: [],
    stream: [],
  };
}

function playCueTone(severity: 'warning' | 'alert') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = severity === 'alert' ? 'sawtooth' : 'sine';
    osc.frequency.value = severity === 'alert' ? 520 : 660;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    osc.stop(ctx.currentTime + 0.2);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function App() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => getActiveUser());
  const [activities, setActivities] = useState<ActivityRecord[]>(() => {
    const u = getActiveUser();
    return u ? loadUserActivities(u.id) : [];
  });
  const [savedPlans, setSavedPlans] = useState<WorkoutPlan[]>(() => {
    const u = getActiveUser();
    return u ? loadUserWorkouts(u.id) : [];
  });
  const [activePlanQueue, setActivePlanQueue] = useState<{
    plan: WorkoutPlan;
    index: number;
  } | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    const u = getActiveUser();
    return Boolean(u && !u.onboardingComplete);
  });
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [debriefSession, setDebriefSession] = useState<ActivityRecord | null>(null);
  const [liveSession, setLiveSession] = useState<LiveSessionState>(() =>
    createInitialLiveSession('squats', 'manual')
  );
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'info' } | null>(null);
  const lastAlertSecRef = useRef<number>(-10);
  const lastManualRepMsRef = useRef<number>(0);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Persist activities and saved workouts to active user's namespaced localStorage key
  useEffect(() => {
    if (!currentUser) return;
    saveUserActivities(currentUser.id, activities);
  }, [currentUser, activities]);

  useEffect(() => {
    if (!currentUser) return;
    saveUserWorkouts(currentUser.id, savedPlans);
  }, [currentUser, savedPlans]);

  // Global 1-second session clock & telemetry recorder (works for both Quick Timer and Camera Coach)
  useEffect(() => {
    if (liveSession.status !== 'running') return;

    const timer = window.setInterval(() => {
      setLiveSession((prev) => {
        if (prev.status !== 'running') return prev;
        const nextTick = prev.tick + 1;
        const nextElapsed = prev.elapsedSec + 1;

        const calRatePerSec =
          prev.activityType === 'squats'
            ? 0.16
            : prev.activityType === 'pushups'
              ? 0.15
              : prev.activityType === 'plank'
                ? 0.09
                : prev.activityType === 'yoga'
                  ? 0.08
                  : 0.13;

        // In manual mode, update form & joint telemetry softly toward selected preset
        let nextForm = prev.formScore;
        let nextSym = prev.symmetryScore;
        let nextJoints = prev.jointMetrics;
        let nextStatus = prev.postureStatus;
        let nextBadge = prev.postureBadge;
        let nextCue = prev.postureCue;
        let nextAlerts = prev.alerts;

        if (prev.mode === 'manual') {
          const target = prev.manualFormPreset === 'good' ? 93 : 66;
          const jitter = () => (Math.random() - 0.5) * 4;
          nextJoints = {
            knees: Math.max(48, Math.min(99, prev.jointMetrics.knees * 0.6 + (target + jitter()) * 0.4)),
            spine: Math.max(48, Math.min(99, prev.jointMetrics.spine * 0.6 + (target + (prev.manualFormPreset === 'warn' ? -4 : 1) + jitter()) * 0.4)),
            hips: Math.max(48, Math.min(99, prev.jointMetrics.hips * 0.6 + (target + (prev.manualFormPreset === 'warn' ? -3 : 0) + jitter()) * 0.4)),
            shoulders: Math.max(52, Math.min(99, prev.jointMetrics.shoulders * 0.6 + (target + 3 + jitter()) * 0.4)),
            ankles: Math.max(50, Math.min(99, prev.jointMetrics.ankles * 0.6 + (target + jitter()) * 0.4)),
          };
          nextForm = Math.round(
            (nextJoints.knees +
              nextJoints.spine +
              nextJoints.hips +
              nextJoints.shoulders +
              nextJoints.ankles) /
              5
          );
          nextSym = prev.manualFormPreset === 'good' ? Math.round(94 + (Math.random() - 0.5) * 3) : 79;
          nextStatus = prev.manualFormPreset === 'good' ? 'good' : 'alert';
          nextBadge =
            prev.manualFormPreset === 'good' ? 'Good Form' : 'Keep Back Straight / Lower Hips';
          nextCue =
            prev.manualFormPreset === 'good'
              ? 'Clean alignment maintained. Tap + Rep or Spacebar as you move.'
              : 'Brace your core, keep your spine neutral, and lower hips into position.';

          if (prev.manualFormPreset === 'warn' && nextElapsed - lastAlertSecRef.current >= 7) {
            lastAlertSecRef.current = nextElapsed;
            const alert: FormAlert = {
              id: `manual-al-${nextElapsed}-${Date.now()}`,
              timestampSec: nextElapsed,
              joint: 'spine',
              severity: 'alert',
              message: 'Keep Back Straight / Lower Hips',
              cue: 'Reset core brace before your next rep or hold.',
            };
            if (prev.audioEnabled) playCueTone('alert');
            nextAlerts = [alert, ...prev.alerts].slice(0, 12);
          }
        }

        const nextPoses =
          prev.activityType === 'yoga' && nextTick % 12 === 0
            ? prev.posesCompleted + 1
            : prev.posesCompleted;

        const targetHr =
          prev.activityType === 'yoga'
            ? 104
            : prev.activityType === 'plank'
              ? 116
              : prev.activityType === 'pushups'
                ? 138
                : 136;
        const nextHr = Math.max(
          84,
          Math.min(182, prev.heartRate * 0.78 + (targetHr + (Math.random() - 0.5) * 5) * 0.22)
        );

        const nextStream = [
          ...prev.stream,
          {
            sec: nextElapsed,
            label: formatTimer(nextElapsed),
            formScore: nextForm,
            heartRate: Math.round(nextHr),
          },
        ].slice(-60);

        return {
          ...prev,
          tick: nextTick,
          elapsedSec: nextElapsed,
          formScore: nextForm,
          symmetryScore: nextSym,
          heartRate: nextHr,
          maxHeartRate: Math.max(prev.maxHeartRate, Math.round(nextHr)),
          hrSum: prev.hrSum + nextHr,
          hrCount: prev.hrCount + 1,
          formSum: prev.formSum + nextForm,
          formCount: prev.formCount + 1,
          calories: prev.calories + calRatePerSec,
          posesCompleted: nextPoses,
          postureStatus: nextStatus,
          postureBadge: nextBadge,
          postureCue: nextCue,
          jointMetrics: nextJoints,
          alerts: nextAlerts,
          stream: nextStream,
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [liveSession.status]);

  const handleApplyCameraFrame = useCallback(
    (update: {
      formScore: number;
      symmetryScore: number;
      postureStatus: 'good' | 'warning' | 'alert';
      postureBadge: string;
      postureCue: string;
      primaryAngleLabel: string;
      primaryAngleDeg: number | null;
      secondaryAngleLabel: string;
      secondaryAngleDeg: number | null;
      leftAngleDeg: number;
      rightAngleDeg: number;
      asymmetryPct: number;
      asymmetrySide: 'L' | 'R' | 'even';
      tempoPhase: TempoPhase;
      completedRep: RepBiomechanics | null;
      jointMetrics: JointMetrics;
      flaggedJoint: FormAlert['joint'] | null;
    }) => {
      setLiveSession((prev) => {
        let nextAlerts = prev.alerts;
        if (
          update.postureStatus !== 'good' &&
          update.flaggedJoint &&
          prev.elapsedSec - lastAlertSecRef.current >= 6
        ) {
          lastAlertSecRef.current = prev.elapsedSec;
          const severity: 'warning' | 'alert' =
            update.postureStatus === 'alert' ? 'alert' : 'warning';
          if (prev.audioEnabled) playCueTone(severity);
          nextAlerts = [
            {
              id: `cam-al-${Date.now()}`,
              timestampSec: prev.elapsedSec,
              joint: update.flaggedJoint,
              severity,
              message: update.postureBadge,
              cue: update.postureCue,
            },
            ...prev.alerts,
          ].slice(0, 12);
        }

        const nextRepLogs = update.completedRep
          ? [...prev.repLogs, { ...update.completedRep, rep: prev.repLogs.length + 1 }]
          : prev.repLogs;

        const nextReps = update.completedRep ? prev.reps + 1 : prev.reps;

        // Hands-free Voice Coach (strictly rate-limited to 1 cue / 4s)
        if (prev.voiceCoachEnabled && prev.status === 'running') {
          if (update.completedRep && nextReps > 0 && nextReps % 5 === 0) {
            voiceCoach.speak(`Rep ${nextReps}`);
          } else if (update.postureStatus !== 'good' && (update.flaggedJoint || update.asymmetryPct > 10)) {
            voiceCoach.speak(
              getVoiceFormCue(
                prev.activityType,
                update.flaggedJoint,
                update.asymmetryPct,
                update.asymmetrySide
              )
            );
          } else if (update.completedRep) {
            if (update.completedRep.eccentricSec < 1.0) {
              voiceCoach.speak('Slow down on the way down.');
            } else if (nextRepLogs.length >= 4 && computeFatigueIndex(nextRepLogs) >= 60) {
              voiceCoach.speak('Keep steady pace as you tire.');
            }
          }
        }

        return {
          ...prev,
          formScore: update.formScore,
          symmetryScore: update.symmetryScore,
          postureStatus: update.postureStatus,
          postureBadge: update.postureBadge,
          postureCue: update.postureCue,
          primaryAngleLabel: update.primaryAngleLabel,
          primaryAngleDeg: update.primaryAngleDeg,
          secondaryAngleLabel: update.secondaryAngleLabel,
          secondaryAngleDeg: update.secondaryAngleDeg,
          leftAngleDeg: update.leftAngleDeg,
          rightAngleDeg: update.rightAngleDeg,
          asymmetryPct: update.asymmetryPct,
          asymmetrySide: update.asymmetrySide,
          tempoPhase: update.tempoPhase,
          repLogs: nextRepLogs,
          avgTempo: formatAvgTempo(nextRepLogs),
          fatigueIndex: computeFatigueIndex(nextRepLogs),
          jointMetrics: update.jointMetrics,
          reps: nextReps,
          alerts: nextAlerts,
        };
      });
    },
    []
  );

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId) ?? null,
    [activities, selectedActivityId]
  );

  // Global derived stats for sidebar readiness & streak
  const { readinessScore, streakDays, alertSessionsCount } = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dayMs = 86400000;

    const last7 = activities.filter((a) => new Date(a.date).getTime() >= startOfToday - 6 * dayMs);
    const avgForm7 = last7.length
      ? last7.reduce((s, a) => s + a.formScore, 0) / last7.length
      : 82;
    const avgFatigue7 = last7.length
      ? last7.reduce((s, a) => s + a.fatigueLevel, 0) / last7.length
      : 4;
    const readiness = Math.max(
      45,
      Math.min(99, Math.round(avgForm7 * 0.88 + (10 - avgFatigue7) * 2.2))
    );

    const dateSet = new Set(
      activities.map((a) => {
        const d = new Date(a.date);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      })
    );
    let streak = 0;
    const cursor = new Date(now);
    const todayKey = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (!dateSet.has(todayKey)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (true) {
      const k = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
      if (dateSet.has(k)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    const flagged = activities.filter((a) => a.riskStatus === 'alert').length;
    return { readinessScore: readiness, streakDays: streak, alertSessionsCount: flagged };
  }, [activities]);

  const handleAddActivity = (record: ActivityRecord) => {
    setActivities((prev) =>
      [record, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    );
    showToast(`Saved "${record.title}" (Form: ${record.formScore}/100).`);
  };

  const handleDeleteActivity = (id: string) => {
    setActivities((prev) => prev.filter((a) => a.id !== id));
    if (selectedActivityId === id) setSelectedActivityId(null);
    showToast('Session deleted from local log.', 'info');
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setActivities((prev) => prev.map((a) => (a.id === id ? { ...a, notes } : a)));
    showToast('Session notes updated.');
  };

  const handleResetDemoData = () => {
    if (!currentUser) return;
    const fresh = resetUserToDemoActivities(currentUser.id);
    setActivities(fresh);
    setSelectedActivityId(null);
    showToast('Demo data reset to default 14-day history.');
  };

  const handleAuthenticated = (user: UserAccount) => {
    setCurrentUser(user);
    setActivities(loadUserActivities(user.id));
    setSavedPlans(loadUserWorkouts(user.id));
    setActivePlanQueue(null);
    setSelectedActivityId(null);
    setDebriefSession(null);
    setActiveView('dashboard');
    setShowOnboarding(!user.onboardingComplete);
  };

  const handleSignOut = () => {
    voiceCoach.cancel();
    setActiveUserId(null);
    setCurrentUser(null);
    setSavedPlans([]);
    setActivePlanQueue(null);
    setSelectedActivityId(null);
    setDebriefSession(null);
    setShowOnboarding(false);
    setLiveSession(createInitialLiveSession('squats', 'manual'));
  };

  const handleSavePlan = (plan: WorkoutPlan) => {
    setSavedPlans((prev) => [plan, ...prev.filter((p) => p.id !== plan.id)]);
    showToast(`Saved "${plan.title}" to your profile.`);
  };

  const handleDeletePlan = (planId: string) => {
    setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
    showToast('Workout removed.', 'info');
  };

  const handleStartPlan = (plan: WorkoutPlan) => {
    if (!plan.exercises.length) return;
    const first = plan.exercises[0];
    lastAlertSecRef.current = -10;
    lastManualRepMsRef.current = 0;
    voiceCoach.cancel();
    const next = createInitialLiveSession(first.mappedType, liveSession.mode);
    next.customExerciseName = first.name;
    next.postureCue = first.formCue;
    setLiveSession(next);
    setActivePlanQueue({ plan, index: 0 });
    setActiveView('live');
  };

  const handleStepPlanExercise = (delta: -1 | 1) => {
    if (!activePlanQueue) return;
    const nextIdx = activePlanQueue.index + delta;
    if (nextIdx < 0 || nextIdx >= activePlanQueue.plan.exercises.length) return;
    const ex = activePlanQueue.plan.exercises[nextIdx];
    setActivePlanQueue({ plan: activePlanQueue.plan, index: nextIdx });
    setLiveSession((prev) => ({
      ...prev,
      activityType: ex.mappedType,
      customExerciseName: ex.name,
      postureCue: ex.formCue,
      reps: 0,
    }));
  };

  const handleFinishOnboarding = (goal?: string) => {
    if (currentUser) {
      const updated = updateUserAccount(currentUser.id, {
        onboardingComplete: true,
        ...(goal ? { goal } : {}),
      });
      if (updated) setCurrentUser(updated);
    }
    setShowOnboarding(false);
    if (goal) {
      showToast(`Goal saved: ${goal}.`);
    }
  };

  if (!currentUser) {
    return <AuthWelcomeScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <>
      <Layout
        activeView={activeView}
        onSelectView={setActiveView}
        onResetDemoData={handleResetDemoData}
        onOpenOnboarding={() => setShowOnboarding(true)}
        onSignOut={handleSignOut}
        user={currentUser}
        isLiveActive={liveSession.status === 'running' || liveSession.status === 'paused'}
        liveElapsedLabel={formatTimer(liveSession.elapsedSec)}
        streakDays={streakDays}
        readinessScore={readinessScore}
        alertCount={alertSessionsCount}
      >
        {activeView === 'dashboard' && (
          <DashboardView
            activities={activities}
            readinessScore={readinessScore}
            streakDays={streakDays}
            onNavigate={setActiveView}
            onInspectActivity={(act) => setSelectedActivityId(act.id)}
          />
        )}

        {activeView === 'live' && (
          <div className="space-y-4">
            {activePlanQueue && (
              <div className="fg-card rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF7F2] border-[#E2D9CD]">
                <div className="min-w-0">
                  <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    Active Plan · {activePlanQueue.plan.title} ({activePlanQueue.index + 1}/
                    {activePlanQueue.plan.exercises.length})
                  </div>
                  <div className="text-sm font-medium text-[#2B231D] truncate mt-0.5">
                    {activePlanQueue.plan.exercises[activePlanQueue.index].name}{' '}
                    <span className="text-xs font-mono text-[#6B5E53]">
                      · {activePlanQueue.plan.exercises[activePlanQueue.index].sets}×
                      {activePlanQueue.plan.exercises[activePlanQueue.index].repsOrTime}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6B5E53] truncate">
                    Cue: {activePlanQueue.plan.exercises[activePlanQueue.index].formCue}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={activePlanQueue.index === 0}
                    onClick={() => handleStepPlanExercise(-1)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={activePlanQueue.index >= activePlanQueue.plan.exercises.length - 1}
                    onClick={() => handleStepPlanExercise(1)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#2F3E32] text-[#FBF9F6] text-xs font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Next Exercise
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePlanQueue(null)}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs text-[#968677] hover:text-[#2B231D] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
            <LiveSessionView
              session={liveSession}
            onSelectType={(type) => {
              lastAlertSecRef.current = -10;
              setLiveSession((prev) => createInitialLiveSession(type, prev.mode));
            }}
            onSelectMode={(mode) =>
              setLiveSession((prev) => ({
                ...prev,
                mode,
                postureBadge:
                  mode === 'camera' && prev.status === 'idle'
                    ? 'Good Form'
                    : prev.postureBadge,
              }))
            }
            onCustomNameChange={(name) =>
              setLiveSession((prev) => ({ ...prev, customExerciseName: name }))
            }
            onToggleAudio={() =>
              setLiveSession((prev) => ({ ...prev, audioEnabled: !prev.audioEnabled }))
            }
            onToggleVoiceCoach={() =>
              setLiveSession((prev) => {
                const next = !prev.voiceCoachEnabled;
                if (next) {
                  voiceCoach.speak('Voice coach ready.', { bypassCooldown: true });
                } else {
                  voiceCoach.cancel();
                }
                return { ...prev, voiceCoachEnabled: next };
              })
            }
            onSetManualFormPreset={(preset) =>
              setLiveSession((prev) => {
                let nextAlerts = prev.alerts;
                if (preset === 'warn' && prev.status === 'running') {
                  lastAlertSecRef.current = prev.elapsedSec;
                  const immediateAlert: FormAlert = {
                    id: `manual-al-now-${Date.now()}`,
                    timestampSec: prev.elapsedSec,
                    joint: 'spine',
                    severity: 'alert',
                    message: 'Keep Back Straight / Lower Hips',
                    cue: 'Reset core brace before your next rep or hold.',
                  };
                  nextAlerts = [immediateAlert, ...prev.alerts].slice(0, 12);
                  if (prev.audioEnabled) playCueTone('alert');
                  if (prev.voiceCoachEnabled) {
                    voiceCoach.speak(
                      prev.activityType === 'squats'
                        ? 'Keep your chest up.'
                        : 'Keep your back straight and lower your hips.'
                    );
                  }
                }
                return {
                  ...prev,
                  manualFormPreset: preset,
                  postureStatus: preset === 'good' ? 'good' : 'alert',
                  postureBadge:
                    preset === 'good' ? 'Good Form' : 'Keep Back Straight / Lower Hips',
                  postureCue:
                    preset === 'good'
                      ? 'Clean alignment maintained. Tap + Rep or Spacebar as you move.'
                      : 'Brace your core, keep your spine neutral, and lower hips into position.',
                  alerts: nextAlerts,
                };
              })
            }
            onAdjustReps={(delta) =>
              setLiveSession((prev) => {
                const nextReps = Math.max(0, prev.reps + delta);
                let nextRepLogs = prev.repLogs;
                if (delta > 0) {
                  const now = performance.now();
                  const rawInterval =
                    lastManualRepMsRef.current > 0
                      ? Math.max(1.2, Math.min(8, (now - lastManualRepMsRef.current) / 1000))
                      : 3.1;
                  lastManualRepMsRef.current = now;
                  const ecc = Number((rawInterval * 0.55).toFixed(1));
                  const pause = Number((rawInterval * 0.13).toFixed(1));
                  const con = Number((rawInterval * 0.32).toFixed(1));
                  const asym = prev.manualFormPreset === 'warn' ? 12 : 3;
                  nextRepLogs = [
                    ...prev.repLogs,
                    {
                      rep: prev.repLogs.length + 1,
                      minAngle: prev.manualFormPreset === 'warn' ? 104 : 92,
                      maxAngle: 170,
                      leftAngle: prev.manualFormPreset === 'warn' ? 98 : 92,
                      rightAngle: prev.manualFormPreset === 'warn' ? 110 : 94,
                      asymmetryPct: asym,
                      eccentricSec: ecc,
                      pauseSec: pause,
                      concentricSec: con,
                      totalSec: Number((ecc + pause + con).toFixed(1)),
                      formScore: prev.formScore,
                    },
                  ];
                } else if (delta < 0 && prev.repLogs.length > 0) {
                  nextRepLogs = prev.repLogs.slice(0, -1);
                }
                if (delta > 0 && prev.voiceCoachEnabled && nextReps > 0 && nextReps % 5 === 0) {
                  voiceCoach.speak(`Rep ${nextReps}`);
                } else if (delta > 0 && prev.voiceCoachEnabled && nextRepLogs.length >= 1) {
                  const lastRep = nextRepLogs[nextRepLogs.length - 1];
                  if (lastRep.eccentricSec < 1.0) {
                    voiceCoach.speak('Slow down on the way down.');
                  }
                }
                return {
                  ...prev,
                  reps: nextReps,
                  repLogs: nextRepLogs,
                  avgTempo: formatAvgTempo(nextRepLogs),
                  fatigueIndex: computeFatigueIndex(nextRepLogs),
                  asymmetryPct:
                    nextRepLogs.length > 0
                      ? nextRepLogs[nextRepLogs.length - 1].asymmetryPct
                      : prev.asymmetryPct,
                  leftAngleDeg:
                    nextRepLogs.length > 0
                      ? nextRepLogs[nextRepLogs.length - 1].leftAngle
                      : prev.leftAngleDeg,
                  rightAngleDeg:
                    nextRepLogs.length > 0
                      ? nextRepLogs[nextRepLogs.length - 1].rightAngle
                      : prev.rightAngleDeg,
                };
              })
            }
            onStart={() => setLiveSession((prev) => ({ ...prev, status: 'running' }))}
            onPauseToggle={() =>
              setLiveSession((prev) => {
                const nextStatus = prev.status === 'running' ? 'paused' : 'running';
                if (nextStatus === 'paused') voiceCoach.cancel();
                return { ...prev, status: nextStatus };
              })
            }
            onReset={() => {
              lastAlertSecRef.current = -10;
              lastManualRepMsRef.current = 0;
              voiceCoach.cancel();
              setLiveSession((prev) => createInitialLiveSession(prev.activityType, prev.mode));
            }}
            onApplyCameraFrame={handleApplyCameraFrame}
            onSaveSession={(record) => {
              handleAddActivity(record);
              setDebriefSession(record);
              setActivePlanQueue(null);
            }}
            onNavigate={setActiveView}
          />
          </div>
        )}

        {activeView === 'workouts' && (
          <WorkoutsView
            savedPlans={savedPlans}
            userGoal={currentUser.goal}
            onSavePlan={handleSavePlan}
            onDeletePlan={handleDeletePlan}
            onStartPlan={handleStartPlan}
          />
        )}

        {activeView === 'log' && (
          <ActivityLogView
            activities={activities}
            onInspectActivity={(act) => setSelectedActivityId(act.id)}
            onAddActivity={handleAddActivity}
            onDeleteActivity={handleDeleteActivity}
          />
        )}

        {activeView === 'faq' && <FaqView />}
      </Layout>

      <ActivityDetailDrawer
        activity={selectedActivity}
        onClose={() => setSelectedActivityId(null)}
        onUpdateNotes={handleUpdateNotes}
        onDelete={handleDeleteActivity}
        onOpenDebrief={(act) => {
          setSelectedActivityId(null);
          setDebriefSession(act);
        }}
      />

      <SessionDebriefModal
        session={debriefSession}
        onClose={() => setDebriefSession(null)}
      />

      {showOnboarding && (
        <OnboardingModal
          userName={currentUser.name}
          initialGoal={currentUser.goal}
          onComplete={(goal) => handleFinishOnboarding(goal)}
          onSkip={() => handleFinishOnboarding()}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] text-[13px] text-[#2B231D] shadow-[0_10px_28px_-8px_rgba(43,36,29,0.18)]"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#6E7D62] stroke-[1.75] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#B85A38] stroke-[1.75] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </>
  );
}

export default App;
