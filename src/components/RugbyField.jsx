export const FIELD_W = 100;
export const FIELD_H = 144;

/**
 * Cancha reglamentaria World Rugby con look profesional:
 *  - césped con stripes horizontales realistas + lighting sutil
 *  - postes en H amarillos con travesaño y base
 *  - banderines rojos en las 4 esquinas
 *  - todas las líneas reglamentarias (5m, 22m, 10m, halfway, touch 5/15m)
 *  - marcas de metros a los costados
 */
export function FieldLayer({ showLabels = true }) {
  const cx = FIELD_W / 2;
  const tryTop = 14;
  const tryBot = FIELD_H - 14;
  const stripeH = 8;

  // Stripes horizontales generados
  const stripes = [];
  for (let y = tryTop; y < tryBot; y += stripeH) {
    stripes.push(y);
  }

  return (
    <>
      <defs>
        <linearGradient id="grassBase" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stopColor="#1c8f4d"/>
          <stop offset="45%" stopColor="#0f6f3a"/>
          <stop offset="100%" stopColor="#083f22"/>
        </linearGradient>
        <linearGradient id="grassLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stopColor="#20a058" stopOpacity="0.32"/>
          <stop offset="100%" stopColor="#20a058" stopOpacity="0"/>
        </linearGradient>
        <radialGradient id="stadiumGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%"  stopColor="#ffffff" stopOpacity="0.18"/>
          <stop offset="60%" stopColor="#ffffff" stopOpacity="0.03"/>
          <stop offset="100%" stopColor="#000000" stopOpacity="0.28"/>
        </radialGradient>
        <linearGradient id="postGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%"   stopColor="#c07a1a"/>
          <stop offset="40%"  stopColor="#f5b133"/>
          <stop offset="55%"  stopColor="#ffd97a"/>
          <stop offset="100%" stopColor="#a05d0d"/>
        </linearGradient>
        <filter id="postShadow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="0.35" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <pattern id="grassNoise" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="url(#grassBase)"/>
          <circle cx="1" cy="1" r="0.3" fill="#ffffff" fillOpacity="0.04"/>
          <circle cx="3" cy="2.5" r="0.25" fill="#000000" fillOpacity="0.05"/>
        </pattern>
      </defs>

      {/* Base */}
      <rect width={FIELD_W} height={FIELD_H} fill="url(#grassBase)"/>
      <rect width={FIELD_W} height={FIELD_H} fill="url(#grassNoise)"/>

      {/* Franjas de corte (mowing stripes) */}
      {stripes.map((y, i) => (
        <rect key={i} x="0" y={y} width={FIELD_W} height={stripeH/2} fill="#ffffff" fillOpacity={i % 2 === 0 ? 0.045 : 0}/>
      ))}

      {/* In-goals con distinto tono */}
      <rect x="0" y="0"      width={FIELD_W} height={tryTop} fill="#043a1e" fillOpacity="0.55"/>
      <rect x="0" y={tryBot} width={FIELD_W} height={tryTop} fill="#043a1e" fillOpacity="0.55"/>

      {/* Vignette stadium lighting */}
      <rect width={FIELD_W} height={FIELD_H} fill="url(#stadiumGlow)"/>

      {/* Outer perimeter */}
      <rect x="0.6" y="0.6" width={FIELD_W-1.2} height={FIELD_H-1.2} fill="none" stroke="#ffffff" strokeWidth="0.55" strokeOpacity="0.92"/>

      {/* Try lines (blancas gruesas) */}
      <line x1="0.6" y1={tryTop} x2={FIELD_W-0.6} y2={tryTop} stroke="#ffffff" strokeWidth="0.65"/>
      <line x1="0.6" y1={tryBot} x2={FIELD_W-0.6} y2={tryBot} stroke="#ffffff" strokeWidth="0.65"/>

      {/* 5m dashed */}
      <line x1="0.6" y1="19" x2={FIELD_W-0.6} y2="19" stroke="#fff" strokeWidth="0.28" strokeDasharray="1.2 1.2" strokeOpacity="0.85"/>
      <line x1="0.6" y1={FIELD_H-19} x2={FIELD_W-0.6} y2={FIELD_H-19} stroke="#fff" strokeWidth="0.28" strokeDasharray="1.2 1.2" strokeOpacity="0.85"/>

      {/* 22m */}
      <line x1="0.6" y1="36" x2={FIELD_W-0.6} y2="36" stroke="#fff" strokeWidth="0.45" strokeOpacity="0.95"/>
      <line x1="0.6" y1={FIELD_H-36} x2={FIELD_W-0.6} y2={FIELD_H-36} stroke="#fff" strokeWidth="0.45" strokeOpacity="0.95"/>

      {/* 10m dashed */}
      <line x1="0.6" y1="62" x2={FIELD_W-0.6} y2="62" stroke="#fff" strokeWidth="0.28" strokeDasharray="1.4 1.4" strokeOpacity="0.85"/>
      <line x1="0.6" y1={FIELD_H-62} x2={FIELD_W-0.6} y2={FIELD_H-62} stroke="#fff" strokeWidth="0.28" strokeDasharray="1.4 1.4" strokeOpacity="0.85"/>

      {/* Halfway */}
      <line x1="0.6" y1={FIELD_H/2} x2={FIELD_W-0.6} y2={FIELD_H/2} stroke="#fff" strokeWidth="0.55"/>

      {/* 5m y 15m desde touch (líneas verticales punteadas) */}
      {[5, 15, FIELD_W-15, FIELD_W-5].map((x, i) => (
        <line key={i} x1={x} y1={tryTop} x2={x} y2={tryBot} stroke="#fff" strokeWidth="0.18" strokeDasharray="0.7 1.2" strokeOpacity="0.7"/>
      ))}

      {/* Marks de mitad de cancha */}
      <circle cx={cx} cy={FIELD_H/2} r="0.9" fill="#fff"/>

      {/* Postes en H — top + bottom */}
      {[
        { y: tryTop, dir: -1 },
        { y: tryBot, dir:  1 },
      ].map(({ y, dir }, idx) => {
        const width = 7.5;
        const height = 12;
        const cross = y + dir * 4.5;
        return (
          <g key={idx} filter="url(#postShadow)">
            {/* Sombras en el pasto detrás de los postes */}
            <ellipse cx={cx - width/2} cy={y} rx="1.2" ry="0.5" fill="#000000" fillOpacity="0.35"/>
            <ellipse cx={cx + width/2} cy={y} rx="1.2" ry="0.5" fill="#000000" fillOpacity="0.35"/>

            {/* Postes verticales gruesos */}
            <rect x={cx - width/2 - 0.35} y={dir === -1 ? y + dir * height : y} width="0.7" height={height} fill="url(#postGrad)" rx="0.15"/>
            <rect x={cx + width/2 - 0.35} y={dir === -1 ? y + dir * height : y} width="0.7" height={height} fill="url(#postGrad)" rx="0.15"/>

            {/* Travesaño */}
            <rect x={cx - width/2 - 0.3} y={cross - 0.3} width={width + 0.6} height="0.6" fill="url(#postGrad)" rx="0.15"/>

            {/* Highlight superior de los postes (arriba, más iluminado) */}
            <rect
              x={cx - width/2 - 0.35}
              y={dir === -1 ? y - height : y}
              width="0.7"
              height={height * 0.4}
              fill="#ffe89e"
              fillOpacity="0.5"
              rx="0.15"
            />
            <rect
              x={cx + width/2 - 0.35}
              y={dir === -1 ? y - height : y}
              width="0.7"
              height={height * 0.4}
              fill="#ffe89e"
              fillOpacity="0.5"
              rx="0.15"
            />

            {/* Base (padding rojo) */}
            <rect x={cx - width/2 - 0.55} y={y - 0.35} width="1.1" height="0.7" fill="#dc2626" rx="0.15"/>
            <rect x={cx + width/2 - 0.55} y={y - 0.35} width="1.1" height="0.7" fill="#dc2626" rx="0.15"/>
          </g>
        );
      })}

      {/* Banderines rojos en las 4 esquinas (try line × touch) */}
      {[
        { x: 0.6,       y: tryTop, side: 1  },
        { x: FIELD_W-0.6, y: tryTop, side: -1 },
        { x: 0.6,       y: tryBot, side: 1  },
        { x: FIELD_W-0.6, y: tryBot, side: -1 },
      ].map((p, i) => (
        <g key={i}>
          {/* Palo del banderín */}
          <line x1={p.x} y1={p.y - 2.4} x2={p.x} y2={p.y + 2.4} stroke="#f5b133" strokeWidth="0.35" strokeLinecap="round"/>
          {/* Bandera */}
          <path
            d={`M ${p.x} ${p.y - 2.2} L ${p.x + p.side * 2.6} ${p.y - 1.5} L ${p.x} ${p.y - 0.8} Z`}
            fill="#ef4444"
            stroke="#ffffff"
            strokeWidth="0.15"
          />
        </g>
      ))}

      {/* Labels de metros */}
      {showLabels && (
        <g fontFamily="Barlow Condensed, sans-serif" fill="rgba(255,255,255,0.65)" fontSize="2.8" fontWeight="700">
          <text x="1.8" y="37.5">22</text>
          <text x="1.8" y="63.5">10</text>
          <text x="1.8" y={FIELD_H/2 + 1}>50</text>
          <text x="1.8" y={FIELD_H-59}>10</text>
          <text x="1.8" y={FIELD_H-33}>22</text>
        </g>
      )}

      {/* Sombras en los bordes del in-goal (más profesional) */}
      <rect x="0" y="0" width={FIELD_W} height="3" fill="url(#stadiumGlow)" opacity="0.6"/>
    </>
  );
}

/**
 * SVG wrapper. onTap → { pctX, pctY, originalEvent }.
 */
export default function RugbyField({ children, onTap, className = '' }) {
  function handle(e) {
    if (!onTap) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const loc = pt.matrixTransform(ctm.inverse());
    onTap({
      svgX: loc.x, svgY: loc.y,
      pctX: (loc.x / FIELD_W) * 100,
      pctY: (loc.y / FIELD_H) * 100,
      originalEvent: e,
    });
  }
  return (
    <svg
      viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
      className={`block w-full h-auto rounded-xl select-none shadow-2xl ${className}`}
      preserveAspectRatio="xMidYMid meet"
      onClick={handle}
      style={{ touchAction: 'manipulation' }}
    >
      <FieldLayer/>
      {children}
    </svg>
  );
}
