#!/usr/bin/env python3
"""
Gera conferencia/conferencia.xlsx: a planilha de conferência do time (Hacklab Glina · D-2).

A planilha refaz a conta com FÓRMULAS à vista (nada de resultado digitado) e compara:
  1. os exemplos A e B com os números esperados do enunciado;
  2. 54 casos (18 aportes × 3 cenários) com as cotas que o motor (js/engine.js) calculou.

Uso:  python3 conferencia/gerar_planilha.py     (precisa de openpyxl e de node para ler o motor)
"""
import json, os, subprocess
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
APORTES = [100, 999, 3000, 5000, 5200, 10000, 49999, 50000, 100000, 123456, 500000, 1020000,
           1020001, 2500000, 5000000, 9999999, 100000000, 1000000000]   # centavos, os mesmos do conferir.py

# O que o motor respondeu (para comparar com as fórmulas da planilha)
JS = ("const E=require(%r);const A=%s;const o=[];for(const c of E.CENARIOS)for(const a of A){const s=E.simular(a,c);"
      "o.push([a,c.id,s.resultado.cotas,s.resultado.saldoResidualUsdCentavos,s.custosBRL.total,s.resultado.bloqueio?1:0])}"
      "console.log(JSON.stringify({v:E.PARAMETROS.versaoTabela,o}))") % (os.path.join(RAIZ, 'js', 'engine.js'), json.dumps(APORTES))
motor = json.loads(subprocess.check_output(['node', '-e', JS], text=True))

F = 'Arial'
normal, negr = Font(name=F, size=10), Font(name=F, size=10, bold=True)
titulo = Font(name=F, size=14, bold=True, color='234F5E')
azul = Font(name=F, size=10, color='0000FF')            # entradas digitadas
verde = Font(name=F, size=10, color='008000')           # vínculos com outra aba
cab = PatternFill('solid', fgColor='DCEAF0'); amarelo = PatternFill('solid', fgColor='FFFF00'); okf = PatternFill('solid', fgColor='EAF5EE')
fina = Side(style='thin', color='C9B8A6'); borda = Border(top=fina, bottom=fina, left=fina, right=fina)
BRL, USD, PCT, TX = '"R$" #,##0.00', '"US$" #,##0.00', '0.00%', '0.0000'

wb = Workbook()

# ------------------------------------------------------------------ aba Parâmetros
p = wb.active; p.title = 'Parametros'
p['A1'] = 'Tabela de parâmetros (FICTÍCIOS) · versão ' + motor['v']; p['A1'].font = titulo
p['A2'] = 'Texto azul = valor digitado. Fonte: enunciado e guia do Desafio 2 do Hacklab Glina 2026 (cenários A e B). O cenário C e as regras de arredondamento são decisões do time.'
p['A2'].font = normal
for j, h in enumerate(['Parâmetro', 'Cenário A', 'Cenário B', 'Cenário C', 'Moeda e base', 'Origem'], 1):
    c = p.cell(row=4, column=j, value=h); c.font = negr; c.fill = cab; c.border = borda
linhas = [
    ('Cotação de tela (R$ por US$)', 5.0, 5.5, 5.0, 'R$ por US$', 'Enunciado (C repete A)', TX),
    ('Spread da corretora', 0.02, 0.02, 0.01, 'sobre a cotação', 'Enunciado (C: time)', PCT),
    ('IOF simulado', 0.01, 0.01, 0.01, 'sobre o aporte, em R$, antes da conversão', 'Enunciado. Hipótese didática, não a alíquota real', PCT),
    ('Taxa fixa da estrutura', 10, 10, 5, 'US$, depois da conversão', 'Enunciado (C: time)', USD),
    ('Preço da cota', 10, 10, 10, 'US$ por cota', 'Enunciado', USD),
]
for i, (nome, a, b, c_, base, origem, fmt) in enumerate(linhas, 5):
    p.cell(row=i, column=1, value=nome).font = negr
    for j, v in enumerate((a, b, c_), 2):
        x = p.cell(row=i, column=j, value=v); x.font = azul; x.number_format = fmt
    p.cell(row=i, column=5, value=base).font = normal; p.cell(row=i, column=6, value=origem).font = normal
    for j in range(1, 7): p.cell(row=i, column=j).border = borda
regras = ['Regras (decisões do time, publicadas em docs/parametros.md):',
          '1. Ordem: IOF sobre o aporte → conversão pelo câmbio efetivo = cotação × (1 + spread) → taxa fixa em dólar → cotas.',
          '2. Dinheiro arredonda ao centavo, metade para cima (função ARRED).',
          '3. Só existe cota inteira: a quantidade arredonda para baixo (função INT). O troco fica em dólar com o investidor e não é custo.',
          '4. Se o aporte não fecha 1 cota inteira, a operação é bloqueada: nada é convertido e nada é cobrado.',
          '5. Custos em reais usam a cotação de tela (sem spread), para que aporte = custos + cotas + troco.']
