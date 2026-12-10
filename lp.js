// ---------- Lâmpadas: como ler cada gráfico, com um exemplo tirado dos dados ----------
// Cada <details class="lp"> do HTML tem um corpo data-draw="lp-<gráfico>". O texto fixo (o que mostra, como ler, cuidado)
// fica aqui; o exemplo é calculado na hora com as mesmas linhas que o gráfico usa, então muda junto com a cidade, o ano ou a área.
const lpPct = (v, d = 1) => v == null || isNaN(v) ? '—' : rv.num(v, d) + '%';
const lpVar = (r) => { const x = 100 * (r - 1); return `${x >= 0 ? '+' : '−'}${rv.num(Math.abs(x), 1)}%`; };
const lpCent = (v) => v != null && v < 0.01 ? 'menos de R$ 0,01' : rv.brl(v, 2);
const lpPorMorador = (v) => v == null ? '—' : rv.brl(v, 2);
const lpTxt = (pai, s) => {
  // **negrito** vira <b>; o resto entra como texto, nunca como HTML
  String(s).split('**').forEach((t, i) => { if (!t) return; if (i % 2) { const b = document.createElement('b'); b.textContent = t; pai.append(b); } else pai.append(t); });
};
const lpBloco = (titulo, conteudo) => {
  const sec = document.createElement('div'); sec.className = 'lp-sec';
  const h = document.createElement('p'); h.className = 'lp-tit'; h.textContent = titulo; sec.append(h);
  if (Array.isArray(conteudo)) {
    const ul = document.createElement('ul'); conteudo.forEach((s) => { const li = document.createElement('li'); lpTxt(li, s); ul.append(li); }); sec.append(ul);
  } else { const p = document.createElement('p'); lpTxt(p, conteudo); sec.append(p); }
  return sec;
};
// o: o que mostra · c: como ler (lista) · ex(...linhas): exemplo com os dados (texto ou lista) · k: cuidado
const lpDraw = (nome, fontes, o) => dash.draw('lp-' + nome, (el) => {
  const rs = fontes.map((f) => dash.data(f));
  const ruim = rs.find((r) => r.status !== 'ok');
  if (ruim) return rv.msg(el, ruim);
  el.classList.remove('dash-skeleton');
  let ex;
  try { ex = o.ex(...rs.map((r) => r.data)); } catch (e) { ex = null; }
  el.replaceChildren(
    lpBloco('O que mostra', o.o),
    lpBloco('Como ler', o.c),
    ...(ex ? [lpBloco('Exemplo com os dados', ex)] : []),
    ...(o.k ? [lpBloco('Cuidado ao interpretar', o.k)] : []),
  );
});
// abrir uma lâmpada, ou mudar cidade, ano, área ou indicador, refaz as lâmpadas abertas
const lpAbertas = () => document.querySelectorAll('details.lp[open] [data-draw^="lp-"]').forEach((e) => dash.draw(e.getAttribute('data-draw')));
document.addEventListener('toggle', (ev) => { if (ev.target.classList && ev.target.classList.contains('lp') && ev.target.open) { const b = ev.target.querySelector('[data-draw^="lp-"]'); if (b) dash.draw(b.getAttribute('data-draw')); } }, true);
document.addEventListener('change', () => requestAnimationFrame(lpAbertas), true);
document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('.rv-chart, [role="tab"]')) requestAnimationFrame(lpAbertas); }, true);

const lpVic = (rows) => rows.find((d) => d.ibge === '3171303' || d.municipio === 'Viçosa');
const lpMed = (xs) => ccMediana(xs);

// ===== Aba Viçosa =====
lpDraw('destino', ['destino'], {
  o: 'Como a Prefeitura de Viçosa dividiu o dinheiro que pagou em 2025 entre as áreas de governo (saúde, educação, administração…). O total de cada área foi convertido em "de cada R$ 100 gastos".',
  c: ['Cada barra é uma área. Quanto mais comprida, maior a fatia do gasto total que foi para ela.',
      'O número no fim da barra diz quantos reais, de cada R$ 100 pagos no ano, foram para a área. Somando todas as barras dá R$ 100.',
      'Passe o mouse numa barra para ver o total pago e o valor por morador.'],
  ex: (rows) => {
    const s = [...rows].sort((a, b) => b.de_cada_100 - a.de_cada_100), a = s[0], b = s[1], u = s[s.length - 1];
    const tot = d3.sum(rows, (d) => d.pago);
    return `**${a.area}** foi a maior fatia: ${rv.brl(a.de_cada_100, 2)} de cada R$ 100, ou seja, ${rv.curto(a.pago)} de ${rv.curto(tot)} pagos, ${rv.brl(a.por_morador, 0)} por morador no ano. ` +
      `Em segundo vem ${b.area.toLowerCase()} (${rv.brl(b.de_cada_100, 2)}). A menor fatia é ${u.area.toLowerCase()}, ${lpCent(u.de_cada_100)} de cada R$ 100. ` +
      `Leitura: se a barra de ${a.area.toLowerCase()} é ${rv.num(a.de_cada_100 / b.de_cada_100, 1)} vezes a de ${b.area.toLowerCase()}, a cidade pagou ${rv.num(a.de_cada_100 / b.de_cada_100, 1)} vezes mais em ${a.area.toLowerCase()} do que em ${b.area.toLowerCase()}.`;
  },
  k: 'A barra mostra prioridade, não suficiência: uma fatia grande não quer dizer que o serviço é bom, nem que sobra dinheiro. Para saber se é muito ou pouco é preciso comparar com outras cidades, o que o gráfico seguinte faz.',
});
lpDraw('comparacao', ['comparacao'], {
  o: 'Quanto Viçosa gasta por morador em cada área, comparado com as cidades de porte e região parecidos (os "pares"). Cada linha é uma área, e o total vem primeiro.',
  c: ['A **linha cinza** vai da cidade par que menos gasta por morador à que mais gasta.',
      'O **tracinho preto** é a cidade do meio (mediana): metade dos pares gasta menos que ela, metade gasta mais.',
      'O **ponto colorido** é Viçosa. À direita do tracinho, gasta mais que a cidade do meio; à esquerda, menos.',
      'Cada linha tem a sua própria régua. Não compare o comprimento de uma linha com o de outra: compare só onde o ponto cai em relação ao tracinho e às pontas da linha cinza.',
      'O texto à direita resume: valor por morador · quantas vezes o meio (ou quanto abaixo dele) · posição (1º = quem mais gasta).',
      'Linhas mais claras são áreas em que a comparação é fraca, porque poucas cidades declararam o gasto.'],
  ex: (rows) => {
    const ano = +rv.val('rv-ano-comp') || 2025;
    const g = rows.filter((d) => +d.ano === ano && d.codigo !== 'dependencia');
    const t = g.find((d) => d.codigo === 'total'); if (!t) return null;
    const outras = g.filter((d) => d.codigo !== 'total' && d.comparavel !== false && d.mediana_pares);
    const alto = [...outras].sort((a, b) => b.municipio_por_hab / b.mediana_pares - a.municipio_por_hab / a.mediana_pares)[0];
    const baixo = [...outras].sort((a, b) => a.municipio_por_hab / a.mediana_pares - b.municipio_por_hab / b.mediana_pares)[0];
    const lst = [`**Total, ${ano}:** Viçosa gastou ${rv.brl(t.municipio_por_hab, 0)} por morador; a cidade do meio, ${rv.brl(t.mediana_pares, 0)}. Diferença de ${lpVar(t.municipio_por_hab / t.mediana_pares)}. Viçosa ficou em ${t.posicao}º lugar entre ${t.de}; os pares vão de ${rv.brl(t.menor_pares, 0)} a ${rv.brl(t.maior_pares, 0)}.`];
    if (alto) lst.push(`**Mais acima do meio:** ${alto.area.toLowerCase()}, ${rv.brl(alto.municipio_por_hab, 0)} contra ${rv.brl(alto.mediana_pares, 0)}, ${rv.num(alto.municipio_por_hab / alto.mediana_pares, 1)} vezes a cidade do meio.`);
    if (baixo && baixo !== alto) lst.push(`**Mais abaixo do meio:** ${baixo.area.toLowerCase()}, ${rv.brl(baixo.municipio_por_hab, 0)} contra ${rv.brl(baixo.mediana_pares, 0)} (${lpVar(baixo.municipio_por_hab / baixo.mediana_pares)}).`);
    return lst;
  },
  k: 'Gastar acima do meio não é sinal de desperdício, nem abaixo é sinal de economia: pode ser uma escolha de política, uma rede maior (Viçosa atende a região) ou uma forma diferente de classificar a despesa. A comparação aponta onde vale perguntar.',
});

