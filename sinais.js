// ---------- Aba "Sinais nos números": 6.4 Benford, 6.5 quebras, 6.3 ano eleitoral, 6.6 anomalias ----------
rvC.draw('si-bf-frase', (el) => {
  const s = rvC.q('benford', (d) => d.ano === rvC.st.ano); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = s.status === 'ok' ? `Sem pagamentos de material, serviço ou obra em ${rvC.st.ano}.` : '—'; return; }
  const d = s.rows[0];
  const exc = [...s.rows].sort((a, b) => (b.obs_pct - b.esp_pct) - (a.obs_pct - a.esp_pct)).slice(0, 3);
  el.textContent = d.faixa === 'poucos pagamentos'
    ? `Em ${rvC.st.ano}, só ${rv.num(d.n)} pagamentos de material, serviço e obra: o teste exige ao menos 1.000, então não se aplica.`
    : `Em ${rvC.st.ano}, ${rv.num(d.n)} pagamentos de material, serviço e obra. Desvio médio em relação à lei de Benford: ${rv.num(d.mad, 4)}, faixa "${d.faixa}". ` +
      `Os dígitos iniciais com mais excesso: ${exc.map((x) => `${x.digitos} (${rvP.pct(x.obs_pct, 2)} contra ${rvP.pct(x.esp_pct, 2)})`).join(', ')}.`;
});
rvC.draw('si-bf', (el) => {
  const s = rvC.q('benford', (d) => d.ano === rvC.st.ano);
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 260, m = {t: 10, r: 10, b: 34, l: 44};
  const {svg, W} = rv.svgFor(el, H, 'Dois primeiros dígitos dos pagamentos contra a lei de Benford');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleBand().domain(d3.range(10, 100)).range([0, w]).padding(0.1);
  const y = d3.scaleLinear().domain([0, d3.max(s.rows, (d) => Math.max(d.obs_pct, d.esp_pct)) * 1.1]).range([h, 0]);
  rvP.eixoY(g, y, w, (v) => v + '%');
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).tickValues([10, 20, 30, 40, 50, 60, 70, 80, 90, 99])).call((q) => q.select('.domain').attr('stroke', RVK.grade));
  g.append('text').attr('x', w).attr('y', h + 30).attr('text-anchor', 'end').text('dois primeiros dígitos do valor pago');
  const tip = rv.tooltip(el);
  g.selectAll('rect').data(s.rows).join('rect').attr('x', (d) => x(d.digitos)).attr('width', x.bandwidth()).attr('y', (d) => y(d.obs_pct)).attr('height', (d) => h - y(d.obs_pct)).attr('fill', RVK.ent)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`começam com ${d.digitos}`, `observado ${rvP.pct(d.obs_pct, 2)}; esperado ${rvP.pct(d.esp_pct, 2)}`], px, py); })
    .on('mouseleave', () => tip.hide());
  g.append('path').datum(s.rows).attr('fill', 'none').attr('stroke', RVK.sai).attr('stroke-width', 2).attr('d', d3.line().x((d) => x(d.digitos) + x.bandwidth() / 2).y((d) => y(d.esp_pct)));
});
rvC.draw('si-bf-fonte', (el) => { const s = rvC.q('benford', (d) => d.ano === rvC.st.ano); rvC.marca(el); rvP.rodape(el, [...s.rows].sort((a, b) => (b.obs_pct - b.esp_pct) - (a.obs_pct - a.esp_pct))[0]); });

