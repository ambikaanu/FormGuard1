import React from 'react';

interface DoodleAthleteProps {
  pose?: 'wave' | 'coach' | 'chart';
  size?: number;
  className?: string;
}

/**
 * Hand-drawn minimalist line-art athlete sketch in deep espresso (#2B231D)
 * with a small terracotta (#B85A38) headband and fluttering scarf.
 */
export const DoodleAthlete: React.FC<DoodleAthleteProps> = ({
  pose = 'wave',
  size = 132,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      className={`select-none ${className}`}
      aria-hidden="true"
    >
      {/* Soft warm alabaster circle backdrop */}
      <circle cx="70" cy="74" r="52" fill="#F5EFE6" stroke="#EAE4DC" strokeWidth="1.5" />

      {/* Ground sketch line */}
      <path
        d="M34 118 Q70 115 106 118"
        stroke="#D8CFC3"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Little decorative autumn leaf / sparkle accents */}
      {pose === 'wave' && (
        <>
          <path d="M106 36 L111 32" stroke="#C88338" strokeWidth="2" strokeLinecap="round" />
          <path d="M110 44 L117 43" stroke="#B85A38" strokeWidth="2" strokeLinecap="round" />
          <circle cx="30" cy="48" r="2.2" fill="#6E7D62" />
        </>
      )}
      {pose === 'coach' && (
        <>
          <path
            d="M24 34 L24 26 L32 26"
            stroke="#6E7D62"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M116 34 L116 26 L108 26"
            stroke="#6E7D62"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 102 L24 110 L32 110"
            stroke="#6E7D62"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M116 102 L116 110 L108 110"
            stroke="#6E7D62"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {pose === 'chart' && (
        <>
          <path
            d="M104 42 Q111 35 117 39 Q114 48 104 42 Z"
            fill="#F2F5EF"
            stroke="#6E7D62"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="31" cy="54" r="2.4" fill="#C88338" />
          <path d="M26 38 L31 33 L35 38" stroke="#6E7D62" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {/* Trailing Terracotta Scarf */}
      <path
        d="M60 66 Q44 68 38 77 Q47 77 56 71"
        fill="#B85A38"
        stroke="#2B231D"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M57 67 Q70 72 82 67"
        stroke="#B85A38"
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* Legs */}
      {pose === 'coach' ? (
        <>
          <path
            d="M63 92 Q52 98 54 114"
            stroke="#2B231D"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M77 92 Q88 98 86 114"
            stroke="#2B231D"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M47 115 Q52 114 57 115" stroke="#2B231D" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M83 115 Q88 114 93 115" stroke="#2B231D" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path
            d="M64 92 Q61 103 62 115"
            stroke="#2B231D"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M76 92 Q79 103 78 115"
            stroke="#2B231D"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M56 116 L64 115" stroke="#2B231D" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M76 115 L84 116" stroke="#2B231D" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {/* Torso (simple hand-drawn tee outline) */}
      <path
        d="M58 67 Q70 64 82 67 L84 91 Q70 94 56 91 Z"
        fill="#FFFFFF"
        stroke="#2B231D"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Arms */}
      {pose === 'wave' && (
        <>
          {/* Left relaxed arm */}
          <path
            d="M58 70 Q49 78 51 89"
            stroke="#2B231D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Right waving arm */}
          <g className="animate-doodle-wave">
            <path
              d="M82 70 Q96 63 99 48"
              stroke="#2B231D"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="100" cy="45" r="3" fill="#FFFFFF" stroke="#2B231D" strokeWidth="2" />
          </g>
        </>
      )}

      {pose === 'coach' && (
        <>
          <path
            d="M58 71 Q45 75 43 82"
            stroke="#2B231D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M82 71 Q95 75 97 82"
            stroke="#2B231D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {pose === 'chart' && (
        <>
          <path
            d="M58 71 Q47 68 44 58"
            stroke="#2B231D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M82 71 Q93 66 96 57"
            stroke="#2B231D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Head */}
      <circle
        cx="70"
        cy="47"
        r="17"
        fill="#FFFFFF"
        stroke="#2B231D"
        strokeWidth="2.4"
      />

      {/* Hair tuft */}
      <path
        d="M59 35 Q67 26 78 32"
        stroke="#2B231D"
        strokeWidth="2.3"
        strokeLinecap="round"
      />

      {/* Tiny Terracotta Headband */}
      <path
        d="M54 42 Q70 37 86 42"
        stroke="#B85A38"
        strokeWidth="4.2"
        strokeLinecap="round"
      />

      {/* Eyes & cheerful smile */}
      <circle cx="64.5" cy="48.5" r="1.7" fill="#2B231D" />
      <circle cx="75.5" cy="48.5" r="1.7" fill="#2B231D" />
      <circle cx="60" cy="52" r="2" fill="#E8C6B8" opacity="0.85" />
      <circle cx="80" cy="52" r="2" fill="#E8C6B8" opacity="0.85" />
      <path
        d="M66 53.5 Q70 57 74 53.5"
        stroke="#2B231D"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
};
