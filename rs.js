// ---------- O gasto virou resultado? (Siconfi, DATASUS, INEP, MDS) ----------
const rsPos = (s) => ({'gasta mais e tem resultado pior': 'fora', 'gasta menos e tem resultado pior': 'atencao', 'gasta mais e tem resultado melhor': 'ok', 'gasta menos e tem resultado melhor': 'ok'}[s] || 'nd');
const rsMed = (xs) => ccMediana(xs);
// dispersão gasto (x) × resultado (y), com as medianas das 20 e Viçosa em destaque
const rsScatter = (el, rows, o) => {
  const pts = rows.filter((d) => d[o.x] != null && d[o.y] != null);
  if (!pts.length) { el.classList.remove('dash-skeleton'); el.textContent = 'Sem dados.'; return; }
  const H = 340, ml = 52, mb = 40, mt = 14, mr = 16;
  const {svg, W} = rv.svgFor(el, H, o.titulo);
  const x = d3.scaleLinear().domain(d3.extent(pts, (d) => d[o.x])).nice().range([ml, W - mr]);
  const y = d3.scaleLinear().domain(o.yDom || d3.extent(pts, (d) => d[o.y])).nice().range([H - mb, mt]);
  const mx = rsMed(pts.map((d) => d[o.x])), my = rsMed(pts.filter((d) => !(o.fraco && o.fraco(d))).map((d) => d[o.y]));
  const tip = rv.tooltip(el);
  svg.append('g').selectAll('line').data(y.ticks(5)).join('line').attr('x1', ml).attr('x2', W - mr).attr('y1', (v) => y(v)).attr('y2', (v) => y(v)).style('stroke', 'var(--cds-chart-grid, var(--color-border))');
  svg.append('g').selectAll('text').data(y.ticks(5)).join('text').attr('x', ml - 8).attr('y', (v) => y(v)).attr('dy', '0.35em').attr('text-anchor', 'end').text((v) => o.fy(v));
  svg.append('g').selectAll('text').data(x.ticks(5)).join('text').attr('x', (v) => x(v)).attr('y', H - mb + 18).attr('text-anchor', 'middle').text((v) => rv.curto(v));
  svg.append('text').attr('x', W - mr).attr('y', H - 4).attr('text-anchor', 'end').text(o.xl + ' →');
  svg.append('text').attr('x', ml).attr('y', mt - 4).text(o.yl);
  if (mx != null) svg.append('line').attr('x1', x(mx)).attr('x2', x(mx)).attr('y1', mt).attr('y2', H - mb).style('stroke', 'var(--color-fg)').style('stroke-dasharray', '3 3');
  if (my != null) svg.append('line').attr('x1', ml).attr('x2', W - mr).attr('y1', y(my)).attr('y2', y(my)).style('stroke', 'var(--color-fg)').style('stroke-dasharray', '3 3');
  const ord = [...pts].sort((a, b) => (a.municipio === 'Viçosa') - (b.municipio === 'Viçosa'));
  svg.append('g').selectAll('circle').data(ord).join('circle').attr('cx', (d) => x(d[o.x])).attr('cy', (d) => y(d[o.y])).attr('r', (d) => d.municipio === 'Viçosa' ? 8 : 6)
    .style('fill', (d) => o.fraco && o.fraco(d) ? 'none' : rv.color(d.municipio === 'Viçosa' ? 1 : 0)).style('stroke', (d) => o.fraco && o.fraco(d) ? rv.color(0) : 'var(--color-panel)').style('stroke-width', 2);
  svg.append('g').selectAll('text').data(pts.filter((d) => d.municipio === 'Viçosa' || LEI_NOSSAS.includes(d.municipio) && pts.length < 25)).join('text')
    .attr('x', (d) => x(d[o.x]) + (x(d[o.x]) > W * 0.75 ? -11 : 11)).attr('y', (d) => y(d[o.y])).attr('dy', '0.35em').attr('text-anchor', (d) => x(d[o.x]) > W * 0.75 ? 'end' : 'start')
    .attr('class', (d) => d.municipio === 'Viçosa' ? 'rv-strong' : null).text((d) => d.municipio)
    .style('paint-order', 'stroke').style('stroke', 'var(--color-panel)').style('stroke-width', 4).style('stroke-linejoin', 'round');
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'rv-hit').attr('cx', (d) => x(d[o.x])).attr('cy', (d) => y(d[o.y])).attr('r', 14)
    .on('pointermove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show(o.tip(d), px, py); })
    .on('pointerleave', () => tip.hide());
};

