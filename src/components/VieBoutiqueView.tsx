import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Eye, RotateCcw, ShoppingBag, Sparkles } from 'lucide-react';
import { BOUTIQUE_CATEGORIES, BOUTIQUE_ITEMS, getOutfitSlot } from '../data/boutiqueCatalog';
import { auth } from '../lib/firebase';
import { purchaseBoutiqueItemTx, updateProfilePreferences } from '../services/vieFirestore';
import type {
  BoutiqueCategory,
  BoutiqueItem,
  CharacterAnimationState,
  EquippedOutfit,
  PurchaseRecord,
  UserProfile,
} from '../types/vie';
import { BoutiqueItemThumb } from './BoutiqueItemThumb';
import { ThreeCharacterStage } from './three/ThreeCharacterStage';
import { CookieIcon } from './TopicIllustration';

interface VieBoutiqueViewProps {
  profile: UserProfile;
  purchases: PurchaseRecord[];
  onBackHome: () => void;
}

export const VieBoutiqueView: React.FC<VieBoutiqueViewProps> = ({
  profile,
  purchases,
  onBackHome,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | BoutiqueCategory>('all');
  const [previewOutfit, setPreviewOutfit] = useState<EquippedOutfit>({ ...profile.equippedOutfit });
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [animState, setAnimState] = useState<CharacterAnimationState>('wave');

  const ownedIds = useMemo(() => {
    const set = new Set<string>(
      BOUTIQUE_ITEMS.filter((i) => i.isFree).map((i) => i.id)
    );
    purchases.forEach((p) => set.add(p.itemId));
    return set;
  }, [purchases]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return BOUTIQUE_ITEMS;
    return BOUTIQUE_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const activeOutfitForDisplay: EquippedOutfit = useMemo(() => {
    if (!previewItemId) return profile.equippedOutfit;
    return previewOutfit;
  }, [previewItemId, previewOutfit, profile.equippedOutfit]);

  const handlePreview = (item: BoutiqueItem) => {
    const slot = getOutfitSlot(item.category);
    setPreviewItemId(item.id);
    setPreviewOutfit({
      ...profile.equippedOutfit,
      [slot]: item.id,
    });
    setAnimState('happy');
    setFeedback(null);
  };

  const handleResetPreview = () => {
    setPreviewItemId(null);
    setPreviewOutfit({ ...profile.equippedOutfit });
    setAnimState('wave');
  };

  const handleBuy = async (item: BoutiqueItem) => {
    setFeedback(null);
    if (ownedIds.has(item.id)) return;

    if (profile.cookieBalance < item.price) {
      const missing = item.price - profile.cookieBalance;
      setFeedback({
        type: 'error',
        text: `You need ${missing} more cookie${missing === 1 ? '' : 's'} for ${item.name}. Complete a learning part or daily streak to earn more!`,
      });
      return;
    }

    setBusyItemId(item.id);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (idToken) {
        const valRes = await fetch('/api/boutique/validate-purchase', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ itemId: item.id }),
        });
        if (!valRes.ok) {
          throw new Error('Could not validate boutique item.');
        }
      }

      const result = await purchaseBoutiqueItemTx(profile.uid, item, true);
      setFeedback({
        type: result.success ? 'success' : 'error',
        text: result.message,
      });
      if (result.success) {
        setPreviewItemId(null);
        setAnimState('celebrate_part');
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Purchase failed. Please try again.',
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleEquipToggle = async (item: BoutiqueItem) => {
    setFeedback(null);
    setBusyItemId(item.id);
    try {
      const slot = getOutfitSlot(item.category);
      const currentlyEquipped = profile.equippedOutfit[slot] === item.id;
      const nextOutfit: EquippedOutfit = {
        ...profile.equippedOutfit,
        [slot]: currentlyEquipped ? '' : item.id,
      };
      await updateProfilePreferences(profile.uid, { equippedOutfit: nextOutfit });
      setPreviewItemId(null);
      setAnimState(currentlyEquipped ? 'idle' : 'happy');
      setFeedback({
        type: 'success',
        text: currentlyEquipped
          ? `Removed ${item.name} from your guide.`
          : `Equipped ${item.name}! Looking awesome!`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Could not update outfit.' });
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Colorful Cartoon Boutique Banner */}
      <section className="relative rounded-[2.25rem] overflow-hidden bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 border-4 border-yellow-300 shadow-[0_20px_50px_rgba(245,158,11,0.22)]">
        <img
          src="/src/assets/images/vie_kids_boutique_shop_1796047605713.jpg"
          alt="VIE Boutique colorful cartoon shop with outfits, hats, and cookie jar"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-red-900/75 via-sky-900/55 to-amber-900/35" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-xs font-extrabold text-slate-900 shadow-[0_3px_0_#D97706] mb-3 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-300" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-yellow-300">
                V.I.E – ENGLISH LEARNING FOR KIDS
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">VIE Boutique</h1>
            <p className="text-sm font-semibold text-sky-50 mt-1 max-w-xl">
              Try on body-fitted 3D shirts, skirts, shorts, jackets, hats, visors, glasses, and bags in our 360° Fitting Room!
            </p>
          </div>

          <div className="bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-900 rounded-3xl px-5 py-3.5 flex items-center gap-3 self-start sm:self-center shadow-[0_6px_0_#D97706] shrink-0">
            <CookieIcon className="w-8 h-8" />
            <div>
              <div className="text-xs font-extrabold text-amber-950">Your Cookies</div>
              <div className="font-display text-2xl font-extrabold tabular-nums">
                {profile.cookieBalance}
              </div>
            </div>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`p-4 rounded-2xl text-sm font-extrabold shadow-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-500 text-white shadow-[0_4px_0_#15803D]'
              : 'bg-red-500 text-white shadow-[0_4px_0_#B91C1C]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Main Split: 3D Fitting Room + Catalog */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3D Interactive Fitting Room */}
        <aside className="lg:col-span-4 bg-gradient-to-b from-sky-100 to-emerald-100 rounded-[2rem] border-4 border-yellow-300 shadow-[0_14px_38px_rgba(14,165,233,0.18)] p-5 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">3D Fitting Room</h2>
            {previewItemId && (
              <button
                type="button"
                onClick={handleResetPreview}
                className="text-xs font-extrabold text-white bg-red-500 hover:bg-red-600 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl shadow-[0_2px_0_#B91C1C]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <ThreeCharacterStage
            characterId={profile.guideCharacterId}
            outfit={activeOutfitForDisplay}
            animationState={animState}
            interactiveRotate
            showRotateControls
            showAnimationControls
            onAnimationChange={setAnimState}
            heightClassName="h-[310px]"
            backdropVariant="boutique"
          />

          <div className="text-center text-xs font-extrabold text-slate-900 bg-yellow-300 rounded-2xl p-3 shadow-[0_3px_0_#D97706]">
            {previewItemId
              ? 'Previewing 3D fit! Drag to rotate 360°, then tap Buy or Reset.'
              : 'Tap "Try On" on any item to preview its 3D fit on your guide!'}
          </div>
        </aside>

        {/* Catalog & Category Tabs */}
        <div className="lg:col-span-8 space-y-5">
          {/* Category Filter Bar */}
          <div className="flex flex-wrap gap-2 bg-sky-500 p-2.5 rounded-3xl shadow-[0_6px_0_#0369A1]">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-yellow-400 text-slate-900 shadow-[0_3px_0_#D97706]'
                  : 'text-white hover:bg-sky-400'
              }`}
            >
              All Items ({BOUTIQUE_ITEMS.length})
            </button>
            {BOUTIQUE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-yellow-400 text-slate-900 shadow-[0_3px_0_#D97706]'
                    : 'text-white hover:bg-sky-400'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isOwned = ownedIds.has(item.id);
              const isEquipped = profile.equippedOutfit[getOutfitSlot(item.category)] === item.id;
              const isPreviewing = previewItemId === item.id;
              const canAfford = profile.cookieBalance >= item.price;

              return (
                <div
                  key={item.id}
                  className={`rounded-3xl p-4 flex flex-col justify-between gap-4 transition-all ${
                    isPreviewing
                      ? 'bg-yellow-200 ring-4 ring-red-500 shadow-[0_12px_28px_rgba(239,68,68,0.2)]'
                      : isEquipped
                        ? 'bg-emerald-100 ring-4 ring-emerald-500 shadow-[0_10px_24px_rgba(34,197,94,0.18)]'
                        : 'bg-sky-100/95 shadow-[0_6px_0_#7DD3FC] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <BoutiqueItemThumb item={item} className="w-16 h-16 shrink-0" />
                      <div className="text-right">
                        {isOwned ? (
                          <span className="text-xs font-extrabold text-white bg-emerald-500 px-2.5 py-1 rounded-xl inline-flex items-center gap-1 shadow-sm">
                            <Check className="w-3.5 h-3.5" />
                            <span>{isEquipped ? 'Equipped' : 'Owned'}</span>
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-sm font-extrabold text-slate-900 bg-yellow-300 px-2.5 py-1 rounded-xl tabular-nums shadow-sm">
                            <CookieIcon className="w-4 h-4" />
                            <span>{item.price}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900">{item.name}</h3>
                      <p className="text-xs font-extrabold text-sky-800 capitalize mt-0.5">{item.category}</p>
                      <p className="text-xs font-semibold text-slate-700 mt-1.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreview(item)}
                      className="px-3 py-2.5 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs shadow-[0_3px_0_#0284C7] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Try On</span>
                    </button>

                    {isOwned ? (
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleEquipToggle(item)}
                        className={`flex-1 py-2.5 px-3 rounded-2xl font-extrabold text-xs transition-all whitespace-nowrap ${
                          isEquipped
                            ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_3px_0_#B91C1C]'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_3px_0_#15803D]'
                        }`}
                      >
                        {isEquipped ? 'Unequip' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleBuy(item)}
                        className={`flex-1 py-2.5 px-3 rounded-2xl font-extrabold text-xs transition-all inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                          canAfford
                            ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-900 shadow-[0_3px_0_#D97706]'
                            : 'bg-orange-200 hover:bg-orange-300 text-slate-800'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{busyItemId === item.id ? 'Buying...' : `Buy (${item.price})`}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
