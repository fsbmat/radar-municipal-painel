// Substituto mínimo do motor do painel do claude.ai, para a versão estática (GitHub Pages).
// A página usa só dash.data(id) e dash.draw(nome[, fn]). Os dados vêm de dados/<id>.json.gz.
// Desenhos em abas escondidas esperam a aba abrir; cada desenho refaz quando os dados que leu chegam.
window.dash = (() => {
  const dados = {};          // id -> {status, data, message}
  const fns = {};            // nome -> fn(el)
  const usa = {};            // id -> Set(nome): quais desenhos leram cada base
  const pilha = [];
  let pronto = false;
  const visivel = (el) => el.isConnected && !el.closest('[hidden]');

  const roda = (nome, todos) => {
    const fn = fns[nome]; if (!fn) return;
    document.querySelectorAll(`[data-draw="${CSS.escape(nome)}"]`).forEach((el) => {
      if (!todos && !visivel(el)) return;
      pilha.push(nome);
      try { fn(el); } catch (e) { console.error('desenho ' + nome, e); }
      pilha.pop();
    });
  };

  const chegou = (id) => { if (pronto) (usa[id] || new Set()).forEach((n) => roda(n)); };

  const data = (id) => {
    if (pilha.length) (usa[id] = usa[id] || new Set()).add(pilha[pilha.length - 1]);
    let s = dados[id];
    if (!s) {
      s = dados[id] = {status: 'loading', data: []};
      // os dados vêm comprimidos (dados/<id>.json.gz) e são abertos aqui mesmo
      fetch('dados/' + id + '.json.gz')
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json(); })
        .then((j) => { s.data = Array.isArray(j) ? j : (j.rows || []); s.status = 'ok'; chegou(id); })
        .catch((e) => { s.status = 'error'; s.message = String(e); console.error('dados ' + id, e); chegou(id); });
    }
    return {status: s.status, data: s.data, message: s.message, columns: s.data.length ? Object.keys(s.data[0]) : []};
  };

  const draw = (nome, fn) => {
    if (fn) { fns[nome] = fn; if (pronto) roda(nome); return; }
    if (pronto) roda(nome);
  };

  // tudo o que está visível; chamado depois que todos os scripts da página rodaram
  const tudo = () => Object.keys(fns).forEach((n) => roda(n));
  const iniciar = () => {
    pronto = true; tudo();
    document.querySelectorAll('[role=tab]').forEach((b) => b.addEventListener('click', () => requestAnimationFrame(tudo)));
    let w = window.innerWidth, t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (window.innerWidth !== w) { w = window.innerWidth; tudo(); } }, 200); });
  };
  return {data, draw, iniciar};
})();
