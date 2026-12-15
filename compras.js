// ---------- Aba "Compras e contratos": 5.6 modalidade, 5.7 participantes, 5.8 e 6.8 aditivos ----------
// licitação sem cadastro (o TCE-MG não mandou o licitacao.csv): modalidade estimada pelo pregoeiro da comissão (hachurada)
const CC_PROV_PREG = 'PREGÃO (PROVÁVEL, PELO PREGOEIRO)', CC_PROV_OUTRA = 'OUTRA MODALIDADE, NÃO PREGÃO (PROVÁVEL)';
const CC_SEMCAD = 'LICITAÇÃO SEM MODALIDADE (CADASTRO AUSENTE)';
const CC_OUTRAS = 'OUTRAS (convite, leilão, sem informação…)';
// [nome na fonte, cor, hachura?, nome na legenda]
const CC_SER = [
  ['PREGÃO ELETRÔNICO', '#257de0'], ['PREGÃO PRESENCIAL', '#7fb3ef'], [CC_PROV_PREG, '#257de0', 1, 'pregão provável (pelo pregoeiro; cadastro não veio)'],
  ['DISPENSA', '#f47230'], ['INEXIGIBILIDADE', '#f7a77a'], ['INEXIGIBILIDADE POR CREDENCIAMENTO/CHAMADA PÚBLICA', '#c27c0e'],
  ['TOMADA DE PREÇOS', '#00b894'], ['CONCORRÊNCIA', '#7259ad'], [CC_PROV_OUTRA, '#7259ad', 1, 'outra modalidade provável, não pregão (cadastro não veio)'],
  ['ADESÃO A ATA', '#c45a99'], [CC_OUTRAS, '#9c9c9c'], [CC_SEMCAD, '#9c9c9c', 1, 'licitação sem modalidade (cadastro não veio, sem comissão)'],
];
const ccNomes = CC_SER.map((x) => x[0]);
const ccGrupo = (t) => (ccNomes.includes(t) ? t : CC_OUTRAS);
const ccSemLic = (t) => t.startsWith('DISPENSA') || t.startsWith('INEXIGIBILIDADE');
const ccSemCadastro = (t) => t === CC_SEMCAD || t === CC_PROV_PREG || t === CC_PROV_OUTRA;
const ccDesconhecida = (t) => ccSemCadastro(t) || t === '(sem informação)';
const ccRotulo = (t) => { const x = CC_SER.find((v) => v[0] === t); return x && x[3] ? x[3] : t.toLowerCase(); };
const ccHachCss = (cor) => `repeating-linear-gradient(45deg,${cor} 0 2px,#f1f1f1 2px 5px)`;

