import type { Objekat } from './odabir';

export const pogledMuleza = {
  ugao: 315,
  centar: [11546.9, -13827.6, 718.7] as [number, number, number],
};

// Tačke na stijeni i oko mosta iz modela Divičkih stijena.
const obrisMostaMulez: Objekat['dijelovi'] = [{
  p: [
    [11514.5, -13743.6, 755.7], [11553.9, -13795, 719.2], [11546, -13803, 738.2],
    [11541.3, -13809.6, 754], [11555.2, -13834.1, 744.7], [11554.5, -13849, 738.8],
    [11549.8, -13861.6, 731.6], [11540.8, -13869.9, 723.1], [11536.1, -13868.4, 711.9],
    [11540.7, -13865.9, 700.9], [11541.8, -13848.6, 697.2], [11545.1, -13826.5, 697.5],
    [11541.2, -13799.6, 703.9], [11547.3, -13792.2, 700.2], [11518, -13749.9, 743.3],
  ],
  z: 725,
  v: 725,
}];

// Tlocrt prizemne trgovine iz Blender scene dvorana_bingo.py, do spoja sa zgradom iza.
export const bingoKodDvorane: Objekat = {
  id: 'bingo-kod-dvorane',
  naziv: 'Bingo',
  vrsta: 'Trgovina',
  dijelovi: [{
    p: [[-755.79, 397.59], [-759.34, 350.84], [-722.12, 347.94], [-718.79, 395.16]],
    z: 2.5,
    v: 8.1,
  }],
};
// Zidovi zgrade iz modela 17. VKB istok, bez geometrije krana.
const obrisZgradeVkb: Objekat['dijelovi'] = [{
  p: [[-673, 318], [-642, 318], [-642, 288], [-658, 288], [-658, 302], [-673, 302]],
  z: 1.481,
  v: 20.481,
}];

const vrsteObjekata = new Map([
  ['korzo-w1081824428', 'Ugostiteljstvo'],
  ['korzo-w959149546', 'Drogerija'],
  ['korzo-w510374623', 'Iznajmljivanje'],
  ['korzo-w1081822582', 'Lokal'],
  ['palazzo', 'Ugostiteljstvo'],
  ['zlatna-jesen', 'Dom za starije'],
  ['cat-deluxe', 'Dom za starije'],
  ['hotel-centar', 'Hotel'],
  ['milksan', 'Fabrika'],
  ['kort', 'Trgovina'],
  ['olimpija', 'Bazeni'],
  ['plaza', 'Vakufski tržni centar'],
  ['pijaca', 'Gradska pijaca'],
  ['hipodrom', 'Konjički sport'],
  ['bazeni-hipodrom', 'Bazenski kompleks'],
]);

