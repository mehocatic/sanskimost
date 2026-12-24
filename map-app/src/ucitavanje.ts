// Ekran učitavanja: oblaci i kratke rečenice preko karte dok se ne učitaju prve pločice.
// Nema umjetnog čekanja: čim je karta spremna, oblaci se razmaknu.
import './ucitavanje.css';
import { jezik, tekst } from './jezik';

const RECENICA = 11;        // ključevi map3d.load.1 ... map3d.load.11 u i18n/*.js
const SVAKIH_MS = 1700;
// Isti tekstovi kao u i18n/*.js, za preglednik koji još drži stariju kopiju tih fajlova (keš do 4 sata).
const REZERVA = {
  bs: ['Karta se učitava', 'Puštanje vode u Sanu…', 'Postavljanje kamena na Stari grad Kamengrad…', 'Gradnja 27.537 zgrada…',
    'Polaganje 1.629 km puteva…', 'Punjenje 51 jezera…', 'Provođenje 185 km rijeka kroz doline…', 'Sađenje oko 18,5 miliona stabala…',
    'Paljenje 614 uličnih svjetiljki…', 'Podizanje munare Hamza-begove džamije…', 'Puštanje vode niz vodopad Blihe…', 'Razvlačenje 955 km² općine…'],
  en: ['The map is loading', 'Letting the water into the Sana…', 'Laying the stones of Kamengrad Fortress…', 'Building 27,537 buildings…',
    'Laying 1,629 km of roads…', 'Filling 51 lakes…', 'Guiding 185 km of rivers through the valleys…', 'Planting about 18.5 million trees…',
    'Switching on 614 street lights…', 'Raising the minaret of the Hamzibeg Mosque…', 'Starting the Bliha Waterfall…', 'Unrolling 955 km² of the municipality…'],
  de: ['Die Karte wird geladen', 'Das Wasser wird in die Sana gelassen…', 'Die Steine der Burg Kamengrad werden gesetzt…', '27.537 Gebäude werden gebaut…',
    '1.629 km Straßen werden verlegt…', '51 Seen werden gefüllt…', '185 km Flüsse werden durch die Täler geführt…', 'Etwa 18,5 Millionen Bäume werden gepflanzt…',
    '614 Straßenlaternen werden eingeschaltet…', 'Das Minarett der Hamzibeg-Moschee wird errichtet…', 'Der Bliha-Wasserfall wird angestellt…', '955 km² Gemeinde werden ausgerollt…'],
};
// n = 0 je natpis za čitače ekrana, 1 ... RECENICA su rečenice
const recenica = (n: number) => tekst(n ? `map3d.load.${n}` : 'map3d.loading') || REZERVA[jezik()][n];

export function postaviUcitavanje() {
  const ekran = document.getElementById('kt-ucitavanje');
  const red = ekran?.querySelector<HTMLElement>('.kt-u-red span');
  const natpis = ekran?.querySelector<HTMLElement>('.kt-u-skriveno');
  if (!ekran || !red || getComputedStyle(ekran).display === 'none') {
    ekran?.remove();
    return { gotovo: () => {} };
  }
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // prva rečenica (Sana) je već u HTML-u, ostale idu nasumičnim redom, pa je svaki posjet malo drugačiji
  const redoslijed = Array.from({ length: RECENICA - 1 }, (_, n) => n + 2);
  for (let n = redoslijed.length - 1; n > 0; n--) {
    const k = Math.floor(Math.random() * (n + 1));
    [redoslijed[n], redoslijed[k]] = [redoslijed[k], redoslijed[n]];
  }
  let trenutna = 1, korak = 0;
  const napisi = () => {
    red.textContent = recenica(trenutna);
    if (natpis) natpis.textContent = recenica(0);
  };
  napisi();
  const sljedeca = () => {
    trenutna = redoslijed[korak++ % redoslijed.length];
    if (mirno || !red.animate) { napisi(); return; }
    red.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 200, easing: 'ease-in' })
      .onfinish = () => {
        napisi();
        red.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      };
  };
  const sat = window.setInterval(sljedeca, SVAKIH_MS);
  addEventListener('langchange', napisi);

  let zavrseno = false;
  return {
    gotovo() {
      if (zavrseno) return;
      zavrseno = true;
      clearInterval(sat);
      removeEventListener('langchange', napisi);
      document.getElementById('kt-karta')?.removeAttribute('aria-busy');
      ekran.classList.add('kt-razilazi');
      window.setTimeout(() => ekran.remove(), mirno ? 600 : 1700);
    },
  };
}
