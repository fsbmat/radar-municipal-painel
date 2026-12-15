// ---------- Estado do painel: cidade e ano escolhidos, abas, seletor das 853 cidades ----------
// A cidade não é fixa: a página abre pedindo a escolha. Os dados da cidade (c_<ibge>) só são buscados depois dela.
window.rvC = (() => {
  const st = {cidade: null, ano: 2025, area: null};
  const nomes = new Set();          // desenhos que dependem da cidade ou do ano
  // tira o cinza de "carregando" antes de cada desenho; espera() o põe de volta se ainda estiver carregando
  const draw = (nome, fn) => { nomes.add(nome); dash.draw(nome, (el, ...a) => { el.classList.remove('dash-skeleton'); return fn(el, ...a); }); };
  const redesenha = () => {
    nomes.forEach((n) => dash.draw(n));
    Object.values(window.rvGrid ? rvGrid.grids : {}).forEach((g) => { g.st.page = 0; g.st.open = null; rvGrid.redraw(g); });
  };
  const set = (o) => { Object.assign(st, o); redesenha(); };
  const fonte = () => (st.cidade ? 'c_' + st.cidade : null);
  // linhas de um quadro da cidade; devolve {status, rows}
  const q = (quadro, filtro) => {
    if (!st.cidade) return {status: 'sem-cidade', rows: []};
    const r = dash.data(fonte());
    if (r.status !== 'ok') return {status: r.status, rows: [], r};
    let rows = r.data.filter((d) => d.q === quadro);
    if (filtro) rows = rows.filter(filtro);
    return {status: 'ok', rows};
  };
  // marca a origem no próprio desenho (o id do arquivo da cidade muda com a escolha)
  const marca = (el) => { if (st.cidade) el.setAttribute('data-source', fonte()); };
  // mensagem padrão quando não há cidade, os dados carregam ou falham
  const espera = (el, s, vazio) => {
    el.classList.toggle('dash-skeleton', s.status === 'loading');
    el.replaceChildren();
    const p = document.createElement('div'); p.className = 'rv-msg';
    p.textContent = s.status === 'sem-cidade' ? 'Escolha uma cidade.' : s.status === 'loading' ? 'Carregando os dados da cidade…'
      : s.status === 'ok' ? (vazio || 'Sem dado para esta cidade e ano.') : 'Não foi possível carregar os dados da cidade.';
    el.appendChild(p);
  };
  const nomeCidade = () => {
    const r = dash.data('mg_cidades');
    const c = r.status === 'ok' ? r.data.find((d) => d.ibge === st.cidade) : null;
    return c ? c.municipio : (st.cidade || '');
  };
  // indicadores de Minas do ano escolhido (um arquivo por ano)
  const ind = () => dash.data('mg_ind_' + st.ano);
  return {st, draw, set, q, marca, espera, fonte, nomeCidade, redesenha, ind};
})();

// cores do guia: entrada azul, saída laranja, terceira série verde, cinza = não fecha
window.RVK = {ent: '#257de0', sai: '#f47230', ter: '#00b894', cinza: '#9c9c9c', grade: '#e5e5e5'};

// ---------- abas ----------
(() => {
  const abas = [...document.querySelectorAll('.rv [role="tab"]')];
  abas.forEach((b) => b.addEventListener('click', () => {
    abas.forEach((x) => {
      const on = x === b;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      const p = document.getElementById(x.getAttribute('aria-controls'));
      if (p) p.hidden = !on;
    });
  }));
})();

