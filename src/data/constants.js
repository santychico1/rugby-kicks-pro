// Cada club tiene dos colores oficiales (color = primario, color2 = secundario)
// y un color de texto/acento que contraste bien sobre la mezcla.
export const CLUBS = [
  { id: 'TRC', name: 'Tucumán Rugby',       short: 'TRC', color: '#0a7a3a', color2: '#000000', accent: '#ffffff' },
  { id: 'URC', name: 'Universitario',       short: 'URC', color: '#0a3d62', color2: '#9ca3af', accent: '#ffffff' },
  { id: 'NYG', name: 'Natación y Gimnasia', short: 'N&G', color: '#0a3d62', color2: '#d62828', accent: '#ffffff' },
  { id: 'LTC', name: 'Lawn Tennis',         short: 'LTC', color: '#0a3d62', color2: '#f1c40f', accent: '#ffffff' },
  { id: 'CAR', name: 'Cardenales',          short: 'CAR', color: '#c0392b', color2: '#000000', accent: '#f1c40f' },
  { id: 'LTR', name: 'Los Tarcos',          short: 'LTR', color: '#c0392b', color2: '#ffffff', accent: '#ffffff' },
  { id: 'HUI', name: 'Huirapuca',           short: 'HUI', color: '#16a34a', color2: '#c0392b', accent: '#ffffff' },
  { id: 'JCT', name: 'Jockey Club',         short: 'JCT', color: '#5b1a1f', color2: '#0a3d62', accent: '#ffffff' },
  { id: 'COR', name: 'Corsarios',           short: 'COR', color: '#000000', color2: '#ffffff', accent: '#ffffff' },
  { id: 'LIN', name: 'Lince',               short: 'LIN', color: '#6b7280', color2: '#c0392b', accent: '#ffffff' },
  { id: 'BHO', name: 'Bajo Hondo',          short: 'BHO', color: '#000000', color2: '#ff7a2b', accent: '#ffffff' },
  { id: 'SMA', name: 'San Martín',          short: 'SMA', color: '#c0392b', color2: '#ffffff', accent: '#ffffff' },
];

export const POSITIONS = [
  'Medio Scrum', 'Apertura', 'Wing', 'Centro', 'Full back',
];

export const DIVISIONS = [
  'M14', 'M15', 'M16', 'M17', 'M18',
  'Pre-Intermedia', 'Intermedia', 'Primera',
];

export const KICK_ZONES = (() => {
  const cols = 3, rows = 4;
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out.push({ id: `${r}-${c}`, row: r, col: c });
    }
  }
  return out;
})();
