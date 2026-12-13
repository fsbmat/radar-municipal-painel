// ---------- Aba "A cidade": 5.1 entrada × saída, 5.2 mês a mês, 5.3 áreas, 5.4 fluxo, 5.5 concentração ----------
const ciAno = () => rvC.st.ano;
const ciResumo = () => rvC.q('resumo');
const ciLinhaAno = () => { const s = ciResumo(); return s.rows.find((d) => d.ano === ciAno()); };

rvC.draw('ci-titulo', (el) => {
  if (!rvC.st.cidade) { el.textContent = 'Escolha uma cidade de Minas'; return; }
  el.textContent = `${rvC.nomeCidade()}/MG: de onde vem e para onde vai o dinheiro público`;
});

rvC.draw('ci-lead', (el) => {
  const s = ciResumo(); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = s.status === 'sem-cidade' ? 'Todas as contas abaixo saem dos bancos públicos do SICOM (TCE-MG), do Tesouro Nacional, da União, do Estado, do TSE e da Receita Federal.' : '—'; return; }
  const d = s.rows.find((x) => x.ano === ciAno());
  if (!d) { el.textContent = `Sem contas de ${ciAno()} para esta cidade.`; return; }
  const sit = d.situacao === 'fecha' ? 'Os números do SICOM e do Tesouro fecham neste ano.' : 'Atenção: neste ano o SICOM e o Tesouro não fecham entre si (diferença acima de 3%); os números servem de referência, mas ficam fora das comparações.';
  el.textContent = `Em ${d.ano}, entraram ${rv.curto(d.receita)} e a Prefeitura empenhou ${rv.curto(d.empenhado)} (pagou ${rv.curto(d.pago)}). ` +
    `Resultado: ${d.resultado >= 0 ? 'sobra' : 'falta'} de ${rv.curto(Math.abs(d.resultado))}. ` +
    (d.indice_pct != null ? `${rvP.pct(d.indice_pct)} do dinheiro empenhado tem destino rastreado (empresa, área ou tipo conhecidos), contando a folha, que sozinha é ${rvP.pct(d.folha_b_pct)}. ` : '') + sit;
});
rvC.draw('ci-lead-como', (el) => { const d = ciLinhaAno(); rvC.marca(el); rvP.rodape(el, d); });

rvC.draw('ci-avisos', (el) => {
  const s = rvC.q('aviso', (d) => d.ano === ciAno());
  if (s.status !== 'ok') return rvC.espera(el, s);
  rvC.marca(el);
  el.replaceChildren();
  if (!s.rows.length) { const li = document.createElement('li'); li.textContent = `Nenhuma falta registrada no SICOM para ${ciAno()}.`; el.append(li); return; }
  s.rows.forEach((d) => { const li = document.createElement('li'); if (d.aviso) li.textContent = d.aviso; else { const b = document.createElement('b'); b.textContent = `${d.assunto}: `; li.append(b, d.situacao || ''); } el.append(li); });
});

// ---------- 5.1 entrada × saída ----------
rvC.draw('ci-es-frase', (el) => {
  const s = ciResumo(); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const def = s.rows.filter((d) => d.resultado < 0);
  el.textContent = `De ${s.rows[0].ano} a ${s.rows[s.rows.length - 1].ano}, ${def.length ? `houve déficit (empenhou mais do que arrecadou) em ${def.map((d) => d.ano).join(', ')}` : 'a cidade não empenhou mais do que arrecadou em nenhum ano'}. ` +
    `Anos que não fecham entre SICOM e Tesouro: ${s.rows.filter((d) => d.situacao !== 'fecha').map((d) => d.ano).join(', ') || 'nenhum'}.`;
});
rvC.draw('ci-es', (el) => {
  const s = ciResumo();
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 280, m = {t: 10, r: 10, b: 28, l: 64};
  const {svg, W} = rv.svgFor(el, H, 'Receita, despesa empenhada e paga por ano');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const anos = s.rows.map((d) => d.ano);
  const x0 = d3.scaleBand().domain(anos).range([0, w]).padding(0.2);
  const ser = [['receita', RVK.ent, 'Receita'], ['empenhado', RVK.sai, 'Empenhado'], ['pago', RVK.ter, 'Pago']];
  const x1 = d3.scaleBand().domain(ser.map((x) => x[0])).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, d3.max(s.rows, (d) => Math.max(d.receita || 0, d.empenhado || 0, d.pago || 0)) * 1.05]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, rvP.curtoN);
  rvP.eixoX(g, d3.scaleBand().domain(anos).range([0, w]), h, (a) => a).selectAll('.tick text').attr('font-weight', (a) => a === ciAno() ? 700 : 400);
  const tip = rv.tooltip(el);
  s.rows.forEach((d) => {
    const gg = g.append('g').attr('transform', `translate(${x0(d.ano)},0)`).style('cursor', 'pointer').on('click', () => rvAno(d.ano));
    ser.forEach(([k, cor, nome]) => {
      if (d[k] == null) return;
      gg.append('rect').attr('x', x1(k)).attr('width', x1.bandwidth()).attr('y', y(d[k])).attr('height', h - y(d[k]))
        .attr('fill', d.situacao === 'fecha' ? cor : RVK.cinza).attr('opacity', d.ano === ciAno() ? 1 : 0.55)
        .on('mousemove', (ev) => { const [px, py] = d3.pointer(ev, el); tip.show([`${nome} em ${d.ano}: ${rv.brl(d[k], 0)}`, d.situacao === 'fecha' ? 'fecha entre SICOM e Tesouro' : 'não fecha: conferir'], px, py); })
        .on('mouseleave', () => tip.hide());
    });
  });
});
rvC.draw('ci-es-fonte', (el) => { rvC.marca(el); rvP.rodape(el, ciLinhaAno()); });

