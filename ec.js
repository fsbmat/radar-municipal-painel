// ---------- Emendas e obras (TSE, CGU, Obrasgov.br, TransfereGov) ----------
const ecCid = () => rv.val('rv-ec-cid') || '3171303';
const ecNivel = (s) => ({'paralisada': 'fora', 'inacabada': 'fora', 'inadimplente': 'fora', 'em tomada de contas especial': 'fora'}[s] || (s ? 'atencao' : 'ok'));
dash.draw('ec-lead', (el) => rv.say(el, 'ec_cidades', (rows) => {
  const v = rows.find((d) => d.ibge === '3171303'); if (!v) return '';
  return `Das emendas individuais aos orçamentos de 2024 a 2026, ${rv.num(v.autores)} parlamentares já pagaram ${rv.curto(v.emendas_total)} a quem tem sede em Viçosa. ` +
    `Dos 5 deputados federais mais votados na cidade em 2022, ${rv.num(v.top5_mandaram)} ${v.top5_mandaram === 1 ? 'mandou' : 'mandaram'} emenda` +
    (v.pct_emendas_top5 != null ? `, e eles respondem por ${ccPct(v.pct_emendas_top5)} do dinheiro` : '') + '. ' +
    `A cidade tem ${ccPl(v.obras, 'obra federal', 'obras federais')} no Obrasgov.br, ${v.obras_paradas ? ccPl(v.obras_paradas, 'paralisada ou inacabada', 'paralisadas ou inacabadas') : 'nenhuma paralisada ou inacabada'}, ` +
    `e ${v.convenios_sinal ? ccPl(v.convenios_sinal, 'convênio com pendência', 'convênios com pendência') : 'nenhum convênio com pendência'} no TransfereGov.`;
}));
dash.draw('ec-placar-frase', (el) => rv.say(el, 'ec_cidades', (rows) => {
  const com = rows.filter((d) => d.emendas_total > 0);
  const top = [...com].sort((a, b) => b.emendas_total - a.emendas_total)[0];
  const longe = [...com].filter((d) => d.pct_emendas_menos_1pct != null).sort((a, b) => b.pct_emendas_menos_1pct - a.pct_emendas_menos_1pct)[0];
  const par = rows.filter((d) => d.obras_paradas > 0), conv = rows.filter((d) => d.convenios_sinal > 0);
  return (top ? `${top.municipio} foi a que mais recebeu emendas individuais (${rv.curto(top.emendas_total)}). ` : '') +
    (longe && longe.pct_emendas_menos_1pct > 0 ? `Em ${longe.municipio}, ${ccPct(longe.pct_emendas_menos_1pct)} do dinheiro veio de parlamentares que tiveram menos de 1% dos votos da cidade. ` : '') +
    `${par.length ? ccPl(par.length, 'cidade tem', 'cidades têm') + ' obra federal paralisada ou inacabada' : 'Nenhuma cidade tem obra federal paralisada ou inacabada'}; ` +
    `${conv.length ? ccPl(conv.length, 'tem', 'têm') + ' convênio com pendência.' : 'nenhuma tem convênio com pendência.'}`;
}));
rvGrid.make({
  name: 'ecres', source: 'ec_cidades', search: ['municipio', 'ibge'], sort: 'emendas_total', dir: -1, numeric: ['emendas_total', 'autores', 'top5_mandaram', 'pct_emendas_menos_1pct', 'obras_paradas', 'convenios_sinal'], size: 25,
  key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  cells: (tr, d) => {
    rv.cell(tr, d.municipio); rv.cell(tr, rv.brl(d.emendas_total), 'num'); rv.cell(tr, rv.num(d.autores), 'num'); rv.cell(tr, `${rv.num(d.top5_mandaram)} de 5`, 'num');
    rv.cell(tr, ccPct(d.pct_emendas_menos_1pct), 'num');
    leiCel(tr, d.obras_paradas ? leiSinal('fora', `${rv.num(d.obras_paradas)} de ${rv.num(d.obras)}`) : document.createTextNode(`0 de ${rv.num(d.obras)}`), 'num');
    leiCel(tr, d.convenios_sinal ? leiSinal('atencao', `${rv.num(d.convenios_sinal)} de ${rv.num(d.convenios)}`) : document.createTextNode(`0 de ${rv.num(d.convenios)}`), 'num');
  },
});

