import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  AreaChart,
  Area,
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
  CameraOff,
  CheckCircle2,
  Flame,
  Loader2,
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  SwitchCamera,
  Timer,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ACTIVITY_META,
  ALL_JOINTS,
  JOINT_LABELS,
  LIVE_EXERCISE_TYPES,
  type ActivityRecord,
  type FormAlert,
  type FormSnapshot,
  type JointMetrics,
  type LiveExerciseType,
  type NavView,
  type RepBiomechanics,
} from '../types';
import {
  deriveRiskStatus,
  formatTimer,
  getScoreBarClass,
  getScoreColor,
  getScoreTextClass,
} from '../utils/format';
import {
  drawJointArcs,
  evaluatePose,
  RepTempoTracker,
  SKELETON_CONNECTIONS,
  type RepStage,
  type TempoPhase,
} from '../utils/poseMath';
import { voiceCoach } from '../utils/voiceCoach';
import { ActivityIcon } from './ActivityIcon';
import { ScoreRing } from './ScoreRing';

export type SessionMode = 'manual' | 'camera';

export interface LiveTickPoint {
  sec: number;
  label: string;
  formScore: number;
  heartRate: number;
}

export interface LiveSessionState {
  status: 'idle' | 'running' | 'paused';
  mode: SessionMode;
  activityType: LiveExerciseType;
  customExerciseName: string;
  audioEnabled: boolean;
  voiceCoachEnabled: boolean;
  elapsedSec: number;
  tick: number;
  formScore: number;
  symmetryScore: number;
  heartRate: number;
  maxHeartRate: number;
  hrSum: number;
  hrCount: number;
  formSum: number;
  formCount: number;
  calories: number;
  reps: number;
  cadence: number;
  avgPowerW: number;
  distanceKm: number;
  posesCompleted: number;
  postureStatus: 'good' | 'warning' | 'alert';
  postureBadge: string;
  postureCue: string;
  primaryAngleLabel: string;
  primaryAngleDeg: number | null;
  secondaryAngleLabel: string;
  secondaryAngleDeg: number | null;
  leftAngleDeg: number | null;
  rightAngleDeg: number | null;
  asymmetryPct: number;
  asymmetrySide: 'L' | 'R' | 'even';
  tempoPhase: TempoPhase;
  avgTempo: string;
  fatigueIndex: number;
  repLogs: RepBiomechanics[];
  manualFormPreset: 'good' | 'warn';
  jointMetrics: JointMetrics;
  alerts: FormAlert[];
  stream: LiveTickPoint[];
}

interface LiveSessionViewProps {
  session: LiveSessionState;
  onSelectType: (type: LiveExerciseType) => void;
  onSelectMode: (mode: SessionMode) => void;
  onCustomNameChange: (name: string) => void;
  onToggleAudio: () => void;
  onToggleVoiceCoach: () => void;
  onSetManualFormPreset: (preset: 'good' | 'warn') => void;
  onAdjustReps: (delta: number) => void;
  onStart: () => void;
  onPauseToggle: () => void;
  onReset: () => void;
  onApplyCameraFrame: (update: {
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
  }) => void;
  onSaveSession: (record: ActivityRecord) => void;
  onNavigate: (view: NavView) => void;
}

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MEDIAPIPE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const MAX_SNAPSHOTS_PER_SESSION = 4;

/** Captures a lightweight ~400px-wide mirrored JPEG combining video + annotated skeleton canvas */
function captureAnnotatedSnapshot(
  video: HTMLVideoElement,
  overlayCanvas: HTMLCanvasElement,
  mirrored: boolean,
  maxWidth = 400
): string | null {
  try {
    const srcW = video.videoWidth || overlayCanvas.width || 640;
    const srcH = video.videoHeight || overlayCanvas.height || 480;
    const scale = Math.min(1, maxWidth / srcW);
    const targetW = Math.round(srcW * scale);
    const targetH = Math.round(srcH * scale);

    const offscreen = document.createElement('canvas');
    offscreen.width = targetW;
    offscreen.height = targetH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    if (mirrored) {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, targetW, targetH);
    ctx.drawImage(overlayCanvas, 0, 0, targetW, targetH);
    ctx.restore();

    return offscreen.toDataURL('image/jpeg', 0.62);
  } catch {
    return null;
  }
}

