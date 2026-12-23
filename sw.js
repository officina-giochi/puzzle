// Salva il gioco sull'iPad per farlo funzionare anche senza internet.
// app/sw.js è generato da strumenti/prepara_offline.py: modificare solo strumenti/sw_modello.js.
//
// FILE dice, per ogni file, l'impronta del suo contenuto. Il gioco parte sempre dalle copie
// salvate; quando si pubblica una versione nuova si scaricano solo i file cambiati.
const FILE = {
 "bandiere/au.svg": "5144db17aa74a9f4",
 "bandiere/br.svg": "3ede00d3470a13de",
 "bandiere/ca.svg": "d194326407c15e7c",
 "bandiere/gb.svg": "f7801dbbbd24f7a8",
 "bandiere/in.svg": "137577c3bc7a835c",
 "bandiere/ke.svg": "7fc7c758e6b1e9f8",
 "bandiere/mx.svg": "acfee768e64b6c49",
 "bandiere/us.svg": "6685147e024f7730",
 "bandiere/za.svg": "8f8fb4959128d530",
 "dati/figure.js": "42888e27ea4067bd",
 "dati/frasi.js": "6f4227003419733f",
 "dati/italia.js": "a5cbc23b3e8b9dcf",
 "gioco.js": "2ac5498fef6034fb",
 "icone/icona-180.png": "9f0fa0f00989ef04",
 "icone/icona-192.png": "04de368990ad1ac8",
 "icone/icona-512.png": "ccaa4e6d3f00842e",
 "immagini/camion.png": "34d927aa23e01582",
 "immagini/cane.png": "5191e3c79c406fe3",
 "immagini/castello.png": "abc201e58352aa43",
 "immagini/coccodrillo.png": "d15db8f3d8398acf",
 "immagini/elefante.png": "a22715cb375a8325",
 "immagini/formula1.png": "9da14326595b23ff",
 "immagini/gufo.png": "b813ac465070d9cb",
 "immagini/leone.png": "9a4051b5d9ad1f34",
 "immagini/nave.png": "966a5bd924de881e",
 "immagini/panda.png": "c526dcdc2c8254a9",
 "immagini/pinguino.png": "3c2fcc5b4f86fb47",
 "immagini/pista.png": "319596e86d9926e3",
 "immagini/razzo.png": "c6e616e06555e5ff",
 "immagini/tartaruga.png": "1e21673eb030e019",
 "immagini/trattore.png": "e1e093fff65408ce",
 "immagini/treno.png": "0e6d201eb0a55104",
 "index.html": "97cd1f00cc5ee807",
 "manifest.webmanifest": "4d8d49a991993bae",
 "stile.css": "64af83be2346a1a1",
 "taglio.js": "4c7b161a0b190ca9",
 "voce/AUS.mp3": "08b20f9c6150e651",
 "voce/BRA.mp3": "b531836e4d207daa",
 "voce/CAN.mp3": "bd969cd68fdf8287",
 "voce/GBR.mp3": "fefa8520e76a6691",
 "voce/IND.mp3": "a9636f932b240563",
 "voce/KEN.mp3": "a9f2fdd69cc36e25",
 "voce/MEX.mp3": "badebfc0968342bb",
 "voce/USA.mp3": "23039f96b389cf2b",
 "voce/ZAF.mp3": "b7a00a9cfec2ffe4",
 "voce/complimento/1.mp3": "4f18d1b94020ec08",
 "voce/complimento/2.mp3": "75388b2a57ca370e",
 "voce/complimento/3.mp3": "e78d7d30ef48283d",
 "voce/complimento/4.mp3": "4931dcaaf00dcb96",
 "voce/elenco.js": "fcfe13b172a4c9a5",
 "voce/figura/camion.mp3": "7c6e63d1cfd7fd21",
 "voce/figura/cane.mp3": "e2c7f5e9d9fbee4e",
 "voce/figura/castello.mp3": "d4852da2291b1bed",
 "voce/figura/coccodrillo.mp3": "589990d9135acee0",
 "voce/figura/elefante.mp3": "34a1127461dd4acf",
 "voce/figura/formula1.mp3": "48d3b1094ef59063",
 "voce/figura/gufo.mp3": "d94e37e186584ac8",
 "voce/figura/leone.mp3": "5feef6debd256500",
 "voce/figura/nave.mp3": "79d77761428a950e",
 "voce/figura/panda.mp3": "89cc695358bdc179",
 "voce/figura/pinguino.mp3": "a020d4c40031452b",
 "voce/figura/pista.mp3": "5d8c98c7b668ceea",
 "voce/figura/razzo.mp3": "e6d9fee6fade72d7",
 "voce/figura/tartaruga.mp3": "d91304cf2d4d91c0",
 "voce/figura/trattore.mp3": "193819dc80d8dfdb",
 "voce/figura/treno.mp3": "cc1c83332b9cf537",
 "voce/frase/gira.mp3": "eaf1fa6457262559",
 "voce/frase/sbloccoItalia.mp3": "2ab1272d1a42408f",
 "voce/regione/abruzzo.mp3": "24d11f039915751a",
 "voce/regione/basilicata.mp3": "c1a641a2522e314e",
 "voce/regione/calabria.mp3": "b3f5a8c9b8bb65cb",
 "voce/regione/campania.mp3": "78c00ee75f76a6dd",
 "voce/regione/emilia-romagna.mp3": "eaf47b382dd8acf9",
 "voce/regione/friuli-venezia-giulia.mp3": "0a7c0b9578d76ca9",
 "voce/regione/lazio.mp3": "f37cb46ed4f9b7ae",
 "voce/regione/liguria.mp3": "adb8663ac2c8ca32",
 "voce/regione/lombardia.mp3": "cd40e0d98546fc67",
 "voce/regione/marche.mp3": "0c8d0ea4edda88ad",
 "voce/regione/molise.mp3": "364447039b4d90f1",
 "voce/regione/piemonte.mp3": "274836890fb4c3dd",
 "voce/regione/puglia.mp3": "ae1b78a016671bcc",
 "voce/regione/sardegna.mp3": "4ee0cee19ef16beb",
 "voce/regione/sicilia.mp3": "d52c0d3d793347ac",
 "voce/regione/toscana.mp3": "b5c79a8150e97c50",
 "voce/regione/trentino-alto-adige.mp3": "25997d53d6656768",
 "voce/regione/umbria.mp3": "175f67c0ffc23366",
 "voce/regione/valle-daosta.mp3": "e3f2309b45159d38",
 "voce/regione/veneto.mp3": "4508ed308b40cd2d",
 "voce.js": "f4f8a3e42d6bde4e"
};
const MEMORIA = "puzzle-file";
const BASE = new URL("./", self.location).href;
const chiave = (nome) => `${BASE}${nome}?v=${FILE[nome]}`;

