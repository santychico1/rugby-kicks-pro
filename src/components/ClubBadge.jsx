import { getClub } from '../data/mockData.js';

/**
 * Cuadradito con la sigla del club + sus dos colores como banda diagonal.
 * Imita el badge "LT" del navbar de la app de referencia.
 */
export default function ClubBadge({ clubId, size = 36, className = '' }) {
  const c = getClub(clubId);
  const bg = `linear-gradient(135deg, ${c.color} 0%, ${c.color} 55%, ${c.color2} 55%, ${c.color2} 100%)`;
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-lg overflow-hidden border border-white/15 shadow-[0_2px_8px_rgba(0,0,0,0.4)] ${className}`}
      style={{ width: size, height: size, background: bg }}
      aria-label={c.name}
    >
      <span
        className="font-display font-extrabold leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
        style={{ color: c.accent, fontSize: size * 0.42 }}
      >
        {c.short}
      </span>
    </div>
  );
}
