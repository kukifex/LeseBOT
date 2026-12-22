/* Test Testgelaende: fuehrt den Roboter mit einem kuenstlichen Finger ueber den Hof und rechnet die Schritte selbst
   (die Bilder entstehen in kuenstlicher Zeit). Aufruf:
   dev.html?demo=1&alles=1&akku=3&schirm=gelaende&mit=js/spiele/gelaende.js,css/s-gelaende.css,tests/t-gelaende.js[&halt=…]
   halt = start | tramp | wippe | schuss | baelle | regen | turbo | kran | flug: dort stehen bleiben (fuer das Bild).
   Ohne alles=1 besitzt das Kind die drei Zusatzteile nicht: dann gibt es weder Turbo-Streifen noch Kran noch Flug. */
(function () {
    'use strict';
    var LB = window.LB, q = new URLSearchParams(location.search), halt = q.get('halt') || '';
    var log = function (t, ok) { LB.testlog(t, ok); };

    function warte(n) {
        var pr = LB.probe && LB.probe.gelaende;
        if (!pr) { if (n > 200) { return log('Spiel startet nicht (LB.probe.gelaende fehlt)', false); } return setTimeout(function () { warte(n + 1); }, 50); }
        try { lauf(pr); } catch (e) { log('Abbruch: ' + e.message, false); throw e; }
    }

    function lauf(pr) {
        var feld = document.querySelector('.sp-gelaende .sp-feld'), D = pr.dinge, st = pr.stand(), r = st.r, X = st.extra, i, n, max, a, ok, vmax;
        function finger(typ, wx, wy) {
            var o = pr.ort(wx, wy);
            (typ === 'pointerdown' ? feld : window).dispatchEvent(new PointerEvent(typ, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: o.x, clientY: o.y, bubbles: true, cancelable: true }));
        }
        function tipp(wx, wy) { finger('pointerdown', wx, wy); finger('pointerup', wx, wy); }
        /* Finger auf einem Punkt der Welt halten, bis fertig() wahr ist; liefert die Zahl der Schritte (max = nicht geschafft) */
        function halte(wx, wy, fertig, hoechstens, lassen) {
            var k;
            finger('pointerdown', wx, wy);
            for (k = 0; k < hoechstens; k++) { finger('pointermove', wx, wy); pr.schritt(1 / 60, 1); if (fertig()) { break; } }
            if (!lassen) { finger('pointercancel', wx, wy); }
            return k;
        }
        function bis(fertig, hoechstens) { var k; for (k = 0; k < hoechstens; k++) { pr.schritt(1 / 60, 1); if (fertig()) { break; } } return k; }
        function klick(sel) { var e = document.querySelector(sel); if (!e) { log('fehlt: ' + sel, false); return false; } e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }

        log('Hof ' + Math.round(st.weltB) + ' breit, Sicht ' + Math.round(st.sichtB) + ' x ' + Math.round(st.sichtH) + '; Turbo ' + !!D.turbo + ', Kran ' + !!D.kran + ', Flug ' + X.hatFlug, st.weltB > 400);
        if (halt === 'start') { pr.schritt(1 / 60, 2); return; }

        /* Troete: direkt antippen */
        tipp(D.troete.x + 2, 14); pr.schritt(1 / 60, 8);
        log('Tröte angetippt: zählt ' + X.troete + ', Spielzeug gesamt ' + X.spielzeug, X.troete === 1 && X.spielzeug === 1);
        /* laufen: Finger rechts halten */
        a = r.x; halte(a + 20, 3, function () { return r.x > a + 15; }, 200);
        log('läuft dem Finger nach: x ' + a.toFixed(0) + ' -> ' + r.x.toFixed(0), r.x > a + 15);
        /* Trampolin: hinlaufen, er hopst hinauf und springt immer hoeher */
        max = 0; n = halte(D.tramp.x, 3, function () { max = Math.max(max, r.y); return X.trampolin >= 4; }, 900, true);
        if (halt === 'tramp') { bis(function () { return r.y > 34; }, 200); return; }
        finger('pointercancel', 0, 0);
        log('Trampolin: ' + X.trampolin + ' Sprünge nach ' + n + ' Schritten, höchster Punkt ' + max.toFixed(0), X.trampolin >= 4 && max > 20);
        /* Wippe: davor hinstellen, dann auf das hohe Ende tippen -> er springt hinauf, der Ball fliegt */
        n = halte(D.wippe.x - 44, 3, function () { return r.boden && r.y < 1 && Math.abs(r.x - (D.wippe.x - 44)) < 3; }, 900);
        bis(function () { return r.boden && Math.abs(r.vx) < 1; }, 120);
        tipp(D.wippe.x - 19, 16); n = bis(function () { return X.wippe >= 1; }, 300);
        log('Wippe: Ball fliegt (' + X.wippe + ') nach ' + n + ' Schritten, er steht auf der Wippe: ' + (r.auf === D.wippe), X.wippe === 1);
        if (halt === 'wippe') { pr.schritt(1 / 60, 22); return; }
        bis(function () { return D.wippe.ball.ruht; }, 400);
        log('Ball liegt wieder auf der Wippe', D.wippe.ball.ruht);
        /* Kanone: hineinlaufen, Schuss durch den Ring, Landung im Baellebad */
        n = halte(D.kanone.x, 3, function () { return r.modus === 'kanone'; }, 900);
        log('Kanone: er klettert hinein (nach ' + n + ' Schritten)', r.modus === 'kanone');
        bis(function () { return r.modus === 'schuss'; }, 120);
        if (halt === 'schuss') { bis(function () { return r.x > D.ring.x - 9; }, 200); return; }
        max = 0; n = bis(function () { max = Math.max(max, r.y); return r.modus === 'frei'; }, 400);
        pr.schritt(1 / 60, 2);
        log('Schuss: Kanone ' + X.kanone + ', Ring ' + X.ring + ', höchster Punkt ' + max.toFixed(0) + ', gelandet bei x ' + r.x.toFixed(0) + ' (Bad ' + D.bad.x0.toFixed(0) + '…' + D.bad.x1.toFixed(0) + ')', X.kanone === 1 && X.ring === 1 && r.x > D.bad.x0 && r.x < D.bad.x1);
        log('Bällebad: Platsch zählt ' + X.baelle, X.baelle === 1);
        if (halt === 'baelle') { pr.schritt(1 / 60, 14); return; }
        /* nach links kommt er zu Fuss an der Kanone vorbei; von links schiesst sie wieder */
        a = X.kanone; n = halte(D.kanone.x - 24, 3, function () { return r.x < D.kanone.x - 18; }, 900);
        log('nach links an der Kanone vorbei, ohne Schuss (x ' + r.x.toFixed(0) + ', Kanone bei ' + D.kanone.x + ')', X.kanone === a && r.modus === 'frei' && r.x < D.kanone.x - 18);
        halte(D.kanone.x + 4, 3, function () { return r.modus === 'kanone'; }, 900); bis(function () { return r.modus === 'frei' && r.boden; }, 600); pr.schritt(1 / 60, 2);
        log('von links: zweiter Schuss (Kanone ' + X.kanone + ', Ring ' + X.ring + ', Bällebad ' + X.baelle + ')', X.kanone === 2 && X.ring === 2 && X.baelle === 2);
        /* Roter Knopf: antippen, dann draufsteigen */
        tipp(D.knopf.x, 3);
        log('Knopf angetippt: ' + X.knopf + ', Konfetti-Teilchen ' + pr.stand().teilchen, X.knopf === 1 && pr.stand().teilchen > 20);
        if (halt === 'regen') { pr.schritt(1 / 60, 75); return; }
        n = halte(D.knopf.x, 3, function () { return X.knopf >= 2; }, 600);
        log('Knopf: draufsteigen löst ihn aus (' + X.knopf + ') nach ' + n + ' Schritten', X.knopf === 2);
        a = X.spruenge; bis(function () { return r.boden; }, 200); tipp(r.x, 20); pr.schritt(1 / 60, 12); tipp(r.x, 30); pr.schritt(1 / 60, 6);
        log('Sprung und Salto in der Luft: Sprünge ' + a + ' -> ' + X.spruenge + ', Drehung ' + r.dreh.toFixed(0) + '°', X.spruenge === a + 2 && Math.abs(r.dreh) > 20);
        if (halt === 'pfeil') { bis(function () { return r.boden; }, 300); pr.schritt(1 / 60, 300); return; }
        bis(function () { return r.boden; }, 300);

        if (D.turbo) {
            vmax = 0; n = halte(D.turbo.x1 + 60, 3, function () { vmax = Math.max(vmax, Math.abs(r.vx)); return X.turbo >= 1 && r.x > D.turbo.x0 + 30; }, 900, true);
            if (halt === 'turbo') { return; }
            finger('pointercancel', 0, 0);
            log('Turbo-Streifen: zählt ' + X.turbo + ', Tempo bis ' + vmax.toFixed(0) + ' (Laufen 50)', X.turbo === 1 && vmax > 100);
        } else { log('ohne Hightech-Füße: kein Turbo-Streifen', X.hatTurbo === false); }
        if (D.kran) {
            n = halte(D.kran.x0 + 40, 3, function () { return X.kran >= 1; }, 1200);
            log('Magnetkran: packt ihn (' + X.kran + ') nach ' + n + ' Schritten', X.kran === 1);
            max = 0; a = r.x;
            if (halt === 'kran') { bis(function () { return D.kran.phase === 'fahren'; }, 300); pr.schritt(1 / 60, 40); return; }
            n = bis(function () { max = Math.max(max, r.y); return r.modus === 'frei' && r.boden; }, 900);
            log('Kran: hebt ihn auf ' + max.toFixed(0) + ', trägt ihn von x ' + a.toFixed(0) + ' nach ' + r.x.toFixed(0) + ', setzt ihn ab', max > 15 && Math.abs(r.x - a) > 30 && r.boden);
        } else { log('ohne Ninja-Hände: kein Kran', X.hatKran === false); }
        /* Fliegen: Finger hoch ueber dem Kopf halten */
        bis(function () { return r.boden; }, 300); a = r.x - 30; max = 0;
        n = halte(a, 70, function () { max = Math.max(max, r.y); return max > 30; }, 240, true);
        if (X.hatFlug) {
            if (halt === 'flug') { return; }
            log('Flug: hebt ab (' + X.flug + '), Höhe ' + max.toFixed(0) + ', Tank ' + r.sprit.toFixed(1), X.flug >= 1 && max > 30);
            n = bis(function () { return r.sprit <= 0; }, 600); bis(function () { return r.boden; }, 300);
            log('Tank leer nach ' + n + ' Schritten, er landet wieder', r.boden && r.sprit <= 0.2);
        } else { log('ohne Flügel-Teil: Finger oben hebt ihn nicht ab (Höhe ' + max.toFixed(0) + ' = höchstens der Knopf, Flug ' + X.flug + ')', X.flug === 0 && max < 5); }
        finger('pointercancel', 0, 0);
        a = X.spielzeug; n = X.troete + X.trampolin + X.wippe + X.kanone + X.ring + X.baelle + X.knopf + X.turbo + X.kran + X.flug;
        log('Summe der Benutzungen ' + n + ' = Spielzeug gesamt ' + a + ' = Punkte ' + pr.F.punkte, n === a && pr.F.punkte === a);
        klick('.sp-fertig');
        LB.speicher.ereignisse().then(function (ev) {
            var sp = ev.filter(function (e) { return e.typ === 'spass' && e.spiel === 'gelaende'; }), e = sp[0] || {};
            log('Ereignis spass: ' + sp.length + ' (Spielzeug ' + e.spielzeug + ', Trampolin ' + e.trampolin + ', Kanone ' + e.kanone + ', Knopf ' + e.knopf + ', Sprünge ' + e.spruenge + ', abbruch ' + e.abbruch + ')',
                sp.length === 1 && e.spielzeug === a && e.abbruch === false);
            log('danach Bildschirm: ' + LB.app.aktuell(), LB.app.aktuell() !== 'gelaende');
            log('Fehlerliste: ' + LB.fehler.length, LB.fehler.length === 0);
        });
    }
    window.addEventListener('load', function () { setTimeout(function () { warte(0); }, 200); });
})();
