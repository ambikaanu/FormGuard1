export type ActivityType =
  | 'running'
  | 'squats'
  | 'yoga'
  | 'cycling'
  | 'pushups'
  | 'plank'
  | 'custom';

export type LiveExerciseType = 'squats' | 'pushups' | 'plank' | 'yoga' | 'custom';

export type RiskStatus = 'optimal' | 'caution' | 'alert';

export type NavView = 'dashboard' | 'live' | 'workouts' | 'log' | 'faq';

export type WorkoutPhase = 'Warm-up' | 'Main Circuit' | 'Cool-down';

export type WorkoutLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type WorkoutEquipment = 'Bodyweight Only' | 'Dumbbells' | 'Resistance Bands';

export interface WorkoutExercise {
  id: string;
  name: string;
  phase: WorkoutPhase;
  mappedType: LiveExerciseType;
  sets: number;
  repsOrTime: string;
  restSec: number;
  formCue: string;
}

export interface WorkoutPlan {
  id: string;
  title: string;
  goalLabel: string;
  level: WorkoutLevel;
  durationMin: number;
  equipment: WorkoutEquipment;
  exercises: WorkoutExercise[];
  createdAt: string;
  isCustom?: boolean;
}

export type JointKey = 'knees' | 'spine' | 'hips' | 'shoulders' | 'ankles';

export interface JointMetrics {
  knees: number;
  spine: number;
  hips: number;
  shoulders: number;
  ankles: number;
}

export interface FormAlert {
  id: string;
  timestampSec: number;
  joint: JointKey;
  severity: 'warning' | 'alert';
  message: string;
  cue: string;
}

export interface TimelinePoint {
  minute: number;
  label: string;
  formScore: number;
  heartRate: number;
  fatigue: number;
}

export interface RepBiomechanics {
  rep: number;
  minAngle: number;
  maxAngle: number;
  leftAngle: number;
  rightAngle: number;
  asymmetryPct: number;
  eccentricSec: number;
  pauseSec: number;
  concentricSec: number;
  totalSec: number;
  formScore: number;
}

export interface FormSnapshot {
  id: string;
  rep: number;
  timestampSec: number;
  dataUrl: string; // Lightweight ~400px-wide JPEG data URL
  triggerMetric: string;
  cue: string;
  formScore: number;
  asymmetryPct: number;
}

export interface ActivityRecord {
  id: string;
  title: string;
  type: ActivityType;
  date: string; // ISO string
  durationMin: number;
  durationSec?: number;
  calories: number;
  avgHeartRate: number;
  maxHeartRate: number;
  formScore: number; // 0-100
  symmetryScore: number; // 0-100
  fatigueLevel: number; // 1-10
  riskStatus: RiskStatus;
  distanceKm?: number;
  cadence?: number;
  avgPowerW?: number;
  reps?: number;
  depthScore?: number;
  posesCompleted?: number;
  stabilityScore?: number;
  mode?: 'manual' | 'camera';
  avgAsymmetryPct?: number;
  avgTempo?: string; // e.g. "2.1s / 0.4s / 1.2s"
  fatigueIndex?: number; // 0-100 based on last 3 vs first 3 rep speed
  repLogs?: RepBiomechanics[];
  snapshots?: FormSnapshot[];
  jointMetrics: JointMetrics;
  alerts: FormAlert[];
  timeline: TimelinePoint[];
  notes: string;
}

export interface ActivityMeta {
  id: ActivityType;
  label: string;
  shortLabel: string;
  color: string;
  accentClass: string;
  bgClass: string;
  borderClass: string;
  description: string;
  primaryUnitLabel: string;
  secondaryUnitLabel: string;
}

