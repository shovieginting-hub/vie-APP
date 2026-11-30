import React, { useId, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Flag,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { isPartUnlockedInLevel, LEARNING_LEVELS } from '../data/curriculum';
import type {
  CompletedPartRecord,
  LearningLevel,
  LearningPart,
  MapBiome,
  UserProfile,
} from '../types/vie';
import { GuideCharacterAvatar } from './GuideCharacterAvatar';
import { CookieIcon } from './TopicIllustration';

interface AdventureWorldMapProps {
  profile: UserProfile;
  completedParts: CompletedPartRecord[];
  highlightedLevelId?: number;
  onStartPart: (levelId: number, partId: string) => void;
}

const BIOME_LABEL: Record<MapBiome, string> = {
  hills: 'Sunny Green Hills',
  forest: 'Rainbow Forest Trail',
  ocean: 'Crystal Ocean Coast',
  mountain: 'Skypeak Mountains',
  island: 'Golden Palm Island',
  castle: 'Sky Castle Summit',
};

const LevelBiomeArtwork: React.FC<{ biome: MapBiome; unlocked: boolean }> = ({
  biome,
  unlocked,
}) => {
  const uid = useId().replace(/:/g, '');
  const opacityClass = unlocked ? 'opacity-100' : 'opacity-65 grayscale-[35%]';

  return (
    <svg
      viewBox="0 0 180 110"
      className={`w-36 h-22 sm:w-44 sm:h-28 shrink-0 rounded-3xl shadow-md ${opacityClass}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={
              biome === 'ocean'
                ? '#0284C7'
                : biome === 'castle'
                  ? '#38BDF8'
                  : biome === 'mountain'
                    ? '#0EA5E9'
                    : '#38BDF8'
            }
          />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
        <linearGradient id={`ground-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="180" height="110" rx="22" fill={`url(#sky-${uid})`} />

      {/* Bright Sun & Fluffy Clouds */}
      <circle cx="148" cy="24" r="14" fill="#FACC15" />
      <circle cx="148" cy="24" r="20" fill="#FEF08A" opacity="0.35" />
      <g fill="#FFFFFF" opacity="0.92">
        <circle cx="32" cy="26" r="9" />
        <circle cx="44" cy="22" r="11" />
        <circle cx="56" cy="26" r="8" />
        <rect x="30" y="25" width="27" height="9" rx="4.5" />
      </g>

      {biome === 'hills' && (
        <g>
          <path d="M0 84 Q55 46 115 74 Q148 56 180 76 L180 110 L0 110 Z" fill={`url(#ground-${uid})`} />
          <circle cx="42" cy="74" r="13" fill="#22C55E" />
          <rect x="39" y="84" width="6" height="12" rx="3" fill="#92400E" />
          <rect x="102" y="42" width="4" height="30" rx="2" fill="#FFFFFF" />
          <path d="M106 43 L132 50 L106 58 Z" fill="#EF4444" />
          <circle cx="76" cy="60" r="6" fill="#FACC15" />
        </g>
      )}

      {biome === 'forest' && (
        <g>
          <path d="M22 92 A66 48 0 0 1 158 92" fill="none" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
          <path d="M30 92 A58 40 0 0 1 150 92" fill="none" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          <path d="M0 86 Q90 68 180 86 L180 110 L0 110 Z" fill={`url(#ground-${uid})`} />
          <polygon points="44,44 26,82 62,82" fill="#15803D" />
          <polygon points="44,32 30,62 58,62" fill="#22C55E" />
          <rect x="41" y="82" width="6" height="12" fill="#92400E" />
          <polygon points="126,48 110,82 142,82" fill="#15803D" />
          <polygon points="126,36 114,64 138,64" fill="#4ADE80" />
          <rect x="123" y="82" width="6" height="12" fill="#92400E" />
        </g>
      )}

      {biome === 'ocean' && (
        <g>
          <rect x="0" y="72" width="180" height="38" fill="#0EA5E9" />
          <path d="M0 78 Q22 70 44 78 T88 78 T132 78 T180 78 L180 110 L0 110 Z" fill="#0284C7" />
          <path d="M0 92 Q45 80 90 94 L0 110 Z" fill="#FDE047" />
          <rect x="34" y="46" width="14" height="38" rx="3" fill="#FFFFFF" />
          <rect x="34" y="56" width="14" height="8" fill="#EF4444" />
          <path d="M31 46 L41 34 L51 46 Z" fill="#EF4444" />
          <circle cx="41" cy="40" r="3" fill="#FACC15" />
        </g>
      )}

      {biome === 'mountain' && (
        <g>
          <polygon points="18,96 68,36 118,96" fill="#64748B" />
          <polygon points="56,50 68,36 80,50 72,48 68,54 63,48" fill="#FFFFFF" />
          <polygon points="82,96 126,44 170,96" fill="#475569" />
          <polygon points="116,56 126,44 136,56 128,54 124,59" fill="#FFFFFF" />
          <path d="M0 88 Q90 74 180 88 L180 110 L0 110 Z" fill={`url(#ground-${uid})`} />
          <rect x="64" y="74" width="52" height="10" rx="4" fill="#F97316" />
        </g>
      )}

      {biome === 'island' && (
        <g>
          <rect x="0" y="82" width="180" height="28" fill="#0EA5E9" />
          <ellipse cx="90" cy="88" rx="64" ry="16" fill="#FACC15" />
          <ellipse cx="90" cy="84" rx="48" ry="10" fill="#22C55E" />
          <path d="M84 82 Q80 56 92 40" stroke="#B45309" strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="78" cy="42" rx="16" ry="5" transform="rotate(-18 78 42)" fill="#16A34A" />
          <ellipse cx="106" cy="42" rx="16" ry="5" transform="rotate(18 106 42)" fill="#22C55E" />
          <rect x="118" y="64" width="22" height="14" rx="3" fill="#EF4444" />
          <rect x="118" y="69" width="22" height="4" fill="#FACC15" />
        </g>
      )}

      {biome === 'castle' && (
        <g>
          <g fill="#FFFFFF">
            <circle cx="42" cy="92" r="16" />
            <circle cx="72" cy="86" r="20" />
            <circle cx="108" cy="86" r="20" />
            <circle cx="138" cy="92" r="16" />
            <rect x="28" y="86" width="124" height="24" rx="12" />
          </g>
          <rect x="56" y="44" width="68" height="42" rx="6" fill="#FDE047" />
          <rect x="48" y="34" width="18" height="52" rx="4" fill="#38BDF8" />
          <rect x="114" y="34" width="18" height="52" rx="4" fill="#38BDF8" />
          <path d="M46 36 L57 16 L68 36 Z" fill="#EF4444" />
          <path d="M112 36 L123 16 L134 36 Z" fill="#EF4444" />
          <path d="M76 44 L90 20 L104 44 Z" fill="#F97316" />
          <rect x="82" y="64" width="16" height="22" rx="8" fill="#0284C7" />
        </g>
      )}
    </svg>
  );
};

export const AdventureWorldMap: React.FC<AdventureWorldMapProps> = ({
  profile,
  completedParts,
  highlightedLevelId,
  onStartPart,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'unlocked'>('all');
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const completedMap = new Map<string, CompletedPartRecord>();
  completedParts.forEach((rec) => completedMap.set(rec.partId, rec));
  const completedIdSet = new Set(completedMap.keys());

  // Determine the next sequentially unlocked & incomplete part for the animated guide
  let activeFrontierPartId: string | null = null;
  for (const lvl of LEARNING_LEVELS) {
    const lvlUnlocked = profile.unlockedLevels.includes(lvl.id);
    if (!lvlUnlocked) continue;
    for (const part of lvl.parts) {
      const partOpen = isPartUnlockedInLevel(lvl, part.partOrder, lvlUnlocked, completedIdSet);
      if (partOpen && !completedIdSet.has(part.id)) {
        activeFrontierPartId = part.id;
        break;
      }
    }
    if (activeFrontierPartId) break;
  }
  if (!activeFrontierPartId) {
    activeFrontierPartId = 'L6_P8';
  }

  const totalPartsCount = LEARNING_LEVELS.reduce((sum, lvl) => sum + lvl.parts.length, 0);
  const completedCount = LEARNING_LEVELS.reduce(
    (sum, lvl) => sum + lvl.parts.filter((p) => completedIdSet.has(p.id)).length,
    0
  );

  const visibleLevels =
    filterMode === 'unlocked'
      ? LEARNING_LEVELS.filter((lvl) => profile.unlockedLevels.includes(lvl.id))
      : LEARNING_LEVELS;

  const scrollToLevel = (levelId: number) => {
    const el = document.getElementById(`map-level-${levelId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handlePartClick = (
    level: LearningLevel,
    part: LearningPart,
    isLevelUnlocked: boolean,
    isPartUnlocked: boolean
  ) => {
    if (!isLevelUnlocked) {
      setLockedNotice(
        `Complete all 8 parts in Level ${level.id - 1} to unlock Level ${level.id}: ${part.title}!`
      );
      return;
    }
    if (!isPartUnlocked) {
      setLockedNotice(
        `Finish Part ${part.partOrder - 1} in ${level.label} first to unlock Part ${part.partOrder}: ${part.title}!`
      );
      return;
    }
    setLockedNotice(null);
    onStartPart(level.id, part.id);
  };

  return (
    <div className="space-y-6">
      {/* Map Adventure Control & Overview Banner */}
      <div className="bg-gradient-to-r from-sky-500 via-blue-600 to-emerald-500 rounded-[2rem] border-4 border-yellow-300 p-6 sm:p-8 text-white shadow-[0_14px_38px_rgba(14,165,233,0.28)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-yellow-400 text-slate-900 text-xs font-extrabold uppercase tracking-wider shadow-[0_3px_0_#D97706]">
              <Compass className="w-4 h-4 text-red-600" />
              <span>V.I.E – ENGLISH LEARNING FOR KIDS · Map Adventure</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white [text-wrap:balance]">
              Explore 6 Themed Worlds &amp; {totalPartsCount} Learning Parts
            </h2>
            <p className="text-sm font-semibold text-sky-50">
              Complete each part in order along the adventure trail! Unlock Parts 1–8 in every island to open the next world.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-yellow-400 text-slate-900 rounded-2xl px-4 py-2.5 text-left shadow-[0_4px_0_#D97706]">
              <div className="text-[11px] font-extrabold text-amber-950">Total Progress</div>
              <div className="font-display text-xl font-extrabold tabular-nums">
                {completedCount} / {totalPartsCount} Parts
              </div>
            </div>

            <div className="flex items-center gap-1.5 bg-sky-900/35 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-yellow-400 text-slate-900 shadow-sm'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                All 6 Worlds
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('unlocked')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                  filterMode === 'unlocked'
                    ? 'bg-yellow-400 text-slate-900 shadow-sm'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                Unlocked Only
              </button>
            </div>
          </div>
        </div>

        {/* Quick Island Jump Bar */}
        <div className="mt-5 pt-4 border-t border-white/25 flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-yellow-200 mr-1">Jump to World:</span>
          {LEARNING_LEVELS.map((lvl) => {
            const unlocked = profile.unlockedLevels.includes(lvl.id);
            const completed = profile.completedLevels.includes(lvl.id);
            const doneParts = lvl.parts.filter((p) => completedIdSet.has(p.id)).length;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  if (!unlocked && filterMode === 'unlocked') {
                    setFilterMode('all');
                  }
                  setTimeout(() => scrollToLevel(lvl.id), 40);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  highlightedLevelId === lvl.id
                    ? 'bg-yellow-400 text-slate-900 shadow-[0_3px_0_#D97706]'
                    : unlocked
                      ? 'bg-emerald-500 text-white hover:bg-emerald-400'
                      : 'bg-sky-900/40 text-sky-100 hover:bg-sky-900/60'
                }`}
              >
                {completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-yellow-300" />
                ) : !unlocked ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-yellow-300" />
                )}
                <span>{lvl.label}</span>
                <span className="opacity-90 tabular-nums">({doneParts}/{lvl.parts.length})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Red Alert Pop-Up for Locked Parts */}
      {lockedNotice && (
        <div className="p-4 rounded-2xl bg-red-500 text-white text-sm font-extrabold flex items-center justify-between gap-3 shadow-[0_5px_0_#B91C1C]">
          <span>{lockedNotice}</span>
          <button
            type="button"
            onClick={() => setLockedNotice(null)}
            className="px-3 py-1 rounded-xl bg-yellow-400 text-slate-900 text-xs font-extrabold shrink-0"
          >
            Got it
          </button>
        </div>
      )}

      {/* Illustrated 6-World 48-Part Winding Platform Maps */}
      <div className="space-y-6">
        {visibleLevels.map((level, index) => {
          const isLevelUnlocked = profile.unlockedLevels.includes(level.id);
          const isLevelCompleted = profile.completedLevels.includes(level.id);
          const partsDone = level.parts.filter((p) => completedIdSet.has(p.id)).length;

          const activePartInLevel =
            level.parts.find(
              (p) =>
                isPartUnlockedInLevel(level, p.partOrder, isLevelUnlocked, completedIdSet) &&
                !completedIdSet.has(p.id)
            ) || level.parts[level.parts.length - 1];

          const accentPalette = {
            blue: {
              shell: 'bg-gradient-to-b from-sky-200 to-blue-100 shadow-[0_12px_0_#0284C7]',
              header: 'bg-gradient-to-r from-sky-500 to-blue-600 text-white',
              btn: 'bg-sky-500 hover:bg-sky-600 text-white shadow-[0_4px_0_#0284C7]',
            },
            green: {
              shell: 'bg-gradient-to-b from-emerald-200 to-green-100 shadow-[0_12px_0_#15803D]',
              header: 'bg-gradient-to-r from-emerald-500 to-green-600 text-white',
              btn: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_4px_0_#15803D]',
            },
            yellow: {
              shell: 'bg-gradient-to-b from-yellow-200 to-amber-100 shadow-[0_12px_0_#D97706]',
              header: 'bg-gradient-to-r from-yellow-400 to-orange-400 text-slate-900',
              btn: 'bg-orange-500 hover:bg-orange-600 text-white shadow-[0_4px_0_#C2410C]',
            },
            red: {
              shell: 'bg-gradient-to-b from-red-200 to-orange-100 shadow-[0_12px_0_#B91C1C]',
              header: 'bg-gradient-to-r from-red-500 to-rose-600 text-white',
              btn: 'bg-red-500 hover:bg-red-600 text-white shadow-[0_4px_0_#B91C1C]',
            },
          }[level.accentColor];

          const isHighlighted = highlightedLevelId === level.id;

          return (
            <React.Fragment key={level.id}>
              <section
                id={`map-level-${level.id}`}
                className={`rounded-[2rem] overflow-hidden transition-all ${
                  isLevelUnlocked
                    ? `${accentPalette.shell} ${isHighlighted ? 'ring-4 ring-yellow-300' : ''}`
                    : 'bg-slate-200 shadow-[0_8px_0_#94A3B8] opacity-90'
                }`}
              >
                {/* Themed World Header Band */}
                <div
                  className={`px-5 py-4 sm:px-7 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isLevelUnlocked ? accentPalette.header : 'bg-slate-400 text-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <LevelBiomeArtwork biome={level.biome} unlocked={isLevelUnlocked} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                        <span className="uppercase tracking-wider">{level.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{BIOME_LABEL[level.biome]}</span>
                        {isLevelUnlocked && (
                          <span className="bg-yellow-400 text-slate-900 px-2.5 py-0.5 rounded-xl shadow-sm">
                            Level {level.id} – Part {activePartInLevel.partOrder} of {level.parts.length}
                          </span>
                        )}
                        {isLevelCompleted ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-0.5 rounded-xl">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>World Complete</span>
                          </span>
                        ) : !isLevelUnlocked ? (
                          <span className="inline-flex items-center gap-1 bg-slate-600 px-2.5 py-0.5 rounded-xl text-white">
                            <Lock className="w-3 h-3" />
                            <span>Locked</span>
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-xl sm:text-2xl font-extrabold mt-1">{level.title}</h3>
                      <p
                        className={`text-xs sm:text-sm font-semibold mt-0.5 max-w-xl ${
                          isLevelUnlocked && level.accentColor === 'yellow'
                            ? 'text-slate-900/85'
                            : 'text-white/90'
                        }`}
                      >
                        {level.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center shrink-0">
                    <div
                      className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold tabular-nums ${
                        isLevelUnlocked && level.accentColor === 'yellow'
                          ? 'bg-white/85 text-slate-900'
                          : 'bg-slate-900/25 text-white'
                      }`}
                    >
                      Progress: {partsDone}/{level.parts.length} Parts Completed
                    </div>
                    <div className="px-3.5 py-2 rounded-2xl bg-yellow-300 text-slate-900 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_3px_0_#D97706]">
                      <CookieIcon className="w-4 h-4" />
                      <span>+{level.completionBonusCookies} Bonus</span>
                    </div>
                  </div>
                </div>

                {/* 8 Sequentially Unlocked Part Nodes in 2x4 Adventure Grid */}
                <div className="relative p-5 sm:p-7">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {level.parts.map((part) => {
                      const completedRec = completedMap.get(part.id);
                      const isDone = Boolean(completedRec);
                      const isPartUnlocked = isPartUnlockedInLevel(
                        level,
                        part.partOrder,
                        isLevelUnlocked,
                        completedIdSet
                      );
                      const isCurrentFrontier = part.id === activeFrontierPartId && isPartUnlocked;

                      return (
                        <div
                          key={part.id}
                          className={`rounded-3xl p-4 flex flex-col justify-between gap-3.5 transition-all relative ${
                            !isPartUnlocked
                              ? 'bg-slate-300/80 text-slate-600'
                              : isDone
                                ? 'bg-gradient-to-b from-emerald-400 to-green-500 text-white shadow-[0_6px_0_#15803D]'
                                : isCurrentFrontier
                                  ? 'bg-gradient-to-b from-yellow-300 to-amber-300 text-slate-900 ring-4 ring-red-500 shadow-[0_8px_0_#D97706]'
                                  : 'bg-sky-400 text-white shadow-[0_6px_0_#0284C7]'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-9 h-9 rounded-2xl flex items-center justify-center font-display font-extrabold text-sm shrink-0 ${
                                    !isPartUnlocked
                                      ? 'bg-slate-400 text-white'
                                      : isDone
                                        ? 'bg-yellow-300 text-slate-900'
                                        : isCurrentFrontier
                                          ? 'bg-red-500 text-white'
                                          : 'bg-yellow-300 text-slate-900'
                                  }`}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                                  ) : !isPartUnlocked ? (
                                    <Lock className="w-4 h-4" />
                                  ) : (
                                    <span>{part.partOrder}</span>
                                  )}
                                </div>

                                <div>
                                  <div
                                    className={`text-[10px] font-extrabold uppercase tracking-wider ${
                                      isCurrentFrontier || !isPartUnlocked ? 'text-slate-800' : 'text-yellow-200'
                                    }`}
                                  >
                                    Part {part.partOrder} of {level.parts.length}
                                  </div>
                                  <div
                                    className={`text-[11px] font-extrabold truncate max-w-[130px] ${
                                      isCurrentFrontier || !isPartUnlocked ? 'text-slate-900' : 'text-white'
                                    }`}
                                  >
                                    {part.topicName}
                                  </div>
                                </div>
                              </div>

                              {isCurrentFrontier ? (
                                <GuideCharacterAvatar
                                  characterId={profile.guideCharacterId}
                                  outfit={profile.equippedOutfit}
                                  size="sm"
                                  showBackdrop={false}
                                  className="animate-vie-float shrink-0"
                                />
                              ) : isDone && completedRec ? (
                                <span className="text-xs font-extrabold text-slate-900 bg-yellow-300 px-2 py-0.5 rounded-xl tabular-nums shrink-0">
                                  {completedRec.score}%
                                </span>
                              ) : (
                                <span className="text-xs font-extrabold text-slate-900 bg-yellow-300 px-2 py-0.5 rounded-xl inline-flex items-center gap-1 shrink-0">
                                  <CookieIcon className="w-3.5 h-3.5" />
                                  <span>+{part.rewardCookies}</span>
                                </span>
                              )}
                            </div>

                            <div>
                              <h4 className="font-display text-base font-extrabold leading-snug">
                                {part.title}
                              </h4>
                              <p
                                className={`text-xs font-semibold mt-1 leading-relaxed line-clamp-2 ${
                                  isCurrentFrontier || !isPartUnlocked ? 'text-slate-800' : 'text-white/95'
                                }`}
                              >
                                {part.summary}
                              </p>
                            </div>

                            {isCurrentFrontier && (
                              <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-red-700 bg-white/75 px-2 py-0.5 rounded-lg">
                                <Sparkles className="w-3 h-3" />
                                <span>Active Frontier!</span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handlePartClick(level, part, isLevelUnlocked, isPartUnlocked)
                            }
                            className={`w-full py-2.5 px-3 rounded-2xl font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 ${
                              !isPartUnlocked
                                ? 'bg-slate-400 hover:bg-slate-500 text-white'
                                : isDone
                                  ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-900 shadow-[0_3px_0_#D97706] active:translate-y-0.5'
                                  : isCurrentFrontier
                                    ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_3px_0_#991B1B] active:translate-y-0.5'
                                    : 'bg-yellow-400 hover:bg-yellow-300 text-slate-900 shadow-[0_3px_0_#D97706] active:translate-y-0.5'
                            }`}
                          >
                            {!isLevelUnlocked ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Finish Level {level.id - 1}</span>
                              </>
                            ) : !isPartUnlocked ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Finish Part {part.partOrder - 1}</span>
                              </>
                            ) : isDone ? (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Replay Part {part.partOrder}</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5" />
                                <span>Start Part {part.partOrder}</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Trail Bridge Connector Between Islands */}
              {index < visibleLevels.length - 1 && (
                <div className="flex flex-col items-center py-1" aria-hidden="true">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-red-500" />
                    <span className="w-3.5 h-3.5 rounded-full bg-yellow-400" />
                    <div className="px-4 py-1.5 rounded-2xl bg-sky-500 text-white shadow-[0_4px_0_#0284C7] text-xs font-extrabold inline-flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5 text-yellow-300" />
                      <span>
                        {profile.unlockedLevels.includes(visibleLevels[index + 1].id)
                          ? `Trail Open to ${visibleLevels[index + 1].label}`
                          : `Complete All 8 Parts in ${level.label} to Open ${visibleLevels[index + 1].label}`}
                      </span>
                    </div>
                    <span className="w-3.5 h-3.5 rounded-full bg-yellow-400" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