// ---------- 6.5 quebras ----------
const siArea = () => rv.val('rv-qb-area');
rvC.draw('si-qb-areas', (sel) => {
  const s = rvC.q('quebra');
  const areas = [...new Set(s.rows.map((d) => d.funcao))];
  const atual = sel.value;
  sel.replaceChildren(...areas.map((a) => new Option(a, a)));
  if (areas.includes(atual)) sel.value = atual;
  sel.onchange = () => { rvC.redesenha(); };
});
const siSerie = () => { const s = rvC.q('quebra'); if (s.status !== 'ok') return s; const a = siArea() || (s.rows[0] || {}).funcao; return {status: 'ok', area: a, rows: s.rows.filter((d) => d.funcao === a).sort((p, q) => p.ano - q.ano || p.mes - q.mes)}; };
rvC.draw('si-qb-frase', (el) => {
  const s = siSerie(); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = '—'; return; }
  const qs = s.rows.map((d, i) => [d, s.rows[i - 1]]).filter(([d, ant]) => d.quebra && ant);
  el.textContent = qs.length
    ? `${s.area}: ${qs.map(([d, ant]) => `a partir de ${d.inicio_patamar} passou de ${rvP.pct(ant.patamar)} para ${rvP.pct(d.patamar)} do que a cidade pagou por mês`).join('; ')}.`
    : `${s.area}: nenhuma mudança de patamar forte o bastante desde ${s.rows[0].ano}; a parte da área ficou em torno de ${rvP.pct(d3.mean(s.rows, (d) => d.pct))} do pago por mês.`;
});
rvC.draw('si-qb', (el) => {
  const s = siSerie();
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 260, m = {t: 10, r: 12, b: 28, l: 44};
  const {svg, W} = rv.svgFor(el, H, 'Parte da área no pago de cada mês, com os patamares');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const t = (d) => new Date(d.ano, d.mes - 1, 15);
  const x = d3.scaleTime().domain(d3.extent(s.rows, t)).range([0, w]);
  const y = d3.scaleLinear().domain([0, Math.min(100, d3.quantile(s.rows.map((d) => d.pct).sort(d3.ascending), 0.99) * 1.15)]).nice().range([h, 0]).clamp(true);
  rvP.eixoY(g, y, w, (v) => v + '%');
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).ticks(d3.timeYear.every(1)).tickFormat(d3.timeFormat('%Y'))).call((q) => q.select('.domain').attr('stroke', RVK.grade));
  s.rows.filter((d) => d.quebra).forEach((d) => g.append('line').attr('x1', x(t(d))).attr('x2', x(t(d))).attr('y1', 0).attr('y2', h).attr('stroke', RVK.sai).attr('stroke-dasharray', '3 3'));
  g.append('path').datum(s.rows).attr('fill', 'none').attr('stroke', RVK.ent).attr('stroke-width', 1.5).attr('d', d3.line().x((d) => x(t(d))).y((d) => y(d.pct)));
  g.append('path').datum(s.rows).attr('fill', 'none').attr('stroke', RVK.sai).attr('stroke-width', 2.5).attr('d', d3.line().curve(d3.curveStepAfter).x((d) => x(t(d))).y((d) => y(d.patamar)));
  const tip = rv.tooltip(el);
  g.selectAll('circle').data(s.rows).join('circle').attr('cx', (d) => x(t(d))).attr('cy', (d) => y(d.pct)).attr('r', 2).attr('fill', RVK.ent)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${String(d.mes).padStart(2, '0')}/${d.ano}: ${rvP.pct(d.pct)} do pago no mês`, `patamar ${rvP.pct(d.patamar)} (desde ${d.inicio_patamar})`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvC.draw('si-qb-fonte', (el) => { const s = siSerie(); rvC.marca(el); rvP.rodape(el, (s.rows || []).find((d) => d.quebra) || (s.rows || [])[0]); });

// ---------- 6.3 ano eleitoral (Minas inteira) ----------
const siEl = () => { const r = dash.data('mg_eleicao'); const k = rv.val('rv-el-ind') || 'dezembro_pct'; return r.status === 'ok' ? {status: 'ok', rows: r.data.filter((d) => d.indicador === k).sort((a, b) => a.rel - b.rel)} : {status: r.status, r}; };
(() => { const s = document.getElementById('rv-el-ind'); if (s) s.addEventListener('change', () => rvC.redesenha()); })();
rvC.draw('si-el-frase', (el) => {
  const s = siEl();
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = '—'; return; }
  const z = s.rows.find((d) => d.rel === 0);
  const sig = z.ic_baixo > 0 || z.ic_alto < 0;
  el.textContent = `Nas cidades em que o prefeito disputou a reeleição (2020 e 2024), ${z.nome.toLowerCase()} no ano da eleição ficou ${rv.num(Math.abs(z.coef), 2)} ponto(s) ${z.coef >= 0 ? 'acima' : 'abaixo'} das outras cidades, ` +
    `comparado ao primeiro ano do mandato (intervalo de 95%: ${rv.num(z.ic_baixo, 2)} a ${rv.num(z.ic_alto, 2)}). ${sig ? 'O intervalo não cruza o zero: há um padrão estadual.' : 'O intervalo cruza o zero: não dá para afirmar que há efeito.'} É padrão de Minas, não acusação a uma cidade.`;
});
rvC.draw('si-el', (el) => {
  const s = siEl();
  if (s.status !== 'ok' || !s.rows.length) return rv.msg(el, s.r || s);
  const H = 240, m = {t: 14, r: 14, b: 34, l: 50};
  const {svg, W} = rv.svgFor(el, H, 'Efeito do ano eleitoral por ano do mandato');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scalePoint().domain([-3, -2, -1, 0]).range([0, w]).padding(0.4);
  const lim = d3.max(s.rows, (d) => Math.max(Math.abs(d.ic_baixo), Math.abs(d.ic_alto))) * 1.2 || 1;
  const y = d3.scaleLinear().domain([-lim, lim]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, (v) => rv.num(v, 1));
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).tickFormat((r) => r === 0 ? 'ano da eleição' : r === -3 ? '1º ano (referência)' : `${-r} ano(s) antes`)).call((q) => q.select('.domain').remove());
  g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', 'currentColor');
  const tip = rv.tooltip(el);
  const gg = g.selectAll('g.pt').data(s.rows).join('g').attr('class', 'pt');
  gg.append('line').attr('x1', (d) => x(d.rel)).attr('x2', (d) => x(d.rel)).attr('y1', (d) => y(d.ic_baixo)).attr('y2', (d) => y(d.ic_alto)).attr('stroke', RVK.ent).attr('stroke-width', 3);
  gg.append('circle').attr('cx', (d) => x(d.rel)).attr('cy', (d) => y(d.coef)).attr('r', 6).attr('fill', (d) => d.rel === 0 ? RVK.sai : RVK.ent)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${rv.num(d.coef, 2)} ponto(s)`, `IC 95%: ${rv.num(d.ic_baixo, 2)} a ${rv.num(d.ic_alto, 2)}`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvC.draw('si-el-fonte', (el) => { const s = siEl(); rvP.rodape(el, (s.rows || []).find((d) => d.rel === 0)); });