// Emenda × voto
const ecDeps = (rows) => rows.filter((d) => d.ibge === ecCid());
dash.draw('ec-voto-frase', (el) => rv.say(el, 'ec_deputados', (rows) => {
  ccCidades(document.getElementById('rv-ec-cid'), rows, null);
  const g = ecDeps(rows); if (!g.length) return 'Sem dados desta cidade.';
  const nome = g[0].municipio;
  const vot = g.filter((d) => d.votos != null).sort((a, b) => b.votos - a.votos);
  const em = g.filter((d) => d.emendas > 0).sort((a, b) => b.emendas - a.emendas);
  const sem = vot.slice(0, 5).filter((d) => !d.emendas);
  const fora = g.filter((d) => d.votos == null && d.emendas > 0);
  return `Em ${nome}, o mais votado para deputado federal em 2022 foi ${vot[0].deputado} (${vot[0].partido}, ${ccPct(vot[0].pct_votos)} dos votos)` +
    (vot[0].emendas ? `, que mandou ${rv.curto(vot[0].emendas)} em emendas` : ', que não mandou emenda individual paga a quem tem sede na cidade') + '. ' +
    (em.length ? `Quem mais mandou foi ${em[0].deputado}: ${rv.curto(em[0].emendas)}, ${ccPct(em[0].pct_emendas)} do total` + (em[0].pct_votos != null ? `, com ${ccPct(em[0].pct_votos)} dos votos da cidade. ` : '. ') : 'Nenhuma emenda individual paga. ') +
    (sem.length ? `Entre os 5 mais votados, ${sem.map((d) => d.deputado).join(', ')} não ${sem.length === 1 ? 'mandou' : 'mandaram'} emenda. ` : '') +
    (fora.length ? `${ccPl(fora.length, 'autor não tem', 'autores não têm')} voto para deputado federal aqui (senador ou de outro estado) e ${fora.length === 1 ? 'fica' : 'ficam'} fora do gráfico.` : '');
}));
dash.draw('ec-voto-chart', (el) => {
  const r = dash.data('ec_deputados'); if (r.status !== 'ok') return rv.msg(el, r);
  const rows = ecDeps(r.data).filter((d) => d.pct_votos != null);
  if (!rows.length) { el.classList.remove('dash-skeleton'); el.textContent = 'Sem dados desta cidade.'; return; }
  const H = 340, ml = 64, mb = 34, mt = 12;
  const {svg, W} = rv.svgFor(el, H, `Parte dos votos da cidade em 2022 e emendas individuais aos orçamentos de 2024 a 2026 pagas, por deputado federal, ${rows[0].municipio}`);
  const mr = 16;
  const x = d3.scaleLinear().domain([0, Math.max(5, d3.max(rows, (d) => d.pct_votos))]).nice().range([ml, W - mr]);
  const y = d3.scaleLinear().domain([0, Math.max(1, d3.max(rows, (d) => d.emendas))]).nice().range([H - mb, mt]);
  const tip = rv.tooltip(el);
  svg.append('g').selectAll('line').data(y.ticks(4)).join('line').attr('x1', ml).attr('x2', W - mr).attr('y1', (v) => y(v)).attr('y2', (v) => y(v)).style('stroke', 'var(--cds-chart-grid, var(--color-border))');
  svg.append('g').selectAll('text').data(y.ticks(4)).join('text').attr('x', ml - 8).attr('y', (v) => y(v)).attr('dy', '0.35em').attr('text-anchor', 'end').text((v) => v ? rv.curto(v) : 'R$ 0');
  svg.append('g').selectAll('text').data(x.ticks(6)).join('text').attr('x', (v) => x(v)).attr('y', H - mb + 18).attr('text-anchor', 'middle').text((v) => v + '%');
  svg.append('text').attr('x', W - mr).attr('y', H - 2).attr('text-anchor', 'end').text('% dos votos da cidade para deputado federal, 2022 →');
  const pts = [...rows].sort((a, b) => (a.eleito === 'sim') - (b.eleito === 'sim'));
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (d) => x(d.pct_votos)).attr('cy', (d) => y(d.emendas)).attr('r', 6)
    .style('fill', (d) => rv.color(d.eleito === 'sim' ? 0 : 2)).style('stroke', 'var(--color-panel)').style('stroke-width', 2);
  // rótulos: os 3 com mais votos e os 3 com mais emendas
  const lab = [...new Set([...[...rows].sort((a, b) => b.votos - a.votos).slice(0, 3), ...[...rows].filter((d) => d.emendas > 0).sort((a, b) => b.emendas - a.emendas).slice(0, 3)])];
  svg.append('g').selectAll('text').data(lab).join('text').attr('x', (d) => x(d.pct_votos) + (x(d.pct_votos) > W * 0.7 ? -10 : 10)).attr('y', (d) => y(d.emendas) - 8)
    .attr('text-anchor', (d) => x(d.pct_votos) > W * 0.7 ? 'end' : 'start').attr('class', 'rv-strong').text((d) => d.deputado)
    .style('paint-order', 'stroke').style('stroke', 'var(--color-panel)').style('stroke-width', 4).style('stroke-linejoin', 'round');
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'rv-hit').attr('cx', (d) => x(d.pct_votos)).attr('cy', (d) => y(d.emendas)).attr('r', 14)
    .on('pointermove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${d.deputado} (${d.partido}) · ${d.eleito === 'sim' ? 'eleito' : 'não eleito'}`, `${rv.num(d.votos)} votos na cidade (${ccPct(d.pct_votos)}, ${d.posicao_votos}º)`, d.emendas ? `${rv.brl(d.emendas)} em ${ccPl(d.n_emendas, 'emenda', 'emendas')} · ${rv.brl(d.por_voto)} por voto` : 'Sem emenda individual paga a quem tem sede aqui'], px, py); })
    .on('pointerleave', () => tip.hide());
});
rvGrid.make({
  name: 'ecdep', source: 'ec_deputados', input: 'rv-q-ecdep', search: ['deputado', 'partido', 'eleito'], sort: 'emendas', dir: -1, numeric: ['votos', 'pct_votos', 'emendas', 'pct_emendas', 'por_voto'], size: 25,
  filter: (d) => d.ibge === ecCid(), key: (d) => rv.key(d.chave), me: () => false,
  cells: (tr, d) => {
    rv.cell(tr, d.deputado); rv.cell(tr, d.partido || '—'); rv.cell(tr, d.eleito); rv.cell(tr, d.votos == null ? '—' : rv.num(d.votos), 'num'); rv.cell(tr, ccPct(d.pct_votos), 'num');
    rv.cell(tr, rv.brl(d.emendas), 'num'); rv.cell(tr, ccPct(d.pct_emendas), 'num'); rv.cell(tr, d.por_voto == null ? '—' : rv.brl(d.por_voto), 'num');
  },
});

