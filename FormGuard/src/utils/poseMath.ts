import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type {
  JointKey,
  JointMetrics,
  LiveExerciseType,
  RepBiomechanics,
} from '../types';

export interface AnglePoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface JointArcSpec {
  label: string;
  a: AnglePoint;
  b: AnglePoint; // vertex
  c: AnglePoint;
  angleDeg: number;
  isOptimal: boolean;
}

/** Standard 3-point angle at vertex b (in degrees, 0–180) */
export function calculateAngle(a: AnglePoint, b: AnglePoint, c: AnglePoint): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let deg = Math.abs((radians * 180) / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return deg;
}

/** Computes percentage variance between left and right joint angles */
export function calculateAsymmetryPct(leftDeg: number, rightDeg: number): number {
  const mean = (leftDeg + rightDeg) / 2;
  if (mean < 1) return 0;
  return Math.round((Math.abs(leftDeg - rightDeg) / mean) * 100);
}

/** MediaPipe Pose landmark indices */
export const MP = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

export const SKELETON_CONNECTIONS: ReadonlyArray<[number, number]> = [
  [MP.LEFT_SHOULDER, MP.RIGHT_SHOULDER],
  [MP.LEFT_SHOULDER, MP.LEFT_HIP],
  [MP.RIGHT_SHOULDER, MP.RIGHT_HIP],
  [MP.LEFT_HIP, MP.RIGHT_HIP],
  [MP.LEFT_SHOULDER, MP.LEFT_ELBOW],
  [MP.LEFT_ELBOW, MP.LEFT_WRIST],
  [MP.RIGHT_SHOULDER, MP.RIGHT_ELBOW],
  [MP.RIGHT_ELBOW, MP.RIGHT_WRIST],
  [MP.LEFT_HIP, MP.LEFT_KNEE],
  [MP.LEFT_KNEE, MP.LEFT_ANKLE],
  [MP.RIGHT_HIP, MP.RIGHT_KNEE],
  [MP.RIGHT_KNEE, MP.RIGHT_ANKLE],
];

export type RepStage = 'up' | 'down' | 'neutral';
export type TempoPhase = 'ready' | 'eccentric' | 'pause' | 'concentric';

export interface PoseEvaluation {
  primaryAngleLabel: string;
  primaryAngleDeg: number | null;
  secondaryAngleLabel: string;
  secondaryAngleDeg: number | null;
  leftAngleDeg: number;
  rightAngleDeg: number;
  asymmetryPct: number;
  asymmetrySide: 'L' | 'R' | 'even';
  arcs: JointArcSpec[];
  formScore: number;
  symmetryScore: number;
  status: 'good' | 'warning' | 'alert';
  statusBadge: string;
  cue: string;
  flaggedJoint: JointKey | null;
  nextStage: RepStage;
  repCompleted: boolean;
  jointMetrics: JointMetrics;
}

function clampScore(n: number): number {
  return Math.max(42, Math.min(99, Math.round(n)));
}

function pickBestSideIndex(
  lm: NormalizedLandmark[],
  leftIds: [number, number, number],
  rightIds: [number, number, number]
): 'left' | 'right' {
  const lv =
    (lm[leftIds[0]]?.visibility ?? 0) +
    (lm[leftIds[1]]?.visibility ?? 0) +
    (lm[leftIds[2]]?.visibility ?? 0);
  const rv =
    (lm[rightIds[0]]?.visibility ?? 0) +
    (lm[rightIds[1]]?.visibility ?? 0) +
    (lm[rightIds[2]]?.visibility ?? 0);
  return lv >= rv ? 'left' : 'right';
}

/**
 * Computes real-time biomechanical form metrics, simultaneous L/R joint angles,
 * asymmetry %, interior joint arc specs for canvas rendering, and posture cues.
 */