// ---------- 5.2 mês a mês ----------
rvC.draw('ci-mes-frase', (el) => {
  const s = rvC.q('mensal'); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const dez = s.rows.find((d) => d.ano === ciAno() && d.mes === 12);
  const outros = s.rows.filter((d) => d.mes === 12 && d.ano !== ciAno() && !d.incompleto).map((d) => d.pct_ano);
  if (!dez) { el.textContent = `Sem pagamentos de dezembro de ${ciAno()} no SICOM.`; return; }
  el.textContent = `Em ${ciAno()}, ${rvP.pct(dez.pct_ano)} do que a Prefeitura pagou no ano saiu em dezembro (um mês médio teria 8,3%). ` +
    (outros.length ? `Nos outros anos, dezembro ficou entre ${rvP.pct(d3.min(outros))} e ${rvP.pct(d3.max(outros))}.` : '');
});
rvC.draw('ci-mes', (el) => {
  const s = rvC.q('mensal');
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 260, m = {t: 10, r: 12, b: 28, l: 48};
  const {svg, W} = rv.svgFor(el, H, 'Parte do ano paga em cada mês');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const x = d3.scalePoint().domain(d3.range(1, 13)).range([0, w]).padding(0.3);
  const y = d3.scaleLinear().domain([0, Math.max(15, d3.max(s.rows, (d) => d.pct_ano) * 1.1)]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, (v) => v + '%');
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).tickFormat((mm) => MES[mm - 1])).call((q) => q.select('.domain').attr('stroke', RVK.grade));
  const outros = d3.rollups(s.rows.filter((d) => d.ano !== ciAno() && !d.incompleto), (v) => [d3.min(v, (d) => d.pct_ano), d3.max(v, (d) => d.pct_ano)], (d) => d.mes).sort((a, b) => a[0] - b[0]);
  if (outros.length) g.append('path').datum(outros).attr('fill', RVK.grade).attr('opacity', 0.9)
    .attr('d', d3.area().x((d) => x(d[0])).y0((d) => y(d[1][0])).y1((d) => y(d[1][1])));
  const este = s.rows.filter((d) => d.ano === ciAno()).sort((a, b) => a.mes - b.mes);
  g.append('path').datum(este).attr('fill', 'none').attr('stroke', RVK.sai).attr('stroke-width', 2.5).attr('d', d3.line().x((d) => x(d.mes)).y((d) => y(d.pct_ano)));
  const tip = rv.tooltip(el);
  g.selectAll('circle').data(este).join('circle').attr('cx', (d) => x(d.mes)).attr('cy', (d) => y(d.pct_ano)).attr('r', 4).attr('fill', RVK.sai)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${MES[d.mes - 1]}/${d.ano}: ${rvP.pct(d.pct_ano)} do ano`, rv.brl(d.pago, 0)], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvC.draw('ci-mes-fonte', (el) => { const s = rvC.q('mensal', (d) => d.ano === ciAno() && d.mes === 12); rvC.marca(el); rvP.rodape(el, s.rows[0]); });

// ---------- 5.3 áreas: treemap função → subfunção ----------
(() => { const b = document.getElementById('rv-area-voltar'); if (b) b.addEventListener('click', () => { b.hidden = true; rvC.set({area: null}); }); })();
const ciAreas = () => {
  const s = rvC.q('area', (d) => d.ano === ciAno());
  if (s.status !== 'ok') return s;
  const por = d3.rollups(s.rows, (v) => d3.sum(v, (d) => d.pago), (d) => d.funcao).map(([nome, pago]) => ({nome, pago})).sort((a, b) => b.pago - a.pago);
  return {status: 'ok', rows: s.rows, por, tot: d3.sum(por, (d) => d.pago)};
};
rvC.draw('ci-area-frase', (el) => {
  const s = ciAreas(); rvC.marca(el);
  if (s.status !== 'ok' || !s.por.length) { el.textContent = '—'; return; }
  const t = s.por.slice(0, 3).map((d) => `${d.nome} (${rvP.pct(100 * d.pago / s.tot)})`).join(', ');
  el.textContent = `Em ${ciAno()}, as três áreas que mais receberam foram ${t}. ` + (rvC.st.area ? `Abrindo ${rvC.st.area}, por subfunção.` : 'Clique numa área para abrir as subfunções.');
});
rvC.draw('ci-area', (el) => {
  const s = ciAreas();
  if (s.status !== 'ok' || !s.por.length) return rvC.espera(el, s);
  rvC.marca(el);
  const area = rvC.st.area;
  const folhas = area ? s.rows.filter((d) => d.funcao === area).map((d) => ({nome: d.subfuncao, pago: d.pago, linha: d}))
    : s.por.map((d) => ({nome: d.nome, pago: d.pago}));
  const H = 360;
  const {svg, W} = rv.svgFor(el, H, 'Pago por área de governo');
  const root = d3.hierarchy({children: folhas}).sum((d) => Math.max(0, d.pago || 0)).sort((a, b) => b.value - a.value);
  d3.treemap().size([W, H]).paddingInner(2).round(true)(root);
  const tot = root.value;
  const cor = d3.scaleSequential([0, folhas.length], (t) => d3.interpolateRgb('#257de0', '#cfe3f8')(t));
  const tip = rv.tooltip(el);
  const nd = svg.selectAll('g').data(root.leaves()).join('g').attr('transform', (d) => `translate(${d.x0},${d.y0})`)
    .style('cursor', area ? 'default' : 'pointer')
    .on('click', (ev, d) => { if (area) return; const b = document.getElementById('rv-area-voltar'); if (b) b.hidden = false; rvC.set({area: d.data.nome}); })
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([d.data.nome, `${rv.brl(d.value, 0)} · ${rvP.pct(100 * d.value / tot)} ${area ? 'da área' : 'do ano'}`], px, py); })
    .on('mouseleave', () => tip.hide());
  nd.append('rect').attr('width', (d) => d.x1 - d.x0).attr('height', (d) => d.y1 - d.y0).attr('fill', (d, i) => cor(i)).attr('rx', 3);
  nd.filter((d) => d.x1 - d.x0 > 70 && d.y1 - d.y0 > 30).append('text').attr('x', 6).attr('y', 16).attr('fill', (d, i) => i < folhas.length / 2 ? '#fff' : '#123').style('fill', (d, i) => i < folhas.length / 2 ? '#fff' : '#123')
    .text((d) => { const n = d.data.nome; const max = Math.floor((d.x1 - d.x0 - 10) / 7); return n.length > max ? n.slice(0, max - 1) + '…' : n; });
  nd.filter((d) => d.x1 - d.x0 > 70 && d.y1 - d.y0 > 44).append('text').attr('x', 6).attr('y', 32).style('fill', (d, i) => i < folhas.length / 2 ? '#fff' : '#123')
    .text((d) => rvP.pct(100 * d.value / tot));
});
rvC.draw('ci-area-fonte', (el) => {
  const s = rvC.q('area', (d) => d.ano === ciAno() && (!rvC.st.area || d.funcao === rvC.st.area));
  rvC.marca(el); rvP.rodape(el, s.rows.sort((a, b) => b.pago - a.pago)[0]);
});

// ---------- 5.4 do recurso ao fornecedor: Sankey desenhado em D3 (três colunas) ----------
rvC.draw('ci-fluxo-frase', (el) => {
  const s = rvC.q('fluxo', (d) => d.ano === ciAno()); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = '—'; return; }
  const l2 = s.rows.filter((d) => d.nivel === 2), tot = d3.sum(l2, (d) => d.pago);
  const top = d3.sum(l2.filter((d) => d.para !== 'demais credores'), (d) => d.pago);
  el.textContent = `Em ${ciAno()}, os 10 maiores credores ficaram com ${rvP.pct(100 * top / tot)} do pago. Entre eles podem estar a folha de pagamento e órgãos públicos (INSS, consórcios); os outros credores estão em "demais credores". Passe o mouse numa faixa para ver o valor.`;
});
rvC.draw('ci-fluxo', (el) => {
  const s = rvC.q('fluxo', (d) => d.ano === ciAno());
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 520, padN = 6, nw = 12;
  const {svg, W} = rv.svgFor(el, H, 'Do recurso ao fornecedor');
  const col = {1: 0, 2: 1, 3: 2};
  const nos = new Map();
  const no = (nome, c) => { const k = c + '|' + nome; if (!nos.has(k)) nos.set(k, {k, nome, c, ent: 0, sai: 0}); return nos.get(k); };
  const links = s.rows.map((d) => { const a = no(d.de, d.nivel === 1 ? 1 : 2), b = no(d.para, d.nivel === 1 ? 2 : 3); a.sai += d.pago; b.ent += d.pago; return {a, b, v: d.pago, d}; });
  const total = d3.sum(links.filter((l) => l.a.c === 1), (l) => l.v);
  const larg = Math.min(220, (W - 3 * nw) / 4);
  const xs = [0, (W - nw) / 2, W - nw - larg];
  const cols = [1, 2, 3].map((c) => [...nos.values()].filter((n) => n.c === c).sort((p, q) => Math.max(q.ent, q.sai) - Math.max(p.ent, p.sai)));
  const esc = d3.min(cols, (cs) => (H - padN * (cs.length - 1)) / d3.sum(cs, (n) => Math.max(n.ent, n.sai)));
  cols.forEach((cs, i) => { let y = 0; cs.forEach((n) => { n.x = i === 2 ? xs[2] + larg - nw : (i === 0 ? larg : xs[1]); n.y = y; n.h = Math.max(1, Math.max(n.ent, n.sai) * esc); n.oy = n.y; n.iy = n.y; y += n.h + padN; }); });
  cols[0].forEach((n) => { n.x = larg; });
  cols[2].forEach((n) => { n.x = W - larg - nw; });
  links.sort((p, q) => p.b.y - q.b.y);
  const tip = rv.tooltip(el);
  const cor = d3.scaleOrdinal(['#257de0', '#f47230', '#00b894', '#7259ad', '#c27c0e', '#00839e', '#9c9c9c']);
  svg.append('g').selectAll('path').data(links).join('path')
    .attr('d', (l) => { const t = l.v * esc; const y0 = l.a.oy + t / 2; l.a.oy += t; const y1 = l.b.iy + t / 2; l.b.iy += t; const x0 = l.a.x + nw, x1 = l.b.x, xm = (x0 + x1) / 2; l.t = t; return `M${x0},${y0}C${xm},${y0} ${xm},${y1} ${x1},${y1}`; })
    .attr('fill', 'none').attr('stroke', (l) => cor(l.a.c === 1 ? l.a.nome : l.b.nome)).attr('stroke-opacity', 0.35).attr('stroke-width', (l) => Math.max(1, l.t))
    .on('mousemove', (ev, l) => { const [px, py] = d3.pointer(ev, el); tip.show([`${l.a.nome} → ${l.b.nome}`, `${rv.brl(l.v, 0)} · ${rvP.pct(100 * l.v / total)} do ano`], px, py); })
    .on('mouseleave', () => tip.hide());
  const gn = svg.append('g').selectAll('g').data([...nos.values()]).join('g');
  gn.append('rect').attr('x', (n) => n.x).attr('y', (n) => n.y).attr('width', nw).attr('height', (n) => n.h).attr('fill', (n) => n.c === 2 ? '#555' : cor(n.nome));
  const curta = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  gn.filter((n) => n.h > 9).append('text').attr('x', (n) => n.c === 1 ? n.x - 4 : n.c === 3 ? n.x + nw + 4 : n.x + nw + 4).attr('y', (n) => n.y + n.h / 2 + 4)
    .attr('text-anchor', (n) => n.c === 1 ? 'end' : 'start').text((n) => curta(n.nome, Math.floor((larg - 8) / 8)));
});
rvC.draw('ci-fluxo-fonte', (el) => { const s = rvC.q('fluxo', (d) => d.ano === ciAno() && d.nivel === 2); rvC.marca(el); rvP.rodape(el, s.rows.sort((a, b) => b.pago - a.pago)[0]); });

// ---------- 5.5 concentração: Pareto + HHI + tabelas ----------
rvC.draw('ci-conc-frase', (el) => {
  const s = rvC.q('concentracao', (d) => d.ano === ciAno()); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = '—'; return; }
  const d = s.rows[0];
  el.textContent = `Em ${ciAno()}, ${rv.num(d.empresas)} empresas receberam ${rv.curto(d.total_empresas)}. As 5 maiores receberam ${rvP.pct(d.top5_pct)} do pago a empresas; ` +
    `HHI = ${rv.num(d.hhi, 0)} (acima de 2.500 = muito concentrado). Órgãos públicos (${rv.curto(d.orgaos_publicos)}) ficam fora desta conta.`;
});
rvC.draw('ci-pareto', (el) => {
  const s = rvC.q('pareto', (d) => d.ano === ciAno());
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 240, m = {t: 10, r: 14, b: 34, l: 48};
  const {svg, W} = rv.svgFor(el, H, 'Curva de Pareto dos pagamentos a empresas');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const n = s.rows[0].n;
  const x = d3.scaleLinear().domain([0, n]).range([0, w]);
  const y = d3.scaleLinear().domain([0, 100]).range([h, 0]);
  rvP.eixoY(g, y, w, (v) => v + '%');
  rvP.eixoX(g, x, h, (v) => rv.num(v));
  g.append('text').attr('x', w).attr('y', h + 30).attr('text-anchor', 'end').text('número de empresas, da que mais recebeu para a que menos recebeu');
  const pts = [{k: 0, pct_acum: 0}, ...s.rows.sort((a, b) => a.k - b.k)];
  g.append('path').datum(pts).attr('fill', 'none').attr('stroke', RVK.ent).attr('stroke-width', 2.5).attr('d', d3.line().x((d) => x(d.k)).y((d) => y(d.pct_acum)));
  const tip = rv.tooltip(el);
  g.selectAll('circle').data(s.rows).join('circle').attr('cx', (d) => x(d.k)).attr('cy', (d) => y(d.pct_acum)).attr('r', 3).attr('fill', RVK.ent)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`as ${rv.num(d.k)} maiores: ${rvP.pct(d.pct_acum)} do pago a empresas`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvGrid.make({name: 'cred', source: () => rvC.fonte() || 'mg_cidades', input: 'rv-cred-busca', sort: 'posicao', numeric: ['pago', 'pct_empresas'],
  search: ['credor', 'id_credor', 'natureza'], key: (d) => d.id_credor + d.ano,
  filter: (d) => d.q === 'credor' && d.ano === rvC.st.ano && !((document.getElementById('rv-cred-orgao') || {}).checked && d.orgao_publico),
  cells: (tr, d) => { rv.cell(tr, d.posicao, 'num'); rv.cell(tr, d.credor); rv.cell(tr, d.id_credor); rv.cell(tr, d.natureza || '—'); rv.cell(tr, rv.brl(d.pago, 0), 'num'); rv.cell(tr, d.pct_empresas == null ? '—' : rv.num(d.pct_empresas, 2), 'num'); rv.cell(tr, d.sancao || ''); }});
rvGrid.make({name: 'pes', source: () => rvC.fonte() || 'mg_cidades', sort: 'pago', dir: -1, numeric: ['pago'], search: ['credor'], key: (d) => d.id_credor + d.elemento + d.ano,
  filter: (d) => d.q === 'pessoa' && d.ano === rvC.st.ano,
  cells: (tr, d) => { rv.cell(tr, d.credor); rv.cell(tr, d.cpf_parcial || '—'); rv.cell(tr, d.elemento); rv.cell(tr, rv.brl(d.pago, 0), 'num'); }});
(() => { const c = document.getElementById('rv-cred-orgao'); if (c) c.addEventListener('change', () => { rvGrid.grids.cred.st.page = 0; rvGrid.redraw(rvGrid.grids.cred); }); })();
