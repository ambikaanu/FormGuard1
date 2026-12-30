import React, { useState } from 'react';
import { ArrowRight, Sparkles, UserCheck } from 'lucide-react';
import {
  createUserAccount,
  ensureDemoSeeded,
  listAccounts,
  setActiveUserId,
  signInUser,
  type UserAccount,
} from '../utils/authStorage';
import { DoodleAthlete } from './DoodleAthlete';

interface AuthWelcomeScreenProps {
  onAuthenticated: (user: UserAccount) => void;
}

export const AuthWelcomeScreen: React.FC<AuthWelcomeScreenProps> = ({
  onAuthenticated,
}) => {
  const [tab, setTab] = useState<'signup' | 'signin'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const localProfiles = listAccounts().filter((a) => !a.isDemo);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (tab === 'signup') {
      const res = createUserAccount({ name, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.user);
    } else {
      const res = signInUser({ email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.user);
    }
  };

  const handleExploreDemo = () => {
    const demo = ensureDemoSeeded();
    setActiveUserId(demo.id);
    onAuthenticated(demo);
  };

  const handleQuickSwitch = (account: UserAccount) => {
    setActiveUserId(account.id);
    onAuthenticated(account);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#FBF9F6] text-[#2B231D] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Editorial Hero */}
        <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#2F3E32] text-[#FBF9F6] flex items-center justify-center font-serif italic font-semibold text-sm">
              F
            </div>
            <span className="font-editorial text-lg font-medium tracking-tight text-[#2B231D]">
              FormGuard
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#968677]">
              / PhysTech &apos;27
            </span>
          </div>

          <div className="flex justify-center lg:justify-start">
            <DoodleAthlete pose="wave" size={148} />
          </div>

          <div className="space-y-3">
            <h1 className="font-editorial text-3xl sm:text-[40px] font-medium tracking-tight text-[#2B231D] leading-[1.12]">
              Move thoughtfully. Catch fatigue before it becomes injury.
            </h1>
            <p className="text-sm text-[#6B5E53] leading-relaxed max-w-md mx-auto lg:mx-0">
              A quiet, local-first movement journal combining on-device posture coaching, left/right
              asymmetry tracking, and ACWR workload balance.
            </p>
          </div>

          <div className="flex flex-wrap justify-center lg:justify-start gap-2 pt-1 text-[11px] font-medium">
            <span className="px-2.5 py-1 rounded-md bg-[#F2F5EF] border border-[#CFD7C7] text-[#3D4C3A]">
              On-Device MediaPipe
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#FAF1E4] border border-[#E9D4B6] text-[#9C6223]">
              Tempo &amp; Asymmetry
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#FBF3EE] border border-[#E6C9BD] text-[#91462A]">
              100% Local Privacy
            </span>
          </div>
        </div>

        {/* Right Tactile Auth Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="fg-card rounded-xl p-6 sm:p-7 space-y-5 shadow-[0_8px_30px_-10px_rgba(43,36,29,0.08)]">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-[#E2D9CD]">
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  tab === 'signin'
                    ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                    : 'text-[#6B5E53] hover:text-[#2B231D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  tab === 'signup'
                    ? 'bg-[#FFFFFF] text-[#2B231D] shadow-[0_1px_2px_rgba(43,36,29,0.08)]'
                    : 'text-[#6B5E53] hover:text-[#2B231D]'
                }`}
              >
                Create Profile
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {tab === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-[10px] tracking-wider uppercase font-semibold text-[#968677] mb-1.5"
                >
                  Password <span className="font-normal normal-case tracking-normal">(optional)</span>
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Local passphrase"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FBF9F6] border border-[#E2D9CD] text-sm text-[#2B231D] placeholder-[#968677] focus:outline-none focus:border-[#B85A38]"
                />
              </div>

              {error && (
                <p className="text-xs text-[#91462A] bg-[#FBF3EE] border border-[#E6C9BD] rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#B85A38] hover:bg-[#A34D2E] text-[#FBF9F6] text-sm font-medium transition-colors cursor-pointer"
              >
                {tab === 'signup' ? 'Create Fresh Profile' : 'Enter Journal'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-[#EDE7DE]" />
              <span className="px-3 text-[10px] uppercase tracking-wider font-semibold text-[#968677]">
                Or try instantly
              </span>
              <div className="flex-1 border-t border-[#EDE7DE]" />
            </div>

            {/* Zero-friction Judge Demo CTA */}
            <button
              type="button"
              onClick={handleExploreDemo}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2F5EF] hover:bg-[#E7ECE2] border border-[#CFD7C7] text-[#3D4C3A] text-sm font-medium transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#6E7D62]" />
              Explore Demo Account
            </button>

            {localProfiles.length > 0 && (
              <div className="pt-2 border-t border-[#F0EAE0] space-y-2">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-[#968677]">
                  Saved Local Profiles
                </div>
                <div className="space-y-1.5">
                  {localProfiles.slice(0, 3).map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleQuickSwitch(acc)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#FBF9F6] hover:bg-[#F5EFE6] border border-[#EDE7DE] flex items-center justify-between text-xs transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-[#2B231D] truncate">
                        <UserCheck className="w-3.5 h-3.5 text-[#6E7D62] shrink-0" />
                        {acc.name}
                      </span>
                      <span className="text-[#968677] truncate ml-2">{acc.email}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[10.5px] text-center text-[#968677] leading-relaxed">
              Profiles &amp; workouts are stored strictly in your browser under{' '}
              <span className="font-mono text-[#6B5E53]">formguard_user_&lt;id&gt;</span>.
              Educational fitness tracking only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