async function impronta(dati) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", dati));
  return [...b.slice(0, 8)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// Se la rete cade a metà, i file già salvati restano e la volta dopo si riprende da lì
async function salva(memoria, nome) {
  if (await memoria.match(chiave(nome))) return;
  const r = await fetch(BASE + nome, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${nome}: ${r.status}`);
  const dati = await r.arrayBuffer();
  if (await impronta(dati) !== FILE[nome]) throw new Error(`${nome}: versione diversa`);
  await memoria.put(chiave(nome), new Response(dati, { headers: { "Content-Type": r.headers.get("Content-Type") || "" } }));
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const memoria = await caches.open(MEMORIA);
    const coda = Object.keys(FILE);
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (coda.length) await salva(memoria, coda.shift());
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const memoria = await caches.open(MEMORIA);
    const buone = new Set(Object.keys(FILE).map(chiave));
    for (const r of await memoria.keys()) if (!buone.has(r.url)) await memoria.delete(r);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const indirizzo = url.origin + url.pathname;
  if (e.request.method !== "GET" || !indirizzo.startsWith(BASE)) return;
  const nome = indirizzo.slice(BASE.length) || "index.html";
  if (!Object.hasOwn(FILE, nome)) return;
  e.respondWith((async () => {
    const memoria = await caches.open(MEMORIA);
    return (await memoria.match(chiave(nome))) || fetch(e.request);
  })());
});
