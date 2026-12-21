import React from 'react';

interface IllustrationProps {
  className?: string;
}

/**
 * Living animated SVG illustration for empty POS cart.
 * Uses pure GPU-friendly CSS transforms & opacity (auto-paused on reduced motion).
 */
export const EmptyCartIllustration: React.FC<IllustrationProps> = ({ className = 'h-24 w-24' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="ec_bag" x1="28" y1="40" x2="92" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00A2FF" />
        <stop offset="55%" stopColor="#0066FF" />
        <stop offset="100%" stopColor="#3730A3" />
      </linearGradient>
      <linearGradient id="ec_tag" x1="62" y1="18" x2="96" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
    </defs>

    {/* Breathing Ground Shadow */}
    <ellipse cx="60" cy="103" rx="30" ry="6" fill="currentColor" className="text-slate-900/10 dark:text-black/45 illus-shadow" />

    {/* Floating Accent Dots */}
    <circle cx="24" cy="36" r="3" fill="#00A2FF" className="illus-dot-a" />
    <circle cx="98" cy="64" r="2.5" fill="#FFAA00" className="illus-dot-b" />
    <circle cx="28" cy="74" r="2" fill="#10B981" className="illus-dot-b" />

    {/* Floating POS Bag */}
    <g className="illus-float">
      {/* Handle */}
      <path
        d="M44 46V35C44 26.1634 51.1634 19 60 19C68.8366 19 76 26.1634 76 35V46"
        stroke="#0066FF"
        strokeWidth="6"
        strokeLinecap="round"
        className="dark:stroke-[#38BDF8]"
      />
      {/* Bag Body */}
      <path
        d="M28 45C28 41.6863 30.6863 39 34 39H86C89.3137 39 92 41.6863 92 45L88 90C87.5 94.5 83.8 98 79.3 98H40.7C36.2 98 32.5 94.5 32 90L28 45Z"
        fill="url(#ec_bag)"
      />
      {/* Subtle Top Highlight */}
      <path
        d="M35 45H85"
        stroke="white"
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* 3 Mini Growth Bars Inside Bag */}
      <rect x="47" y="69" width="6" height="15" rx="3" fill="white" fillOpacity="0.9" className="illus-bar-1" />
      <rect x="57" y="61" width="6" height="23" rx="3" fill="#6EE7B7" className="illus-bar-2" />
      <rect x="67" y="55" width="6" height="29" rx="3" fill="#FDE047" className="illus-bar-3" />
    </g>

    {/* Floating Mini Plus Tag */}
    <g className="illus-float-delayed">
      <circle cx="88" cy="36" r="11" fill="url(#ec_tag)" stroke="white" strokeWidth="2.5" />
      <path d="M88 31.5V40.5M83.5 36H92.5" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  </svg>
);

/**
 * Living animated SVG illustration for empty orders queue.
 */
