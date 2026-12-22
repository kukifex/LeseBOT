/* Test "Huepf-Turm": spielt eine Runde mit echten Zeiger-Ereignissen und dreht die Simulation von Hand weiter
   (die Bilder entstehen in virtueller Zeit, die Spielschleife laeuft dort nicht von selbst).
   dev.html?demo=1&alles=1&akku=3&schirm=huepf&mit=js/spiele/huepf.js,css/s-huepf.css,tests/t-huepf.js
       &halt=14     nach 14 Spielsekunden stehen bleiben (Bild mitten im Spiel)
       &saat=7      Startwert des Zufalls (gleiche Zahl = gleicher Turm)
       &bild=drohne mitten im Rettungsflug stehen bleiben
       &tune=60     statt des Tests: 60 Runden eines vorsichtigen Anfaengers, zeigt die Punkteverteilung.
                    &traege=0.3 = Sekunden, bis der Finger nachkommt; &streu=0.07 = wie ungenau er zielt (Turmbreiten) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), DT = 1 / 60;
    var halt = parseFloat(p.get('halt') || '0'), tune = parseInt(p.get('tune') || '0', 10);
    var traege = parseFloat(p.get('traege') || '0.3'), streu = parseFloat(p.get('streu') || '0.07');
    LB.rnd = Math.random = LB.zufall(parseInt(p.get('saat') || '7', 10));
    var log = function (t, ok) { LB.testlog('hüpf: ' + t, ok); };

    function zeiger(typ, ziel, o) { ziel.dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, clientX: o.x, clientY: o.y, pointerId: 1, isPrimary: true })); }
    function finger(P, x) { zeiger('pointermove', window, P.ort(x)); }
    function drehe(P, n) { for (var i = 0; i < n && !P.F.tot(); i++) { P.F.zeit += DT; P.schritt(DT); } }

    /* Wohin wuerde ein Kind zielen? Beim Steigen auf die hoechste Plattform, die der Sprung noch erreicht, beim Fallen auf die naechste unter den Fuessen. */
    function wunschP(P) {
        var r = P.rob(), pl = P.platt(), best = null, i, q, hoch = r.vy * r.vy / (2 * P.G);
        for (i = 0; i < pl.length; i++) {
            q = pl[i];
            if (q.weg > 0 || q.a === 'boden') { continue; }
            if ((r.vy > 0 ? (q.y > r.y - 0.02 && q.y < r.y + hoch - 0.04) : (q.y < r.y && q.y > r.y - 0.6)) && (!best || q.y > best.y)) { best = q; }
        }
        return best;
    }
    function wunschX(P) { var q = wunschP(P); return q ? q.x : P.rob().x; }
    /* genau: zielt in jedem Bild genau; sonst traege und ungenau wie ein Anfaenger */
    function spieleBis(P, sek, genau) {
        var ende = P.F.zeit + sek, naechst = 0;
        while (!P.F.tot() && P.F.zeit < ende && (!halt || P.F.zeit < halt)) {
            if (genau) { finger(P, wunschX(P)); }
            else if (P.F.zeit >= naechst) {
                naechst = P.F.zeit + traege * (0.7 + Math.random() * 0.6);
                if (Math.random() < 0.06) { naechst += 0.7; }            /* manchmal schaut er woandershin */
                finger(P, wunschX(P) + (Math.random() - 0.5) * 2 * streu);
            }
            P.F.zeit += DT; P.schritt(DT);
        }
    }
    /* absichtlich danebenspringen: immer von der Plattform weg, auf der er als Naechstes landen wuerde */
    function ausweichX(P) {
        var r = P.rob(), pl = P.platt(), best = null, i, q, links, rechts;
        for (i = 0; i < pl.length; i++) {
            q = pl[i];
            if (q.weg <= 0 && q.y <= r.y + 0.02 && Math.abs(q.x - r.x) < q.b / 2 + 0.1 && (!best || q.y > best.y)) { best = q; }
        }
        if (!best || best.a === 'boden') { return r.x; }
        links = best.x - best.b / 2 - 0.14; rechts = best.x + best.b / 2 + 0.14;
        if (links < 0.08) { return rechts; }
        if (rechts > 0.92) { return links; }
        return r.x - links < rechts - r.x ? links : rechts;
    }

    function stimmen(P) {
        var erg = [], hoch = [], gerettet = 0, i, vor, summe = 0, kapseln = 0, z0;
        zeiger('pointerdown', P.F.feld, P.ort(0.5));
        for (i = 0; i < tune; i++) {
            P.neu(); vor = P.F.punkte; z0 = P.F.zeit;
            while (P.F.zeit - z0 < 1.5) { P.F.zeit += DT; P.schritt(DT); }           /* die ersten anderthalb Sekunden schaut er nur */
            spieleBis(P, P.DAUER - 1.5, false);
            erg.push(P.F.punkte - vor); hoch.push(P.F.extra.hoehe); gerettet += P.F.extra.gerettet;
        }
        erg.sort(function (a, b) { return a - b; }); hoch.sort(function (a, b) { return a - b; });
        erg.forEach(function (e) { summe += e; if (e >= P.ZIEL) { kapseln += 1; } });
        log(tune + ' Runden (träge ' + traege + ' s, Streuung ' + streu + '): Punkte ' + erg[0] + ' … ' + erg[erg.length - 1] + ', Mitte ' + erg[Math.floor(erg.length / 2)] + ', Schnitt ' + (summe / erg.length).toFixed(1));
        log('Ziel ' + P.ZIEL + ' erreicht in ' + Math.round(kapseln / erg.length * 100) + ' % · Höhe Mitte ' + hoch[Math.floor(hoch.length / 2)] + ' m (' + hoch[0] + ' … ' + hoch[hoch.length - 1] + ') · Rettungen je Runde ' + (gerettet / tune).toFixed(1));
        log(erg.join(' '));
    }

    function lauf(P) {
        var F = P.F, r, vor, o, n, l, cam0, hoch0;
        if (tune) { return stimmen(P); }
        log('Start: Feld ' + Math.round(F.feld.getBoundingClientRect().width) + ' × ' + Math.round(F.feld.getBoundingClientRect().height) + ', Roboter ' +
            (LB.q('.hu-rob svg', F.feld) ? 'da' : 'FEHLT'), !!LB.q('.hu-rob svg', F.feld) && !!LB.q('.sp-huepf'));
        log('wartet auf den ersten Tipp (läuft noch nicht)', !F.laeuft());

        /* 1. Finger aufsetzen: es geht los, der Roboter hüpft von selbst */
        zeiger('pointerdown', F.feld, P.ort(0.5)); drehe(P, 50);
        log('Finger aufgesetzt: läuft, Sprünge ' + F.extra.spruenge + ', Füße auf ' + P.rob().y.toFixed(2), F.laeuft() && F.extra.spruenge >= 1 && P.rob().y > 0.05);
        /* 2. Feder "Hopp": Die Plattform, auf die er gerade zusteuert, wird fuer den Test zur Feder (im Spiel kommt die erste als vierte Plattform, danach zufaellig) */
        n = 0; o = null;
        while (!F.extra.hopp && n++ < 600) {
            r = P.rob();
            if (o && r.ab > o.y + 0.01) { o = null; }                  /* schon darueber hinaus: die naechste nehmen */
            if (!o && r.vy > 0.5) { o = wunschP(P); if (o) { o.a = 'hopp'; o.b = 0.22; o.vx = 0; } }
            /* nur hinsteuern, wenn der laufende Sprung sie erreicht – sonst erst normal weiterklettern */
            finger(P, o && (r.vy > 0 ? o.y < r.y + r.vy * r.vy / (2 * P.G) - 0.04 : o.y < r.y) ? o.x : wunschX(P)); drehe(P, 1);
        }
        log('Feder "Hopp" (für den Test gesetzt) nach ' + (n / 60).toFixed(1) + ' s erwischt: Absprung ' + P.rob().vy.toFixed(2) + ' statt ' + P.SPRUNG + ' (Turmbreiten je Sekunde)', F.extra.hopp === 1 && P.rob().vy > P.SPRUNG * 1.3);
        /* 3. im Feder-Flug den Finger nach rechts, dann nach links ziehen: der Roboter läuft nach */
        finger(P, 0.85); drehe(P, 26); r = P.rob().x; finger(P, 0.15); drehe(P, 34);
        log('Finger rechts → x ' + r.toFixed(2) + ', Finger links → x ' + P.rob().x.toFixed(2), r > 0.75 && P.rob().x < 0.25);
        /* 4. weiter nach oben: Schrauben und Sterne */
        spieleBis(P, 7, true);
        log('7 s geklettert: Punkte ' + F.punkte + ' (Schrauben ' + F.extra.schrauben + ', Sterne ' + F.extra.sterne + '), Höhe ' + F.extra.hoehe + ' m, Feder "Hopp" ' + F.extra.hopp + ' ×',
            F.punkte > 0 && F.punkte === F.extra.schrauben + 5 * F.extra.sterne && F.extra.hoehe > 8);
        /* 5. danebenspringen, bis er unten aus dem Bild fällt */
        if (!halt || F.zeit < halt - 6) {
            n = 0; vor = F.rempler; cam0 = P.lage().cam;
            while (F.rempler === vor && n++ < 900 && !F.tot()) { cam0 = Math.max(cam0, P.lage().cam); finger(P, ausweichX(P)); drehe(P, 1); }
            l = P.lage(); hoch0 = F.extra.spruenge;
            if (p.get('bild') === 'drohne') {      /* Bild mitten im Rettungsflug */
                drehe(P, 48); F.wurzel.classList.remove('fx-ruettel'); window.requestAnimationFrame = function () { return 0; }; P.mal();
                return log('angehalten im Rettungsflug: Rempler ' + F.rempler, F.rempler === vor + 1 && P.lage().drohne);
            }
            log('daneben gesprungen nach ' + (n / 60).toFixed(1) + ' s: Rempler ' + vor + ' → ' + F.rempler + ', Drohne ' + (l.drohne ? 'fliegt' : 'FEHLT'), F.rempler === vor + 1 && l.drohne && F.extra.gerettet === F.rempler);
            drehe(P, 100); l = P.lage(); r = P.rob();
            log('Drohne setzt ab: Bild ' + ((cam0 - l.cam) * 10).toFixed(1) + ' m tiefer, Roboter wieder im Bild und hüpft (Füße ' + ((r.y - l.cam) * 10).toFixed(1) + ' m über dem unteren Rand)',
                !l.drohne && l.cam < cam0 - 0.05 && l.cam > cam0 - 0.6 && r.y > l.cam && r.y < l.cam + l.sicht);
            drehe(P, 60); log('kein Game Over: Runde läuft weiter (' + F.zeit.toFixed(1) + ' s), seit der Rettung ' + (F.extra.spruenge - hoch0) + ' neue Sprünge', !F.tot() && F.extra.spruenge > hoch0);
        }
        /* 6. weiterspielen wie ein Anfänger, bis die Zeit um ist (oder bis &halt=) */
        spieleBis(P, P.DAUER - F.zeit + DT, false);
        if (halt) {
            F.wurzel.classList.remove('fx-ruettel'); window.requestAnimationFrame = function () { return 0; }; P.mal();
            return log('angehalten bei ' + F.zeit.toFixed(1) + ' s: Punkte ' + F.punkte + ', Höhe ' + F.extra.hoehe + ' m, Rempler ' + F.rempler, F.punkte > 3);
        }
        zeiger('pointerup', window, P.ort(0.5));
        log('Zeit um nach ' + F.zeit.toFixed(1) + ' s: Punkte ' + F.punkte + ', Höhe ' + F.extra.hoehe + ' m, Sprünge ' + F.extra.spruenge + ', Hopp ' + F.extra.hopp + ', Rempler ' + F.rempler,
            F.zeit >= P.DAUER && F.punkte > 5);
        F.wurzel.classList.remove('fx-ruettel'); P.mal();
        setTimeout(function () {                   /* die Schleife des Rahmens beendet die Runde beim naechsten Bild */
            var selbst = F.tot();
            if (!selbst) { F.ende(false); }
            log('Runde endet nach der Spielzeit' + (selbst ? '' : ' (von Hand ausgelöst: die Schleife lief in der Testzeit nicht)'), F.tot());
            o = LB.q('.sp-ende');
            log('Schluss-Bild: ' + (o ? o.textContent.replace(/\s+/g, ' ').trim() : 'FEHLT'), !!o && !!LB.q('.sp-ende button'));
            LB.speicher.ereignisse().then(function (ev) {
                var e = ev.filter(function (x) { return x.typ === 'spass' && x.spiel === 'huepf'; })[0];
                log('Ereignis spass: ' + (e ? JSON.stringify(e).replace(/"/g, '').slice(0, 240) : 'FEHLT'),
                    !!e && e.punkte === F.punkte && e.rempler === F.rempler && e.hoehe === F.extra.hoehe && !e.abbruch && e.ziel === P.ZIEL);
                log('Fehlerliste: ' + (LB.fehler.length ? LB.fehler.join(' | ') : 'leer'), !LB.fehler.length);
            });
        }, 400);
    }
    function warte() {
        var sp = LB.spiele && LB.spiele.hol('huepf');
        if (!sp || !sp.probe) { return setTimeout(warte, 50); }
        try { lauf(sp.probe); } catch (e) { log('abgebrochen: ' + e.message, false); throw e; }
    }
    setTimeout(warte, 50);
})();
