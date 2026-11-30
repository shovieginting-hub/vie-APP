import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Cloud,
  Compass,
  Flame,
  Lock,
  Play,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { getGuideCharacter } from '../data/characters';
import { isPartUnlockedInLevel, LEARNING_LEVELS } from '../data/curriculum';
import { claimDailyStreakTx, getCalendarDateKey } from '../services/vieFirestore';
import type {
  AchievementRecord,
  AppSection,
  CharacterAnimationState,
  CompletedPartRecord,
  UserProfile,
} from '../types/vie';
import { ThreeCharacterStage } from './three/ThreeCharacterStage';
import { CookieIcon } from './TopicIllustration';

interface HomeViewProps {
  profile: UserProfile;
  completedParts: CompletedPartRecord[];
  achievements: AchievementRecord[];
  onNavigate: (section: AppSection) => void;
  onStartLevel: (levelId: number, partId?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  completedParts,
  achievements,
  onNavigate,
  onStartLevel,
}) => {
  const [claimingStreak, setClaimingStreak] = useState(false);
  const [streakNotice, setStreakNotice] = useState<string | null>(null);
  const [heroAnim, setHeroAnim] = useState<CharacterAnimationState>('wave');

  const guide = getGuideCharacter(profile.guideCharacterId);
  const todayKey = getCalendarDateKey(profile.timezone);
  const streakCompletedToday = profile.lastStreakDate === todayKey;

  const totalPartsCount = LEARNING_LEVELS.reduce((acc, lvl) => acc + lvl.parts.length, 0);
  const completedPartIds = new Set(completedParts.map((p) => p.partId));
  const progressPercent = Math.round((completedPartIds.size / totalPartsCount) * 100);

  const handleClaimStreak = async () => {
    if (streakCompletedToday) {
      setStreakNotice("Today's streak is already completed!");
      return;
    }
    setClaimingStreak(true);
    setStreakNotice(null);
    try {
      const res = await claimDailyStreakTx(profile.uid, profile.timezone);
      if (res.alreadyCompleted) {
        setStreakNotice("Today's streak is already completed!");
      } else {
        setStreakNotice(`Awesome! Day ${res.streakCount} streak completed (+1 Cookie)!`);
      }
    } catch {
      setStreakNotice('Could not update daily streak right now. Please try again.');
    } finally {
      setClaimingStreak(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Welcoming Platform-Adventure Hero World */}
      <section className="relative rounded-[2.25rem] overflow-hidden bg-gradient-to-br from-sky-500 via-blue-600 to-emerald-500 text-white shadow-[0_20px_50px_rgba(14,165,233,0.28)] border-4 border-yellow-300">
        <img
          src="/src/assets/images/vie_kids_hero_world_1796047603696.jpg"
          alt="V.I.E – ENGLISH LEARNING FOR KIDS colorful floating island world"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-sky-900/80 via-blue-900/55 to-emerald-900/40" />

        <Cloud className="hidden md:block absolute top-6 right-80 w-12 h-12 text-white/30 fill-white/30 animate-vie-float" />
        <Star className="hidden md:block absolute top-10 left-1/2 w-6 h-6 text-yellow-300/85 fill-yellow-300/85 animate-vie-twinkle" />

        <div className="relative z-10 p-6 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-yellow-400 text-xs font-extrabold text-slate-900 shadow-[0_3px_0_#D97706]">
              <Sparkles className="w-3.5 h-3.5 text-red-600" />
              <span>
                V.I.E – ENGLISH LEARNING FOR KIDS · Level {profile.currentLevel} Explorer
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight text-white [text-wrap:balance] drop-shadow-sm">
              Hi {profile.displayName}! Ready for Today&apos;s English Adventure?
            </h1>

            <p className="text-sm sm:text-base text-sky-50 leading-relaxed font-semibold">
              {guide.name} is cheering you on! Explore 6 themed worlds and 48 progressive lessons, practice listening and speaking, earn golden cookies, and style your 3D guide in VIE Boutique.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                type="button"
                onClick={() => onStartLevel(profile.currentLevel)}
                className="px-6 py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_5px_0_#D97706] active:translate-y-0.5 transition-all inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-slate-900" />
                <span>Play Level {profile.currentLevel}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('adventure')}
                className="px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm shadow-[0_5px_0_#15803D] active:translate-y-0.5 transition-all inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                <span>Map Adventure</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('boutique')}
                className="px-5 py-3.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm shadow-[0_5px_0_#B91C1C] active:translate-y-0.5 transition-all inline-flex items-center gap-2 whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>VIE Boutique</span>
              </button>
            </div>
          </div>

          {/* Real-Time 3D Guide Character Stage */}
          <div className="bg-gradient-to-b from-sky-100 to-emerald-100 text-slate-900 rounded-[2rem] p-4 shadow-[0_16px_36px_rgba(15,23,42,0.26)] border-4 border-yellow-300 flex flex-col items-center gap-2.5 shrink-0 w-full max-w-[300px]">
            <ThreeCharacterStage
              characterId={profile.guideCharacterId}
              outfit={profile.equippedOutfit}
              animationState={heroAnim}
              interactiveRotate
              showAnimationControls
              onAnimationChange={setHeroAnim}
              heightClassName="h-[220px]"
              backdropVariant="sky"
            />
            <div className="text-center">
              <div className="font-display font-bold text-lg text-slate-900">{guide.name}</div>
              <div className="text-xs font-extrabold text-sky-800">{guide.title}</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('character')}
              className="w-full py-2.5 px-4 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white font-extrabold text-xs shadow-[0_3px_0_#C2410C] transition-colors flex items-center justify-center gap-1.5"
            >
              <Shirt className="w-3.5 h-3.5" />
              <span>Customize 3D Outfit</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Colorful Status Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cookie Balance */}
        <div className="bg-gradient-to-br from-yellow-300 to-amber-400 text-slate-900 rounded-3xl p-5 shadow-[0_8px_0_#D97706] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-amber-950">Cookie Jar</span>
            <CookieIcon className="w-8 h-8" />
          </div>
          <div>
            <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
              {profile.cookieBalance}
            </div>
            <p className="text-xs font-bold text-amber-950 mt-1">
              Spend cookies in VIE Boutique
            </p>
          </div>
        </div>

        {/* Daily Streak */}
        <div className="bg-gradient-to-br from-red-500 to-rose-600 text-white rounded-3xl p-5 shadow-[0_8px_0_#991B1B] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-yellow-200">Daily Streak</span>
            <div className="w-9 h-9 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shadow-sm">
              <Flame className="w-5 h-5 fill-red-500 text-red-600" />
            </div>
          </div>
          <div>
            <div className="font-display text-3xl font-extrabold text-white tabular-nums">
              {profile.streakCount} {profile.streakCount === 1 ? 'Day' : 'Days'}
            </div>
            {streakCompletedToday ? (
              <p className="text-xs font-extrabold text-yellow-200 mt-1">
                Today&apos;s streak is already completed!
              </p>
            ) : (
              <button
                type="button"
                disabled={claimingStreak}
                onClick={handleClaimStreak}
                className="mt-2 w-full py-2.5 px-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-xs shadow-[0_3px_0_#D97706] active:translate-y-0.5 transition-all disabled:opacity-60"
              >
                {claimingStreak ? 'Checking in...' : 'Check In Today (+1 Cookie)'}
              </button>
            )}
            {streakNotice && !streakCompletedToday && (
              <p className="text-xs text-yellow-100 font-bold mt-1.5">{streakNotice}</p>
            )}
          </div>
        </div>

        {/* Learning Progress */}
        <div className="bg-gradient-to-br from-sky-500 to-blue-600 text-white rounded-3xl p-5 shadow-[0_8px_0_#0369A1] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-sky-100">Learning Progress</span>
            <div className="w-9 h-9 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="font-display text-3xl font-extrabold text-white tabular-nums">
              {progressPercent}%
            </div>
            <div className="w-full h-3 bg-sky-900/40 rounded-full overflow-hidden mt-2 p-0.5">
              <div
                className="h-full bg-yellow-300 rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-xs font-bold text-sky-100 mt-1.5 tabular-nums">
              {completedPartIds.size} of {totalPartsCount} parts completed
            </p>
          </div>
        </div>

        {/* Achievements */}
        <div className="bg-gradient-to-br from-emerald-500 to-green-600 text-white rounded-3xl p-5 shadow-[0_8px_0_#15803D] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-emerald-100">Achievements</span>
            <div className="w-9 h-9 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shadow-sm">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="font-display text-3xl font-extrabold text-white tabular-nums">
              {achievements.length} / {ACHIEVEMENTS.length}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-extrabold text-yellow-200 transition-colors"
            >
              <span>View badges &amp; history →</span>
            </button>
          </div>
        </div>
      </section>

      {/* Six Progressive Learning Levels (8 Parts Each = 48 Parts) */}
      <section className="space-y-5">
        <div className="bg-gradient-to-r from-sky-500 to-blue-600 rounded-3xl p-5 sm:p-6 text-white shadow-[0_8px_0_#0369A1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Six Learning Worlds (48 Parts)
            </h2>
            <p className="text-sm font-semibold text-sky-100">
              Complete all 8 parts sequentially in each world to unlock the next island!
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('adventure')}
            className="px-5 py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 text-sm font-extrabold shadow-[0_4px_0_#D97706] inline-flex items-center gap-1.5 self-start sm:self-auto transition-all shrink-0"
          >
            <Compass className="w-4 h-4" />
            <span>Open Map Adventure</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {LEARNING_LEVELS.map((level) => {
            const isUnlocked = profile.unlockedLevels.includes(level.id);
            const isCompleted = profile.completedLevels.includes(level.id);
            const partsDoneInLevel = level.parts.filter((p) => completedPartIds.has(p.id)).length;

            const theme = {
              blue: {
                card: 'bg-gradient-to-b from-sky-100 to-blue-100 shadow-[0_10px_0_#38BDF8]',
                banner: 'bg-gradient-to-r from-sky-500 to-blue-600 text-white',
                btn: 'bg-sky-500 hover:bg-sky-600 text-white shadow-[0_4px_0_#0284C7]',
              },
              green: {
                card: 'bg-gradient-to-b from-emerald-100 to-green-100 shadow-[0_10px_0_#4ADE80]',
                banner: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white',
                btn: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_4px_0_#15803D]',
              },
              yellow: {
                card: 'bg-gradient-to-b from-yellow-100 to-amber-100 shadow-[0_10px_0_#FBBF24]',
                banner: 'bg-gradient-to-r from-yellow-400 to-orange-400 text-slate-900',
                btn: 'bg-orange-500 hover:bg-orange-600 text-white shadow-[0_4px_0_#C2410C]',
              },
              red: {
                card: 'bg-gradient-to-b from-red-100 to-orange-100 shadow-[0_10px_0_#F87171]',
                banner: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
                btn: 'bg-red-500 hover:bg-red-600 text-white shadow-[0_4px_0_#B91C1C]',
              },
            }[level.accentColor];

            return (
              <div
                key={level.id}
                className={`rounded-3xl overflow-hidden flex flex-col justify-between transition-all ${
                  isUnlocked
                    ? `${theme.card} hover:-translate-y-1`
                    : 'bg-slate-200/90 opacity-85 shadow-sm'
                }`}
              >
                <div>
                  <div
                    className={`px-5 py-3 flex items-center justify-between text-xs font-extrabold ${
                      isUnlocked ? theme.banner : 'bg-slate-400 text-white'
                    }`}
                  >
                    <span>{level.label}</span>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 bg-white/25 px-2.5 py-0.5 rounded-xl">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>8/8 Done</span>
                      </span>
                    ) : isUnlocked ? (
                      <span className="tabular-nums bg-white/25 px-2.5 py-0.5 rounded-xl">
                        {partsDoneInLevel}/{level.parts.length} Parts
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">{level.title}</h3>
                      <p className="text-xs font-semibold text-slate-700 mt-1 leading-relaxed">
                        {level.description}
                      </p>
                    </div>

                    {/* 8-Part Compact Grid inside each level */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {level.parts.map((part) => {
                        const partDone = completedParts.find((cp) => cp.partId === part.id);
                        const partOpen = isPartUnlockedInLevel(
                          level,
                          part.partOrder,
                          isUnlocked,
                          completedPartIds
                        );
                        return (
                          <button
                            key={part.id}
                            type="button"
                            disabled={!partOpen}
                            onClick={() => partOpen && onStartLevel(level.id, part.id)}
                            title={`Part ${part.partOrder}: ${part.title}`}
                            className={`px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-1.5 text-[11px] font-extrabold transition-colors ${
                              !partOpen
                                ? 'bg-slate-300/70 text-slate-500 cursor-not-allowed'
                                : partDone
                                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                                  : 'bg-white/85 hover:bg-yellow-300 text-slate-900 shadow-sm'
                            }`}
                          >
                            <span className="truncate">
                              P{part.partOrder}: {part.title}
                            </span>
                            {partDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : partOpen ? (
                              <Play className="w-3 h-3 shrink-0" />
                            ) : (
                              <Lock className="w-3 h-3 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => isUnlocked && onStartLevel(level.id)}
                    className={`w-full py-3 px-4 rounded-2xl font-extrabold text-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 ${
                      isUnlocked
                        ? theme.btn
                        : 'bg-slate-300 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    {isUnlocked ? (
                      <>
                        <Play className="w-4 h-4" />
                        <span>{isCompleted ? `Replay ${level.label}` : `Explore ${level.label}`}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Complete Level {level.id - 1} to Unlock</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Feature Hub */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('boutique')}
          className="text-left bg-gradient-to-br from-yellow-300 to-amber-400 rounded-3xl p-5 shadow-[0_6px_0_#D97706] hover:-translate-y-0.5 transition-all flex items-start gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-red-500 text-white flex items-center justify-center shrink-0 shadow-[0_3px_0_#B91C1C]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-base text-slate-900">VIE Boutique</div>
            <p className="text-xs font-bold text-amber-950 mt-0.5">
              Browse 3D shirts, skirts, shorts, hats &amp; bags
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('character')}
          className="text-left bg-gradient-to-br from-sky-400 to-blue-500 text-white rounded-3xl p-5 shadow-[0_6px_0_#0369A1] hover:-translate-y-0.5 transition-all flex items-start gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shrink-0 shadow-[0_3px_0_#D97706]">
            <Shirt className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-base text-white">My Character</div>
            <p className="text-xs font-semibold text-sky-50 mt-0.5">
              Dress up &amp; switch between 6 guides
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-left bg-gradient-to-br from-emerald-500 to-green-600 text-white rounded-3xl p-5 shadow-[0_6px_0_#15803D] hover:-translate-y-0.5 transition-all flex items-start gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shrink-0 shadow-[0_3px_0_#D97706]">
            <UserIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-base text-white">Student Profile</div>
            <p className="text-xs font-semibold text-emerald-50 mt-0.5">
              Scores, UID &amp; cookie history
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="text-left bg-gradient-to-br from-orange-400 to-red-500 text-white rounded-3xl p-5 shadow-[0_6px_0_#B91C1C] hover:-translate-y-0.5 transition-all flex items-start gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-white text-red-600 flex items-center justify-center shrink-0 shadow-[0_3px_0_#FDE047]">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-base text-white">Settings</div>
            <p className="text-xs font-semibold text-orange-50 mt-0.5">
              Audio speed, sound &amp; account
            </p>
          </div>
        </button>
      </section>
    </div>
  );
};