export const EmptyQueueIllustration: React.FC<IllustrationProps> = ({ className = 'h-24 w-24' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="eq_body" x1="28" y1="22" x2="92" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3730A3" />
        <stop offset="50%" stopColor="#0066FF" />
        <stop offset="100%" stopColor="#00A2FF" />
      </linearGradient>
    </defs>

    {/* Ambient Radar Ring */}
    <circle cx="60" cy="58" r="36" stroke="#0066FF" strokeOpacity="0.22" strokeWidth="2" className="illus-pulse-ring" />
    <circle cx="60" cy="58" r="28" stroke="#10B981" strokeOpacity="0.22" strokeWidth="1.5" className="illus-pulse-ring-delayed" />

    {/* Floating Thermal Receipt */}
    <g className="illus-float">
      <path
        d="M36 24C36 20.6863 38.6863 18 42 18H78C81.3137 18 84 20.6863 84 24V94L76 88L68 94L60 88L52 94L44 88L36 94V24Z"
        fill="white"
        stroke="#CBD5E1"
        strokeWidth="2"
        className="dark:fill-[#1A1D24] dark:stroke-zinc-600"
      />
      <rect x="44" y="29" width="32" height="6" rx="3" fill="url(#eq_body)" />
      <rect x="44" y="43" width="24" height="4.5" rx="2.25" fill="#94A3B8" className="illus-line-a" />
      <rect x="44" y="53" width="30" height="4.5" rx="2.25" fill="#CBD5E1" className="dark:fill-zinc-500 illus-line-b" />
      <rect x="44" y="63" width="20" height="4.5" rx="2.25" fill="#94A3B8" className="illus-line-a" />
      <rect x="44" y="74" width="32" height="6" rx="3" fill="#10B981" fillOpacity="0.88" />
    </g>

    {/* Live Status Badge Dot */}
    <g className="illus-float-delayed">
      <circle cx="84" cy="24" r="9" fill="#FFAA00" stroke="white" strokeWidth="2.5" />
      <circle cx="84" cy="24" r="3" fill="white" className="illus-dot-a" />
    </g>
  </svg>
);

/**
 * Living animated SVG illustration for empty charts / reports / product tables.
 */
export const EmptyDataIllustration: React.FC<IllustrationProps> = ({ className = 'h-24 w-24' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none pointer-events-none ${className}`}
    aria-hidden="true"
  >
    {/* Ground Shadow */}
    <ellipse cx="60" cy="100" rx="34" ry="5.5" fill="currentColor" className="text-slate-900/10 dark:text-black/45 illus-shadow" />

    {/* Card Backdrop */}
    <g className="illus-float">
      <rect
        x="22"
        y="24"
        width="76"
        height="64"
        rx="14"
        fill="white"
        stroke="#E2E8F0"
        strokeWidth="2"
        className="dark:fill-[#1A1D24] dark:stroke-zinc-700"
      />
      {/* Mini Header Dots */}
      <circle cx="34" cy="36" r="2.5" fill="#0066FF" />
      <circle cx="42" cy="36" r="2.5" fill="#10B981" />
      <circle cx="50" cy="36" r="2.5" fill="#FFAA00" />
      <rect x="64" y="34" width="22" height="4" rx="2" fill="#E2E8F0" className="dark:fill-zinc-700" />

      {/* Animated Bars */}
      <rect x="34" y="61" width="9" height="17" rx="4" fill="#00A2FF" className="illus-bar-1" />
      <rect x="49" y="51" width="9" height="27" rx="4" fill="#0066FF" className="illus-bar-2" />
      <rect x="64" y="56" width="9" height="22" rx="4" fill="#10B981" className="illus-bar-3" />
      <rect x="79" y="45" width="9" height="33" rx="4" fill="#FFAA00" className="illus-bar-2" />
    </g>

    {/* Sparkle dots */}
    <circle cx="18" cy="40" r="2.5" fill="#00A2FF" className="illus-dot-a" />
    <circle cx="104" cy="32" r="3" fill="#FFAA00" className="illus-dot-b" />
  </svg>
);

/**
 * Crisp stroke-draw SVG checkmark (subtle, calm, zero confetti).
 */
export const AnimatedCheckIcon: React.FC<IllustrationProps> = ({ className = 'h-6 w-6' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`select-none ${className}`}
    aria-hidden="true"
  >
    <circle
      cx="14"
      cy="14"
      r="11.5"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeOpacity="0.28"
    />
    <path
      d="M8.5 14.5L12.3 18.2L19.8 10.2"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="illus-check-draw"
    />
  </svg>
);

/**
 * Living animated SVG floating overlay badge for Auth hero showcase.
 */
export const HeroLiveChartBadge: React.FC = () => (
  <div className="pointer-events-none select-none absolute bottom-3 left-3 flex items-center gap-2.5 rounded-xl bg-white/92 dark:bg-[#14161B]/90 backdrop-blur-md border border-white/90 dark:border-white/10 px-3 py-2 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.28)] illus-float">
    <svg width="26" height="24" viewBox="0 0 26 24" fill="none" aria-hidden="true">
      <rect x="1" y="10" width="5.5" height="12" rx="2.75" fill="#00A2FF" className="illus-bar-1" />
      <rect x="9.5" y="5" width="5.5" height="17" rx="2.75" fill="#10B981" className="illus-bar-2" />
      <rect x="18" y="2" width="5.5" height="20" rx="2.75" fill="#FFAA00" className="illus-bar-3" />
    </svg>
    <div className="leading-tight">
      <p className="text-[11px] font-bold text-slate-900 dark:text-white">Kasir & Laporan</p>
      <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">Otomatis rapi</p>
    </div>
  </div>
);

/**
 * Floating mini animated receipt badge on top-right of Auth hero showcase.
 */
export const HeroLiveReceiptBadge: React.FC = () => (
  <div className="pointer-events-none select-none absolute top-3 right-3 flex items-center gap-1.5 rounded-xl bg-[#0066FF]/92 text-white px-2.5 py-1.5 shadow-[0_10px_24px_-10px_rgba(0,102,255,0.55)] border border-white/25 illus-float-delayed">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="white" strokeOpacity="0.4" strokeWidth="2" className="illus-pulse-ring" />
      <path d="M7.5 12.3L10.6 15.3L16.8 8.8" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="illus-check-draw" />
    </svg>
    <span className="text-[10px] font-semibold tracking-tight">Siap Pakai</span>
  </div>
);
