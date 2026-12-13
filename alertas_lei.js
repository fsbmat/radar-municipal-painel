// ---------- Abas "Fila de alertas" (6.9), "A lei está sendo cumprida?" e "Emendas e convênios" ----------
rvC.draw('al-casc-frase', (el) => {
  const s = rvC.q('alerta', (d) => d.ano === rvC.st.ano); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  if (!s.rows.length) { el.textContent = `${rvC.nomeCidade()} não fecha em ${rvC.st.ano} entre SICOM e Tesouro: fica fora da fila de alertas desse ano.`; return; }
  const pts = d3.sum(s.rows, (d) => d.conta), ind = s.rows.filter((d) => d.chave !== 'repasse' && d.conta);
  el.textContent = `Em ${rvC.st.ano}, pontuação ${rv.num(pts, 1)}: ${ind.length ? `${ind.length} indicador(es) entre as 5% piores das cidades do mesmo tamanho (${ind.map((d) => d.indicador.toLowerCase()).join('; ')})` : 'nenhum indicador entre as 5% piores'}` +
    `${s.rows.find((d) => d.chave === 'repasse' && d.conta) ? ', mais o peso de um repasse não explicado' : ''}. ${ind.length >= 3 ? 'Três ou mais: vale olhar com atenção.' : 'Menos de três: pode ser acaso.'}`;
});
rvC.draw('al-casc', (el) => {
  const s = rvC.q('alerta', (d) => d.ano === rvC.st.ano);
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s, 'Cidade-ano fora da fila (não fecha).');
  rvC.marca(el);
  let acc = 0;
  const rows = s.rows.map((d) => { const r = {n: d.indicador, v: d.conta, a: acc, d}; acc += d.conta; return r; });
  rows.push({n: 'Pontuação', v: acc, a: 0, tot: true});
  const H = 300, m = {t: 10, r: 10, b: 90, l: 40};
  const {svg, W} = rv.svgFor(el, H, 'Cascata da pontuação de alertas');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleBand().domain(rows.map((r) => r.n)).range([0, w]).padding(0.2), y = d3.scaleLinear().domain([0, Math.max(3, acc)]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, (v) => rv.num(v, 1), 4);
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).tickFormat((n) => (n.length > 22 ? n.slice(0, 21) + '…' : n)))
    .call((q) => q.select('.domain').attr('stroke', RVK.grade)).selectAll('text').attr('transform', 'rotate(-30)').attr('text-anchor', 'end');
  const tip = rv.tooltip(el);
  g.selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.n)).attr('width', x.bandwidth())
    .attr('y', (r) => y(r.a + r.v)).attr('height', (r) => Math.max(r.v ? 2 : 1, y(r.a) - y(r.a + r.v))).attr('fill', (r) => r.tot ? RVK.sai : r.v ? RVK.ent : RVK.grade)
    .on('mousemove', (ev, r) => { const [px, py] = d3.pointer(ev, el); tip.show(r.tot ? [`Pontuação: ${rv.num(r.v, 1)}`] : [r.n, `${r.d.percentil != null ? 'percentil ' + rv.num(r.d.percentil, 0) + '; ' : ''}soma ${rv.num(r.v, 1)}`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvC.draw('al-casc-fonte', (el) => rvP.cartao(el, 'pontuacao'));
rvC.draw('al-mg-frase', (el) => {
  const r = rvC.ind();
  if (r.status !== 'ok') { el.textContent = '—'; return; }
  const a = r.data.filter((d) => d.ano === rvC.st.ano && d.pontuacao != null);
  const tres = a.filter((d) => d.n_piores >= 3).length;
  el.textContent = `Em ${rvC.st.ano}, ${rv.num(a.length)} cidades fecham e entram na fila. Com 6 indicadores e o corte nas 5% piores, esperaríamos por acaso cerca de ${rv.num(a.length * 0.0022, 0)} cidade(s) com 3 ou mais (conta binomial, supondo indicadores independentes); ` +
    `observamos ${rv.num(tres)}. A tabela está ordenada pela pontuação; a cidade escolhida aparece destacada.`;
});
rvGrid.make({name: 'fila', source: () => 'mg_ind_' + rvC.st.ano, input: 'rv-al-busca', sort: 'pontuacao', dir: -1, numeric: ['n_piores', 'pontuacao', 'repasse_peso', 'estranheza_pctl'],
  search: ['municipio', 'piores_lista'], key: (d) => d.ibge + d.ano, filter: (d) => d.ano === rvC.st.ano && d.pontuacao != null, me: (d) => d.ibge === rvC.st.cidade,
  cells: (tr, d) => { rv.cell(tr, d.municipio); rv.cell(tr, d.faixa); rv.cell(tr, rv.num(d.n_piores), 'num'); rv.cell(tr, d.piores_lista || '—'); rv.cell(tr, rv.num(d.repasse_peso, 1), 'num'); rv.cell(tr, rv.num(d.pontuacao, 1), 'num'); rv.cell(tr, rv.num(d.estranheza_pctl, 0), 'num'); }});
rvC.draw('al-rep-frase', (el) => {
  const s = rvC.q('repasse'); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  el.textContent = s.rows.length ? `${rv.num(s.rows.length)} repasse(s) em que o que a Prefeitura declarou não bate com o que o pagador mandou e o diagnóstico automático não achou explicação. Força forte = diferença grande e repetida.`
    : 'Nenhum repasse sem explicação nesta cidade.';
});
rvGrid.make({name: 'rep', source: () => rvC.fonte() || 'mg_cidades', sort: 'ano', dir: -1, numeric: ['ano', 'diferenca'], search: ['pagador', 'item', 'diagnostico'], key: (d) => d.ano + d.pagador + d.item, filter: (d) => d.q === 'repasse',
  cells: (tr, d) => { rv.cell(tr, d.ano, 'num'); rv.cell(tr, d.pagador); rv.cell(tr, d.item); rv.cell(tr, rv.brl(d.diferenca, 0), 'num'); rv.cell(tr, d.forca); rv.cell(tr, d.diagnostico); }});

// ---------- A lei está sendo cumprida? ----------
const LEI = {pessoal_pct: [54, 'max', 'pessoal da Prefeitura'], camara_pct: [6, 'max', 'pessoal da Câmara'], saude_pct: [15, 'min', 'saúde'], educacao_pct: [25, 'min', 'educação'], fundeb_pct: [70, 'min', 'Fundeb nos salários']};
const leiFora = (k, v) => v != null && (LEI[k][1] === 'max' ? v > LEI[k][0] : v < LEI[k][0]);
rvC.draw('lei-frase', (el) => {
  const s = rvC.q('lei'); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = s.status === 'sem-cidade' ? 'Escolha uma cidade.' : '—'; return; }
  const rows = s.rows;
  const fora = rows.flatMap((d) => Object.keys(LEI).filter((k) => leiFora(k, d[k])).map((k) => `${LEI[k][2]} em ${d.ano} (${rvP.pct(d[k])})`));
  el.textContent = fora.length ? `${rvC.nomeCidade()} passou do limite ou ficou abaixo do mínimo em: ${fora.join('; ')}. Na educação, 2020 e 2021 têm a exceção da Emenda Constitucional 119 (pandemia).`
    : `${rvC.nomeCidade()} cumpriu os limites e mínimos declarados em todos os anos com dado.`;
});
rvGrid.make({name: 'lei', source: () => rvC.fonte() || 'mg_cidades', sort: 'ano', dir: -1, numeric: ['ano', 'pessoal_pct', 'camara_pct', 'saude_pct', 'educacao_pct', 'fundeb_pct'], search: ['ano'], key: (d) => d.ano, size: 10,
  filter: (d) => d.q === 'lei',
  cells: (tr, d) => { rv.cell(tr, d.ano, 'num'); Object.keys(LEI).forEach((k) => { const td = rv.cell(tr, rvP.pct(d[k]) + (leiFora(k, d[k]) ? ' ✕' : d[k] != null ? ' ✓' : ''), 'num'); if (leiFora(k, d[k])) td.style.color = RVK.sai; }); },
  extra: (d) => { const l = document.createElement('div'); l.className = 'rv-links'; l.append(rv.link(d.fonte_url_saude, 'saúde no SIOPS ↗'), rv.link(d.fonte_url_educacao, 'educação no SIOPE ↗')); return [l]; }});
const leiInd = () => rv.val('rv-lei-ind') || 'pessoal_pct';
(() => { const s = document.getElementById('rv-lei-ind'); if (s) s.addEventListener('change', () => rvC.redesenha()); })();
rvC.draw('lei-mg-frase', (el) => {
  const r = dash.data('mg_lei'), k = leiInd();
  if (r.status !== 'ok') { el.textContent = '—'; return; }
  const a = r.data.filter((d) => d.ano === rvC.st.ano && d[k] != null);
  const f = a.filter((d) => leiFora(k, d[k]));
  const c = a.find((d) => d.ibge === rvC.st.cidade);
  el.textContent = `Em ${rvC.st.ano}, ${rv.num(a.length)} cidades declararam ${LEI[k][2]}; ${rv.num(f.length)} ${LEI[k][1] === 'max' ? 'passaram do limite' : 'ficaram abaixo do mínimo'} de ${LEI[k][0]}%. ` +
    (c ? `${c.municipio}: ${rvP.pct(c[k])}, ${a.filter((d) => d[k] > c[k]).length + 1}ª maior de ${a.length}.` : '');
});
rvC.draw('lei-mg', (el) => {
  const r = dash.data('mg_lei'), k = leiInd();
  if (r.status !== 'ok') return rv.msg(el, r);
  const a = r.data.filter((d) => d.ano === rvC.st.ano && d[k] != null).sort((p, q) => p[k] - q[k]);
  if (!a.length) return rvC.espera(el, {status: 'ok'});
  const H = 220, m = {t: 10, r: 14, b: 34, l: 14};
  const {svg, W} = rv.svgFor(el, H, 'Todas as cidades de Minas no indicador');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleLinear().domain(d3.extent([...a.map((d) => d[k]), LEI[k][0]])).nice().range([0, w]).clamp(true);
  rvP.eixoX(g, x, h, (v) => v + '%');
  g.append('line').attr('x1', x(LEI[k][0])).attr('x2', x(LEI[k][0])).attr('y1', 0).attr('y2', h).attr('stroke', RVK.sai).attr('stroke-dasharray', '4 3');
  const rnd = d3.randomLcg ? d3.randomLcg(7) : Math.random;
  const tip = rv.tooltip(el);
  g.selectAll('circle').data(a).join('circle').attr('cx', (d) => x(d[k])).attr('cy', () => 10 + rnd() * (h - 20)).attr('r', (d) => d.ibge === rvC.st.cidade ? 7 : 2.6)
    .attr('fill', (d) => d.ibge === rvC.st.cidade ? RVK.sai : leiFora(k, d[k]) ? RVK.sai : RVK.cinza).attr('opacity', (d) => d.ibge === rvC.st.cidade ? 1 : 0.55).attr('stroke', (d) => d.ibge === rvC.st.cidade ? '#fff' : null)
    .style('cursor', 'pointer').on('click', (ev, d) => rvCidade(d.ibge))
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([d.municipio, rvP.pct(d[k])], px, py); })
    .on('mouseleave', () => tip.hide());
});

// ---------- Emendas e convênios ----------
const emRep = () => { const r = dash.data('mg_repasses'); const s = rvC.q('repasse_ano'); return r.status === 'ok' ? {status: 'ok', rows: s.rows.sort((a, b) => a.ano - b.ano), all: r.data} : {status: r.status, r}; };
rvC.draw('em-anos-frase', (el) => {
  const s = emRep();
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = rvC.st.cidade ? '—' : 'Escolha uma cidade.'; return; }
  const d = s.rows.find((x) => x.ano === rvC.st.ano) || s.rows[s.rows.length - 1];
  rvC.marca(el);
  el.textContent = `Em ${d.ano}, ${rvC.nomeCidade()} recebeu ${rv.curto(d.emendas_federais)} em emendas federais (${rv.brl(d.emendas_federais_pm, 2)} por morador) e ${rv.curto(d.emendas_estaduais)} em emendas estaduais (${rv.brl(d.emendas_estaduais_pm, 2)} por morador); ` +
    `os convênios federais desembolsaram ${rv.curto(d.convenios_desembolsado)}. As três séries não se somam: parte do dinheiro aparece em mais de uma fonte.`;
});
rvC.draw('em-anos', (el) => {
  const s = emRep();
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, {status: rvC.st.cidade ? s.status : 'sem-cidade'});
  rvC.marca(el);
  const H = 260, m = {t: 10, r: 10, b: 28, l: 60};
  const {svg, W} = rv.svgFor(el, H, 'Emendas e convênios por ano');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const ser = [['emendas_federais', RVK.ent, 'emendas federais'], ['emendas_estaduais', RVK.sai, 'emendas estaduais'], ['convenios_desembolsado', RVK.ter, 'convênios federais']];
  const anos = s.rows.map((d) => d.ano);
  const x0 = d3.scaleBand().domain(anos).range([0, w]).padding(0.2), x1 = d3.scaleBand().domain(ser.map((x) => x[0])).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, d3.max(s.rows, (d) => Math.max(...ser.map(([k]) => d[k] || 0))) || 1]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, rvP.curtoN); rvP.eixoX(g, x0, h, (a) => a);
  const tip = rv.tooltip(el);
  s.rows.forEach((d) => ser.forEach(([k, cor, n]) => { if (d[k] == null) return;
    g.append('rect').attr('x', x0(d.ano) + x1(k)).attr('width', x1.bandwidth()).attr('y', y(d[k])).attr('height', h - y(d[k])).attr('fill', cor).attr('opacity', d.ano === rvC.st.ano ? 1 : 0.6)
      .on('mousemove', (ev) => { const [px, py] = d3.pointer(ev, el); tip.show([`${n}, ${d.ano}`, rv.brl(d[k], 0)], px, py); }).on('mouseleave', () => tip.hide()); }));
});
rvC.draw('em-mg-frase', (el) => {
  const s = emRep();
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const a = s.all.filter((d) => d.ano === rvC.st.ano && d.emendas_federais_pm != null);
  const c = a.find((d) => d.ibge === rvC.st.cidade);
  el.textContent = `Emendas federais por morador em ${rvC.st.ano}, nas ${rv.num(a.length)} cidades com dado: mediana de ${rv.brl(d3.median(a, (d) => d.emendas_federais_pm), 2)}. ` +
    (c ? `${c.municipio}: ${rv.brl(c.emendas_federais_pm, 2)}, ${a.filter((d) => d.emendas_federais_pm > c.emendas_federais_pm).length + 1}ª maior.` : '');
});
rvC.draw('em-mg', (el) => {
  const s = emRep();
  if (s.status !== 'ok') return rv.msg(el, s.r || s);
  const a = s.all.filter((d) => d.ano === rvC.st.ano && d.emendas_federais_pm != null);
  if (!a.length) return rvC.espera(el, {status: 'ok'});
  const H = 200, m = {t: 10, r: 14, b: 34, l: 14};
  const {svg, W} = rv.svgFor(el, H, 'Emendas federais por morador nas cidades de Minas');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleLinear().domain([0, d3.quantile(a.map((d) => d.emendas_federais_pm).sort(d3.ascending), 0.99)]).nice().range([0, w]).clamp(true);
  rvP.eixoX(g, x, h, (v) => 'R$ ' + rv.num(v));
  const rnd = d3.randomLcg ? d3.randomLcg(3) : Math.random;
  const tip = rv.tooltip(el);
  g.selectAll('circle').data(a).join('circle').attr('cx', (d) => x(d.emendas_federais_pm)).attr('cy', () => 8 + rnd() * (h - 16)).attr('r', (d) => d.ibge === rvC.st.cidade ? 7 : 2.6)
    .attr('fill', (d) => d.ibge === rvC.st.cidade ? RVK.sai : RVK.ent).attr('opacity', (d) => d.ibge === rvC.st.cidade ? 1 : 0.45).style('cursor', 'pointer').on('click', (ev, d) => rvCidade(d.ibge))
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([d.municipio, rv.brl(d.emendas_federais_pm, 2) + ' por morador'], px, py); }).on('mouseleave', () => tip.hide());
});
rvGrid.make({name: 'emu', source: () => rvC.fonte() || 'mg_cidades', sort: 'pago', dir: -1, numeric: ['ano', 'empenhado', 'pago'], search: ['autor', 'funcao', 'acao', 'tipo'], key: (d) => d.cod_emenda + d.ano, filter: (d) => d.q === 'emenda_uniao',
  cells: (tr, d) => { rv.cell(tr, d.ano, 'num'); rv.cell(tr, d.autor); rv.cell(tr, d.tipo); rv.cell(tr, d.funcao); rv.cell(tr, rv.brl(d.empenhado, 0), 'num'); rv.cell(tr, rv.brl(d.pago, 0), 'num'); }});
