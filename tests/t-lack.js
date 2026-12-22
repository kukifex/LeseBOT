/* Test Lackierkabine: sprueht und stempelt mit kuenstlichen Fingern, prueft die Malflaeche, das Speichern und die Lack-Schicht
   auf dem Roboter. Aufruf:
   dev.html?demo=1&alles=1&akku=3&schirm=lack&mit=js/spiele/lack.js,css/s-lack.css,tests/t-lack.js[&halt=kabine|leer][&vorher=1]
   halt = an dieser Stelle stehen bleiben (fuer das Bild); vorher=1 = es gibt schon ein gespeichertes Bild (wird wieder geladen). */
(function () {
    'use strict';
    var LB = window.LB, q = new URLSearchParams(location.search), halt = q.get('halt') || '';
    var log = function (t, ok) { LB.testlog(t, ok); };

    /* vorher=1: bevor die Kabine aufgeht, liegt schon ein Bild im Spielstand (ein gruenes Quadrat) */
    if (q.get('vorher')) {
        /* LB.belohnung.start laeuft beim Start der App, gleich nachdem der Spielstand da ist und bevor der Bildschirm aufgeht */
        var altStart = LB.belohnung.start;
        LB.belohnung.start = function () {
            var k = document.createElement('canvas'), c; k.width = 344; k.height = 368; c = k.getContext('2d');
            altStart();
            c.fillStyle = '#3ddc6a'; c.fillRect(40, 220, 120, 120); LB.stand.lack = { bild: k.toDataURL('image/png') };
        };
    }

    function warte(n) {
        var pr = LB.probe && LB.probe.lack;
        if (!pr) { if (n > 200) { return log('Spiel startet nicht (LB.probe.lack fehlt)', false); } return setTimeout(function () { warte(n + 1); }, 50); }
        try { lauf(pr); } catch (e) { log('Abbruch: ' + e.message, false); throw e; }
    }

    function lauf(pr) {
        var S = LB.stand, cv = pr.bild, a, b, c, n0, svg;
        function finger(typ, fx, fy, id) {
            var r = cv.getBoundingClientRect();
            (typ === 'pointerdown' ? cv.parentNode.parentNode : window).dispatchEvent(new PointerEvent(typ, { pointerId: id || 1, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width * fx, clientY: r.top + r.height * fy, bubbles: true, cancelable: true }));
        }
        function zug(x0, y0, x1, y1) {
            var i;
            finger('pointerdown', x0, y0);
            for (i = 1; i <= 10; i++) { finger('pointermove', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); pr.schritt(1 / 60, 1); }
            finger('pointerup', x1, y1);
        }
        function klick(sel) { var e = document.querySelector(sel); if (!e) { log('fehlt: ' + sel, false); return false; } e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }

        log('Knöpfe: ' + document.querySelectorAll('.lk-farbe').length + ' Farben, ' + document.querySelectorAll('.lk-st').length + ' Aufkleber, ' + document.querySelectorAll('.lk-wz').length + ' Werkzeuge',
            document.querySelectorAll('.lk-farbe').length === 10 && document.querySelectorAll('.lk-st').length === 16 && document.querySelectorAll('.lk-wz').length === 2);
        a = pr.farbig();
        if (q.get('vorher')) {
            log('gespeichertes Bild ist wieder auf der Fläche: ' + a.n + ' Punkte', a.n > 10000);
            log('der Roboter in der Kabine trägt den alten Lack nicht doppelt (Schicht nur auf der Malfläche)', document.querySelectorAll('.lk-rob image').length === 0);
        }
        else { log('Fläche am Anfang leer: ' + a.n + ' Punkte', a.n === 0 && !(S.lack && S.lack.bild)); }

        /* ein Strich mit der ersten Farbe */
        zug(0.2, 0.2, 0.8, 0.3);
        b = pr.farbig();
        log('ein Strich färbt die Fläche: ' + a.n + ' -> ' + b.n + ' Punkte', b.n > a.n + 2000);
        log('nach dem Strich gespeichert: ' + (S.lack && S.lack.bild ? S.lack.bild.length + ' Zeichen' : 'nein'), !!(S.lack && /^data:image\/png;base64,/.test(S.lack.bild)));
        /* andere Farben, Regenbogen, Glitzer */
        klick('.lk-farbe[data-f="4"]'); zug(0.15, 0.45, 0.85, 0.5);
        klick('.lk-farbe[data-f="8"]'); zug(0.1, 0.62, 0.9, 0.7);
        klick('.lk-farbe[data-f="9"]'); zug(0.2, 0.85, 0.8, 0.9);
        c = pr.farbig(); log('weitere Farben: ' + c.n + ' Punkte, Werkzeug ' + pr.stand().wz + ', Farbe ' + pr.stand().farbe, c.n > b.n && pr.stand().farbe === 'Glitzer');
        /* Aufkleber */
        klick('.lk-farbe[data-f="2"]'); klick('.lk-st[data-s="stern"]'); a = pr.farbig();
        finger('pointerdown', 0.3, 0.22); finger('pointerup', 0.3, 0.22); b = pr.farbig();
        log('Aufkleber Stern verändert die Fläche (Werkzeug ' + pr.stand().wz + ')', b.summe !== a.summe && pr.stand().wz === 'stern');
        klick('.lk-farbe[data-f="0"]'); klick('.lk-st[data-s="7"]'); finger('pointerdown', 0.7, 0.3); finger('pointerup', 0.7, 0.3);
        klick('.lk-farbe[data-f="8"]'); klick('.lk-st[data-s="blitz"]'); finger('pointerdown', 0.5, 0.62); finger('pointerup', 0.5, 0.62);
        klick('.lk-farbe[data-f="1"]'); klick('.lk-st[data-s="flamme"]'); finger('pointerdown', 0.22, 0.75); finger('pointerup', 0.22, 0.75);
        klick('.lk-farbe[data-f="7"]'); klick('.lk-st[data-s="wurfstern"]'); finger('pointerdown', 0.78, 0.78); finger('pointerup', 0.78, 0.78);
        a = pr.farbig(); finger('pointerdown', 3, 3); finger('pointerup', 3, 3); b = pr.farbig();
        log('Aufkleber weit neben dem Körper wird nicht gestempelt', a.summe === b.summe);
        /* Schwamm */
        klick('.lk-wz[data-w="radier"]'); a = pr.farbig(); zug(0.05, 0.42, 0.45, 0.42); b = pr.farbig();
        log('Schwamm wischt weg: ' + a.n + ' -> ' + b.n + ' Punkte', b.n < a.n - 1500);
        pr.schritt(1 / 60, 4);
        if (halt === 'kabine') {
            klick('.lk-farbe[data-f="3"]'); klick('.lk-st[data-s="zahnrad"]');
            finger('pointerdown', 0.5, 0.2); pr.schritt(1 / 60, 6); return;
        }
        /* alles weg */
        klick('.lk-wz[data-w="weg"]'); a = pr.farbig();
        log('Dusche: Fläche leer (' + a.n + ' Punkte), gespeichertes Bild leer', a.n === 0 && S.lack && S.lack.bild === '');
        svg = LB.robot.svg(S.robot);
        log('ohne Lack keine Schicht auf dem Roboter', svg.indexOf('<image') < 0);
        if (halt === 'leer') { return; }
        /* neu malen, dann Fertig */
        klick('.lk-farbe[data-f="4"]'); zug(0.1, 0.15, 0.9, 0.2); zug(0.9, 0.2, 0.1, 0.5); zug(0.1, 0.5, 0.9, 0.85);
        klick('.lk-farbe[data-f="2"]'); klick('.lk-st[data-s="5"]'); finger('pointerdown', 0.5, 0.3); finger('pointerup', 0.5, 0.3);
        klick('.lk-st[data-s="krallen"]'); finger('pointerdown', 0.3, 0.72); finger('pointerup', 0.3, 0.72);
        klick('.lk-st[data-s="winkel"]'); finger('pointerdown', 0.72, 0.72); finger('pointerup', 0.72, 0.72);
        n0 = pr.farbig().n;
        klick('.sp-fertig');
        svg = LB.robot.svg(S.robot);
        log('nach Fertig: LB.stand.lack.bild vorhanden (' + (S.lack && S.lack.bild ? Math.round(S.lack.bild.length / 1024) + ' kB' : 'nein') + ', ' + n0 + ' Punkte)', !!(S.lack && /^data:image\/png;base64,/.test(S.lack.bild)));
        log('LB.robot.svg(LB.stand.robot) enthält <image', svg.indexOf('<image') > 0 && svg.indexOf('mask="url(#lk-m') > 0);
        log('ein anderer Roboter (Kopie) bekommt keinen Lack', LB.robot.svg({ teile: S.robot.teile, farben: S.robot.farben }).indexOf('<image') < 0);
        LB.speicher.ereignisse().then(function (ev) {
            var sp = ev.filter(function (e) { return e.typ === 'spass' && e.spiel === 'lack'; }), e = sp[0] || {};
            log('Ereignis spass: ' + sp.length + ' (Striche ' + e.striche + ', Aufkleber ' + e.aufkleber + ', gewischt ' + e.gewischt + ', alles weg ' + e.allesWeg + ', Farben ' + e.farben + ', abbruch ' + e.abbruch + ')',
                sp.length === 1 && e.striche === 7 && e.aufkleber === 8 && e.gewischt === 1 && e.allesWeg === 1 && e.abbruch === false);
            log('danach Bildschirm: ' + LB.app.aktuell() + ', Roboter dort mit Lack: ' + document.querySelectorAll('#buehne image.lk-bild').length, document.querySelectorAll('#buehne image.lk-bild').length >= 1);
            log('Fehlerliste: ' + LB.fehler.length, LB.fehler.length === 0);
        });
    }
    window.addEventListener('load', function () { setTimeout(function () { warte(0); }, 200); });
})();
