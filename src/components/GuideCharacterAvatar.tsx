import React, { useId } from 'react';
import { getBoutiqueItem } from '../data/boutiqueCatalog';
import type { EquippedOutfit, GuideCharacterId } from '../types/vie';

interface GuideCharacterAvatarProps {
  characterId: GuideCharacterId;
  outfit?: Partial<EquippedOutfit>;
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  showBackdrop?: boolean;
  animate?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-14 h-14',
  md: 'w-24 h-24',
  lg: 'w-44 h-44',
  xl: 'w-60 h-60',
};

export const GuideCharacterAvatar: React.FC<GuideCharacterAvatarProps> = ({
  characterId,
  outfit = {},
  size = 'lg',
  showBackdrop = true,
  animate = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  const shirt = getBoutiqueItem(outfit.shirt);
  const jacket = getBoutiqueItem(outfit.jacket);
  const dress = getBoutiqueItem(outfit.dress);
  const pants = getBoutiqueItem(outfit.pants);
  const shoes = getBoutiqueItem(outfit.shoes);
  const hat = getBoutiqueItem(outfit.hat);
  const glasses = getBoutiqueItem(outfit.glasses);
  const bag = getBoutiqueItem(outfit.bag);
  const accessory = getBoutiqueItem(outfit.accessory);
  const special = getBoutiqueItem(outfit.special);

  const isLeo = characterId === 'leo';
  const isPip = characterId === 'pip';
  const isMilo = characterId === 'milo';
  const isBella = characterId === 'bella';
  const isKoko = characterId === 'koko';
  const isRuby = characterId === 'ruby';

  const skinTop = isLeo
    ? '#FDE047'
    : isPip
      ? '#334155'
      : isMilo
        ? '#FB923C'
        : isKoko
          ? '#93C5FD'
          : isRuby
            ? '#EF4444'
            : '#FFFFFF';

  const skinBottom = isLeo
    ? '#F59E0B'
    : isPip
      ? '#1E293B'
      : isMilo
        ? '#EA580C'
        : isKoko
          ? '#3B82F6'
          : isRuby
            ? '#DC2626'
            : '#E2E8F0';

  const armColor = jacket
    ? jacket.secondaryColor
    : isLeo
      ? '#FBBF24'
      : isPip
        ? '#1E293B'
        : isMilo
          ? '#F97316'
          : isKoko
            ? '#60A5FA'
            : isRuby
              ? '#EF4444'
              : '#F8FAFC';

  const handColor = isLeo
    ? '#FBBF24'
    : isPip
      ? '#334155'
      : isMilo
        ? '#F97316'
        : isKoko
          ? '#93C5FD'
          : isRuby
            ? '#7C2D12'
            : '#FFFFFF';

  const isSkirt = dress?.garmentShape === 'skirt';
  const isFullDress = Boolean(dress && !isSkirt);

  const torsoColor = special
    ? special.primaryColor
    : isFullDress && dress
      ? dress.primaryColor
      : shirt
        ? shirt.primaryColor
        : '#38BDF8';

  const torsoAccent = special
    ? special.secondaryColor
    : isFullDress && dress
      ? dress.secondaryColor
      : shirt
        ? shirt.secondaryColor
        : '#FFFFFF';

  const pantsColor = pants?.primaryColor || '#2563EB';
  const pantsTrim = pants?.secondaryColor || '#60A5FA';
  const isShorts = pants?.garmentShape === 'shorts';
  const shoesColor = shoes?.primaryColor || '#FFFFFF';
  const shoesTrim = shoes?.secondaryColor || '#0EA5E9';

  const sizeClass = typeof size === 'number' ? '' : SIZE_MAP[size];
  const inlineDims = typeof size === 'number' ? { width: size, height: size } : undefined;

  return (
    <div
      style={inlineDims}
      className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${
        animate ? 'animate-vie-float' : ''
      } ${className}`}
      aria-label={`Guide character ${characterId}`}
    >
      <svg
        viewBox="0 0 220 240"
        className="w-full h-full drop-shadow-[0_10px_16px_rgba(14,116,144,0.18)]"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="68%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#86EFAC" />
          </linearGradient>
          <radialGradient id={`sun-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`head-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skinTop} />
            <stop offset="100%" stopColor={skinBottom} />
          </linearGradient>
          <radialGradient id={`mane-${uid}`} cx="45%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
          <linearGradient id={`torso-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={torsoColor} />
            <stop offset="100%" stopColor={torsoColor} stopOpacity="0.88" />
          </linearGradient>
        </defs>

        {showBackdrop && (
          <g>
            <rect x="6" y="6" width="208" height="228" rx="44" fill={`url(#bg-${uid})`} />
            <circle cx="172" cy="44" r="34" fill={`url(#sun-${uid})`} />
            <circle cx="172" cy="44" r="14" fill="#FACC15" />
            <g opacity="0.86" fill="#FFFFFF">
              <circle cx="44" cy="46" r="12" />
              <circle cx="58" cy="42" r="15" />
              <circle cx="72" cy="47" r="11" />
              <rect x="42" y="46" width="32" height="12" rx="6" />
            </g>
            <path d="M6 196 Q110 172 214 196 L214 220 Q214 234 190 234 L30 234 Q6 234 6 220 Z" fill="#4ADE80" />
            <path d="M6 206 Q110 186 214 206 L214 220 Q214 234 190 234 L30 234 Q6 234 6 220 Z" fill="#22C55E" opacity="0.7" />
          </g>
        )}

        <ellipse cx="110" cy="212" rx="52" ry="10" fill="#0F172A" opacity="0.14" />

        {special?.garmentShape === 'cape' && (
          <g>
            <path d="M66 122 L38 202 Q110 218 182 202 L154 122 Z" fill={special.primaryColor} />
            <path d="M72 126 L54 196 Q110 208 166 196 L148 126 Z" fill={special.secondaryColor} opacity="0.25" />
          </g>
        )}

        {bag && (
          <g>
            <rect x="139" y="128" width="36" height="44" rx="12" fill={bag.primaryColor} />
            <rect x="144" y="134" width="26" height="15" rx="6" fill={bag.secondaryColor} />
            <circle cx="157" cy="159" r="4.5" fill={bag.secondaryColor} />
          </g>
        )}

        {isLeo && (
          <g>
            <path d="M72 174 Q38 164 43 136" fill="none" stroke="#D97706" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="43" cy="133" rx="10" ry="8" fill="#92400E" />
          </g>
        )}
        {isMilo && (
          <g>
            <path d="M68 176 Q28 164 34 126 Q54 120 70 156 Z" fill="#EA580C" />
            <path d="M35 127 Q45 123 52 136 Q41 144 34 137 Z" fill="#FFFFFF" />
          </g>
        )}
        {isRuby && (
          <g>
            <path d="M68 176 Q26 164 34 124 Q52 118 68 156 Z" fill="#DC2626" />
            <circle cx="44" cy="144" r="8" fill="#7C2D12" />
            <circle cx="54" cy="156" r="7" fill="#7C2D12" />
          </g>
        )}

        {/* Legs / Shorts / Trousers */}
        {!isFullDress && !isSkirt && (
          <g>
            <rect x="81" y="164" width="23" height={isShorts ? 22 : 35} rx="10" fill={pantsColor} />
            <rect x="116" y="164" width="23" height={isShorts ? 22 : 35} rx="10" fill={pantsColor} />
            {isShorts && (
              <>
                <rect x="83" y="182" width="19" height="17" rx="8" fill={skinBottom} />
                <rect x="118" y="182" width="19" height="17" rx="8" fill={skinBottom} />
              </>
            )}
            <rect x="83" y={isShorts ? 181 : 191} width="19" height="5" rx="2.5" fill={pantsTrim} opacity="0.65" />
            <rect x="118" y={isShorts ? 181 : 191} width="19" height="5" rx="2.5" fill={pantsTrim} opacity="0.65" />
          </g>
        )}

        {/* Shoes */}
        <g>
          <ellipse cx="91" cy="202" rx="17" ry="9.5" fill={shoesColor} />
          <path d="M78 205 Q91 210 104 205" fill="none" stroke={shoesTrim} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="129" cy="202" rx="17" ry="9.5" fill={shoesColor} />
          <path d="M116 205 Q129 210 142 205" fill="none" stroke={shoesTrim} strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* Torso / Dress / Shirt / Skirt */}
        {isFullDress && dress ? (
          <g>
            <path d="M79 119 L141 119 L158 184 Q110 196 62 184 Z" fill={dress.primaryColor} />
            <path d="M74 152 Q110 161 146 152" fill="none" stroke={dress.secondaryColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="110" cy="140" r="8" fill={dress.secondaryColor} />
          </g>
        ) : (
          <g>
            <rect x="75" y="117" width="70" height="56" rx="22" fill={`url(#torso-${uid})`} />
            <circle cx="110" cy="144" r="11" fill={torsoAccent} opacity="0.92" />
            <ellipse cx="93" cy="129" rx="10" ry="4" fill="#FFFFFF" opacity="0.24" />
            {isSkirt && dress && (
              <g>
                <path d="M75 154 L145 154 L162 188 Q110 198 58 188 Z" fill={dress.primaryColor} />
                <rect x="75" y="152" width="70" height="7" rx="3.5" fill={dress.secondaryColor} />
              </g>
            )}
          </g>
        )}

        {jacket && !special && (
          <g>
            <path d="M72 118 L99 118 L99 174 L75 174 Q69 145 72 118 Z" fill={jacket.primaryColor} />
            <path d="M148 118 L121 118 L121 174 L145 174 Q151 145 148 118 Z" fill={jacket.primaryColor} />
            <rect x="96" y="122" width="4" height="48" rx="2" fill={jacket.secondaryColor} />
            <rect x="120" y="122" width="4" height="48" rx="2" fill={jacket.secondaryColor} />
          </g>
        )}

        {/* Arms */}
        <path d="M76 128 Q55 140 59 157" fill="none" stroke={armColor} strokeWidth="16" strokeLinecap="round" />
        <circle cx="59" cy="158" r="8.5" fill={handColor} />
        <path d="M144 128 Q166 112 169 96" fill="none" stroke={armColor} strokeWidth="16" strokeLinecap="round" />
        <circle cx="169" cy="95" r="9" fill={handColor} />

        {/* Neck Accessory */}
        {accessory?.garmentShape === 'bowtie' && (
          <g>
            <path d="M110 124 L92 115 Q90 124 92 133 Z" fill={accessory.primaryColor} />
            <path d="M110 124 L128 115 Q130 124 128 133 Z" fill={accessory.primaryColor} />
            <circle cx="110" cy="124" r="5.5" fill={accessory.secondaryColor} />
          </g>
        )}
        {accessory?.garmentShape === 'scarf' && (
          <g>
            <path d="M81 117 Q110 132 139 117 L133 133 Q110 144 87 133 Z" fill={accessory.primaryColor} />
            <path d="M105 130 L94 152 L111 147 Z" fill={accessory.secondaryColor} opacity="0.9" />
          </g>
        )}

        {/* Ears / Mane */}
        {isLeo && (
          <g>
            <circle cx="110" cy="78" r="47" fill={`url(#mane-${uid})`} />
            <circle cx="74" cy="46" r="12.5" fill="#FBBF24" />
            <circle cx="146" cy="46" r="12.5" fill="#FBBF24" />
            <circle cx="74" cy="46" r="6.5" fill="#FDE68A" />
            <circle cx="146" cy="46" r="6.5" fill="#FDE68A" />
          </g>
        )}
        {isMilo && (
          <g>
            <path d="M67 60 L72 20 Q85 32 97 46 Z" fill="#EA580C" />
            <path d="M153 60 L148 20 Q135 32 123 46 Z" fill="#EA580C" />
            <path d="M73 54 L76 28 Q84 36 91 46 Z" fill="#FEF3C7" />
            <path d="M147 54 L144 28 Q136 36 129 46 Z" fill="#FEF3C7" />
          </g>
        )}
        {isBella && (
          <g>
            <ellipse cx="86" cy="30" rx="12" ry="27" transform="rotate(-12 86 30)" fill="#FFFFFF" />
            <ellipse cx="134" cy="30" rx="12" ry="27" transform="rotate(12 134 30)" fill="#FFFFFF" />
            <ellipse cx="86" cy="31" rx="6" ry="18" transform="rotate(-12 86 31)" fill="#FDA4AF" />
            <ellipse cx="134" cy="31" rx="6" ry="18" transform="rotate(12 134 31)" fill="#FDA4AF" />
          </g>
        )}
        {isKoko && (
          <g>
            <circle cx="66" cy="68" r="20" fill="#60A5FA" />
            <circle cx="154" cy="68" r="20" fill="#60A5FA" />
            <circle cx="67" cy="69" r="12" fill="#F8FAFC" />
            <circle cx="153" cy="69" r="12" fill="#F8FAFC" />
          </g>
        )}
        {isRuby && (
          <g>
            <path d="M68 62 L73 24 Q88 33 98 48 Z" fill="#7C2D12" />
            <path d="M152 62 L147 24 Q132 33 122 48 Z" fill="#7C2D12" />
            <path d="M75 54 L78 32 Q86 38 92 47 Z" fill="#FEF3C7" />
            <path d="M145 54 L142 32 Q134 38 128 47 Z" fill="#FEF3C7" />
          </g>
        )}

        <ellipse cx="110" cy="117" rx="24" ry="6" fill="#0F172A" opacity="0.1" />
        <circle cx="110" cy="78" r="38" fill={`url(#head-${uid})`} />
        <ellipse cx="97" cy="52" rx="14" ry="6" transform="rotate(-16 97 52)" fill="#FFFFFF" opacity="0.28" />

        {isPip && (
          <path d="M79 76 Q83 54 102 64 Q110 68 118 64 Q137 54 141 76 Q141 110 110 114 Q79 110 79 76 Z" fill="#FFFFFF" />
        )}
        {isMilo && (
          <path d="M73 82 Q92 86 110 109 Q128 86 147 82 Q143 115 110 116 Q77 115 73 82 Z" fill="#FFF7ED" />
        )}
        {isRuby && (
          <g>
            <ellipse cx="90" cy="86" rx="11" ry="8" fill="#FEF3C7" />
            <ellipse cx="130" cy="86" rx="11" ry="8" fill="#FEF3C7" />
            <ellipse cx="110" cy="92" rx="14" ry="12" fill="#FEF3C7" />
          </g>
        )}
        {(isLeo || isKoko) && (
          <ellipse cx="110" cy="91" rx="18" ry="14" fill="#FEF3C7" opacity={isKoko ? 0.92 : 0.85} />
        )}

        {/* Eyes */}
        <circle cx="95" cy="74" r="6" fill="#1E293B" />
        <circle cx="125" cy="74" r="6" fill="#1E293B" />
        <circle cx="97" cy="71.5" r="2.3" fill="#FFFFFF" />
        <circle cx="127" cy="71.5" r="2.3" fill="#FFFFFF" />

        {/* Rosy cheeks */}
        <ellipse cx="83" cy="86" rx="7" ry="4" fill="#FB7185" opacity="0.45" />
        <ellipse cx="137" cy="86" rx="7" ry="4" fill="#FB7185" opacity="0.45" />

        {/* Nose & Smile */}
        {isPip ? (
          <path d="M102 82 Q110 79 118 82 L110 93 Z" fill="#FB923C" />
        ) : isKoko ? (
          <g>
            <ellipse cx="110" cy="83" rx="8" ry="11" fill="#1E293B" />
            <ellipse cx="108" cy="78" rx="3" ry="2" fill="#FFFFFF" opacity="0.35" />
            <path d="M102 97 Q110 103 118 97" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <ellipse cx="110" cy="84" rx="6.5" ry="4.5" fill={isBella ? '#FB7185' : '#78350F'} />
            <path d="M101 94 Q110 102 119 94" fill="none" stroke={isBella ? '#E11D48' : '#78350F'} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        )}

        {glasses && (
          <g>
            <circle
              cx="95"
              cy="74"
              r="12.5"
              fill={glasses.garmentShape === 'shades' ? '#1E293B' : '#BAE6FD'}
              fillOpacity={glasses.garmentShape === 'shades' ? 0.85 : 0.35}
              stroke={glasses.primaryColor}
              strokeWidth="4"
            />
            <circle
              cx="125"
              cy="74"
              r="12.5"
              fill={glasses.garmentShape === 'shades' ? '#1E293B' : '#BAE6FD'}
              fillOpacity={glasses.garmentShape === 'shades' ? 0.85 : 0.35}
              stroke={glasses.primaryColor}
              strokeWidth="4"
            />
            <line x1="107.5" y1="74" x2="112.5" y2="74" stroke={glasses.primaryColor} strokeWidth="4" />
          </g>
        )}

        {hat?.garmentShape === 'cap' && (
          <g>
            <path d="M72 52 Q110 21 148 52 Z" fill={hat.primaryColor} />
            <path d="M72 52 Q118 45 162 56 Q142 63 72 52 Z" fill={hat.secondaryColor} />
          </g>
        )}
        {hat?.garmentShape === 'visor' && (
          <g>
            <rect x="73" y="45" width="74" height="11" rx="5.5" fill={hat.primaryColor} />
            <path d="M74 52 Q118 44 160 55 Q138 62 74 52 Z" fill={hat.secondaryColor} />
          </g>
        )}
        {hat?.garmentShape === 'beret' && (
          <g>
            <ellipse cx="106" cy="41" rx="35" ry="14" transform="rotate(-10 106 41)" fill={hat.primaryColor} />
            <line x1="104" y1="27" x2="106" y2="19" stroke={hat.secondaryColor} strokeWidth="4.5" strokeLinecap="round" />
          </g>
        )}
        {hat?.garmentShape === 'safari' && (
          <g>
            <path d="M83 48 L92 26 Q110 23 128 26 L137 48 Z" fill={hat.primaryColor} />
            <ellipse cx="110" cy="49" rx="47" ry="8.5" fill={hat.primaryColor} />
            <rect x="85" y="40" width="50" height="6.5" rx="3" fill={hat.secondaryColor} />
          </g>
        )}
      </svg>
    </div>
  );
};
