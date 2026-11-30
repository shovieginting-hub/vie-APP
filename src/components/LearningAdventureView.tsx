import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { getGuideCharacter } from '../data/characters';
import { getLevelById, getNextPart, getPartById, isPartUnlockedInLevel } from '../data/curriculum';
import { auth } from '../lib/firebase';
import {
  computePronunciationSimilarity,
  isSpeechRecognitionSupported,
  playChime,
  speakEnglish,
  startSpeechRecognition,
  type SpeechRecognitionHandle,
} from '../services/speechService';
import { completeLearningPartTx } from '../services/vieFirestore';
import type {
  CharacterAnimationState,
  CompletedPartRecord,
  Exercise,
  LearningPart,
  UserProfile,
} from '../types/vie';
import { prepareRandomizedExercises } from '../utils/exerciseRandomizer';
import { ThreeCharacterStage } from './three/ThreeCharacterStage';
import { CookieIcon, TopicIllustration } from './TopicIllustration';
import { AdventureWorldMap } from './AdventureWorldMap';

interface LearningAdventureViewProps {
  profile: UserProfile;
  completedParts: CompletedPartRecord[];
  initialLevelId: number;
  initialPartId?: string;
  onBackHome: () => void;
}

export const LearningAdventureView: React.FC<LearningAdventureViewProps> = ({
  profile,
  completedParts,
  initialLevelId,
  initialPartId,
  onBackHome,
}) => {
  const safeInitialLevel = profile.unlockedLevels.includes(initialLevelId)
    ? initialLevelId
    : profile.currentLevel;

  const [selectedLevelId, setSelectedLevelId] = useState<number>(safeInitialLevel);
  const [activePartId, setActivePartId] = useState<string | null>(initialPartId || null);

  useEffect(() => {
    if (profile.unlockedLevels.includes(initialLevelId)) {
      setSelectedLevelId(initialLevelId);
    }
    if (initialPartId) {
      const p = getPartById(initialPartId);
      const lvl = p ? getLevelById(p.levelId) : undefined;
      const completedSet = new Set(completedParts.map((c) => c.partId));
      if (
        p &&
        lvl &&
        isPartUnlockedInLevel(
          lvl,
          p.partOrder,
          profile.unlockedLevels.includes(p.levelId),
          completedSet
        )
      ) {
        setSelectedLevelId(p.levelId);
        setActivePartId(initialPartId);
      }
    }
  }, [initialLevelId, initialPartId, profile.unlockedLevels, completedParts]);

  const activePart = activePartId ? getPartById(activePartId) : undefined;
  const activeLevel = activePart ? getLevelById(activePart.levelId) : undefined;
  const completedSet = new Set(completedParts.map((c) => c.partId));
  const isPartAllowed =
    activePart &&
    activeLevel &&
    isPartUnlockedInLevel(
      activeLevel,
      activePart.partOrder,
      profile.unlockedLevels.includes(activePart.levelId),
      completedSet
    );

  if (activePart && isPartAllowed) {
    return (
      <PartRunner
        key={activePart.id}
        part={activePart}
        profile={profile}
        completedParts={completedParts}
        onBackToLevel={() => setActivePartId(null)}
        onOpenNextPart={(nextLevelId, nextPartId) => {
          setSelectedLevelId(nextLevelId);
          setActivePartId(nextPartId);
        }}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-sm font-extrabold text-slate-900 shadow-[0_3px_0_#D97706] mb-3 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Map Adventure
          </h1>
          <p className="text-sm font-bold text-sky-900">
            V.I.E – ENGLISH LEARNING FOR KIDS · Explore 6 themed worlds and 48 sequential English lessons!
          </p>
        </div>
      </div>

      <AdventureWorldMap
        profile={profile}
        completedParts={completedParts}
        highlightedLevelId={selectedLevelId}
        onStartPart={(levelId, partId) => {
          setSelectedLevelId(levelId);
          setActivePartId(partId);
        }}
      />
    </div>
  );
};

interface PartRunnerProps {
  part: LearningPart;
  profile: UserProfile;
  completedParts: CompletedPartRecord[];
  onBackToLevel: () => void;
  onOpenNextPart: (levelId: number, partId: string) => void;
}

const PartRunner: React.FC<PartRunnerProps> = ({
  part,
  profile,
  completedParts,
  onBackToLevel,
  onOpenNextPart,
}) => {
  const [phase, setPhase] = useState<'warmup' | 'exercises' | 'completed'>('warmup');
  const [attemptSeed, setAttemptSeed] = useState(0);
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [completionData, setCompletionData] = useState<{
    score: number;
    partCookiesEarned: number;
    levelCookiesEarned: number;
    unlockedNextLevel: number | null;
    newAchievements: string[];
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const guide = getGuideCharacter(profile.guideCharacterId);
  const levelDef = getLevelById(part.levelId);
  const totalPartsInLevel = levelDef ? levelDef.parts.length : 8;

  // Shuffle questions, answer options, right matching columns, and word banks on each attempt
  const randomizedExercises = useMemo(
    () => prepareRandomizedExercises(part.exercises),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [part.id, attemptSeed]
  );

  const currentExercise = randomizedExercises[exerciseIdx];
  const nextPartRef = getNextPart(part.id);

  // Determine real-time 3D character animation based on current phase & answer state
  const guideAnimation: CharacterAnimationState = useMemo(() => {
    if (phase === 'warmup') return 'wave';
    if (phase === 'completed') {
      if (
        completionData?.unlockedNextLevel ||
        (completionData && completionData.levelCookiesEarned > 0)
      ) {
        return 'celebrate_level';
      }
      return 'celebrate_part';
    }
    if (!currentExercise) return 'idle';
    const currentRes = results[currentExercise.id];
    if (currentRes === true) return 'happy';
    if (currentRes === false) return 'encourage';
    return 'idle';
  }, [phase, completionData, currentExercise, results]);

  const handleFinishPart = async (finalResults: Record<string, boolean>) => {
    setPhase('completed');
    setSavingCompletion(true);
    setSaveError(null);

    const totalCount = randomizedExercises.length;
    const correctCount = randomizedExercises.filter((e) => finalResults[e.id]).length;

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (idToken) {
        await fetch('/api/learning/validate-part', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ partId: part.id, correctCount, totalCount }),
        });
      }

      const completedPartIdsInLevel = completedParts
        .filter((p) => p.levelId === part.levelId)
        .map((p) => p.partId);

      const outcome = await completeLearningPartTx(profile.uid, {
        partId: part.id,
        levelId: part.levelId,
        partOrder: part.partOrder,
        topicTitle: `${part.topicName}: ${part.title}`,
        skills: part.skills,
        correctCount,
        totalCount,
        rewardCookies: part.rewardCookies,
        existingCompletedPartsCount: completedParts.filter((p) => p.levelId !== part.levelId).length,
        completedPartIdsInLevel,
      });

      setCompletionData(outcome);
      playChime('celebrate', profile.soundEffectsEnabled);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save progress to cloud.');
    } finally {
      setSavingCompletion(false);
    }
  };

  const handleExerciseSubmit = (exerciseId: string, isCorrect: boolean) => {
    const nextResults = { ...results, [exerciseId]: isCorrect };
    setResults(nextResults);
    playChime(isCorrect ? 'correct' : 'wrong', profile.soundEffectsEnabled);
  };

  const handleNextExercise = () => {
    if (exerciseIdx + 1 < randomizedExercises.length) {
      setExerciseIdx((prev) => prev + 1);
    } else {
      void handleFinishPart(results);
    }
  };

  const handleReplayPart = () => {
    setAttemptSeed((s) => s + 1);
    setExerciseIdx(0);
    setResults({});
    setCompletionData(null);
    setSaveError(null);
    setPhase('warmup');
  };

  const canOpenNextPart = Boolean(
    nextPartRef &&
      (nextPartRef.levelId === part.levelId ||
        profile.unlockedLevels.includes(nextPartRef.levelId) ||
        completionData?.unlockedNextLevel === nextPartRef.levelId)
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Part Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToLevel}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-sm font-extrabold text-slate-900 shadow-[0_3px_0_#D97706] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Map</span>
        </button>

        <div className="px-4 py-2 rounded-2xl bg-sky-500 text-white text-xs font-extrabold shadow-[0_3px_0_#0284C7]">
          Level {part.levelId} – Part {part.partOrder} of {totalPartsInLevel} · {part.topicName}
        </div>
      </div>

      {phase === 'warmup' && (
        <div className="bg-gradient-to-br from-sky-100 via-yellow-50 to-emerald-100 rounded-[2.25rem] border-4 border-yellow-300 shadow-[0_18px_46px_rgba(14,165,233,0.2)] p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-6 bg-gradient-to-r from-sky-500 to-blue-600 text-white rounded-3xl p-5 sm:p-6 shadow-[0_6px_0_#0369A1]">
            <div className="md:col-span-8 space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-yellow-400 text-slate-900 text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-red-600" />
                <span>Warm-Up Preview</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{part.title}</h1>
              <p className="text-sm font-semibold text-sky-50">{part.summary}</p>
            </div>
            <div className="md:col-span-4">
              <ThreeCharacterStage
                characterId={profile.guideCharacterId}
                outfit={profile.equippedOutfit}
                animationState={guideAnimation}
                interactiveRotate
                heightClassName="h-[190px]"
                backdropVariant="sky"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              Vocabulary &amp; Expression Preview (Tap Speaker to Listen)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {part.vocabularyHighlights.map((item) => (
                <div
                  key={item.word}
                  className="rounded-3xl bg-white/95 border-2 border-sky-200 p-4 shadow-[0_5px_0_#7DD3FC] flex items-center gap-4"
                >
                  <TopicIllustration kind={item.illustrationKey} className="w-16 h-16 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-lg text-slate-900">
                        {item.word}
                      </span>
                      <button
                        type="button"
                        onClick={() => void speakEnglish(`${item.word}. ${item.example}`, profile.audioSpeed)}
                        className="p-2.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white shadow-[0_3px_0_#B91C1C] active:translate-y-0.5 transition-all shrink-0"
                        aria-label={`Listen to ${item.word}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs font-extrabold text-sky-700 mt-0.5">{item.meaning}</p>
                    <p className="text-xs font-semibold text-slate-700 mt-1">{item.example}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs font-extrabold text-slate-900 bg-yellow-300 px-4 py-2.5 rounded-2xl inline-flex items-center gap-1.5 shadow-[0_3px_0_#D97706]">
              <CookieIcon className="w-4 h-4" />
              <span>
                {randomizedExercises.length} shuffled exercises · Earn +{part.rewardCookies} Cookies
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPhase('exercises')}
              className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm shadow-[0_5px_0_#15803D] active:translate-y-0.5 transition-all inline-flex items-center gap-2"
            >
              <span>Start Exercises</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {phase === 'exercises' && currentExercise && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Exercise Stage */}
          <div className="lg:col-span-8 bg-gradient-to-b from-sky-100 to-emerald-50 rounded-[2.25rem] border-4 border-sky-300 shadow-[0_18px_46px_rgba(14,165,233,0.18)] p-6 sm:p-8 space-y-6">
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-800">
                <span>
                  Exercise {exerciseIdx + 1} of {randomizedExercises.length} ·{' '}
                  <span className="text-sky-700">
                    {currentExercise.skill[0].toUpperCase() + currentExercise.skill.slice(1)}
                  </span>
                </span>
                <span className="tabular-nums text-emerald-700">
                  {Math.round(((exerciseIdx + 1) / randomizedExercises.length) * 100)}%
                </span>
              </div>
              <div className="w-full h-4 bg-sky-200 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full transition-all"
                  style={{ width: `${((exerciseIdx + 1) / randomizedExercises.length) * 100}%` }}
                />
              </div>
            </div>

            <ExerciseWidget
              key={`${attemptSeed}-${currentExercise.id}`}
              exercise={currentExercise}
              audioSpeed={profile.audioSpeed}
              answeredResult={results[currentExercise.id]}
              onSubmit={(ok) => handleExerciseSubmit(currentExercise.id, ok)}
              onNext={handleNextExercise}
              isLast={exerciseIdx + 1 === randomizedExercises.length}
            />
          </div>

          {/* Live 3D Companion Reaction Box */}
          <aside className="lg:col-span-4 bg-gradient-to-b from-yellow-200 to-amber-100 rounded-[2rem] border-4 border-yellow-400 shadow-[0_10px_28px_rgba(245,158,11,0.2)] p-4 space-y-3 lg:sticky lg:top-24">
            <ThreeCharacterStage
              characterId={profile.guideCharacterId}
              outfit={profile.equippedOutfit}
              animationState={guideAnimation}
              interactiveRotate
              heightClassName="h-[220px]"
              backdropVariant="sky"
            />
            <div className="rounded-2xl bg-sky-500 text-white p-3 text-center text-xs font-extrabold shadow-[0_3px_0_#0284C7]">
              {results[currentExercise.id] === true
                ? `${guide.name}: "Hooray! Super smart answer!"`
                : results[currentExercise.id] === false
                  ? `${guide.name}: "Nice try! Let's check the tip!"`
                  : `${guide.name}: "You've got this, ${profile.displayName}!"`}
            </div>
          </aside>
        </div>
      )}

      {phase === 'completed' && (
        <div className="bg-gradient-to-b from-sky-100 via-yellow-50 to-emerald-100 rounded-[2.25rem] border-4 border-yellow-400 shadow-[0_20px_50px_rgba(34,197,94,0.22)] p-6 sm:p-10 text-center space-y-6">
          <div className="max-w-xs mx-auto">
            <ThreeCharacterStage
              characterId={profile.guideCharacterId}
              outfit={profile.equippedOutfit}
              animationState={guideAnimation}
              interactiveRotate
              heightClassName="h-[240px]"
              backdropVariant="celebration"
            />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-2xl bg-emerald-500 text-sm font-extrabold text-white shadow-[0_3px_0_#15803D]">
              <CheckCircle2 className="w-5 h-5 text-yellow-300" />
              <span>
                Level {part.levelId} – Part {part.partOrder} Completed!
              </span>
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900">
              Way to go, {profile.displayName}!
            </h2>
            <p className="text-sm font-semibold text-slate-700">
              {guide.name} is celebrating your work on <strong>{part.title}</strong>!
            </p>
          </div>

          {savingCompletion ? (
            <p className="text-sm font-extrabold text-sky-700">
              Saving your progress and cookies to the cloud...
            </p>
          ) : saveError ? (
            <div className="p-4 rounded-2xl bg-red-500 text-white text-sm font-bold shadow-[0_4px_0_#B91C1C]">
              {saveError}
            </div>
          ) : (
            completionData && (
              <div className="max-w-md mx-auto space-y-4">
                <div className="grid grid-cols-2 gap-3 text-left">
                  <div className="rounded-3xl bg-sky-500 text-white p-4 shadow-[0_5px_0_#0284C7]">
                    <div className="text-xs font-extrabold text-sky-100">Quiz Score</div>
                    <div className="font-display text-3xl font-extrabold tabular-nums mt-0.5">
                      {completionData.score}%
                    </div>
                  </div>
                  <div className="rounded-3xl bg-yellow-400 text-slate-900 p-4 shadow-[0_5px_0_#D97706]">
                    <div className="text-xs font-extrabold text-amber-950">Cookies Earned</div>
                    <div className="font-display text-3xl font-extrabold tabular-nums mt-0.5 flex items-center gap-1.5">
                      <CookieIcon className="w-7 h-7" />
                      <span>
                        +{completionData.partCookiesEarned + completionData.levelCookiesEarned}
                      </span>
                    </div>
                  </div>
                </div>

                {completionData.unlockedNextLevel && (
                  <div className="p-4 rounded-2xl bg-emerald-500 text-white text-sm font-extrabold shadow-[0_4px_0_#15803D]">
                    World Unlocked! Level {completionData.unlockedNextLevel} is now open!
                  </div>
                )}

                {completionData.newAchievements.length > 0 && (
                  <div className="p-4 rounded-2xl bg-yellow-300 text-slate-900 text-sm font-extrabold shadow-[0_4px_0_#D97706]">
                    New Achievement Unlocked: {completionData.newAchievements.join(', ')}
                  </div>
                )}
              </div>
            )
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToLevel}
              className="px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-sm shadow-[0_4px_0_#0284C7] transition-colors"
            >
              Back to Map
            </button>

            <button
              type="button"
              onClick={handleReplayPart}
              className="px-5 py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_4px_0_#D97706] inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>

            {canOpenNextPart && nextPartRef && (
              <button
                type="button"
                disabled={savingCompletion}
                onClick={() => onOpenNextPart(nextPartRef.levelId, nextPartRef.partId)}
                className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm shadow-[0_4px_0_#15803D] active:translate-y-0.5 transition-all inline-flex items-center gap-2 disabled:opacity-50"
              >
                <span>Next Part</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface ExerciseWidgetProps {
  exercise: Exercise;
  audioSpeed: 'normal' | 'slow';
  answeredResult?: boolean;
  onSubmit: (isCorrect: boolean) => void;
  onNext: () => void;
  isLast: boolean;
}

const ExerciseWidget: React.FC<ExerciseWidgetProps> = ({
  exercise,
  audioSpeed,
  answeredResult,
  onSubmit,
  onNext,
  isLast,
}) => {
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [typedInput, setTypedInput] = useState<string>('');
  const [arrangedWords, setArrangedWords] = useState<number[]>([]);
  const [selectedLeftPair, setSelectedLeftPair] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});

  // Speech recognition state
  const [listeningMic, setListeningMic] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [recognitionHandle, setRecognitionHandle] = useState<SpeechRecognitionHandle | null>(null);

  const isAnswered = typeof answeredResult === 'boolean';

  // Use randomized right-column order from prepareRandomizedExercises
  const rightMatchingOptions = useMemo(() => {
    if (exercise.shuffledRightPairs && exercise.shuffledRightPairs.length > 0) {
      return exercise.shuffledRightPairs;
    }
    return exercise.pairs || [];
  }, [exercise.shuffledRightPairs, exercise.pairs]);

  const handlePlayAudio = () => {
    if (exercise.audioText) {
      void speakEnglish(exercise.audioText, audioSpeed);
    }
  };

  const handleCheck = () => {
    if (isAnswered) return;

    if (
      exercise.type === 'listen-choose' ||
      exercise.type === 'quiz' ||
      exercise.type === 'fill-blank' ||
      exercise.type === 'complete-dialogue'
    ) {
      if (!selectedOption) return;
      onSubmit(selectedOption === exercise.correctAnswer);
      return;
    }

    if (exercise.type === 'listen-type') {
      const cleaned = typedInput.trim().toLowerCase();
      if (!cleaned) return;
      const accepted = (exercise.acceptableAnswers || [exercise.correctAnswer || '']).map((s) =>
        s.toLowerCase()
      );
      onSubmit(accepted.includes(cleaned));
      return;
    }

    if (exercise.type === 'arrange-sentence' && exercise.wordBank) {
      if (arrangedWords.length !== exercise.wordBank.length) return;
      const built = arrangedWords.map((i) => exercise.wordBank![i]).join(' ');
      onSubmit(built === exercise.correctAnswer);
      return;
    }

    if ((exercise.type === 'match-picture' || exercise.type === 'match-meaning') && exercise.pairs) {
      if (Object.keys(matchedPairs).length !== exercise.pairs.length) return;
      const allCorrect = exercise.pairs.every((p) => matchedPairs[p.id] === p.id);
      onSubmit(allCorrect);
    }
  };

  const handleStartSpeakPractice = () => {
    setMicError(null);
    if (!isSpeechRecognitionSupported()) {
      setMicError(
        'Voice capture is unavailable in this browser. Listen to the guide, read aloud, and click "I Read It Aloud!" below.'
      );
      return;
    }
    setListeningMic(true);
    const handle = startSpeechRecognition({
      onResult: (transcript) => {
        setSpokenText(transcript);
        const similarity = computePronunciationSimilarity(exercise.prompt, transcript);
        onSubmit(similarity >= 50);
      },
      onError: (msg) => {
        setMicError(msg);
      },
      onEnd: () => {
        setListeningMic(false);
      },
    });
    setRecognitionHandle(handle);
  };

  const handleStopMic = () => {
    recognitionHandle?.stop();
    setListeningMic(false);
  };

  const canCheck = (() => {
    if (isAnswered) return false;
    if (
      exercise.type === 'listen-choose' ||
      exercise.type === 'quiz' ||
      exercise.type === 'fill-blank' ||
      exercise.type === 'complete-dialogue'
    ) {
      return Boolean(selectedOption);
    }
    if (exercise.type === 'listen-type') return typedInput.trim().length > 0;
    if (exercise.type === 'arrange-sentence') {
      return Boolean(exercise.wordBank && arrangedWords.length === exercise.wordBank.length);
    }
    if (exercise.type === 'match-picture' || exercise.type === 'match-meaning') {
      return Boolean(exercise.pairs && Object.keys(matchedPairs).length === exercise.pairs.length);
    }
    return false;
  })();

  return (
    <div className="space-y-6">
      {/* Blue Info Instruction Box */}
      <div className="rounded-3xl bg-sky-500 text-white p-5 shadow-[0_5px_0_#0284C7] space-y-1.5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-yellow-300">
          {exercise.instruction}
        </p>
        <h3 className="text-xl sm:text-2xl font-extrabold text-white">{exercise.prompt}</h3>
      </div>

      {/* Optional Illustration */}
      {exercise.illustrationKey && (
        <div className="flex justify-center py-1">
          <div className="p-5 rounded-3xl bg-yellow-200 border-4 border-yellow-400 shadow-sm">
            <TopicIllustration kind={exercise.illustrationKey} className="w-24 h-24" />
          </div>
        </div>
      )}

      {/* Optional Audio Playback */}
      {exercise.audioText && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePlayAudio}
            className="px-5 py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm shadow-[0_4px_0_#B91C1C] active:translate-y-0.5 transition-all inline-flex items-center gap-2.5"
          >
            <Volume2 className="w-5 h-5" />
            <span>Listen ({audioSpeed === 'slow' ? 'Slow' : 'Normal'} Speed)</span>
          </button>
          {exercise.hint && (
            <span className="text-xs font-extrabold text-slate-900 bg-yellow-200 px-3.5 py-2 rounded-xl">
              Hint: {exercise.hint}
            </span>
          )}
        </div>
      )}

      {/* Dialogue Bubble Display */}
      {exercise.type === 'complete-dialogue' && (
        <div className="rounded-3xl bg-sky-200/75 p-5 space-y-3">
          <div className="bg-white rounded-2xl p-4 max-w-lg shadow-sm">
            <div className="text-xs font-extrabold text-sky-600">{exercise.dialogueSpeakerA}</div>
            <p className="text-sm font-bold text-slate-900 mt-1">{exercise.dialogueLineA}</p>
          </div>
          <div className="bg-yellow-300 rounded-2xl p-4 max-w-lg ml-auto shadow-sm">
            <div className="text-xs font-extrabold text-amber-950">{exercise.dialogueSpeakerB}</div>
            <p className="text-sm font-bold text-slate-900 mt-1">
              {exercise.dialoguePrefixB}
              {selectedOption
                ? exercise.options?.find((o) => o.id === selectedOption)?.label
                : '...choose your reply below'}
            </p>
          </div>
        </div>
      )}

      {/* Options for Choice / Quiz / Fill-Blank / Dialogue */}
      {(exercise.type === 'listen-choose' ||
        exercise.type === 'quiz' ||
        exercise.type === 'fill-blank' ||
        exercise.type === 'complete-dialogue') &&
        exercise.options && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {exercise.options.map((opt) => {
              const chosen = selectedOption === opt.id;
              const isCorrectChoice = isAnswered && opt.id === exercise.correctAnswer;
              const isWrongChosen = isAnswered && chosen && opt.id !== exercise.correctAnswer;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setSelectedOption(opt.id)}
                  className={`p-4 rounded-3xl text-left transition-all flex items-center gap-3.5 ${
                    isCorrectChoice
                      ? 'bg-emerald-500 text-white ring-4 ring-yellow-300 shadow-[0_4px_0_#15803D]'
                      : isWrongChosen
                        ? 'bg-red-500 text-white ring-4 ring-red-300 shadow-[0_4px_0_#B91C1C]'
                        : chosen
                          ? 'bg-yellow-300 text-slate-900 ring-4 ring-sky-500 -translate-y-0.5 shadow-[0_4px_0_#D97706]'
                          : 'bg-white hover:bg-yellow-100 text-slate-900 shadow-[0_4px_0_#7DD3FC] active:translate-y-0.5'
                  }`}
                >
                  {opt.illustrationKey && (
                    <TopicIllustration kind={opt.illustrationKey} className="w-12 h-12 shrink-0" />
                  )}
                  <span className="font-extrabold text-sm sm:text-base">{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}

      {/* Listen & Type */}
      {exercise.type === 'listen-type' && (
        <div className="max-w-md space-y-2">
          <input
            type="text"
            disabled={isAnswered}
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canCheck) {
                e.preventDefault();
                handleCheck();
              }
            }}
            placeholder="Type your answer here..."
            className="w-full px-4 py-3.5 rounded-2xl bg-white border-4 border-sky-300 text-base font-bold text-slate-900 focus:outline-none focus:border-yellow-400"
          />
        </div>
      )}

      {/* Arrange Sentence */}
      {exercise.type === 'arrange-sentence' && exercise.wordBank && (
        <div className="space-y-4">
          <div className="min-h-[64px] p-4 rounded-3xl bg-sky-200/80 border-2 border-dashed border-sky-500 flex flex-wrap items-center gap-2">
            {arrangedWords.length === 0 ? (
              <span className="text-sm font-bold text-sky-900">
                Tap the words below in the right order...
              </span>
            ) : (
              arrangedWords.map((wordIndex, pos) => (
                <button
                  key={`${wordIndex}-${pos}`}
                  type="button"
                  disabled={isAnswered}
                  onClick={() =>
                    setArrangedWords((prev) => prev.filter((_, idx) => idx !== pos))
                  }
                  className="px-4 py-2 rounded-2xl bg-sky-500 text-white font-extrabold text-sm shadow-[0_3px_0_#0284C7] hover:bg-sky-600 transition-colors"
                >
                  {exercise.wordBank![wordIndex]}
                </button>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {exercise.wordBank.map((word, idx) => {
              const used = arrangedWords.includes(idx);
              return (
                <button
                  key={`${word}-${idx}`}
                  type="button"
                  disabled={isAnswered || used}
                  onClick={() => setArrangedWords((prev) => [...prev, idx])}
                  className={`px-4 py-2.5 rounded-2xl font-extrabold text-sm transition-all ${
                    used
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-yellow-300 hover:bg-yellow-200 text-slate-900 shadow-[0_3px_0_#D97706] active:translate-y-0.5'
                  }`}
                >
                  {word}
                </button>
              );
            })}
            {!isAnswered && arrangedWords.length > 0 && (
              <button
                type="button"
                onClick={() => setArrangedWords([])}
                className="px-3 py-2 text-xs font-extrabold text-red-700 hover:text-red-800 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Match Picture or Meaning */}
      {(exercise.type === 'match-picture' || exercise.type === 'match-meaning') && exercise.pairs && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-sky-800">
              1. Pick a word
            </div>
            {exercise.pairs.map((pair) => {
              const selected = selectedLeftPair === pair.id;
              const pairedWith = matchedPairs[pair.id];
              const pairedLabel = exercise.pairs?.find((p) => p.id === pairedWith)?.right;
              return (
                <button
                  key={pair.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setSelectedLeftPair(pair.id)}
                  className={`w-full p-3.5 rounded-2xl text-left flex items-center justify-between gap-3 transition-all ${
                    selected
                      ? 'bg-yellow-300 ring-4 ring-sky-500'
                      : pairedWith
                        ? 'bg-emerald-200 ring-2 ring-emerald-500'
                        : 'bg-white hover:bg-sky-50 shadow-[0_3px_0_#7DD3FC]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {pair.illustrationKey && (
                      <TopicIllustration kind={pair.illustrationKey} className="w-10 h-10 shrink-0" />
                    )}
                    <span className="font-extrabold text-sm text-slate-900">{pair.left}</span>
                  </div>
                  {pairedLabel && (
                    <span className="text-xs font-extrabold text-emerald-800 truncate max-w-[140px]">
                      → {pairedLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              2. Tap its match
            </div>
            {rightMatchingOptions.map((option) => {
              const isAssigned = Object.values(matchedPairs).includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={isAnswered || !selectedLeftPair}
                  onClick={() => {
                    if (!selectedLeftPair) return;
                    setMatchedPairs((prev) => ({ ...prev, [selectedLeftPair]: option.id }));
                    setSelectedLeftPair(null);
                  }}
                  className={`w-full p-3.5 rounded-2xl text-left transition-all text-sm font-extrabold ${
                    isAssigned
                      ? 'bg-emerald-500 text-white'
                      : selectedLeftPair
                        ? 'bg-yellow-300 hover:bg-yellow-200 text-slate-900 shadow-[0_3px_0_#D97706]'
                        : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {option.right}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Speak Aloud / Pronunciation Practice */}
      {exercise.type === 'speak-aloud' && (
        <div className="rounded-3xl bg-sky-200/75 p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {!listeningMic ? (
              <button
                type="button"
                disabled={isAnswered}
                onClick={handleStartSpeakPractice}
                className="px-5 py-3.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm shadow-[0_4px_0_#B91C1C] active:translate-y-0.5 transition-all inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Mic className="w-4 h-4" />
                <span>Speak with Microphone</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopMic}
                className="px-5 py-3.5 rounded-2xl bg-slate-900 text-white font-extrabold text-sm transition-colors inline-flex items-center gap-2"
              >
                <MicOff className="w-4 h-4" />
                <span>Listening... Tap to Stop</span>
              </button>
            )}

            {!isAnswered && (
              <button
                type="button"
                onClick={() => onSubmit(true)}
                className="px-4 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm shadow-[0_4px_0_#15803D] active:translate-y-0.5 transition-all"
              >
                I Read It Aloud!
              </button>
            )}
          </div>

          {spokenText && (
            <div className="text-sm text-slate-900 bg-white rounded-2xl p-3.5 shadow-sm">
              <span className="font-bold text-slate-600">Heard: </span>
              <span className="font-extrabold">&ldquo;{spokenText}&rdquo;</span>
            </div>
          )}

          {micError && (
            <p className="text-xs font-extrabold text-red-700 bg-red-100 rounded-xl px-3 py-2">
              {micError}
            </p>
          )}
        </div>
      )}

      {/* Colorful Feedback Pop-Up Banner (Green = Correct, Red = Incorrect) */}
      {isAnswered && (
        <div
          className={`p-4 rounded-2xl flex items-start gap-3 text-white ${
            answeredResult
              ? 'bg-emerald-500 shadow-[0_5px_0_#15803D]'
              : 'bg-red-500 shadow-[0_5px_0_#B91C1C]'
          }`}
        >
          {answeredResult ? (
            <CheckCircle2 className="w-5 h-5 text-yellow-300 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-5 h-5 text-yellow-300 shrink-0 mt-0.5" />
          )}
          <div className="text-sm">
            <div className="font-extrabold">
              {answeredResult ? 'Awesome job!' : 'Good try! Keep learning:'}
            </div>
            <p className="mt-0.5 font-semibold text-white/95">{exercise.explanation}</p>
            {!answeredResult && exercise.correctAnswer && (
              <p className="mt-1 font-extrabold text-yellow-200">
                Correct answer: {exercise.correctAnswer}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-end gap-3 pt-3 border-t border-sky-200">
        {!isAnswered && exercise.type !== 'speak-aloud' && (
          <button
            type="button"
            disabled={!canCheck}
            onClick={handleCheck}
            className="px-6 py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_4px_0_#D97706] active:translate-y-0.5 transition-all disabled:opacity-45"
          >
            Check Answer
          </button>
        )}

        {isAnswered && (
          <button
            type="button"
            onClick={onNext}
            className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm shadow-[0_4px_0_#15803D] active:translate-y-0.5 transition-all inline-flex items-center gap-2"
          >
            <span>{isLast ? 'Finish Part' : 'Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
