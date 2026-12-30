import React, { useState } from 'react';
import {
  Home,
  Radio,
  Dumbbell,
  ClipboardList,
  HelpCircle,
  RotateCcw,
  Play,
  Flame,
  Info,
  LogOut,
  X,
} from 'lucide-react';
import type { NavView } from '../types';
import type { UserAccount } from '../utils/authStorage';

interface LayoutProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  onResetDemoData: () => void;
  onOpenOnboarding: () => void;
  onSignOut: () => void;
  user: UserAccount;
  isLiveActive: boolean;
  liveElapsedLabel: string;
  streakDays: number;
  readinessScore: number;
  alertCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  subtitle: string;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: Home,
    subtitle: 'Overview & load balance',
  },
  {
    id: 'live',
    label: 'Live Session',
    shortLabel: 'Coach',
    icon: Radio,
    subtitle: 'Timer & posture coach',
  },
  {
    id: 'workouts',
    label: 'Workouts',
    shortLabel: 'Workouts',
    icon: Dumbbell,
    subtitle: 'Guided session templates',
  },
  {
    id: 'log',
    label: 'Activity Log',
    shortLabel: 'Logs',
    icon: ClipboardList,
    subtitle: '14-day training ledger',
  },
  {
    id: 'faq',
    label: 'FAQ & Transparency',
    shortLabel: 'FAQ',
    icon: HelpCircle,
    subtitle: 'Privacy & metric guide',
  },
];

