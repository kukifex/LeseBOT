/* Spass-Spiel "Schrauben-Regen" (ohne Lesen): Der Roboter steht unten, haelt einen Magneten hoch und folgt dem Finger.
   Schrauben, Muttern und Zahnraeder regnen herab (Punkte), goldene Sterne sind selten (5 Punkte). Krakel schwebt oben und
   wirft Muell (Stiefel, Bananenschale, Stinkwolke): ein Treffer = Rempler, der Roboter ist eine Sekunde schwindelig – nie ein Game Over.
   Kapseln mit dem WORT "Magnet" (weiter Sog) und "Turbo" (doppelter Regen) kommen nach Plan, damit das Kind beide Woerter in jeder Runde sieht.

   Aufbau: welt() ist die reine Spiellogik ohne Bild und Ton (der Test laesst damit Probelaeufe rechnen), start() malt und macht Krach.
   Test-Haken: LB.spiele.hol('regen').test = { F, Z, schritt, mal, vor(n, dt) } solange das Spiel offen ist. */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 45, ZIEL = 40, KRAFT = 6, TAU = Math.PI * 2;
    /* Abstimmung (der Test kann sie fuer Probelaeufe verstellen): takt = Sekunden zwischen zwei Regen-Teilen am Anfang / am Ende der Runde,
       fall = Faktor auf alle Fallzeiten, muell = Sekunden zwischen zwei Wuerfen von Krakel am Anfang / am Ende, zug = Reichweite des Magneten in Roboterhoehen */
    var A = { takt0: 1.1, takt1: 0.75, fall: 0.85, muell0: 3.4, muell1: 2.2, zug: 0.4 };
    var PLAN = [[6, 'magnet'], [15, 'turbo'], [25, 'magnet'], [34, 'turbo']];      /* Sekunde, Kapsel */
    var WORT = { magnet: 'Magnet', turbo: 'Turbo' };
    var FARBE = { schraube: '#ffd23c', mutter: '#cfd8e6', zahnrad: '#ff9d2e', stern: '#fff6b0', magnet: '#ff7a5c', turbo: '#29e6ff',
        stiefel: '#a9744f', banane: '#ffe14a', wolke: '#9bd657' };

    var MAGNET = '<svg viewBox="0 0 120 85" aria-hidden="true"><g stroke="#0e1420" stroke-width="4" stroke-linejoin="round">' +
        '<path fill="#e53935" d="M6,4 V42 A54,40 0 0 0 114,42 V4 H84 V42 A24,18 0 0 1 36,42 V4 Z"/>' +
        '<path fill="#e6ecf5" d="M6,4 H36 V24 H6 Z"/><path fill="#e6ecf5" d="M84,4 H114 V24 H84 Z"/></g>' +
        '<path fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" d="M15,32 V43 A45,32 0 0 0 32,68"/></svg>';
    var UFO = '<svg class="rg-ufo" viewBox="0 0 160 64" aria-hidden="true"><g stroke="#0e1420" stroke-width="4" stroke-linejoin="round">' +
        '<path fill="#5b6478" d="M30,40 L48,60 H112 L130,40 Z"/><ellipse fill="#8d99a8" cx="80" cy="28" rx="76" ry="18"/>' +
        '<ellipse fill="#3b4257" cx="80" cy="22" rx="46" ry="9"/><circle class="rg-luke" cx="80" cy="56" r="7"/>' +
        '<circle fill="#ffc531" cx="22" cy="30" r="5"/><circle fill="#7dff5a" cx="50" cy="37" r="5"/><circle fill="#7dff5a" cx="110" cy="37" r="5"/><circle fill="#ffc531" cx="138" cy="30" r="5"/></g></svg>';

    /* ---------- Welt: Spiellogik in Bildpunkten, ohne Bild und Ton ---------- */
    function welt(melde, rnd) {
        rnd = rnd || Math.random;
        var Z = { W: 0, H: 0, hR: 0, e: 1, boden: 0, my: 0, ky: 0, rx: 0, zx: 0, vx: 0, schwindel: 0, schutz: 0, magnet: 0, turbo: 0,
            dinge: [], kx: 0, kziel: 0, kneu: 0, kwurf: 3.4, naechst: 0.3, letztX: -1, plan: 0, zeit: 0, zieht: 0, eng: 1 };

        /* Masse neu rechnen (Start und Drehen des Tablets): hR = Hoehe des Roboters, e = Einheit fuer die Groesse der Dinge,
           my = Hoehe des Magneten (dort wird gefangen), ky = Hoehe von Krakel */
        Z.mass = function (W, H) {
            var fx = Z.W ? W / Z.W : 0, fy = Z.H ? H / Z.H : 0;
            Z.W = W; Z.H = H;
            Z.hR = Math.min(H * 0.27, W * 0.33); Z.e = Z.hR / 230;
            Z.boden = H * 0.94; Z.my = Z.boden - Z.hR * 1.08; Z.ky = 76 + 70 * Z.e;
            Z.eng = W < H ? 0.82 : 1;                                             /* hochkant sind die Wege kurz: dafuer faellt alles etwas schneller */
            if (fx) {
                Z.rx *= fx; Z.zx *= fx; Z.kx *= fx; Z.kziel *= fx;
                Z.dinge.forEach(function (d) { d.x *= fx; d.y *= fy; d.r = d.r0 * Z.e; });
            } else { Z.rx = Z.zx = W / 2; Z.kx = Z.kziel = W * 0.76; }
        };
        Z.zug = function () { return Z.hR * A.zug * (Z.magnet > 0 ? 2 : 1); };       /* Reichweite des Magneten */
        Z.rand = function () { return Z.hR * 0.3; };                              /* so nah darf der Roboter an den Rand */

        /* f = Sekunden fuer die Fallstrecke bis zum Magneten (am Anfang der Runde), r0 = Radius in Einheiten */
        function neu(a, x, y) {
            var d = { a: a, x: x, y: y, w: 0, dw: 0, t: 0, ph: rnd() * TAU, p: 0, metall: true, r0: 24, f: 2.9, zieh: false };
            if (a === 'schraube' || a === 'mutter') { d.p = 1; d.w = rnd() * TAU; d.dw = (rnd() - 0.5) * 6; }
            else if (a === 'zahnrad') { d.p = 2; d.r0 = 31; d.dw = rnd() < 0.5 ? 2.2 : -2.2; }
            else if (a === 'stern') { d.p = 5; d.r0 = 30; d.f = 2.3; d.dw = 1.5; }
            else if (a === 'magnet' || a === 'turbo') { d.r0 = 36; d.f = 3.4; }
            else {
                d.metall = false;
                if (a === 'stiefel') { d.r0 = 31; d.f = 2.6; d.dw = rnd() < 0.5 ? 3 : -3; }
                else if (a === 'banane') { d.r0 = 29; d.f = 3.4; }
                else { d.r0 = 46; d.f = 5.2; }
            }
            d.r = d.r0 * Z.e; Z.dinge.push(d);
            return d;
        }
        function platz() {
            var x, n = 0;
            do { x = Z.W * (0.06 + 0.88 * rnd()); n += 1; } while (Z.letztX >= 0 && Math.abs(x - Z.letztX) < Z.W * 0.12 && n < 5);
            Z.letztX = x;
            return x;
        }
        function regen() {
            var oben = -40 * Z.e, x = platz(), z = rnd(), k, s;
            if (Z.plan < PLAN.length && Z.zeit >= PLAN[Z.plan][0]) {
                neu(PLAN[Z.plan][1], LB.klemm(x, Z.W * 0.14, Z.W * 0.86), oben); Z.plan += 1;
                return;
            }
            if (z < 0.04 && Z.zeit > 3) { neu('stern', x, oben); }
            else if (z < 0.1) {                                                   /* Schauer: drei Schrauben in einer schraegen Reihe */
                s = x < Z.W / 2 ? 1 : -1;
                for (k = 0; k < 3; k++) { neu('schraube', LB.klemm(x + s * k * Z.W * 0.055, 20, Z.W - 20), oben - k * 46 * Z.e); }
            }
            else if (z < 0.25) { neu('zahnrad', x, oben); }
            else { neu(z < 0.63 ? 'schraube' : 'mutter', x, oben); }
        }
        function wurf() {
            var z = rnd(), a = z < 0.42 ? 'stiefel' : (z < 0.76 ? 'banane' : 'wolke');
            if (a === 'wolke' && Z.dinge.some(function (d) { return d.a === 'wolke'; })) { a = 'stiefel'; }
            melde('wurf', neu(a, Z.kx, Z.ky + 34 * Z.e));
        }
        function nah(d, x, y, r) { var dx = d.x - x, dy = d.y - y; return dx * dx + dy * dy < r * r; }
        /* Muell trifft Bauch, Kopf oder Magnet – mit etwas Nachsicht (0.7) */
        function trifft(d) {
            var h = Z.hR, r = d.r * 0.7;
            return nah(d, Z.rx, Z.boden - h * 0.4, h * 0.2 + r) || nah(d, Z.rx, Z.boden - h * 0.78, h * 0.16 + r) || nah(d, Z.rx, Z.my + h * 0.04, h * 0.17 + r);
        }

        Z.schritt = function (dt, zeit) {
            var fort = LB.klemm(zeit / DAUER, 0, 1), tempo = 1 - 0.24 * fort, W = Z.W, alt = Z.rx, k, d, dx, dy, ab, zug, fang, kv, f;
            Z.zeit = zeit;
            if (Z.schwindel > 0) { Z.schwindel -= dt; } if (Z.schutz > 0) { Z.schutz -= dt; }
            if (Z.magnet > 0) { Z.magnet -= dt; } if (Z.turbo > 0) { Z.turbo -= dt; }
            Z.zx = LB.klemm(Z.zx, Z.rand(), W - Z.rand());
            Z.rx += (Z.zx - Z.rx) * Math.min(1, dt * (Z.schwindel > 0 ? 3 : 16));
            Z.vx = (Z.rx - alt) / dt;
            /* Regen: wird ueber die Runde dichter, Turbo verdoppelt ihn */
            Z.naechst -= dt * (Z.turbo > 0 ? 2 : 1);
            if (Z.naechst <= 0) { regen(); Z.naechst = (A.takt0 + (A.takt1 - A.takt0) * fort) * (0.75 + rnd() * 0.5); }
            /* Krakel: mal hinter dem Roboter her, mal woanders hin; vor jedem Wurf blinkt seine Luke (kwurf < 0.6) */
            Z.kneu -= dt;
            if (Z.kneu <= 0) { Z.kziel = rnd() < 0.55 ? Z.rx : W * (0.1 + 0.8 * rnd()); Z.kneu = 1 + rnd() * 1.4; }
            kv = W * 0.24 * dt; Z.kx += LB.klemm(Z.kziel - Z.kx, -kv, kv);
            Z.kwurf -= dt;
            if (Z.kwurf <= 0) { wurf(); Z.kwurf = (A.muell0 + (A.muell1 - A.muell0) * fort) * (0.8 + rnd() * 0.4); }
            /* Dinge */
            zug = Z.zug(); fang = Z.hR * 0.13; Z.zieht = 0;
            for (k = Z.dinge.length - 1; k >= 0; k--) {
                d = Z.dinge[k]; d.t += dt; d.w += d.dw * dt;
                if (d.metall && Z.schwindel <= 0) {
                    dx = Z.rx - d.x; dy = Z.my - d.y; ab = Math.sqrt(dx * dx + dy * dy);
                    if (ab < fang + d.r * 0.3) {
                        Z.dinge.splice(k, 1);
                        if (d.a === 'magnet') { Z.magnet = KRAFT; } else if (d.a === 'turbo') { Z.turbo = KRAFT; }
                        melde('fang', d);
                        continue;
                    }
                    if (ab < zug + d.r * 0.5) {                                   /* im Sog: je naeher, desto schneller */
                        d.zieh = true; Z.zieht += 1;
                        f = Math.min(1, dt * (4 + 10 * (1 - ab / (zug + d.r))));
                        d.x += dx * f; d.y += dy * f;
                        continue;
                    }
                }
                d.zieh = false;
                d.y += Z.my / (d.f * A.fall * Z.eng * tempo) * dt;
                if (d.a === 'banane') { d.x += Math.cos(d.t * 3 + d.ph) * 70 * Z.e * dt; d.w = Math.sin(d.t * 3 + d.ph) * 0.5; }
                else if (d.a === 'wolke') { d.x += LB.klemm(Z.rx - d.x, -1, 1) * W * 0.05 * dt; }
                else if (d.a === 'stern') { d.x += Math.sin(d.t * 4 + d.ph) * 60 * Z.e * dt; }
                else if (d.a === 'magnet' || d.a === 'turbo') { d.w = Math.sin(d.t * 2.4 + d.ph) * 0.12; }
                if (!d.metall && Z.schutz <= 0 && trifft(d)) {
                    Z.dinge.splice(k, 1); Z.schwindel = 1; Z.schutz = 2.2;
                    melde('treffer', d);
                    continue;
                }
                if (d.y > Z.boden - d.r * 0.4) { Z.dinge.splice(k, 1); melde('boden', d); }
            }
        };
        return Z;
    }

    /* ---------- Bilder der Dinge (einmal je Groesse in ein kleines Canvas gemalt), Mitte = 0,0 ---------- */
    function rund(c, x, y, w, h, r) {
        c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
        c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
        c.quadraticCurveTo(x, y, x + r, y); c.closePath();
    }
    function schein(c, r, farbe) {
        var g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
        g.addColorStop(0, farbe + '.6)'); g.addColorStop(1, farbe + '0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    }
    function fs(c) { c.fill(); c.stroke(); }
    function zeichne(c, a, r, schrift) {
        var i, w, h;
        c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = Math.max(2.5, r * 0.13); c.strokeStyle = '#10182c';
        if (a === 'schraube') {
            c.fillStyle = '#e0a91c'; c.beginPath(); c.moveTo(-r * 0.3, -r * 0.4); c.lineTo(r * 0.3, -r * 0.4); c.lineTo(r * 0.3, r * 0.6);
            c.lineTo(0, r); c.lineTo(-r * 0.3, r * 0.6); c.closePath(); fs(c);
            c.lineWidth = Math.max(1.5, r * 0.08); c.beginPath();
            for (i = 0; i < 3; i++) { c.moveTo(-r * 0.3, -r * 0.04 + i * r * 0.26); c.lineTo(r * 0.3, -r * 0.16 + i * r * 0.26); } c.stroke();
            c.lineWidth = Math.max(2.5, r * 0.13); c.fillStyle = '#ffd23c'; rund(c, -r * 0.8, -r * 0.98, r * 1.6, r * 0.62, r * 0.22); fs(c);
            c.fillStyle = 'rgba(255,255,255,.6)'; rund(c, -r * 0.6, -r * 0.88, r * 0.7, r * 0.16, r * 0.08); c.fill();
        } else if (a === 'mutter') {
            c.fillStyle = '#cfd8e6'; c.beginPath(); for (i = 0; i < 6; i++) { c.lineTo(Math.cos(i * TAU / 6) * r, Math.sin(i * TAU / 6) * r); } c.closePath(); fs(c);
            c.fillStyle = '#10182c'; c.beginPath(); c.arc(0, 0, r * 0.42, 0, TAU); c.fill();
            c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(0, 0, r * 0.68, 3.5, 4.9); c.stroke();
        } else if (a === 'zahnrad') {
            c.fillStyle = '#ff9d2e'; c.beginPath();
            for (i = 0; i < 8; i++) {
                w = i * TAU / 8;
                c.lineTo(Math.cos(w - 0.17) * r, Math.sin(w - 0.17) * r); c.lineTo(Math.cos(w + 0.17) * r, Math.sin(w + 0.17) * r);
                c.lineTo(Math.cos(w + 0.27) * r * 0.74, Math.sin(w + 0.27) * r * 0.74); c.lineTo(Math.cos(w + TAU / 8 - 0.27) * r * 0.74, Math.sin(w + TAU / 8 - 0.27) * r * 0.74);
            }
            c.closePath(); fs(c);
            c.fillStyle = '#c96a10'; c.beginPath(); c.arc(0, 0, r * 0.44, 0, TAU); fs(c);
            c.fillStyle = '#10182c'; c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); c.fill();
            c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, r * 0.6, 3.6, 4.8); c.stroke();
        } else if (a === 'stern') {
            schein(c, r * 1.65, 'rgba(255,236,140,');
            c.fillStyle = '#ffe14a'; c.strokeStyle = '#7a5200'; c.beginPath();
            for (i = 0; i < 10; i++) { w = -Math.PI / 2 + i * TAU / 10; h = (i % 2 ? 0.46 : 1) * r; c.lineTo(Math.cos(w) * h, Math.sin(w) * h); }
            c.closePath(); fs(c);
            c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-r * 0.18, -r * 0.2, r * 0.16, 0, TAU); c.fill();
        } else if (a === 'stiefel') {
            c.fillStyle = '#8a5a3c'; c.beginPath(); c.moveTo(-r * 0.4, -r * 0.8); c.lineTo(r * 0.22, -r * 0.8); c.lineTo(r * 0.22, r * 0.08);
            c.quadraticCurveTo(r * 0.95, r * 0.1, r * 0.95, r * 0.62); c.lineTo(-r * 0.5, r * 0.62); c.closePath(); fs(c);
            c.fillStyle = '#3a2a1e'; rund(c, -r * 0.6, r * 0.58, r * 1.62, r * 0.26, r * 0.1); fs(c);
            c.fillStyle = '#5d3b26'; rund(c, -r * 0.5, -r * 0.98, r * 0.82, r * 0.3, r * 0.1); fs(c);
            c.strokeStyle = '#ffc531'; c.lineWidth = Math.max(2, r * 0.09); c.beginPath();
            for (i = 0; i < 3; i++) { c.moveTo(-r * 0.12, -r * 0.5 + i * r * 0.24); c.lineTo(r * 0.2, -r * 0.44 + i * r * 0.24); } c.stroke();
            c.fillStyle = '#10182c'; c.beginPath(); c.arc(r * 0.62, r * 0.32, r * 0.1, 0, TAU); c.fill();      /* Loch in der Kappe */
        } else if (a === 'banane') {
            [-1.9, 1.9, -0.68, 0.68].forEach(function (dreh) {
                c.save(); c.translate(0, -r * 0.2); c.rotate(dreh); c.fillStyle = Math.abs(dreh) > 1 ? '#f5c518' : '#ffe65c';
                c.beginPath(); c.moveTo(-r * 0.26, 0); c.quadraticCurveTo(-r * 0.44, r * 0.75, 0, r * 1.12); c.quadraticCurveTo(r * 0.44, r * 0.75, r * 0.26, 0); c.closePath(); fs(c);
                c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(2, r * 0.08); c.beginPath(); c.moveTo(0, r * 0.25); c.lineTo(0, r * 0.8); c.stroke();
                c.fillStyle = '#7a5a1e'; c.beginPath(); c.arc(r * 0.1, r * 0.55, r * 0.06, 0, TAU); c.fill();
                c.restore();
            });
            c.fillStyle = '#f2c81e'; rund(c, -r * 0.24, -r * 0.74, r * 0.48, r * 0.66, r * 0.16); fs(c);
            c.fillStyle = '#6b4a12'; rund(c, -r * 0.12, -r * 0.98, r * 0.24, r * 0.3, r * 0.06); fs(c);
        } else if (a === 'wolke') {
            var kreise = [[-0.58, 0.12, 0.46], [0, -0.26, 0.62], [0.58, 0.12, 0.46], [-0.26, 0.34, 0.44], [0.26, 0.34, 0.44]];
            c.strokeStyle = '#2f5d16'; c.lineWidth = Math.max(5, r * 0.2);
            kreise.forEach(function (k) { c.beginPath(); c.arc(k[0] * r, k[1] * r, k[2] * r, 0, TAU); c.stroke(); });
            c.fillStyle = '#9bd657'; kreise.forEach(function (k) { c.beginPath(); c.arc(k[0] * r, k[1] * r, k[2] * r, 0, TAU); c.fill(); });
            c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(-r * 0.18, -r * 0.46, r * 0.26, 0, TAU); c.fill();
            c.fillStyle = '#fff'; c.strokeStyle = '#2f5d16'; c.lineWidth = Math.max(2, r * 0.06);
            [-0.24, 0.24].forEach(function (x) { c.beginPath(); c.arc(x * r, -r * 0.08, r * 0.15, 0, TAU); fs(c); });
            c.fillStyle = '#10182c'; [-0.21, 0.27].forEach(function (x) { c.beginPath(); c.arc(x * r, -r * 0.05, r * 0.07, 0, TAU); c.fill(); });
            c.lineWidth = Math.max(3, r * 0.09); c.beginPath(); c.moveTo(-r * 0.3, r * 0.34);
            for (i = 1; i <= 6; i++) { c.lineTo(-r * 0.3 + i * r * 0.1, r * (i % 2 ? 0.24 : 0.36)); } c.stroke();      /* Zickzack-Mund */
            c.strokeStyle = '#c9f58f'; c.lineWidth = Math.max(3, r * 0.08);
            [-0.5, 0, 0.5].forEach(function (x) {
                c.beginPath(); c.moveTo(x * r, -r * 1.0); c.quadraticCurveTo(x * r + r * 0.16, -r * 1.14, x * r, -r * 1.28); c.quadraticCurveTo(x * r - r * 0.16, -r * 1.42, x * r, -r * 1.56); c.stroke();
            });
        } else {                                                                 /* Kapsel mit Wort */
            w = r * 4.2; h = r * 1.7;
            c.save(); c.scale(1.5, 1); schein(c, r * 1.8, a === 'magnet' ? 'rgba(255,110,80,' : 'rgba(41,230,255,'); c.restore();
            c.fillStyle = '#fffdf2'; c.lineWidth = r * 0.34; rund(c, -w / 2, -h / 2, w, h, h / 2); c.stroke();
            c.strokeStyle = a === 'magnet' ? '#ff5a3c' : '#12b5d6'; c.lineWidth = r * 0.2; rund(c, -w / 2, -h / 2, w, h, h / 2); fs(c);
            c.fillStyle = '#12203a'; c.font = '700 ' + Math.round(r * 0.98) + 'px ' + schrift; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(WORT[a], 0, r * 0.05);
        }
    }

    var spiel = {
        id: 'regen', art: 'spass', n: 'Schrauben-Regen', bild: '🧲', braucht: 'haende-ninja-a',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'regen', dauer: DAUER, ziel: ZIEL, tipp: 'Zieh den Magneten!', zeichen: '🔩' });
            var EFF = S.einstellungen.effekte !== false;
            F.feld.innerHTML = '<canvas class="rg-welt"></canvas>' +
                '<div class="rg-krakel"><div class="rg-kfig">' + (LB.figur ? LB.figur.krakel() : '<span>👾</span>') + '</div>' + UFO + '</div>' +
                '<div class="rg-rob"><div class="rg-mag">' + MAGNET + '</div>' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div>' +
                '<canvas class="rg-fx"></canvas>';
            var cv = LB.q('.rg-welt', F.feld), c = cv.getContext('2d'), fxc = LB.q('.rg-fx', F.feld), x = fxc.getContext('2d');
            var rob = LB.q('.rg-rob', F.feld), kr = LB.q('.rg-krakel', F.feld), hg = document.createElement('canvas');
            var schrift = (getComputedStyle(document.documentElement).getPropertyValue('--lese') || '').trim() || 'sans-serif';
            var W = 0, H = 0, dpr = 1, fl = 0, ft = 0, bilder = {}, funken = [], schweber = [], striche = [], uhr = 0, takt = 0, tonZeit = 0, kwackel = 0, wegRoh = 0, i;
            var Z = welt(melde);
            F.extra.teile = 0; F.extra.sterne = 0; F.extra.magnet = 0; F.extra.turbo = 0; F.extra.verpasst = 0;
            F.extra.stiefel = 0; F.extra.banane = 0; F.extra.wolke = 0; F.extra.muell = 0; F.extra.weg = 0;

            function ton(n) {
                var j = Date.now();
                if (n === 'schraube' && j - tonZeit < 60) { return; }
                tonZeit = j; LB.ton.spiel(n);
            }
            function stieb(px, py, farbe, n, tempo) {
                var k, w, v;
                if (!EFF) { return; }
                for (k = 0; k < n && funken.length < 220; k++) {
                    w = Math.random() * TAU; v = tempo * (0.35 + Math.random() * 0.65);
                    funken.push({ x: px, y: py, vx: Math.cos(w) * v, vy: Math.sin(w) * v - tempo * 0.3, l: 0.35 + Math.random() * 0.4, f: farbe, r: (2 + Math.random() * 4) * Z.e });
                }
            }
            function schweb(px, py, text, farbe, gr) { schweber.push({ x: px, y: py, t: text, f: farbe, g: gr, l: 1 }); }
            function melde(typ, d) {
                if (typ === 'fang') {
                    if (d.p) { F.punkt(d.p); }
                    if (d.a === 'stern') {
                        F.extra.sterne += 1; ton('stern'); stieb(Z.rx, Z.my, FARBE.stern, 24, 420);
                        schweb(Z.rx, Z.my - 34 * Z.e, '+5', '#ffe14a', 1.6); LB.fx.funken(fl + Z.rx, ft + Z.my, ['⭐', '✨'], 7);
                    } else if (WORT[d.a]) {
                        F.extra[d.a] += 1; ton('turbo'); stieb(Z.rx, Z.my, FARBE[d.a], 30, 460);
                        schweb(Z.rx, Z.my - 50 * Z.e, WORT[d.a] + '!', FARBE[d.a], 1.7);
                    } else {
                        F.extra.teile += 1; ton('schraube'); stieb(Z.rx, Z.my, FARBE[d.a], 7, 260);
                        schweb(Z.rx + (Math.random() - 0.5) * 50 * Z.e, Z.my - 26 * Z.e, '+' + d.p, '#ffffff', 1);
                    }
                } else if (typ === 'treffer') {
                    F.bumm(); F.extra[d.a] += 1; stieb(d.x, d.y, FARBE[d.a], 22, 380);
                    if (d.a === 'wolke') { ton('puff'); } else if (d.a === 'banane') { ton('panne'); }
                    LB.fx.funken(fl + Z.rx, ft + Z.boden - Z.hR * 0.85, ['💫', '💥'], 6);
                } else if (typ === 'boden') {
                    if (d.p) { F.extra.verpasst += 1; }
                    stieb(d.x, Z.boden, d.metall ? '#93a3c8' : FARBE[d.a], d.metall ? 4 : 9, d.metall ? 130 : 190);
                } else if (typ === 'wurf') { F.extra.muell += 1; kwackel = 0.4; }
            }
            function bild(a, r) {
                var s = bilder[a], w, h, cc;
                if (s) { return s; }
                w = WORT[a] ? r * 5.8 : r * 3.5; h = r * 3.5;
                s = { cv: document.createElement('canvas'), w: w, h: h };
                s.cv.width = Math.ceil(w * dpr); s.cv.height = Math.ceil(h * dpr);
                cc = s.cv.getContext('2d'); cc.scale(dpr, dpr); cc.translate(w / 2, h / 2); zeichne(cc, a, r, schrift);
                bilder[a] = s;
                return s;
            }

            /* Hintergrund (Schrottplatz bei Nacht) einmal malen */
            function hintergrund() {
                var b, z = LB.zufall(11), bo = Z.boden, e = Z.e, g, k, band = 14 * e;
                hg.width = cv.width; hg.height = cv.height; b = hg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
                g = b.createLinearGradient(0, 0, 0, bo); g.addColorStop(0, '#0a0f2c'); g.addColorStop(0.55, '#1d1c57'); g.addColorStop(1, '#5a336f');
                b.fillStyle = g; b.fillRect(0, 0, W, H);
                b.fillStyle = '#fff';
                for (k = 0; k < 60; k++) { b.globalAlpha = 0.2 + z() * 0.5; b.beginPath(); b.arc(z() * W, z() * bo * 0.62, 0.6 + z() * 1.6, 0, TAU); b.fill(); }
                b.globalAlpha = 1;
                function berg(farbe, hoch, n, rad) {
                    var p, px, py;
                    b.fillStyle = farbe; b.beginPath(); b.moveTo(0, bo);
                    for (p = 0; p <= n; p++) { b.lineTo(p / n * W, bo - H * hoch * (0.45 + z() * 0.55)); }
                    b.lineTo(W, bo); b.closePath(); b.fill();
                    for (p = 0; p < rad; p++) {                                   /* halb vergrabene Zahnraeder */
                        px = (0.08 + z() * 0.84) * W; py = bo - H * hoch * (0.35 + z() * 0.3); g = H * (0.035 + z() * 0.04);
                        b.save(); b.translate(px, py); b.rotate(z() * 3);
                        for (k = 0; k < 8; k++) { b.rotate(TAU / 8); b.fillRect(-g * 0.22, -g * 1.25, g * 0.44, g * 0.5); }
                        b.beginPath(); b.arc(0, 0, g, 0, TAU); b.fill(); b.restore();
                    }
                }
                berg('#191c4e', 0.3, 9, 3); berg('#10133a', 0.17, 14, 4);
                b.fillStyle = 'rgba(255,214,120,.5)';
                for (k = 0; k < 9; k++) { b.fillRect(z() * W, bo - H * 0.1 * z() - 14 * e, 5 * e, 5 * e); }       /* ferne Lichter */
                g = b.createLinearGradient(0, bo, 0, H); g.addColorStop(0, '#3d476c'); g.addColorStop(1, '#151a2e');
                b.fillStyle = g; b.fillRect(0, bo, W, H - bo);
                b.save(); b.beginPath(); b.rect(0, bo - band / 2, W, band); b.clip();
                b.fillStyle = '#ffc531'; b.fillRect(0, bo - band, W, band * 2);
                b.fillStyle = '#10182c';
                for (k = -1; k < W / (band * 2) + 1; k++) { b.beginPath(); b.moveTo(k * band * 2, bo + band); b.lineTo(k * band * 2 + band, bo + band); b.lineTo(k * band * 2 + band * 2, bo - band); b.lineTo(k * band * 2 + band, bo - band); b.closePath(); b.fill(); }
                b.restore();
                b.fillStyle = 'rgba(255,255,255,.25)';
                for (k = 0; k < W / (90 * e); k++) { b.beginPath(); b.arc(45 * e + k * 90 * e, bo + (H - bo) * 0.55, 3 * e, 0, TAU); b.fill(); }
            }
            function groesse() {
                var r = F.feld.getBoundingClientRect();
                if (!r.width || !r.height) { return; }
                dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; fl = r.left; ft = r.top;
                [cv, fxc].forEach(function (k) { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr); });
                c.setTransform(dpr, 0, 0, dpr, 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0);
                Z.mass(W, H); bilder = {}; hintergrund();
                rob.style.height = Z.hR.toFixed(1) + 'px'; kr.style.width = kr.style.height = (150 * Z.e).toFixed(1) + 'px';
                mal();                                                            /* auch nach dem Ende der Runde bleibt das Bild stehen */
            }
            groesse();
            for (i = 0; i < 46; i++) { striche.push({ x: Math.random(), y: Math.random(), l: 0.02 + Math.random() * 0.035, v: 0.5 + Math.random() * 0.5 }); }

            function schritt(dt) {
                var k, d, alt = Z.rx;
                Z.schritt(dt, F.zeit);
                wegRoh += Math.abs(Z.rx - alt) / W; F.extra.weg = Math.round(wegRoh * 10) / 10;       /* Weg des Roboters in Bildschirmbreiten */
                if (kwackel > 0) { kwackel -= dt; }
                for (k = funken.length - 1; k >= 0; k--) {
                    d = funken[k]; d.l -= dt; d.vy += 900 * Z.e * dt; d.x += d.vx * dt; d.y += d.vy * dt;
                    if (d.l <= 0) { funken.splice(k, 1); }
                }
                for (k = schweber.length - 1; k >= 0; k--) {
                    d = schweber[k]; d.l -= dt * 1.1; d.y -= 70 * Z.e * dt;
                    if (d.l <= 0) { schweber.splice(k, 1); }
                }
            }

            function mal() {
                var jetzt = Date.now() / 1000, dtm = LB.klemm(jetzt - (uhr || jetzt), 0, 0.05), zug = Z.zug(), gross = Z.magnet > 0, dreht = Z.schwindel > 0;
                var k, d, s, p, n, neig, kx, ky, yy;
                uhr = jetzt; takt += dtm;
                if (!W) { return; }
                c.drawImage(hg, 0, 0, W, H);
                /* feiner Regen im Hintergrund */
                c.strokeStyle = Z.turbo > 0 ? 'rgba(130,236,255,.5)' : 'rgba(165,195,255,.22)'; c.lineWidth = 2; c.beginPath();
                for (k = 0; k < striche.length; k++) {
                    s = striche[k]; s.y += s.v * dtm * (Z.turbo > 0 ? 2.4 : 1);
                    if (s.y > 1) { s.y -= 1.1; s.x = Math.random(); }
                    c.moveTo(s.x * W, s.y * Z.boden); c.lineTo(s.x * W, Math.min(Z.boden, s.y * Z.boden + s.l * H * (Z.turbo > 0 ? 1.8 : 1)));
                }
                c.stroke();
                /* Sog des Magneten: Ringe, die nach innen laufen */
                c.lineWidth = 3 * Z.e; c.strokeStyle = gross ? '#ffd23c' : '#29e6ff';
                for (k = 0; k < 3; k++) {
                    p = (takt * 0.9 + k / 3) % 1; c.globalAlpha = dreht ? 0.06 : 0.1 + 0.34 * p;
                    c.beginPath(); c.arc(Z.rx, Z.my, zug * (1 - p * 0.82), 0, TAU); c.stroke();
                }
                c.globalAlpha = 1;
                /* Blitze zu allem, was gerade angezogen wird */
                c.strokeStyle = '#c8f8ff'; c.lineWidth = 3 * Z.e; c.beginPath();
                for (k = 0; k < Z.dinge.length; k++) {
                    d = Z.dinge[k]; if (!d.zieh) { continue; }
                    c.moveTo(Z.rx, Z.my);
                    for (n = 1; n < 4; n++) { c.lineTo(Z.rx + (d.x - Z.rx) * n / 4 + (Math.random() - 0.5) * 18 * Z.e, Z.my + (d.y - Z.my) * n / 4 + (Math.random() - 0.5) * 18 * Z.e); }
                    c.lineTo(d.x, d.y);
                }
                c.stroke();
                for (k = 0; k < Z.dinge.length; k++) {
                    d = Z.dinge[k]; s = bild(d.a, d.r);
                    c.save(); c.translate(d.x, d.y); c.rotate(d.w); c.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); c.restore();
                }
                /* Figuren */
                neig = LB.klemm(Z.vx / W * 26, -11, 11) + (dreht ? Math.sin(takt * 16) * 12 : 0);
                rob.style.transform = 'translate(' + Z.rx.toFixed(1) + 'px,' + (Z.boden + Z.hR * 0.03).toFixed(1) + 'px) translate(-50%,-100%) rotate(' + neig.toFixed(1) + 'deg)';
                rob.classList.toggle('rg-gross', gross);
                rob.classList.toggle('rg-blink', Z.schutz > 0 && !dreht && Math.floor(takt * 9) % 2 === 0);
                kr.style.transform = 'translate(' + Z.kx.toFixed(1) + 'px,' + (Z.ky + Math.sin(takt * 2.2) * 6 * Z.e).toFixed(1) + 'px) translate(-50%,-50%) rotate(' +
                    (kwackel > 0 ? Math.sin(kwackel * 40) * 9 : Math.sin(takt * 1.3) * 3).toFixed(1) + 'deg)';
                kr.classList.toggle('rg-wirft', F.laeuft() && Z.kwurf < 0.6);

                /* Effekte ueber den Figuren */
                x.clearRect(0, 0, W, H);
                for (k = 0; k < funken.length; k++) {
                    d = funken[k]; x.globalAlpha = Math.min(1, d.l * 3); x.fillStyle = d.f; x.beginPath(); x.arc(d.x, d.y, d.r, 0, TAU); x.fill();
                }
                x.globalAlpha = 1;
                if (dreht) {                                                      /* Sternchen kreisen um den Kopf */
                    s = bild('stern', 30 * Z.e);
                    for (k = 0; k < 4; k++) {
                        p = takt * 7 + k * TAU / 4; kx = Z.rx + Math.cos(p) * Z.hR * 0.26; ky = Z.boden - Z.hR * 0.9 + Math.sin(p) * Z.hR * 0.07;
                        x.drawImage(s.cv, kx - s.w * 0.2, ky - s.h * 0.2, s.w * 0.4, s.h * 0.4);
                    }
                }
                x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
                for (k = 0; k < schweber.length; k++) {
                    d = schweber[k]; x.globalAlpha = Math.min(1, d.l * 2.5); x.font = '900 ' + Math.round(30 * d.g * Z.e) + 'px ' + schrift;
                    x.lineWidth = 6 * Z.e; x.strokeStyle = '#10182c'; x.strokeText(d.t, d.x, d.y); x.fillStyle = d.f; x.fillText(d.t, d.x, d.y);
                }
                x.globalAlpha = 1;
                /* laufende Kraefte: Wort und Restzeit links, unter der Hoehe von Krakel */
                yy = Z.ky + 96 * Z.e;
                [['magnet', Z.magnet], ['turbo', Z.turbo]].forEach(function (kraft) {
                    if (kraft[1] <= 0) { return; }
                    x.fillStyle = 'rgba(8,12,26,.72)'; rund(x, 14, yy, 190, 58, 16); x.fill();
                    x.fillStyle = FARBE[kraft[0]]; rund(x, 24, yy + 42, 170 * LB.klemm(kraft[1] / KRAFT, 0.02, 1), 8, 4); x.fill();
                    x.fillStyle = '#fff'; x.font = '700 28px ' + schrift; x.textAlign = 'left'; x.fillText(WORT[kraft[0]], 26, yy + 22); x.textAlign = 'center';
                    yy += 66;
                });
                if (Z.turbo > 0 && EFF) {                                         /* Turbo: die Raender leuchten */
                    p = 0.25 + 0.15 * Math.sin(takt * 12);
                    [0, 1].forEach(function (re) {
                        var g = x.createLinearGradient(re ? W : 0, 0, re ? W - 70 : 70, 0);
                        g.addColorStop(0, 'rgba(41,230,255,' + p + ')'); g.addColorStop(1, 'rgba(41,230,255,0)');
                        x.fillStyle = g; x.fillRect(re ? W - 70 : 0, 0, 70, H);
                    });
                }
                if (!F.laeuft() && !F.tot()) {                                    /* vor dem Start: Pfeile zeigen, wohin es geht */
                    p = Math.sin(takt * 5) * 10 * Z.e; x.fillStyle = 'rgba(255,255,255,.85)'; x.strokeStyle = '#10182c'; x.lineWidth = 4;
                    [-1, 1].forEach(function (ri) {
                        var px = Z.rx + ri * (Z.hR * 0.62 + p), py = Z.boden - Z.hR * 0.45, g = 34 * Z.e;
                        x.beginPath(); x.moveTo(px + ri * g, py); x.lineTo(px, py - g * 0.8); x.lineTo(px, py + g * 0.8); x.closePath(); x.fill(); x.stroke();
                    });
                }
            }

            function finger(e) { Z.zx = e.clientX - fl; }
            F.horche(F.feld, 'pointerdown', function (e) { e.preventDefault(); finger(e); });
            F.horche(F.feld, 'pointermove', finger);
            F.horche(window, 'keydown', function (e) {
                if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') { return; }
                e.preventDefault(); F.los(); Z.zx = Z.rx + (e.code === 'ArrowLeft' ? -1 : 1) * W * 0.14;
            });
            F.horche(window, 'resize', groesse);

            /* Haken fuer den Test: die Bilder entstehen in virtueller Zeit, dort laeuft die Schleife nicht von selbst */
            spiel.test = { F: F, Z: Z, schritt: schritt, mal: mal, vor: function (n, dt) { for (var k = 0; k < n && !F.tot(); k++) { F.zeit += dt; schritt(dt); } mal(); } };
            if (new URLSearchParams(location.search).get('auto')) {               /* Bildschirmfoto: ein Stueck vorspulen */
                F.los();
                for (i = 0; i < 520; i++) {
                    var best = null;
                    Z.dinge.forEach(function (d) { if (d.metall && d.y < Z.my && (!best || d.y > best.y)) { best = d; } });
                    if (best) { Z.zx += LB.klemm(best.x - Z.zx, -14, 14); }
                    F.zeit += 0.016; schritt(0.016);
                }
            }
            F.schleife(schritt, mal);
            return function () { spiel.test = null; F.aufraeumen(); };
        }
    };
    spiel.welt = welt; spiel.DAUER = DAUER; spiel.ZIEL = ZIEL; spiel.A = A;
    LB.spiele.reg(spiel);
})();