export function evaluatePose(
  exercise: LiveExerciseType,
  lm: NormalizedLandmark[],
  prevStage: RepStage
): PoseEvaluation {
  const lShoulder = lm[MP.LEFT_SHOULDER];
  const rShoulder = lm[MP.RIGHT_SHOULDER];
  const lElbow = lm[MP.LEFT_ELBOW];
  const rElbow = lm[MP.RIGHT_ELBOW];
  const lWrist = lm[MP.LEFT_WRIST];
  const rWrist = lm[MP.RIGHT_WRIST];
  const lHip = lm[MP.LEFT_HIP];
  const rHip = lm[MP.RIGHT_HIP];
  const lKnee = lm[MP.LEFT_KNEE];
  const rKnee = lm[MP.RIGHT_KNEE];
  const lAnkle = lm[MP.LEFT_ANKLE];
  const rAnkle = lm[MP.RIGHT_ANKLE];
  const lFoot = lm[MP.LEFT_FOOT_INDEX] ?? { x: lAnkle.x + 0.05, y: lAnkle.y + 0.01 };
  const rFoot = lm[MP.RIGHT_FOOT_INDEX] ?? { x: rAnkle.x + 0.05, y: rAnkle.y + 0.01 };

  const shoulderDelta = Math.abs(lShoulder.y - rShoulder.y);
  const hipDelta = Math.abs(lHip.y - rHip.y);

  if (exercise === 'squats') {
    const lKneeAng = Math.round(calculateAngle(lHip, lKnee, lAnkle));
    const rKneeAng = Math.round(calculateAngle(rHip, rKnee, rAnkle));
    const kneeAngle = Math.round((lKneeAng + rKneeAng) / 2);

    const asymmetryPct = calculateAsymmetryPct(lKneeAng, rKneeAng);
    const asymmetrySide: 'L' | 'R' | 'even' =
      asymmetryPct <= 3 ? 'even' : lKneeAng < rKneeAng ? 'L' : 'R';

    const side = pickBestSideIndex(
      lm,
      [MP.LEFT_HIP, MP.LEFT_KNEE, MP.LEFT_ANKLE],
      [MP.RIGHT_HIP, MP.RIGHT_KNEE, MP.RIGHT_ANKLE]
    );
    const sShoulder = side === 'left' ? lShoulder : rShoulder;
    const sHip = side === 'left' ? lHip : rHip;
    const sKnee = side === 'left' ? lKnee : rKnee;
    const sAnkle = side === 'left' ? lAnkle : rAnkle;
    const sFoot = side === 'left' ? lFoot : rFoot;

    const hipAngle = Math.round(calculateAngle(sShoulder, sHip, sKnee));
    const ankleAngle = Math.round(calculateAngle(sKnee, sAnkle, sFoot));
    const activeKneeAng = side === 'left' ? lKneeAng : rKneeAng;

    const arcs: JointArcSpec[] = [
      {
        label: 'Hip',
        a: sShoulder,
        b: sHip,
        c: sKnee,
        angleDeg: hipAngle,
        isOptimal: hipAngle >= 65 && hipAngle <= 178,
      },
      {
        label: 'Knee',
        a: sHip,
        b: sKnee,
        c: sAnkle,
        angleDeg: activeKneeAng,
        isOptimal: asymmetryPct <= 10 && (activeKneeAng <= 112 || activeKneeAng >= 150),
      },
      {
        label: 'Ankle',
        a: sKnee,
        b: sAnkle,
        c: sFoot,
        angleDeg: ankleAngle,
        isOptimal: ankleAngle >= 68 && ankleAngle <= 132,
      },
    ];

    let nextStage: RepStage = prevStage;
    let repCompleted = false;
    if (kneeAngle < 112) {
      nextStage = 'down';
    } else if (kneeAngle > 156 && prevStage === 'down') {
      nextStage = 'up';
      repCompleted = true;
    } else if (prevStage === 'neutral' && kneeAngle > 156) {
      nextStage = 'up';
    }

    const forwardLeanBad = hipAngle < 62 && kneeAngle < 135;
    const asymmetryWarn = asymmetryPct > 10;

    let status: PoseEvaluation['status'] = 'good';
    let statusBadge = 'Good Form';
    let cue = 'Balanced knee tracking with neutral spine.';
    let flaggedJoint: JointKey | null = null;
    let formScore = 95 - asymmetryPct * 0.85 - Math.max(0, 72 - hipAngle) * 0.35;

    if (forwardLeanBad) {
      status = 'alert';
      statusBadge = 'Keep Back Straight / Lower Hips';
      cue = 'Lift chest and sink hips lower instead of folding forward.';
      flaggedJoint = 'spine';
      formScore = Math.min(formScore, 66);
    } else if (asymmetryWarn) {
      status = 'warning';
      statusBadge = `Asymmetry: ${asymmetryPct}% L/R shift`;
      cue = `Shift pressure evenly — ${asymmetrySide === 'L' ? 'left' : 'right'} knee flexing deeper.`;
      flaggedJoint = 'knees';
      formScore = Math.min(formScore, 79);
    }

    const symmetryScore = clampScore(100 - asymmetryPct * 1.4 - shoulderDelta * 120);
    const clampedForm = clampScore(formScore);
    return {
      primaryAngleLabel: 'Knee',
      primaryAngleDeg: kneeAngle,
      secondaryAngleLabel: 'Hip',
      secondaryAngleDeg: hipAngle,
      leftAngleDeg: lKneeAng,
      rightAngleDeg: rKneeAng,
      asymmetryPct,
      asymmetrySide,
      arcs,
      formScore: clampedForm,
      symmetryScore,
      status,
      statusBadge,
      cue,
      flaggedJoint,
      nextStage,
      repCompleted,
      jointMetrics: {
        knees: clampScore(clampedForm - (flaggedJoint === 'knees' ? 10 : 0)),
        spine: clampScore(clampedForm - (flaggedJoint === 'spine' ? 14 : 0)),
        hips: clampScore(hipAngle >= 65 ? clampedForm + 1 : clampedForm - 10),
        shoulders: clampScore(95 - shoulderDelta * 180),
        ankles: clampScore(ankleAngle >= 68 ? 92 : 76),
      },
    };
  }

  if (exercise === 'pushups') {
    const lElbowAng = Math.round(calculateAngle(lShoulder, lElbow, lWrist));
    const rElbowAng = Math.round(calculateAngle(rShoulder, rElbow, rWrist));
    const elbowAngle = Math.round((lElbowAng + rElbowAng) / 2);

    const asymmetryPct = calculateAsymmetryPct(lElbowAng, rElbowAng);
    const asymmetrySide: 'L' | 'R' | 'even' =
      asymmetryPct <= 3 ? 'even' : lElbowAng < rElbowAng ? 'L' : 'R';

    const side = pickBestSideIndex(
      lm,
      [MP.LEFT_SHOULDER, MP.LEFT_ELBOW, MP.LEFT_WRIST],
      [MP.RIGHT_SHOULDER, MP.RIGHT_ELBOW, MP.RIGHT_WRIST]
    );
    const sShoulder = side === 'left' ? lShoulder : rShoulder;
    const sElbow = side === 'left' ? lElbow : rElbow;
    const sWrist = side === 'left' ? lWrist : rWrist;
    const sHip = side === 'left' ? lHip : rHip;
    const sAnkle = side === 'left' ? lAnkle : rAnkle;

    const shoulderAng = Math.round(calculateAngle(sElbow, sShoulder, sHip));
    const bodyLineAng = Math.round(calculateAngle(sShoulder, sHip, sAnkle));
    const activeElbowAng = side === 'left' ? lElbowAng : rElbowAng;

    const arcs: JointArcSpec[] = [
      {
        label: 'Elbow',
        a: sShoulder,
        b: sElbow,
        c: sWrist,
        angleDeg: activeElbowAng,
        isOptimal: asymmetryPct <= 10,
      },
      {
        label: 'Shoulder',
        a: sElbow,
        b: sShoulder,
        c: sHip,
        angleDeg: shoulderAng,
        isOptimal: shoulderAng >= 28 && shoulderAng <= 72,
      },
    ];

    let nextStage: RepStage = prevStage;
    let repCompleted = false;
    if (elbowAngle < 102) {
      nextStage = 'down';
    } else if (elbowAngle > 152 && prevStage === 'down') {
      nextStage = 'up';
      repCompleted = true;
    } else if (prevStage === 'neutral' && elbowAngle > 152) {
      nextStage = 'up';
    }

    let status: PoseEvaluation['status'] = 'good';
    let statusBadge = 'Good Form';
    let cue = 'Rigid line — keep elbows tucked ~45° from ribcage.';
    let flaggedJoint: JointKey | null = null;
    let formScore = 95 - Math.abs(180 - bodyLineAng) * 0.85 - asymmetryPct * 0.6;

    if (bodyLineAng < 156) {
      status = 'alert';
      statusBadge = 'Keep Back Straight / Lower Hips';
      cue = 'Brace glutes and core to remove hip pike or sag.';
      flaggedJoint = 'hips';
      formScore = Math.min(formScore, 64);
    } else if (asymmetryPct > 10) {
      status = 'warning';
      statusBadge = `Asymmetry: ${asymmetryPct}% L/R shift`;
      cue = `Press evenly through both palms (${asymmetrySide === 'L' ? 'left' : 'right'} side deeper).`;
      flaggedJoint = 'shoulders';
      formScore = Math.min(formScore, 79);
    } else if (bodyLineAng < 166) {
      status = 'warning';
      statusBadge = 'Keep Back Straight';
      cue = 'Maintain a steady shoulder-to-ankle line.';
      flaggedJoint = 'spine';
      formScore = Math.min(formScore, 80);
    }

    const symmetryScore = clampScore(100 - asymmetryPct * 1.4 - shoulderDelta * 100);
    const clampedForm = clampScore(formScore);
    return {
      primaryAngleLabel: 'Elbow',
      primaryAngleDeg: elbowAngle,
      secondaryAngleLabel: 'Body Line',
      secondaryAngleDeg: bodyLineAng,
      leftAngleDeg: lElbowAng,
      rightAngleDeg: rElbowAng,
      asymmetryPct,
      asymmetrySide,
      arcs,
      formScore: clampedForm,
      symmetryScore,
      status,
      statusBadge,
      cue,
      flaggedJoint,
      nextStage,
      repCompleted,
      jointMetrics: {
        knees: clampScore(bodyLineAng >= 165 ? 92 : 79),
        spine: clampScore(clampedForm - (flaggedJoint === 'spine' ? 10 : 0)),
        hips: clampScore(clampedForm - (flaggedJoint === 'hips' ? 14 : 0)),
        shoulders: clampScore(shoulderAng <= 72 ? clampedForm + 1 : clampedForm - 10),
        ankles: clampScore(bodyLineAng >= 165 ? 90 : 80),
      },
    };
  }

  if (exercise === 'plank') {
    const lBodyAng = Math.round(calculateAngle(lShoulder, lHip, lAnkle));
    const rBodyAng = Math.round(calculateAngle(rShoulder, rHip, rAnkle));
    const bodyLineAng = Math.round((lBodyAng + rBodyAng) / 2);
    const asymmetryPct = calculateAsymmetryPct(lBodyAng, rBodyAng);
    const asymmetrySide: 'L' | 'R' | 'even' =
      asymmetryPct <= 3 ? 'even' : lBodyAng < rBodyAng ? 'L' : 'R';

    const side = pickBestSideIndex(
      lm,
      [MP.LEFT_SHOULDER, MP.LEFT_HIP, MP.LEFT_ANKLE],
      [MP.RIGHT_SHOULDER, MP.RIGHT_HIP, MP.RIGHT_ANKLE]
    );
    const sShoulder = side === 'left' ? lShoulder : rShoulder;
    const sElbow = side === 'left' ? lElbow : rElbow;
    const sWrist = side === 'left' ? lWrist : rWrist;
    const sHip = side === 'left' ? lHip : rHip;
    const sAnkle = side === 'left' ? lAnkle : rAnkle;

    const elbowAng = Math.round(calculateAngle(sShoulder, sElbow, sWrist));
    const arcs: JointArcSpec[] = [
      {
        label: 'Hip',
        a: sShoulder,
        b: sHip,
        c: sAnkle,
        angleDeg: side === 'left' ? lBodyAng : rBodyAng,
        isOptimal: bodyLineAng >= 164,
      },
      {
        label: 'Elbow',
        a: sShoulder,
        b: sElbow,
        c: sWrist,
        angleDeg: elbowAng,
        isOptimal: elbowAng >= 75 && elbowAng <= 108,
      },
    ];

    let status: PoseEvaluation['status'] = 'good';
    let statusBadge = 'Good Form';
    let cue = 'Steady hold — neutral pelvis and stacked elbows.';
    let flaggedJoint: JointKey | null = null;
    let formScore = 96 - Math.abs(178 - bodyLineAng) * 1.15 - asymmetryPct * 0.5;

    if (bodyLineAng < 156) {
      status = 'alert';
      statusBadge = 'Keep Back Straight / Lower Hips';
      cue = 'Level your pelvis into a crisp straight line.';
      flaggedJoint = 'hips';
      formScore = Math.min(formScore, 62);
    } else if (asymmetryPct > 10) {
      status = 'warning';
      statusBadge = `Asymmetry: ${asymmetryPct}% L/R shift`;
      cue = 'Distribute forearm pressure evenly.';
      flaggedJoint = 'shoulders';
      formScore = Math.min(formScore, 79);
    }

    const clampedForm = clampScore(formScore);
    return {
      primaryAngleLabel: 'Body Line',
      primaryAngleDeg: bodyLineAng,
      secondaryAngleLabel: 'Elbow',
      secondaryAngleDeg: elbowAng,
      leftAngleDeg: lBodyAng,
      rightAngleDeg: rBodyAng,
      asymmetryPct,
      asymmetrySide,
      arcs,
      formScore: clampedForm,
      symmetryScore: clampScore(100 - asymmetryPct * 1.3),
      status,
      statusBadge,
      cue,
      flaggedJoint,
      nextStage: 'neutral',
      repCompleted: false,
      jointMetrics: {
        knees: clampScore(clampedForm + 2),
        spine: clampScore(clampedForm),
        hips: clampScore(clampedForm - (flaggedJoint === 'hips' ? 14 : 0)),
        shoulders: clampScore(94 - Math.abs(90 - elbowAng) * 0.25),
        ankles: clampScore(92),
      },
    };
  }

  // Yoga Flow & Custom
  const lKneeAng = Math.round(calculateAngle(lHip, lKnee, lAnkle));
  const rKneeAng = Math.round(calculateAngle(rHip, rKnee, rAnkle));
  const alignAng = Math.round(calculateAngle(lShoulder, lHip, lAnkle));
  const asymmetryPct = calculateAsymmetryPct(lKneeAng, rKneeAng);
  const asymmetrySide: 'L' | 'R' | 'even' =
    asymmetryPct <= 3 ? 'even' : lKneeAng < rKneeAng ? 'L' : 'R';

  const skew = shoulderDelta + hipDelta;
  const side = pickBestSideIndex(
    lm,
    [MP.LEFT_HIP, MP.LEFT_KNEE, MP.LEFT_ANKLE],
    [MP.RIGHT_HIP, MP.RIGHT_KNEE, MP.RIGHT_ANKLE]
  );
  const arcs: JointArcSpec[] = [
    {
      label: 'Hip',
      a: side === 'left' ? lShoulder : rShoulder,
      b: side === 'left' ? lHip : rHip,
      c: side === 'left' ? lKnee : rKnee,
      angleDeg: alignAng,
      isOptimal: skew <= 0.085,
    },
    {
      label: 'Knee',
      a: side === 'left' ? lHip : rHip,
      b: side === 'left' ? lKnee : rKnee,
      c: side === 'left' ? lAnkle : rAnkle,
      angleDeg: side === 'left' ? lKneeAng : rKneeAng,
      isOptimal: asymmetryPct <= 10,
    },
  ];

  let status: PoseEvaluation['status'] = 'good';
  let statusBadge = 'Good Form';
  let cue =
    exercise === 'yoga'
      ? 'Balanced posture — soften shoulders and breathe steadily.'
      : 'Skeleton locked. Tracking joint angles and symmetry.';
  let flaggedJoint: JointKey | null = null;
  let formScore = 95 - skew * 210;

  if (skew > 0.14) {
    status = 'alert';
    statusBadge = 'Keep Back Straight / Lower Hips';
    cue = 'Re-center weight evenly and level hips and shoulders.';
    flaggedJoint = 'hips';
    formScore = Math.min(formScore, 67);
  } else if (asymmetryPct > 10 && exercise === 'custom') {
    status = 'warning';
    statusBadge = `Asymmetry: ${asymmetryPct}% L/R shift`;
    cue = 'Balance stance symmetrically across left and right sides.';
    flaggedJoint = 'knees';
    formScore = Math.min(formScore, 80);
  }

  const clampedForm = clampScore(formScore);
  return {
    primaryAngleLabel: 'Knee',
    primaryAngleDeg: Math.round((lKneeAng + rKneeAng) / 2),
    secondaryAngleLabel: 'Hip',
    secondaryAngleDeg: alignAng,
    leftAngleDeg: lKneeAng,
    rightAngleDeg: rKneeAng,
    asymmetryPct,
    asymmetrySide,
    arcs,
    formScore: clampedForm,
    symmetryScore: clampScore(100 - skew * 240),
    status,
    statusBadge,
    cue,
    flaggedJoint,
    nextStage: 'neutral',
    repCompleted: false,
    jointMetrics: {
      knees: clampScore(clampedForm),
      spine: clampScore(clampedForm + 1),
      hips: clampScore(95 - hipDelta * 280),
      shoulders: clampScore(95 - shoulderDelta * 280),
      ankles: clampScore(clampedForm - 1),
    },
  };
}

