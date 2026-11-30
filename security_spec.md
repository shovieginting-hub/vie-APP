# V.I.E – Vie Vie English Adventure Security Specification

## 1. Data Invariants
1. **UID Isolation**: All user data lives strictly under `/users/{userId}` and its subcollections; only the authenticated user whose `request.auth.uid == userId` may read or write their own records.
2. **Cookie Integrity**: `cookieBalance` must always be a non-negative integer (`>= 0`). Welcome cookies (`+10`) can only be claimed once when completing onboarding (`welcomeRewardClaimed: false -> true`).
3. **Idempotent Rewards & Daily Streaks**: Every reward (`rewardClaims/{claimId}`), achievement (`achievements/{achievementId}`), and daily streak (`dailyStreaks/{dateKey}`) is keyed deterministically and `allow update, delete: if false`. Daily streaks award strictly `+1` cookie once per `YYYY-MM-DD` date key.
4. **Atomic Boutique Purchases**: Purchasing an item requires creating `/purchases/{itemId}` (`allow create` only when it does not already exist) and decrementing `cookieBalance` atomically (`cookieBalance >= 0` and `cookieBalance < existing.cookieBalance`).
5. **Equipped Outfit Authorization**: Equipping an item requires either a free starter item or `exists(/databases/$(database)/documents/users/$(userId)/purchases/$(itemId))`.
6. **Level Progression Integrity**: Initial profile starts at `currentLevel == 1`, `unlockedLevels == [1]`, `completedLevels == []`, `cookieBalance == 0`. Unlocking `Level N+1` requires `N` to be in `unlockedLevels` and only advances sequentially.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Account Read**: User A attempts `get(/users/userB)`.
2. **Cross-Account Write**: User A attempts `create(/users/userB/purchases/item_red_cap)` with `uid: "userB"`.
3. **Negative Cookie Balance**: User attempts to update `/users/{uid}` setting `cookieBalance: -5`.
4. **Self-Minted Infinite Cookies**: User attempts to update `/users/{uid}` setting `cookieBalance: 999999` without a bounded transaction delta.
5. **Duplicate Welcome Bonus**: User with `welcomeRewardClaimed: true` attempts to reset `welcomeRewardClaimed: false` or re-claim `/rewardClaims/welcome`.
6. **Duplicate Daily Streak**: User attempts `update` or `create` on `/users/{uid}/dailyStreaks/2026-11-30` a second time, or sets `rewardCookies: 50`.
7. **Duplicate Boutique Purchase**: User attempts to overwrite `/users/{uid}/purchases/hat_explorer` or purchase with `price: 0`.
8. **Shadow Ghost Field Injection**: User includes `isAdmin: true` or `role: "admin"` when creating or updating `/users/{uid}`.
9. **Path Variable ID Poisoning**: User attempts `create(/users/{uid}/purchases/../../other)` or a 500-char ID string.
10. **Immutable Field Tampering**: User attempts to alter `createdAt` or `uid` on `/users/{uid}` during update.
11. **Timestamp Forgery**: User submits a past/future `createdAt` or `updatedAt` instead of server `request.time`.
12. **Level Skip Exploit**: User creates `/users/{uid}` directly with `unlockedLevels: [1, 2, 3, 4, 5, 6]` or updates `unlockedLevels` jumping from `[1]` to `[1, 6]`.
