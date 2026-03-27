import { FormEvent, useState } from 'react';
import { Flower2, LogIn, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthScreenProps {
  onAuthenticated: () => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName },
          },
        });

        if (signUpError) throw signUpError;
        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id,
            display_name: displayName || email.split('@')[0],
            initiation_level: 0,
            is_acharya: false,
            is_teacher: false,
            language: 'en',
          });

          if (profileError) throw profileError;
        }
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
      }

      onAuthenticated();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Authentication failed.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div className="ornament absolute inset-0 opacity-70" />
      <div className="relative w-full max-w-md rounded-[2rem] border border-gold/20 bg-white/75 p-8 shadow-glow backdrop-blur">
        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-full bg-gold/15 p-3 text-gold">
            <Flower2 size={28} />
          </div>
          <div>
            <p className="font-display text-4xl leading-none text-ink">Babaji's Kriya Yoga</p>
            <p className="mt-2 text-sm text-stone-600">Enter the daily sadhana space.</p>
          </div>
        </div>

        <div className="mb-6 flex rounded-full bg-cream p-1">
          {(['login', 'signup'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                mode === item ? 'bg-magenta text-white' : 'text-stone-600'
              }`}
            >
              {item === 'login' ? 'Login' : 'Sign up'}
            </button>
          ))}
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label className="block">
              <span className="mb-1 block text-sm text-stone-700">Display name</span>
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className="w-full rounded-2xl border border-sand bg-white px-4 py-3 outline-none transition focus:border-gold"
                placeholder="Ananda"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-sm text-stone-700">Email</span>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-2xl border border-sand bg-white px-4 py-3 outline-none transition focus:border-gold"
              placeholder="you@example.com"
              type="email"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-stone-700">Password</span>
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-2xl border border-sand bg-white px-4 py-3 outline-none transition focus:border-gold"
              placeholder="••••••••"
              type="password"
              required
              minLength={6}
            />
          </label>
          {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 font-semibold text-white transition hover:bg-gold/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {mode === 'login' ? <LogIn size={18} /> : <UserPlus size={18} />}
            {loading ? 'Please wait...' : mode === 'login' ? 'Enter' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}
