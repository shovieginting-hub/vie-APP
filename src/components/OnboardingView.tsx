import React, { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { GUIDE_CHARACTERS } from '../data/characters';
import { EMPTY_OUTFIT } from '../data/boutiqueCatalog';
import { completeOnboardingTx } from '../services/vieFirestore';
import type { GuideCharacterId, UserProfile } from '../types/vie';
import { CookieIcon } from './TopicIllustration';
import { GuideCharacterAvatar } from './GuideCharacterAvatar';
import { ThreeCharacterStage } from './three/ThreeCharacterStage';

interface OnboardingViewProps {
  profile: UserProfile;
  onComplete: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ profile, onComplete }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState(
    profile.displayName && profile.displayName !== 'Explorer' ? profile.displayName : ''
  );
  const [selectedCharacterId, setSelectedCharacterId] = useState<GuideCharacterId>(
    profile.guideCharacterId || 'leo'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCharacter =
    GUIDE_CHARACTERS.find((c) => c.id === selectedCharacterId) || GUIDE_CHARACTERS[0];

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setError('Please enter your name so your guide knows what to call you!');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleStartJourney = async () => {
    const trimmed = displayName.trim();
    if (!trimmed) {
      setStep(1);
      setError('Please enter your name.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await completeOnboardingTx(profile.uid, trimmed, selectedCharacterId);
      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your onboarding setup.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden py-8 px-4 sm:px-6 flex items-center justify-center">
      <div className="relative z-10 max-w-5xl w-full bg-gradient-to-br from-sky-100 via-yellow-50 to-emerald-100 rounded-[2.25rem] border-4 border-yellow-300 shadow-[0_24px_60px_rgba(14,165,233,0.24)] p-6 sm:p-10 space-y-8">
        {/* Progress Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-sky-500 to-blue-600 text-white rounded-3xl p-5 sm:p-6 shadow-[0_6px_0_#0369A1]">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-yellow-300 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>V.I.E – ENGLISH LEARNING FOR KIDS · Step {step} of 2</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {step === 1 ? 'What Should We Call You?' : 'Choose From 6 Animal Guides!'}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 bg-gradient-to-b from-yellow-300 to-amber-400 px-4 py-2.5 rounded-2xl shadow-[0_3px_0_#D97706] shrink-0">
            <CookieIcon className="w-5 h-5" />
            <span>+10 Welcome Cookies Ready</span>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-500 text-white text-sm font-extrabold shadow-[0_4px_0_#B91C1C]">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleNextStep} className="space-y-6 max-w-lg mx-auto py-4">
            <div className="bg-sky-500 text-white rounded-3xl p-6 space-y-3 shadow-[0_6px_0_#0369A1]">
              <label htmlFor="student-name" className="block text-base font-extrabold text-yellow-300">
                Your Explorer Name
              </label>
              <input
                id="student-name"
                type="text"
                maxLength={40}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Type your name here (e.g., Maya)"
                className="w-full px-4 py-3.5 rounded-2xl bg-white border-4 border-yellow-300 text-base font-bold text-slate-900 focus:outline-none focus:border-yellow-400"
              />
              <p className="text-xs font-semibold text-sky-50">
                Your 3D guide character will cheer you on by this name across all 48 English parts!
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-4 px-6 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-extrabold text-base shadow-[0_5px_0_#B91C1C] active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
            >
              <span>Next: Pick Your 3D Guide</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {GUIDE_CHARACTERS.map((char) => {
                const isSelected = char.id === selectedCharacterId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setSelectedCharacterId(char.id)}
                    className={`text-left rounded-3xl p-4 transition-all flex flex-col ${
                      isSelected
                        ? 'bg-yellow-300 ring-4 ring-red-500 shadow-[0_8px_0_#D97706] -translate-y-1'
                        : 'bg-sky-100/90 hover:bg-yellow-100 hover:-translate-y-0.5 shadow-[0_4px_0_#7DD3FC]'
                    }`}
                  >
                    <div
                      className="relative aspect-square rounded-2xl overflow-hidden mb-3 flex items-center justify-center"
                      style={{ backgroundColor: char.badgeBg }}
                    >
                      {char.portraitUrl ? (
                        <img
                          src={char.portraitUrl}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GuideCharacterAvatar
                          characterId={char.id}
                          outfit={EMPTY_OUTFIT}
                          size={150}
                          showBackdrop={false}
                        />
                      )}
                      {isSelected && (
                        <div className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="font-display font-bold text-lg text-slate-900">{char.name}</div>
                    <div className="text-xs font-extrabold text-sky-800 mt-0.5">
                      {char.species} · Free Starter
                    </div>
                    <p className="text-xs font-semibold text-slate-700 mt-2 leading-relaxed flex-1">
                      {char.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Interactive 3D Selected Preview */}
            <div className="rounded-3xl bg-gradient-to-r from-sky-500 via-blue-500 to-emerald-500 p-5 sm:p-6 shadow-[0_8px_0_#0369A1] grid grid-cols-1 md:grid-cols-12 items-center gap-6 text-white">
              <div className="md:col-span-5">
                <ThreeCharacterStage
                  characterId={selectedCharacterId}
                  outfit={EMPTY_OUTFIT}
                  animationState="wave"
                  interactiveRotate
                  heightClassName="h-[210px]"
                  backdropVariant="sky"
                />
              </div>

              <div className="md:col-span-7 space-y-4">
                <div>
                  <div className="font-display text-xl font-extrabold text-yellow-300">
                    Hi {displayName.trim()}! I am {selectedCharacter.name}.
                  </div>
                  <p className="text-sm text-sky-50 mt-1.5 font-semibold">{selectedCharacter.greeting}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-3 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-extrabold text-sm transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStartJourney}
                    className="px-6 py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_4px_0_#D97706] active:translate-y-0.5 transition-all flex items-center gap-2 disabled:opacity-60 whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 text-red-600" />
                    <span>{saving ? 'Preparing World...' : 'Start the Journey'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
