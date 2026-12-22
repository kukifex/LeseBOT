/* Test "Kristall-Mine": spielt eine Runde mit echten Zeiger-Ereignissen und dreht die Simulation von Hand weiter
   (die Bilder entstehen in virtueller Zeit, die Spielschleife laeuft dort nicht von selbst).
   dev.html?demo=1&alles=1&akku=3&schirm=mine&mit=js/spiele/mine.js,css/s-mine.css,tests/t-mine.js
       &halt=14     nach 14 Spielsekunden stehen bleiben (Bild mitten im Spiel)
       &saat=11     Startwert des Zufalls (gleiche Zahl = gleiche Mine)
       &tune=60     statt des Tests: 60 Runden eines vorsichtigen Anfaengers (eine Aktion alle &takt=1.1 s), zeigt die Punkteverteilung */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), DT = 1 / 60;
    var halt = parseFloat(p.get('halt') || '0'), tune = parseInt(p.get('tune') || '0', 10), takt = parseFloat(p.get('takt') || '1.3');
    LB.rnd = Math.random = LB.zufall(parseInt(p.get('saat') || '11', 10));
    var log = function (t, ok) { LB.testlog('mine: ' + t, ok); };

    function drehe(P, n) { for (var i = 0; i < n && !P.F.tot(); i++) { P.F.zeit += DT; P.schritt(DT); } }
    function ruhig(P) { var n = 0; while (P.beschaeftigt() && n++ < 200) { drehe(P, 1); } drehe(P, 2); }
    function zeiger(typ, ziel, o) { ziel.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, clientX: o.x, clientY: o.y, pointerId: 1, isPrimary: true })); }
    /* das Feld (dx, dy) neben dem Roboter antippen */
    function tipp(P, dx, dy) {
        var r = P.rob(), o = P.ort(r.x + dx, r.y + dy);
        zeiger('pointerdown', P.F.feld, o); zeiger('pointerup', window, o);
    }
    function richtung(r) { return r === 'l' ? [-1, 0] : (r === 'r' ? [1, 0] : [0, 1]); }
    function zug(P, r) { var d = richtung(r); tipp(P, d[0], d[1]); ruhig(P); }

    /* Ein Kind sieht nur, was aus der Erde schaut: Kristalle und Diamanten in der Naehe. Sonst geht es nach unten. */
    function botZug(P) {
        var r = P.rob(), best = null, bd = 99, x, y, zl, d, wahl;
        for (y = r.y; y <= r.y + 3; y++) {
            for (x = Math.max(0, r.x - 3); x <= Math.min(P.SP - 1, r.x + 3); x++) {
                zl = P.zelle(x, y); d = Math.abs(x - r.x) + (y - r.y) * 0.8;
                if (zl.a === 'erde' && (zl['in'] === 'k' || zl['in'] === 'kk' || zl['in'] === 'dia') && d > 0 && d < bd) { bd = d; best = { x: x, y: y }; }
            }
        }
        if (best && Math.random() > 0.15) { wahl = best.x === r.x ? 'u' : (best.y > r.y && Math.random() < 0.4 ? 'u' : (best.x < r.x ? 'l' : 'r')); }
        else { wahl = Math.random() < 0.7 ? 'u' : (Math.random() < 0.5 ? 'l' : 'r'); }
        return wahl;
    }
    /* zu einem Feld graben, das tiefer liegt: erst in die Spalte, dann hinunter */
    function grabeZu(P, zx, zy) {
        var n = 0, r;
        while (n++ < 60 && !P.F.tot()) {
            r = P.rob();
            if (r.x === zx && r.y >= zy) { return true; }
            if (r.y > zy) { return false; }
            zug(P, r.x < zx ? 'r' : (r.x > zx ? 'l' : 'u'));
        }
        return false;
    }
    function suche(P, was, tiefe) {
        var r = P.rob(), x, y;
        for (y = r.y + 1; y <= r.y + tiefe; y++) { for (x = 0; x < P.SP; x++) { if (P.zelle(x, y)['in'] === was) { return { x: x, y: y }; } } }
        return null;
    }

    /* eine Niete ausgraben: eine echte in der Naehe, sonst (oder wenn der Weg nicht klappt) eine unter den Roboter gesetzte */
    function niete(P, was) {
        var w = suche(P, was, 10), r, zl;
        if (w && grabeZu(P, w.x, w.y)) { return 'echte, Spalte ' + w.x + ' Reihe ' + w.y; }
        r = P.rob(); zl = P.zelle(r.x, r.y + 1); zl.a = 'erde'; zl.hp = 0; zl['in'] = was; zug(P, 'u');
        return 'gesetzte';
    }

    function stimmen(P) {
        var erg = [], i, t, naechst, vor, d, summe = 0, kapseln = 0;
        P.F.los();
        for (i = 0; i < tune; i++) {
            P.neu(); vor = P.F.punkte; t = 0; naechst = 0.8;
            if (!takt) { zeiger('pointerdown', P.F.feld, P.ort(P.rob().x, P.rob().y + 3)); }     /* takt=0: Finger bleibt einfach unter dem Roboter liegen */
            while (t < P.DAUER) {
                t += DT; P.F.zeit += DT; P.schritt(DT);
                if (takt && t >= naechst && !P.beschaeftigt()) { d = richtung(botZug(P)); tipp(P, d[0], d[1]); naechst = t + takt * (0.7 + Math.random() * 0.6); }
            }
            if (!takt) { zeiger('pointerup', window, { x: 0, y: 0 }); }
            erg.push(P.F.punkte - vor);
        }
        erg.sort(function (a, b) { return a - b; });
        erg.forEach(function (e) { summe += e; if (e >= P.ZIEL) { kapseln += 1; } });
        log(tune + ' Runden, Takt ' + takt + ' s: Punkte ' + erg[0] + ' … ' + erg[erg.length - 1] + ', Mitte ' + erg[Math.floor(erg.length / 2)] + ', Schnitt ' + (summe / erg.length).toFixed(1));
        log('unteres Viertel ' + erg[Math.floor(erg.length / 4)] + ', oberes Viertel ' + erg[Math.floor(erg.length * 3 / 4)] + ' · Ziel ' + P.ZIEL + ' erreicht in ' + Math.round(kapseln / erg.length * 100) + ' %');
        log(erg.join(' '));
    }

    function lauf(P) {
        var F = P.F, r, vor, o, w, n, zl;
        if (tune) { return stimmen(P); }
        log('Start: Feld ' + Math.round(F.feld.getBoundingClientRect().width) + ' × ' + Math.round(F.feld.getBoundingClientRect().height) + ', Roboter ' +
            (LB.q('.mi-rob svg', F.feld) ? 'da' : 'FEHLT'), !!LB.q('.mi-rob svg', F.feld) && !!LB.q('.sp-mine'));
        log('wartet auf den ersten Tipp (läuft noch nicht)', !F.laeuft());

        /* 1. unten tippen: zwei Blöcke tiefer, der zweite hat einen Kristall */
        vor = P.rob().y; zug(P, 'u'); zug(P, 'u'); r = P.rob();
        log('zweimal unten getippt: ' + (r.y - vor) + ' Reihen tiefer, Punkte ' + F.punkte + ', Tiefe ' + F.extra.tiefe + ' m', F.laeuft() && r.y - vor === 2 && F.punkte === 1 && F.extra.tiefe === 2);
        /* 2. seitlich tippen */
        vor = P.rob().x; zug(P, 'l'); log('links getippt: Spalte ' + vor + ' → ' + P.rob().x, P.rob().x === vor - 1);
        /* 3. Wischen: auf dem Roboter ansetzen, nach rechts ziehen */
        vor = P.rob().x; o = P.ort(P.rob().x, P.rob().y);
        zeiger('pointerdown', F.feld, o); zeiger('pointermove', window, { x: o.x + 120, y: o.y + 6 }); zeiger('pointerup', window, { x: o.x + 120, y: o.y + 6 }); ruhig(P);
        log('nach rechts gewischt: Spalte ' + vor + ' → ' + P.rob().x, P.rob().x === vor + 1);
        /* 4. Tipp auf den Roboter selbst und an die Schachtwand: nichts geht kaputt */
        vor = P.rob().y; tipp(P, 0, 0); ruhig(P); log('Tipp auf den Roboter: bleibt stehen', P.rob().y === vor);
        /* 5. Fels (hier gesetzt, damit er sicher da ist): hält zwei Schläge, bricht beim dritten */
        r = P.rob(); zl = P.zelle(r.x, r.y + 1); zl.a = 'fels'; zl.hp = 3; zl['in'] = null; vor = r.y;
        zug(P, 'u'); w = P.rob().y === vor && zl.hp === 2; zug(P, 'u'); w = w && P.rob().y === vor && zl.hp === 1; zug(P, 'u');
        log('Fels: zwei Schläge hält er, beim dritten bricht er (Felsen ' + F.extra.felsen + ')', w && P.rob().y === vor + 1 && F.extra.felsen === 1);
        /* 6. Wasserblase: eine echte in der Nähe suchen und hingraben */
        n = F.rempler; w = niete(P, 'wasser');
        log('Wasserblase (' + w + '): Rempler ' + n + ' → ' + F.rempler + ', nass noch ' + P.nass().toFixed(1) + ' s', F.rempler === n + 1 && P.nass() > 0 && F.extra.wasser >= 1);
        /* 7. Stinkesocke */
        n = F.rempler; vor = F.extra.socken; w = niete(P, 'socke');
        log('Stinkesocke (' + w + '): gezählt ' + vor + ' → ' + F.extra.socken + ', kein Rempler', F.extra.socken === vor + 1 && F.rempler === n);
        /* 8. Finger liegen lassen: gräbt von selbst weiter */
        r = P.rob(); vor = r.y; o = P.ort(r.x, r.y + 2); zeiger('pointerdown', F.feld, o); drehe(P, 180); zeiger('pointerup', window, o); ruhig(P);
        log('Finger gehalten (3 s): ' + (P.rob().y - vor) + ' Reihen tiefer', P.rob().y - vor >= 2);

        /* 9. weiterspielen wie ein Kind, bis die Zeit um ist (oder bis &halt=) */
        n = 0;
        while (!F.tot() && F.zeit < P.DAUER && (!halt || F.zeit < halt) && n++ < 400) { zug(P, botZug(P)); drehe(P, 24); }
        if (halt) {
            F.wurzel.classList.remove('fx-ruettel'); window.requestAnimationFrame = function () { return 0; }; P.mal();
            return log('angehalten bei ' + F.zeit.toFixed(1) + ' s: Punkte ' + F.punkte + ', Tiefe ' + F.extra.tiefe + ' m, Rempler ' + F.rempler, F.punkte > 3);
        }
        log('Zeit um nach ' + F.zeit.toFixed(1) + ' s: Punkte ' + F.punkte + ', Tiefe ' + F.extra.tiefe + ' m, Blöcke ' + F.extra.bloecke + ', Diamanten ' + F.extra.diamanten, F.zeit >= P.DAUER && F.punkte > 5);
        F.wurzel.classList.remove('fx-ruettel'); P.mal();
        setTimeout(function () {                   /* die Schleife des Rahmens beendet die Runde beim naechsten Bild */
            var selbst = F.tot();
            if (!selbst) { F.ende(false); }
            log('Runde endet nach der Spielzeit' + (selbst ? '' : ' (von Hand ausgelöst: die Schleife lief in der Testzeit nicht)'), F.tot());
            o = LB.q('.sp-ende');
            log('Schluss-Bild: ' + (o ? o.textContent.replace(/\s+/g, ' ').trim() : 'FEHLT'), !!o && !!LB.q('.sp-ende button'));
            LB.speicher.ereignisse().then(function (ev) {
                var e = ev.filter(function (x) { return x.typ === 'spass' && x.spiel === 'mine'; })[0];
                log('Ereignis spass: ' + (e ? JSON.stringify(e).replace(/"/g, '').slice(0, 230) : 'FEHLT'),
                    !!e && e.punkte === F.punkte && e.rempler === F.rempler && e.tiefe === F.extra.tiefe && !e.abbruch && e.ziel === P.ZIEL);
                log('Fehlerliste: ' + (LB.fehler.length ? LB.fehler.join(' | ') : 'leer'), !LB.fehler.length);
            });
        }, 400);
    }
    function warte() {
        var sp = LB.spiele && LB.spiele.hol('mine');
        if (!sp || !sp.probe) { return setTimeout(warte, 50); }
        try { lauf(sp.probe); } catch (e) { log('abgebrochen: ' + e.message, false); throw e; }
    }
    setTimeout(warte, 50);
})();
