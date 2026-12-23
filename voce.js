// La voce e i suoni. Il gioco usa solo: voce.sblocca(), voce.di(frase, frase…), voce.zitto(), voce.clic()
// Se la frase ha un file audio usa quello, altrimenti parla la voce dell'iPad.
window.voce = (() => {
  let contesto = null, corrente = null, turno = 0;
  const suoni = new Map();

  function sblocca() { // iPad permette l'audio solo dopo un tocco
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const primo = !contesto;
    if (primo) contesto = new AC();
    if (contesto.state !== "running") contesto.resume();
    if (primo && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  }

  function carica(url) {
    if (!suoni.has(url)) {
      const p = fetch(url)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((d) => new Promise((ok, no) => contesto.decodeAudioData(d, ok, no)));
      p.catch(() => suoni.delete(url));
      suoni.set(url, p);
    }
    return suoni.get(url);
  }

  function zitto() {
    turno++;
    try { corrente?.stop(); } catch { /* già finito */ }
    corrente = null;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  }

  function sintesi(testo) {
    return new Promise((fine) => {
      if (!("speechSynthesis" in window)) return fine();
      const u = new SpeechSynthesisUtterance(testo);
      u.lang = "it-IT";
      const italiane = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("it"));
      const v = italiane.find((x) => /premium|enhanced|migliorat/i.test(x.name)) || italiane[0];
      if (v) u.voice = v;
      u.rate = 0.9;
      const limite = setTimeout(fine, 1500 + testo.length * 110);
      u.onend = u.onerror = () => { clearTimeout(limite); fine(); };
      speechSynthesis.speak(u);
    });
  }

  // Il file e il testo di una frase: una chiave di FRASI, oppure una figura
  function cerca(cosa) {
    if (cosa.voce) return { file: cosa.voce, testo: cosa.frase }; // stati e bandiere
    const chiave = cosa.id ? `figura/${cosa.id}` : cosa, testo = FRASI[chiave], a = AUDIO[chiave];
    return { file: a?.testo === testo ? a?.file : null, testo };
  }

  function suona(suono) {
    return new Promise((fine) => {
      const s = contesto.createBufferSource();
      s.buffer = suono;
      s.connect(contesto.destination);
      const limite = setTimeout(fine, suono.duration * 1000 + 1500);
      s.onended = () => { clearTimeout(limite); fine(); };
      corrente = s;
      s.start();
    });
  }

  // Dice una o più frasi, una dopo l'altra
  async function di(...cose) {
    zitto();
    const mio = turno;
    const frasi = cose.map(cerca).map((f) => ({
      ...f, suono: f.file && contesto ? carica(f.file).catch(() => null) : null,
    }));
    for (const f of frasi) {
      const suono = await f.suono;
      if (mio !== turno) return;
      await (suono ? suona(suono) : sintesi(f.testo));
      if (mio !== turno) return;
    }
  }

  function clic() { // il pezzo che si incastra
    if (!contesto) return;
    const t = contesto.currentTime;
    [[520, 0], [880, 0.06]].forEach(([freq, dopo]) => {
      const o = contesto.createOscillator(), g = contesto.createGain();
      o.type = "triangle";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + dopo);
      g.gain.exponentialRampToValueAtTime(0.25, t + dopo + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dopo + 0.12);
      o.connect(g).connect(contesto.destination);
      o.start(t + dopo);
      o.stop(t + dopo + 0.14);
    });
  }

  return { sblocca, di, zitto, clic };
})();
