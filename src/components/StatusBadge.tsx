import type { PlayerStatus, RetentionRole, SquadCategory } from '../types/auction';

const STATUS_STYLES: Record<PlayerStatus, { label: string; classes: string }> = {
  pending: {
    label: 'Pending',
    classes: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  },
  approved: {
    label: 'Verified Pool',
    classes: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  },
  sold: {
    label: 'Sold',
    classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45',
  },
  unsold: {
    label: 'Unsold',
    classes: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  },
};

export function StatusBadge({
  status,
  isRetained = false,
  retentionRole = null,
  className = '',
}: {
  status: PlayerStatus;
  isRetained?: boolean;
  retentionRole?: RetentionRole | null;
  className?: string;
}) {
  if (isRetained && status === 'sold') {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-amber-500/20 text-amber-200 border-amber-400/50 ${className}`}
      >
        Retained{retentionRole ? ` (${retentionRole})` : ''}
      </span>
    );
  }
  const cfg = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.classes} ${className}`}
    >
      {cfg.label}
    </span>
  );
}

export function CategoryBadge({
  category,
  position,
}: {
  category: SquadCategory;
  position?: string;
}) {
  const isGK = category === 'Goalkeeper';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
        isGK
          ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
          : 'bg-cyan-500/15 text-cyan-200 border-cyan-500/35'
      }`}
    >
      <span>{category}</span>
      {position && position !== category && (
        <span className="text-slate-300/80 font-normal">• {position}</span>
      )}
    </span>
  );
}
