/* Test fuer das Spass-Spiel "Turmbau". Aufruf:
   dev.html?demo=1&alles=1&akku=3&schirm=turm&mit=js/spiele/turm.js,css/s-turm.css,tests/t-turm.js
   Zusaetze:  &bis=18   nur so viele Spielsekunden spielen und stehen bleiben (Bild mitten im Spiel, ohne Protokoll)
              &kalib=1  statt zu spielen: viele Runden mit einem gedachten Kind rechnen (zum Einstellen des Kapsel-Ziels)
   Die Bilder entstehen in virtueller Zeit: die Spielschleife laeuft nicht von selbst, der Test schiebt sie ueber SPIEL.test.vor(). */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search);
    var BIS = parseFloat(P.get('bis') || '0'), DT = 1 / 60;
    function log(t, ok) { if (!BIS || ok === false) { LB.testlog(t, ok); } }
    function gauss(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); }

    /* Ein gedachtes Kind: nimmt sich vor zu tippen, wenn die Kiste ueber dem Turm ist, trifft den Zeitpunkt aber nur ungefaehr.
       sigma = Streuung in Sekunden, auslassen = Anteil der Gelegenheiten, die es verstreichen laesst, schauen = erst hingucken */
    function kind(sp, w, o, rnd) {
        var druck = -1, AMP = sp.werte.amp;
        return function () {
            var z, ph, a, kand, t1;
            if (!w.haken) { druck = -1; return; }
            if (druck < 0) {
                if (w.haken.alt < o.schauen) { return; }
                z = LB.klemm((w.obenX() - w.cx) / AMP, -0.98, 0.98); a = Math.asin(z);
                ph = ((w.phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
                kand = [a, Math.PI - a, a + 2 * Math.PI, 3 * Math.PI - a, a + 4 * Math.PI].map(function (x) { return (x - ph) / w.tempo(); })
                    .filter(function (x) { return x > 0.28; }).sort(function (x, y) { return x - y; });
                t1 = kand[rnd() < o.auslassen ? 1 : 0];
                druck = w.t + Math.max(0.03, t1 + gauss(rnd) * o.sigma);
            } else if (w.t >= druck) { w.los(); druck = -1; }
        };
    }

    function kalibriere(sp) {
        var arten = [
            ['geuebt     s=0.08 a=0.15', { sigma: 0.08, auslassen: 0.15, schauen: 0.2 }],
            ['sorgfaeltig s=0.12 a=0.30', { sigma: 0.12, auslassen: 0.3, schauen: 0.3 }],
            ['sorgfaeltig s=0.14 a=0.35', { sigma: 0.14, auslassen: 0.35, schauen: 0.3 }],
            ['unsicher   s=0.17 a=0.40', { sigma: 0.17, auslassen: 0.4, schauen: 0.35 }],
            ['hektisch   s=0.30 a=0.00', { sigma: 0.3, auslassen: 0, schauen: 0.1 }]
        ];
        log('Kalibrierung Turmbau, Ziel = ' + sp.werte.ziel + ', je 300 Runden');
        arten.forEach(function (art, nr) {
            var erg = [], hoch = [], kipp = 0, wurf = 0, r, rnd = LB.zufall(77 + nr);
            for (r = 0; r < 300; r++) {
                var p = 0, w = sp.welt(rnd, function (was, k, z) { if (was === 'land') { p += z; } else if (was === 'kipp' || was === 'daneben') { kipp += 1; } }), tu = kind(sp, w, art[1], rnd);
                while (w.t < sp.werte.dauer) { tu(); w.schritt(DT); }
                erg.push(p); hoch.push(w.turm.length - 1); wurf += w.wuerfe;
            }
            erg.sort(function (a, b) { return a - b; }); hoch.sort(function (a, b) { return a - b; });
            log(art[0] + ': Punkte ' + erg[75] + ' / ' + erg[150] + ' / ' + erg[225] + ' (25/50/75 %), Hoehe ' + hoch[150] +
                ', Wuerfe ' + (wurf / 300).toFixed(1) + ', gekippt ' + Math.round(kipp / wurf * 100) + ' %, Kapsel bei Ziel ' +
                [26, 28, 30, 32, 34].map(function (z) { return z + ': ' + Math.round(erg.filter(function (x) { return x >= z; }).length / 3) + ' %'; }).join(', '));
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
        var T = sp.test, F = T.F, w = T.w, rnd = LB.zufall(4711), n, vorher, tu;
        function tippe() { F.feld.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 300, clientY: 400 })); }
        /* faellt gerade nichts und haengt eine Kiste, wird getippt, sobald bedingung(abstand zur Turmmitte) stimmt */
        function wurf(bedingung, hoechstens) {
            var geworfen = false, schritte = 0;
            while (schritte < hoechstens && !F.tot()) {
                if (!geworfen && w.haken && w.haken.alt > 0.15 && bedingung(Math.abs(w.kranX() - w.obenX()), w.haken)) { tippe(); geworfen = true; }
                T.vor(1, DT); schritte += 1;
                if (geworfen && !w.fall) { return true; }
            }
            return false;
        }

        T.vor(30, DT);
        log('vor dem ersten Tipp steht die Zeit (' + F.zeit.toFixed(2) + ' s)', F.zeit === 0 && !F.laeuft());
        tippe();
        log('erster Tipp startet nur, wirft nichts', F.laeuft() && w.wuerfe === 0);
        T.vor(20, DT);

        /* 1) drei Kisten genau mittig */
        for (n = 0; n < 3; n++) { wurf(function (ab) { return ab < 0.05; }, 600); }
        log('3 Kisten mittig: Punkte ' + F.punkte + ', Hoehe ' + F.extra.hoehe + ', perfekt ' + F.extra.perfekt, F.punkte >= 6 && F.extra.hoehe === 3 && F.extra.perfekt === 3);
        if (BIS && BIS < 8) { beruhige(); return; }

        /* 2) eine Kiste schief, aber noch gut: bleibt, zaehlt einfach */
        vorher = F.punkte;
        wurf(function (ab, k) { return k.art === 'kiste' ? (ab > 0.25 && ab < 0.4) : ab < 0.05; }, 900);
        log('schief gelandet bleibt liegen: Hoehe ' + F.extra.hoehe + ', +' + (F.punkte - vorher), F.extra.hoehe === 4 && F.punkte > vorher);

        /* 3) zu weit ueber dem Rand: purzelt, Turm bleibt, keine Punkte */
        vorher = F.punkte; n = F.extra.hoehe;
        wurf(function (ab, k) { return ab > w.grenze(k) + 0.08 && ab < w.grenze(k) + 0.3 && ab < (k.w + w.oben().w) / 2 - 0.05; }, 900);
        log('Kiste purzelt: gekippt ' + F.extra.gekippt + ', Rempler ' + F.rempler + ', Hoehe bleibt ' + F.extra.hoehe + ', Punkte bleiben ' + F.punkte,
            F.extra.gekippt === 1 && F.rempler === 1 && F.extra.hoehe === n && F.punkte === vorher);

        /* 4) ganz daneben */
        wurf(function (ab, k) { return ab > (k.w + w.oben().w) / 2 + 0.05; }, 900);
        log('ganz daneben: gekippt ' + F.extra.gekippt + ', Hoehe bleibt ' + F.extra.hoehe, F.extra.gekippt === 2 && F.extra.hoehe === n);
        T.vor(40, DT);

        /* 5) Rest der Runde spielt das gedachte Kind */
        tu = kind(sp, w, { sigma: 0.11, auslassen: 0.25, schauen: 0.3 }, rnd);
        n = 0;
        while (!F.tot() && n < 5000 && (!BIS || F.zeit < BIS)) { tu(); T.vor(1, DT); n += 1; }      /* das Kind ruft w.los() direkt: gleichwertig zum Tipp */
        if (BIS) { T.vor(0, DT); beruhige(); return; }
        log('Runde endet nach ' + F.zeit.toFixed(1) + ' s (' + sp.werte.dauer + ' s)', F.tot() && Math.abs(F.zeit - sp.werte.dauer) < 0.1);
        log('Ende-Tafel sichtbar: ' + (LB.q('.sp-ende h2') ? LB.q('.sp-ende h2').textContent + ' / ' + LB.q('.sp-ende p').textContent : 'fehlt'), !!LB.q('.sp-ende'));
        log('Stand: Punkte ' + F.punkte + ' (Ziel ' + sp.werte.ziel + '), Hoehe ' + F.extra.hoehe + ', Wuerfe ' + F.extra.wuerfe + ', perfekt ' + F.extra.perfekt +
            ', gekippt ' + F.extra.gekippt + ', Gold ' + F.extra.gold + ', Serie ' + F.extra.perfektSerie);
        LB.speicher.ereignisse().then(function (ev) {
            var e = ev.filter(function (x) { return x.typ === 'spass' && x.spiel === 'turm'; })[0];
            log('Ereignis spass geschrieben: ' + (e ? JSON.stringify(e).slice(0, 230) : 'fehlt'), !!e && e.punkte === F.punkte && e.hoehe === F.extra.hoehe && e.abbruch === false);
            log('Fehlerliste leer (' + LB.fehler.length + ')', LB.fehler.length === 0);
        });
    }

    /* &selbst=1: nichts schieben – laeuft die echte Schleife des Rahmens (requestAnimationFrame) hier von allein? */
    function selbst(sp) {
        var F = sp.test.F, w = sp.test.w;
        function tippe() { F.feld.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 300, clientY: 400 })); }
        tippe();
        setTimeout(tippe, 700); setTimeout(tippe, 2100); setTimeout(tippe, 3300);
        setTimeout(function () {
            LB.testlog('Schleife von selbst: Spielzeit ' + F.zeit.toFixed(2) + ' s nach 4 s, Wuerfe ' + w.wuerfe + ', Hoehe ' + F.extra.hoehe + ', gekippt ' + F.extra.gekippt +
                (F.zeit > 0 ? '' : ' (hier laeuft sie nicht von selbst)'), F.zeit > 0 ? LB.fehler.length === 0 : undefined);
        }, 4000);
    }

    function warte(n) {
        setTimeout(function () {
            var sp = LB.spiele && LB.spiele.hol('turm');
            if (sp && P.get('kalib')) { return kalibriere(sp); }
            if (sp && sp.test && P.get('selbst')) { return selbst(sp); }
            if (sp && sp.test) { return spiele(sp); }
            if (n > 0) { return warte(n - 1); }
            LB.testlog('Turmbau ist nicht gestartet (schirm=turm&alles=1 ?)', false);
        }, 100);
    }
    window.addEventListener('DOMContentLoaded', function () { warte(40); });
})();
