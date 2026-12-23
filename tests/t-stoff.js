/* Test "Stoff": Reicht der Lesestoff bei jedem Buchstabenstand? Die Staende sind Annahmen ueber den Verlauf der 1. Klasse, keine Fibel.
   Faellt ein Wert unter sein Minimum, ist bei einer Aenderung Stoff verloren gegangen. */
(function () {
    'use strict';
    var LB = window.LB;
    var STAENDE = {
        /* name: [Zeichen, Woerter, Silben, Blitzwoerter, Lese-Spiele, Comics, Witze, Zu-zweit-Texte, Vorlese-Saetze] = Mindestwerte */
        Start: ['a m o i l', 4, 6, 3, 8, 0, 8, 3, 12],
        'Heft 1': ['a m o i l u e s f', 13, 20, 6, 12, 3, 8, 3, 12],
        'Heft 2 bis T': ['a m o i l u e s f n w r t', 48, 40, 20, 15, 12, 8, 3, 18],
        'Heft 2 bis D': ['a m o i l u e s f n w r t au p ei d', 100, 70, 37, 16, 15, 10, 4, 28],
        'Heft 2': ['a m o i l u e s f n w r t au p ei d sch k h b', 170, 98, 47, 18, 31, 30, 13, 64],
        'Heft 3 bis dd': ['a m o i l u e s f n w r t au p ei d sch k h b g z eu ch ie sp st dd', 270, 112, 60, 18, 37, 46, 23, 113],
        alle: ['', 340, 119, 65, 18, 57, 108, 39, 133]
    };
    function T(t, ok) { LB.testlog(t, ok); }
    window.addEventListener('load', function () { setTimeout(function () {
        try {
            var G = LB.stand.grapheme, I = LB.inhalt, war = G.bekannt, namen = ['Woerter', 'Silben', 'kleine Woerter', 'Spiele', 'Comics', 'Witze', 'Zu-zweit-Texte', 'Saetze'];
            LB.stand.zaehler.leseRunden = 30;
            Object.keys(STAENDE).forEach(function (n) {
                var s = STAENDE[n], ist, nein, spiele, schlecht, C = LB.spiele.hol('comic').test;
                G.bekannt = s[0] ? s[0].split(' ') : I.alleZeichen();
                spiele = LB.spiele.alle().filter(function (g) { return g.art !== 'spass' && !g.boss; });
                nein = spiele.filter(function (g) { return !LB.spiele.bereit(g); }).map(function (g) { return g.id; });
                ist = [I.woerter(G.bekannt).length, I.silben(G.bekannt).length, I.blitz(G.bekannt).length, spiele.length - nein.length,
                    C.spielbar().length, LB.witze.WITZE.filter(function (w) { return LB.lernen.lesbar((w.z || w.zeilen || []).join(' ')); }).length,
                    LB.tandem.TEXTE.filter(function (t) { return LB.lernen.lesbar(t.z.join(' ')); }).length, LB.spiele.hol('vorlesen').intern.saetze().length];
                schlecht = ist.map(function (x, i) { return x < s[i + 1] ? namen[i] + ' ' + x + ' < ' + s[i + 1] : ''; }).filter(Boolean);
                T(n + ': ' + ist.map(function (x, i) { return x + ' ' + namen[i]; }).join(', ') + (nein.length ? ' – noch nicht: ' + nein.join(' ') : '') + (schlecht.length ? ' – ZU WENIG: ' + schlecht.join(', ') : ''), !schlecht.length);
            });
            /* Tafel im Elternbereich: nach den Heften geordnet, jedes Zeichen genau einmal; 'zuletzt dran' gibt frei und nimmt nichts weg */
            G.bekannt = ['x']; LB.app.zeige('eltern', { test: true, id: 'buchstaben' });
            var z = Array.prototype.map.call(document.querySelectorAll('.zeichen'), function (k) { return k.dataset.z; }), w = document.querySelector('select[data-bis]');
            T('Tafel: ' + z.length + ' Zeichen in Schulreihenfolge', z.join() === I.fibel().join() && z.slice().sort().join() === I.alleZeichen().sort().join());
            w.value = 't'; w.dispatchEvent(new Event('change', { bubbles: true }));
            T('zuletzt dran T: 13 Zeichen dazu, x bleibt', G.bekannt.length === 14 && G.bekannt.indexOf('x') >= 0 && G.bekannt.indexOf('au') < 0 && document.querySelectorAll('.zeichen.an').length === 14);
            G.bekannt = war; T('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); T('ZU ENDE');
        } catch (e) { T('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }
    }, 700); });
})();
