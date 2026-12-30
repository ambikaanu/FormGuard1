import type { ActivityRecord, ActivityType, FormAlert, JointKey, JointMetrics, TimelinePoint } from '../types';
import { deriveRiskStatus } from '../utils/format';

export const STORAGE_KEY = 'formguard_activities_v1';

interface SeedSession {
  daysAgo: number;
  hour: number;
  minute: number;
  type: ActivityType;
  title: string;
  durationMin: number;
  calories: number;
  avgHeartRate: number;
  maxHeartRate: number;
  formScore: number;
  symmetryScore: number;
  fatigueLevel: number;
  distanceKm?: number;
  cadence?: number;
  avgPowerW?: number;
  reps?: number;
  depthScore?: number;
  posesCompleted?: number;
  stabilityScore?: number;
  jointMetrics: JointMetrics;
  alerts: Array<{
    timestampSec: number;
    joint: JointKey;
    severity: 'warning' | 'alert';
    message: string;
    cue: string;
  }>;
  notes: string;
}

// Deterministic pseudo-random helper so initial load always looks crisp and repeatable
function pseudoNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function generateTimeline(
  durationMin: number,
  targetForm: number,
  avgHr: number,
  maxHr: number,
  fatigueLevel: number,
  seedOffset: number,
  hasLateDrop: boolean
): TimelinePoint[] {
  const segments = Math.max(8, Math.min(16, Math.round(durationMin / 3)));
  const points: TimelinePoint[] = [];

  for (let i = 0; i <= segments; i++) {
    const progress = i / segments;
    const min = Math.round(progress * durationMin);
    const n1 = (pseudoNoise(seedOffset + i * 3.1) - 0.5) * 6;
    const n2 = (pseudoNoise(seedOffset + i * 7.7) - 0.5) * 8;

    const warmupBoost = progress < 0.2 ? 3 : 0;
    const fatigueDrift = hasLateDrop ? progress * progress * 14 : progress * fatigueLevel * 0.85;
    const rawForm = targetForm + 3 + warmupBoost - fatigueDrift + n1;
    const formScore = Math.max(52, Math.min(99, Math.round(rawForm)));

    const hrCurve = Math.sin(Math.min(1, progress * 1.15) * Math.PI * 0.65);
    const rawHr = avgHr - 18 + hrCurve * (maxHr - avgHr + 16) + n2;
    const heartRate = Math.max(78, Math.min(maxHr + 2, Math.round(rawHr)));

    const fatigue = Math.max(
      1,
      Math.min(10, Number((1.4 + progress * (fatigueLevel - 1.1) + n1 * 0.08).toFixed(1)))
    );

    points.push({
      minute: min,
      label: `${min}m`,
      formScore,
      heartRate,
      fatigue,
    });
  }

  return points;
}

