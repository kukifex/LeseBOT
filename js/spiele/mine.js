/* Spass-Spiel "Kristall-Mine" (ohne Lesen): Der Roboter graebt sich nach unten. Tippen = dort graben (links, rechts, unten),
   Finger halten = weitergraben, Wischen geht auch. In der Erde stecken Kristalle (Punkte), selten ein Riesendiamant (5).
   Harmlose Nieten: Fels (drei Schlaege), Wasserblase (spritzt und bremst = Rempler), Krakels Stinkesocke.
   Kein Game Over, nichts faellt herunter. Genug Kristalle = eine Kapsel mit einem neuen Teil.
   Test: LB.spiele.hol('mine').probe (siehe tests\t-mine.js). */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 50, ZIEL = 22, SP = 9, OBEN = 2;          /* SP = Spalten, OBEN = Reihen Himmel ueber der Erde */
    var HALTEN = 0.8;                                     /* Finger bleibt liegen: ein Block alle 0,8 s (Tippen geht schneller und lohnt sich mehr) */
    var FARBEN = [['#35d9ff', '#0a6f96'], ['#ff62cf', '#9c1470'], ['#86ff5c', '#1f8a2c'], ['#ffc531', '#a86200'], ['#b892ff', '#5330b8']];
    /* Erdschichten: ab Tiefe (Reihen), Erde hell, Erde dunkel, Wand der gegrabenen Gaenge */
    var SCHICHT = [
        { ab: 0, h: '#a06e3c', d: '#7a522b', g: '#3b2817' },
        { ab: 8, h: '#b55d3c', d: '#8a422b', g: '#3e2017' },
        { ab: 18, h: '#5d7399', d: '#455878', g: '#1d2639' },
        { ab: 30, h: '#7d5bb4', d: '#5c418b', g: '#251b3d' }
    ];
    var SCHRIFT = '"Arial Narrow", "Segoe UI", system-ui, sans-serif';
    function schicht(t) { var i = SCHICHT.length - 1; while (i > 0 && t < SCHICHT[i].ab) { i--; } return SCHICHT[i]; }

    var spiel = {
        id: 'mine', art: 'spass', n: 'Kristall-Mine', bild: '⛏️', braucht: 'haende-baustelle-s',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'mine', dauer: DAUER, ziel: ZIEL, tipp: 'Tippe, wo er graben soll!', zeichen: '💎' });
            F.feld.innerHTML = '<canvas></canvas><div class="mi-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div><div class="mi-tiefe">⬇ <b>0</b> m</div>';
            var cv = LB.q('canvas', F.feld), c = cv.getContext('2d'), robEl = LB.q('.mi-rob', F.feld), robSvg = LB.q('svg', robEl), tiefeEl = LB.q('.mi-tiefe b', F.feld);
            var W = 0, H = 0, z = 100, x0 = 0, sicht = 6, dpr = 1, rand = { left: 0, top: 0 };
            var welt, cam, rob, akt, wunsch, finger = null, teilchen, flieger, texte, naechsterDia;
            var nass, ekel, beben, blitz, ruhe, letzteAkt, jubel, sockeGesagt = false, tiefeMax;

            function groesse() {
                var r = F.feld.getBoundingClientRect();
                dpr = Math.min(2, window.devicePixelRatio || 1);
                W = r.width || 1; H = r.height || 1; rand = r;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                z = Math.min(W / SP, H / 5.6); x0 = (W - SP * z) / 2; sicht = H / z;
                robEl.style.height = (z * 1.08) + 'px'; robEl.style.width = (z * 1.08 * 400 / 530) + 'px';
                if (welt) { mal(); }          /* neue Leinwand ist leer: sofort neu malen, auch wenn die Runde schon vorbei ist */
            }

            /* ---------- Welt ---------- */
            function neueReihe(y) {
                var t = y - OBEN, reihe = [], x, r, zl, felsen = 0;
                var pF = t < 2 ? 0 : Math.min(0.12, 0.05 + t * 0.003), pK = 0.19, pKK = t < 3 ? 0 : Math.min(0.07, 0.02 + t * 0.002);
                var pW = t < 3 ? 0 : 0.035, pS = t < 2 ? 0 : 0.03, pH = t < 4 ? 0 : 0.035, pB = 0.06;
                for (x = 0; x < SP; x++) {
                    zl = { a: 'erde', 'in': null, f: 0, hp: 0, z: Math.random(), w: 0 };
                    if (t < 0) { zl.a = 'leer'; reihe.push(zl); continue; }
                    r = Math.random();
                    if (r < pF && felsen < 3) { zl.a = 'fels'; zl.hp = 3; felsen += 1; }
                    else if ((r -= pF) < pK) { zl['in'] = 'k'; }
                    else if ((r -= pK) < pKK) { zl['in'] = 'kk'; }
                    else if ((r -= pKK) < pW) { zl['in'] = 'wasser'; }
                    else if ((r -= pW) < pS) { zl['in'] = 'socke'; }
                    else if ((r -= pS) < pH) { zl.a = 'leer'; }
                    else if ((r -= pH) < pB) { zl['in'] = 'bonus'; }       /* versteckter kleiner Kristall: auch "leere" Erde lohnt sich */
                    zl.f = Math.floor(Math.random() * FARBEN.length);
                    reihe.push(zl);
                }
                if (t === naechsterDia) {
                    x = Math.floor(Math.random() * SP);
                    reihe[x] = { a: 'erde', 'in': 'dia', f: 0, hp: 0, z: Math.random(), w: 0 };
                    naechsterDia += 10 + Math.floor(Math.random() * 6);
                }
                return reihe;
            }
            function sorge(bis) { while (welt.length <= bis) { welt.push(neueReihe(welt.length)); } }
            function zelle(x, y) { sorge(y); return welt[y][x]; }
            function neuWelt() {
                welt = []; cam = 0; akt = null; wunsch = null; teilchen = []; flieger = []; texte = [];
                nass = 0; ekel = 0; beben = 0; blitz = 0; ruhe = 0; letzteAkt = -9; jubel = 0; tiefeMax = 0;
                naechsterDia = 6 + Math.floor(Math.random() * 4);
                rob = { x: 4, y: OBEN - 1, px: 4, py: OBEN - 1, blick: 1, wackel: 0, neig: 0, sx: 1, sy: 1 };
                sorge(OBEN + 8);
                /* Der Anfang lockt: gleich unter dem Roboter und links / rechts davon blitzt etwas */
                welt[OBEN][4] = { a: 'erde', 'in': null, f: 0, hp: 0, z: 0.4, w: 0 };
                welt[OBEN + 1][4] = { a: 'erde', 'in': 'k', f: 0, hp: 0, z: 0.7, w: 0 };
                welt[OBEN][2] = { a: 'erde', 'in': 'k', f: 1, hp: 0, z: 0.2, w: 0 };
                welt[OBEN][6] = { a: 'erde', 'in': 'k', f: 3, hp: 0, z: 0.9, w: 0 };
                F.extra.kristalle = 0; F.extra.diamanten = 0; F.extra.bloecke = 0; F.extra.felsen = 0; F.extra.wasser = 0; F.extra.socken = 0; F.extra.tiefe = 0;
            }

            /* ---------- Effekte (Orte in Zellen, damit Drehen des Tablets nichts verschiebt) ---------- */
            function stieb(x, y, farben, n, kraft, opt) {
                var k, w, v;
                opt = opt || {};
                for (k = 0; k < n; k++) {
                    w = Math.random() * 6.283; v = kraft * (0.3 + Math.random() * 0.7);
                    teilchen.push({
                        x: x + (Math.random() - 0.5) * 0.5, y: y + (Math.random() - 0.5) * 0.5, vx: Math.cos(w) * v, vy: Math.sin(w) * v - kraft * (opt.hoch == null ? 0.35 : opt.hoch),
                        g: opt.g == null ? 14 : opt.g, l: (opt.l || 0.45) + Math.random() * 0.35, r: (opt.r || 0.07) * (0.6 + Math.random() * 0.8), f: LB.wahl(farben), rund: !!opt.rund
                    });
                }
                if (teilchen.length > 280) { teilchen.splice(0, teilchen.length - 280); }
            }
            function schirmX(x) { return x0 + x * z; }
            function schirmY(y) { return (y - cam) * z; }
            function sammle(x, y, n, farbe, gross) {
                F.punkt(n);
                stieb(x, y, [farbe[0], '#ffffff'], gross ? 26 : 10, gross ? 6 : 3.6, { g: 2, rund: true, r: 0.06, l: 0.5 });
                texte.push({ x: x, y: y - 0.2, txt: '+' + n, l: 1, f: farbe[0], gross: gross });
                flieger.push({ x: schirmX(x), y: schirmY(y), t: 0, d: 0.5, f: farbe, gross: gross });
            }

            /* Ein Block ist ausgegraben: was war drin? */
            function breche(x, y, zl) {
                var sch = schicht(y - OBEN), mx = x + 0.5, my = y + 0.5, f = FARBEN[zl.f] || FARBEN[0];
                F.extra.bloecke += 1;
                if (zl.a === 'fels') {
                    stieb(mx, my, ['#8d94a6', '#5f6678', '#c4c9d6'], 18, 5.5, { r: 0.09 });
                    LB.ton.spiel('einrasten'); LB.ton.spiel('puff'); beben = Math.max(beben, 0.7); F.extra.felsen += 1;
                } else {
                    stieb(mx, my, [sch.h, sch.d, sch.d], 11, 3.6);
                    LB.ton.spiel('puff');
                }
                switch (zl['in']) {
                case 'k': case 'bonus':
                    F.extra.kristalle += 1; sammle(mx, my, 1, f, false); LB.ton.spiel('schraube'); break;
                case 'kk':
                    F.extra.kristalle += 2; sammle(mx, my, 2, f, false); LB.ton.spiel('zelle'); break;
                case 'dia':
                    F.extra.diamanten += 1; sammle(mx, my, 5, ['#bff6ff', '#1687b8'], true);
                    LB.ton.spiel('stern'); LB.ton.spiel('gut'); beben = 1; blitz = 1; jubel = 1.1; robSvg.setAttribute('class', 'rb rb-jubel');
                    LB.fx.funken(rand.left + schirmX(mx), rand.top + schirmY(my), ['💎', '✨', '⭐'], 14);
                    break;
                case 'wasser':
                    F.extra.wasser += 1; nass = 2.4; zl.w = F.zeit + 2.6; F.bumm();
                    stieb(mx, my, ['#4fc3ff', '#9be2ff', '#1e88e5'], 26, 6.5, { rund: true, r: 0.08, hoch: 0.7 });
                    break;
                case 'socke':
                    F.extra.socken += 1; ekel = 0.7; LB.ton.spiel('troete');
                    stieb(mx, my, ['rgba(140,220,60,.55)', 'rgba(190,240,90,.45)'], 12, 1.4, { rund: true, r: 0.24, g: -2.5, l: 0.9, hoch: 0.2 });
                    texte.push({ x: mx, y: my, txt: '🧦', l: 1.5, f: '#fff', gross: true });
                    if (!sockeGesagt) { sockeGesagt = true; LB.fx.sag('Igitt! Krakels Stinkesocke!', { dauer: 1800 }); }
                    break;
                }
                zl.a = 'leer'; zl['in'] = null;
            }

            /* ---------- Roboter ---------- */
            function starte(r) {
                var zx = rob.x + (r === 'l' ? -1 : (r === 'r' ? 1 : 0)), zy = rob.y + (r === 'u' ? 1 : 0), zl;
                if (r !== 'u') { rob.blick = r === 'l' ? -1 : 1; }
                ruhe = 0; letzteAkt = F.zeit;
                if (zx < 0 || zx >= SP) { rob.wackel = 0.3; LB.ton.spiel('ziel'); return; }      /* Schachtwand: nur ein Wackler */
                zl = zelle(zx, zy);
                if (zl.a === 'leer') { akt = { art: 'geh', zx: zx, zy: zy, t: 0, d: 0.12 }; }
                else { akt = { art: 'grab', zx: zx, zy: zy, t: 0, d: 0.2 * (nass > 0 ? 2.2 : 1), r: r }; }
            }
            function fertig() {
                var a = akt, zl;
                akt = null;
                if (a.art === 'grab') {
                    zl = zelle(a.zx, a.zy);
                    if (zl.a === 'fels') {
                        zl.hp -= 1;
                        if (zl.hp > 0) {         /* Fels haelt noch: Funken und ein Riss mehr */
                            stieb(a.zx + 0.5, a.zy + 0.5, ['#ffe14a', '#ffffff', '#ff9d2e'], 9, 5, { r: 0.04, l: 0.25 });
                            LB.ton.spiel('einrasten'); beben = Math.max(beben, 0.4);
                            return;
                        }
                    }
                    breche(a.zx, a.zy, zl);
                    akt = { art: 'geh', zx: a.zx, zy: a.zy, t: 0, d: 0.1 };
                    return;
                }
                rob.x = a.zx; rob.y = a.zy;
                if (a.art === 'fall' && zelle(rob.x, rob.y + 1).a !== 'leer') {
                    stieb(rob.x + 0.5, rob.y + 0.95, ['#d9c3a0', '#bfa680'], 8, 2.4, { r: 0.05, hoch: 0.1 });
                    LB.ton.spiel('ziel'); beben = Math.max(beben, 0.3); rob.sy = 0.8;
                }
                if (rob.y - (OBEN - 1) > tiefeMax) { tiefeMax = rob.y - (OBEN - 1); F.extra.tiefe = tiefeMax; tiefeEl.textContent = tiefeMax; }
            }

            /* Wohin zeigt der Finger, vom Roboter aus gesehen? (Bildschirm-Punkt im Feld) */
            function richtungBei(x, y) {
                var dx = (x - schirmX(rob.px + 0.5)) / z, dy = (y - schirmY(rob.py + 0.5)) / z;
                if (Math.abs(dx) < 0.5 && dy < 0.5) { return null; }             /* auf dem Roboter oder gerade darueber */
                if (dy > 0.5 && dy >= Math.abs(dx)) { return 'u'; }
                return dx < 0 ? 'l' : 'r';
            }

            function schritt(dt) {
                var k, d, r, t;
                if (nass > 0) {
                    nass -= dt;
                    if (Math.random() < dt * 12) { stieb(rob.px + 0.5, rob.py + 0.4, ['#4fc3ff', '#9be2ff'], 1, 1, { rund: true, r: 0.05, hoch: 0 }); }
                }
                if (ekel > 0) { ekel -= dt; }
                if (jubel > 0) { jubel -= dt; if (jubel <= 0) { robSvg.setAttribute('class', 'rb rb-idle'); } }
                beben = Math.max(0, beben - dt * 3); blitz = Math.max(0, blitz - dt * 2.2);
                rob.wackel = Math.max(0, rob.wackel - dt); rob.sy += (1 - rob.sy) * Math.min(1, dt * 12);
                ruhe += dt;
                /* Finger bleibt liegen: weitergraben, etwas gemaechlicher als schnelles Tippen */
                if (finger && !akt && !wunsch && F.zeit - finger.t > 0.35 && F.zeit - letzteAkt > HALTEN) {
                    r = finger.wisch || richtungBei(finger.x, finger.y);
                    if (r) { wunsch = r; }
                }
                if (!akt) {
                    if (zelle(rob.x, rob.y + 1).a === 'leer') { akt = { art: 'fall', zx: rob.x, zy: rob.y + 1, t: 0, d: 0.085 }; }
                    else if (wunsch && ekel <= 0) { r = wunsch; wunsch = null; starte(r); }
                }
                if (akt) { akt.t += dt; if (akt.t >= akt.d) { fertig(); } }
                /* Ort und Haltung fuer das Bild */
                rob.px = rob.x; rob.py = rob.y; rob.neig = 0; rob.sx = 1;
                if (akt) {
                    t = Math.min(1, akt.t / akt.d);
                    if (akt.art === 'grab') {
                        k = Math.sin(t * Math.PI);
                        rob.px += (akt.zx - rob.x) * k * 0.2; rob.py += (akt.zy - rob.y) * k * 0.16;
                        rob.neig = (akt.zx - rob.x) * k * 16; if (akt.r === 'u') { rob.sx = 1 + k * 0.1; rob.sy = 1 - k * 0.14; }
                    } else { rob.px += (akt.zx - rob.x) * t; rob.py += (akt.zy - rob.y) * t; }
                }
                cam += (Math.max(0, rob.py - sicht * 0.36) - cam) * Math.min(1, dt * 6);
                sorge(Math.ceil(cam + sicht) + 3);
                for (k = teilchen.length - 1; k >= 0; k--) {
                    d = teilchen[k]; d.l -= dt; d.vy += d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt;
                    if (d.l <= 0) { teilchen.splice(k, 1); }
                }
                for (k = texte.length - 1; k >= 0; k--) { d = texte[k]; d.l -= dt; d.y -= dt * 1.1; if (d.l <= 0) { texte.splice(k, 1); } }
                for (k = flieger.length - 1; k >= 0; k--) { d = flieger[k]; d.t += dt; if (d.t >= d.d) { flieger.splice(k, 1); } }
            }

            /* ---------- Malen ---------- */
            function rr(x, y, w, h, r) {
                c.beginPath();
                c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
                c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
                c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
            }
            function gem(cx, cy, r, f, dreh) {
                c.save(); c.translate(cx, cy); c.rotate(dreh);
                c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.62, -r * 0.38); c.lineTo(r * 0.62, r * 0.42); c.lineTo(0, r); c.lineTo(-r * 0.62, r * 0.42); c.lineTo(-r * 0.62, -r * 0.38); c.closePath();
                c.fillStyle = f[0]; c.strokeStyle = f[1]; c.lineWidth = Math.max(2, r * 0.16); c.lineJoin = 'round'; c.fill(); c.stroke();
                c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(0, -r); c.lineTo(-r * 0.62, -r * 0.38); c.lineTo(0, -r * 0.05); c.closePath(); c.fill();
                c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(0, r); c.lineTo(r * 0.62, r * 0.42); c.lineTo(r * 0.62, -r * 0.38); c.lineTo(0, -r * 0.05); c.closePath(); c.fill();
                c.restore();
            }
            function diamant(cx, cy, r, uhr) {
                var g = c.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.1), k;
                g.addColorStop(0, 'rgba(190,245,255,.85)'); g.addColorStop(1, 'rgba(190,245,255,0)');
                c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 2.1, 0, 7); c.fill();
                c.save(); c.translate(cx, cy); c.rotate(uhr * 0.7); c.fillStyle = 'rgba(255,255,255,.35)';
                for (k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.16, -r * 1.8); c.lineTo(-r * 0.16, -r * 1.8); c.closePath(); c.fill(); }
                c.restore();
                c.beginPath(); c.moveTo(cx - r, cy - r * 0.25); c.lineTo(cx - r * 0.55, cy - r * 0.78); c.lineTo(cx + r * 0.55, cy - r * 0.78); c.lineTo(cx + r, cy - r * 0.25); c.lineTo(cx, cy + r * 0.9); c.closePath();
                c.fillStyle = '#d6faff'; c.strokeStyle = '#1687b8'; c.lineWidth = Math.max(3, r * 0.12); c.lineJoin = 'round'; c.fill(); c.stroke();
                c.fillStyle = '#7fe3ff'; c.beginPath(); c.moveTo(cx - r, cy - r * 0.25); c.lineTo(cx + r, cy - r * 0.25); c.lineTo(cx, cy + r * 0.9); c.closePath(); c.fill();
                c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cx - r * 0.35, cy - r * 0.25); c.lineTo(cx + r * 0.35, cy - r * 0.25); c.lineTo(cx, cy + r * 0.9); c.closePath(); c.fill();
                c.lineWidth = 2; c.beginPath(); c.moveTo(cx - r, cy - r * 0.25); c.lineTo(cx + r, cy - r * 0.25); c.stroke();
            }
            function himmel() {
                var u = schirmY(OBEN), o = schirmY(0), g = c.createLinearGradient(0, o, 0, u), k, bx = schirmX(1.3);
                g.addColorStop(0, '#231f5e'); g.addColorStop(0.55, '#7a3f86'); g.addColorStop(1, '#ff9d5c');
                c.fillStyle = g; c.fillRect(0, o - 2, W, u - o + 2);
                c.fillStyle = 'rgba(255,255,255,.8)';
                for (k = 0; k < 14; k++) { c.beginPath(); c.arc(W * ((k * 0.377 + 0.05) % 1), o + z * (0.15 + (k * 0.618 % 1) * 0.9), 1.6 + (k % 3) * 0.6, 0, 7); c.fill(); }
                c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(schirmX(7.2), u, z * 0.55, Math.PI, 0); c.fill();
                c.fillStyle = '#4a2a5e'; c.beginPath(); c.moveTo(0, u); c.quadraticCurveTo(W * 0.2, u - z * 0.7, W * 0.45, u); c.quadraticCurveTo(W * 0.75, u - z * 0.5, W, u - z * 0.15); c.lineTo(W, u); c.closePath(); c.fill();
                /* Foerderturm */
                c.strokeStyle = '#1c1430'; c.lineWidth = Math.max(4, z * 0.07); c.lineJoin = 'round';
                c.beginPath(); c.moveTo(bx - z * 0.5, u); c.lineTo(bx - z * 0.12, u - z * 1.25); c.lineTo(bx + z * 0.12, u - z * 1.25); c.lineTo(bx + z * 0.5, u);
                c.moveTo(bx - z * 0.38, u - z * 0.4); c.lineTo(bx + z * 0.38, u - z * 0.4); c.moveTo(bx - z * 0.25, u - z * 0.85); c.lineTo(bx + z * 0.25, u - z * 0.85); c.stroke();
                c.beginPath(); c.arc(bx, u - z * 1.32, z * 0.2, 0, 7); c.stroke();
                c.fillStyle = '#ffc531'; c.beginPath(); c.arc(bx, u - z * 1.32, z * 0.06, 0, 7); c.fill();
            }
            function block(zl, sx, sy, t) {
                var s = schicht(t), f;
                if (zl.a === 'leer') {
                    c.fillStyle = s.g; c.fillRect(sx, sy, z + 1, z + 1);
                    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(sx + z * (0.2 + zl.z * 0.6), sy + z * (0.25 + (zl.z * 7 % 1) * 0.5), z * 0.07, 0, 7); c.fill();
                    c.beginPath(); c.arc(sx + z * (0.15 + (zl.z * 3 % 1) * 0.7), sy + z * (0.2 + (zl.z * 13 % 1) * 0.6), z * 0.04, 0, 7); c.fill();
                    if (zl.w > F.zeit) {            /* Pfuetze, die versickert */
                        f = Math.min(1, (zl.w - F.zeit) / 2.6);
                        c.fillStyle = 'rgba(79,195,255,' + (0.55 * f) + ')'; c.fillRect(sx, sy + z * (1 - 0.45 * f), z + 1, z * 0.45 * f + 1);
                    }
                    return;
                }
                c.fillStyle = s.d; c.fillRect(sx, sy, z + 1, z + 1);
                c.fillStyle = s.h; rr(sx + 3, sy + 3, z - 6, z - 9, z * 0.13); c.fill();
                c.fillStyle = 'rgba(0,0,0,.15)';
                c.beginPath(); c.arc(sx + z * (0.18 + zl.z * 0.6), sy + z * (0.22 + (zl.z * 7 % 1) * 0.5), z * 0.06, 0, 7); c.fill();
                c.beginPath(); c.arc(sx + z * (0.2 + (zl.z * 3 % 1) * 0.6), sy + z * (0.3 + (zl.z * 13 % 1) * 0.45), z * 0.04, 0, 7); c.fill();
                c.fillStyle = 'rgba(255,255,255,.14)';
                c.beginPath(); c.arc(sx + z * (0.25 + (zl.z * 5 % 1) * 0.5), sy + z * (0.18 + (zl.z * 11 % 1) * 0.3), z * 0.035, 0, 7); c.fill();
                if (t === 0) {
                    c.fillStyle = '#3f9f38'; c.fillRect(sx, sy, z + 1, z * 0.16);
                    c.fillStyle = '#62d154'; c.fillRect(sx, sy, z + 1, z * 0.07);
                }
                if (zl.a === 'fels') {
                    c.fillStyle = '#5f6678'; rr(sx + z * 0.06, sy + z * 0.08, z * 0.88, z * 0.86, z * 0.24); c.fill();
                    c.fillStyle = '#8f96a8'; rr(sx + z * 0.06, sy + z * 0.06, z * 0.88, z * 0.78, z * 0.24); c.fill();
                    c.fillStyle = '#b9bfcc'; rr(sx + z * 0.16, sy + z * 0.13, z * 0.4, z * 0.2, z * 0.1); c.fill();
                    c.strokeStyle = '#2c3140'; c.lineWidth = Math.max(2, z * 0.03); c.lineJoin = 'round'; c.lineCap = 'round';
                    rr(sx + z * 0.06, sy + z * 0.06, z * 0.88, z * 0.86, z * 0.24); c.stroke();
                    if (zl.hp < 3) {
                        c.lineWidth = Math.max(3, z * 0.04);
                        c.beginPath(); c.moveTo(sx + z * 0.5, sy + z * 0.08); c.lineTo(sx + z * 0.42, sy + z * 0.32); c.lineTo(sx + z * 0.58, sy + z * 0.48); c.lineTo(sx + z * 0.47, sy + z * 0.66); c.stroke();
                    }
                    if (zl.hp < 2) {
                        c.beginPath(); c.moveTo(sx + z * 0.1, sy + z * 0.55); c.lineTo(sx + z * 0.3, sy + z * 0.5); c.lineTo(sx + z * 0.42, sy + z * 0.32);
                        c.moveTo(sx + z * 0.58, sy + z * 0.48); c.lineTo(sx + z * 0.78, sy + z * 0.6); c.lineTo(sx + z * 0.9, sy + z * 0.5);
                        c.moveTo(sx + z * 0.47, sy + z * 0.66); c.lineTo(sx + z * 0.55, sy + z * 0.9); c.stroke();
                    }
                } else if (zl['in'] === 'k') {
                    gem(sx + z * 0.5, sy + z * 0.52, z * 0.27, FARBEN[zl.f], (zl.z - 0.5) * 0.9);
                } else if (zl['in'] === 'kk') {
                    gem(sx + z * 0.36, sy + z * 0.56, z * 0.23, FARBEN[zl.f], -0.35);
                    gem(sx + z * 0.66, sy + z * 0.48, z * 0.25, FARBEN[(zl.f + 2) % FARBEN.length], 0.3);
                }
            }
            function funkel(cx, cy, r, a) {
                c.globalAlpha = a; c.fillStyle = '#fff'; c.beginPath();
                c.moveTo(cx, cy - r); c.quadraticCurveTo(cx, cy, cx + r, cy); c.quadraticCurveTo(cx, cy, cx, cy + r); c.quadraticCurveTo(cx, cy, cx - r, cy); c.quadraticCurveTo(cx, cy, cx, cy - r);
                c.fill(); c.globalAlpha = 1;
            }
            function pfeil(cx, cy, r, a) {         /* r = 'l' | 'r' | 'u' */
                var g = z * 0.2;
                c.save(); c.translate(cx, cy); c.rotate(r === 'u' ? Math.PI / 2 : (r === 'l' ? Math.PI : 0)); c.globalAlpha = a;
                c.beginPath(); c.moveTo(g, 0); c.lineTo(-g * 0.7, -g); c.lineTo(-g * 0.2, 0); c.lineTo(-g * 0.7, g); c.closePath();
                c.fillStyle = '#fff'; c.strokeStyle = '#12203a'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
            }
            function mal() {
                var uhr = performance.now() / 1000, x, y, zl, sx, sy, k, d, wx = 0, wy = 0, yA, yE, rx, ry, g, a, t, tf, e;
                sorge(Math.ceil(cam + sicht) + 2);
                if (beben > 0) { wx = (Math.random() - 0.5) * beben * z * 0.14; wy = (Math.random() - 0.5) * beben * z * 0.14; }
                c.setTransform(dpr, 0, 0, dpr, 0, 0);
                c.fillStyle = '#0c0806'; c.fillRect(0, 0, W, H);
                c.save(); c.translate(wx, wy);
                if (cam < OBEN) { himmel(); }
                yA = Math.max(OBEN, Math.floor(cam)); yE = Math.min(welt.length - 1, Math.floor(cam + sicht) + 1);
                for (y = yA; y <= yE; y++) {
                    sy = Math.round(schirmY(y));
                    for (x = 0; x < SP; x++) { block(welt[y][x], Math.round(schirmX(x)), sy, y - OBEN); }
                }
                /* Tiefenmarken am linken Rand */
                c.font = '700 ' + Math.round(z * 0.2) + 'px ' + SCHRIFT; c.textAlign = 'left'; c.textBaseline = 'middle';
                for (y = yA; y <= yE; y++) {
                    t = y - OBEN + 1;
                    if (t % 5 === 0) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(schirmX(0), schirmY(y) - 2, z * 0.16, 4); c.fillText(t + ' m', schirmX(0) + z * 0.2, schirmY(y)); }
                }
                for (y = yA; y <= yE; y++) {
                    for (x = 0; x < SP; x++) { if (welt[y][x]['in'] === 'dia') { diamant(schirmX(x + 0.5), schirmY(y + 0.5), z * 0.34, uhr); } }
                }
                /* Zeigepfeile: vor dem Start und wenn lange nichts passiert */
                if (!akt && (!F.laeuft() || ruhe > 3.5) && !F.tot()) {
                    a = 0.55 + 0.45 * Math.sin(uhr * 5);
                    pfeil(schirmX(rob.x + 0.5), schirmY(rob.y + 1.5), 'u', a);
                    if (rob.x > 0) { pfeil(schirmX(rob.x - 0.5), schirmY(rob.y + 0.5), 'l', a * 0.8); }
                    if (rob.x < SP - 1) { pfeil(schirmX(rob.x + 1.5), schirmY(rob.y + 0.5), 'r', a * 0.8); }
                }
                for (k = 0; k < teilchen.length; k++) {
                    d = teilchen[k]; c.globalAlpha = Math.min(1, d.l * 3); c.fillStyle = d.f;
                    if (d.rund) { c.beginPath(); c.arc(schirmX(d.x), schirmY(d.y), d.r * z, 0, 7); c.fill(); }
                    else { c.fillRect(schirmX(d.x) - d.r * z, schirmY(d.y) - d.r * z, d.r * z * 2, d.r * z * 2); }
                }
                c.globalAlpha = 1;
                c.restore();
                /* Dunkel um den Lichtkreis des Roboters: je tiefer, desto dunkler */
                rx = schirmX(rob.px + 0.5) + wx; ry = schirmY(rob.py + 0.5) + wy;
                tf = LB.klemm((rob.py - (OBEN - 1)) / 4, 0, 1) * 0.72;
                if (tf > 0.01) {
                    g = c.createRadialGradient(rx, ry, z * 1.7, rx, ry, z * 5.5);
                    g.addColorStop(0, 'rgba(6,4,14,0)'); g.addColorStop(1, 'rgba(6,4,14,' + tf + ')');
                    c.fillStyle = g; c.fillRect(0, 0, W, H);
                }
                /* Kristalle blitzen auch im Dunkeln */
                for (y = yA; y <= yE; y++) {
                    for (x = 0; x < SP; x++) {
                        zl = welt[y][x]; e = zl['in'];
                        if (zl.a === 'erde' && (e === 'k' || e === 'kk' || e === 'dia')) {
                            a = Math.sin(uhr * 3 + zl.z * 40);
                            if (a > 0.3) { funkel(schirmX(x + 0.3 + zl.z * 0.4) + wx, schirmY(y + 0.3 + (zl.z * 9 % 1) * 0.3) + wy, z * (e === 'dia' ? 0.26 : 0.15), (a - 0.3) / 0.7); }
                        }
                    }
                }
                c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
                for (k = 0; k < texte.length; k++) {
                    d = texte[k]; c.globalAlpha = Math.min(1, d.l * 2.5);
                    c.font = '900 ' + Math.round(z * (d.gross ? 0.66 : 0.44)) + 'px ' + SCHRIFT;
                    c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(d.txt, schirmX(d.x), schirmY(d.y)); c.fillStyle = d.f; c.fillText(d.txt, schirmX(d.x), schirmY(d.y));
                }
                c.globalAlpha = 1;
                for (k = 0; k < flieger.length; k++) {       /* eingesammelte Kristalle fliegen zum Zaehler oben links */
                    d = flieger[k]; t = d.t / d.d; t = t * t;
                    gem(d.x + (96 - d.x) * t, d.y + (44 - d.y) * t - Math.sin(t * Math.PI) * z * 0.5, z * (d.gross ? 0.3 : 0.18) * (1 - t * 0.4), d.f, t * 5);
                }
                if (blitz > 0) { c.fillStyle = 'rgba(255,255,255,' + (blitz * 0.55) + ')'; c.fillRect(0, 0, W, H); }
                d = rob.neig + (rob.wackel > 0 ? Math.sin(rob.wackel * 40) * 8 : 0) + (ekel > 0 ? Math.sin(ekel * 45) * 7 : 0);
                robEl.style.transform = 'translate(' + (schirmX(rob.px + 0.5) + wx - z * 1.08 * 400 / 530 / 2) + 'px,' + (schirmY(rob.py + 1) + wy - z * 1.06) + 'px) rotate(' + d +
                    'deg) scale(' + rob.sx + ',' + rob.sy + ')';
                robEl.classList.toggle('nass', nass > 0);
            }

            /* ---------- Finger ---------- */
            function ort(e) { return { x: e.clientX - rand.left, y: e.clientY - rand.top }; }
            F.horche(F.feld, 'pointerdown', function (e) {
                e.preventDefault();
                var p = ort(e), r = richtungBei(p.x, p.y);
                finger = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, t: F.zeit, echt: performance.now(), wisch: null, r: r, getan: !!r };
                if (r) { wunsch = r; }
            });
            F.horche(window, 'pointermove', function (e) {
                if (!finger || e.pointerId !== finger.id) { return; }
                var p = ort(e), dx = p.x - finger.x0, dy = p.y - finger.y0, w;
                finger.x = p.x; finger.y = p.y;
                if (!finger.wisch && performance.now() - finger.echt < 450 && dx * dx + dy * dy > z * z * 0.3) {       /* Wischen: mehr als eine halbe Zelle */
                    w = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : (dy > 0 ? 'u' : null);
                    if (w) { finger.wisch = w; if (!finger.getan || w !== finger.r) { wunsch = w; } finger.r = w; finger.getan = true; }
                }
            });
            function lass(e) { if (finger && e.pointerId === finger.id) { finger = null; } }
            F.horche(window, 'pointerup', lass);
            F.horche(window, 'pointercancel', lass);
            F.horche(window, 'keydown', function (e) {
                var r = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'u' }[e.code];
                if (r) { e.preventDefault(); F.los(); wunsch = r; }
            });
            F.horche(window, 'resize', groesse);

            groesse();
            neuWelt();
            /* Fuer tests\t-mine.js: die Simulation von Hand weiterdrehen und hineinsehen */
            spiel.probe = {
                F: F, DAUER: DAUER, ZIEL: ZIEL, SP: SP, OBEN: OBEN, schritt: schritt, mal: mal, neu: neuWelt, zelle: zelle,
                rob: function () { return rob; }, nass: function () { return nass; }, beschaeftigt: function () { return !!akt || !!wunsch; },
                ort: function (x, y) { return { x: rand.left + schirmX(x + 0.5), y: rand.top + schirmY(y + 0.5) }; }
            };
            F.schleife(schritt, mal);
            return function () { spiel.probe = null; F.aufraeumen(); };
        }
    };
    LB.spiele.reg(spiel);
})();
