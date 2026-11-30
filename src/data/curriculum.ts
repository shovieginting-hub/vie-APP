import type { LearningLevel, LearningPart } from '../types/vie';
import { LEVEL_1 } from './levels/level1';
import { LEVEL_2 } from './levels/level2';
import { LEVEL_3 } from './levels/level3';
import { LEVEL_4 } from './levels/level4';
import { LEVEL_5 } from './levels/level5';
import { LEVEL_6 } from './levels/level6';

export const LEARNING_LEVELS: LearningLevel[] = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
  LEVEL_5,
  LEVEL_6,
];

export function getLevelById(levelId: number): LearningLevel | undefined {
  return LEARNING_LEVELS.find((l) => l.id === levelId);
}

export function getPartById(partId: string): LearningPart | undefined {
  for (const level of LEARNING_LEVELS) {
    const found = level.parts.find((p) => p.id === partId);
    if (found) return found;
  }
  return undefined;
}

/**
 * Sequential unlock logic per level (8 parts per level):
 * - Level itself must be unlocked.
 * - Part 1 is always unlocked once the level is unlocked.
 * - Part N (N > 1) is unlocked if Part N-1 is completed OR Part N itself was already completed
 *   (preserving backwards compatibility for returning students).
 */
export function isPartUnlockedInLevel(
  level: LearningLevel,
  partOrder: number,
  isLevelUnlocked: boolean,
  completedPartIds: Set<string>
): boolean {
  if (!isLevelUnlocked) return false;
  if (partOrder <= 1) return true;
  const currentPart = level.parts.find((p) => p.partOrder === partOrder);
  if (currentPart && completedPartIds.has(currentPart.id)) {
    return true;
  }
  const previousPart = level.parts.find((p) => p.partOrder === partOrder - 1);
  if (!previousPart) return false;
  return completedPartIds.has(previousPart.id);
}

export function getNextPart(
  currentPartId: string
): { levelId: number; partId: string } | undefined {
  for (let i = 0; i < LEARNING_LEVELS.length; i++) {
    const level = LEARNING_LEVELS[i];
    const partIdx = level.parts.findIndex((p) => p.id === currentPartId);
    if (partIdx === -1) continue;
    if (partIdx + 1 < level.parts.length) {
      return { levelId: level.id, partId: level.parts[partIdx + 1].id };
    }
    const nextLevel = LEARNING_LEVELS[i + 1];
    if (nextLevel && nextLevel.parts.length > 0) {
      return { levelId: nextLevel.id, partId: nextLevel.parts[0].id };
    }
    return undefined;
  }
  return undefined;
}

