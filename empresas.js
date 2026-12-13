// ---------- Aba "Empresas e redes": 5.10 uma empresa, 6.7 redes, campanha e índice de Minas ----------
const emSel = () => rv.val('rv-emp');
rvC.draw('em-emp-lista', (sel) => {
  const s = rvC.q('credor_ano');
  const tot = d3.rollups(s.rows, (v) => ({nome: v[0].credor, pago: d3.sum(v, (d) => d.pago)}), (d) => d.id_credor).sort((a, b) => b[1].pago - a[1].pago);
  const atual = sel.value;
  sel.replaceChildren(...tot.map(([id, o]) => new Option(`${o.nome} (${rv.curto(o.pago)})`, id)));
  if (tot.some(([id]) => id === atual)) sel.value = atual;
  sel.onchange = () => rvC.redesenha();
});
const emLinhas = () => { const s = rvC.q('credor_ano'); if (s.status !== 'ok') return s; const id = emSel() || (s.rows.slice().sort((a, b) => b.pago - a.pago)[0] || {}).id_credor; return {status: 'ok', id, rows: s.rows.filter((d) => d.id_credor === id).sort((a, b) => a.ano - b.ano)}; };
rvC.draw('em-emp-frase', (el) => {
  const s = emLinhas(); rvC.marca(el);
  if (s.status !== 'ok' || !s.rows.length) { el.textContent = s.status === 'ok' ? 'Sem empresas para esta cidade.' : '—'; return; }
  const n = s.rows[0].credor, tot = d3.sum(s.rows, (d) => d.pago), mx = s.rows.reduce((a, b) => (b.pago > a.pago ? b : a));
  el.textContent = `${n} (CNPJ ${s.id}) recebeu ${rv.curto(tot)} da Prefeitura de ${s.rows[0].ano} a ${s.rows[s.rows.length - 1].ano}; o maior ano foi ${mx.ano}, com ${rv.curto(mx.pago)}. A lista traz as 100 empresas que mais receberam no período.`;
});
rvC.draw('em-emp', (el) => {
  const s = emLinhas();
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s);
  rvC.marca(el);
  const H = 220, m = {t: 10, r: 10, b: 28, l: 60};
  const {svg, W} = rv.svgFor(el, H, 'Pago à empresa por ano');
  const w = W - m.l - m.r, h = H - m.t - m.b;
  const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
  const anos = d3.range(2018, 2027);
  const x = d3.scaleBand().domain(anos).range([0, w]).padding(0.2), y = d3.scaleLinear().domain([0, d3.max(s.rows, (d) => d.pago)]).nice().range([h, 0]);
  rvP.eixoY(g, y, w, rvP.curtoN); rvP.eixoX(g, x, h, (a) => a);
  const tip = rv.tooltip(el);
  g.selectAll('rect').data(s.rows).join('rect').attr('x', (d) => x(d.ano)).attr('width', x.bandwidth()).attr('y', (d) => y(d.pago)).attr('height', (d) => h - y(d.pago))
    .attr('fill', (d) => d.sancao ? RVK.sai : RVK.ent).on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([`${d.ano}: ${rv.brl(d.pago, 0)}`, d.sancao ? 'sanção em vigor: ' + d.sancao : 'sem sanção registrada'], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvC.draw('em-emp-detalhe', (el) => {
  const s = emLinhas(); el.replaceChildren();
  if (s.status !== 'ok' || !s.id) return;
  rvC.marca(el);
  const item = (t) => { const li = document.createElement('li'); li.textContent = t; el.append(li); };
  const sanc = [...new Set(s.rows.filter((d) => d.sancao).map((d) => `${d.ano}: ${d.sancao}`))];
  item(sanc.length ? `Sanção (CEIS, CNEP ou CEPIM) que valia para a cidade: ${sanc.join('; ')}. Vale conferir as datas.` : 'Nenhuma sanção da CGU que valesse para a cidade nos anos de pagamento.');
  const ct = rvC.q('contrato', (d) => d.id_credor === s.id).rows;
  item(ct.length ? `${ct.length} contrato(s) entre os mostrados na aba de compras, somando ${rv.curto(d3.sum(ct, (d) => d.vlr_contrato))}; ${ct.filter((d) => d.acima).length} com acréscimo acima de 25%.` : 'Nenhum contrato desta empresa entre os mostrados na aba de compras.');
  const cp = rvC.q('campanha', (d) => d.id_credor === s.id).rows;
  if (cp.length) item(`Na campanha: ${cp.map((d) => `${d.papel} de ${d.candidato} (${d.cargo}, ${d.ano_eleicao}), ${rv.brl(d.vlr_campanha, 0)}`).join('; ')}.`);
  const rede = rvC.q('junto', (d) => d.id_a === s.id || d.id_b === s.id).rows;
  if (rede.length) item(`Participou de licitações junto com ${rede.length} outra(s) empresa(s) pelo menos 2 vezes (grupo ${rede[0].grupo} da rede).`);
});
rvC.draw('em-emp-fonte', (el) => { const s = emLinhas(); rvC.marca(el); rvP.rodape(el, (s.rows || [])[(s.rows || []).length - 1]); });

// ---------- 6.7 rede de quem participa junto ----------
rvC.draw('em-rede-frase', (el) => {
  const s = rvC.q('junto'); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  if (!s.rows.length) { el.textContent = 'Nenhum par de empresas participou de 2 ou mais licitações juntas nesta cidade.'; return; }
  const grupos = d3.rollups(s.rows, (v) => v.length, (d) => d.grupo).sort((a, b) => b[1] - a[1]);
  el.textContent = `${rv.num(s.rows.length)} pares de empresas participaram juntas de 2 ou mais licitações (os 150 pares mais frequentes). O método de Louvain separou ${grupos.length} grupo(s); o maior tem ${grupos[0][1]} ligações. Grupo que sempre participa junto e alterna quem vence é padrão a conferir, não prova.`;
});
rvC.draw('em-rede', (el) => {
  const s = rvC.q('junto');
  if (s.status !== 'ok' || !s.rows.length) return rvC.espera(el, s, 'Sem ligações para desenhar.');
  rvC.marca(el);
  const ligs = [...s.rows].sort((a, b) => b.processos - a.processos).slice(0, 80);
  const nos = new Map();
  ligs.forEach((l) => { [[l.id_a, l.a, l.pago_a], [l.id_b, l.b, l.pago_b]].forEach(([id, n, p]) => { if (!nos.has(id)) nos.set(id, {id, n, p: p || 0, grupo: l.grupo}); }); });
  const H = 460;
  const {svg, W} = rv.svgFor(el, H, 'Rede de empresas que participam juntas das licitações');
  const N = [...nos.values()], L = ligs.map((l) => ({source: l.id_a, target: l.id_b, w: l.processos}));
  const r = d3.scaleSqrt().domain([0, d3.max(N, (d) => d.p) || 1]).range([4, 18]);
  const cor = d3.scaleOrdinal(['#257de0', '#f47230', '#00b894', '#7259ad', '#c27c0e', '#00839e', '#9c9c9c']);
  const sim = d3.forceSimulation(N).force('link', d3.forceLink(L).id((d) => d.id).distance(50)).force('charge', d3.forceManyBody().strength(-60))
    .force('center', d3.forceCenter(W / 2, H / 2)).force('collide', d3.forceCollide((d) => r(d.p) + 2)).stop();
  for (let i = 0; i < 250; i++) sim.tick();
  N.forEach((d) => { d.x = Math.max(20, Math.min(W - 20, d.x)); d.y = Math.max(20, Math.min(H - 20, d.y)); });
  const tip = rv.tooltip(el);
  svg.append('g').selectAll('line').data(L).join('line').attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y).attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y)
    .attr('stroke', '#999').attr('stroke-opacity', 0.5).attr('stroke-width', (d) => Math.min(6, 0.6 + d.w / 3));
  svg.append('g').selectAll('circle').data(N).join('circle').attr('cx', (d) => d.x).attr('cy', (d) => d.y).attr('r', (d) => r(d.p)).attr('fill', (d) => cor(d.grupo)).attr('stroke', '#fff')
    .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); tip.show([d.n, `grupo ${d.grupo}; recebeu ${rv.curto(d.p)} da Prefeitura`], px, py); })
    .on('mouseleave', () => tip.hide());
});
rvGrid.make({name: 'jun', source: () => rvC.fonte() || 'mg_cidades', sort: 'processos', dir: -1, numeric: ['processos', 'grupo'], search: ['a', 'b'], key: (d) => d.id_a + d.id_b, filter: (d) => d.q === 'junto',
  cells: (tr, d) => { rv.cell(tr, d.a); rv.cell(tr, d.b); rv.cell(tr, rv.num(d.processos), 'num'); rv.cell(tr, d.grupo, 'num'); rv.cell(tr, d.de); rv.cell(tr, d.ate); }});
