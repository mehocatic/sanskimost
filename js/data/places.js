// Single source of truth for the places carousel, the place pages and the routes.
// The texts of a place (name, short, long, note, "Also worth seeing") are NOT here: they are under `places` in
// i18n/en.js and i18n/bs.js, with the same keys in both. This file holds what does not depend on the language.
//
// slug    : address of the place page (place.html?slug=...) and key of its texts
// coords  : [lat, lon] for the map on explore.html (a place without it has no marker); the comment names the source
// km      : approximate distance from town in km, only where FACTS.md or the place text states it (shown on the place page and on /plan)
// alt     : elevation in m, only where a source states it (shown on the place page)
// thenNow : an old and a new photo of the same thing, shown as "then and now" under the text (thennow.js):
//           { old, now, ar, posOld, posNow } (paths under photos/, the box's aspect ratio, object-position of each photo);
//           its caption is `tn` in the place's texts
// see     : links of the "Also worth seeing" entries, in the same order as the texts in the language files:
//           the slug of a place the entry links to, or null for a plain text entry (omit when there is none)
// photos  : the first photo is the cover on the card (shown cropped to the card). Each entry is created with pic(name, extra):
//           { src, srcset, author, license, sourceUrl, altKey, main, hero, pos, posM }
//           - author, license, sourceUrl: shown as a small credit in the photo viewer (all optional, empty ones are left out;
//             nothing is filled in on assumption)
//           - archive: an old photo, postcard or document; true shows "Archive" on the slide, a string (a year) shows that
//           - source: where an old photo comes from when its author is not known (a book, an archive), shown as "Source: ..."
//           - altKey: key in i18n/bs.js and en.js for the alt text of the photo (not shown), otherwise the place name is used
//           - srcset: a smaller file for phones, e.g. "photos/a-1200.webp 1200w, photos/a.webp 2400w"
//             (slider photos: the small file is as wide as a 3x phone needs for the 300 px row, at most 1080 px; made from originals/)
//           - hero: true marks the one photo that fills the top of the place page, cropped (object-fit: cover). Only for a
//             landscape photo at least about 1600 px wide. A place without one gets a banner: its main photo (main: true,
//             otherwise the first) blurred and darkened across the whole width, with the same photo sharp and whole on it,
//             never larger than it is. Nothing is ever enlarged by the banner.
//           - lamp: { path } on a hero photo of a cave: the photo is dark and a light moves over it (js/lamp.js). path: the points the light
//             passes when nobody points it, [x, y] from the top left corner of the photo (0 to 1), in a circle, starting at the first.
//             The photo stands at the right of the header and is not stretched across it, so about 1000 px of width is enough; ar: its
//             proportions there ("4 / 3"), 16 / 9 without it
//           - pos / posM: object-position of the hero on wide screens / on phones (CSS, e.g. "50% 30%")
//           The gallery is a masonry of the other photos, each whole in its own proportions (the photo at the top of the page
//           is not repeated there, but it is in the viewer). In the viewer every photo is shown whole (object-fit: contain).
// Photos listed more than once are shown more than once, so list each photo once.
// Photos that are not listed here are kept in originals/ (not in the repository, see .gitignore), together with the files
// as they were before they were re-encoded for the site (WebP, quality 75, long side at most 1600 px, heroes 2400 px; a file
// is kept in its old format when WebP would not be smaller). Nothing is scaled up.
// A path whose file does not exist shows a neutral placeholder with the place name.
// TODO: fill in author, license and sourceUrl for each photo; only the author of musalla.webp is known (from the file).
const pic = (name, extra) => ({ src: `photos/${name}`, author: "", license: "", sourceUrl: "", ...extra });
// the book most of the old photos and facts on the site come from
const BOOK = "J. Zukanović, „Sanski Most nekad i sad“ (2024)";

