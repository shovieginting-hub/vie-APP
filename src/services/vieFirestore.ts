import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { ACHIEVEMENTS } from '../data/achievements';
import { EMPTY_OUTFIT, getOutfitSlot } from '../data/boutiqueCatalog';
import { getLevelById } from '../data/curriculum';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AchievementRecord,
  BoutiqueItem,
  CompletedPartRecord,
  CookieTransactionRecord,
  EquippedOutfit,
  GuideCharacterId,
  LanguageSkill,
  LearningHistoryRecord,
  PurchaseRecord,
  UserProfile,
} from '../types/vie';

export function getCalendarDateKey(timezone: string, offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(target);
  } catch {
    return target.toISOString().slice(0, 10);
  }
}

export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export async function ensureUserProfile(
  user: User,
  options?: { emailOtpVerified?: boolean }
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      if (options?.emailOtpVerified && !existing.emailOtpVerified) {
        await updateDoc(userRef, {
          emailOtpVerified: true,
          updatedAt: serverTimestamp(),
        });
        return { ...existing, emailOtpVerified: true };
      }
      return existing;
    }

    const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
    const initialName = (
      user.displayName?.trim() ||
      user.email?.split('@')[0]?.trim() ||
      'Explorer'
    ).slice(0, 40);
    const timezone = getBrowserTimezone();

    const newProfile: UserProfile = {
      uid: user.uid,
      email: (user.email || `${user.uid}@vie.student`).slice(0, 120),
      displayName: initialName,
      guideCharacterId: 'leo',
      onboardingCompleted: false,
      emailOtpVerified: Boolean(isGoogle || user.emailVerified || options?.emailOtpVerified),
      cookieBalance: 0,
      welcomeRewardClaimed: false,
      currentLevel: 1,
      unlockedLevels: [1],
      completedLevels: [],
      streakCount: 0,
      lastStreakDate: '',
      equippedOutfit: { ...EMPTY_OUTFIT },
      audioSpeed: 'normal',
      soundEffectsEnabled: true,
      timezone,
      lastRewardClaimId: '',
      lastPurchaseItemId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserCollections(
  uid: string,
  callbacks: {
    onProfile: (profile: UserProfile | null) => void;
    onCompletedParts: (parts: CompletedPartRecord[]) => void;
    onPurchases: (purchases: PurchaseRecord[]) => void;
    onAchievements: (achievements: AchievementRecord[]) => void;
    onTransactions: (transactions: CookieTransactionRecord[]) => void;
    onHistory: (history: LearningHistoryRecord[]) => void;
  }
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        callbacks.onProfile(snap.exists() ? (snap.data() as UserProfile) : null);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    )
  );

  const toMillis = (ts: unknown): number => {
    if (!ts || typeof ts !== 'object') return 0;
    const maybe = ts as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
    return 0;
  };

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'completedParts'), where('uid', '==', uid)),
      (snap) => {
        callbacks.onCompletedParts(snap.docs.map((d) => d.data() as CompletedPartRecord));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/completedParts`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'purchases'), where('uid', '==', uid)),
      (snap) => {
        callbacks.onPurchases(snap.docs.map((d) => d.data() as PurchaseRecord));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/purchases`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'achievements'), where('uid', '==', uid)),
      (snap) => {
        callbacks.onAchievements(snap.docs.map((d) => d.data() as AchievementRecord));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/achievements`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'cookieTransactions'), where('uid', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as CookieTransactionRecord);
        rows.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        callbacks.onTransactions(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/cookieTransactions`)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'learningHistory'), where('uid', '==', uid)),
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as LearningHistoryRecord);
        rows.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        callbacks.onHistory(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/learningHistory`)
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function completeOnboardingTx(
  uid: string,
  displayName: string,
  guideCharacterId: GuideCharacterId
): Promise<void> {
  const cleanName = displayName.trim().slice(0, 40);
  if (!cleanName) throw new Error('Please enter your name.');

  const userRef = doc(db, 'users', uid);
  const claimRef = doc(db, 'users', uid, 'rewardClaims', 'welcome');
  const txRef = doc(db, 'users', uid, 'cookieTransactions', 'welcome');

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Student profile not found.');
      const data = userSnap.data() as UserProfile;

      if (data.onboardingCompleted && data.welcomeRewardClaimed) {
        return;
      }

      const nextBalance = data.cookieBalance + 10;
      tx.set(claimRef, {
        uid,
        claimId: 'welcome',
        rewardType: 'welcome',
        cookies: 10,
        claimedAt: serverTimestamp(),
      });
      tx.set(txRef, {
        uid,
        txId: 'welcome',
        type: 'welcome',
        amount: 10,
        balanceAfter: nextBalance,
        description: 'Welcome bonus for starting your V.I.E English Adventure!',
        referenceId: 'welcome',
        createdAt: serverTimestamp(),
      });
      tx.update(userRef, {
        displayName: cleanName,
        guideCharacterId,
        onboardingCompleted: true,
        welcomeRewardClaimed: true,
        cookieBalance: nextBalance,
        lastRewardClaimId: 'welcome',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

async function awardAchievementIfEligible(
  uid: string,
  achievementId: string
): Promise<boolean> {
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return false;

  const userRef = doc(db, 'users', uid);
  const achRef = doc(db, 'users', uid, 'achievements', achievementId);
  const claimId = `ach_${achievementId}`;
  const claimRef = doc(db, 'users', uid, 'rewardClaims', claimId);
  const txRef = doc(db, 'users', uid, 'cookieTransactions', claimId);

  try {
    let unlockedNow = false;
    await runTransaction(db, async (tx) => {
      const [userSnap, achSnap, claimSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(achRef),
        tx.get(claimRef),
      ]);
      if (!userSnap.exists() || achSnap.exists() || claimSnap.exists()) {
        return;
      }
      const userData = userSnap.data() as UserProfile;
      const nextBalance = userData.cookieBalance + def.rewardCookies;

      tx.set(achRef, {
        uid,
        achievementId: def.id,
        title: def.title,
        rewardCookies: def.rewardCookies,
        unlockedAt: serverTimestamp(),
      });
      tx.set(claimRef, {
        uid,
        claimId,
        rewardType: 'achievement',
        cookies: def.rewardCookies,
        claimedAt: serverTimestamp(),
      });
      tx.set(txRef, {
        uid,
        txId: claimId,
        type: 'achievement',
        amount: def.rewardCookies,
        balanceAfter: nextBalance,
        description: `Achievement unlocked: ${def.title}`,
        referenceId: def.id,
        createdAt: serverTimestamp(),
      });
      tx.update(userRef, {
        cookieBalance: nextBalance,
        lastRewardClaimId: claimId,
        updatedAt: serverTimestamp(),
      });
      unlockedNow = true;
    });
    return unlockedNow;
  } catch {
    return false;
  }
}

export async function claimDailyStreakTx(
  uid: string,
  timezone: string
): Promise<{ alreadyCompleted: boolean; streakCount: number; cookiesEarned: number }> {
  const todayKey = getCalendarDateKey(timezone, 0);
  const yesterdayKey = getCalendarDateKey(timezone, -1);

  const userRef = doc(db, 'users', uid);
  const streakRef = doc(db, 'users', uid, 'dailyStreaks', todayKey);
  const txId = `streak_${todayKey}`;
  const txRef = doc(db, 'users', uid, 'cookieTransactions', txId);

  try {
    let result = { alreadyCompleted: false, streakCount: 0, cookiesEarned: 0 };

    await runTransaction(db, async (tx) => {
      const [userSnap, streakSnap] = await Promise.all([tx.get(userRef), tx.get(streakRef)]);
      if (!userSnap.exists()) throw new Error('Student profile not found.');

      const data = userSnap.data() as UserProfile;
      if (streakSnap.exists() || data.lastStreakDate === todayKey) {
        result = { alreadyCompleted: true, streakCount: data.streakCount, cookiesEarned: 0 };
        return;
      }

      const nextStreak = data.lastStreakDate === yesterdayKey ? data.streakCount + 1 : 1;
      const nextBalance = data.cookieBalance + 1;

      tx.set(streakRef, {
        uid,
        dateKey: todayKey,
        rewardCookies: 1,
        streakCountAfter: nextStreak,
        claimedAt: serverTimestamp(),
      });
      tx.set(txRef, {
        uid,
        txId,
        type: 'streak',
        amount: 1,
        balanceAfter: nextBalance,
        description: `Daily learning streak (${todayKey})`,
        referenceId: todayKey,
        createdAt: serverTimestamp(),
      });
      tx.update(userRef, {
        streakCount: nextStreak,
        lastStreakDate: todayKey,
        cookieBalance: nextBalance,
        updatedAt: serverTimestamp(),
      });

      result = { alreadyCompleted: false, streakCount: nextStreak, cookiesEarned: 1 };
    });

    if (!result.alreadyCompleted) {
      await awardAchievementIfEligible(uid, 'daily_learner');
      if (result.streakCount >= 3) {
        await awardAchievementIfEligible(uid, 'learning_streak');
      }
    }

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/dailyStreaks/${todayKey}`);
  }
}

