/* Interface — Hacklab Glina · D-2 "Quanto vira em dólar?"
 * Só apresentação: todo cálculo vem de js/engine.js. Sem dependências externas. */
(function () {
  'use strict';
  const E = window.GlinaEngine;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const brl = E.formatBRL, usd = E.formatUSD, tx = E.formatTaxaCambio, pct = E.formatPct;
  // Preço do dólar para leigos: 2 casas, como dinheiro (R$ 5,10). As 4 casas ficam só na seção técnica.
  const dol = (x) => brl(Math.round(Number(x) / 100));
  /** Etiqueta colorida com o cenário atual (cada cenário tem a sua cor). */
  const seloCenario = (cen) => '<p class="selo-cen" data-cen="' + cen.id + '"><span>Cenário ' + cen.id + '</span>' + cen.nome + '</p>';
  /** "Você recebe 18 cotas a menos que no A." */
  function difCotas(sim) {
    const base = E.simular(sim.entrada.aporteCentavos, E.CENARIOS[0]);
    if (sim.resultado.bloqueio || base.resultado.bloqueio) return '';
    const d = sim.resultado.cotas - base.resultado.cotas;
    return d === 0 ? 'O número de cotas é o mesmo do A.' : 'Você recebe <strong>' + cotasTxt(Math.abs(d)) + ' a ' + (d < 0 ? 'menos' : 'mais') + '</strong> que no A.';
  }
  /** Uma frase que diz o que muda neste cenário em relação ao A (vazio no próprio A). */
  function explicaCenario(cen, curto) {
    const A0 = E.CENARIOS[0];
    if (cen.id === A0.id) return '';
    const partes = [];
    if (cen.cotacaoX10000 !== A0.cotacaoX10000) partes.push('o dólar ' + (cen.cotacaoX10000 > A0.cotacaoX10000 ? 'subiu' : 'caiu') + ' de ' + dol(A0.cotacaoX10000) + ' para ' + dol(cen.cotacaoX10000));
    if (cen.spreadBp !== A0.spreadBp || cen.taxaUsdCentavos !== A0.taxaUsdCentavos) partes.push('a margem da corretora e a taxa ficaram menores');
    const resto = cen.cotacaoX10000 !== A0.cotacaoX10000 ? 'Os custos são os mesmos do A, então o mesmo dinheiro compra menos dólares.' : 'O dólar é o mesmo do A, então sobra mais dinheiro para as cotas.';
    if (curto) return '<strong>Cenário ' + cen.id + ':</strong> ' + (cen.cotacaoX10000 !== A0.cotacaoX10000 ? partes[0] + '; os custos são os mesmos do A.' : 'mesmo dólar do A, com margem da corretora e taxa menores.');
    return 'Você está vendo o <strong>cenário ' + cen.id + '</strong>: ' + partes.join(' e ') + '. ' + resto;
  }
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const cotasTxt = (n) => plural(n, 'cota', 'cotas');

  const APORTES_EXEMPLO = [100000, 1020000, 5000000];
  const state = {
    centavos: 1020000, cenarioId: 'A', limiteBp: 500, cotasResgate: null,
    kycCaso: 'ausente', quiz: { chave: '', r: [null, null] },
    parte: { k: null, fixa: false }, vozLigada: false,
  };
  let ultima = null; // última simulação exibida (para a nota e a legenda)
  let geo = [];      // geometria das fatias da nota

  // ------------------------------------------------------------- imagens da Lina (kit oficial, sem recolorir)
  const DIM = { alerta: [285, 520], 'bracos-cruzados': [318, 520], cofrinho: [271, 520], comemorando: [301, 520], comparando: [318, 520], explicando: [339, 520], ola: [261, 520], pensando: [259, 520], prancheta: [279, 520], rosto: [275, 360] };
  const linaImg = (nome, cls, alt) => '<img class="' + cls + '" src="assets/lina/' + nome + '.webp" alt="' + (alt || '') + '" width="' + DIM[nome][0] + '" height="' + DIM[nome][1] + '" decoding="async">';
  const AVATAR = '<img class="lina" src="assets/lina/avatar.webp" alt="" width="192" height="192" decoding="async">';
  const AVATAR_P = '<img class="lina lina-p" src="assets/lina/avatar.webp" alt="" width="192" height="192" loading="lazy" decoding="async">';

  // ------------------------------------------------------------- URL (recibo compartilhável)
  function lerUrl() {
    try {
      const q = new URLSearchParams(location.search);
      const v = parseInt(q.get('v'), 10);
      if (Number.isSafeInteger(v) && v >= 1 && v <= E.PARAMETROS.aporteMaximoPermitidoCentavos) state.centavos = v;
      const c = q.get('c');
      if (E.CENARIOS.some((x) => x.id === c)) state.cenarioId = c;
    } catch (e) { /* ignora */ }
  }
  function escreverUrl() {
    try {
      const q = new URLSearchParams({ v: String(state.centavos), c: state.cenarioId });
      history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash);
    } catch (e) { /* alguns ambientes (ex.: file://) bloqueiam; segue sem URL */ }
  }
  function urlDoRecibo() {
    const q = new URLSearchParams({ v: String(state.centavos), c: state.cenarioId });
    return location.href.split('#')[0].split('?')[0] + '?' + q.toString() + '#recibo';
  }

  // ------------------------------------------------------------- cálculos da tela
  const cenario = (id) => E.CENARIOS.find((c) => c.id === id);
  const todos = () => E.CENARIOS.map((c) => E.simular(state.centavos, c));
  const atual = () => E.simular(state.centavos, cenario(state.cenarioId));
  const fmtMoeda = (m, v) => (m === 'BRL' ? brl(v) : m === 'USD' ? usd(v) : cotasTxt(v));
  const pctDe = (parte, todo) => (todo === 0 ? '0,00%' : pct(Math.round((parte * 10000) / todo)));
  const acimaDoLimite = (sim) => sim.custosBRL.totalBp > state.limiteBp;
  const minimo = () => E.aporteMinimo(cenario(state.cenarioId));
  /** Uma frase que explica por que a operação foi bloqueada (valor insuficiente). */
  function porQueBloqueou(sim) {
    const b = sim.resultado.bloqueio, r = sim.resultado;
    return b.motivo === 'taxa'
      ? 'Depois do imposto e do câmbio seriam ' + usd(b.usdDisponivelCentavos) + ', menos que a taxa fixa de ' + usd(sim.cenario.taxaUsdCentavos) + '.'
      : 'Depois do imposto, do câmbio e da taxa fixa sobrariam ' + usd(r.usdAposTaxaCentavos) + ', menos que 1 cota (' + usd(sim.parametros.precoCotaUsdCentavos) + ').';
  }

  // ------------------------------------------------------------- barra compacta (acompanha a pessoa)
  function renderDock(sim) {
    $('#dock-abas').innerHTML = E.CENARIOS.map((cn) => '<button type="button" class="dock-aba" data-cen="' + cn.id + '" aria-pressed="' + (cn.id === state.cenarioId) +
      '" aria-label="Cenário ' + cn.id + ': ' + cn.nome + '" title="' + cn.nome + ' · ' + cn.descricao + '">' + cn.id + '</button>').join('');
    const r = sim.resultado, c = sim.custosBRL, acima = acimaDoLimite(sim);
    $('#dock-res').innerHTML = r.viavel
      ? '<strong class="dock-cotas">= ' + cotasTxt(r.cotas) + '</strong><span class="dock-custo' + (acima ? ' acima' : '') + '">custo ' + brl(c.total) + ' · ' + pct(c.totalBp) + (acima ? ' · acima do limite' : '') + '</span>'
      : '<strong class="dock-cotas">bloqueado</strong><span class="dock-custo acima">mínimo ' + brl(minimo()) + ' · nada é cobrado</span>';
  }
  function mostrarDock(on) {
    const d = $('#dock');
    d.classList.toggle('on', on);
    d.toggleAttribute('inert', !on);
    d.setAttribute('aria-hidden', String(!on));
  }

  // ------------------------------------------------------------- 1. manchete
  function reacaoDaLina(sim) {
    if (!sim.resultado.viavel) return ['pensando', 'A Lina pensativa'];
    if (acimaDoLimite(sim)) return ['alerta', 'A Lina em alerta'];
    return ['comemorando', 'A Lina comemorando'];
  }
  function renderManchete(sim) {
    const r = sim.resultado, c = sim.custosBRL, el = $('#manchete');
    const [pose, alt] = reacaoDaLina(sim);
    let txt;
    if (!r.viavel) {
      el.className = 'manchete manchete-aviso';
      txt = '<p class="manchete-grande">Com ' + brl(sim.entrada.aporteCentavos) + ' não dá para comprar nem 1 cota, então a operação não é feita.</p>' +
        '<p>' + porQueBloqueou(sim) + ' <strong>Nada é cobrado</strong>: o valor continua inteiro com você. ' +
        'Neste cenário o mínimo é <strong>' + brl(minimo()) + '</strong>.</p>';
    } else {
      el.className = 'manchete';
      txt = seloCenario(sim.cenario) + '<p class="manchete-grande">Seus ' + brl(sim.entrada.aporteCentavos) + ' viram <strong class="num-cotas">' + cotasTxt(r.cotas) + '</strong>.</p>' +
        '<p>O caminho custou <strong>' + brl(c.total) + '</strong> (' + pct(c.totalBp) + ' do que você enviou)' +
        (r.saldoResidualUsdCentavos > 0 ? ' e sobraram <strong>' + usd(r.saldoResidualUsdCentavos) + '</strong> de troco em dólar.' : '.') + '</p>' +
        (explicaCenario(sim.cenario) ? '<p class="manchete-cenario">' + explicaCenario(sim.cenario) + ' ' + difCotas(sim) + '</p>' : '');
    }
    el.innerHTML = '<div class="manchete-txt">' + txt + '</div>' + linaImg(pose, 'manchete-lina', alt);
  }

  // ------------------------------------------------------------- 1b. nota de dólar fatiada
  const NW = 720, NH = 300, LIFT = 18, MIN_FATIA = 30;
  const PARTES = [
    { k: 'cotas', nome: 'Viraram cotas', cor: '#2E6B80', meu: true },
    { k: 'saldoResidual', nome: 'Troco em dólar', cor: '#6FA3B3', meu: true },
    { k: 'iof', nome: 'IOF simulado', cor: '#C2522B', meu: false },
    { k: 'spread', nome: 'Margem da corretora (spread)', cor: '#E8923E', meu: false },
    { k: 'taxa', nome: 'Taxa da estrutura', cor: '#7A4325', meu: false },
    { k: 'arredondamento', nome: 'Diferença de centavos', cor: '#8E857B', meu: false },
    { k: 'naoEnviado', nome: 'Continua com você', cor: '#4E8FA6', meu: true },
  ];
  const parteDe = (k) => PARTES.find((p) => p.k === k);

  function descParte(k, sim) {
    const r = sim.resultado, cen = sim.cenario, d = sim.destinoDoDinheiroBRL;
    switch (k) {
      case 'cotas': return 'Seu dinheiro investido: ' + cotasTxt(r.cotas) + ' de ' + usd(sim.parametros.precoCotaUsdCentavos) + ' (' + usd(r.valorCotasUsdCentavos) + '). Em reais, sem spread, valem ' + brl(d.cotas) + '.';
      case 'saldoResidual': return 'O que não completou uma cota inteira (' + usd(r.saldoResidualUsdCentavos) + '). É seu: fica na sua conta em dólar e não é custo.';
      case 'iof': return 'Imposto simulado de ' + pct(sim.parametros.iofBp) + ' sobre o que você enviou. É tirado antes do câmbio.';
      case 'spread': return 'A corretora vende o dólar um pouco mais caro que o preço do dia: você paga ' + dol(r.cambioEfetivoX10000) + ' por dólar, e não ' + dol(cen.cotacaoX10000) + '. Essa diferença é o lucro dela, chamado spread.';
      case 'taxa': return 'Taxa fixa de ' + usd(cen.taxaUsdCentavos) + ' da estrutura que organiza o investimento. É a mesma para qualquer aporte.';
      case 'naoEnviado': return 'A operação não foi feita porque o valor não chega a 1 cota. Nada foi cobrado: o valor inteiro continua na sua conta.';
      case 'arredondamento': return 'Sobra de arredondamento ao centavo nas contas. Nunca passa de 2 centavos.';
      default: return '';
    }
  }

  function larguras(partes, W, MIN) {
    const tot = partes.reduce((a, p) => a + p.v, 0);
    let w = partes.map((p) => (p.v / tot) * W);
    const peq = w.map((x) => x < MIN);
    const somaMin = peq.filter(Boolean).length * MIN;
    const somaGrande = w.reduce((a, x, i) => (peq[i] ? a : a + x), 0);
    if (somaGrande <= 0 || somaMin >= W) return partes.map(() => W / partes.length);
    const f = (W - somaMin) / somaGrande;
    return w.map((x, i) => (peq[i] ? MIN : x * f));
  }
  function zig(x) {
    const pts = []; let k = 0;
    for (let y = 0; y <= NH; y += 10) { pts.push([+(x + (k % 2 ? 3 : -3)).toFixed(1), y]); k++; }
    return pts;
  }
  const poli = (pts) => pts.map((p) => p[0] + ' ' + p[1]).join(' L');

  function notaArte() {
    const cantos = [[68, 70], [652, 70], [68, 230], [652, 230]].map((c) =>
      '<g><circle cx="' + c[0] + '" cy="' + c[1] + '" r="30" fill="#234F5E"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="24" fill="none" stroke="#F5E2DB" stroke-width="1.6" stroke-dasharray="4 4"/>' +
      '<text x="' + c[0] + '" y="' + (c[1] + 11) + '" text-anchor="middle" font-size="31" font-weight="800" fill="#F5E2DB">$</text></g>').join('');
    return '<defs>' +
      '<pattern id="nota-pontos" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1.7" fill="#42788C" opacity=".24"/></pattern>' +
      '<clipPath id="nota-contorno"><rect width="' + NW + '" height="' + NH + '" rx="20"/></clipPath>' +
      '<clipPath id="nota-oval"><ellipse cx="360" cy="146" rx="86" ry="104"/></clipPath>' +
      '<g id="nota-fundo"><rect width="' + NW + '" height="' + NH + '" fill="#D6E8E6"/><rect width="' + NW + '" height="' + NH + '" fill="url(#nota-pontos)"/>' +
      '<path d="M0 74 C120 30 240 118 360 74 S600 30 720 74" fill="none" stroke="#42788C" stroke-opacity=".16" stroke-width="12"/>' +
      '<path d="M0 226 C120 270 240 182 360 226 S600 270 720 226" fill="none" stroke="#42788C" stroke-opacity=".16" stroke-width="12"/>' +
      '<rect x="14" y="14" width="692" height="272" rx="12" fill="none" stroke="#234F5E" stroke-width="3"/>' +
      '<rect x="26" y="26" width="668" height="248" rx="8" fill="none" stroke="#42788C" stroke-width="1.8" stroke-dasharray="7 6"/></g>' +
      '<g id="nota-frente">' + cantos +
      '<text x="183" y="140" text-anchor="middle" font-size="23" font-weight="800" letter-spacing="2.5" fill="#234F5E">HACKLAB</text>' +
      '<text x="183" y="166" text-anchor="middle" font-size="15" font-weight="700" letter-spacing="3.5" fill="#B04A14">GLINA 2026</text>' +
      '<text x="537" y="140" text-anchor="middle" font-size="23" font-weight="800" letter-spacing="2.5" fill="#234F5E">NOTA</text>' +
      '<text x="537" y="166" text-anchor="middle" font-size="15" font-weight="700" letter-spacing="3.5" fill="#B04A14">FICTÍCIA</text>' +
      '<text x="118" y="46" font-size="13" font-weight="700" fill="#234F5E" opacity=".8">HL 2026</text>' +
      '<text x="602" y="46" text-anchor="end" font-size="13" font-weight="700" fill="#234F5E" opacity=".8">Nº 0001</text>' +
      '<ellipse cx="360" cy="146" rx="92" ry="110" fill="#F5E2DB" stroke="#234F5E" stroke-width="4"/>' +
      '<ellipse cx="360" cy="146" rx="86" ry="104" fill="#DCEBEF"/>' +
      '<image href="assets/lina/rosto.webp" x="262" y="44" width="160" height="209" preserveAspectRatio="xMidYMid meet" clip-path="url(#nota-oval)"/>' +
      '<ellipse cx="360" cy="146" rx="80" ry="98" fill="none" stroke="#42788C" stroke-width="1.6" stroke-dasharray="5 5"/>' +
      '<text x="360" y="270" text-anchor="middle" font-size="12" font-weight="700" letter-spacing="2.2" fill="#234F5E" opacity=".85">ESTA NOTA É DE MENTIRINHA · NÃO VALE NADA</text>' +
      '</g></defs>';
  }

  function renderDestino(sim) {
    const d = sim.destinoDoDinheiroBRL, A = sim.entrada.aporteCentavos;
    const valores = { cotas: d.cotas, saldoResidual: d.saldoResidual, iof: d.iof, spread: d.spread, taxa: d.taxa, arredondamento: d.arredondamento, naoEnviado: d.naoEnviado };
    const bloq = !!sim.resultado.bloqueio;
    const ativas = PARTES.filter((p) => valores[p.k] > 0).map((p) => Object.assign({ v: valores[p.k] }, p));
    const ws = larguras(ativas, NW, MIN_FATIA);
    geo = []; let x = 0;
    ativas.forEach((p, i) => { geo.push({ k: p.k, x0: x, x1: x + ws[i], v: p.v }); x += ws[i]; });
    geo[geo.length - 1].x1 = NW;

    const cut = (i) => {
      const g = geo[i], ult = i === geo.length - 1;
      const esq = i === 0 ? [[0, 0], [0, NH]] : zig(g.x0);
      const dir = ult ? [[NW, NH], [NW, 0]] : zig(g.x1).slice().reverse();
      return { d: 'M' + poli(esq) + ' L' + poli(dir) + ' Z', bordaEsq: i === 0 ? null : 'M' + poli(esq), bordaDir: ult ? null : 'M' + poli(zig(g.x1)) };
    };
    const resumo = ativas.map((p) => p.nome + ' ' + pctDe(p.v, A)).join(', ');
    const fatias = geo.map((g, i) => {
      const p = parteDe(g.k), c = cut(i);
      return '<g class="fatia" data-parte="' + g.k + '"><g clip-path="url(#corte-' + i + ')"><g clip-path="url(#nota-contorno)"><use href="#nota-fundo"/><rect width="' + NW + '" height="' + NH + '" fill="' + p.cor + '" opacity=".6"/><use href="#nota-frente"/></g>' +
        (c.bordaEsq ? '<path class="corte" d="' + c.bordaEsq + '"/>' : '') + (c.bordaDir ? '<path class="corte" d="' + c.bordaDir + '"/>' : '') + '</g></g>';
    }).join('');
    const clips = geo.map((g, i) => '<clipPath id="corte-' + i + '"><path d="' + cut(i).d + '"/></clipPath>').join('');
    const hits = geo.map((g) => { const p = parteDe(g.k); return '<rect class="hit" data-parte="' + g.k + '" x="' + g.x0.toFixed(1) + '" y="-' + LIFT + '" width="' + (g.x1 - g.x0).toFixed(1) + '" height="' + (NH + LIFT) + '" fill="transparent" tabindex="0" role="button" aria-pressed="false" aria-label="' + p.nome + ': ' + brl(g.v) + ', ' + pctDe(g.v, A) + ' do aporte"/>'; }).join('');

    const legenda = PARTES.map((p) => {
      const v = valores[p.k], on = v > 0;
      return '<li><button type="button" class="lg-btn" data-parte="' + p.k + '" aria-pressed="false"' + (on ? '' : ' disabled') + '><span class="sw" style="background:' + p.cor + '" aria-hidden="true"></span><span class="lg-nome">' + p.nome +
        '</span><span class="lg-val">' + brl(Math.max(v, 0)) + '</span><span class="lg-pct">' + pctDe(Math.max(v, 0), A) + '</span></button></li>';
    }).filter((_, i) => { const k = PARTES[i].k; return bloq ? k === 'naoEnviado' : k !== 'naoEnviado' && (k !== 'arredondamento' || valores.arredondamento !== 0); }).join('');

    let alerta = '';
    if (acimaDoLimite(sim)) {
      alerta = '<div class="alerta" role="alert">' + linaImg('alerta', 'alerta-lina', '') + '<p><strong>Atenção: os custos passaram do seu limite.</strong> ' +
        'Eles somam ' + pct(sim.custosBRL.totalBp) + ' do que você enviou, e o limite era ' + pct(state.limiteBp) + '. ' +
        'Só a taxa fixa da estrutura pesa ' + pctDe(sim.custosBRL.taxa, A) + ' do seu aporte: ela é a mesma para quem investe pouco ou muito, então pesa mais em aportes menores.</p></div>';
    }

    $('#destino').innerHTML = '<h2 class="h-peq">' + (bloq ? 'O seu dinheiro não saiu do lugar' : 'Para onde foi o seu dinheiro?') + '</h2>' +
      '<p class="sub sub-peq">' + (bloq ? 'Como a operação não foi feita, a nota continua inteira com você. <strong>Passe o mouse, toque ou use a tecla Tab</strong> para ver o porquê.'
        : 'Imagine seu aporte como uma nota. Cada fatia é um destino. <strong>Passe o mouse, toque ou use a tecla Tab</strong> para levantar uma fatia.') + '</p>' +
      '<div class="nota-wrap" id="nota-wrap"><div class="balao-nota" id="nota-balao" aria-hidden="true"></div>' +
      '<svg id="nota" class="nota" viewBox="0 -24 ' + NW + ' ' + (NH + 24) + '" role="group" aria-label="Nota de dólar fictícia dividida em fatias. Aporte de ' + brl(A) + ': ' + resumo + '.">' +
      notaArte().replace('<defs>', '<defs>' + clips) + fatias + hits + '</svg></div>' +
      '<div class="nota-legenda" id="nota-legenda" role="status" aria-live="polite"></div>' +
      '<ul class="legenda">' + legenda + '</ul>' +
      '<p class="peq nota-rodape">Os valores em reais usam o dólar sem spread, para os pedaços somarem exatamente o que você enviou. As fatias pequenas aparecem engrossadas na nota para dar para tocar: os números ao lado são os reais.</p>' + alerta;
    if (state.parte.k && !geo.some((g) => g.k === state.parte.k)) state.parte = { k: null, fixa: false };
    aplicaParte();
  }

  function aplicaParte() {
    const k = state.parte.k, fixa = state.parte.fixa;
    $$('#destino [data-parte]').forEach((el) => {
      const on = el.dataset.parte === k;
      el.classList.toggle('ativa', on);
      if (el.matches('.hit, .lg-btn')) el.setAttribute('aria-pressed', String(on && fixa));
    });
    const nota = $('#nota'); if (nota) nota.classList.toggle('tem-ativa', !!k);
    const balao = $('#nota-balao'), leg = $('#nota-legenda');
    if (!balao || !leg || !ultima) return;
    if (!k) {
      balao.classList.remove('on');
      leg.innerHTML = '<div class="leg-vazia">' + linaImg('explicando', 'leg-lina', '') + '<p>Escolha uma fatia da nota ou um item da lista. Eu te conto de onde ela vem.</p></div>';
      return;
    }
    const p = parteDe(k), g = geo.find((x) => x.k === k), A = ultima.entrada.aporteCentavos;
    balao.innerHTML = '<strong>' + p.nome + '</strong> ' + brl(g.v) + ' · ' + pctDe(g.v, A);
    balao.classList.add('on');
    const larg = $('#nota-wrap').clientWidth, bw = balao.offsetWidth;
    const centro = ((g.x0 + g.x1) / 2 / NW) * larg;
    const cx = Math.min(Math.max(centro, bw / 2 + 4), larg - bw / 2 - 4);   // o balão nunca sai da tela
    balao.style.left = cx + 'px';
    balao.style.setProperty('--seta', Math.round(centro - (cx - bw / 2)) + 'px');
    leg.innerHTML = '<div class="leg-ativa" style="--cor:' + p.cor + '"><span class="leg-etiqueta ' + (p.meu ? 'meu' : 'custo') + '">' + (p.meu ? 'É seu' : 'Custo') + '</span>' +
      '<h3>' + p.nome + ' · ' + brl(g.v) + ' <small>(' + pctDe(g.v, A) + ' do aporte)</small></h3><p>' + descParte(k, ultima) + '</p></div>';
  }

  function setParte(k, fixa) {
    state.parte = { k: k, fixa: !!fixa && !!k };
    if (k) largarExplicacao();   // a fatia da nota tem prioridade: a Lina passa a falar dela
    aplicaParte();
    atualizaGuia();
  }
  function ligarNota() {
    const raiz = $('#destino');
    raiz.addEventListener('mouseover', (e) => {
      const el = e.target.closest('.hit, .lg-btn:not([disabled])');
      if (el && !state.parte.fixa) setParte(el.dataset.parte, false);
    });
    raiz.addEventListener('mouseout', (e) => {
      if (state.parte.fixa) return;
      const para = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.hit, .lg-btn') : null;
      if (!para) setParte(null, false);
    });
    raiz.addEventListener('focusin', (e) => {
      const el = e.target.closest('.hit, .lg-btn'); if (el && !state.parte.fixa) setParte(el.dataset.parte, false);
    });
    raiz.addEventListener('focusout', (e) => {
      if (!state.parte.fixa && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.hit, .lg-btn'))) setParte(null, false);
    });
    raiz.addEventListener('click', (e) => {
      const el = e.target.closest('.hit, .lg-btn:not([disabled])'); if (!el) return;
      const k = el.dataset.parte;
      if (state.parte.fixa && state.parte.k === k) setParte(null, false); else setParte(k, true);
    });
    raiz.addEventListener('keydown', (e) => {
      const el = e.target.closest('.hit');
      if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
      else if (e.key === 'Escape') setParte(null, false);
    });
  }

  // ------------------------------------------------------------- 2. passos
  function explicaPasso(p, sim) {
    const cen = sim.cenario, r = sim.resultado, c = sim.custosBRL;
    switch (p.id) {
      case 'aporte': return 'Esse é o valor que sai da sua conta. É a única informação que você precisa dar.';
      case 'iof': return 'É um imposto sobre a operação de câmbio. Aqui simulamos ' + pct(sim.parametros.iofBp) + ', e ele é tirado <strong>antes</strong> de trocar por dólar.';
      case 'cambio': return 'Você troca reais por dólares. O dólar do dia está a ' + dol(cen.cotacaoX10000) + ', mas a corretora vende um pouco mais caro, a ' + dol(r.cambioEfetivoX10000) + '. ' +
        'Essa diferença é o lucro da corretora, chamado <strong>spread</strong> (' + pct(cen.spreadBp) + '), e custou ' + brl(c.spread) + ' do seu dinheiro. ' +
        'Contando também o imposto, cada dólar comprado custou <strong>' + dol(r.custoEfetivoPorUsdX10000) + '</strong>: é o custo efetivo por dólar.';
      case 'taxa': return 'É a taxa da estrutura que guarda e organiza o seu investimento. É um valor <strong>fixo em dólar</strong>: não depende de quanto você investe.';
      case 'cotas': return 'Cota é um pedacinho do investimento, como uma ficha. Neste exemplo cada uma custa ' + usd(sim.parametros.precoCotaUsdCentavos) + ' e só existe inteira. ' +
        (r.viavel ? 'Por isso entram ' + cotasTxt(r.cotas) + '. O que não completa uma cota (' + usd(r.saldoResidualUsdCentavos) + ') é o seu troco: fica na sua conta em dólar, não é custo.' : 'Com o que sobrou, não dá para completar nenhuma cota.');
      default: return '';
    }
  }

  function renderPassos(sim) {
    const A = sim.entrada.aporteCentavos, c = sim.custosBRL;
    const restante = [A, A - c.iof, A - c.iof - c.spread, A - c.iof - c.spread - c.taxa, A - c.iof - c.spread - c.taxa];
    $('#abas').innerHTML = E.CENARIOS.map((cn) => '<button type="button" class="aba" data-cen="' + cn.id + '" aria-pressed="' + (cn.id === state.cenarioId) + '">' +
      '<span class="aba-id">' + cn.id + '</span><span class="aba-txt"><strong>' + cn.nome + '</strong><small>' + cn.descricao + '</small></span></button>').join('');
    if (sim.resultado.bloqueio) {
      const b = sim.resultado.bloqueio, r = sim.resultado;
      $('#passos').innerHTML = '<li class="passo cartao passo-bloq"><div class="passo-n" aria-hidden="true">!</div><div class="passo-c"><h3>Operação bloqueada: nada é cobrado</h3>' +
        '<p class="explica">' + porQueBloqueou(sim) + ' Por isso a operação não é feita, e o valor continua inteiro com você.</p>' +
        '<p class="explica"><strong>Conta de teste (não executada):</strong> ' + brl(A) + ' − IOF simulado de ' + brl(sim.passos[1].custo.valor) + ' = ' + brl(r.brlLiquidoAposIofCentavos) +
        ', que viram ' + usd(r.usdConvertidoCentavos) + ' a ' + dol(r.cambioEfetivoX10000) + ' por dólar. Para pagar a taxa fixa (' + usd(sim.cenario.taxaUsdCentavos) + ') e 1 cota (' + usd(sim.parametros.precoCotaUsdCentavos) +
        ') seriam precisos ' + usd(b.usdNecessarioCentavos) + ': faltam ' + usd(b.usdFaltaCentavos) + '.</p>' +
        '<p class="pill-custo">Mínimo neste cenário: <strong>' + brl(minimo()) + '</strong></p></div></li>';
      $('#bases').innerHTML = '';
      return;
    }
    const cen = sim.cenario, iofBp = sim.parametros.iofBp;
    $('#bases').innerHTML = '<details class="conta bases"><summary>Por que o custo deu ' + pct(c.totalBp) + ', e não ' + pct(iofBp + cen.spreadBp) + '?</summary>' +
      '<p>Porque cada percentual tem uma <strong>base diferente</strong>, e percentuais de bases diferentes não se somam.</p><ul class="lista">' +
      '<li>O IOF simulado é ' + pct(iofBp) + ' do <strong>aporte</strong>: ' + brl(c.iof) + '.</li>' +
      '<li>O spread é ' + pct(cen.spreadBp) + ' sobre a <strong>cotação</strong>, e pesa sobre o que sobrou depois do IOF: ' + brl(c.spread) + '.</li>' +
      '<li>A taxa da estrutura nem é percentual: é um valor <strong>fixo em dólar</strong>, ' + usd(cen.taxaUsdCentavos) + ' (' + brl(c.taxa) + ').</li></ul>' +
      '<p>Por isso somamos os <strong>valores em reais</strong>: ' + brl(c.iof) + ' + ' + brl(c.spread) + ' + ' + brl(c.taxa) + (c.arredondamento > 0 ? ' + ' + brl(c.arredondamento) + ' de centavos' : '') +
      ' = ' + brl(c.total) + ', que é ' + pct(c.totalBp) + ' de ' + brl(A) + '.</p></details>';
    $('#passos').innerHTML = sim.passos.map((p, i) => {
      const custo = p.custo ? '<p class="pill-custo">Ficou pelo caminho: <strong>' + fmtMoeda(p.custo.moeda, p.custo.valor) + '</strong>' +
        (p.id === 'cambio' ? ' <span class="peq">(em reais, sem spread)</span>' : '') + '</p>' : '';
      const ainda = '<div class="ainda"><div class="ainda-trilho" aria-hidden="true"><div class="ainda-barra" style="width:' + Math.max(0, (restante[i] * 100) / A).toFixed(2) + '%"></div></div>' +
        '<p class="peq">Ainda é seu, em reais sem spread: <strong>' + brl(restante[i]) + '</strong> (' + pctDe(restante[i], A) + ')</p></div>';
      const fluxo = p.id === 'aporte'
        ? '<p class="fluxo"><span class="valor valor-g">' + brl(p.depois.valor) + '</span></p>'
        : '<p class="fluxo"><span class="valor">' + fmtMoeda(p.antes.moeda, p.antes.valor) + '</span><span class="seta" aria-label="vira">→</span><span class="valor valor-g">' + fmtMoeda(p.depois.moeda, p.depois.valor) + '</span></p>';
      return '<li class="passo cartao"><div class="passo-n" aria-hidden="true">' + (i + 1) + '</div><div class="passo-c"><h3>' + p.titulo + '</h3>' +
        fluxo + '<p class="explica">' + explicaPasso(p, sim) + '</p>' + custo + ainda +
        '<details class="conta"><summary>Ver a conta</summary><p class="mono">' + p.formula + '</p></details></div></li>';
    }).join('');
  }

  // ------------------------------------------------------------- 3. cenários
  const regiao = (rotulo, html) => '<div class="rolagem" role="region" tabindex="0" aria-label="' + rotulo + '">' + html + '</div>';
  function renderComparacao(sims) {
    const melhor = Math.max.apply(null, sims.map((s) => s.resultado.cotas));
    const cab = sims.map((s) => '<th scope="col">' + s.cenario.id + ' · ' + s.cenario.nome + (s.cenario.id === state.cenarioId ? ' <span class="peq">(em exibição)</span>' : '') + '</th>').join('');
    const linha = (rot, f, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + rot + '</th>' + sims.map((s) => '<td>' + f(s) + '</td>').join('') + '</tr>';
    const nb = (f) => (s) => (s.resultado.bloqueio ? '<span class="peq">não executado</span>' : f(s));
    const tabela = regiao('Tabela de comparação dos cenários, role para os lados se precisar', '<table class="tab"><caption class="sr">Comparação dos três cenários para o mesmo aporte de ' + brl(state.centavos) + '</caption>' +
      '<thead><tr><th scope="col">Para o aporte de ' + brl(state.centavos) + '</th>' + cab + '</tr></thead><tbody>' +
      linha('Preço do dólar no dia', (s) => dol(s.cenario.cotacaoX10000)) +
      linha('Margem da corretora (spread)', (s) => pct(s.cenario.spreadBp)) +
      linha('Preço que você paga por dólar', (s) => dol(s.resultado.cambioEfetivoX10000)) +
      linha('Taxa da estrutura', (s) => usd(s.cenario.taxaUsdCentavos)) +
      linha('IOF simulado', nb((s) => brl(s.custosBRL.iof))) +
      linha('Dólares comprados', nb((s) => usd(s.resultado.usdConvertidoCentavos))) +
      linha('Custo efetivo por dólar <span class="peq">(câmbio + IOF)</span>', nb((s) => dol(s.resultado.custoEfetivoPorUsdX10000))) +
      linha('Dólares depois da taxa', nb((s) => usd(s.resultado.usdAposTaxaCentavos))) +
      linha('Cotas recebidas', (s) => (s.resultado.bloqueio ? '<strong>bloqueado</strong> <span class="peq">(mínimo ' + brl(E.aporteMinimo(cenario(s.cenario.id))) + ')</span>' : '<strong>' + s.resultado.cotas + '</strong>') + (s.resultado.cotas === melhor && melhor > 0 && sims.some((x) => x.resultado.cotas !== melhor) ? ' <span class="selo-mini">mais cotas</span>' : ''), 'dest') +
      linha('Troco em dólar', nb((s) => usd(s.resultado.saldoResidualUsdCentavos))) +
      linha('Custo total', (s) => (s.resultado.bloqueio ? 'R$ 0,00 <span class="peq">(nada cobrado)</span>' : brl(s.custosBRL.total) + ' <span class="peq">(' + pct(s.custosBRL.totalBp) + ')</span>')) +
      '</tbody></table>');

    const max = Math.max(1, melhor);
    const barras = '<div class="cbarras" role="img" aria-label="Cotas por cenário: ' + sims.map((s) => s.cenario.id + ' ' + s.resultado.cotas).join(', ') + '">' +
      sims.map((s) => '<div class="cb"><span class="cb-rot">' + s.cenario.id + '</span><div class="cb-trilho"><div class="cb-barra' + (s.resultado.cotas === melhor ? ' cb-melhor' : '') + '" style="width:' + ((s.resultado.cotas * 100) / max).toFixed(1) + '%"></div></div><span class="cb-num">' + cotasTxt(s.resultado.cotas) + '</span></div>').join('') + '</div>';

    const base = sims[0];
    const mudou = sims.slice(1).map((s) => {
      const itens = [];
      if (s.cenario.cotacaoX10000 !== base.cenario.cotacaoX10000) itens.push('o dólar do dia foi de ' + dol(base.cenario.cotacaoX10000) + ' para ' + dol(s.cenario.cotacaoX10000) + ': os mesmos reais compram ' + usd(s.resultado.usdConvertidoCentavos) + ' em vez de ' + usd(base.resultado.usdConvertidoCentavos));
      if (s.cenario.spreadBp !== base.cenario.spreadBp) itens.push('a margem da corretora (spread) foi de ' + pct(base.cenario.spreadBp) + ' para ' + pct(s.cenario.spreadBp));
      if (s.cenario.taxaUsdCentavos !== base.cenario.taxaUsdCentavos) itens.push('a taxa da estrutura foi de ' + usd(base.cenario.taxaUsdCentavos) + ' para ' + usd(s.cenario.taxaUsdCentavos));
      const dif = s.resultado.cotas - base.resultado.cotas;
      const res = dif === 0 ? 'Mesmo número de cotas.' : (dif > 0 ? 'Resultado: ' + plural(dif, 'cota a mais', 'cotas a mais') : 'Resultado: ' + plural(-dif, 'cota a menos', 'cotas a menos')) + ' que no cenário A.';
      return '<li><strong>' + s.cenario.id + ' · ' + s.cenario.nome + ':</strong> ' + itens.join('; ') + '. ' + res + '</li>';
    }).join('');
    $('#comparacao').innerHTML = tabela + barras + '<h3>O que mudou em relação ao cenário A</h3><ul class="lista">' + mudou + '</ul>';
  }

  function renderTresAportes() {
    const cen = cenario(state.cenarioId);
    const linhas = APORTES_EXEMPLO.map((a) => {
      const s = E.simular(a, cen);
      return '<tr><th scope="row">' + brl(a) + '</th><td><strong>' + (s.resultado.bloqueio ? 'bloqueado' : s.resultado.cotas) + '</strong></td><td>' + brl(s.custosBRL.total) + '</td><td>' + pct(s.custosBRL.totalBp) +
        '</td><td>' + pctDe(s.custosBRL.taxa, a) + '</td><td><button type="button" class="btn btn-mini" data-recibo="' + a + '" aria-label="Ver o recibo explicado de ' + brl(a) + '">Ver recibo</button></td></tr>';
    }).join('');
    $('#tres-aportes').innerHTML = '<p class="sub">Cenário ' + cen.id + ' · ' + cen.nome + '. A taxa de ' + usd(cen.taxaUsdCentavos) + ' é a mesma nos três aportes. Cada um tem o seu recibo explicado: use <strong>Ver recibo</strong>.</p>' +
      regiao('Tabela de três aportes, role para os lados se precisar', '<table class="tab"><thead><tr><th scope="col">Aporte</th><th scope="col">Cotas</th><th scope="col">Custo total</th><th scope="col">Custo / aporte</th><th scope="col">Só a taxa fixa / aporte</th><th scope="col">Recibo</th></tr></thead><tbody>' + linhas + '</tbody></table>') +
      '<p class="peq">Repare: quanto menor o aporte, mais a taxa fixa pesa.</p>';
  }

  // ------------------------------------------------------------- 4. recibo
  let reciboFalas = [];   // texto do recibo, linha por linha, para a leitura em voz alta
  function renderRecibo(sim) {
    const r = sim.resultado, c = sim.custosBRL, d = sim.destinoDoDinheiroBRL, A = sim.entrada.aporteCentavos, cen = sim.cenario, P = sim.parametros;
    pararLeitura();
    reciboFalas = [];
    // Cada linha tem nome, valor com moeda e UMA frase da Lina.
    const linha = (rot, val, frase, cls) => {
      reciboFalas.push(rot + ': ' + val.replace(/<[^>]+>/g, '').replace('−', 'menos') + '. ' + frase.replace(/<[^>]+>/g, ''));
      return '<li class="rl ' + (cls || '') + '"><div class="rl-topo"><span class="rl-rot">' + rot + '</span><span class="rl-val">' + val + '</span></div><p class="rl-frase">' + AVATAR_P + '<span>' + frase + '</span></p></li>';
    };
    let itens, conta, fala;
    if (r.bloqueio) {
      fala = 'Oi, eu sou a Lina! Desta vez a operação não foi feita. Eu te explico por quê.';
      itens = [
        linha('Você informou', brl(A), 'É o valor que você pensou em investir, em reais.'),
        linha('Mínimo neste cenário', brl(minimo()), porQueBloqueou(sim).replace(/\.$/, '') + ', então a operação é bloqueada.'),
        linha('Custo cobrado', '<strong>R$ 0,00</strong>', 'Como a operação não foi feita, nenhum imposto, spread ou taxa foi cobrado.', 'rl-total'),
        linha('Continua com você', '<strong>' + brl(A) + '</strong>', 'O valor inteiro fica na sua conta, em reais.', 'rl-ok'),
      ];
      conta = '<strong>Conferência:</strong> ' + brl(A) + ' informados = ' + brl(A) + ' que continuam com você ✓';
    } else {
      fala = 'Oi, eu sou a Lina! Vou te contar o caminho do seu dinheiro, linha por linha.';
      itens = [
        linha('Você enviou', brl(A), 'É o valor que saiu da sua conta, em reais, antes de qualquer custo.'),
        linha('IOF simulado', '− ' + brl(c.iof), 'Imposto de exemplo de ' + pct(P.iofBp) + ' do que você enviou: sobram ' + brl(r.brlLiquidoAposIofCentavos) + ' para trocar.'),
        linha('Virou dólar', usd(r.usdConvertidoCentavos), 'O dólar do dia era ' + dol(cen.cotacaoX10000) + ', mas a corretora vende a ' + dol(r.cambioEfetivoX10000) + ': essa margem (spread) custou ' + brl(c.spread) + '.'),
        linha('Taxa da estrutura', '− ' + usd(cen.taxaUsdCentavos), 'Valor fixo em dólar, igual para qualquer aporte, e depois dele sobram ' + usd(r.usdAposTaxaCentavos) + '.'),
        linha('Preço de cada cota', usd(P.precoCotaUsdCentavos), 'Cota é um pedacinho do investimento; aqui, cada uma custa ' + usd(P.precoCotaUsdCentavos) + '.'),
        linha('Suas cotas', '<strong>' + cotasTxt(r.cotas) + '</strong>', usd(r.usdAposTaxaCentavos) + ' ÷ ' + usd(P.precoCotaUsdCentavos) + ' = ' + cotasTxt(r.cotas) + ' inteiras, que valem ' + usd(r.valorCotasUsdCentavos) + '.', 'rl-ok'),
        linha('Troco', usd(r.saldoResidualUsdCentavos), 'O que não completa uma cota é seu: fica na sua conta em dólar, e não é custo.', 'rl-ok'),
        linha('Custo total', '<strong>' + brl(c.total) + '</strong>', 'IOF ' + brl(c.iof) + ' + margem da corretora ' + brl(c.spread) + ' + taxa ' + brl(c.taxa) + (c.arredondamento > 0 ? ' + ' + brl(c.arredondamento) + ' de centavos' : '') + ', ou ' + pct(c.totalBp) + ' do que você enviou.', 'rl-total'),
      ];
      conta = '<strong>Conferência:</strong> ' + brl(A) + ' = ' + brl(c.total) + ' de custos + ' + brl(d.cotas) + ' em cotas + ' + brl(d.saldoResidual) + ' de troco' +
        (c.arredondamento < 0 ? ' − ' + brl(-c.arredondamento) + ' de centavos' : '') + (sim.conferencia.ok ? ' ✓' : ' ✗') + ' <span class="peq">(dólares convertidos pelo dólar do dia, ' + dol(cen.cotacaoX10000) + ')</span>';
    }
    $('#recibo-corpo').innerHTML = '<article id="recibo-card" class="recibo" aria-label="Recibo de simulação"><div class="toldo toldo-recibo" aria-hidden="true"></div><div class="carimbo" aria-hidden="true">FICTÍCIO</div>' +
      '<header class="recibo-topo">' + AVATAR + '<div><p class="recibo-t">Recibo de simulação <span class="selo-mini" data-cen="' + cen.id + '">Cenário ' + cen.id + '</span></p><p class="peq">' + (r.bloqueio ? '<strong>Operação bloqueada</strong> · ' : '') + 'Cenário ' + cen.id + ' · dólar do dia ' + dol(cen.cotacaoX10000) + ' · margem ' + pct(cen.spreadBp) + ' · taxa ' + usd(cen.taxaUsdCentavos) + '</p></div></header>' +
      '<p class="lina-fala' + (explicaCenario(cen) && !r.bloqueio ? ' rec-cenario' : '') + '">' + (explicaCenario(cen) && !r.bloqueio ? explicaCenario(cen, true) : fala) + '</p>' +
      '<ul class="rl-lista">' + itens.join('') + '</ul>' +
      '<p class="rec-conta ' + (sim.conferencia.ok ? 'ok' : 'erro-conta') + '">' + conta + '</p>' +
      '<footer class="rec-rodape"><span>Código de conferência: <strong class="mono">' + E.codigoRecibo(sim) + '</strong></span><span class="peq">Tabela de parâmetros v' + P.versaoTabela + ' · mesma entrada, mesmo código · dados fictícios</span></footer></article>';
    renderQuiz(sim);
  }

  // Leitura em voz alta (para quem prefere ouvir). Usa a voz do próprio navegador; se não houver, o botão nem aparece.
  const podeFalar = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  function pararLeitura() {
    if (!podeFalar) return;
    window.speechSynthesis.cancel();
    const b = $('#btn-ouvir'); if (b) { b.textContent = 'Ouvir o recibo'; b.setAttribute('aria-pressed', 'false'); }
  }
  function ouvirRecibo() {
    if (!podeFalar) return;
    const b = $('#btn-ouvir');
    if (b.getAttribute('aria-pressed') === 'true') { pararLeitura(); return; }
    pararVoz();
    const u = new window.SpeechSynthesisUtterance('Recibo de simulação, com dados fictícios. ' + reciboFalas.join(' '));
    u.lang = 'pt-BR'; u.rate = 0.95;
    u.onend = u.onerror = () => { b.textContent = 'Ouvir o recibo'; b.setAttribute('aria-pressed', 'false'); };
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    b.textContent = 'Parar a leitura'; b.setAttribute('aria-pressed', 'true');
  }

  // Dublagem da Lina: um áudio por vez, só quando a pessoa liga o som. Sem o arquivo, não toca nada (silencioso).
  // Ícones desenhados (não usamos emoji de alto-falante: em algumas fontes ele renderiza torto).
  const ICONE_SOM_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line></svg>';
  const ICONE_SOM_ON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M18.5 5.5a9 9 0 0 1 0 13"></path></svg>';
  let vozAtual = null, vozTimer = null;
  function pararVoz() {
    clearTimeout(vozTimer); vozTimer = null;
    if (vozAtual) { vozAtual.pause(); vozAtual = null; }
  }
  function tocarVoz(chave) {
    if (!state.vozLigada || !chave) return;
    if (vozAtual) { vozAtual.pause(); vozAtual = null; }
    const au = new Audio('assets/voz/' + chave + '.mp3');
    au.addEventListener('ended', () => { if (vozAtual === au) vozAtual = null; });
    au.addEventListener('error', () => { if (vozAtual === au) vozAtual = null; });   // arquivo ausente: toca nada
    vozAtual = au;
    au.play().catch(() => { if (vozAtual === au) vozAtual = null; });
  }
  function agendarVoz(chave) {
    clearTimeout(vozTimer); vozTimer = null;
    if (!state.vozLigada) return;
    if (!chave) { pararVoz(); return; }
    vozTimer = setTimeout(() => tocarVoz(chave), 600);   // meio segundo de espera antes de falar
  }
  function alternarVoz() {
    state.vozLigada = !state.vozLigada;
    const b = $('#guia-som');
    if (b) {
      b.setAttribute('aria-pressed', String(state.vozLigada));
      b.innerHTML = state.vozLigada ? ICONE_SOM_ON : ICONE_SOM_OFF;
      b.setAttribute('aria-label', state.vozLigada ? 'Desligar a voz da Lina' : 'Ouvir a Lina em voz alta');
    }
    if (!state.vozLigada) pararVoz();
    else { guia.ultimaChave = undefined; atualizaGuia(); }   // ao ligar, fala a etapa que já está na tela
  }

  // Miniquiz "Entendeu?": as duas perguntas do teste com pessoa leiga (quanto custou e por que essa quantidade de cotas).
  function renderQuiz(sim) {
    const el = $('#quiz'); if (!el) return;
    const r = sim.resultado, c = sim.custosBRL, P = sim.parametros;
    if (r.bloqueio) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    const cod = E.codigoRecibo(sim);
    if (state.quiz.chave !== cod) state.quiz = { chave: cod, r: [null, null] };
    const perguntas = [
      { q: 'Quanto ficou pelo caminho em custos?', ops: [
        [brl(c.iof), false, 'Esse é só o IOF simulado. Faltou somar o spread e a taxa: veja a linha “Custo total”.'],
        [brl(c.total), true, 'Isso! É a soma de IOF, spread e taxa: a linha “Custo total” do recibo.'],
        ['R$ 0,00', false, 'Houve custos, sim. Veja a linha “Custo total” do recibo.']] },
      { q: 'Por que você recebeu ' + cotasTxt(r.cotas) + '?', ops: [
        ['Porque, depois dos custos, sobraram ' + usd(r.usdAposTaxaCentavos) + ' e cada cota custa ' + usd(P.precoCotaUsdCentavos) + '.', true, 'Isso! ' + usd(r.usdAposTaxaCentavos) + ' ÷ ' + usd(P.precoCotaUsdCentavos) + ' dá ' + cotasTxt(r.cotas) + ', e só existe cota inteira.'],
        ['Porque ' + brl(sim.entrada.aporteCentavos) + ' dividido pelo dólar de ' + dol(sim.cenario.cotacaoX10000) + ' dá esse número.', false, 'Quase: essa conta esquece o IOF, o spread e a taxa. Veja as linhas “Virou dólar” e “Preço de cada cota”.'],
        ['Porque a corretora escolhe quantas cotas entregar.', false, 'Ninguém escolhe: é conta. Veja a linha “Preço de cada cota”.']] },
    ];
    const resp = state.quiz.r;
    const blocos = perguntas.map((pg, i) => {
      const esc = resp[i];
      const ops = pg.ops.map((o, j) => '<button type="button" class="quiz-op' + (esc === j ? (o[1] ? ' certa' : ' errada') : '') + '" data-quiz="' + i + ':' + j + '" aria-pressed="' + (esc === j) + '">' + o[0] + '</button>').join('');
      const fb = esc === null ? '' : '<p class="quiz-fb ' + (pg.ops[esc][1] ? 'ok' : 'nao') + '">' + AVATAR_P + '<span>' + pg.ops[esc][2] + '</span></p>';
      return '<div class="quiz-p" role="group" aria-labelledby="quiz-q' + i + '"><p class="quiz-q" id="quiz-q' + i + '">' + (i + 1) + '. ' + pg.q + '</p><div class="quiz-ops">' + ops + '</div><div aria-live="polite">' + fb + '</div></div>';
    }).join('');
    const feitas = resp.filter((x) => x !== null).length, certas = resp.filter((x, i) => x !== null && perguntas[i].ops[x][1]).length;
    const placar = feitas === 2 ? '<p class="quiz-placar" role="status">' + (certas === 2 ? 'Você acertou as 2: o recibo ficou claro!' : 'Você acertou ' + certas + ' de 2. Releia a linha indicada e tente de novo.') + '</p>' : '';
    el.innerHTML = '<h3>Entendeu? Duas perguntas rápidas</h3><p class="peq">Não vale nota. É só para você conferir se o recibo ficou claro.</p>' + blocos + placar;
  }

  // ------------------------------------------------------------- 5. resgate
  function renderResgate(sim) {
    const el = $('#resgate-corpo');
    if (!sim.resultado.viavel) { el.innerHTML = '<p class="vazio">Sem cotas para resgatar neste aporte. Aumente o valor para ver o caminho de volta.</p>'; return; }
    const max = sim.resultado.cotas;
    if (state.cotasResgate === null || state.cotasResgate > max || state.cotasResgate < 1) state.cotasResgate = max;
    el.innerHTML = '<div class="resgate cartao"><label for="rg">Quantas cotas você quer resgatar? <output id="rg-n">' + state.cotasResgate + '</output> de ' + max + '</label>' +
      '<input id="rg" type="range" min="1" max="' + max + '" step="1" value="' + state.cotasResgate + '">' +
      '<div id="rg-saida" aria-live="polite"></div>' +
      '<div class="premissas"><h3>Premissas didáticas do resgate</h3><ul class="lista"><li>Resgate no mesmo dia, na mesma cotação de tela do cenário em exibição.</li>' +
      '<li>Taxa fixa de ' + usd(E.PARAMETROS.resgateTaxaUsdCentavos) + ' na saída. Se você resgatar tudo, o troco em dólar também volta.</li>' +
      '<li>A corretora compra o dólar de você a cotação × (1 − spread). Sem IOF na volta.</li>' +
      '<li>São decisões do nosso time, publicadas em <span class="mono">docs/parametros.md</span>. Não vêm do catálogo e não são regras reais.</li></ul></div></div>';
    atualizaResgate(sim);
  }
  function atualizaResgate(sim) {
    const saida = $('#rg-saida');
    if (!saida) return;
    const n = state.cotasResgate, max = sim.resultado.cotas, cen = cenario(state.cenarioId);
    const resid = n === max ? sim.resultado.saldoResidualUsdCentavos : 0;
    const rg = E.resgatar(n, resid, cen);
    $('#rg-n').textContent = String(n);
    let extra = '';
    if (n === max) {
      const perdeu = sim.entrada.aporteCentavos - rg.brlRecebidoCentavos;
      extra = '<p class="rg-ida-volta">Ida e volta no mesmo dia: você enviou <strong>' + brl(sim.entrada.aporteCentavos) + '</strong> e recebe <strong>' + brl(rg.brlRecebidoCentavos) +
        '</strong>. A diferença de <strong>' + brl(perdeu) + '</strong> (' + pctDe(perdeu, sim.entrada.aporteCentavos) + ') é o custo de entrar e sair, mesmo sem o dólar mudar.</p>';
    }
    // Mesma linguagem visual do recibo: uma linha por passo, cada uma com valor e UMA frase da Lina.
    const linha = (rot, val, frase, cls) => '<li class="rl ' + (cls || '') + '"><div class="rl-topo"><span class="rl-rot">' + rot + '</span><span class="rl-val">' + val + '</span></div><p class="rl-frase">' + AVATAR_P + '<span>' + frase + '</span></p></li>';
    const itens = [
      linha('Valor das cotas', usd(rg.usdBrutoCentavos),
        cotasTxt(n) + ' × ' + usd(E.PARAMETROS.precoCotaUsdCentavos) + (resid ? ' + ' + usd(resid) + ' de troco que voltou junto' : '') + ' = ' + usd(rg.usdBrutoCentavos) + '.'),
      linha('Taxa de saída', '− ' + usd(rg.taxaUsdCentavos),
        'Taxa fixa cobrada para sair, em dólar' + (rg.taxaUsdCentavos < E.PARAMETROS.resgateTaxaUsdCentavos ? ' (aqui limitada ao valor que você tem)' : '') + '.'),
      linha('Fica em dólar', usd(rg.usdLiquidoCentavos),
        usd(rg.usdBrutoCentavos) + ' − ' + usd(rg.taxaUsdCentavos) + ' = ' + usd(rg.usdLiquidoCentavos) + '.', 'rl-ok'),
      linha('Câmbio de venda', dol(rg.cambioVendaX10000),
        'A corretora compra seu dólar a ' + dol(rg.cambioVendaX10000) + ', um pouco menos que o dólar do dia (' + dol(cen.cotacaoX10000) + '): essa diferença é a margem dela (spread).'),
      linha('Você recebe', '<strong>' + brl(rg.brlRecebidoCentavos) + '</strong>',
        usd(rg.usdLiquidoCentavos) + ' × ' + dol(rg.cambioVendaX10000) + ' = ' + brl(rg.brlRecebidoCentavos) + '.', 'rl-total'),
    ];
    saida.innerHTML = '<p class="rg-grande">Você recebe <strong>' + brl(rg.brlRecebidoCentavos) + '</strong></p>' + extra +
      '<ul class="rl-lista rl-lista-resgate">' + itens.join('') + '</ul>' +
      '<p class="rec-conta ok">' + usd(rg.usdBrutoCentavos) + ' − ' + usd(rg.taxaUsdCentavos) + ' = ' + usd(rg.usdLiquidoCentavos) + ', convertido a ' + dol(rg.cambioVendaX10000) + ' = ' + brl(rg.brlRecebidoCentavos) + ' ✓</p>';
  }

  // ------------------------------------------------------------- 6. KYC fictício
  // Três documentos FICTÍCIOS (ficha TESTE-001, comprovante de endereço e declaração de origem) e três casos de teste.
  // O checklist registra: recebido, pendente ou precisa de revisão, sempre com uma orientação. Nada aqui valida identidade de verdade.
  const KYC_DOCS = [
    { id: 'ficha', nome: 'Ficha cadastral' },
    { id: 'comprovante', nome: 'Comprovante de endereço' },
    { id: 'origem', nome: 'Declaração de origem dos recursos' },
  ];
  const KYC_CASOS = [
    { id: 'completo', n: 1, titulo: 'Tudo recebido', st: { ficha: 'recebido', comprovante: 'recebido', origem: 'recebido' } },
    { id: 'ausente', n: 2, titulo: 'Comprovante ausente', st: { ficha: 'recebido', comprovante: 'pendente', origem: 'recebido' } },
    { id: 'inconsistente', n: 3, titulo: 'Dados inconsistentes', st: { ficha: 'recebido', comprovante: 'revisao', origem: 'recebido' } },
  ];
  const KYC_ST = { recebido: ['Recebido', '✓', 'ck-ok'], pendente: ['Pendente', '!', 'ck-pend'], revisao: ['Precisa de revisão', '?', 'ck-rev'] };
  const END_FICHA = 'Rua do Exemplo, 123, Cidade Exemplo/EX', END_OUTRO = 'Avenida do Teste, 45, Cidade Exemplo/EX';
  const kycCaso = () => KYC_CASOS.find((c) => c.id === state.kycCaso) || KYC_CASOS[1];
  function kycOrientacao(st) {
    if (st === 'pendente') return 'Envie uma conta de luz, água ou internet recente, no nome de quem está na ficha.';
    if (st === 'revisao') return 'O endereço do comprovante (' + END_OUTRO.split(',').slice(0, 2).join(',') + ') é diferente do da ficha (' + END_FICHA.split(',').slice(0, 2).join(',') + '). Envie um comprovante atual ou corrija a ficha.';
    return 'Nada a fazer.';
  }
  function renderKyc() {
    const caso = kycCaso(), sim = atual();
    const conta = (s) => KYC_DOCS.filter((k) => caso.st[k.id] === s).length;
    const rec = conta('recebido'), pend = conta('pendente'), rev = conta('revisao');
    const casos = '<div class="abas kyc-casos" role="group" aria-label="Caso de teste dos documentos">' + KYC_CASOS.map((c) => '<button type="button" class="aba" data-kyccaso="' + c.id + '" aria-pressed="' + (c.id === caso.id) + '">' +
      '<span class="aba-id">' + c.n + '</span><span class="aba-txt"><strong>' + c.titulo + '</strong><small>Caso de teste ' + c.n + '</small></span></button>').join('') + '</div>';
    const marca = '<div class="carimbo carimbo-doc" aria-hidden="true">FICTÍCIO</div>';
    const stComp = caso.st.comprovante;
    const comprovante = stComp === 'pendente'
      ? '<article class="doc doc-ausente"><h3>Comprovante de endereço</h3><p><strong>Não enviado</strong> neste caso de teste.</p><p class="peq">' + kycOrientacao('pendente') + '</p></article>'
      : '<article class="doc' + (stComp === 'revisao' ? ' doc-rev' : '') + '">' + marca + '<h3>Comprovante de endereço (simulado)</h3><dl><dt>Emissor</dt><dd>Companhia Fictícia de Energia S.A.</dd><dt>Titular</dt><dd>Maria Exemplo da Silva (FICTÍCIA)</dd><dt>Endereço</dt><dd>' +
        (stComp === 'revisao' ? '<mark>' + END_OUTRO + '</mark> <span class="peq">(diferente da ficha)</span>' : END_FICHA + ', CEP 00000-000') + '</dd><dt>Referência</dt><dd>Mês de exemplo · valor R$ 0,00</dd></dl></article>';
    const docs = '<div class="docs">' +
      '<article class="doc">' + marca + '<h3>Ficha cadastral</h3><dl><dt>Identificador</dt><dd><strong>TESTE-001</strong></dd><dt>Nome</dt><dd>Maria Exemplo da Silva (pessoa FICTÍCIA)</dd><dt>Nascimento</dt><dd>01/01/1990 (exemplo)</dd><dt>Endereço</dt><dd>' + END_FICHA + '</dd><dt>E-mail</dt><dd>maria@exemplo.invalid</dd><dt>Ocupação</dt><dd>Professora (exemplo)</dd></dl></article>' +
      comprovante +
      '<article class="doc">' + marca + '<h3>Declaração de origem dos recursos</h3><p>Eu, Maria Exemplo da Silva (pessoa fictícia, TESTE-001), declaro, <strong>apenas para fins de simulação</strong>, que os recursos deste aporte vêm do meu salário e das minhas economias de exemplo.</p><p class="assina">Assinatura de exemplo: ______________ (FICTÍCIA)</p></article>' +
      '</div>';
    const check = KYC_DOCS.map((k) => { const s = caso.st[k.id], t = KYC_ST[s];
      return '<li class="ck ' + t[2] + '" data-doc="' + k.id + '" data-st="' + s + '"><span class="ck-ic" aria-hidden="true">' + t[1] + '</span><div class="ck-t"><strong>' + k.nome + '</strong><small>' + kycOrientacao(s) + '</small></div><span class="ck-st">' + t[0] + '</span></li>'; }).join('');
    const cotas = sim.resultado.bloqueio ? 'a conta do seu aporte continua a mesma' : 'a conta das suas ' + cotasTxt(sim.resultado.cotas) + ' continua a mesma';
    const msg = pend ? '<strong>' + rec + ' de 3 documentos recebidos, ' + pend + ' pendente.</strong> Falta o comprovante de endereço. Sem ele o cadastro fica parado, mas <strong>isso não é custo: nada é cobrado e ' + cotas + '</strong>.'
      : rev ? '<strong>' + rec + ' de 3 documentos recebidos, ' + rev + ' precisa de revisão.</strong> O endereço do comprovante não bate com o da ficha. É uma conferência de cadastro: <strong>não é custo, e ' + cotas + '</strong>.'
      : '<strong>Cadastro em dia: 3 de 3 documentos recebidos.</strong> Isso não altera custo nem cotas: o seu aporte é a única entrada da simulação.';
    const pose = pend ? ['bracos-cruzados', 'A Lina de braços cruzados, esperando o documento'] : rev ? ['pensando', 'A Lina pensativa, conferindo os dados'] : ['comemorando', 'A Lina comemorando o cadastro em dia'];
    $('#kyc-corpo').innerHTML = '<p class="peq">Escolha um caso de teste. Os três usam a mesma pessoa inventada, e nada aqui confere identidade de verdade.</p>' + casos + docs +
      '<h3>Checklist de conferência</h3><ul class="checklist">' + check + '</ul>' +
      '<div class="kyc-msg ' + (pend || rev ? 'kyc-pend' : 'kyc-ok') + '" role="status">' + linaImg(pose[0], 'kyc-lina', pose[1]) + '<p>' + msg + '</p></div>';
  }

  // ------------------------------------------------------------- 7. como calculamos
  function renderComo(sim) {
    const P = E.PARAMETROS;
    const linhas = [
      ['Aporte', 'o que você digitou', 'R$ (centavos)', '— (entrada)', 'Entrada única'],
      ['IOF simulado', pct(P.iofBp), 'sobre o aporte, em R$', '1º, antes da conversão', 'Catálogo'],
      ['Dólar de tela', 'A e C: R$ 5,0000 · B: R$ 5,5000', 'R$ por US$', '2º, na conversão', 'Catálogo (C repete A)'],
      ['Spread da corretora', 'A e B: 2,00% · C: 1,00%', 'sobre a cotação', '2º, na conversão', 'Catálogo (C: time)'],
      ['Câmbio efetivo', 'cotação × (1 + spread): A 5,1000 · B 5,6100 · C 5,0500', 'R$ por US$', '2º, na conversão', 'Catálogo'],
      ['Taxa da estrutura', 'A e B: US$ 10,00 · C: US$ 5,00', 'fixa, em US$', '3º, depois da conversão', 'Catálogo (C: time)'],
      ['Preço da cota', usd(P.precoCotaUsdCentavos), 'US$ por cota', '4º, na emissão', 'Catálogo'],
      ['Arredondamento do dinheiro', 'metade para cima, ao centavo', 'IOF e conversão', '1º e 2º', 'Definido pelo time'],
      ['Arredondamento da cota', 'para baixo: só cota inteira', 'cotas', '4º, na emissão', 'Definido pelo time'],
      ['Saldo residual (troco)', 'fica como saldo em US$ do investidor; não é custo', 'US$', '4º, depois das cotas', 'Definido pelo time'],
      ['Bloqueio por valor insuficiente', 'se o aporte não fecha 1 cota inteira, a operação não é feita e nada é cobrado', 'R$', 'antes de qualquer cobrança', 'Definido pelo time'],
      ['Custo efetivo por dólar', 'aporte ÷ dólares comprados (câmbio com spread + IOF simulado); não inclui a taxa da estrutura', 'R$ por US$', 'só informativo', 'Inspirado no VET do Banco Central'],
      ['Limite da simulação', 'de R$ 0,01 a R$ 10.000.000,00', 'R$', 'validação da entrada', 'Definido pelo time'],
    ];
    const tabParam = regiao('Tabela de parâmetros, role para os lados se precisar', '<table class="tab"><caption class="sr">Tabela de parâmetros</caption><thead><tr><th scope="col">Parâmetro</th><th scope="col">Valor</th><th scope="col">Moeda e base</th><th scope="col">Quando entra</th><th scope="col">Origem</th></tr></thead><tbody>' +
      linhas.map((l) => '<tr><th scope="row">' + l[0] + '</th><td>' + l[1] + '</td><td>' + l[2] + '</td><td>' + l[3] + '</td><td>' + l[4] + '</td></tr>').join('') + '</tbody></table>');
    const memo = E.trilha(sim);
    const tabMemo = regiao('Memória de cálculo desta simulação, role para os lados se precisar', '<table class="tab"><caption class="sr">Memória de cálculo desta simulação</caption><thead><tr><th scope="col">#</th><th scope="col">Etapa</th><th scope="col">Antes</th><th scope="col">Depois</th><th scope="col">Ficou pelo caminho</th><th scope="col">A conta</th></tr></thead><tbody>' +
      memo.map((m) => '<tr><td>' + m.ordem + '</td><th scope="row">' + m.etapa + '</th><td>' + m.antes + '</td><td>' + m.depois + '</td><td>' + m.custo + '</td><td class="mono peq">' + m.conta + '</td></tr>').join('') + '</tbody></table>');

    const exA = E.simular(1020000, E.CENARIOS[0]), exB = E.simular(1020000, E.CENARIOS[1]);
    const conf = [['A', exA, 197, 198000], ['B', exB, 179, 180000]].map((x) => '<tr><th scope="row">Exemplo ' + x[0] + ' do catálogo (R$ 10.200,00)</th><td>' + usd(x[3]) + ' · ' + x[2] + ' cotas</td><td>' + usd(x[1].resultado.usdConvertidoCentavos) + ' · ' + x[1].resultado.cotas + ' cotas</td><td>' +
      (x[1].resultado.cotas === x[2] && x[1].resultado.usdConvertidoCentavos === x[3] ? '<span class="ok">✓ bate</span>' : '<span class="erro-conta">✗ diverge</span>') + '</td></tr>').join('');
    const tabConf = regiao('Conferência com os exemplos do catálogo', '<table class="tab"><thead><tr><th scope="col">Conferência</th><th scope="col">Esperado (catálogo)</th><th scope="col">Nosso motor, agora</th><th scope="col">Resultado</th></tr></thead><tbody>' + conf + '</tbody></table>');

    const gloss = [['Dólar do dia (cotação)', 'Quanto custa o dólar em reais naquele dia, sem nenhum extra.'], ['Cota', 'Um pedacinho do investimento. Quem investe compra cotas inteiras; aqui cada uma custa US$ 10,00 (valor fictício).'], ['Spread', 'Margem que a corretora de câmbio cobra por cima da cotação.'], ['Câmbio efetivo', 'A cotação já com o spread. É o que você realmente paga.'],
      ['IOF simulado', 'Imposto sobre operações financeiras. Aqui é um exemplo de 1%, não a alíquota real.'], ['Taxa da estrutura', 'Taxa fixa, em dólar, da estrutura que organiza o investimento.'], ['Cota', 'A unidade do investimento. Aqui, cada uma custa US$ 10,00.'],
      ['Saldo residual (troco)', 'O que sobra e não completa uma cota inteira. Continua sendo seu.'], ['Memória de cálculo', 'O registro de como cada valor foi obtido.'], ['Conta de conferência', 'Uma segunda conta, feita por fora, para ver se o resultado bate.'],
      ['Custo efetivo por dólar', 'Quanto saiu da sua conta, em reais, para cada dólar comprado, contando câmbio, spread e imposto. A ideia vem do Valor Efetivo Total (VET) do Banco Central.'],
      ['KYC', 'Conheça seu cliente: conferência de cadastro e documentos.']];

    $('#como-corpo').innerHTML =
      '<h3>Tabela de parâmetros · versão ' + P.versaoTabela + '</h3><p class="peq">É a versão que aparece no rodapé do recibo. Se um parâmetro mudar, a versão e o código do recibo mudam junto.</p>' + tabParam +
      '<h3>Ordem das cobranças</h3><ol class="lista lista-num"><li>IOF sobre o aporte, em reais.</li><li>Câmbio: o que sobrou vira dólar pela cotação com spread.</li><li>Taxa fixa da estrutura, em dólar.</li><li>Cotas inteiras. O troco fica em dólar.</li></ol>' +
      '<h3>Memória de cálculo desta simulação</h3>' + (sim.resultado.bloqueio ? '<p class="vazio">Operação bloqueada: a tabela abaixo é a <strong>conta de teste</strong>, que não foi executada. Nada foi cobrado.</p>' : '') + tabMemo +
      '<p><button type="button" class="btn btn-sec" id="btn-csv">Baixar memória de cálculo (CSV)</button></p>' +
      '<h3>Conta de conferência</h3><p>Fizemos a mesma conta por fora, de dois jeitos: uma planilha com as fórmulas à vista (<span class="mono">conferencia/conferencia.xlsx</span>) e um programa em outra linguagem, com frações exatas (<span class="mono">conferencia/conferir.py</span>). O teste automatizado compara o motor com essa conta em dezenas de combinações. Aqui, os dois exemplos oficiais do catálogo:</p>' + tabConf +
      '<h3>O que esta simulação não faz</h3><ul class="lista"><li>Não usa cotação, imposto ou taxa reais. Tudo é didático e fictício.</li><li>Não valida identidade: os documentos são exemplos inventados.</li><li>Não é oferta, recomendação nem promessa de rentabilidade.</li><li>O resgate segue premissas do nosso time, não regras reais.</li></ul>' +
      '<h3>Glossário</h3><dl class="gloss">' + gloss.map((g) => '<dt>' + g[0] + '</dt><dd>' + g[1] + '</dd>').join('') + '</dl>';
  }

  function baixarCsv() {
    const sim = atual();
    const esc = (t) => '"' + String(t).replace(/"/g, '""') + '"';
    const linhas = [['ordem', 'etapa', 'antes', 'depois', 'ficou_pelo_caminho', 'conta']].concat(E.trilha(sim).map((m) => [m.ordem, m.etapa, m.antes, m.depois, m.custo, m.conta]));
    const csv = '﻿' + linhas.map((l) => l.map(esc).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'memoria-de-calculo-' + E.codigoRecibo(sim) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ------------------------------------------------------------- orquestração
  function renderTudo() {
    largarExplicacao();
    document.body.dataset.cen = state.cenarioId;
    const sims = todos();
    const sim = sims.find((s) => s.cenario.id === state.cenarioId);
    ultima = sim;
    renderDock(sim); renderManchete(sim); renderDestino(sim); renderPassos(sim); renderComparacao(sims); renderTresAportes();
    renderRecibo(sim); renderResgate(sim); renderKyc(); renderComo(sim);
    escreverUrl();
    atualizaGuia();
  }

  function marcarErro(erroTxt) {
    const hero = $('#aporte'), mini = $('#aporte-mini'), erro = $('#aporte-erro');
    const invalido = !!erroTxt;
    [hero, mini].forEach((c) => c.setAttribute('aria-invalid', String(invalido)));
    erro.hidden = !invalido; erro.textContent = erroTxt || '';
    if (invalido) $('#dock-res').innerHTML = '<strong class="dock-cotas erro-txt">valor inválido</strong><span class="dock-custo acima">' + erroTxt + '</span>';
  }

  function tratarEntrada(texto, origem) {
    const p = E.parseBRL(texto);
    const outro = origem === 'mini' ? $('#aporte') : $('#aporte-mini');
    if (outro.value !== texto) outro.value = texto;
    if (!p.ok) { marcarErro(p.erro); return; }
    marcarErro('');
    guia.mexeu = true;
    if (p.centavos !== state.centavos) { state.centavos = p.centavos; state.cotasResgate = null; }
    renderTudo();
  }

  function ligarEventos() {
    const hero = $('#aporte'), mini = $('#aporte-mini');
    hero.addEventListener('input', () => tratarEntrada(hero.value, 'hero'));
    mini.addEventListener('input', () => tratarEntrada(mini.value, 'mini'));
    [hero, mini].forEach((c) => c.addEventListener('blur', () => {
      const p = E.parseBRL(c.value);
      if (p.ok) { hero.value = mini.value = E.formatCentavos(p.centavos); }
    }));
    $('#form').addEventListener('submit', (e) => { e.preventDefault(); $('#caminho').scrollIntoView({ behavior: 'smooth' }); });
    document.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (t) {
        if (t.dataset.valor) { hero.value = mini.value = t.dataset.valor; tratarEntrada(t.dataset.valor, 'hero'); }
        else if (t.dataset.cen) { const antes = state.cenarioId; state.cenarioId = t.dataset.cen; state.cotasResgate = null; renderTudo(); if (antes !== state.cenarioId) anunciarCenario(antes); }
        else if (t.dataset.kyccaso) { state.kycCaso = t.dataset.kyccaso; largarExplicacao(); renderKyc(); atualizaGuia(); const b = document.querySelector('[data-kyccaso="' + state.kycCaso + '"]'); if (b) b.focus(); }
        else if (t.dataset.recibo) {
          const v = E.formatCentavos(parseInt(t.dataset.recibo, 10)); hero.value = mini.value = v; tratarEntrada(v, 'hero');
          $('#recibo').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
        else if (t.dataset.quiz) {
          const [qi, oi] = t.dataset.quiz.split(':').map(Number); state.quiz.r[qi] = oi; renderQuiz(atual());
          const b = document.querySelector('[data-quiz="' + t.dataset.quiz + '"]'); if (b) b.focus();
        }
        else if (t.id === 'btn-ouvir') ouvirRecibo();
        else if (t.id === 'btn-csv') baixarCsv();
        else if (t.id === 'btn-imprimir') window.print();
        else if (t.id === 'btn-link') copiarLink();
        else if (t.id === 'guia-som') alternarVoz();
      }
      const a = e.target.closest('.dock-menu a');
      if (a) { const det = a.closest('details'); if (det) det.open = false; }
    });
    document.addEventListener('input', (e) => {
      if (e.target.id === 'rg') { state.cotasResgate = parseInt(e.target.value, 10); atualizaResgate(atual()); }
      else if (e.target.id === 'limite') {
        state.limiteBp = Math.round(parseFloat(e.target.value) * 100);
        $('#limite-valor').textContent = pct(state.limiteBp);
        const s = atual(); ultima = s; renderDock(s); renderManchete(s); renderDestino(s); atualizaGuia();
      }
    });
    ligarNota();
    if (podeFalar) { $('#btn-ouvir').hidden = false; window.addEventListener('pagehide', pararLeitura); }
    window.addEventListener('pagehide', pararVoz);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { const e = en[0]; mostrarDock(!e.isIntersecting && e.boundingClientRect.bottom < 0); }, { threshold: 0 }).observe($('#form'));
    }
  }

  // ------------------------------------------------------------- Lina guia (acompanha a rolagem)
  // A cada seção ela troca de pose e de fala; as falas usam os números da simulação atual.
  const ETAPAS = [['#destino', 'destino'], ['#caminho', 'caminho'], ['#cenarios', 'cenarios'], ['#recibo', 'recibo'], ['#resgate', 'resgate'], ['#kyc', 'kyc'], ['#como', 'como'], ['.rodape', 'fim']];
  const guia = { etapa: null, fala: '', pose: '', dispensada: false, mexeu: false, termo: null, virada: false };
  const APONTA = ['explicando'];   // só a pose que aponta precisa olhar para o conteúdo
  // Chave do arquivo de áudio para cada fatia da nota (assets/voz/f-*.mp3); null = sem dublagem.
  const PARTE_AUDIO = { cotas: 'f-cotas', saldoResidual: 'f-troco', iof: 'f-iof', spread: 'f-spread', taxa: 'f-taxa', arredondamento: 'f-centavos', naoEnviado: 'f-continua' };
  function falaDaGuia(etapa) {
    const sim = ultima || atual(), r = sim.resultado, c = sim.custosBRL;
    switch (etapa) {
      case 'inicio': return ['ola', 'Oi, eu sou a Lina! Digite um valor e eu te mostro o caminho de cada centavo.', 's01-inicio'];
      case 'resultado':
        if (!r.viavel) return ['pensando', 'Hmm, com esse valor a operação não é feita, e nada é cobrado. O mínimo aqui é <strong>' + brl(minimo()) + '</strong>.', 's03-resultado-bloqueado'];
        if (acimaDoLimite(sim)) return ['alerta', 'Deu ' + cotasTxt(r.cotas) + ', mas o custo (' + pct(c.totalBp) + ') passou do limite que você marcou.', 's04-resultado-alerta'];
        return ['comemorando', 'Deu <strong>' + cotasTxt(r.cotas) + '</strong>! Desça comigo: eu mostro para onde foi cada real.', 's02-resultado'];
      case 'destino': {
        if (!r.viavel) return ['pensando', 'A nota continua inteira com você: nada foi cobrado. Tente <strong>' + brl(minimo()) + '</strong> ou mais.', 's06-nota-bloqueada'];
        const k = state.parte.k, g = k && geo.find((x) => x.k === k);
        if (g) return ['explicando', 'Essa fatia é <strong>' + parteDe(k).nome.replace(/^([A-ZÀ-Ú])(?=[a-zà-ú])/, (x) => x.toLowerCase()) + '</strong>: ' + brl(g.v) + ' do seu aporte.', PARTE_AUDIO[k] || null];
        if (acimaDoLimite(sim)) return ['alerta', 'Opa! O custo deu ' + pct(c.totalBp) + ', acima do limite que você marcou.', null];
        return ['explicando', 'Essa nota é o seu aporte. O azul virou cota; as tiras da ponta ficaram pelo caminho.', 's05-nota'];
      }
      case 'caminho': {
        if (!r.viavel) return ['pensando', 'Aqui a conta para antes de começar: o valor não cobre a taxa fixa mais 1 cota.', 's08-caminho-bloqueado'];
        const m = [['o IOF simulado', c.iof], ['a margem da corretora (spread)', c.spread], ['a taxa fixa', c.taxa]].sort((x, y) => (y[1] > x[1] ? 1 : y[1] < x[1] ? -1 : 0))[0];
        return ['explicando', 'São 5 etapas, sempre na mesma ordem. Aqui, quem mais pesa é <strong>' + m[0] + '</strong>: ' + brl(m[1]) + '.', 's07-caminho'];
      }
      case 'cenarios': {
        const v = todos().filter((s) => s.resultado.viavel).sort((x, y) => y.resultado.cotas - x.resultado.cotas);
        if (!v.length) return ['pensando', 'Com esse valor, nenhum cenário fecha 1 cota.', 's09-cenarios'];
        const dif = v[0].resultado.cotas - v[v.length - 1].resultado.cotas;
        return ['comparando', dif > 0 ? 'Mesmo aporte, resultados diferentes: o cenário <strong>' + v[0].cenario.id + '</strong> rende ' + cotasTxt(dif) + ' a mais que o pior.' : 'Com esse valor, os cenários empatam em ' + cotasTxt(v[0].resultado.cotas) + '.', 's09-cenarios'];
      }
      case 'recibo': if (!r.viavel) return ['prancheta', 'O recibo mostra que nada foi cobrado e qual é o valor mínimo.', 's11-recibo-bloqueado'];
        return ['prancheta', 'Tudo numa tela só. O código <strong>' + E.codigoRecibo(sim) + '</strong> é sempre o mesmo para a mesma entrada.', 's10-recibo'];
      case 'resgate': return ['cofrinho', 'Voltar para reais também tem custo. Mexa no controle e veja quanto retorna.', 's12-resgate'];
      case 'kyc': {
        const st = kycCaso().st.comprovante;
        return st === 'pendente' ? ['bracos-cruzados', 'Falta o comprovante de endereço. Isso trava o cadastro, mas <strong>não muda o custo</strong>.', 's13-kyc-pendente']
          : st === 'revisao' ? ['pensando', 'O endereço do comprovante não bate com o da ficha. Precisa de revisão, mas <strong>não é custo</strong>.', 's14-kyc-revisao']
          : ['comemorando', 'Cadastro em dia! E repare: as cotas continuam as mesmas.', 's15-kyc-ok'];
      }
      case 'como': return ['pensando', 'Desconfiou de algum número? Aqui estão as regras e a conta, linha por linha.', 's16-como'];
      default: return ['ola', 'Chegamos ao fim! Mude o valor na barra lá em cima e veja tudo se refazer.', 's17-fim'];
    }
  }
  function etapaVisivel() {
    const linha = window.innerHeight * 0.55;
    let et = guia.mexeu || (window.scrollY > 40 && $('#manchete').getBoundingClientRect().top <= linha) ? 'resultado' : 'inicio';
    for (const [sel, nome] of ETAPAS) { const el = $(sel); if (el && el.getBoundingClientRect().top <= linha) et = nome; }
    if (window.scrollY > 40 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) et = 'fim';
    return et;
  }
  function atualizaGuia() {
    const g = $('#guia'); if (!g || guia.dispensada) return;
    const et = etapaVisivel();
    g.hidden = false;
    if (guia.termo && guia.termo.etapa !== et) { guia.termo = null; if (emFoco) { emFoco.classList.remove('ativo', 'em-foco'); emFoco = null; } }   // mudou de seção: volta a guiar
    const [pose, fala, chave] = guia.termo ? [guia.termo.pose, '<strong>' + guia.termo.nome + ':</strong> ' + guia.termo.txt, guia.termo.chave] : falaDaGuia(et);
    const nova = guia.termo && guia.termo.n !== guia.ultimaN;
    if (pose !== guia.pose || nova) {
      guia.ultimaN = guia.termo ? guia.termo.n : null;
      const img = $('#guia-img'), b = $('#guia-lina');
      if (pose !== guia.pose) { img.src = 'assets/lina/' + pose + '.webp'; img.width = DIM[pose][0]; img.height = DIM[pose][1]; }
      // Espelhar dá variedade às poses. Quando ela aponta ou mostra algo, sempre olha para o conteúdo (à esquerda).
      guia.virada = APONTA.includes(pose) ? true : !guia.virada;
      b.classList.toggle('virada', guia.virada);
      b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo');
      guia.pose = pose;
    }
    if (fala !== guia.fala) {
      const bal = $('#guia-fala'); bal.innerHTML = fala; guia.fala = fala;
      if (guia.termo) { bal.classList.remove('pisca'); void bal.offsetWidth; bal.classList.add('pisca'); }   // balão "acorda" quando explica algo
    }
    if (chave !== guia.ultimaChave) { guia.ultimaChave = chave; agendarVoz(chave); }   // só toca quando a FALA muda de assunto, não a cada dígito
    $('#guia-fala').classList.toggle('sobre-algo', !!(guia.termo && !guia.termo.solto));
    guia.etapa = et;
  }
  // ------------------------------------------------------------- glossário: a Lina explica palavras difíceis
  // Ao passar o ponteiro, tocar ou focar (Tab) numa palavra sublinhada, a Lina explica no balão dela.
  const GLOSSARIO = [
    ['custo efetivo por dólar', 'Custo efetivo por dólar', 'Quanto saiu da sua conta, em reais, para cada dólar comprado, contando o imposto e a margem da corretora.'],
    ['margem da corretora', 'Margem da corretora (spread)', 'É o lucro da corretora no câmbio: ela vende o dólar um pouco mais caro que o preço do dia.'],
    ['spread', 'Spread', 'É o nome técnico da margem da corretora: ela vende o dólar um pouco mais caro que o preço do dia, e essa diferença é o lucro dela.'],
    ['taxa da estrutura', 'Taxa da estrutura', 'Um valor fixo em dólar, cobrado por quem organiza e guarda o investimento. É o mesmo para qualquer valor investido.'],
    ['taxa fixa', 'Taxa fixa', 'Um valor fixo em dólar, cobrado por quem organiza e guarda o investimento. É o mesmo para qualquer valor investido.'],
    ['dólar do dia', 'Dólar do dia', 'Quanto custa 1 dólar em reais naquele dia, sem nenhum extra. Também se chama cotação.'],
    ['cotação', 'Cotação', 'Quanto custa 1 dólar em reais naquele dia, sem nenhum extra.'],
    ['IOF', 'IOF', 'Imposto sobre operações financeiras. Aqui usamos 1% só como exemplo, não é o valor real.'],
    ['cotas?', 'Cota', 'Um pedacinho do investimento. Só dá para comprar cotas inteiras, e aqui cada uma custa US$ 10,00 (valor de exemplo).'],
    ['troco', 'Troco', 'O que sobra e não completa uma cota. Fica com você, em dólar, e não é custo.'],
    ['câmbio', 'Câmbio', 'A troca de reais por dólares.'],
    ['cenários?', 'Cenário', 'Uma situação de exemplo: mudamos o preço do dólar ou os custos para você comparar o resultado.'],
    ['aportes?', 'Aporte', 'O valor que você coloca para investir.'],
    ['resgate', 'Resgate', 'Vender as cotas e trazer o dinheiro de volta para reais.'],
    ['KYC', 'KYC', 'Sigla em inglês para “conheça seu cliente”: os documentos que a corretora pede para saber quem você é.'],
  ];
  // Nome do termo (coluna 2 do GLOSSARIO) → arquivo de áudio (assets/voz/p-*.mp3).
  const AUDIO_GLOSSARIO = {
    'Custo efetivo por dólar': 'p-custo-efetivo', 'Margem da corretora (spread)': 'p-spread', 'Spread': 'p-spread',
    'Taxa da estrutura': 'p-taxa', 'Taxa fixa': 'p-taxa', 'Dólar do dia': 'p-dolar-do-dia', 'Cotação': 'p-dolar-do-dia',
    'IOF': 'p-iof', 'Cota': 'p-cota', 'Troco': 'p-troco', 'Câmbio': 'p-cambio', 'Cenário': 'p-cenario',
    'Aporte': 'p-aporte', 'Resgate': 'p-resgate', 'KYC': 'p-kyc',
  };
  const RE_TERMO = new RegExp('(?<![\\p{L}\\p{N}])(' + GLOSSARIO.map((g) => g[0]).join('|') + ')(?![\\p{L}\\p{N}])', 'iu');
  const termoDe = (txt) => GLOSSARIO.find((g) => new RegExp('^(' + g[0] + ')$', 'iu').test(txt));
  const AREAS_TERMOS = ['#manchete', '#destino', '#passos', '#bases', '#cenarios', '#recibo-card', '#quiz', '#resgate', '#kyc-corpo', '.hero-texto'];
  const PULA = 'BUTTON, SVG, svg, INPUT, LABEL, SELECT, TEXTAREA, SUMMARY, A, TABLE, .termo, .lg-btn, .aba, .dock, .selo-cen, .selo-mini';
  let marcando = false;
  function marcarTermos() {
    if (marcando) return; marcando = true;
    for (const sel of AREAS_TERMOS) {
      const raiz = document.querySelector(sel); if (!raiz) continue;
      const feitos = new Set([...raiz.querySelectorAll('.termo')].map((t) => t.dataset.termo));
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && n.parentElement.closest(PULA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      const nos = []; for (let n = w.nextNode(); n; n = w.nextNode()) nos.push(n);
      for (const n of nos) {
        let no = n;
        for (let guarda = 0; guarda < 6 && no; guarda++) {
          const m = RE_TERMO.exec(no.nodeValue); if (!m) break;
          const g = termoDe(m[1]); const chave = g[1];
          const depois = no.splitText(m.index); const resto = depois.splitText(m[1].length);
          if (!feitos.has(chave)) {          // só a 1ª vez em cada área, para não poluir a leitura
            feitos.add(chave);
            const s = document.createElement('span');
            s.className = 'termo'; s.tabIndex = 0; s.dataset.termo = chave; s.textContent = depois.nodeValue;
            s.setAttribute('aria-description', g[2]);
            depois.replaceWith(s);
          }
          no = resto;
        }
      }
    }
    marcando = false;
  }
  // Linhas que a Lina também explica: recibo, etapas do caminho, tabela de cenários, checklist e três aportes.
  const LINHAS = '.rl, .passo, #cenarios tbody tr, #tres-aportes tbody tr, .ck, .tab-resgate tbody tr, #como tbody tr, #como .lista-num li';
  const EXPLICA_CEN = {
    'Preço do dólar no dia': 'Quanto custa 1 dólar em reais nesse cenário, sem nenhum extra.',
    'Margem da corretora (spread)': 'Quanto a corretora cobra a mais em cima do preço do dólar. É o lucro dela no câmbio.',
    'Preço que você paga por dólar': 'O preço do dia mais a margem da corretora: é quanto cada dólar realmente custa.',
    'Taxa da estrutura': 'Valor fixo em dólar, igual para qualquer valor investido.',
    'IOF simulado': 'O imposto de exemplo, 1% do que você enviou.',
    'Dólares comprados': 'Quantos dólares o seu dinheiro comprou depois do imposto e da margem.',
    'Custo efetivo por dólar': 'Quanto saiu da sua conta para cada dólar, contando imposto e margem.',
    'Dólares depois da taxa': 'O que sobrou em dólar depois da taxa fixa. É isso que vira cotas.',
    'Cotas recebidas': 'Quantos pedacinhos do investimento (cotas) você recebe em cada cenário.',
    'Troco em dólar': 'O que não completou uma cota. Fica com você e não é custo.',
    'Custo total': 'Tudo o que ficou pelo caminho: imposto, margem da corretora e taxa.',
  };
  // Tabela de parâmetros ("Como calculamos"): o que cada regra quer dizer, em palavras simples.
  const EXPLICA_PARAM = {
    'Aporte': 'É o único número que você digita: quanto quer investir, em reais.',
    'IOF simulado': 'Um imposto de exemplo de 1%, cobrado primeiro, sobre o valor que você enviou.',
    'Dólar de tela': 'O preço do dólar no dia, sem extras. No cenário B ele está mais caro.',
    'Spread da corretora': 'A margem da corretora: ela vende o dólar um pouco mais caro que o preço do dia.',
    'Câmbio efetivo': 'O preço que você realmente paga por dólar: o preço do dia mais a margem da corretora.',
    'Taxa da estrutura': 'Um valor fixo em dólar, cobrado depois da troca, igual para qualquer valor investido.',
    'Preço da cota': 'Quanto custa cada pedacinho do investimento. Aqui é US$ 10,00, um valor de exemplo.',
    'Arredondamento do dinheiro': 'Quando a conta dá fração de centavo, arredondamos como na escola: de 5 para cima, sobe.',
    'Arredondamento da cota': 'Só existe cota inteira. Se dá 197,6 cotas, você recebe 197, e o resto vira troco.',
    'Saldo residual (troco)': 'O que não completa uma cota continua seu, em dólar. Não é custo.',
    'Bloqueio por valor insuficiente': 'Se o valor não compra nem 1 cota, a operação não acontece e nada é cobrado.',
    'Custo efetivo por dólar': 'Quanto saiu da sua conta para cada dólar comprado, contando imposto e margem.',
    'Limite da simulação': 'O simulador aceita de 1 centavo até 10 milhões de reais.',
  };
  const limpa = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const corta = (s, n) => (s.length > n ? s.slice(0, s.lastIndexOf(' ', n)) + '…' : s);
  function textoDaLinha(el) {
    const q = (s) => limpa(el.querySelector(s) && el.querySelector(s).textContent);
    if (el.matches('.rl')) return [q('.rl-rot'), q('.rl-frase')];
    if (el.matches('.passo')) return [q('h3'), corta(q('.explica'), 230)];
    if (el.matches('.ck')) return [q('.ck-t strong'), q('.ck-t small') + ' Situação: ' + q('.ck-st').toLowerCase() + '.'];
    if (el.matches('#cenarios tbody tr')) {
      const rot = limpa(el.querySelector('th') && el.querySelector('th').childNodes[0].textContent);
      const chave = Object.keys(EXPLICA_CEN).find((k) => rot.startsWith(k));
      return chave ? [chave, EXPLICA_CEN[chave]] : null;
    }
    if (el.matches('#tres-aportes tbody tr')) {
      const c = [...el.children].map((x) => limpa(x.textContent));
      return [c[0], 'Com ' + c[0] + ' você recebe ' + c[1] + ' cotas e o caminho custa ' + c[2] + ' (' + c[3] + '). A taxa fixa sozinha pesa ' + c[4] + '.'];
    }
    if (el.matches('#como .lista-num li')) return ['Ordem das cobranças', 'Passo ' + ([...el.parentNode.children].indexOf(el) + 1) + ': ' + limpa(el.textContent)];
    if (el.matches('#como tbody tr')) {
      const cel = [...el.children].map((x) => limpa(x.textContent));
      const cab = [...el.closest('table').querySelectorAll('thead th')].map((x) => limpa(x.textContent));
      const tituloTab = limpa(el.closest('table').querySelector('caption') && el.closest('table').querySelector('caption').textContent);
      if (EXPLICA_PARAM[cel[0]]) return [cel[0], EXPLICA_PARAM[cel[0]] + ' Aqui: ' + cel[1] + '.'];
      if (/Memória/i.test(tituloTab)) {   // linha da memória de cálculo: # | etapa | antes | depois | custo | conta
        const passo = document.querySelector('#passos li:nth-child(' + cel[0] + ') .explica');
        return ['Etapa ' + cel[0] + ' · ' + cel[1], 'Entrou ' + cel[2] + ' e saiu ' + cel[3] + (cel[4] && cel[4] !== '—' ? ', e ficaram ' + cel[4] + ' pelo caminho' : '') + '. ' + (passo ? corta(limpa(passo.textContent), 190) : '')];
      }
      if (cab[1] && /Esperado/i.test(cab[1])) {   // conferência com os exemplos oficiais
        return [cel[0], 'O desafio diz que o resultado deve ser ' + cel[1] + '. Nosso simulador dá ' + cel[2] + (/bate/i.test(cel[3] || '') ? ': bate certinho.' : '. Atenção: não bate.')];
      }
      return [cel[0], cab.slice(1).map((h, i) => h + ': ' + cel[i + 1]).filter((x) => !/: $/.test(x)).join(' · ')];
    }
    if (el.matches('.tab-resgate tbody tr')) { const c = [...el.children].map((x) => limpa(x.textContent)); return [c[0], c.slice(1).join(' · ')]; }
    return null;
  }
  // Mesma linha → arquivo de áudio, para quem já tem dublagem (recibo, etapas e checklist). As demais tabelas ficam sem áudio.
  const RL_AUDIO = { 'Você enviou': 'r-enviou', 'IOF simulado': 'r-iof', 'Virou dólar': 'r-virou-dolar', 'Taxa da estrutura': 'r-taxa', 'Preço de cada cota': 'r-preco-cota', 'Suas cotas': 'r-cotas', 'Troco': 'r-troco', 'Custo total': 'r-custo-total' };
  const PASSO_AUDIO = ['e1-envio', 'e2-iof', 'e3-cambio', 'e4-taxa', 'e5-cotas'];
  const CK_AUDIO = { recebido: 'd-recebido', pendente: 'd-pendente', revisao: 'd-revisao' };
  function chaveDaLinha(el) {
    if (el.matches('.rl')) { const rot = limpa(el.querySelector('.rl-rot') && el.querySelector('.rl-rot').textContent); return RL_AUDIO[rot] || null; }
    if (el.matches('.passo')) { if (el.classList.contains('passo-bloq')) return null; return PASSO_AUDIO[[...el.parentNode.children].indexOf(el)] || null; }
    if (el.matches('.ck')) return CK_AUDIO[el.dataset.st] || null;
    return null;
  }
  // Pose conforme o assunto: dinheiro guardado → cofrinho; comparação → comparando; documentos → prancheta; custos → explicando.
  const POSE_ASSUNTO = [
    [/cota|troco|resgate|aporte|você enviou/i, 'cofrinho'],
    [/cenário|virou dólar|preço do dólar|preço que você paga|dólares|^R\$/i, 'comparando'],
    [/kyc|ficha|comprovante|declaração|documento/i, 'prancheta'],
    [/custo total/i, 'alerta'],
  ];
  function poseDoAssunto(nome, el) {
    if (el && el.matches('.ck')) return 'prancheta';
    if (el && el.matches('#cenarios tbody tr, #tres-aportes tbody tr')) return 'comparando';
    const p = POSE_ASSUNTO.find(([re]) => re.test(nome));
    return p ? p[1] : 'explicando';
  }
  let emFoco = null;
  function explicarTermo(el) {
    if (el === emFoco) return;
    let nome, txt, chave;
    if (el.classList.contains('termo')) { const g = GLOSSARIO.find((x) => x[1] === el.dataset.termo); if (!g) return; nome = g[1]; txt = g[2]; chave = AUDIO_GLOSSARIO[nome] || null; }
    else { const t = textoDaLinha(el); if (!t || !t[1]) return soltarTermo(); nome = t[0]; txt = t[1]; chave = chaveDaLinha(el); }
    if (guia.dispensada || !$('#guia') || $('#guia').hidden) { if (el.classList.contains('termo')) el.title = txt; return; }
    if (emFoco) emFoco.classList.remove('ativo', 'em-foco');
    emFoco = el; el.classList.add(el.classList.contains('termo') ? 'ativo' : 'em-foco');
    guia.termo = { nome, txt, chave, etapa: etapaVisivel(), solto: false, pose: poseDoAssunto(nome, el), n: (guia.termo ? guia.termo.n : 0) + 1 };
    atualizaGuia();
  }
  // Ao tirar o ponteiro, a Lina NÃO volta à fala anterior: a última explicação fica no balão (sem destaque)
  // até a pessoa explicar outra coisa ou rolar para outra seção. Esc apaga de vez.
  // Qualquer outra ação da pessoa (fatia da nota, valor, cenário, documentos) tira a explicação do balão,
  // para a Lina reagir ao que acabou de acontecer.
  function largarExplicacao() {
    if (emFoco) { emFoco.classList.remove('ativo', 'em-foco'); emFoco = null; }
    guia.termo = null;
  }
  // Ao trocar de cenário: as partes que mudaram piscam na cor do novo cenário e a Lina conta o que mudou.
  function anunciarCenario(antes) {
    const sim = atual(), cen = sim.cenario, ant = E.simular(sim.entrada.aporteCentavos, cenario(antes));
    for (const s of ['#manchete', '#recibo-card', '#dock-res', '#passos']) {
      const e = $(s); if (!e) continue; e.classList.remove('troca-cen'); void e.offsetWidth; e.classList.add('troca-cen');
    }
    let txt;
    if (sim.resultado.bloqueio) txt = 'Neste cenário o valor não fecha nem 1 cota, então nada é cobrado.';
    else {
      const d = sim.resultado.cotas - ant.resultado.cotas;
      txt = (cen.id === 'A' ? 'Voltamos ao cenário de referência. ' : explicaCenario(cen, true).replace(/^<strong>[^<]*<\/strong>\s*/, '').replace(/<[^>]+>/g, '').replace(/^./, (x) => x.toUpperCase()) + ' ') +
        (ant.resultado.bloqueio ? 'Agora dá ' + cotasTxt(sim.resultado.cotas) + '.' :
          d === 0 ? 'O número de cotas não mudou: ' + cotasTxt(sim.resultado.cotas) + '.' :
          'Antes, no ' + antes + ', eram ' + cotasTxt(ant.resultado.cotas) + '; agora são ' + cotasTxt(sim.resultado.cotas) + ' (' + (d > 0 ? '+' : '−') + Math.abs(d) + ').');
    }
    const chaveCen = { A: 't01-cenario-a', B: 't02-cenario-b', C: 't03-cenario-c' }[cen.id] || null;
    guia.termo = { nome: 'Cenário ' + cen.id, txt: txt, chave: chaveCen, etapa: etapaVisivel(), solto: true, pose: 'comparando', n: (guia.termo ? guia.termo.n : 0) + 1 };
    atualizaGuia();
  }
  function soltarTermo(deVez) {
    if (emFoco) emFoco.classList.remove('ativo', 'em-foco');
    emFoco = null;
    if (!guia.termo) return;
    if (deVez === true) guia.termo = null; else guia.termo.solto = true;
    atualizaGuia();
  }
  const alvoDe = (n) => (n && n.closest ? n.closest('.termo') || n.closest(LINHAS) : null);
  function ligarTermos() {
    const main = document.querySelector('main') || document.body;
    marcarTermos();
    let pend = 0;
    new MutationObserver(() => { if (marcando) return; clearTimeout(pend); pend = setTimeout(marcarTermos, 30); }).observe(main, { childList: true, subtree: true });
    // Só reage quando a pessoa MEXE o ponteiro. Ao rolar a página com o mouse parado, o navegador gera eventos
    // "falsos" sobre o que passa embaixo do cursor; esses são ignorados (mesma posição ou logo depois de rolar).
    let ux = -1, uy = -1, rolou = 0;
    window.addEventListener('scroll', () => { rolou = Date.now(); }, { passive: true });
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const parado = e.clientX === ux && e.clientY === uy; ux = e.clientX; uy = e.clientY;
      if (parado || Date.now() - rolou < 200) return;
      const t = alvoDe(e.target); if (t) explicarTermo(t); else if (!(e.target.closest && e.target.closest('#guia'))) soltarTermo();
    });
    document.documentElement.addEventListener('pointerleave', soltarTermo);
    main.addEventListener('focusin', (e) => { if (e.target.classList && e.target.classList.contains('termo')) explicarTermo(e.target); });
    main.addEventListener('focusout', (e) => { if (e.target.classList && e.target.classList.contains('termo')) soltarTermo(); });
    document.addEventListener('click', (e) => {   // toque no celular
      if (e.target.closest && e.target.closest('button, a, input, .hit, #guia')) return;
      const t = alvoDe(e.target); if (t) explicarTermo(t); else soltarTermo();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') soltarTermo(true); });
  }
  function ligarGuia() {
    if (!$('#guia')) return;
    document.body.classList.add('com-guia');
    Object.keys(DIM).forEach((n) => { const i = new Image(); i.src = 'assets/lina/' + n + '.webp'; });
    let pend = false;
    const aoRolar = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; atualizaGuia(); }); };
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', aoRolar);
    $('#guia-fechar').addEventListener('click', () => {
      guia.dispensada = true;
      $('#guia').hidden = true; document.body.classList.remove('com-guia');   // as Linas de cada seção voltam
    });
    atualizaGuia();
  }

  function copiarLink() {
    const url = urlDoRecibo(), aviso = $('#aviso-copiar');
    const ok = () => { aviso.textContent = 'Link copiado!'; setTimeout(() => { aviso.textContent = ''; }, 2500); };
    const falha = () => { aviso.textContent = 'Copie o endereço pela barra do navegador: ele já inclui este recibo.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, falha); else falha();
  }

  function iniciar() {
    lerUrl();
    $('#aporte').value = $('#aporte-mini').value = E.formatCentavos(state.centavos);
    $('#limite').value = String(state.limiteBp / 100);
    $('#limite-valor').textContent = pct(state.limiteBp);
    ligarEventos();
    renderTudo();
    ligarGuia();
    ligarTermos();
  }
  iniciar();
})();