rvC.draw('cc-mod-legenda', (el) => {
  el.replaceChildren(...CC_SER.map(([n, cor, h]) => { const s = document.createElement('span'); const k = document.createElement('i'); k.style.background = h ? ccHachCss(cor) : cor; s.append(k, ccRotulo(n)); return s; }));
});
rvC.draw('cc-mod-frase', (el) => {
  const ano = rvC.st.ano;
  const s = rvC.q('modalidade', (d) => d.ano === ano); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = s.status === 'ok' ? `Sem processos de compra registrados em ${ano}.` : '—'; return; }
  const tot = s.rows[0].total, n = (t) => d3.sum(s.rows.filter((d) => d.tipo === t), (d) => d.n);
  const semcad = d3.sum(s.rows.filter((d) => ccSemCadastro(d.tipo)), (d) => d.n);
  const conh = tot - d3.sum(s.rows.filter((d) => ccDesconhecida(d.tipo)), (d) => d.n);
  const sem = d3.sum(s.rows.filter((d) => ccSemLic(d.tipo)), (d) => d.n);
  const top = s.rows.filter((d) => !ccDesconhecida(d.tipo)).sort((a, b) => b.n - a.n)[0];
  let t = `Em ${ano}, a cidade abriu ${rv.num(tot)} processos de compra.`;
  if (semcad) {
    // o motivo vem do aviso de ausência da própria cidade e ano
    const av = rvC.q('aviso', (d) => d.ano === ano && d.assunto === 'Licitações e dispensas' && d.origem_da_falta === 'PORTAL DO TCE-MG').rows;
    t += ` Em ${rv.num(semcad)} licitações (${rvP.pct(100 * semcad / tot)}) falta a modalidade: ` +
      (av.length ? 'o portal do TCE-MG publicou, no lugar do cadastro das licitações, uma cópia do arquivo de dispensas.' : 'o TCE-MG não mandou o cadastro delas.');
    const pp = n(CC_PROV_PREG), po = n(CC_PROV_OUTRA), ss = n(CC_SEMCAD);
    const pe = [pp ? `${rv.num(pp)} provavelmente foram pregão` : '', po ? `${rv.num(po)} provavelmente foram outra modalidade, não pregão` : ''].filter(Boolean).join(' e ');
    if (pe) t += ` Pela comissão registrada (com ou sem pregoeiro), ${pe}` + (ss ? `; ${rv.num(ss)} ficaram sem como saber.` : '.');
  }
  t += ` ${rvP.pct(100 * sem / tot)} dos processos foram sem licitação (dispensa ou inexigibilidade).`;
  if (top) t += ` Entre os ${rv.num(conh)} de modalidade declarada, a mais usada foi ${top.tipo.toLowerCase()} (${rvP.pct(100 * top.n / conh)}).`;
  el.textContent = t;
});
rvC.draw('cc-mod', (el) => {
  const s = rvC.q('modalidade');
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const anos = [...new Set(s.rows.map((d) => d.ano))].sort();
  const tab = anos.map((a) => { const o = {ano: a}; ccNomes.forEach((k) => { o[k] = 0; }); s.rows.filter((d) => d.ano === a).forEach((d) => { o[ccGrupo(d.tipo)] += d.pct; }); return o; });
  const H = 300, m = {t: 10, r: 10, b: 28, l: 44};
  const {svg, W} = rv.svgFor(el, H, 'Modalidades de compra por ano, em % dos processos');
  const defs = svg.append('defs');
  const fill = CC_SER.map(([, cor, h], i) => {
    if (!h) return cor;
    const id = 'cc-hach-' + i, pat = defs.append('pattern').attr('id', id).attr('width', 6).attr('height', 6).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
    pat.append('rect').attr('width', 6).attr('height', 6).attr('fill', '#f1f1f1'); pat.append('rect').attr('width', 2.5).attr('height', 6).attr('fill', cor);
    return `url(#${id})`;
  });
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleBand().domain(anos).range([0, w]).padding(0.25), y = d3.scaleLinear().domain([0, 100]).range([h, 0]);
  rvP.eixoY(g, y, w, (v) => v + '%'); rvP.eixoX(g, x, h, (a) => a);
  const pilha = d3.stack().keys(ccNomes)(tab);
  const tip = rv.tooltip(el);
  g.selectAll('g.s').data(pilha).join('g').attr('class', 's').attr('fill', (d, i) => fill[i])
    .selectAll('rect').data((d) => d.map((v) => Object.assign(v, {k: d.key}))).join('rect')
    .attr('x', (d) => x(d.data.ano)).attr('width', x.bandwidth()).attr('y', (d) => y(d[1])).attr('height', (d) => y(d[0]) - y(d[1]))
    .attr('opacity', (d) => d.data.ano === rvC.st.ano ? 1 : 0.6).style('cursor', 'pointer').on('click', (ev, d) => rvAno(d.data.ano))
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${ccRotulo(d.k)}, ${d.data.ano}`, rvP.pct(d[1] - d[0]) + ' dos processos'], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvGrid.make({name: 'mod', source: () => rvC.fonte() || 'mg_cidades', sort: 'n', dir: -1, numeric: ['n', 'pct', 'pct_acum'], search: ['tipo'], key: (d) => d.tipo + d.ano,
  filter: (d) => d.q === 'modalidade' && d.ano === rvC.st.ano,
  cells: (tr, d) => {
    // % acumulado na ordem do maior para o menor (a mesma conta da tabela de frequência do guia)
    const s = rvC.q('modalidade', (x) => x.ano === d.ano).rows.sort((a, b) => b.n - a.n);
    const acum = d3.sum(s.slice(0, s.findIndex((x) => x.tipo === d.tipo) + 1), (x) => x.pct);
    rv.cell(tr, d.tipo); rv.cell(tr, rv.num(d.n), 'num'); rv.cell(tr, rvP.pct(d.pct), 'num'); rv.cell(tr, rvP.pct(acum), 'num');
  }});

rvC.draw('cc-part-frase', (el) => {
  const s = rvC.q('participantes', (d) => d.ano === rvC.st.ano); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = s.status === 'ok' ? `Nenhuma licitação com participantes registrados em ${rvC.st.ano}.` : '—'; return; }
  const um = s.rows.find((d) => d.participantes === 1), tot = d3.sum(s.rows, (d) => d.processos);
  const med = (() => { let a = 0; for (const d of [...s.rows].sort((p, q) => p.participantes - q.participantes)) { a += d.processos; if (a >= tot / 2) return d.participantes; } return null; })();
  el.textContent = `Em ${rvC.st.ano}, ${rv.num(tot)} licitações registraram participantes. ${um ? `${rv.num(um.processos)} (${rvP.pct(um.pct)}) tiveram um participante só` : 'Nenhuma teve um participante só'}; metade teve até ${med} participante(s). A comparação com Minas, com a taxa ajustada, está na aba "Comparada às parecidas".`;
});
rvC.draw('cc-part', (el) => {
  const s = rvC.q('participantes', (d) => d.ano === rvC.st.ano);
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 240, m = {t: 10, r: 10, b: 34, l: 44};
  const {svg, W} = rv.svgFor(el, H, 'Licitações por número de participantes');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleBand().domain(d3.range(1, 11)).range([0, w]).padding(0.15), y = d3.scaleLinear().domain([0, d3.max(s.rows, (d) => d.processos)]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, (v) => rv.num(v)); rvP.eixoX(g, x, h, (k) => k === 10 ? '10+' : k);
  g.append('text').attr('x', w).attr('y', h + 30).attr('text-anchor', 'end').text('participantes por licitação');
  const tip = rv.tooltip(el);
  g.selectAll('rect').data(s.rows).join('rect').attr('x', (d) => x(d.participantes)).attr('width', x.bandwidth()).attr('y', (d) => y(d.processos)).attr('height', (d) => h - y(d.processos))
    .attr('fill', (d) => d.participantes === 1 ? RVK.sai : RVK.ent)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${d.participantes}${d.participantes === 10 ? ' ou mais' : ''} participante(s)`, `${rv.num(d.processos)} licitações (${rvP.pct(d.pct)})`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvC.draw('cc-part-fonte', (el) => { const s = rvC.q('participantes', (d) => d.ano === rvC.st.ano && d.participantes === 1); rvC.marca(el); rvP.rodape(el, s.rows[0]); });

rvC.draw('cc-ad-frase', (el) => {
  const s = rvC.q('contrato'); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = s.status === 'ok' ? 'Sem contratos com valor no SICOM.' : '—'; return; }
  const acima = s.rows.filter((d) => d.acima);
  const cred = s.rows.filter((d) => d.credenciamento).length, duv = s.rows.filter((d) => d.aditivo_duvida).length;
  el.textContent = `Dos ${rv.num(s.rows.length)} contratos mostrados (os 200 de maior valor e os que mais passaram do limite), ${rv.num(acima.length)} tiveram aditivos de acréscimo de itens ou de projeto acima de 25% do valor original, somando ${rv.curto(d3.sum(acima, (d) => d.acrescimos))} a mais. ` +
    `Prorrogação de prazo, reajuste e reequilíbrio não contam para esse limite e aparecem à parte na tabela${cred ? `; ${rv.num(cred)} credenciamento(s) ficam fora, porque o valor original deles é só estimativa` : ''}. ` +
    (duv ? `Em ${rv.num(duv)} contrato(s), um aditivo sozinho tem o tamanho do contrato inteiro ou mais: costuma ser o valor total informado no lugar do acréscimo, por isso fica fora da conta e aparece numa coluna própria. ` : '') + 'Vale conferir o motivo de cada aditivo.';
});
rvC.draw('cc-ad', (el) => {
  const s = rvC.q('contrato');
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 340, m = {t: 10, r: 14, b: 40, l: 50};
  const {svg, W} = rv.svgFor(el, H, 'Valor original e porcentagem acrescida dos contratos');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const x = d3.scaleLog().domain(d3.extent(s.rows, (d) => Math.max(1000, d.vlr_contrato))).nice().range([0, w]);
  const ymax = Math.min(200, Math.max(40, d3.quantile(s.rows.map((d) => d.ad_pct).sort(d3.ascending), 0.99) * 1.1));
  const y = d3.scaleLinear().domain([0, ymax]).range([h, 0]).clamp(true);
  rvP.eixoY(g, y, w, (v) => v + '%');
  g.append('g').attr('transform', `translate(0,${h})`).call(d3.axisBottom(x).ticks(5, '~s')).call((q) => q.select('.domain').attr('stroke', RVK.grade));
  g.append('text').attr('x', w).attr('y', h + 34).attr('text-anchor', 'end').text('valor original do contrato, R$ (escala log)');
  g.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(25)).attr('y2', y(25)).attr('stroke', 'currentColor').attr('stroke-dasharray', '4 3');
  const tip = rv.tooltip(el);
  g.selectAll('circle').data(s.rows).join('circle').attr('cx', (d) => x(Math.max(1000, d.vlr_contrato))).attr('cy', (d) => y(d.ad_pct)).attr('r', 3.2)
    .attr('fill', (d) => d.acima ? RVK.sai : RVK.ent).attr('opacity', 0.7)
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${d.num_contrato}/${d.ano_contrato} · ${d.credor || '—'}`, `original ${rv.brl(d.vlr_contrato, 0)}; +${rvP.pct(d.ad_pct)}`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvGrid.make({name: 'ct', source: () => rvC.fonte() || 'mg_cidades', input: 'rv-ct-busca', sort: 'ad_pct', dir: -1, numeric: ['vlr_contrato', 'acrescimos', 'ad_pct', 'outros_aditivos', 'aditivo_duvida'],
  search: ['credor', 'objeto', 'num_contrato'], key: (d) => d.num_contrato + '/' + d.ano_contrato + d.credor, filter: (d) => d.q === 'contrato' && d.acima,
  cells: (tr, d) => { rv.cell(tr, `${d.num_contrato}/${d.ano_contrato}`); rv.cell(tr, d.credor || '—'); rv.cell(tr, d.objeto || '—'); rv.cell(tr, rv.brl(d.vlr_contrato, 0), 'num'); rv.cell(tr, rv.brl(d.acrescimos, 0), 'num'); rv.cell(tr, rvP.pct(d.ad_pct), 'num'); rv.cell(tr, rv.brl(d.outros_aditivos, 0), 'num'); rv.cell(tr, d.aditivo_duvida ? rv.brl(d.aditivo_duvida, 0) : '—', 'num'); }});
