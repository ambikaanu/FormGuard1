import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Clock,
  Edit3,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  LiveExerciseType,
  WorkoutEquipment,
  WorkoutExercise,
  WorkoutLevel,
  WorkoutPhase,
  WorkoutPlan,
} from '../types';
import {
  EXERCISE_LIBRARY,
  generateWorkoutPlan,
  PRIMARY_GOALS,
  WORKOUT_DURATIONS,
  WORKOUT_EQUIPMENT,
  WORKOUT_LEVELS,
} from '../utils/workoutGenerator';
import { ActivityBadge } from './ActivityIcon';

interface WorkoutsViewProps {
  savedPlans: WorkoutPlan[];
  userGoal?: string;
  onSavePlan: (plan: WorkoutPlan) => void;
  onDeletePlan: (planId: string) => void;
  onStartPlan: (plan: WorkoutPlan) => void;
}

type WorkoutsTab = 'generator' | 'builder' | 'saved';

const PHASES: WorkoutPhase[] = ['Warm-up', 'Main Circuit', 'Cool-down'];
const MAPPED_TYPES: Array<{ id: LiveExerciseType; label: string }> = [
  { id: 'squats', label: 'Squats' },
  { id: 'pushups', label: 'Push-ups' },
  { id: 'plank', label: 'Plank' },
  { id: 'yoga', label: 'Yoga Flow' },
  { id: 'custom', label: 'Custom' },
];

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  savedPlans,
  userGoal,
  onSavePlan,
  onDeletePlan,
  onStartPlan,
}) => {
  const defaultGoal = PRIMARY_GOALS.find((g) =>
    userGoal ? g.toLowerCase().includes(userGoal.toLowerCase().split(' ')[0]) : false
  ) ?? PRIMARY_GOALS[0];

  const [tab, setTab] = useState<WorkoutsTab>('generator');

  // Goal Generator state
  const [primaryGoal, setPrimaryGoal] = useState<string>(defaultGoal);
  const [customGoalText, setCustomGoalText] = useState<string>('');
  const [level, setLevel] = useState<WorkoutLevel>('Intermediate');
  const [durationMin, setDurationMin] = useState<number>(20);
  const [equipment, setEquipment] = useState<WorkoutEquipment>('Bodyweight Only');
  const [generatedPlan, setGeneratedPlan] = useState<WorkoutPlan>(() =>
    generateWorkoutPlan({
      primaryGoal: defaultGoal,
      customGoalText: '',
      level: 'Intermediate',
      durationMin: 20,
      equipment: 'Bodyweight Only',
    })
  );
  const [justSavedId, setJustSavedId] = useState<string | null>(null);

  // Manual Custom Builder state
  const [builderTitle, setBuilderTitle] = useState<string>('My Balanced Routine');
  const [builderExercises, setBuilderExercises] = useState<WorkoutExercise[]>(() => [
    {
      id: 'b-init-1',
      name: 'Cat-Cow Thoracic Wave',
      phase: 'Warm-up',
      mappedType: 'yoga',
      sets: 2,
      repsOrTime: '8 slow breaths',
      restSec: 20,
      formCue: 'Articulate slowly through the spine with soft shoulders.',
    },
    {
      id: 'b-init-2',
      name: 'Tempo Bodyweight Squats',
      phase: 'Main Circuit',
      mappedType: 'squats',
      sets: 3,
      repsOrTime: '12 reps',
      restSec: 45,
      formCue: 'Keep chest tall and knees tracking over mid-toes.',
    },
    {
      id: 'b-init-3',
      name: 'Strict Alignment Push-ups',
      phase: 'Main Circuit',
      mappedType: 'pushups',
      sets: 3,
      repsOrTime: '10 reps',
      restSec: 45,
      formCue: 'Hold a crisp straight line from shoulders to heels.',
    },
  ]);
  const [newExName, setNewExName] = useState('');
  const [newExPhase, setNewExPhase] = useState<WorkoutPhase>('Main Circuit');
  const [newExType, setNewExType] = useState<LiveExerciseType>('custom');
  const [newExSets, setNewExSets] = useState(3);
  const [newExReps, setNewExReps] = useState('12 reps');
  const [newExRest, setNewExRest] = useState(45);
  const [newExCue, setNewExCue] = useState('');

  const handleGenerate = () => {
    const plan = generateWorkoutPlan({
      primaryGoal,
      customGoalText,
      level,
      durationMin,
      equipment,
    });
    setGeneratedPlan(plan);
    setJustSavedId(null);
  };

  const handleSaveGenerated = (plan: WorkoutPlan) => {
    onSavePlan(plan);
    setJustSavedId(plan.id);
  };

  const handleEditInBuilder = (plan: WorkoutPlan) => {
    setBuilderTitle(plan.title);
    setBuilderExercises(plan.exercises.map((e) => ({ ...e })));
    setTab('builder');
  };

  const handleAddFromLibrary = (idx: number) => {
    const tpl = EXERCISE_LIBRARY[idx];
    if (!tpl) return;
    setBuilderExercises((prev) => [
      ...prev,
      {
        id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: tpl.name,
        phase: tpl.phase,
        mappedType: tpl.mappedType,
        sets: tpl.baseSets,
        repsOrTime: tpl.baseReps,
        restSec: tpl.baseRest,
        formCue: tpl.formCue,
      },
    ]);
  };

  const handleAddCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim()) return;
    setBuilderExercises((prev) => [
      ...prev,
      {
        id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: newExName.trim(),
        phase: newExPhase,
        mappedType: newExType,
        sets: Math.max(1, Number(newExSets) || 3),
        repsOrTime: newExReps.trim() || '10 reps',
        restSec: Math.max(0, Number(newExRest) || 0),
        formCue: newExCue.trim() || 'Control tempo and keep core engaged.',
      },
    ]);
    setNewExName('');
    setNewExCue('');
  };

  const moveExercise = (index: number, delta: -1 | 1) => {
    setBuilderExercises((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const updateBuilderEx = (id: string, patch: Partial<WorkoutExercise>) => {
    setBuilderExercises((prev) => prev.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)));
  };

  const buildCurrentCustomPlan = (): WorkoutPlan => ({
    id: `custom-${Date.now().toString(36)}`,
    title: builderTitle.trim() || 'Custom Routine',
    goalLabel: 'Custom Builder',
    level,
    durationMin: Math.max(10, builderExercises.length * 3),
    equipment,
    exercises: builderExercises,
    createdAt: new Date().toISOString(),
    isCustom: true,
  });

  const groupedGenerated = useMemo(
    () =>
      PHASES.map((phase) => ({
        phase,
        items: generatedPlan.exercises.filter((ex) => ex.phase === phase),
      })).filter((g) => g.items.length > 0),
    [generatedPlan]
  );

  return (
    <div className="space-y-6">
      {/* Editorial Heading & Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#968677]">
            Training Studio
          </p>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-medium tracking-tight text-[#2B231D] mt-1 leading-tight">
            Workout Builder &amp; Goal Generator
          </h2>
        </div>

        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD] self-start">
          {(
            [
              { id: 'generator', label: 'Goal Generator' },
              { id: 'builder', label: 'Custom Builder' },
              { id: 'saved', label: `Saved (${savedPlans.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                  : 'text-[#6B5E53] hover:text-[#2B231D]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: GOAL GENERATOR */}
      {tab === 'generator' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Controls Panel */}
          <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-5 space-y-5">
            <div className="space-y-2">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Primary Goal
              </div>
              <div className="flex flex-wrap gap-2">
                {PRIMARY_GOALS.map((goal) => {
                  const active = primaryGoal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => setPrimaryGoal(goal)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2F3E32] border-[#2F3E32] text-[#FBF9F6]'
                          : 'bg-[#FBF9F6] border-[#EDE7DE] text-[#2B231D] hover:bg-[#F5EFE6]'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Experience
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD]">
                  {WORKOUT_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`min-h-[38px] rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        level === lvl
                          ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                          : 'text-[#6B5E53]'
                      }`}
                    >
                      {lvl.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                  Available Time
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD]">
                  {WORKOUT_DURATIONS.map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setDurationMin(min)}
                      className={`min-h-[38px] rounded-lg text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                        durationMin === min
                          ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                          : 'text-[#6B5E53]'
                      }`}
                    >
                      {min}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Equipment
              </div>
              <div className="flex flex-wrap gap-2">
                {WORKOUT_EQUIPMENT.map((eq) => {
                  const active = equipment === eq;
                  return (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => setEquipment(eq)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FAF1E4] border-[#E9D4B6] text-[#9C6223]'
                          : 'bg-[#FBF9F6] border-[#EDE7DE] text-[#6B5E53] hover:text-[#2B231D]'
                      }`}
                    >
                      {eq}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="custom-goal-text"
                className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677]"
              >
                Or Describe a Custom Goal <span className="font-normal normal-case">(optional)</span>
              </label>
              <textarea
                id="custom-goal-text"
                rows={2}
                value={customGoalText}
                onChange={(e) => setCustomGoalText(e.target.value)}
                placeholder='e.g., "I sit at a desk 8 hours a day and want stronger hips and shoulders"'
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs sm:text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38] resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F3E32] hover:bg-[#243026] text-[#FBF9F6] text-sm font-medium transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#E9D4B6]" />
              Generate Structured Plan
            </button>
          </div>

          {/* Generated Plan Preview */}
          <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-7 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#F0EAE0]">
                <div className="space-y-1">
                  <p className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                    {generatedPlan.level} · {generatedPlan.equipment} · {generatedPlan.durationMin} min
                  </p>
                  <h3 className="font-editorial text-2xl font-medium text-[#2B231D]">
                    {generatedPlan.title}
                  </h3>
                  <p className="text-xs text-[#6B5E53]">Focus: {generatedPlan.goalLabel}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditInBuilder(generatedPlan)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Customize
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveGenerated(generatedPlan)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2F5EF] hover:bg-[#E7ECE2] border border-[#CFD7C7] text-xs font-medium text-[#3D4C3A] cursor-pointer"
                  >
                    {justSavedId === generatedPlan.id ? (
                      <BookmarkCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                    {justSavedId === generatedPlan.id ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {groupedGenerated.map((group) => (
                  <div key={group.phase} className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border ${
                          group.phase === 'Warm-up'
                            ? 'bg-[#FAF1E4] border-[#E9D4B6] text-[#9C6223]'
                            : group.phase === 'Main Circuit'
                              ? 'bg-[#FBF3EE] border-[#E6C9BD] text-[#91462A]'
                              : 'bg-[#F2F5EF] border-[#CFD7C7] text-[#3D4C3A]'
                        }`}
                      >
                        {group.phase}
                      </span>
                      <span className="text-[11px] text-[#968677] tabular-nums">
                        {group.items.length} exercise{group.items.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.items.map((ex) => (
                        <div
                          key={ex.id}
                          className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13.5px] font-medium text-[#2B231D]">
                                {ex.name}
                              </span>
                              <ActivityBadge type={ex.mappedType} />
                            </div>
                            <p className="text-xs text-[#6B5E53] leading-snug">{ex.formCue}</p>
                          </div>
                          <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5 text-xs tabular-nums shrink-0">
                            <span className="font-mono font-semibold text-[#2B231D]">
                              {ex.sets} × {ex.repsOrTime}
                            </span>
                            {ex.restSec > 0 && (
                              <span className="text-[11px] text-[#968677]">
                                Rest {ex.restSec}s
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0EAE0] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#968677] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {generatedPlan.exercises.length} exercises queued for Live Coach
              </span>
              <button
                type="button"
                onClick={() => onStartPlan(generatedPlan)}
                className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-sm font-medium transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL CUSTOM BUILDER */}
      {tab === 'builder' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Current Routine Editor */}
          <div className="fg-card rounded-xl p-5 sm:p-6 xl:col-span-7 space-y-4">
            <div className="flex flex-col gap-3 pb-4 border-b border-[#F0EAE0]">
              <input
                type="text"
                value={builderTitle}
                onChange={(e) => setBuilderTitle(e.target.value)}
                aria-label="Workout plan title"
                placeholder="Routine title"
                className="w-full min-w-0 px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] font-editorial text-xl font-medium text-[#2B231D] focus:outline-none focus:border-[#B85A38]"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={builderExercises.length === 0}
                  onClick={() => {
                    const plan = buildCurrentCustomPlan();
                    onSavePlan(plan);
                    setTab('saved');
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F2F5EF] hover:bg-[#E7ECE2] border border-[#CFD7C7] text-xs font-medium text-[#3D4C3A] disabled:opacity-45 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Save to Profile
                </button>
                <button
                  type="button"
                  disabled={builderExercises.length === 0}
                  onClick={() => onStartPlan(buildCurrentCustomPlan())}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs font-medium disabled:opacity-45 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Start Session
                </button>
              </div>
            </div>

            {builderExercises.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#968677] border border-dashed border-[#E2D9CD] rounded-xl bg-[#FBF9F6]">
                Add exercises from the library or create your own on the right.
              </div>
            ) : (
              <div className="space-y-2.5">
                {builderExercises.map((ex, idx) => (
                  <div
                    key={ex.id}
                    className="rounded-xl bg-[#FBF9F6] border border-[#EDE7DE] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-[#968677] w-5">{idx + 1}.</span>
                      <input
                        type="text"
                        value={ex.name}
                        onChange={(e) => updateBuilderEx(ex.id, { name: e.target.value })}
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9CD] text-xs sm:text-sm font-medium text-[#2B231D] focus:outline-none focus:border-[#B85A38]"
                      />
                      <button
                        type="button"
                        onClick={() => moveExercise(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg text-[#6B5E53] hover:bg-[#F5EFE6] disabled:opacity-30 cursor-pointer"
                        aria-label="Move exercise up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveExercise(idx, 1)}
                        disabled={idx === builderExercises.length - 1}
                        className="p-1.5 rounded-lg text-[#6B5E53] hover:bg-[#F5EFE6] disabled:opacity-30 cursor-pointer"
                        aria-label="Move exercise down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setBuilderExercises((prev) => prev.filter((item) => item.id !== ex.id))
                        }
                        className="p-1.5 rounded-lg text-[#968677] hover:text-[#91462A] hover:bg-[#FBF3EE] cursor-pointer"
                        aria-label="Remove exercise"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-7">
                      <label className="space-y-1">
                        <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                          Phase
                        </span>
                        <select
                          value={ex.phase}
                          onChange={(e) =>
                            updateBuilderEx(ex.id, { phase: e.target.value as WorkoutPhase })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9CD] text-[11px] text-[#2B231D]"
                        >
                          {PHASES.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                          Sets
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={ex.sets}
                          onChange={(e) =>
                            updateBuilderEx(ex.id, { sets: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9CD] text-[11px] text-[#2B231D] tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                          Reps / Time
                        </span>
                        <input
                          type="text"
                          value={ex.repsOrTime}
                          onChange={(e) => updateBuilderEx(ex.id, { repsOrTime: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9CD] text-[11px] text-[#2B231D]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                          Rest (s)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={ex.restSec}
                          onChange={(e) =>
                            updateBuilderEx(ex.id, { restSec: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2D9CD] text-[11px] text-[#2B231D] tabular-nums"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Add Custom + Quick Library */}
          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleAddCustomExercise} className="fg-card rounded-xl p-5 space-y-3">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Add Custom Exercise
              </div>
              <input
                type="text"
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                placeholder="Exercise name (e.g., Cossack Squat)"
                className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D]"
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                    Phase
                  </span>
                  <select
                    value={newExPhase}
                    onChange={(e) => setNewExPhase(e.target.value as WorkoutPhase)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D]"
                  >
                    {PHASES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                    Coach Tracking
                  </span>
                  <select
                    value={newExType}
                    onChange={(e) => setNewExType(e.target.value as LiveExerciseType)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D]"
                  >
                    {MAPPED_TYPES.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                    Sets
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newExSets}
                    onChange={(e) => setNewExSets(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D] tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                    Reps / Time
                  </span>
                  <input
                    type="text"
                    value={newExReps}
                    onChange={(e) => setNewExReps(e.target.value)}
                    placeholder="12 reps"
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[9.5px] uppercase tracking-wider font-semibold text-[#968677]">
                    Rest (s)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={240}
                    value={newExRest}
                    onChange={(e) => setNewExRest(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D] tabular-nums"
                  />
                </label>
              </div>
              <input
                type="text"
                value={newExCue}
                onChange={(e) => setNewExCue(e.target.value)}
                placeholder="Form cue (optional)"
                className="w-full px-3 py-2 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-xs text-[#2B231D]"
              />
              <button
                type="submit"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2F3E32] hover:bg-[#243026] text-[#FBF9F6] text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add to Routine
              </button>
            </form>

            <div className="fg-card rounded-xl p-5 space-y-2.5 max-h-[300px] overflow-y-auto">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-[#968677]">
                Quick-Add from Library
              </div>
              {EXERCISE_LIBRARY.slice(0, 12).map((tpl, i) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => handleAddFromLibrary(i)}
                  className="w-full text-left px-3 py-2 rounded-lg bg-[#FBF9F6] hover:bg-[#F5EFE6] border border-[#EDE7DE] flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#2B231D] truncate">{tpl.name}</div>
                    <div className="text-[10.5px] text-[#968677]">
                      {tpl.phase} · {tpl.baseSets} × {tpl.baseReps}
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-[#B85A38] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SAVED PLANS */}
      {tab === 'saved' && (
        <>
          {savedPlans.length === 0 ? (
            <div className="fg-card rounded-xl p-10 text-center space-y-3">
              <Bookmark className="w-8 h-8 text-[#B5A89B] stroke-[1.5] mx-auto" />
              <h3 className="font-editorial text-xl font-medium text-[#2B231D]">
                No saved routines yet
              </h3>
              <p className="text-sm text-[#6B5E53]">
                Save any generated or custom workout to access it here anytime on your profile.
              </p>
              <button
                type="button"
                onClick={() => setTab('generator')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs font-medium cursor-pointer"
              >
                Open Goal Generator
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {savedPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="fg-card fg-card-hover rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-[#F5EFE6] border border-[#E2D9CD] text-[#6B5E53]">
                        {plan.level} · {plan.durationMin}m
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeletePlan(plan.id)}
                        className="p-1.5 rounded-lg text-[#968677] hover:text-[#91462A] hover:bg-[#FBF3EE] cursor-pointer"
                        aria-label={`Delete ${plan.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="font-editorial text-xl font-medium text-[#2B231D]">
                      {plan.title}
                    </h3>
                    <p className="text-xs text-[#6B5E53]">
                      {plan.equipment} · {plan.exercises.length} exercises
                    </p>
                    <ul className="space-y-1 pt-1 text-xs text-[#5C5248]">
                      {plan.exercises.slice(0, 4).map((ex) => (
                        <li key={ex.id} className="truncate">
                          · {ex.name}{' '}
                          <span className="text-[#968677] tabular-nums">
                            ({ex.sets}×{ex.repsOrTime})
                          </span>
                        </li>
                      ))}
                      {plan.exercises.length > 4 && (
                        <li className="text-[11px] text-[#968677]">
                          + {plan.exercises.length - 4} more
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditInBuilder(plan)}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartPlan(plan)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs sm:text-sm font-medium cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Start Session
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