rvGrid.make({name: 'emd', source: () => rvC.fonte() || 'mg_cidades', sort: 'indicado', dir: -1, numeric: ['ano', 'indicado', 'pago'], search: ['autor', 'beneficiario', 'objeto', 'situacao'], key: (d) => [d.ano, d.autor, d.objeto, d.indicado].join('|'), filter: (d) => d.q === 'emenda_estado',
  cells: (tr, d) => { rv.cell(tr, d.ano, 'num'); rv.cell(tr, d.autor); rv.cell(tr, d.beneficiario || '—'); rv.cell(tr, d.objeto || '—'); rv.cell(tr, rv.brl(d.indicado, 0), 'num'); rv.cell(tr, rv.brl(d.pago, 0), 'num'); rv.cell(tr, d.situacao || '—'); }});
rvGrid.make({name: 'cv', source: () => rvC.fonte() || 'mg_cidades', sort: 'repasse', dir: -1, numeric: ['repasse', 'desembolsado', 'desembolso_pct'], search: ['nr_convenio', 'situacao'], key: (d) => d.nr_convenio, filter: (d) => d.q === 'convenio',
  cells: (tr, d) => { rv.cell(tr, d.nr_convenio); rv.cell(tr, rv.date(d.assinatura)); rv.cell(tr, d.situacao || '—'); rv.cell(tr, rv.brl(d.repasse, 0), 'num'); rv.cell(tr, rv.brl(d.desembolsado, 0), 'num'); rv.cell(tr, rvP.pct(d.desembolso_pct), 'num'); rv.cell(tr, rv.date(d.fim_vigencia)); }});