export const Layout: React.FC<LayoutProps> = ({
  activeView,
  onSelectView,
  onResetDemoData,
  onOpenOnboarding,
  onSignOut,
  user,
  isLiveActive,
  liveElapsedLabel,
  streakDays,
  readinessScore,
  alertCount,
  children,
}) => {
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const currentMeta = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];
  const userInitial = (user.name.trim()[0] || 'U').toUpperCase();

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen flex bg-[#FBF9F6] text-[#2B231D]">
      {/* Desktop Warm-Linen Editorial Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#F7F3EC] border-r border-[#EDE7DE] z-30">
        {/* Editorial Brandmark */}
        <div className="px-6 py-5 border-b border-[#EDE7DE]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#2F3E32] text-[#FBF9F6] flex items-center justify-center font-serif italic font-semibold text-sm shrink-0">
              F
            </div>
            <div className="min-w-0">
              <div className="font-editorial text-[17px] font-medium tracking-tight text-[#2B231D] leading-none">
                FormGuard
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#968677] mt-1">
                PhysTech &apos;27
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto" aria-label="Main navigation">
          <div className="px-3 mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#968677]">
            Journal
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative w-full group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#EFE8DD] text-[#2B231D]'
                    : 'text-[#6B5E53] hover:text-[#2B231D] hover:bg-[#F1EBE1]'
                }`}
              >
                {/* Organic Rust Active Bar */}
                {active && (
                  <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#B85A38]" />
                )}
                <div className="relative shrink-0">
                  <Icon
                    className={`w-[17px] h-[17px] stroke-[1.75] transition-colors ${
                      active ? 'text-[#B85A38]' : 'text-[#8A7E72] group-hover:text-[#2B231D]'
                    }`}
                  />
                  {item.id === 'live' && isLiveActive && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#B85A38] animate-pulse" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-medium leading-tight flex items-center justify-between gap-2">
                    <span>{item.label}</span>
                    {item.id === 'live' && isLiveActive && (
                      <span className="text-[10px] font-mono text-[#91462A] bg-[#FBF3EE] border border-[#E6C9BD] px-1.5 py-0.5 rounded tabular-nums">
                        {liveElapsedLabel}
                      </span>
                    )}
                    {item.id === 'log' && alertCount > 0 && (
                      <span className="text-[10px] font-semibold text-[#91462A] bg-[#FBF3EE] border border-[#E6C9BD] px-1.5 py-0.5 rounded-full tabular-nums">
                        {alertCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#968677] truncate mt-0.5">{item.subtitle}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom Readiness Note */}
        <div className="p-4 border-t border-[#EDE7DE]">
          <div className="rounded-xl bg-[#FFFFFF] border border-[#EAE4DC] p-3.5 shadow-[0_1px_3px_rgba(43,36,29,0.04)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#968677]">
                Readiness Index
              </span>
              <span className="text-xs font-semibold tabular-nums text-[#2F3E32]">
                {readinessScore}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#F0EAE0] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(8, Math.min(100, readinessScore))}%`,
                  backgroundColor:
                    readinessScore >= 85 ? '#6E7D62' : readinessScore >= 72 ? '#C88338' : '#B85A38',
                }}
              />
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-[#F0EAE0] flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#6B5E53]">
                <Flame className="w-3.5 h-3.5 text-[#C88338] stroke-[1.75]" />
                {streakDays}-day rhythm
              </span>
              <span className="text-[#6E7D62] font-medium">Balanced</span>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-[#FFFFFF] border border-[#EAE4DC] p-3 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#F5EFE6] border border-[#E2D9CD] text-[#2F3E32] font-editorial font-semibold text-sm flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-[#2B231D] truncate flex items-center gap-1.5">
                {user.name}
                {user.isDemo && (
                  <span className="text-[9px] font-semibold uppercase tracking-wider px-1 py-0.5 rounded bg-[#F2F5EF] text-[#3D4C3A] border border-[#CFD7C7]">
                    Demo
                  </span>
                )}
              </div>
              <div className="text-[10.5px] text-[#968677] truncate">
                {user.goal ?? user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="p-1.5 rounded-lg text-[#8A7E72] hover:text-[#91462A] hover:bg-[#FBF3EE] transition-colors cursor-pointer shrink-0"
              title="Switch profile / Sign out"
              aria-label="Switch profile or sign out"
            >
              <LogOut className="w-4 h-4 stroke-[1.75]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Editorial Header (with iOS notch safe-area padding) */}
        <header className="sticky top-0 z-20 pt-[env(safe-area-inset-top)] bg-[#FBF9F6]/92 backdrop-blur-md border-b border-[#EDE7DE]">
          <div className="h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Brandmark */}
            <div className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg bg-[#2F3E32] text-[#FBF9F6] font-serif italic font-semibold text-sm shrink-0">
              F
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="font-editorial text-xl sm:text-[22px] font-medium tracking-tight text-[#2B231D] truncate">
                  {currentMeta.label}
                </h1>
                {isLiveActive && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FBF3EE] border border-[#E6C9BD] text-[#91462A]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#B85A38] animate-pulse" />
                    REC {liveElapsedLabel}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#968677] truncate hidden sm:block">{todayFormatted}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Replay Doodle Onboarding Guide */}
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#6B5E53] hover:text-[#2B231D] bg-[#F5EFE6] hover:bg-[#ECE3D6] border border-[#E2D9CD] transition-colors cursor-pointer"
              title="Replay Welcome & Onboarding Guide"
              aria-label="Replay onboarding guide"
            >
              <HelpCircle className="w-4 h-4 stroke-[1.75]" />
            </button>

            {/* Mobile Switch Profile / Sign Out */}
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#6B5E53] hover:text-[#91462A] bg-[#F5EFE6] hover:bg-[#FBF3EE] border border-[#E2D9CD] transition-colors cursor-pointer"
              title="Switch profile / Sign out"
              aria-label="Switch profile or sign out"
            >
              <LogOut className="w-4 h-4 stroke-[1.75]" />
            </button>

            {/* Reset Demo Data button in header */}
            <button
              type="button"
              onClick={onResetDemoData}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#F5EFE6] text-[#2B231D] hover:bg-[#ECE3D6] border border-[#E2D9CD] transition-colors cursor-pointer"
              title="Reset Demo Data (restore default 14-day mock logs)"
              aria-label="Reset Demo Data"
            >
              <RotateCcw className="w-4 h-4 text-[#6B5E53] stroke-[1.75]" />
              <span className="hidden sm:inline">Reset Demo Data</span>
            </button>

            {activeView !== 'live' && (
              <button
                type="button"
                onClick={() => onSelectView('live')}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-[#B85A38] text-[#FBF9F6] hover:bg-[#A34D2E] transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">
                  {isLiveActive ? 'Return to Session' : 'Start Session'}
                </span>
                <span className="sm:hidden">{isLiveActive ? 'Resume' : 'Start'}</span>
              </button>
            )}
          </div>
          </div>
        </header>

        {/* Page Content with Generous Editorial Breathing Room */}
        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-10 max-w-[1400px] w-full mx-auto flex flex-col">
          <div key={activeView} className="animate-fg-fade-up flex-1">
            {children}
          </div>

          {/* Subtle Educational Disclaimer Footer */}
          <footer className="mt-10 pt-5 border-t border-[#EDE7DE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#968677]">
            <div className="flex items-start sm:items-center gap-2">
              <Info className="w-3.5 h-3.5 text-[#968677] stroke-[1.75] shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Form scores, ACWR estimates, and injury risk indicators are for{' '}
                <strong className="font-medium text-[#6B5E53]">educational fitness tracking only</strong>{' '}
                and not medical advice.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDisclaimer(true)}
              className="self-start sm:self-auto text-[#2F3E32] hover:text-[#B85A38] underline underline-offset-2 shrink-0 cursor-pointer font-medium transition-colors"
            >
              Read disclaimer
            </button>
          </footer>
        </main>

        {/* Disclaimer Modal */}
        {showDisclaimer && (
          <div
            className="fixed inset-0 z-50 bg-[#2B231D]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Educational Fitness Disclaimer"
            onClick={() => setShowDisclaimer(false)}
          >
            <div
              className="fg-card w-full max-w-md rounded-xl p-6 space-y-4 shadow-[0_20px_50px_-15px_rgba(43,36,29,0.22)] animate-fg-fade-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF1E4] border border-[#E9D4B6] flex items-center justify-center text-[#9C6223]">
                    <Info className="w-4.5 h-4.5 stroke-[1.75]" />
                  </div>
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#2B231D]">
                      Educational Use Disclaimer
                    </h3>
                    <p className="text-[11px] text-[#968677]">FormGuard / PhysTech &apos;27</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDisclaimer(false)}
                  className="p-1.5 rounded-lg text-[#968677] hover:text-[#2B231D] hover:bg-[#F5EFE6] cursor-pointer"
                  aria-label="Close disclaimer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-[13px] text-[#6B5E53] leading-relaxed">
                <p>
                  All biomechanical form scores, joint angles, recovery scores, and Acute:Chronic
                  Workload Ratio (ACWR) injury-risk levels displayed in FormGuard are generated
                  client-side using heuristic algorithms for{' '}
                  <strong className="font-medium text-[#2B231D]">
                    educational and general fitness tracking only
                  </strong>
                  .
                </p>
                <p>
                  They are <strong className="font-medium text-[#2B231D]">not medical advice</strong>,
                  diagnosis, or physical therapy guidance. Always consult a qualified healthcare
                  provider or certified coach if you experience pain or injury.
                </p>
                <p className="text-xs text-[#968677] pt-1 border-t border-[#F0EAE0]">
                  Privacy note: Session logs remain locally in your browser&apos;s{' '}
                  <span className="font-mono text-[#2F3E32]">localStorage</span>. Webcam frames
                  processed by MediaPipe never leave your device.
                </p>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowDisclaimer(false)}
                  className="px-4 py-2 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-xs font-medium cursor-pointer transition-colors"
                >
                  Understood
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile / Tablet Fixed 5-Tab Bottom Navigation */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF]/96 backdrop-blur-md border-t border-[#EDE7DE] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(43,36,29,0.05)]"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-5 h-16 px-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    active ? 'text-[#B85A38]' : 'text-[#8A7E72] hover:text-[#2B231D]'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 w-8 h-[2.5px] rounded-b-full bg-[#B85A38]" />
                  )}
                  <div className="relative">
                    <Icon className="w-[19px] h-[19px] stroke-[1.75]" />
                    {item.id === 'live' && isLiveActive && (
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#B85A38] animate-pulse" />
                    )}
                    {item.id === 'log' && alertCount > 0 && !active && (
                      <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#B85A38] text-[#FBF9F6] text-[9px] font-semibold flex items-center justify-center">
                        {alertCount}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium tracking-tight">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
