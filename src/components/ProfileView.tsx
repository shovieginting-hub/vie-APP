import React from 'react';
import { ArrowLeft, Award, Flame, Shield } from 'lucide-react';
import { getGuideCharacter } from '../data/characters';
import { getBoutiqueItem } from '../data/boutiqueCatalog';
import type {
  AchievementRecord,
  CompletedPartRecord,
  CookieTransactionRecord,
  LearningHistoryRecord,
  PurchaseRecord,
  UserProfile,
} from '../types/vie';
import { GuideCharacterAvatar } from './GuideCharacterAvatar';
import { CookieIcon } from './TopicIllustration';

interface ProfileViewProps {
  profile: UserProfile;
  completedParts: CompletedPartRecord[];
  purchases: PurchaseRecord[];
  achievements: AchievementRecord[];
  transactions: CookieTransactionRecord[];
  history: LearningHistoryRecord[];
  onBackHome: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  completedParts,
  purchases,
  achievements,
  transactions,
  history,
  onBackHome,
}) => {
  const guide = getGuideCharacter(profile.guideCharacterId);
  const equippedLabels = Object.entries(profile.equippedOutfit)
    .filter(([, id]) => Boolean(id))
    .map(([slot, id]) => `${slot}: ${getBoutiqueItem(id)?.name || id}`);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-white text-sm font-extrabold text-sky-700 hover:bg-sky-50 shadow-sm mb-3 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Student Profile</h1>
        <p className="text-sm font-medium text-slate-600">
          V.I.E – ENGLISH LEARNING FOR KIDS · Your personal explorer card and cookie ledger.
        </p>
      </div>

      {/* Identity & Avatar Card */}
      <div className="bg-white rounded-[2.25rem] shadow-[0_18px_46px_rgba(14,165,233,0.12)] p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start gap-8">
        <GuideCharacterAvatar
          characterId={profile.guideCharacterId}
          outfit={profile.equippedOutfit}
          size="lg"
          className="shrink-0 animate-vie-float"
        />

        <div className="flex-1 space-y-4 w-full text-center md:text-left">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {profile.displayName}
            </h2>
            <p className="text-sm font-semibold text-slate-600 mt-0.5">{profile.email}</p>
            <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 bg-sky-50 px-3.5 py-1.5 rounded-xl">
              <Shield className="w-3.5 h-3.5 text-sky-600" />
              <span>UID: {profile.uid}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            <div className="rounded-3xl bg-sky-50 p-4">
              <div className="text-xs font-extrabold text-sky-700">Current Level</div>
              <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                Level {profile.currentLevel}
              </div>
            </div>
            <div className="rounded-3xl bg-amber-50 p-4">
              <div className="text-xs font-extrabold text-amber-800">Cookies</div>
              <div className="font-display text-xl font-extrabold text-amber-900 tabular-nums flex items-center gap-1.5 mt-0.5">
                <CookieIcon className="w-5 h-5" />
                <span>{profile.cookieBalance}</span>
              </div>
            </div>
            <div className="rounded-3xl bg-red-50 p-4">
              <div className="text-xs font-extrabold text-red-700">Daily Streak</div>
              <div className="font-display text-xl font-extrabold text-red-900 tabular-nums flex items-center gap-1.5 mt-0.5">
                <Flame className="w-4 h-4 fill-red-500 text-red-600" />
                <span>{profile.streakCount} days</span>
              </div>
            </div>
            <div className="rounded-3xl bg-emerald-50 p-4">
              <div className="text-xs font-extrabold text-emerald-700">Achievements</div>
              <div className="font-display text-xl font-extrabold text-emerald-900 tabular-nums flex items-center gap-1.5 mt-0.5">
                <Award className="w-4 h-4 text-emerald-600" />
                <span>{achievements.length}</span>
              </div>
            </div>
          </div>

          <div className="text-xs font-medium text-slate-600 space-y-1.5 pt-2 bg-sky-50/50 rounded-2xl p-4">
            <div>
              <strong className="text-slate-900">Guide Character:</strong> {guide.name} ({guide.species})
            </div>
            <div>
              <strong className="text-slate-900">Unlocked Levels:</strong>{' '}
              {profile.unlockedLevels.map((l) => `Level ${l}`).join(', ')}
            </div>
            <div>
              <strong className="text-slate-900">Completed Levels:</strong>{' '}
              {profile.completedLevels.length > 0
                ? profile.completedLevels.map((l) => `Level ${l}`).join(', ')
                : 'None yet'}
            </div>
            <div>
              <strong className="text-slate-900">Equipped Outfits:</strong>{' '}
              {equippedLabels.length > 0 ? equippedLabels.join(' · ') : 'Default starter gear'}
            </div>
            <div>
              <strong className="text-slate-900">Completed Parts:</strong> {completedParts.length} ·{' '}
              <strong className="text-slate-900">Owned Boutique Items:</strong> {purchases.length} ·{' '}
              <strong className="text-slate-900">Learning Sessions:</strong> {history.length}
            </div>
          </div>
        </div>
      </div>

      {/* Cookie Transaction Ledger */}
      <div className="bg-white rounded-[2rem] shadow-[0_14px_38px_rgba(14,165,233,0.1)] p-6 sm:p-8 space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">Cookie Transaction History</h2>
        {transactions.length === 0 ? (
          <p className="text-sm font-medium text-slate-500">No cookie transactions recorded yet.</p>
        ) : (
          <div className="divide-y divide-sky-100">
            {transactions.slice(0, 20).map((tx) => (
              <div
                key={tx.txId}
                className="py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <div className="font-extrabold text-slate-900">{tx.description}</div>
                  <div className="text-xs font-semibold text-slate-500 capitalize">
                    {tx.type} · Balance after: {tx.balanceAfter} cookies
                  </div>
                </div>
                <div
                  className={`font-display text-base font-extrabold tabular-nums shrink-0 px-3 py-1 rounded-xl ${
                    tx.amount >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-red-50 text-red-600'
                  }`}
                >
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
