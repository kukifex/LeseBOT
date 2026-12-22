/* Testhilfe fuer Bilder: der Hangar mit ALLEN kleinen Knoepfen, die es geben kann (im Spiel erscheinen Hupe, Funk, Gutscheine, Schatz,
   Codewort, Team und Witze erst mit der Zeit). Meldet die fehlenden als Attrappen mit gleichem Bild und Wort an – zum Pruefen, ob die
   Reihen im Quer- und Hochformat sauber passen.
   Aufruf: dev.html?demo=1&akku=2&runden=30&schirm=hangar&mit=tests/hangar-voll.js[&knoepfe=<Zahl der Attrappen, sonst 7>][&feierabend=1&heute=1] */
(function () {
    'use strict';
    var LB = window.LB, n = parseInt(new URLSearchParams(location.search).get('knoepfe'), 10);
    [['📣', 'Hupe', ''], ['📻', 'Funk', '2'], ['🎟️', 'Gutscheine', '1'], ['🧭', 'Schatz', '3'], ['📓', 'Codewort', '?'], ['🤝', 'Team', ''], ['🤣', 'Witze', '4']]
        .slice(0, isNaN(n) ? 7 : n).forEach(function (k) {
            LB.hangar.knopf({ bild: k[0], wort: k[1], klick: function () { LB.fx.sag(k[1], { dauer: 1200 }); }, marke: function () { return k[2]; } });
        });
    LB.speicher.oeffne = (function (alt) {
        return function () { return alt.apply(LB.speicher, arguments).then(function (r) { LB.stand.gesehen.hangar = 1; LB.stand.neu = ['kopf-ninja-s']; return r; }); };
    })(LB.speicher.oeffne);
})();