const PLACES = [
  {
    slug: "blihe",
    // coords: OpenStreetMap node 4411996013 (waterway=waterfall, "Bliha Skok")
    coords: [44.7889880, 16.5247591],
    km: 14, // FACTS.md: about 14 km from town
    photos: [
      pic("bliha3.webp", { srcset: "photos/bliha3-721.webp 721w, photos/bliha3.webp 1080w" }), // the cover on the card
      // hero: 2400 px wide WebP (and 1200 px for phones) made from the 5464 x 3640 px original, which is in originals/bliha2.jpg
      pic("bliha2.webp", { hero: true, pos: "50% 30%", posM: "54% 45%", srcset: "photos/bliha2-1200.webp 1200w, photos/bliha2.webp 2400w" }),
      pic("bliha.webp"),
      pic("bliha4.webp"),
      pic("bliha5.webp"),
      pic("bliha6.webp"),
      pic("bliha-vodopad-staza.webp", { altKey: "photo.blihe.path" }), // 512 x 768, the original is in originals/blihinVodopad.jpg; no author, free to use (Meho, 2026-11-23)
      pic("arhiv/blihe-1960-ih.webp", { archive: true, captionKey: "arh.c.blihe-1960-ih" }),
      // an old postcard of the waterfall, 1942 (file name in Meho's folder). The aukcije.hr mark (where it was offered for sale) was removed
      // on 2026-11-23 at Meho's request; originals/arhiv/blihe-1942-sa-oznakom.webp keeps the marked file
      pic("arhiv/blihe-1942.webp", { archive: "1942" })
    ]
  },
  {
    slug: "kamengrad",
    // coords: OpenStreetMap node 4409177788 (historic=archaeological_site, "Tvrđava Stari Grad"); English Wikipedia "Kamengrad Fort" gives 44.7786, 16.5631, the same spot
    coords: [44.7797073, 16.5630776],
    // Checked 2026-11-15: first mention is 3 May 1374 (Kreševljaković, KONS, bs Wikipedia); no source found for 1373, so the site says 1374.
    // Dates of the Ottoman conquest differ in sources: 1463 (tradition, Fatih's musalla), 1498 (KONS decision), 1499 (Kreševljaković); the site lists them as "sources differ".
    // The site now lists the dates as "sources differ" and no longer says that most historians give 1463.
    // Kadiluk about 1541, captaincy from 1624 (with Stari Majdan and Vakuf), nahiye under a dizdar: Zavod USK, kulturnonaslijedjeusk.ba/bs/clanak/52,
    // and Kreševljaković, "Kamengrad", Naše starine VI (1959). Donji grad (Palanka), walls and palisades of 5 to 7 m, the Babonić Blagajski princes:
    // bosna.hr, "U sjeni Kamengrada" (checked 2026-11-23). Back on the site in both languages at Meho's request (2026-11-23).
    see: ["musalla", "blihe"],
    photos: [
      pic("kamengrad.webp"),
      pic("kamengrad2.webp"), // a drawing, not a photo
      pic("kamengrad3.jpg"),
      pic("kamengrad4.webp"),
      pic("kamengrad5.webp") // the hill of the fortress from the air; from the Maezaei material in Meho's notes, author not known
    ]
  },
  {
    slug: "musalla",
    // coords: not set here. In OpenStreetMap it is node 519029537 (amenity=place_of_worship, "Fatihova Musalla"), and poi.js uses it for the map.
    see: ["kamengrad"],
    photos: [
      pic("musalla.webp", { author: "Almedin Handanovic" }), // author: EXIF Artist tag of the file (Copyright tag says "Gorsak na salasu", not a license)
      pic("musalla2.webp"),
      // photos/musalla3.jpg (in originals/) shows the monument to the Turkish martyrs (OSM node 4409248503), not the musalla; no place page for it
      pic("musalla4.webp"),
      // an old postcard, "Musalla Sultan Fatih Mehmed II. - D. Kamengrad"; from Meho's notes, the publisher is not known
      pic("arhiv/musala-razglednica.webp", { archive: true, altKey: "photo.musalla.postcard" })
    ]
  },
  {
    slug: "hamzibegova",
    // coords: OpenStreetMap way 346178044 (amenity=place_of_worship, "Hamza-begova džamija")
    coords: [44.7638251, 16.6648616],
    // Demolition date: bs Wikipedia, Inmedia and the Medžlis (2007) say 27 June 1992; a 2025 Medžlis text says 27 May (probably an error). The 1992 timeline entry now says only "in June". Meho's text says members of the Army of Republika Srpska demolished the mosque and that
    // the building material and gravestones were taken to a dump. No source is named, so only the date is on the site.
    // Left out: "the largest mosque in Sanski Most" (a superlative; no source gives its size) (checked 2026-11-23).
    // hamzibegova4.webp: confirmed by Meho (2026-11-23), an older photograph of the Hamzibeg Mosque; no author, free to use.
    see: [null, null],
    photos: [
      pic("hamzibegova.webp"),
      pic("hamzibegova5.webp", { srcset: "photos/hamzibegova5-626.webp 626w, photos/hamzibegova5.webp 1024w", main: true }), // the mosque with four minarets, shown at the top (1024 x 1472)
      pic("hamzibegova2.webp"),
      pic("hamzibegova3.webp"),
      pic("hamzibegova4.webp", { srcset: "photos/hamzibegova4-1080.webp 1080w, photos/hamzibegova4.webp 1600w" }),
      // from Meho's notes from the book; the photographer is not known. Meho has permission to use the book's photos (2026-11-23)
      pic("arhiv/sanski-most-1938.webp", { archive: "1938" }),
      pic("arhiv/most-1939.webp", { archive: "1939", source: BOOK }),
      pic("arhiv/hamzibegova-1946.webp", { archive: "1946", source: BOOK }),
      // the mosque being built, April 1998; the album pages are signed "Foto: Edin Šarčević" (one also "Copyright © by Edin Šarčević").
      // The printed caption of one page says 10 April 1997, the handwritten date and the other pages say 10 April 1998; the site uses 1998.
      pic("arhiv/dzamija-gradnja-b.webp", { archive: "1998", author: "Edin Šarčević" }),
      pic("arhiv/dzamija-gradnja-c.webp", { archive: "1998", author: "Edin Šarčević" }),
      pic("arhiv/dzamija-gradnja-d.webp", { archive: "1998", author: "Edin Šarčević" }),
      pic("arhiv/dzamija-gradnja-a.webp", { archive: "1998", author: "Edin Šarčević" }),
      pic("arhiv/dzamija-ulica-1998.webp", { archive: "1998", author: "Edin Šarčević" })
    ],
    // the old mosque in 1946 (one minaret) and the one rebuilt in 2000 (four minarets)
    thenNow: { old: "arhiv/hamzibegova-1946.webp", now: "hamzibegova5.webp", ar: "3 / 4", posOld: "50% 40%", posNow: "50% 55%" }
  },
  {
    slug: "korcanica",
    // coords: OpenStreetMap node 11146153554 (historic=memorial, "Korčanica Monument to the Revolution at Grmeč")
    coords: [44.6872744, 16.4375984],
    km: 32, // the Korčanica text says about 32 km from town
    alt: 836, // elevation in m: Zukanović, "Sanski Most nekad i sad" (2024)
    // 316 fallen fighters in the two tombs and 2,732 m2 for the hospital: PD Klekovača (pdklekovaca.org/?p=5560) (checked 2026-11-23); only local and hiking
    // sources, so the page says "according to local sources" (Meho, 2026-11-23).
    // The book describes the monument as a "split flower bud", which is what the two semicircular walls in the photos are.
    // The material and the "underground museum" of an earlier text are left out until a source settles them.
    // Left out: the book says the battle for the wounded on the Neretva started from here; no second source.
    see: ["grmec-forest"],
    photos: [
      pic("korcanica.jpg"),
      pic("korcanica2.jpg"),
      pic("korcanica3.jpg", { main: true }), // the monument, shown at the top (738 x 416)
      pic("korcanica4.webp"), // the ruined hotel
      pic("korcanica-snijeg.webp"), // the ruined hotel from the front, in snow (from Meho's folder, korcanicaHotel.jpg)
      // an old postcard of the hotel, from Meho's notes from the book; the publisher is not known. Meho has permission to use the book's photos (2026-11-23)
      pic("arhiv/korcanica-razglednica.webp", { srcset: "photos/arhiv/korcanica-razglednica-1001.webp 1001w, photos/arhiv/korcanica-razglednica.webp 1600w", archive: true, source: BOOK })
    ],
    // the hotel on the postcard (cut out of it) and the same hotel now, from the front as on the postcard; caption: `tn` in the language files
    thenNow: { old: "arhiv/korcanica-hotel.webp", now: "korcanica-snijeg.webp", ar: "4 / 3", posOld: "50% 45%", posNow: "52% 50%" }
  },
  {
    slug: "hrustovacka",
    // coords: given by the site owner; matches OpenStreetMap node 5613053430 (natural=cave_entrance)
    coords: [44.6726663, 16.7006463],
    km: 13, // FACTS.md: about 13 km from town
    // hrustovacka2.jpg and hrustovacka5.webp show a lit cave with a walkway and a group: Meho confirmed they are Hrustovačka Cave
    // (visits with an organised group). The text "self-guided, bring a torch" is unchanged.
    see: [null, null],
    photos: [
      pic("hrustovacka.jpg"),
      pic("hrustovacka3.webp", { main: true }), // the entrance (1180 x 885)
      pic("hrustovacka2.jpg"),
      pic("hrustovacka4.webp"),
      // the lamp: the stalactites, the flowstone below them, the wall at the left, the ceiling and back; 1024 x 768, the header shows it at most about 900 px wide
      pic("hrustovacka5.webp", { hero: true, posM: "78% 50%", lamp: { ar: "4 / 3", path: [[.74, .4], [.55, .52], [.4, .68], [.3, .4], [.45, .2], [.68, .2], [.88, .3]] } })
    ]
  },
  {
    slug: "dabarska",
    // coords: OpenStreetMap node 5613084883 (natural=cave_entrance, "Dabarska pećina")
    coords: [44.7100635, 16.6384232],
    // Meho's text says the cave was inhabited "in the Neolithic" and also names the Vučedol culture (Copper Age); the page says "prehistoric times".
    // Left out: "drinkable from the spring to the mouth" (hearsay on drinking water).
    see: [null],
    photos: [
      pic("dabarska.jpg"),
      // dabarska2.webp and dabarska7.webp carry the Canva authors "lejla avdagic" / "Antonio Ivičević" in their metadata; that is the
      // account that exported the file, not necessarily the photographer, so no author is set
      pic("dabarska2.webp", { hero: true, pos: "50% 50%", posM: "60% 50%", srcset: "photos/dabarska2-1200.webp 1200w, photos/dabarska2.webp 1640w",
        lamp: { path: [[.62, .6], [.74, .4], [.56, .2], [.32, .3], [.24, .5], [.45, .42]] } }), // 1640 x 924; the lamp: the man, the right wall, the vault, the left wall and back
      pic("dabarska3.jpg"),
      pic("dabarska4.jpg"),
      pic("dabarska6.jpg"), // has a "DOK" mark at the bottom, probably the author's
      pic("dabarska7.webp")
    ]
  },
  {
    slug: "bobijasko-oko",
    // coords: OpenStreetMap way 1202275847 (natural=water, "Bobijaško oko"), point given is the way’s search position
    coords: [44.7016006, 16.4632008],
    km: 20, // FACTS.md: about 20 km from town
    // bobijasko-oko2.webp: confirmed by Meho (2026-11-23) as Bobijaško oko; the photos have no author and are free to use.
    photos: [
      pic("bobijasko-oko.webp"),
      pic("bobijasko-oko2.webp"), // 1024 x 1024
      pic("bobijasko-oko3.jpg"),
      pic("bobijasko-oko4.webp")
    ]
  },
  {
    slug: "mulez",
    // coords: given by Meho (2026-10-25). Checked against OpenStreetMap: the point is inside Općina Sanski Most (relation 2528261),
    // about 17 km from the town centre; OSM has no object called Mulež or a via ferrata there, so there is no OSM id to cite.
    coords: [44.65399773076312, 16.81145299681311],
    // Highest peak Veliki Divić, 1013 m: planinarenje.ba ("Veliki Divič") and dinarskogorje.com ("V. Divić") (checked 2026-11-23).
    photos: [
      pic("mulez.jpg", { hero: true, pos: "50% 50%", posM: "40% 50%", srcset: "photos/mulez-1200.webp 1200w, photos/mulez.jpg 2048w" }), // 2048 x 1152; the JPEG stays, a WebP of it was not smaller
      pic("mulez2.jpg", { srcset: "photos/mulez2-1080.webp 1080w, photos/mulez2.jpg 2048w" }),
      pic("mulez3.jpg"),
      pic("mulez4.webp", { srcset: "photos/mulez4-675.webp 675w, photos/mulez4.webp 1200w" }),
      pic("mulez5.webp", { srcset: "photos/mulez5-1080.webp 1080w, photos/mulez5.webp 1600w" }),
      // a view over the valley from Mulež, confirmed by Meho (2026-11-23); no author, free to use. The "SanUM" mark was not the owner's
      // and was cut off with the bottom 100 px (originals/mulezPlanina.jpg keeps the full photo)
      pic("mulez-pogled.webp", { srcset: "photos/mulez-pogled-639.webp 639w, photos/mulez-pogled.webp 1080w", altKey: "photo.mulez.view" })
    ]
  },
  {
    slug: "grmec-forest",
    // coords: given by Meho ("dao Meho"), a single point for the forest, not a trail or an entrance.
    // Checked 2026-10-26 against OpenStreetMap: the point is inside Općina Sanski Most (relation 2528261), 17.41 km in a straight line from the town
    // centre (44.7658, 16.6663), 3.2 km from Korčanica and 2.3 km from Bobijaško oko. The text says about 17 km (rounded).
    // OSM has no forest element here (natural=wood, landuse=forest, protected_area and names with Bobij / Prašum / Grmeč searched on 2026-10-25).
    coords: [44.684125390645384, 16.478326730966664],
    km: 17,
    kmKey: "place.km.air",
    see: ["korcanica", "bobijasko-oko"],
    photos: [
      pic("grmec.jpg", { captionKey: "photo.grmec.view" })
      // photos/grmec2.jpg (in originals/) is a duplicate of grmec.jpg (same photo, 1 px taller)
      // photos/grmec3.webp (stream in a rocky gorge) removed from the card on 9 Dec 2026 at Meho's request
      // note: the photo does not show the primeval forest itself (a viewpoint with a table)
    ]
  },
  {
    slug: "turbe-alagic",
    // Facts: FACTS.md, "Fajtovci / General Mehmed Alagic", Meho's text, and the decision that this card is only about the general (no village, mosque or waterfall).
    // TODO coords: no marker on the map. OpenStreetMap has no object for this turbe (searched the municipality on 2026-10-26: "Alijino turbe", way 245559589,
    // is a different one); add coords when Meho gives them or the turbe is mapped.
    // The Medžlis confirmed that the turbe exists, that a park in the town bears the general's name (OSM leisure=park, way 40699044, on the map as a name only)
    // and that the portrait may be published.
    // Military career: Meho's text, matching the sources named in Meho's fact-check report (2026-11-23): historija.ba, rtvusk.ba, stav.ba.
    // The text is unchanged (sensitive text).
    // Left out on purpose: birthplace and parents, and the passages that judge his command (they are opinion, not fact).
    photos: [
      pic("turbe.webp"),
      pic("turbe2.webp"), // the gravestone, "General Mehmed Alagić 1947-2003"
      pic("turbe3.webp", { altKey: "photo.turbe.general" }), // the Medžlis confirmed who it shows and that it may be published
      pic("arhiv/bosnjak-1995-10-24.webp", { archive: "1995", captionKey: "photo.turbe.bosnjak", source: "Bošnjak, 24. 10. 1995." })
    ]
  },
  {
    slug: "zavnobih",
    // coords: given by Meho (2026-10-25), the site of the building. It matches the OpenStreetMap street "ZAVNOBIH-a" (way 41075160, same point).
    coords: [44.76558562977139, 16.670158483327427],
    // Works officially started on 27 October 2026 (first phase): RTV USK, rtvusk.ba/clanak/18843 (checked 2026-11-23). Update the page when the works move on.
    // Confirmed 2026-11-15 (ANUBiH, parlament.ba): first session 25-26 November 1943 in Mrkonjić Grad; the site now says 1943.
    // The Sokolski dom (1939) is the building of the session: zavnobih.webp, a page of a book, shows it with the caption "the building of the
    // Fiskulturni dom in Sanski Most in which the Second Session of ZAVNOBiH was held", and Zukanović's book says the same; burnt and demolished in 1995.
    photos: [
      pic("zavnobih.webp"), // a photo of the old building in a book; no author or license known
      // the same building, the Sokolski dom, from Meho's notes from the book; the photographer is not known. Meho has permission (2026-11-23)
      pic("arhiv/sokolski-dom.webp", { archive: "1939", source: BOOK, altKey: "photo.zavnobih.sokolski" }),
      // a large group in front of a building; Meho thinks they are the people who built the Sokolski dom (not stated on the site)
      pic("arhiv/zavnobih-ljudi.webp", { archive: true, altKey: "photo.zavnobih.people" }),
      // photos/zavnobih2.jpg (in originals/) is a computer render of the planned building, not a photo of it
      pic("zavnobih3.jpg"), // the memorial slab "Dom ZAVNOBiH-a"
      pic("zavnobih4.jpg") // a view of the town, the building is not in it
    ]
  },
  {
    slug: "susnjar",
    // coords: OpenStreetMap way 459823166 (historic=memorial_site), the same point poi.js uses for "susnjar-memorijalni-kompleks"
    coords: [44.7622452, 16.6836748],
    // Facts: Meho's text, which follows the register of the Institute for the Protection of Cultural Heritage Bihać (KONS). Sources disagree on the year
    // of completion (1970 in spomenikdatabase.org and Wikipedia, 1971 in spomenicinob.info), so the page says only "the 1970s" and 1970 for the design.
    // Meho (2026-11-22) asked for the changes made to the memorial during the war to be on the page, and for the Bosniaks among the fallen to be named.
    // The page says it briefly and without numbers of victims. Source of the changes: the KONS register text (Pečenković) and one interview (istinomjer.ba);
    // no independent second source was found, so the note names both. The executions of 1941 are deliberately not described (Meho: nothing too dark).
    photos: [
      // a documentation photo of the Zavod USK; credit as on bih.uganjaj.ba (checked 2026-11-23). The "#ArchitectonicTravels" mark on the photo stays
      pic("susnjar.webp", { srcset: "photos/susnjar-1080.webp 1080w, photos/susnjar.webp 1600w", author: "ArchitectonicTravels · arhiv Zavoda USK", sourceUrl: "https://www.kulturnonaslijedjeusk.ba/bs/clanak/memorijalni-kompleks-susnjari-sanski-most-graditeljska-cjelina/80", altKey: "photo.susnjar.obelisk" })
    ]
  },
  {
    slug: "stari-majdan-most",
    // coords: where OpenStreetMap way 292464101 (bridge=yes) crosses the Gračanica stream (way 292464099), between the Orthodox church
    // (way 447355421, 37 m away) and the school, as avaz.ba (2017) and bs.wikipedia describe it (checked 2026-11-23). OSM does not tag the bridge as a monument,
    // so the point is the best match, not a confirmed one; Meho to check on the map.
    // Gračanica stream, 8.40 x 4.25 m, two arches: bs.wikipedia "Most u Starom Majdanu"; national monument by a 2008 KONS decision: avaz.ba (2017);
    // sanskimost.gov.ba/nacionalni-spomenici (checked 2026-11-23). The 2011 KONS decision for a "Rimski most" on the Orlja is a bridge in Olovo, not this one.
    // Age left out: no date is known (late Middle Ages in the literature, "Roman" in tradition).
    // Left out: 2 large and 3 small cannons and 300 border guards in the first half of the 18th century; the same source (Zavod USK, Pečenković)
    // dates the town to the middle of that century, so the sentence contradicts it.
    coords: [44.827875, 16.604976],
    see: ["kamengrad"],
    photos: [
      pic("stari-majdan-most.webp", { srcset: "photos/stari-majdan-most-1080.webp 1080w, photos/stari-majdan-most.webp 1600w", altKey: "photo.majdan.bridge" }) // 1600 x 1200; no author, free to use (Meho, 2026-11-23)
    ]
  }
];
