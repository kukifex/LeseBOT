/* Spass-Spiel "Testgelände" (ohne Lesen, kostet keinen Akku): ein breiter Hof zum Austoben, ohne Ziel und ohne Zeit.
   Der Roboter laeuft dem Finger nach, ein Tipp = Sprung (in der Luft noch ein Salto). Spielzeug: Tröte, Trampolin, Wippe mit Ball,
   Kanone mit Feuerring, Bällebad, grosser roter Knopf (Konfetti-Regen). Teile, die das Kind BESITZT, bringen mehr:
   ruecken-flieger-s = fliegen (Finger hoch ueber dem Kopf halten), fuesse-hightech-a = Turbo-Streifen, haende-ninja-a = Magnetkran.
   Einheiten: 100 = kurze Bildschirmseite; x nach rechts, y nach oben, 0 = Boden. Jede Benutzung zaehlt in F.extra. */
(function () {
    'use strict';
    var LB = window.LB;
    var G = 170, RH = 27, BODEN = 14, LAUF = 50, SPRUNG = 80;        /* Schwerkraft, Roboterhoehe, Bodenstreifen, Lauf- und Sprungtempo */
    var TH = 7, WL = 30, WP = 8, KH = 3;                               /* Trampolinhoehe, halbe Wippe, Hoehe der Wippenachse, Hoehe des Knopfs */
    var DK = '#0e1420', BUNT = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#ec407a', '#29e6ff', '#fb8c00', '#8e24aa'];
    LB.probe = LB.probe || {};                                         /* Griffe fuer die Testseiten (tests\t-gelaende.js) */

    LB.spiele.reg({
        id: 'gelaende', art: 'spass', n: 'Testgelände', bild: '🛝', frei: true,
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'gelaende', dauer: 0, ziel: 0, zeichen: '⭐' });
            var hatJet = LB.belohnung.hat('ruecken-flieger-s'), hatTurbo = LB.belohnung.hat('fuesse-hightech-a'), hatKran = LB.belohnung.hat('haende-ninja-a');
            var fb = (S.robot && S.robot.farben) || {}, K3 = fb.c3 || '#29e6ff';
            F.feld.innerHTML = '<div class="gl-himmel"></div><canvas class="gl-hinten"></canvas><div class="gl-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) +
                '</div><canvas class="gl-vorn"></canvas>';
            var cvH = LB.q('.gl-hinten', F.feld), cvV = LB.q('.gl-vorn', F.feld), ch = cvH.getContext('2d'), cf = cvV.getContext('2d');
            var rob = LB.q('.gl-rob', F.feld), robSvg = rob.firstChild;
            var W = 0, H = 0, dpr = 1, s = 8, sichtB = 144, sichtH = 86, camX = 0, uhr = 0, finger = null, tonT = -9, regen = 0;
            var rnd = LB.zufall(4711), i, x;
            var r = { x: 24, y: 0, vx: 0, vy: 0, boden: true, auf: null, modus: 'frei', richt: 1, zielX: null, dreh: 0, gr: 1, quetsch: 0, salto: 0, doppel: false,
                sprit: 3.5, flug: false, flugT: -9, turbo: 0, jubel: 0, t: 0, ruhe: 0, pose: 'rb-idle' };
            var teilchen = [], hallen = [], lampen = [];

            /* ---------- Die Welt: Spielzeug der Reihe nach ---------- */
            var troete = { x: 62, t: 0, scharf: true };
            var tramp = { x: 112, dehn: 0 };
            var wippe = { x: 196, t: 1, wucht: 0, ball: { seite: 1, ruht: true, y: 0, vy: 0, dreh: 0 } };
            var kanone = { x: 276, bereit: true, t: 0, w: 0.87, mx: 0, my: 0, vx: 0, vy: 0 };
            var ring = { x: 0, y: 58, blitz: 0 };
            var bad = { x0: 0, x1: 0, drin: false, wucht: 0, baelle: [] };
            var knopf = { x: 0, scharf: true, druck: 0 };
            var turbo = null, kran = null, weltB = 0;
            (function () {
                var k, tA;
                /* Kanone: so schiessen, dass die Mitte des Roboters am hoechsten Punkt durch den Ring fliegt */
                for (k = 0; k < 4; k++) {
                    kanone.mx = kanone.x - 2 + Math.cos(kanone.w) * 20; kanone.my = 6 + Math.sin(kanone.w) * 20; ring.x = kanone.x + 72;
                    kanone.vy = Math.sqrt(2 * G * (ring.y - kanone.my)); tA = kanone.vy / G; kanone.vx = (ring.x - kanone.mx) / tA;
                    kanone.w = Math.atan2(kanone.vy, kanone.vx);
                }
                tA = (kanone.vy + Math.sqrt(kanone.vy * kanone.vy + 2 * G * (kanone.my - RH / 2))) / G;      /* Flugzeit bis zum Boden */
                x = kanone.mx + kanone.vx * tA;                                                              /* dort landet er: mitten im Baellebad */
                bad.x0 = x - 34; bad.x1 = x + 34;
                knopf.x = bad.x1 + 38; x = knopf.x + 34;
                if (hatTurbo) { turbo = { x0: x, x1: x + 100, drin: false }; x += 128; }
                if (hatKran) { kran = { x0: x + 14, x1: x + 104, wx: x + 60, my: 0, h: 62, phase: '', ziel: 0, scharf: true }; kran.my = kran.h - 7; x += 132; }
                weltB = x + 20;
            })();
            for (i = 0; i < 84; i++) {
                x = bad.x0 + 3 + (i % 28 + 0.5) * (bad.x1 - bad.x0 - 6) / 28 + (rnd() - 0.5) * 1.2;
                bad.baelle.push({ hx: x, hy: 2.4 + Math.floor(i / 28) * 2.7 + rnd() * 0.8, x: x, y: 0, vx: 0, vy: 0, f: BUNT[Math.floor(rnd() * BUNT.length)], vorn: i >= 28, ruhe: 0 });
            }
            bad.baelle.forEach(function (b) { b.y = b.hy; });
            for (i = 0; i < 40; i++) { hallen.push({ x: i * 24 + rnd() * 10, b: 12 + rnd() * 12, h: 10 + rnd() * 22, art: Math.floor(rnd() * 3), l: rnd() }); }
            for (x = 20; x < weltB; x += 46) { lampen.push(x); }
            ['troete', 'trampolin', 'wippe', 'kanone', 'ring', 'baelle', 'knopf', 'turbo', 'kran', 'flug', 'spruenge', 'spielzeug'].forEach(function (k) { F.extra[k] = 0; });
            F.extra.hatFlug = hatJet; F.extra.hatTurbo = hatTurbo; F.extra.hatKran = hatKran;

            function zaehl(was) { F.extra[was] += 1; F.extra.spielzeug += 1; F.punkt(1); }
            function ton(name, abstand) { if (uhr - tonT >= (abstand || 0)) { tonT = uhr; LB.ton.spiel(name); } }
            function wippeH(px) { return WP - (px - wippe.x) / WL * wippe.t * WP; }
            function imBad(px) { return px > bad.x0 + 2 && px < bad.x1 - 2; }

            function groesse() {
                var q = F.feld.getBoundingClientRect();
                W = q.width; H = q.height; dpr = Math.min(2, window.devicePixelRatio || 1);
                [cvH, cvV].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
                s = Math.max(1, Math.min(W, H) / 100); sichtB = W / s; sichtH = H / s - BODEN;
                rob.style.height = (RH * s) + 'px'; rob.style.width = (RH * s * 400 / 530) + 'px';
                if (kran) { kran.h = Math.min(62, sichtH - 14); if (!kran.phase) { kran.my = kran.h - 7; } }
            }

            /* ---------- Effekte ---------- */
            function stieb(px, py, farbe, n, kraft, o) {
                var k, w, v;
                o = o || {};
                for (k = 0; k < n; k++) {
                    w = o.hoch ? Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * Math.PI * 2; v = (0.3 + Math.random() * 0.7) * kraft;
                    teilchen.push({ x: px + (Math.random() - 0.5) * (o.breit || 0), y: py, vx: Math.cos(w) * v, vy: Math.sin(w) * v, l: (o.dauer || 0.6) * (0.6 + Math.random() * 0.6), l0: o.dauer || 0.6,
                        f: Array.isArray(farbe) ? farbe[k % farbe.length] : farbe, r: (o.gr || 0.7) * (0.5 + Math.random()), a: o.a || 'kreis', g: o.g == null ? 0.5 : o.g, h: !!o.hinten, t: o.t, w: Math.random() * 7 });
                }
            }
            function staub(px, py, n) { stieb(px, py + 0.5, 'rgba(210,220,255,.7)', n, 16, { hoch: true, gr: 1.1, dauer: 0.45, g: 0.1, breit: 8 }); }
            function freu() { r.jubel = 1.1; }

            /* ---------- Spielzeug ---------- */
            function troeten() {
                troete.t = 1; zaehl('troete'); LB.ton.spiel('troete');
                stieb(troete.x + 8, 14, '#fff', 3, 26, { a: 'text', t: '🎵', gr: 3.2, dauer: 1.1, g: -0.12 });
                if (r.modus === 'frei' && r.boden) { r.vy = 34; r.boden = false; r.auf = null; }      /* er erschrickt und hopst */
            }
            function druecken() {
                knopf.druck = 1; regen = 2.4; zaehl('knopf'); freu();
                LB.ton.spiel('jubel'); LB.fx.konfetti(); LB.fx.ruettel(F.wurzel);
                stieb(knopf.x, KH + 2, BUNT, 40, 70, { hoch: true, a: 'konf', gr: 1.1, dauer: 1.6, g: 0.6 });
            }
            function hops(wucht) {
                var v = finger ? Math.min(140, wucht * 1.1 + 14) : wucht * 0.92;
                r.vy = Math.max(76, v); r.boden = false; r.auf = null; r.doppel = false; tramp.dehn = 1; zaehl('trampolin');
                ton(r.vy > 118 ? 'turbo' : 'ziel', 0.05);
                stieb(r.x, TH + 1, ['#fff', K3, '#ffe14a'], r.vy > 118 ? 14 : 7, 30, { hoch: true, a: 'stern', gr: 1, dauer: 0.5 });
            }
            function platsch(kraft) {
                var k, b, d;
                zaehl('baelle'); LB.ton.spiel('puff'); ton('schraube', 0);
                for (k = 0; k < bad.baelle.length; k++) {
                    b = bad.baelle[k]; d = Math.abs(b.hx - r.x);
                    if (d < 30) { b.vy = (0.35 + Math.random() * 0.75) * kraft * (1 - d / 34); b.vx = (b.hx - r.x) * (0.4 + Math.random()) * 1.3; }
                }
            }
            function spielzeug(dt) {
                var seite, zielT, b, k, d, hEnde, frei = r.modus === 'frei', dx;
                /* Troete: wer vorbeikommt, loest sie aus */
                if (troete.t > 0) { troete.t -= dt * 1.6; }
                dx = Math.abs(r.x - troete.x);
                if (frei && troete.scharf && dx < 6 && r.y < 16) { troete.scharf = false; troeten(); } else if (dx > 13) { troete.scharf = true; }
                if (tramp.dehn > 0) { tramp.dehn -= dt * 3.2; }
                /* Wippe: seine Seite geht nach unten; liegt der Ball auf der anderen Seite, fliegt der Ball */
                b = wippe.ball;
                seite = frei && r.auf === wippe && Math.abs(r.x - wippe.x) > 3 ? (r.x > wippe.x ? 1 : -1) : 0;
                if (seite && b.ruht && seite !== b.seite && wippe.t * b.seite > 0.2) {
                    b.ruht = false; b.vy = 64 + Math.min(80, wippe.wucht * 0.8); b.y = WP + 4.2; zaehl('wippe'); freu();
                    LB.ton.spiel('turbo'); stieb(wippe.x + b.seite * (WL - 5), 6, ['#fff', '#7dff5a'], 12, 36, { hoch: true, a: 'stern', gr: 1 });
                }
                wippe.wucht = 0;
                zielT = seite || (b.ruht ? b.seite : (wippe.t >= 0 ? 1 : -1));
                wippe.t += LB.klemm(zielT - wippe.t, -9 * dt, 9 * dt);
                hEnde = wippeH(wippe.x + b.seite * (WL - 5)) + 4.2;
                if (b.ruht) { b.y = hEnde; }
                else {
                    b.vy -= G * dt; b.y += b.vy * dt; b.dreh += dt * 9;
                    if (b.vy < 0 && b.y <= hEnde) { b.y = hEnde; b.ruht = true; ton('klick', 0); staub(wippe.x + b.seite * (WL - 5), 0, 5); }
                }
                /* Kanone */
                if (kanone.t > 0) { kanone.t -= dt * 2.2; }
                dx = Math.abs(r.x - kanone.x);
                if (frei && kanone.bereit && r.boden && r.y < 1 && dx < 7 && r.richt > 0) {      /* nur von links: nach links kommt er zu Fuss an ihr vorbei */
                    kanone.bereit = false; r.modus = 'kanone'; r.t = 0; r.vx = r.vy = 0; r.sx0 = r.x; LB.ton.spiel('greifer');
                } else if (frei && dx > 26) { kanone.bereit = true; }
                if (ring.blitz > 0) { ring.blitz -= dt * 2; }
                /* Baellebad */
                d = frei && imBad(r.x) && r.y < 7;
                if (d && !bad.drin) { platsch(Math.max(42, Math.min(125, bad.wucht))); }
                bad.drin = d; bad.wucht = 0;
                for (k = 0; k < bad.baelle.length; k++) {
                    b = bad.baelle[k];
                    if (d && r.boden && Math.abs(r.vx) > 8 && Math.abs(b.x - r.x) < 8 && b.y <= b.hy + 0.2 && Math.random() < dt * 7) { b.vy = 16 + Math.random() * 24; b.vx = (Math.random() - 0.5) * 22; ton('schraube', 0.22); }
                    if (b.y > b.hy || b.vy > 0) { b.vy -= G * dt; b.y += b.vy * dt; if (b.y <= b.hy) { b.y = b.hy; b.vy = b.vy < -30 ? -b.vy * 0.3 : 0; } }
                    b.vx += (b.hx - b.x) * 26 * dt; b.vx *= Math.pow(0.02, dt); b.x += b.vx * dt;
                }
                /* Roter Knopf: draufsteigen oder draufspringen */
                if (knopf.druck > 0) { knopf.druck -= dt * 1.2; }
                dx = Math.abs(r.x - knopf.x);
                if (frei && knopf.scharf && r.auf === knopf) { knopf.scharf = false; druecken(); } else if (r.auf !== knopf && (dx > 9 || r.y > KH + 3)) { knopf.scharf = true; }
                if (regen > 0) {
                    regen -= dt;
                    for (k = 0; k < Math.ceil(dt * 150); k++) {
                        teilchen.push({ x: camX + Math.random() * sichtB, y: sichtH + 2 + Math.random() * 6, vx: (Math.random() - 0.5) * 16, vy: -(26 + Math.random() * 30), l: 3.4, l0: 3.4, f: BUNT[Math.floor(Math.random() * BUNT.length)],
                            r: 0.8 + Math.random() * 0.9, a: 'konf', g: 0.04, h: false, w: Math.random() * 7 });
                    }
                }
                /* Turbo-Streifen */
                if (turbo) {
                    d = frei && r.boden && r.y < 1 && r.x > turbo.x0 && r.x < turbo.x1;
                    if (d) { if (!turbo.drin) { zaehl('turbo'); LB.ton.spiel('turbo'); } r.turbo = 0.5; }
                    turbo.drin = d;
                }
                /* Magnetkran */
                if (kran) { kranSchritt(dt); }
            }
            function kranSchritt(dt) {
                var k = kran, oben = k.h - 7, kopf;
                if (!k.phase) {
                    if (r.modus === 'frei' && k.scharf && r.boden && r.y < 1 && r.x > k.x0 && r.x < k.x1) {
                        k.scharf = false; k.phase = 'hin'; r.modus = 'kran'; r.vx = r.vy = 0; r.zielX = null;
                        k.ziel = r.richt >= 0 ? k.x1 + 14 : k.x0 - 14; LB.ton.spiel('greifer');
                    } else {
                        if (r.modus === 'frei' && (r.x < k.x0 - 4 || r.x > k.x1 + 4)) { k.scharf = true; }
                        k.my += LB.klemm(oben - k.my, -70 * dt, 70 * dt);
                    }
                    return;
                }
                if (k.phase === 'hin') {
                    kopf = r.y + RH - 1;
                    k.wx += LB.klemm(r.x - k.wx, -170 * dt, 170 * dt); k.my += LB.klemm(kopf - k.my, -95 * dt, 95 * dt);
                    if (Math.abs(k.wx - r.x) < 0.5 && Math.abs(k.my - kopf) < 0.5) {
                        k.phase = 'heben'; r.boden = false; r.auf = null; zaehl('kran'); LB.ton.spiel('einrasten');
                        stieb(r.x, kopf, ['#fff', '#ffe14a', K3], 14, 34, { a: 'stern', gr: 1, dauer: 0.45, g: 0 });
                    }
                } else if (k.phase === 'heben') {
                    r.y += 46 * dt; k.my = r.y + RH - 1;
                    if (k.my >= oben - 6) { k.phase = 'fahren'; ton('turbo', 0); }
                } else if (k.phase === 'fahren') {
                    k.wx += LB.klemm(k.ziel - k.wx, -62 * dt, 62 * dt); r.x = k.wx; r.dreh = Math.sin(uhr * 5) * 9;
                    if (Math.random() < dt * 8) { stieb(r.x, r.y + RH, ['#ffe14a', '#fff'], 1, 18, { a: 'stern', gr: 0.8, dauer: 0.35, g: 0 }); }
                    if (Math.abs(k.ziel - k.wx) < 0.5) {
                        k.phase = ''; r.modus = 'frei'; r.boden = false; r.auf = null; r.vy = 0; r.dreh = 0; r.richt = k.ziel > (k.x0 + k.x1) / 2 ? 1 : -1; LB.ton.spiel('klick');
                    }
                }
            }
            /* Tipp direkt auf Troete oder Knopf: geht sofort los */
            function tippSpielzeug(tx, ty) {
                if (Math.abs(tx - (troete.x + 2)) < 11 && ty > 2 && ty < 24) { troeten(); return true; }
                if (Math.abs(tx - knopf.x) < 10 && ty > -6 && ty < 12) { druecken(); return true; }
                return false;
            }

            /* ---------- Der Roboter ---------- */
            function stand(px, yAlt, stufe) {
                var h = 0, auf = null, hw;
                if (Math.abs(px - wippe.x) <= WL) { hw = wippeH(px); if (hw <= yAlt + stufe && hw > h) { h = hw; auf = wippe; } }
                if (Math.abs(px - tramp.x) <= 15 && TH <= yAlt + stufe && TH > h) { h = TH; auf = tramp; }
                if (Math.abs(px - knopf.x) <= 7 && KH <= yAlt + stufe && KH > h) { h = KH; auf = knopf; }
                return { h: h, auf: auf };
            }
            function lande(st, wucht) {
                r.y = st.h;
                if (st.auf === tramp) { return hops(wucht); }
                r.boden = true; r.auf = st.auf; r.vy = 0; r.doppel = false; r.salto = 0; r.dreh = 0; r.quetsch = Math.min(1, wucht / 90);
                if (st.auf === wippe) { wippe.wucht = wucht; }
                if (imBad(r.x)) { bad.wucht = wucht; }
                else if (wucht > 30) { staub(r.x, r.y, wucht > 95 ? 16 : 7); ton(wucht > 95 ? 'bumm' : 'klick', 0); if (wucht > 95) { LB.fx.ruettel(F.wurzel); } }
            }
            function sprung() {
                if (r.modus !== 'frei') { return; }
                if (r.boden) {
                    r.vy = SPRUNG; r.boden = false; r.auf = null; F.extra.spruenge += 1; ton('ziel', 0); staub(r.x, r.y, 5);
                } else if (!r.doppel) {
                    r.doppel = true; r.vy = Math.max(r.vy, SPRUNG * 0.82); r.salto = 1; F.extra.spruenge += 1; ton('schraube', 0);
                    stieb(r.x, r.y + RH / 2, ['#fff', K3], 8, 28, { a: 'stern', gr: 0.9, dauer: 0.4, g: 0 });
                }
            }
            function frei(dt) {
                var ziel = finger ? camX + finger.sx / s : r.zielX, wunsch = 0, tempo = LAUF, yAlt = r.y, st, dx, hoch, a;
                if (ziel != null) { dx = ziel - r.x; if (Math.abs(dx) > 2.5) { wunsch = dx > 0 ? 1 : -1; } else if (!finger) { r.zielX = null; } }
                if (wunsch) { r.richt = wunsch; }
                if (imBad(r.x) && r.y < 3) { tempo *= 0.62; }
                a = r.boden ? 420 : 250;
                if (r.turbo > 0) { r.turbo -= dt; tempo = 150; a = 900; wunsch = r.richt; if (r.boden) { stieb(r.x - r.richt * 6, 1, ['#ffe14a', '#ff9d2e', K3], 2, 26, { hoch: true, gr: 0.8, dauer: 0.35, hinten: true }); } }
                r.vx += LB.klemm(wunsch * tempo - r.vx, -a * dt, a * dt);
                /* Fliegen: Finger hoch ueber dem Kopf halten (nur mit dem Fluegel-Teil) */
                r.flug = false;
                if (hatJet && finger && uhr - finger.t0 > 0.16) {
                    hoch = (H - finger.sy) / s - BODEN;
                    if (r.sprit > 0 && hoch > r.y + RH + 4) {
                        r.flug = true; r.sprit -= dt;
                        if (r.boden) { r.boden = false; r.auf = null; }
                        if (uhr - r.flugT > 0.6) { zaehl('flug'); LB.ton.spiel('turbo'); }
                        r.flugT = uhr; r.vy = Math.min(60, r.vy + (G + 250) * dt);
                        stieb(r.x, r.y + 3, ['#ff9d2e', '#ffe14a', '#fff'], 2, 14, { gr: 1.3, dauer: 0.35, g: 1.2, hinten: true, breit: 5 });
                    }
                }
                if (r.boden && r.sprit < 3.5) { r.sprit = Math.min(3.5, r.sprit + dt * 2.2); }
                r.ruhe = r.boden && Math.abs(r.vx) < 1 && !finger ? r.ruhe + dt : 0;
                /* aufs Trampolin laufen = hinaufhopsen */
                if (r.boden && r.y < 1 && Math.abs(r.x - tramp.x) < 13) { r.vy = 58; r.boden = false; r.auf = null; }
                if (!r.boden) { r.vy -= G * dt; r.y += r.vy * dt; }
                r.x += r.vx * dt;
                if (r.x < 8) { r.x = 8; if (r.vx < -90) { r.vx = 60; ton('bumm', 0); staub(r.x - 4, 6, 8); } else { r.vx = 0; } }
                if (r.x > weltB - 8) { r.x = weltB - 8; if (r.vx > 90) { r.vx = -60; r.richt = -1; r.turbo = 0; r.zielX = null; ton('bumm', 0); staub(r.x + 4, 6, 8); } else { r.vx = 0; } }
                if (r.y > sichtH - RH - 3) { r.y = sichtH - RH - 3; if (r.vy > 0) { r.vy = 0; } }
                st = stand(r.x, yAlt, r.boden ? 3.2 : 0.05);
                if (r.boden) {
                    if (st.h < r.y - 3.5) { r.boden = false; r.auf = null; r.vy = 0; }                /* ueber die Kante gelaufen */
                    else { r.y = st.h; r.auf = st.auf; }
                } else if (r.vy <= 0 && r.y <= st.h) { lande(st, -r.vy); }
                if (r.salto > 0) { r.salto -= dt * 2.2; r.dreh = r.salto > 0 ? (1 - r.salto) * 360 * r.richt : 0; }
            }
            function schritt(dt) {
                var k, d, t, ziel;
                uhr += dt;
                if (r.quetsch > 0) { r.quetsch -= dt * 6; } if (r.jubel > 0) { r.jubel -= dt; }
                if (r.modus === 'frei') { frei(dt); }
                else if (r.modus === 'kanone') {                      /* hineinklettern, Lunte, Bumm */
                    r.t += dt; t = Math.min(1, r.t / 0.35);
                    r.x = r.sx0 + (kanone.x - 2 - r.sx0) * t; r.y = 4 * t; r.gr = 1 - 0.85 * t;
                    if (r.t > 0.35) { r.gr = 0; if (Math.random() < dt * 30) { stieb(kanone.x - 9, 9, ['#ffe14a', '#ff9d2e', '#fff'], 1, 18, { gr: 0.7, dauer: 0.3 }); } }
                    if (r.t >= 1.1) {
                        r.modus = 'schuss'; r.gr = 1; r.x = kanone.mx; r.y = kanone.my - RH / 2; r.vx = kanone.vx; r.vy = kanone.vy; r.boden = false; r.auf = null; r.richt = 1;
                        kanone.t = 1; zaehl('kanone'); LB.ton.spiel('bumm'); LB.fx.ruettel(F.wurzel);
                        stieb(kanone.mx, kanone.my, ['rgba(255,255,255,.8)', 'rgba(200,205,225,.8)', '#ffe14a'], 26, 40, { gr: 2.2, dauer: 0.7, g: -0.05 });
                    }
                } else if (r.modus === 'schuss') {                    /* Flug durch den Ring, ohne Steuern */
                    d = r.x; r.vy -= G * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.dreh += 520 * dt;
                    if (Math.random() < dt * 40) { stieb(r.x, r.y + RH / 2, ['#fff', '#ffe14a', K3], 1, 8, { a: 'stern', gr: 0.9, dauer: 0.5, g: 0, hinten: true }); }
                    if (d < ring.x && r.x >= ring.x && Math.abs(r.y + RH / 2 - ring.y) < 12) {
                        ring.blitz = 1; zaehl('ring'); LB.ton.spiel('stern');
                        stieb(ring.x, ring.y, ['#ffe14a', '#ff9d2e', '#fff'], 30, 55, { a: 'stern', gr: 1.2, dauer: 0.7, g: 0.2 });
                    }
                    if (r.y <= 0 && r.vy < 0) {
                        k = -r.vy; r.modus = 'frei'; r.vx *= 0.25; r.zielX = null;
                        lande({ h: 0, auf: null }, k); freu();
                    }
                }
                spielzeug(dt);
                for (k = teilchen.length - 1; k >= 0; k--) {
                    d = teilchen[k]; d.l -= dt; d.vy -= G * d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.w += dt * 6;
                    if (d.a === 'konf' && d.vy < -34) { d.vy = -34; }
                    if (d.l <= 0 || d.y < -2) { teilchen.splice(k, 1); }
                }
                if (teilchen.length > 700) { teilchen.splice(0, teilchen.length - 700); }
                ziel = LB.klemm(r.x - sichtB / 2 + r.richt * 8, 0, Math.max(0, weltB - sichtB));
                camX += (ziel - camX) * Math.min(1, dt * 5);
            }

            /* ---------- Malen ---------- */
            function welt(c, faktor) { var f = faktor == null ? 1 : faktor; c.setTransform(dpr * s, 0, 0, -dpr * s, -camX * f * s * dpr, (H - BODEN * s) * dpr); }
            function pixel(c) { c.setTransform(dpr, 0, 0, dpr, 0, 0); }
            function kasten(c, px, py, b, h, fuell, rand) { c.beginPath(); c.rect(px, py, b, h); if (fuell) { c.fillStyle = fuell; c.fill(); } if (rand) { c.lineWidth = 0.4; c.strokeStyle = rand; c.stroke(); } }
            function kreis(c, px, py, rad, fuell, rand, breit) { c.beginPath(); c.arc(px, py, rad, 0, 7); if (fuell) { c.fillStyle = fuell; c.fill(); } if (rand) { c.lineWidth = breit || 0.4; c.strokeStyle = rand; c.stroke(); } }
            function zug(c, p, farbe, breit, zu, fuell) {
                var k; c.beginPath(); for (k = 0; k < p.length; k += 2) { if (k) { c.lineTo(p[k], p[k + 1]); } else { c.moveTo(p[k], p[k + 1]); } }
                if (zu) { c.closePath(); } if (fuell) { c.fillStyle = fuell; c.fill(); }
                if (farbe) { c.lineWidth = breit || 0.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = farbe; c.stroke(); }
            }
            function da(x0, x1) { return x1 > camX - 30 && x0 < camX + sichtB + 30; }
            function text(c, t, px, py, hoehe, farbe, rand) {
                pixel(c); c.font = '900 ' + Math.round(hoehe * s) + 'px "Avenir Next Condensed", "Arial Narrow", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
                if (rand) { c.lineWidth = hoehe * s * 0.16; c.lineJoin = 'round'; c.strokeStyle = rand; c.strokeText(t, (px - camX) * s, H - (BODEN + py) * s); }
                c.fillStyle = farbe; c.fillText(t, (px - camX) * s, H - (BODEN + py) * s); welt(c);
            }
            function malTeilchen(c, hinten) {
                var k, d, a;
                for (k = 0; k < teilchen.length; k++) {
                    d = teilchen[k]; if (d.h !== hinten) { continue; }
                    a = Math.max(0, Math.min(1, d.l / d.l0 * 2)); c.globalAlpha = a;
                    if (d.a === 'text') { c.globalAlpha = a; text(c, d.t, d.x, d.y, d.r, '#fff'); }
                    else if (d.a === 'konf') { c.save(); c.translate(d.x, d.y); c.rotate(d.w); c.fillStyle = d.f; c.fillRect(-d.r * 0.5, -d.r * 0.9 * Math.abs(Math.cos(d.w * 1.7)), d.r, d.r * 1.8 * Math.abs(Math.cos(d.w * 1.7)) + 0.2); c.restore(); }
                    else if (d.a === 'stern') {
                        c.fillStyle = d.f; c.beginPath(); c.moveTo(d.x, d.y + d.r * 1.6); c.quadraticCurveTo(d.x, d.y, d.x + d.r * 1.6, d.y); c.quadraticCurveTo(d.x, d.y, d.x, d.y - d.r * 1.6);
                        c.quadraticCurveTo(d.x, d.y, d.x - d.r * 1.6, d.y); c.quadraticCurveTo(d.x, d.y, d.x, d.y + d.r * 1.6); c.fill();
                    } else { c.fillStyle = d.f; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); }
                }
                c.globalAlpha = 1;
            }
            function malBall(c, b) {
                kreis(c, b.x, b.y, 2.5, b.f, DK, 0.35);
                c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(b.x - 0.8, b.y + 0.9, 0.8, 0, 7); c.fill();
            }
            function malHinten() {
                var c = ch, k, d, px, w, a, b, hE, m;
                pixel(c); c.clearRect(0, 0, W, H);
                /* ferne Hallen und Tuerme, naehere Lampen */
                welt(c, 0.16);
                for (k = 0; k < hallen.length; k++) {
                    d = hallen[k]; if (d.x + d.b < camX * 0.16 - 5 || d.x > camX * 0.16 + sichtB + 5) { continue; }
                    c.fillStyle = '#1b2052';
                    if (d.art === 0) { c.beginPath(); c.moveTo(d.x, 0); c.lineTo(d.x, d.h * 0.6); c.quadraticCurveTo(d.x + d.b / 2, d.h * 1.1, d.x + d.b, d.h * 0.6); c.lineTo(d.x + d.b, 0); c.fill(); }
                    else if (d.art === 1) { c.fillRect(d.x + d.b * 0.4, 0, d.b * 0.2, d.h * 1.5); c.fillRect(d.x + d.b * 0.25, d.h * 1.5, d.b * 0.5, 3); c.fillStyle = Math.sin(uhr * 3 + d.l * 9) > 0 ? '#ff5a3c' : '#5a2030'; c.fillRect(d.x + d.b * 0.46, d.h * 1.5 + 3, d.b * 0.08, 1.2); }
                    else { c.fillRect(d.x, 0, d.b, d.h); c.fillStyle = 'rgba(255,220,120,.5)'; for (a = 0; a < 3; a++) { c.fillRect(d.x + 2 + a * d.b * 0.3, d.h * 0.55, d.b * 0.16, 1.6); } }
                }
                welt(c, 0.5);
                for (k = 0; k < lampen.length; k++) {
                    px = lampen[k]; if (px < camX * 0.5 - 20 || px > camX * 0.5 + sichtB + 20) { continue; }
                    c.fillStyle = '#262f66'; c.fillRect(px - 0.5, 0, 1, 30); c.fillRect(px - 0.5, 29, 6, 1);
                    c.fillStyle = 'rgba(255,230,150,.9)'; c.fillRect(px + 3.5, 28, 2.5, 1);
                    c.fillStyle = 'rgba(255,230,150,.07)'; c.beginPath(); c.moveTo(px + 4.7, 28); c.lineTo(px + 14, 0); c.lineTo(px - 5, 0); c.fill();
                }
                c.fillStyle = '#20285a'; c.fillRect(camX * 0.5 - 5, 0, sichtB + 10, 5.5);
                for (px = Math.floor(camX * 0.5 / 4) * 4; px < camX * 0.5 + sichtB + 4; px += 4) { c.fillStyle = '#2b3470'; c.fillRect(px, 0, 0.6, 7.5); }
                /* Boden */
                welt(c);
                m = c.createLinearGradient(0, 0, 0, -BODEN); m.addColorStop(0, '#2a3354'); m.addColorStop(1, '#10162a');
                c.fillStyle = m; c.fillRect(camX - 2, -BODEN - 1, sichtB + 4, BODEN + 1);
                c.fillStyle = '#5d7fd6'; c.fillRect(camX - 2, -0.5, sichtB + 4, 0.5);
                c.fillStyle = 'rgba(255,197,49,.55)';
                for (px = Math.floor(camX / 14) * 14; px < camX + sichtB + 14; px += 14) { c.fillRect(px, -7.4, 6, 0.9); }
                /* Reifenstapel an beiden Enden */
                [0, weltB].forEach(function (e, n) {
                    if (!da(e - 8, e + 8)) { return; }
                    for (a = 0; a < 5; a++) { kreis(c, e + (n ? 3 : -3) + (a % 2 ? 1.4 : -1.4) * (n ? -1 : 1), 3 + a * 5.2, 3.6, '#1a2032', DK, 0.4); kreis(c, e + (n ? 3 : -3) + (a % 2 ? 1.4 : -1.4) * (n ? -1 : 1), 3 + a * 5.2, 1.4, '#3a4660'); }
                });
                /* Schatten des Roboters */
                if (r.gr > 0.5) { a = Math.max(0.15, 1 - (r.y - stand(r.x, r.y, 0).h) / 60); c.fillStyle = 'rgba(0,0,0,' + (0.35 * a).toFixed(2) + ')'; c.beginPath(); c.ellipse(r.x, stand(r.x, r.y, 0).h - 0.6, 9 * a, 1.5 * a, 0, 0, 7); c.fill(); }
                /* Troete */
                if (da(troete.x - 10, troete.x + 30)) {
                    w = 1 + Math.max(0, troete.t) * 0.28 * Math.abs(Math.sin(troete.t * 16));
                    kasten(c, troete.x - 0.7, 0, 1.4, 13, '#9aa7b8', DK); kasten(c, troete.x - 3, 0, 6, 1.4, '#59617a', DK);
                    c.save(); c.translate(troete.x, 13.5); c.rotate(0.22); c.scale(w, w);
                    kreis(c, -6, 0, 3, '#e53935', DK); kreis(c, -6.8, 0.9, 0.9, 'rgba(255,255,255,.5)');
                    zug(c, [-3.5, -1.1, -3.5, 1.1, 7, 6, 7, -6], DK, 0.4, true, '#ffc531'); zug(c, [-3.5, 0, 7, 3.2], 'rgba(255,255,255,.45)', 0.7);
                    c.beginPath(); c.ellipse(7, 0, 1.9, 6.2, 0, 0, 7); c.fillStyle = '#c98a00'; c.fill(); c.lineWidth = 0.4; c.strokeStyle = DK; c.stroke();
                    c.restore();
                    if (troete.t > 0) { for (a = 0; a < 3; a++) { b = (1 - troete.t) * 22 + a * 5; c.globalAlpha = Math.max(0, troete.t) * 0.9; c.beginPath(); c.arc(troete.x + 8, 15, b, -0.75, 0.95); c.lineWidth = 0.9; c.strokeStyle = '#fff'; c.stroke(); } c.globalAlpha = 1; }
                }
                /* Trampolin */
                if (da(tramp.x - 20, tramp.x + 20)) {
                    b = Math.max(0, tramp.dehn); a = Math.sin(b * Math.PI * 2.5) * b * 3.4;
                    zug(c, [tramp.x - 17, 0, tramp.x - 14, TH], '#9aa7b8', 1.1); zug(c, [tramp.x + 17, 0, tramp.x + 14, TH], '#9aa7b8', 1.1);
                    for (k = -12; k <= 12; k += 4) { zug(c, [tramp.x + k, TH - 0.3, tramp.x + k + (k < 0 ? 1 : -1) * 0.8, TH - 2.4 - a * (1 - Math.abs(k) / 15)], '#c7d3e8', 0.35); }
                    c.beginPath(); c.moveTo(tramp.x - 15, TH - 0.4); c.quadraticCurveTo(tramp.x, TH - 0.4 - a * 2, tramp.x + 15, TH - 0.4); c.lineWidth = 1.5; c.strokeStyle = '#141d38'; c.stroke();
                    c.lineWidth = 0.5; c.strokeStyle = K3; c.stroke();
                    zug(c, [tramp.x - 17, TH, tramp.x - 13, TH], '#ffc531', 1.6); zug(c, [tramp.x + 13, TH, tramp.x + 17, TH], '#ffc531', 1.6);
                    zug(c, [tramp.x - 3, 2.2, tramp.x, 4.6, tramp.x + 3, 2.2], 'rgba(255,255,255,.55)', 0.8);
                }
                /* Wippe mit Ball */
                if (da(wippe.x - WL - 6, wippe.x + WL + 6)) {
                    hE = wippe.t * WP; d = wippe.ball;
                    zug(c, [wippe.x - 5, 0, wippe.x + 5, 0, wippe.x, WP], DK, 0.4, true, '#ffc531'); kreis(c, wippe.x, WP, 1.5, '#9aa7b8', DK);
                    zug(c, [wippe.x - WL, WP + hE, wippe.x + WL, WP - hE], DK, 2.6); zug(c, [wippe.x - WL, WP + hE, wippe.x + WL, WP - hE], '#e53935', 1.8);
                    for (a = -1; a <= 1; a += 2) { zug(c, [wippe.x + a * (WL - 9), WP - a * hE * (WL - 9) / WL, wippe.x + a * (WL - 4), WP - a * hE * (WL - 4) / WL], '#fff', 1.8); }
                    px = wippe.x + d.seite * (WL - 5);
                    c.save(); c.translate(px, d.y); c.rotate(d.dreh); kreis(c, 0, 0, 4.2, '#7dff5a', DK, 0.45);
                    zug(c, [-4.2, 0, 4.2, 0], DK, 0.35); c.beginPath(); c.arc(0, 0, 2, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.35; c.strokeStyle = DK; c.stroke(); c.restore();
                }
                /* Kanone: Lafette und Rad (das Rohr liegt vorn, damit er darin verschwindet); Ring hintere Haelfte */
                if (da(kanone.x - 16, ring.x + 16)) {
                    kasten(c, kanone.x - 9, 0, 14, 3, '#59617a', DK); kreis(c, kanone.x - 2, 4.6, 4.6, '#2a3342', DK, 0.5); kreis(c, kanone.x - 2, 4.6, 1.6, '#ffc531', DK, 0.3);
                    kasten(c, ring.x - 0.6, 0, 1.2, ring.y - 13, '#59617a', DK); kasten(c, ring.x - 4, 0, 8, 1.6, '#59617a', DK);
                    malRing(c, false);
                }
                /* Baellebad: Rueckwand und hintere Baelle */
                if (da(bad.x0 - 4, bad.x1 + 4)) {
                    kasten(c, bad.x0, 0, bad.x1 - bad.x0, 10, '#1d2a4d', '#5d7fd6');
                    for (k = 0; k < bad.baelle.length; k++) { if (!bad.baelle[k].vorn) { malBall(c, bad.baelle[k]); } }
                }
                /* Roter Knopf */
                if (da(knopf.x - 12, knopf.x + 12)) {
                    b = Math.max(0, knopf.druck);
                    for (a = 0; a < 8; a++) { kasten(c, knopf.x - 8 + a * 2, 0, 2, 1.6, a % 2 ? '#ffc531' : '#1a2032'); }
                    kasten(c, knopf.x - 8, 0, 16, 1.6, null, DK);
                    if (b > 0) { c.globalAlpha = b; kreis(c, knopf.x, 2, 9 + (1 - b) * 22, null, '#ff5a3c', 1); c.globalAlpha = 1; }
                    c.beginPath(); c.ellipse(knopf.x, 1.6, 6.4, (r.auf === knopf ? 1.5 : 3.4) - b * 1.2, 0, Math.PI, 0, true); c.closePath(); c.fillStyle = '#ff3b30'; c.fill(); c.lineWidth = 0.45; c.strokeStyle = DK; c.stroke();
                    c.beginPath(); c.ellipse(knopf.x - 2, 2.6, 2.2, 0.7, 0.2, 0, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill();
                }
                /* Turbo-Streifen */
                if (turbo && da(turbo.x0 - 14, turbo.x1 + 14)) {
                    c.fillStyle = '#0b2a3a'; c.fillRect(turbo.x0, -2.6, turbo.x1 - turbo.x0, 2.6);
                    c.save(); c.beginPath(); c.rect(turbo.x0, -2.6, turbo.x1 - turbo.x0, 2.6); c.clip();
                    for (px = turbo.x0 - 8 + (uhr * 40) % 8; px < turbo.x1 + 8; px += 8) { zug(c, [px, -2.4, px + 2.2, -1.3, px, -0.2], K3, 0.8); }
                    c.restore();
                    c.fillStyle = K3; c.globalAlpha = 0.5 + 0.3 * Math.sin(uhr * 8); c.fillRect(turbo.x0, -0.5, turbo.x1 - turbo.x0, 0.6); c.globalAlpha = 1;
                    [turbo.x0, turbo.x1].forEach(function (e) {
                        kasten(c, e - 0.6, 0, 1.2, 20, '#59617a', DK); kasten(c, e - 7, 20, 14, 5.5, '#141d38', K3);
                        zug(c, [e - 4, 21.2, e - 1.6, 22.7, e - 4, 24.2], '#ffe14a', 0.7); zug(c, [e - 0.6, 21.2, e + 1.8, 22.7, e - 0.6, 24.2], '#ffe14a', 0.7); zug(c, [e + 2.8, 21.2, e + 5.2, 22.7, e + 2.8, 24.2], '#ffe14a', 0.7);
                    });
                }
                /* Magnetkran */
                if (kran && da(kran.x0 - 20, kran.x1 + 20)) {
                    d = kran;
                    [d.x0 - 16, d.x1 + 16].forEach(function (e) {
                        zug(c, [e - 3, 0, e - 1.2, d.h + 3], '#59617a', 0.9); zug(c, [e + 3, 0, e + 1.2, d.h + 3], '#59617a', 0.9);
                        for (a = 4; a < d.h; a += 8) { zug(c, [e - 2.7, a, e + 2.3, a + 4, e - 2, a + 8], '#3f4a68', 0.45); }
                    });
                    kasten(c, d.x0 - 19, d.h, d.x1 - d.x0 + 38, 3, '#ffc531', DK);
                    for (px = d.x0 - 17; px < d.x1 + 18; px += 8) { zug(c, [px, d.h + 0.3, px + 2.4, d.h + 2.7], '#1a2032', 1); }
                    zug(c, [d.wx, d.h, d.wx, d.my + 5], '#c7d3e8', 0.5);
                    kasten(c, d.wx - 4, d.h - 2.2, 8, 3.2, '#35508f', DK); kreis(c, d.wx - 2.4, d.h + 1.6, 1.1, '#2a3342', DK, 0.3); kreis(c, d.wx + 2.4, d.h + 1.6, 1.1, '#2a3342', DK, 0.3);
                    c.beginPath(); c.arc(d.wx, d.my + 3, 4.2, 0, Math.PI, false); c.lineWidth = 3; c.strokeStyle = DK; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#e53935'; c.stroke();
                    kasten(c, d.wx - 5.5, d.my - 0.2, 2.6, 3.2, '#c7d3e8', DK); kasten(c, d.wx + 2.9, d.my - 0.2, 2.6, 3.2, '#c7d3e8', DK);
                    /* Abholflaeche am Boden */
                    c.fillStyle = 'rgba(255,197,49,.5)'; for (px = d.x0; px < d.x1 - 3; px += 10) { c.fillRect(px, -3.6, 6, 1); }
                }
                malTeilchen(c, true);
            }
            function malRing(c, vorn) {
                var b = Math.max(0, ring.blitz), k, w, gr = 12 * (1 + b * 0.25), fl;
                c.beginPath(); c.ellipse(ring.x, ring.y, 3.4 * (1 + b * 0.25), gr, 0, vorn ? -Math.PI / 2 : Math.PI / 2, vorn ? Math.PI / 2 : Math.PI * 1.5);
                c.lineWidth = 2.6; c.strokeStyle = DK; c.stroke(); c.lineWidth = 1.8; c.strokeStyle = '#ff9d2e'; c.stroke(); c.lineWidth = 0.7; c.strokeStyle = '#ffe14a'; c.stroke();
                for (k = 0; k < 7; k++) {                                   /* Flaemmchen */
                    w = (vorn ? -Math.PI / 2 : Math.PI / 2) + (k + 0.5) * Math.PI / 7; fl = 2.2 + 1.6 * Math.abs(Math.sin(uhr * 9 + k * 1.7 + (vorn ? 2 : 0))) + b * 3;
                    c.beginPath(); c.moveTo(ring.x + Math.cos(w) * 3.4 - 0.9, ring.y + Math.sin(w) * gr); c.lineTo(ring.x + Math.cos(w) * (3.4 + fl * 0.3), ring.y + Math.sin(w) * gr + fl);
                    c.lineTo(ring.x + Math.cos(w) * 3.4 + 0.9, ring.y + Math.sin(w) * gr); c.fillStyle = k % 2 ? '#ffe14a' : '#ff7a1e'; c.fill();
                }
            }
            function malVorn() {
                var c = cf, k, rueck, a;
                pixel(c); c.clearRect(0, 0, W, H); welt(c);
                if (da(kanone.x - 16, ring.x + 16)) {
                    rueck = Math.max(0, kanone.t) * 3; a = r.modus === 'kanone' ? Math.sin(uhr * 40) * 0.03 : 0;
                    c.save(); c.translate(kanone.x - 2, 6); c.rotate(kanone.w + a); c.translate(-rueck, 0);
                    kasten(c, -6, -5.6, 26, 11.2, '#35508f', DK); kasten(c, -6, -5.6, 26, 3, 'rgba(255,255,255,.14)'); kasten(c, -7.5, -6.4, 4, 12.8, '#22315a', DK);
                    for (k = 0; k < 4; k++) { kasten(c, 13 + k * 1.5, -5.6, 1.5, 11.2, k % 2 ? '#1a2032' : '#ffc531'); }
                    kasten(c, 19, -6.6, 2.4, 13.2, '#9aa7b8', DK);
                    c.restore();
                    malRing(c, true);
                }
                if (da(bad.x0 - 4, bad.x1 + 4)) {
                    for (k = 0; k < bad.baelle.length; k++) { if (bad.baelle[k].vorn) { malBall(c, bad.baelle[k]); } }
                    kasten(c, bad.x0, 0, bad.x1 - bad.x0, 6.5, 'rgba(120,200,255,.2)', '#9db9ee'); kasten(c, bad.x0 - 1, 0, 2, 11, '#35508f', DK); kasten(c, bad.x1 - 1, 0, 2, 11, '#35508f', DK);
                }
                if (turbo && r.turbo > 0 && r.modus === 'frei') {          /* Fahrtwind */
                    c.globalAlpha = 0.7; for (k = 0; k < 5; k++) { a = r.y + 4 + k * 5 + Math.sin(uhr * 30 + k) * 1.5; zug(c, [r.x - r.richt * (12 + k % 3 * 4), a, r.x - r.richt * (26 + k % 2 * 8), a], '#fff', 0.5); } c.globalAlpha = 1;
                }
                if (hatJet && r.sprit < 3.45 && r.modus === 'frei') {     /* Tankanzeige neben ihm */
                    kasten(c, r.x + 11, r.y + 6, 2.2, 14, 'rgba(8,12,26,.7)', '#fff'); kasten(c, r.x + 11.3, r.y + 6.3, 1.6, 13.4 * Math.max(0, r.sprit) / 3.5, r.sprit < 1 ? '#ff5a3c' : '#7dff5a');
                }
                if (hatJet && !F.extra.flug && r.modus === 'frei' && r.ruhe > 4) {      /* noch nie geflogen und er steht herum: Pfeile ueber dem Kopf zeigen, wohin der Finger soll */
                    for (k = 0; k < 3; k++) {
                        a = r.y + RH + 5 + k * 5 + (uhr * 6 % 5); c.globalAlpha = 0.85 - k * 0.22;
                        zug(c, [r.x - 4, a, r.x, a + 3, r.x + 4, a], K3, 1.1);
                    }
                    c.globalAlpha = 1;
                }
                malTeilchen(c, false);
            }
            function mal() {
                var pose = r.jubel > 0 && r.modus === 'frei' ? 'rb-jubel' : (r.boden && r.modus === 'frei' ? 'rb-idle' : 'rb-flug'), dreh = r.dreh, gx = r.gr, gy = r.gr;
                malHinten(); malVorn();
                if (r.modus === 'frei' && !(r.salto > 0)) { dreh += LB.klemm(r.vx / LAUF, -2.4, 2.4) * (r.boden ? 5 : 8); }
                if (r.quetsch > 0) { gy *= 1 - r.quetsch * 0.16; gx *= 1 + r.quetsch * 0.1; }
                if (pose !== r.pose) { r.pose = pose; robSvg.setAttribute('class', 'rb ' + pose); }
                rob.style.transformOrigin = (r.salto > 0 || r.modus === 'schuss') ? '50% 50%' : '50% 96.6%';
                rob.style.visibility = r.gr < 0.05 ? 'hidden' : 'visible';
                rob.style.transform = 'translate(' + ((r.x - camX) * s).toFixed(1) + 'px,' + (H - (BODEN + r.y) * s).toFixed(1) + 'px) translate(-50%,-96.6%) rotate(' + dreh.toFixed(1) + 'deg) scale(' + gx.toFixed(3) + ',' + gy.toFixed(3) + ')';
            }

            /* ---------- Finger ---------- */
            function wo(e) { var q = F.feld.getBoundingClientRect(); return { sx: e.clientX - q.left, sy: e.clientY - q.top }; }
            F.horche(F.feld, 'pointerdown', function (e) {
                var p = wo(e);
                e.preventDefault();
                finger = { id: e.pointerId, sx: p.sx, sy: p.sy, x0: p.sx, y0: p.sy, t0: uhr, weit: false };
            });
            F.horche(window, 'pointermove', function (e) {
                var p;
                if (!finger || finger.id !== e.pointerId) { return; }
                p = wo(e); finger.sx = p.sx; finger.sy = p.sy;
                if (Math.abs(p.sx - finger.x0) + Math.abs(p.sy - finger.y0) > 18) { finger.weit = true; }
            });
            function hoch(e) {
                var tx, ty, tipp;
                if (!finger || finger.id !== e.pointerId) { return; }
                tipp = e.type === 'pointerup' && !finger.weit && uhr - finger.t0 < 0.3;
                tx = camX + finger.sx / s; ty = (H - finger.sy) / s - BODEN; finger = null;
                if (!tipp) { r.zielX = null; return; }                 /* Finger weg nach dem Ziehen: er bleibt stehen */
                if (tippSpielzeug(tx, ty)) { return; }
                if (r.modus === 'frei') { r.zielX = LB.klemm(tx, 8, weltB - 8); sprung(); }
            }
            F.horche(window, 'pointerup', hoch); F.horche(window, 'pointercancel', hoch);
            F.horche(window, 'resize', groesse);
            F.horche(window, 'keydown', function (e) { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); F.los(); sprung(); } });

            groesse();
            LB.probe.gelaende = {
                F: F,
                schritt: function (dt, n) { var k; F.los(); for (k = 0; k < (n || 1); k++) { F.zeit += dt; schritt(dt); } mal(); },
                stand: function () { return { r: r, camX: camX, s: s, sichtB: sichtB, sichtH: sichtH, weltB: weltB, extra: F.extra, teilchen: teilchen.length, wippe: wippe, kran: kran }; },
                dinge: { troete: troete, tramp: tramp, wippe: wippe, kanone: kanone, ring: ring, bad: bad, knopf: knopf, turbo: turbo, kran: kran },
                /* Weltpunkt -> Bildschirmpunkt (fuer kuenstliche Finger) */
                ort: function (px, py) { var q = F.feld.getBoundingClientRect(); return { x: q.left + (px - camX) * s, y: q.top + H - (BODEN + py) * s }; }
            };
            F.schleife(schritt, mal);
            return F.aufraeumen;
        }
    });
})();