// Obras
dash.draw('ec-obras-frase', (el) => rv.say(el, 'ec_obras', (rows) => {
  const par = rows.filter((d) => d.sinal === 'paralisada' || d.sinal === 'inacabada'), venc = rows.filter((d) => d.sinal === 'em execução com prazo vencido');
  const v = rows.filter((d) => d.ibge === '3171303' && d.sinal);
  const big = [...par].sort((a, b) => (b.valor_previsto || 0) - (a.valor_previsto || 0))[0];
  return `Nas 20 cidades há ${ccPl(rows.length, 'obra federal', 'obras federais')} no Obrasgov.br: ${ccPl(par.length, 'está paralisada ou inacabada', 'estão paralisadas ou inacabadas')} e ` +
    `${ccPl(venc.length, 'segue', 'seguem')} em execução com o prazo vencido.` + (big ? ` A maior parada: ${ccCurto(big.nome, 90)}, em ${big.municipio}, ${rv.curto(big.valor_previsto)} previstos${big.pct_fisico != null ? ', ' + ccPct(big.pct_fisico, 0) + ' executada' : ''}.` : '') +
    ` Em Viçosa, ${v.length ? ccPl(v.length, 'obra tem sinal', 'obras têm sinal') + ': ' + v.map((d) => `${ccCurto(d.nome, 60)} (${d.sinal})`).join('; ') : 'nenhuma obra tem sinal'}.`;
}));
dash.draw('ec-obras-chart', (el) => {
  const r = dash.data('ec_obras'); if (r.status !== 'ok') return rv.msg(el, r);
  const by = new Map();
  r.data.forEach((d) => { const c = by.get(d.ibge) || {ibge: d.ibge, municipio: d.municipio, par: 0, venc: 0, ok: 0}; c[d.sinal === 'paralisada' || d.sinal === 'inacabada' ? 'par' : d.sinal ? 'venc' : 'ok'] += 1; by.set(d.ibge, c); });
  const rows = [...by.values()].map((c) => ({...c, tot: c.par + c.venc + c.ok})).sort((a, b) => (b.par + b.venc) - (a.par + a.venc) || b.tot - a.tot);
  if (!rows.length) { el.classList.remove('dash-skeleton'); el.textContent = 'Sem obras.'; return; }
  const H = rows.length * 22 + 24;
  const {svg, W} = rv.svgFor(el, H, 'Obras federais por cidade e situação no Obrasgov.br');
  const lw = rv.measure(svg, rows.map((d) => d.municipio)) + 10;
  const lab = (d) => `${rv.num(d.par + d.venc)} com sinal de ${rv.num(d.tot)}`;
  const vw = rv.measure(svg, rows.map(lab)) + 8;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.tot)]).range([lw, W - vw]);
  const y = d3.scaleBand().domain(rows.map((d) => d.ibge)).range([2, H - 20]).padding(0.25);
  const tip = rv.tooltip(el);
  const g = svg.append('g').selectAll('g').data(rows).join('g');
  g.append('text').attr('x', lw - 8).attr('y', (d) => y(d.ibge) + y.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end')
    .attr('class', (d) => LEI_NOSSAS.includes(d.municipio) ? 'rv-strong' : null).text((d) => d.municipio);
  [['par', 1, 0], ['venc', 0, 'par'], ['ok', 2, null]].forEach(([k, ci]) => {
    const ini = (d) => k === 'par' ? 0 : k === 'venc' ? d.par : d.par + d.venc;
    g.append('rect').attr('y', (d) => y(d.ibge)).attr('height', y.bandwidth()).attr('x', (d) => x(ini(d)) + (ini(d) ? 1 : 0))
      .attr('width', (d) => d[k] ? Math.max(1, x(ini(d) + d[k]) - x(ini(d)) - (ini(d) ? 2 : 1)) : 0).attr('rx', 2).style('fill', rv.color(ci));
  });
  g.append('text').attr('x', W - vw + 6).attr('y', (d) => y(d.ibge) + y.bandwidth() / 2).attr('dy', '0.35em').text(lab);
  svg.append('g').selectAll('text').data(x.ticks(5).filter(Number.isInteger)).join('text').attr('x', (v) => x(v)).attr('y', H - 4).attr('text-anchor', 'middle').text((v) => rv.num(v));
  g.append('rect').attr('class', 'rv-hit').attr('x', 0).attr('width', W).attr('y', (d) => y(d.ibge) - 2).attr('height', y.step())
    .on('pointermove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${d.municipio}: ${ccPl(d.tot, 'obra', 'obras')}`, `Paralisadas ou inacabadas: ${rv.num(d.par)}`, `Em execução com prazo vencido: ${rv.num(d.venc)}`, `Sem sinal: ${rv.num(d.ok)}`], px, py); })
    .on('pointerleave', () => tip.hide());
});
rvGrid.make({
  name: 'ecobr', source: 'ec_obras', input: 'rv-q-ecobr', search: ['municipio', 'nome', 'situacao', 'executor', 'repassador', 'motivo'], sort: 'valor_previsto', dir: -1, numeric: ['pct_fisico', 'valor_previsto', 'dias_apos_prazo'], size: 25,
  filter: (d) => rv.val('rv-ec-sinal') !== 'sinal' || !!d.sinal, key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  extra: (d) => { const p = document.createElement('p'); p.className = 'rv-how'; const b = document.createElement('b'); b.textContent = 'Obra: ';
    p.append(b, d.nome, d.executor ? ` · executor: ${d.executor}` : '', d.repassador ? ` · repassador: ${d.repassador}` : '', d.motivo ? ` · motivo informado: ${d.motivo}` : ''); return [p]; },
  cells: (tr, d) => {
    rv.cell(tr, d.municipio); rv.cell(tr, ccCurto(d.nome, 70)); leiCel(tr, leiSinal(ecNivel(d.sinal), d.sinal || d.situacao || '—'));
    rv.cell(tr, d.pct_fisico == null ? '—' : ccPct(d.pct_fisico, 0), 'num'); rv.cell(tr, rv.brl(d.valor_previsto), 'num'); rv.cell(tr, d.dias_apos_prazo == null ? '—' : rv.num(d.dias_apos_prazo), 'num');
  },
});

