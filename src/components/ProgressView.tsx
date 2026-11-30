import React, { useMemo } from 'react';
import { ArrowLeft, Award, BookOpen, CheckCircle2, Flame, Lock, Mic } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { LEARNING_LEVELS } from '../data/curriculum';
import type {
  AchievementRecord,
  CompletedPartRecord,
  LearningHistoryRecord,
  UserProfile,
} from '../types/vie';
import { CookieIcon } from './TopicIllustration';

interface ProgressViewProps {
  profile: UserProfile;
  completedParts: CompletedPartRecord[];
  achievements: AchievementRecord[];
  history: LearningHistoryRecord[];
  onBackHome: () => void;
  onStartLevel: (levelId: number, partId?: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  profile,
  completedParts,
  achievements,
  history,
  onBackHome,
  onStartLevel,
}) => {
  const completedMap = useMemo(() => {
    const map = new Map<string, CompletedPartRecord>();
    completedParts.forEach((p) => map.set(p.partId, p));
    return map;
  }, [completedParts]);

  const unlockedAchIds = useMemo(
    () => new Set(achievements.map((a) => a.achievementId)),
    [achievements]
  );

  const totalParts = LEARNING_LEVELS.reduce((acc, l) => acc + l.parts.length, 0);
  const overallPercent = Math.round((completedMap.size / totalParts) * 100);

  const avgScore = useMemo(() => {
    if (completedParts.length === 0) return 0;
    const sum = completedParts.reduce((acc, p) => acc + p.score, 0);
    return Math.round(sum / completedParts.length);
  }, [completedParts]);

  const speakingSessions = useMemo(
    () =>
      history.filter((h) => h.skill === 'speaking' || h.skill === 'pronunciation' || h.skill === 'mixed')
        .length,
    [history]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-white text-sm font-extrabold text-sky-700 hover:bg-sky-50 shadow-sm mb-3 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Learning Progress</h1>
        <p className="text-sm font-medium text-slate-600">
          Track your completed islands, quiz scores, achievements, and learning history.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-sky-50 to-blue-100/75 rounded-3xl p-5 shadow-[0_10px_28px_rgba(14,165,233,0.12)]">
          <div className="flex items-center justify-between text-xs font-extrabold text-sky-900">
            <span>Overall Progress</span>
            <BookOpen className="w-5 h-5 text-sky-600" />
          </div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
            {overallPercent}%
          </div>
          <p className="text-xs font-semibold text-sky-800 mt-1 tabular-nums">
            {completedMap.size} of {totalParts} parts
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-green-100/75 rounded-3xl p-5 shadow-[0_10px_28px_rgba(34,197,94,0.12)]">
          <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900">
            <span>Average Quiz Score</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
            {avgScore}%
          </div>
          <p className="text-xs font-semibold text-emerald-800 mt-1">Across completed parts</p>
        </div>

        <div className="bg-gradient-to-br from-rose-50 to-red-100/75 rounded-3xl p-5 shadow-[0_10px_28px_rgba(239,68,68,0.12)]">
          <div className="flex items-center justify-between text-xs font-extrabold text-red-900">
            <span>Speaking Sessions</span>
            <Mic className="w-5 h-5 text-red-500" />
          </div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
            {speakingSessions}
          </div>
          <p className="text-xs font-semibold text-red-800 mt-1">Pronunciation &amp; speaking</p>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-yellow-100/80 rounded-3xl p-5 shadow-[0_10px_28px_rgba(245,158,11,0.12)]">
          <div className="flex items-center justify-between text-xs font-extrabold text-amber-900">
            <span>Current Streak</span>
            <Flame className="w-5 h-5 text-red-500 fill-red-500" />
          </div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums mt-2">
            {profile.streakCount}d
          </div>
          <p className="text-xs font-semibold text-amber-800 mt-1">Consecutive days</p>
        </div>
      </div>

      {/* Level-by-Level Breakdown */}
      <section className="bg-white rounded-[2rem] shadow-[0_14px_38px_rgba(14,165,233,0.1)] p-6 sm:p-8 space-y-5">
        <h2 className="text-xl font-extrabold text-slate-900">Island Level Breakdown</h2>
        <div className="space-y-3.5">
          {LEARNING_LEVELS.map((lvl) => {
            const unlocked = profile.unlockedLevels.includes(lvl.id);
            const completed = profile.completedLevels.includes(lvl.id);
            const doneCount = lvl.parts.filter((p) => completedMap.has(p.id)).length;
            const pct = Math.round((doneCount / lvl.parts.length) * 100);

            return (
              <div
                key={lvl.id}
                className="rounded-3xl bg-sky-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    <span className="text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-xl">
                      {lvl.label}
                    </span>
                    <span className="text-slate-600">{lvl.topics.join(' & ')}</span>
                    {completed && (
                      <span className="text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </span>
                    )}
                    {!unlocked && (
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>
                  <div className="font-extrabold text-base text-slate-900">{lvl.title}</div>
                  <div className="w-full max-w-md h-3 bg-white rounded-full overflow-hidden p-0.5">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-extrabold text-slate-600 tabular-nums">
                    {doneCount}/{lvl.parts.length} parts
                  </span>
                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => onStartLevel(lvl.id)}
                      className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-extrabold shadow-[0_3px_0_#0284C7] active:translate-y-0.5 transition-all"
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="bg-white rounded-[2rem] shadow-[0_14px_38px_rgba(14,165,233,0.1)] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shadow-[0_3px_0_#D97706]">
            <Award className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Achievements</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENTS.map((ach) => {
            const earned = unlockedAchIds.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-3xl p-4 flex flex-col justify-between gap-3 transition-all ${
                  earned
                    ? 'bg-gradient-to-br from-amber-50 to-yellow-100/80 ring-2 ring-amber-300 shadow-sm'
                    : 'bg-slate-50 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base text-slate-900">
                      {ach.title}
                    </span>
                    {earned ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-600 mt-1 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                  <CookieIcon className="w-4 h-4" />
                  <span>+{ach.rewardCookies} Cookies {earned ? '(Earned)' : ''}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Learning History */}
      <section className="bg-white rounded-[2rem] shadow-[0_14px_38px_rgba(14,165,233,0.1)] p-6 sm:p-8 space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">Recent Learning History</h2>
        {history.length === 0 ? (
          <p className="text-sm font-medium text-slate-500">
            Complete your first part in Learning Adventure to see your activity history here!
          </p>
        ) : (
          <div className="divide-y divide-sky-100">
            {history.slice(0, 15).map((entry) => (
              <div
                key={entry.entryId}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-900">{entry.topicTitle}</div>
                  <div className="text-xs font-medium text-slate-600">{entry.summary}</div>
                </div>
                <div className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl tabular-nums shrink-0 self-start sm:self-center">
                  Level {entry.levelId} · {entry.score}%
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
