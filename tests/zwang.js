/* Testhilfe: bestimmte Woerter erzwingen. Aufruf: dev.html?…&wort=Schlitten,Spiegel&mit=tests/zwang.js,tests/t-<id>.js
   LB.lernen.zieh liefert der Reihe nach die genannten Woerter (Text oder ID), sobald die Liste, aus der gezogen wird, sie enthaelt;
   danach wieder nach dem Zufall. Fuer Fehler, die nur bei einem bestimmten Wort auftreten (Schmiede: lange Silben wie "Schlit"). */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), wunsch = (P.get('wort') || '').split(',').filter(Boolean), alt = LB.lernen.zieh;
    /* bau=1…4: Wortbau-Stufe des Kindes setzen (sonst zieht ein Spiel, das LB.lernen.pool folgt, die schweren Woerter gar nicht) */
    var oeffne0 = LB.speicher.oeffne;
    if (P.get('bau')) {
        LB.speicher.oeffne = function () {
            return oeffne0.apply(LB.speicher, arguments).then(function (r) { LB.stand.lernen.bau = parseInt(P.get('bau'), 10) || 1; return r; });
        };
    }
    LB.lernen.zieh = function (liste) {
        var i, treffer;
        for (i = 0; i < wunsch.length; i++) {
            treffer = (liste || []).filter(function (x) { return x && (x.text === wunsch[i] || x.id === wunsch[i]); })[0];
            if (treffer) { wunsch.splice(i, 1); return treffer; }
        }
        return alt.apply(this, arguments);
    };
})();