dash.draw('rs-lead', (el) => rv.say(el, 'rs_resumo', (rows) => {
  const v = rows.find((d) => d.ibge === '3171303'); if (!v) return '';
  const fr = (s) => !s || s === 'na mediana' ? 'fica na mediana' : s.startsWith('gasta') ? s : `não entra na comparação (${s})`;
  return `Entre as 20 cidades, Viçosa ${fr(v.saude_posicao)} na saúde (${rv.brl(v.saude_gasto)} por morador; ${rv.num(v.saude_taxa, 1)} óbitos de bebês por mil nascidos), ` +
    `${fr(v.educ_posicao)} na educação (${rv.brl(v.educ_gasto)} por aluno; IDEB ${rv.num(v.educ_ideb, 1)}) e ` +
    `${fr(v.assist_posicao)} na assistência (${ccPct(v.assist_cobertura)} das famílias pobres cadastradas recebem o Bolsa Família).`;
}));
dash.draw('rs-placar-frase', (el) => rv.say(el, 'rs_resumo', (rows) => {
  const tres = rows.filter((d) => [d.saude_posicao, d.educ_posicao, d.assist_posicao].filter((s) => s === 'gasta mais e tem resultado pior').length >= 2);
  const bons = rows.filter((d) => [d.saude_posicao, d.educ_posicao, d.assist_posicao].filter((s) => s === 'gasta menos e tem resultado melhor').length >= 2);
  return `"Gasta mais" quer dizer acima da cidade do meio das 20 no gasto; "resultado melhor", do lado bom da cidade do meio no resultado. ` +
    (tres.length ? `Gastam mais e têm resultado pior em pelo menos duas das três áreas: ${tres.map((d) => d.municipio).join(', ')}. ` : 'Nenhuma cidade gasta mais e tem resultado pior em duas das três áreas. ') +
    (bons.length ? `Gastam menos e têm resultado melhor em pelo menos duas: ${bons.map((d) => d.municipio).join(', ')}.` : '');
}));
rvGrid.make({
  name: 'rsres', source: 'rs_resumo', search: ['municipio', 'saude_posicao', 'educ_posicao', 'assist_posicao'], sort: 'municipio', numeric: ['saude_gasto', 'saude_taxa', 'educ_gasto', 'educ_ideb', 'assist_gasto', 'assist_cobertura'], size: 25,
  key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  cells: (tr, d) => {
    rv.cell(tr, d.municipio);
    rv.cell(tr, d.saude_gasto == null ? '—' : rv.brl(d.saude_gasto), 'num'); leiCel(tr, leiSinal(rsPos(d.saude_posicao), d.saude_taxa == null ? '—' : rv.num(d.saude_taxa, 1)), 'num');
    rv.cell(tr, d.educ_gasto == null ? '—' : rv.brl(d.educ_gasto), 'num'); leiCel(tr, leiSinal(rsPos(d.educ_posicao), d.educ_ideb == null ? 'sem nota' : rv.num(d.educ_ideb, 1)), 'num');
    rv.cell(tr, d.assist_gasto == null ? '—' : rv.brl(d.assist_gasto), 'num'); leiCel(tr, leiSinal(rsPos(d.assist_posicao), ccPct(d.assist_cobertura)), 'num');
  },
});

// Saúde
dash.draw('rs-saude-frase', (el) => rv.say(el, 'rs_saude', (rows) => {
  ccCidades(document.getElementById('rv-rs-cid'), rows, null);
  const v = rows.find((d) => d.ibge === '3171303'), ok = rows.filter((d) => !d.poucos_nascimentos && d.taxa != null).sort((a, b) => a.taxa - b.taxa);
  return (v ? `Viçosa gastou ${rv.brl(v.gasto_por_morador)} por morador com saúde em 2024 e teve ${rv.num(v.obitos_infantis)} óbitos de bebês em ${rv.num(v.nascidos)} nascimentos de 2022 a 2024: ${rv.num(v.taxa, 1)} por mil. ` : '') +
    (ok.length > 1 ? `Entre as ${ok.length} cidades com nascimentos suficientes para comparar, a menor taxa foi a de ${ok[0].municipio} (${rv.num(ok[0].taxa, 1)}) e a maior, a de ${ok[ok.length - 1].municipio} (${rv.num(ok[ok.length - 1].taxa, 1)}).` : '');
}));
dash.draw('rs-saude-chart', (el) => {
  const r = dash.data('rs_saude'); if (r.status !== 'ok') return rv.msg(el, r);
  rsScatter(el, r.data, {x: 'gasto_por_morador', y: 'taxa', xl: 'gasto com saúde por morador, 2024', yl: 'óbitos de menores de 1 ano por mil nascidos, 2022–2024 (menor é melhor)',
    fy: (v) => rv.num(v), fraco: (d) => d.poucos_nascimentos, titulo: 'Gasto com saúde por morador e mortalidade infantil, 20 cidades',
    tip: (d) => [`${d.municipio}`, `${rv.brl(d.gasto_por_morador)} por morador (2024)`, `${rv.num(d.obitos_infantis)} óbitos em ${rv.num(d.nascidos)} nascimentos: ${rv.num(d.taxa, 1)} por mil`].concat(d.poucos_nascimentos ? ['Poucos nascimentos: taxa instável'] : [])});
});
rvGrid.make({
  name: 'rssau', source: 'rs_saude', search: ['municipio', 'posicao'], sort: 'taxa', dir: 1, numeric: ['gasto_por_morador', 'nascidos', 'obitos_infantis', 'taxa'], size: 25,
  key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  cells: (tr, d) => { rv.cell(tr, d.municipio); rv.cell(tr, d.gasto_por_morador == null ? '—' : rv.brl(d.gasto_por_morador), 'num'); rv.cell(tr, rv.num(d.nascidos), 'num'); rv.cell(tr, rv.num(d.obitos_infantis), 'num'); rv.cell(tr, d.taxa == null ? '—' : rv.num(d.taxa, 1), 'num'); leiCel(tr, leiSinal(rsPos(d.posicao), d.posicao || '—')); },
});
rvGrid.make({
  name: 'rsmort', source: 'rs_mortalidade', search: ['municipio'], sort: 'ano', numeric: ['ano', 'nascidos', 'obitos_infantis', 'obitos_neonatais', 'taxa'], size: 10,
  filter: (d) => d.ibge === (rv.val('rv-rs-cid') || '3171303'), key: (d) => rv.key(d.chave), me: () => false,
  cells: (tr, d) => { rv.cell(tr, String(d.ano), 'num'); rv.cell(tr, rv.num(d.nascidos), 'num'); rv.cell(tr, rv.num(d.obitos_infantis), 'num'); rv.cell(tr, rv.num(d.obitos_neonatais), 'num'); rv.cell(tr, d.taxa == null ? '—' : rv.num(d.taxa, 1), 'num'); },
});

