/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { api, setAuthToken } from './api';
import { AuthPages } from './components/AuthPages';
import { LandingPage } from './components/LandingPage';
import { WorkspaceShell } from './components/WorkspaceShell';
import type { UserProfile } from './types';

type AppView = 'landing' | 'login' | 'register' | 'workspace';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleAuthenticated = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setView('workspace');
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      setAuthToken(res.token);
      setUser(res.user);
      setView('workspace');
    } catch {
      setView('login');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setView('landing');
  };

  if (view === 'workspace' && user) {
    return <WorkspaceShell user={user} onLogout={handleLogout} />;
  }

  if (view === 'login' || view === 'register') {
    return (
      <AuthPages
        key={view}
        initialMode={view}
        onBackHome={() => setView('landing')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <LandingPage
      onNavigateAuth={(mode) => setView(mode)}
      onDemoLogin={handleDemoLogin}
      demoLoading={demoLoading}
    />
  );
}
