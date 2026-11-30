import type { Exercise, MatchPair } from '../types/vie';

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface RandomizedExercise extends Exercise {
  shuffledRightPairs?: MatchPair[];
}

export function prepareRandomizedExercises(exercises: Exercise[]): RandomizedExercise[] {
  // Randomize exercise order within a part while keeping the final quiz/challenge or intro gently varied,
  // or shuffle all non-paired exercises and always shuffle options, matching columns, and word banks.
  const randomized = exercises.map((ex): RandomizedExercise => {
    const clone: RandomizedExercise = { ...ex };

    if (ex.options && ex.options.length > 1) {
      clone.options = shuffleArray(ex.options);
    }

    if (ex.pairs && ex.pairs.length > 1) {
      const shuffledLeft = shuffleArray(ex.pairs);
      let shuffledRight = shuffleArray(ex.pairs);
      // Avoid 1-to-1 same order when possible
      if (shuffledRight.every((p, idx) => p.id === shuffledLeft[idx].id)) {
        shuffledRight = [...shuffledRight.slice(1), shuffledRight[0]];
      }
      clone.pairs = shuffledLeft;
      clone.shuffledRightPairs = shuffledRight;
    }

    if (ex.wordBank && ex.wordBank.length > 1) {
      let bank = shuffleArray(ex.wordBank);
      const targetSentence = (ex.correctAnswer || '').trim().toLowerCase();
      if (bank.join(' ').trim().toLowerCase() === targetSentence) {
        bank = [...bank.slice(1), bank[0]];
      }
      clone.wordBank = bank;
    }

    return clone;
  });

  // Shuffle exercise order so replays feel fresh too
  return shuffleArray(randomized);
}