// Educação
dash.draw('rs-educ-frase', (el) => rv.say(el, 'rs_educacao', (rows) => {
  const v = rows.find((d) => d.ibge === '3171303'), ok = rows.filter((d) => d.ideb_ai_2025 != null).sort((a, b) => b.ideb_ai_2025 - a.ideb_ai_2025);
  const sem = rows.filter((d) => d.ideb_ai_2025 == null);
  return (v ? `Viçosa gastou ${rv.brl(v.gasto_por_aluno)} por aluno da rede municipal em 2024; o IDEB dos anos iniciais foi ${v.ideb_ai_2025 == null ? 'sem nota' : rv.num(v.ideb_ai_2025, 1)} em 2025 (${v.ideb_ai_2023 == null ? 'sem nota' : rv.num(v.ideb_ai_2023, 1)} em 2023). ` : '') +
    (ok.length > 1 ? `O maior IDEB foi o de ${ok[0].municipio} (${rv.num(ok[0].ideb_ai_2025, 1)}), com ${rv.brl(ok[0].gasto_por_aluno)} por aluno. ` : '') +
    (sem.length ? `${sem.map((d) => d.municipio).join(', ')} ${sem.length === 1 ? 'não tem' : 'não têm'} IDEB da rede municipal nos anos iniciais em 2025 e ${sem.length === 1 ? 'fica' : 'ficam'} fora do gráfico.` : '');
}));
dash.draw('rs-educ-chart', (el) => {
  const r = dash.data('rs_educacao'); if (r.status !== 'ok') return rv.msg(el, r);
  rsScatter(el, r.data, {x: 'gasto_por_aluno', y: 'ideb_ai_2025', xl: 'gasto com educação por aluno da rede municipal, 2024', yl: 'IDEB da rede municipal, anos iniciais, 2025 (maior é melhor)',
    fy: (v) => rv.num(v, 1), titulo: 'Gasto com educação por aluno e IDEB, 20 cidades',
    tip: (d) => [`${d.municipio}`, `${rv.brl(d.gasto_por_aluno)} por aluno (${rv.num(d.matriculas)} alunos, 2024)`, `IDEB anos iniciais: ${rv.num(d.ideb_ai_2025, 1)} em 2025${d.ideb_ai_2023 != null ? ', ' + rv.num(d.ideb_ai_2023, 1) + ' em 2023' : ''}`]});
});
const rsIdeb = (a, b) => a == null ? 'sem nota' : rv.num(a, 1) + (b != null ? ` (${rv.num(b, 1)})` : '');
rvGrid.make({
  name: 'rsedu', source: 'rs_educacao', search: ['municipio', 'posicao'], sort: 'ideb_ai_2025', dir: -1, numeric: ['matriculas', 'gasto_por_aluno', 'ideb_ai_2025', 'ideb_af_2025'], size: 25,
  key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  cells: (tr, d) => { rv.cell(tr, d.municipio); rv.cell(tr, d.matriculas == null ? '—' : rv.num(d.matriculas), 'num'); rv.cell(tr, d.gasto_por_aluno == null ? '—' : rv.brl(d.gasto_por_aluno), 'num'); rv.cell(tr, rsIdeb(d.ideb_ai_2025, d.ideb_ai_2023), 'num'); rv.cell(tr, rsIdeb(d.ideb_af_2025, d.ideb_af_2023), 'num'); leiCel(tr, leiSinal(rsPos(d.posicao), d.posicao || '—')); },
});

