// Odabir objekta na karti: prelaz mišem ga zaokruži, klik otvori karticu. Karta su gotove slike, pa se
// obris crta preko njih iz tlocrta i visine objekta (public/mapa/objekti.json), u bilo kojem uglu.
import { IKONE } from './ikone';
import { fotografijeMjesta } from './fotografije-mjesta';
import { jezik, naziv as nazivEn, vrsta as vrstaEn, opis as opisEn, potpis as potpisEn, tekst } from './jezik';

type Vektor = [number, number, number];
type Dio = { p: [number, number, number?][]; z: number; v: number }; // Tlocrt s neobaveznom visinom terena po tački.
export type Objekat = { id: string; naziv: string; vrsta: string; opis?: string; pretraga?: string; slika?: string; autor?: string; veza?: string; dijelovi: Dio[] };
export type Prikaz = {
  naEkran: (t: Vektor) => [number, number];
  desno: Vektor; gore: Vektor;
  mpp: number;   // metara po pikselu ekrana
};

const NAJDALJE = 2.0;   // dalje od ovoga objekti su presitni za odabir
const SVG = 'http://www.w3.org/2000/svg';
type Ploha = [number, number][];

// plohe prizme na ekranu: krov, tlo i sve stranice; njihova unija je obris objekta
function plohe(o: Objekat, s: Prikaz): Ploha[] {
  const out: Ploha[] = [];
  for (const d of o.dijelovi) {
    if (d.z === d.v) {
      out.push(d.p.map(([x, y, visina = d.z]) => s.naEkran([x, y, visina])));
      continue;
    }
    const dolje = d.p.map(([x, y]) => s.naEkran([x, y, d.z])), gore = d.p.map(([x, y]) => s.naEkran([x, y, d.v]));
    out.push(gore, dolje);
    for (let i = 0; i < d.p.length; i++) {
      const j = (i + 1) % d.p.length;
      out.push([dolje[i], dolje[j], gore[j], gore[i]]);
    }
  }
  return out;
}

const smjer = (p: Ploha) => p.reduce((a, [x, y], i) => { const [nx, ny] = p[(i + 1) % p.length]; return a + x * ny - nx * y; }, 0);

function unutra(p: Ploha, x: number, y: number) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[i], [bx, by] = p[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
  }
  return r;
}

// ko je pod pokazivačem: zgrada ima prednost pred plohom (park, stadion), a bliža kameri pred daljom
function pod(objekti: Objekat[], s: Prikaz, x: number, y: number): Objekat | null {
  const d = s.desno, g = s.gore;
  const kKameri: Vektor = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]];
  let naj: Objekat | null = null, najbolje = -Infinity;
  for (const o of objekti) {
    if (!plohe(o, s).some((p) => unutra(p, x, y))) continue;
    const prvi = o.dijelovi[0], n = prvi.p.length;
    const cx = prvi.p.reduce((a, q) => a + q[0], 0) / n, cy = prvi.p.reduce((a, q) => a + q[1], 0) / n;
    const ocjena = (prvi.v - prvi.z > 1 ? 1e6 : o.vrsta === 'Jezero' ? 1e5 : 0)
      + cx * kKameri[0] + cy * kKameri[1] + prvi.v * kKameri[2];
    if (ocjena > najbolje) { naj = o; najbolje = ocjena; }
  }
  return naj;
}

