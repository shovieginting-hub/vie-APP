import React, { useId } from 'react';
import type { BoutiqueItem } from '../types/vie';

export const BoutiqueItemThumb: React.FC<{ item: BoutiqueItem; className?: string }> = ({
  item,
  className = 'w-16 h-16',
}) => {
  const uid = useId().replace(/:/g, '');
  const p = item.primaryColor;
  const s = item.secondaryColor;

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`stage-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#FEF9C3" />
        </linearGradient>
        <linearGradient id={`item-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p} />
          <stop offset="100%" stopColor={p} stopOpacity="0.82" />
        </linearGradient>
      </defs>

      <rect x="3" y="3" width="74" height="74" rx="22" fill={`url(#stage-${uid})`} />
      <ellipse cx="40" cy="66" rx="20" ry="4" fill="#0F172A" opacity="0.09" />

      {item.category === 'shirts' && (
        <g>
          <path
            d="M21 24 L32 19 Q40 25 48 19 L59 24 L65 37 L55 41 L53 33 L53 61 L27 61 L27 33 L25 41 L15 37 Z"
            fill={`url(#item-${uid})`}
          />
          <circle cx="40" cy="43" r="6.5" fill={s} />
          <ellipse cx="34" cy="29" rx="6" ry="2.5" fill="#FFFFFF" opacity="0.28" />
        </g>
      )}
      {item.category === 'jackets' && (
        <g>
          <path
            d="M19 22 L32 18 L40 24 L48 18 L61 22 L66 44 L55 47 L53 34 L53 62 L27 62 L27 34 L25 47 L14 44 Z"
            fill={`url(#item-${uid})`}
          />
          <rect x="38.5" y="24" width="3" height="38" rx="1.5" fill={s} />
          <ellipse cx="33" cy="28" rx="5" ry="2" fill="#FFFFFF" opacity="0.28" />
        </g>
      )}
      {item.category === 'dresses' && (
        item.garmentShape === 'skirt' ? (
          <g>
            <path d="M26 28 H54 L65 60 H15 Z" fill={`url(#item-${uid})`} />
            <rect x="25" y="25" width="30" height="7" rx="3.5" fill={s} />
            <line x1="34" y1="33" x2="31" y2="59" stroke="#FFFFFF" strokeWidth="2" opacity="0.3" />
            <line x1="46" y1="33" x2="49" y2="59" stroke="#FFFFFF" strokeWidth="2" opacity="0.3" />
          </g>
        ) : (
          <g>
            <path d="M28 18 L52 18 L50 34 L63 62 L17 62 L30 34 Z" fill={`url(#item-${uid})`} />
            <rect x="27" y="35" width="26" height="4.5" rx="2.2" fill={s} />
            <ellipse cx="35" cy="26" rx="5" ry="2" fill="#FFFFFF" opacity="0.28" />
          </g>
        )
      )}
      {item.category === 'pants' && (
        item.garmentShape === 'shorts' ? (
          <g>
            <path d="M23 22 H57 L60 48 H44 L40 37 L36 48 H20 Z" fill={`url(#item-${uid})`} />
            <rect x="23" y="24" width="34" height="5" rx="2" fill={s} />
          </g>
        ) : (
          <g>
            <path d="M24 18 H56 L58 62 H43 L40 38 L37 62 H22 Z" fill={`url(#item-${uid})`} />
            <rect x="24" y="21" width="32" height="4.5" rx="2" fill={s} />
            <ellipse cx="31" cy="34" rx="2.5" ry="8" fill="#FFFFFF" opacity="0.2" />
          </g>
        )
      )}
      {item.category === 'shoes' && (
        <g>
          <path d="M17 46 L26 27 L38 29 L43 42 L63 46 Q65 57 56 57 H17 Z" fill={`url(#item-${uid})`} />
          <rect x="19" y="51" width="41" height="4.5" rx="2.2" fill={s} />
          <ellipse cx="31" cy="37" rx="5" ry="2" fill="#FFFFFF" opacity="0.3" />
        </g>
      )}
      {item.category === 'hats' && (
        item.garmentShape === 'visor' ? (
          <g>
            <rect x="18" y="33" width="44" height="11" rx="5.5" fill={`url(#item-${uid})`} />
            <ellipse cx="40" cy="46" rx="27" ry="6.5" fill={s} />
          </g>
        ) : (
          <g>
            <path d="M17 48 Q40 15 63 48 Z" fill={`url(#item-${uid})`} />
            <ellipse cx="40" cy="49" rx="27" ry="6.5" fill={s} />
            <ellipse cx="34" cy="33" rx="8" ry="3" transform="rotate(-18 34 33)" fill="#FFFFFF" opacity="0.3" />
          </g>
        )
      )}
      {item.category === 'glasses' && (
        <g>
          <circle cx="27" cy="40" r="11.5" fill={s} fillOpacity="0.65" stroke={p} strokeWidth="4.5" />
          <circle cx="53" cy="40" r="11.5" fill={s} fillOpacity="0.65" stroke={p} strokeWidth="4.5" />
          <line x1="38.5" y1="40" x2="41.5" y2="40" stroke={p} strokeWidth="4.5" />
          <ellipse cx="23" cy="36" rx="3" ry="1.5" transform="rotate(-25 23 36)" fill="#FFFFFF" opacity="0.65" />
          <ellipse cx="49" cy="36" rx="3" ry="1.5" transform="rotate(-25 49 36)" fill="#FFFFFF" opacity="0.65" />
        </g>
      )}
      {item.category === 'bags' && (
        <g>
          <path d="M28 25 Q40 11 52 25" fill="none" stroke={s} strokeWidth="4.5" strokeLinecap="round" />
          <rect x="21" y="24" width="38" height="39" rx="12" fill={`url(#item-${uid})`} />
          <rect x="28" y="34" width="24" height="16" rx="6" fill={s} />
          <ellipse cx="34" cy="29" rx="7" ry="2" fill="#FFFFFF" opacity="0.3" />
        </g>
      )}
      {item.category === 'accessories' && (
        <g>
          <path d="M40 40 L19 27 Q16 40 19 53 Z" fill={`url(#item-${uid})`} />
          <path d="M40 40 L61 27 Q64 40 61 53 Z" fill={`url(#item-${uid})`} />
          <circle cx="40" cy="40" r="6.5" fill={s} />
          <ellipse cx="38" cy="38" rx="2.5" ry="1.2" fill="#FFFFFF" opacity="0.45" />
        </g>
      )}
      {item.category === 'special' && (
        <g>
          <path d="M24 20 L56 20 L65 60 L15 60 Z" fill={`url(#item-${uid})`} />
          <polygon
            points="40,26 43.2,34.2 52,34.5 45,39.8 47.4,48 40,43.2 32.6,48 35,39.8 28,34.5 36.8,34.2"
            fill={s}
          />
          <ellipse cx="34" cy="25" rx="7" ry="2" fill="#FFFFFF" opacity="0.3" />
        </g>
      )}
    </svg>
  );
};