// ===== Aba Emendas =====
lpDraw('em-anos', ['em_resumo'], {
  o: 'Quanto dinheiro de emendas de deputados e senadores federais foi pago, ano a ano, somando as 20 cidades. O dinheiro está separado por quem recebeu.',
  c: ['Em cada ano há duas barras lado a lado: a primeira é o que foi para as **Prefeituras e fundos municipais**; a segunda, o que foi para **entidades e empresas** com sede nas cidades (hospitais filantrópicos, APAEs, associações, a universidade…).',
      'A altura é o valor pago no ano, em reais da época, sem correção pela inflação.',
      'Um asterisco no ano (2026*) quer dizer que o ano ainda está em andamento: a barra vai crescer.'],
  ex: (rows) => {
    const s = rows.filter((d) => !d.parcial).sort((a, b) => a.ano - b.ano); if (s.length < 2) return null;
    const top = [...s].sort((a, b) => (b.prefeituras + b.entidades) - (a.prefeituras + a.entidades))[0], a = s[0], u = s[s.length - 1];
    return `Em ${a.ano}, as Prefeituras receberam ${rv.curto(a.prefeituras)} e as entidades, ${rv.curto(a.entidades)}. Em ${u.ano}, ${rv.curto(u.prefeituras)} e ${rv.curto(u.entidades)}. ` +
      `O ano de maior soma foi ${top.ano}, com ${rv.curto(top.prefeituras + top.entidades)}. ` +
      `Quando a barra das entidades é mais alta que a das Prefeituras, a maior parte do dinheiro passou por fora do orçamento municipal.`;
  },
  k: 'Valor pago num ano pode ser de emenda de orçamentos anteriores (restos a pagar). E o ano de pagamento não é o ano em que o parlamentar indicou a emenda.',
});
lpDraw('em-cid-chart', ['em_cidades'], {
  o: 'Quanto cada uma das 20 Prefeituras (com seus fundos municipais) recebeu de emendas federais no ano escolhido, dividido pelo número de moradores.',
  c: ['Cada barra é uma cidade, da que mais recebeu por morador para a que menos recebeu.',
      'A **linha vertical** marca a cidade do meio (mediana): metade das cidades recebeu mais, metade menos.',
      'Dividir por morador permite comparar cidades de tamanhos muito diferentes.'],
  ex: (rows) => {
    const ano = emAno(), g = rows.filter((d) => +d.ano === ano && d.por_morador != null).sort((a, b) => b.por_morador - a.por_morador); if (!g.length) return null;
    const med = lpMed(g.map((d) => d.por_morador)), v = lpVic(g), i = v ? g.indexOf(v) + 1 : 0;
    return `Em ${ano}, a cidade do meio recebeu ${lpPorMorador(med)} por morador. ${g[0].municipio} ficou no topo, com ${lpPorMorador(g[0].por_morador)} (${rv.num(g[0].por_morador / med, 1)} vezes o meio). ` +
      (v ? `Viçosa recebeu ${lpPorMorador(v.por_morador)} por morador, ${rv.curto(v.prefeitura)} no total, e ficou em ${i}º de ${g.length}.` : '');
  },
  k: 'Mostra só o que foi para a Prefeitura e os fundos. Emendas a entidades da cidade (hospital, APAE, universidade) estão na tabela, mas não nesta barra. Receber mais emendas não quer dizer que a cidade precisa mais: depende muito de ter quem a represente em Brasília.',
});
lpDraw('est-cid-chart', ['est_cidades'], {
  o: 'O mesmo que o gráfico das emendas federais, agora com as emendas de deputados estaduais (Assembleia de Minas) pagas à Prefeitura e ao Fundo Municipal de Saúde, por morador.',
  c: ['Cada barra é uma cidade; a **linha vertical** é a cidade do meio.',
      'O ano é o do orçamento do Estado em que a emenda foi indicada.'],
  ex: (rows) => {
    const ano = emAno(), g = rows.filter((d) => +d.ano === ano && d.por_morador != null); if (!g.length) return null;
    const v = lpVic(g), med = g[0].mediana ?? lpMed(g.map((d) => d.por_morador)), top = [...g].sort((a, b) => b.por_morador - a.por_morador)[0];
    return `No orçamento de ${ano}, a cidade do meio recebeu ${lpPorMorador(med)} por morador, e ${top.municipio} foi a que mais recebeu (${lpPorMorador(top.por_morador)}). ` +
      (v ? `Viçosa recebeu ${lpPorMorador(v.por_morador)} por morador (${v.posicao}ª de ${v.de}).` + (v.maior_autor ? ` O deputado que mais mandou foi ${v.maior_autor}, com ${rv.curto(v.maior_autor_valor)}.` : '') : '');
  },
  k: 'Emenda indicada não é emenda paga: o Estado pode reprovar ou atrasar. A tabela abaixo mostra quantas indicações foram reprovadas em cada cidade.',
});

