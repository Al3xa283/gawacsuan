import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { LoginPage } from './features/auth/LogInPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { DashboardShell } from './components/DashboardShell';

type AuthView = 'login' | 'register';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authView, setAuthView] = useState<AuthView>('login');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(Boolean(session));
      setCheckingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session));
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    await signOutStudent();
    setIsAuthenticated(false);
    setAuthView('login');
  }

  if (checkingSession) {
    return (
      <div style={{ textAlign: 'center', padding: 48, fontFamily: 'system-ui, sans-serif' }}>
        Loading GawaCSUan...
      </div>
    );
  }

  if (!isAuthenticated) {
    return authView === 'login' ? (
      <LoginPage
        onSuccess={() => setIsAuthenticated(true)}
        onSwitchToRegister={() => setAuthView('register')}
      />
    ) : (
      <RegisterPage
        onSuccess={() => setIsAuthenticated(true)}
        onSwitchToLogin={() => setAuthView('login')}
      />
    );
  }

  return <DashboardShell onLogout={handleLogout} />;
}

function signOutStudent() {
  throw new Error('Function not implemented.');
}
