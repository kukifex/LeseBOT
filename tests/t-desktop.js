/* Test fuer js/mod/desktop.js: dev.html?demo=1&runden=30&schirm=terminal&mit=tests/t-desktop.js */
(function () {
    'use strict';
    var LB = window.LB, fehler = 0;
    function t(text, ok, info) { if (!ok) { fehler++; } LB.testlog(text + (ok || info == null ? '' : ' → ' + info), !!ok); }
    function taste(k) { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function text() { var e = LB.q('.te-text'); return e ? e.textContent.replace(/\s+/g, '').toLowerCase() : null; }

    function start() {
        if (!LB.stand || !LB.desktop || !LB.q('.te-text')) { return setTimeout(start, 100); }
        t('Modul geladen, Terminal offen', true);
        ['l', 'a', 'm', 'a'].forEach(taste);
        t('Tippen l-a-m-a ergibt lama', text() === 'lama', text());
        taste('Backspace');
        t('Rücktaste löscht ein Zeichen', text() === 'lam', text());
        taste('Backspace'); taste('Backspace'); taste('Backspace');
        ['s', 'c', 'h', 'a', 'f'].forEach(taste);
        t('s-c-h-a-f wird zu sch + a + f', text() === 'schaf', text());
        var vorher = LB.stand.terminal ? (LB.stand.terminal.gefunden || []).length : 0;
        taste('Enter');
        warte(800).then(function () {
            var nachher = LB.stand.terminal ? (LB.stand.terminal.gefunden || []).length : 0;
            t('Eingabe drückt Los (Schaf gefunden)', nachher === vorher + 1, vorher + ' → ' + nachher);
            ['x', '1'].forEach(taste);
            t('Ziffer wird nicht getippt', !/1/.test(text() || ''), text());
            taste('Escape');
            return warte(400);
        }).then(function () {
            t('Esc verlässt das Spiel', LB.app.aktuell() !== 'terminal', LB.app.aktuell());
            LB.app.zeige('eltern', { test: true, reiter: 'geraet', id: 'geraet' });
            return warte(400);
        }).then(function () {
            var b = LB.q('.el-inhalt');
            t('Eltern-Reiter Gerät zeigt Hinweise', !!b && /Als App auf diesem Gerät/.test(b.textContent) && /Esc = zurück/.test(b.textContent), b && b.textContent.slice(0, 80));
            t('Gerät erkannt: ' + LB.desktop.geraet(), !!LB.desktop.geraet());
            t('keine Skriptfehler', !LB.fehler.length, LB.fehler.join(' | '));
            LB.testlog(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: alles ok', !fehler);
        });
    }
    window.addEventListener('load', function () { setTimeout(start, 300); });
})();