// Convênios
dash.draw('ec-conv-frase', (el) => rv.say(el, 'ec_convenios', (rows) => {
  const s = rows.filter((d) => d.sinal);
  const cnt = d3.rollups(s, (v) => v.length, (d) => d.sinal).sort((a, b) => b[1] - a[1]);
  const v = s.filter((d) => d.ibge === '3171303');
  return `Nas 20 cidades há ${ccPl(rows.length, 'convênio federal', 'convênios federais')} no TransfereGov; ${ccPl(s.length, 'tem', 'têm')} pendência` +
    (cnt.length ? ` (${cnt.map(([k, n]) => `${rv.num(n)} ${k}`).join(', ')})` : '') + '. ' +
    `Em Viçosa, ${v.length ? v.map((d) => `${d.proponente}, convênio ${d.convenio} (${d.sinal}, repasse de ${rv.curto(d.repasse)})`).join('; ') : 'nenhum convênio tem pendência'}.`;
}));
rvGrid.make({
  name: 'ecconv', source: 'ec_convenios', input: 'rv-q-ecconv', search: ['municipio', 'proponente', 'objeto', 'situacao', 'concedente', 'convenio'], sort: 'repasse', dir: -1, numeric: ['repasse', 'desembolsado'], size: 25,
  filter: (d) => rv.val('rv-ec-conv') !== 'sinal' || !!d.sinal, key: (d) => rv.key(d.chave), me: (d) => LEI_NOSSAS.includes(d.municipio),
  extra: (d) => { const p = document.createElement('p'); p.className = 'rv-how'; const b = document.createElement('b'); b.textContent = 'Objeto: ';
    p.append(b, d.objeto || '—', d.concedente ? ` · concedente: ${d.concedente}` : '', d.subsituacao ? ` · ${d.subsituacao}` : ''); return [p]; },
  cells: (tr, d) => {
    rv.cell(tr, d.municipio); rv.cell(tr, ccCurto(d.proponente, 40)); rv.cell(tr, ccCurto(d.objeto, 60)); leiCel(tr, leiSinal(ecNivel(d.sinal), d.sinal || d.situacao || '—'));
    rv.cell(tr, rv.brl(d.repasse), 'num'); rv.cell(tr, rv.brl(d.desembolsado), 'num');
  },
});

