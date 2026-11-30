import { useState, type FormEvent } from 'react';
import type { Route } from '../logic/router';
import { store } from '../logic/store';
import { Logo } from '../ui/logo';
import { Button, TextInput } from '../ui/primitives';
import { IconGitHub } from '../ui/icons';

export function AuthScreen({ mode, navigate }: { mode: 'signin' | 'signup'; navigate: (r: Route, opts?: { instant?: boolean }) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signIn = mode === 'signin';

  const afterAuth = () => {
    if (store.isOnboarded()) navigate({ name: 'journal' }, { instant: true });
    else navigate({ name: 'onboarding' }, { instant: true });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const message = signIn ? store.signIn(email, password) : store.signUp(email, password);
    setError(message);
    if (!message) afterAuth();
  };

  const github = () => {
    setBusy(true);
    window.setTimeout(() => {
      store.continueWithGitHub();
      setBusy(false);
      afterAuth();
    }, 200);
  };

  return (
    <div className="authPage">
      <div className="authCard">
        <Logo />
        <h1>{signIn ? 'Sign in' : 'Create an account'}</h1>
        <p className="deck">
          {signIn
            ? 'Your journal and public profile live on this device in this prototype.'
            : 'Set up a profile. New entries are public by default — you can make any one private.'}
        </p>

        <form className="authForm" onSubmit={submit}>
          <label>
            <span>Email</span>
            <TextInput
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            <span>Password</span>
            <TextInput
              type="password"
              autoComplete={signIn ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <p className="authError" role="alert">{error}</p>}
          <Button variant="primary" type="submit">{signIn ? 'Sign in' : 'Create account'}</Button>
        </form>

        <p className="authOr">or</p>
        <Button className="githubBtn" icon={<IconGitHub size={18} />} onClick={github} disabled={busy}>
          {busy ? 'Continuing…' : 'Continue with GitHub'}
        </Button>
        {signIn && <p className="mute authHint">Demo · arthur@mpb.app / demo, or GitHub for the sample journal.</p>}

        <p className="authSwitch">
          {signIn ? (
            <>No account? <button type="button" className="textBtn" onClick={() => navigate({ name: 'signup' })}>Sign up</button></>
          ) : (
            <>Already have an account? <button type="button" className="textBtn" onClick={() => navigate({ name: 'signin' })}>Sign in</button></>
          )}
        </p>
      </div>
    </div>
  );
}
