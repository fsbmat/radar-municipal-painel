// ---------- A lei está sendo cumprida? Mínimos de saúde, educação e Fundeb (SIOPS, SIOPE) ----------
const LM_MIN = {saude_pct: 15, mde_pct: 25, fundeb_rem_pct: 70};
const LM_NOME = {saude_pct: 'saúde', mde_pct: 'educação', fundeb_rem_pct: 'Fundeb nos salários'};
const LM_NA = {saude_pct: 'na saúde', mde_pct: 'na educação', fundeb_rem_pct: 'no uso do Fundeb nos salários'};
const lmInd = () => rv.val('rv-lei-min-ind') || 'saude_pct';
const lmAno = () => +rv.val('rv-lei-min-ano') || 2025;
// ✕ abaixo do mínimo; ! a menos de 1 ponto dele (ou abaixo em 2021, na educação, coberto pela EC 119); ✓ acima
const lmNivel = (k, v, ano) => v == null ? 'nd' : v < LM_MIN[k] ? (k === 'mde_pct' && ano <= 2021 ? 'atencao' : 'fora') : v < LM_MIN[k] + 1 ? 'atencao' : 'ok';
const lmSinal = window.lmSinal = (k, d) => d[k] == null ? leiSinal('nd', 'sem dado') : leiSinal(lmNivel(k, d[k], d.ano ?? d.minimos_ano), pp(d[k]) + (k === 'mde_pct' && (d.ano ?? d.minimos_ano) <= 2021 && d[k] < 25 ? ' (EC 119)' : ''));

dash.draw('lei-placar-min', (el) => rv.say(el, 'lei_minimos', (rows) => {
  const anos = [...new Set(rows.map((d) => d.ano))].sort();
  const abaixo = rows.filter((d) => Object.keys(LM_MIN).some((k) => lmNivel(k, d[k], d.ano) === 'fora'));
  const v = rows.filter((d) => d.municipio === 'Viçosa' && d.ano === anos[anos.length - 1])[0];
  const lista = abaixo.map((d) => `${d.municipio} em ${d.ano} (${Object.keys(LM_MIN).filter((k) => lmNivel(k, d[k], d.ano) === 'fora').map((k) => `${LM_NOME[k]}, ${pp(d[k])}`).join('; ')})`);
  return `Nos mínimos da Constituição, de ${anos[0]} a ${anos[anos.length - 1]}: ` +
    (lista.length ? `${lista.length === 1 ? 'um caso ficou' : lista.length + ' casos ficaram'} abaixo do exigido, sem a exceção da pandemia: ${lista.join('; ')}. ` : 'nenhuma cidade ficou abaixo do exigido fora da exceção da pandemia. ') +
    (v ? `Viçosa, em ${v.ano}: saúde ${pp(v.saude_pct)}, educação ${pp(v.mde_pct)}, Fundeb nos salários ${pp(v.fundeb_rem_pct)}.` : '');
}));

dash.draw('lei-min-frase', (el) => rv.say(el, 'lei_minimos', (rows) => {
  const k = lmInd(), a = lmAno(), g = rows.filter((d) => d.ano === a && d[k] != null).sort((x, y) => x[k] - y[k]);
  if (!g.length) return 'Sem dados para este ano.';
  const fora = g.filter((d) => lmNivel(k, d[k], a) === 'fora'), raspando = g.filter((d) => lmNivel(k, d[k], a) === 'atencao' && d[k] >= LM_MIN[k]);
  const v = g.find((d) => d.municipio === 'Viçosa'), sem = rows.filter((d) => d.ano === a && d[k] == null);
  return `Em ${a}, ${LM_NA[k]}, ${fora.length ? `${fora.length === 1 ? 'uma cidade ficou' : fora.length + ' cidades ficaram'} abaixo de ${LM_MIN[k]}%: ${fora.map((d) => `${d.municipio} (${pp(d[k])})`).join(', ')}` : `todas as ${g.length} cidades com dado chegaram a ${LM_MIN[k]}%`}` +
    (k === 'mde_pct' && a <= 2021 && fora.length === 0 && g.some((d) => d[k] < 25) ? ' ou estão cobertas pela Emenda 119' : '') + '. ' +
    (raspando.length ? `Passaram por menos de 1 ponto: ${raspando.map((d) => `${d.municipio} (${pp(d[k])})`).join(', ')}. ` : '') +
    (k === 'mde_pct' && a <= 2021 ? `Abaixo de 25% em ${a}, mas sem punição pela Emenda 119: ${g.filter((d) => d[k] < 25).map((d) => `${d.municipio} (${pp(d[k])})`).join(', ') || 'nenhuma'}. ` : '') +
    `A que mais aplicou foi ${g[g.length - 1].municipio} (${pp(g[g.length - 1][k])}).` +
    (v ? ` Viçosa: ${pp(v[k])}.` : '') + (sem.length ? ` Sem dado: ${sem.map((d) => d.municipio).join(', ')}.` : '');
}));