export const ACTIVITY_META: Record<ActivityType, ActivityMeta> = {
  running: {
    id: 'running',
    label: 'Running',
    shortLabel: 'Run',
    color: '#6E7D62', // Sage / Olive
    accentClass: 'text-[#4D5A43]',
    bgClass: 'bg-[#EFF2EC]',
    borderClass: 'border-[#CFD7C7]',
    description: 'Stride cadence, heel strike & hip drop analysis',
    primaryUnitLabel: 'Cadence',
    secondaryUnitLabel: 'Distance',
  },
  squats: {
    id: 'squats',
    label: 'Squats',
    shortLabel: 'Squat',
    color: '#2F3E32', // Deep Forest
    accentClass: 'text-[#2F3E32]',
    bgClass: 'bg-[#EAEFE9]',
    borderClass: 'border-[#C9D2C8]',
    description: 'Knee angle depth, valgus & neutral spine tracking',
    primaryUnitLabel: 'Reps',
    secondaryUnitLabel: 'Depth',
  },
  pushups: {
    id: 'pushups',
    label: 'Push-ups',
    shortLabel: 'Push-up',
    color: '#B85A38', // Muted Terracotta / Rust
    accentClass: 'text-[#9A4729]',
    bgClass: 'bg-[#F8ECE7]',
    borderClass: 'border-[#E6C9BD]',
    description: 'Elbow flexion rep counting & straight-back hip check',
    primaryUnitLabel: 'Reps',
    secondaryUnitLabel: 'Body Line',
  },
  plank: {
    id: 'plank',
    label: 'Plank',
    shortLabel: 'Plank',
    color: '#5B7A72', // Muted Eucalyptus
    accentClass: 'text-[#446058]',
    bgClass: 'bg-[#EDF2F0]',
    borderClass: 'border-[#C8D6D1]',
    description: 'Isometric core alignment & hip sag detection',
    primaryUnitLabel: 'Hold Time',
    secondaryUnitLabel: 'Stability',
  },
  yoga: {
    id: 'yoga',
    label: 'Yoga Flow',
    shortLabel: 'Yoga',
    color: '#C88338', // Warm Ochre / Amber
    accentClass: 'text-[#9C6223]',
    bgClass: 'bg-[#FAF1E4]',
    borderClass: 'border-[#E9D4B6]',
    description: 'Balance stability, shoulder alignment & flow holds',
    primaryUnitLabel: 'Poses',
    secondaryUnitLabel: 'Stability',
  },
  cycling: {
    id: 'cycling',
    label: 'Cycling',
    shortLabel: 'Cycle',
    color: '#9B6B4F', // Burnished Clay
    accentClass: 'text-[#7A5139]',
    bgClass: 'bg-[#F4ECE7]',
    borderClass: 'border-[#DFCEC3]',
    description: 'Pedal symmetry, RPM smoothing & torso posture',
    primaryUnitLabel: 'RPM',
    secondaryUnitLabel: 'Power',
  },
  custom: {
    id: 'custom',
    label: 'Custom',
    shortLabel: 'Custom',
    color: '#8A7E72', // Warm Stone
    accentClass: 'text-[#5C5248]',
    bgClass: 'bg-[#F3EFE9]',
    borderClass: 'border-[#DCD4C8]',
    description: 'Custom exercise with full-body skeleton tracking',
    primaryUnitLabel: 'Reps',
    secondaryUnitLabel: 'Alignment',
  },
};

export const JOINT_LABELS: Record<JointKey, string> = {
  knees: 'Knees',
  spine: 'Spine',
  hips: 'Hips',
  shoulders: 'Shoulders',
  ankles: 'Ankles',
};

export const ALL_ACTIVITY_TYPES: ActivityType[] = [
  'running',
  'squats',
  'yoga',
  'cycling',
  'pushups',
  'plank',
  'custom',
];

export const LIVE_EXERCISE_TYPES: LiveExerciseType[] = [
  'squats',
  'pushups',
  'plank',
  'yoga',
  'custom',
];

export const ALL_JOINTS: JointKey[] = ['knees', 'spine', 'hips', 'shoulders', 'ankles'];