for i, t in enumerate(regras, 11):
    p.cell(row=i, column=1, value=t).font = negr if i == 11 else normal
for col, w in zip('ABCDEF', (34, 13, 13, 13, 40, 48)): p.column_dimensions[col].width = w

# ------------------------------------------------------------------ bloco de conta (reutilizado em duas abas)
ROT = ['Aporte (R$)', 'IOF simulado (R$)', 'Sobra para trocar (R$)', 'Câmbio efetivo (R$ por US$)', 'Dólares comprados (US$)',
       'Taxa fixa cobrada (US$)', 'Dólares depois da taxa (US$)', 'Cotas (inteiras)', 'Troco em dólar (US$)', 'Situação',
       'Custo: IOF (R$)', 'Custo: spread (R$)', 'Custo: taxa (R$)', 'Diferença de centavos (R$)', 'Custo total (R$)', 'Custo total ÷ aporte',
       'Valor das cotas (R$, cotação de tela)', 'Troco (R$, cotação de tela)', 'Conferência: custos + cotas + troco (R$)', 'Fecha com o aporte?',
       'Custo efetivo por dólar (R$ por US$)']
FMT = [BRL, BRL, BRL, TX, USD, USD, USD, '0', USD, None, BRL, BRL, BRL, BRL, BRL, PCT, BRL, BRL, BRL, None, TX]

def bloco(ws, r0, aporte_ref):
    """Escreve a conta nas colunas B, C, D (cenários A, B, C) a partir da linha r0. Devolve o nº da linha de cada rótulo."""
    L = {nome: r0 + i for i, nome in enumerate(ROT)}
    for i, nome in enumerate(ROT):
        ws.cell(row=r0 + i, column=1, value=nome).font = negr
    for col, pc in zip('BCD', 'BCD'):
        P = lambda n: "Parametros!$%s$%d" % (pc, n)          # 5 cotação · 6 spread · 7 IOF · 8 taxa · 9 preço
        c = lambda nome: '%s%d' % (col, L[nome])
        ok = '%s>=1' % c('Cotas (inteiras)')
        fx = {
            'Aporte (R$)': '=%s' % aporte_ref,
            'IOF simulado (R$)': '=ROUND(%s*%s,2)' % (c('Aporte (R$)'), P(7)),
            'Sobra para trocar (R$)': '=%s-%s' % (c('Aporte (R$)'), c('IOF simulado (R$)')),
            'Câmbio efetivo (R$ por US$)': '=%s*(1+%s)' % (P(5), P(6)),
            'Dólares comprados (US$)': '=ROUND(%s/%s,2)' % (c('Sobra para trocar (R$)'), c('Câmbio efetivo (R$ por US$)')),
            'Taxa fixa cobrada (US$)': '=MIN(%s,%s)' % (P(8), c('Dólares comprados (US$)')),
            'Dólares depois da taxa (US$)': '=ROUND(%s-%s,2)' % (c('Dólares comprados (US$)'), c('Taxa fixa cobrada (US$)')),
            'Cotas (inteiras)': '=INT(ROUND(%s*100,0)/ROUND(%s*100,0))' % (c('Dólares depois da taxa (US$)'), P(9)),
            'Troco em dólar (US$)': '=ROUND(%s-%s*%s,2)' % (c('Dólares depois da taxa (US$)'), c('Cotas (inteiras)'), P(9)),
            'Situação': '=IF(%s,"executada","BLOQUEADA: nada é cobrado")' % ok,
            'Custo: IOF (R$)': '=IF(%s,%s,0)' % (ok, c('IOF simulado (R$)')),
            'Custo: spread (R$)': '=IF(%s,ROUND(%s-ROUND(%s*%s,2),2),0)' % (ok, c('Sobra para trocar (R$)'), c('Dólares comprados (US$)'), P(5)),
            'Custo: taxa (R$)': '=IF(%s,ROUND(%s*%s,2),0)' % (ok, c('Taxa fixa cobrada (US$)'), P(5)),
            'Valor das cotas (R$, cotação de tela)': '=IF(%s,ROUND(%s*%s*%s,2),0)' % (ok, c('Cotas (inteiras)'), P(9), P(5)),
            'Troco (R$, cotação de tela)': '=IF(%s,ROUND(%s*%s,2),0)' % (ok, c('Troco em dólar (US$)'), P(5)),
            'Diferença de centavos (R$)': '=IF(%s,ROUND(ROUND(%s*%s,2)-%s-%s-%s,2),0)' % (ok, c('Dólares comprados (US$)'), P(5), c('Custo: taxa (R$)'), c('Valor das cotas (R$, cotação de tela)'), c('Troco (R$, cotação de tela)')),
            'Custo total (R$)': '=%s+%s+%s+MAX(0,%s)' % (c('Custo: IOF (R$)'), c('Custo: spread (R$)'), c('Custo: taxa (R$)'), c('Diferença de centavos (R$)')),
            'Custo total ÷ aporte': '=IF(%s>0,%s/%s,0)' % (c('Aporte (R$)'), c('Custo total (R$)'), c('Aporte (R$)')),
            'Conferência: custos + cotas + troco (R$)': '=IF(%s,ROUND(%s+%s+%s+%s+%s+%s,2),%s)' % (ok, c('Custo: IOF (R$)'), c('Custo: spread (R$)'), c('Custo: taxa (R$)'), c('Diferença de centavos (R$)'), c('Valor das cotas (R$, cotação de tela)'), c('Troco (R$, cotação de tela)'), c('Aporte (R$)')),
            'Fecha com o aporte?': '=IF(ROUND(%s-%s,2)=0,"OK","DIVERGE")' % (c('Conferência: custos + cotas + troco (R$)'), c('Aporte (R$)')),
            'Custo efetivo por dólar (R$ por US$)': '=IF(%s>0,ROUND(%s/%s,4),0)' % (c('Dólares comprados (US$)'), c('Aporte (R$)'), c('Dólares comprados (US$)')),
        }
        for nome, fmt in zip(ROT, FMT):
            x = ws[c(nome)]; x.value = fx[nome]; x.font = normal; x.border = borda
            if fmt: x.number_format = fmt
            if nome in ('Cotas (inteiras)', 'Situação', 'Fecha com o aporte?'): x.font = negr
    return L

