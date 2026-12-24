/* Wortschatz fuer die mitgelieferte Stimme: alles, was erst zur Laufzeit zusammengesetzt wird (die festen Saetze liest
   tools\stimme\korpus.py aus den Quelltexten). Aufruf ueber tools\stimme\Build-Stimme.ps1; jede Zeile: "Art|Text". */
window.addEventListener('load', function () {
    'use strict';
    setTimeout(function () {
        var LB = window.LB, aus = {}, alle = LB.inhalt.alleZeichen(), n = [], i;
        function dazu(art, t) { if (t) { aus[art + '|' + t] = 1; } }
        LB.stand.grapheme.bekannt = alle; LB.stand.lernen.bau = 3; LB.stand.einstellungen.satzMax = 0;
        LB.inhalt.WOERTER.forEach(function (w) { dazu('wort', w.text); });
        LB.inhalt.blitz(alle).forEach(function (w) { dazu('wort', w.text); });
        LB.witze.WITZE.forEach(function (x) { dazu('satz', x.zeilen.join(' ')); });
        LB.spiele.lesespiele().concat(LB.spiele.spassspiele()).forEach(function (g) { dazu('satz', 'Schaff heute einen Einsatz bei ' + g.n + '!'); });
        Object.keys(LB.robot.STILE).forEach(function (k) { dazu('satz', LB.robot.STILE[k] + '-Modus!'); });
        LB.programm.BEFEHLE.forEach(function (b) { dazu('wort', LB.lernen.gross(b.w)); });
        dazu('satz', 'Ich bin'); dazu('satz', 'Hallo!');
        LB.kampagne.GEBIETE.forEach(function (g) {
            var wer = LB.kampagne.gaunerVon(g), neu = g.crew[0];
            dazu('satz', 'Schaffe das Gebiet ' + g.n + '!'); dazu('satz', g.tor);
            if (neu === wer) { dazu('satz', neu + ' ist jetzt nett. ' + LB.figur.GAUNER[neu].er + ' gehört zum Team!'); } else { dazu('satz', neu + ' kommt ins Team! ' + wer + ' flitzt davon.'); }
            dazu('satz', wer + ' hat mitgeholfen!'); dazu('satz', 'Störung behoben!');
        });
        ['runden', 'momente', 'teile', 'album'].forEach(function (z) { var Z = LB.show.ZIEL[z], r; dazu('satz', Z.viele); for (r = 1; r <= 20; r++) { dazu('satz', Z.t(r)); } });
        LB.belohnung.spiele().forEach(function (s) { var t = s.braucht && LB.robot.teil(s.braucht); if (t) { dazu('satz', t.n); } });
        LB.spiele.hol('mixer').test.kombis(LB.spiele.hol('mixer').test.spielbar()).forEach(function (x) { dazu('mixer', x.text); });
        /* Schmiede: aus Versehen ein anderes Ding geschmiedet ('Huch, ein Auto!') */
        LB.inhalt.WOERTER.forEach(function (w) { if (w.silben.length === 2 || w.silben.length === 3) { dazu('satz', LB.spiele.hol('schmiede').test.huch(w)); } });
        dazu('satz', 'Such die Zettel! Tipp den Code ein und drück auf den Haken.'); dazu('satz', 'Fast! Schau genau hin.');
        dazu('satz', 'Schau in dein Agentenbuch! Wie heißt das Codewort?');
        silben();
        namen();
        /* offene Silben (Silben-Teppich, Schmiede): einzeln gesprochen */
        function silben() {
            LB.inhalt.silben(alle).concat(LB.inhalt.ENDSILBEN || []).forEach(function (s) { dazu('silbe', s.text); });
        }
        /* Vorrat erfundener Roboternamen fuer den Appell: fuer jeden Buchstabenstand und jede Stufe Ziel + zwei zum Verwechseln.
           "mi-sa+n" = Silben und Mitlaut am Ende. Immer derselbe Vorrat (fester Zufall). */
        function namen() {
            var I = LB.spiele.hol('namen').intern, rnd = LB.zufall(4711), F = LB.inhalt.fibel(), da = {}, k, st, i, a, C = LB.clips;
            LB.clips = null;
            for (k = 4; k <= F.length; k++) {
                LB.stand.grapheme.bekannt = F.slice(0, k);
                if (k > 5 && 'aeiou'.indexOf(F[k - 1]) < 0 && !I.silben().some(function (s) { return s.g[0] === F[k - 1]; })) { continue; }
                for (st = 1; st <= 4; st++) {
                    for (i = 0; i < (k < 16 ? 11 : 5); i++) { a = I.bau(st, 3, {}, rnd); if (a && i < (k < 16 ? 7 : 3)) { a.namen.forEach(function (x) { da[x.r] = 1; }); } }
                }
            }
            LB.stand.grapheme.bekannt = alle; LB.clips = C;
            Object.keys(da).forEach(function (r) { dazu('name', r); });
        }
        n = Object.keys(aus);
        LB.testlog('ANZAHL ' + n.length);
        for (i = 0; i < n.length; i += 60) { LB.testlog(n.slice(i, i + 60).join('\n')); }
        LB.testlog('ZU ENDE');
    }, 900);
});
