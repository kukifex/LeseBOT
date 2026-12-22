/* Test Robo-Hockey: spielt mit kuenstlichen Fingern (zwei Zeiger-Nummern gleichzeitig) und rechnet die Schritte selbst,
   weil die Bilder in kuenstlicher Zeit entstehen. Aufruf:
   dev.html?demo=1&alles=1&akku=3&schirm=hockey&mit=js/spiele/hockey.js,css/s-hockey.css,tests/t-hockey.js[&halt=spiel|tor|sieg][&modus=1]
   halt = an dieser Stelle stehen bleiben (fuer das Bild); modus=1 = allein gegen den Rechner. */
(function () {
    'use strict';
    var LB = window.LB, q = new URLSearchParams(location.search), halt = q.get('halt') || '', allein = q.get('modus') === '1';
    var log = function (t, ok) { LB.testlog(t, ok); };

    function warte(n) {
        var pr = LB.probe && LB.probe.hockey;
        if (!pr) { if (n > 200) { return log('Spiel startet nicht (LB.probe.hockey fehlt)', false); } return setTimeout(function () { warte(n + 1); }, 50); }
        try { lauf(pr); } catch (e) { log('Abbruch: ' + e.message, false); throw e; }
    }

    function lauf(pr) {
        var S = LB.stand, cv = document.querySelector('.sp-hockey canvas'), st = pr.stand(), A = st.A, vorher, i, n, ok, k0, p0;
        function finger(typ, id, u, v) {
            var o = pr.ort(u, v);
            (typ === 'pointerdown' ? cv : window).dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: o.x, clientY: o.y, bubbles: true, cancelable: true }));
        }
        function klick(sel) { var e = document.querySelector(sel); if (!e) { log('fehlt: ' + sel, false); return false; } e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }
        /* Schuss: Puck vor den Schlaeger legen, den Finger gerade hindurchziehen, den Gegner zur Seite stellen. Liefert Schritte bis zum Tor. */
        function schuss(wer, quer) {
            var kindSchiesst = wer === 'kind', id = kindSchiesst ? 1 : 2, von = kindSchiesst ? A * 0.12 : A * 0.88, bis = kindSchiesst ? A * 0.46 : A * 0.54, j, s, vq = quer || 0.5;
            if (pr.stand().phase === 'spiel') { pr.puck(A / 2, 0.5, 0, 0); }          /* kein Zufallstor waehrend des Wartens */
            pr.schritt(1 / 60, 150);                                                  /* Torjubel und Anstoss abwarten */
            if (pr.stand().phase !== 'spiel') { return -1; }
            pr.puck(A / 2, 0.5, 0, 0);
            finger('pointerdown', kindSchiesst ? 2 : 1, kindSchiesst ? A * 0.85 : A * 0.15, 0.12);   /* Gegner aus dem Weg */
            finger('pointerdown', id, von, vq); pr.schritt(1 / 60, 30);
            if (pr.stand().phase !== 'spiel') { return -2; }
            pr.puck(kindSchiesst ? A * 0.3 : A * 0.7, vq, 0, 0);
            for (j = 1; j <= 12; j++) { finger('pointermove', id, von + (bis - von) * j / 12, vq); pr.schritt(1 / 60, 1); }
            for (j = 0; j < 240; j++) { pr.schritt(1 / 60, 1); if (pr.stand().phase !== 'spiel') { break; } }
            finger('pointerup', 1, 0, 0); finger('pointerup', 2, 0, 0);
            s = pr.stand(); return s.phase === 'spiel' ? -1 : j;
        }

        /* damit eine Kapsel etwas enthalten kann: ein paar Teile wieder wegnehmen (alles=1 besitzt sonst jedes Teil) */
        if (LB.belohnung.fehlend().length < 3) { S.besitz = S.besitz.slice(0, S.besitz.length - 6); }
        vorher = S.besitz.length;

        log('Wahl sichtbar: ' + document.querySelectorAll('.hk-modus').length + ' Knöpfe', document.querySelectorAll('.hk-modus').length === 2);
        if (halt === 'wahl') { return; }
        klick(allein ? '.hk-modus[data-zwei="0"]' : '.hk-modus[data-zwei="1"]');
        st = pr.stand();
        log('nach der Wahl: Phase ' + st.phase + ', zwei=' + st.zwei, st.phase === 'spiel' && st.zwei === !allein);

        if (allein) {
            /* Rechner: bewegt sich von selbst, schlaegt den Puck, hoert nicht auf Finger in seiner Haelfte */
            p0 = { u: st.papa.u, v: st.papa.v };
            finger('pointerdown', 2, A * 0.8, 0.9); pr.schritt(1 / 60, 20);
            log('Finger in der Rechner-Hälfte wird nicht befolgt', Math.abs(pr.stand().papa.v - 0.9) > 0.2);
            finger('pointerup', 2, 0, 0);
            pr.puck(A * 0.7, 0.3, 0, 0); ok = false;
            for (i = 0; i < 600 && !ok; i++) { pr.schritt(1 / 60, 1); ok = pr.stand().puck.zuletzt === 'papa'; }
            st = pr.stand();
            log('Rechner läuft zum Puck und schlägt ihn (nach ' + i + ' Schritten)', ok);
            log('Rechner hat sich bewegt', Math.abs(st.papa.u - p0.u) + Math.abs(st.papa.v - p0.v) > 0.05);
            if (halt === 'spiel') { return; }
            /* der Rechner haelt gerade Schuesse durch die Mitte oft; er muss aber zu schlagen sein: bis zu 12 Schuesse an wechselnden Stellen */
            for (i = 0, n = -1; i < 12 && pr.stand().kind.tore === 0; i++) { n = schuss('kind', [0.34, 0.66, 0.5, 0.4, 0.6, 0.3][i % 6]); }
            st = pr.stand();
            log('allein: Tor für das Kind gegen den Rechner nach ' + i + ' Schüssen (Stand ' + st.kind.tore + ':' + st.papa.tore + ')', st.kind.tore === 1);
            log('Fehlerliste: ' + LB.fehler.length, LB.fehler.length === 0);
            return;
        }

        /* zwei Finger gleichzeitig: jeder Schlaeger folgt nur dem Finger in seiner Haelfte */
        finger('pointerdown', 1, A * 0.2, 0.25); finger('pointerdown', 2, A * 0.8, 0.75); pr.schritt(1 / 60, 30);
        st = pr.stand();
        log('Finger 1 -> Schläger Kind (' + st.kind.u.toFixed(2) + ' / ' + st.kind.v.toFixed(2) + ')', Math.abs(st.kind.u - A * 0.2) < 0.02 && Math.abs(st.kind.v - 0.25) < 0.02);
        log('Finger 2 -> Schläger Papa (' + st.papa.u.toFixed(2) + ' / ' + st.papa.v.toFixed(2) + ')', Math.abs(st.papa.u - A * 0.8) < 0.02 && Math.abs(st.papa.v - 0.75) < 0.02);
        finger('pointermove', 1, A * 0.9, 0.5); finger('pointermove', 2, A * 0.6, 0.2); pr.schritt(1 / 60, 30);
        st = pr.stand();
        log('Finger 1 in Papas Hälfte: Schläger des Kindes bleibt an der Mittellinie (' + st.kind.u.toFixed(2) + ' < ' + (A / 2).toFixed(2) + ')', st.kind.u < A / 2 && st.kind.u > A / 2 - 0.12);
        log('Papa bleibt bei seinem Finger', Math.abs(st.papa.u - A * 0.6) < 0.02 && Math.abs(st.papa.v - 0.2) < 0.02);
        finger('pointerup', 1, 0, 0); finger('pointerup', 2, 0, 0);
        finger('pointermove', 1, A * 0.1, 0.9); pr.schritt(1 / 60, 10);
        log('nach dem Loslassen folgt der Schläger nicht mehr', Math.abs(pr.stand().kind.v - 0.9) > 0.2);

        /* Bande: der Puck prallt ab und bleibt auf dem Tisch */
        pr.puck(A * 0.5, 0.5, 0.3, 1.5); ok = true;
        for (i = 0; i < 120; i++) { pr.schritt(1 / 60, 1); st = pr.stand(); if (st.puck.v < 0.04 || st.puck.v > 0.96) { ok = false; } }
        log('Bande hält den Puck', ok && st.phase === 'spiel');
        if (halt === 'spiel') {
            finger('pointerdown', 1, A * 0.12, 0.5); finger('pointerdown', 2, A * 0.8, 0.3); pr.schritt(1 / 60, 20);
            pr.puck(A * 0.3, 0.5, 0, 0);
            for (i = 1; i <= 10; i++) { finger('pointermove', 1, A * 0.12 + A * 0.3 * i / 10, 0.5 + i * 0.012); pr.schritt(1 / 60, 1); }
            pr.schritt(1 / 60, 9); return;
        }

        /* ein Tor auf jeder Seite */
        n = schuss('kind'); st = pr.stand();
        log('Tor für das Kind zählt (' + st.kind.tore + ':' + st.papa.tore + ', ' + n + ' Schritte)', st.kind.tore === 1 && st.papa.tore === 0 && st.phase === 'tor');
        if (halt === 'tor') { pr.schritt(1 / 60, 22); return; }
        n = schuss('papa'); st = pr.stand();
        log('Tor für Papa zählt (' + st.kind.tore + ':' + st.papa.tore + ', ' + n + ' Schritte)', st.kind.tore === 1 && st.papa.tore === 1);
        pr.schritt(1 / 60, 150); st = pr.stand();
        log('Anstoß Richtung Kind nach Papas Tor (Tempo u ' + st.puck.vu.toFixed(2) + ')', st.phase === 'spiel' && st.puck.u < A / 2 + 0.01);
        n = schuss('papa'); n = schuss('papa');
        if (q.get('sieger') === 'papa') { for (i = 0; i < 2; i++) { schuss('papa'); } }
        else { for (i = 0; i < 4; i++) { schuss('kind'); } }
        st = pr.stand();
        log('Stand vor dem Ende ' + st.kind.tore + ':' + st.papa.tore + ', Phase ' + st.phase + ', noch keine Kapsel', st.kapseln === 0 && S.besitz.length === vorher && (st.kind.tore === 5 || st.papa.tore === 5));
        pr.schritt(1 / 60, 150); st = pr.stand();
        log('Spiel endet bei 5: Phase ' + st.phase, st.phase === 'ende' && !!document.querySelector('.hk-sieg'));
        log('eine Kapsel: Besitz ' + vorher + ' -> ' + S.besitz.length + ', Aufrufe ' + st.kapseln, S.besitz.length === vorher + 1 && st.kapseln === 1);
        pr.schritt(1 / 60, 120); st = pr.stand();
        log('weiterrechnen gibt keine zweite Kapsel', S.besitz.length === vorher + 1 && st.kapseln === 1);
        if (halt === 'sieg') { return; }
        klick('.hk-weiter');
        LB.speicher.ereignisse().then(function (ev) {
            var sp = ev.filter(function (e) { return e.typ === 'spass' && e.spiel === 'hockey'; }), teil = ev.filter(function (e) { return e.typ === 'teil' && e.woher === 'hockey'; }), e = sp[0] || {};
            log('Ereignis spass: ' + sp.length + ' (Tore ' + e.toreKind + ':' + e.torePapa + ', zweiSpieler ' + e.zweiSpieler + ', Sieger ' + e.sieger + ', Kapsel ' + e.kapsel + ', abbruch ' + e.abbruch + ', Schläge ' + e.schlaegeKind + '/' + e.schlaegePapa + ')',
                sp.length === 1 && e.toreKind + e.torePapa >= 5 && e.zweiSpieler === true && e.kapsel === true && e.abbruch === false);
            log('Ereignis teil (woher hockey): ' + teil.length, teil.length === 1);
            log('danach Bildschirm: ' + LB.app.aktuell(), LB.app.aktuell() === 'teil');
            log('Fehlerliste: ' + LB.fehler.length, LB.fehler.length === 0);
        });
    }
    window.addEventListener('load', function () { setTimeout(function () { warte(0); }, 200); });
})();