// ===== Aba Pessoal e Bolsa Família =====
lpDraw('pe-cid-chart', ['pe_cidades'], {
  o: 'Quanto cada cidade pagou por morador, no ano escolhido, no tipo de despesa escolhido (diárias, passagens, salários, temporários…). Os valores vêm das contas anuais que a Prefeitura entrega ao Tesouro.',
  c: ['Cada barra é uma cidade, da que mais pagou por morador para a que menos pagou.',
      'A **linha vertical** é a cidade do meio.',
      '"Não declarado" quer dizer que a cidade não lançou nada nesse item no ano. Não é zero confirmado: pode estar lançado em outro item.'],
  ex: (rows) => {
    const g = peRows(rows).filter((d) => d.por_morador != null); if (!g.length) return null;
    const v = lpVic(g), top = [...g].sort((a, b) => b.por_morador - a.por_morador)[0], med = g[0].mediana;
    return `${peNome()}, ${peAno()}: a cidade do meio pagou ${lpPorMorador(med)} por morador; ${top.municipio}, a maior, ${lpPorMorador(top.por_morador)}. ` +
      (v ? `Viçosa pagou ${rv.curto(v.valor)}, ${lpPorMorador(v.por_morador)} por morador (${v.posicao}ª de ${v.de}), o que dá R$ ${rv.num(v.de_cada_100, 2)} de cada R$ 100 que gastou.` +
        (v.variacao_pct != null ? ` Em relação ao ano anterior, o valor ${v.variacao_pct >= 0 ? 'subiu' : 'caiu'} ${rv.num(Math.abs(v.variacao_pct), 0)}%.` : '') : '');
  },
  k: 'Cada cidade classifica as despesas do seu jeito, e o item escolhido pode não conter tudo o que o nome sugere. Uma barra muito acima do meio é motivo para pedir o detalhamento, não prova de abuso.',
});
lpDraw('pe-bf-chart', ['pe_bolsa'], {
  o: 'Quantas parcelas do Bolsa Família foram pagas no mês, em cada cidade, para cada mil moradores. É uma medida de quantas famílias estão em situação de pobreza e cadastradas.',
  c: ['Cada barra é uma cidade; a **linha vertical** é a cidade do meio.',
      'Uma parcela é o pagamento de uma família no mês. 50 por mil moradores quer dizer, grosso modo, uma família atendida para cada 20 moradores.',
      'O dinheiro é federal (vai direto às famílias) e não passa pelo caixa da Prefeitura.'],
  ex: (rows) => {
    const g = rows.filter((d) => d.por_mil != null); if (!g.length) return null;
    const v = lpVic(g), t = g[0];
    return `Em ${t.mes_txt}, a cidade do meio teve ${rv.num(t.mediana, 1)} parcelas por mil moradores; Minas Gerais, ${rv.num(t.mg_por_mil, 1)}; o Brasil, ${rv.num(t.br_por_mil, 1)}. ` +
      (v ? `Viçosa teve ${rv.num(v.parcelas)} parcelas para ${rv.num(v.populacao)} moradores: ${rv.num(v.parcelas)} ÷ ${rv.num(v.populacao)} × 1.000 = ${rv.num(v.por_mil, 1)} por mil, ${v.posicao}ª de ${v.de}. Cada família recebeu em média ${rv.brl(v.media, 0)}.` : '');
  },
  k: 'Menos parcelas pode ser menos pobreza, mas também famílias pobres que não se cadastraram ou não foram encontradas. A aba "O gasto virou resultado?" compara com quantas famílias pobres estão no Cadastro Único.',
});