// ---------- 6.6 anomalias: o que puxou ----------
const SI_IND = [['dezembro_pct', 'Dezembro'], ['pessoal_prefeitura_pct', 'Pessoal'], ['dispensa_pct', 'Sem licitação'], ['um_part_aj', 'Um participante'],
  ['aditivo_pct', 'Aditivo > 25%'], ['hhi', 'Concentração'], ['despesa_por_morador', 'Despesa por morador']];
const siCid = () => { const r = rvC.ind(); return r.status === 'ok' ? {status: 'ok', d: r.data.find((x) => x.ibge === rvC.st.cidade && x.ano === rvC.st.ano)} : {status: r.status, r}; };
rvC.draw('si-an-frase', (el) => {
  const s = siCid();
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  if (!rvC.st.cidade) { el.textContent = 'Escolha uma cidade.'; return; }
  const d = s.d;
  if (!d || !d.fecha || d.estranheza == null) { el.textContent = `${rvC.nomeCidade()} não fecha em ${rvC.st.ano} entre SICOM e Tesouro, ou não tem os indicadores: fica fora deste modelo.`; return; }
  const top = SI_IND.filter(([k]) => d['z_' + k] != null).sort((a, b) => Math.abs(d['z_' + b[0]]) - Math.abs(d['z_' + a[0]])).slice(0, 2);
  el.textContent = `Em ${rvC.st.ano}, a combinação dos indicadores de ${d.municipio} está no percentil ${rv.num(d.estranheza_pctl, 0)} de estranheza entre as cidades de ${d.faixa} habitantes (100 = a mais rara). ` +
    `O que mais puxou: ${top.map(([k, n]) => `${n.toLowerCase()} (${rv.num(d['z_' + k], 1)} desvios ${d['z_' + k] >= 0 ? 'acima' : 'abaixo'} da mediana)`).join(' e ')}.`;
});
rvC.draw('si-an', (el) => {
  const s = siCid();
  if (s.status !== 'ok') return rv.msg(el, s.r || s);
  if (!s.d || !s.d.fecha || s.d.estranheza == null) return rvC.espera(el, {status: rvC.st.cidade ? 'ok' : 'sem-cidade'}, 'Cidade-ano fora do modelo.');
  const d = s.d, rows = SI_IND.map(([k, n]) => ({n, z: d['z_' + k]})).filter((r) => r.z != null);
  const H = 30 * rows.length + 40, m = {t: 6, r: 20, b: 28, l: 140};
  const {svg, W} = rv.svgFor(el, H, 'Z robusto de cada indicador da cidade');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const lim = Math.max(3, d3.max(rows, (r) => Math.abs(r.z)));
  const x = d3.scaleLinear().domain([-lim, lim]).range([0, w]).clamp(true), y = d3.scaleBand().domain(rows.map((r) => r.n)).range([0, h]).padding(0.25);
  rvP.eixoX(g, x, h, (v) => rv.num(v, 0));
  g.append('g').call(d3.axisLeft(y).tickSize(0)).call((q) => q.select('.domain').remove());
  g.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 0).attr('y2', h).attr('stroke', 'currentColor');
  g.selectAll('rect').data(rows).join('rect').attr('y', (r) => y(r.n)).attr('height', y.bandwidth()).attr('x', (r) => x(Math.min(0, r.z))).attr('width', (r) => Math.abs(x(r.z) - x(0)))
    .attr('fill', (r) => Math.abs(r.z) >= 2 ? RVK.sai : RVK.ent);
});
rvC.draw('si-an-fonte', (el) => rvP.cartao(el, 'estranheza'));