// ---------- seletor de cidade e ano ----------
dash.draw('cidades-lista', (el) => {
  const r = dash.data('mg_cidades');
  if (r.status !== 'ok') { el.replaceChildren(); return; }
  el.replaceChildren(...[...r.data].sort((a, b) => a.municipio.localeCompare(b.municipio, 'pt-BR'))
    .map((d) => { const o = document.createElement('option'); o.value = d.municipio; return o; }));
});
rvC.draw('cidade-info', (el) => {
  const r = dash.data('mg_cidades');
  if (r.status !== 'ok' || !rvC.st.cidade) { el.textContent = r.status === 'ok' ? '853 cidades' : '—'; return; }
  const c = r.data.find((d) => d.ibge === rvC.st.cidade);
  el.textContent = c ? `IBGE ${c.ibge} · ${rv.num(c.populacao)} habitantes (${c.ano_pop}) · grupo de ${c.faixa}` : '—';
});
(() => {
  const inp = document.getElementById('rv-cidade');
  const ano = document.getElementById('rv-ano');
  const aviso = document.getElementById('rv-sem-cidade');
  const escolhe = () => {
    const r = dash.data('mg_cidades');
    if (r.status !== 'ok' || !inp) return;
    const alvo = rv.fold(inp.value).trim();
    if (!alvo) return;
    const c = r.data.find((d) => rv.fold(d.municipio) === alvo) || r.data.find((d) => d.ibge === alvo);
    if (!c || c.ibge === rvC.st.cidade) return;
    if (aviso) aviso.hidden = true;
    rvC.set({cidade: c.ibge, area: null});
  };
  if (inp) { inp.addEventListener('change', escolhe); inp.addEventListener('input', escolhe); }
  if (ano) ano.addEventListener('change', () => rvC.set({ano: +ano.value}));
  // clicar num ano de um gráfico troca o ano de tudo
  window.rvAno = (a) => { if (ano) ano.value = String(a); rvC.set({ano: +a}); };
  // clicar numa cidade do mapa troca a cidade
  window.rvCidade = (ib) => {
    const r = dash.data('mg_cidades');
    const c = r.status === 'ok' ? r.data.find((d) => d.ibge === ib) : null;
    if (!c) return;
    if (inp) inp.value = c.municipio;
    if (aviso) aviso.hidden = true;
    rvC.set({cidade: c.ibge, area: null});
  };
})();

// ---------- peças comuns ----------
window.rvP = (() => {
  // rodapé "Fonte / Como calculamos" a partir de uma linha
  const rodape = (el, d, extra) => {
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (!d) { el.textContent = '—'; return; }
    const p1 = document.createElement('p'); const b = document.createElement('b'); b.textContent = 'Fonte: ';
    p1.append(b, (d.fonte || '') + ' · ', rv.link(d.fonte_url, 'abrir a fonte ↗'));
    el.append(p1);
    if (d.como_calculamos || extra) {
      const p2 = document.createElement('p'); const b2 = document.createElement('b'); b2.textContent = 'Como calculamos (exemplo desta cidade): ';
      p2.append(b2, extra || d.como_calculamos); el.append(p2);
    }
    const o = rv.onde && rv.onde(d); if (o) el.append(o);
  };
  // rodapé de um cartão de Minas (mg_cartoes)
  const cartao = (el, id) => {
    const r = dash.data('mg_cartoes');
    if (r.status !== 'ok') return rv.msg(el, r);
    const c = r.data.find((x) => x.id === id);
    el.classList.remove('dash-skeleton'); el.replaceChildren();
    if (!c) return;
    const linha = (t, v) => { if (!v) return; const p = document.createElement('p'); const b = document.createElement('b'); b.textContent = t; p.append(b, v); el.append(p); };
    linha('Fonte: ', c.fonte); linha('Como se calcula: ', c.conta); linha('Como ler: ', c.como_ler); linha('Cuidado: ', c.cuidado);
    if (c.tabelas) linha('Tabelas: ', c.tabelas);
    const o = rv.onde && rv.onde({}, id); if (o) el.append(o);
  };
  const pct = (v, d = 1) => (v == null ? '—' : rv.num(v, d) + '%');
  const eixoX = (g, x, H, fmt, n) => g.append('g').attr('transform', `translate(0,${H})`).call(d3.axisBottom(x).ticks(n || 6).tickFormat(fmt)).call((s) => s.select('.domain').attr('stroke', RVK.grade));
  const eixoY = (g, y, W, fmt, n) => g.append('g').call(d3.axisLeft(y).ticks(n || 5).tickSize(-W).tickFormat(fmt))
    .call((s) => { s.select('.domain').remove(); s.selectAll('.tick line').attr('stroke', RVK.grade); });
  const curtoN = (v) => { const a = Math.abs(v); return a >= 1e9 ? rv.num(v / 1e9, 1) + ' bi' : a >= 1e6 ? rv.num(v / 1e6, 0) + ' mi' : a >= 1e3 ? rv.num(v / 1e3, 0) + ' mil' : rv.num(v, 0); };
  return {rodape, cartao, pct, eixoX, eixoY, curtoN};
})();
