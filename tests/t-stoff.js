/* Test "Stoff": Reicht der Lesestoff bei jedem Buchstabenstand? Die Staende sind Annahmen ueber den Verlauf der 1. Klasse, keine Fibel.
   Faellt ein Wert unter sein Minimum, ist bei einer Aenderung Stoff verloren gegangen. */
(function () {
    'use strict';
    var LB = window.LB;
    var STAENDE = {
        /* name: [Zeichen, Woerter, Silben, Blitzwoerter, Lese-Spiele, Comics, Witze, Zu-zweit-Texte, Vorlese-Saetze] = Mindestwerte */
        Start: ['m a l o i', 4, 6, 3, 7, 0, 8, 3, 12],
        November: ['m a l o i e s n t', 16, 20, 11, 11, 4, 8, 3, 13],
        Dezember: ['m a l o i e s n t r u p d h ei', 70, 54, 36, 17, 12, 19, 6, 39],
        Januar: ['m a l o i e s n t r u p d h ei f w b ie ch au dd', 150, 84, 54, 17, 18, 21, 8, 58],
        alle: ['', 323, 119, 65, 17, 46, 108, 39, 133]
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
            G.bekannt = war; T('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); T('ZU ENDE');
        } catch (e) { T('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }
    }, 700); });
})();
