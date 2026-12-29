import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '../../shared/types.ts';
import { api } from './api.ts';

interface SessionValue extends Session {
  loading: boolean;
  setSession: (session: Session) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    // A failed request does not mean signed out, so ask again until the server answers.
    let timer: number | undefined;
    let stopped = false;
    const load = () =>
      api.session().then(
        // Signing up or logging in meanwhile wins over this answer.
        (loaded) => !stopped && setSession((current) => current ?? loaded),
        () => {
          if (!stopped) timer = window.setTimeout(load, 2000);
        },
      );
    void load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <SessionContext value={{ user: null, demo: false, ...session, loading: !session, setSession }}>
      {children}
    </SessionContext>
  );
}

export function useSession() {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession needs a SessionProvider');
  return value;
}
