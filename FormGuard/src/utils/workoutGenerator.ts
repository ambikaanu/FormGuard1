import type {
  LiveExerciseType,
  WorkoutEquipment,
  WorkoutExercise,
  WorkoutLevel,
  WorkoutPhase,
  WorkoutPlan,
} from '../types';

export const PRIMARY_GOALS = [
  'Build Strength',
  'Fix Posture & Mobility',
  'Fat Loss & Conditioning',
  "Runner's Knee Prevention",
  'Desk-Worker Reset',
] as const;

export const WORKOUT_LEVELS: WorkoutLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
export const WORKOUT_DURATIONS = [10, 20, 30, 45] as const;
export const WORKOUT_EQUIPMENT: WorkoutEquipment[] = [
  'Bodyweight Only',
  'Dumbbells',
  'Resistance Bands',
];

export interface GeneratorInput {
  primaryGoal: string;
  customGoalText: string;
  level: WorkoutLevel;
  durationMin: number;
  equipment: WorkoutEquipment;
}

interface ExerciseTemplate {
  name: string;
  phase: WorkoutPhase;
  mappedType: LiveExerciseType;
  baseSets: number;
  baseReps: string;
  baseRest: number;
  formCue: string;
  tags: string[];
  equip?: WorkoutEquipment[];
}

