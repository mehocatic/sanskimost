// Ekran učitavanja: oblaci i kratke rečenice preko karte dok se ne učitaju prve pločice.
// Nema umjetnog čekanja: čim je karta spremna, oblaci se razmaknu.
import './ucitavanje.css';
import { tekst } from './jezik';

const RECENICA = 11;        // ključevi map3d.load.1 ... map3d.load.11 u i18n/*.js
const SVAKIH_MS = 1700;

export function postaviUcitavanje() {
  const ekran = document.getElementById('kt-ucitavanje');
  const red = ekran?.querySelector<HTMLElement>('.kt-u-red span');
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
  const napisi = () => { red.textContent = tekst(`map3d.load.${trenutna}`) || red.textContent; };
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
