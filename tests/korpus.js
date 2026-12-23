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
        LB.crew.liste.forEach(function (m) { dazu('satz', m.name + ':'); });
        LB.belohnung.spiele().forEach(function (s) { var t = s.braucht && LB.robot.teil(s.braucht); if (t) { dazu('satz', t.n); } });
        LB.spiele.hol('mixer').test.kombis(LB.spiele.hol('mixer').test.spielbar()).forEach(function (x) { dazu('mixer', x.text); });
        n = Object.keys(aus);
        LB.testlog('ANZAHL ' + n.length);
        for (i = 0; i < n.length; i += 60) { LB.testlog(n.slice(i, i + 60).join('\n')); }
        LB.testlog('ZU ENDE');
    }, 900);
});
