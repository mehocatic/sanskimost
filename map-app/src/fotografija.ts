// Fotografija karte: kadar sa ekrana postane slika za Story (9:16), objavu (4:5) ili kvadrat (1:1),
// s natpisom (mjesto, adresa sajta i autor), pa se može podijeliti, sačuvati ili poslati kao link na isti kadar.
// Slika se ne reže iz ekrana: isti slojevi se otvore u skrivenom pregledniku veličine slike, pa je oštra i na
// širokom ekranu, gdje bi uski Story kadar inače imao premalo piksela.
import OpenSeadragon from 'openseadragon';
import { IKONE } from './ikone';
import { poJeziku, tekst } from './jezik';

export type Format = { id: 'story' | 'post' | 'kvadrat'; sirina: number; visina: number };
export const FORMATI: Format[] = [
  { id: 'story', sirina: 1080, visina: 1920 },
  { id: 'post', sirina: 1080, visina: 1350 },
  { id: 'kvadrat', sirina: 1080, visina: 1080 },
];
const OMJER: Record<Format['id'], string> = { story: '9:16', post: '4:5', kvadrat: '1:1' };
const CEKANJE_PLOCICA = 15000;

export type Kadar = {
  viewer: any;
  crossOrigin: string | false;
  pozadina: string;         // boja tla ispod pločica (dan, noć, snijeg)
  noc: boolean;
  naslov: string;           // npr. "Hrustovo" ili "Sanski Most"
  podnaslov: string;        // npr. "Sanski Most · 3D mapa"
  link: string;             // adresa istog kadra
};

// tekst sučelja; dok preglednik ima stari i18n fajl u kešu (do 4 h), vrijedi tekst iz koda
const t = (kljuc: string, bs: string, en: string, de: string) => tekst(kljuc) || poJeziku(bs, en, de);
const T = {
  dugme: () => t('map3d.photo', 'Fotografija kadra', 'Photo of this view', 'Foto dieser Ansicht'),
  naslov: () => t('map3d.share.title', 'Podijeli', 'Share', 'Teilen'),
  format: () => t('map3d.share.format', 'Format slike', 'Image format', 'Bildformat'),
  story: () => 'Story',
  post: () => t('map3d.share.post', 'Objava', 'Post', 'Beitrag'),
  kvadrat: () => t('map3d.share.square', 'Kvadrat', 'Square', 'Quadrat'),
  podijeli: () => t('map3d.share.share', 'Podijeli', 'Share', 'Teilen'),
  sacuvaj: () => t('map3d.share.save', 'Sačuvaj', 'Save', 'Speichern'),
  kopiraj: () => t('map3d.share.copy', 'Kopiraj link', 'Copy link', 'Link kopieren'),
  kopirano: () => t('map3d.share.copied', 'Link je kopiran', 'Link copied', 'Link kopiert'),
  pravim: () => t('map3d.share.making', 'Pravim sliku…', 'Making the image…', 'Das Bild wird erstellt…'),
  greska: () => t('map3d.share.failed', 'Slika se nije napravila. Pokušajte ponovo.', 'The image could not be made. Please try again.', 'Das Bild konnte nicht erstellt werden. Bitte versuchen Sie es noch einmal.'),
  pregled: () => t('map3d.share.preview', 'Pregled slike', 'Image preview', 'Bildvorschau'),
  autor: () => t('map3d.share.author', 'Autor: Meho Ćatić', 'Author: Meho Ćatić', 'Autor: Meho Ćatić'),
  tekst: () => t('map3d.share.text', '3D mapa Sanskog Mosta', '3D map of Sanski Most', '3D-Karte von Sanski Most'),
  zatvori: () => tekst('map3d.close') || poJeziku('Zatvori', 'Close', 'Schließen'),
};
const ADRESA_SAJTA = 'hellosanskimost.com/3d-mapa';

