import { useState } from 'react';
import type { BuildingCrestKey } from '../types/auction';

interface BuildingCrestProps {
  crestKey: BuildingCrestKey;
  teamName?: string;
  color?: string;
  size?: number;
}

const CREST_LOGO_MAP: Partial<Record<BuildingCrestKey, string>> = {
  parmeshwar: '/logos/parmeshwar-niwas.jpg',
  shiv: '/logos/shiv-niwas.jpg',
  ganesh: '/logos/ganesh-niwas.jpg',
  kartikeya: '/logos/kartikeya-niwas.jpg',
  new: '/logos/kartikeya-niwas.jpg',
  shankar: '/logos/shankar-niwas.jpg',
  mess: '/logos/shankar-niwas.jpg',
};

export function resolveBuildingLogo(
  crestKey: BuildingCrestKey,
  teamName?: string
): string | null {
  if (CREST_LOGO_MAP[crestKey]) {
    return CREST_LOGO_MAP[crestKey]!;
  }
  const normalized = (teamName ?? '').trim().toLowerCase();
  if (!normalized) return null;
  if (normalized.includes('parmeshwar') || normalized.includes('prameshwar')) {
    return '/logos/parmeshwar-niwas.jpg';
  }
  if (normalized.includes('shiv')) {
    return '/logos/shiv-niwas.jpg';
  }
  if (normalized.includes('ganesh')) {
    return '/logos/ganesh-niwas.jpg';
  }
  if (normalized.includes('kartikeya') || normalized.includes('new')) {
    return '/logos/kartikeya-niwas.jpg';
  }
  if (normalized.includes('shankar') || normalized.includes('mess')) {
    return '/logos/shankar-niwas.jpg';
  }
  return null;
}

export function BuildingCrest({
  crestKey,
  teamName,
  color = '#EAB308',
  size = 36,
}: BuildingCrestProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const logoSrc = resolveBuildingLogo(crestKey, teamName);

  if (logoSrc && failedSrc !== logoSrc) {
    return (
      <div
        style={{ width: size, height: size, borderColor: `${color}99` }}
        className="flex-shrink-0 rounded-xl overflow-hidden border bg-[#06060b] shadow-md flex items-center justify-center"
      >
        <img
          src={logoSrc}
          alt={teamName ? `${teamName} Logo` : `${crestKey} Logo`}
          onError={() => setFailedSrc(logoSrc)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const palette: Record<BuildingCrestKey, { bg: string; stroke: string; symbol: string }> = {
    parmeshwar: { bg: '#1E3A8A', stroke: '#93C5FD', symbol: 'P' },
    shiv: { bg: '#0E7490', stroke: '#67E8F9', symbol: 'S' },
    ganesh: { bg: '#991B1B', stroke: '#FCA5A5', symbol: 'G' },
    new: { bg: '#065F46', stroke: '#6EE7B7', symbol: 'K' },
    kartikeya: { bg: '#065F46', stroke: '#6EE7B7', symbol: 'K' },
    mess: { bg: '#92400E', stroke: '#FCD34D', symbol: 'SH' },
    shankar: { bg: '#92400E', stroke: '#FCD34D', symbol: 'SH' },
    default: { bg: '#1E1B4B', stroke: color, symbol: '★' },
  };

  const cfg = palette[crestKey] ?? palette.default;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0 drop-shadow"
    >
      <path
        d="M24 3L41 9.5V23.5C41 34 33.4 42.2 24 45.5C14.6 42.2 7 34 7 23.5V9.5L24 3Z"
        fill={cfg.bg}
        stroke="#EAB308"
        strokeWidth="2.4"
      />
      <path
        d="M24 7L37 12V23C37 31.3 31.3 37.8 24 40.7C16.7 37.8 11 31.3 11 23V12L24 7Z"
        fill="#090814"
        fillOpacity="0.4"
        stroke={cfg.stroke}
        strokeWidth="1.2"
      />
      <text
        x="24"
        y="29"
        textAnchor="middle"
        fill="#FEF08A"
        fontSize={cfg.symbol.length > 1 ? '13' : '16'}
        fontWeight="800"
        fontFamily="Cinzel, Georgia, serif"
      >
        {cfg.symbol}
      </text>
    </svg>
  );
}

export function TournamentCrest({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0 drop-shadow-[0_0_12px_rgba(234,179,8,0.45)]"
    >
      <path
        d="M28 4L47 11.5V27.5C47 39.2 38.6 48.4 28 52C17.4 48.4 9 39.2 9 27.5V11.5L28 4Z"
        fill="#141129"
        stroke="#EAB308"
        strokeWidth="2.5"
      />
      <circle cx="28" cy="27" r="11" fill="#090814" stroke="#F59E0B" strokeWidth="1.8" />
      <polygon
        points="28,20 33,24 31,30 25,30 23,24"
        fill="#FEF08A"
        fillOpacity="0.9"
      />
      <path d="M18 17C14 21 14 33 18 37" stroke="#EAB308" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M38 17C42 21 42 33 38 37" stroke="#EAB308" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