/**
 * Draws minimal editorial joint angle arcs + readable degree pills directly on the canvas.
 * Counter-flips text horizontally because the overlay <canvas> is mirrored with CSS `-scale-x-100`.
 */
export function drawJointArcs(
  ctx: CanvasRenderingContext2D,
  arcs: JointArcSpec[],
  width: number,
  height: number,
  mirrored = true
): void {
  const radius = Math.max(22, Math.min(34, Math.round(Math.min(width, height) * 0.058)));

  for (const arc of arcs) {
    const bx = arc.b.x * width;
    const by = arc.b.y * height;
    const ax = arc.a.x * width;
    const ay = arc.a.y * height;
    const cx = arc.c.x * width;
    const cy = arc.c.y * height;

    const angA = Math.atan2(ay - by, ax - bx);
    const angC = Math.atan2(cy - by, cx - bx);

    // Choose the shorter interior arc between angA and angC
    let diff = angC - angA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const anticlockwise = diff < 0;
    const midAngle = angA + diff / 2;

    const strokeColor = arc.isOptimal ? '#6E7D62' : '#B85A38';
    const fillColor = arc.isOptimal
      ? 'rgba(110, 125, 98, 0.22)'
      : 'rgba(184, 90, 56, 0.24)';

    // Translucent interior wedge
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.arc(bx, by, radius, angA, angC, anticlockwise);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    // Crisp outer arc stroke
    ctx.beginPath();
    ctx.arc(bx, by, radius, angA, angC, anticlockwise);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    // Un-mirrored degree readout pill placed just outside the bisector
    const tx = bx + Math.cos(midAngle) * (radius + 20);
    const ty = by + Math.sin(midAngle) * (radius + 20);
    const text = `${arc.angleDeg}°`;

    ctx.save();
    ctx.translate(tx, ty);
    if (mirrored) {
      ctx.scale(-1, 1); // counter-flip against mirrored front-camera canvas
    }
    ctx.font = '600 12px "JetBrains Mono", monospace';
    const metrics = ctx.measureText(text);
    const padX = 6;
    const boxW = metrics.width + padX * 2;
    const boxH = 20;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2B231D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0.5);
    ctx.restore();
  }
}

