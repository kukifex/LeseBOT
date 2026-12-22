/* Spass-Spiel "Huepf-Turm" (ohne Lesen): Der Roboter huepft von selbst von Plattform zu Plattform einen Neon-Turm hinauf.
   Der Finger zieht ihn nach links und rechts (er laeuft dem Finger nach). Plattformen: normal, Feder mit dem Wort "Hopp" (extra hoch),
   fahrend, broeckelnd (kommt nach kurzer Zeit wieder). Schrauben und Sterne einsammeln.
   Kein Game Over: Wer danebenspringt, den faengt die Rettungsdrohne und setzt ihn ein Stueck tiefer wieder ab (= Rempler).
   Alle Masse in Turmbreiten (1 Turmbreite = 10 m), damit Drehen des Tablets nichts verschiebt.
   Test: LB.spiele.hol('huepf').probe (siehe tests\t-huepf.js). */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 45, ZIEL = 40, G = 3.3, SPRUNG = 1.55, HOPP = 2.45, VMAX = 1.9, M = 10, CAM0 = -0.1;
    var LESE = '"Andika", "Chalkboard SE", "Comic Sans MS", "Century Gothic", "Segoe UI", sans-serif';
    var SCHRIFT = '"Arial Narrow", "Segoe UI", system-ui, sans-serif';
    /* Himmel je Hoehe (Turmbreiten): oben, unten. Werkstatt → Wolken → Sterne */
    var STUFEN = [
        [0, [18, 24, 54], [30, 40, 88]], [1.0, [22, 32, 76], [38, 54, 112]], [1.8, [58, 104, 220], [168, 216, 255]],
        [3.3, [44, 80, 196], [140, 196, 255]], [4.4, [12, 14, 44], [48, 34, 110]], [7, [5, 6, 26], [26, 20, 70]]
    ];
    var WERK = [
        { a: 'rad', x: 0.16, h: 0.22, r: 0.11, d: 1 }, { a: 'fenster', x: 0.76, h: 0.34 }, { a: 'rad', x: 0.86, h: 0.78, r: 0.08, d: -1 },
        { a: 'fenster', x: 0.24, h: 0.86 }, { a: 'rad', x: 0.3, h: 1.42, r: 0.12, d: -1 }, { a: 'fenster', x: 0.72, h: 1.5 }, { a: 'rad', x: 0.7, h: 2.0, r: 0.09, d: 1 }
    ];
    function himmelFarbe(h, i) {
        var k = 0, a, b, t;
        while (k < STUFEN.length - 2 && h > STUFEN[k + 1][0]) { k++; }
        a = STUFEN[k]; b = STUFEN[k + 1]; t = LB.klemm((h - a[0]) / (b[0] - a[0]), 0, 1);
        return 'rgb(' + Math.round(a[i][0] + (b[i][0] - a[i][0]) * t) + ',' + Math.round(a[i][1] + (b[i][1] - a[i][1]) * t) + ',' + Math.round(a[i][2] + (b[i][2] - a[i][2]) * t) + ')';
    }

    var spiel = {
        id: 'huepf', art: 'spass', n: 'Hüpf-Turm', bild: '🦘', braucht: 'beine-hightech-a',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'huepf', dauer: DAUER, ziel: ZIEL, tipp: 'Zieh den Finger hin und her!' });
            F.feld.innerHTML = '<canvas></canvas><div class="hu-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-flug' }) + '</div><div class="hu-hoehe">⬆ <b>0</b> m</div>';
            var cv = LB.q('canvas', F.feld), c = cv.getContext('2d'), robEl = LB.q('.hu-rob', F.feld), hoeheEl = LB.q('.hu-hoehe b', F.feld);
            var W = 0, H = 0, TW = 100, L = 0, sicht = 1, dpr = 1, rand = { left: 0, top: 0 };
            var rob, ziel, cam, platt, dinge, funken, oben, letztX, letzteArt, nr, hoechst, marke, blink, drohne, abflug, unten = false, taste = 0;
            var sterne = [], wolken = [], i;
            for (i = 0; i < 70; i++) { sterne.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, p: Math.random() * 6 }); }
            for (i = 0; i < 16; i++) { wolken.push({ x: Math.random() * 1.3, h: 1.2 + Math.random() * 3.2, f: i % 2 ? 0.45 : 0.8, s: 0.07 + Math.random() * 0.08, v: 0.008 + Math.random() * 0.02 }); }

            function groesse() {
                var r = F.feld.getBoundingClientRect();
                dpr = Math.min(2, window.devicePixelRatio || 1);
                W = r.width || 1; H = r.height || 1; rand = r;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                TW = Math.min(W, H * 1.05); L = (W - TW) / 2; sicht = H / TW;
                robEl.style.height = (TW * 0.22) + 'px'; robEl.style.width = (TW * 0.22 * 400 / 530) + 'px';
                if (platt) { erzeuge(); mal(); }        /* neue Leinwand ist leer: sofort neu malen, auch wenn die Runde schon vorbei ist */
            }
            function X(x) { return L + x * TW; }
            function Y(y) { return H - (y - cam) * TW; }

            /* ---------- Turm ---------- */
            function neuePlatte(a, x, y, b, vx) { return { a: a, x: x, y: y, b: b, vx: vx || 0, weg: 0, feder: 0, z: Math.random() }; }
            function erzeuge() {
                var s, y, r, a, b, x, x2, k;
                while (oben < cam + sicht + 0.9) {
                    s = LB.klemm(oben / 8, 0, 1); nr += 1;                  /* s: wie schwer (0 unten … 1 ab 80 m) */
                    y = oben + (nr === 1 ? 0.2 : 0.14 + Math.random() * 0.06 + s * 0.045);         /* immer weniger als ein Sprung (0,36) */
                    b = 0.27 - 0.07 * s; a = 'n'; r = Math.random();
                    x = LB.klemm(letztX + (Math.random() - 0.5) * (0.7 + 0.5 * s), 0.15, 0.85);
                    if (nr === 4) { a = 'hopp'; }                           /* die erste Feder kommt frueh, damit er sie kennenlernt */
                    else if (nr > 5) {
                        if (r < 0.1) { a = 'hopp'; }
                        else if (r < 0.17 + 0.13 * s) { a = 'fahr'; }
                        else if (r < 0.22 + 0.25 * s && letzteArt !== 'broesel') { a = 'broesel'; }
                    }
                    platt.push(neuePlatte(a, x, y, a === 'hopp' ? 0.22 : b, a === 'fahr' ? (0.16 + 0.2 * s) * (Math.random() < 0.5 ? -1 : 1) : 0));
                    if (a !== 'fahr' && Math.random() < 0.5 - 0.35 * s) {   /* unten oft zwei Plattformen nebeneinander */
                        x2 = x < 0.5 ? x + 0.38 + Math.random() * 0.16 : x - 0.38 - Math.random() * 0.16;
                        platt.push(neuePlatte('n', LB.klemm(x2, 0.15, 0.85), y + (Math.random() - 0.5) * 0.05, b));
                    }
                    r = Math.random();
                    if (a === 'hopp') {
                        for (k = 0; k < 4; k++) { dinge.push({ a: 'schraube', x: x, y: y + 0.32 + k * 0.13 }); }
                        if (Math.random() < 0.6) { dinge.push({ a: 'stern', x: x, y: y + 0.32 + 4 * 0.13 }); }
                    } else if (r < 0.5) { dinge.push({ a: 'schraube', x: x, y: y + 0.12 }); }
                    else if (r < 0.6 && nr > 3) { dinge.push({ a: 'stern', x: LB.klemm(x + (x < 0.5 ? 0.22 : -0.22), 0.1, 0.9), y: y + 0.2 }); }
                    else if (r < 0.75 && nr > 1) { for (k = 1; k <= 3; k++) { dinge.push({ a: 'schraube', x: letztX + (x - letztX) * k / 4, y: oben + (y - oben) * k / 4 + 0.16 }); } }
                    letztX = x; oben = y; letzteArt = a;
                }
            }
            function neuWelt() {
                rob = { x: 0.5, y: 0, vx: 0, vy: 0, stauch: 0, ab: 0 }; ziel = 0.5; cam = CAM0;
                platt = [neuePlatte('boden', 0.5, 0, 3)]; dinge = []; funken = [];
                oben = 0; letztX = 0.5; letzteArt = 'n'; nr = 0; hoechst = 0; marke = 0; blink = 0; drohne = null; abflug = null;
                F.extra.schrauben = 0; F.extra.sterne = 0; F.extra.spruenge = 0; F.extra.hopp = 0; F.extra.gerettet = 0; F.extra.hoehe = 0;
                erzeuge();
            }
            function stieb(x, y, farben, n, kraft, hoch) {
                var k, w, v;
                for (k = 0; k < n; k++) {
                    w = Math.random() * 6.283; v = kraft * (0.3 + Math.random() * 0.7);
                    funken.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v * 0.6 + (hoch || 0), g: 2.2, l: 0.4 + Math.random() * 0.35, r: 0.006 + Math.random() * 0.009, f: LB.wahl(farben) });
                }
                if (funken.length > 240) { funken.splice(0, funken.length - 240); }
            }

            function lande(p) {
                rob.y = p.y; rob.ab = p.y; rob.stauch = 1; F.extra.spruenge += 1;
                if (p.a === 'hopp') {
                    rob.vy = HOPP; p.feder = 1; F.extra.hopp += 1; LB.ton.spiel('turbo');
                    stieb(rob.x, p.y, ['#29e6ff', '#ffffff', '#ffe14a'], 18, 1.1, 0.5);
                } else {
                    rob.vy = SPRUNG; LB.ton.spiel('ziel');
                    stieb(rob.x, p.y, ['#cfe8ff', '#8fb4e8'], 5, 0.5, 0.15);
                }
                if (p.a === 'broesel') {
                    p.weg = 2.6; LB.ton.spiel('puff');
                    stieb(p.x, p.y - 0.02, ['#b9814f', '#8a5a34', '#d9a877'], 16, 0.8, 0);
                }
            }
            /* Daneben gesprungen: die Drohne faengt ihn und bringt ihn auf eine Plattform ein Stueck tiefer */
            function rette() {
                var c1 = Math.max(CAM0, cam - 0.32), lo = c1 + sicht * 0.1, hi = c1 + sicht * 0.38, best = null, k, p, zx;
                for (k = 0; k < platt.length; k++) {
                    p = platt[k];
                    if ((p.a === 'n' || p.a === 'boden') && p.weg <= 0 && p.y >= lo && p.y <= hi && (!best || Math.abs(p.x - rob.x) < Math.abs(best.x - rob.x))) { best = p; }
                }
                if (!best) { best = neuePlatte('n', LB.klemm(rob.x, 0.2, 0.8), c1 + sicht * 0.22, 0.27); platt.push(best); }
                zx = best.a === 'boden' ? rob.x : best.x;
                F.bumm(); F.extra.gerettet += 1;
                drohne = { t: 0, d: 1.3, x0: rob.x, y0: cam - 0.2, x1: zx, y1: best.y + 0.13, c0: cam, c1: c1 };
                rob.vx = 0; rob.vy = 0; rob.stauch = 0; ziel = zx;
            }

            function schritt(dt) {
                var k, p, d, alt, best, zc, t;
                rob.stauch = Math.max(0, rob.stauch - dt * 4.5); blink = Math.max(0, blink - dt * 1.6);
                if (taste) { ziel = LB.klemm(rob.x + taste * 0.3, 0.06, 0.94); }
                for (k = platt.length - 1; k >= 0; k--) {
                    p = platt[k];
                    if (p.vx) { p.x += p.vx * dt; if (p.x < p.b / 2 + 0.03) { p.x = p.b / 2 + 0.03; p.vx = Math.abs(p.vx); } if (p.x > 0.97 - p.b / 2) { p.x = 0.97 - p.b / 2; p.vx = -Math.abs(p.vx); } }
                    if (p.weg > 0) { p.weg -= dt; }
                    if (p.feder > 0) { p.feder = Math.max(0, p.feder - dt * 3); }
                    if (p.y < cam - 1.4) { platt.splice(k, 1); }
                }
                if (drohne) {
                    drohne.t += dt; t = Math.min(1, drohne.t / drohne.d); t = t * t * (3 - 2 * t);
                    rob.x = drohne.x0 + (drohne.x1 - drohne.x0) * t; rob.y = drohne.y0 + (drohne.y1 - drohne.y0) * t; cam = drohne.c0 + (drohne.c1 - drohne.c0) * t;
                    if (drohne.t >= drohne.d) { abflug = { x: rob.x, y: rob.y, t: 0 }; drohne = null; rob.vy = 0; }
                } else {
                    rob.vx = LB.klemm((ziel - rob.x) * 9, -VMAX, VMAX);
                    rob.x = LB.klemm(rob.x + rob.vx * dt, 0.08, 0.92);
                    alt = rob.y; rob.vy -= G * dt; rob.y += rob.vy * dt;
                    if (rob.vy < 0) {
                        best = null;
                        for (k = 0; k < platt.length; k++) {
                            p = platt[k];
                            if (p.weg <= 0 && alt >= p.y && rob.y <= p.y && Math.abs(rob.x - p.x) < p.b / 2 + 0.045 && (!best || p.y > best.y)) { best = p; }
                        }
                        if (best) { lande(best); }
                    }
                    if (rob.vy > SPRUNG + 0.25 && Math.random() < dt * 50) {        /* Feder-Flug: Funkenschweif */
                        funken.push({ x: rob.x + (Math.random() - 0.5) * 0.06, y: rob.y, vx: (Math.random() - 0.5) * 0.3, vy: -0.4, g: 0.5, l: 0.45, r: 0.012, f: Math.random() < 0.5 ? '#29e6ff' : '#ffffff' });
                    }
                    if (rob.y < cam - 0.2) { rette(); }
                    zc = rob.y - sicht * 0.42;
                    if (zc > cam) { cam += (zc - cam) * Math.min(1, dt * 7); }
                }
                if (abflug) { abflug.t += dt; if (abflug.t > 0.9) { abflug = null; } }
                erzeuge();
                for (k = dinge.length - 1; k >= 0; k--) {
                    d = dinge[k];
                    if (Math.abs(d.x - rob.x) < 0.1 && d.y > rob.y - 0.04 && d.y < rob.y + 0.26) {
                        if (d.a === 'stern') { F.punkt(5); F.extra.sterne += 1; LB.ton.spiel('stern'); stieb(d.x, d.y, ['#ffffff', '#ffe14a'], 18, 1.0, 0.2); }
                        else { F.punkt(1); F.extra.schrauben += 1; LB.ton.spiel('schraube'); stieb(d.x, d.y, ['#ffd23c', '#fff3b0'], 7, 0.7, 0.2); }
                        dinge.splice(k, 1);
                    } else if (d.y < cam - 1.4) { dinge.splice(k, 1); }
                }
                for (k = funken.length - 1; k >= 0; k--) {
                    d = funken[k]; d.l -= dt; d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt;
                    if (d.l <= 0) { funken.splice(k, 1); }
                }
                if (rob.y > hoechst) {
                    hoechst = rob.y;
                    if (Math.round(hoechst * M) !== F.extra.hoehe) { F.extra.hoehe = Math.round(hoechst * M); hoeheEl.textContent = F.extra.hoehe; }
                    if (Math.floor(hoechst) > marke) { marke = Math.floor(hoechst); blink = 1; LB.ton.spiel('zelle'); }       /* alle 10 m blitzt der Turm auf */
                }
            }

            /* ---------- Malen ---------- */
            function rr(x, y, w, h, r) {
                r = Math.min(r, w / 2, h / 2);
                c.beginPath();
                c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
                c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
                c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
            }
            function hintergrund(uhr) {
                var h = Math.max(0, cam + sicht * 0.4), g = c.createLinearGradient(0, 0, 0, H), k, d, sx, sy, r, e;
                /* Werkstatt bis etwa 15 m, Wolken von 12 bis 45 m, Sterne ab etwa 40 m */
                var aw = 1 - LB.klemm((h - 0.9) / 0.9, 0, 1), ac = LB.klemm((h - 1.1) / 0.7, 0, 1) * (1 - LB.klemm((h - 3.7) / 1.0, 0, 1)), as = LB.klemm((h - 3.6) / 1.0, 0, 1);
                g.addColorStop(0, himmelFarbe(h, 1)); g.addColorStop(1, himmelFarbe(h, 2));
                c.fillStyle = g; c.fillRect(0, 0, W, H);
                if (as > 0.01) {                    /* Sterne, Mond, Planet */
                    c.fillStyle = '#fff';
                    for (k = 0; k < sterne.length; k++) {
                        d = sterne[k]; c.globalAlpha = as * (0.45 + 0.45 * Math.sin(uhr * 2 + d.p));
                        c.beginPath(); c.arc(d.x * W, (((d.y + cam * 0.06) % 1) + 1) % 1 * H, d.r, 0, 7); c.fill();
                    }
                    c.globalAlpha = as;
                    sx = X(0.2); sy = H * 0.5 - (4.9 - (cam + sicht * 0.5)) * 0.3 * TW; r = TW * 0.07;
                    c.fillStyle = '#f4f0d8'; c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fill();
                    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(sx - r * 0.3, sy - r * 0.2, r * 0.22, 0, 7); c.arc(sx + r * 0.35, sy + r * 0.3, r * 0.16, 0, 7); c.fill();
                    sx = X(0.78); sy = H * 0.5 - (6.6 - (cam + sicht * 0.5)) * 0.35 * TW; r = TW * 0.1;
                    c.fillStyle = '#ff9d5c'; c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fill();
                    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(sx - r * 0.3, sy - r * 0.3, r * 0.45, 0, 7); c.fill();
                    c.strokeStyle = '#ffe1a8'; c.lineWidth = Math.max(3, r * 0.14); c.beginPath(); c.ellipse(sx, sy, r * 1.7, r * 0.4, -0.35, 0, 7); c.stroke();
                    c.globalAlpha = 1;
                }
                if (ac > 0.01) {                    /* Wolken in zwei Ebenen */
                    for (k = 0; k < wolken.length; k++) {
                        d = wolken[k]; sx = (((d.x + uhr * d.v) % 1.3) - 0.15) * W; sy = H * 0.5 - (d.h - (cam + sicht * 0.5)) * d.f * TW; r = d.s * TW * (d.f > 0.6 ? 1 : 0.7);
                        if (sy < -r * 2 || sy > H + r * 2) { continue; }
                        c.globalAlpha = ac * (d.f > 0.6 ? 0.92 : 0.55); c.fillStyle = '#ffffff';
                        c.beginPath(); c.arc(sx - r, sy + r * 0.2, r * 0.7, 0, 7); c.arc(sx, sy - r * 0.25, r, 0, 7); c.arc(sx + r * 1.1, sy + r * 0.15, r * 0.8, 0, 7); c.arc(sx + r * 0.2, sy + r * 0.4, r * 0.8, 0, 7); c.fill();
                    }
                    c.globalAlpha = 1;
                }
                if (aw > 0.01) {                    /* Werkstatt: Traeger, Zahnraeder, Fenster */
                    c.fillStyle = 'rgba(130,160,230,' + (0.13 * aw) + ')';
                    for (k = 0; k < 7; k++) { sy = H - (k * 0.45 + 0.3 - cam * 0.7) * TW; if (sy > -20 && sy < H + 20) { c.fillRect(0, sy, W, TW * 0.014); } }
                    for (k = -2; k < 7; k++) { c.fillRect(L + (k + 0.5) * TW / 4, 0, TW * 0.01, H); }
                    for (k = 0; k < WERK.length; k++) {
                        d = WERK[k]; sx = X(d.x); sy = H - (d.h - cam * 0.7) * TW - TW * 0.1;
                        if (sy < -TW * 0.3 || sy > H + TW * 0.3) { continue; }
                        if (d.a === 'rad') {
                            r = d.r * TW; c.save(); c.translate(sx, sy); c.rotate(uhr * 0.4 * d.d); c.fillStyle = 'rgba(120,145,215,' + (0.38 * aw) + ')';
                            for (e = 0; e < 8; e++) { c.rotate(Math.PI / 4); c.fillRect(-r * 0.16, -r * 1.2, r * 0.32, r * 0.4); }
                            c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.moveTo(r * 0.35, 0); c.arc(0, 0, r * 0.35, 6.2832, 0, true); c.fill(); c.restore();
                        } else {
                            r = TW * 0.075; c.fillStyle = 'rgba(255,226,150,' + (0.3 * aw) + ')'; c.strokeStyle = 'rgba(140,170,240,' + (0.5 * aw) + ')'; c.lineWidth = TW * 0.012;
                            c.beginPath(); c.moveTo(sx - r, sy + r * 1.3); c.lineTo(sx - r, sy - r * 0.3); c.arc(sx, sy - r * 0.3, r, Math.PI, 0); c.lineTo(sx + r, sy + r * 1.3); c.closePath(); c.fill(); c.stroke();
                            c.beginPath(); c.moveTo(sx, sy - r * 1.3); c.lineTo(sx, sy + r * 1.3); c.moveTo(sx - r, sy + r * 0.2); c.lineTo(sx + r, sy + r * 0.2); c.stroke();
                        }
                    }
                }
            }
            function turm() {
                var y, sy, xl = L + 3, xr = L + TW - 3, m;
                if (L > 1) { c.fillStyle = 'rgba(4,6,16,.42)'; c.fillRect(0, 0, L, H); c.fillRect(L + TW, 0, W - L - TW, H); }
                c.fillStyle = 'rgba(41,230,255,' + (0.16 + 0.4 * blink) + ')'; c.fillRect(xl - 9 - 14 * blink, 0, 18 + 28 * blink, H); c.fillRect(xr - 9 - 14 * blink, 0, 18 + 28 * blink, H);
                c.fillStyle = blink > 0.5 ? '#ffffff' : '#29e6ff'; c.fillRect(xl - 3, 0, 6, H); c.fillRect(xr - 3, 0, 6, H);
                for (y = Math.floor(cam / 0.25) * 0.25; y < cam + sicht + 0.25; y += 0.25) { sy = Y(y); c.fillRect(xl, sy - 2, TW * 0.028, 4); c.fillRect(xr - TW * 0.028, sy - 2, TW * 0.028, 4); }
                /* Hoehenmarken alle 5 m */
                c.font = '700 ' + Math.round(TW * 0.034) + 'px ' + SCHRIFT; c.textAlign = 'left'; c.textBaseline = 'bottom';
                for (m = Math.max(1, Math.ceil(cam / 0.5)); m * 0.5 < cam + sicht; m++) {
                    sy = Y(m * 0.5); c.fillStyle = 'rgba(255,255,255,.16)';
                    for (y = 0.05; y < 0.98; y += 0.06) { c.fillRect(X(y), sy - 1, TW * 0.03, 2); }
                    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(m * 5 + ' m', X(0.045), sy - 3);
                }
                sy = Y(0);
                if (sy < H + 4) {                   /* Werkstattboden */
                    c.fillStyle = '#25335c'; c.fillRect(0, sy, W, H - sy + 4);
                    c.fillStyle = '#ffc531'; c.fillRect(0, sy, W, TW * 0.022);
                    c.fillStyle = '#1a1a1a'; for (y = -TW; y < W + TW; y += TW * 0.07) { c.beginPath(); c.moveTo(y, sy); c.lineTo(y + TW * 0.035, sy); c.lineTo(y + TW * 0.013, sy + TW * 0.022); c.lineTo(y - TW * 0.022, sy + TW * 0.022); c.closePath(); c.fill(); }
                    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, sy + TW * 0.022, W, TW * 0.012);
                }
            }
            function platte(p, uhr) {
                var w = p.b * TW, x = X(p.x) - w / 2, y = Y(p.y), hh = TW * 0.038, k, a, n, ch, tief;
                if (p.a === 'boden' || y > H + 30 || y < -TW * 0.15) { return; }
                c.lineJoin = 'round'; c.lineWidth = 3;
                if (p.a === 'hopp') {
                    ch = TW * 0.02; tief = Math.sin(p.feder * Math.PI) * ch * 0.7; hh = TW * 0.062;
                    c.fillStyle = 'rgba(255,197,49,.25)'; rr(x - 6, y + ch - 6, w + 12, hh + 12, hh * 0.4); c.fill();
                    c.strokeStyle = '#d8dde8'; c.lineWidth = 4; c.beginPath();                    /* zwei Federn */
                    for (n = -1; n <= 1; n += 2) { for (k = 0; k <= 4; k++) { a = X(p.x) + n * w * 0.26 + (k % 2 ? 1 : -1) * w * 0.05; if (k === 0) { c.moveTo(a, y + tief + 4); } else { c.lineTo(a, y + tief + 4 + (ch + TW * 0.006 - tief) * k / 4); } } }
                    c.stroke(); c.lineWidth = 3;
                    c.fillStyle = '#ff8a1e'; c.strokeStyle = '#4a2c00'; rr(x + w * 0.04, y + tief, w * 0.92, TW * 0.016, TW * 0.008); c.fill(); c.stroke();
                    c.fillStyle = '#ffd24a'; rr(x, y + ch + TW * 0.006, w, hh, hh * 0.3); c.fill(); c.stroke();
                    c.fillStyle = '#fff6c8'; rr(x + 5, y + ch + TW * 0.006 + 4, w - 10, hh * 0.18, hh * 0.09); c.fill();
                    c.fillStyle = '#2a1c00'; c.font = '700 ' + Math.round(hh * 0.78) + 'px ' + LESE; c.textAlign = 'center'; c.textBaseline = 'middle';
                    c.fillText('Hopp', X(p.x), y + ch + TW * 0.006 + hh * 0.56);
                    return;
                }
                if (p.a === 'broesel') {
                    if (p.weg > 0.6) { return; }
                    c.globalAlpha = p.weg > 0 ? (1 - p.weg / 0.6) * 0.7 : 1;              /* waechst wieder nach */
                    for (k = 0; k < 4; k++) {
                        a = x + w * k / 4; n = ((p.z * 7 + k * 0.37) % 1 - 0.5) * hh * 0.3;
                        c.fillStyle = k % 2 ? '#b9814f' : '#a8713f'; c.strokeStyle = '#4a2c12'; rr(a + 2, y + n, w / 4 - 4, hh, hh * 0.25); c.fill(); c.stroke();
                        c.beginPath(); c.moveTo(a + w * 0.08, y + n + 3); c.lineTo(a + w * 0.12, y + n + hh * 0.5); c.lineTo(a + w * 0.07, y + n + hh - 3); c.stroke();
                    }
                    c.globalAlpha = 1;
                    return;
                }
                if (p.a === 'fahr') {
                    c.fillStyle = 'rgba(41,230,255,' + (0.5 + 0.3 * Math.sin(uhr * 20)) + ')'; c.beginPath(); c.ellipse(X(p.x), y + hh * 1.3, w * 0.12, hh * 0.5, 0, 0, 7); c.fill();
                    c.fillStyle = 'rgba(255,79,200,.25)'; rr(x - 5, y - 5, w + 10, hh + 10, hh * 0.5 + 5); c.fill();
                    c.fillStyle = '#ff4fc8'; c.strokeStyle = '#4a0a38'; rr(x, y, w, hh, hh * 0.45); c.fill(); c.stroke();
                    c.fillStyle = '#ffc0ee'; rr(x + hh * 0.4, y + hh * 0.16, w - hh * 0.8, hh * 0.24, hh * 0.12); c.fill();
                    c.fillStyle = '#fff';
                    c.beginPath(); c.moveTo(x + hh * 0.35, y + hh * 0.62); c.lineTo(x + hh * 0.9, y + hh * 0.36); c.lineTo(x + hh * 0.9, y + hh * 0.88); c.closePath(); c.fill();
                    c.beginPath(); c.moveTo(x + w - hh * 0.35, y + hh * 0.62); c.lineTo(x + w - hh * 0.9, y + hh * 0.36); c.lineTo(x + w - hh * 0.9, y + hh * 0.88); c.closePath(); c.fill();
                    return;
                }
                c.fillStyle = 'rgba(41,230,255,.22)'; rr(x - 5, y - 5, w + 10, hh + 10, hh * 0.5 + 5); c.fill();
                c.fillStyle = '#1aa7d0'; c.strokeStyle = '#06283a'; rr(x, y, w, hh, hh * 0.45); c.fill(); c.stroke();
                c.fillStyle = '#9ff5ff'; rr(x + hh * 0.4, y + hh * 0.16, w - hh * 0.8, hh * 0.24, hh * 0.12); c.fill();
            }
            function drohneMal(sx, sy, uhr, a) {       /* sx, sy = Mitte der Oberseite (dort steht der Roboter) */
                var w = TW * 0.2, hh = TW * 0.05, k;
                c.globalAlpha = a;
                c.strokeStyle = '#12203a'; c.lineWidth = 5; c.lineCap = 'round';
                c.beginPath(); c.moveTo(sx - w * 0.5, sy + hh * 0.2); c.lineTo(sx + w * 0.5, sy + hh * 0.2); c.stroke();
                c.fillStyle = 'rgba(255,255,255,' + (0.45 + 0.3 * Math.sin(uhr * 40)) + ')';
                for (k = -1; k <= 1; k += 2) { c.beginPath(); c.ellipse(sx + k * w * 0.5, sy + hh * 0.05, w * 0.24, hh * 0.16, 0, 0, 7); c.fill(); }
                c.fillStyle = '#f4f7fc'; c.lineWidth = 3; rr(sx - w * 0.3, sy, w * 0.6, hh, hh * 0.4); c.fill(); c.stroke();
                c.fillStyle = '#ff8a1e'; c.fillRect(sx - w * 0.3 + 2, sy + hh * 0.42, w * 0.6 - 4, hh * 0.2);
                c.fillStyle = Math.sin(uhr * 12) > 0 ? '#ff5a3c' : '#ffc531'; c.beginPath(); c.arc(sx, sy + hh * 1.05, hh * 0.2, 0, 7); c.fill(); c.stroke();
                c.fillStyle = 'rgba(41,230,255,.35)'; c.beginPath(); c.ellipse(sx, sy + hh * 1.7, w * 0.22, hh * 0.3, 0, 0, 7); c.fill();
                c.globalAlpha = 1;
            }
            function mal() {
                var uhr = performance.now() / 1000, k, d, sx, sy, r, e, rh = TW * 0.22, rw = rh * 400 / 530, st = rob.stauch;
                c.setTransform(dpr, 0, 0, dpr, 0, 0);
                hintergrund(uhr);
                turm();
                for (k = 0; k < platt.length; k++) { platte(platt[k], uhr); }
                for (k = 0; k < dinge.length; k++) {
                    d = dinge[k]; sx = X(d.x); sy = Y(d.y);
                    if (sy < -40 || sy > H + 40) { continue; }
                    if (d.a === 'stern') {
                        r = TW * 0.045 * (1 + 0.08 * Math.sin(uhr * 5 + d.y * 9));
                        c.fillStyle = 'rgba(255,240,150,.28)'; c.beginPath(); c.arc(sx, sy, r * 1.5, 0, 7); c.fill();
                        c.fillStyle = '#fff';          /* sonst erbt das Emoji die Durchsicht des Scheins */
                        c.font = Math.round(r * 2.1) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⭐', sx, sy + r * 0.1);
                    } else {
                        r = TW * 0.03; c.save(); c.translate(sx, sy); c.rotate(uhr * 2 + d.y * 7);
                        c.fillStyle = '#ffd23c'; c.strokeStyle = '#3a2c00'; c.lineWidth = 3; c.beginPath();
                        for (e = 0; e < 6; e++) { c.lineTo(Math.cos(e * Math.PI / 3) * r, Math.sin(e * Math.PI / 3) * r); }
                        c.closePath(); c.fill(); c.stroke();
                        c.fillStyle = '#3a2c00'; c.beginPath(); c.arc(0, 0, r * 0.42, 0, 7); c.fill(); c.restore();
                    }
                }
                for (k = 0; k < funken.length; k++) {
                    d = funken[k]; c.globalAlpha = Math.min(1, d.l * 3); c.fillStyle = d.f; c.beginPath(); c.arc(X(d.x), Y(d.y), d.r * TW, 0, 7); c.fill();
                }
                c.globalAlpha = 1;
                if (drohne) { drohneMal(X(rob.x), Y(rob.y), uhr, 1); }
                if (abflug) { drohneMal(X(abflug.x + abflug.t * 0.5), Y(abflug.y + abflug.t * abflug.t * 1.2), uhr, 1 - abflug.t / 0.9); }
                if (unten && F.laeuft()) {         /* kleiner Zeiger unten: dorthin laeuft er */
                    sx = X(ziel); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(sx, H - TW * 0.05); c.lineTo(sx - TW * 0.025, H - TW * 0.012); c.lineTo(sx + TW * 0.025, H - TW * 0.012); c.closePath(); c.fill();
                }
                if (!F.laeuft() && !F.tot()) {     /* vor dem Start: Hand, die hin und her wischt */
                    sx = X(0.5 + 0.2 * Math.sin(uhr * 2.4)); sy = H * 0.56;
                    c.fillStyle = 'rgba(255,255,255,.75)';
                    c.beginPath(); c.moveTo(X(0.22), sy); c.lineTo(X(0.27), sy - TW * 0.03); c.lineTo(X(0.27), sy + TW * 0.03); c.closePath(); c.fill();
                    c.beginPath(); c.moveTo(X(0.78), sy); c.lineTo(X(0.73), sy - TW * 0.03); c.lineTo(X(0.73), sy + TW * 0.03); c.closePath(); c.fill();
                    c.fillStyle = '#fff'; c.font = Math.round(TW * 0.08) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('👆', sx, sy);
                }
                robEl.style.transform = 'translate(' + (X(rob.x) - rw / 2) + 'px,' + (Y(rob.y) - rh * 0.985) + 'px) rotate(' + (drohne ? 0 : rob.vx * 7) + 'deg) scale(' +
                    (1 + 0.14 * st) + ',' + (1 - 0.2 * st + (rob.vy > 0 ? Math.min(0.08, rob.vy * 0.035) : 0)) + ')';
            }

            /* ---------- Finger ---------- */
            function setze(e) { ziel = LB.klemm((e.clientX - rand.left - L) / TW, 0.06, 0.94); }
            F.horche(F.feld, 'pointerdown', function (e) { e.preventDefault(); unten = true; setze(e); });
            F.horche(window, 'pointermove', function (e) { if (unten) { setze(e); } });
            F.horche(window, 'pointerup', function () { unten = false; });
            F.horche(window, 'pointercancel', function () { unten = false; });
            F.horche(window, 'keydown', function (e) {
                if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); taste = e.code === 'ArrowLeft' ? -1 : 1; F.los(); }
            });
            F.horche(window, 'keyup', function (e) { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { taste = 0; ziel = rob.x; } });
            F.horche(window, 'resize', groesse);

            groesse();
            neuWelt();
            /* Fuer tests\t-huepf.js: die Simulation von Hand weiterdrehen und hineinsehen */
            spiel.probe = {
                F: F, DAUER: DAUER, ZIEL: ZIEL, SPRUNG: SPRUNG, G: G, schritt: schritt, mal: mal, neu: neuWelt,
                rob: function () { return rob; }, platt: function () { return platt; }, dinge: function () { return dinge; },
                lage: function () { return { cam: cam, sicht: sicht, drohne: !!drohne, ziel: ziel }; },
                ort: function (x) { return { x: rand.left + X(x), y: rand.top + H * 0.8 }; }
            };
            F.schleife(schritt, mal);
            return function () { spiel.probe = null; F.aufraeumen(); };
        }
    };
    LB.spiele.reg(spiel);
})();
