import React, { useRef, useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, HTMLMotionProps } from 'motion/react';

export interface MagneticButtonProps extends Omit<HTMLMotionProps<'button'>, 'ref' | 'children'> {
  /** Magnetic pull multiplier (0.15 - 0.45 recommended). Default: 0.28 */
  strength?: number;
  /** Maximum pull distance in pixels to avoid colliding with neighbors. Default: 10 */
  maxOffset?: number;
  children?: React.ReactNode;
}

const SPRING_CONFIG = { stiffness: 320, damping: 20, mass: 0.45 };
const INNER_SPRING_CONFIG = { stiffness: 280, damping: 22, mass: 0.4 };

export const MagneticButton = React.forwardRef<HTMLButtonElement, MagneticButtonProps>(
  (
    {
      strength = 0.28,
      maxOffset = 10,
      className = '',
      disabled,
      onPointerMove,
      onPointerLeave,
      children,
      ...rest
    },
    forwardedRef
  ) => {
    const localRef = useRef<HTMLButtonElement | null>(null);
    const [isMagneticEnabled, setIsMagneticEnabled] = useState(false);

    useEffect(() => {
      if (typeof window === 'undefined') return;
      const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const canHoverFine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
      setIsMagneticEnabled(!prefersReduced && Boolean(canHoverFine));
    }, []);

    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const innerRawX = useMotionValue(0);
    const innerRawY = useMotionValue(0);

    const x = useSpring(rawX, SPRING_CONFIG);
    const y = useSpring(rawY, SPRING_CONFIG);
    const innerX = useSpring(innerRawX, INNER_SPRING_CONFIG);
    const innerY = useSpring(innerRawY, INNER_SPRING_CONFIG);

    const setRefs = (node: HTMLButtonElement | null) => {
      localRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    const clamp = (val: number, limit: number) => Math.max(-limit, Math.min(limit, val));

    const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(e);
      if (!isMagneticEnabled || disabled || e.pointerType !== 'mouse') return;
      const el = localRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const offsetX = e.clientX - (rect.left + rect.width / 2);
      const offsetY = e.clientY - (rect.top + rect.height / 2);

      const moveX = clamp(offsetX * strength, maxOffset);
      const moveY = clamp(offsetY * strength, maxOffset);

      rawX.set(moveX);
      rawY.set(moveY);
      innerRawX.set(moveX * 0.32);
      innerRawY.set(moveY * 0.32);
    };

    const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(e);
      rawX.set(0);
      rawY.set(0);
      innerRawX.set(0);
      innerRawY.set(0);
    };

    useEffect(() => {
      if (disabled) {
        rawX.set(0);
        rawY.set(0);
        innerRawX.set(0);
        innerRawY.set(0);
      }
    }, [disabled, rawX, rawY, innerRawX, innerRawY]);

    return (
      <motion.button
        ref={setRefs}
        style={isMagneticEnabled ? { x, y } : undefined}
        whileTap={disabled ? undefined : { scale: 0.96 }}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        disabled={disabled}
        className={`magnetic-btn ${className}`.trim()}
        {...rest}
      >
        <motion.span
          style={isMagneticEnabled ? { x: innerX, y: innerY } : undefined}
          className="inline-flex items-center justify-center gap-inherit pointer-events-none"
        >
          {children}
        </motion.span>
      </motion.button>
    );
  }
);

MagneticButton.displayName = 'MagneticButton';

export default MagneticButton;
