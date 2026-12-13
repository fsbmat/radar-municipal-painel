// ---------- Aba "Comparada às parecidas": 6.1 régua dos pares, mapa de Minas, 6.2 funil com Bayes empírico ----------
const paInd = () => rv.val('rv-ind') || 'dezembro_pct';
const PA_NOME = {dezembro_pct: 'parte do ano paga em dezembro', pessoal_prefeitura_pct: 'pessoal da Prefeitura sobre a receita corrente líquida',
  dispensa_pct: 'processos sem licitação', um_part_aj: 'licitações com um participante só (taxa ajustada)', aditivo_pct: 'contratos com acréscimo acima de 25%',
  hhi: 'concentração dos pagamentos (HHI)', despesa_por_morador: 'despesa por morador'};
const paFmt = (k, v) => v == null ? '—' : k === 'hhi' ? rv.num(v, 0) : k === 'despesa_por_morador' ? rv.brl(v, 0) : rv.num(v, 1) + '%';
(() => { const s = document.getElementById('rv-ind'); if (s) s.addEventListener('change', () => rvC.redesenha()); })();
const paLinhas = () => { const r = rvC.ind(); return r.status === 'ok' ? {status: 'ok', rows: r.data.filter((d) => d.ano === rvC.st.ano)} : {status: r.status, rows: [], r}; };

rvC.draw('pa-regua-frase', (el) => {
  const s = paLinhas(), k = paInd();
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const ok = s.rows.filter((d) => d.fecha && d[k] != null && d[k + '_esperado'] != null);
  const fora = ok.filter((d) => d[k] > d[k + '_p95'] || d[k] < d[k + '_p05']).length;
  const c = s.rows.find((d) => d.ibge === rvC.st.cidade);
  let t = `Em ${rvC.st.ano}, ${rv.num(ok.length)} cidades que fecham entram na régua de ${PA_NOME[k]}; ${rv.num(fora)} (${rvP.pct(100 * fora / Math.max(1, ok.length))}) ficaram fora da faixa normal, perto dos 10% esperados pelo próprio corte. `;
  if (c && !c.fecha) t += `${c.municipio} não fecha neste ano entre SICOM e Tesouro, por isso fica fora da comparação.`;
  else if (c && c[k] != null && c[k + '_esperado'] != null) {
    const pos = c[k] > c[k + '_p95'] ? 'acima da faixa normal' : c[k] < c[k + '_p05'] ? 'abaixo da faixa normal' : 'dentro da faixa normal';
    t += `${c.municipio}: esperado ${paFmt(k, c[k + '_esperado'])} (faixa de ${paFmt(k, c[k + '_p05'])} a ${paFmt(k, c[k + '_p95'])}), observado ${paFmt(k, c[k])}: ${pos}.` +
      (c[k + '_pctl'] != null ? ` Entre as cidades de ${c.faixa} habitantes, está no percentil ${rv.num(c[k + '_pctl'], 0)}.` : '');
  } else if (c) t += `${c.municipio} não tem este indicador em ${rvC.st.ano}.`;
  el.textContent = t;
});
rvC.draw('pa-regua', (el) => {
  const s = paLinhas(), k = paInd();
  if (s.status !== 'ok') return rv.msg(el, s.r || s);
  const pts = s.rows.filter((d) => d.fecha && d[k] != null && d[k + '_esperado'] != null);
  if (!pts.length) return rvC.espera(el, {status: 'ok'}, 'Sem cidades com este indicador neste ano.');
  const H = 380, m = {t: 10, r: 14, b: 40, l: 60};
  const {svg, W} = rv.svgFor(el, H, 'Observado e esperado de cada cidade');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const lo = d3.quantile(pts.map((d) => d[k]).sort(d3.ascending), 0.005), hi = d3.quantile(pts.map((d) => d[k]).sort(d3.ascending), 0.995);
  const ex = d3.extent(pts, (d) => d[k + '_esperado']);
  const dom = [Math.min(lo, ex[0]), Math.max(hi, ex[1])];
  const x = d3.scaleLinear().domain(dom).nice().range([0, w]), y = d3.scaleLinear().domain(dom).nice().range([h, 0]).clamp(true);
  const f = (v) => paFmt(k, v);
  rvP.eixoY(g, y, w, f); rvP.eixoX(g, x, h, f);
  g.append('text').attr('x', w).attr('y', h + 34).attr('text-anchor', 'end').text('esperado para o perfil da cidade');
  g.append('text').attr('x', -h / 2).attr('y', -48).attr('transform', 'rotate(-90)').attr('text-anchor', 'middle').text('observado');
  g.append('line').attr('x1', x(dom[0])).attr('y1', y(dom[0])).attr('x2', x(dom[1])).attr('y2', y(dom[1])).attr('stroke', 'currentColor').attr('stroke-dasharray', '4 3');
  const tip = rv.tooltip(el);
  g.append('g').selectAll('circle').data(pts.filter((d) => d.ibge !== rvC.st.cidade)).join('circle')
    .attr('cx', (d) => x(d[k + '_esperado'])).attr('cy', (d) => y(d[k])).attr('r', 2.6).attr('fill', RVK.cinza).attr('opacity', 0.55).style('cursor', 'pointer')
    .on('click', (ev, d) => rvCidade(d.ibge))
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([d.municipio, `observado ${f(d[k])}; esperado ${f(d[k + '_esperado'])}`, `faixa normal ${f(d[k + '_p05'])} a ${f(d[k + '_p95'])}`], px, py); })
    .on('mouseleave', () => tip.hide());
  const c = pts.find((d) => d.ibge === rvC.st.cidade);
  if (c) {
    g.append('line').attr('x1', x(c[k + '_esperado'])).attr('x2', x(c[k + '_esperado'])).attr('y1', y(c[k + '_p05'])).attr('y2', y(c[k + '_p95'])).attr('stroke', RVK.sai).attr('stroke-width', 3).attr('opacity', 0.5);
    g.append('circle').attr('cx', x(c[k + '_esperado'])).attr('cy', y(c[k])).attr('r', 6).attr('fill', RVK.sai).attr('stroke', '#fff');
    g.append('text').attr('x', x(c[k + '_esperado']) + 9).attr('y', y(c[k]) - 8).attr('class', 'rv-strong').text(c.municipio);
  }
});
rvC.draw('pa-regua-fonte', (el) => rvP.cartao(el, paInd() === 'despesa_por_morador' ? 'faixa_pares' : paInd()));

