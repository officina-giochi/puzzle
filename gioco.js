// Il gioco: temi → figura → livello → puzzle → festa.
(() => {
  const LIVELLI = [
    { id: "facile", pezzi: 6, girati: false, sbiadita: true },
    { id: "medio", pezzi: 12, girati: false, sbiadita: false },
    { id: "difficile", pezzi: 12, girati: true, sbiadita: false },
  ];
  const AGGANCIO = 0.42;     // quanto vicino basta lasciare il pezzo (in lati di pezzo)
  const TOCCO = 12;          // px: sotto questo movimento è un tocco, non un trascinamento
  const BONUS = { id: "italia", pezzi: 20, girati: false, sbiadita: false };
  const A_LATO = 6;          // quante regioni alla volta ai lati dell'Italia
  const PRESA_MINIMA = 60;   // px: le regioni piccole si agganciano e si prendono da più lontano
  const MEMORIA = "puzzle:stelle";

  const $ = (id) => document.getElementById(id);
  const palco = $("palco");
  const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
  const caso = (lista) => lista[Math.floor(Math.random() * lista.length)];

  let gioco = null;   // la partita in corso
  let partita = 0;    // cambia a ogni partita: ferma le attese di quelle vecchie
  let scelta = null;  // figura scelta nel menu

  // ---------- Stelle salvate sull'iPad: { figura: [facile, medio, difficile] } ----------

  function leggiStelle() {
    try { return JSON.parse(localStorage.getItem(MEMORIA)) || {}; } catch { return {}; }
  }
  function segnaStella(figura, livello) {
    const s = leggiStelle();
    s[figura] = s[figura] || [0, 0, 0];
    s[figura][livello] = 1;
    try { localStorage.setItem(MEMORIA, JSON.stringify(s)); } catch { /* memoria piena o bloccata */ }
  }
  const stelleDi = (figura) => (leggiStelle()[figura] || [0, 0, 0]).lastIndexOf(1) + 1;

  // ---------- Menu ----------

  function mostra(id) {
    for (const s of ["menu", "figure", "livelli", "fine"]) $(s).classList.toggle("nascosto", s !== id);
  }

  async function miniatura(f, contenitore) {
    const k = 700 / Math.max(f.larghezza, f.altezza);
    const c = await taglio.disegna(f, Math.round(f.larghezza * k), Math.round(f.altezza * k));
    contenitore.prepend(c);
  }

  // I quattro temi, ognuno con la figura che lo rappresenta
  const TEMI = [
    { id: "animali", nome: "ANIMALI", figura: "panda" },
    { id: "cose", nome: "COSE", figura: "camion" },
    { id: "stati", nome: "STATI", figura: "stato-br" },
    { id: "bandiere", nome: "BANDIERE", figura: "bandiera-gb" },
  ];
  let tema = TEMI[0];

  function fermaPartita() {
    partita++;
    gioco = null;
    voce.zitto();
    palco.replaceChildren();
  }

  function creaTessera(f, nome, tocco) {
    const t = document.createElement("button");
    t.className = "tessera";
    t.setAttribute("aria-label", nome);
    t.innerHTML = '<div class="stelle"></div>';
    miniatura(f, t);
    t.addEventListener("click", () => { voce.sblocca(); tocco(); });
    return t;
  }

  for (const x of TEMI) {
    const t = creaTessera(FIGURE.find((f) => f.id === x.figura), x.nome, () => { tema = x; mostraFigure(); });
    t.classList.add("tema");
    t.dataset.tema = x.id;
    $("temi").appendChild(t);
  }

  // Il bonus: una bandierina per ogni stato, colorata quando è completato al difficile
  const STATI = FIGURE.filter((f) => f.tema === "stati");
  const conquistati = () => { const s = leggiStelle(); return STATI.filter((f) => s[f.id]?.[2]); };
  const aperto = () => conquistati().length === STATI.length;

  for (const f of STATI) {
    const i = document.createElement("img");
    i.src = f.bandiera;
    i.alt = "";
    i.dataset.id = f.id;
    $("bandierine").appendChild(i);
  }
  miniatura(ITALIA, $("bonus-italia"));
  $("bonus").addEventListener("click", () => {
    voce.sblocca();
    if (aperto()) return inizia(ITALIA, 2);
    $("bonus").classList.remove("chiuso-no");
    void $("bonus").offsetWidth; // fa ripartire l'animazione
    $("bonus").classList.add("chiuso-no");
  });

  function mostraMenu() {
    fermaPartita();
    const fatti = conquistati();
    for (const i of $("bandierine").children) i.classList.toggle("fatta", fatti.some((f) => f.id === i.dataset.id));
    $("bonus").classList.toggle("aperto", aperto());
    $("bonus").classList.remove("chiuso-no", "appena-aperto");
    $("bonus-stelle").textContent = stelleDi("italia") ? "⭐" : "";
    mostra("menu");
  }

  function esciDalPuzzle() {
    if (gioco?.figura === ITALIA) mostraMenu(); else mostraFigure();
  }

  function mostraFigure() {
    fermaPartita();
    const figure = FIGURE.filter((f) => f.tema === tema.id);
    $("titolo-tema").textContent = tema.nome;
    $("griglia").style.setProperty("--colonne", Math.ceil(figure.length / 2));
    $("griglia").replaceChildren(...figure.map((f) => {
      const t = creaTessera(f, f.id, () => {
        scelta = f;
        $("anteprima").replaceChildren();
        miniatura(f, $("anteprima"));
        mostra("livelli");
      });
      t.querySelector(".stelle").textContent = "⭐".repeat(stelleDi(f.id));
      return t;
    }));
    mostra("figure");
  }

  // I tre pulsanti: pochi pezzi, tanti pezzi, tanti pezzi girati
  LIVELLI.forEach((l, n) => {
    const colonne = n ? 4 : 3, righe = n ? 3 : 2, s = n ? 24 : 36, passo = n ? 30 : 44;
    let quadri = "";
    for (let r = 0; r < righe; r++) for (let c = 0; c < colonne; c++) {
      const x = 80 + (c - (colonne - 1) / 2) * passo, y = 50 + (r - (righe - 1) / 2) * passo;
      const giro = l.girati ? [18, -28, 40, -14, 30, -40][(r * 5 + c * 3) % 6] : 0;
      quadri += `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="5" fill="#fff" transform="rotate(${giro} ${x} ${y})"/>`;
    }
    const b = document.createElement("button");
    b.className = "livello";
    b.setAttribute("aria-label", l.id);
    b.innerHTML = `<svg viewBox="0 0 160 100">${quadri}</svg>`;
    b.addEventListener("click", () => { voce.sblocca(); inizia(scelta, n); });
    $("scelta-livello").appendChild(b);
  });

  $("ai-temi").addEventListener("click", mostraMenu);
  $("indietro").addEventListener("click", mostraFigure);
  $("al-menu").addEventListener("click", () => esciDalPuzzle());
  $("ancora").addEventListener("click", () => {
    voce.sblocca();
    const nuova = caso(FIGURE.filter((f) => f !== gioco.figura));
    tema = TEMI.find((x) => x.id === nuova.tema); // la casetta riporta al suo tema
    inizia(nuova, gioco.figura === ITALIA ? 1 : gioco.numeroLivello);
  });

  // ---------- Inizio di un puzzle ----------

  // Il contorno: la sagoma chiara con un bordo scuro
  function creaContorno(intera, bordo, sbiadita, regioni) {
    const c = document.createElement("canvas");
    c.width = intera.width + bordo * 2;
    c.height = intera.height + bordo * 2;
    const g = c.getContext("2d");
    const tinta = (colore) => {
      const t = document.createElement("canvas");
      t.width = intera.width;
      t.height = intera.height;
      const h = t.getContext("2d");
      h.drawImage(intera, 0, 0);
      h.globalCompositeOperation = "source-in";
      h.fillStyle = colore;
      h.fillRect(0, 0, t.width, t.height);
      return t;
    };
    const scura = tinta("#4a3a24");
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12;
      g.drawImage(scura, bordo + Math.cos(a) * bordo, bordo + Math.sin(a) * bordo);
    }
    g.drawImage(tinta("#fffaf0"), bordo, bordo);
    if (sbiadita) {
      g.globalAlpha = 0.3;
      g.drawImage(intera, bordo, bordo);
    }
    if (regioni) { // i confini delle regioni, leggeri
      g.translate(bordo, bordo);
      g.scale(intera.width / ITALIA.larghezza, intera.height / ITALIA.altezza);
      g.lineWidth = 4;
      g.strokeStyle = "rgba(74, 58, 36, 0.4)";
      for (const r of regioni) g.stroke(new Path2D(r.forma));
    }
    return c;
  }

  function metti(canvas, x, y, w, h) {
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.style.translate = `${x}px ${y}px`;
    palco.appendChild(canvas);
  }

  async function inizia(figura, numeroLivello) {
    const mia = ++partita;
    const bonus = figura === ITALIA;
    const livello = bonus ? BONUS : LIVELLI[numeroLivello];
    voce.zitto();
    palco.replaceChildren();
    const larg = window.innerWidth, alt = window.innerHeight;
    palco.style.width = `${larg}px`;
    palco.style.height = `${alt}px`;
    palco.style.transform = "none";

    const k = Math.min(larg * 0.54 / figura.larghezza, alt * (bonus ? 0.94 : 0.72) / figura.altezza);
    const w = figura.larghezza * k, h = figura.altezza * k;
    const x0 = (larg - w) / 2, y0 = (alt - h) / 2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const intera = await taglio.disegna(figura, Math.round(w * dpr), Math.round(h * dpr));
    if (mia !== partita) return;
    const t = taglio.taglia(intera, figura, livello.pezzi);

    const bordo = Math.round(4 * dpr);
    metti(creaContorno(intera, bordo, livello.sbiadita, figura.regioni), x0 - bordo / dpr, y0 - bordo / dpr, w + 2 * bordo / dpr, h + 2 * bordo / dpr);
    metti(intera, x0, y0, w, h);
    intera.classList.add("intera", "visibile");

    gioco = { figura, numeroLivello, livello, larg, alt, x0, y0, w, h, dpr, t, intera, lato: t.lato / dpr, z: 10, pronto: false };
    gioco.posti = t.pezzi.map((p) => ({ x: x0 + p.cx / dpr, y: y0 + p.cy / dpr, pieno: false }));
    gioco.pezzi = t.pezzi.map((p, n) => ({
      n, dati: p, canvas: p.canvas, vaBene: p.vaBene,
      x: gioco.posti[n].x, y: gioco.posti[n].y,
      mw: p.w / dpr / 2, mh: p.h / dpr / 2,
      giri: 0, fisso: false, dito: null, inAttesa: false,
      regione: figura.regioni?.[n].id,
      raggio: Math.max(t.lato / dpr * AGGANCIO, bonus ? PRESA_MINIMA : 0),
    }));
    adatta();
    mostra(null);

    await attendi(2000); // si guarda la figura intera
    if (mia !== partita) return;
    for (const p of gioco.pezzi) {
      p.canvas.className = "pezzo";
      p.canvas.style.width = p.canvas.style.height = `${p.dati.lato / dpr}px`;
      disponi(p);
      palco.appendChild(p.canvas);
    }
    intera.classList.remove("visibile");
    await attendi(500);
    if (mia !== partita) return;
    if (livello.girati) for (const p of gioco.pezzi) p.giri = 1 + Math.floor(Math.random() * 3);
    if (bonus) preparaLati(); else spargi();
    for (const p of gioco.pezzi) {
      if (p.inAttesa) continue;
      p.canvas.style.zIndex = ++gioco.z;
      muovi(p, "scivola");
    }
    await attendi(420);
    if (mia !== partita) return;
    gioco.pronto = true;
    // Lo spiega finché non ha vinto un puzzle con i pezzi girati
    if (livello.girati && !Object.values(leggiStelle()).some((s) => s[2])) voce.di("frase/gira");
  }

  function disponi(p, ingrandito = 1) {
    const m = p.dati.lato / gioco.dpr / 2;
    // "translate" a parte: così le animazioni girano intorno al centro del pezzo
    p.canvas.style.translate = `${p.x - m}px ${p.y - m}px`;
    p.canvas.style.transform = `rotate(${p.giri * 90}deg) scale(${ingrandito})`;
  }

  function muovi(p, come) {
    p.canvas.classList.remove("scivola", "gira", "scatta", "preso", "dondola", "arriva");
    if (come) p.canvas.classList.add(come);
    disponi(p);
  }

  // Italia: sei regioni a lato, le altre aspettano il loro turno
  function preparaLati() {
    const { larg, alt, x0, w } = gioco;
    const mescolati = [...gioco.pezzi].sort(() => Math.random() - 0.5);
    mescolati.forEach((p, k) => {
      if (k < A_LATO) mettiALato(p, k);
      else { p.inAttesa = true; p.canvas.style.opacity = 0; }
    });
    gioco.coda = mescolati.slice(A_LATO);
    function mettiALato(p, posto) {
      const sinistra = posto < A_LATO / 2, largo = Math.max(p.mw * 2 + 12, x0);
      p.posto = posto;
      p.x = p.casaX = sinistra ? largo / 2 : larg - largo / 2;
      // sotto i due pulsanti negli angoli
      p.y = p.casaY = alt * (0.12 + 0.88 * (posto % (A_LATO / 2) + 0.5) / (A_LATO / 2));
    }
    gioco.mettiALato = mettiALato;
  }

  function arrivaIlProssimo(posto) {
    const p = gioco.coda.shift();
    if (!p) return;
    gioco.mettiALato(p, posto);
    p.inAttesa = false;
    p.canvas.style.zIndex = ++gioco.z;
    muovi(p, null);
    p.canvas.style.opacity = "";
    p.canvas.classList.add("arriva");
  }

  // Sparge i pezzi intorno alla sagoma: prova tante disposizioni e tiene quella
  // con meno sovrapposizioni
  function spargi() {
    const { larg, alt, x0, y0, w, h, t } = gioco;
    const angolo = alt * 0.12, B = 10;
    const ostacoli = [
      { x0: 0, y0: 0, x1: angolo, y1: angolo, peso: 6 },
      { x0: larg - angolo, y0: 0, x1: larg, y1: angolo, peso: 6 },
    ];
    // La sagoma vera, a blocchetti: così si usano anche gli spazi vuoti intorno
    for (let r = 0; r < B; r++) for (let c = 0; c < B; c++) {
      let pieno = false;
      for (let k = 0; k < 64 && !pieno; k++) {
        const x = Math.floor((c + (k % 8 + 0.5) / 8) / B * t.W), y = Math.floor((r + ((k >> 3) + 0.5) / 8) / B * t.H);
        pieno = t.di[y * t.W + x] >= 0;
      }
      if (pieno) ostacoli.push({ x0: x0 + c * w / B, y0: y0 + r * h / B, x1: x0 + (c + 1) * w / B, y1: y0 + (r + 1) * h / B, peso: 4 });
    }
    const comune = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    const ordine = [...gioco.pezzi].sort((a, b) => b.mw * b.mh - a.mw * a.mh);
    let migliore = null;
    for (let giro = 0; giro < 25 && !(migliore?.totale === 0); giro++) {
      const messi = [];
      let totale = 0;
      for (const p of ordine) {
        const girato = p.giri % 2, mx = girato ? p.mh : p.mw, my = girato ? p.mw : p.mh;
        let meglio = null;
        for (let k = 0; k < 250; k++) {
          const x = mx + 6 + Math.random() * (larg - 2 * mx - 12), y = my + 6 + Math.random() * (alt - 2 * my - 12);
          const r = { x0: x - mx - 4, y0: y - my - 4, x1: x + mx + 4, y1: y + my + 4 };
          let costo = 0;
          for (const o of messi) costo += comune(r, o.r);
          for (const o of ostacoli) costo += comune(r, o) * o.peso;
          if (!meglio || costo < meglio.costo) meglio = { costo, x, y, r, p };
          if (!costo) break;
        }
        messi.push(meglio);
        totale += meglio.costo;
      }
      if (!migliore || totale < migliore.totale) migliore = { totale, messi };
    }
    for (const { p, x, y } of migliore.messi) {
      p.x = p.casaX = x;
      p.y = p.casaY = y;
    }
  }

  // ---------- Dita ----------

  let scala = 1, sx = 0, sy = 0;
  function adatta() { // se la finestra cambia, il palco si ridimensiona tutto insieme
    if (!gioco) return;
    scala = Math.min(window.innerWidth / gioco.larg, window.innerHeight / gioco.alt);
    sx = (window.innerWidth - gioco.larg * scala) / 2;
    sy = (window.innerHeight - gioco.alt * scala) / 2;
    palco.style.transform = `translate(${sx}px, ${sy}px) scale(${scala})`;
  }
  window.addEventListener("resize", adatta);
  const punto = (e) => ({ x: (e.clientX - sx) / scala, y: (e.clientY - sy) / scala });

  // Il pezzo sotto il dito: guarda la forma vera, non il rettangolo; altrimenti il più vicino
  function pezzoSotto(x, y) {
    const liberi = gioco.pezzi.filter((p) => !p.fisso && !p.inAttesa && p.dito === null).sort((a, b) => b.canvas.style.zIndex - a.canvas.style.zIndex);
    for (const raggio of gioco.figura === ITALIA ? [0, 10, 22, 34, 46] : [0, 10, 22]) {
      for (const p of liberi) {
        for (let k = 0; k < (raggio ? 12 : 1); k++) {
          let dx = x + Math.cos(k * Math.PI / 6) * raggio - p.x, dy = y + Math.sin(k * Math.PI / 6) * raggio - p.y;
          for (let v = 0; v < p.giri % 4; v++) [dx, dy] = [dy, -dx];
          const L = p.dati.lato, px = Math.floor(dx * gioco.dpr + L / 2), py = Math.floor(dy * gioco.dpr + L / 2);
          if (px >= 0 && py >= 0 && px < L && py < L && p.dati.pixel[(py * L + px) * 4 + 3]) return p;
        }
      }
    }
    return null;
  }

  palco.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!gioco?.pronto || e.button > 0) return;
    const q = punto(e), p = pezzoSotto(q.x, q.y);
    if (!p) return;
    clearTimeout(p.attesa);
    p.dito = e.pointerId;
    p.presa = { x: q.x, y: q.y, dx: p.x - q.x, dy: p.y - q.y, mosso: false };
    p.canvas.style.zIndex = ++gioco.z;
    try { palco.setPointerCapture(e.pointerId); } catch { /* dito già alzato */ }
  });

  palco.addEventListener("pointermove", (e) => {
    const p = gioco?.pezzi.find((x) => x.dito === e.pointerId);
    if (!p) return;
    const q = punto(e);
    if (!p.presa.mosso) {
      if (Math.hypot(q.x - p.presa.x, q.y - p.presa.y) < TOCCO) return;
      p.presa.mosso = true;
      muovi(p, "preso");
    }
    p.x = q.x + p.presa.dx;
    p.y = q.y + p.presa.dy;
    disponi(p, 1.06);
  });

  function lascia(e) {
    const p = gioco?.pezzi.find((x) => x.dito === e.pointerId);
    if (!p) return;
    p.dito = null;
    if (p.presa.mosso) posa(p);
    else if (gioco.livello.girati && e.type === "pointerup") gira(p);
  }
  palco.addEventListener("pointerup", lascia);
  palco.addEventListener("pointercancel", lascia);
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- Regole ----------

  // Posti liberi abbastanza vicini al pezzo, dal più vicino
  function postiVicini(p) {
    return gioco.posti
      .map((s, k) => ({ s, k, d: Math.hypot(s.x - p.x, s.y - p.y) }))
      .filter((o) => !o.s.pieno && o.d < p.raggio)
      .sort((a, b) => a.d - b.d);
  }

  function provaAggancio(p) {
    const giusto = postiVicini(p).find((o) => p.vaBene[o.k] & (1 << (p.giri % 4)));
    if (!giusto) return false;
    const { s } = giusto;
    s.pieno = p.fisso = true;
    p.x = s.x;
    p.y = s.y;
    muovi(p, "scatta");
    p.canvas.classList.add("fisso");
    p.canvas.style.zIndex = 1;
    voce.clic();
    // Se qui sopra era rimasto un altro pezzo non ancora girato, torna a lato
    for (const a of gioco.pezzi) {
      if (!a.fisso && !a.inAttesa && a.dito === null && Math.hypot(a.x - s.x, a.y - s.y) < gioco.lato * 0.3) tornaACasa(a);
    }
    if (gioco.pezzi.every((x) => x.fisso)) finito(p);
    else if (p.regione) {
      voce.di(`regione/${p.regione}`);
      arrivaIlProssimo(p.posto);
    }
    return true;
  }

  function tornaACasa(p) {
    p.x = p.casaX;
    p.y = p.casaY;
    muovi(p, "scivola");
  }

  function sullaFigura(p) {
    const { t, x0, y0, dpr } = gioco;
    const x = Math.round((p.x - x0) * dpr), y = Math.round((p.y - y0) * dpr);
    return x >= 0 && y >= 0 && x < t.W && y < t.H && t.di[y * t.W + x] >= 0;
  }

  function posa(p) {
    if (provaAggancio(p)) return;
    const quasi = postiVicini(p).find((o) => p.vaBene[o.k]); // posto giusto, verso sbagliato
    if (quasi) {
      p.x = quasi.s.x;
      p.y = quasi.s.y;
      muovi(p, null);
      void p.canvas.offsetWidth; // fa ripartire l'animazione
      p.canvas.classList.add("dondola");
      return;
    }
    if (postiVicini(p).length || sullaFigura(p)) return tornaACasa(p);
    // Fuori dal contorno: resta dove l'ha lasciato, ma sempre dentro lo schermo
    p.x = p.casaX = Math.max(p.mw, Math.min(gioco.larg - p.mw, p.x));
    p.y = p.casaY = Math.max(p.mh, Math.min(gioco.alt - p.mh, p.y));
    muovi(p, "scatta");
  }

  function gira(p) {
    p.giri++;
    muovi(p, "gira");
    const mia = partita;
    p.attesa = setTimeout(() => { if (mia === partita && p.dito === null) provaAggancio(p); }, 230);
  }

  // ---------- Festa ----------

  function coriandoli() {
    for (let i = 0; i < 26; i++) {
      const s = document.createElement("div");
      s.className = "coriandolo";
      s.textContent = ["⭐", "✨", "🌟", "🎉"][i % 4];
      const a = Math.random() * Math.PI * 2, d = 200 + Math.random() * 300;
      s.style.left = "50vw";
      s.style.top = "50vh";
      s.style.setProperty("--dx", `${Math.cos(a) * d}px`);
      s.style.setProperty("--dy", `${Math.sin(a) * d}px`);
      s.style.setProperty("--rot", `${Math.random() * 360 - 180}deg`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1500);
    }
  }

  // Un complimento a caso, mai due volte di fila lo stesso
  let ultimo = null;
  function complimento() {
    ultimo = caso(Object.keys(FRASI).filter((k) => k.startsWith("complimento/") && k !== ultimo));
    return ultimo;
  }

  async function finito(ultimoPezzo) {
    const mia = partita, eraAperto = aperto();
    segnaStella(gioco.figura.id, gioco.numeroLivello);
    await attendi(350);
    if (mia !== partita) return;
    gioco.intera.classList.add("visibile", "festa"); // spariscono le linee dei tagli
    coriandoli();
    const frasi = ultimoPezzo.regione ? [`regione/${ultimoPezzo.regione}`, complimento()] : [complimento(), gioco.figura];
    await Promise.all([voce.di(...frasi), attendi(2300)]);
    if (mia !== partita) return;
    if (!eraAperto && aperto()) return festaDelBonus();
    $("stelle-fine").textContent = "⭐".repeat(gioco.numeroLivello + 1);
    mostra("fine");
  }

  // Completato l'ultimo stato al difficile: nel menu si apre il lucchetto
  function festaDelBonus() {
    mostraMenu();
    $("bonus").classList.add("appena-aperto");
    coriandoli();
    voce.di("frase/sbloccoItalia");
  }

  // ---------- Occhio e casetta ----------

  const occhio = $("occhio");
  occhio.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (gioco?.pronto) gioco.intera.classList.add("visibile");
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) {
    occhio.addEventListener(ev, () => {
      if (gioco?.pronto && !gioco.intera.classList.contains("festa")) gioco.intera.classList.remove("visibile");
    });
  }

  const esci = $("esci");
  let frame = 0;
  const fermaEsci = () => { cancelAnimationFrame(frame); esci.style.setProperty("--carica", "0%"); };
  esci.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const inizio = performance.now();
    const passo = (t) => {
      const f = Math.min(1, (t - inizio) / 1000);
      esci.style.setProperty("--carica", `${f * 100}%`);
      if (f < 1) { frame = requestAnimationFrame(passo); return; }
      fermaEsci();
      esciDalPuzzle();
    };
    frame = requestAnimationFrame(passo);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) esci.addEventListener(ev, fermaEsci);

  mostraMenu();

  // Uso senza internet: funziona solo in https, quindi dopo la pubblicazione.
  // Sul Mac si prova con http://localhost:8001/?offline
  const inCasa = ["localhost", "127.0.0.1"].includes(location.hostname);
  if ("serviceWorker" in navigator && isSecureContext && (!inCasa || location.search === "?offline")) {
    navigator.serviceWorker.register("sw.js").catch(() => { /* si riprova alla prossima apertura */ });
  }

  window.PUZZLE = { stato: () => gioco, inizia }; // per le prove
})();
