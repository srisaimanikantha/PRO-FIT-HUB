import React from 'react';
import * as LucideIcons from 'lucide-react';

const TONE_COLOR = {
  cyan: 'var(--color-cyan)',
  neon: 'var(--color-neon-green)',
  gold: 'var(--color-gold)',
  sale: 'var(--color-red)',
  orange: 'var(--color-orange)',
  purple: 'var(--color-purple)',
  blue: 'var(--color-electric-blue)',
  silver: 'var(--color-silver-500)',
  white: 'var(--color-white)',
  dark: 'var(--text-dark)',
  inherit: 'currentColor',
};

const VALID_SIZES = new Set([16, 20, 24, 32]);

export default function Icon({
  name,
  size = 20,
  tone = 'inherit',
  chip = false,
  chipSize = 'md',
  hoverable = false,
  className = '',
  label,
  ...rest
}) {
  const LucideComp = LucideIcons[name] || LucideIcons.Sparkles;
  const resolvedSize = VALID_SIZES.has(size) ? size : 20;
  const color = TONE_COLOR[tone] || tone;

  const iconEl = (
    <LucideComp
      size={resolvedSize}
      strokeWidth={1.75}
      color={chip ? undefined : color}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={`${hoverable && !chip ? 'icon-hoverable' : ''} ${className}`.trim()}
      {...rest}
    />
  );

  if (!chip) return iconEl;

  const chipTone = tone === 'blue' ? 'purple' : tone === 'orange' ? 'sale' : tone;
  return (
    <span
      className={`icon-chip icon-chip-${chipSize} ${chipTone} ${
        hoverable ? 'icon-hoverable' : ''
      }`.trim()}
      title={label}
    >
      {iconEl}
    </span>
  );
}

