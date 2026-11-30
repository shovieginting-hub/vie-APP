import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, ShoppingBag } from 'lucide-react';
import { BOUTIQUE_CATEGORIES, BOUTIQUE_ITEMS, getBoutiqueItem, getOutfitSlot } from '../data/boutiqueCatalog';
import { EMPTY_OUTFIT } from '../data/boutiqueCatalog';
import { GUIDE_CHARACTERS } from '../data/characters';
import { updateProfilePreferences } from '../services/vieFirestore';
import type {
  AppSection,
  BoutiqueCategory,
  CharacterAnimationState,
  EquippedOutfit,
  GuideCharacterId,
  PurchaseRecord,
  UserProfile,
} from '../types/vie';
import { BoutiqueItemThumb } from './BoutiqueItemThumb';
import { GuideCharacterAvatar } from './GuideCharacterAvatar';
import { ThreeCharacterStage } from './three/ThreeCharacterStage';

interface MyCharacterViewProps {
  profile: UserProfile;
  purchases: PurchaseRecord[];
  onNavigate: (section: AppSection) => void;
}

export const MyCharacterView: React.FC<MyCharacterViewProps> = ({
  profile,
  purchases,
  onNavigate,
}) => {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [animState, setAnimState] = useState<CharacterAnimationState>('wave');

  const ownedItems = useMemo(() => {
    const ownedSet = new Set<string>(BOUTIQUE_ITEMS.filter((i) => i.isFree).map((i) => i.id));
    purchases.forEach((p) => ownedSet.add(p.itemId));
    return BOUTIQUE_ITEMS.filter((item) => ownedSet.has(item.id));
  }, [purchases]);

  const handleSelectCharacter = async (characterId: GuideCharacterId) => {
    if (characterId === profile.guideCharacterId) return;
    setSaving(true);
    setNotice(null);
    try {
      await updateProfilePreferences(profile.uid, { guideCharacterId: characterId });
      const char = GUIDE_CHARACTERS.find((c) => c.id === characterId);
      setNotice({
        kind: 'success',
        text: `Switched your 3D guide to ${char?.name || characterId}!`,
      });
    } catch {
      setNotice({ kind: 'error', text: 'Could not switch character right now.' });
    } finally {
      setSaving(false);
    }
  };

  const handleEquipItem = async (category: BoutiqueCategory, itemId: string) => {
    setSaving(true);
    setNotice(null);
    try {
      const slot = getOutfitSlot(category);
      const currentlyEquipped = profile.equippedOutfit[slot] === itemId;
      const nextOutfit: EquippedOutfit = {
        ...profile.equippedOutfit,
        [slot]: currentlyEquipped ? '' : itemId,
      };
      await updateProfilePreferences(profile.uid, { equippedOutfit: nextOutfit });
      const item = getBoutiqueItem(itemId);
      setNotice({
        kind: 'success',
        text: currentlyEquipped
          ? `Unequipped ${item?.name || 'item'}.`
          : `Equipped ${item?.name || 'item'}! Looking awesome!`,
      });
    } catch {
      setNotice({ kind: 'error', text: 'Could not update equipped outfit.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="bg-gradient-to-r from-sky-500 via-blue-600 to-emerald-500 rounded-[2rem] p-6 text-white shadow-[0_8px_0_#0369A1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-sm font-extrabold text-slate-900 shadow-[0_3px_0_#D97706] mb-3 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">My 3D Character Studio</h1>
          <p className="text-sm font-semibold text-sky-50">
            V.I.E – ENGLISH LEARNING FOR KIDS · Switch between all 6 guides and fit your 3D outfits!
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('boutique')}
          className="px-5 py-3 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-extrabold text-sm shadow-[0_4px_0_#D97706] active:translate-y-0.5 transition-all inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <ShoppingBag className="w-4 h-4 text-red-600" />
          <span>Get More in VIE Boutique</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-4 rounded-2xl text-sm font-extrabold shadow-sm ${
            notice.kind === 'success'
              ? 'bg-emerald-500 text-white shadow-[0_4px_0_#15803D]'
              : 'bg-red-500 text-white shadow-[0_4px_0_#B91C1C]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live 3D Character Mirror & Currently Equipped */}
        <div className="lg:col-span-5 bg-gradient-to-b from-sky-100 to-emerald-100 rounded-[2rem] border-4 border-yellow-300 shadow-[0_12px_30px_rgba(14,165,233,0.18)] p-5 space-y-4">
          <ThreeCharacterStage
            characterId={profile.guideCharacterId}
            outfit={profile.equippedOutfit}
            animationState={animState}
            interactiveRotate
            showRotateControls
            showAnimationControls
            onAnimationChange={setAnimState}
            heightClassName="h-[320px]"
            backdropVariant="boutique"
          />

          <div className="space-y-3 border-t border-sky-200 pt-4">
            <h2 className="text-sm font-extrabold text-slate-900">Currently Equipped Slots</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {BOUTIQUE_CATEGORIES.map((cat) => {
                const equippedId = profile.equippedOutfit[getOutfitSlot(cat.id)];
                const item = getBoutiqueItem(equippedId);
                return (
                  <div
                    key={cat.id}
                    className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                      item ? 'bg-yellow-200 text-slate-900 shadow-sm' : 'bg-white/75 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-sky-800">{cat.label}</div>
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {item ? item.name : 'None'}
                      </div>
                    </div>
                    {item && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleEquipItem(cat.id, item.id)}
                        className="text-[11px] font-extrabold text-red-600 hover:text-red-700 shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Guide Switcher (All 6) + Owned Wardrobe */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-gradient-to-br from-sky-100 to-blue-100 rounded-[2rem] shadow-[0_8px_0_#38BDF8] p-6 space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">
              Select Your Animal Guide ({GUIDE_CHARACTERS.length} Heroes)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {GUIDE_CHARACTERS.map((char) => {
                const active = char.id === profile.guideCharacterId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    disabled={saving}
                    onClick={() => handleSelectCharacter(char.id)}
                    className={`rounded-3xl p-3 text-left transition-all ${
                      active
                        ? 'bg-yellow-300 ring-4 ring-red-500 shadow-[0_5px_0_#D97706] -translate-y-0.5'
                        : 'bg-white/85 hover:bg-yellow-100 shadow-sm'
                    }`}
                  >
                    <div
                      className="relative aspect-square rounded-2xl overflow-hidden mb-2.5 flex items-center justify-center"
                      style={{ backgroundColor: char.badgeBg }}
                    >
                      {char.portraitUrl ? (
                        <img
                          src={char.portraitUrl}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GuideCharacterAvatar
                          characterId={char.id}
                          outfit={EMPTY_OUTFIT}
                          size={120}
                          showBackdrop={false}
                        />
                      )}
                      {active && (
                        <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="font-display font-bold text-sm text-slate-900">{char.name}</div>
                    <div className="text-xs font-extrabold text-sky-800">{char.species}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-100 to-green-100 rounded-[2rem] shadow-[0_8px_0_#4ADE80] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">
                Your Wardrobe ({ownedItems.length} Items)
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ownedItems.map((item) => {
                const isEquipped = profile.equippedOutfit[getOutfitSlot(item.category)] === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl p-3.5 flex items-center justify-between gap-3 transition-all ${
                      isEquipped
                        ? 'bg-yellow-200 ring-2 ring-emerald-500 shadow-sm'
                        : 'bg-white/85'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BoutiqueItemThumb item={item} className="w-12 h-12 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm text-slate-900 truncate">{item.name}</div>
                        <div className="text-xs font-bold text-sky-800 capitalize">
                          {item.category} {item.isFree ? '· Starter' : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleEquipItem(item.category, item.id)}
                      className={`px-3.5 py-2 rounded-2xl font-extrabold text-xs transition-all shrink-0 ${
                        isEquipped
                          ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_3px_0_#B91C1C]'
                          : 'bg-sky-500 hover:bg-sky-600 text-white shadow-[0_3px_0_#0284C7]'
                      }`}
                    >
                      {isEquipped ? 'Unequip' : 'Equip'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
