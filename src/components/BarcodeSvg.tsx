'use client';

import React, { useMemo } from 'react';

/**
 * Official ISO/IEC 15417 Code-128 bar/space width patterns (indices 0..106).
 * Every pattern 0..105 sums to 11 modules; Stop pattern (106) sums to 13 modules.
 */
const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

function encodeCode128B(raw: string): { bars: Array<{ x: number; w: number }>; width: number } {
  // Sanitize to printable ASCII 32..126
  const clean = raw
    .split('')
    .map((ch) => {
      const c = ch.charCodeAt(0);
      return c >= 32 && c <= 126 ? ch : '';
    })
    .join('');

  if (!clean) return { bars: [], width: 0 };

  const startCode = 104; // Code 128B
  const codes: number[] = [startCode];
  let checksum = startCode;

  for (let i = 0; i < clean.length; i++) {
    const val = clean.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop

  const quiet = 10;
  let x = quiet;
  const bars: Array<{ x: number; w: number }> = [];

  for (const code of codes) {
    const pat = CODE128_PATTERNS[code];
    for (let i = 0; i < pat.length; i++) {
      const w = Number(pat[i]);
      if (i % 2 === 0) {
        bars.push({ x, w });
      }
      x += w;
    }
  }

  return { bars, width: x + quiet };
}

interface BarcodeSvgProps {
  value: string;
  height?: number;
  className?: string;
  ariaLabel?: string;
}

export function BarcodeSvg({ value, height = 56, className = '', ariaLabel }: BarcodeSvgProps) {
  const { bars, width } = useMemo(() => encodeCode128B(value), [value]);

  if (!value || bars.length === 0) return null;

  return (
    <svg
      role="img"
      aria-label={ariaLabel || `Barcode for ${value}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`block bg-white ${className}`}
      style={{ width: '100%', height: `${height}px` }}
    >
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />
      {bars.map((bar, idx) => (
        <rect key={idx} x={bar.x} y={0} width={bar.w} height={height} fill="#020617" />
      ))}
    </svg>
  );
}
