/* Nächster Pokerabend: Termin und Zusagen stehen in pokerabend.json.
   datum: JJJJ-MM-TT, oder "" solange kein Termin feststeht
   zusagen: Anzahl als Zahl, oder null zum Ausblenden */
const MAX_PLAETZE = 24;
const PLAETZE_OHNE_TERMIN = 8;

const zweistellig = (n) => String(n).padStart(2, '0');

const leseDatum = (wert) => {
  if (wert == null || wert === '') return null;
  const [, y, mo, d] = (/^(\d{4})-(\d{2})-(\d{2})$/.exec(wert) || []).map(Number);
  const tag = new Date(y, mo - 1, d);
  if (tag.getMonth() === mo - 1 && tag.getDate() === d) return { y, mo, d };
  console.warn('pokerabend.json: ungültiges datum', wert);
  return null;
};

const leseZeit = (wert, standard) => {
  const [, h, m] = (/^(\d{1,2}):(\d{2})$/.exec(wert) || []).map(Number);
  if (h < 24 && m < 60) return `${zweistellig(h)}:${zweistellig(m)}`;
  if (wert) console.warn('pokerabend.json: ungültige Uhrzeit', wert);
  return standard;
};

const leseZusagen = (wert) => {
  if (wert == null || wert === '') return null;
  const zahl = Number(wert);
  if (Number.isInteger(zahl) && zahl >= 0) return zahl;
  console.warn('pokerabend.json: ungültige zusagen', wert);
  return null;
};

const zeigePlaetze = (gewuenscht) => {
  const plaetze = document.getElementById('abend-seats');
  const anzahl = Math.min(gewuenscht, MAX_PLAETZE);
  plaetze.style.setProperty('--n', anzahl);
  for (let i = 0; i < anzahl; i++) {
    const platz = document.createElement('i');
    platz.style.setProperty('--i', i);
    plaetze.append(platz);
  }
};

const zeigeHinweis = (text) => {
  const wann = document.getElementById('abend-wann');
  wann.textContent = text;
  wann.classList.add('hinweis');
  document.getElementById('abend-zusagen').hidden = true;
  document.getElementById('abend-ics').hidden = true;
  zeigePlaetze(PLAETZE_OHNE_TERMIN);
};

const zeigeZusagen = (zusagen) => {
  const zeile = document.getElementById('abend-zusagen');
  zeile.hidden = zusagen === null;
  if (!zusagen) {
    zeile.querySelector('span').textContent = 'Noch keine Zusagen';
    return;
  }
  zeile.querySelector('span').innerHTML = `Bisher <b>${zusagen}</b> ${zusagen === 1 ? 'Zusage' : 'Zusagen'}`;
  zeigePlaetze(zusagen);
};

const zeigeAbend = (config) => {
  const termin = leseDatum(config.datum);
  if (!termin || new Date(termin.y, termin.mo - 1, termin.d + 1) <= new Date()) {
    zeigeHinweis('Termin steht noch nicht fest');
    return;
  }

  const { y, mo, d } = termin;
  const { datum } = config;
  const start = leseZeit(config.start, '18:00');
  const ende = leseZeit(config.ende, '22:00');
  /* Ende nach Mitternacht liegt am Folgetag */
  const endeDatum = ende > start ? datum : new Date(Date.UTC(y, mo - 1, d + 1)).toISOString().slice(0, 10);

  const [sh, sm] = start.split(':').map(Number);
  const datumText = new Date(y, mo - 1, d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('abend-wann').innerHTML = `${datumText}<br>${sm ? `${sh}:${zweistellig(sm)}` : sh} Uhr`;
  zeigeZusagen(leseZusagen(config.zusagen));

  const stamp = (zeit, tag) => tag.replaceAll('-', '') + 'T' + zeit.replace(':', '') + '00';
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//All-Inn Passau//Pokerabend//DE',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:pokerabend-${datum}@poker-passau.de`,
    `DTSTAMP:${now}`,
    `DTSTART;TZID=Europe/Berlin:${stamp(start, datum)}`,
    `DTEND;TZID=Europe/Berlin:${stamp(ende, endeDatum)}`,
    'SUMMARY:Pokerabend · All-Inn Passau',
    'DESCRIPTION:Entspannte Pokerrunde mit Spielgeld. Der Ort wird in der WhatsApp-Gruppe angekündigt.',
    'LOCATION:Passau\\, Ort folgt in der WhatsApp-Gruppe',
    'URL:https://poker-passau.de/pokerabend',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  document.getElementById('abend-ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n') + '\r\n');

  /* Berliner UTC-Offset an dem Tag (+01:00 oder +02:00) */
  const offset = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', timeZoneName: 'longOffset' })
    .formatToParts(new Date(Date.UTC(y, mo - 1, d, 12)))
    .find((p) => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00';

  const ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: 'Pokerabend · All-Inn Passau',
    description: 'Entspannte Pokerrunde mit Spielgeld in Passau. Anfänger bis Profi willkommen.',
    startDate: `${datum}T${start}:00${offset}`,
    endDate: `${endeDatum}T${ende}:00${offset}`,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    isAccessibleForFree: true,
    inLanguage: 'de-DE',
    url: 'https://poker-passau.de/pokerabend',
    image: 'https://poker-passau.de/og-image.png',
    location: {
      '@type': 'Place',
      name: 'Passau',
      address: { '@type': 'PostalAddress', addressLocality: 'Passau', addressCountry: 'DE' },
    },
    organizer: { '@type': 'Organization', name: 'All-Inn Passau', url: 'https://poker-passau.de/', email: 'hallo@poker-passau.de' },
  });
  document.head.append(ld);
};

const ladeAbend = async () => {
  try {
    const antwort = await fetch('pokerabend.json', { cache: 'no-cache' });
    if (!antwort.ok) throw new Error(`pokerabend.json: HTTP ${antwort.status}`);
    const config = await antwort.json();
    if (!config || typeof config !== 'object') throw new Error('pokerabend.json: kein Objekt');
    zeigeAbend(config);
  } catch (fehler) {
    console.error(fehler);
    zeigeHinweis('Der nächste Termin steht noch nicht fest.');
  }
  document.getElementById('abend-table').classList.remove('laedt');
};
ladeAbend();
