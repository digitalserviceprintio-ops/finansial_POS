import React, { useEffect, useMemo, useRef } from 'react';
import lottie, { AnimationItem } from 'lottie-web/build/player/lottie_light';
import baseLoaderJson from '../../assets/delpos-brand-loader.json';

export type BrandLoaderSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type BrandLoaderVariant = 'brand' | 'white' | 'indigo';

interface BrandLottieLoaderProps {
  size?: BrandLoaderSize;
  variant?: BrandLoaderVariant;
  label?: string;
  className?: string;
  showLabelInline?: boolean;
}

const SIZE_PX: Record<BrandLoaderSize, number> = {
  xs: 15,
  sm: 18,
  md: 24,
  lg: 44,
  xl: 68,
};

type RgbColor = [number, number, number, number];

const VARIANT_PALETTES: Record<
  BrandLoaderVariant,
  {
    primaryArc: RgbColor;
    accentArc: RgbColor;
    track: RgbColor;
    barLeft: RgbColor;
    barCenter: RgbColor;
    barRight: RgbColor;
    trackOpacity: number;
  }
> = {
  brand: {
    primaryArc: [0, 0.4, 1, 1], // #0066FF DelPOS Brand Blue
    accentArc: [0, 0.6353, 1, 1], // #00A2FF Bright Cyan
    track: [0.2157, 0.1882, 0.6392, 1], // #3730A3 Indigo Track
    barLeft: [0, 0.6353, 1, 1], // #00A2FF
    barCenter: [0.0627, 0.7255, 0.5059, 1], // #10B981 Emerald
    barRight: [1, 0.6667, 0, 1], // #FFAA00 Gold
    trackOpacity: 16,
  },
  indigo: {
    primaryArc: [0.2627, 0.2196, 0.7922, 1], // #4338CA
    accentArc: [0.5059, 0.549, 0.9725, 1], // #818CF8
    track: [0.3882, 0.4, 0.9451, 1], // #6366F1
    barLeft: [0.2627, 0.2196, 0.7922, 1],
    barCenter: [0, 0.6353, 1, 1],
    barRight: [0.5059, 0.549, 0.9725, 1],
    trackOpacity: 18,
  },
  white: {
    primaryArc: [1, 1, 1, 1], // #FFFFFF
    accentArc: [0.7333, 0.902, 1, 1], // #BBE6FF soft sky highlight
    track: [1, 1, 1, 1],
    barLeft: [1, 1, 1, 1],
    barCenter: [0.7333, 0.902, 1, 1],
    barRight: [1, 1, 1, 1],
    trackOpacity: 24,
  },
};

function buildThemedLoaderData(variant: BrandLoaderVariant) {
  const cloned = JSON.parse(JSON.stringify(baseLoaderJson));
  if (variant === 'brand') {
    return cloned;
  }

  const palette = VARIANT_PALETTES[variant];

  for (const layer of cloned.layers) {
    const nm: string = layer.nm || '';
    const shapeGroup = layer.shapes?.[0]?.it;
    if (!Array.isArray(shapeGroup)) continue;

    if (nm === 'Track Ring') {
      layer.ks.o.k = palette.trackOpacity;
      const stroke = shapeGroup.find((s: { ty: string }) => s.ty === 'st');
      if (stroke) stroke.c.k = palette.track;
    } else if (nm === 'Primary Arc Blue') {
      const stroke = shapeGroup.find((s: { ty: string }) => s.ty === 'st');
      if (stroke) stroke.c.k = palette.primaryArc;
    } else if (nm === 'Accent Arc Cyan') {
      const stroke = shapeGroup.find((s: { ty: string }) => s.ty === 'st');
      if (stroke) stroke.c.k = palette.accentArc;
    } else if (nm === 'Bar Left Cyan') {
      const fill = shapeGroup.find((s: { ty: string }) => s.ty === 'fl');
      if (fill) fill.c.k = palette.barLeft;
    } else if (nm === 'Bar Center Emerald') {
      const fill = shapeGroup.find((s: { ty: string }) => s.ty === 'fl');
      if (fill) fill.c.k = palette.barCenter;
    } else if (nm === 'Bar Right Gold') {
      const fill = shapeGroup.find((s: { ty: string }) => s.ty === 'fl');
      if (fill) fill.c.k = palette.barRight;
    }
  }

  return cloned;
}

export const BrandLottieLoader: React.FC<BrandLottieLoaderProps> = (props) => {
  const size: BrandLoaderSize = props.size ?? 'sm';
  const variant: BrandLoaderVariant = props.variant ?? 'brand';
  const { label, className = '', showLabelInline = false } = props;
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const px = SIZE_PX[size];

  const animationData = useMemo(() => buildThemedLoaderData(variant), [variant]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    try {
      animRef.current = lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop: !prefersReduced,
        autoplay: !prefersReduced,
        animationData,
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
          progressiveLoad: true,
        },
      });

      if (prefersReduced) {
        animRef.current.goToAndStop(30, true);
      }
    } catch {
      // Fallback handled cleanly by empty container sizing
    }

    return () => {
      if (animRef.current) {
        animRef.current.destroy();
        animRef.current = null;
      }
    };
  }, [animationData]);

  const wrapperClass = showLabelInline
    ? `inline-flex items-center gap-2 ${className}`
    : label
    ? `inline-flex flex-col items-center justify-center gap-2.5 ${className}`
    : `inline-flex items-center justify-center shrink-0 ${className}`;

  return (
    <span role="status" aria-label={label || 'Memuat'} className={wrapperClass}>
      <span
        ref={containerRef}
        style={{ width: px, height: px }}
        className="inline-block shrink-0 leading-none select-none pointer-events-none"
      />
      {label && (
        <span
          className={`text-xs font-medium tracking-tight ${
            variant === 'white'
              ? 'text-white/95'
              : 'text-slate-600 dark:text-zinc-300'
          }`}
        >
          {label}
        </span>
      )}
    </span>
  );
};

export default BrandLottieLoader;
