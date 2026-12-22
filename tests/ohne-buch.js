/* Fuer Tests anderer Module: das Agentenbuch (Codewort nach einer Runde) abschalten, damit es deren Ablauf nicht unterbricht.
   Will die App den Bildschirm 'agentenbuch' zeigen, wird es im gerade gueltigen Spielstand ausgeschaltet und der Weg geht normal weiter. */
(function () {
    'use strict';
    var LB = window.LB, zeige = LB.app.zeige;
    LB.app.zeige = function (name, daten) {
        if (name === 'agentenbuch' && !(daten && daten.hand)) {
            LB.stand.familie = LB.stand.familie || {};
            LB.stand.familie.agentenbuch = LB.stand.familie.agentenbuch || {};
            LB.stand.familie.agentenbuch.an = false;
            return LB.app.weiter();
        }
        return zeige(name, daten);
    };
})();
