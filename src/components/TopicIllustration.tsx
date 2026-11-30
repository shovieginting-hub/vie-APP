import React, { useId } from 'react';

export const CookieIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`cookie-grad-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="19" r="15" fill="#B45309" opacity="0.28" />
      <circle cx="18" cy="18" r="15" fill={`url(#cookie-grad-${uid})`} />
      <ellipse cx="13" cy="11" rx="5.5" ry="2.5" transform="rotate(-24 13 11)" fill="#FEF9C3" opacity="0.6" />
      <circle cx="12" cy="14" r="2.3" fill="#78350F" />
      <circle cx="22.5" cy="12" r="2.1" fill="#78350F" />
      <circle cx="24" cy="21.5" r="2.5" fill="#78350F" />
      <circle cx="13.5" cy="23.5" r="2.1" fill="#78350F" />
      <circle cx="18" cy="17.5" r="1.9" fill="#78350F" />
    </svg>
  );
};

const LETTER_PALETTES = [
  ['#EF4444', '#B91C1C'],
  ['#0EA5E9', '#0369A1'],
  ['#22C55E', '#15803D'],
  ['#FACC15', '#CA8A04'],
  ['#F97316', '#C2410C'],
];

export const TopicIllustration: React.FC<{ kind?: string; className?: string }> = ({
  kind = 'stars',
  className = 'w-16 h-16',
}) => {
  const uid = useId().replace(/:/g, '');

  // Dynamic Alphabet Tile: letter_A .. letter_Z
  if (kind.startsWith('letter_')) {
    const ch = kind.slice(7).toUpperCase();
    const idx = Math.max(0, ch.charCodeAt(0) - 65) % LETTER_PALETTES.length;
    const [top, bottom] = LETTER_PALETTES[idx];
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`let-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={top} />
            <stop offset="100%" stopColor={bottom} />
          </linearGradient>
        </defs>
        <rect x="6" y="8" width="52" height="50" rx="16" fill={bottom} opacity="0.35" />
        <rect x="6" y="5" width="52" height="50" rx="16" fill={`url(#let-${uid})`} />
        <ellipse cx="24" cy="14" rx="12" ry="3.5" fill="#FFFFFF" opacity="0.35" />
        <text
          x="32"
          y="39"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="700"
          fontSize="26"
        >
          {ch}{ch.toLowerCase()}
        </text>
      </svg>
    );
  }

  // Dynamic Number Tile: num_1 .. num_100
  if (kind.startsWith('num_')) {
    const numStr = kind.slice(4);
    const val = Number(numStr) || 1;
    const [top, bottom] = LETTER_PALETTES[val % LETTER_PALETTES.length];
    const fontSize = numStr.length >= 3 ? '20' : numStr.length === 2 ? '24' : '28';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`num-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={top} />
            <stop offset="100%" stopColor={bottom} />
          </linearGradient>
        </defs>
        <circle cx="32" cy="34" r="24" fill={bottom} opacity="0.35" />
        <circle cx="32" cy="31" r="24" fill={`url(#num-${uid})`} />
        <ellipse cx="23" cy="17" rx="9" ry="4" transform="rotate(-25 23 17)" fill="#FFFFFF" opacity="0.38" />
        <text
          x="32"
          y="39"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="700"
          fontSize={fontSize}
        >
          {numStr}
        </text>
      </svg>
    );
  }

  switch (kind) {
    case 'apple':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`apple-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FCA5A5" />
              <stop offset="40%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#B91C1C" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="54" rx="14" ry="4" fill="#0F172A" opacity="0.1" />
          <path d="M32 17 C21 14, 13 24, 15 38 C17 50, 26 54, 32 52 C38 54, 47 50, 49 38 C51 24, 43 14, 32 17 Z" fill={`url(#apple-${uid})`} />
          <path d="M32 17 Q34 8 40 7" fill="none" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="41" cy="12" rx="8" ry="4.5" transform="rotate(-20 41 12)" fill="#22C55E" />
          <ellipse cx="23" cy="28" rx="3.5" ry="7" transform="rotate(-12 23 28)" fill="#FFFFFF" opacity="0.45" />
        </svg>
      );
    case 'ball':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`ball-${uid}`} cx="32%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="15" ry="4" fill="#0F172A" opacity="0.1" />
          <circle cx="32" cy="32" r="22" fill={`url(#ball-${uid})`} />
          <path d="M12 29 Q32 37 52 29" fill="none" stroke="#FACC15" strokeWidth="6" />
          <path d="M27 11 Q35 32 27 53" fill="none" stroke="#FFFFFF" strokeWidth="3.5" opacity="0.85" />
          <ellipse cx="22" cy="20" rx="6" ry="3.5" transform="rotate(-30 22 20)" fill="#FFFFFF" opacity="0.45" />
        </svg>
      );
    case 'cat':
    case 'tiger':
    case 'lion':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="14" ry="4" fill="#0F172A" opacity="0.1" />
          {kind === 'lion' && <circle cx="32" cy="35" r="23" fill="#D97706" />}
          <path d="M15 29 L18 11 Q24 14 31 22 Z" fill={kind === 'tiger' ? '#F97316' : '#F59E0B'} />
          <path d="M49 29 L46 11 Q40 14 33 22 Z" fill={kind === 'tiger' ? '#F97316' : '#F59E0B'} />
          <circle cx="32" cy="36" r="18" fill={kind === 'tiger' ? '#FB923C' : '#FBBF24'} />
          <circle cx="26" cy="34" r="2.8" fill="#1E293B" />
          <circle cx="38" cy="34" r="2.8" fill="#1E293B" />
          <circle cx="27" cy="33" r="1" fill="#FFFFFF" />
          <circle cx="39" cy="33" r="1" fill="#FFFFFF" />
          <polygon points="30,39 34,39 32,42" fill="#FB7185" />
          <path d="M27 45 Q32 49 37 45" fill="none" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="55" rx="14" ry="4" fill="#0F172A" opacity="0.1" />
          <ellipse cx="14" cy="33" rx="6" ry="13" transform="rotate(14 14 33)" fill="#92400E" />
          <ellipse cx="50" cy="33" rx="6" ry="13" transform="rotate(-14 50 33)" fill="#92400E" />
          <circle cx="32" cy="34" r="17" fill="#D97706" />
          <ellipse cx="32" cy="40" rx="10" ry="7" fill="#FEF3C7" />
          <circle cx="26" cy="31" r="2.6" fill="#1E293B" />
          <circle cx="38" cy="31" r="2.6" fill="#1E293B" />
          <ellipse cx="32" cy="38" rx="4" ry="2.8" fill="#1E293B" />
        </svg>
      );
    case 'fish':
    case 'dolphin':
    case 'whale':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`dol-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={kind === 'fish' ? '#FB923C' : '#38BDF8'} />
              <stop offset="100%" stopColor={kind === 'fish' ? '#EA580C' : '#0284C7'} />
            </linearGradient>
          </defs>
          <path d="M11 41 Q22 13 48 25 Q55 30 57 34 Q44 37 38 41 Q26 43 18 51 L11 41 Z" fill={`url(#dol-${uid})`} />
          <path d="M22 36 Q32 28 45 33 Q36 39 24 41 Z" fill="#FFFFFF" opacity="0.55" />
          <circle cx="43" cy="28" r="2.2" fill="#1E293B" />
          <circle cx="43.7" cy="27.3" r="0.8" fill="#FFFFFF" />
          <path d="M8 52 Q24 46 40 52 Q50 56 58 50" fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect key={deg} x="29.5" y="4" width="5" height="10" rx="2.5" fill="#FBBF24" transform={`rotate(${deg} 32 32)`} />
          ))}
          <circle cx="32" cy="32" r="15" fill="#FACC15" />
          <ellipse cx="27" cy="25" rx="5" ry="2.5" transform="rotate(-25 27 25)" fill="#FFFFFF" opacity="0.5" />
        </svg>
      );
    case 'elephant':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="16" cy="30" rx="11" ry="15" fill="#94A3B8" />
          <ellipse cx="48" cy="30" rx="11" ry="15" fill="#94A3B8" />
          <circle cx="32" cy="30" r="16" fill="#CBD5E1" />
          <path d="M32 35 Q32 52 43 50" fill="none" stroke="#CBD5E1" strokeWidth="7.5" strokeLinecap="round" />
          <circle cx="27" cy="28" r="2.5" fill="#1E293B" />
          <circle cx="37" cy="28" r="2.5" fill="#1E293B" />
        </svg>
      );
    case 'rabbit':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="24" cy="18" rx="6" ry="13" fill="#FFFFFF" />
          <ellipse cx="40" cy="18" rx="6" ry="13" fill="#FFFFFF" />
          <ellipse cx="24" cy="18" rx="3" ry="8" fill="#FDA4AF" />
          <ellipse cx="40" cy="18" rx="3" ry="8" fill="#FDA4AF" />
          <circle cx="32" cy="38" r="16" fill="#F8FAFC" />
          <circle cx="27" cy="36" r="2.4" fill="#1E293B" />
          <circle cx="37" cy="36" r="2.4" fill="#1E293B" />
          <ellipse cx="32" cy="40" rx="3.2" ry="2.2" fill="#FB7185" />
        </svg>
      );
    case 'globe':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="20" fill="#0EA5E9" />
          <path d="M19 22 Q28 17 35 26 Q28 35 21 30 Z" fill="#22C55E" />
          <path d="M36 30 Q47 28 47 40 Q38 47 34 38 Z" fill="#4ADE80" />
          <ellipse cx="32" cy="32" rx="20" ry="7" fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.55" />
        </svg>
      );
    case 'orange':
    case 'grape':
    case 'food':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="35" r="18" fill={kind === 'grape' ? '#8B5CF6' : '#F97316'} />
          <ellipse cx="38" cy="14" rx="8" ry="4" transform="rotate(-20 38 14)" fill="#22C55E" />
          <ellipse cx="25" cy="27" rx="5" ry="3" transform="rotate(-25 25 27)" fill="#FFFFFF" opacity="0.4" />
        </svg>
      );
    case 'drink':
    case 'juice':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M20 20 L44 20 L40 54 L24 54 Z" fill="#38BDF8" />
          <rect x="22" y="28" width="20" height="22" rx="3" fill="#FACC15" />
          <path d="M35 24 L42 9 L48 11" fill="none" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'kite':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="32,8 50,26 32,46 14,26" fill="#EF4444" />
          <polygon points="32,8 50,26 32,26" fill="#FACC15" />
          <polygon points="32,26 14,26 32,46" fill="#38BDF8" />
          <path d="M32 46 Q26 53 36 58" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 34 Q32 8 54 34 Z" fill="#EF4444" />
          <path d="M21 34 Q32 14 43 34 Z" fill="#FACC15" />
          <path d="M32 34 L32 50 Q32 55 37 54" fill="none" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="30" width="36" height="22" rx="6" fill="#FBBF24" />
          <path d="M14 34 Q23 40 32 34 Q41 40 50 34 L50 30 L14 30 Z" fill="#FFFFFF" />
          <rect x="30" y="16" width="4" height="14" rx="2" fill="#38BDF8" />
          <ellipse cx="32" cy="13" rx="3" ry="4.5" fill="#EF4444" />
        </svg>
      );
    case 'family':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="22" cy="24" r="8" fill="#0EA5E9" />
          <path d="M11 48 Q22 34 33 48 Z" fill="#38BDF8" />
          <circle cx="42" cy="24" r="8" fill="#EF4444" />
          <path d="M31 48 Q42 34 53 48 Z" fill="#FB7185" />
          <circle cx="32" cy="34" r="6" fill="#FACC15" />
          <path d="M23 52 Q32 42 41 52 Z" fill="#22C55E" />
        </svg>
      );
    case 'job':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="22" width="36" height="28" rx="8" fill="#0284C7" />
          <path d="M24 22 L24 15 Q32 13 40 15 L40 22" fill="none" stroke="#FACC15" strokeWidth="4" />
          <rect x="28" y="30" width="8" height="10" rx="2" fill="#FACC15" />
        </svg>
      );
    case 'sport':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#F97316" />
          <path d="M12 32 H52 M32 11 V53" fill="none" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M18 16 Q30 32 18 48 M46 16 Q34 32 46 48" fill="none" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      );
    case 'smile':
    case 'hello':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#FACC15" />
          <circle cx="24" cy="27" r="3" fill="#1E293B" />
          <circle cx="40" cy="27" r="3" fill="#1E293B" />
          <path d="M21 37 Q32 47 43 37" fill="none" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'zebra':
    case 'panda':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="7" fill="#1E293B" />
          <circle cx="46" cy="18" r="7" fill="#1E293B" />
          <circle cx="32" cy="34" r="18" fill="#FFFFFF" />
          <ellipse cx="25" cy="32" rx="5" ry="6" fill="#1E293B" />
          <ellipse cx="39" cy="32" rx="5" ry="6" fill="#1E293B" />
          <circle cx="25" cy="31" r="1.8" fill="#FFFFFF" />
          <circle cx="39" cy="31" r="1.8" fill="#FFFFFF" />
          <ellipse cx="32" cy="40" rx="4" ry="2.5" fill="#1E293B" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`defbg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="48" height="48" rx="16" fill={`url(#defbg-${uid})`} />
          <polygon
            points="32,17 36.5,26.5 47,28 39.5,35.5 41.2,46 32,41 22.8,46 24.5,35.5 17,28 27.5,26.5"
            fill="#FACC15"
          />
          <ellipse cx="24" cy="18" rx="7" ry="2.5" fill="#FFFFFF" opacity="0.45" />
        </svg>
      );
  }
};