export const EXERCISE_LIBRARY: ExerciseTemplate[] = [
  // Warm-up
  {
    name: 'Cat-Cow Thoracic Wave',
    phase: 'Warm-up',
    mappedType: 'yoga',
    baseSets: 2,
    baseReps: '8 slow breaths',
    baseRest: 20,
    formCue: 'Articulate one vertebra at a time; soften your jaw and shoulders.',
    tags: ['posture', 'desk', 'back', 'spine', 'mobility', 'all'],
  },
  {
    name: 'World’s Greatest Stretch',
    phase: 'Warm-up',
    mappedType: 'yoga',
    baseSets: 2,
    baseReps: '5 reps / side',
    baseRest: 20,
    formCue: 'Drive back heel tall and rotate chest smoothly toward front knee.',
    tags: ['hips', 'runner', 'desk', 'mobility', 'all'],
  },
  {
    name: 'Glute Bridge March',
    phase: 'Warm-up',
    mappedType: 'custom',
    baseSets: 2,
    baseReps: '10 reps / side',
    baseRest: 25,
    formCue: 'Keep pelvis completely level as one knee lifts—avoid lumbar arch.',
    tags: ['hips', 'runner', 'knee', 'strength', 'desk', 'all'],
  },
  {
    name: 'Band Pull-Aparts',
    phase: 'Warm-up',
    mappedType: 'custom',
    baseSets: 2,
    baseReps: '15 reps',
    baseRest: 25,
    formCue: 'Squeeze shoulder blades together without shrugging upper traps.',
    tags: ['shoulders', 'posture', 'desk', 'strength'],
    equip: ['Resistance Bands'],
  },
  {
    name: 'Scapular Wall Slides',
    phase: 'Warm-up',
    mappedType: 'yoga',
    baseSets: 2,
    baseReps: '10 slow reps',
    baseRest: 20,
    formCue: 'Keep lower ribs pinned and glide forearms softly along the wall.',
    tags: ['shoulders', 'posture', 'desk', 'mobility'],
  },
  // Main Circuit
  {
    name: 'Tempo Bodyweight Squats',
    phase: 'Main Circuit',
    mappedType: 'squats',
    baseSets: 3,
    baseReps: '12 reps',
    baseRest: 45,
    formCue: '2s descent, 1s pause at depth, knees tracking over mid-toes.',
    tags: ['strength', 'fat', 'knee', 'hips', 'all'],
    equip: ['Bodyweight Only'],
  },
  {
    name: 'Dumbbell Goblet Squats',
    phase: 'Main Circuit',
    mappedType: 'squats',
    baseSets: 3,
    baseReps: '10 reps',
    baseRest: 60,
    formCue: 'Hold weight tight to sternum and keep elbows tucked inside knees.',
    tags: ['strength', 'fat', 'hips', 'all'],
    equip: ['Dumbbells'],
  },
  {
    name: 'Banded Tempo Squats',
    phase: 'Main Circuit',
    mappedType: 'squats',
    baseSets: 3,
    baseReps: '12 reps',
    baseRest: 45,
    formCue: 'Actively press knees outward against the band to prevent valgus.',
    tags: ['knee', 'runner', 'hips', 'strength', 'all'],
    equip: ['Resistance Bands'],
  },
  {
    name: 'Strict Alignment Push-ups',
    phase: 'Main Circuit',
    mappedType: 'pushups',
    baseSets: 3,
    baseReps: '10 reps',
    baseRest: 50,
    formCue: 'Keep elbows ~45° from ribs and hold a crisp straight shoulder-ankle line.',
    tags: ['strength', 'fat', 'shoulders', 'desk', 'all'],
  },
  {
    name: 'Forearm Stability Plank',
    phase: 'Main Circuit',
    mappedType: 'plank',
    baseSets: 3,
    baseReps: '40s hold',
    baseRest: 40,
    formCue: 'Tuck tailbone subtly, brace glutes, and avoid sagging hips.',
    tags: ['posture', 'desk', 'strength', 'runner', 'core', 'all'],
  },
  {
    name: 'Bulgarian Split Squats',
    phase: 'Main Circuit',
    mappedType: 'squats',
    baseSets: 3,
    baseReps: '8 reps / side',
    baseRest: 60,
    formCue: 'Square both hips forward and control the knee directly over ankle.',
    tags: ['knee', 'runner', 'hips', 'strength', 'balance'],
  },
  {
    name: 'Dumbbell Romanian Deadlift',
    phase: 'Main Circuit',
    mappedType: 'custom',
    baseSets: 3,
    baseReps: '10 reps',
    baseRest: 60,
    formCue: 'Hinge hips straight back with a flat neutral spine and soft knees.',
    tags: ['strength', 'hips', 'back', 'desk', 'runner'],
    equip: ['Dumbbells'],
  },
  {
    name: 'Dumbbell Overhead Press',
    phase: 'Main Circuit',
    mappedType: 'custom',
    baseSets: 3,
    baseReps: '10 reps',
    baseRest: 55,
    formCue: 'Keep ribs stacked over pelvis and finish biceps gently by ears.',
    tags: ['shoulders', 'strength', 'posture'],
    equip: ['Dumbbells'],
  },
  {
    name: 'Banded Lateral Walks',
    phase: 'Main Circuit',
    mappedType: 'custom',
    baseSets: 3,
    baseReps: '12 steps / side',
    baseRest: 40,
    formCue: 'Stay in a gentle quarter-squat and lead with heel, not toes.',
    tags: ['knee', 'runner', 'hips', 'desk', 'posture'],
    equip: ['Resistance Bands'],
  },
  {
    name: 'Single-Leg Glute Bridge',
    phase: 'Main Circuit',
    mappedType: 'custom',
    baseSets: 3,
    baseReps: '10 reps / side',
    baseRest: 40,
    formCue: 'Push through heel and keep both hip bones perfectly horizontal.',
    tags: ['runner', 'knee', 'hips', 'desk'],
  },
  {
    name: 'Reverse Lunge to Balance',
    phase: 'Main Circuit',
    mappedType: 'custom',
    baseSets: 3,
    baseReps: '10 reps / side',
    baseRest: 45,
    formCue: 'Step softly backward and pause briefly on the standing leg.',
    tags: ['fat', 'runner', 'knee', 'hips', 'balance'],
  },
  {
    name: 'Prone Y-T-W Shoulder Holds',
    phase: 'Main Circuit',
    mappedType: 'yoga',
    baseSets: 2,
    baseReps: '8 reps each',
    baseRest: 35,
    formCue: 'Lift thumbs skyward and draw shoulder blades down away from ears.',
    tags: ['shoulders', 'posture', 'desk', 'back'],
  },
  {
    name: 'Slow Mountain Climbers',
    phase: 'Main Circuit',
    mappedType: 'plank',
    baseSets: 3,
    baseReps: '30s work',
    baseRest: 35,
    formCue: 'Drive knees smoothly under chest without bouncing your pelvis.',
    tags: ['fat', 'core', 'conditioning'],
  },
  {
    name: 'Banded Face Pulls',
    phase: 'Main Circuit',
    mappedType: 'custom',
    baseSets: 3,
    baseReps: '14 reps',
    baseRest: 40,
    formCue: 'Lead thumbs backward past ears to build balanced upper-back posture.',
    tags: ['shoulders', 'posture', 'desk', 'back'],
    equip: ['Resistance Bands'],
  },
  // Cool-down
  {
    name: 'Half-Kneeling Hip Flexor Stretch',
    phase: 'Cool-down',
    mappedType: 'yoga',
    baseSets: 1,
    baseReps: '45s / side',
    baseRest: 15,
    formCue: 'Tuck pelvis softly under before shifting slightly forward.',
    tags: ['hips', 'desk', 'runner', 'knee', 'all'],
  },
  {
    name: 'Child’s Pose & Side Reach',
    phase: 'Cool-down',
    mappedType: 'yoga',
    baseSets: 1,
    baseReps: '60s hold',
    baseRest: 0,
    formCue: 'Expand lower ribs wide on each inhale and release neck tension.',
    tags: ['shoulders', 'back', 'posture', 'desk', 'all'],
  },
  {
    name: 'Figure-Four Glute Decompression',
    phase: 'Cool-down',
    mappedType: 'yoga',
    baseSets: 1,
    baseReps: '45s / side',
    baseRest: 15,
    formCue: 'Relax shoulders onto the mat while drawing knee gently inward.',
    tags: ['hips', 'runner', 'knee', 'all'],
  },
];

