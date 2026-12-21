// Slojevi cijele općine na glavnoj karti: gruba podloga, oštri sloj, grad i detaljna ostrva. Podatke daje generator/opcina/slojevi.py.
import OpenSeadragon from 'openseadragon';
import { uz } from './izvor';

export type Sloj = { id: string; dzi: string; popis?: string; x: number; y: number; sirina: number; visina: number };
export type PogledSlojeva = { azimut: number; sirina: number; m_po_pikselu: number; slojevi: Sloj[]; oznake: Record<string, [number, number]> };
export type Mjesto = { id: string; naziv: string; ugao: number | null; detaljno: boolean; tlo?: number };
export type Slojevi = { mjesta: Mjesto[]; pogledi: PogledSlojeva[]; atribucija: string };
// popis pločica oštrog sloja: po nivou i redu parovi [prva, zadnja] kolona koja postoji
type Popis = { sirina: number; visina: number; plocica: number; preklop: number; nivoi: Record<string, Record<string, number[]>> };

// najbliži zum u metrima po pikselu ekrana: gdje ima detalja i gdje je samo gruba podloga
export const ZUM_DETALJ = 0.18, ZUM_PREGLED = 2.2;

// Zürich karta ima samo dva ugla: 135° (zadani) i 315°. Uglovi 225° i 45° skrivaju vodopad Blihe, jezero Oka, ulaze pećina i zid Kamengrada.
export const UGLOVI = [135, 315], ZADANI_UGAO = 135;
// redoslijed uglova u starim fajlovima (grad.json, svjetla.json): bit pogleda u "vidi" maski svjetala ide po ovom redu
export const STARI_REDOSLIJED = [225, 315, 45, 135];
const ZAMJENA: Record<number, number> = { 225: 135, 45: 315 };
// ugao koji stranica nudi umjesto traženog (stari 225 -> 135, stari 45 -> 315); nepoznat ugao daje undefined
export const dozvoljeniUgao = (a: number | null | undefined): number | undefined =>
  a == null || !Number.isFinite(a) ? undefined : UGLOVI.includes(a) ? a : ZAMJENA[a];
// ostavi samo ponuđene uglove, uvijek istim redom (135, 315), bez obzira na redoslijed u fajlu
export const samoUglovi = <T extends { azimut: number }>(pogledi: T[]): T[] =>
  UGLOVI.map((a) => pogledi.find((p) => p.azimut === a)).filter((p): p is T => !!p);

// pločice iste karte u drugoj varijanti ('noc', 'zima', 'zima-noc'): ime dobije dodatak ispred ugla
export function uVarijanti(ime: string, v: string) {
  if (!v) return ime;
  return ime.includes('-rub-') ? ime.replace('-rub-', `-${v}-rub-`) : ime.replace(/-(\d+)\.(dzi|json)$/, `-${v}-$1.$2`);
}
export const citajVarijante = (): Promise<string[]> =>
  fetch(uz('varijante.json'), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);

export const citajSlojeve = (): Promise<Slojevi | null> =>
  fetch(uz('slojevi.json'), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

function postoji(popis: Popis, nivo: number, x: number, y: number) {
  const r = popis.nivoi[nivo]?.[y];
  if (!r) return false;
  for (let n = 0; n < r.length; n += 2) if (x >= r[n] && x <= r[n + 1]) return true;
  return false;
}

// oštri sloj ima rupe (prazni uglovi, a dok render traje i neurađene dijelove): tražimo samo ono što postoji
async function izvor(s: Sloj, v: string) {
  const dzi = uVarijanti(s.dzi, v);
  if (!s.popis) return { tileSource: uz(dzi) };
  const q: Popis = await (await fetch(uz(uVarijanti(s.popis, v)), { cache: 'no-store' })).json();
  const src: any = new (OpenSeadragon as any).DziTileSource({
    width: q.sirina, height: q.visina, tileSize: q.plocica, tileOverlap: q.preklop,
    tilesUrl: uz(dzi.replace('.dzi', '_files/')), fileFormat: 'webp',
  });
  src.tileExists = (nivo: number, x: number, y: number) => postoji(q, nivo, x, y);
  return { tileSource: src, popis: q };
}

// slojevi se slažu preko već otvorene podloge; širina podloge u viewport koordinatama je 1
export async function dodajSlojeve(viewer: any, p: PogledSlojeva, v: string) {
  const izvori = await Promise.all(p.slojevi.map((s) => izvor(s, v).catch(() => null)));
  const ucitani = await Promise.all(p.slojevi.map((s, n) => new Promise<UcitaniSloj | null>((gotovo) => {
    const izvor = izvori[n];
    if (!izvor) { gotovo(null); return; }
    viewer.addTiledImage({
      tileSource: izvor.tileSource, x: s.x / p.sirina, y: s.y / p.sirina, width: s.sirina / p.sirina,
      success: ({ item }: any) => gotovo({
        sloj: s,
        mpp: (s.sirina * p.m_po_pikselu) / item.source.dimensions.x,
        popis: izvor.popis,
      }),
      error: () => gotovo(null),
    });
  })));
  return ucitani.filter((s): s is UcitaniSloj => s !== null);
}

// Granica zuma proizlazi iz stvarne rezolucije učitanih pločica na mjestu ispod sredine ekrana.
export function rezolucijaNaTacki(slojevi: UcitaniSloj[], x: number, y: number, podloga: number) {
  let mpp = podloga;
  for (const { sloj: s, mpp: rezolucija, popis } of slojevi) {
    if (x < s.x || x >= s.x + s.sirina || y < s.y || y >= s.y + s.visina) continue;
    if (popis) {
      const nivo = Math.ceil(Math.log2(Math.max(popis.sirina, popis.visina)));
      const omjer = popis.sirina / s.sirina;
      const kolona = Math.floor((x - s.x) * omjer / popis.plocica);
      const red = Math.floor((y - s.y) * omjer / popis.plocica);
      if (!postoji(popis, nivo, kolona, red)) continue;
    } else if (x < s.x + s.sirina * 0.12 || x >= s.x + s.sirina * 0.88
      || y < s.y + s.visina * 0.12 || y >= s.y + s.visina * 0.88) {
      // Rub detaljnog sloja prelazi u podlogu.
      continue;
    }
    mpp = Math.min(mpp, rezolucija);
  }
  return mpp;
}
