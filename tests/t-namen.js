/* Test "Roboter-Appell" (js/spiele/namen.js): Namen, Stufen, dann eine ganze Runde mit Stimme (ersetzt) und eine ohne.
   Aufruf: Test-Spiele.ps1 -Nur namen */
(function () {
    'use strict';
    var LB = window.LB, da = true, gesprochen = [], P = new URLSearchParams(location.search);
    LB.ton.hatStimme = function () { return da; };
    LB.ton.sprich = function (t) { gesprochen.push(String(t)); };
    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); return !!ok; }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tippe(el) { if (!el) { throw new Error('Element fehlt'); } el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(100); t += 100; } return fn(); }
    function I() { return LB.spiele.hol('namen').intern; }
    var MENGEN = { wenig: 'm a l o i', heft1: 'a m o i l u e s f', heft2: 'a m o i l u e s f n w r t au p ei d', alle: '' };

    function namen() {
        var G = LB.stand.grapheme, war = G.bekannt.slice(), bsp = {};
        Object.keys(MENGEN).forEach(function (n) {
            var st, i, a, schlecht = [], zahl = 0, versch = {}, leer = 0;
            G.bekannt = MENGEN[n] ? MENGEN[n].split(' ') : LB.inhalt.alleZeichen();
            for (st = 1; st <= 4; st++) {
                bsp[st] = [];
                for (i = 0; i < 150; i++) {
                    a = I().bau(st, i % 2 ? 4 : 3, {});
                    if (!a) { leer += 1; continue; }
                    zahl += 1;
                    if (a.namen.filter(function (x) { return x.ok; }).length !== 1 || a.namen.filter(function (x) { return x.ok; })[0].t !== a.ziel) { schlecht.push(a.ziel + ': nicht genau einer'); }
                    a.namen.forEach(function (x, k) {
                        var t = x.t.toLowerCase(); versch[t] = 1;
                        if (!LB.lernen.lesbar(x.t)) { schlecht.push('nicht lesbar ' + x.t); }
                        if (!I().geht(t) || I().NICHT.test(t)) { schlecht.push('verboten ' + x.t); }
                        if (a.namen.some(function (y, m) { return m !== k && y.t === x.t; })) { schlecht.push('doppelt ' + x.t); }
                    });
                    if (a.ziel.toLowerCase().indexOf(a.silbe) < 0) { schlecht.push(a.silbe + ' nicht in ' + a.ziel); }
                    if (bsp[st].length < 3) { bsp[st].push(a.namen.map(function (x) { return x.ok ? '[' + x.t + ']' : x.t; }).join(' ')); }
                }
            }
            pruef(n + ': ' + zahl + ' Aufgaben, ' + Object.keys(versch).length + ' verschiedene Namen, ohne Aufgabe ' + leer + (schlecht.length ? ' – ' + schlecht.slice(0, 5).join('; ') : ''), !schlecht.length && !leer && Object.keys(versch).length > 25);
            T('   ' + [1, 2, 3, 4].map(function (s) { return s + ': ' + bsp[s].join(' | '); }).join('\n   '));
        });
        G.bekannt = ['m', 'a']; pruef('zwei Buchstaben: nicht angeboten', !LB.spiele.bereit(LB.spiele.hol('namen')));
        G.bekannt = war;
        pruef('Sperrliste: Popo Kaka Pipi Nazi; Milo und Tamo gehen', ['popo', 'kaka', 'pipi', 'nazi', 'totu', 'sona'].map(function (t) { return I().geht(t) ? 1 : 0; }).join('') === '000001' && I().geht('milo'));
        var S = I().stand(); S.st = 1; S.v = [];
        for (var i = 0; i < 5; i++) { I().merke(true); } pruef('fuenfmal gleich richtig: Stufe 2', S.st === 2);
        for (i = 0; i < 6; i++) { I().merke(false); } pruef('sechsmal daneben: zurueck auf 1', S.st === 1);
        S.st = 1; S.v = [];
    }
    function richtig() { var j = I().jetzt(); return qa('.nm-tor')[j.auf.namen.map(function (x) { return x.ok; }).indexOf(true)]; }
    function falsch() { var j = I().jetzt(); return qa('.nm-tor').filter(function (x, i) { return !j.auf.namen[i].ok && !x.disabled; })[0]; }
    function schau(wo) {
        var bad = [];
        qa('.nm-tor').forEach(function (k) {
            var r = k.getBoundingClientRect(), s = k.querySelector('.nm-schild'), sr = s.getBoundingClientRect(), v = k.querySelector('svg').getBoundingClientRect();
            if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.width < 88) { bad.push('Tor'); }
            if (s.scrollWidth > s.clientWidth + 1 || sr.right > r.right) { bad.push('Schild ' + s.textContent); }
            if (v.height < 90) { bad.push('Roboter klein ' + Math.round(v.height)); }
        });
        pruef(wo + ': alles im Bild' + (bad.length ? ' – ' + bad.join(', ') : ''), !bad.length);
    }
    async function runde(mitStimme) {
        var n = 0, arten = {}, j, vor, ziel, nr;
        da = mitStimme; gesprochen = []; LB.stand.gesehen.namen = 1;
        LB.app.zeige('namen'); await warte(400);
        while (n < 5) {
            j = await bis(function () { var x = I().jetzt(); return x && x.nr === n && !x.zu ? x : null; }, 6000);
            if (!j) { throw new Error('Lesemoment ' + n + ' kommt nicht'); }
            arten[j.art] = 1; nr = j.nr; ziel = j.auf.ziel;
            if (n < 3) { schau((mitStimme ? 'mit Stimme, ' : 'ohne Stimme, ') + j.art); }
            if (j.art === 'ruf') {
                pruef('ruf: der Name steht nirgends als Aufgabe (Blase, Tafel)', q('.nm-tafel').textContent.indexOf(ziel) < 0);
                await bis(function () { return gesprochen.indexOf(ziel + '!') >= 0; }, 12000);
                pruef('ruf: ' + ziel + ' wird gerufen', gesprochen.indexOf(ziel + '!') >= 0);
            }
            if (j.art === 'stimme') { tippe(q('.nm-nimm')); await warte(100); pruef('stimme: ohne Wahl passiert nichts', !I().jetzt().zu); }
            if (n === 0) {      /* zweimal daneben: Hilfe */
                vor = LB.stand.zaehler.lesemomente;
                tippe(falsch()); await warte(100); if (j.art === 'stimme') { tippe(q('.nm-nimm')); }
                await bis(function () { return !I().jetzt().zu; }, 5000);
                tippe(falsch()); await warte(100); if (j.art === 'stimme') { tippe(q('.nm-nimm')); }
                await bis(function () { return q('.nm-tor.tipp'); }, 5000);
                pruef('zweimal daneben: der Richtige leuchtet, kein Lesemoment gezaehlt', !!q('.nm-tor.tipp') && richtig().classList.contains('tipp') && LB.stand.zaehler.lesemomente === vor);
                await bis(function () { return !I().jetzt().zu; }, 5000);
            }
            tippe(richtig());
            if (j.art === 'stimme') { await warte(100); pruef('stimme: Roboter sagt seinen Namen', gesprochen.indexOf(ziel) >= 0); tippe(q('.nm-nimm')); }
            await warte(200);
            pruef(j.art + ' ' + ziel + ': gemeldet und beschriftet', !!q('.nm-tor.da') && q('.nm-tor.da .nm-schild').textContent === ziel);
            n += 1; await warte(1500);
        }
        await bis(function () { return q('.ergebnis'); }, 6000);
        pruef('Runde zu Ende, Arten: ' + Object.keys(arten).join(' '), !!q('.ergebnis') && (mitStimme ? arten.ruf && arten.stimme : arten.schild));
    }
    window.addEventListener('load', function () {
        setTimeout(async function () {
            try {
                if (P.get('halt')) { da = P.get('halt') !== 'schild'; LB.app.zeige('namen'); return; }
                namen(); await runde(true); await runde(false);
                pruef('Auswertung kennt "Fantasienamen"', LB.lernen.STUFENNAME.name === 'Fantasienamen' && Object.keys(LB.stand.lernen.items).some(function (x) { return x.indexOf('nm-') === 0; }));
                pruef('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); T('ZU ENDE');
            } catch (e) { T('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }
        }, 700);
    });
})();
