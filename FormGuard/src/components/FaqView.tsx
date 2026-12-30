import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Info, Lock, TrendingUp } from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqSection {
  id: string;
  eyebrow: string;
  title: string;
  icon: React.FC<{ className?: string }>;
  items: FaqItem[];
}

const FAQ_SECTIONS: FaqSection[] = [
  {
    id: 'privacy',
    eyebrow: 'Section 01',
    title: 'Privacy & Security',
    icon: Lock,
    items: [
      {
        id: 'local-mediapipe',
        question: 'Does my webcam video ever leave my device?',
        answer:
          'Never. FormGuard runs AI pose detection (@mediapipe/tasks-vision PoseLandmarker) 100% locally inside your browser using WebAssembly/WebGL. Zero video frames, images, or biometric streams are ever transmitted or uploaded to any server.',
      },
      {
        id: 'local-storage',
        question: 'Where are my profiles, logs, and workouts stored?',
        answer:
          'Every profile has its own isolated namespace in your browser’s localStorage under formguard_user_<id>. Your saved custom workouts, session history, notes, and optional Form Breakdown snapshots stay strictly on your device. Clearing browser storage removes them permanently.',
      },
      {
        id: 'snapshots',
        question: 'What happens with the Form Breakdown snapshots?',
        answer:
          'During AI Camera Coach sessions, up to 4 lightweight (~400px-wide) JPEG snapshots are captured locally if a rep drops below 70 form score or exceeds 12% asymmetry. They are only shown in your Session Debrief modal and printable local PDF report—never sent anywhere.',
      },
    ],
  },
  {
    id: 'metrics',
    eyebrow: 'Section 02',
    title: 'How the Metrics Work',
    icon: TrendingUp,
    items: [
      {
        id: 'asymmetry',
        question: 'Left / Right Asymmetry %',
        answer:
          'When both sides of your body are visible, FormGuard measures your left and right primary joint angles simultaneously (for example, left vs. right knee flexion during squats, or elbows during push-ups). Asymmetry % is the difference divided by the average angle. Whenever variance exceeds 10%, a gentle ochre/rust alert badge highlights the shift so you can balance pressure across both sides.',
      },
      {
        id: 'acwr',
        question: 'Acute:Chronic Workload Ratio (Injury Risk)',
        answer:
          'Each session’s training load is estimated with a simple session-RPE formula (duration × fatigue rating in arbitrary units, AU). ACWR divides your Acute load (last 7 days) by your Chronic load (rolling weekly average across 14 days). Below 1.15 suggests Low risk (steady balance), 1.15–1.35 indicates Moderate ramp, and above 1.35 flags High risk (rapid spike).',
      },
      {
        id: 'tempo',
        question: 'Eccentric / Pause / Concentric Tempo',
        answer:
          'Each rep is automatically broken into three phases in seconds: Eccentric (controlled lowering), Pause (momentary bottom hold), and Concentric (lifting/pressing back up). Displayed as e.g. “2.1s / 0.4s / 1.2s”, it helps spot rushed descents that reduce control and joint stability.',
      },
      {
        id: 'fatigue-index',
        question: 'Fatigue Index (0–100)',
        answer:
          'FormGuard compares the average rep speed (total duration) of your last 3 reps against your first 3 reps. If your final reps noticeably slow down relative to your fresh baseline, the Fatigue Index climbs to help you recognize productive effort vs. form breakdown.',
      },
    ],
  },
  {
    id: 'troubleshooting',
    eyebrow: 'Section 03',
    title: 'Using FormGuard & Troubleshooting',
    icon: HelpCircle,
    items: [
      {
        id: 'lighting',
        question: 'Tips for camera lighting and phone placement',
        answer:
          'Prop your device about 6–8 feet back at hip height so your entire body stays inside the frame from head to ankles. Face a soft light source (avoid standing directly in front of bright windows) and wear clothing that contrasts slightly with the background for rock-steady angle arcs.',
      },
      {
        id: 'mobile-desktop',
        question: 'Mobile vs. desktop usage',
        answer:
          'On desktop, the full warm-linen left sidebar and wide analytics tables are shown. On phones and tablets, navigation collapses into a fixed 5-tab bottom bar (Home, Coach, Workouts, Logs, FAQ), KPI cards stack in a clean 2×2 grid, Activity Log displays editorial cards, and the camera frame switches to a portrait-friendly 3:4 aspect ratio.',
      },
      {
        id: 'flip-camera',
        question: 'How do I flip between front and rear cameras?',
        answer:
          'In Live Session → AI Camera Coach, tap the “Flip Camera” button in the bottom-right corner of the frame. Rear camera mode (“environment”) automatically disables mirroring so joint angle readouts and snapshots stay natural and readable.',
      },
      {
        id: 'reset-demo',
        question: 'No webcam, or want to reset the demo data?',
        answer:
          'Use Quick Timer / Manual mode anytime to track timer, reps (tap or Spacebar), posture check cues, tempo, and Session Debriefs without a webcam. To restore the clean 14-day pre-seeded dataset, click “Reset Demo Data” in the top header.',
      },
    ],
  },
];

export const FaqView: React.FC = () => {
  const [openId, setOpenId] = useState<string>('local-mediapipe');

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#968677]">
          Transparency &amp; Guide
        </p>
        <h2 className="font-editorial text-2xl sm:text-[30px] font-medium tracking-tight text-[#2B231D] mt-1 leading-tight">
          FAQ &amp; Transparency
        </h2>
        <p className="text-sm text-[#6B5E53] mt-1.5 leading-relaxed">
          Clear, plain-English documentation on local privacy, biomechanical heuristics, and getting
          the most from FormGuard on desktop or mobile.
        </p>
      </div>

      <div className="space-y-7">
        {FAQ_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <section key={section.id} className="space-y-3">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#EDE7DE]">
                <Icon className="w-4 h-4 text-[#B85A38] stroke-[1.75] shrink-0" />
                <div>
                  <span className="text-[10px] uppercase tracking-[0.14em] font-semibold text-[#968677] mr-2">
                    {section.eyebrow}
                  </span>
                  <h3 className="font-editorial text-xl font-medium text-[#2B231D] inline">
                    {section.title}
                  </h3>
                </div>
              </div>

              <div className="space-y-2.5">
                {section.items.map((item) => {
                  const isOpen = openId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#EAE4DC] shadow-[0_1px_3px_rgba(43,36,29,0.04)] overflow-hidden transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? '' : item.id)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FBF9F6] transition-colors cursor-pointer"
                      >
                        <span className="font-editorial text-[16.5px] font-medium text-[#2B231D] leading-snug">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#8A7E72] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#B85A38]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 pt-1 border-t border-[#F0EAE0] text-[13.5px] text-[#5C5248] leading-relaxed">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Educational Disclaimer Note */}
      <div className="rounded-xl bg-[#FAF1E4] border border-[#E9D4B6] p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#C88338] shrink-0 mt-0.5" />
        <p className="text-xs text-[#6B4A1E] leading-relaxed">
          <strong className="font-semibold text-[#2B231D]">Medical Disclaimer:</strong> FormGuard
          provides educational fitness feedback and heuristic movement analytics only. It is not a
          substitute for medical advice, diagnosis, or professional physical therapy guidance.
        </p>
      </div>
    </div>
  );
};