const SEED_SESSIONS: SeedSession[] = [
  // Day 13 (oldest of 14-day window)
  {
    daysAgo: 13,
    hour: 7,
    minute: 15,
    type: 'running',
    title: 'Morning Base Run',
    durationMin: 36,
    calories: 412,
    avgHeartRate: 144,
    maxHeartRate: 162,
    formScore: 84,
    symmetryScore: 91,
    fatigueLevel: 5,
    distanceKm: 6.1,
    cadence: 172,
    jointMetrics: { knees: 82, spine: 88, hips: 80, shoulders: 86, ankles: 84 },
    alerts: [
      {
        timestampSec: 1680,
        joint: 'hips',
        severity: 'warning',
        message: 'Mild right hip drop late in kilometer 5',
        cue: 'Engage glute medius on mid-stance and shorten stride slightly.',
      },
    ],
    notes: 'Solid aerobic opener. Felt slightly tight in the right hip flexors after 25 minutes.',
  },
  // Day 12
  {
    daysAgo: 12,
    hour: 18,
    minute: 10,
    type: 'squats',
    title: 'Lower Body Strength — Back Squats',
    durationMin: 42,
    calories: 325,
    avgHeartRate: 128,
    maxHeartRate: 156,
    formScore: 79,
    symmetryScore: 86,
    fatigueLevel: 7,
    reps: 68,
    depthScore: 88,
    jointMetrics: { knees: 72, spine: 81, hips: 82, shoulders: 83, ankles: 77 },
    alerts: [
      {
        timestampSec: 1340,
        joint: 'knees',
        severity: 'warning',
        message: 'Left knee valgus inward drift on set 4',
        cue: 'Screw feet outward into the floor and cue knees over mid-toe.',
      },
      {
        timestampSec: 2110,
        joint: 'spine',
        severity: 'warning',
        message: 'Forward chest collapse on final 3 heavy reps',
        cue: 'Re-brace core deeply before descent and keep gaze slightly ahead.',
      },
    ],
    notes: 'Worked up to 4x8 working sets. Depth was consistent, knee tracking drifted under fatigue.',
  },
  // Day 11
  {
    daysAgo: 11,
    hour: 7,
    minute: 30,
    type: 'yoga',
    title: 'Mobility & Hip Opener Flow',
    durationMin: 30,
    calories: 118,
    avgHeartRate: 98,
    maxHeartRate: 118,
    formScore: 92,
    symmetryScore: 95,
    fatigueLevel: 2,
    posesCompleted: 14,
    stabilityScore: 93,
    jointMetrics: { knees: 94, spine: 93, hips: 89, shoulders: 92, ankles: 91 },
    alerts: [],
    notes: 'Restorative sequence focused on pigeon, lizard lunge, and thoracic rotations. Zero strain.',
  },
  // Day 10
  {
    daysAgo: 10,
    hour: 17,
    minute: 45,
    type: 'cycling',
    title: 'Indoor Tempo Ride',
    durationMin: 48,
    calories: 518,
    avgHeartRate: 151,
    maxHeartRate: 174,
    formScore: 87,
    symmetryScore: 93,
    fatigueLevel: 6,
    distanceKm: 23.4,
    cadence: 89,
    avgPowerW: 214,
    jointMetrics: { knees: 89, spine: 84, hips: 88, shoulders: 86, ankles: 90 },
    alerts: [
      {
        timestampSec: 2240,
        joint: 'spine',
        severity: 'warning',
        message: 'Rounded lower back during final threshold block',
        cue: 'Hinge cleanly from the pelvis and soften grip on the hoods.',
      },
    ],
    notes: 'Smooth pedal stroke above 88 RPM. Good left/right balance throughout.',
  },
  // Day 9
  {
    daysAgo: 9,
    hour: 6,
    minute: 50,
    type: 'running',
    title: 'Progression Threshold Run',
    durationMin: 44,
    calories: 528,
    avgHeartRate: 159,
    maxHeartRate: 181,
    formScore: 69,
    symmetryScore: 79,
    fatigueLevel: 8,
    distanceKm: 8.2,
    cadence: 176,
    jointMetrics: { knees: 66, spine: 74, hips: 64, shoulders: 76, ankles: 65 },
    alerts: [
      {
        timestampSec: 1520,
        joint: 'ankles',
        severity: 'warning',
        message: 'Heavy heel-strike braking impulse detected',
        cue: 'Increase cadence by 4–5 spm to land closer beneath your center of mass.',
      },
      {
        timestampSec: 2180,
        joint: 'knees',
        severity: 'alert',
        message: 'High peak knee loading (+18% above baseline) on descent',
        cue: 'Back off tempo pace and maintain softer knee flexion on impact.',
      },
      {
        timestampSec: 2450,
        joint: 'hips',
        severity: 'alert',
        message: 'Left/right pelvic drop asymmetry exceeded 4.8%',
        cue: 'Schedule single-leg stability drills before next hard run.',
      },
    ],
    notes: 'Pushed final 3 km uphill too fast on tired legs. FormGuard flagged loading spike on right knee.',
  },
  // Day 8
  {
    daysAgo: 8,
    hour: 8,
    minute: 0,
    type: 'yoga',
    title: 'Active Recovery Vinyasa',
    durationMin: 35,
    calories: 136,
    avgHeartRate: 96,
    maxHeartRate: 114,
    formScore: 94,
    symmetryScore: 96,
    fatigueLevel: 2,
    posesCompleted: 16,
    stabilityScore: 95,
    jointMetrics: { knees: 95, spine: 96, hips: 92, shoulders: 93, ankles: 94 },
    alerts: [],
    notes: 'Gentle decompression after threshold run. Knee felt calm and mobile.',
  },
  {
    daysAgo: 8,
    hour: 18,
    minute: 20,
    type: 'squats',
    title: 'Tempo Goblet Squats',
    durationMin: 28,
    calories: 214,
    avgHeartRate: 119,
    maxHeartRate: 141,
    formScore: 88,
    symmetryScore: 92,
    fatigueLevel: 4,
    reps: 54,
    depthScore: 94,
    jointMetrics: { knees: 86, spine: 91, hips: 89, shoulders: 87, ankles: 88 },
    alerts: [],
    notes: '3-1-1 tempo focusing on knee tracking and upright torso. Huge improvement vs. last session.',
  },
  // Day 7
  {
    daysAgo: 7,
    hour: 9,
    minute: 10,
    type: 'cycling',
    title: 'Weekend Endurance Ride',
    durationMin: 72,
    calories: 742,
    avgHeartRate: 143,
    maxHeartRate: 168,
    formScore: 85,
    symmetryScore: 90,
    fatigueLevel: 7,
    distanceKm: 35.8,
    cadence: 86,
    avgPowerW: 198,
    jointMetrics: { knees: 86, spine: 82, hips: 85, shoulders: 79, ankles: 90 },
    alerts: [
      {
        timestampSec: 3410,
        joint: 'shoulders',
        severity: 'warning',
        message: 'Elevated upper trap tension past 55 min mark',
        cue: 'Drop shoulders away from ears and alternate hand positions every 5 minutes.',
      },
    ],
    notes: 'Long Zone 2 loop with gentle rolling climbs. Minor shoulder fatigue late in ride.',
  },
  // Day 6
  {
    daysAgo: 6,
    hour: 7,
    minute: 40,
    type: 'running',
    title: 'Easy Recovery Jog',
    durationMin: 30,
    calories: 328,
    avgHeartRate: 136,
    maxHeartRate: 150,
    formScore: 90,
    symmetryScore: 94,
    fatigueLevel: 3,
    distanceKm: 5.0,
    cadence: 174,
    jointMetrics: { knees: 91, spine: 90, hips: 89, shoulders: 92, ankles: 88 },
    alerts: [],
    notes: 'Kept pace conversational. Light midfoot landings and balanced stride throughout.',
  },
  // Day 5
  {
    daysAgo: 5,
    hour: 17,
    minute: 50,
    type: 'squats',
    title: 'Heavy Barbell Squat Session',
    durationMin: 46,
    calories: 378,
    avgHeartRate: 137,
    maxHeartRate: 169,
    formScore: 71,
    symmetryScore: 82,
    fatigueLevel: 9,
    reps: 72,
    depthScore: 83,
    jointMetrics: { knees: 65, spine: 68, hips: 74, shoulders: 79, ankles: 70 },
    alerts: [
      {
        timestampSec: 1640,
        joint: 'spine',
        severity: 'alert',
        message: 'Lumbar flexion spike detected on bottom of rep 6',
        cue: 'Stop chasing extra depth past neutral pelvis; reinforce intra-abdominal brace.',
      },
      {
        timestampSec: 2150,
        joint: 'knees',
        severity: 'alert',
        message: 'Bilateral knee cave during explosive ascent',
        cue: 'Reduce working weight by 10% and drive knees outward against imaginary band.',
      },
      {
        timestampSec: 2490,
        joint: 'ankles',
        severity: 'warning',
        message: 'Heel lift detected on left foot under fatigue',
        cue: 'Work on ankle dorsiflexion mobility before next heavy squat day.',
      },
    ],
    notes: 'Hit new 5RM attempt but form deteriorated sharply on final two sets. Good catch from alerts.',
  },
  // Day 4
  {
    daysAgo: 4,
    hour: 7,
    minute: 20,
    type: 'yoga',
    title: 'Balance & Core Stability Flow',
    durationMin: 38,
    calories: 168,
    avgHeartRate: 108,
    maxHeartRate: 130,
    formScore: 93,
    symmetryScore: 94,
    fatigueLevel: 3,
    posesCompleted: 18,
    stabilityScore: 92,
    jointMetrics: { knees: 93, spine: 95, hips: 91, shoulders: 91, ankles: 92 },
    alerts: [],
    notes: 'Warrior III and crow holds felt rock solid. Focused on slow nasal breathing.',
  },
  {
    daysAgo: 4,
    hour: 18,
    minute: 15,
    type: 'cycling',
    title: 'VO2 Max Interval Spin',
    durationMin: 34,
    calories: 405,
    avgHeartRate: 162,
    maxHeartRate: 184,
    formScore: 81,
    symmetryScore: 87,
    fatigueLevel: 8,
    distanceKm: 16.9,
    cadence: 95,
    avgPowerW: 248,
    jointMetrics: { knees: 82, spine: 77, hips: 80, shoulders: 81, ankles: 86 },
    alerts: [
      {
        timestampSec: 1290,
        joint: 'hips',
        severity: 'warning',
        message: 'Saddle rocking detected during 400W surge',
        cue: 'Stabilize core and pull slightly smoother across the top of the pedal circle.',
      },
      {
        timestampSec: 1710,
        joint: 'spine',
        severity: 'warning',
        message: 'Neck hyperextension during final interval',
        cue: 'Keep eyes focused 2 meters ahead to maintain neutral cervical spine.',
      },
    ],
    notes: '5x3m intervals at high output. Power hit target; slight rocking on final effort.',
  },
  // Day 3
  {
    daysAgo: 3,
    hour: 6,
    minute: 45,
    type: 'running',
    title: 'Cadence Drills & Strides',
    durationMin: 38,
    calories: 446,
    avgHeartRate: 149,
    maxHeartRate: 171,
    formScore: 91,
    symmetryScore: 95,
    fatigueLevel: 4,
    distanceKm: 6.8,
    cadence: 180,
    jointMetrics: { knees: 90, spine: 92, hips: 90, shoulders: 93, ankles: 89 },
    alerts: [],
    notes: 'Hit target 180 spm cadence cleanly. Ground contact time felt crisp and springy.',
  },
  // Day 2
  {
    daysAgo: 2,
    hour: 18,
    minute: 0,
    type: 'squats',
    title: 'Paused Front Squats',
    durationMin: 36,
    calories: 292,
    avgHeartRate: 130,
    maxHeartRate: 152,
    formScore: 86,
    symmetryScore: 91,
    fatigueLevel: 5,
    reps: 60,
    depthScore: 91,
    jointMetrics: { knees: 84, spine: 89, hips: 88, shoulders: 83, ankles: 85 },
    alerts: [
      {
        timestampSec: 1620,
        joint: 'shoulders',
        severity: 'warning',
        message: 'Right elbow dipped slightly on rep 5 of set 4',
        cue: 'Keep upper back tall and elbows driving forward out of the hole.',
      },
    ],
    notes: 'Deloaded weight by 12% and paused 2s at bottom. Spine stayed completely neutral.',
  },
  {
    daysAgo: 2,
    hour: 20,
    minute: 10,
    type: 'yoga',
    title: 'Evening Spine Decompression',
    durationMin: 22,
    calories: 82,
    avgHeartRate: 88,
    maxHeartRate: 102,
    formScore: 96,
    symmetryScore: 97,
    fatigueLevel: 1,
    posesCompleted: 11,
    stabilityScore: 96,
    jointMetrics: { knees: 96, spine: 98, hips: 95, shoulders: 96, ankles: 95 },
    alerts: [],
    notes: 'Short unwind before sleep. Great lumbar relief after front squats.',
  },
  // Day 1 (Yesterday)
  {
    daysAgo: 1,
    hour: 7,
    minute: 30,
    type: 'cycling',
    title: 'Sweet Spot Endurance Ride',
    durationMin: 52,
    calories: 564,
    avgHeartRate: 149,
    maxHeartRate: 169,
    formScore: 92,
    symmetryScore: 95,
    fatigueLevel: 5,
    distanceKm: 26.2,
    cadence: 91,
    avgPowerW: 226,
    jointMetrics: { knees: 93, spine: 91, hips: 92, shoulders: 90, ankles: 94 },
    alerts: [],
    notes: 'Dialed in saddle height by +3mm before riding. Pedal smoothness and comfort jumped immediately.',
  },
  {
    daysAgo: 1,
    hour: 18,
    minute: 25,
    type: 'squats',
    title: 'Unilateral Split Squat Focus',
    durationMin: 32,
    calories: 248,
    avgHeartRate: 126,
    maxHeartRate: 149,
    formScore: 89,
    symmetryScore: 92,
    fatigueLevel: 5,
    reps: 64,
    depthScore: 92,
    jointMetrics: { knees: 88, spine: 91, hips: 89, shoulders: 90, ankles: 87 },
    alerts: [],
    notes: 'Accessory work targeting right/left symmetry. Minimal wobble on left leg.',
  },
  // Day 0 (Today)
  {
    daysAgo: 0,
    hour: 6,
    minute: 55,
    type: 'running',
    title: 'Sunrise Form Calibration Run',
    durationMin: 40,
    calories: 468,
    avgHeartRate: 146,
    maxHeartRate: 165,
    formScore: 94,
    symmetryScore: 96,
    fatigueLevel: 4,
    distanceKm: 7.1,
    cadence: 179,
    jointMetrics: { knees: 94, spine: 95, hips: 93, shoulders: 94, ankles: 92 },
    alerts: [],
    notes: 'Best running form score of the two-week block! Crisp posture, even hip control, zero alerts.',
  },
];

