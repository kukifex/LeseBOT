/* Zuhoerer fuer die eingebaute Stimme: schreibt jeden gesprochenen Text auf, der keinen fertigen Clip hat ("OHNE CLIP: …") – dort wuerde
   die Stimme des Geraets einspringen. Laedt vor einem Spieltest (Test-Spiele.ps1 -Stimme) und stoert ihn nicht: Der Test bekommt trotzdem
   sein eigenes LB.ton.sprich (viele Tests ersetzen es), davor hoert dieser Zuhoerer mit. */
(function () {
    'use strict';
    var LB = window.LB, da = {}, echt = LB.ton.sprich;
    function hoer(t) {
        if (!t || da[t] || !LB.clips || LB.ton.teileFuer(String(t))) { return; }
        da[t] = 1; LB.testlog('OHNE CLIP: ' + t);
    }
    function mit(fn) { return function (t) { hoer(t); return fn.apply(this, arguments); }; }
    var jetzt = mit(echt);
    Object.defineProperty(LB.ton, 'sprich', { configurable: true, get: function () { return jetzt; }, set: function (fn) { jetzt = fn === jetzt ? fn : mit(fn); } });
    /* fx.sag ruft das innere sprich direkt */
    var sag0 = LB.fx.sag, sag = function (t, o) { if (!o || o.sprich !== false) { hoer(t); } return sag0.apply(LB.fx, arguments); };
    Object.defineProperty(LB.fx, 'sag', { configurable: true, get: function () { return sag; }, set: function (fn) { sag = function (t, o) { if (!o || o.sprich !== false) { hoer(t); } return fn.apply(LB.fx, arguments); }; } });
})();