export function postaviOdabir(korijen: HTMLElement, objekti: Objekat[], prikaz: () => Prikaz | null, kadSeOtvori: () => void) {
  // obris: debela crta oko svih ploha, a maska briše sve unutar njih, pa ostane samo vanjski rub
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'kt-obris'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<defs><mask id="kt-vani" maskUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%"></mask></defs><path class="kt-ispuna"/><g mask="url(#kt-vani)"><path class="kt-sjenka"/><path class="kt-rub"/></g>';
  korijen.appendChild(svg);
  const maska = svg.querySelector('mask')!;
  const [ispuna, sjenka, rub] = ['.kt-ispuna', '.kt-sjenka', '.kt-rub'].map((k) => svg.querySelector<SVGPathElement>(k)!);
  maska.innerHTML = '<rect x="-5000" y="-5000" width="20000" height="20000" fill="#fff"/><path fill="#000"/>';
  const rupa = maska.querySelector('path')!;

  const natpis = document.createElement('div');
  natpis.className = 'kt-natpis'; natpis.hidden = true; natpis.innerHTML = '<b></b><small></small>';
  document.body.appendChild(natpis);

  const kartica = document.createElement('dialog');
  kartica.className = 'kt-kartica kt-kartica-papir'; kartica.hidden = true; kartica.setAttribute('aria-labelledby', 'kt-kartica-naslov');
  document.body.appendChild(kartica);

  let lebdi: Objekat | null = null, odabran: Objekat | null = null, mis: { x: number; y: number } | null = null, crtano = '';

  const element = (vrsta: string, klasa: string, tekst: string) => {
    const e = document.createElement(vrsta);
    e.className = klasa; e.textContent = tekst;
    return e;
  };
  function poveznica(klasa: string, tekst: string, adresa: string) {
    const a = element('a', klasa, tekst) as HTMLAnchorElement;
    a.href = adresa;
    if (adresa.startsWith('https://')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  }

  function otvori(o: Objekat | null, tiho = false) {
    if (o?.vrsta === 'Stambena zgrada') o = null;
    odabran = o; crtano = '';
    if (!o) {
      kartica.close();
      kartica.hidden = true;
      return;
    }
    const fotografija = fotografijeMjesta.get(o.id);
    const slikaMjesta = fotografija?.url ?? (fotografija?.fajl ? '/photos/' + fotografija.fajl : o.slika);
    natpis.hidden = true;

    const zatvori = document.createElement('button');
    zatvori.type = 'button';
    zatvori.className = 'kt-zatvori';
    zatvori.innerHTML = IKONE.zatvori;
    zatvori.firstElementChild?.setAttribute('aria-hidden', 'true');
    zatvori.setAttribute('aria-label', tekst('map3d.close'));
    zatvori.onclick = () => otvori(null);

    const zaglavlje = document.createElement('header');
    zaglavlje.className = 'kt-kartica-zaglavlje';
    const nazivO = nazivEn(o.naziv), vrstaO = vrstaEn(o.vrsta), opisO = opisEn(o.id, o.naziv, o.opis);
    const naslov = element('h2', '', nazivO);
    naslov.id = 'kt-kartica-naslov';
    const sadrzaj = document.createElement('div');
    sadrzaj.className = 'kt-kartica-sadrzaj';
    sadrzaj.append(zaglavlje);
    const dijelovi: HTMLElement[] = [sadrzaj];
    if (vrstaO === nazivO) zaglavlje.append(naslov);
    else {
      zaglavlje.append(element('p', 'kt-vrsta', vrstaO));
      sadrzaj.append(naslov);
    }
    zaglavlje.append(zatvori);

    if (slikaMjesta) {
      const okvir = document.createElement('figure');
      okvir.className = 'kt-kartica-fotografija';
      const slika = document.createElement('img');
      slika.alt = nazivO;
      slika.decoding = 'async';
      if (fotografija?.url) slika.referrerPolicy = 'no-referrer';
      slika.addEventListener('error', () => okvir.remove(), { once: true });
      slika.src = slikaMjesta;
      okvir.append(slika);
      const potpis = potpisEn(fotografija?.potpis || o.autor || '');
      if (potpis) {
        const opisSlike = document.createElement('figcaption');
        if (fotografija?.izvor) opisSlike.append(poveznica('', potpis, fotografija.izvor));
        else opisSlike.textContent = potpis;
        if (fotografija?.licenca) opisSlike.append(' · ', poveznica('', tekst('map3d.licence'), fotografija.licenca));
        okvir.append(opisSlike);
      }
      dijelovi.push(okvir);
    }
    if (opisO) sadrzaj.append(element('p', 'kt-opis', opisO));
    if (fotografija?.mjesto) {
      sadrzaj.append(poveznica('kt-veza', tekst('map3d.more'), '/place?slug=' + encodeURIComponent(fotografija.mjesto) + (jezik() !== 'bs' ? '&lang=' + jezik() : '')));
    } else if (o.veza && /^https:\/\//.test(o.veza)) {
      sadrzaj.append(poveznica('kt-veza', tekst('map3d.more'), o.veza));
    }

    kartica.replaceChildren(...dijelovi);
    kartica.scrollTop = 0;
    kartica.hidden = false;
    if (!kartica.open) kartica.show();
    if (!tiho) kadSeOtvori();
  }

  function crtaj() {
    requestAnimationFrame(crtaj);
    const s = prikaz();
    if (!s) { lebdi = null; }
    else if (mis) lebdi = s.mpp < NAJDALJE ? pod(objekti, s, mis.x, mis.y) : null;
    korijen.classList.toggle('kt-ruka', !!lebdi);
    const cilj = s ? lebdi ?? (odabran?.dijelovi.length ? odabran : null) : null;
    svg.style.display = cilj ? '' : 'none';
    natpis.hidden = !(s && lebdi && mis && lebdi !== odabran);
    if (!natpis.hidden) {
      natpis.querySelector('b')!.textContent = nazivEn(lebdi!.naziv);
      const vrsta = natpis.querySelector('small')!;
      vrsta.hidden = lebdi!.naziv === lebdi!.vrsta;
      vrsta.textContent = vrstaEn(lebdi!.vrsta);
      natpis.style.transform = `translate(${mis!.x + 16}px, ${mis!.y + 16}px)`;
    }
    if (!cilj) return;
    // sve plohe u istom smjeru, da se preklopljene ne ponište
    const d = plohe(cilj, s!).map((p) => `M${(smjer(p) < 0 ? [...p].reverse() : p).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`).join('');
    if (d === crtano) return;
    crtano = d;
    for (const e of [ispuna, sjenka, rub, rupa]) e.setAttribute('d', d);
  }
  requestAnimationFrame(crtaj);

  korijen.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = korijen.getBoundingClientRect();
    mis = e.buttons ? null : { x: e.clientX - r.left, y: e.clientY - r.top };
    if (!mis) lebdi = null;
  });
  korijen.addEventListener('pointerleave', () => { mis = null; lebdi = null; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && kartica.open) otvori(null); });

  return {
    otvori,
    // promjena jezika: otvorena kartica se ponovo napiše na novom jeziku
    osvjezi: () => { if (odabran) otvori(odabran, true); },
    po: (oznaka: string) => objekti.find((o) => o.id === oznaka || o.pretraga === oznaka || o.naziv === oznaka) ?? null,
    klik: (x: number, y: number) => {
      const s = prikaz();
      otvori(s && s.mpp < NAJDALJE ? pod(objekti, s, x, y) : null);
    },
  };
}