// ===== Aba Gasto esperado =====
const lpGeRow = (rows) => rows.find((d) => d.ibge === geEst.cid && d.codigo === geEst.area) || rows.find((d) => d.ibge === geEst.cid && d.codigo === 'total');
lpDraw('ge-chart', ['ge_cidades'], {
  o: 'Para a cidade escolhida, quanto ela gastou por morador em cada área e quanto seria de esperar para uma cidade com o mesmo perfil: o mesmo número de moradores, o mesmo PIB por morador e a mesma densidade.',
  c: ['Cada linha é uma área, e o total vem primeiro. Cada linha tem a sua própria régua.',
      'A **barra cinza** é a faixa esperada: 9 em cada 10 cidades com esse perfil ficariam dentro dela (intervalo de predição de 90%).',
      'O **tracinho preto** é o valor esperado, o mais provável para o perfil.',
      'O **ponto** é o que a cidade gastou de fato: azul-esverdeado se ficou dentro da faixa, laranja se ficou fora.',
      'O texto à direita diz quantas vezes o esperado a cidade gastou. "1,3× o esperado" quer dizer 30% acima.',
      'Clique numa linha para ver a evolução da área e todas as cidades.'],
  ex: (rows) => {
    const g = rows.filter((d) => d.ibge === geEst.cid); const t = g.find((d) => d.codigo === 'total'); if (!t) return null;
    const fora = g.filter((d) => d.codigo !== 'total' && d.situacao !== 'dentro do esperado').sort((a, b) => Math.abs(Math.log(b.razao)) - Math.abs(Math.log(a.razao)));
    const lst = [`**${t.municipio}, total, ${t.ano}:** gastou ${rv.brl(t.observado, 0)} por morador; o esperado era ${rv.brl(t.esperado, 0)}, com faixa de ${rv.brl(t.minimo, 0)} a ${rv.brl(t.maximo, 0)}. A razão ${rv.brl(t.observado, 0)} ÷ ${rv.brl(t.esperado, 0)} = ${rv.num(t.razao, 2)} quer dizer ${lpVar(t.razao)} em relação ao esperado. Como o ponto cai dentro da barra cinza, a diferença é ${t.situacao === 'dentro do esperado' ? 'do tamanho que se vê entre cidades parecidas' : 'maior do que se costuma ver entre cidades parecidas'}.`];
    if (fora.length) { const f = fora[0]; lst.push(`**Área mais fora da faixa:** ${f.area.toLowerCase()}, ${rv.brl(f.observado, 0)} contra ${rv.brl(f.esperado, 0)} esperados (${rv.num(f.razao, 2)}×), faixa de ${rv.brl(f.minimo, 0)} a ${rv.brl(f.maximo, 0)}.`); }
    else lst.push('Nenhuma área ficou fora da faixa esperada.');
    return lst;
  },
  k: 'O perfil explica só parte do gasto (veja o R² no modo avançado). Ficar fora da faixa pode ser escolha da gestão, um hospital regional, uma universidade, ou uma forma diferente de lançar a despesa. É um sinal para perguntar, não um veredito.',
});
lpDraw('ge-serie', ['ge_serie'], {
  o: 'Como o gasto por morador da cidade escolhida, na área escolhida, mudou de 2016 a 2025, ao lado da cidade do meio das 50 da amostra.',
  c: ['A **linha cheia com pontos** é a cidade escolhida; a **linha tracejada** é a cidade do meio de cada ano.',
      'Os valores estão em reais de hoje: a inflação de cada ano já foi descontada. Assim, subir quer dizer gastar mais de verdade, não só acompanhar os preços.',
      'Um ano sem ponto é um ano em que a cidade não entregou as contas ou não declarou a área.'],
  ex: (rows) => {
    const s = rows.filter((d) => d.ibge === geEst.cid && d.codigo === geEst.area && d.por_morador_real != null).sort((a, b) => a.ano - b.ano); if (s.length < 2) return null;
    const a = s[0], b = s[s.length - 1], inf = a.por_morador ? a.por_morador_real / a.por_morador : null;
    return `${a.municipio}: ${rv.brl(a.por_morador_real, 0)} por morador em ${a.ano} e ${rv.brl(b.por_morador_real, 0)} em ${b.ano}, em reais de hoje (${lpVar(b.por_morador_real / a.por_morador_real)}). ` +
      (inf ? `Em ${a.ano} a cidade pagou ${rv.brl(a.por_morador, 0)} por morador nos preços da época; corrigido pela inflação até hoje, isso equivale a ${rv.brl(a.por_morador_real, 0)} (fator ${rv.num(inf, 2)}). ` : '') +
      'Quando a linha cheia sobe mais que a tracejada, a cidade aumentou o gasto mais do que a cidade típica.';
  },
  k: 'Mudança de um ano para o outro pode ser só uma reclassificação contábil (passar uma despesa de uma área para outra). Olhe a tendência de vários anos, não um salto isolado.',
});
lpDraw('ge-coef', ['ge_modelo', 'ge_cidades'], {
  o: 'A conta que gera o "esperado". Para cada área ajustamos, com as 50 cidades, uma regressão linear em logaritmos (log natural): log(gasto por morador) = b0 + b1·log(população) + b2·log(PIB por morador) + b3·log(densidade).',
  c: ['**Por que logaritmo?** As cidades vão de poucos milhares a centenas de milhares de moradores. Com log, a conta passa a falar de proporções ("10% a mais"), e não de reais, e uma cidade grande não domina o ajuste. Os erros também ficam de tamanho parecido entre cidades pequenas e grandes.',
      '**Coeficiente (b) de um log(X):** é uma elasticidade. Se X aumenta 1%, o gasto por morador muda cerca de b%, com as outras duas variáveis iguais. Para mudanças maiores use (1 + mudança)^b − 1. Por exemplo, com b = −0,15 e 10% mais moradores: 1,10^(−0,15) − 1 = −1,4%.',
      '**b negativo** quer dizer que o gasto por morador cai quando X cresce (economia de escala); **b positivo**, que sobe.',
      '**Constante (b0):** é o log do gasto previsto para uma cidade com 1 morador, PIB de R$ 1 e densidade 1. Só posiciona a reta e não tem leitura prática.',
      '**Erro-padrão (EP):** a incerteza do coeficiente. De b − 2·EP a b + 2·EP fica a faixa plausível (cerca de 95%).',
      '**t = b ÷ EP:** se |t| passa de 2, os dados mostram um efeito claro; abaixo disso, não dá para distinguir o efeito de zero com 50 cidades.',
      '**R²:** a parte da variação do log do gasto entre as cidades que o perfil explica. O R² ajustado desconta o número de variáveis.',
      '**s (desvio-padrão dos resíduos, em log):** quanto uma cidade típica se afasta da reta. Como está em log, e^s − 1 dá o afastamento típico em %.',
      '**Esperado de uma cidade:** e^(b0 + b1·log pop + b2·log PIB + b3·log dens), com o modelo ajustado **sem** ela. A faixa de 90% soma a incerteza dos b e o s.'],
  ex: (mods, cids) => {
    const m = mods.find((d) => d.codigo === geEst.area); if (!m) return null;
    const el = (b) => lpVar(Math.pow(1.1, b)), dobro = (b) => lpVar(Math.pow(2, b));
    const claro = (t) => Math.abs(t) >= 2 ? 'efeito claro' : 'não dá para distinguir de zero';
    const lst = [
      `**${m.area}, ${m.ano}, ${m.n} cidades.** R² = ${rv.num(m.r2, 2)}: o perfil explica ${rv.num(100 * m.r2, 0)}% da variação do log do gasto por morador; ${rv.num(100 * (1 - m.r2), 0)}% fica por conta de outras coisas.`,
      `**População:** b = ${rv.num(m.b_pop, 3)}, EP = ${rv.num(m.ep_pop, 3)}, t = ${rv.num(m.t_pop, 2)} (${claro(m.t_pop)}). Com 10% mais moradores, 1,10^(${rv.num(m.b_pop, 3)}) − 1 = ${el(m.b_pop)} no gasto por morador; com o dobro, 2^(${rv.num(m.b_pop, 3)}) − 1 = ${dobro(m.b_pop)}.`,
      `**PIB por morador:** b = ${rv.num(m.b_pib, 3)}, t = ${rv.num(m.t_pib, 2)} (${claro(m.t_pib)}). Com 10% mais PIB por morador, ${el(m.b_pib)}.`,
      `**Densidade:** b = ${rv.num(m.b_dens, 3)}, t = ${rv.num(m.t_dens, 2)} (${claro(m.t_dens)}). Com 10% mais moradores por km², ${el(m.b_dens)}.`,
      `**s = ${rv.num(m.s, 3)}:** e^${rv.num(m.s, 3)} = ${rv.num(Math.exp(m.s), 2)}, ou seja, uma cidade típica fica cerca de ${rv.num(100 * (Math.exp(m.s) - 1), 0)}% acima ou abaixo do que o perfil prevê.`,
    ];
    const c = cids.find((d) => d.ibge === geEst.cid && d.codigo === geEst.area);
    if (c) {
      const r = Math.log(c.razao), h = Math.log(c.maximo / c.esperado);
      lst.push(`**${c.municipio}:** gastou ${rv.brl(c.observado, 0)} e o modelo esperava ${rv.brl(c.esperado, 0)}. Na escala do modelo, o resíduo é log(${rv.num(c.observado, 0)} ÷ ${rv.num(c.esperado, 0)}) = log(${rv.num(c.razao, 3)}) = ${rv.num(r, 3)}, ou ${rv.num(r / m.s, 1)} vezes o s. ` +
        `A faixa de 90% vai de −${rv.num(h, 3)} a +${rv.num(h, 3)} nessa escala (de ${rv.brl(c.minimo, 0)} a ${rv.brl(c.maximo, 0)} em reais), por isso a cidade está ${c.situacao}.`);
    }
    return lst;
  },
  k: 'A regressão mede associação, não causa: dizer que cidades maiores gastam menos por morador não prova que crescer faz gastar menos. Com só três variáveis e 50 cidades, o "esperado" é uma régua grosseira. Um t baixo não prova que a variável não importa: pode faltar cidade para mostrar.',
});
lpDraw('ge-disp', ['ge_cidades'], {
  o: 'Todas as cidades da amostra na área escolhida: quanto o modelo esperava que cada uma gastasse por morador (eixo horizontal) e quanto ela gastou (eixo vertical).',
  c: ['**Os dois eixos estão em escala logarítmica:** cada marca do eixo é uma multiplicação, não uma soma. A distância de R$ 1.000 a R$ 2.000 é a mesma de R$ 2.000 a R$ 4.000. Assim, o mesmo afastamento em % ocupa o mesmo espaço numa cidade pequena e numa grande.',
      'A **linha diagonal** é onde o gasto é igual ao esperado. Um ponto **acima** dela gastou mais do que o perfil indica; **abaixo**, menos.',
      'Por causa do log, a distância vertical até a diagonal é a razão gastou ÷ esperado: um ponto 1 "degrau" acima de outro gastou a mesma proporção a mais, qualquer que seja o tamanho da cidade.',
      'Se o modelo acertasse tudo, os pontos estariam sobre a linha. O quanto se espalham em volta dela é o erro de previsão.',
      'O ponto maior, em laranja, é a cidade escolhida. Clique num ponto para escolher outra.'],
  ex: (rows) => {
    const g = rows.filter((d) => d.codigo === geEst.area && d.razao != null); if (!g.length) return null;
    const ac = g.filter((d) => d.razao > 1).length, s = [...g].sort((a, b) => b.razao - a.razao), c = g.find((d) => d.ibge === geEst.cid);
    return [`Das ${g.length} cidades, ${ac} ficaram acima da diagonal e ${g.length - ac} abaixo.`,
      `A mais acima é ${s[0].municipio}: gastou ${rv.brl(s[0].observado, 0)} quando o esperado era ${rv.brl(s[0].esperado, 0)}, ${rv.num(s[0].razao, 2)} vezes. A mais abaixo é ${s[s.length - 1].municipio}: ${rv.brl(s[s.length - 1].observado, 0)} contra ${rv.brl(s[s.length - 1].esperado, 0)} (${rv.num(s[s.length - 1].razao, 2)} vezes).`,
      ...(c ? [`${c.municipio} fica ${c.razao >= 1 ? 'acima' : 'abaixo'} da linha: ${rv.brl(c.observado, 0)} contra ${rv.brl(c.esperado, 0)} esperados (${lpVar(c.razao)}).`] : [])];
  },
  k: 'O esperado de cada ponto vem do modelo ajustado sem aquela cidade, para ela não puxar a régua a seu favor. Por isso a nuvem mostra o erro real de previsão, maior do que o de um ajuste com todas as cidades.',
});