export async function completeLearningPartTx(
  uid: string,
  params: {
    partId: string;
    levelId: number;
    partOrder: number;
    topicTitle: string;
    skills: LanguageSkill[];
    correctCount: number;
    totalCount: number;
    rewardCookies: number;
    existingCompletedPartsCount: number;
    completedPartIdsInLevel: string[];
  }
): Promise<{
  score: number;
  partCookiesEarned: number;
  levelCookiesEarned: number;
  unlockedNextLevel: number | null;
  newAchievements: string[];
}> {
  const { partId, levelId, partOrder, topicTitle, skills, correctCount, totalCount, rewardCookies } = params;
  const score = Math.round((correctCount / totalCount) * 100);

  const userRef = doc(db, 'users', uid);
  const partRef = doc(db, 'users', uid, 'completedParts', partId);
  const partClaimId = `part_${partId}`;
  const partClaimRef = doc(db, 'users', uid, 'rewardClaims', partClaimId);
  const partTxRef = doc(db, 'users', uid, 'cookieTransactions', partClaimId);

  const historyEntryId = `hist_${partId}_${Date.now()}`;
  const historyRef = doc(db, 'users', uid, 'learningHistory', historyEntryId);

  let partCookiesEarned = 0;
  let levelCookiesEarned = 0;
  let unlockedNextLevel: number | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const [userSnap, partSnap, partClaimSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(partRef),
        tx.get(partClaimRef),
      ]);
      if (!userSnap.exists()) throw new Error('Student profile not found.');

      const userData = userSnap.data() as UserProfile;

      if (partSnap.exists()) {
        const prev = partSnap.data() as CompletedPartRecord;
        tx.update(partRef, {
          score: Math.max(prev.score, score),
          correctCount: Math.max(prev.correctCount, correctCount),
          totalCount,
          skillsPracticed: skills,
          completedAt: serverTimestamp(),
        });
      } else {
        tx.set(partRef, {
          uid,
          partId,
          levelId,
          partOrder,
          score,
          correctCount,
          totalCount,
          skillsPracticed: skills,
          completedAt: serverTimestamp(),
        });
      }

      tx.set(historyRef, {
        uid,
        entryId: historyEntryId,
        levelId,
        partId,
        topicTitle: topicTitle.slice(0, 80),
        skill: skills.length === 1 ? skills[0] : 'mixed',
        score,
        summary: `Completed ${topicTitle} (${correctCount}/${totalCount} correct, ${score}%)`.slice(0, 200),
        createdAt: serverTimestamp(),
      });

      if (!partClaimSnap.exists() && rewardCookies > 0) {
        const nextBalance = userData.cookieBalance + rewardCookies;
        tx.set(partClaimRef, {
          uid,
          claimId: partClaimId,
          rewardType: 'part',
          cookies: rewardCookies,
          claimedAt: serverTimestamp(),
        });
        tx.set(partTxRef, {
          uid,
          txId: partClaimId,
          type: 'part',
          amount: rewardCookies,
          balanceAfter: nextBalance,
          description: `Completed ${topicTitle} (Level ${levelId})`.slice(0, 160),
          referenceId: partId,
          createdAt: serverTimestamp(),
        });
        tx.update(userRef, {
          cookieBalance: nextBalance,
          lastRewardClaimId: partClaimId,
          updatedAt: serverTimestamp(),
        });
        partCookiesEarned = rewardCookies;
      }
    });

    // Check if the entire level is now completed
    const levelDef = getLevelById(levelId);
    const completedIdsSet = new Set([...params.completedPartIdsInLevel, partId]);
    const allPartsInLevelDone = levelDef
      ? levelDef.parts.every((p) => completedIdsSet.has(p.id))
      : false;

    if (allPartsInLevelDone && levelDef) {
      const levelClaimId = `level_${levelId}`;
      const levelClaimRef = doc(db, 'users', uid, 'rewardClaims', levelClaimId);
      const levelTxRef = doc(db, 'users', uid, 'cookieTransactions', levelClaimId);

      await runTransaction(db, async (tx) => {
        const [userSnap, levelClaimSnap] = await Promise.all([
          tx.get(userRef),
          tx.get(levelClaimRef),
        ]);
        if (!userSnap.exists() || levelClaimSnap.exists()) return;
        const userData = userSnap.data() as UserProfile;

        const nextCompleted = userData.completedLevels.includes(levelId)
          ? userData.completedLevels
          : [...userData.completedLevels, levelId].sort((a, b) => a - b);

        const nextLevel = levelId < 6 ? levelId + 1 : 6;
        const nextUnlocked =
          levelId < 6 && !userData.unlockedLevels.includes(nextLevel)
            ? [...userData.unlockedLevels, nextLevel].sort((a, b) => a - b)
            : userData.unlockedLevels;

        const bonus = levelDef.completionBonusCookies;
        const nextBalance = userData.cookieBalance + bonus;

        tx.set(levelClaimRef, {
          uid,
          claimId: levelClaimId,
          rewardType: 'level',
          cookies: bonus,
          claimedAt: serverTimestamp(),
        });
        tx.set(levelTxRef, {
          uid,
          txId: levelClaimId,
          type: 'level',
          amount: bonus,
          balanceAfter: nextBalance,
          description: `Level ${levelId} completed!`,
          referenceId: levelClaimId,
          createdAt: serverTimestamp(),
        });
        tx.update(userRef, {
          cookieBalance: nextBalance,
          completedLevels: nextCompleted,
          unlockedLevels: nextUnlocked,
          currentLevel: Math.max(userData.currentLevel, nextLevel),
          lastRewardClaimId: levelClaimId,
          updatedAt: serverTimestamp(),
        });

        levelCookiesEarned = bonus;
        if (levelId < 6 && !userData.unlockedLevels.includes(nextLevel)) {
          unlockedNextLevel = nextLevel;
        }
      });
    }

    // Evaluate achievements
    const newAchievements: string[] = [];
    if (await awardAchievementIfEligible(uid, 'first_lesson')) {
      newAchievements.push('First Lesson Completed');
    }
    const totalCompletedCount = new Set([...params.completedPartIdsInLevel, partId]).size + params.existingCompletedPartsCount;
    if (totalCompletedCount >= 3) {
      if (await awardAchievementIfEligible(uid, 'vocab_explorer')) {
        newAchievements.push('Vocabulary Explorer');
      }
    }
    if (skills.includes('listening') && score >= 80) {
      if (await awardAchievementIfEligible(uid, 'listening_champion')) {
        newAchievements.push('Listening Champion');
      }
    }
    if (skills.includes('speaking') || skills.includes('pronunciation')) {
      if (await awardAchievementIfEligible(uid, 'speaking_practice')) {
        newAchievements.push('Speaking Practice');
      }
    }
    if (allPartsInLevelDone) {
      if (await awardAchievementIfEligible(uid, 'level_completed')) {
        newAchievements.push('Level Completed');
      }
    }

    return {
      score,
      partCookiesEarned,
      levelCookiesEarned,
      unlockedNextLevel,
      newAchievements,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/completedParts/${partId}`);
  }
}

export async function purchaseBoutiqueItemTx(
  uid: string,
  item: BoutiqueItem,
  autoEquip: boolean
): Promise<{ success: boolean; message: string; newBalance?: number }> {
  if (item.isFree || item.price <= 0) {
    return { success: false, message: 'Starter items are already free in your wardrobe!' };
  }

  const userRef = doc(db, 'users', uid);
  const purchaseRef = doc(db, 'users', uid, 'purchases', item.id);
  const txId = `purchase_${item.id}`;
  const txRef = doc(db, 'users', uid, 'cookieTransactions', txId);

  try {
    let outcome: { success: boolean; message: string; newBalance?: number } = {
      success: false,
      message: 'Could not complete purchase.',
    };

    await runTransaction(db, async (tx) => {
      const [userSnap, purchaseSnap] = await Promise.all([tx.get(userRef), tx.get(purchaseRef)]);
      if (!userSnap.exists()) throw new Error('Student profile not found.');

      const userData = userSnap.data() as UserProfile;
      if (purchaseSnap.exists()) {
        outcome = { success: false, message: `You already own ${item.name}!` };
        return;
      }

      if (userData.cookieBalance < item.price) {
        outcome = {
          success: false,
          message: `You need ${item.price - userData.cookieBalance} more cookie${
            item.price - userData.cookieBalance === 1 ? '' : 's'
          } to unlock ${item.name}. Complete a lesson or daily streak!`,
        };
        return;
      }

      const nextBalance = userData.cookieBalance - item.price;
      const slot = getOutfitSlot(item.category);
      const nextOutfit: EquippedOutfit = autoEquip
        ? { ...userData.equippedOutfit, [slot]: item.id }
        : userData.equippedOutfit;

      tx.set(purchaseRef, {
        uid,
        itemId: item.id,
        itemName: item.name,
        category: item.category,
        price: item.price,
        purchasedAt: serverTimestamp(),
      });
      tx.set(txRef, {
        uid,
        txId,
        type: 'purchase',
        amount: -item.price,
        balanceAfter: nextBalance,
        description: `Purchased ${item.name} at VIE Boutique`,
        referenceId: item.id,
        createdAt: serverTimestamp(),
      });
      tx.update(userRef, {
        cookieBalance: nextBalance,
        equippedOutfit: nextOutfit,
        lastPurchaseItemId: item.id,
        updatedAt: serverTimestamp(),
      });

      outcome = {
        success: true,
        message: `Hooray! ${item.name} is now in your wardrobe!`,
        newBalance: nextBalance,
      };
    });

    return outcome;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/purchases/${item.id}`);
  }
}

export async function updateProfilePreferences(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'guideCharacterId' | 'equippedOutfit' | 'audioSpeed' | 'soundEffectsEnabled' | 'timezone'
    >
  >
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}
