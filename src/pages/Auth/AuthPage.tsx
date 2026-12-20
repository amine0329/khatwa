import { useState } from 'react';
import { ArrowRight, Lock, Mail, Sparkles, User } from 'lucide-react';
import { KhatwaLogo } from '../../components/ui/KhatwaLogo';
import { LanguageSwitcher } from '../../components/ui/LanguageSwitcher';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { useI18n } from '../../i18n/useI18n';
import { supabase } from '../../services/supabase';

interface AuthPageProps {
  onPreviewAsGuest: () => void;
}

type AuthMode = 'login' | 'signup';

export function AuthPage({ onPreviewAsGuest }: AuthPageProps) {
  const { t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const toggleMode = () => {
    setMode((prev) => (prev === 'login' ? 'signup' : 'login'));
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!supabase) {
      setErrorMessage(
        'Cloud authentication is not configured for this deployment. Use "Preview as Guest" below to test Khatwa locally.'
      );
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const trimmedName = fullName.trim();
        if (!trimmedName) {
          setErrorMessage('Please enter your full name.');
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: trimmedName,
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
        } else if (!data.session) {
          setInfoMessage(
            'Account created! Check your email to confirm your address, then log in.'
          );
          setMode('login');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMessage(error.message);
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50/70 px-4 py-10 text-slate-900">
      <div className="mb-4 flex w-full max-w-md flex-wrap items-center justify-end gap-2">
        <LanguageSwitcher />
        <ThemeToggle theme={theme} onToggle={toggleTheme} variant="pill" />
      </div>
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-3">
            <KhatwaLogo />
            <span className="text-2xl font-bold tracking-tight text-slate-900">Khatwa</span>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            {t('auth.tagline')}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {mode === 'signup' ? t('auth.signUp') : t('auth.signIn')}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'signup'
                ? 'Connect your daily steps to a 4-horizon roadmap.'
                : 'Log in to sync your goals and daily progress.'}
            </p>
          </div>

          {errorMessage && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMessage}
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Amine"
                    required
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-indigo-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Email</label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-indigo-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-indigo-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <span>
                {loading
                  ? t('auth.loading')
                  : mode === 'signup'
                    ? t('auth.submitSignUp')
                    : t('auth.submitSignIn')}
              </span>
              <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-500">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Log In
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              or
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={onPreviewAsGuest}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>{t('auth.guestBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