/** Formats average Eccentric / Pause / Concentric tempo string */
export function formatAvgTempo(repLogs: RepBiomechanics[]): string {
  if (!repLogs.length) return '—';
  const avg = (fn: (r: RepBiomechanics) => number) =>
    (repLogs.reduce((s, r) => s + fn(r), 0) / repLogs.length).toFixed(1);
  return `${avg((r) => r.eccentricSec)}s / ${avg((r) => r.pauseSec)}s / ${avg(
    (r) => r.concentricSec
  )}s`;
}

/**
 * Computes Fatigue Index (0–100) comparing average rep speed (duration)
 * of the last 3 reps vs. the first 3 reps.
 */
export function computeFatigueIndex(repLogs: RepBiomechanics[]): number {
  if (repLogs.length < 2) return 0;
  const sampleSize = Math.min(3, Math.floor(repLogs.length / 2) || 1);
  const firstSlice = repLogs.slice(0, sampleSize);
  const lastSlice = repLogs.slice(-sampleSize);

  const firstAvg = firstSlice.reduce((s, r) => s + r.totalSec, 0) / firstSlice.length;
  const lastAvg = lastSlice.reduce((s, r) => s + r.totalSec, 0) / lastSlice.length;

  if (firstAvg <= 0.1) return 0;
  const slowdownPct = ((lastAvg - firstAvg) / firstAvg) * 100;
  // 0% slowdown = ~12 baseline fatigue; +50% slower last 3 reps = ~88 fatigue
  return Math.max(5, Math.min(99, Math.round(12 + Math.max(0, slowdownPct) * 1.5)));
}

