// Downloads the occupancy calendar of Chata Zlatěnka from e-chalupy.cz
// (separately for entrance A and B) and writes it to js/obsazenost.js,
// which the website's calendar reads.
//
// Run: node scripts/sync-obsazenost.mjs   (Node 18+)
// Runs automatically every hour via .github/workflows/site.yml.

import { readFile, writeFile } from 'node:fs/promises';

const OBJECT_ID = 5878;                // Chata Zlatěnka on e-chalupy.cz
const UNITS = { A: 269, B: 270 };     // e-chalupy unit ids: Vchod A, Vchod B
const MONTHS = 18;                     // how many months ahead to sync
const OUT = new URL('../js/obsazenost.js', import.meta.url);

const CZ_MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen',
  'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];

const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

async function fetchUnit(unitId) {
  const url = `https://obsazenost.e-chalupy.cz/kalendar.php?id=${OBJECT_ID}&idJednotky=${unitId}&pocetMesicu=${MONTHS}&jazyk=cz`;
  const res = await fetch(url, { headers: { 'User-Agent': 'chata-zlatenka-website-sync' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

// Returns the set of booked nights (ISO date of the evening the night starts).
function parseNights(html) {
  const nights = new Set();
  const re = /month-name['"][^>]*>\s*([^\s<]+)\s+(\d{4})|<td\s+class=['"]([^'"]*)['"][^>]*>\s*(\d{1,2})\s*</gi;
  let year = null, month = null, months = 0, m;
  while ((m = re.exec(html))) {
    if (m[1]) {
      month = CZ_MONTHS.indexOf(m[1].toLowerCase());
      year = +m[2];
      if (month < 0) throw new Error(`Unknown month name "${m[1]}"`);
      months++;
      continue;
    }
    if (month === null) continue;
    const cls = ` ${m[3].toLowerCase()} `;
    if (cls.includes('day-shdw') || cls.includes('day-free')) continue;
    if (!cls.includes('day-full') && !cls.includes('day-half')) continue;
    const day = +m[4];
    const arrival = / (z|zo) /.test(cls);    // booked from this evening
    const departure = / (k|ko) /.test(cls);  // booked until this morning
    if (!departure) nights.add(iso(year, month, day));
    if (!arrival) nights.add(iso(year, month, day - 1));
  }
  if (months === 0) throw new Error('No months found in the e-chalupy response – page format changed?');
  return nights;
}

// Turns a set of nights into stays { od: arrival, do: departure }.
function toStays(nights, vchod) {
  const sorted = [...nights].sort();
  const stays = [];
  for (const n of sorted) {
    const next = new Date(n + 'T00:00:00Z');
    next.setUTCDate(next.getUTCDate() + 1);
    const nextIso = next.toISOString().slice(0, 10);
    const last = stays[stays.length - 1];
    if (last && last.do === n) last.do = nextIso;
    else stays.push({ od: n, do: nextIso, vchod });
  }
  return stays;
}

async function main() {
  const stays = [];
  for (const [vchod, unitId] of Object.entries(UNITS)) {
    stays.push(...toStays(parseNights(await fetchUnit(unitId)), vchod));
  }
  stays.sort((a, b) => a.od.localeCompare(b.od) || a.vchod.localeCompare(b.vchod));
  const data = JSON.stringify(stays, null, 1).replace(/\n\s*/g, ' ').replace(/\}, \{/g, '},\n  {');

  let previous = '';
  try { previous = await readFile(OUT, 'utf8'); } catch { /* first run */ }
  if (previous.includes(data)) {
    console.log(`No change (${stays.length} stays).`);
    return;
  }

  const file = `// GENERATED FILE – do not edit by hand.
// Occupancy is copied from e-chalupy.cz (object ${OBJECT_ID}) by scripts/sync-obsazenost.mjs.
// To change bookings, edit them in the e-chalupy.cz client section.
window.OBSAZENOST_AKTUALIZACE = ${JSON.stringify(new Date().toISOString())};
window.OBSAZENOST_MESICU = ${MONTHS};
window.OBSAZENOST = ${data};
`;
  await writeFile(OUT, file);
  console.log(`Updated js/obsazenost.js (${stays.length} stays).`);
}

main().catch((err) => {
  // Never break the site deploy because e-chalupy is down: keep the last data.
  console.error('Occupancy sync failed, keeping previous data:', err.message);
  if (process.env.GITHUB_ACTIONS) console.log(`::warning::Occupancy sync failed: ${err.message}`);
});