rvC.draw('em-socio-frase', (el) => {
  const s = rvC.q('socio_comum'); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  el.textContent = s.rows.length ? `${rv.num(s.rows.length)} pares de empresas concorreram no mesmo processo tendo ao menos um sócio em comum. Concorrentes com o mesmo dono podem combinar preço: vale conferir cada processo.`
    : 'Nenhum par de concorrentes com sócio em comum nos processos desta cidade.';
});
rvGrid.make({name: 'soc', source: () => rvC.fonte() || 'mg_cidades', sort: 'processos', dir: -1, numeric: ['processos', 'socios'], search: ['a', 'b'], key: (d) => d.id_a + d.id_b, filter: (d) => d.q === 'socio_comum',
  cells: (tr, d) => { rv.cell(tr, d.a); rv.cell(tr, d.b); rv.cell(tr, rv.num(d.processos), 'num'); rv.cell(tr, rv.num(d.socios), 'num'); rv.cell(tr, d.de); rv.cell(tr, d.ate); }});
rvC.draw('em-camp-frase', (el) => {
  const s = rvC.q('campanha'); rvC.marca(el);
  if (s.status !== 'ok') { el.textContent = '—'; return; }
  el.textContent = s.rows.length ? `${rv.num(new Set(s.rows.map((d) => d.id_credor)).size)} empresa(s) doaram ou prestaram serviço a campanhas na cidade e depois receberam da Prefeitura, somando ${rv.curto(d3.sum(s.rows, (d) => d.vlr_pago_no_mandato))}. Órgãos públicos e empresas de economia mista (Cemig, Copasa) ficam fora.`
    : 'Nenhuma empresa de campanha que depois recebeu da Prefeitura, fora órgãos públicos e economia mista.';
});
rvGrid.make({name: 'camp', source: () => rvC.fonte() || 'mg_cidades', sort: 'vlr_pago_no_mandato', dir: -1, numeric: ['vlr_campanha', 'vlr_pago_no_mandato', 'ano_eleicao'], search: ['credor', 'candidato', 'partido'],
  key: (d) => d.id_credor + d.candidato + d.ano_eleicao + d.papel, filter: (d) => d.q === 'campanha',
  cells: (tr, d) => { rv.cell(tr, d.credor); rv.cell(tr, d.papel); rv.cell(tr, `${d.candidato} (${d.partido}), ${(d.cargo || '').toLowerCase()}`); rv.cell(tr, d.ano_eleicao, 'num'); rv.cell(tr, rv.brl(d.vlr_campanha, 0), 'num'); rv.cell(tr, rv.brl(d.vlr_pago_no_mandato, 0), 'num'); }});
rvGrid.make({name: 'mge', source: 'mg_empresas', input: 'rv-mge-busca', sort: 'total', dir: -1, numeric: ['total', 'cidades'], search: ['credor', 'id_credor', 'onde_recebeu'], key: (d) => d.id_credor,
  me: (d) => rvC.st.cidade && (d.onde_recebeu || '').includes(rvC.nomeCidade() + ' '),
  cells: (tr, d) => { rv.cell(tr, d.credor || '—'); rv.cell(tr, d.id_credor); rv.cell(tr, rv.num(d.cidades), 'num'); rv.cell(tr, rv.brl(d.total, 0), 'num'); rv.cell(tr, d.sancao || ''); }});
