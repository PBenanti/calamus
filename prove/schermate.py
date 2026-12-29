# Rigenera le schermate dell'aiuto (public/aiuto/*.jpg) e controlla la striscia della parola toccata.
# Uso: npm run build && npx vite preview --port 4173 &   poi   python3 prove/schermate.py
import asyncio, sys
from playwright.async_api import async_playwright
DEST = 'public/aiuto/'
POESIA = "Il vento porta via le foglie morte\ne sulla strada cade lento il giorno,\nle case hanno già chiuso le lor porte,\nnessuno aspetta più nessun ritorno.\n\nRimane un lume acceso alla finestra\ne un cane che abbaia alla collina"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':760}, device_scale_factor=1.5, has_touch=True, is_mobile=True, locale='it-IT')
        pg = await ctx.new_page(); errs=[]; esiti={}
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def foto(nome): await pg.wait_for_timeout(350); await pg.wait_for_function("!document.body.classList.contains('scrivendo')"); await pg.screenshot(path=DEST+nome+'.jpg', type='jpeg', quality=72)
        async def chiudi():
            if await pg.is_visible('#foglio #chiudi'): await pg.click('#foglio #chiudi')
            elif await pg.is_visible('#velo'): await pg.click('#velo', position={'x':8,'y':8})
            await pg.wait_for_timeout(300)
        async def tocca(parola):
            r = await pg.evaluate("""w => { const t = document.createTreeWalker(document.querySelector('.cm-content'), NodeFilter.SHOW_TEXT); let n;
                while (n = t.nextNode()) { const i = n.textContent.indexOf(w); if (i >= 0) { const g = document.createRange(); g.setStart(n, i + 1); g.setEnd(n, i + w.length - 1); const q = g.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; } } return null; }""", parola)
            await pg.mouse.click(r[0], r[1]); await pg.wait_for_timeout(1500)
        await pg.goto('http://localhost:4173/'); await pg.wait_for_timeout(1200); esiti['inviti sulla pagina vuota'] = await pg.is_visible('#inviti'); await pg.screenshot(path='/home/claude/prove/40-vuota.png')
        await pg.wait_for_timeout(2500)
        if await pg.is_visible('#avviso'): await pg.click('#avviso button >> nth=-1')
        await pg.fill('#titolo', 'Sera di novembre'); await pg.click('.cm-content'); await pg.keyboard.type(POESIA); await pg.wait_for_timeout(900)
        esiti['striscia mentre si scrive'] = await pg.is_visible('#pillola')
        await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(2200); await foto('pagina')
        # parola toccata
        await tocca('strada'); esiti['etichetta dopo il tocco'] = await pg.is_visible('#pl-apri'); esiti['etichetta: posizione e parola'] = await pg.evaluate("[Math.round(document.getElementById('pillola').getBoundingClientRect().top), Math.round(document.getElementById('pillola').getBoundingClientRect().height)]"); await pg.click('#pl-apri'); await pg.wait_for_timeout(1500)
        esiti['sinonimi'] = await pg.eval_on_selector_all('#pl-sin button', 'e => e.map(x => x.textContent).slice(0, 5)')
        esiti['rime'] = await pg.eval_on_selector_all('#pl-rim button', 'e => e.map(x => x.textContent).slice(0, 5)')
        await foto('parola')
        primo = esiti['sinonimi'][0] if esiti['sinonimi'] else None
        if primo:
            await pg.click('#pl-sin button >> nth=0'); await pg.wait_for_timeout(500)
            esiti['verso dopo la sostituzione'] = await pg.evaluate("document.querySelectorAll('.cm-line')[1].innerText")
            esiti['striscia sulla parola nuova'] = await pg.inner_text('.pl-testa b')
            await pg.click('#pl-scheda'); await pg.wait_for_timeout(400); esiti['scheda'] = (await pg.inner_text('#foglio'))[:90].replace('\n', ' | ')
            await foto('scheda'); await chiudi()
        await pg.click('.cm-content'); await pg.keyboard.press('Control+End'); await pg.keyboard.type(' '); await pg.wait_for_timeout(300)
        esiti['striscia dopo aver ripreso a scrivere'] = await pg.is_visible('#pillola'); await pg.keyboard.press('Backspace')
        await tocca('lume'); await pg.wait_for_timeout(3600); esiti['etichetta sparita da sola'] = not await pg.is_visible('#pillola'); await tocca('lume'); await pg.click('#pl-apri'); await pg.click('#pl-rime'); await pg.wait_for_timeout(900); await foto('rimario'); await chiudi()
        # verso
        await pg.locator('.cm-misura .cm-gutterElement span').nth(0).click(); await pg.wait_for_timeout(400); await foto('verso'); await chiudi()
        # stesure, taccuino, esporta, impostazioni
        await pg.click('#n-strumenti'); await foto('strumenti'); await pg.click('#st-stesure'); await pg.wait_for_timeout(300)
        if await pg.is_visible('#s-fissa'): await pg.click('#s-fissa'); await pg.wait_for_timeout(300)
        await foto('stesure'); await chiudi()
        await pg.click('#n-strumenti'); await pg.click('#st-taccuino'); await pg.wait_for_timeout(300); await pg.fill('#t-fr', 'il rumore della ghiaia sotto le ruote'); await pg.click('#foglio button:has-text("Appunta")'); await pg.wait_for_timeout(300)
        await foto('taccuino'); await chiudi()
        await pg.click('#n-altro'); await pg.click('#mn-esporta'); await foto('esporta'); await chiudi()
        await pg.click('#n-altro'); await pg.click('#mn-imp'); await foto('impostazioni'); await chiudi()
        await pg.click('#b-pieno'); await foto('pieno'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # forma e segnaposti
        await pg.click('#n-strumenti'); await pg.click('#st-modelli'); await pg.wait_for_timeout(300); await pg.click('[data-m="sonetto"]'); await pg.wait_for_timeout(300); await foto('forma')
        await pg.click('#md-qui'); await pg.wait_for_timeout(700); await pg.evaluate("document.querySelector('.cm-scroller').scrollTop = 150"); await foto('traccia')
        # miniature
        for t in ['Appunti per una ballata', '', 'Haiku del ritorno']:
            await pg.click('#b-nuova'); await pg.wait_for_timeout(500)
            if t: await pg.fill('#titolo', t); await pg.click('.cm-content'); await pg.keyboard.type('Un verso soltanto, per ora'); await pg.wait_for_timeout(400)
        await pg.click('#n-pagine'); await pg.wait_for_timeout(400); await pg.click('#m-sel'); await pg.wait_for_timeout(200); await pg.click('.mini >> nth=2'); await foto('miniature'); await chiudi()
        # aiuto e manuale: solo controllo
        await pg.click('#n-altro'); await pg.click('#mn-aiuto'); await pg.wait_for_timeout(900)
        esiti['voci di aiuto'] = await pg.eval_on_selector_all('.aiuto', 'e => e.length')
        esiti['immagini di aiuto caricate'] = await pg.eval_on_selector_all('.aiuto img', 'e => e.filter(i => i.complete && i.naturalWidth > 0).length')
        await pg.screenshot(path='/home/claude/prove/23-aiuto.png'); await pg.click('[data-a="parola"]'); await pg.wait_for_timeout(600); await pg.screenshot(path='/home/claude/prove/24-aiuto-parola.png')
        esiti['comandi nella voce'] = await pg.eval_on_selector_all('.comandi dt', 'e => e.length')
        await pg.click('#indietro'); await pg.click('#indietro'); await pg.click('#mn-poetica'); await pg.wait_for_timeout(500)
        esiti['capitoli'] = await pg.eval_on_selector_all('[data-c]', 'e => e.length'); await pg.screenshot(path='/home/claude/prove/25-poetica.png')
        await pg.click('[data-c="forme"]'); await pg.wait_for_timeout(400); await pg.screenshot(path='/home/claude/prove/26-forme.png')
        await pg.click('[data-modello="ballata"]'); await pg.wait_for_timeout(400); esiti['dal manuale al modello'] = (await pg.inner_text('#foglio h2'))
        for k, v in esiti.items(): print(k, '→', v)
        print('errori di pagina:', errs); await b.close()
asyncio.run(main())
