// ---------- Lâmpadas: como ler cada gráfico, com um exemplo tirado dos dados da cidade e do ano escolhidos ----------
// O texto fixo (o que mostra, como ler, cuidado) fica aqui; o exemplo é calculado na hora com as mesmas linhas do gráfico.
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
// o: o que mostra · c: como ler (lista) · ex(): exemplo com os dados (texto, lista ou null) · k: cuidado
const lpDraw = (nome, o) => rvC.draw('lp-' + nome, (el) => {
  let ex = null;
  try { ex = o.ex(); } catch (e) { ex = null; }
  el.classList.remove('dash-skeleton');
  el.replaceChildren(lpBloco('O que mostra', o.o), lpBloco('Como ler', o.c),
    ...(ex ? [lpBloco('Exemplo com os dados', ex)] : [lpBloco('Exemplo com os dados', rvC.st.cidade ? 'Os dados da cidade ainda estão carregando ou não há dado para este ano.' : 'Escolha uma cidade para ver o exemplo com os números dela.')]),
    ...(o.k ? [lpBloco('Cuidado ao interpretar', o.k)] : []));
});
const lpCid = () => rvC.nomeCidade();
const lpAno = () => rvC.st.ano;
const lpP = (v, d = 1) => rvP.pct(v, d);

lpDraw('ci-es', {
  o: 'Para cada ano, três barras: a **receita** (o que entrou), a **despesa empenhada** (o que a Prefeitura se comprometeu a pagar) e a **despesa paga**. Fonte: Tesouro Nacional (Siconfi).',
  c: ['Barra laranja mais alta que a azul = **déficit**: a cidade empenhou mais do que arrecadou.', 'Barra **cinza** = ano em que o SICOM (TCE-MG) e o Tesouro não fecham entre si (diferença acima de 3%): o número é referência, mas fica fora das comparações.', 'Clique num ano para mudar o ano de todo o painel.'],
  ex: () => { const d = rvC.q('resumo').rows.find((x) => x.ano === lpAno()); if (!d) return null;
    return [`Em ${d.ano}, ${lpCid()}: receita **${rv.curto(d.receita)}**, empenhado **${rv.curto(d.empenhado)}**, pago **${rv.curto(d.pago)}**.`,
      `Resultado = receita − empenhado = ${rv.curto(d.receita)} − ${rv.curto(d.empenhado)} = **${rv.curto(d.resultado)}**.`,
      `Conferência: pago no SICOM ÷ pago no Tesouro = **${rv.num(d.razao_pago, 3)}** (${d.sit_pago || 'sem dado'}; fecha entre 0,97 e 1,03).`]; },
  k: 'Empréstimo recebido entra na receita: um ano sem déficit pode ter sido coberto por empréstimo. Valores nominais: entre anos distantes, compare proporções.',
});
lpDraw('ci-mes', {
  o: 'A parte do ano que a Prefeitura pagou em cada mês, em %. A linha laranja é o ano escolhido; a faixa cinza vai do menor ao maior valor dos outros anos.',
  c: ['Um mês "normal" tem 1/12 do ano, cerca de **8,3%**.', 'Dezembro bem acima da faixa = **corrida para gastar no fim do ano**, que vale conferir.', 'Usar % do ano tira o efeito da inflação e do tamanho da cidade.'],
  ex: () => { const s = rvC.q('mensal', (d) => d.ano === lpAno()).rows; const dz = s.find((d) => d.mes === 12); if (!dz) return null;
    return `Em dezembro de ${lpAno()}, ${lpCid()} pagou ${rv.brl(dz.pago, 0)}. Dividido pelo pago no ano (${rv.brl(d3.sum(s, (d) => d.pago), 0)}) × 100 = **${lpP(dz.pct_ano)}**.`; },
  k: 'Restos a pagar do ano anterior entram nos primeiros meses; 13º salário pesa em dezembro em toda cidade. O ano de 2026 ainda está aberto (vai até outubro).',
});
lpDraw('ci-area', {
  o: 'O pago no ano por **área de governo** (função): cada retângulo tem área proporcional ao valor. Clicando numa área, ela se abre nas **subfunções**.',
  c: ['Retângulo maior = mais dinheiro.', 'Use o botão "voltar" para ver todas as áreas de novo.'],
  ex: () => { const s = rvC.q('area', (d) => d.ano === lpAno()).rows; if (!s.length) return null;
    const por = d3.rollups(s, (v) => d3.sum(v, (d) => d.pago), (d) => d.funcao).sort((a, b) => b[1] - a[1]); const tot = d3.sum(por, (d) => d[1]);
    return `${por[0][0]}: ${rv.brl(por[0][1], 0)} ÷ ${rv.brl(tot, 0)} pagos no ano × 100 = **${lpP(100 * por[0][1] / tot)}**.`; },
  k: 'Pagamentos entre órgãos da própria cidade (intra) ficam fora, para não contar duas vezes.',
});
lpDraw('ci-fluxo', {
  o: 'O caminho do dinheiro: da **fonte de recurso** (impostos, SUS, Fundeb…) para a **área de governo** e daí para os **10 maiores credores**. A largura de cada faixa é o valor pago.',
  c: ['Passe o mouse numa faixa para ver de onde para onde e quanto.', '"Outras fontes" junta as fontes menores; "demais credores" junta folha, outros órgãos e os credores menores.'],
  ex: () => { const s = rvC.q('fluxo', (d) => d.ano === lpAno() && d.nivel === 2 && d.para !== 'demais credores').rows.sort((a, b) => b.pago - a.pago); if (!s.length) return null;
    return `Maior faixa até um credor em ${lpAno()}: **${s[0].de} → ${s[0].para}**, ${rv.brl(s[0].pago, 0)}.`; },
  k: 'A folha de pagamento vai para "demais credores", porque cada servidor é um credor pequeno.',
});
lpDraw('ci-conc', {
  o: 'A **curva de Pareto**: ordenando as empresas da que mais recebeu para a que menos recebeu, quanto do total as primeiras somam. Abaixo, a lista com busca.',
  c: ['Curva que sobe rápido = poucas empresas ficam com quase tudo.', '**HHI** = soma dos quadrados da parte (%) de cada empresa: vai de 0 a 10.000; acima de 2.500 é muito concentrado.', 'Órgãos públicos (natureza jurídica começando por 1, como o INSS) ficam fora da conta.'],
  ex: () => { const d = rvC.q('concentracao', (x) => x.ano === lpAno()).rows[0]; if (!d) return null;
    return `Em ${lpAno()}, ${rv.num(d.empresas)} empresas; as 5 maiores somam **${lpP(d.top5_pct)}** de ${rv.curto(d.total_empresas)}; HHI = **${rv.num(d.hhi, 0)}**.`; },
  k: 'Cidade pequena tem menos fornecedores e tende a ter HHI maior. Concentração não é irregularidade: pode ser um fornecedor único de energia ou de combustível.',
});
lpDraw('pa-regua', {
  o: 'Cada ponto é uma cidade de Minas: no eixo horizontal, o **valor esperado** para o tamanho e a riqueza dela; no vertical, o **observado**. A linha tracejada é "observado = esperado".',
  c: ['Ponto acima da linha = acima do esperado para o perfil.', 'A barra laranja da cidade escolhida é a **faixa normal** (5% a 95% das cidades com o mesmo perfil): fora dela, vale conferir.', 'Clique num ponto para escolher a cidade.'],
  ex: () => { const r = rvC.ind(); if (r.status !== 'ok') return null; const k = paInd(); const c = r.data.find((d) => d.ibge === rvC.st.cidade); if (!c || c[k + '_esperado'] == null) return null;
    return `${c.municipio}, ${lpAno()}: esperado **${paFmt(k, c[k + '_esperado'])}**, faixa de ${paFmt(k, c[k + '_p05'])} a ${paFmt(k, c[k + '_p95'])}, observado **${paFmt(k, c[k])}**.`; },
  k: 'Esperado vem de regressão quantílica (log da população + receita por morador + ano). Só entram as cidades-ano que fecham entre SICOM e Tesouro.',
});
lpDraw('pa-mapa', {
  o: 'O indicador escolhido em todas as cidades de Minas, no ano escolhido. Um tom só: claro = menor, escuro = maior.',
  c: ['A cidade escolhida tem borda laranja.', 'Cinza = cidade-ano que não fecha ou sem o dado.', 'Clique numa cidade para escolhê-la.'],
  ex: () => { const r = rvC.ind(); if (r.status !== 'ok') return null; const k = paInd(); const c = r.data.find((d) => d.ibge === rvC.st.cidade); if (!c || c[k] == null) return null;
    return `${c.municipio}: ${paFmt(k, c[k])}; mediana de Minas: ${paFmt(k, d3.median(r.data.filter((d) => d.fecha), (d) => d[k]))}.`; },
  k: 'As cores vão do 2º ao 98º percentil; valores além disso ficam na cor da ponta.',
});
lpDraw('pa-funil', {
  o: 'Cada ponto é uma cidade: no eixo horizontal, quantas licitações ela fez no ano; no vertical, a parte delas com **um participante só**. As linhas formam um funil.',
  c: ['Dentro das linhas azuis (95%) ou laranja (99,8%), o valor pode ser só acaso.', 'Com poucas licitações o funil é largo: 1 de 1 dá 100% sem dizer nada.', 'A **taxa ajustada** (Bayes empírico) puxa quem tem poucos casos para perto da média de Minas.'],
  ex: () => { const r = rvC.ind(); if (r.status !== 'ok') return null; const c = r.data.find((d) => d.ibge === rvC.st.cidade); if (!c || !c.lic_n) return null;
    return `${c.municipio}: ${rv.num(c.lic_um)} de ${rv.num(c.lic_n)} = **${lpP(c.um_part_pct)}** observada; ajustada = (casos + m·k) ÷ (licitações + k) = **${lpP(c.um_part_aj)}**, com m = ${lpP(c.um_part_m)} (Minas).`; },
  k: 'Só contam as licitações com participantes registrados no SICOM.',
});
lpDraw('cc-mod', {
  o: 'Para cada ano, a parte dos processos de compra em cada **modalidade** (pregão, dispensa, inexigibilidade…), somando 100%.',
  c: ['Tons de laranja e marrom = dispensa e inexigibilidade: compras **sem licitação**.', 'Rosa = **adesão a ata**: a Prefeitura compra pela ata de uma licitação de outro órgão.', 'Hachurado = **o cadastro da licitação não veio do TCE-MG**, e a modalidade é estimada pelo pregoeiro registrado na comissão: azul hachurado, provável pregão; roxo hachurado, outra modalidade; cinza hachurado, sem como saber. O acerto da estimativa está na conta de cada linha. Na frase acima, essas licitações contam como licitação, mas ficam fora da modalidade mais usada.', 'Clique numa barra para mudar o ano.'],
  ex: () => { const s = rvC.q('modalidade', (d) => d.ano === lpAno()).rows; if (!s.length) return null; const d = s.sort((a, b) => b.n - a.n)[0];
    return `${lpAno()}: ${rv.num(d.n)} processos de ${d.tipo.toLowerCase()} ÷ ${rv.num(d.total)} processos × 100 = **${lpP(d.pct)}**.`; },
  k: 'Conta processos, não valores: o valor das compras está quase vazio no SICOM em 2025 e 2026.',
});
lpDraw('cc-part', {
  o: 'Quantas licitações tiveram 1, 2, 3… participantes no ano escolhido.',
  c: ['A barra laranja (1 participante) é a licitação **sem concorrência**.', 'A comparação com Minas está no funil, na aba "Comparada às parecidas".'],
  ex: () => { const d = rvC.q('participantes', (x) => x.ano === lpAno() && x.participantes === 1).rows[0]; return d ? d.como_calculamos : null; },
  k: 'Pregão eletrônico costuma ter mais participantes que o presencial.',
});
lpDraw('cc-ad', {
  o: 'Cada ponto é um contrato: no eixo horizontal, o **valor original**; no vertical, quanto os **aditivos** acrescentaram, em % do original.',
  c: ['Acima da linha de **25%** passa do limite usual da lei (50% em reforma de edifício ou equipamento).', 'Pontos laranja estão listados na tabela abaixo.'],
  ex: () => { const d = rvC.q('contrato', (x) => x.acima).rows.sort((a, b) => b.ad_pct - a.ad_pct)[0]; return d ? `${d.num_contrato}/${d.ano_contrato}: ${d.como_calculamos}` : null; },
  k: 'Só contam os aditivos de acréscimo de itens e de alteração de projeto (pelo campo motivo do SICOM). Prorrogação de prazo de serviço contínuo, reajuste e reequilíbrio não têm esse limite; credenciamento fica fora porque o valor original é estimativa. A lei admite exceções: confira o motivo antes de concluir.',
});
lpDraw('si-bf', {
  o: 'Os **dois primeiros dígitos** dos valores pagos em material, serviço e obra (barras) contra o que a **lei de Benford** espera (linha).',
  c: ['Em dados naturais, valores começando com 10 são bem mais comuns que com 99.', 'Barra muito acima da linha num dígito = muitos pagamentos parecidos, por exemplo logo abaixo de um limite de dispensa.', 'O desvio médio (MAD) resume: até 0,0012 conforme; até 0,0018 aceitável; até 0,0022 marginal; acima, não conforme.'],
  ex: () => { const d = rvC.q('benford', (x) => x.ano === lpAno()).rows.sort((a, b) => (b.obs_pct - b.esp_pct) - (a.obs_pct - a.esp_pct))[0]; return d ? d.como_calculamos : null; },
  k: 'Não vale para folha, tarifa e parcela, nem com menos de 1.000 pagamentos. Desvio é indício para olhar a lista de pagamentos, não prova.',
});
lpDraw('si-qb', {
  o: 'A parte da área escolhida no que a cidade pagou em cada mês (azul) e os **patamares** achados pelo modelo (degrau laranja).',
  c: ['Cada degrau é um período em que o gasto ficou num nível; a linha vertical marca a mudança.', 'Troque a área na caixa acima do gráfico.'],
  ex: () => { const s = siSerie(); const d = (s.rows || []).find((x) => x.quebra) || (s.rows || [])[0]; return d ? `${s.area}, ${d.como_calculamos}` : null; },
  k: 'Mudança de patamar pode ter motivo legítimo: obra nova, programa, convênio, troca de classificação contábil.',
});
lpDraw('si-el', {
  o: 'Para Minas inteira: quanto o indicador das cidades em que o **prefeito disputou a reeleição** fica acima ou abaixo das outras em cada ano do mandato, comparado ao 1º ano.',
  c: ['O ponto é o efeito estimado; a barra, o intervalo de 95%.', 'Barra que **não cruza o zero** = padrão estadual.'],
  ex: () => { const s = siEl(); const d = (s.rows || []).find((x) => x.rel === 0); return d ? d.como_calculamos : null; },
  k: 'É padrão de Minas, não acusação a uma cidade. O ano eleitoral é o mesmo no país inteiro; por isso a comparação é entre cidades com e sem prefeito candidato.',
});
lpDraw('si-an', {
  o: 'Quanto cada indicador da cidade se afasta da mediana das cidades do mesmo tamanho, em **desvios robustos** (z). É "o que puxou" a estranheza da cidade.',
  c: ['Barra laranja = mais de 2 desvios da mediana.', 'A estranheza vem de um modelo (Isolation Forest) que procura combinações raras de indicadores.'],
  ex: () => { const s = siCid(); const d = s.d; if (!d || d.z_dezembro_pct == null) return null;
    return `Dezembro de ${d.municipio}: z = (valor − mediana) ÷ (1,4826 × desvio absoluto mediano) = **${rv.num(d.z_dezembro_pct, 2)}**.`; },
  k: 'Raro não quer dizer errado: uma cidade turística ou com hospital regional tem combinação diferente das outras.',
});
lpDraw('em-emp', {
  o: 'O que a Prefeitura pagou à empresa escolhida em cada ano, com sanções, contratos, campanha e rede logo abaixo.',
  c: ['Barra laranja = ano com sanção da CGU que valia para a cidade.', 'Escolha outra empresa na caixa: a lista traz as 100 que mais receberam no período.'],
  ex: () => { const s = emLinhas(); const d = (s.rows || [])[(s.rows || []).length - 1]; return d ? `${d.credor}, ${d.como_calculamos}` : null; },
  k: 'Sanção e pagamento no mesmo ano não provam irregularidade: confira as datas de início e fim da sanção.',
});
lpDraw('em-rede', {
  o: 'Cada bolinha é uma empresa; a linha liga duas que participaram juntas de pelo menos 2 licitações. A cor é o **grupo** achado pelo método de Louvain; o tamanho, o que a empresa recebeu.',
  c: ['Grupo denso = empresas que sempre aparecem juntas.', 'A tabela abaixo traz cada ligação e os anos.'],
  ex: () => { const d = rvC.q('junto').rows.sort((a, b) => b.processos - a.processos)[0]; return d ? `${d.a} e ${d.b}: ${d.como_calculamos}` : null; },
  k: 'Participar junto é normal num mercado pequeno. O padrão a conferir é o grupo que sempre participa junto e alterna quem vence.',
});
lpDraw('al-casc', {
  o: 'Como se forma a pontuação da cidade na fila de alertas: 1 ponto por indicador entre as 5% piores das cidades do mesmo tamanho, mais o peso de um repasse não explicado.',
  c: ['Cada degrau é um indicador; a última barra é a soma.', 'Destaque a partir de 3 pontos.'],
  ex: () => { const d = rvC.q('alerta', (x) => x.ano === lpAno()).rows.sort((a, b) => b.conta - a.conta)[0]; return d ? d.como_calculamos : null; },
  k: 'Com 853 cidades, cerca de 43 caem nas 5% piores de cada indicador só por acaso. Alerta é indício para conferência, não irregularidade.',
});
lpDraw('lei', {
  o: 'Os limites e mínimos da lei, ano a ano, como a cidade declarou ao Tesouro (pessoal), ao Ministério da Saúde (SIOPS) e ao FNDE (SIOPE).',
  c: ['✕ laranja = passou do limite ou ficou abaixo do mínimo; ✓ = cumpriu.', 'Clique numa linha para ver a conta e os links das fontes.'],
  ex: () => { const d = rvC.q('lei', (x) => x.ano === lpAno()).rows[0]; return d ? d.como_calculamos : null; },
  k: 'Na educação, 2020 e 2021 têm a exceção da Emenda Constitucional 119 (pandemia). Os percentuais são os declarados: o Tribunal de Contas pode recalcular.',
});
lpDraw('lei-mg', {
  o: 'Todas as cidades de Minas no indicador escolhido; a linha tracejada é o limite ou o mínimo da lei.',
  c: ['Bolinha laranja grande = cidade escolhida; laranja pequena = cidade fora da regra.', 'Clique numa bolinha para escolher a cidade.'],
  ex: () => { const r = dash.data('mg_lei'); if (r.status !== 'ok') return null; const k = leiInd(); const c = r.data.find((d) => d.ibge === rvC.st.cidade && d.ano === lpAno()); return c ? `${c.municipio}, ${lpAno()}: **${lpP(c[k])}**.` : null; },
  k: 'A altura das bolinhas é sorteada só para não se sobreporem; não tem significado.',
});
lpDraw('em-anos', {
  o: 'Por ano: emendas federais pagas, emendas estaduais pagas e convênios federais desembolsados para a cidade.',
  c: ['Cada cor é uma fonte diferente; as barras ficam lado a lado e **não se somam**, porque parte do dinheiro aparece em mais de uma fonte.'],
  ex: () => { const d = rvC.q('repasse_ano', (x) => x.ano === lpAno()).rows[0]; return d ? d.como_calculamos : null; },
  k: 'Emenda indicada não é emenda paga. Restos a pagar de anos anteriores entram no ano em que são pagos.',
});