// ===== Aba A lei está sendo cumprida? =====
lpDraw('lei-pes-chart', ['lei_pessoal'], {
  o: 'Quanto cada cidade gastou com pessoal (salários, encargos, aposentados pagos pelo município e terceirizados que substituem servidores), em % da receita corrente líquida dos últimos 12 meses. É a regra da Lei de Responsabilidade Fiscal.',
  c: ['Cada barra é uma cidade, da que mais gasta com pessoal para a que menos gasta.',
      'As **linhas verticais tracejadas** são o **alerta** (90% do limite) e o **prudencial** (95%); a **linha cheia** é o **limite** (54% da receita na Prefeitura, 6% na Câmara).',
      'Passar do prudencial já proíbe dar aumento, criar cargo e contratar. Passar do limite obriga a cortar o excesso em oito meses.',
      'O valor é o do último relatório de 12 meses entregue no ano escolhido.'],
  ex: (rows) => {
    const g = leiPesRows(rows).filter((d) => d.pct != null); if (!g.length) return null;
    const v = lpVic(g), ref = g[0], acima = g.filter((d) => d.pct >= d.alerta);
    return `${leiQuem()}, ${leiAno()}: alerta em ${lpPct(ref.alerta)}, prudencial em ${lpPct(ref.prudencial)}, limite em ${lpPct(ref.limite, 0)}. ${acima.length ? `${acima.length} de ${g.length} cidades passaram do alerta.` : `Nenhuma das ${g.length} cidades passou do alerta.`} ` +
      (v ? `Viçosa gastou ${rv.curto(v.despesa_pessoal)} com pessoal, contra uma receita corrente líquida de ${rv.curto(v.rcl)}: ${rv.curto(v.despesa_pessoal)} ÷ ${rv.curto(v.rcl)} = ${lpPct(v.pct, 2)}, ${v.situacao}. Faltam ${rv.num(v.limite - v.pct, 1)} pontos para o limite.` : '');
  },
  k: 'É o número que a própria Prefeitura declarou no Relatório de Gestão Fiscal. O Tribunal de Contas pode recalcular, por exemplo incluindo terceirizados que a cidade deixou de fora.',
});
lpDraw('lei-serie', ['lei_pessoal'], {
  o: 'A mesma conta do gráfico anterior (gasto com pessoal ÷ receita corrente líquida), agora para uma cidade só, ano a ano.',
  c: ['Cada ponto é o último relatório de 12 meses do ano. As linhas horizontais tracejadas são o alerta e o prudencial; a cheia, o limite.',
      'Um asterisco no ano (2026*) quer dizer que o ano ainda não fechou: o ponto é do último relatório já entregue.',
      'Um ponto vazado com "?" é um relatório cuja receita não bate com o balanço do mesmo ano; ele fica fora da linha.'],
  ex: (rows) => {
    const s = rows.filter((d) => d.ibge === leiCid() && d.quem === leiQuem() && d.pct != null && d.situacao !== 'receita incoerente').sort((a, b) => a.ano - b.ano); if (s.length < 2) return null;
    const a = s[0], b = s[s.length - 1], mx = [...s].sort((x, y) => y.pct - x.pct)[0];
    return `${a.municipio}, ${leiQuem()}: ${lpPct(a.pct)} em ${a.ano} e ${lpPct(b.pct)} em ${b.ano}${b.final ? '' : ' (ano ainda aberto)'} (${b.pct >= a.pct ? '+' : '−'}${rv.num(Math.abs(b.pct - a.pct), 1)} pontos). O ano mais alto foi ${mx.ano}, com ${lpPct(mx.pct)}. Os pontos com "?" ficam fora desta conta. ` +
      'Uma subida perto do alerta é o sinal para olhar com antecedência, antes que a lei passe a proibir contratações.';
  },
  k: 'A porcentagem pode subir porque o gasto com pessoal subiu ou porque a receita caiu. Veja os dois valores na tabela antes de concluir.',
});
lpDraw('lei-cam-chart', ['lei_camara'], {
  o: 'Quanto da sua cota constitucional cada Câmara Municipal gastou no ano. A Constituição limita o gasto total da Câmara a uma fatia das receitas de impostos do ano anterior: 7% em cidades de até 100 mil moradores.',
  c: ['Cada barra é uma Câmara. **100%** é o teto: uma barra que passa dessa linha gastou mais do que a Constituição permite.',
      'A linha de **90%** é uma referência de proximidade do teto, não uma regra da lei.',
      'Passe o mouse para ver o gasto, o teto em reais e o gasto por morador.'],
  ex: (rows) => {
    const g = rows.filter((d) => +d.ano === leiAnoCam() && d.uso_teto != null); if (!g.length) return null;
    const v = lpVic(g), top = [...g].sort((a, b) => b.uso_teto - a.uso_teto)[0];
    return (v ? `Câmara de Viçosa, ${v.ano}: o teto foi ${lpPct(v.teto_pct, 0)} de ${rv.curto(v.base)} de receitas de impostos do ano anterior = ${rv.curto(v.teto)}. Ela gastou ${rv.curto(v.gasto)}, ou ${rv.curto(v.gasto)} ÷ ${rv.curto(v.teto)} = ${lpPct(v.uso_teto)} do teto (${rv.brl(v.por_morador, 0)} por morador). ` : '') +
      `A Câmara que mais usou o teto foi a de ${top.municipio}, com ${lpPct(top.uso_teto)}.`;
  },
  k: 'A base é calculada por nós com as receitas que o Tesouro publica; o Tribunal de Contas usa a mesma regra, mas pode incluir ou excluir alguma receita.',
});
lpDraw('lei-min-chart', ['lei_minimos'], {
  o: 'Quanto cada cidade aplicou, no ano escolhido, na regra escolhida: saúde (mínimo de 15% dos impostos), educação (mínimo de 25%) ou Fundeb nos salários dos profissionais da educação (mínimo de 70%).',
  c: ['Cada barra é uma cidade. A **linha vertical** marca o mínimo da regra.',
      'Uma barra **vermelha** ficou abaixo do mínimo; as outras cumpriram.',
      'Em educação, 2021 tem uma exceção: a Emenda Constitucional 119 suspendeu a punição de quem ficou abaixo de 25% por causa da pandemia.'],
  ex: (rows) => {
    const k = lmInd(), ano = lmAno(), g = rows.filter((d) => +d.ano === ano && d[k] != null); if (!g.length) return null;
    const v = lpVic(g), ab = g.filter((d) => d[k] < LM_MIN[k]), min = [...g].sort((a, b) => a[k] - b[k])[0];
    return (v ? `Viçosa aplicou ${lpPct(v[k], 2)} em ${ano}: ${rv.num(Math.abs(v[k] - LM_MIN[k]), 2)} pontos ${v[k] >= LM_MIN[k] ? 'acima' : 'abaixo'} do mínimo de ${LM_MIN[k]}%. ` : '') +
      `${ab.length ? `${ab.length} de ${g.length} cidades ficaram abaixo do mínimo.` : `Todas as ${g.length} cidades com dado cumpriram o mínimo.`} A menor aplicação foi a de ${min.municipio}, ${lpPct(min[k], 2)}.`;
  },
  k: 'São os percentuais que a própria Prefeitura declarou ao SIOPS e ao SIOPE. Quem apura oficialmente é o Tribunal de Contas, que pode aceitar ou recusar despesas.',
});