dash.draw('lei-min-chart', (el) => {
  const r = dash.data('lei_minimos'); if (r.status !== 'ok') return rv.msg(el, r);
  const k = lmInd(), a = lmAno(), min = LM_MIN[k];
  const rows = r.data.filter((d) => d.ano === a && d[k] != null).sort((x, y) => y[k] - x[k]);
  if (!rows.length) { el.classList.remove('dash-skeleton'); el.textContent = 'Sem dados para este ano.'; return; }
  const H = rows.length * 24 + 30;
  const {svg, W} = rv.svgFor(el, H, `% aplicado em ${LM_NOME[k]} em ${a}, por cidade, com o mínimo de ${min}%`);
  const lw = rv.measure(svg, rows.map((d) => d.municipio)) + 10;
  const vw = rv.measure(svg, rows.map((d) => pp(d[k]))) + 10;
  const x = d3.scaleLinear().domain([0, Math.max(min * 1.2, d3.max(rows, (d) => d[k]))]).nice().range([lw, W - vw]);
  const y = d3.scaleBand().domain(rows.map((d) => d.municipio)).range([4, H - 24]).padding(0.25);
  const tip = rv.tooltip(el);
  const g = svg.append('g').selectAll('g').data(rows).join('g');
  g.append('text').attr('x', lw - 8).attr('y', (d) => y(d.municipio) + y.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end')
    .attr('class', (d) => LEI_NOSSAS.includes(d.municipio) ? 'rv-strong' : null).text((d) => d.municipio);
  g.append('rect').attr('x', lw).attr('y', (d) => y(d.municipio)).attr('height', y.bandwidth()).attr('width', (d) => Math.max(1, x(d[k]) - lw)).attr('rx', 2)
    .style('fill', (d) => lmNivel(k, d[k], a) === 'fora' ? 'var(--color-bad)' : rv.color(0));
  g.append('text').attr('x', (d) => x(d[k]) + 6).attr('y', (d) => y(d.municipio) + y.bandwidth() / 2).attr('dy', '0.35em').text((d) => pp(d[k]));
  svg.append('line').attr('x1', x(min)).attr('x2', x(min)).attr('y1', 2).attr('y2', H - 22).style('stroke', 'var(--color-fg)').style('stroke-width', 1.5);
  svg.append('text').attr('x', x(min)).attr('y', H - 8).attr('text-anchor', 'middle').attr('class', 'rv-strong').text(`mínimo ${min}%`);
  g.append('rect').attr('class', 'rv-hit').attr('x', 0).attr('width', W).attr('y', (d) => y(d.municipio) - 2).attr('height', y.step())
    .on('pointermove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${d.municipio}, ${a}`, `${LM_NOME[k]}: ${pp(d[k])} (mínimo ${min}%)`,
      k === 'saude_pct' ? `homologado no SIOPS em ${d.saude_homologado_em}${d.saude_retransmissoes ? `, ${d.saude_retransmissoes} retransmissão(ões)` : ''}` : 'indicador do SIOPE'], px, py); })
    .on('pointerleave', () => tip.hide());
});

rvGrid.make({
  name: 'leimin', source: 'lei_minimos', search: ['municipio', 'saude_sit', 'mde_sit', 'fundeb_rem_sit'], sort: 'municipio', numeric: ['saude_pct', 'mde_pct', 'fundeb_rem_pct', 'fundeb_sobra_pct'], size: 25,
  filter: (d) => d.ano === lmAno(), key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  extra: (d) => { const l = document.createElement('div'); l.className = 'rv-links'; l.appendChild(rv.link(d.fonte_url_saude, 'histórico da saúde no SIOPS ↗')); return [l]; },
  cells: (tr, d) => {
    rv.cell(tr, d.municipio);
    ['saude_pct', 'mde_pct', 'fundeb_rem_pct'].forEach((k) => leiCel(tr, lmSinal(k, d), 'num'));
    leiCel(tr, d.fundeb_sobra_pct == null ? leiSinal('nd', 'sem dado') : leiSinal(d.fundeb_sobra_pct > 10 ? 'fora' : 'ok', pp(d.fundeb_sobra_pct)), 'num');
  },
});

dash.draw('src-lei_minimos', (el) => {
  const r = dash.data('lei_fontes'); if (r.status !== 'ok') return rv.msg(el, r); el.classList.remove('dash-skeleton');
  const f = r.data.find((x) => x.quadro === 'lei_minimos'); el.replaceChildren(); if (!f) return;
  const p1 = document.createElement('p'); const b = document.createElement('b'); b.textContent = 'Fonte: ';
  p1.append(b, f.fonte + ' · coletado em ' + f.coletado_em + ' · ', rv.link(f.fonte_url, 'abrir o SIOPS ↗'), ' · ', rv.link('https://www.fnde.gov.br/webservices/siope/tc/indicador?num_ano=2025&num_periodo=6&cod_municipio=317130', 'SIOPE de Viçosa em 2025 ↗'));
  const p2 = document.createElement('p'); const b2 = document.createElement('b'); b2.textContent = 'Como calculamos: '; p2.append(b2, f.como_calculamos);
  el.append(p1, p2);
});
ABAS.lei.push('lei-min-chart');
['rv-lei-min-ind', 'rv-lei-min-ano'].forEach((id) => document.getElementById(id).addEventListener('change', leiRedraw(['lei-min-frase', 'lei-min-chart'], ['leimin'])));