export function generateMockActivities(): ActivityRecord[] {
  const now = new Date();
  return SEED_SESSIONS.map((seed, index) => {
    const dt = new Date(now);
    dt.setDate(now.getDate() - seed.daysAgo);
    dt.setHours(seed.hour, seed.minute, 0, 0);

    const alerts: FormAlert[] = seed.alerts.map((a, ai) => ({
      id: `alert-${index}-${ai}`,
      ...a,
    }));

    const criticalCount = alerts.filter((a) => a.severity === 'alert').length;
    const riskStatus = deriveRiskStatus(seed.formScore, alerts.length, criticalCount);

    return {
      id: `fg-${1000 + index}`,
      title: seed.title,
      type: seed.type,
      date: dt.toISOString(),
      durationMin: seed.durationMin,
      calories: seed.calories,
      avgHeartRate: seed.avgHeartRate,
      maxHeartRate: seed.maxHeartRate,
      formScore: seed.formScore,
      symmetryScore: seed.symmetryScore,
      fatigueLevel: seed.fatigueLevel,
      riskStatus,
      distanceKm: seed.distanceKm,
      cadence: seed.cadence,
      avgPowerW: seed.avgPowerW,
      reps: seed.reps,
      depthScore: seed.depthScore,
      posesCompleted: seed.posesCompleted,
      stabilityScore: seed.stabilityScore,
      jointMetrics: seed.jointMetrics,
      alerts,
      timeline: generateTimeline(
        seed.durationMin,
        seed.formScore,
        seed.avgHeartRate,
        seed.maxHeartRate,
        seed.fatigueLevel,
        (index + 1) * 19,
        riskStatus === 'alert'
      ),
      notes: seed.notes,
    };
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function loadActivitiesFromStorage(): ActivityRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh mock seed if localStorage is corrupt or inaccessible
  }
  const seeded = generateMockActivities();
  saveActivitiesToStorage(seeded);
  return seeded;
}

export function saveActivitiesToStorage(activities: ActivityRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetActivitiesInStorage(): ActivityRecord[] {
  const seeded = generateMockActivities();
  saveActivitiesToStorage(seeded);
  return seeded;
}
