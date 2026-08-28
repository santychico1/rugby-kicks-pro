import { CLUBS, POSITIONS, DIVISIONS } from './constants.js';

const NAMES = ['Mateo','Bautista','Tomás','Juan','Lautaro','Facundo','Joaquín','Benjamín','Valentín','Felipe'];
const LAST  = ['Pérez','González','Romero','Suárez','Fernández','Castro','Vega','Molina','Acosta','Quiroga'];

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export function generateMockKickers(clubId, n = 8) {
  return Array.from({ length: n }, (_, i) => {
    const made = 5 + Math.floor(Math.random() * 30);
    const missed = 2 + Math.floor(Math.random() * 20);
    return {
      uid: `mock-${clubId}-${i}`,
      firstName: rand(NAMES),
      lastName: rand(LAST),
      position: rand(POSITIONS),
      division: rand(DIVISIONS),
      clubId,
      made,
      missed,
      total: made + missed,
      accuracy: made / (made + missed),
    };
  });
}

export function getClub(clubId) {
  return CLUBS.find(c => c.id === clubId) || CLUBS[0];
}
