"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";

export interface TemplateAmbientDustProps {
  count?: number;
  color?: string;
  glowColor?: string;
  baseDuration?: number;
  className?: string;
}

/**
 * Hiệu ứng bụi vàng/hạt sáng trôi nhẹ trên bìa thiệp (tôn trọng `useReducedMotion`, pointer-events-none).
 */
export const TemplateAmbientDust = React.memo(function TemplateAmbientDust({
  count = 16,
  color = "#E5CFA0",
  glowColor = "#C69D4B",
  baseDuration = 3.5,
  className = "pointer-events-none absolute inset-0 z-[5] overflow-hidden",
}: TemplateAmbientDustProps) {
  const reduced = useReducedMotion();
  const particles = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: (i * 19 + 7) % 100,
        y: (i * 23 + 11) % 100,
        size: (i % 3) + 2,
        duration: baseDuration + (i % 4) * 0.8,
        delay: (i % 5) * 0.4,
      })),
    [count, baseDuration],
  );

  if (reduced) return null;

  return (
    <div className={className} aria-hidden="true">
      {particles.map((p) => (
        <m.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            backgroundColor: color,
            boxShadow: `0 0 8px ${glowColor}`,
          }}
          animate={{
            y: ["0px", "-24px", "0px"],
            opacity: [0.2, 0.85, 0.2],
            scale: [0.8, 1.25, 0.8],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
});
