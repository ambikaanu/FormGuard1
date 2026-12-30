import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { DoodleAthlete } from './DoodleAthlete';

const GOALS = [
  'Consistency',
  'Form Mastery',
  'Injury Prevention',
  'Strength & Control',
] as const;

interface OnboardingModalProps {
  userName: string;
  initialGoal?: string;
  onComplete: (goal?: string) => void;
  onSkip: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  userName,
  initialGoal,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState<string>(initialGoal ?? 'Form Mastery');

  const firstName = userName.trim().split(' ')[0] || 'Athlete';

  const steps: Array<{
    pose: 'wave' | 'coach' | 'chart';
    eyebrow: string;
    title: string;
    body: string;
  }> = [
    {
      pose: 'wave',
      eyebrow: 'Step 1 of 3 · Welcome',
      title: `Hi ${firstName}, set your focus`,
      body: 'Pick a primary goal below so FormGuard can tailor your guided Workouts and coaching cues.',
    },
    {
      pose: 'coach',
      eyebrow: 'Step 2 of 3 · Live Session',
      title: 'Meet the AI Camera Coach',
      body: 'Track reps automatically with live joint angle arcs and calm Voice Coach cues—or switch anytime to Quick Timer / Manual mode with no webcam needed.',
    },
    {
      pose: 'chart',
      eyebrow: 'Step 3 of 3 · Insight Ledger',
      title: 'Track form & asymmetry over time',
      body: 'Spot left/right shifts, review tempo & Fatigue Index, inspect keyframe breakdown snapshots, and export editorial Session Debrief PDFs.',
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#2B231D]/38 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="FormGuard Onboarding Guide"
    >
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#EAE4DC] rounded-xl shadow-[0_24px_60px_-16px_rgba(43,36,29,0.24)] overflow-hidden animate-fg-fade-up">
        {/* Top Skip Bar */}
        <div className="px-5 pt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  i === step ? 'w-6 bg-[#B85A38]' : 'w-2 bg-[#E2D9CD]'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#968677] hover:text-[#2B231D] hover:bg-[#F5EFE6] transition-colors cursor-pointer"
          >
            Skip
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Doodle Illustration + Copy */}
        <div className="px-6 py-5 text-center space-y-4">
          <div className="flex justify-center">
            <DoodleAthlete pose={current.pose} size={136} />
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] tracking-[0.16em] uppercase font-semibold text-[#968677]">
              {current.eyebrow}
            </p>
            <h2 className="font-editorial text-2xl font-medium tracking-tight text-[#2B231D]">
              {current.title}
            </h2>
            <p className="text-[13px] text-[#6B5E53] leading-relaxed max-w-sm mx-auto">
              {current.body}
            </p>
          </div>

          {/* Goal selector pills on Step 1 */}
          {step === 0 && (
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {GOALS.map((goal) => {
                const active = selectedGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setSelectedGoal(goal)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2F3E32] border-[#2F3E32] text-[#FBF9F6]'
                        : 'bg-[#F5EFE6] border-[#E2D9CD] text-[#2B231D] hover:bg-[#ECE3D6]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {goal}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Footer */}
        <div className="px-6 py-4 bg-[#FBF9F6] border-t border-[#EDE7DE] flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] text-xs font-medium text-[#2B231D] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onComplete(selectedGoal);
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            {isLast ? "Let's Begin" : 'Next'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
