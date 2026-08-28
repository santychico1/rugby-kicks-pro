import RugbyField, { FIELD_W, FIELD_H } from './RugbyField.jsx';

/**
 * Heatmap real con blobs por patada (radial gradients) + marcadores discretos.
 * mode: 'heat' (blobs por densidad) | 'precision' (color por % efectividad)
 */
export default function Heatmap({ kicks, mode = 'heat', intensity = 1 }) {
  const blobR = 11 * intensity;
  return (
    <RugbyField>
      <defs>
        <radialGradient id="heatBlob" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#ef4444" stopOpacity="0.85"/>
          <stop offset="35%"  stopColor="#f97316" stopOpacity="0.55"/>
          <stop offset="70%"  stopColor="#22c55e" stopOpacity="0.30"/>
          <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="precGood" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#22c55e" stopOpacity="0.85"/>
          <stop offset="60%"  stopColor="#22c55e" stopOpacity="0.30"/>
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="precMid" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#facc15" stopOpacity="0.85"/>
          <stop offset="60%"  stopColor="#facc15" stopOpacity="0.30"/>
          <stop offset="100%" stopColor="#facc15" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="precBad" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#ef4444" stopOpacity="0.85"/>
          <stop offset="60%"  stopColor="#ef4444" stopOpacity="0.30"/>
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0"/>
        </radialGradient>
      </defs>

      {/* Blobs */}
      <g style={{ mixBlendMode: 'screen' }}>
        {kicks.map((k, i) => {
          const cx = (k.x/100)*FIELD_W;
          const cy = (k.y/100)*FIELD_H;
          let fill;
          if (mode === 'heat') {
            fill = 'url(#heatBlob)';
          } else {
            const t = k.made + k.missed;
            const acc = t ? k.made / t : 0;
            fill = acc >= 0.7 ? 'url(#precGood)' : acc >= 0.5 ? 'url(#precMid)' : 'url(#precBad)';
          }
          return <circle key={i} cx={cx} cy={cy} r={blobR} fill={fill}/>;
        })}
      </g>

      {/* Marcadores individuales */}
      <g>
        {kicks.map((k, i) => {
          const cx = (k.x/100)*FIELD_W;
          const cy = (k.y/100)*FIELD_H;
          const t = k.made + k.missed;
          const acc = t ? k.made / t : 0;
          const color = !t ? '#9ca3af' : acc >= 0.7 ? '#22c55e' : acc >= 0.5 ? '#facc15' : '#ef4444';
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="1.6" fill={color} stroke="#fff" strokeWidth="0.45"/>
            </g>
          );
        })}
      </g>
    </RugbyField>
  );
}
