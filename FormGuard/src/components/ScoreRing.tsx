import React from 'react';
import { getScoreColor } from '../utils/format';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  animate?: boolean;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({
  score,
  size = 128,
  strokeWidth = 9,
  label = 'Form Score',
  sublabel,
  animate = true,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const color = getScoreColor(clamped);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-label={`${label}: ${clamped}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EFEAE2"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: animate
              ? 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease'
              : 'none',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span
          className="font-editorial font-medium tracking-tight tabular-nums leading-none text-[#2B241D]"
          style={{ fontSize: Math.round(size * 0.29) }}
        >
          {clamped}
        </span>
        {label && (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7E72]">
            {label}
          </span>
        )}
        {sublabel && <span className="text-[10px] font-medium mt-0.5 tabular-nums" style={{ color }}>{sublabel}</span>}
      </div>
    </div>
  );
};
