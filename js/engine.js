/*!
 * Motor de cálculo — Hacklab Glina · D-2 "Quanto vira em dólar?"
 *
 * Regras de projeto:
 *  - Zero dependências. Funciona no navegador (window.GlinaEngine) e no Node (require).
 *  - Aritmética 100% inteira (BigInt, em centavos). Sem ponto flutuante em dinheiro.
 *  - Função pura: mesma entrada => sempre a mesma saída (resultado reproduzível).
 *  - TODOS os valores são FICTÍCIOS e didáticos. Nada aqui usa cotação real.
 *
 * Unidades:
 *  - BRL e USD em centavos (inteiros).
 *  - Cotação em "décimos de milésimo" de real por dólar: R$ 5,0000 => 50000.
 *  - Percentuais em pontos-base (bp): 1% => 100 bp.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GlinaEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- parâmetros
  // Fonte: catálogo "Hacklab Glina · Os 10 desafios · v3", desafio 2, seção
  // "Parâmetros fictícios fornecidos". Arredondamento e saldo residual NÃO vêm
  // no catálogo: foram definidos pelo time (ver docs/parametros.md).
  const PARAMETROS = Object.freeze({
    versaoTabela: '1.1',            // versão publicada da tabela de parâmetros (aparece no recibo)
    iofBp: 100,                     // IOF simulado: 1% sobre o aporte, ANTES da conversão
    precoCotaUsdCentavos: 1000,     // 1 cota = US$ 10,00
    aporteMinimoPermitidoCentavos: 1,        // validação de entrada
    aporteMaximoPermitidoCentavos: 1000000000, // R$ 10.000.000,00 (limite didático)
    // Premissas do caminho de volta (resgate) — definidas pelo time, didáticas:
    resgateTaxaUsdCentavos: 1000,   // mesma taxa fixa da estrutura, US$ 10,00
    resgateIof: 0,                  // sem IOF na volta (premissa didática)
  });

  // Cenários. A e B são os exemplos do catálogo (só a cotação muda de A para B).
  // C troca a TABELA DE CUSTO (spread 1% e taxa US$ 5,00) com a mesma cotação de A.
  const CENARIOS = Object.freeze([
    Object.freeze({ id: 'A', nome: 'Dólar a R$ 5,00', descricao: 'Custos padrão: margem da corretora de 2% e taxa de US$ 10,00',
      cotacaoX10000: 50000, spreadBp: 200, taxaUsdCentavos: 1000 }),
    Object.freeze({ id: 'B', nome: 'Dólar a R$ 5,50', descricao: 'O dólar subiu. Mesmos custos do A',
      cotacaoX10000: 55000, spreadBp: 200, taxaUsdCentavos: 1000 }),
    Object.freeze({ id: 'C', nome: 'Custos menores', descricao: 'Dólar a R$ 5,00, com margem da corretora de 1% e taxa de US$ 5,00',
      cotacaoX10000: 50000, spreadBp: 100, taxaUsdCentavos: 500 }),
  ]);

  // ---------------------------------------------------------------- utilitários
  const B = BigInt;

  /** Divisão inteira arredondando metade para cima (valores não negativos). */
  function divRound(n, d) {
    if (d <= 0n) throw new RangeError('divisor deve ser positivo');
    if (n < 0n) throw new RangeError('divRound só aceita numerador não negativo');
    return (2n * n + d) / (2n * d);
  }

  function toBig(v, nome) {
    if (typeof v === 'bigint') return v;
    if (typeof v === 'number' && Number.isSafeInteger(v)) return B(v);
    if (typeof v === 'string' && /^-?\d+$/.test(v)) return B(v);
    throw new TypeError(nome + ' deve ser um inteiro (em centavos)');
  }

  function groupThousands(intStr) {
    return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  /** Centavos -> "10.200,00" (sem símbolo). */
  function formatCentavos(c) {
    const neg = c < 0;
    const a = Math.abs(Number(c));
    const s = String(a).padStart(3, '0');
    const int = groupThousands(s.slice(0, -2));
    return (neg ? '-' : '') + int + ',' + s.slice(-2);
  }
  function formatBRL(c) { return (c < 0 ? '−' : '') + 'R$ ' + formatCentavos(Math.abs(c)); }
  function formatUSD(c) { return (c < 0 ? '−' : '') + 'US$ ' + formatCentavos(Math.abs(c)); }
  /** Cotação x10000 -> "5,0000" */
  function formatTaxaCambio(x) {
    const s = String(x).padStart(5, '0');
    return s.slice(0, -4) + ',' + s.slice(-4);
  }
  function formatPct(bp) { // bp -> "3,43%"
    const s = String(Math.round(bp)).padStart(3, '0');
    return s.slice(0, -2) + ',' + s.slice(-2) + '%';
  }

  /**
   * Interpreta o texto digitado ("10.200,00", "10200", "R$ 1.000,5") em centavos.
   * Retorna { ok:true, centavos } ou { ok:false, erro }.
   */
  function parseBRL(texto) {
    if (typeof texto !== 'string') return { ok: false, erro: 'Digite um valor em reais.' };
    let t = texto.replace(/R\$/gi, '').replace(/\s/g, '');
    if (t === '') return { ok: false, erro: 'Digite quanto você quer investir.' };
    if (t.startsWith('-')) return { ok: false, erro: 'O valor precisa ser maior que zero.' };
    if (!/^[\d.,]+$/.test(t)) return { ok: false, erro: 'Use só números, ponto e vírgula. Exemplo: 10.200,00' };
    let intPart, decPart = '';
    const lastComma = t.lastIndexOf(',');
    if (lastComma !== -1) {
      intPart = t.slice(0, lastComma).replace(/\./g, '');
      decPart = t.slice(lastComma + 1);
      if (decPart.includes('.') || decPart.includes(',')) return { ok: false, erro: 'Valor inválido. Exemplo: 10.200,00' };
      if (decPart.length > 2) return { ok: false, erro: 'Use no máximo 2 casas depois da vírgula.' };
    } else {
      // sem vírgula: pontos são separadores de milhar (1.000 / 10.200) ou um decimal único (10.5)
      const dots = (t.match(/\./g) || []).length;
      if (dots === 0) intPart = t;
      else if (/^\d{1,3}(\.\d{3})+$/.test(t)) intPart = t.replace(/\./g, '');
      else if (dots === 1 && /^\d+\.\d{1,2}$/.test(t)) { [intPart, decPart] = t.split('.'); }
      else return { ok: false, erro: 'Valor inválido. Exemplo: 10.200,00' };
    }
    if (intPart === '' ) intPart = '0';
    if (!/^\d+$/.test(intPart) || (decPart !== '' && !/^\d+$/.test(decPart))) return { ok: false, erro: 'Valor inválido. Exemplo: 10.200,00' };
    const centavos = B(intPart) * 100n + B((decPart + '00').slice(0, 2));
    if (centavos < B(PARAMETROS.aporteMinimoPermitidoCentavos)) return { ok: false, erro: 'O valor precisa ser maior que zero.' };
    if (centavos > B(PARAMETROS.aporteMaximoPermitidoCentavos)) return { ok: false, erro: 'Nesta simulação o limite é R$ 10.000.000,00.' };
    return { ok: true, centavos: Number(centavos) };
  }

  // ---------------------------------------------------------------- simulação
  /**
   * Caminho do dinheiro: R$ -> (IOF) -> (câmbio com spread) -> (taxa da estrutura) -> cotas.
   * Ordem das cobranças (fixa e publicada):
   *   1) IOF sobre o aporte, em R$, ANTES da conversão;
   *   2) conversão em US$ pelo câmbio efetivo = cotação × (1 + spread);
   *   3) taxa fixa da estrutura, em US$, DEPOIS da conversão;
   *   4) emissão de cotas inteiras (arredonda para BAIXO); o troco fica de saldo em US$.
   * Arredondamento monetário: metade para cima, ao centavo.
   */
  function simular(aporteCentavos, cenario, parametros) {
    const P = Object.assign({}, PARAMETROS, parametros || {});
    const cen = cenario || CENARIOS[0];
    const A = toBig(aporteCentavos, 'aporte');
    if (A < B(P.aporteMinimoPermitidoCentavos)) throw new RangeError('aporte deve ser maior que zero');
    if (A > B(P.aporteMaximoPermitidoCentavos)) throw new RangeError('aporte acima do limite da simulação');

    const q = B(cen.cotacaoX10000);
    const s = B(cen.spreadBp);
    const taxa = B(cen.taxaUsdCentavos);
    const preco = B(P.precoCotaUsdCentavos);

    // 1) IOF
    const iof = divRound(A * B(P.iofBp), 10000n);
    const brlLiq = A - iof;

    // 2) câmbio efetivo e conversão (exata, arredondada uma única vez ao centavo de dólar)
    const efetivoX10000 = divRound(q * (10000n + s), 10000n); // só para exibição (4 casas)
    const usdConv = divRound(brlLiq * 100000000n, q * (10000n + s));

    // 3) taxa da estrutura
    const taxaCobrada = usdConv < taxa ? usdConv : taxa;
    const usdAposTaxa = usdConv - taxaCobrada;

    // 4) cotas inteiras e saldo residual
    const cotas = usdAposTaxa / preco;           // divisão inteira = arredonda para baixo
    const residual = usdAposTaxa - cotas * preco;

    // Custos expressos em R$ ao valor de TELA (cotação sem spread), para somarem com o aporte.
    const emReaisDeTela = (usdCents) => divRound(usdCents * q, 10000n);
    const spreadBRL = brlLiq - emReaisDeTela(usdConv);
    const taxaBRL = emReaisDeTela(taxaCobrada);
    const cotasBRL = emReaisDeTela(cotas * preco);
    const residualBRL = emReaisDeTela(residual);
    const arredondamentoBRL = emReaisDeTela(usdConv) - taxaBRL - cotasBRL - residualBRL; // sobra de centavos
    const custoTotalBRL = iof + spreadBRL + taxaBRL + (arredondamentoBRL > 0n ? arredondamentoBRL : 0n);
    const somaConferencia = iof + spreadBRL + taxaBRL + arredondamentoBRL + cotasBRL + residualBRL;
    const custoTotalBp = divRound(custoTotalBRL * 10000n, A);

    const n = (x) => Number(x);
    const viavel = cotas >= 1n;

    // Bloqueio (decisão do time): se o aporte não chega a 1 cota inteira, a operação NÃO é feita.
    // Nada é convertido e nada é cobrado: o valor continua inteiro com a pessoa. A conta acima fica
    // só como "conta de teste", para explicar o motivo. Assim nenhum centavo desaparece.
    const bloqueio = viavel ? null : {
      motivo: usdConv <= taxa ? 'taxa' : 'cota',   // 'taxa': nem cobre a taxa fixa · 'cota': cobre a taxa, mas não fecha 1 cota
      usdDisponivelCentavos: n(usdConv),
      usdNecessarioCentavos: n(taxa + preco),
      usdFaltaCentavos: n(taxa + preco - usdConv),
    };
    // Custo efetivo por dólar (inspirado no VET do Banco Central): reais que saíram da conta por dólar comprado,
    // contando câmbio com spread e imposto. NÃO inclui a taxa da estrutura, que é cobrada depois, em dólar.
    const custoEfetivoX10000 = usdConv > 0n ? divRound(A * 1000000n, usdConv * 100n) : 0n;
    const z = (x) => (viavel ? n(x) : 0);

    const passos = [
      {
        id: 'aporte', titulo: 'Você envia',
        antes: { valor: n(A), moeda: 'BRL' }, depois: { valor: n(A), moeda: 'BRL' }, custo: null,
        formula: 'aporte = ' + formatBRL(n(A)),
        pergunta: 'Quanto você quer investir?',
      },
      {
        id: 'iof', titulo: 'IOF (imposto simulado)',
        antes: { valor: n(A), moeda: 'BRL' }, depois: { valor: n(brlLiq), moeda: 'BRL' },
        custo: { valor: n(iof), moeda: 'BRL' },
        formula: formatBRL(n(A)) + ' × ' + formatPct(P.iofBp) + ' = ' + formatBRL(n(iof)) + ' → ' +
          formatBRL(n(A)) + ' − ' + formatBRL(n(iof)) + ' = ' + formatBRL(n(brlLiq)),
      },
      {
        id: 'cambio', titulo: 'Câmbio: reais viram dólares',
        antes: { valor: n(brlLiq), moeda: 'BRL' }, depois: { valor: n(usdConv), moeda: 'USD' },
        custo: { valor: n(spreadBRL), moeda: 'BRL' },
        formula: 'câmbio efetivo = ' + formatTaxaCambio(cen.cotacaoX10000) + ' × (1 + ' + formatPct(cen.spreadBp) + ') = ' +
          formatTaxaCambio(n(efetivoX10000)) + ' R$/US$ → ' + formatBRL(n(brlLiq)) + ' ÷ ' + formatTaxaCambio(n(efetivoX10000)) +
          ' = ' + formatUSD(n(usdConv)),
        detalhe: { cotacaoX10000: cen.cotacaoX10000, spreadBp: cen.spreadBp, efetivoX10000: n(efetivoX10000) },
      },
      {
        id: 'taxa', titulo: 'Taxa da estrutura',
        antes: { valor: n(usdConv), moeda: 'USD' }, depois: { valor: n(usdAposTaxa), moeda: 'USD' },
        custo: { valor: n(taxaCobrada), moeda: 'USD' },
        formula: formatUSD(n(usdConv)) + ' − ' + formatUSD(n(taxaCobrada)) + ' = ' + formatUSD(n(usdAposTaxa)),
      },
      {
        id: 'cotas', titulo: 'Cotas emitidas',
        antes: { valor: n(usdAposTaxa), moeda: 'USD' }, depois: { valor: n(cotas), moeda: 'COTAS' },
        custo: null,
        formula: formatUSD(n(usdAposTaxa)) + ' ÷ ' + formatUSD(n(preco)) + ' por cota = ' + n(cotas) + ' cota(s) inteira(s)' +
          ' · sobra ' + formatUSD(n(residual)) + ' (saldo residual)',
      },
    ];

    return {
      versao: 1,
      entrada: { aporteCentavos: n(A), cenarioId: cen.id },
      cenario: { id: cen.id, nome: cen.nome, descricao: cen.descricao, cotacaoX10000: cen.cotacaoX10000, spreadBp: cen.spreadBp, taxaUsdCentavos: cen.taxaUsdCentavos },
      parametros: { versaoTabela: P.versaoTabela, iofBp: P.iofBp, precoCotaUsdCentavos: P.precoCotaUsdCentavos },
      passos,
      resultado: {
        viavel,
        cotas: n(cotas),
        valorCotasUsdCentavos: n(cotas * preco),
        saldoResidualUsdCentavos: n(residual),
        usdConvertidoCentavos: n(usdConv),
        usdAposTaxaCentavos: n(usdAposTaxa),
        brlLiquidoAposIofCentavos: n(brlLiq),
        cambioEfetivoX10000: n(efetivoX10000),
        custoEfetivoPorUsdX10000: n(custoEfetivoX10000),
        bloqueio,
      },
      custosBRL: {
        iof: z(iof), spread: z(spreadBRL), taxa: z(taxaBRL), arredondamento: z(arredondamentoBRL),
        total: z(custoTotalBRL), totalBp: z(custoTotalBp),
      },
      destinoDoDinheiroBRL: {
        cotas: z(cotasBRL), saldoResidual: z(residualBRL),
        iof: z(iof), spread: z(spreadBRL), taxa: z(taxaBRL), arredondamento: z(arredondamentoBRL),
        naoEnviado: viavel ? 0 : n(A),   // operação bloqueada: o valor inteiro continua com a pessoa
      },
      conferencia: { aporte: n(A), soma: viavel ? n(somaConferencia) : n(A), ok: viavel ? somaConferencia === A : true },
    };
  }

  /** Menor aporte (em centavos) que compra pelo menos 1 cota nesse cenário (busca binária). */
  function aporteMinimo(cenario, parametros) {
    const P = Object.assign({}, PARAMETROS, parametros || {});
    let lo = B(P.aporteMinimoPermitidoCentavos), hi = B(P.aporteMaximoPermitidoCentavos);
    const ok = (v) => simular(v, cenario, parametros).resultado.cotas >= 1;
    if (!ok(hi)) return null;
    while (lo < hi) {
      const mid = (lo + hi) / 2n;
      if (ok(mid)) hi = mid; else lo = mid + 1n;
    }
    return Number(lo);
  }

  /**
   * Caminho de volta (resgate), com premissas DIDÁTICAS do time:
   *  cotas × preço + saldo residual (US$) − taxa fixa (US$) → vendido a cotação × (1 − spread). Sem IOF.
   */
  function resgatar(cotas, saldoResidualUsdCentavos, cenario, parametros) {
    const P = Object.assign({}, PARAMETROS, parametros || {});
    const cen = cenario || CENARIOS[0];
    const q = B(cen.cotacaoX10000), s = B(cen.spreadBp);
    const bruto = B(cotas) * B(P.precoCotaUsdCentavos) + B(saldoResidualUsdCentavos || 0);
    const taxa = bruto < B(P.resgateTaxaUsdCentavos) ? bruto : B(P.resgateTaxaUsdCentavos);
    const liq = bruto - taxa;
    const cambioVendaX10000 = divRound(q * (10000n - s), 10000n);
    const brl = divRound(liq * q * (10000n - s), 100000000n);
    return {
      cotas: Number(cotas),
      usdBrutoCentavos: Number(bruto), taxaUsdCentavos: Number(taxa), usdLiquidoCentavos: Number(liq),
      cambioVendaX10000: Number(cambioVendaX10000), brlRecebidoCentavos: Number(brl),
      formula: formatUSD(Number(bruto)) + ' − ' + formatUSD(Number(taxa)) + ' = ' + formatUSD(Number(liq)) +
        ' → ' + formatUSD(Number(liq)) + ' × ' + formatTaxaCambio(Number(cambioVendaX10000)) + ' = ' + formatBRL(Number(brl)),
    };
  }

  /** Código de conferência: mesmas entradas e saídas => mesmo código (FNV-1a 32 bits). */
  function codigoRecibo(sim) {
    const base = [sim.parametros.versaoTabela, sim.entrada.aporteCentavos, sim.cenario.id, sim.cenario.cotacaoX10000, sim.cenario.spreadBp,
      sim.cenario.taxaUsdCentavos, sim.parametros.iofBp, sim.parametros.precoCotaUsdCentavos,
      sim.resultado.cotas, sim.resultado.saldoResidualUsdCentavos].join('|');
    let h = 0x811c9dc5;
    for (let i = 0; i < base.length; i++) {
      h ^= base.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return 'HL2-' + h.toString(16).toUpperCase().padStart(8, '0');
  }

  /** Trilha de auditoria: uma linha por passo, pronta para virar CSV/tabela. */
  function trilha(sim) {
    const un = (m, v) => m === 'BRL' ? formatBRL(v) : m === 'USD' ? formatUSD(v) : v + ' cotas';
    return sim.passos.map((p, i) => ({
      ordem: i + 1, etapa: p.titulo, antes: un(p.antes.moeda, p.antes.valor), depois: un(p.depois.moeda, p.depois.valor),
      custo: p.custo ? un(p.custo.moeda, p.custo.valor) : '—', conta: p.formula,
    }));
  }

  return { PARAMETROS, CENARIOS, divRound, parseBRL, simular, aporteMinimo, resgatar, codigoRecibo, trilha,
    formatCentavos, formatBRL, formatUSD, formatTaxaCambio, formatPct };
});
