/* Test fuer das Spass-Spiel "Robo-Disco". Aufruf:
   dev.html?demo=1&alles=1&akku=3&schirm=disco&mit=js/spiele/disco.js,css/s-disco.css,tests/t-disco.js
   Zusaetze:  &bis=30   nur so viele Spielsekunden spielen und stehen bleiben (Bild mitten im Spiel, ohne Protokoll)
              &aus=1    mit bis: beim Stehenbleiben ist die Anlage gerade ueberhitzt (Bild der Pause)
              &kalib=1  statt zu spielen: viele Runden mit gedachten Kindern und mit blindem Haemmern rechnen (Kapsel-Ziel einstellen)
   Die Bilder entstehen in virtueller Zeit: die Spielschleife laeuft nicht von selbst, der Test schiebt sie ueber SPIEL.test.vor(). */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search);
    var BIS = parseFloat(P.get('bis') || '0'), DT = 1 / 60;
    function log(t, ok) { if (!BIS || ok === false) { LB.testlog(t, ok); } }
    function gauss(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); }

    /* Ein gedachtes Kind: nimmt sich je Kugel einen Tipp vor – mal gar nicht (aufmerksam), mal daneben (bahnfehler),
       nie ganz im Takt (versatz + sigma). Liefert die Liste der Tipps { t, b } ab der Zeit "ab". */
    function kind(noten, o, rnd, ab) {
        var tipps = [], letzte = -9;
        noten.forEach(function (n, i) {
            var doppelt = i > 0 && noten[i - 1].b === n.b && n.t - noten[i - 1].t < 0.4, b = n.b, t;
            if (n.t < ab || rnd() > (doppelt ? o.aufmerksam * 0.5 : o.aufmerksam)) { return; }
            if (rnd() < o.bahnfehler) { b = b === 0 ? 1 : (b === 3 ? 2 : b + (rnd() < 0.5 ? -1 : 1)); }
            t = Math.max(letzte + 0.18, n.t + o.versatz + gauss(rnd) * o.sigma); letzte = t;
            tipps.push({ t: t, b: b });
        });
        return tipps.sort(function (x, y) { return x.t - y.t; });
    }
    /* Blindes Haemmern: alle vier Felder alle "takt" Sekunden (oder ein zufaelliges Feld) */
    function hammer(dauer, takt, zufall, rnd) {
        var tipps = [], t, b;
        for (t = 0.5; t < dauer; t += takt) { if (zufall) { tipps.push({ t: t, b: Math.floor(rnd() * 4) }); } else { for (b = 0; b < 4; b++) { tipps.push({ t: t + b * 0.01, b: b }); } } }
        return tipps;
    }

    function kalibriere(sp) {
        var V = sp.werte, arten = [
            ['geuebt      s=0.07', function (w, r) { return kind(w.noten, { sigma: 0.07, versatz: 0.02, aufmerksam: 0.97, bahnfehler: 0.02 }, r, 0); }],
            ['sorgfaeltig s=0.12', function (w, r) { return kind(w.noten, { sigma: 0.12, versatz: 0.04, aufmerksam: 0.86, bahnfehler: 0.07 }, r, 0); }],
            ['sorgfaeltig s=0.15', function (w, r) { return kind(w.noten, { sigma: 0.15, versatz: 0.06, aufmerksam: 0.8, bahnfehler: 0.1 }, r, 0); }],
            ['erstes Mal  s=0.17', function (w, r) { return kind(w.noten, { sigma: 0.17, versatz: 0.07, aufmerksam: 0.75, bahnfehler: 0.12 }, r, 0); }],
            ['unsicher    s=0.20', function (w, r) { return kind(w.noten, { sigma: 0.2, versatz: 0.08, aufmerksam: 0.68, bahnfehler: 0.16 }, r, 0); }],
            ['haemmern alle 4, 0.12 s', function (w, r) { return hammer(V.dauer, 0.12, false, r); }],
            ['haemmern alle 4, 0.50 s', function (w, r) { return hammer(V.dauer, 0.5, false, r); }],
            ['haemmern alle 4, 1.00 s', function (w, r) { return hammer(V.dauer, 1.0, false, r); }],
            ['haemmern alle 4, 2.00 s', function (w, r) { return hammer(V.dauer, 2.0, false, r); }],
            ['haemmern Zufall, 0.25 s', function (w, r) { return hammer(V.dauer, 0.25, true, r); }]
        ];
        log('Kalibrierung Robo-Disco, Ziel = ' + V.ziel + ', je 300 Runden');
        arten.forEach(function (art, nr) {
            var erg = [], tr = 0, no = 0, se = 0, aus = 0, r, rnd = LB.zufall(31 + nr);
            for (r = 0; r < 300; r++) {
                var p = 0, w = sp.welt(rnd, function (was, a, b) { if (was === 'treffer') { p += b; } }), tipps = art[1](w, rnd), i = 0;
                while (w.t < V.dauer) { while (i < tipps.length && tipps[i].t <= w.t) { w.tipp(tipps[i].b); i += 1; } w.schritt(DT); }
                erg.push(p); tr += w.treffer; no += w.noten.length; se += w.beste; aus += w.ueberhitzt;
            }
            erg.sort(function (a, b) { return a - b; });
            log(art[0] + ': Punkte ' + erg[75] + ' / ' + erg[150] + ' / ' + erg[225] + ' (25/50/75 %), Treffer ' + Math.round(tr / no * 100) + ' % von ' + (no / 300).toFixed(0) +
                ', Serie ' + (se / 300).toFixed(1) + ', Pausen ' + (aus / 300).toFixed(1) + ', Kapsel bei Ziel ' +
                [40, 45, 50, 55, 60].map(function (z) { return z + ': ' + Math.round(erg.filter(function (x) { return x >= z; }).length / 3) + ' %'; }).join(', '));
        });
    }

    /* laufende Bewegungen fuer das Bild zu Ende bringen (in virtueller Zeit bleiben sie sonst irgendwo stehen) */
    function beruhige() {
        document.getAnimations().forEach(function (a) {
            try {
                var el = a.effect && a.effect.target, endlos = a.effect.getComputedTiming().iterations === Infinity;
                if (el && /fx-(funke|konfetti)/.test(el.className)) { a.currentTime = 260; } else if (endlos) { a.currentTime = 300; } else { a.finish(); }
            } catch (e) { /* egal */ }
        });
    }

    function spiele(sp) {
        var T = sp.test, F = T.F, w = T.w, V = sp.werte, rnd = LB.zufall(2024), vorher, n, k, tipps, i, figur, ok, s;
        function tippe(b, ort) { var o = ort || T.feld(b); F.feld.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: o.x, clientY: o.y })); }
        function bisZeit(t) { while (w.t < t - 1e-6 && !F.tot()) { T.vor(1, DT); } }
        function naechste() { for (var j = 0; j < w.noten.length; j++) { if (!w.noten[j].zu && w.noten[j].t > w.t + 0.35) { return w.noten[j]; } } return null; }

        T.vor(30, DT);
        log('vor dem ersten Tipp steht die Zeit (' + F.zeit.toFixed(2) + ' s)', F.zeit === 0 && !F.laeuft());
        tippe(0);
        log('erster Tipp startet nur (kein Tipp ins Leere)', F.laeuft() && w.leer === 0);
        try { s = T.musik.probe(); ok = !/kein/.test(s); } catch (e) { s = 'Fehler: ' + e.message; ok = false; }
        log('Musik: ' + s, ok ? undefined : false);
        T.musik.stumm = true;                       /* der Rest laeuft im Zeitraffer: nichts mehr einplanen */
        figur = T.figur();
        if (BIS && BIS < 4) { bisZeit(BIS); beruhige(); return; }      /* Bild vom Anfang: erste Kugel, Pfeil auf das Feld */

        /* 1) vier Kugeln genau im Takt, auf das Feld getippt */
        for (k = 0; k < 4; k++) { n = naechste(); bisZeit(n.t); tippe(n.b); }
        log('4 Kugeln im Takt: Punkte ' + F.punkte + ', Treffer ' + F.extra.treffer + ', perfekt ' + F.extra.perfekt + ', Serie ' + w.serie,
            F.punkte === 8 && F.extra.treffer === 4 && F.extra.perfekt === 4 && w.serie === 4);
        log('neue Tanzfigur: ' + figur + '  ->  ' + T.figur(), T.figur() !== figur);

        /* 2) grosszuegiges Fenster: 0.3 s zu spaet zaehlt (1 Punkt); 0.28 s zu frueh auf die rollende Kugel getippt zaehlt auch */
        vorher = F.punkte; n = naechste(); bisZeit(n.t + 0.3); tippe(n.b);
        ok = F.punkte === vorher + 1;
        n = naechste(); bisZeit(n.t - 0.28); tippe(n.b, T.kugel(n));
        log('spaet (+0.30 s) und frueh auf die Kugel (-0.28 s): +' + (F.punkte - vorher) + ' Punkte, Serie ' + w.serie, ok && F.punkte === vorher + 2 && w.serie === 6);

        /* 3) eine Kugel durchlassen: kostet nichts, die Serie beginnt neu */
        vorher = F.punkte; n = naechste(); bisZeit(n.t + V.spaet + 0.05);
        log('verpasst: ' + F.extra.verpasst + ', Punkte bleiben ' + F.punkte + ', Serie ' + w.serie, F.extra.verpasst === 1 && F.punkte === vorher && w.serie === 0 && n.zu === 2);

        /* 4) ein einzelner Tipp ins Leere: nichts passiert */
        tippe((n.b + 2) % 4); T.vor(3, DT);
        log('ein Tipp ins Leere: leer ' + F.extra.leer + ', keine Pause', F.extra.leer === 1 && !w.aus && F.punkte === vorher);
        bisZeit(w.t + 1.2);

        /* 5) blindes Haemmern auf alle Felder, 4 Sekunden lang: lohnt nicht */
        vorher = F.punkte; s = w.t; k = w.verpasst; n = w.treffer;
        while ((w.t < s + 4 || !w.aus) && !F.tot()) { for (i = 0; i < 4; i++) { tippe(i); } T.vor(7, DT); }
        log((w.t - s).toFixed(1) + ' s Haemmern auf alle Felder: +' + (F.punkte - vorher) + ' Punkte (Treffer ' + (w.treffer - n) + '), Pause ' + F.extra.ueberhitzt + '×, Rempler ' + F.rempler +
            ', dabei verpasst ' + (w.verpasst - k), F.punkte - vorher <= 4 && F.extra.ueberhitzt >= 1 && F.rempler === F.extra.ueberhitzt && w.aus);
        if (BIS && P.get('aus')) { T.vor(6, DT); beruhige(); return; }
        s = w.t; while (w.aus && w.t < s + 4) { tippe(1); T.vor(6, DT); }
        log('Pause endet von selbst nach ' + (w.t - s).toFixed(1) + ' s, auch wenn weiter getippt wird', !w.aus && w.t - s <= 2);
        bisZeit(w.t + 1.5);

        /* 6) den Rest spielt das gedachte Kind (sorgfaeltig, zum ersten Mal) */
        tipps = kind(w.noten, { sigma: 0.11, versatz: 0.03, aufmerksam: 0.9, bahnfehler: 0.05 }, rnd, w.t + 0.4); i = 0;
        while (!F.tot() && (!BIS || F.zeit < BIS)) {
            while (i < tipps.length && tipps[i].t <= w.t) { tippe(tipps[i].b); i += 1; }
            T.vor(1, DT);
        }
        if (BIS) { T.vor(0, DT); beruhige(); return; }
        log('Runde endet nach ' + F.zeit.toFixed(1) + ' s (' + V.dauer + ' s)', F.tot() && Math.abs(F.zeit - V.dauer) < 0.1);
        log('Ende-Tafel sichtbar: ' + (LB.q('.sp-ende h2') ? LB.q('.sp-ende h2').textContent + ' / ' + LB.q('.sp-ende p').textContent : 'fehlt'), !!LB.q('.sp-ende'));
        log('Stand: Punkte ' + F.punkte + ' (Ziel ' + V.ziel + '), Kugeln ' + F.extra.noten + ', Treffer ' + F.extra.treffer + ', perfekt ' + F.extra.perfekt +
            ', verpasst ' + F.extra.verpasst + ', leer ' + F.extra.leer + ', beste Serie ' + F.extra.besteSerie + ', Pausen ' + F.extra.ueberhitzt);
        log('jede Kugel ist getroffen oder verpasst', F.extra.treffer + F.extra.verpasst === F.extra.noten);
        LB.speicher.ereignisse().then(function (ev) {
            var e = ev.filter(function (x) { return x.typ === 'spass' && x.spiel === 'disco'; })[0];
            log('Ereignis spass geschrieben: ' + (e ? JSON.stringify(e).slice(0, 260) : 'fehlt'), !!e && e.punkte === F.punkte && e.treffer === F.extra.treffer && e.abbruch === false);
            log('Fehlerliste leer (' + LB.fehler.length + ')', LB.fehler.length === 0);
        });
    }

    /* &selbst=1: nichts schieben – laeuft die echte Schleife des Rahmens (requestAnimationFrame) hier von allein?
       Getippt wird mit echten Zeitgebern auf jede Kugel, die Musik wird dabei wirklich eingeplant (soweit der Tongenerator laeuft). */
    function selbst(sp) {
        var T = sp.test, F = T.F, w = T.w;
        function tippe(b) { var o = T.feld(b); F.feld.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: o.x, clientY: o.y })); }
        tippe(0);
        w.noten.filter(function (n) { return n.t < 7.5; }).forEach(function (n) { setTimeout(function () { tippe(n.b); }, n.t * 1000 + 40); });
        setTimeout(function () {
            LB.testlog('Schleife von selbst: Spielzeit ' + F.zeit.toFixed(2) + ' s nach 8 s, Treffer ' + F.extra.treffer + ', Punkte ' + F.punkte + ', Klaenge eingeplant ' + T.musik.zahl +
                ', Tongenerator ' + T.musik.zustand() + (F.zeit > 0 ? '' : ' (hier laeuft sie nicht von selbst)'), F.zeit > 0 ? LB.fehler.length === 0 : undefined);
        }, 8000);
    }

    function warte(n) {
        setTimeout(function () {
            var sp = LB.spiele && LB.spiele.hol('disco');
            if (sp && P.get('kalib')) { return kalibriere(sp); }
            if (sp && sp.test && P.get('selbst')) { return selbst(sp); }
            if (sp && sp.test) { return spiele(sp); }
            if (n > 0) { return warte(n - 1); }
            LB.testlog('Robo-Disco ist nicht gestartet (schirm=disco&alles=1 ?)', false);
        }, 100);
    }
    window.addEventListener('DOMContentLoaded', function () { warte(40); });
})();
