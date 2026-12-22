import React, { useId, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface KpiSparklineProps {
  data: number[];
  height?: number;
  strokeColor?: string;
  emptyStrokeColor?: string;
  fillOpacity?: number;
  className?: string;
  delay?: number;
}

/**
 * Refined GPU-friendly inline sparkline for clean white-themed analytics cards.
 * Smoothly traces bezier curve paths left-to-right when data or timeframe changes.
 */
export const KpiSparkline: React.FC<KpiSparklineProps> = ({
  data,
  height = 30,
  strokeColor = '#EA580C',
  emptyStrokeColor = '#CBD5E1',
  fillOpacity = 0.16,
  className = '',
  delay = 0.12,
}) => {
  const gradId = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();

  const { linePath, areaPath, lastPoint, hasSignal, animKey } = useMemo(() => {
    const w = 140;
    const h = height;
    const padY = 4;
    const values = data.length >= 2 ? data : [0, ...data, 0];
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min;
    const signal = max > 0;

    const coords = values.map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const norm = span === 0 ? (signal ? 0.55 : 0.14) : (v - min) / span;
      const y = h - padY - norm * (h - padY * 2);
      return { x, y };
    });

    let line = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const midX = (prev.x + curr.x) / 2;
      line += ` C ${midX.toFixed(2)} ${prev.y.toFixed(2)}, ${midX.toFixed(2)} ${curr.y.toFixed(2)}, ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
    }

    const last = coords[coords.length - 1];
    const area = `${line} L ${w} ${h} L 0 ${h} Z`;

    return {
      linePath: line,
      areaPath: area,
      lastPoint: last,
      hasSignal: signal,
      animKey: values.join(','),
    };
  }, [data, height]);

  return (
    <svg
      viewBox={`0 0 140 ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`w-full overflow-visible ${className}`.trim()}
      style={{ height }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hasSignal ? strokeColor : emptyStrokeColor} stopOpacity={hasSignal ? fillOpacity : 0.08} />
          <stop offset="100%" stopColor={hasSignal ? strokeColor : emptyStrokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>

      <motion.path
        key={`area-${animKey}`}
        d={areaPath}
        fill={`url(#${gradId})`}
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, delay }}
      />

      <motion.path
        key={`line-${animKey}`}
        d={linePath}
        fill="none"
        stroke={hasSignal ? strokeColor : emptyStrokeColor}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.25 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
      />

      {hasSignal && (
        <motion.circle
          key={`dot-${animKey}`}
          cx={lastPoint.x}
          cy={lastPoint.y}
          r={2.8}
          fill={strokeColor}
          stroke="#FFFFFF"
          strokeWidth={1.2}
          initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.28, delay: delay + 0.56 }}
        />
      )}
    </svg>
  );
};

export default KpiSparkline;
