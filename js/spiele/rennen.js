/* Spass-Spiel "Robo-Rennen" (ohne Lesen): drei Bahnen aus Neonlicht rasen auf den Roboter zu. Wischen oder links / rechts tippen
   wechselt die Bahn. Schrauben und Sterne sammeln, durch das Tor mit dem WORT "Turbo" fahren, Oel und Sperren ausweichen
   (Rempler = langsamer und Drehung, nie ein Game Over), andere Roboter ueberholen (+3). Das Tempo steigt ueber die 45 Sekunden.

   Aufbau: welt() ist die reine Spiellogik (Bahn -1 / 0 / 1, Entfernung d: 100 = am Horizont, 0 = beim Roboter), start() malt und macht Krach.
   Test-Haken: LB.spiele.hol('rennen').test = { F, Z, schritt, mal } solange das Spiel offen ist. */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 45, ZIEL = 40, K = 0.05, FERN = 100, TAU = Math.PI * 2;
    /* Abstimmung (der Test kann sie fuer Probelaeufe verstellen): v0 / v1 = Tempo am Anfang / am Ende (Entfernung je Sekunde),
       reihe = Sekunden zwischen zwei Reihen, hind0 / hind1 = Anteil der Reihen mit Hindernis am Anfang / am Ende,
       schraube = Anteil der Reihen mit Schrauben, kette = Anteil davon mit drei Schrauben hintereinander, gegner = Sekunden zwischen zwei Gegnern */
    var A = { v0: 34, v1: 56, reihe: 0.85, hind0: 0.42, hind1: 0.64, schraube: 0.45, kette: 0.3, gegner: 6.5 };
    var TURBO = [8, 21, 34];                                                    /* Sekunden: dann kommt ein Turbo-Tor */

    /* ---------- Welt: Spiellogik ohne Bild und Ton ---------- */
    function welt(melde, rnd) {
        rnd = rnd || Math.random;
        var Z = { bahn: 0, px: 0, v: A.v0, vb: A.v0, weg: 0, turbo: 0, bremse: 0, dreh: 0, dreh0: 1, schutz: 0, dinge: [], gegner: [],
            reihe: 24, zeit: 0, tplan: 0, gplan: 5, gnr: 0 };
        function belegt(b) { return Z.gegner.some(function (g) { return g.bahn === b && !g.weg && g.d > -6; }); }
        function neu(a, bahn, d) { var o = { a: a, bahn: bahn, d: d, vor: d, t: rnd() * 6, aus: false }; Z.dinge.push(o); return o; }
        /* Eine Reihe am Horizont: nie in der Bahn eines Gegners, immer bleibt mindestens eine Bahn ganz frei */
        function reihe(fort) {
            var bahnen = LB.misch([-1, 0, 1].filter(function (b) { return !belegt(b); }), rnd), b, k, n, g;
            if (Z.zeit >= Z.gplan && bahnen.length > 1 && Z.gegner.length < 2) {
                g = { bahn: bahnen.pop(), d: FERN, nr: Z.gnr % 3, wackel: 0, weg: 0, seite: 0, vorbei: false };
                Z.gnr += 1; Z.gegner.push(g); Z.gplan = Z.zeit + A.gegner * (0.8 + rnd() * 0.5); melde('gegner', g);
            }
            if (Z.zeit > 2.5 && bahnen.length > 1 && rnd() < A.hind0 + (A.hind1 - A.hind0) * fort) {
                neu(rnd() < 0.5 ? 'oel' : 'sperre', bahnen.pop(), FERN);
                if (Z.zeit > 20 && bahnen.length > 1 && rnd() < 0.25) { neu(rnd() < 0.5 ? 'oel' : 'sperre', bahnen.pop(), FERN); }
            }
            if (!bahnen.length) { return; }
            if (Z.tplan < TURBO.length && Z.zeit >= TURBO[Z.tplan]) { neu('turbo', bahnen.pop(), FERN); Z.tplan += 1; }
            else if (rnd() < A.schraube) {
                b = bahnen.pop();
                if (Z.zeit > 4 && rnd() < 0.06) { neu('stern', b, FERN); }
                else { n = rnd() < A.kette ? 3 : 1; for (k = 0; k < n; k++) { neu('schraube', b, FERN + k * 7); } }
            }
        }
        function rumms(dreh) { Z.bremse = 1.2; Z.dreh = Z.dreh0 = dreh; Z.schutz = 1.7; }

        Z.lenk = function (r) {
            var n = LB.klemm(Z.bahn + r, -1, 1);
            if (n === Z.bahn) { melde('rand', r); return false; }
            Z.bahn = n; melde('wechsel', r);
            return true;
        };
        Z.schritt = function (dt, zeit) {
            var fort = LB.klemm(zeit / DAUER, 0, 1), vb = A.v0 + (A.v1 - A.v0) * fort, k, o, g;
            Z.zeit = zeit; Z.vb = vb;
            if (Z.turbo > 0) { Z.turbo -= dt; } if (Z.bremse > 0) { Z.bremse -= dt; } if (Z.dreh > 0) { Z.dreh -= dt; } if (Z.schutz > 0) { Z.schutz -= dt; }
            Z.v = vb * (Z.turbo > 0 ? 1.7 : 1) * (1 - 0.6 * Math.max(0, Z.bremse) / 1.2);
            Z.weg += Z.v * dt;
            Z.px += (Z.bahn - Z.px) * Math.min(1, dt * 13);
            Z.reihe -= Z.v * dt;
            if (Z.reihe <= 0) { reihe(fort); Z.reihe += vb * A.reihe; }
            for (k = Z.dinge.length - 1; k >= 0; k--) {
                o = Z.dinge[k]; o.vor = o.d; o.d -= Z.v * dt; o.t += dt;
                if (!o.aus && o.d < 2.4 && o.vor > -2.4 && Math.abs(Z.px - o.bahn) < 0.5) {
                    if (o.a === 'schraube' || o.a === 'stern') { Z.dinge.splice(k, 1); melde(o.a, o); continue; }
                    if (o.a === 'turbo') { o.aus = true; Z.turbo = 2.8; Z.bremse = 0; melde('turbo', o); }
                    else if (Z.turbo > 0) {                                      /* im Turbo: Sperren zerplatzen, ueber Oel fliegt er hinweg */
                        if (o.a === 'sperre') { Z.dinge.splice(k, 1); melde('krach', o); continue; }
                        o.aus = true; melde('spritz', o);
                    }
                    else if (Z.schutz <= 0) { o.aus = true; rumms(o.a === 'oel' ? 0.9 : 0.5); melde(o.a, o); }
                }
                if (o.d < -9) { Z.dinge.splice(k, 1); }
            }
            /* Gegner fahren mit 55 % des Grundtempos: sie kommen langsam naeher und werden ueberholt */
            for (k = Z.gegner.length - 1; k >= 0; k--) {
                g = Z.gegner[k];
                if (g.weg) { g.weg += dt; if (g.weg > 0.8) { Z.gegner.splice(k, 1); } continue; }
                g.d = Math.min(FERN + 8, g.d - (Z.v - vb * 0.55) * dt);
                if (g.wackel > 0) { g.wackel -= dt; }
                if (!g.vorbei && Math.abs(g.d) < 3 && Math.abs(Z.px - g.bahn) < 0.55) {
                    if (Z.turbo > 0) { g.weg = 0.001; g.vorbei = true; g.seite = g.bahn > 0 || (g.bahn === 0 && rnd() < 0.5) ? 1 : -1; melde('weg', g); continue; }
                    if (Z.schutz <= 0) { rumms(0.5); g.d += 24; g.wackel = 0.6; melde('rempler', g); }
                }
                if (!g.vorbei && g.d < -4) { g.vorbei = true; melde('ueberholt', g); }
                if (g.d < -11) { Z.gegner.splice(k, 1); }
            }
        };
        return Z;
    }

    /* ---------- Bilder der Dinge, Mitte = 0,0, Kasten b x h ---------- */
    function rund(c, x, y, w, h, r) {
        c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
        c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
        c.quadraticCurveTo(x, y, x + r, y); c.closePath();
    }
    function schein(c, x, y, r, farbe) {
        var g = c.createRadialGradient(x, y, r * 0.15, x, y, r);
        g.addColorStop(0, farbe + '.65)'); g.addColorStop(1, farbe + '0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    function fs(c) { c.fill(); c.stroke(); }
    function zeichne(c, a, w, h, schrift) {
        var i, q, r = w / 2;
        c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#0c1024'; c.lineWidth = Math.max(3, w * 0.05);
        if (a === 'schraube') {
            c.fillStyle = '#ffd23c'; c.strokeStyle = '#3a2c00'; c.beginPath();
            for (i = 0; i < 6; i++) { c.lineTo(Math.cos(i * TAU / 6) * r * 0.94, Math.sin(i * TAU / 6) * r * 0.94); } c.closePath(); fs(c);
            c.fillStyle = '#3a2c00'; c.beginPath(); c.arc(0, 0, r * 0.4, 0, TAU); c.fill();
            c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(0, 0, r * 0.64, 3.5, 4.9); c.stroke();
        } else if (a === 'stern') {
            schein(c, 0, 0, r * 1.6, 'rgba(255,236,140,');
            c.fillStyle = '#ffe14a'; c.strokeStyle = '#7a5200'; c.beginPath();
            for (i = 0; i < 10; i++) { q = (i % 2 ? 0.46 : 1) * r; c.lineTo(Math.cos(-Math.PI / 2 + i * TAU / 10) * q, Math.sin(-Math.PI / 2 + i * TAU / 10) * q); }
            c.closePath(); fs(c);
            c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-r * 0.18, -r * 0.2, r * 0.16, 0, TAU); c.fill();
        } else if (a === 'oel') {
            var flecke = [[0, 0, 0.44, 0.38], [-0.3, 0.14, 0.2, 0.26], [0.28, -0.12, 0.22, 0.24], [0.16, 0.2, 0.2, 0.2]];
            c.strokeStyle = '#6a3fd0'; c.lineWidth = Math.max(4, h * 0.1);
            flecke.forEach(function (f) { c.beginPath(); c.ellipse(f[0] * w, f[1] * h, f[2] * w, f[3] * h, 0, 0, TAU); c.stroke(); });
            c.fillStyle = '#05050b'; flecke.forEach(function (f) { c.beginPath(); c.ellipse(f[0] * w, f[1] * h, f[2] * w, f[3] * h, 0, 0, TAU); c.fill(); });
            c.lineWidth = Math.max(3, h * 0.07);
            c.strokeStyle = 'rgba(255,80,200,.8)'; c.beginPath(); c.ellipse(-w * 0.06, -h * 0.04, w * 0.27, h * 0.2, 0, 3.4, 5.4); c.stroke();
            c.strokeStyle = 'rgba(41,230,255,.8)'; c.beginPath(); c.ellipse(w * 0.04, h * 0.02, w * 0.3, h * 0.22, 0, 0.3, 2.0); c.stroke();
            c.strokeStyle = 'rgba(255,225,74,.8)'; c.beginPath(); c.ellipse(-w * 0.1, h * 0.04, w * 0.16, h * 0.12, 0, 1.6, 3.4); c.stroke();
            c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(w * 0.14, -h * 0.14, w * 0.07, h * 0.05, -0.3, 0, TAU); c.fill();
        } else if (a === 'sperre') {
            c.fillStyle = '#5b6478';
            [-0.32, 0.32].forEach(function (x) { c.beginPath(); c.rect(x * w - w * 0.035, -h * 0.1, w * 0.07, h * 0.56); fs(c); rund(c, x * w - w * 0.11, h * 0.4, w * 0.22, h * 0.1, h * 0.03); fs(c); });
            rund(c, -w * 0.48, -h * 0.34, w * 0.96, h * 0.44, h * 0.07);
            c.save(); c.clip(); c.fillStyle = '#ffc531'; c.fillRect(-w / 2, -h / 2, w, h);
            c.fillStyle = '#10182c';
            for (i = -3; i < 6; i++) { q = -w * 0.5 + i * w * 0.2; c.beginPath(); c.moveTo(q, h * 0.12); c.lineTo(q + w * 0.1, h * 0.12); c.lineTo(q + w * 0.32, -h * 0.36); c.lineTo(q + w * 0.22, -h * 0.36); c.closePath(); c.fill(); }
            c.restore(); rund(c, -w * 0.48, -h * 0.34, w * 0.96, h * 0.44, h * 0.07); c.stroke();
            [-0.36, 0.36].forEach(function (x) {
                schein(c, x * w, -h * 0.4, h * 0.22, 'rgba(255,60,60,');
                c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(x * w, -h * 0.4, h * 0.08, 0, TAU); fs(c);
            });
        } else {                                                                 /* Turbo-Tor mit Wort */
            c.save(); c.scale(1, 0.22); schein(c, 0, h * 2.2, w * 0.5, 'rgba(41,230,255,'); c.restore();
            c.fillStyle = '#29e6ff';
            [-0.43, 0.43].forEach(function (x) { rund(c, x * w - w * 0.045, -h * 0.26, w * 0.09, h * 0.76, w * 0.03); fs(c); });
            c.strokeStyle = 'rgba(41,230,255,.85)'; c.lineWidth = h * 0.06;
            [0, 0.2].forEach(function (y) { c.beginPath(); c.moveTo(-w * 0.2, h * (y + 0.2)); c.lineTo(0, h * (y + 0.06)); c.lineTo(w * 0.2, h * (y + 0.2)); c.stroke(); });
            c.strokeStyle = '#0c1024'; c.lineWidth = h * 0.1; rund(c, -w * 0.5, -h * 0.5, w, h * 0.3, h * 0.09); c.stroke();
            c.fillStyle = '#fffdf2'; c.strokeStyle = '#12b5d6'; c.lineWidth = h * 0.045; rund(c, -w * 0.5, -h * 0.5, w, h * 0.3, h * 0.09); fs(c);
            c.fillStyle = '#12203a'; c.font = '700 ' + Math.round(h * 0.2) + 'px ' + schrift; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('Turbo', 0, -h * 0.345);
        }
    }

    var spiel = {
        id: 'rennen', art: 'spass', n: 'Robo-Rennen', bild: '🏁', braucht: 'fuesse-hightech-a',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'rennen', dauer: DAUER, ziel: ZIEL, tipp: 'Tippe links oder rechts!', zeichen: '🔩' });
            var EFF = S.einstellungen.effekte !== false, meine = LB.robot.farbe(((S.robot && S.robot.farben) || {}).c1);
            var farben = ['#1e88e5', '#43a047', '#8e24aa', '#fb8c00'].filter(function (f) { return f !== meine; }), licht = ['#ffd23c', '#ff6bf0', '#7dff5a'];
            F.feld.innerHTML = '<canvas class="rn-welt"></canvas>' + [0, 1, 2].map(function (n) {
                var cfg = LB.robot.standard(); cfg.farben = { c1: farben[n], c2: '#212936', c3: licht[n] };
                return '<div class="rn-geg">' + LB.robot.svg(cfg, { klasse: 'rb-flug' }) + '</div>';
            }).join('') + '<div class="rn-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-flug' }) + '</div><canvas class="rn-fx"></canvas>';
            var cv = LB.q('.rn-welt', F.feld), c = cv.getContext('2d'), fxc = LB.q('.rn-fx', F.feld), x = fxc.getContext('2d');
            var rob = LB.q('.rn-rob', F.feld), gel = LB.qa('.rn-geg', F.feld), hg = document.createElement('canvas');
            var schrift = (getComputedStyle(document.documentElement).getPropertyValue('--lese') || '').trim() || 'sans-serif';
            var W = 0, H = 0, dpr = 1, fl = 0, ft = 0, cx = 0, yh = 0, yB = 0, LW = 0, hR = 0, rand = 0;
            var bilder = {}, funken = [], schweber = [], linien = [], uhr = 0, takt = 0, tonZeit = 0, nFunke = 0, nLinie = 0, i;
            var Z = welt(melde);
            ['schrauben', 'sterne', 'turbo', 'ueberholt', 'oel', 'sperre', 'gegner', 'zerschmettert', 'wechsel', 'wisch', 'tipp', 'rand', 'strecke'].forEach(function (k) { F.extra[k] = 0; });

            function SK(d) { return 1 / (1 + Math.max(d, -12) * K); }            /* Massstab in der Entfernung d */
            function Y(s) { return yh + (yB - yh) * s; }
            function X(bahn, s) { return cx + bahn * LW * s; }
            function ton(n) {
                var j = Date.now();
                if ((n === 'schraube' || n === 'ziel') && j - tonZeit < 60) { return; }
                tonZeit = j; LB.ton.spiel(n);
            }
            function stieb(px, py, farbe, n, tempo) {
                var k, w, v;
                if (!EFF) { return; }
                for (k = 0; k < n && funken.length < 260; k++) {
                    w = Math.random() * TAU; v = tempo * (0.35 + Math.random() * 0.65);
                    funken.push({ x: px, y: py, vx: Math.cos(w) * v, vy: Math.sin(w) * v - tempo * 0.3, l: 0.35 + Math.random() * 0.4, f: Array.isArray(farbe) ? LB.wahl(farbe) : farbe, r: (2 + Math.random() * 4) * rand / 28 });
                }
            }
            function schweb(text, farbe, gr) { schweber.push({ x: X(Z.px, 1) + (Math.random() - 0.5) * hR * 0.3, y: yB - hR * 1.05, t: text, f: farbe, g: gr, l: 1 }); }
            function melde(typ, o) {
                var px = X(Z.px, 1), py = yB - hR * 0.45;
                if (typ === 'schraube') { F.punkt(1); F.extra.schrauben += 1; ton('schraube'); stieb(px, py, '#ffd23c', 7, 260); schweb('+1', '#ffffff', 1); }
                else if (typ === 'stern') {
                    F.punkt(5); F.extra.sterne += 1; ton('stern'); stieb(px, py, '#fff6b0', 24, 420); schweb('+5', '#ffe14a', 1.6);
                    LB.fx.funken(fl + px, ft + py, ['⭐', '✨'], 7);
                }
                else if (typ === 'turbo') { F.extra.turbo += 1; ton('turbo'); stieb(px, py, ['#29e6ff', '#ffffff'], 34, 520); schweb('Turbo!', '#29e6ff', 1.8); }
                else if (typ === 'oel') { F.bumm(); F.extra.oel += 1; stieb(px, yB, ['#6a3fd0', '#1a1030', '#ff50c8'], 22, 340); }
                else if (typ === 'sperre') { F.bumm(); F.extra.sperre += 1; stieb(px, py, ['#ffc531', '#10182c', '#ffffff'], 24, 400); LB.fx.funken(fl + px, ft + py, ['💥', '💫'], 5); }
                else if (typ === 'krach') { F.extra.zerschmettert += 1; ton('einrasten'); stieb(px, py, ['#ffc531', '#10182c', '#ff3b3b'], 34, 560); LB.fx.funken(fl + px, ft + py, ['💥'], 4); }
                else if (typ === 'spritz') { stieb(px, yB, ['#6a3fd0', '#29e6ff'], 10, 300); }
                else if (typ === 'rempler') { F.bumm(); F.extra.gegner += 1; stieb(px, py, ['#ffffff', '#ffd23c'], 20, 380); LB.fx.funken(fl + px, ft + py, ['💥', '💫'], 5); }
                else if (typ === 'ueberholt' || typ === 'weg') {
                    F.punkt(3); F.extra.ueberholt += 1; ton(typ === 'weg' ? 'einrasten' : 'zelle'); schweb('+3', '#7dff8a', 1.5);
                    stieb(px, py, ['#7dff8a', '#ffffff'], 16, 360); LB.fx.funken(fl + px, ft + yB - hR, ['🏁', '✨'], 5);
                }
                else if (typ === 'wechsel') { F.extra.wechsel += 1; ton('ziel'); }
                else if (typ === 'rand') { F.extra.rand += 1; }
            }
            function bild(a) {
                var s = bilder[a], w, h, cc;
                if (s) { return s; }
                if (a === 'schraube') { w = h = LW * 0.24; } else if (a === 'stern') { w = h = LW * 0.32; }
                else if (a === 'oel') { w = LW * 0.8; h = LW * 0.3; } else if (a === 'sperre') { w = LW * 0.86; h = LW * 0.5; } else { w = LW * 0.98; h = LW * 0.92; }
                s = { cv: document.createElement('canvas'), w: w + rand * 2, h: h + rand * 2 };
                s.cv.width = Math.ceil(s.w * dpr); s.cv.height = Math.ceil(s.h * dpr);
                cc = s.cv.getContext('2d'); cc.scale(dpr, dpr); cc.translate(s.w / 2, s.h / 2); zeichne(cc, a, w, h, schrift);
                bilder[a] = s;
                return s;
            }

            /* Hintergrund einmal malen: Himmel, Sonne, Stadt, Boden, Strasse */
            function hintergrund() {
                var b, z = LB.zufall(23), g, k, rs = Math.min(W, H) * 0.19, sy = yh - rs * 0.2, sb = (H - yh) / (yB - yh), px, bw, bh;
                hg.width = cv.width; hg.height = cv.height; b = hg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
                g = b.createLinearGradient(0, 0, 0, yh); g.addColorStop(0, '#080a26'); g.addColorStop(0.6, '#2b1060'); g.addColorStop(1, '#c2277a');
                b.fillStyle = g; b.fillRect(0, 0, W, yh);
                b.fillStyle = '#fff';
                for (k = 0; k < 50; k++) { b.globalAlpha = 0.25 + z() * 0.6; b.beginPath(); b.arc(z() * W, z() * yh * 0.8, 0.6 + z() * 1.5, 0, TAU); b.fill(); }
                b.globalAlpha = 1;
                b.save(); b.beginPath(); b.rect(0, 0, W, yh); b.clip();
                g = b.createLinearGradient(0, sy - rs, 0, sy + rs); g.addColorStop(0, '#ffe14a'); g.addColorStop(0.55, '#ff8a3c'); g.addColorStop(1, '#ff3d8b');
                b.fillStyle = g; b.beginPath(); b.arc(cx, sy, rs, 0, TAU); b.fill();
                b.fillStyle = '#7a1c6e';
                for (k = 0; k < 5; k++) { b.fillRect(cx - rs, sy - rs * 0.1 + k * rs * 0.2, rs * 2, rs * (0.03 + k * 0.018)); }      /* Streifen in der Sonne */
                b.restore();
                for (px = 0; px < W; px += bw) {                                 /* Stadt am Horizont */
                    bw = W * (0.025 + z() * 0.045); bh = H * (0.015 + z() * 0.07) * (Math.abs(px + bw / 2 - cx) < rs ? 0.5 : 1);
                    b.fillStyle = '#12082e'; b.fillRect(px, yh - bh, bw + 1, bh + 1);
                    b.fillStyle = z() < 0.5 ? 'rgba(255,215,106,.8)' : 'rgba(41,230,255,.8)';
                    for (k = 0; k < 3; k++) { if (z() < 0.6) { b.fillRect(px + bw * (0.2 + z() * 0.5), yh - bh * (0.25 + z() * 0.6), 3, 3); } }
                }
                g = b.createLinearGradient(0, yh, 0, H); g.addColorStop(0, '#2a0f5a'); g.addColorStop(0.25, '#150a36'); g.addColorStop(1, '#06061a');
                b.fillStyle = g; b.fillRect(0, yh, W, H - yh);
                b.strokeStyle = 'rgba(255,61,139,.35)'; b.lineWidth = 2; b.beginPath();
                for (k = 2; k < 14; k++) { [-1, 1].forEach(function (ri) { b.moveTo(cx, yh); b.lineTo(cx + ri * (k + 0.5) * LW * sb, H); }); }
                b.stroke();
                g = b.createLinearGradient(0, yh, 0, H); g.addColorStop(0, '#2b2f6e'); g.addColorStop(0.3, '#191c46'); g.addColorStop(1, '#0d0f28');
                b.fillStyle = g; b.beginPath(); b.moveTo(cx, yh); b.lineTo(cx + 1.5 * LW * sb, H); b.lineTo(cx - 1.5 * LW * sb, H); b.closePath(); b.fill();
                [[14, 'rgba(41,230,255,.18)'], [7, 'rgba(41,230,255,.5)'], [3, '#d9fbff']].forEach(function (l) {      /* leuchtende Raender */
                    b.strokeStyle = l[1]; b.lineWidth = l[0] * rand / 28; b.beginPath();
                    [-1, 1].forEach(function (ri) { b.moveTo(cx, yh); b.lineTo(cx + ri * 1.5 * LW * sb, H); });
                    b.stroke();
                });
            }
            function groesse() {
                var r = F.feld.getBoundingClientRect();
                if (!r.width || !r.height) { return; }
                dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; fl = r.left; ft = r.top;
                cx = W / 2; yh = H * 0.2; yB = H * 0.88; LW = Math.min(W * 0.3, H * 0.36); hR = Math.min(LW * 0.9, H * 0.27); rand = LW * 0.1;
                [cv, fxc].forEach(function (k) { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr); });
                c.setTransform(dpr, 0, 0, dpr, 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0);
                bilder = {}; hintergrund();
                rob.style.height = hR.toFixed(1) + 'px'; gel.forEach(function (g) { g.style.height = hR.toFixed(1) + 'px'; });
                mal();                                                            /* auch nach dem Ende der Runde bleibt das Bild stehen */
            }
            groesse();

            function schritt(dt) {
                var k, d, px = X(Z.px, 1), w;
                Z.schritt(dt, F.zeit);
                F.extra.strecke = Math.round(Z.weg);
                if (EFF) {
                    /* Funken an den Fuessen, im Turbo ein ganzer Schweif */
                    nFunke += dt * (Z.turbo > 0 ? 120 : 26) * (Z.bremse > 0 ? 0.3 : 1);
                    while (nFunke >= 1 && funken.length < 260) {
                        nFunke -= 1; w = Math.random() < 0.5 ? -1 : 1;
                        funken.push({ x: px + w * hR * 0.15, y: yB - 4, vx: w * (40 + Math.random() * 160), vy: (160 + Math.random() * 300) * Z.v / 40, l: 0.2 + Math.random() * 0.2,
                            f: Z.turbo > 0 ? (Math.random() < 0.5 ? '#29e6ff' : '#ffffff') : (Math.random() < 0.5 ? '#ffd23c' : '#ff9d2e'), r: (2 + Math.random() * (Z.turbo > 0 ? 5 : 3)) * rand / 28, g: 0 });
                    }
                    /* Fahrtwind: Striche, die vom Fluchtpunkt nach aussen schiessen */
                    nLinie += dt * Z.v / 34 * (Z.turbo > 0 ? 46 : 9);
                    while (nLinie >= 1 && linien.length < 90) {
                        nLinie -= 1; w = Math.random() * (TAU - 1.3) + Math.PI / 2 + 0.65;      /* nicht mitten ueber die Strasse */
                        linien.push({ w: w, r: 0.2 + Math.random() * 0.25 });
                    }
                }
                for (k = linien.length - 1; k >= 0; k--) { d = linien[k]; d.r += dt * (0.5 + d.r * 2.6) * Z.v / 40; if (d.r > 1.25) { linien.splice(k, 1); } }
                for (k = funken.length - 1; k >= 0; k--) {
                    d = funken[k]; d.l -= dt; if (d.g !== 0) { d.vy += 900 * dt; } d.x += d.vx * dt; d.y += d.vy * dt;
                    if (d.l <= 0) { funken.splice(k, 1); }
                }
                for (k = schweber.length - 1; k >= 0; k--) { d = schweber[k]; d.l -= dt * 1.1; d.y -= 80 * dt; if (d.l <= 0) { schweber.splice(k, 1); } }
            }

            function mal() {
                var jetzt = Date.now() / 1000, dtm = LB.klemm(jetzt - (uhr || jetzt), 0, 0.05), turbo = Z.turbo > 0;
                var k, d, o, s, s2, b, xx, yy, y2, ph, m, p, g, el, n, R, neig, dreh, tx, ty, rot;
                uhr = jetzt; takt += dtm;
                if (!W) { return; }
                c.globalAlpha = 1; c.drawImage(hg, 0, 0, W, H);
                /* Querlinien des Bodens und Mittelstriche rasen heran */
                ph = Z.weg % 12; c.strokeStyle = '#ff3d8b'; c.lineWidth = 2;
                for (d = -12 - ph; d < FERN * 1.6; d += 12) {
                    s = SK(d); yy = Y(s); if (yy > H) { continue; }
                    c.globalAlpha = Math.min(0.55, s * 0.7); c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke();
                }
                c.fillStyle = turbo ? '#8ff3ff' : '#eaf6ff';
                for (d = -12 - ph; d < FERN * 1.3; d += 12) {
                    s = SK(d); s2 = SK(d + 5); yy = Y(s); y2 = Y(s2); if (y2 > H) { continue; }
                    c.globalAlpha = Math.min(0.95, s * 1.6);
                    for (m = -0.5; m <= 0.5; m += 1) {
                        c.beginPath(); c.moveTo(X(m - 0.022, s), yy); c.lineTo(X(m + 0.022, s), yy); c.lineTo(X(m + 0.022, s2), y2); c.lineTo(X(m - 0.022, s2), y2); c.closePath(); c.fill();
                    }
                }
                /* Leuchtpfosten am Rand */
                ph = Z.weg % 24; n = Math.floor(Z.weg / 24); c.lineCap = 'round';
                for (k = 5; k >= 0; k--) {
                    d = k * 24 - ph; s = SK(d); yy = Y(s); if (yy - LW * 0.5 * s > H) { continue; }
                    c.globalAlpha = LB.klemm((FERN * 1.2 - d) / 30, 0, 1); c.strokeStyle = (n + k) % 2 ? '#ff3d8b' : '#29e6ff'; c.lineWidth = Math.max(2, LW * 0.05 * s);
                    for (m = -1.8; m <= 1.8; m += 3.6) { xx = X(m, s); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - LW * 0.5 * s); c.stroke(); }
                }
                /* Dinge: die fernsten zuerst */
                for (k = Z.dinge.length - 1; k >= 0; k--) {
                    o = Z.dinge[k]; s = SK(o.d); xx = X(o.bahn, s); yy = Y(s); b = bild(o.a);
                    if (yy - b.h * s > H) { continue; }
                    c.globalAlpha = LB.klemm((FERN - o.d) / 10, 0, 1) * (o.aus && o.a !== 'turbo' ? 0.4 : 1);
                    if (o.a === 'schraube' || o.a === 'stern') {
                        c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(xx, yy, LW * 0.1 * s, LW * 0.028 * s, 0, 0, TAU); c.fill();
                        c.save(); c.translate(xx, yy - LW * (0.3 + 0.03 * Math.sin(o.t * 4)) * s);
                        c.scale(s * (o.a === 'stern' ? 1 : 0.3 + 0.7 * Math.abs(Math.cos(o.t * 3.2))), s);      /* dreht sich wie eine Muenze */
                        c.drawImage(b.cv, -b.w / 2, -b.h / 2, b.w, b.h); c.restore();
                    }
                    else if (o.a === 'oel') { c.drawImage(b.cv, xx - b.w * s / 2, yy - b.h * s / 2, b.w * s, b.h * s); }
                    else { c.drawImage(b.cv, xx - b.w * s / 2, yy - (b.h - rand) * s, b.w * s, b.h * s); }
                }
                c.globalAlpha = 1;
                /* Schatten unter allen Robotern */
                c.fillStyle = 'rgba(0,0,0,.45)';
                Z.gegner.forEach(function (g2) { var q = SK(g2.d); if (!g2.weg) { c.beginPath(); c.ellipse(X(g2.bahn, q), Y(q), hR * 0.3 * q, hR * 0.07 * q, 0, 0, TAU); c.fill(); } });
                xx = X(Z.px, 1);
                if (turbo) { c.fillStyle = 'rgba(41,230,255,.5)'; c.beginPath(); c.ellipse(xx, yB, hR * 0.42, hR * 0.1, 0, 0, TAU); c.fill(); }
                c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(xx, yB, hR * 0.3, hR * 0.07, 0, 0, TAU); c.fill();

                /* Figuren */
                neig = (Z.bahn - Z.px) * 16; dreh = Z.dreh > 0 ? (1 - Z.dreh / Z.dreh0) * (Z.dreh0 > 0.7 ? 720 : 360) : 0;
                rob.style.transform = 'translate(' + xx.toFixed(1) + 'px,' + (yB + hR * 0.03 - (turbo ? hR * 0.06 : 0)).toFixed(1) + 'px) translate(-50%,-100%) rotate(' + (neig + dreh).toFixed(1) + 'deg)';
                rob.classList.toggle('rn-blink', Z.schutz > 0 && Z.dreh <= 0 && Math.floor(takt * 9) % 2 === 0);
                rob.classList.toggle('rn-turbo', turbo);
                gel.forEach(function (e2) { e2.dataset.an = ''; });
                Z.gegner.forEach(function (g2) {
                    s = SK(g2.d); el = gel[g2.nr]; el.dataset.an = '1'; tx = X(g2.bahn, s); ty = Y(s); rot = g2.wackel > 0 ? Math.sin(g2.wackel * 30) * 14 : 0;
                    if (g2.weg) { p = g2.weg / 0.8; tx += g2.seite * p * W * 0.6; ty -= Math.sin(p * Math.PI) * hR * 1.3; rot = p * 900 * g2.seite; }
                    el.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) translate(-50%,-100%) scale(' + s.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)';
                    el.style.zIndex = g2.d < 0 ? 3 : 1; el.style.opacity = LB.klemm((FERN + 6 - g2.d) / 10, 0, 1).toFixed(2);
                });
                gel.forEach(function (e2) { e2.style.display = e2.dataset.an ? 'block' : 'none'; });

                /* Effekte ueber den Figuren */
                x.clearRect(0, 0, W, H);
                R = Math.sqrt(W * W + H * H) * 0.62; x.lineCap = 'round'; x.strokeStyle = turbo ? '#aef6ff' : '#ffffff';
                for (k = 0; k < linien.length; k++) {
                    d = linien[k]; x.globalAlpha = LB.klemm((d.r - 0.22) * (turbo ? 2.2 : 1.1), 0, turbo ? 0.7 : 0.38); x.lineWidth = (turbo ? 4 : 2.5) * rand / 28;
                    m = Math.cos(d.w); p = Math.sin(d.w); n = d.r * R; g = n * (turbo ? 0.26 : 0.14);
                    x.beginPath(); x.moveTo(cx + m * n, yh + p * n); x.lineTo(cx + m * (n + g), yh + p * (n + g)); x.stroke();
                }
                for (k = 0; k < funken.length; k++) {
                    d = funken[k]; x.globalAlpha = Math.min(1, d.l * 4); x.fillStyle = d.f; x.beginPath(); x.arc(d.x, d.y, d.r, 0, TAU); x.fill();
                }
                x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
                for (k = 0; k < schweber.length; k++) {
                    d = schweber[k]; x.globalAlpha = Math.min(1, d.l * 2.5); x.font = '900 ' + Math.round(32 * d.g * rand / 28) + 'px ' + schrift;
                    x.lineWidth = 6; x.strokeStyle = '#10182c'; x.strokeText(d.t, d.x, d.y); x.fillStyle = d.f; x.fillText(d.t, d.x, d.y);
                }
                x.globalAlpha = 1;
                if (turbo && EFF) {                                               /* Turbo: die Raender leuchten */
                    p = 0.28 + 0.16 * Math.sin(takt * 14);
                    [0, 1].forEach(function (re) {
                        var gr = x.createLinearGradient(re ? W : 0, 0, re ? W - 90 : 90, 0);
                        gr.addColorStop(0, 'rgba(41,230,255,' + p + ')'); gr.addColorStop(1, 'rgba(41,230,255,0)');
                        x.fillStyle = gr; x.fillRect(re ? W - 90 : 0, 0, 90, H);
                    });
                }
                if (!F.laeuft() && !F.tot()) {                                    /* vor dem Start: grosse Pfeile links und rechts */
                    p = Math.sin(takt * 5) * rand * 0.4; x.fillStyle = 'rgba(255,255,255,.85)'; x.strokeStyle = '#10182c'; x.lineWidth = 5;
                    [-1, 1].forEach(function (ri) {
                        var px = cx + ri * (LW * 0.95 + p), py = yB - hR * 0.5, q = rand * 1.7;
                        x.beginPath(); x.moveTo(px + ri * q, py); x.lineTo(px, py - q * 0.85); x.lineTo(px, py + q * 0.85); x.closePath(); x.fill(); x.stroke();
                    });
                }
            }

            /* Eingabe: wischen (sofort, wenn der Finger weit genug gezogen hat) oder tippen (linke / rechte Haelfte, beim Loslassen) */
            var x0 = null, gewischt = false;
            F.horche(F.feld, 'pointerdown', function (e) { e.preventDefault(); x0 = e.clientX; gewischt = false; });
            F.horche(F.feld, 'pointermove', function (e) {
                var dx;
                if (x0 == null) { return; }
                dx = e.clientX - x0;
                if (Math.abs(dx) > (gewischt ? 110 : 32)) { gewischt = true; x0 = e.clientX; F.extra.wisch += 1; Z.lenk(dx > 0 ? 1 : -1); }
            });
            F.horche(window, 'pointerup', function () {
                if (x0 == null) { return; }
                if (!gewischt) { F.extra.tipp += 1; Z.lenk(x0 - fl < W / 2 ? -1 : 1); }
                x0 = null;
            });
            F.horche(window, 'pointercancel', function () { x0 = null; });
            F.horche(window, 'keydown', function (e) {
                if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') { return; }
                e.preventDefault(); F.los(); Z.lenk(e.code === 'ArrowLeft' ? -1 : 1);
            });
            F.horche(window, 'resize', groesse);

            /* Haken fuer den Test: die Bilder entstehen in virtueller Zeit, dort laeuft die Schleife nicht verlaesslich von selbst */
            spiel.test = { F: F, Z: Z, schritt: schritt, mal: mal };
            if (new URLSearchParams(location.search).get('auto')) {               /* Bildschirmfoto: ein Stueck vorspulen */
                F.los();
                for (i = 0; i < 620; i++) { if (i % 45 === 0) { Z.lenk(i % 90 ? 1 : -1); } F.zeit += 0.016; schritt(0.016); }
            }
            F.schleife(schritt, mal);
            return function () { spiel.test = null; F.aufraeumen(); };
        }
    };
    spiel.welt = welt; spiel.DAUER = DAUER; spiel.ZIEL = ZIEL; spiel.A = A;
    LB.spiele.reg(spiel);
})();
