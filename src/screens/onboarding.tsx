import { useState, type FormEvent } from 'react';
import { normalizeUsername, validUsername } from '../data/types';
import type { Route } from '../logic/router';
import { store } from '../logic/store';
import { Logo } from '../ui/logo';
import { Button, TextInput } from '../ui/primitives';

export function OnboardingScreen({ navigate }: { navigate: (r: Route, opts?: { instant?: boolean }) => void }) {
  const account = store.session();
  const seed = account?.email.split('@')[0] ?? '';
  const [username, setUsername] = useState(normalizeUsername(seed));
  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const message = store.completeOnboarding({ username, displayName, headline, bio });
    setError(message);
    if (!message) navigate({ name: 'journal' }, { instant: true });
  };

  return (
    <div className="authPage">
      <div className="authCard">
        <Logo />
        <h1>Your profile</h1>
        <p className="deck">This is what people see at your public page. You can change it later in Settings.</p>
        <form className="authForm" onSubmit={submit}>
          <label>
            <span>Username</span>
            <TextInput
              value={username}
              autoComplete="username"
              onChange={(e) => setUsername(normalizeUsername(e.target.value))}
              aria-describedby="username-hint"
              required
            />
            <span id="username-hint" className="fieldHint">mpb.app/u/{validUsername(username) ? username : '…'}</span>
          </label>
          <label>
            <span>Display name</span>
            <TextInput value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </label>
          <label>
            <span>Role or headline</span>
            <TextInput value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Design engineer · building MPB" />
          </label>
          <label>
            <span>Short bio</span>
            <textarea
              className="textInput onboardingBio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What should a visitor know before they read your work?"
            />
          </label>
          {error && <p className="authError" role="alert">{error}</p>}
          <Button variant="primary" type="submit">Start writing</Button>
        </form>
      </div>
    </div>
  );
}