export const LiveSessionView: React.FC<LiveSessionViewProps> = ({
  session,
  onSelectType,
  onSelectMode,
  onCustomNameChange,
  onToggleAudio,
  onToggleVoiceCoach,
  onSetManualFormPreset,
  onAdjustReps,
  onStart,
  onPauseToggle,
  onReset,
  onApplyCameraFrame,
  onSaveSession,
  onNavigate,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const repStageRef = useRef<RepStage>('neutral');
  const tempoTrackerRef = useRef<RepTempoTracker>(new RepTempoTracker());
  const snapshotsRef = useRef<FormSnapshot[]>([]);
  const lastUiPushRef = useRef<number>(0);

  const [cameraState, setCameraState] = useState<'idle' | 'loading' | 'active' | 'error'>('idle');
  const [cameraMessage, setCameraMessage] = useState<string>('');
  const [poseDetected, setPoseDetected] = useState(false);
  const [snapshotCount, setSnapshotCount] = useState(0);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const facingModeRef = useRef<'user' | 'environment'>('user');
  facingModeRef.current = facingMode;

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const isIdle = session.status === 'idle';
  const isRunning = session.status === 'running';
  const isPaused = session.status === 'paused';
  const meta = ACTIVITY_META[session.activityType];
  const isRepBased =
    session.activityType === 'squats' ||
    session.activityType === 'pushups' ||
    session.activityType === 'custom';

  const stopCameraResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
    setPoseDetected(false);
    setCameraState('idle');
  }, []);

  useEffect(() => {
    if (session.mode !== 'camera') {
      stopCameraResources();
    }
    return () => {
      stopCameraResources();
      voiceCoach.cancel();
    };
  }, [session.mode, stopCameraResources]);

  const startCameraCoach = useCallback(async (requestedFacing?: 'user' | 'environment') => {
    const activeFacing = requestedFacing ?? facingModeRef.current;
    if (cameraState === 'loading' || (cameraState === 'active' && !requestedFacing)) return;
    if (requestedFacing) {
      stopCameraResources();
      setFacingMode(requestedFacing);
      facingModeRef.current = requestedFacing;
    }
    setCameraState('loading');
    setCameraMessage('Preparing MediaPipe PoseLandmarker…');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Webcam API unavailable in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: activeFacing, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      let landmarker: PoseLandmarker;
      try {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MEDIAPIPE_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
      }

      landmarkerRef.current = landmarker;
      lastVideoTimeRef.current = -1;
      repStageRef.current = 'neutral';
      tempoTrackerRef.current.reset();
      snapshotsRef.current = [];
      setSnapshotCount(0);
      setCameraState('active');
      setCameraMessage('Tracking 33 body landmarks locally');

      if (sessionRef.current.status === 'idle') {
        onStart();
      }

      const detectLoop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const lm = landmarkerRef.current;
        if (!video || !canvas || !lm) return;

        if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          const w = video.videoWidth || 640;
          const h = video.videoHeight || 480;
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }

          const ctx = canvas.getContext('2d');
          const result = lm.detectForVideo(video, performance.now());

          if (ctx) {
            ctx.clearRect(0, 0, w, h);

            if (result.landmarks && result.landmarks.length > 0) {
              setPoseDetected(true);
              const landmarks = result.landmarks[0];
              const evalRes = evaluatePose(
                sessionRef.current.activityType,
                landmarks,
                repStageRef.current
              );
              repStageRef.current = evalRes.nextStage;

              const color =
                evalRes.status === 'good'
                  ? '#6E7D62'
                  : evalRes.status === 'warning'
                    ? '#C88338'
                    : '#B85A38';

              // Organic matte skeleton overlay lines
              ctx.lineWidth = 3.5;
              ctx.lineCap = 'round';
              ctx.strokeStyle = color;

              for (const [sIdx, eIdx] of SKELETON_CONNECTIONS) {
                const a = landmarks[sIdx];
                const b = landmarks[eIdx];
                if (!a || !b) continue;
                ctx.beginPath();
                ctx.moveTo(a.x * w, a.y * h);
                ctx.lineTo(b.x * w, b.y * h);
                ctx.stroke();
              }

              for (let i = 11; i <= 28; i++) {
                const pt = landmarks[i];
                if (!pt) continue;
                ctx.beginPath();
                ctx.arc(pt.x * w, pt.y * h, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#FBF9F6';
                ctx.fill();
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = color;
                ctx.stroke();
              }

              // Draw crisp editorial joint angle arcs + readable degree pills
              drawJointArcs(ctx, evalRes.arcs, w, h, facingModeRef.current === 'user');

              // Track Eccentric / Pause / Concentric rep phases & Fatigue Index
              const nowPerf = performance.now();
              const tempoOut =
                sessionRef.current.status === 'running'
                  ? tempoTrackerRef.current.update(
                      nowPerf,
                      sessionRef.current.activityType,
                      evalRes.primaryAngleDeg ?? 180,
                      evalRes.leftAngleDeg,
                      evalRes.rightAngleDeg,
                      evalRes.asymmetryPct,
                      evalRes.formScore
                    )
                  : { phase: 'ready' as TempoPhase, completedRep: null };

              // Auto-capture up to 4 lightweight ~400px JPEG snapshots on form breakdown
              if (
                tempoOut.completedRep &&
                snapshotsRef.current.length < MAX_SNAPSHOTS_PER_SESSION &&
                (tempoOut.completedRep.formScore < 70 || tempoOut.completedRep.asymmetryPct > 12)
              ) {
                const dataUrl = captureAnnotatedSnapshot(
                  video,
                  canvas,
                  facingModeRef.current === 'user',
                  400
                );
                if (dataUrl) {
                  const reasons: string[] = [];
                  if (tempoOut.completedRep.formScore < 70) {
                    reasons.push(`Form Score ${tempoOut.completedRep.formScore}/100`);
                  }
                  if (tempoOut.completedRep.asymmetryPct > 12) {
                    reasons.push(`Asymmetry ${tempoOut.completedRep.asymmetryPct}% L/R`);
                  }
                  const snap: FormSnapshot = {
                    id: `snap-${Date.now()}-${snapshotsRef.current.length}`,
                    rep: sessionRef.current.repLogs.length + 1,
                    timestampSec: sessionRef.current.elapsedSec,
                    dataUrl,
                    triggerMetric: reasons.join(' · '),
                    cue: evalRes.cue,
                    formScore: tempoOut.completedRep.formScore,
                    asymmetryPct: tempoOut.completedRep.asymmetryPct,
                  };
                  snapshotsRef.current = [...snapshotsRef.current, snap];
                  setSnapshotCount(snapshotsRef.current.length);
                }
              }

              const nowMs = nowPerf;
              if (
                sessionRef.current.status === 'running' &&
                (tempoOut.completedRep || nowMs - lastUiPushRef.current > 160)
              ) {
                lastUiPushRef.current = nowMs;
                onApplyCameraFrame({
                  formScore: evalRes.formScore,
                  symmetryScore: evalRes.symmetryScore,
                  postureStatus: evalRes.status,
                  postureBadge: evalRes.statusBadge,
                  postureCue: evalRes.cue,
                  primaryAngleLabel: evalRes.primaryAngleLabel,
                  primaryAngleDeg: evalRes.primaryAngleDeg,
                  secondaryAngleLabel: evalRes.secondaryAngleLabel,
                  secondaryAngleDeg: evalRes.secondaryAngleDeg,
                  leftAngleDeg: evalRes.leftAngleDeg,
                  rightAngleDeg: evalRes.rightAngleDeg,
                  asymmetryPct: evalRes.asymmetryPct,
                  asymmetrySide: evalRes.asymmetrySide,
                  tempoPhase: tempoOut.phase,
                  completedRep: tempoOut.completedRep,
                  jointMetrics: evalRes.jointMetrics,
                  flaggedJoint: evalRes.flaggedJoint,
                });
              }
            } else {
              setPoseDetected(false);
            }
          }
        }

        rafRef.current = requestAnimationFrame(detectLoop);
      };

      rafRef.current = requestAnimationFrame(detectLoop);
    } catch (err) {
      stopCameraResources();
      setCameraState('error');
      const reason =
        err instanceof Error ? err.message : 'Unable to initialize webcam or pose model.';
      setCameraMessage(`${reason} Switch to Quick Timer / Manual mode to continue smoothly.`);
    }
  }, [cameraState, onApplyCameraFrame, onStart, stopCameraResources]);

  useEffect(() => {
    if (session.mode !== 'manual' || !isRunning || !isRepBased) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        onAdjustReps(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session.mode, isRunning, isRepBased, onAdjustReps]);

  const handleEndAndSave = () => {
    stopCameraResources();

    const avgForm =
      session.formCount > 0 ? Math.round(session.formSum / session.formCount) : session.formScore;
    const avgHr =
      session.hrCount > 0 ? Math.round(session.hrSum / session.hrCount) : Math.round(session.heartRate);
    const totalSec = Math.max(1, session.elapsedSec);
    const durationMin = Math.max(1, Math.round(totalSec / 60));
    const criticalCount = session.alerts.filter((a) => a.severity === 'alert').length;
    const riskStatus = deriveRiskStatus(avgForm, session.alerts.length, criticalCount);

    const label =
      session.activityType === 'custom' && session.customExerciseName.trim()
        ? session.customExerciseName.trim()
        : meta.label;

    const avgAsymmetryPct =
      session.repLogs.length > 0
        ? Math.round(
            session.repLogs.reduce((s, r) => s + r.asymmetryPct, 0) / session.repLogs.length
          )
        : session.asymmetryPct;

    const record: ActivityRecord = {
      id: `fg-live-${Date.now()}`,
      title: `${label} · ${session.mode === 'camera' ? 'Camera Coach' : 'Quick Session'}`,
      type: session.activityType,
      date: new Date().toISOString(),
      durationMin,
      durationSec: totalSec,
      calories: Math.max(8, Math.round(session.calories || durationMin * 6)),
      avgHeartRate: avgHr,
      maxHeartRate: Math.max(avgHr, session.maxHeartRate),
      formScore: avgForm,
      symmetryScore: session.symmetryScore,
      fatigueLevel: Math.max(
        1,
        Math.min(10, Math.round((session.fatigueIndex > 0 ? session.fatigueIndex / 10 : (100 - avgForm) / 6 + 3)))
      ),
      riskStatus,
      reps: isRepBased ? session.reps : undefined,
      depthScore:
        session.activityType === 'squats' || session.activityType === 'pushups'
          ? Math.min(99, Math.max(65, avgForm + 1))
          : undefined,
      posesCompleted: session.activityType === 'yoga' ? Math.max(1, session.posesCompleted || 1) : undefined,
      stabilityScore:
        session.activityType === 'yoga' || session.activityType === 'plank'
          ? Math.min(99, Math.max(68, session.symmetryScore))
          : undefined,
      mode: session.mode,
      avgAsymmetryPct,
      avgTempo: session.avgTempo !== '—' ? session.avgTempo : undefined,
      fatigueIndex: session.repLogs.length >= 2 ? session.fatigueIndex : undefined,
      repLogs: session.repLogs.length > 0 ? session.repLogs : undefined,
      snapshots: snapshotsRef.current.length > 0 ? snapshotsRef.current : undefined,
      jointMetrics: {
        knees: Math.round(session.jointMetrics.knees),
        spine: Math.round(session.jointMetrics.spine),
        hips: Math.round(session.jointMetrics.hips),
        shoulders: Math.round(session.jointMetrics.shoulders),
        ankles: Math.round(session.jointMetrics.ankles),
      },
      alerts: session.alerts,
      timeline:
        session.stream.length >= 2
          ? session.stream.slice(-16).map((pt, idx) => ({
              minute: idx,
              label: pt.label,
              formScore: pt.formScore,
              heartRate: pt.heartRate,
              fatigue: Number(
                Math.min(10, Math.max(1, 2 + (idx / Math.max(1, session.stream.length)) * 4.5)).toFixed(1)
              ),
            }))
          : [
              { minute: 0, label: '00:00', formScore: avgForm, heartRate: avgHr, fatigue: 2.5 },
              { minute: durationMin, label: formatTimer(totalSec), formScore: avgForm, heartRate: avgHr, fatigue: 4 },
            ],
      notes: `Logged via Live Session (${session.mode === 'camera' ? 'MediaPipe AI Camera Coach' : 'Quick Timer / Manual Counter'}). Duration: ${formatTimer(totalSec)}${isRepBased ? `, Reps: ${session.reps}` : ''}, Avg Form: ${avgForm}/100.`,
    };

    snapshotsRef.current = [];
    setSnapshotCount(0);
    onSaveSession(record);
    onReset();
    onNavigate('dashboard');
  };

  const badgeStyles =
    session.postureStatus === 'good'
      ? {
          wrap: 'bg-[#F2F5EF] border-[#CFD7C7] text-[#3D4C3A]',
          dot: 'bg-[#6E7D62]',
          icon: <CheckCircle2 className="w-4 h-4 text-[#6E7D62] stroke-[1.75] shrink-0" />,
        }
      : session.postureStatus === 'warning'
        ? {
            wrap: 'bg-[#FAF1E4] border-[#E9D4B6] text-[#9C6223]',
            dot: 'bg-[#C88338]',
            icon: <AlertTriangle className="w-4 h-4 text-[#C88338] stroke-[1.75] shrink-0" />,
          }
        : {
            wrap: 'bg-[#FBF3EE] border-[#E6C9BD] text-[#91462A]',
            dot: 'bg-[#B85A38]',
            icon: <ShieldAlert className="w-4 h-4 text-[#B85A38] stroke-[1.75] shrink-0" />,
          };

  return (
    <div className="space-y-6">
      {/* Activity & Mode Selector Card */}
      <section className="fg-card rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          {/* Exercise Selector */}
          <div className="space-y-2.5">
            <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
              Select Activity
            </div>
            <div className="flex flex-wrap gap-2">
              {LIVE_EXERCISE_TYPES.map((type) => {
                const m = ACTIVITY_META[type];
                const selected = session.activityType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={!isIdle}
                    onClick={() => {
                      repStageRef.current = 'neutral';
                      onSelectType(type);
                    }}
                    className={`min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-medium border transition-colors ${
                      selected
                        ? 'bg-[#2F3E32] border-[#2F3E32] text-[#FBF9F6]'
                        : 'bg-[#F5EFE6] border-[#E2D9CD] text-[#2B231D] hover:bg-[#ECE3D6]'
                    } ${!isIdle ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <ActivityIcon type={type} className="w-3.5 h-3.5 stroke-[1.75]" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {session.activityType === 'custom' && (
              <input
                type="text"
                value={session.customExerciseName}
                onChange={(e) => onCustomNameChange(e.target.value)}
                disabled={!isIdle}
                placeholder="Name your exercise (e.g., Reverse Lunges, Mobility)..."
                className="w-full sm:w-80 mt-1 px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38]"
              />
            )}
          </div>

          {/* Mode Toggle */}
          <div className="space-y-2.5">
            <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
              Session Mode
            </div>
            <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD]">
              <button
                type="button"
                onClick={() => onSelectMode('manual')}
                className={`min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  session.mode === 'manual'
                    ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                    : 'text-[#6B5E53] hover:text-[#2B231D]'
                }`}
              >
                <Timer className="w-3.5 h-3.5 stroke-[1.75]" />
                Quick Timer / Manual
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('camera')}
                className={`min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  session.mode === 'camera'
                    ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                    : 'text-[#6B5E53] hover:text-[#2B231D]'
                }`}
              >
                <Video className="w-3.5 h-3.5 stroke-[1.75]" />
                AI Camera Coach
              </button>
            </div>
          </div>
        </div>

        {/* Status Badge + Asymmetry Pill + Controls */}
        <div className="pt-4 border-t border-[#EDE7DE] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-[13px] font-medium ${badgeStyles.wrap}`}
            >
              {badgeStyles.icon}
              <span>{session.postureBadge}</span>
            </div>

            {session.asymmetryPct > 10 && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium ${
                  session.asymmetryPct > 16
                    ? 'bg-[#FBF3EE] border-[#E6C9BD] text-[#91462A]'
                    : 'bg-[#FAF1E4] border-[#E9D4B6] text-[#9C6223]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Asymmetry: {session.asymmetryPct}% L/R shift</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Hands-free Voice Coach Toggle (Web Speech API, rate-limited 4s) */}
            <button
              type="button"
              onClick={onToggleVoiceCoach}
              disabled={!voiceCoach.isSupported()}
              aria-pressed={session.voiceCoachEnabled}
              title={
                !voiceCoach.isSupported()
                  ? 'Web Speech API unavailable in this browser'
                  : session.voiceCoachEnabled
                    ? 'Disable hands-free Voice Coach'
                    : 'Enable calm, rate-limited Voice Coach (max 1 cue / 4s)'
              }
              className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                session.voiceCoachEnabled
                  ? 'bg-[#F2F5EF] border-[#CFD7C7] text-[#3D4C3A]'
                  : 'bg-[#F5EFE6] border-[#E2D9CD] text-[#6B5E53] hover:text-[#2B231D] hover:bg-[#ECE3D6]'
              }`}
            >
              {session.voiceCoachEnabled ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6E7D62] animate-pulse" />
                  <Mic className="w-3.5 h-3.5 text-[#6E7D62] stroke-[1.75]" />
                  <span>Voice Coach</span>
                </>
              ) : (
                <>
                  <MicOff className="w-3.5 h-3.5 text-[#8A7E72] stroke-[1.75]" />
                  <span>Voice Coach</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                session.audioEnabled
                  ? 'bg-[#F2F5EF] border-[#CFD7C7] text-[#3D4C3A]'
                  : 'bg-[#F5EFE6] border-[#E2D9CD] text-[#6B5E53] hover:text-[#2B231D]'
              }`}
              title={session.audioEnabled ? 'Mute audio cues' : 'Enable subtle audio cues'}
              aria-label="Toggle audio cues"
            >
              {session.audioEnabled ? <Volume2 className="w-4 h-4 stroke-[1.75]" /> : <VolumeX className="w-4 h-4 stroke-[1.75]" />}
            </button>

            {isIdle ? (
              <button
                type="button"
                onClick={() => {
                  if (session.mode === 'camera') {
                    void startCameraCoach();
                  } else {
                    onStart();
                  }
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] font-medium text-sm transition-colors cursor-pointer"
              >
                {session.mode === 'camera' ? (
                  <Camera className="w-4 h-4 stroke-[1.75]" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                {session.mode === 'camera' ? 'Start Camera Coach' : 'Start Session'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onPauseToggle}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-[#2B231D] font-medium text-sm cursor-pointer transition-colors"
                >
                  {isPaused ? (
                    <Play className="w-4 h-4 fill-current text-[#6E7D62]" />
                  ) : (
                    <Pause className="w-4 h-4 text-[#C88338] stroke-[1.75]" />
                  )}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={handleEndAndSave}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] font-medium text-sm cursor-pointer transition-colors"
                >
                  <Save className="w-4 h-4 stroke-[1.75]" />
                  End & Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCameraResources();
                    snapshotsRef.current = [];
                    setSnapshotCount(0);
                    onReset();
                  }}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F5EFE6] hover:bg-[#FBF3EE] border border-[#E2D9CD] hover:border-[#E6C9BD] text-[#6B5E53] hover:text-[#91462A] cursor-pointer transition-colors"
                  title="Reset session"
                  aria-label="Reset session"
                >
                  <RotateCcw className="w-4 h-4 stroke-[1.75]" />
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main Session Workspace Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Framed Camera Viewport OR Quick Timer Console */}
        <div className="xl:col-span-7 space-y-5">
          {session.mode === 'camera' ? (
            <div className="fg-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    MediaPipe PoseLandmarker
                  </p>
                  <h2 className="font-editorial text-xl font-medium text-[#2B231D] mt-0.5">
                    Camera Posture View
                  </h2>
                </div>
                <div className="font-mono text-xl font-semibold text-[#2B231D] tabular-nums">
                  {formatTimer(session.elapsedSec)}
                </div>
              </div>

              {/* Warm Natural Framed Viewport (portrait-friendly on mobile) */}
              <div className="p-2 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD]">
                <div className="relative rounded-lg overflow-hidden bg-[#EFE8DD] aspect-[3/4] sm:aspect-[16/10] max-h-[62vh] sm:max-h-none w-full flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`absolute inset-0 w-full h-full object-cover ${
                      facingMode === 'user' ? '-scale-x-100' : ''
                    } ${cameraState === 'active' ? 'opacity-95' : 'opacity-0'}`}
                  />
                  <canvas
                    ref={canvasRef}
                    className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                      facingMode === 'user' ? '-scale-x-100' : ''
                    }`}
                  />

                  {/* Flip Camera Button (accessible touch target ≥44px) */}
                  <button
                    type="button"
                    onClick={() => {
                      const next = facingMode === 'user' ? 'environment' : 'user';
                      if (cameraState === 'active') {
                        void startCameraCoach(next);
                      } else {
                        setFacingMode(next);
                      }
                    }}
                    className="absolute bottom-3 right-3 z-20 min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFFFFF]/92 hover:bg-[#FFFFFF] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] shadow-[0_2px_8px_rgba(43,36,29,0.12)] transition-colors cursor-pointer"
                    aria-label={`Flip camera (currently ${facingMode === 'user' ? 'front' : 'rear'})`}
                  >
                    <SwitchCamera className="w-4 h-4 text-[#B85A38] stroke-[1.75]" />
                    <span>{facingMode === 'user' ? 'Flip Camera' : 'Rear Cam'}</span>
                  </button>

                  {/* Soft Organic Top Overlay Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${badgeStyles.wrap}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${badgeStyles.dot} ${
                          poseDetected ? 'animate-pulse' : ''
                        }`}
                      />
                      {session.postureBadge}
                    </div>
                    {session.primaryAngleDeg !== null && (
                      <div className="px-3 py-1 rounded-full bg-[#FFFFFF]/92 border border-[#E2D9CD] text-xs font-mono text-[#2B231D] tabular-nums">
                        {session.primaryAngleLabel}:{' '}
                        <strong style={{ color: getScoreColor(session.formScore) }}>
                          {session.primaryAngleDeg}°
                        </strong>
                      </div>
                    )}
                  </div>

                  {cameraState !== 'active' && (
                    <div className="relative z-10 p-6 text-center max-w-sm space-y-3">
                      {cameraState === 'loading' ? (
                        <>
                          <Loader2 className="w-8 h-8 text-[#B85A38] animate-spin mx-auto" />
                          <p className="font-editorial text-lg font-medium text-[#2B231D]">
                            Preparing camera coach…
                          </p>
                          <p className="text-xs text-[#6B5E53]">{cameraMessage}</p>
                        </>
                      ) : cameraState === 'error' ? (
                        <>
                          <CameraOff className="w-9 h-9 text-[#B85A38] stroke-[1.6] mx-auto" />
                          <p className="font-editorial text-lg font-medium text-[#2B231D]">
                            Webcam unavailable
                          </p>
                          <p className="text-xs text-[#6B5E53] leading-relaxed">{cameraMessage}</p>
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void startCameraCoach()}
                              className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] hover:bg-[#FBF9F6] cursor-pointer"
                            >
                              Retry Camera
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectMode('manual')}
                              className="px-3.5 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-xs font-medium text-[#FBF9F6] cursor-pointer"
                            >
                              Switch to Quick Timer
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] flex items-center justify-center mx-auto text-[#2F3E32]">
                            <Camera className="w-6 h-6 stroke-[1.6]" />
                          </div>
                          <p className="font-editorial text-xl font-medium text-[#2B231D]">
                            Private, on-device coaching
                          </p>
                          <p className="text-xs text-[#6B5E53] leading-relaxed">
                            Runs locally with{' '}
                            <span className="font-mono text-[#2F3E32]">@mediapipe/tasks-vision</span>.
                            Your video feed is never uploaded or stored.
                          </p>
                          <button
                            type="button"
                            onClick={() => void startCameraCoach()}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs sm:text-sm font-medium cursor-pointer transition-colors"
                          >
                            <Camera className="w-4 h-4 stroke-[1.75]" />
                            Enable Webcam
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {cameraState === 'active' && (
                    <div className="absolute bottom-3 left-3 right-36 flex flex-wrap items-center gap-2 z-10 pointer-events-none text-[11px] font-mono">
                      <span className="px-2.5 py-1 rounded-full bg-[#FFFFFF]/92 border border-[#E2D9CD] text-[#2B231D]">
                        {poseDetected ? 'Pose locked' : 'Step into frame'}
                        {snapshotCount > 0 ? ` · ${snapshotCount}/${MAX_SNAPSHOTS_PER_SESSION} snaps` : ''}
                      </span>
                      {session.secondaryAngleDeg !== null && (
                        <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-[#FFFFFF]/92 border border-[#E2D9CD] text-[#2B231D] tabular-nums">
                          {session.secondaryAngleLabel}: {session.secondaryAngleDeg}°
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-[#6B5E53] leading-relaxed">
                <strong className="font-semibold text-[#2B231D]">Coaching cue:</strong>{' '}
                {session.postureCue}
              </p>
            </div>
          ) : (
            /* Tactile Quick Timer / Manual Counter Console */
            <div className="fg-card rounded-xl p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-6">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5EFE6] border border-[#E2D9CD] text-[10px] tracking-wider uppercase font-semibold text-[#6B5E53]">
                  <Timer className="w-3 h-3 text-[#B85A38]" />
                  Quick Timer &amp; Counter
                </span>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#2B231D] pt-1">
                  {session.activityType === 'custom' && session.customExerciseName.trim()
                    ? session.customExerciseName
                    : meta.label}
                </h2>
              </div>

              {/* Editorial Stopwatch Readout */}
              <div className="font-editorial text-6xl sm:text-[76px] font-medium tracking-tight text-[#2B231D] tabular-nums leading-none">
                {formatTimer(session.elapsedSec)}
              </div>

              {isRepBased ? (
                <div className="w-full max-w-sm space-y-2.5">
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => onAdjustReps(-1)}
                      disabled={session.reps === 0}
                      className="w-12 h-12 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-[#2B231D] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors"
                      aria-label="Decrement rep"
                    >
                      <Minus className="w-5 h-5 stroke-[1.75]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isIdle) onStart();
                        onAdjustReps(1);
                      }}
                      className="flex-1 h-20 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] flex flex-col items-center justify-center gap-0.5 transition-all active:scale-[0.99] cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 font-editorial text-3xl font-medium tabular-nums">
                        <Plus className="w-5 h-5 stroke-[2]" />
                        {session.reps}
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FBF9F6]/85">
                        Tap to count rep · Space
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-4 py-3 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD] text-xs text-[#6B5E53] max-w-sm">
                  Tracking hold duration automatically. Maintain steady breathing and a neutral spine.
                </div>
              )}

              {/* Manual Posture Check Toggle */}
              <div className="space-y-2 pt-3 border-t border-[#F0EAE0] w-full max-w-md">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Self-Check Posture Cue
                </div>
                <div className="inline-flex flex-wrap justify-center gap-1.5 p-1 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD]">
                  <button
                    type="button"
                    onClick={() => onSetManualFormPreset('good')}
                    className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      session.manualFormPreset === 'good'
                        ? 'bg-[#F2F5EF] text-[#3D4C3A] border border-[#CFD7C7]'
                        : 'text-[#6B5E53] hover:text-[#2B231D] border border-transparent'
                    }`}
                  >
                    Good Form
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetManualFormPreset('warn')}
                    className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      session.manualFormPreset === 'warn'
                        ? 'bg-[#FBF3EE] text-[#91462A] border border-[#E6C9BD]'
                        : 'text-[#6B5E53] hover:text-[#2B231D] border border-transparent'
                    }`}
                  >
                    Keep Back Straight / Lower Hips
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Live Form Score Trend Chart */}
          <div className="fg-card rounded-xl p-5">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#F0EAE0]">
              <div>
                <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Live Telemetry
                </p>
                <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                  Form Score Trend
                </h3>
              </div>
              <span className={`font-editorial text-xl font-medium tabular-nums ${getScoreTextClass(session.formScore)}`}>
                {session.formScore} <span className="text-xs font-sans text-[#968677]">/ 100</span>
              </span>
            </div>
            <div className="h-[185px] w-full">
              {session.stream.length < 2 ? (
                <div className="h-full rounded-xl border border-dashed border-[#E2D9CD] bg-[#FBF9F6] flex items-center justify-center text-xs text-[#968677]">
                  Start the session to record live alignment stability.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={session.stream.slice(-30)} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="liveRustGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B85A38" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#B85A38" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0EAE0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#968677', fontSize: 10 }} axisLine={{ stroke: '#EDE7DE' }} tickLine={false} />
                    <YAxis domain={[40, 100]} tick={{ fill: '#968677', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <ReferenceLine y={72} stroke="#B85A38" strokeDasharray="3 3" strokeOpacity={0.45} />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="rounded-xl bg-[#FFFFFF] border border-[#E2D9CD] px-3 py-1.5 text-xs tabular-nums shadow-[0_6px_16px_-4px_rgba(43,36,29,0.12)]">
                            <div className="text-[#968677] font-mono">{label}</div>
                            <div className="text-[#91462A] font-semibold">Form: {row.formScore}</div>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="formScore"
                      stroke="#B85A38"
                      strokeWidth={2}
                      fill="url(#liveRustGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Right: Score Ring + Joint Breakdown + Posture Cues */}
        <div className="xl:col-span-5 space-y-5">
          <div className="fg-card rounded-xl p-5 flex items-center gap-5">
            <ScoreRing
              score={session.formScore}
              size={114}
              strokeWidth={8}
              label="Form"
              sublabel={
                session.postureStatus === 'good'
                  ? 'Optimal'
                  : session.postureStatus === 'warning'
                    ? 'Caution'
                    : 'Alert'
              }
            />
            <div className="flex-1 grid grid-cols-2 gap-2.5">
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  {isRepBased ? 'Reps' : 'Elapsed'}
                </div>
                <div className="font-editorial text-2xl font-medium text-[#2B231D] tabular-nums mt-0.5 leading-tight">
                  {isRepBased ? session.reps : formatTimer(session.elapsedSec)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-3">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677] flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#C88338]" /> kcal
                </div>
                <div className="font-editorial text-2xl font-medium text-[#2B231D] tabular-nums mt-0.5 leading-tight">
                  {Math.round(session.calories)}
                </div>
              </div>
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] px-3 py-2 col-span-2 flex items-center justify-between text-xs">
                <span className="text-[#6B5E53]">Left / right symmetry</span>
                <span className={`font-mono font-semibold tabular-nums ${getScoreTextClass(session.symmetryScore)}`}>
                  {session.symmetryScore}%
                </span>
              </div>
            </div>
          </div>

          {/* Biomechanical Analysis Card: L/R Asymmetry, Tempo & Fatigue Index */}
          <div className="fg-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0EAE0]">
              <div>
                <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Biomechanical Engine
                </p>
                <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                  Tempo, Asymmetry &amp; Fatigue
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-[#F5EFE6] border border-[#E2D9CD] text-[#6B5E53]">
                {session.tempoPhase === 'ready' ? 'Ready' : session.tempoPhase}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-2.5">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  L / R Diff
                </div>
                <div
                  className={`font-editorial text-xl font-medium tabular-nums mt-0.5 leading-tight ${
                    session.asymmetryPct > 10 ? 'text-[#9C6223]' : 'text-[#4D5A43]'
                  }`}
                >
                  {session.asymmetryPct}%
                </div>
                <div className="text-[10px] font-mono text-[#968677] mt-0.5 truncate">
                  {session.leftAngleDeg !== null && session.rightAngleDeg !== null
                    ? `${session.leftAngleDeg}° / ${session.rightAngleDeg}°`
                    : '— / —'}
                </div>
              </div>

              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-2.5">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Avg Tempo
                </div>
                <div className="font-mono text-[11px] font-semibold text-[#2B231D] tabular-nums mt-1.5 leading-tight">
                  {session.avgTempo}
                </div>
                <div className="text-[10px] text-[#968677] mt-1">Ecc / P / Con</div>
              </div>

              <div className="rounded-lg bg-[#FBF9F6] border border-[#EDE7DE] p-2.5">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Fatigue Idx
                </div>
                <div
                  className={`font-editorial text-xl font-medium tabular-nums mt-0.5 leading-tight ${
                    session.fatigueIndex >= 60
                      ? 'text-[#B85A38]'
                      : session.fatigueIndex >= 35
                        ? 'text-[#9C6223]'
                        : 'text-[#4D5A43]'
                  }`}
                >
                  {session.repLogs.length >= 2 ? session.fatigueIndex : '—'}
                </div>
                <div className="text-[10px] text-[#968677] mt-0.5 truncate">Last 3 vs 1st 3</div>
              </div>
            </div>

            {session.repLogs.length > 0 && (
              <div className="pt-2 border-t border-[#F0EAE0] space-y-1.5">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Recent Reps
                </div>
                <div className="space-y-1">
                  {session.repLogs.slice(-3).reverse().map((r) => (
                    <div
                      key={r.rep}
                      className="flex items-center justify-between text-[11px] font-mono bg-[#FBF9F6] border border-[#EDE7DE] rounded-lg px-2.5 py-1.5 tabular-nums"
                    >
                      <span className="text-[#2B231D] font-semibold">Rep #{r.rep}</span>
                      <span className="text-[#6B5E53]">
                        {r.eccentricSec}s / {r.pauseSec}s / {r.concentricSec}s
                      </span>
                      <span className={r.asymmetryPct > 10 ? 'text-[#9C6223] font-semibold' : 'text-[#4D5A43]'}>
                        {r.asymmetryPct}% diff
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Joint Telemetry */}
          <div className="fg-card rounded-xl p-5">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#F0EAE0]">
              <h3 className="font-editorial text-lg font-medium text-[#2B231D]">Joint Alignment</h3>
              <span className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                5 Zones
              </span>
            </div>
            <div className="space-y-3">
              {ALL_JOINTS.map((joint) => {
                const score = Math.round(session.jointMetrics[joint]);
                return (
                  <div key={joint} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#2B231D]">{JOINT_LABELS[joint]}</span>
                      <span className={`font-mono font-medium tabular-nums ${getScoreTextClass(score)}`}>
                        {score}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F0EAE0] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${getScoreBarClass(score)}`}
                        style={{ width: `${Math.max(8, Math.min(100, score))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Posture Cues Log */}
          <div className="fg-card rounded-xl p-5 flex flex-col max-h-[275px]">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#F0EAE0]">
              <h3 className="font-editorial text-lg font-medium text-[#2B231D]">Posture Cues</h3>
              <span className="text-[11px] font-mono text-[#968677] tabular-nums">
                {session.alerts.length} note{session.alerts.length === 1 ? '' : 's'}
              </span>
            </div>

            {session.alerts.length === 0 ? (
              <div className="py-5 text-center text-xs text-[#6B5E53] flex flex-col items-center gap-1.5">
                <CheckCircle2 className="w-6 h-6 text-[#6E7D62] stroke-[1.6]" />
                <span>Good Form — no posture adjustments flagged yet.</span>
              </div>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1">
                {session.alerts.map((al) => {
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
                      <div className="flex items-center justify-between mb-1">
                        <span className={`font-semibold ${isCrit ? 'text-[#91462A]' : 'text-[#9C6223]'}`}>
                          {JOINT_LABELS[al.joint]}
                        </span>
                        <span className="font-mono text-[10px] text-[#968677] tabular-nums">
                          {formatTimer(al.timestampSec)}
                        </span>
                      </div>
                      <p className="text-[#2B231D] font-medium">{al.message}</p>
                      <p className="text-[11px] text-[#6B5E53] mt-0.5">{al.cue}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
