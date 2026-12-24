/* Test: Es kommen nur Buchstaben vor, die angehakt sind – in jedem Lese-Spiel, bei jedem Stand. Jeder lesbare Text hat hoechstens fuenf Woerter je Satz.
   Jedes Spiel wird mehrfach geoeffnet; geprueft wird, was wirklich auf dem Bildschirm steht (Klasse lesetext), dazu die Auswahl-Antworten. */
(function () {
    'use strict';
    var LB = window.LB;
    function pruef(t, ok, mehr) { LB.testlog(t + (ok || mehr === undefined ? '' : '  → ' + mehr), !!ok); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    /* ein Stand wie "D noch nicht", einer mitten in Heft 2, einer mit Luecke (T von Hand abgewaehlt) */
    var STAND = [['bis R', LB.inhalt.bisZeichen('r')], ['bis D', LB.inhalt.bisZeichen('d')], ['ohne T und E', LB.inhalt.bisZeichen('h').filter(function (z) { return z !== 't' && z !== 'e'; })]];
    function sichtbar(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
    async function test() {
        var S = LB.stand, s, z, spiele, i, n, fremd, lang, texte, gesamt = 0;
        LB.app.ohneZwischen = true; LB.ton.sprich = function () { }; S.zaehler.leseRunden = 60;       /* alle Spiele freigeschaltet */
        for (s = 0; s < STAND.length; s++) {
            S.grapheme.bekannt = STAND[s][1].slice(); z = S.grapheme.bekannt; S.lernen.stufe = {}; S.robot.name = '';
            spiele = LB.spiele.lesespiele().filter(function (g) { return LB.spiele.bereit(g); });
            LB.testlog(STAND[s][0] + ' (' + z.join(' ') + '): ' + spiele.map(function (g) { return g.id; }).join(' '));
            pruef(STAND[s][0] + ': es sind genug Spiele da (' + spiele.length + ')', spiele.length >= 6);
            for (i = 0; i < spiele.length; i++) {
                fremd = {}; lang = {}; texte = {};
                for (n = 0; n < 5; n++) {
                    S.einstellungen.lesestufe = ['auto', 'silbe', 'wort', 'satz', 'wort'][n];
                    try { LB.app.zeige(spiele[i].id); } catch (e) { fremd['Absturz ' + e.message] = 1; }
                    await warte(260);
                    qa('.lesetext').forEach(function (el) {
                        var t = el.textContent.trim();
                        if (!t || !sichtbar(el) || el.matches('.nt-wort') || el.closest('.fx-blase') || /^\d+ von \d+$/.test(t)) { return; }       /* Zaehler sind kein Lesestoff; .nt-wort = Wort mit Loch (M_ma) */
                        texte[t] = 1; if (!LB.lernen.lesbar(t)) { fremd[t] = 1; } if (!LB.satz.kurz(t, 5)) { lang[t] = 1; }
                    });
                }
                gesamt += Object.keys(texte).length;
                pruef(STAND[s][0] + ' · ' + spiele[i].id + ': ' + Object.keys(texte).length + ' Texte, alle lesbar und kurz', !Object.keys(fremd).length && !Object.keys(lang).length, Object.keys(fremd).slice(0, 6).join(' | ') + ' // ' + Object.keys(lang).slice(0, 3).join(' | '));
            }
        }
        pruef('zusammen ' + gesamt + ' verschiedene Texte gesehen', gesamt > 300);
        pruef('keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
        LB.testlog('ZU ENDE');
    }
    window.addEventListener('load', function () { setTimeout(function () { test().catch(function (e) { LB.testlog('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }); }, 700); });
})();
