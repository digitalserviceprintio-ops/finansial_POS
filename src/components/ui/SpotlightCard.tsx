import React, { useEffect } from 'react';

const SPOTLIGHT_SELECTOR = '.matte-card, .matte-surface, .spotlight-card';

/**
 * Global pointer-tracking spotlight controller for all `.matte-card`,
 * `.matte-surface`, and `.spotlight-card` elements in the app.
 * Updates CSS custom properties directly on DOM nodes via rAF for 60/120fps
 * zero-re-render glow & border illumination.
 */
export function useGlobalCardSpotlight(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const canHoverFine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !canHoverFine) return;

    const activeCards = new Set<HTMLElement>();
    let rafId: number | null = null;
    let lastClientX = -9999;
    let lastClientY = -9999;

    const resetCard = (card: HTMLElement) => {
      card.style.setProperty('--spot-opacity', '0');
    };

    const flush = () => {
      rafId = null;

      // Also update any cards near the pointer so adjacent card borders catch light softly
      const target = document.elementFromPoint(lastClientX, lastClientY) as HTMLElement | null;
      const nextActive = new Set<HTMLElement>();

      if (target) {
        // Walk up to illuminate nested spotlight card + its immediate container
        let el: HTMLElement | null = target.closest(SPOTLIGHT_SELECTOR);
        let depth = 0;
        while (el && depth < 2) {
          nextActive.add(el);
          const parent: HTMLElement | null = el.parentElement;
          el = parent ? parent.closest(SPOTLIGHT_SELECTOR) : null;
          depth += 1;
        }
      }

      // Fade out cards we moved off
      activeCards.forEach((card) => {
        if (!nextActive.has(card)) {
          resetCard(card);
          activeCards.delete(card);
        }
      });

      // Update coordinates on currently active cards
      nextActive.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const x = lastClientX - rect.left;
        const y = lastClientY - rect.top;
        card.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
        card.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
        card.style.setProperty('--spot-opacity', '1');
        activeCards.add(card);
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const handlePointerLeaveWindow = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      activeCards.forEach(resetCard);
      activeCards.clear();
    };

    const handleScroll = () => {
      if (activeCards.size === 0) return;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeaveWindow, { passive: true });
    window.addEventListener('blur', handlePointerLeaveWindow, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      activeCards.forEach(resetCard);
      activeCards.clear();
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeaveWindow);
      window.removeEventListener('blur', handlePointerLeaveWindow);
      window.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, []);
}

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'surface' | 'matte';
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  tone = 'surface',
  className = '',
  children,
  ...rest
}) => {
  const baseClass = tone === 'matte' ? 'matte-card' : 'matte-surface';
  return (
    <div className={`${baseClass} spotlight-card ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
};

export default SpotlightCard;