/** Stateful frame-level tracker for Eccentric / Pause / Concentric rep phases */
export class RepTempoTracker {
  phase: TempoPhase = 'ready';
  private phaseStartMs = 0;
  private eccentricMs = 0;
  private pauseMs = 0;
  private concentricMs = 0;
  private minAngle = 180;
  private maxAngle = 0;
  private leftAtBottom = 0;
  private rightAtBottom = 0;
  private asymSum = 0;
  private formSum = 0;
  private framesInRep = 0;
  private repCount = 0;

  reset() {
    this.phase = 'ready';
    this.phaseStartMs = 0;
    this.eccentricMs = 0;
    this.pauseMs = 0;
    this.concentricMs = 0;
    this.minAngle = 180;
    this.maxAngle = 0;
    this.leftAtBottom = 0;
    this.rightAtBottom = 0;
    this.asymSum = 0;
    this.formSum = 0;
    this.framesInRep = 0;
    this.repCount = 0;
  }

  update(
    nowMs: number,
    exercise: LiveExerciseType,
    angleDeg: number,
    leftDeg: number,
    rightDeg: number,
    asymmetryPct: number,
    formScore: number
  ): { phase: TempoPhase; completedRep: RepBiomechanics | null } {
    const startDownDeg = exercise === 'pushups' ? 148 : 152;
    const bottomDeg = exercise === 'pushups' ? 104 : 112;
    const topDeg = exercise === 'pushups' ? 152 : 156;

    if (this.phaseStartMs === 0) this.phaseStartMs = nowMs;

    if (this.phase === 'ready') {
      if (angleDeg < startDownDeg) {
        this.phase = 'eccentric';
        this.phaseStartMs = nowMs;
        this.eccentricMs = 0;
        this.pauseMs = 0;
        this.concentricMs = 0;
        this.minAngle = angleDeg;
        this.maxAngle = angleDeg;
        this.leftAtBottom = leftDeg;
        this.rightAtBottom = rightDeg;
        this.asymSum = asymmetryPct;
        this.formSum = formScore;
        this.framesInRep = 1;
      }
      return { phase: this.phase, completedRep: null };
    }

    // Track running rep extremes & averages
    this.framesInRep++;
    this.asymSum += asymmetryPct;
    this.formSum += formScore;
    if (angleDeg < this.minAngle) {
      this.minAngle = angleDeg;
      this.leftAtBottom = leftDeg;
      this.rightAtBottom = rightDeg;
    }
    if (angleDeg > this.maxAngle) this.maxAngle = angleDeg;

    if (this.phase === 'eccentric') {
      if (angleDeg <= bottomDeg) {
        this.eccentricMs = nowMs - this.phaseStartMs;
        this.phase = 'pause';
        this.phaseStartMs = nowMs;
      } else if (angleDeg > topDeg && nowMs - this.phaseStartMs > 600) {
        // Shallow/aborted return reset
        this.phase = 'ready';
      }
      return { phase: this.phase, completedRep: null };
    }

    if (this.phase === 'pause') {
      if (angleDeg > bottomDeg + 8) {
        this.pauseMs = nowMs - this.phaseStartMs;
        this.phase = 'concentric';
        this.phaseStartMs = nowMs;
      }
      return { phase: this.phase, completedRep: null };
    }

    // Concentric phase completion
    if (this.phase === 'concentric' && angleDeg >= topDeg) {
      this.concentricMs = nowMs - this.phaseStartMs;
      this.repCount++;

      const eccentricSec = Number(Math.max(0.2, this.eccentricMs / 1000).toFixed(1));
      const pauseSec = Number(Math.max(0.1, this.pauseMs / 1000).toFixed(1));
      const concentricSec = Number(Math.max(0.2, this.concentricMs / 1000).toFixed(1));
      const totalSec = Number((eccentricSec + pauseSec + concentricSec).toFixed(1));

      const completedRep: RepBiomechanics = {
        rep: this.repCount,
        minAngle: Math.round(this.minAngle),
        maxAngle: Math.round(this.maxAngle),
        leftAngle: Math.round(this.leftAtBottom),
        rightAngle: Math.round(this.rightAtBottom),
        asymmetryPct: Math.round(this.asymSum / Math.max(1, this.framesInRep)),
        eccentricSec,
        pauseSec,
        concentricSec,
        totalSec,
        formScore: Math.round(this.formSum / Math.max(1, this.framesInRep)),
      };

      this.phase = 'ready';
      this.phaseStartMs = nowMs;
      return { phase: this.phase, completedRep };
    }

    return { phase: this.phase, completedRep: null };
  }
}