// ---------- mapa de Minas ----------
rvC.draw('pa-mapa-frase', (el) => {
  const s = paLinhas(), k = paInd();
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const ok = s.rows.filter((d) => d.fecha && d[k] != null);
  el.textContent = `${PA_NOME[k][0].toUpperCase() + PA_NOME[k].slice(1)} em ${rvC.st.ano}: quanto mais escuro, maior. ${rv.num(ok.length)} cidades com o dado e que fecham; ` +
    `${rv.num(853 - ok.length)} em cinza (não fecham ou sem o dado). Mediana de Minas: ${paFmt(k, d3.median(ok, (d) => d[k]))}.`;
});
rvC.draw('pa-mapa', (el) => {
  const mp = dash.data('mg_mapa'), s = paLinhas(), k = paInd();
  if (mp.status !== 'ok') return rv.msg(el, mp);
  if (s.status !== 'ok') return rv.msg(el, s.r || s);
  const por = new Map(s.rows.map((d) => [d.ibge, d]));
  const vals = s.rows.filter((d) => d.fecha && d[k] != null).map((d) => d[k]).sort(d3.ascending);
  const cor = d3.scaleSequential([d3.quantile(vals, 0.02), d3.quantile(vals, 0.98)], d3.interpolateBlues).clamp(true);
  el.classList.remove('dash-skeleton'); el.replaceChildren();
  const W = Math.max(280, el.clientWidth || 600);
  const alt = mp.data[0].altura || 880;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 1000 ${alt}`).attr('width', W).attr('height', W * alt / 1000).attr('role', 'img').attr('aria-label', 'Mapa de Minas Gerais');
  const tip = rv.tooltip(el);
  svg.append('g').selectAll('path').data(mp.data).join('path').attr('d', (d) => d.d)
    .attr('fill', (d) => { const r = por.get(d.ibge); return r && r.fecha && r[k] != null ? cor(r[k]) : '#d6d6d6'; })
    .attr('stroke', (d) => d.ibge === rvC.st.cidade ? RVK.sai : '#fff').attr('stroke-width', (d) => d.ibge === rvC.st.cidade ? 3 : 0.3)
    .style('cursor', 'pointer').on('click', (ev, d) => rvCidade(d.ibge))
    .on('mousemove', (ev, d) => { const r = por.get(d.ibge); const [px, py] = d3.pointer(ev, el); tip.show([r ? r.municipio : d.ibge, r && r.fecha ? paFmt(k, r[k]) : 'não fecha ou sem dado'], px, py); })
    .on('mouseleave', () => tip.hide());
  const sel = mp.data.find((d) => d.ibge === rvC.st.cidade);
  if (sel) svg.append('path').attr('d', sel.d).attr('fill', 'none').attr('stroke', RVK.sai).attr('stroke-width', 3).attr('pointer-events', 'none');
});

// ---------- 6.2 funil ----------
rvC.draw('pa-funil-frase', (el) => {
  const s = paLinhas();
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  const c = s.rows.find((d) => d.ibge === rvC.st.cidade);
  const m = (s.rows.find((d) => d.um_part_m != null) || {}).um_part_m;
  let t = `Em ${rvC.st.ano}, ${rvP.pct(m)} das licitações de Minas (das cidades que fecham) tiveram um participante só. `;
  if (c && c.lic_n) {
    t += `${c.municipio}: ${rvP.pct(c.um_part_pct)} observada (${rv.num(c.lic_um)} de ${rv.num(c.lic_n)}); taxa ajustada ${rvP.pct(c.um_part_aj)}` +
      (c.lic_n < 30 ? ', puxada para perto da média porque com tão poucas licitações o acaso pesa muito.' : '.');
  } else if (c) t += `${c.municipio} não registrou participantes de licitação em ${rvC.st.ano}.`;
  el.textContent = t;
});
rvC.draw('pa-funil', (el) => {
  const fu = dash.data('mg_funil'), s = paLinhas();
  if (fu.status !== 'ok') return rv.msg(el, fu);
  if (s.status !== 'ok') return rv.msg(el, s.r || s);
  const lim = fu.data.filter((d) => d.ano === rvC.st.ano).sort((a, b) => a.n - b.n);
  const pts = s.rows.filter((d) => d.fecha && d.lic_n > 0);
  if (!lim.length || !pts.length) return rvC.espera(el, {status: 'ok'}, 'Sem licitações registradas neste ano.');
  const H = 360, m = {t: 10, r: 14, b: 40, l: 50};
  const {svg, W} = rv.svgFor(el, H, 'Gráfico de funil das licitações com um participante');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleLog().domain([1, d3.max(pts, (d) => d.lic_n)]).range([0, w]).nice();
  const y = d3.scaleLinear().domain([0, 100]).range([h, 0]);
  rvP.eixoY(g, y, w, (v) => v + '%');
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).ticks(6, '~s')).call((q) => q.select('.domain').attr('stroke', RVK.grade));
  g.append('text').attr('x', w).attr('y', h + 34).attr('text-anchor', 'end').text('licitações com participantes registrados no ano (escala log)');
  const ln = (k, cor, dash_) => g.append('path').datum(lim).attr('fill', 'none').attr('stroke', cor).attr('stroke-width', 1.5).attr('stroke-dasharray', dash_ || null).attr('d', d3.line().x((d) => x(Math.max(1, d.n))).y((d) => y(d[k])));
  ln('h998', RVK.sai, '5 3'); ln('l998', RVK.sai, '5 3'); ln('h95', RVK.ent); ln('l95', RVK.ent);
  g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(lim[0].m)).attr('y2', y(lim[0].m)).attr('stroke', 'currentColor');
  const tip = rv.tooltip(el);
  g.append('g').selectAll('circle').data(pts.filter((d) => d.ibge !== rvC.st.cidade)).join('circle').attr('cx', (d) => x(d.lic_n)).attr('cy', (d) => y(d.um_part_pct)).attr('r', 2.5)
    .attr('fill', RVK.cinza).attr('opacity', 0.5).style('cursor', 'pointer').on('click', (ev, d) => rvCidade(d.ibge))
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([d.municipio, `${rv.num(d.lic_um)} de ${rv.num(d.lic_n)}: ${rvP.pct(d.um_part_pct)}`, `ajustada: ${rvP.pct(d.um_part_aj)}`], px, py); })
    .on('mouseleave', () => tip.hide());
  const c = pts.find((d) => d.ibge === rvC.st.cidade);
  if (c) {
    g.append('circle').attr('cx', x(c.lic_n)).attr('cy', y(c.um_part_pct)).attr('r', 6).attr('fill', RVK.sai).attr('stroke', '#fff');
    g.append('text').attr('x', x(c.lic_n) + 9).attr('y', y(c.um_part_pct) - 8).attr('class', 'rv-strong').text(c.municipio);
  }
});
rvC.draw('pa-funil-fonte', (el) => rvP.cartao(el, 'um_part_aj'));
