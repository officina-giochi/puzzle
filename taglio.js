// IL TAGLIO: disegna una figura e la divide in pezzi.
//
//   taglio.disegna(figura, w, h)            → canvas con la figura intera (w, h in pixel)
//   taglio.taglia(canvas, figura, quanti)   → { lato, pezzi }
//
// Ogni pezzo: { canvas, lato (del canvas, quadrato), cx, cy (centro nella figura), w, h,
//               vaBene[k] } dove vaBene[k] contiene un bit per ogni verso (0-3) in cui
//               il pezzo, messo al posto k, dà un'immagine identica a quella giusta.
window.taglio = (() => {
  const caricate = new Map();

  function immagine(url) {
    if (!caricate.has(url)) {
      caricate.set(url, new Promise((ok, no) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => { caricate.delete(url); no(new Error(`Immagine mancante: ${url}`)); };
        img.src = url;
      }));
    }
    return caricate.get(url);
  }

  function nuovoCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  async function disegna(f, w, h) {
    const c = nuovoCanvas(w, h);
    const g = c.getContext("2d", { willReadFrequently: true });
    if (f.tipo === "italia") {
      g.scale(w / f.larghezza, h / f.altezza);
      g.lineJoin = "round";
      const forme = f.regioni.map((r) => new Path2D(r.forma));
      forme.forEach((forma, k) => { g.fillStyle = f.regioni[k].colore; g.fill(forma); });
      g.lineWidth = 7;
      g.strokeStyle = "#4a2413";
      forme.forEach((forma) => g.stroke(forma));
      return c;
    }
    const img = await immagine(f.immagine || f.bandiera);
    if (f.tipo !== "stato") {
      g.drawImage(img, 0, 0, w, h);
      return c;
    }
    // Stato: la bandiera (4:3) copre tutta la sagoma e viene ritagliata
    g.scale(w / f.larghezza, h / f.altezza);
    const forma = new Path2D(f.forma);
    g.clip(forma, "evenodd");
    const k = Math.max(f.larghezza / 4, f.altezza / 3);
    g.drawImage(img, (f.larghezza - 4 * k) / 2, (f.altezza - 3 * k) / 2, 4 * k, 3 * k);
    g.lineWidth = 8;
    g.lineJoin = "round";
    g.strokeStyle = "#4a2413";
    g.stroke(forma);
    return c;
  }

  // Cerca la griglia (misura e posizione) che dà circa `quanti` pezzi ben pieni
  function scegliGriglia(alfa, W, H, quanti) {
    const P = 4, w = Math.floor(W / P), h = Math.floor(H / P);
    const somma = new Int32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let riga = 0;
      for (let x = 0; x < w; x++) {
        if (alfa[(y * P * W + x * P) * 4 + 3]) riga++;
        somma[(y + 1) * (w + 1) + x + 1] = somma[y * (w + 1) + x + 1] + riga;
      }
    }
    const lim = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
    const pieni = (x0, y0, x1, y1) => {
      const a = lim(x0, w), b = lim(y0, h), c = lim(x1, w), d = lim(y1, h);
      return somma[d * (w + 1) + c] - somma[b * (w + 1) + c] - somma[d * (w + 1) + a] + somma[b * (w + 1) + a];
    };
    const base = Math.sqrt(somma[somma.length - 1] / quanti);
    let migliore = null;
    for (let f = 0.8; f <= 1.31; f += 0.05) {
      const s = base * f;
      for (let kx = 0; kx < 8; kx++) for (let ky = 0; ky < 8; ky++) {
        const ox = -kx / 8 * s, oy = -ky / 8 * s;
        let n = 0, briciole = 0, minimo = 1;
        for (let y = oy; y < h - 1; y += s) for (let x = ox; x < w - 1; x += s) {
          const q = pieni(x, y, x + s, y + s) / (s * s);
          if (q >= SOGLIA) { n++; minimo = Math.min(minimo, q); } else if (q > 0.02) briciole++;
        }
        const costo = Math.abs(n - quanti) * 2 + briciole * 0.5 - minimo;
        if (!migliore || costo < migliore.costo - 1e-9) migliore = { costo, ox: ox * P, oy: oy * P, sx: s * P, sy: s * P };
      }
    }
    return migliore;
  }
  const SOGLIA = 0.35; // un ritaglio più piccolo di così (rispetto al quadrato) si unisce al vicino

  // L'Italia: un pezzo per ogni regione, senza griglia
  function tagliaRegioni(canvas, figura) {
    const W = canvas.width, H = canvas.height;
    const dati = canvas.getContext("2d").getImageData(0, 0, W, H).data;
    const di = new Int32Array(W * H).fill(-1);
    const g = nuovoCanvas(W, H).getContext("2d", { willReadFrequently: true });
    g.scale(W / figura.larghezza, H / figura.altezza);
    figura.regioni.forEach((r, k) => {
      g.clearRect(0, 0, figura.larghezza, figura.altezza);
      g.fill(new Path2D(r.forma));
      const maschera = g.getImageData(0, 0, W, H).data;
      for (let i = 0; i < di.length; i++) if (maschera[i * 4 + 3] > 127) di[i] = k;
    });
    const pezzi = ritaglia(dati, di, figura.regioni.length, W, H);
    pezzi.forEach((p, k) => { p.vaBene = pezzi.map((_, q) => (q === k ? 1 : 0)); });
    return { lato: Math.sqrt(W * H / 40), pezzi, di, W, H };
  }

  // Un'immagine quadrata per ogni pezzo, con il bordo del taglio un po' più scuro.
  // di[i] dice a quale pezzo appartiene ogni pixel (-1 = nessuno)
  function ritaglia(dati, di, quanti, W, H) {
    const pezzi = Array.from({ length: quanti }, () => ({ x0: W, y0: H, x1: 0, y1: 0 }));
    for (let i = 0; i < di.length; i++) {
      if (di[i] < 0) continue;
      const p = pezzi[di[i]], x = i % W, y = (i - x) / W;
      if (x < p.x0) p.x0 = x;
      if (x >= p.x1) p.x1 = x + 1;
      if (y < p.y0) p.y0 = y;
      if (y >= p.y1) p.y1 = y + 1;
    }
    pezzi.forEach((p, k) => {
      p.w = p.x1 - p.x0;
      p.h = p.y1 - p.y0;
      p.lato = Math.max(p.w, p.h) + 4;
      const sin = Math.round((p.x0 + p.x1 - p.lato) / 2), alto = Math.round((p.y0 + p.y1 - p.lato) / 2);
      p.cx = sin + p.lato / 2;
      p.cy = alto + p.lato / 2;
      p.canvas = nuovoCanvas(p.lato, p.lato);
      const g = p.canvas.getContext("2d", { willReadFrequently: true });
      const img = g.createImageData(p.lato, p.lato);
      const altro = (i) => di[i] >= 0 && di[i] !== k;
      for (let y = p.y0; y < p.y1; y++) for (let x = p.x0; x < p.x1; x++) {
        const i = y * W + x;
        if (di[i] !== k) continue;
        const bordo = (x > 1 && altro(i - 2)) || (x < W - 2 && altro(i + 2)) || (y > 1 && altro(i - 2 * W)) || (y < H - 2 && altro(i + 2 * W));
        const luce = bordo ? 0.6 : 1, o = ((y - alto) * p.lato + x - sin) * 4;
        for (let c = 0; c < 3; c++) img.data[o + c] = dati[i * 4 + c] * luce;
        img.data[o + 3] = dati[i * 4 + 3];
      }
      g.putImageData(img, 0, 0);
      p.pixel = img.data;
    });
    return pezzi;
  }

  function taglia(canvas, figura, quanti) {
    if (figura.tipo === "italia") return tagliaRegioni(canvas, figura);
    const W = canvas.width, H = canvas.height;
    const dati = canvas.getContext("2d").getImageData(0, 0, W, H).data;
    const N = W * H;
    const griglia = figura.tipo === "bandiera"
      ? { ox: 0, oy: 0, sx: W / (quanti > 6 ? 4 : 3), sy: H / (quanti > 6 ? 3 : 2) }
      : scegliGriglia(dati, W, H, quanti);
    const { ox, oy, sx, sy } = griglia;
    const colonne = Math.ceil((W - ox) / sx - 1e-6), righe = Math.ceil((H - oy) / sy - 1e-6);
    const quadrato = sx * sy;

    // 1. A quale casella appartiene ogni pixel (-1 = fuori dalla figura)
    const casella = new Int32Array(N).fill(-1);
    const area = new Int32Array(colonne * righe);
    for (let y = 0, i = 0; y < H; y++) {
      const r = Math.min(righe - 1, Math.floor((y - oy) / sy));
      for (let x = 0; x < W; x++, i++) {
        if (!dati[i * 4 + 3]) continue;
        const c = r * colonne + Math.min(colonne - 1, Math.floor((x - ox) / sx));
        casella[i] = c;
        area[c]++;
      }
    }

    // 2. Gli incastri, solo per i disegni e solo dove c'è abbastanza figura intorno
    if (figura.tipo === "disegno") {
      const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H && dati[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 0;
      const linguetta = (px, py, dx, dy, a, b) => {
        if (area[a] < quadrato * SOGLIA || area[b] < quadrato * SOGLIA) return;
        const verso = Math.random() < 0.5 ? 1 : -1;
        const padrone = verso > 0 ? a : b, r = sx * 0.115;
        dx *= verso; dy *= verso;
        const cx = px + dx * sx * 0.15, cy = py + dy * sx * 0.15;
        for (let k = 0; k < 16; k++) {
          const t = k * Math.PI / 8;
          if (!dentro(cx + Math.cos(t) * r * 1.35, cy + Math.sin(t) * r * 1.35)) return;
        }
        if (!dentro(px - dx * r, py - dy * r)) return;
        for (let y = Math.floor(cy - sx * 0.3); y <= cy + sx * 0.3; y++) {
          for (let x = Math.floor(cx - sx * 0.3); x <= cx + sx * 0.3; x++) {
            if (!dentro(x, y)) continue;
            const lungo = (x - px) * dx + (y - py) * dy;         // quanto sporge
            const largo = Math.abs((x - px) * dy - (y - py) * dx); // distanza dall'asse
            const collo = lungo >= -1 && lungo < sx * 0.15 && largo < sx * 0.07;
            if (collo || Math.hypot(x - cx, y - cy) < r) casella[y * W + x] = padrone;
          }
        }
      };
      const caso = () => 0.5 + (Math.random() - 0.5) * 0.16;
      for (let r = 0; r < righe; r++) for (let c = 0; c < colonne; c++) {
        const k = r * colonne + c;
        if (c + 1 < colonne) linguetta(ox + (c + 1) * sx, oy + (r + caso()) * sy, 1, 0, k, k + 1);
        if (r + 1 < righe) linguetta(ox + (c + caso()) * sx, oy + (r + 1) * sy, 0, 1, k, k + colonne);
      }
    }

    // 3. Ritagli: gruppi di pixel attaccati della stessa casella
    const ritaglio = new Int32Array(N).fill(-1);
    const pila = new Int32Array(N);
    const ritagli = [];
    for (let i = 0; i < N; i++) {
      if (casella[i] < 0 || ritaglio[i] >= 0) continue;
      const id = ritagli.length, c = casella[i];
      let n = 0, area = 0, mx = 0, my = 0;
      pila[n++] = i;
      ritaglio[i] = id;
      while (n) {
        const p = pila[--n], x = p % W, y = (p - x) / W;
        area++; mx += x; my += y;
        const prova = (q) => { if (casella[q] === c && ritaglio[q] < 0) { ritaglio[q] = id; pila[n++] = q; } };
        if (x > 0) prova(p - 1);
        if (x < W - 1) prova(p + 1);
        if (y > 0) prova(p - W);
        if (y < H - 1) prova(p + W);
      }
      ritagli.push({ id, casella: c, area, mx, my, vicini: new Map() });
    }

    // 4. I ritagli troppo piccoli si uniscono al vicino con cui confinano di più
    const lega = (a, b) => {
      if (a === b || a < 0 || b < 0) return;
      ritagli[a].vicini.set(b, (ritagli[a].vicini.get(b) || 0) + 1);
      ritagli[b].vicini.set(a, (ritagli[b].vicini.get(a) || 0) + 1);
    };
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      if (x + 1 < W) lega(ritaglio[i], ritaglio[i + 1]);
      if (y + 1 < H) lega(ritaglio[i], ritaglio[i + W]);
    }
    const capo = ritagli.map((r) => r.id);
    const vivi = new Set(capo);
    while (vivi.size > 1) {
      let p = null;
      for (const id of vivi) if (!p || ritagli[id].area < p.area) p = ritagli[id];
      if (p.area >= quadrato * SOGLIA) break;
      let q = null, meglio = -Infinity;
      if (p.vicini.size) {
        for (const [id, n] of p.vicini) if (n > meglio) { meglio = n; q = ritagli[id]; }
      } else { // isola: con il ritaglio più vicino
        for (const id of vivi) {
          const r = ritagli[id];
          const d = -Math.hypot(r.mx / r.area - p.mx / p.area, r.my / r.area - p.my / p.area);
          if (r !== p && d > meglio) { meglio = d; q = r; }
        }
      }
      q.area += p.area; q.mx += p.mx; q.my += p.my;
      for (const [id, n] of p.vicini) {
        const v = ritagli[id];
        v.vicini.delete(p.id);
        if (v === q) continue;
        v.vicini.set(q.id, (v.vicini.get(q.id) || 0) + n);
        q.vicini.set(id, (q.vicini.get(id) || 0) + n);
      }
      vivi.delete(p.id);
      for (let k = 0; k < capo.length; k++) if (capo[k] === p.id) capo[k] = q.id;
    }

    // 5. Le immagini dei pezzi
    const numero = new Map([...vivi].map((id, k) => [id, k]));
    const di = ritaglio.map((r) => (r < 0 ? -1 : numero.get(capo[r])));
    const pezzi = ritaglia(dati, di, vivi.size, W, H);

    // 6. Quali pezzi sono uguali tra loro, anche girati (succede con le bandiere)
    const G = 24, mezzo = Math.max(...pezzi.map((p) => p.lato)) / 2;
    const impronta = (k, verso) => {
      const p = pezzi[k], out = new Float32Array(G * G * 4);
      for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) for (let s = 0; s < 16; s++) {
        let dx = ((gx + (s % 4 + 0.5) / 4) / G * 2 - 1) * mezzo, dy = ((gy + ((s >> 2) + 0.5) / 4) / G * 2 - 1) * mezzo;
        for (let v = 0; v < verso; v++) [dx, dy] = [dy, -dx];
        const x = Math.floor(p.cx + dx), y = Math.floor(p.cy + dy);
        if (x < 0 || y < 0 || x >= W || y >= H || di[y * W + x] !== k) continue;
        const i = (y * W + x) * 4, o = (gy * G + gx) * 4;
        for (let c = 0; c < 3; c++) out[o + c] += dati[i + c] / 16;
        out[o + 3] += 255 / 16;
      }
      return out;
    };
    const uguali = (a, b) => {
      let tot = 0, forti = 0;
      for (let i = 0; i < a.length; i++) {
        const d = Math.abs(a[i] - b[i]);
        tot += d;
        if (d > 90) forti++;
      }
      return tot / a.length < 3 && forti < a.length * 0.01;
    };
    const dritte = pezzi.map((_, k) => impronta(k, 0));
    pezzi.forEach((p, k) => {
      p.vaBene = new Array(pezzi.length).fill(0);
      for (let v = 0; v < 4; v++) {
        const mia = v ? impronta(k, v) : dritte[k];
        dritte.forEach((d, q) => { if (uguali(mia, d)) p.vaBene[q] |= 1 << v; });
      }
      p.vaBene[k] |= 1;
    });
    return { lato: Math.sqrt(quadrato), pezzi, di, W, H };
  }

  return { disegna, taglia };
})();
