/* Test "Schrauben-Regen": spielt eine Runde mit kuenstlichem Finger (PointerEvents) und schrittweise gerechneter Zeit.
   dev.html?demo=1&alles=1&akku=3&schirm=regen&mit=js/spiele/regen.js,css/s-regen.css,tests/t-regen.js
       &halt=14            Bild mitten im Spiel: nach 14 Spielsekunden anhalten (ohne Ende)
       &mc=300             statt der Runde: 300 Probelaeufe je Format mit zwei Spieler-Modellen (Abstimmung des Kapsel-Ziels)
       &a=takt0:1,takt1:.7;takt0:.9   dazu Varianten der Abstimmung (Tabelle A im Spiel), mit ; getrennt
   Die Spieler-Modelle sind Annahmen, kein Kind: 'neu' = vorsichtig, traege, ungenau, braucht 2 s zum Begreifen; 'geuebt' = schnell und genau. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = parseFloat(P.get('halt') || '0'), MC = parseInt(P.get('mc') || '0', 10), DT = 1 / 60;
    var ARTEN = {
        neu: { takt: [0.6, 1.0], tempo: 0.5, streu: 0.07, wach: 0.55, start: 3, traum: 0.15 },
        geuebt: { takt: [0.15, 0.25], tempo: 1.6, streu: 0.01, wach: 0.95, start: 0, traum: 0 }
    };
    function log(t, ok) { LB.testlog(t, ok); }
    function botNeu(rnd, art) { return { rnd: rnd, art: art, fx: null, zx: null, wart: 0 }; }

    /* Liefert, wo der Finger jetzt ist. 'tollpatsch' laeuft absichtlich unter den Muell. */
    function bot(Z, b, dt) {
        var A = ARTEN[b.art] || ARTEN.geuebt, best = null, bw = 1e9, ziel, k, d, t, wert, v;
        if (b.fx == null) { b.fx = b.zx = Z.rx; }
        if (Z.zeit < A.start && b.art !== 'tollpatsch') { return b.fx; }
        b.wart -= dt;
        if (b.wart <= 0) {
            b.wart = A.takt[0] + b.rnd() * (A.takt[1] - A.takt[0]);
            if (b.rnd() < A.traum) { return b.fx; }                               /* schaut gerade woanders hin */
            for (k = 0; k < Z.dinge.length; k++) {
                d = Z.dinge[k];
                if (b.art === 'tollpatsch') { if (!d.metall && (!best || d.y > best.y)) { best = d; } continue; }
                if (!d.metall || d.y > Z.my - Z.hR * 0.05) { continue; }
                t = (Z.my - d.y) / (Z.my / d.f);
                if (Math.abs(d.x - b.fx) > A.tempo * Z.W * (t + 0.1) + Z.zug()) { continue; }      /* nicht mehr zu schaffen */
                wert = t - (d.p === 1 || d.p === 2 ? 0 : 1.2) + Math.abs(d.x - b.fx) / Z.W * 0.8;
                if (wert < bw) { bw = wert; best = d; }
            }
            ziel = best ? best.x : b.zx;
            if (b.art !== 'tollpatsch') {
                for (k = 0; k < Z.dinge.length; k++) {
                    d = Z.dinge[k]; if (d.metall) { continue; }
                    t = (Z.boden - Z.hR - d.y) / (Z.my / d.f);
                    if (t < 1.3 && t > -1.4 && Math.abs(d.x - ziel) < Z.hR * 0.5 + d.r && b.rnd() < A.wach) {
                        ziel = d.x + (ziel >= d.x ? 1 : -1) * (Z.hR * 0.62 + d.r);
                        if (ziel < Z.rand() || ziel > Z.W - Z.rand()) { ziel = d.x + (ziel < d.x ? 1 : -1) * (Z.hR * 0.62 + d.r); }
                    }
                }
                ziel += (b.rnd() - 0.5) * 2 * A.streu * Z.W;
            }
            b.zx = LB.klemm(ziel, Z.rand(), Z.W - Z.rand());
        }
        v = A.tempo * Z.W * dt; b.fx += LB.klemm(b.zx - b.fx, -v, v);
        return b.fx;
    }

    /* Probelaeufe ohne Bild: n Runden, liefert Punkte im Mittel, Anteil mit Kapsel, Rempler, was es zu holen gab */
    function probe(sp, W, H, art, n) {
        var summe = 0, kapsel = 0, rempler = 0, alle = [], da = 0, s, Z, b, t, p, r;
        function melde(typ, d) { if (typ === 'fang') { p += d.p; da += d.p; } else if (typ === 'treffer') { r += 1; } else if (typ === 'boden') { da += d.p; } }
        for (s = 1; s <= n; s++) {
            p = 0; r = 0;
            Z = sp.welt(melde, LB.zufall(s * 7919));
            Z.mass(W, H); b = botNeu(LB.zufall(s * 104729 + 3), art);
            for (t = DT; t < sp.DAUER; t += DT) { Z.zx = bot(Z, b, DT); Z.schritt(DT, t); }
            summe += p; rempler += r; if (p >= sp.ZIEL) { kapsel += 1; } alle.push(p);
        }
        alle.sort(function (a, c) { return a - c; });
        return art + ' ' + W + 'x' + H + ': ' + (summe / n).toFixed(1) + ' P (Viertel ' + alle[Math.floor(n / 4)] + ' / Mitte ' + alle[Math.floor(n / 2)] + ' / ' + alle[Math.floor(n * 3 / 4)] + ', ' + alle[0] + '–' + alle[n - 1] + ') von ' + (da / n).toFixed(0) + ', Kapsel ' + Math.round(kapsel / n * 100) + ' %, Rempler ' + (rempler / n).toFixed(1);
    }
    function proben(sp) {
        var varianten = (P.get('a') || '').split(';'), grund = JSON.parse(JSON.stringify(sp.A));
        log('Probeläufe: ' + MC + ' Runden je Zeile, Ziel ' + sp.ZIEL);
        varianten.forEach(function (v) {
            var k;
            for (k in grund) { sp.A[k] = grund[k]; }
            v.split(',').filter(Boolean).forEach(function (paar) { var q = paar.split(':'); sp.A[q[0]] = parseFloat(q[1]); });
            log('— ' + (v || 'wie im Spiel') + ' → ' + JSON.stringify(sp.A).replace(/"/g, ''));
            [[1180, 820], [820, 1180]].forEach(function (g) { log(probe(sp, g[0], g[1], 'neu', MC)); log(probe(sp, g[0], g[1], 'geuebt', MC)); });
        });
        for (var k in grund) { sp.A[k] = grund[k]; }
    }

    function lauf(sp) {
        var T = sp.test, F = T.F, Z = T.Z, feld = F.feld, r = feld.getBoundingClientRect(), b = botNeu(LB.zufall(5), 'geuebt'), n = 0, ziel = HALT || sp.DAUER;
        var maxZug = 0, warTurbo = false, rempler = null, punkteVor = 0, imSchwindel = 0;
        function zeig(typ, x) {
            feld.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: r.left + x, clientY: r.top + r.height * 0.6 }));
        }
        function vor() {
            var vorher = F.rempler, p = F.punkte, schw = Z.schwindel > 0.05;
            zeig('pointermove', bot(Z, b, DT)); F.zeit += DT; T.schritt(DT); n += 1;
            maxZug = Math.max(maxZug, Z.zug() / Z.hR); if (Z.turbo > 0) { warTurbo = true; }
            if (F.rempler > vorher && !rempler) { rempler = { t: F.zeit, schwindel: Z.schwindel, tot: F.tot() }; punkteVor = F.punkte; }
            if (schw && F.punkte > p) { imSchwindel += 1; }
            if (n % 40 === 0) { T.mal(); }
        }
        log('Schrauben-Regen ' + Math.round(r.width) + ' x ' + Math.round(r.height) + ', Ziel ' + sp.ZIEL + ', Dauer ' + sp.DAUER + ' s');
        log('wartet auf den ersten Tipp (Tipp-Text da)', !F.laeuft() && !!LB.q('.sp-tipp'));
        zeig('pointerdown', r.width * 0.5);
        log('läuft nach dem ersten Tipp, Tipp-Text weg', F.laeuft() && !LB.q('.sp-tipp'));
        zeig('pointermove', r.width * 0.2); F.zeit += DT * 30; for (n = 0; n < 30; n++) { T.schritt(DT); }
        log('Roboter folgt dem Finger (steht bei ' + Math.round(Z.rx) + ', Finger bei ' + Math.round(r.width * 0.2) + ')', Math.abs(Z.rx - Math.max(Z.rand(), r.width * 0.2)) < 4);

        while (F.zeit < Math.min(8, ziel) && !F.tot()) { vor(); }                    /* 1: sammeln */
        log('Punkte nach ' + F.zeit.toFixed(0) + ' s: ' + F.punkte + ' (Teile ' + F.extra.teile + ', Kapsel-Balken ' + (LB.q('.sp-kapsel i') || { style: {} }).style.width + ')', F.punkte > 0);
        b = botNeu(LB.zufall(6), 'tollpatsch');                                      /* 2: absichtlich unter den Muell */
        while (F.zeit < Math.min(30, ziel) && !F.tot() && F.rempler < 2) { vor(); }
        b = botNeu(LB.zufall(7), 'geuebt');                                          /* 3: weiterspielen */
        while (F.zeit < ziel && !F.tot()) { vor(); }
        T.mal(); F.wurzel.classList.remove('fx-ruettel');                            /* das Wackeln friert im Bild sonst ein */
        if (rempler) {
            log('Rempler registriert bei ' + rempler.t.toFixed(1) + ' s: danach ' + rempler.schwindel.toFixed(2) + ' s schwindelig, Spiel läuft weiter (Rempler gesamt ' + F.rempler + ')', rempler.schwindel > 0.9 && !rempler.tot);
            log('im Schwindel kein Fang, kein Punkt verloren', imSchwindel === 0 && F.punkte >= punkteVor);
        } else if (!HALT || HALT > 20) { log('kein Rempler zustande gekommen', false); }
        if (HALT) { return log('angehalten bei ' + F.zeit.toFixed(1) + ' s für das Bild: Punkte ' + F.punkte + ', Magnet ' + F.extra.magnet + ', Turbo ' + F.extra.turbo); }

        log('Kapsel "Magnet" gefangen: ' + F.extra.magnet + ', Sog bis ' + maxZug.toFixed(2) + ' Roboterhöhen (sonst ' + sp.A.zug + ')', F.extra.magnet > 0 && maxZug > sp.A.zug * 1.9);
        log('Kapsel "Turbo" gefangen: ' + F.extra.turbo, F.extra.turbo > 0 && warTurbo);
        log('Zeit abgelaufen (' + F.zeit.toFixed(2) + ' s): Punkte ' + F.punkte + ', Rempler ' + F.rempler + ', Sterne ' + F.extra.sterne + ', verpasst ' + F.extra.verpasst, F.zeit >= sp.DAUER);
        setTimeout(function () {
            var selbst = !!LB.q('.sp-ende');
            if (!selbst) { log('(Schleife des Rahmens lief in virtueller Zeit nicht weiter – Ende von Hand ausgelöst)'); F.ende(false); }
            log('Ende-Tafel da' + (selbst ? ' (vom Rahmen selbst)' : '') + ': ' + ((LB.q('.sp-ende p') || {}).textContent || ''), !!LB.q('.sp-ende') && F.tot());
            LB.speicher.ereignisse().then(function (ev) {
                var e = ev.filter(function (x) { return x.typ === 'spass' && x.spiel === 'regen'; })[0];
                log('Ereignis spass: ' + (e ? JSON.stringify(e).replace(/"/g, '').slice(0, 330) : 'fehlt'), !!e && e.punkte === F.punkte && e.rempler === F.rempler && e.abbruch === false && e.teile === F.extra.teile);
                log('Ziel im Ereignis: ' + (e && e.ziel) + ', erreicht: ' + (F.punkte >= sp.ZIEL) + ', Kapsel: ' + (e && e.kapsel) + ' (mit alles=1 fehlt kein Teil mehr, dann gibt es keine)', !!e && e.ziel === sp.ZIEL);
            });
        }, 400);
    }

    function warte(n) {
        var sp = LB.spiele && LB.spiele.hol('regen');
        if (sp && sp.test) {
            try { if (MC) { proben(sp); } else { lauf(sp); } } catch (e) { log('Abbruch: ' + e.message + ' ' + String(e.stack || '').split('\n')[1], false); }
            return;
        }
        if (n > 200) { return log('Spiel regen ist nicht gestartet (schirm=regen?)', false); }
        setTimeout(function () { warte(n + 1); }, 50);
    }
    window.addEventListener('DOMContentLoaded', function () { setTimeout(function () { warte(0); }, 50); });
})();
