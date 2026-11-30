import type { AchievementDef } from '../types/vie';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_lesson',
    title: 'First Lesson Completed',
    description: 'Complete your very first learning part on V.I.E Island.',
    rewardCookies: 3,
    iconKey: 'lesson',
  },
  {
    id: 'vocab_explorer',
    title: 'Vocabulary Explorer',
    description: 'Complete 3 different learning parts across your English journey.',
    rewardCookies: 3,
    iconKey: 'vocab',
  },
  {
    id: 'listening_champion',
    title: 'Listening Champion',
    description: 'Complete a part with listening exercises at 80% accuracy or higher.',
    rewardCookies: 3,
    iconKey: 'listen',
  },
  {
    id: 'speaking_practice',
    title: 'Speaking Practice',
    description: 'Complete a part featuring speaking or pronunciation exercises.',
    rewardCookies: 3,
    iconKey: 'speak',
  },
  {
    id: 'level_completed',
    title: 'Level Completed',
    description: 'Finish all parts of any Learning Level to unlock the next island.',
    rewardCookies: 5,
    iconKey: 'level',
  },
  {
    id: 'daily_learner',
    title: 'Daily Learner',
    description: 'Complete your first daily learning streak check-in.',
    rewardCookies: 2,
    iconKey: 'daily',
  },
  {
    id: 'learning_streak',
    title: 'Learning Streak',
    description: 'Reach a 3-day consecutive learning streak.',
    rewardCookies: 4,
    iconKey: 'streak',
  },
];
