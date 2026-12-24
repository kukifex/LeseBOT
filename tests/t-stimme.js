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
        gruppe('Wörter', LB.inhalt.WOERTER.map(function (w) { return w.text; }));
        gruppe('kleine Wörter', LB.inhalt.blitz(alle).map(function (w) { return w.text; }));
        pruef('die beiden aus der ersten Spielstunde: Uhr, Stuhl', !fehlt(['Uhr', 'Stuhl']).length);
        gruppe('Witze', LB.witze.WITZE.map(function (w) { return w.zeilen.join(' '); }));
        gruppe('Zu zweit', LB.tandem.TEXTE.reduce(function (a, t) { return a.concat(t.z); }, []));
        gruppe('Schatz-Sätze', LB.spiele.hol('schatz').intern.SAETZE.map(function (s) { return s.t; }));
        gruppe('Comic', LB.spiele.hol('comic').test.COMICS.reduce(function (a, c) { return a.concat(c.p.map(function (f) { return f.t; }), c.e.map(function (f) { return f.t + (c.weiter ? ' ' + c.weiter : ''); })); }, []));
        gruppe('Satz-Mixer', LB.spiele.hol('mixer').test.kombis(LB.spiele.hol('mixer').test.spielbar()).map(function (x) { return x.text; }));
        gruppe('Bewegungs-Karten', LB.programm.BEFEHLE.map(function (b) { return LB.lernen.gross(b.w) + '! ' + b.s; }));
        gruppe('Kampagne: Tore', LB.kampagne.GEBIETE.map(function (g) { return g.tor + ' Knack das Schloss!'; }));
        gruppe('Tagesauftrag', LB.spiele.lesespiele().map(function (g) { return 'Tagesauftrag: Schaff heute einen Einsatz bei ' + g.n + '!'; }));
        gruppe('Lob und Ansagen', ['Super!', 'Perfekt!', 'Fast!', 'Noch mal!', 'Mission geschafft!', 'Neues Teil! Tipp es an.', 'Ein Extra!', 'Hallo! Ich bin Piko. Dein Roboter wartet auf dich!', 'Dein Roboter lädt jetzt auf. Bis morgen!']);
        gruppe('Pannen', LB.runde.PANNEN.concat.apply(LB.runde.PANNEN, Object.keys(LB.fernwelt.WELT).map(function (id) { return LB.fernwelt.WELT[id].pannen; })).map(function (p) { return p.t; }));
        gruppe('Schmiede: „Huch, ein Auto!“', LB.inhalt.WOERTER.filter(function (w) { return w.silben.length === 2 || w.silben.length === 3; }).map(LB.spiele.hol('schmiede').test.huch));
        gruppe('Erfolge: was noch fehlt', LB.extras.VORRAT.filter(function (x) { return x.ziel; }).map(LB.show.gesprochen));
        gruppe('Spaß-Spiel noch zu', LB.belohnung.spiele().filter(function (s) { return s.braucht; }).map(function (s) { return 'Dafür brauchst du: | ' + LB.robot.teil(s.braucht).n; }));
        /* Appell: jeder Name, auch der falsche (der angetippte Roboter sagt ihn), bei jedem Buchstabenstand und jeder Stufe */
        (function () {
            var I = LB.spiele.hol('namen').intern, F = LB.inhalt.fibel(), da = {}, k2, st, j, a, leer = 0;
            for (k2 = 6; k2 <= F.length; k2 += 2) {
                S.grapheme.bekannt = F.slice(0, k2); if (I.silben().length < 6) { continue; }
                for (st = 1; st <= 4; st++) { for (j = 0; j < 12; j++) { a = I.bau(st, 3, {}); if (!a) { leer += 1; continue; } a.namen.forEach(function (x) { da['Nein! Ich bin | ' + x.t + '!'] = 1; }); } }
            }
            S.grapheme.bekannt = alle; gruppe('Appell: alle Namen', Object.keys(da)); pruef('Appell: immer drei Namen gefunden', !leer, leer);
        })();
        gruppe('Einzelnes', ['Oh oh …', 'Such die Zettel! Tipp den Code ein und drück auf den Haken.', 'Fast! Schau genau hin.', 'Da kichert jemand über dir …', 'Hm, das kenne ich nicht.']);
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