const sviSlojevi = (v: any) => Array.from({ length: v.world.getItemCount() }, (_, n) => v.world.getItemAt(n));
const cekajSliku = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

// dio ekrana koji slika pokazuje: najveći pravougaonik zadanog omjera u sredini, u koordinatama preglednika
export function okvirKadra(viewer: any, f: Format) {
  const b = viewer.viewport.getBounds(true), omjer = f.sirina / f.visina;
  const w = Math.min(b.width, b.height * omjer), h = w / omjer;
  return new OpenSeadragon.Rect(b.x + (b.width - w) / 2, b.y + (b.height - h) / 2, w, h);
}

// isti slojevi u skrivenom pregledniku tačne veličine slike; vraća platno sa samom kartom
async function snimiKartu(k: Kadar, f: Format): Promise<HTMLCanvasElement> {
  const gustoca = window.devicePixelRatio || 1;   // OpenSeadragon platnu daje toliko piksela po CSS pikselu
  const kutija = document.createElement('div');
  kutija.setAttribute('aria-hidden', 'true');
  kutija.style.cssText = `position:fixed;left:-30000px;top:0;width:${f.sirina / gustoca}px;height:${f.visina / gustoca}px;pointer-events:none`;
  document.body.appendChild(kutija);
  const pomocni = OpenSeadragon({
    element: kutija, drawer: 'canvas', crossOriginPolicy: k.crossOrigin,
    showNavigationControl: false, mouseNavEnabled: false, keyboardNavEnabled: false,
    immediateRender: true, blendTime: 0, animationTime: 0, alwaysBlend: false,
    visibilityRatio: 0, constrainDuringPan: false, minZoomImageRatio: 0, maxZoomPixelRatio: 64,
    imageLoaderLimit: 12, maxTilesPerFrame: 24,
  });
  try {
    // slojevi istim redom, na istim mjestima i s istom providnošću
    for (const s of sviSlojevi(k.viewer)) {
      const r = s.getBounds();
      await new Promise<void>((gotovo, greska) => pomocni.addTiledImage({
        tileSource: s.source, x: r.x, y: r.y, width: r.width, opacity: s.getOpacity(), clip: s.getClip?.() ?? undefined,
        success: () => gotovo(), error: () => greska(new Error('sloj')),
      }));
    }
    const okvir = okvirKadra(k.viewer, f);
    pomocni.viewport.fitBounds(okvir, true);
    pomocni.forceRedraw();
    // čeka se samo na slojeve koji su u kadru; ostali nikad ne dobiju pločice
    const uKadru = sviSlojevi(pomocni).filter((s: any) => s.getBounds().intersection(okvir));
    const od = performance.now();
    // gotovo kad su svi slojevi u kadru učitani, ili kad poslije prvih pločica 1,5 s ne stigne nijedna nova
    // (sloj koji je u kadru samo rubom ponekad nikad ne javi da je gotov)
    let zadnja = 0;
    pomocni.addHandler('tile-loaded', () => { zadnja = performance.now(); });
    // prije prve pločice slojevi znaju javiti da su učitani, pa se to ne računa
    while (!zadnja || !uKadru.every((s: any) => s.getFullyLoaded())) {
      const sada = performance.now();
      if (sada - od > CEKANJE_PLOCICA) break;   // spora veza: slika s onim što je stiglo
      if (zadnja && sada - zadnja > 1500) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    pomocni.forceRedraw();
    await cekajSliku();
    const izvor: HTMLCanvasElement = pomocni.drawer.canvas;
    const platno = document.createElement('canvas');
    platno.width = f.sirina; platno.height = f.visina;
    const ctx = platno.getContext('2d')!;
    ctx.fillStyle = k.pozadina; ctx.fillRect(0, 0, f.sirina, f.visina);
    ctx.drawImage(izvor, 0, 0, f.sirina, f.visina);
    return platno;
  } finally {
    pomocni.destroy();
    kutija.remove();
  }
}

// natpis na slici: listić papira kao popis mjesta, s naslovom, podnaslovom, adresom sajta i autorom
async function natpis(platno: HTMLCanvasElement, k: Kadar) {
  await Promise.all(['600 60px "EB Garamond"', '500 20px Inter', '600 20px Inter'].map((f) => document.fonts.load(f).catch(() => null)));
  const ctx = platno.getContext('2d')!, W = platno.width, H = platno.height, s = W / 1080;
  const rub = 44 * s, unutra = 34 * s, margina = 18 * s;
  const naslovF = `600 ${82 * s}px "EB Garamond", Georgia, serif`, podF = `600 ${31 * s}px Inter, system-ui, sans-serif`;
  const autorF = `500 ${21 * s}px Inter, system-ui, sans-serif`;
  // licenca OpenStreetMapa traži navod i na slici; puni popis izvora je na samoj karti
  const autor = `${T.autor()} · © OpenStreetMap`;
  const adresaF = `600 ${22 * s}px Inter, system-ui, sans-serif`;
  const mjeri = (font: string, tekst: string) => { ctx.font = font; return ctx.measureText(tekst).width; };
  const sadrzaj = Math.max(mjeri(naslovF, k.naslov), mjeri(podF, k.podnaslov), mjeri(adresaF, ADRESA_SAJTA), mjeri(autorF, autor));
  const sirina = Math.min(W - 2 * rub, sadrzaj + margina + unutra * 1.8 + 4 * s);
  const visina = 292 * s, x = rub, y = H - rub - visina;

  // blaga sjena pri dnu da listić ne lebdi na šarenoj karti
  const sjena = ctx.createLinearGradient(0, H - 420 * s, 0, H);
  sjena.addColorStop(0, '#0000'); sjena.addColorStop(1, k.noc ? '#0008' : '#15120c40');
  ctx.fillStyle = sjena; ctx.fillRect(0, H - 420 * s, W, 420 * s);

  ctx.save();
  ctx.shadowColor = '#13120e55'; ctx.shadowBlur = 24 * s; ctx.shadowOffsetY = 6 * s;
  ctx.beginPath(); ctx.roundRect(x, y, sirina, visina, 6 * s);
  ctx.fillStyle = k.noc ? '#312b22' : '#f4ebd8'; ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1.5 * s; ctx.strokeStyle = k.noc ? '#8c785e' : '#bba484';
  ctx.beginPath(); ctx.roundRect(x, y, sirina, visina, 6 * s); ctx.stroke();
  // crvena margina kao na listu iz bilježnice
  ctx.fillStyle = k.noc ? '#e9968555' : '#9c3b2c66';
  ctx.fillRect(x + margina, y, 1.5 * s, visina);

  const tx = x + margina + unutra * 0.8, sirinaTeksta = sirina - (tx - x) - unutra * 0.6;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = k.noc ? '#faf0df' : '#30291f';
  ctx.font = naslovF; ctx.fillText(k.naslov, tx, y + 92 * s, sirinaTeksta);
  ctx.fillStyle = k.noc ? '#7fd6dc' : '#0f7a85';
  ctx.font = podF; ctx.fillText(k.podnaslov, tx, y + 144 * s, sirinaTeksta);
  // ispod crte adresa sajta, pa autor, svako u svom redu
  ctx.fillStyle = k.noc ? '#8c785e' : '#bba484'; ctx.fillRect(tx, y + 180 * s, sirina - (tx - x) - unutra * 0.8, 1.2 * s);
  ctx.fillStyle = k.noc ? '#faf0df' : '#30291f';
  ctx.font = adresaF; ctx.fillText(ADRESA_SAJTA, tx, y + 224 * s, sirinaTeksta);
  ctx.fillStyle = k.noc ? '#dccab0' : '#695846';
  ctx.font = autorF; ctx.fillText(autor, tx, y + 260 * s, sirinaTeksta);
}

export async function napraviSliku(k: Kadar, f: Format): Promise<Blob> {
  const platno = await snimiKartu(k, f);
  await natpis(platno, k);
  const blob = await new Promise<Blob | null>((r) => platno.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) throw new Error('slika');
  return blob;
}

// dugme u desnoj traci i prozor za dijeljenje
export function postaviFotografiju(dugme: HTMLButtonElement, kadar: () => Kadar | null) {
  const prozor = document.createElement('dialog');
  prozor.className = 'kt-dijeli';
  prozor.setAttribute('aria-labelledby', 'kt-dijeli-naslov');
  prozor.innerHTML = `<div class="kt-dijeli-sadrzaj">
    <div class="kt-dijeli-zaglavlje"><h2 id="kt-dijeli-naslov"></h2><button class="kt-zatvori"></button></div>
    <div class="kt-dijeli-pregled"><img alt="" hidden><p class="kt-dijeli-stanje" role="status"></p></div>
    <div class="kt-dijeli-formati" role="radiogroup">${FORMATI.map((f) => `<button role="radio" data-format="${f.id}"><span></span> <small>${OMJER[f.id]}</small></button>`).join('')}</div>
    <button class="kt-dijeli-glavno" data-radnja="podijeli"></button>
    <div class="kt-dijeli-red"><button data-radnja="sacuvaj"></button><button data-radnja="kopiraj"></button></div></div>`;
  document.body.appendChild(prozor);
  const $ = <T extends HTMLElement>(s: string) => prozor.querySelector<T>(s)!;
  const slika = $<HTMLImageElement>('img'), stanje = $('.kt-dijeli-stanje');
  const glavno = $<HTMLButtonElement>('.kt-dijeli-glavno'), sacuvaj = $<HTMLButtonElement>('[data-radnja=sacuvaj]');
  const kopiraj = $<HTMLButtonElement>('[data-radnja=kopiraj]');
  $('.kt-zatvori').innerHTML = IKONE.zatvori;

  let format: Format = FORMATI[0], trenutni: Kadar | null = null, redni = 0;
  const gotove = new Map<string, { blob: Blob; url: string }>();
  let vratiTekst = 0;

  const fajl = (b: Blob) => new File([b], `sanski-most-3d-mapa-${format.id}.jpg`, { type: 'image/jpeg' });
  // dijeljenje fajla nude uglavnom telefoni; bez njega je glavno dugme "Sačuvaj"
  const moze = (b?: Blob) => !!(navigator.canShare && navigator.canShare({ files: [fajl(b ?? new Blob([], { type: 'image/jpeg' }))] }));

  function napisi() {
    dugme.title = T.dugme(); dugme.setAttribute('aria-label', T.dugme());
    $('h2').textContent = T.naslov();
    $('.kt-zatvori').setAttribute('aria-label', T.zatvori());
    $('.kt-dijeli-formati').setAttribute('aria-label', T.format());
    prozor.querySelectorAll<HTMLButtonElement>('[data-format]').forEach((b) => {
      b.querySelector('span')!.textContent = T[b.dataset.format as Format['id']]();
      b.setAttribute('aria-checked', String(b.dataset.format === format.id));
    });
    const dijeli = moze();
    glavno.innerHTML = `${dijeli ? IKONE.podijeli : IKONE.sacuvaj}<span>${dijeli ? T.podijeli() : T.sacuvaj()}</span>`;
    glavno.dataset.radnja = dijeli ? 'podijeli' : 'sacuvaj';
    sacuvaj.hidden = !dijeli;
    sacuvaj.innerHTML = `${IKONE.sacuvaj}<span>${T.sacuvaj()}</span>`;
    if (!vratiTekst) kopiraj.innerHTML = `${IKONE.link}<span>${T.kopiraj()}</span>`;
    slika.alt = T.pregled();
  }

  async function pripremi() {
    const k = trenutni!, f = format, broj = ++redni;
    prozor.style.setProperty('--omjer', `${f.sirina} / ${f.visina}`);
    prozor.style.setProperty('--r', String(f.sirina / f.visina));
    const gotova = gotove.get(f.id);
    [glavno, sacuvaj].forEach((b) => (b.disabled = !gotova));
    if (gotova) { slika.src = gotova.url; slika.hidden = false; stanje.textContent = ''; return; }
    slika.hidden = true; stanje.textContent = T.pravim(); prozor.classList.add('kt-radi');
    try {
      const blob = await napraviSliku(k, f);
      const url = URL.createObjectURL(blob);
      gotove.set(f.id, { blob, url });
      if (broj !== redni || !prozor.open) return;
      slika.src = url; slika.hidden = false; stanje.textContent = '';
      [glavno, sacuvaj].forEach((b) => (b.disabled = false));
    } catch (e) {
      if (broj === redni) stanje.textContent = T.greska();
      console.error(e);
    } finally {
      if (broj === redni) prozor.classList.remove('kt-radi');
    }
  }

  function preuzmi() {
    const g = gotove.get(format.id);
    if (!g) return;
    const a = document.createElement('a');
    a.href = g.url; a.download = fajl(g.blob).name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  async function podijeli() {
    const g = gotove.get(format.id);
    if (!g || !trenutni) return;
    try {
      await navigator.share({ files: [fajl(g.blob)], title: T.tekst(), text: `${T.tekst()}: ${trenutni.link}` });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') preuzmi();
    }
  }

  async function kopirajLink() {
    if (!trenutni) return;
    try { await navigator.clipboard.writeText(trenutni.link); } catch {
      // stariji preglednici: privremeno polje i naredba kopiranja
      const p = document.createElement('textarea'); p.value = trenutni.link; prozor.appendChild(p); p.select();
      document.execCommand('copy'); p.remove();
    }
    kopiraj.innerHTML = `${IKONE.kvacica}<span>${T.kopirano()}</span>`;
    clearTimeout(vratiTekst);
    vratiTekst = window.setTimeout(() => { vratiTekst = 0; napisi(); }, 2000);
  }

  function zatvori() {
    prozor.close();
    redni++;
    gotove.forEach((g) => URL.revokeObjectURL(g.url)); gotove.clear();
    slika.removeAttribute('src');
    dugme.setAttribute('aria-expanded', 'false');
  }

  dugme.innerHTML = IKONE.kamera;
  dugme.setAttribute('aria-haspopup', 'dialog');
  dugme.setAttribute('aria-expanded', 'false');
  dugme.onclick = () => {
    if (prozor.open) { zatvori(); return; }
    trenutni = kadar();
    if (!trenutni) return;
    napisi();
    prozor.showModal();
    dugme.setAttribute('aria-expanded', 'true');
    pripremi();
  };
  prozor.querySelectorAll<HTMLButtonElement>('[data-format]').forEach((b) => {
    b.onclick = () => { format = FORMATI.find((f) => f.id === b.dataset.format)!; napisi(); pripremi(); };
  });
  glavno.onclick = () => (glavno.dataset.radnja === 'podijeli' ? podijeli() : preuzmi());
  sacuvaj.onclick = preuzmi;
  kopiraj.onclick = kopirajLink;
  $('.kt-zatvori').onclick = zatvori;
  prozor.addEventListener('cancel', (e) => { e.preventDefault(); zatvori(); });
  // Esc zatvara samo ovaj prozor, ne i karticu mjesta ispod njega
  prozor.addEventListener('keydown', (e) => { if (e.key === 'Escape') e.stopPropagation(); });
  // klik pored prozora ga zatvori
  prozor.addEventListener('click', (e) => { if (e.target === prozor) zatvori(); });
  napisi();
  return { osvjezi: napisi, otvoren: () => prozor.open };
}