function extractKeywords(goal: string, customText: string): Set<string> {
  const combined = `${goal} ${customText}`.toLowerCase();
  const kws = new Set<string>();
  const rules: Array<[string, string[]]> = [
    ['strength', ['strength', 'strong', 'muscle', 'power', 'build']],
    ['posture', ['posture', 'upright', 'alignment', 'tall', 'rounded']],
    ['mobility', ['mobility', 'flexible', 'tight', 'stiff', 'stretch']],
    ['desk', ['desk', 'sit', 'sitting', 'office', 'chair', '8 hour']],
    ['hips', ['hip', 'hips', 'glute', 'glutes', 'pelvis']],
    ['shoulders', ['shoulder', 'shoulders', 'neck', 'trap', 'upper back']],
    ['back', ['back', 'spine', 'lumbar', 'thoracic']],
    ['knee', ['knee', 'knees', 'valgus', 'joint']],
    ['runner', ['run', 'runner', 'running', 'stride', 'jog']],
    ['fat', ['fat', 'loss', 'conditioning', 'cardio', 'sweat', 'burn']],
    ['core', ['core', 'abs', 'plank', 'stability']],
  ];
  for (const [tag, words] of rules) {
    if (words.some((w) => combined.includes(w))) {
      kws.add(tag);
    }
  }
  if (kws.size === 0) kws.add('all');
  return kws;
}

function scaleReps(base: string, level: WorkoutLevel): string {
  const match = base.match(/^(\d+)(.*)$/);
  if (!match) return base;
  const num = Number(match[1]);
  const tail = match[2];
  if (level === 'Beginner') {
    return `${Math.max(4, Math.round(num * 0.8))}${tail}`;
  }
  if (level === 'Advanced') {
    return `${Math.round(num * 1.25)}${tail}`;
  }
  return base;
}

function makeExercise(tpl: ExerciseTemplate, level: WorkoutLevel, idx: number): WorkoutExercise {
  const sets =
    tpl.phase === 'Main Circuit'
      ? Math.max(2, tpl.baseSets + (level === 'Advanced' ? 1 : level === 'Beginner' ? -1 : 0))
      : tpl.baseSets;
  const restSec =
    tpl.phase === 'Main Circuit'
      ? Math.max(25, tpl.baseRest + (level === 'Beginner' ? 10 : level === 'Advanced' ? -5 : 0))
      : tpl.baseRest;

  return {
    id: `ex-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    name: tpl.name,
    phase: tpl.phase,
    mappedType: tpl.mappedType,
    sets,
    repsOrTime: scaleReps(tpl.baseReps, level),
    restSec,
    formCue: tpl.formCue,
  };
}

export function generateWorkoutPlan(input: GeneratorInput): WorkoutPlan {
  const keywords = extractKeywords(input.primaryGoal, input.customGoalText);

  const compatible = EXERCISE_LIBRARY.filter(
    (ex) => !ex.equip || ex.equip.includes(input.equipment)
  );

  const scoreExercise = (ex: ExerciseTemplate) => {
    let score = 0;
    for (const tag of ex.tags) {
      if (keywords.has(tag)) score += 3;
      if (tag === 'all') score += 1;
    }
    if (ex.equip && ex.equip.includes(input.equipment)) score += 2;
    return score;
  };

  const pickByPhase = (phase: WorkoutPhase, count: number): ExerciseTemplate[] => {
    const sorted = compatible
      .filter((ex) => ex.phase === phase)
      .sort((a, b) => scoreExercise(b) - scoreExercise(a));
    return sorted.slice(0, count);
  };

  const warmupCount = input.durationMin <= 10 ? 1 : 2;
  const mainCount =
    input.durationMin <= 10 ? 3 : input.durationMin <= 20 ? 4 : input.durationMin <= 30 ? 5 : 6;
  const cooldownCount = input.durationMin <= 10 ? 1 : 2;

  const chosen = [
    ...pickByPhase('Warm-up', warmupCount),
    ...pickByPhase('Main Circuit', mainCount),
    ...pickByPhase('Cool-down', cooldownCount),
  ];

  const exercises = chosen.map((tpl, idx) => makeExercise(tpl, input.level, idx));

  const titleBase = input.customGoalText.trim()
    ? `Custom Focus · ${input.durationMin}m`
    : `${input.primaryGoal} · ${input.durationMin}m`;

  return {
    id: `plan-${Date.now().toString(36)}`,
    title: titleBase,
    goalLabel: input.customGoalText.trim() || input.primaryGoal,
    level: input.level,
    durationMin: input.durationMin,
    equipment: input.equipment,
    exercises,
    createdAt: new Date().toISOString(),
  };
}
