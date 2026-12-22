import React, { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  format?: (val: number) => string;
  duration?: number;
  className?: string;
}

/**
 * Smoothly interpolates numeric KPI values with a crisp easing curve.
 * Always displays tabular numerals and respects prefers-reduced-motion.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  format = (v) => Math.round(v).toLocaleString('id-ID'),
  duration = 0.65,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(value);
  const isFirstMountRef = useRef<boolean>(true);

  useEffect(() => {
    const start = isFirstMountRef.current ? 0 : prevValueRef.current;
    isFirstMountRef.current = false;
    prevValueRef.current = value;

    if (prefersReducedMotion || start === value) {
      setDisplayValue(value);
      return;
    }

    const controls = animate(start, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    return () => {
      controls.stop();
    };
  }, [value, duration, prefersReducedMotion]);

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      {format(displayValue)}
    </span>
  );
};

export default AnimatedNumber;
