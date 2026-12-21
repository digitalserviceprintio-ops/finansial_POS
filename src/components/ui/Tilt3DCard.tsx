import React, { useRef, useEffect, useCallback } from 'react';

export interface Tilt3DCardProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Maximum tilt angle in degrees on X axis (vertical mouse movement) */
  maxTiltX?: number;
  /** Maximum tilt angle in degrees on Y axis (horizontal mouse movement) */
  maxTiltY?: number;
  /** Entrance stagger index for crisp 3D card arrival */
  staggerIndex?: number;
  /** Optional class override */
  className?: string;
  children: React.ReactNode;
}

/**
 * Tactile 3D perspective card with silky rAF-damped mouse tilt,
 * directional specular glare, glowing perimeter rim, and smooth press physics.
 * Automatically degrades to crisp entrance + tap press for reduced motion & touch.
 */
export const Tilt3DCard: React.FC<Tilt3DCardProps> = ({
  maxTiltX = 10,
  maxTiltY = 12,
  staggerIndex = 0,
  className = '',
  style,
  children,
  onClick,
  ...rest
}) => {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hoveredRef = useRef(false);
  const targetRef = useRef({ rx: 0, ry: 0, ty: 0, s: 1, gx: 50, gy: 50, go: 0 });
  const currentRef = useRef({ rx: 0, ry: 0, ty: 0, s: 1, gx: 50, gy: 50, go: 0 });

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const step = useCallback(() => {
    const el = cardRef.current;
    if (!el) {
      rafRef.current = null;
      return;
    }

    const t = targetRef.current;
    const c = currentRef.current;
    const ease = hoveredRef.current ? 0.16 : 0.12;

    c.rx += (t.rx - c.rx) * ease;
    c.ry += (t.ry - c.ry) * ease;
    c.ty += (t.ty - c.ty) * ease;
    c.s += (t.s - c.s) * ease;
    c.gx += (t.gx - c.gx) * 0.2;
    c.gy += (t.gy - c.gy) * 0.2;
    c.go += (t.go - c.go) * 0.15;

    el.style.transform = `perspective(950px) translate3d(0, ${c.ty.toFixed(2)}px, 0) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale3d(${c.s.toFixed(4)}, ${c.s.toFixed(4)}, 1)`;
    el.style.setProperty('--tilt-gx', `${c.gx.toFixed(1)}%`);
    el.style.setProperty('--tilt-gy', `${c.gy.toFixed(1)}%`);
    el.style.setProperty('--tilt-go', c.go.toFixed(3));
    el.style.setProperty('--spot-x', `${c.gx.toFixed(1)}%`);
    el.style.setProperty('--spot-y', `${c.gy.toFixed(1)}%`);
    el.style.setProperty('--spot-opacity', c.go.toFixed(3));

    const settled =
      !hoveredRef.current &&
      Math.abs(c.rx) < 0.04 &&
      Math.abs(c.ry) < 0.04 &&
      Math.abs(c.ty) < 0.08 &&
      Math.abs(c.s - 1) < 0.001 &&
      c.go < 0.01;

    if (settled) {
      el.style.transform = '';
      el.style.setProperty('--tilt-go', '0');
      el.style.setProperty('--spot-opacity', '0');
      rafRef.current = null;
      return;
    }

    rafRef.current = window.requestAnimationFrame(step);
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(step);
    }
  }, [step]);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const canUseTilt = () => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return false;
    return true;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (!canUseTilt()) return;
    hoveredRef.current = true;
    targetRef.current.ty = -6;
    targetRef.current.s = 1.028;
    targetRef.current.go = 1;
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (!canUseTilt()) return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);

    const nx = px * 2 - 1; // -1 .. 1
    const ny = py * 2 - 1; // -1 .. 1

    hoveredRef.current = true;
    targetRef.current.rx = -ny * maxTiltX;
    targetRef.current.ry = nx * maxTiltY;
    targetRef.current.ty = -6;
    targetRef.current.s = 1.028;
    targetRef.current.gx = px * 100;
    targetRef.current.gy = py * 100;
    targetRef.current.go = 1;
    ensureLoop();
  };

  const handlePointerLeave = () => {
    hoveredRef.current = false;
    targetRef.current.rx = 0;
    targetRef.current.ry = 0;
    targetRef.current.ty = 0;
    targetRef.current.s = 1;
    targetRef.current.go = 0;
    ensureLoop();
  };

  const handlePointerDown = () => {
    if (!canUseTilt()) return;
    targetRef.current.s = 0.975;
    targetRef.current.ty = -1;
    ensureLoop();
  };

  const handlePointerUp = () => {
    if (!canUseTilt()) return;
    if (hoveredRef.current) {
      targetRef.current.s = 1.028;
      targetRef.current.ty = -6;
    } else {
      targetRef.current.s = 1;
      targetRef.current.ty = 0;
    }
    ensureLoop();
  };

  return (
    <div
      className="orange-peel-stage h-full"
      style={
        {
          '--card-delay': `${staggerIndex * 75}ms`,
        } as React.CSSProperties
      }
    >
      <button
        ref={cardRef}
        type="button"
        onClick={onClick}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        style={style}
        className={`orange-peel-card w-full h-full ${className}`.trim()}
        {...rest}
      >
        {children}
      </button>
    </div>
  );
};

export default Tilt3DCard;
