/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Sparkles } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { LearningAdventureView } from './components/LearningAdventureView';
import { MyCharacterView } from './components/MyCharacterView';
import { OnboardingView } from './components/OnboardingView';
import { ProfileView } from './components/ProfileView';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { TopNav } from './components/TopNav';
import { VieBoutiqueView } from './components/VieBoutiqueView';
import { auth } from './lib/firebase';
import { ensureUserProfile, subscribeUserCollections } from './services/vieFirestore';
import type {
  AchievementRecord,
  AppSection,
  CompletedPartRecord,
  CookieTransactionRecord,
  LearningHistoryRecord,
  PurchaseRecord,
  UserProfile,
} from './types/vie';

function VieAppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [pendingOtpVerified, setPendingOtpVerified] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [completedParts, setCompletedParts] = useState<CompletedPartRecord[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [transactions, setTransactions] = useState<CookieTransactionRecord[]>([]);
  const [history, setHistory] = useState<LearningHistoryRecord[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [targetLevelId, setTargetLevelId] = useState<number>(1);
  const [targetPartId, setTargetPartId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setCompletedParts([]);
        setPurchases([]);
        setAchievements([]);
        setTransactions([]);
        setHistory([]);
        setActiveSection('home');
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    let active = true;
    let unsubFirestore: (() => void) | undefined;

    setLoadingProfile(true);
    setBootstrapError(null);

    ensureUserProfile(firebaseUser, { emailOtpVerified: pendingOtpVerified })
      .then((initial) => {
        if (!active) return;
        setProfile(initial);
        setTargetLevelId(initial.currentLevel || 1);
        unsubFirestore = subscribeUserCollections(firebaseUser.uid, {
          onProfile: (p) => p && setProfile(p),
          onCompletedParts: setCompletedParts,
          onPurchases: setPurchases,
          onAchievements: setAchievements,
          onTransactions: setTransactions,
          onHistory: setHistory,
        });
      })
      .catch((err) => {
        if (!active) return;
        setBootstrapError(
          err instanceof Error ? err.message : 'Could not load your student profile.'
        );
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
      unsubFirestore?.();
    };
  }, [authReady, firebaseUser, pendingOtpVerified]);

  const handleSignOut = async () => {
    await signOut(auth);
    setPendingOtpVerified(false);
  };

  const handleStartLevel = (levelId: number, partId?: string) => {
    setTargetLevelId(levelId);
    setTargetPartId(partId);
    setActiveSection('adventure');
  };

  if (!authReady || (firebaseUser && loadingProfile && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-gradient-to-b from-sky-500 to-blue-600 text-white rounded-[2rem] px-9 py-8 text-center space-y-3 shadow-[0_20px_50px_rgba(14,165,233,0.3)] border-4 border-yellow-300">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-900 font-display font-extrabold text-2xl flex items-center justify-center shadow-[0_4px_0_#D97706] animate-vie-float">
            V
          </div>
          <div className="font-display text-xl font-extrabold text-yellow-300 flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span>V.I.E – ENGLISH LEARNING FOR KIDS</span>
          </div>
          <p className="text-sm font-semibold text-sky-50">Opening your sunny English world...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <AuthView
        onEmailRegistrationVerified={() => {
          setPendingOtpVerified(true);
        }}
      />
    );
  }

  if (bootstrapError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-gradient-to-b from-red-500 to-rose-600 text-white rounded-[2rem] p-8 text-center space-y-4 shadow-[0_20px_50px_rgba(239,68,68,0.28)] border-4 border-yellow-300">
          <div className="text-xs font-extrabold uppercase tracking-wider text-yellow-300">
            V.I.E – ENGLISH LEARNING FOR KIDS
          </div>
          <h1 className="text-xl font-extrabold text-white">Could Not Connect to Cloud Profile</h1>
          <p className="text-sm font-medium text-red-50 break-words">{bootstrapError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_3px_0_#D97706]"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-5 py-2.5 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-extrabold text-sm"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  if (!profile.onboardingCompleted) {
    return (
      <OnboardingView
        profile={profile}
        onComplete={() => {
          setActiveSection('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <TopNav
        activeSection={activeSection}
        onNavigate={(section) => {
          if (section === 'adventure') {
            setTargetLevelId(profile.currentLevel || 1);
            setTargetPartId(undefined);
          }
          setActiveSection(section);
        }}
        profile={profile}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 pb-14">
        {activeSection === 'home' && (
          <HomeView
            profile={profile}
            completedParts={completedParts}
            achievements={achievements}
            onNavigate={setActiveSection}
            onStartLevel={handleStartLevel}
          />
        )}

        {activeSection === 'adventure' && (
          <LearningAdventureView
            profile={profile}
            completedParts={completedParts}
            initialLevelId={targetLevelId}
            initialPartId={targetPartId}
            onBackHome={() => setActiveSection('home')}
          />
        )}

        {activeSection === 'progress' && (
          <ProgressView
            profile={profile}
            completedParts={completedParts}
            achievements={achievements}
            history={history}
            onBackHome={() => setActiveSection('home')}
            onStartLevel={handleStartLevel}
          />
        )}

        {activeSection === 'boutique' && (
          <VieBoutiqueView
            profile={profile}
            purchases={purchases}
            onBackHome={() => setActiveSection('home')}
          />
        )}

        {activeSection === 'character' && (
          <MyCharacterView
            profile={profile}
            purchases={purchases}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileView
            profile={profile}
            completedParts={completedParts}
            purchases={purchases}
            achievements={achievements}
            transactions={transactions}
            history={history}
            onBackHome={() => setActiveSection('home')}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            profile={profile}
            onBackHome={() => setActiveSection('home')}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      <footer className="bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-600 py-5 px-4 sm:px-6 text-center text-xs font-extrabold text-yellow-200 shadow-[0_-4px_20px_rgba(22,163,74,0.2)]">
        V.I.E – ENGLISH LEARNING FOR KIDS · Interactive Elementary English Learning Platform
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VieAppContent />
    </ErrorBoundary>
  );
}
