/* Test: Pikos eingebaute Stimme (stimme/index.js, js/ton.js) – kennt sie alles, was die App sagt? Und: wartet, bricht ab, faellt zurueck?
   Der Ton selbst (laden, abspielen) braucht einen echten Server: tests/echt.js. */
(function () {
    'use strict';
    var LB = window.LB;
    function pruef(t, ok, mehr) { LB.testlog(t + (ok || mehr === undefined ? '' : '  → ' + mehr), !!ok); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function fehlt(liste) { return liste.filter(function (t) { return !LB.ton.teileFuer(t); }); }
    function gruppe(name, liste, erlaubt) { var f = fehlt(liste); pruef(name + ': ' + (liste.length - f.length) + ' von ' + liste.length, liste.length > 0 && f.length <= (erlaubt || 0), f.slice(0, 8).join(' | ')); }
    async function test() {
        var C = LB.clips, n = 0, i, k = {}, dopp = [], alle = LB.inhalt.alleZeichen(), S = LB.stand;
        pruef('Verzeichnis ist da', !!C && C.b.length === C.k.length && C.b.length === C.n.length);
        C.k.forEach(function (x, nr) { x = x.split('|'); n += x.length; if (x.length !== C.n[nr].length) { dopp.push('Länge ' + nr); } x.forEach(function (y) { if (k[y]) { dopp.push(y); } k[y] = 1; }); });
        pruef(n + ' Clips, jeder einmal, Längen passen', n > 2500 && !dopp.length, dopp.slice(0, 5).join());
        S.grapheme.bekannt = alle; S.einstellungen.satzMax = 0;
        gruppe('Wörter', LB.inhalt.WOERTER.map(function (w) { return w.text; }), 3);
        gruppe('kleine Wörter', LB.inhalt.blitz(alle).map(function (w) { return w.text; }), 3);
        pruef('die beiden aus der ersten Spielstunde: Uhr, Stuhl', !fehlt(['Uhr', 'Stuhl']).length);
        gruppe('Witze', LB.witze.WITZE.map(function (w) { return w.zeilen.join(' '); }), 4);
        gruppe('Zu zweit', LB.tandem.TEXTE.reduce(function (a, t) { return a.concat(t.z); }, []), 4);
        gruppe('Schatz-Sätze', LB.spiele.hol('schatz').intern.SAETZE.map(function (s) { return s.t; }), 3);
        gruppe('Comic', LB.spiele.hol('comic').test.COMICS.reduce(function (a, c) { return a.concat(c.p.map(function (f) { return f.t; }), c.e.map(function (f) { return f.t + (c.weiter ? ' ' + c.weiter : ''); })); }, []), 6);
        gruppe('Satz-Mixer', LB.spiele.hol('mixer').test.kombis(LB.spiele.hol('mixer').test.spielbar()).map(function (x) { return x.text; }), 25);
        gruppe('Bewegungs-Karten', LB.programm.BEFEHLE.map(function (b) { return LB.lernen.gross(b.w) + '! ' + b.s; }));
        gruppe('Kampagne: Tore', LB.kampagne.GEBIETE.map(function (g) { return g.tor + ' Knack das Schloss!'; }));
        gruppe('Tagesauftrag', LB.spiele.lesespiele().map(function (g) { return 'Tagesauftrag: Schaff heute einen Einsatz bei ' + g.n + '!'; }), 2);
        gruppe('Lob und Ansagen', ['Super!', 'Perfekt!', 'Fast!', 'Noch mal!', 'Mission geschafft!', 'Neues Teil! Tipp es an.', 'Ein Extra!', 'Hallo! Ich bin Piko. Dein Roboter wartet auf dich!', 'Dein Roboter lädt jetzt auf. Bis morgen!']);
        /* Verhalten */
        pruef('was es nicht gibt, bleibt beim Gerät', !LB.ton.teileFuer('Hallo, Xaverbert!'));
        pruef('Strich trennt: „Ich bin | Mama“ ist zwei Clips', (LB.ton.teileFuer('Ich bin | Mama!') || []).length === 2);
        pruef('ohne Gerätestimme gilt: es gibt eine Stimme', LB.ton.hatStimme() === true);
        S.einstellungen.stimme = 'geraet'; pruef('Eltern wählen die Gerätestimme: eingebaute aus', !LB.ton.eingebaut()); S.einstellungen.stimme = '';
        LB.ton.sprich('Uhr'); pruef('gilt sofort als „redet“', LB.ton.redet()); LB.ton.still(); pruef('still() beendet es', !LB.ton.redet());
        LB.ton.sprich('Uhr'); await warte(3200); pruef('Datei nicht ladbar (hier kein Server): hängt nicht, „redet“ endet', !LB.ton.redet());
        S.einstellungen.sprache = false; LB.ton.sprich('Uhr'); pruef('Sprache aus: still', !LB.ton.redet()); S.einstellungen.sprache = true;
        LB.app.zeige('eltern', { reiter: 'einstellungen' }); await warte(200);
        LB.testlog('Einstellungen: ' + (document.querySelector('[data-set="stimme"]') ? document.querySelector('[data-set="stimme"]').textContent : '(Reiter nicht offen)'));
        pruef('keine Programmfehler', !LB.fehler.length, LB.fehler.join(' | '));
        LB.testlog('ZU ENDE');
    }
    window.addEventListener('load', function () { setTimeout(function () { test().catch(function (e) { LB.testlog('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }); }, 700); });
})();
