/* Test: gemeinsame Nutzungsstatistik (js/nutzung.js) und der Bericht zum Weitergeben – hier mit LeseBOT, danach dieselbe Datei als KameraKID, AutoFUN, BuddelKING.
   Bild: dev.html?demo=voll&mit=tests/t-nutzung.js&bild=1 */
(function () {
    'use strict';
    var LB = window.LB, N = window.NUTZUNG, P = new URLSearchParams(location.search);
    function pruef(t, ok, mehr) { LB.testlog(t + (ok || mehr === undefined ? '' : '  → ' + mehr), !!ok); }
    function q(s) { return document.querySelector(s); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function fuelle() { N.aktiv('spiel', 'kran', 'Frachtkran'); N.ereignis('spiel', 'kran', 'Runde fertig'); N.ereignis('spiel', 'kran', 'Runde fertig'); var t = N.daten().tage, k = Object.keys(t).pop(); t[k].s = 1500; t[k].n = 2; t[k].h[15] = 1500; t[k].d['spiel:kran'][1] = 900; }
    async function test() {
        var b, dateien = [], altUrl = URL.createObjectURL, altShare = navigator.canShare, text, box;
        LB.app.ohneZwischen = true; LB.stand.name = 'Testkind'; LB.stand.robot.name = 'Mimo';
        LB.speicher.ereignis('test', { was: 'da' }); fuelle();
        b = await N.bericht();
        pruef('Bericht: Art, App, Fassung, Datum, Gerät', b.art === 'lesebot-bericht' && b.app === 'LeseBOT' && b.version === LB.VERSION && /^\d{4}-\d\d-\d\d$/.test(b.datum) && b.geraet.breite > 0, b.art + ' ' + b.app + ' ' + b.version);
        pruef('Bericht: Nutzung und Übersicht 7 / 30 / 365 Tage', b.nutzung === N.daten() && b.uebersicht['7'].minuten === 25 && b.uebersicht['365'].dinge[0].name === 'Frachtkran' && b.uebersicht['30'].dinge[0].ergebnisse['Runde fertig'] === 2, JSON.stringify(b.uebersicht['7']).slice(0, 200));
        pruef('Bericht: Spielstand, Ereignisse, Auswertung', !!b.stand && Array.isArray(b.ereignisse) && !!b.auswertung && !!b.auswertung90 && !b.fehler, b.fehler);
        text = JSON.stringify(b);
        pruef('kein Name im Bericht', text.indexOf('Testkind') < 0 && text.indexOf('Mimo') < 0);
        pruef('Bericht lässt sich wieder lesen (' + Math.round(text.length / 1024) + ' KB)', JSON.parse(text).app === 'LeseBOT');
        pruef('Kurzbericht nennt App, Zeit und Spiel', /^LeseBOT /.test(N.kurz()) && /25 min an 1 Tagen/.test(N.kurz()) && /Frachtkran: 15 min, Runde fertig 2×/.test(N.kurz()), N.kurz());

        /* Knöpfe in der Ansicht */
        navigator.canShare = null; URL.createObjectURL = function (x) { dateien.push(x); return 'blob:null/x'; };
        LB.app.zeige('eltern', { reiter: 'nutzung' }); await warte(100);
        box = LB.el('div', {}); document.body.appendChild(box); N.mal(box);
        pruef('Ansicht: Bericht, Kurzbericht, Tabelle, Löschen', ['bericht', 'kurz', 'csv', 'weg'].every(function (k) { return !!box.querySelector('[data-' + k + ']'); }));
        box.querySelector('[data-bericht]').click(); await warte(500);
        pruef('Knopf Bericht gibt eine Datei weiter', dateien.length === 1 && dateien[0].type === 'application/json' && dateien[0].size > 500 && /lesebot-bericht-\d{4}-\d\d-\d\d\.json/.test(box.querySelector('.nz-meldung').textContent), box.querySelector('.nz-meldung').textContent);
        box.querySelector('[data-csv]').click(); pruef('Knopf Tabelle gibt eine Datei weiter', dateien.length === 2 && /csv/.test(dateien[1].type));
        box.remove();
        LB.app.zeige('hangar');

        /* dieselbe Datei in den anderen Apps: Fortschritt kommt aus deren Speicher-Einträgen */
        [['KameraKID', 'KK', 'kk-lieblinge', '["regen"]'], ['AutoFUN', 'AF', 'af-gespielt', '{"sek":60,"name":"Testkind"}'], ['BuddelKING', 'BK', 'buddelking-1', '{"muenzen":77,"figur":{"name":"Testkind"},"level":{"garten-1":{"fertig":true}}}']].forEach(function (a) { localStorage.setItem(a[2], a[3]); });
        for (var a of [['KameraKID', 'KK', 'kk-lieblinge'], ['AutoFUN', 'AF', 'af-gespielt'], ['BuddelKING', 'BK', 'buddelking-1']]) {
            window[a[1]] = { VERSION: '9.9.9' }; N.aktiv(null); N.start(a[0], {}); fuelle(); b = await N.bericht(); text = JSON.stringify(b);
            pruef(a[0] + ': Bericht mit Fassung, Nutzung und Fortschritt, ohne Namen', b.art === a[0].toLowerCase() + '-bericht' && b.version === '9.9.9' && Object.keys(b.stand).join() === a[2] && b.nutzung.app === a[0] && text.indexOf('Testkind') < 0, Object.keys(b.stand).join());
            localStorage.removeItem(a[2]); localStorage.removeItem('nutzung-' + a[0].toLowerCase()); delete window[a[1]];
        }
        URL.createObjectURL = altUrl; navigator.canShare = altShare;
        pruef('keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
        LB.testlog('ZU ENDE');
    }
    window.addEventListener('load', function () { setTimeout(function () {
        if (P.get('bild')) { fuelle(); N.ansicht(true); setTimeout(function () { var f = q('.nz-fenster'); f.scrollTop = f.scrollHeight; }, 100); return; }
        test().catch(function (e) { LB.testlog('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); });
    }, 700); });
})();