// Assistência
dash.draw('rs-assist-frase', (el) => rv.say(el, 'rs_assistencia', (rows) => {
  const v = rows.find((d) => d.ibge === '3171303'), ok = rows.filter((d) => d.cobertura != null).sort((a, b) => a.cobertura - b.cobertura);
  return (v ? `Em ${v.referencia}, Viçosa tinha ${rv.num(v.familias_pobreza)} famílias na faixa de pobreza no Cadastro Único, e ${rv.num(v.pbf_pobreza)} delas recebiam o Bolsa Família: ${ccPct(v.cobertura)}. Ficam de fora ${rv.num(v.familias_pobreza - v.pbf_pobreza)} famílias. ` : '') +
    (ok.length > 1 ? `A menor cobertura entre as 20 foi a de ${ok[0].municipio} (${ccPct(ok[0].cobertura)}) e a maior, a de ${ok[ok.length - 1].municipio} (${ccPct(ok[ok.length - 1].cobertura)}).` : '');
}));
dash.draw('rs-assist-chart', (el) => {
  const r = dash.data('rs_assistencia'); if (r.status !== 'ok') return rv.msg(el, r);
  rsScatter(el, r.data, {x: 'gasto_por_familia_pobre', y: 'cobertura', xl: 'gasto da Prefeitura com assistência por família pobre cadastrada, 2024', yl: '% das famílias pobres cadastradas no Bolsa Família (maior é melhor)',
    fy: (v) => v + '%', titulo: 'Gasto com assistência por família pobre e cobertura do Bolsa Família, 20 cidades',
    tip: (d) => [`${d.municipio}`, `${rv.brl(d.gasto_por_familia_pobre)} por família pobre (2024)`, `${rv.num(d.pbf_pobreza)} de ${rv.num(d.familias_pobreza)} famílias pobres no Bolsa Família: ${ccPct(d.cobertura)} (${d.referencia})`]});
});
rvGrid.make({
  name: 'rsass', source: 'rs_assistencia', search: ['municipio', 'posicao'], sort: 'cobertura', dir: 1, numeric: ['familias_pobreza', 'pbf_pobreza', 'cobertura', 'gasto_por_familia_pobre'], size: 25,
  key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  cells: (tr, d) => { rv.cell(tr, d.municipio); rv.cell(tr, rv.num(d.familias_pobreza), 'num'); rv.cell(tr, rv.num(d.pbf_pobreza), 'num'); rv.cell(tr, ccPct(d.cobertura), 'num'); rv.cell(tr, d.gasto_por_familia_pobre == null ? '—' : rv.brl(d.gasto_por_familia_pobre), 'num'); leiCel(tr, leiSinal(rsPos(d.posicao), d.posicao || '—')); },
});

const RS_NOMES = {rs_resumo: 'Placar das cidades', rs_saude: 'Saúde', rs_mortalidade: 'Mortalidade ano a ano', rs_educacao: 'Educação', rs_assistencia: 'Assistência'};
Object.keys(RS_NOMES).forEach((q) => dash.draw('src-' + q, (el) => {
  const r = dash.data('rs_fontes'); if (r.status !== 'ok') return rv.msg(el, r); el.classList.remove('dash-skeleton');
  const f = r.data.find((x) => x.quadro === q); el.replaceChildren(); if (!f) return;
  const p1 = document.createElement('p'); const b = document.createElement('b'); b.textContent = 'Fonte: ';
  p1.append(b, f.fonte + ' · coletado em ' + f.coletado_em + ' · ', rv.link(f.fonte_url, 'abrir a fonte ↗'));
  const p2 = document.createElement('p'); const b2 = document.createElement('b'); b2.textContent = 'Como calculamos: '; p2.append(b2, f.como_calculamos);
  el.append(p1, p2);
}));
rvGrid.make({
  name: 'rsfon', source: 'rs_fontes', search: ['quadro', 'fonte', 'como_calculamos'], key: (d) => rv.key(d.quadro), size: 10,
  cells: (tr, d) => { rv.cell(tr, RS_NOMES[d.quadro] || d.quadro); rv.cell(tr, d.fonte); rv.cell(tr, d.coletado_em); },
});
ABAS.rs = ['rs-saude-chart', 'rs-educ-chart', 'rs-assist-chart'];
document.getElementById('rv-rs-cid').addEventListener('change', leiRedraw([], ['rsmort']));