const opisiMjesta = new Map<string, { naziv?: string; opis: string; veza?: string }>([
  ['konzum', { naziv: 'Konzum i VF', opis: 'Trgovina Konzum u prizemlju i restoran VF na spratu, u centru Sanskog Mosta.' }],
  ['bingo', {
    opis: 'Supermarket trgovačkog lanca Bingo u Ulici Muse Ćazima Ćatića 24 u Sanskom Mostu.',
    veza: 'https://www.bingotuzla.ba/bingo-prodavnice/',
  }],
  ['bingo-kod-dvorane', {
    opis: 'Supermarket trgovačkog lanca Bingo kod Gradske sportske dvorane, u Ulici 17. viteške brigade.',
    veza: 'https://www.bingotuzla.ba/informacije-o-radnom-vremenu-bingo/',
  }],
  ['bolnica', {
    opis: 'Opća bolnica u Sanskom Mostu svečano je otvorena krajem maja 2008, a s radom je počela 7. jula iste godine. Pruža bolničku i specijalističku zdravstvenu zaštitu.',
    veza: 'https://www.zzjzfbih.ba/wp-content/uploads/2009/02/Zdravstveno-statisticki-godisnjak-FBiH-2008.pdf#page=80',
  }],
  ['jama-zvecarka', {
    opis: 'Jama kod Lušci Palanke u kojoj su tokom ekshumacije u martu 2006. pronađeni posmrtni ostaci 11 osoba. Mjesto je povezano s ratnim stradanjima na sanskom području.',
    veza: 'https://www.hlc-rdc.org/wp-content/uploads/2024/11/Presuda_K-Po2_7-20__14.06.2021._KONACNA_zasticeni_podaci.pdf#page=84',
  }],
  ['hrastova-glavica', {
    opis: 'Jama kod Podvidače i mjesto sjećanja na žrtve ubijene 1992. godine. Posmrtni ostaci žrtava pronađeni su u jami 1998. godine.',
    veza: 'https://kulturasjecanja.org/sanski-most-spomen-obiljezje-jama-hrastova-glavica/',
  }],
  ['spomenik-kamengrad', {
    opis: 'Spomenik u Donjem Kamengradu podignut je 2001. godine u znak sjećanja na osmanske vojnike poginule pri osvajanju Kamengrada. Nalazi se na brdu nedaleko od musalle sultana Mehmeda Fatiha.',
    veza: 'https://islamskazajednica.ba/images/glasnik-iz/2018/GLASNIK%2011-12-2018.pdf#page=78',
  }],
  ['hrustovo', {
    opis: 'Spomen-obilježje kod škole u Hrustovu posvećeno je mještanima stradalim 1992. godine.',
    veza: 'https://inmedia.ba/obiljezavanje-dana-bijelih-traka-i-dana-stradanja-mjestana-hrustova-i-vrhpolja/',
  }],
  ['vrhpolje', {
    opis: 'Spomenik u Vrhpolju čuva sjećanje na stradanje mještana ovog kraja tokom rata 1992–1995.',
    veza: 'https://medzlis.ba/2010/06/04/sjeanje-na-ehide-hrustova-i-vrhpolja/',
  }],
  ['vrhpolje-most', {
    opis: 'Spomen-obilježje kod mosta u Vrhpolju posvećeno je civilima ubijenim na tom području 1992. godine. Posmrtni ostaci više žrtava ekshumirani su iz masovne grobnice kod mosta.',
    veza: 'https://www.glaszrtava.org/vrhpoljski-most/',
  }],
  ['vrhpolje-mezarje', {
    opis: 'Šehidsko mezarje Hrustovo–Vrhpolje, gdje su ukopani mještani ovih sela stradali 1992. godine. Na mezarju se održavaju komemoracije.',
    veza: 'https://medzlis.ba/2011/10/16/par-hiljada-ljudi-klanjalo-denazu-ehidima-na-mezarju-vrhpolje-hrustovo/',
  }],
  ['greda', { opis: 'Gradsko mezarje u kojem se, u sklopu obilježavanja Dana Sanskog Mosta, odaje počast žrtvama rata.', veza: 'https://new.federalna.ba/posjetom-sehitlucima-zapoceo-program-obiljezavanja-dana-sanskog-mosta-7wqev' }],
  ['muhadzirska', { opis: 'Džamija džemata Kruhari–Jezernice, koji su nakon rata osnovali doseljenici iz nekoliko krajeva Bosne i Hercegovine.', veza: 'https://medzlis.ba/2025/05/26/7169/' }],
  ['biblioteka', { opis: 'Gradska biblioteka Sanskog Mosta, mjesto za posudbu knjiga i čitanje.' }],
  ['stari-hotel', { opis: 'Zgrada nekadašnjeg hotela u gradskom dijelu Sanskog Mosta.' }],
  ['stanica', { opis: 'Nekadašnja željeznička stanica u Sanskom Mostu. Zgrada podsjeća na vrijeme uskotračne željeznice i voza poznatog kao Ćiro.' }],
  ['os-5-oktobar', { opis: 'Osnovna škola u Sanskom Mostu koja nosi naziv „5. oktobar“.' }],
  ['os-prva-sanska', { opis: 'Prva sanska škola, jedna od javnih osnovnih škola u gradu.' }],
  ['os-vrhpolje', { opis: 'Osnovna škola u Vrhpolju, naselju jugoistočno od Sanskog Mosta.' }],
  ['os-skender-kulenovic', { opis: 'Osnovna škola koja nosi ime književnika Skendera Kulenovića.' }],
  ['vrtic', { opis: 'Dječiji vrtić u Sanskom Mostu u kojem se odvija predškolski odgoj i obrazovanje.' }],
  ['dvorana', { opis: 'Gradska dvorana za dvoranske sportove, treninge i utakmice, u blizini trgovine Bingo.' }],
  ['dom-zdravlja', { opis: 'Javna zdravstvena ustanova koja pruža usluge primarne zdravstvene zaštite na području Sanskog Mosta.' }],
  ['starački-dom', { opis: 'Dom „Sana“ za smještaj i brigu o starijim osobama.' }],
  ['zlatna-jesen', { opis: 'Dom za smještaj i njegu starijih osoba koji djeluje u sklopu Centra Fenix.', veza: 'https://zlatnajesen.com/smjestaj/' }],
  ['cat-deluxe', { opis: 'Dom Vita Nova za smještaj i brigu o starijim osobama.' }],
  ['hotel-centar', { opis: 'Hotel u središtu Sanskog Mosta, u blizini gradskih sadržaja.' }],
  ['hotel-cat-deluxe', { opis: 'Hotel CAT Deluxe, jedan od smještajnih objekata u Sanskom Mostu.' }],
  ['mala-venecija', {
    opis: 'Dio Sanskog Mosta gdje se rijeka Zdena grana u nekoliko rukavaca. Zbog rukavaca i malih mostova koji ih prelaze ovaj je kraj dobio nadimak Mala Venecija.',
    veza: 'https://www.czusk.ba/files/media/pdf/67dd27927f6f06.03909896_ilovepdf_merged%20%281%29.pdf#page=124',
  }],
  ['plaza', {
    opis: 'Vakufski tržni centar s prodavnicama i ugostiteljskim sadržajima. Otvoren je 2023. godine na prostoru stare gradske pijace u Mahali.',
    veza: 'https://vakuf.ba/bs/aktuelnosti/sanski-most-krajem-aprila-svecano-otvara-vrata-prvog-vakufskog-trznog-centra-u-bih/2168',
  }],
  ['pijaca', {
    naziv: 'Stara pijaca u Mahali',
    opis: 'Na ovom prostoru u Mahali decenijama je radila gradska pijaca. Na dijelu nekadašnjeg pijačnog prostora danas je vakufski tržni centar Plaza.',
    veza: 'https://www.akta.ba/vijesti/bih/164377/trzni-vakufski-centar-plaza-u-sanskom-mostu-otvorio-svoja-vrata',
  }],
  ['hipodrom', {
    naziv: 'Hipodrom Šejkovača',
    opis: 'Konjičko trkalište na Šejkovači u Sanskom Mostu. Na stazi se održavaju galopske konjičke utrke, među njima i Memorijal generala Mehmeda Alagića.',
    veza: 'https://inmedia.ba/31-godina-slobode/',
  }],
  ['bazeni-hipodrom', {
    naziv: 'Vodeni park',
    opis: 'Kompleks otvorenih bazena na Šejkovači u Sanskom Mostu.',
    veza: 'https://www.youtube.com/watch?v=bMTIMk2hKeQ',
  }],
  ['robot', { opis: 'Prodajni centar trgovačkog lanca Robot u Sanskom Mostu.' }],
  ['kort', { opis: 'Poslovnica trgovačkog lanca KORT u Sanskom Mostu, uz mali park.' }],
  ['seja', { opis: 'Lokalna trgovina SEJA u Sanskom Mostu.' }],
  ['tehnomobil', { opis: 'Prodajno mjesto Tehnomobila u Sanskom Mostu.' }],
  ['westal', { opis: 'Prodajno mjesto Westal u Sanskom Mostu.' }],
  ['mega-centar', { opis: 'Prodajni objekat Mega Centra u Sanskom Mostu.' }],
  ['pekara-klas', { opis: 'Objekat u kojem se nalaze pekara Klas i prodavnica voća.' }],
  ['sparkasse', { opis: 'Objekat s poslovnicama Sparkasse Bank i BBI Banke.' }],
  ['palazzo', { opis: 'Ugostiteljski lokal uz Sanu, s terasom okrenutom prema rijeci.' }],
  ['lovac', { opis: 'Ugostiteljski lokal „Lovac“, zabilježen i na arhivskim fotografijama Sanskog Mosta.' }],
  ['penzioner', { opis: 'Gradska zgrada poznata među Sanjanima pod nazivom „Penzioner“.' }],
  ['olimpija', { opis: 'Kompleks bazena za kupanje i rekreaciju u Sanskom Mostu.' }],
  ['partizan', { opis: 'Otvoreno igralište Partizan u gradskom dijelu Sanskog Mosta.' }],
  ['igraliste-vrhpolje', { opis: 'Otvoreno igralište u Vrhpolju, prikazano uz ostale sadržaje naselja na mapi.' }],
  ['masinski-most', { opis: 'Most preko Sane, poznat i kao mjesto skokova u rijeku.' }],
  ['karica-most', { opis: 'Lokalni most u Karićima na području Sanskog Mosta.' }],
  ['capljanski-most', { opis: 'Most preko Sane na području Čaplja.' }],
  ['park-hamzibegova', { opis: 'Zelena površina pored Hamza-begove džamije, nedaleko od Gradskog mosta.' }],
  ['park-zdena', { opis: 'Mala zelena površina u naselju Zdena.' }],
  ['park-centar', { opis: 'Uređena zelena površina u gradskom središtu.' }],
  ['park-kort', { opis: 'Mali gradski park u blizini trgovine KORT.' }],
  ['park-kikic', { opis: 'Zelena površina u blizini Osnovne škole „Hasan Kikić“.' }],
  ['policija', { opis: 'Stanica koja obavlja policijske poslove na području Sanskog Mosta.' }],
  ['sud', { opis: 'Zgrada Općinskog suda u Sanskom Mostu.' }],
  ['korzo-w1081822605', { opis: 'Noćni lokal Camel u gradskom području Korza.' }],
  ['korzo-w959149546', { opis: 'Poslovnica lanca drogerija dm na Korzu, s proizvodima za njegu i domaćinstvo.' }],
  ['korzo-w510374623', { opis: 'Mjesto za iznajmljivanje četverotočkaša (quadova) u gradskom dijelu Sanskog Mosta.' }],
  ['korzo-w1081822582', { opis: 'Lokal GameZone u gradskom području Korza.' }],
  ['korzo-w1081824428', { opis: 'Kafić La Scala na gradskom Korzu.' }],
  ['korzo-w387998908', { opis: 'Zgrada kina Sana na Korzu. Nekadašnji izgled kina vidi se na sačuvanoj gradskoj razglednici.' }],
  ['milksan', { opis: 'Mljekara u Sanskom Mostu koja se bavi preradom mlijeka i proizvodnjom mliječnih proizvoda.', veza: 'https://sanskimost.gov.ba/brosura/' }],
  ['remus', { opis: 'Proizvodni pogon kompanije REMUS u Sanskom Mostu.' }],
  ['firma-w686399779', { opis: 'Proizvodni pogon firme GAT za obradu metala i izradu mašinskih dijelova, u industrijskoj zoni Šejkovača.', veza: 'https://sanskimost.gov.ba/brosura/' }],
  ['firma-w1082298687', { opis: 'Proizvodna hala firme GAT u industrijskoj zoni Šejkovača.' }],
  ['firma-w686399797', { opis: 'Poslovni objekat firme Bosnia Granit u Šejkovači.' }],
  ['sap', { opis: 'Poslovni objekat stolarije SAP u Sanskom Mostu.' }],
  ['cnc-lab', { opis: 'Pogon za preciznu CNC obradu i izradu mašinskih dijelova u Sanskom Mostu.', veza: 'https://sanskimost.gov.ba/brosura/' }],
]);