def cabecalho(ws, linha):
    for j, h in enumerate(['Etapa', 'Cenário A · Dólar a R$ 5,00', 'Cenário B · Dólar a R$ 5,50', 'Cenário C · Custos menores'], 1):
        c = ws.cell(row=linha, column=j, value=h); c.font = negr; c.fill = cab; c.border = borda
    for col, w in zip('ABCDEFG', (40, 24, 24, 26, 3, 22, 14)): ws.column_dimensions[col].width = w

# ------------------------------------------------------------------ aba Exemplos A e B
e = wb.create_sheet('Exemplos A e B')
e['A1'] = 'Conferência dos exemplos A e B do enunciado'; e['A1'].font = titulo
e['A2'] = 'Aporte dos exemplos (R$):'; e['A2'].font = negr
e['B2'] = 10200; e['B2'].font = azul; e['B2'].number_format = BRL
e['C2'] = 'Fonte: enunciado do Desafio 2 (exemplos A e B). O cenário C é do time.'; e['C2'].font = normal
cabecalho(e, 4)
L = bloco(e, 5, '$B$2')
r = 5 + len(ROT) + 1
e.cell(row=r, column=1, value='Esperado pelo enunciado').font = titulo
esperado = [('Dólares comprados (US$)', 1980, 1800, USD), ('Dólares depois da taxa (US$)', 1970, 1790, USD), ('Cotas (inteiras)', 197, 179, '0')]
for i, (nome, a, b, fmt) in enumerate(esperado, r + 1):
    e.cell(row=i, column=1, value=nome + ': esperado').font = negr
    for col, v in (('B', a), ('C', b)):
        x = e['%s%d' % (col, i)]; x.value = v; x.font = azul; x.number_format = fmt; x.border = borda
    e.cell(row=i, column=4, value='(o enunciado não traz o cenário C)').font = normal
rr = r + 1 + len(esperado)
e.cell(row=rr, column=1, value='Planilha bate com o enunciado?').font = negr
for col in 'BC':
    cond = ','.join('%s%d=%s%d' % (col, L[nome], col, r + 1 + i) for i, (nome, *_r) in enumerate(esperado))
    x = e['%s%d' % (col, rr)]; x.value = '=IF(AND(%s),"OK","DIVERGE")' % cond; x.font = negr; x.fill = okf; x.border = borda

# ------------------------------------------------------------------ aba Simule
s = wb.create_sheet('Simule')
s['A1'] = 'Faça a sua conferência'; s['A1'].font = titulo
s['A2'] = 'Digite um aporte (R$) na célula amarela:'; s['A2'].font = negr
s['B2'] = 7345.67; s['B2'].font = azul; s['B2'].fill = amarelo; s['B2'].number_format = BRL
s['C2'] = 'Só esta célula deve ser alterada. O valor de exemplo (R$ 7.345,67) gera troco em dólar.'; s['C2'].font = normal
cabecalho(s, 4)
bloco(s, 5, '$B$2')

