/* Test "Robo-Rennen": spielt eine Runde mit kuenstlichem Finger (PointerEvents: tippen und wischen) und schrittweise gerechneter Zeit.
   dev.html?demo=1&alles=1&akku=3&schirm=rennen&mit=js/spiele/rennen.js,css/s-rennen.css,tests/t-rennen.js
       &halt=14            Bild mitten im Spiel: nach 14 Spielsekunden anhalten (ohne Ende)
       &mc=300             statt der Runde: 300 Probelaeufe mit zwei Spieler-Modellen (Abstimmung des Kapsel-Ziels)
       &a=reihe:1;v1:50    dazu Varianten der Abstimmung (Tabelle A im Spiel), mit ; getrennt
   Die Spieler-Modelle sind Annahmen, kein Kind: 'neu' = vorsichtig, traege, sieht nicht weit, braucht 3 s zum Begreifen; 'geuebt' = schnell, sieht weit. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = parseFloat(P.get('halt') || '0'), MC = parseInt(P.get('mc') || '0', 10), DT = 1 / 60;
    var ARTEN = {
        neu: { takt: [0.6, 1.0], sicht: 40, traum: 0.2, irr: 0.12, start: 3 },
        geuebt: { takt: [0.15, 0.25], sicht: 75, traum: 0.02, irr: 0, start: 0 }
    };
    function log(t, ok) { LB.testlog(t, ok); }
    function botNeu(rnd, art) { return { rnd: rnd, art: art, wart: 0 }; }

    /* Liefert -1 / 0 / 1: Bahn wechseln? 'tollpatsch' faehrt absichtlich in das naechste Hindernis. */
    function bot(Z, b, dt) {
        var A = ARTEN[b.art] || ARTEN.geuebt, wert = { '-1': 0, '0': 0, '1': 0 }, k, o, g, nah, best, bw = -1e9, bahn, w, ziel = null;
        b.wart -= dt;
        if (b.wart > 0) { return 0; }
        b.wart = A.takt[0] + b.rnd() * (A.takt[1] - A.takt[0]);
        if (b.art === 'tollpatsch') {
            for (k = 0; k < Z.dinge.length; k++) { o = Z.dinge[k]; if ((o.a === 'oel' || o.a === 'sperre') && o.d > 4 && !o.aus && (!ziel || o.d < ziel.d)) { ziel = o; } }
            return ziel ? LB.klemm(ziel.bahn - Z.bahn, -1, 1) : 0;
        }
        if (Z.zeit < A.start || b.rnd() < A.traum) { return 0; }
        if (b.rnd() < A.irr) { return b.rnd() < 0.5 ? -1 : 1; }                    /* vertippt sich: links und rechts verwechselt */
        for (k = 0; k < Z.dinge.length; k++) {
            o = Z.dinge[k]; if (o.aus || o.d < 2 || o.d > A.sicht) { continue; }
            nah = 1 / (1 + o.d / 15);
            if (o.a === 'oel' || o.a === 'sperre') { wert[o.bahn] -= Z.turbo > 0.6 ? 0 : 10 * nah; }
            else { wert[o.bahn] += (o.a === 'schraube' ? 1.5 : 6) * nah; }
        }
        for (k = 0; k < Z.gegner.length; k++) { g = Z.gegner[k]; if (!g.weg && !g.vorbei && g.d > -3 && g.d < A.sicht) { wert[g.bahn] -= Z.turbo > 0.6 ? -3 : 9 / (1 + g.d / 15); } }
        for (bahn = Z.bahn - 1; bahn <= Z.bahn + 1; bahn++) {
            if (bahn < -1 || bahn > 1) { continue; }
            w = wert[bahn] + (bahn === Z.bahn ? 0.3 : 0);
            if (bahn !== Z.bahn && wert[2 * bahn - Z.bahn] != null) { w += 0.3 * wert[2 * bahn - Z.bahn]; }      /* dahinter liegt noch eine Bahn */
            if (w > bw) { bw = w; best = bahn; }
        }
        return best - Z.bahn;
    }

    function probe(sp, art, n) {
        var summe = 0, kapsel = 0, rempler = 0, ueber = 0, alle = [], s, Z, b, t, p, r, u, l;
        function melde(typ) {
            if (typ === 'schraube') { p += 1; } else if (typ === 'stern') { p += 5; } else if (typ === 'ueberholt' || typ === 'weg') { p += 3; u += 1; }
            else if (typ === 'oel' || typ === 'sperre' || typ === 'rempler') { r += 1; }
        }
        for (s = 1; s <= n; s++) {
            p = 0; r = 0; u = 0;
            Z = sp.welt(melde, LB.zufall(s * 7919)); b = botNeu(LB.zufall(s * 104729 + 3), art);
            for (t = DT; t < sp.DAUER; t += DT) { l = bot(Z, b, DT); if (l) { Z.lenk(l); } Z.schritt(DT, t); }
            summe += p; rempler += r; ueber += u; if (p >= sp.ZIEL) { kapsel += 1; } alle.push(p);
        }
        alle.sort(function (a, c) { return a - c; });
        return art + ': ' + (summe / n).toFixed(1) + ' P (Viertel ' + alle[Math.floor(n / 4)] + ' / Mitte ' + alle[Math.floor(n / 2)] + ' / ' + alle[Math.floor(n * 3 / 4)] + ', ' + alle[0] + '–' + alle[n - 1] +
            '), Kapsel ' + Math.round(kapsel / n * 100) + ' %, Rempler ' + (rempler / n).toFixed(1) + ', überholt ' + (ueber / n).toFixed(1);
    }
    function proben(sp) {
        var varianten = (P.get('a') || '').split(';'), grund = JSON.parse(JSON.stringify(sp.A)), k;
        log('Probeläufe: ' + MC + ' Runden je Zeile, Ziel ' + sp.ZIEL);
        varianten.forEach(function (v) {
            for (k in grund) { sp.A[k] = grund[k]; }
            v.split(',').filter(Boolean).forEach(function (paar) { var q = paar.split(':'); sp.A[q[0]] = parseFloat(q[1]); });
            log('— ' + (v || 'wie im Spiel') + ' → ' + JSON.stringify(sp.A).replace(/"/g, ''));
            log(probe(sp, 'neu', MC)); log(probe(sp, 'geuebt', MC));
        });
        for (k in grund) { sp.A[k] = grund[k]; }
    }

    function lauf(sp) {
        var T = sp.test, F = T.F, Z = T.Z, feld = F.feld, r = feld.getBoundingClientRect(), b = botNeu(LB.zufall(5), 'geuebt'), n = 0, ziel = HALT || sp.DAUER;
        var rempler = null, frisch = false, v0 = 0, vMax = 0, turboFaktor = 0, punkteVor = 0;
        function zeig(typ, x, wo) {
            (wo || feld).dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: r.left + x, clientY: r.top + r.height * 0.6 }));
        }
        function tipp(ri) { zeig('pointerdown', r.width * (ri < 0 ? 0.22 : 0.78)); zeig('pointerup', r.width * (ri < 0 ? 0.22 : 0.78), window); }
        function wisch(ri) { zeig('pointerdown', r.width * 0.5); zeig('pointermove', r.width * 0.5 + ri * 20); zeig('pointermove', r.width * 0.5 + ri * 70); zeig('pointerup', r.width * 0.5 + ri * 70, window); }
        function vor() {
            var vorher = F.rempler, l = bot(Z, b, DT);
            if (l) { if (n % 2) { tipp(l); } else { wisch(l); } }
            F.zeit += DT; T.schritt(DT); n += 1;
            if (frisch) { rempler.v = Z.v / Z.vb; frisch = false; }                    /* das Tempo faellt im Schritt nach dem Rempler */
            if (F.rempler > vorher && !rempler) { rempler = { t: F.zeit, dreh: Z.dreh, v: 1, tot: F.tot() }; punkteVor = F.punkte; frisch = true; }
            if (Z.turbo > 0) { turboFaktor = Math.max(turboFaktor, Z.v / Z.vb); }
            vMax = Math.max(vMax, Z.vb);
            if (n % 40 === 0) { T.mal(); }
        }
        log('Robo-Rennen ' + Math.round(r.width) + ' x ' + Math.round(r.height) + ', Ziel ' + sp.ZIEL + ', Dauer ' + sp.DAUER + ' s');
        log('wartet auf den ersten Tipp (Tipp-Text da)', !F.laeuft() && !!LB.q('.sp-tipp'));
        tipp(1);
        log('läuft nach dem ersten Tipp; Tipp rechts = Bahn ' + Z.bahn, F.laeuft() && !LB.q('.sp-tipp') && Z.bahn === 1);
        tipp(1); log('am Rand bleibt er in der Bahn (' + Z.bahn + ', Rand-Versuche ' + F.extra.rand + ')', Z.bahn === 1 && F.extra.rand === 1);
        tipp(-1); log('Tipp links = Bahn ' + Z.bahn, Z.bahn === 0);
        wisch(-1); log('Wisch nach links = Bahn ' + Z.bahn + ' (ein Wechsel je Wisch, kein Tipp beim Loslassen)', Z.bahn === -1 && F.extra.wisch === 1 && F.extra.tipp === 3);
        wisch(1); F.zeit += DT * 30; for (n = 0; n < 30; n++) { T.schritt(DT); }
        log('Wisch nach rechts = Bahn ' + Z.bahn + ', Roboter steht dort (' + Z.px.toFixed(2) + ')', Z.bahn === 0 && Math.abs(Z.px) < 0.05);
        v0 = Z.vb;

        while (F.zeit < Math.min(8, ziel) && !F.tot()) { vor(); }                    /* 1: sammeln */
        log('Punkte nach ' + F.zeit.toFixed(0) + ' s: ' + F.punkte + ' (Schrauben ' + F.extra.schrauben + ', Kapsel-Balken ' + (LB.q('.sp-kapsel i') || { style: {} }).style.width + ')', F.punkte > 0);
        b = botNeu(LB.zufall(6), 'tollpatsch');                                      /* 2: absichtlich in ein Hindernis */
        while (F.zeit < Math.min(30, ziel) && !F.tot() && F.rempler < 2) { vor(); }
        b = botNeu(LB.zufall(7), 'geuebt');                                          /* 3: weiterfahren */
        while (F.zeit < ziel && !F.tot()) { vor(); }
        T.mal(); F.wurzel.classList.remove('fx-ruettel');                            /* das Wackeln friert im Bild sonst ein */
        if (rempler) {
            log('Rempler registriert bei ' + rempler.t.toFixed(1) + ' s: Tempo ' + Math.round(rempler.v * 100) + ' %, dreht sich ' + rempler.dreh.toFixed(2) + ' s, Spiel läuft weiter (Rempler gesamt ' + F.rempler + ')',
                rempler.v < 0.5 && rempler.dreh > 0.4 && !rempler.tot && F.punkte >= punkteVor);
        } else if (!HALT || HALT > 20) { log('kein Rempler zustande gekommen', false); }
        if (HALT) { return log('angehalten bei ' + F.zeit.toFixed(1) + ' s für das Bild: Punkte ' + F.punkte + ', Turbo ' + F.extra.turbo + ', überholt ' + F.extra.ueberholt); }

        log('Tempo steigt: ' + v0.toFixed(0) + ' → ' + vMax.toFixed(0) + '; Turbo-Tor ' + F.extra.turbo + ' mal, dabei Tempo × ' + turboFaktor.toFixed(2), vMax > v0 * 1.4 && F.extra.turbo > 0 && turboFaktor > 1.6);
        log('überholt: ' + F.extra.ueberholt + ' (je +3), Sterne ' + F.extra.sterne + ', Sperren zerschmettert ' + F.extra.zerschmettert, F.extra.ueberholt > 0);
        log('Zeit abgelaufen (' + F.zeit.toFixed(2) + ' s): Punkte ' + F.punkte + ' = ' + F.extra.schrauben + ' + 5 × ' + F.extra.sterne + ' + 3 × ' + F.extra.ueberholt + ', Rempler ' + F.rempler + ' = ' +
            F.extra.oel + ' Öl + ' + F.extra.sperre + ' Sperre + ' + F.extra.gegner + ' Gegner', F.zeit >= sp.DAUER && F.punkte === F.extra.schrauben + 5 * F.extra.sterne + 3 * F.extra.ueberholt && F.rempler === F.extra.oel + F.extra.sperre + F.extra.gegner);
        setTimeout(function () {
            var selbst = !!LB.q('.sp-ende');
            if (!selbst) { log('(Schleife des Rahmens lief in virtueller Zeit nicht weiter – Ende von Hand ausgelöst)'); F.ende(false); }
            log('Ende-Tafel da' + (selbst ? ' (vom Rahmen selbst)' : '') + ': ' + ((LB.q('.sp-ende p') || {}).textContent || ''), !!LB.q('.sp-ende') && F.tot());
            LB.speicher.ereignisse().then(function (ev) {
                var e = ev.filter(function (x) { return x.typ === 'spass' && x.spiel === 'rennen'; })[0];
                log('Ereignis spass: ' + (e ? JSON.stringify(e).replace(/"/g, '').slice(0, 360) : 'fehlt'), !!e && e.punkte === F.punkte && e.rempler === F.rempler && e.abbruch === false && e.ueberholt === F.extra.ueberholt);
                log('Ziel im Ereignis: ' + (e && e.ziel) + ', erreicht: ' + (F.punkte >= sp.ZIEL) + ', Kapsel: ' + (e && e.kapsel) + ' (mit alles=1 fehlt kein Teil mehr, dann gibt es keine)', !!e && e.ziel === sp.ZIEL);
            });
        }, 400);
    }

    function warte(n) {
        var sp = LB.spiele && LB.spiele.hol('rennen');
        if (sp && sp.test) {
            try { if (MC) { proben(sp); } else { lauf(sp); } } catch (e) { log('Abbruch: ' + e.message + ' ' + String(e.stack || '').split('\n')[1], false); }
            return;
        }
        if (n > 200) { return log('Spiel rennen ist nicht gestartet (schirm=rennen?)', false); }
        setTimeout(function () { warte(n + 1); }, 50);
    }
    window.addEventListener('DOMContentLoaded', function () { setTimeout(function () { warte(0); }, 50); });
})();
