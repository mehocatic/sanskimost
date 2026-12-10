# Sanski Most i 3D mapa

U korijenu je stranica Sanskog Mosta. U navigaciji otvori **3D mapa**. Mapa općine je na `/3d-mapa/`.

## Lokalna proba

Iz ovog foldera pokreni `node tools/preview.mjs` i otvori http://127.0.0.1:4173/. Skripta čita lokalne pločice iz postojećih foldera mape. Ako su pločice na drugom mjestu, prije pokretanja postavi `MAPA_PLOCICE` na folder koji sadrži `opcina.json` i direktorije pločica.

## Ponovna izgradnja mape

Izvor je u `map-app/`. Jednom instaliraj zavisnosti komandom `npm ci --prefix map-app`. Za lokalnu verziju pokreni `npm run build --prefix map-app`. Rezultat je u `3d-mapa/`.

Za objavu prvo postavi `VITE_PLOCICE` na javnu HTTPS adresu R2 s odgovarajućim prefiksom, pa ponovo izgradi mapu. Na toj adresi mapa očekuje `opcina.json`, popise, DZI opise i WebP pločice. CORS na R2 treba dozvoliti čitanje s domene stranice. U objavu ide izgrađeni folder `3d-mapa/` uz ostatak postojeće stranice.
