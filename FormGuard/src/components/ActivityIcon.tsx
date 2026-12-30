import React from 'react';
import {
  Activity,
  Bike,
  Dumbbell,
  Flame,
  Footprints,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import type { ActivityType } from '../types';
import { ACTIVITY_META } from '../types';

interface ActivityIconProps {
  type: ActivityType;
  className?: string;
}

export const ActivityIcon: React.FC<ActivityIconProps> = ({ type, className = 'w-4 h-4' }) => {
  switch (type) {
    case 'running':
      return <Footprints className={className} />;
    case 'squats':
      return <Dumbbell className={className} />;
    case 'pushups':
      return <Zap className={className} />;
    case 'plank':
      return <Timer className={className} />;
    case 'yoga':
      return <Sparkles className={className} />;
    case 'cycling':
      return <Bike className={className} />;
    case 'custom':
      return <SlidersHorizontal className={className} />;
    default:
      return <Activity className={className} />;
  }
};

interface ActivityBadgeProps {
  type: ActivityType;
  size?: 'sm' | 'md';
}

export const ActivityBadge: React.FC<ActivityBadgeProps> = ({ type, size = 'sm' }) => {
  const meta = ACTIVITY_META[type] ?? ACTIVITY_META.custom;
  const padding = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${meta.bgClass} ${meta.borderClass} ${meta.accentClass} ${padding}`}
    >
      <ActivityIcon type={type} className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      {meta.label}
    </span>
  );
};

export const CalorieChip: React.FC<{ value: number }> = ({ value }) => (
  <span className="inline-flex items-center gap-1 text-xs text-[#6B5E53] tabular-nums">
    <Flame className="w-3.5 h-3.5 text-[#C88338] stroke-[1.75]" />
    {value} kcal
  </span>
);