# ------------------------------------------------------------------ aba Motor x Planilha
m = wb.create_sheet('Motor x Planilha')
m['A1'] = 'Planilha × motor de cálculo (js/engine.js, tabela v%s)' % motor['v']; m['A1'].font = titulo
m['A2'] = 'Colunas A, B e I a K (azul): entradas e respostas do motor, coladas pelo gerar_planilha.py. Colunas C a H e L a N: fórmulas desta planilha.'; m['A2'].font = normal
n = len(motor['o']); p0 = 6
m['A3'] = 'Casos conferidos:'; m['A3'].font = negr; m['B3'] = '=COUNTA(A%d:A%d)' % (p0, p0 + n - 1)
m['C3'] = 'Divergências:'; m['C3'].font = negr; m['D3'] = '=COUNTIF(N%d:N%d,"DIVERGE")' % (p0, p0 + n - 1); m['D3'].font = negr; m['D3'].fill = okf
m['E3'] = '=IF(D3=0,"Tudo bate","Há divergências")'; m['E3'].font = negr
cabs = ['Aporte (R$)', 'Cenário', 'IOF (R$)', 'Dólares comprados (US$)', 'Depois da taxa (US$)', 'Cotas (planilha)', 'Troco (US$, planilha)', 'Custo total (R$, planilha)',
        'Cotas (motor)', 'Troco (US$, motor)', 'Custo total (R$, motor)', 'Cotas batem?', 'Troco bate?', 'Resultado']
for j, h in enumerate(cabs, 1):
    c = m.cell(row=p0 - 1, column=j, value=h); c.font = negr; c.fill = cab; c.border = borda; c.alignment = Alignment(wrap_text=True, vertical='top')
    m.column_dimensions[get_column_letter(j)].width = 15
PP = lambda n_, i: 'INDEX(Parametros!$B$%d:$D$%d,MATCH($B%d,{"A","B","C"},0))' % (n_, n_, i)
for k, (ap, cen, cotas, troco, custo, bloq) in enumerate(motor['o']):
    i = p0 + k
    m['A%d' % i] = ap / 100; m['B%d' % i] = cen
    m['C%d' % i] = '=ROUND(A%d*%s,2)' % (i, PP(7, i))
    m['D%d' % i] = '=ROUND((A%d-C%d)/(%s*(1+%s)),2)' % (i, i, PP(5, i), PP(6, i))
    m['E%d' % i] = '=ROUND(D%d-MIN(%s,D%d),2)' % (i, PP(8, i), i)
    m['F%d' % i] = '=INT(ROUND(E%d*100,0)/ROUND(%s*100,0))' % (i, PP(9, i))
    m['G%d' % i] = '=ROUND(E%d-F%d*%s,2)' % (i, i, PP(9, i))
    # custo total em R$ = IOF + spread + taxa (+ centavos), zero se bloqueada
    m['H%d' % i] = ('=IF(F{i}>=1,C{i}+ROUND((A{i}-C{i})-ROUND(D{i}*{q},2),2)+ROUND(MIN({t},D{i})*{q},2)'
                    '+MAX(0,ROUND(ROUND(D{i}*{q},2)-ROUND(MIN({t},D{i})*{q},2)-ROUND(F{i}*{pc}*{q},2)-ROUND(G{i}*{q},2),2)),0)').format(i=i, q=PP(5, i), t=PP(8, i), pc=PP(9, i))
    m['I%d' % i] = cotas; m['J%d' % i] = troco / 100; m['K%d' % i] = custo / 100
    m['L%d' % i] = '=IF(F%d=I%d,"OK","DIVERGE")' % (i, i)
    m['M%d' % i] = '=IF(ROUND(G%d-J%d,2)=0,"OK","DIVERGE")' % (i, i)
    m['N%d' % i] = '=IF(AND(L%d="OK",M%d="OK",ROUND(H%d-K%d,2)=0),"OK","DIVERGE")' % (i, i, i, i)
    for col in 'ABCDEFGHIJKLMN':
        x = m['%s%d' % (col, i)]; x.border = borda
        x.font = azul if col in 'ABIJK' else normal
        x.number_format = {'A': BRL, 'C': BRL, 'H': BRL, 'K': BRL, 'D': USD, 'E': USD, 'G': USD, 'J': USD}.get(col, 'General')
m['A%d' % (p0 + n + 1)] = ('Observação: nos casos bloqueados (cotas = 0) a operação não é feita. '
                            'As colunas de troco (G e J) comparam a conta de teste, e o custo cobrado (H e K) é R$ 0,00.'); m['A%d' % (p0 + n + 1)].font = normal
m.freeze_panes = 'A%d' % p0

saida = os.path.join(AQUI, 'conferencia.xlsx')
wb.save(saida)
print('planilha gravada em', saida, '·', n, 'casos')