const EC_NOMES = {ec_cidades: 'Placar das cidades', ec_deputados: 'Emenda × voto', ec_obras: 'Obras', ec_convenios: 'Convênios'};
Object.keys(EC_NOMES).forEach((q) => dash.draw('src-' + q, (el) => {
  const r = dash.data('ec_fontes'); if (r.status !== 'ok') return rv.msg(el, r); el.classList.remove('dash-skeleton');
  const f = r.data.find((x) => x.quadro === q); el.replaceChildren(); if (!f) return;
  const p1 = document.createElement('p'); const b = document.createElement('b'); b.textContent = 'Fonte: ';
  p1.append(b, f.fonte + ' · coletado em ' + f.coletado_em + ' · ', rv.link(f.fonte_url, 'abrir a fonte ↗'));
  const p2 = document.createElement('p'); const b2 = document.createElement('b'); b2.textContent = 'Como calculamos: '; p2.append(b2, f.como_calculamos);
  el.append(p1, p2);
}));
rvGrid.make({
  name: 'ecfon', source: 'ec_fontes', search: ['quadro', 'fonte', 'como_calculamos'], key: (d) => rv.key(d.quadro), size: 10,
  cells: (tr, d) => { rv.cell(tr, EC_NOMES[d.quadro] || d.quadro); rv.cell(tr, d.fonte); rv.cell(tr, d.coletado_em); },
});
ABAS.ec = ['ec-voto-chart', 'ec-obras-chart'];
document.getElementById('rv-ec-cid').addEventListener('change', leiRedraw(['ec-voto-frase', 'ec-voto-chart'], ['ecdep']));
document.getElementById('rv-ec-sinal').addEventListener('change', leiRedraw([], ['ecobr']));
document.getElementById('rv-ec-conv').addEventListener('change', leiRedraw([], ['ecconv']));
