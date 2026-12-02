// Testes automatizados do motor. Rodar:  node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../js/engine.js');

const [A, B, C] = E.CENARIOS;
const R = (reais) => Math.round(reais * 100);

test('Exemplo A do catálogo: R$ 10.200 → 197 cotas, passo a passo', () => {
  const s = E.simular(R(10200), A);
  assert.equal(s.custosBRL.iof, 10200);                     // R$ 102,00
  assert.equal(s.resultado.brlLiquidoAposIofCentavos, 1009800);
  assert.equal(s.resultado.cambioEfetivoX10000, 51000);     // 5,1000
  assert.equal(s.resultado.usdConvertidoCentavos, 198000);  // US$ 1.980,00
  assert.equal(s.resultado.usdAposTaxaCentavos, 197000);    // US$ 1.970,00
  assert.equal(s.resultado.cotas, 197);
  assert.equal(s.resultado.saldoResidualUsdCentavos, 0);
});

test('Exemplo B do catálogo: só a cotação muda → 179 cotas', () => {
  const s = E.simular(R(10200), B);
  assert.equal(s.resultado.cambioEfetivoX10000, 56100);     // 5,6100
  assert.equal(s.resultado.usdConvertidoCentavos, 180000);  // US$ 1.800,00
  assert.equal(s.resultado.usdAposTaxaCentavos, 179000);
  assert.equal(s.resultado.cotas, 179);
});

test('Cenário C (custos menores): 199 cotas e saldo residual de US$ 4,60', () => {
  const s = E.simular(R(10200), C);
  assert.equal(s.resultado.usdConvertidoCentavos, 199960);
  assert.equal(s.resultado.cotas, 199);
  assert.equal(s.resultado.saldoResidualUsdCentavos, 460);
});

test('Custos em R$ do exemplo A fecham: 102 + 198 + 50 = 350 e cotas valem R$ 9.850', () => {
  const s = E.simular(R(10200), A);
  assert.equal(s.custosBRL.spread, 19800);
  assert.equal(s.custosBRL.taxa, 5000);
  assert.equal(s.custosBRL.total, 35000);
  assert.equal(s.destinoDoDinheiroBRL.cotas, 985000);
  assert.equal(s.conferencia.ok, true);
});

test('Reprodutível: 2.000 execuções com a mesma entrada dão exatamente a mesma saída e o mesmo código', () => {
  const ref = JSON.stringify(E.simular(R(7345.67), B));
  const cod = E.codigoRecibo(E.simular(R(7345.67), B));
  for (let i = 0; i < 2000; i++) {
    assert.equal(JSON.stringify(E.simular(R(7345.67), B)), ref);
    assert.equal(E.codigoRecibo(E.simular(R(7345.67), B)), cod);
  }
});

test('Conservação: aporte = custos + cotas + saldo residual (centavos), 3 cenários × 3.000 aportes', () => {
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (const cen of E.CENARIOS) {
    for (let i = 0; i < 3000; i++) {
      const ap = 1 + Math.floor(rnd() * rnd() * 1000000000);
      const s = E.simular(ap, cen);
      assert.equal(s.conferencia.ok, true, `aporte ${ap} cenário ${cen.id}`);
      assert.ok(Math.abs(s.custosBRL.arredondamento) <= 2, `sobra de centavos grande em ${ap}`);
      const r = s.resultado;
      assert.equal(r.valorCotasUsdCentavos + r.saldoResidualUsdCentavos, r.usdAposTaxaCentavos);
      assert.ok(r.saldoResidualUsdCentavos < E.PARAMETROS.precoCotaUsdCentavos);
    }
  }
});

test('Monotonia: aporte maior nunca rende menos cotas', () => {
  for (const cen of E.CENARIOS) {
    let ant = 0;
    for (let ap = 100; ap <= 3000000; ap += 997) {
      const c = E.simular(ap, cen).resultado.cotas;
      assert.ok(c >= ant, `queda de cotas em ${ap}`);
      ant = c;
    }
  }
});

test('Aporte mínimo: 1 cota no mínimo, 0 cotas um centavo abaixo', () => {
  for (const cen of E.CENARIOS) {
    const m = E.aporteMinimo(cen);
    assert.ok(E.simular(m, cen).resultado.cotas >= 1);
    assert.equal(E.simular(m - 1, cen).resultado.cotas, 0);
  }
  // cenário A: precisa de US$ 20,00 depois do câmbio (10 da taxa + 10 da cota).
  // Com IOF de 1% e câmbio de 5,10, isso pede ≈ R$ 103,01 (a conversão arredonda ao centavo de dólar).
  assert.equal(E.aporteMinimo(A), 10301);
  assert.equal(E.simular(10301, A).resultado.usdConvertidoCentavos, 2000);
});

test('Entradas inválidas são rejeitadas', () => {
  assert.throws(() => E.simular(0, A), RangeError);
  assert.throws(() => E.simular(-5, A), RangeError);
  assert.throws(() => E.simular(1000000001, A), RangeError);
  assert.throws(() => E.simular(1.5, A), TypeError);
  assert.throws(() => E.simular('abc', A), TypeError);
});

test('Aporte pequeno: não dá nem 1 cota e a conta ainda fecha', () => {
  const s = E.simular(R(50), A);
  assert.equal(s.resultado.viavel, false);
  assert.equal(s.resultado.cotas, 0);
  assert.equal(s.conferencia.ok, true);
});