const dodatniOpisi = new Map<string, { opis: string; veza?: string }>([
  ['blihe', { opis: 'Vodopad na rijeci Blihi visok je oko 56 metara i zaštićen je kao spomenik prirode.' }],
  ['dabarska', { opis: 'Kraška pećina uz izvor rijeke Dabar, s vodom u unutrašnjosti i tragovima praistorijskog života.' }],
  ['hrustovacka', { opis: 'Pećina kod Hrustova u kojoj su pronađeni predmeti iz praistorije, uključujući keramiku vučedolske kulture.' }],
  ['bobijasko-oko', { opis: 'Okomita kraška jama koja iz ptičje perspektive podsjeća na oko.' }],
  ['tvrdjava-kamengrad', { opis: 'Ostaci srednjovjekovne tvrđave iznad Donjeg Kamengrada. Tvrđava se spominje 1374. godine.' }],
  ['musala-kamengrad', { opis: 'Mjesto za molitvu na otvorenom iz osmanskog perioda u Donjem Kamengradu.' }],
  ['susnjar', { opis: 'Memorijalni kompleks na južnoj padini Šušnjara posvećen je žrtvama fašističkog terora i borcima Narodnooslobodilačke borbe.' }],
  ['slapovi-sanice', {
    opis: 'Niz manjih slapova i kaskada na Sanici kod Vrhpolja, u blizini ušća u Sanu.',
    veza: 'https://www.nezavisne.com/zivot-stil/putovanje/Usce-Sanice-u-Sanu-prezivjeli-komadic-raja-na-zemlji/913686',
  }],
  ['kerkezova', {
    opis: 'Kraška pećina evidentirana među prirodnim znamenitostima sanskog područja. Spominje se i u geografskom pregledu Grmeča.',
    veza: 'https://geoubih.ba/V2/Izdanja/Actavol5br10/14.%20Behram%20Selma%20-%20Grmec.pdf#page=10',
  }],
  ['dvogrla', {
    opis: 'Kraška pećina na Grmeču, udaljena od seoskih i šumskih puteva.',
    veza: 'https://www.nezavisne.com/novosti/drustvo/Pecina-Dvogrla-u-njedrima-Grmeca-puna-tajni/706744',
  }],
  ['japra-izvor', {
    opis: 'Izvorišni dio Japre, jedne od rječica sanskog područja.',
    veza: 'https://sanskimost.gov.ba/historija-opcine-sanski-most/',
  }],
]);
export function dopuniMjesto(objekat: Objekat): Objekat {
  const { id } = objekat;
  if (objekat.vrsta === 'Stambena zgrada') return {
    ...objekat,
    naziv: 'Stambena zgrada',
    dijelovi: id === 'vkb-gradnja' ? obrisZgradeVkb : objekat.dijelovi,
  };
  if (id === 'sup') return {
    ...objekat,
    vrsta: 'Školska radionica',
    opis: 'Ovdje učenici Mješovite srednje škole obavljaju praktičnu nastavu za zanimanja kao što su mehaničar i bravar.',
  };
  if (id === 'celic') return {
    ...objekat,
    opis: 'Čelićka pećina nalazi se na Čelić kosi u slivu Sanice. Geografski rad o slivu izdvaja je među većim pećinama tog područja, zajedno s Vranom i Dvogrlom.',
    veza: 'https://geoubih.ba/V2/Izdanja/ActaVol3br6/7.%20Temimovic%20-%20Sanica.pdf#page=10',
  };
  const detalji = opisiMjesta.get(id);
  const dopuna = dodatniOpisi.get(id);
  const vrsta = vrsteObjekata.get(id) ?? objekat.vrsta;
  const opisPumpe = vrsta === 'Benzinska pumpa' ? 'Benzinska stanica za točenje goriva u Sanskom Mostu.' : undefined;
  return {
    ...objekat,
    naziv: detalji?.naziv ?? objekat.naziv,
    vrsta,
    dijelovi: id === 'mulez' ? obrisMostaMulez : objekat.dijelovi,
    opis: detalji?.opis || objekat.opis || dopuna?.opis || opisPumpe,
    veza: detalji?.veza || objekat.veza || dopuna?.veza,
  };
}