// ===== Aba Compras =====
lpDraw('cc-sem-chart', ['cc_modalidade'], {
  o: 'Como cada cidade contratou no ano escolhido, pelo valor: quanto foi sem licitação (dispensa e inexigibilidade), por credenciamento e com disputa de preço (pregão, concorrência e outras).',
  c: ['Cada barra é uma cidade e soma 100% do valor que ela contratou no ano.',
      'A primeira parte é o **sem licitação**; a do meio, o **credenciamento**; a última, o que teve **disputa**.',
      'O texto ao lado diz a parte sem licitação e o valor total. "Publica pouco" avisa que a cidade publicou menos de 20 contratações no PNCP, e aí a porcentagem é pouco confiável.'],
  ex: (rows) => {
    const ano = ccAno(), g = rows.filter((d) => +d.ano === ano); if (!g.length) return null;
    const por = d3.rollups(g, (v) => ({tot: d3.sum(v, (d) => d.valor), sem: d3.sum(v.filter((d) => d.grupo === 'sem licitação'), (d) => d.valor), n: d3.sum(v, (d) => d.contratacoes), nome: v[0].municipio}), (d) => d.ibge);
    const v = por.find(([ib]) => ib === '3171303'), top = por.filter(([, x]) => x.tot > 0).sort((a, b) => b[1].sem / b[1].tot - a[1].sem / a[1].tot)[0];
    return (v ? `Viçosa, ${ano}: ${rv.curto(v[1].sem)} sem licitação de ${rv.curto(v[1].tot)} contratados, ou ${lpPct(100 * v[1].sem / v[1].tot)} do valor, em ${rv.num(v[1].n)} contratações publicadas. ` : '') +
      (top ? `A maior parte sem licitação foi a de ${top[1].nome}, ${lpPct(100 * top[1].sem / top[1].tot)}.` : '');
  },
  k: 'Contratar sem licitação é legal nos casos que a lei lista. Uma parte alta pede ver quais foram os casos e se se repetem. O gráfico só vê o que a Prefeitura publicou no PNCP.',
});
lpDraw('cc-disp-chart', ['cc_dispensas'], {
  o: 'As dispensas por valor (compras pequenas sem licitação) agrupadas por quanto do limite do ano cada uma usou: de 0 a 10% do limite, de 10% a 20%, e assim por diante.',
  c: ['Cada barra é uma faixa de 10% do limite; a altura é quantas dispensas caíram nela.',
      'A **linha do limite** fica no fim, em 100%. A barra depois dela junta as dispensas registradas acima do limite.',
      'Se as compras fossem do tamanho que a necessidade pede, as barras cairiam devagar da esquerda para a direita. Um **pico logo antes do limite** (90% a 100%) é o sinal clássico de compra dividida para caber na dispensa.'],
  ex: (rows) => {
    const cid = ccCid(), g = rows.filter((d) => !cid || d.ibge === cid); if (!g.length) return null;
    const perto = g.filter((d) => d.pct_limite >= 90 && d.pct_limite <= 100).length, acima = g.filter((d) => d.pct_limite > 100).length;
    return `${cid ? g[0].municipio : 'Todas as cidades'}, 2024 a 2026: ${rv.num(g.length)} dispensas por valor. ${rv.num(perto)} (${lpPct(100 * perto / g.length, 0)}) usaram entre 90% e 100% do limite; se os valores se espalhassem por igual, seriam cerca de 10%. ` +
      (acima ? `${rv.num(acima)} aparece${acima > 1 ? 'm' : ''} acima do limite, o que pede abrir o documento: pode ser outro inciso da lei ou erro de cadastro.` : 'Nenhuma aparece acima do limite.');
  },
  k: 'Uma dispensa perto do limite, sozinha, não é irregular. O sinal está no acúmulo, e no mesmo fornecedor recebendo várias dispensas que, somadas no ano, passam do limite (veja a tabela de fornecedores).',
});
lpDraw('cc-adt-chart', ['cc_aditivos'], {
  o: 'Os 15 contratos que mais cresceram depois de assinados, por termo aditivo, em % do valor inicial.',
  c: ['Cada barra é um contrato; o comprimento é o acréscimo ÷ valor inicial.',
      'As linhas marcam os limites da lei: **25%** para compras, serviços e obras, e **50%** só para reforma de edifício ou equipamento.',
      'Uma barra que passa de 25% e não é reforma pede explicação.'],
  ex: (rows) => {
    if (!rows.length) return null;
    const s = [...rows].sort((a, b) => b.pct_acrescido - a.pct_acrescido), t = s[0], ac = rows.filter((d) => d.pct_acrescido > 25).length;
    return `O que mais cresceu foi um contrato de ${t.municipio} com ${t.fornecedor}: começou em ${rv.curto(t.valor_inicial)} e recebeu ${rv.curto(t.acrescido)} em ${ccPl(t.termos, 'termo aditivo', 'termos aditivos')}. ${rv.curto(t.acrescido)} ÷ ${rv.curto(t.valor_inicial)} = ${lpPct(t.pct_acrescido)} a mais. ` +
      `Ao todo, ${ccPl(ac, 'contrato passou', 'contratos passaram')} de 25%.`;
  },
  k: 'Reajuste pela inflação não entra nessa conta (é feito por apostilamento). Um aditivo pode também incluir supressões. Confira o termo no PNCP antes de concluir.',
});
lpDraw('cc-cal-chart', ['cc_calendario'], {
  o: 'Quantos contratos a Prefeitura escolhida assinou em cada mês de 2024 a 2026, com o período eleitoral de 2024 e o fim do mandato marcados.',
  c: ['Cada linha é um ano e cada quadrado é um mês. **Quanto mais escuro, mais contratos** foram assinados no mês.',
      'Os meses marcados são os três antes da eleição de 2024 (julho a outubro) e o último ano do mandato anterior.',
      'Passe o mouse num quadrado para ver o número de contratos e o valor.'],
  ex: (rows) => {
    const g = rows.filter((d) => d.ibge === ccCal()); if (!g.length) return null;
    const top = [...g].sort((a, b) => b.contratos - a.contratos)[0], el = g.filter((d) => d.periodo === 'período eleitoral');
    const media = d3.sum(g, (d) => d.contratos) / g.length, mel = el.length ? d3.sum(el, (d) => d.contratos) / el.length : null;
    return `${g[0].municipio}: o mês com mais contratos foi ${top.mes.split('-').reverse().join('/')}, com ${top.contratos}. Nos meses com algum contrato, a média é ${rv.num(media, 1)} por mês` +
      (mel != null ? `; no período eleitoral de 2024, ${rv.num(mel, 1)} por mês.` : '.');
  },
  k: 'Contratar mais perto da eleição não é ilegal em si: o calendário de compras também segue o orçamento e a estação (obras na seca, por exemplo). Só entram os contratos publicados no PNCP.',
});

