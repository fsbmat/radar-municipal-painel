// ---------- Ajudantes comuns do painel (formatos, dicas, tabelas com busca) ----------
window.rv = (() => {
  const nf = (d) => new Intl.NumberFormat('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d});
  const brl = (v, d = 2) => v == null ? '—' : 'R$ ' + nf(d).format(v);
  const curto = (v) => {
    if (v == null) return '—';
    const a = Math.abs(v);
    if (a >= 1e9) return 'R$ ' + nf(1).format(v / 1e9) + (a >= 1.95e9 ? ' bilhões' : ' bilhão');
    if (a >= 1.95e6) return 'R$ ' + nf(1).format(v / 1e6) + ' milhões';
    if (a >= 1e6) return 'R$ ' + nf(1).format(v / 1e6) + ' milhão';
    if (a >= 1e3) return 'R$ ' + nf(0).format(v / 1e3) + ' mil';
    return brl(v);
  };
  const num = (v, d = 0) => v == null ? '—' : nf(d).format(v);
  const date = (s) => { if (!s) return '—'; const [y, m, d] = String(s).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const CORES = ['var(--rv-c0)', 'var(--rv-c1)', 'var(--rv-c2)'];  // tema do roteiro (paleta conferida para daltonismo)
  const color = (i) => CORES[i % CORES.length];
  const where = (k, v) => (rows) => rows.find((x) => String(x[k]) === String(v));
  const text = (el, id, pick, fmt) => {
    const r = dash.data(id);
    el.classList.toggle('dash-skeleton', r.status === 'loading');
    if (r.status !== 'ok') { el.textContent = r.status === 'error' ? 'erro' : '—'; return; }
    const row = pick(r.data);
    el.textContent = row == null ? 'indisponível' : fmt(row);
  };
  const msg = (el, r, what) => {
    el.classList.toggle('dash-skeleton', r.status === 'loading');
    el.replaceChildren();
    const p = document.createElement('div');
    p.className = 'rv-msg';
    p.textContent = r.status === 'error' ? `Não foi possível carregar ${what || 'este quadro'}.` : '—';
    el.appendChild(p);
  };
  const say = (el, id, fn) => {
    const r = dash.data(id);
    el.classList.toggle('dash-skeleton', r.status === 'loading');
    if (r.status !== 'ok') { el.textContent = r.status === 'error' ? 'Não foi possível carregar este quadro.' : '—'; return; }
    el.textContent = fn(r.data);
  };
  const measure = (svg, labels) => {
    const t = svg.append('text').attr('x', -9999).attr('y', -9999);
    let w = 0;
    for (const l of labels) { t.text(l); w = Math.max(w, t.node().getComputedTextLength()); }
    t.remove();
    return Math.ceil(w);
  };
  const tooltip = (el) => {
    const tip = document.createElement('div');
    tip.className = 'rv-tip';
    tip.hidden = true;
    el.appendChild(tip);
    return {
      show(lines, x, y) {
        tip.replaceChildren(...lines.map((l) => { const d = document.createElement('div'); d.textContent = l; return d; }));
        tip.hidden = false;
        tip.style.left = Math.max(0, Math.min(el.clientWidth - tip.offsetWidth, x + 12)) + 'px';
        tip.style.top = Math.max(0, y - tip.offsetHeight - 8) + 'px';
      },
      hide() { tip.hidden = true; },
    };
  };
  const svgFor = (el, H, label) => {
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    const W = Math.max(280, el.clientWidth || 400);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', label);
    return {svg, W};
  };
  const cell = (tr, text, cls) => { const td = document.createElement('td'); if (cls) td.className = cls; td.textContent = text; tr.appendChild(td); return td; };
  const tbodyMsg = (tb, r, cols, text) => {
    tb.replaceChildren();
    const tr = document.createElement('tr'); const td = document.createElement('td');
    td.colSpan = cols; td.className = 'rv-msg';
    td.textContent = r && r.status === 'error' ? 'Não foi possível carregar esta tabela.' : (text || '—');
    tr.appendChild(td); tb.appendChild(tr);
  };
  const key = (...v) => v.map((x) => encodeURIComponent(String(x))).join(',');
  const val = (id) => { const s = document.getElementById(id); return s ? s.value : ''; };
  const safe = (u) => typeof u === 'string' && /^https?:\/\//.test(u);
  const link = (url, label) => {
    if (!safe(url)) { const s = document.createElement('span'); s.textContent = '—'; return s; }
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label || 'abrir ↗';
    a.addEventListener('click', (ev) => ev.stopPropagation());
    return a;
  };
  const LINKS = [['fonte_url', 'registro na fonte ↗'], ['fonte_url_receita', 'receita no Tesouro ↗'], ['fonte_url_populacao', 'população no IBGE ↗'],
                 ['fonte_lei', 'lei ou base legal ↗']];
  // "Onde conferir no dado original": planilha, versão, colunas e como achar a linha (mg_fontes, de config/painel_fontes.csv)
  let fIdx = null, fRows = null;
  const fontes = () => {
    const r = dash.data('mg_fontes');
    if (r.status !== 'ok') return null;
    if (fRows !== r.data) {
      fRows = r.data; fIdx = {plan: {}, ver: {}, uso: {}};
      r.data.forEach((x) => {
        if (x.tipo === 'planilha') fIdx.plan[x.chave] = x;
        else if (x.tipo === 'versao') fIdx.ver[x.chave + '|' + (x.ano == null ? '' : x.ano)] = x.versao;
        else if (x.tipo === 'uso') (fIdx.uso[x.uso] = fIdx.uso[x.uso] || []).push(x);
      });
      Object.values(fIdx.uso).forEach((l) => l.sort((a, b) => a.ordem - b.ordem));
    }
    return fIdx;
  };
  const onde = (d, uso) => {
    const F = fontes(); const lista = F && F.uso[uso || d.q || d.uso];
    if (!lista) return null;
    const st = window.rvC ? rvC.st : {};
    const ibge = String(d.ibge || st.cidade || ''); const ano = d.ano || d.ano_eleicao || st.ano;
    const ctx = ibge ? {ibge, ib6: ibge.slice(0, 6), ano} : {ibge: '<código IBGE da cidade>', ib6: '<6 primeiros dígitos do IBGE>', ano};
    // {campo} vira o valor da linha ou da escolha; se faltar algum, a frase não aparece (nunca um nome pela metade)
    const fill = (t) => {
      let falta = false;
      const s = String(t || '').replace(/\{(\w+)\}/g, (m, k) => {
        let v = d[k] != null && d[k] !== '' ? d[k] : ctx[k];
        if (v == null || v === '') { falta = true; return m; }
        v = String(v);
        return v.startsWith('pf:') ? '(pessoa física: procure pelo nome)' : v;
      });
      return falta ? '' : s;
    };
    const box = document.createElement('details'); box.className = 'rv-onde';
    const sm = document.createElement('summary');
    sm.textContent = `Onde conferir no dado original (${lista.length} planilha${lista.length > 1 ? 's' : ''})`;
    box.appendChild(sm);
    lista.forEach((u) => {
      const p = F.plan[u.chave]; if (!p) return;
      const it = document.createElement('div'); it.className = 'rv-onde-item';
      const linha = (rot, txt, code) => {
        if (!txt) return;
        const q = document.createElement('p'); const b = document.createElement('b'); b.textContent = rot;
        q.appendChild(b);
        if (code) { const c = document.createElement('code'); c.textContent = txt; q.appendChild(c); } else q.append(txt);
        it.appendChild(q);
      };
      linha(p.orgao + ': ', fill(p.planilha), true);
      linha('O que é: ', p.descricao);
      linha('Colunas usadas: ', fill(u.colunas));
      linha('Para achar a linha: ', fill(u.achar));
      linha('Versão usada: ', F.ver[u.chave + '|' + ano] || F.ver[u.chave + '|'] || '');
      linha('Onde baixar: ', fill(p.onde_baixar));
      const url = fill(p.url);
      if (safe(url)) { const l = document.createElement('div'); l.className = 'rv-links'; l.appendChild(link(url, 'abrir o portal ↗')); it.appendChild(l); }
      box.appendChild(it);
    });
    return box;
  };
  // bloco "como calculamos + fontes" de uma linha
  const how = (d, extra) => {
    const box = document.createElement('div');
    if (d.como_calculamos) { const p = document.createElement('p'); p.className = 'rv-how'; const b = document.createElement('b'); b.textContent = 'Como calculamos: '; p.append(b, d.como_calculamos); box.appendChild(p); }
    if (extra) extra.forEach((n) => box.appendChild(n));
    const l = document.createElement('div'); l.className = 'rv-links';
    LINKS.forEach(([k, label]) => { if (safe(d[k])) l.appendChild(link(d[k], d[k + '_rotulo'] || label)); });
    if (d.coletado_em) { const s = document.createElement('span'); s.textContent = 'coletado em ' + d.coletado_em; l.appendChild(s); }
    box.appendChild(l);
    const o = onde(d); if (o) box.appendChild(o);
    return box;
  };
  const fold = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return {brl, curto, num, date, color, where, text, msg, say, measure, tooltip, svgFor, cell, tbodyMsg, key, val, safe, link, how, onde, fold};
})();

// Tabelas com busca, ordenação, páginas e linha de detalhe (como o DT do R)
window.rvGrid = (() => {
  const grids = {};
  const idx = new WeakMap();
  const texto = (g, d) => {
    let m = idx.get(g); if (!m) { m = new WeakMap(); idx.set(g, m); }
    let s = m.get(d);
    if (s == null) { s = rv.fold(g.search.map((f) => d[f]).join(' | ')); m.set(d, s); }
    return s;
  };
  const rowsOf = (g) => {
    const r = dash.data(typeof g.source === 'function' ? g.source() : g.source);
    if (r.status !== 'ok') return {r, rows: []};
    let rows = g.filter ? r.data.filter(g.filter) : r.data.slice();
    const q = rv.fold(g.st.q).trim();
    if (q) { const parts = q.split(/\s+/); rows = rows.filter((d) => { const s = texto(g, d); return parts.every((p) => s.includes(p)); }); }
    const {sort, dir} = g.st;
    if (sort) {
      rows.sort((a, b) => {
        const x = a[sort], y = b[sort];
        if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', {numeric: true})) * dir;
      });
    }
    return {r, rows};
  };
  const redraw = (g) => { dash.draw(g.name + '-body'); dash.draw(g.name + '-pager'); };
  const make = (g) => {
    g.st = {q: '', sort: g.sort, dir: g.dir || 1, page: 0, open: null, size: g.size || 25};
    grids[g.name] = g;
    const table = document.querySelector(`table[data-grid="${g.name}"]`);
    const ncol = table.querySelectorAll('thead th').length;
    const arrows = () => table.querySelectorAll('th[data-sort]').forEach((th) => {
      th.setAttribute('aria-sort', th.dataset.sort === g.st.sort ? (g.st.dir > 0 ? 'ascending' : 'descending') : 'none');
    });
    table.querySelectorAll('th[data-sort]').forEach((th) => th.addEventListener('click', () => {
      const f = th.dataset.sort;
      if (g.st.sort === f) g.st.dir = -g.st.dir; else { g.st.sort = f; g.st.dir = (g.numeric || []).includes(f) ? -1 : 1; }
      g.st.page = 0; arrows(); redraw(g);
    }));
    arrows();
    if (g.input) document.getElementById(g.input).addEventListener('input', (ev) => { g.st.q = ev.target.value; g.st.page = 0; g.st.open = null; redraw(g); });
    dash.draw(g.name + '-body', (tb) => {
      const {r, rows} = rowsOf(g);
      if (r.status !== 'ok') return rv.tbodyMsg(tb, r, ncol);
      const pages = Math.max(1, Math.ceil(rows.length / g.st.size));
      if (g.st.page >= pages) g.st.page = pages - 1;
      const slice = rows.slice(g.st.page * g.st.size, (g.st.page + 1) * g.st.size);
      if (!slice.length) return rv.tbodyMsg(tb, null, ncol, g.empty || 'Nada encontrado com esses filtros.');
      const out = [];
      slice.forEach((d) => {
        const k = g.key(d);
        const tr = document.createElement('tr');
        tr.dataset.key = k; tr.className = 'rv-row' + (g.me && g.me(d) ? ' rv-me' : '');
        tr.title = 'Clique para ver a conta e a fonte';
        g.cells(tr, d);
        const td = document.createElement('td'); td.appendChild(rv.link(d.fonte_url, 'ver ↗')); tr.appendChild(td);
        tr.addEventListener('click', () => { g.st.open = g.st.open === k ? null : k; dash.draw(g.name + '-body'); });
        out.push(tr);
        if (g.st.open === k) {
          const dr = document.createElement('tr'); dr.className = 'rv-detail';
          const dtd = document.createElement('td'); dtd.colSpan = ncol;
          dtd.appendChild(rv.how(d, g.extra ? g.extra(d) : null));
          dr.appendChild(dtd); out.push(dr);
        }
      });
      tb.replaceChildren(...out);
    });
    dash.draw(g.name + '-pager', (el) => {
      const {r, rows} = rowsOf(g);
      el.replaceChildren();
      if (r.status !== 'ok') return;
      const n = rows.length, pages = Math.max(1, Math.ceil(n / g.st.size)), p = g.st.page;
      const info = document.createElement('span');
      info.textContent = n ? `Mostrando ${rv.num(p * g.st.size + 1)}–${rv.num(Math.min(n, (p + 1) * g.st.size))} de ${rv.num(n)}` : 'Nenhuma linha';
      const nav = document.createElement('div');
      const btn = (label, to, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dash-btn'; b.textContent = label; b.disabled = off; b.addEventListener('click', () => { g.st.page = to; g.st.open = null; redraw(g); }); return b; };
      const pg = document.createElement('span'); pg.textContent = `página ${rv.num(p + 1)} de ${rv.num(pages)}`;
      const size = document.createElement('select'); size.className = 'dash-select'; size.setAttribute('aria-label', 'Linhas por página');
      [10, 25, 50, 100].forEach((s) => { const o = document.createElement('option'); o.value = s; o.textContent = s + ' por página'; if (s === g.st.size) o.selected = true; size.appendChild(o); });
      size.addEventListener('change', () => { g.st.size = +size.value; g.st.page = 0; redraw(g); });
      nav.append(btn('« primeira', 0, p === 0), btn('‹ anterior', p - 1, p === 0), pg, btn('próxima ›', p + 1, p >= pages - 1), btn('última »', pages - 1, p >= pages - 1), size);
      el.append(info, nav);
    });
    return g;
  };
  return {make, grids, redraw};
})();