test('Resgate (premissas didáticas): 197 cotas no mesmo dia voltam R$ 9.604,00', () => {
  const s = E.simular(R(10200), A);
  const r = E.resgatar(s.resultado.cotas, s.resultado.saldoResidualUsdCentavos, A);
  assert.equal(r.usdBrutoCentavos, 197000);
  assert.equal(r.usdLiquidoCentavos, 196000);
  assert.equal(r.brlRecebidoCentavos, 960400);
});

test('parseBRL: formatos comuns de quem digita', () => {
  const ok = (t, c) => assert.deepEqual(E.parseBRL(t), { ok: true, centavos: c }, t);
  ok('10200', 1020000); ok('10.200', 1020000); ok('10.200,00', 1020000); ok('R$ 10.200,00', 1020000);
  ok('10200,5', 1020050); ok('1.000', 100000); ok('1000,99', 100099); ok('0,01', 1); ok('10.5', 1050);
  ok('1.234.567,89', 123456789);
  for (const t of ['', '   ', 'abc', '-10', '0', '0,00', '1,234,5', '10,999', '1.2.3', '10.000.001,00', '1e5'])
    assert.equal(E.parseBRL(t).ok, false, `deveria rejeitar "${t}"`);
  assert.equal(E.parseBRL(null).ok, false);
});

test('Formatadores', () => {
  assert.equal(E.formatBRL(1020000), 'R$ 10.200,00');
  assert.equal(E.formatUSD(5), 'US$ 0,05');
  assert.equal(E.formatTaxaCambio(51000), '5,1000');
  assert.equal(E.formatPct(343), '3,43%');
  assert.equal(E.formatBRL(100000000000 / 100), 'R$ 10.000.000,00');
});

test('Bloqueio: abaixo do mínimo a operação não é feita, nada é cobrado e nenhum centavo some', () => {
  const semTaxa = E.simular(R(30), A);      // US$ 5,82 não cobre a taxa fixa de US$ 10,00
  assert.equal(semTaxa.resultado.bloqueio.motivo, 'taxa');
  assert.equal(semTaxa.resultado.bloqueio.usdFaltaCentavos, 2000 - 582);
  const semCota = E.simular(R(52), A);      // cobre a taxa, mas sobra menos que 1 cota
  assert.equal(semCota.resultado.bloqueio.motivo, 'cota');
  for (const s of [semTaxa, semCota]) {
    assert.equal(s.resultado.cotas, 0);
    assert.equal(s.custosBRL.total, 0);
    assert.equal(s.destinoDoDinheiroBRL.naoEnviado, s.entrada.aporteCentavos);
    assert.equal(s.conferencia.ok, true);
  }
  const ok = E.simular(R(10200), A);
  assert.equal(ok.resultado.bloqueio, null);
  assert.equal(ok.destinoDoDinheiroBRL.naoEnviado, 0);
});

test('Custo efetivo por dólar (estilo VET): exemplo A = R$ 10.200 ÷ US$ 1.980 = 5,1515', () => {
  assert.equal(E.simular(R(10200), A).resultado.custoEfetivoPorUsdX10000, 51515);
  assert.equal(E.simular(R(10200), E.CENARIOS[1]).resultado.custoEfetivoPorUsdX10000, 56667);
});

test('Versão da tabela de parâmetros acompanha a simulação e entra no código do recibo', () => {
  const s = E.simular(R(10200), A);
  assert.equal(s.parametros.versaoTabela, E.PARAMETROS.versaoTabela);
  const outra = E.simular(R(10200), A, { versaoTabela: '9.9' });
  assert.notEqual(E.codigoRecibo(s), E.codigoRecibo(outra));
});

test('Conferência cruzada: motor (JS) × conta independente (Python, frações exatas)', () => {
  const csv = fs.readFileSync(path.join(__dirname, '..', 'conferencia', 'conferencia.csv'), 'utf8').trim().split(/\r?\n/);
  const head = csv.shift().split(',');
  assert.ok(csv.length >= 40);
  for (const linha of csv) {
    const v = Object.fromEntries(linha.split(',').map((x, i) => [head[i], x]));
    const cen = E.CENARIOS.find((c) => c.id === v.cenario);
    const s = E.simular(Number(v.aporte_centavos), cen);
    const msg = `aporte ${v.aporte_centavos} cenário ${v.cenario}`;
    assert.equal(s.passos[1].custo.valor, Number(v.iof_centavos), msg);                 // conta de teste (vale também para aportes bloqueados)
    if (!s.resultado.bloqueio) assert.equal(s.custosBRL.iof, Number(v.iof_centavos), msg); // custo cobrado de fato
    assert.equal(s.resultado.brlLiquidoAposIofCentavos, Number(v.liquido_centavos), msg);
    assert.equal(s.resultado.usdConvertidoCentavos, Number(v.usd_convertido_centavos), msg);
    assert.equal(s.resultado.usdAposTaxaCentavos, Number(v.usd_apos_taxa_centavos), msg);
    assert.equal(s.resultado.cotas, Number(v.cotas), msg);
    assert.equal(s.resultado.saldoResidualUsdCentavos, Number(v.saldo_residual_usd_centavos), msg);
    assert.equal(s.resultado.bloqueio ? s.resultado.bloqueio.motivo : '', v.bloqueio, msg);
    assert.equal(s.resultado.custoEfetivoPorUsdX10000, Number(v.custo_efetivo_por_usd_x10000), msg);
  }
});
