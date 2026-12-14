/* Painel – abertura e fechamento de caixa (Caixa v1.0, 14/12/2026)
 * Arquivo à parte, carregado pelo painel-kanban.html (fica na mesma pasta).
 * Usa as funções do painel (api, brl, esc, LS) e as ações caixa* do Vendas (Caixa.gs). */
(function () {
  const css = `
  #cxBtn{background:#ffd54f;color:#1d2420;font-weight:600} #cxBtn.fechado{background:#fff;color:#b3261e}
  #cxDlg{width:min(720px,96vw)} #cxDlg .corpo{padding:14px;overflow:auto;max-height:78vh}
  #cxDlg .cab{background:#1f6b4f;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center}
  .cx-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}
  .cx-box{background:#f3f6f4;border-radius:8px;padding:8px 10px} .cx-box small{display:block;color:#5b6660;font-size:.78rem} .cx-box b{font-size:1.1rem}
  .cx-box.dest{background:#fff6d6}
  .cx-t{width:100%;border-collapse:collapse;margin:4px 0 12px;font-size:.92rem} .cx-t td{padding:4px 6px;border-bottom:1px solid #e3e8e4} .cx-t td.v{text-align:right;white-space:nowrap}
  .cx-t .tot td{font-weight:700;border-top:2px solid #1d2420}
  .cx-form{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;margin:6px 0 12px} .cx-form label{font-size:.85rem}
  .cx-form input,.cx-linha input{width:100%;padding:8px;border:1px solid #ccd;border-radius:6px;font:inherit}
  .cx-linha{display:flex;gap:8px;margin:6px 0 12px} .cx-linha input.valor{max-width:130px}
  .cx-aviso{background:#fde7e5;color:#7a1610;padding:8px 10px;border-radius:8px;margin:8px 0}
  .cx-ok{color:#1f6b4f} .cx-neg{color:#b3261e} h3.cx{margin:14px 0 4px;font-size:1rem}
  @media (max-width:700px){.cx-grid{grid-template-columns:repeat(2,1fr)} .cx-form{grid-template-columns:1fr}}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const btn = document.createElement('button');
  btn.id = 'cxBtn'; btn.textContent = '💰 Caixa'; btn.onclick = () => abrirTela();
  const cfgBtn = [...document.querySelectorAll('header button')].find(b => /Configurar/.test(b.textContent));
  document.querySelector('header').insertBefore(btn, cfgBtn || null);
  document.body.insertAdjacentHTML('beforeend', `<dialog id="cxDlg"><div class="cab"><b id="cxTit">Caixa</b><button class="sec" id="cxFechar">Fechar</button></div><div class="corpo" id="cxCorpo"></div></dialog>`);
  const dlgCx = document.getElementById('cxDlg'), corpo = document.getElementById('cxCorpo'), tit = document.getElementById('cxTit');
  document.getElementById('cxFechar').onclick = () => dlgCx.close();

  let sit = null, ocupadoCx = false;
  const n = v => { const s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, ''); if (!s) return 0; return s.includes(',') ? parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0 : parseFloat(s) || 0; };
  const r2 = x => Math.round((Number(x) || 0) * 100) / 100;
  const dif = x => { x = r2(x); return x === 0 ? '<span class="cx-ok">confere</span>' : `<span class="${x > 0 ? 'cx-ok' : 'cx-neg'}">${x > 0 ? 'sobra ' : 'falta '}${brl(Math.abs(x))}</span>`; };
  const hora = s => String(s || '').slice(11, 16);
  const dataBR = s => { const p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : s; };

  async function atualizarBotao() {
    if (!LS('painel_url') || !LS('painel_tk')) return;
    try { const r = await api({ action: 'caixa' }); if (r.ok) { sit = r; pintarBotao(); } } catch (e) {}
  }
  function pintarBotao() {
    if (!sit) return;
    btn.classList.toggle('fechado', !sit.aberto);
    btn.textContent = sit.aberto ? '💰 Caixa aberto · ' + brl(sit.caixa.vendas.total) : '💰 Caixa fechado · abrir';
  }
  async function chamar(params) {
    if (ocupadoCx) return null;
    ocupadoCx = true;
    corpo.querySelectorAll('button').forEach(b => b.disabled = true);
    try {
      const r = await api(params);
      if (!r.ok) { alert(r.erro || 'Não deu certo'); desenhar(); return null; }
      sit = r; pintarBotao(); return r;
    } catch (e) { alert('Sem conexão com o Apps Script'); desenhar(); return null; }
    finally { ocupadoCx = false; corpo.querySelectorAll('button').forEach(b => b.disabled = false); }
  }

  async function abrirTela() {
    corpo.innerHTML = '<i>Carregando…</i>'; tit.textContent = 'Caixa'; dlgCx.showModal();
    try { const r = await api({ action: 'caixa' }); if (!r.ok) { corpo.textContent = r.erro || 'Erro'; return; } sit = r; pintarBotao(); desenhar(); }
    catch (e) { corpo.textContent = 'Sem conexão com o Apps Script'; }
  }
  function desenhar() { if (!sit) return; sit.aberto ? telaAberto() : telaFechado(); }

  /* ---------- caixa fechado: abrir + histórico ---------- */
  function telaFechado() {
    tit.textContent = 'Caixa fechado';
    corpo.innerHTML = `
      <h3 class="cx">Abrir o caixa</h3>
      <div class="sub">Quanto tem de dinheiro na gaveta para começar (suprimento). Já vem com o troco deixado no último fechamento.</div>
      <div class="cx-linha"><input class="valor" id="cxSup" inputmode="decimal" value="${String(r2(sit.ultimo_troco).toFixed(2)).replace('.', ',')}">
      <button class="ok" id="cxAbrir">Abrir caixa</button></div>
      ${historico()}`;
    document.getElementById('cxAbrir').onclick = async () => { const r = await chamar({ action: 'caixaAbrir', suprimento: n(document.getElementById('cxSup').value) }); if (r) desenhar(); };
    ligarHistorico();
  }
  function historico() {
    if (!sit.historico.length) return '';
    return `<h3 class="cx">Últimos fechamentos</h3><table class="cx-t">${sit.historico.map((h, i) => `<tr>
      <td>#${esc(h.caixa_id)} · ${dataBR(h.aberto_em)} ${hora(h.aberto_em)} → ${dataBR(h.fechado_em)} ${hora(h.fechado_em)}</td>
      <td class="v">${brl(h.vendas_total)}</td><td>${dif(h.dif_dinheiro)}</td>
      <td class="v"><button class="link" data-hist="${i}">🖨️ imprimir</button></td></tr>`).join('')}</table>`;
  }
  function ligarHistorico() { corpo.querySelectorAll('[data-hist]').forEach(b => b.onclick = () => imprimirFechamento(sit.historico[+b.dataset.hist])); }

  /* ---------- caixa aberto: resumo, saídas e fechamento ---------- */
  function tabelaVendas(v, formas) {
    const ordem = ['dinheiro', 'pix', 'credito', 'debito', 'cartao', 'a_receber', 'outros'];
    return `<table class="cx-t">${ordem.filter(k => v[k] || ['dinheiro', 'pix', 'credito', 'debito'].includes(k))
      .map(k => `<tr><td>${esc(formas[k])}</td><td class="v">${brl(v[k])}</td></tr>`).join('')}
      <tr class="tot"><td>Total de vendas</td><td class="v">${brl(v.total)}</td></tr></table>`;
  }
  function telaAberto() {
    const c = sit.caixa, v = c.vendas;
    tit.textContent = 'Caixa #' + c.caixa_id + ' · aberto ' + dataBR(c.aberto_em) + ' às ' + hora(c.aberto_em);
    corpo.innerHTML = `
      <div class="cx-grid">
        <div class="cx-box"><small>Suprimento (abertura)</small><b>${brl(c.suprimento)}</b></div>
        <div class="cx-box"><small>Vendas · ${c.pedidos} pedido(s)</small><b>${brl(v.total)}</b></div>
        <div class="cx-box"><small>Saídas</small><b>${brl(c.saidas_total)}</b></div>
        <div class="cx-box dest"><small>Dinheiro que deve ter na gaveta</small><b>${brl(c.esperado_dinheiro)}</b></div>
      </div>
      ${c.aguardando ? `<div class="cx-aviso">⚠️ ${c.aguardando} pedido(s) aguardando aceite ainda não entram nas vendas.</div>` : ''}
      <h3 class="cx">Vendas por forma de pagamento</h3>${tabelaVendas(v, c.formas)}
      <h3 class="cx">Saídas do caixa</h3>
      <table class="cx-t">${c.saidas_lista.map(s => `<tr><td>${esc(s.hora)}</td><td>${esc(s.descricao)}</td><td class="v">${brl(s.valor)}</td>
        <td class="v"><button class="link" data-exc="${esc(s.mov_id)}">excluir</button></td></tr>`).join('') || '<tr><td class="sub">Nenhuma saída</td></tr>'}</table>
      <div class="cx-linha"><input class="valor" id="cxSaiV" inputmode="decimal" placeholder="R$ 0,00">
        <input id="cxSaiD" placeholder="Para que foi (ex.: comprar batata)" maxlength="200">
        <button id="cxSaiBtn">Lançar saída</button></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px"><button class="nao" id="cxIrFechar">Fechar caixa…</button></div>`;
    document.getElementById('cxSaiBtn').onclick = async () => {
      const r = await chamar({ action: 'caixaSaida', valor: n(document.getElementById('cxSaiV').value), descricao: document.getElementById('cxSaiD').value });
      if (r) desenhar();
    };
    corpo.querySelectorAll('[data-exc]').forEach(b => b.onclick = async () => {
      if (!confirm('Excluir esta saída?')) return;
      const r = await chamar({ action: 'caixaExcluirSaida', mov_id: b.dataset.exc }); if (r) desenhar();
    });
    document.getElementById('cxIrFechar').onclick = telaFechamento;
  }

  function telaFechamento() {
    const c = sit.caixa, v = c.vendas;
    tit.textContent = 'Fechar caixa #' + c.caixa_id;
    const campo = (id, rot, dica) => `<label>${rot}<input id="${id}" inputmode="decimal" placeholder="R$ 0,00"><span class="sub" id="${id}Dif">${dica || ''}</span></label>`;
    corpo.innerHTML = `
      <div class="sub">Confira a maquininha e a gaveta e digite os valores. O sistema compara com as vendas lançadas.</div>
      ${c.aguardando ? `<div class="cx-aviso">⚠️ ${c.aguardando} pedido(s) aguardando aceite. Aceite ou recuse antes de fechar, senão eles ficam para o próximo caixa.</div>` : ''}
      <div class="cx-form">
        ${campo('cxCred', 'Crédito (maquininha)')}${campo('cxDeb', 'Débito (maquininha)')}
        ${campo('cxPix', 'Pix recebido')}${campo('cxDin', 'Dinheiro contado na gaveta (tudo)')}
        <label>Troco que fica para o próximo dia<input id="cxTroco" inputmode="decimal" value="${String(r2(c.suprimento).toFixed(2)).replace('.', ',')}"><span class="sub" id="cxRet"></span></label>
        <label>Observação<input id="cxObs" maxlength="300"></label>
      </div>
      <table class="cx-t" id="cxComp"></table>
      <div style="display:flex;justify-content:space-between;gap:8px"><button id="cxVoltar">← Voltar</button><button class="nao" id="cxConf">Confirmar fechamento</button></div>`;
    const val = id => n(document.getElementById(id).value);
    const comparar = () => {
      const cartSis = r2(v.credito + v.debito + v.cartao);
      document.getElementById('cxComp').innerHTML = `
        <tr><td><b>Conferência</b></td><td class="v"><b>Sistema</b></td><td class="v"><b>Informado</b></td><td class="v"></td></tr>
        <tr><td>Cartões (crédito + débito${v.cartao ? ' + cartão sem dizer qual' : ''})</td><td class="v">${brl(cartSis)}</td><td class="v">${brl(val('cxCred') + val('cxDeb'))}</td><td class="v">${dif(val('cxCred') + val('cxDeb') - cartSis)}</td></tr>
        <tr><td>Pix</td><td class="v">${brl(v.pix)}</td><td class="v">${brl(val('cxPix'))}</td><td class="v">${dif(val('cxPix') - v.pix)}</td></tr>
        <tr><td>Dinheiro na gaveta (suprimento ${brl(c.suprimento)} + vendas ${brl(v.dinheiro)} − saídas ${brl(c.saidas_total)})</td><td class="v">${brl(c.esperado_dinheiro)}</td><td class="v">${brl(val('cxDin'))}</td><td class="v">${dif(val('cxDin') - c.esperado_dinheiro)}</td></tr>
        ${v.a_receber ? `<tr><td colspan="4" class="sub">Mesas ainda sem fechar a conta: ${brl(v.a_receber)}</td></tr>` : ''}
        ${v.outros ? `<tr><td colspan="4" class="sub">Vendas sem forma de pagamento reconhecida: ${brl(v.outros)}</td></tr>` : ''}`;
      const ret = val('cxDin') - val('cxTroco');
      document.getElementById('cxRet').innerHTML = ret < 0 ? '<span class="cx-neg">maior que o dinheiro da gaveta</span>' : 'Retirar da gaveta: <b>' + brl(ret) + '</b>';
    };
    ['cxCred', 'cxDeb', 'cxPix', 'cxDin', 'cxTroco'].forEach(id => document.getElementById(id).oninput = comparar);
    comparar();
    document.getElementById('cxVoltar').onclick = desenhar;
    document.getElementById('cxConf').onclick = async () => {
      if (!confirm('Fechar o caixa agora? Depois de fechado não dá para lançar mais saídas nele.')) return;
      const r = await chamar({ action: 'caixaFechar', credito: val('cxCred'), debito: val('cxDeb'), pix: val('cxPix'), dinheiro: val('cxDin'), troco: val('cxTroco'), obs: document.getElementById('cxObs').value });
      if (r) telaResultado(r.fechado);
    };
  }

  function telaResultado(f) {
    tit.textContent = 'Caixa #' + f.caixa_id + ' fechado';
    corpo.innerHTML = `
      <div class="cx-grid">
        <div class="cx-box"><small>Vendas</small><b>${brl(f.vendas_total)}</b></div>
        <div class="cx-box"><small>Dinheiro</small><b>${dif(f.dif_dinheiro)}</b></div>
        <div class="cx-box dest"><small>Retirar da gaveta</small><b>${brl(f.retirada)}</b></div>
        <div class="cx-box"><small>Troco para amanhã</small><b>${brl(f.troco_proximo)}</b></div>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button id="cxImp">🖨️ Imprimir fechamento</button><button class="ok" id="cxOk">Pronto</button></div>`;
    document.getElementById('cxImp').onclick = () => imprimirFechamento(f);
    document.getElementById('cxOk').onclick = () => dlgCx.close();
  }

  /* ---------- impressão do fechamento (mesma impressora da comanda) ---------- */
  function imprimirFechamento(f) {
    const w = LS('painel_larg') || '80';
    const l = (a, b) => `<tr><td>${a}</td><td class="v">${b}</td></tr>`;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      @page{size:${w}mm auto;margin:2mm} body{font-family:Arial,Helvetica,sans-serif;width:${w - 4}mm;margin:0;font-size:13px;color:#000}
      h1{font-size:18px;margin:0;text-align:center} .c{text-align:center} table{width:100%;border-collapse:collapse} td.v{text-align:right;white-space:nowrap}
      hr{border:0;border-top:1px dashed #000;margin:6px 0} .g td{font-weight:bold;font-size:15px}
    </style></head><body>
      <h1>FECHAMENTO DE CAIXA #${esc(f.caixa_id)}</h1>
      <div class="c">${esc(dataBR(f.aberto_em))} ${esc(hora(f.aberto_em))} → ${esc(dataBR(f.fechado_em))} ${esc(hora(f.fechado_em))}</div><hr>
      <table>${l('Suprimento', brl(f.suprimento))}${l('Pedidos', f.pedidos)}
      ${l('Vendas dinheiro', brl(f.vendas_dinheiro))}${l('Vendas Pix', brl(f.vendas_pix))}${l('Vendas crédito', brl(f.vendas_credito))}${l('Vendas débito', brl(f.vendas_debito))}
      ${f.vendas_cartao ? l('Cartão sem dizer qual', brl(f.vendas_cartao)) : ''}${f.vendas_a_receber ? l('Mesas a receber', brl(f.vendas_a_receber)) : ''}${f.vendas_outros ? l('Outros', brl(f.vendas_outros)) : ''}
      <tr class="g">${`<td>TOTAL VENDAS</td><td class="v">${brl(f.vendas_total)}</td>`}</tr></table><hr>
      <b>Saídas</b><table>${(f.saidas_lista || []).map(s => l(esc(s.hora + ' ' + s.descricao), brl(s.valor))).join('') || l('nenhuma', '')}
      ${l('Total de saídas', brl(f.saidas))}</table><hr>
      <b>Conferência</b><table>${l('Crédito informado', brl(f.inf_credito))}${l('Débito informado', brl(f.inf_debito))}${l('Cartões', dif(f.dif_cartoes).replace(/<[^>]+>/g, ''))}
      ${l('Pix informado', brl(f.inf_pix))}${l('Pix', dif(f.dif_pix).replace(/<[^>]+>/g, ''))}
      ${l('Dinheiro esperado', brl(f.esperado_dinheiro))}${l('Dinheiro contado', brl(f.inf_dinheiro))}${l('Dinheiro', dif(f.dif_dinheiro).replace(/<[^>]+>/g, ''))}</table><hr>
      <table class="g">${l('Retirada', brl(f.retirada))}${l('Troco p/ próximo dia', brl(f.troco_proximo))}</table>
      ${f.obs ? `<hr><div>Obs: ${esc(f.obs)}</div>` : ''}
      <br><div>Conferido por: ____________________</div>
    </body></html>`;
    const d = imp.contentDocument; d.open(); d.write(html); d.close();
    setTimeout(() => { imp.contentWindow.focus(); imp.contentWindow.print(); }, 250);
  }

  window.caixaPainel = { abrirTela, atualizarBotao, imprimirFechamento };
  atualizarBotao(); setInterval(atualizarBotao, 30000);
})();
