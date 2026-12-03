#!/usr/bin/env python3
"""Teste de fumaça da interface (Playwright + Chrome). Uso: python3 tests/ui_smoke.py
Confere: entrada única, erros claros, extremos, troca de cenário, link compartilhável,
recibo com o mesmo código, alerta de custo, KYC separado do custo, ausência de erros no console."""
import asyncio, os, sys, re
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(RAIZ, 'index.html')
CHROME = os.environ.get('CHROME_BIN') or next((p for p in ('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser') if os.path.exists(p)), None)
falhas = []
def ok(cond, msg):
    print(('  ok  ' if cond else ' FALHA ') + msg)
    if not cond: falhas.append(msg)

async def texto(pg, sel): return (await pg.inner_text(sel)).replace(' ', ' ')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']) if CHROME else await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        erros = []
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.on('console', lambda m: erros.append(m.text) if m.type == 'error' and 'lina.png' not in m.text and 'ERR_FILE_NOT_FOUND' not in m.text and '404' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(300)

        print('Entrada única e exemplo A')
        ok(await pg.locator('form input[type=text], form input:not([type=range])').count() == 1, 'existe exatamente 1 campo de entrada no formulário')
        m = await texto(pg, '#manchete')
        ok('197 cotas' in m and '350,00' in m, 'R$ 10.200,00 → 197 cotas, custo R$ 350,00')

        print('Entradas inválidas e extremas')
        for entrada, trecho in [('', 'quanto você quer investir'), ('abc', 'só números'), ('-5', 'maior que zero'), ('0', 'maior que zero'),
                                ('99.999.999,00', 'limite'), ('1,234', 'no máximo 2 casas')]:
            await pg.fill('#aporte', entrada); await pg.wait_for_timeout(80)
            visivel = await pg.is_visible('#aporte-erro'); msg = (await texto(pg, '#aporte-erro')).lower() if visivel else ''
            ok(visivel and trecho in msg, f'"{entrada}" → erro claro ({msg[:50]})')
            ok(await pg.get_attribute('#aporte', 'aria-invalid') == 'true', f'"{entrada}" → aria-invalid')
        await pg.fill('#aporte', '50'); await pg.wait_for_timeout(100)
        m50 = await texto(pg, '#manchete')
        ok('nem 1 cota' in m50 and 'Nada é cobrado' in m50 and '103,01' in m50, 'R$ 50 → operação bloqueada, nada cobrado, mostra o mínimo')
        await pg.fill('#aporte', '30'); await pg.wait_for_timeout(100)
        ok('taxa fixa' in await texto(pg, '#manchete'), 'R$ 30 (não cobre a taxa) → explica o bloqueio pela taxa fixa')
        ok('Continua com você' in await texto(pg, '#destino') and 'R$ 30,00' in await texto(pg, '#destino'), 'bloqueio: a nota mostra o valor inteiro com a pessoa (nada desaparece)')
        rb = await texto(pg, '#recibo-card')
        ok('bloqueada' in rb and 'R$ 0,00' in rb and 'Continua com você' in rb, 'bloqueio: recibo diz que nada foi cobrado')
        ok('Conta de teste' in await texto(pg, '#passos'), 'bloqueio: o caminho mostra a conta de teste e quanto falta')
        await pg.fill('#aporte', '10.000.000,00'); await pg.wait_for_timeout(100)
        ok(not await pg.is_visible('#aporte-erro') and 'cotas' in await texto(pg, '#manchete'), 'limite máximo R$ 10.000.000,00 funciona')
        await pg.fill('#aporte', '10.200'); await pg.wait_for_timeout(100)

        print('Cenários')
        await pg.click('#abas [data-cen="B"]'); await pg.wait_for_timeout(100)
        ok('179 cotas' in await texto(pg, '#manchete'), 'cenário B → 179 cotas')
        await pg.click('#abas [data-cen="C"]'); await pg.wait_for_timeout(100)
        ok('199 cotas' in await texto(pg, '#manchete') and 'US$ 4,60' in await texto(pg, '#manchete'), 'cenário C → 199 cotas e troco US$ 4,60')
        ok(await pg.locator('#passos > li').count() == 5, 'cinco etapas do caminho do dinheiro')
        await pg.click('#abas [data-cen="A"]'); await pg.wait_for_timeout(100)

        print('Recibo e reprodutibilidade')
        cod1 = await texto(pg, '#recibo-card .rec-rodape strong')
        await pg.fill('#aporte', '5.000'); await pg.fill('#aporte', '10.200,00'); await pg.wait_for_timeout(100)
        ok(await texto(pg, '#recibo-card .rec-rodape strong') == cod1, f'mesma entrada → mesmo código ({cod1})')
        ok('✓' in await texto(pg, '.rec-conta'), 'conferência do recibo fecha (✓)')
        h = (await pg.locator('#recibo-card').bounding_box())['height']
        ok(h <= 900, f'recibo cabe em uma tela de 900 px (altura {h:.0f})')
        for cc in 'BC':
            await pg.click(f'#abas [data-cen="{cc}"]'); await pg.wait_for_timeout(120)
            hc = await pg.evaluate("document.querySelector('#recibo-card').offsetHeight")
            ok(hc <= 900 and f'Cenário {cc}:' in await texto(pg, '#recibo-card'), f'cenário {cc}: recibo explica o que mudou e cabe em uma tela (altura {hc:.0f})')
        await pg.click('#abas [data-cen="A"]'); await pg.wait_for_timeout(120)
        ok(await pg.locator('#recibo-card .rl-frase').count() == await pg.locator('#recibo-card .rl').count() >= 8, 'cada linha do recibo tem uma frase da Lina')
        rot = [ (await x.inner_text()).strip() for x in await pg.locator('#recibo-card .rl-rot').all() ]
        ok(all(r in rot for r in ['Você enviou', 'IOF simulado', 'Virou dólar', 'Taxa da estrutura', 'Preço de cada cota', 'Suas cotas', 'Troco', 'Custo total']), f'recibo segue o caminho: aporte, descontos, valor convertido, preço, quantidade e troco')
        vals = [ (await x.inner_text()) for x in await pg.locator('#recibo-card .rl-val').all() ]
        ok(all(('R$' in v) or ('US$' in v) or ('cota' in v) for v in vals), 'toda linha do recibo tem moeda ou unidade')
        ok('Tabela de parâmetros v' in await texto(pg, '#recibo-card .rec-rodape'), 'recibo mostra a versão da tabela de parâmetros')

        print('Link compartilhável')
        await pg.fill('#aporte', '7.345,67'); await pg.click('#abas [data-cen="B"]'); await pg.wait_for_timeout(100)
        cod_b = await texto(pg, '#recibo-card .rec-rodape strong')
        pg2 = await b.new_page(); await pg2.goto(URL + '?v=734567&c=B'); await pg2.wait_for_timeout(300)
        ok(await texto(pg2, '#recibo-card .rec-rodape strong') == cod_b, 'abrir o link reproduz o mesmo recibo')
        ok(await pg2.input_value('#aporte') == '7.345,67', 'campo vem preenchido pelo link')
        await pg2.goto(URL + '?v=abc&c=Z'); await pg2.wait_for_timeout(200)
        ok('197 cotas' in await texto(pg2, '#manchete'), 'link malformado cai no exemplo padrão sem quebrar')
        await pg2.close()

        print('Alerta de custo e taxa fixa')
        await pg.fill('#aporte', '1.000'); await pg.wait_for_timeout(100)
        ok(await pg.locator('#destino .alerta').count() == 1, 'R$ 1.000 passa do limite de 5% → alerta')
        await pg.fill('#aporte', '10.200'); await pg.wait_for_timeout(100)
        await pg.click('#abas [data-cen="A"]')
        ok(await pg.locator('#destino .alerta').count() == 0, 'R$ 10.200 não aciona o alerta')

        print('KYC separado do custo')
        antes = await texto(pg, '#manchete')
        ok('TESTE-001' in await texto(pg, '#kyc-corpo'), 'ficha cadastral usa o identificador TESTE-001')
        ok(await pg.locator('#kyc-corpo .doc').count() == 3, 'três documentos fictícios')
        esperado = {'completo': ('recebido', 'Cadastro em dia'), 'ausente': ('pendente', 'Falta o comprovante'), 'inconsistente': ('revisao', 'não bate')}
        for caso, (st, trecho) in esperado.items():
            await pg.click(f'[data-kyccaso="{caso}"]'); await pg.wait_for_timeout(100)
            ok(await pg.get_attribute('#kyc-corpo [data-doc="comprovante"]', 'data-st') == st and trecho in await texto(pg, '.kyc-msg'), f'caso "{caso}": comprovante {st}, com orientação')
            ok(len((await texto(pg, '#kyc-corpo [data-doc="comprovante"] small')).strip()) > 5, f'caso "{caso}": checklist traz orientação')
            ok(await texto(pg, '#manchete') == antes, f'caso "{caso}" não muda cotas nem custo')
        await pg.click('[data-kyccaso="ausente"]')

        print('Troca de cenário bem sinalizada')
        await pg.fill('#aporte', '10.200'); await pg.click('#abas [data-cen="A"]'); await pg.wait_for_timeout(100)
        ok('Cenário A' in await texto(pg, '#manchete .selo-cen'), 'o resultado mostra uma etiqueta com o cenário atual')
        corA = await pg.evaluate("getComputedStyle(document.querySelector('#manchete')).borderTopColor")
        await pg.click('#abas [data-cen="B"]'); await pg.wait_for_timeout(150)
        corB = await pg.evaluate("getComputedStyle(document.querySelector('#manchete')).borderTopColor")
        ok(corA != corB and await pg.evaluate("document.body.dataset.cen") == 'B', 'cada cenário tem a sua cor')
        ok('18 cotas a menos' in await texto(pg, '#manchete'), 'B mostra quantas cotas a menos que no A')
        fala = await texto(pg, '#guia-fala')
        ok('Antes, no A, eram 197' in fala and '179' in fala, 'a Lina conta o que mudou na troca de cenário')
        ok('Cenário B' in await texto(pg, '#recibo-card .recibo-topo'), 'o recibo mostra o cenário em destaque')
        await pg.click('#abas [data-cen="A"]'); await pg.wait_for_timeout(100)

        print('Recibos dos 3 aportes, quiz e bases')
        ok(await pg.locator('[data-recibo]').count() == 3, 'três aportes com botão Ver recibo')
        await pg.click('[data-recibo="100000"]'); await pg.wait_for_timeout(700)
        ok('R$ 1.000,00' in await texto(pg, '#recibo-card') and await pg.input_value('#aporte') == '1.000,00', 'Ver recibo abre o recibo explicado daquele aporte')
        await pg.fill('#aporte', '10.200'); await pg.wait_for_timeout(150)
        ok('3,43%' in await texto(pg, '#bases summary') and '3,00%' in await texto(pg, '#bases summary'), 'explica por que 3,43% e não 1% + 2%')
        ok('R$ 5,15' in await texto(pg, '#passos'), 'custo efetivo por dólar aparece na etapa do câmbio (R$ 5,15)')
        ok('5,0000' not in (await texto(pg, 'main')).replace(await texto(pg, '#como'), ''), 'fora da seção técnica, preço do dólar aparece com 2 casas (R$ 5,10, não R$ 5,1000)')
        await pg.click('[data-quiz="0:0"]'); await pg.wait_for_timeout(80)
        ok(await pg.locator('#quiz .quiz-fb.nao').count() == 1, 'quiz: resposta errada recebe dica de qual linha reler')
        await pg.click('[data-quiz="0:1"]'); await pg.click('[data-quiz="1:0"]'); await pg.wait_for_timeout(80)
        ok('acertou as 2' in await texto(pg, '#quiz'), 'quiz: as duas respostas certas fecham o placar')

        print('Resgate')
        ok('9.604,00' in await texto(pg, '#rg-saida'), 'resgate total no cenário A volta R$ 9.604,00')

        print('Memória de cálculo e acessibilidade básica')
        ok(await pg.locator('#como-corpo table').count() >= 3, 'tabelas de parâmetros, memória e conferência publicadas')
        ok('✓ bate' in await texto(pg, '#como-corpo'), 'exemplos A e B do catálogo batem na própria página')
        ok(await pg.locator('main h1').count() == 1 and await pg.get_attribute('html', 'lang') == 'pt-BR', 'um h1 e lang pt-BR')
        ok(not erros, f'sem erros de JavaScript/console {erros[:2]}')
        async with pg.expect_download() as d:
            await pg.click('#btn-csv')
        ok((await d.value).suggested_filename.endswith('.csv'), 'download do CSV da memória de cálculo')

        m = await b.new_page(viewport={'width': 360, 'height': 700}); await m.goto(URL); await m.wait_for_timeout(300)
        ok(not await m.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth'), 'sem rolagem horizontal em 360 px')

        print('Barra compacta, nota de dólar e Lina')
        falhou = []
        pg.on('requestfailed', lambda r: falhou.append(r.url))
        await pg.fill('#aporte', '10.200,00'); await pg.click('#abas [data-cen="A"]')
        await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(400)
        ok(not await pg.is_visible('#dock'), 'barra compacta escondida enquanto o formulário está visível')
        await pg.evaluate("window.scrollTo(0, document.querySelector('#caminho').offsetTop)"); await pg.wait_for_timeout(400)
        ok(await pg.is_visible('#dock'), 'barra compacta aparece ao rolar além do formulário')
        await pg.fill('#aporte-mini', '5.000'); await pg.wait_for_timeout(150)
        ok(await pg.input_value('#aporte') == '5.000', 'campo da barra sincroniza com o formulário')
        await pg.click('#dock [data-cen="B"]'); await pg.wait_for_timeout(100)
        ok(await pg.get_attribute('#dock [data-cen="B"]', 'aria-pressed') == 'true', 'botão B da barra fica selecionado')
        await pg.fill('#aporte-mini', '10.200,00'); await pg.click('#dock [data-cen="A"]'); await pg.wait_for_timeout(150)
        ok('197' in await texto(pg, '#dock-res'), 'barra mostra 197 cotas para o exemplo A')
        await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(400)
        ok(not await pg.is_visible('#dock'), 'barra some ao voltar ao topo')
        hits = pg.locator('#destino .hit')
        ok(await hits.count() >= 4, f'nota tem fatias interativas ({await hits.count()})')
        await hits.nth(1).scroll_into_view_if_needed(); await hits.nth(0).focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(150)
        ok(await pg.locator('#destino .fatia.ativa').count() == 1, 'Enter numa fatia a levanta')
        ok(len((await texto(pg, '#destino')).strip()) > 80, 'legenda explica de onde vem a fatia')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
        ok(await pg.locator('#destino .fatia.ativa').count() == 0, 'Esc desfaz a fatia levantada')
        ok(await pg.locator('#destino .lg-btn').count() >= 4, 'legenda em lista continua presente')
        ok(await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), 'sem rolagem horizontal (desktop)')
        await pg.set_viewport_size({'width': 375, 'height': 800}); await pg.wait_for_timeout(200)
        ok(await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), 'sem rolagem horizontal em 375 px')
        await pg.set_viewport_size({'width': 1280, 'height': 900})
        imgs = await pg.evaluate("[...document.images].filter(i=>i.offsetParent&&(!i.complete||i.naturalWidth===0)).map(i=>i.src)")
        ok(not imgs and not falhou, f'imagens da Lina carregam sem falhas {imgs[:2]}')

        print('Glossário: a Lina explica palavras')
        await pg.evaluate("window.scrollTo(0, document.querySelector('#recibo').offsetTop - 80)"); await pg.wait_for_timeout(200)
        ok(await pg.locator('#recibo-card .termo').count() >= 5, 'recibo tem palavras marcadas para a Lina explicar')
        termo = pg.locator('#recibo-card .termo[data-termo="IOF"]').first
        antes = await texto(pg, '#guia-fala')
        await termo.hover(); await pg.wait_for_timeout(120)
        ok('Imposto sobre operações financeiras' in await texto(pg, '#guia-fala'), 'passar o ponteiro em "IOF" faz a Lina explicar no balão')
        ok(await pg.locator('#recibo-card .termo.ativo').count() == 1, 'a palavra explicada fica destacada')
        await pg.mouse.move(2, 2); await pg.wait_for_timeout(120)
        ok('Imposto sobre' in await texto(pg, '#guia-fala') and await pg.locator('.termo.ativo').count() == 0, 'ao tirar o ponteiro, o destaque sai mas a explicação fica (não repete a fala anterior)')
        linha = pg.locator('#recibo-card .rl').nth(2)
        await linha.hover(); await pg.wait_for_timeout(120)
        ok(await pg.locator('#recibo-card .rl.em-foco').count() == 1 and 'Virou dólar' in await texto(pg, '#guia-fala'), 'passar o ponteiro numa linha do recibo: a linha fica em destaque e a Lina explica')
        tr = pg.locator('#cenarios tbody tr').nth(1); await tr.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await tr.hover(); await pg.wait_for_timeout(120)
        ok('Margem da corretora' in await texto(pg, '#guia-fala'), 'linhas da tabela de cenários também são explicadas')
        await pg.evaluate("window.scrollTo(0, document.querySelector('#kyc').offsetTop - 80)"); await pg.wait_for_timeout(250)
        ok('Margem da corretora' not in await texto(pg, '#guia-fala'), 'ao rolar para outra seção, a Lina volta a guiar')
        await pg.evaluate("window.scrollTo(0, document.querySelector('#recibo').offsetTop - 80)"); await pg.wait_for_timeout(200)
        await pg.locator('#recibo-card .termo').first.focus(); await pg.wait_for_timeout(80)
        ok(':' in await texto(pg, '#guia-fala') and await pg.locator('.termo.ativo').count() == 1, 'focar uma palavra com Tab também mostra a explicação')
        await pg.evaluate("window.scrollTo(0, document.querySelector('#destino').offsetTop - 80)"); await pg.wait_for_timeout(300)
        await pg.locator('#destino .termo').first.hover(); await pg.wait_for_timeout(120)
        await pg.locator('#destino .hit').nth(1).hover(); await pg.wait_for_timeout(150)
        ok('Essa fatia' in await texto(pg, '#guia-fala'), 'depois de explicar uma palavra, passar o ponteiro numa fatia da nota faz a Lina falar da fatia')
        await pg.keyboard.press('Escape'); await pg.mouse.move(2, 2)
        await pg.evaluate("window.scrollTo(0, document.querySelector('#recibo').offsetTop - 80)"); await pg.wait_for_timeout(300)
        await pg.locator('#recibo-card .termo').first.focus(); await pg.wait_for_timeout(80)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(80)
        ok(await pg.locator('.termo.ativo').count() == 0 and await texto(pg, '#guia-fala') == antes, 'Esc fecha a explicação e a Lina volta à fala da seção')

        print('Como calculamos: a Lina explica as linhas')
        tr = pg.locator('#como tbody tr').nth(3); await tr.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await tr.hover(); await pg.wait_for_timeout(150)
        ok('margem da corretora' in (await texto(pg, '#guia-fala')).lower() and await pg.locator('#como tr.em-foco').count() == 1, 'linha da tabela de parâmetros: fica em destaque e a Lina explica em palavras simples')
        tm = pg.locator('#como table').nth(1).locator('tbody tr').nth(2); await tm.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await tm.hover(); await pg.wait_for_timeout(150)
        ok('Entrou' in await texto(pg, '#guia-fala'), 'linha da memória de cálculo: a Lina diz o que entrou, o que saiu e a conta')
        await pg.keyboard.press('Escape'); await pg.mouse.move(2, 2)

        print('Lina guia')
        await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(400)
        pg2 = await b.new_page(viewport={'width': 1280, 'height': 900}); await pg2.goto(URL); await pg2.wait_for_timeout(300)
        ok(await pg2.is_visible('#guia') and 'ola' in await pg2.get_attribute('#guia-img', 'src'), 'guia presente desde o começo, acenando')
        gh = await pg2.evaluate("document.querySelector('#guia-img').getBoundingClientRect().height")
        ok(gh >= 380, f'no desktop ela tem o tamanho da Lina de abertura ({round(gh)} px)')
        await pg2.fill('#aporte', '50'); await pg2.wait_for_timeout(150)
        ok('pensando' in await pg2.get_attribute('#guia-img', 'src'), 'ela reage ao valor digitado sem precisar rolar')
        await pg2.close()
        SOBRE = """(() => { const g = document.querySelector('#guia').getBoundingClientRect(); const r = [];
          for (const e of document.querySelectorAll('main h1, main h2, main h3, main p, main table, main button, main input, main svg, main li, main dl, .rodape p')) {
            if (e.closest('#guia')) continue; const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue;
            if (b.right > g.left + 1 && b.left < g.right - 1 && b.bottom > g.top + 1 && b.top < g.bottom - 1 ) r.push(e.tagName + ':' + (e.textContent || '').slice(0, 30)); }
          return r.slice(0, 4); })()"""
        cobre = []
        for y in range(0, await pg.evaluate('document.documentElement.scrollHeight'), 600):
            await pg.evaluate(f'window.scrollTo(0,{y})'); await pg.wait_for_timeout(60); cobre += await pg.evaluate(SOBRE)
        ok(not cobre, f'a guia e o balão não ficam na frente de nada (desktop) {cobre[:3]}')
        await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(200)
        vistas = {}
        for sel in ['#destino', '#caminho', '#cenarios', '#recibo', '#resgate', '#kyc', '#como']:
            await pg.evaluate(f"window.scrollTo(0, document.querySelector('{sel}').getBoundingClientRect().top + scrollY - 120)"); await pg.wait_for_timeout(250)
            vistas[sel] = (await pg.get_attribute('#guia-img', 'src'), await texto(pg, '#guia-fala'))
        ok(len({v[1] for v in vistas.values()}) == 7, 'cada seção tem uma fala diferente')
        ok(len({v[0] for v in vistas.values()}) >= 5, f"a pose muda conforme a seção ({len({v[0] for v in vistas.values()})} poses)")
        ok('C' in vistas['#cenarios'][1] and '20 cotas' in vistas['#cenarios'][1], 'fala dos cenários usa os números da simulação')
        await pg.evaluate("window.scrollTo(0, document.querySelector('#kyc').getBoundingClientRect().top + scrollY - 120)"); await pg.wait_for_timeout(250)
        antes = await pg.get_attribute('#guia-img', 'src')
        await pg.click('[data-kyccaso="completo"]'); await pg.wait_for_timeout(150)
        ok(await pg.get_attribute('#guia-img', 'src') != antes, 'guia reage ao estado (documento pendente → cadastro em dia)')
        await pg.click('[data-kyccaso="ausente"]')
        await pg.set_viewport_size({'width': 390, 'height': 780}); await pg.wait_for_timeout(200)
        ok(await pg.evaluate("parseFloat(getComputedStyle(document.body).paddingBottom) >= document.querySelector('#guia').offsetHeight"), 'no celular a guia fica numa bancada com espaço reservado no fim da página')
        ok(await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), 'sem rolagem horizontal com a guia (390 px)')
        await pg.set_viewport_size({'width': 1280, 'height': 900}); await pg.wait_for_timeout(200)
        await pg.hover('#guia-lina'); await pg.click('#guia-fechar'); await pg.wait_for_timeout(100)
        ok(not await pg.is_visible('#guia') and await pg.locator('.cab-lina').first.is_visible(), 'dispensar a guia devolve as Linas das seções')
        await b.close()
    print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
    sys.exit(1 if falhas else 0)
asyncio.run(main())