// ===== Aba Emendas e obras =====
lpDraw('ec-voto-chart', ['ec_deputados'], {
  o: 'Para a cidade escolhida, cada deputado federal que teve voto nela em 2022: a parte dos votos da cidade que ele recebeu e quanto mandou em emendas individuais pagas a quem tem sede na cidade (orçamentos de 2024 a 2026).',
  c: ['Cada ponto é um deputado. Mais à **direita**, mais votos na cidade; mais **acima**, mais dinheiro mandado.',
      'Cor: eleito ou não eleito em 2022 (veja a legenda).',
      'Se o voto puxasse emenda, os pontos subiriam da esquerda para a direita. Um ponto alto e à esquerda é um deputado que mandou muito dinheiro tendo poucos votos ali; um ponto à direita e no chão teve muitos votos e não mandou nada.'],
  ex: (rows) => {
    const g = ecDeps(rows).filter((d) => d.pct_votos != null); if (!g.length) return null;
    const mv = [...g].sort((a, b) => b.votos - a.votos)[0], me = [...g].sort((a, b) => b.emendas - a.emendas)[0], tot = d3.sum(g, (d) => d.emendas);
    return `${g[0].municipio}: o mais votado foi ${mv.deputado} (${lpPct(mv.pct_votos)} dos votos), que mandou ${mv.emendas ? rv.curto(mv.emendas) : 'nada'}. ` +
      (me && me.emendas ? `Quem mais mandou foi ${me.deputado}, ${rv.curto(me.emendas)} (${lpPct(100 * me.emendas / tot)} do total), com ${lpPct(me.pct_votos)} dos votos da cidade: ${rv.brl(me.por_voto, 0)} por voto recebido.` : '');
  },
  k: 'Emenda não é favor pessoal: o dinheiro é público e o deputado escolhe o destino. A comparação mostra a quem cada parlamentar destina recursos, não se a destinação foi boa.',
});
lpDraw('ec-obras-chart', ['ec_obras'], {
  o: 'Quantas obras com dinheiro federal cada cidade tem no cadastro nacional (Obrasgov.br), separadas pela situação.',
  c: ['Cada barra é uma cidade; o comprimento é o número de obras.',
      'As partes da barra são: obras **paralisadas ou inacabadas**, obras **em execução com prazo vencido** e obras **sem sinal de problema**.',
      'As cidades com mais obras com sinal aparecem primeiro.'],
  ex: (rows) => {
    if (!rows.length) return null;
    const v = rows.filter((d) => d.ibge === '3171303'), par = (d) => d.sinal === 'paralisada' || d.sinal === 'inacabada';
    const venc = v.filter((d) => d.sinal && !par(d)), maior = [...venc].sort((a, b) => (b.dias_apos_prazo || 0) - (a.dias_apos_prazo || 0))[0];
    return `Viçosa tem ${ccPl(v.length, 'obra', 'obras')} no cadastro: ${v.filter(par).length} paralisada${v.filter(par).length === 1 ? '' : 's'} ou inacabada${v.filter(par).length === 1 ? '' : 's'} e ${venc.length} em execução com prazo vencido. ` +
      (maior ? `A mais atrasada é "${maior.nome}", com ${rv.num(maior.pct_fisico, 0)}% de execução física registrada e ${rv.num(maior.dias_apos_prazo)} dias além do prazo do cadastro.` : '');
  },
  k: 'O prazo do cadastro nem sempre é atualizado quando a obra ganha aditivo de prazo. "Prazo vencido" pede conferir o andamento, não quer dizer abandono.',
});

