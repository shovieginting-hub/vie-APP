export type GuideCharacterId = 'leo' | 'pip' | 'milo' | 'bella' | 'koko' | 'ruby';

export type CharacterAnimationState =
  | 'idle'
  | 'wave'
  | 'walk'
  | 'happy'
  | 'encourage'
  | 'celebrate_part'
  | 'celebrate_level';

export type BoutiqueCategory =
  | 'shirts'
  | 'jackets'
  | 'dresses'
  | 'pants'
  | 'shoes'
  | 'hats'
  | 'glasses'
  | 'bags'
  | 'accessories'
  | 'special';

export type OutfitSlot =
  | 'shirt'
  | 'jacket'
  | 'dress'
  | 'pants'
  | 'shoes'
  | 'hat'
  | 'glasses'
  | 'bag'
  | 'accessory'
  | 'special';

export type GarmentShape =
  | 'tee'
  | 'polo'
  | 'jacket'
  | 'varsity'
  | 'dress'
  | 'skirt'
  | 'trousers'
  | 'shorts'
  | 'overalls'
  | 'sneakers'
  | 'boots'
  | 'cap'
  | 'beret'
  | 'safari'
  | 'visor'
  | 'round_glasses'
  | 'shades'
  | 'backpack'
  | 'satchel'
  | 'bowtie'
  | 'scarf'
  | 'captain'
  | 'cape';

export type EquippedOutfit = Record<OutfitSlot, string>;

export type LanguageSkill = 'listening' | 'writing' | 'speaking' | 'pronunciation';

export type ExerciseType =
  | 'listen-choose'
  | 'listen-type'
  | 'match-picture'
  | 'match-meaning'
  | 'fill-blank'
  | 'arrange-sentence'
  | 'complete-dialogue'
  | 'speak-aloud'
  | 'quiz';

export type AppSection =
  | 'home'
  | 'adventure'
  | 'progress'
  | 'boutique'
  | 'character'
  | 'profile'
  | 'settings';

export type MapBiome = 'hills' | 'forest' | 'ocean' | 'mountain' | 'island' | 'castle';

export interface CharacterBodyProfile {
  torsoTopRadius: number;
  torsoBottomRadius: number;
  torsoHeight: number;
  torsoDepthScale: number;
  shoulderWidth: number;
  armLength: number;
  armRadius: number;
  hipSpread: number;
  legLength: number;
  legRadius: number;
  footLength: number;
  headRadius: number;
  headDepthScale: number;
  muzzleScale: number;
  eyeSpread: number;
  earStyle:
    | 'round_lion'
    | 'penguin_tuft'
    | 'fox_pointed'
    | 'bunny_tall'
    | 'koala_fluffy'
    | 'red_panda_pointed';
  tailStyle:
    | 'lion_tuft'
    | 'penguin_stub'
    | 'fox_bushy'
    | 'bunny_puff'
    | 'koala_none'
    | 'panda_ringed';
  hasMane?: boolean;
  hasBeak?: boolean;
  wingArms?: boolean;
}

export interface GuideCharacter {
  id: GuideCharacterId;
  name: string;
  title: string;
  species: string;
  description: string;
  greeting: string;
  portraitUrl: string;
  accentColor: string;
  badgeBg: string;
  furPrimary: string;
  furSecondary: string;
  detailColor: string;
  bodyProfile: CharacterBodyProfile;
}

export interface BoutiqueItem {
  id: string;
  name: string;
  category: BoutiqueCategory;
  garmentShape?: GarmentShape;
  price: number;
  isFree?: boolean;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  motif: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCookies: number;
  iconKey: 'lesson' | 'vocab' | 'listen' | 'speak' | 'level' | 'streak' | 'daily';
}

export interface ExerciseOption {
  id: string;
  label: string;
  illustrationKey?: string;
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
  illustrationKey?: string;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  skill: LanguageSkill;
  instruction: string;
  prompt: string;
  audioText?: string;
  hint?: string;
  illustrationKey?: string;
  options?: ExerciseOption[];
  correctAnswer?: string;
  acceptableAnswers?: string[];
  pairs?: MatchPair[];
  wordBank?: string[];
  dialogueSpeakerA?: string;
  dialogueLineA?: string;
  dialogueSpeakerB?: string;
  dialoguePrefixB?: string;
  explanation: string;
}

export interface LearningPart {
  id: string;
  levelId: number;
  partOrder: number;
  topicName: string;
  title: string;
  summary: string;
  skills: LanguageSkill[];
  rewardCookies: number;
  vocabularyHighlights: Array<{
    word: string;
    meaning: string;
    example: string;
    illustrationKey: string;
  }>;
  exercises: Exercise[];
}

export interface LearningLevel {
  id: number;
  label: string;
  title: string;
  description: string;
  topics: string[];
  accentColor: 'blue' | 'green' | 'yellow' | 'red';
  mapBiome: MapBiome;
  mapName: string;
  mapSubtitle: string;
  completionBonusCookies: number;
  parts: LearningPart[];
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  guideCharacterId: GuideCharacterId;
  onboardingCompleted: boolean;
  emailOtpVerified: boolean;
  cookieBalance: number;
  welcomeRewardClaimed: boolean;
  currentLevel: number;
  unlockedLevels: number[];
  completedLevels: number[];
  streakCount: number;
  lastStreakDate: string;
  equippedOutfit: EquippedOutfit;
  audioSpeed: 'normal' | 'slow';
  soundEffectsEnabled: boolean;
  timezone: string;
  lastRewardClaimId: string;
  lastPurchaseItemId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompletedPartRecord {
  uid: string;
  partId: string;
  levelId: number;
  partOrder: number;
  score: number;
  correctCount: number;
  totalCount: number;
  skillsPracticed: LanguageSkill[];
  completedAt?: unknown;
}

export interface PurchaseRecord {
  uid: string;
  itemId: string;
  itemName: string;
  category: BoutiqueCategory;
  price: number;
  purchasedAt?: unknown;
}

export interface AchievementRecord {
  uid: string;
  achievementId: string;
  title: string;
  rewardCookies: number;
  unlockedAt?: unknown;
}

export interface CookieTransactionRecord {
  uid: string;
  txId: string;
  type: 'welcome' | 'exercise' | 'part' | 'level' | 'streak' | 'achievement' | 'purchase';
  amount: number;
  balanceAfter: number;
  description: string;
  referenceId: string;
  createdAt?: unknown;
}

export interface LearningHistoryRecord {
  uid: string;
  entryId: string;
  levelId: number;
  partId: string;
  topicTitle: string;
  skill: LanguageSkill | 'mixed';
  score: number;
  summary: string;
  createdAt?: unknown;
}