// ===== Aba O gasto virou resultado? =====
const lpQuad = {
  o: (area) => `Cada ponto é uma das 20 cidades: no eixo horizontal, quanto ela gasta em ${area}; no vertical, o resultado.`,
  c: (dir) => ['As **linhas tracejadas** marcam a cidade do meio em gasto (a vertical) e em resultado (a horizontal). Elas dividem o gráfico em quatro quadros.',
    `Neste gráfico, resultado melhor fica **${dir}**.`,
    `À direita e ${dir}: gasta mais que a cidade do meio e tem resultado melhor. À esquerda e ${dir}: gasta menos e tem resultado melhor, o quadro mais eficiente.`,
    'Do outro lado da linha horizontal estão os resultados piores. O quadro que mais pede perguntas é o de quem gasta mais (à direita) e tem resultado pior.',
    'Viçosa é o ponto maior, em laranja.'],
  k: 'Mostra associação, não causa. O resultado depende de muita coisa além do gasto do ano (renda das famílias, estrutura herdada, rede estadual e federal), e uma cidade pequena tem números instáveis.',
};
const lpPos = (v) => v && v.posicao ? `fica no quadro "${v.posicao}"` : 'fica fora da comparação';
lpDraw('rs-saude-chart', ['rs_saude'], {
  o: lpQuad.o('saúde por morador (2024)') + ' O resultado é a mortalidade infantil (óbitos de menores de 1 ano por mil nascidos vivos, somando 2022 a 2024).',
  c: [...lpQuad.c('embaixo (menos óbitos)'), 'Círculos vazados são cidades com menos de 500 nascimentos em três anos: um óbito a mais muda muito a taxa, e elas ficam fora da linha do meio.'],
  ex: (rows) => {
    const v = lpVic(rows); if (!v) return null;
    return `Viçosa: ${rv.brl(v.gasto_por_morador, 0)} por morador em saúde; ${rv.num(v.obitos_infantis)} óbitos de bebês em ${rv.num(v.nascidos)} nascimentos, ou ${rv.num(v.obitos_infantis)} ÷ ${rv.num(v.nascidos)} × 1.000 = ${rv.num(v.taxa, 1)} por mil. Ela ${lpPos(v)}.`;
  },
  k: lpQuad.k,
});
lpDraw('rs-educ-chart', ['rs_educacao'], {
  o: lpQuad.o('educação por aluno da rede municipal (2024)') + ' O resultado é o IDEB de 2025 dos anos iniciais (1º ao 5º ano) da rede municipal.',
  c: lpQuad.c('em cima (IDEB maior)'),
  ex: (rows) => {
    const v = lpVic(rows); if (!v) return null;
    return `Viçosa: ${rv.curto(v.gasto)} em educação para ${rv.num(v.matriculas)} alunos = ${rv.brl(v.gasto_por_aluno, 0)} por aluno; IDEB ${rv.num(v.ideb_ai_2025, 1)} em 2025 (era ${rv.num(v.ideb_ai_2023, 1)} em 2023). Ela ${lpPos(v)}.`;
  },
  k: lpQuad.k + ' O gasto por aluno inclui creche e transporte, e o IDEB mede só os anos iniciais.',
});
lpDraw('rs-assist-chart', ['rs_assistencia'], {
  o: lpQuad.o('assistência social por família pobre cadastrada (2024)') + ' O resultado é a parte das famílias em situação de pobreza no Cadastro Único que recebe o Bolsa Família.',
  c: lpQuad.c('em cima (mais cobertura)'),
  ex: (rows) => {
    const v = lpVic(rows); if (!v) return null;
    return `Viçosa: ${rv.num(v.pbf_pobreza)} das ${rv.num(v.familias_pobreza)} famílias pobres cadastradas recebem o Bolsa Família: ${rv.num(v.pbf_pobreza)} ÷ ${rv.num(v.familias_pobreza)} = ${lpPct(v.cobertura)}; ${rv.num(v.familias_pobreza - v.pbf_pobreza)} ficam de fora. A Prefeitura gastou ${rv.brl(v.gasto_por_familia_pobre, 0)} com assistência por família pobre. Ela ${lpPos(v)}.`;
  },
  k: lpQuad.k + ' Quem decide a entrada no Bolsa Família é o governo federal; a Prefeitura influi pelo cadastro e pela busca ativa das famílias.',
});
