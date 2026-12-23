/* Spass-Spiel "Turmbau" (ohne Lesen): Der Roboter fliegt als Kran hin und her, an seinen Greifern haengt eine Kiste.
   Ein Tipp = Kiste faellt. Liegt sie gut, bleibt sie (genau mittig = Glitzer und ein Punkt mehr); haengt sie zu weit ueber,
   purzelt sie herunter. Der Turm selbst faellt nie um, es gibt kein Game Over. Besondere Kisten: Gold (5 Punkte),
   Wackelpudding (klebt fast immer), breite Planke (macht den Turm wieder breit).
   Aufbau: welt() rechnet in Kistenbreiten und kennt weder Bildschirm noch Ton (damit laesst sie sich im Test durchspielen),
   start() zeichnet und macht Krach. */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 50, ZIEL = 30;
    var KH = 0.42;          /* Hoehe einer Kiste (Breite = 1) */
    var AMP = 1.5;          /* so weit schwingt der Kran nach jeder Seite */
    var FALL = 1.45;        /* Fallhoehe ueber dem Turm */
    var G = 17;             /* Schwerkraft */
    var PERFEKT = 0.13;     /* so nah an der Mitte = perfekt */
    var FARBEN = [['#e5473a', '#a02a22'], ['#2f8fe8', '#1b5aa3'], ['#3fb65a', '#23743a'], ['#f39a1f', '#b0640a'], ['#9a55d6', '#63329b']];

    /* ---------- Spielwelt ---------- */
    /* rnd = Zufall 0..1, melde(was, kiste, zahl): 'neu' | 'los' | 'land' (zahl = Punkte) | 'kipp' | 'daneben' (zahl = Seite -1 / 1) */
    function welt(rnd, melde) {
        var w = {
            t: 0, phase: 0, cx: 0, hoehe: 0, kran: 0, stoss: 0, lade: 0.15, seit: 0, wuerfe: 0, serie: 0,
            turm: [{ art: 'sockel', x: 0, w: 1.9, h: 0, y: 0, farbe: 0, alt: 9 }], haken: null, fall: null
        };
        w.oben = function () { return w.turm[w.turm.length - 1]; };
        w.tempo = function () { return 1.6 + 1.2 * Math.min(1, w.t / DAUER); };
        w.kranX = function () { return w.cx + AMP * Math.sin(w.phase); };
        /* der Turm schwankt ein wenig (nur zum Ansehen: hoechstens ein Zehntel des Perfekt-Fensters, nach einer Landung kurz mehr) */
        w.schwank = function (i) { return i ? Math.sin(w.t * 1.7 + i * 0.3) * (0.012 + w.stoss * 0.05) * Math.min(1, i / 4) : 0; };
        w.obenX = function () { return w.oben().x + w.schwank(w.turm.length - 1); };
        /* bis zu diesem Abstand von der Mitte bleibt die Kiste k liegen */
        w.grenze = function (k) {
            var ob = w.oben(), halb = (k.w + ob.w) / 2;
            return k.art === 'gelee' ? halb * 0.8 : Math.min(ob.w * 0.52, halb);
        };
        function neueKiste(erste) {
            var z = rnd(), art = 'kiste';
            if (w.wuerfe >= 2 && w.seit >= 2 && z < 0.36) { art = z < 0.14 ? 'gold' : (z < 0.25 ? 'gelee' : 'planke'); }
            w.seit = art === 'kiste' ? w.seit + 1 : 0;
            w.haken = { art: art, w: art === 'planke' ? 1.8 : 1, h: art === 'planke' ? 0.22 : KH, farbe: Math.floor(rnd() * 5), alt: erste ? 1 : 0 };
            if (!erste) { melde('neu', w.haken, 0); }
        }
        w.los = function () {
            var k = w.haken;
            if (!k || k.alt < 0.1) { return false; }
            k.x = w.kranX(); k.y = w.kran + FALL; k.vy = 0;
            w.fall = k; w.haken = null; w.lade = 0.4; w.wuerfe += 1;
            melde('los', k, 0);
            return true;
        };
        function lande(k) {
            var ob = w.oben(), i = w.turm.length, d = k.x - w.obenX(), ad = Math.abs(d), halb = (k.w + ob.w) / 2, perfekt;
            w.fall = null;
            if (ad >= w.grenze(k)) {
                w.serie = 0;
                melde(ad >= halb ? 'daneben' : 'kipp', k, d > 0 ? 1 : -1);
                return;
            }
            perfekt = ad < PERFEKT;
            k.x = perfekt ? ob.x : k.x - w.schwank(i);
            k.y = w.hoehe; k.alt = 0; k.perfekt = perfekt;
            w.turm.push(k); w.hoehe += k.h; w.stoss = 1;
            w.serie = perfekt ? w.serie + 1 : 0;
            melde('land', k, (k.art === 'gold' ? 5 : 1) + (perfekt ? 1 : 0));
        }
        w.schritt = function (dt) {
            var k = w.fall, i;
            w.t += dt; w.phase += w.tempo() * dt;
            w.cx += (w.oben().x - w.cx) * Math.min(1, dt * 2.5);
            w.kran += (w.hoehe - w.kran) * Math.min(1, dt * 5);
            w.stoss = Math.max(0, w.stoss - dt * 1.4);
            for (i = Math.max(0, w.turm.length - 12); i < w.turm.length; i++) { w.turm[i].alt += dt; }
            if (w.haken) { w.haken.alt += dt; } else { w.lade -= dt; if (w.lade <= 0) { neueKiste(); } }
            if (k) { k.vy += G * dt; k.y -= k.vy * dt; if (k.y <= w.hoehe) { k.y = w.hoehe; lande(k); } }
        };
        neueKiste(true);        /* die erste Kiste haengt schon vor dem Start am Haken */
        return w;
    }

    /* ---------- Zeichnen: kleine Helfer ---------- */
    function rr(c, x, y, b, h, r) {
        r = Math.min(r, b / 2, h / 2);
        c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + b, y, x + b, y + h, r); c.arcTo(x + b, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + b, y, r); c.closePath();
    }
    function stern(c, x, y, r, zacken, innen) {
        var i, a, rad;
        c.beginPath();
        for (i = 0; i < zacken * 2; i++) { a = -Math.PI / 2 + i * Math.PI / zacken; rad = i % 2 ? r * (innen || 0.45) : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
        c.closePath();
    }
    function mix(a, b, t) {
        return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
    }
    /* Zeichen auf den Kisten: Blitz, Stern, Pfeile, Ring, Raute */
    function emblem(c, nr, r) {
        c.fillStyle = 'rgba(255,255,255,.92)'; c.strokeStyle = 'rgba(14,20,32,.55)'; c.lineWidth = 2;
        if (nr === 0) {
            c.beginPath(); c.moveTo(r * 0.25, -r); c.lineTo(-r * 0.6, r * 0.15); c.lineTo(-r * 0.05, r * 0.15); c.lineTo(-r * 0.3, r);
            c.lineTo(r * 0.6, -r * 0.2); c.lineTo(r * 0.05, -r * 0.2); c.closePath();
        } else if (nr === 1) { stern(c, 0, 0, r, 5, 0.45); }
        else if (nr === 2) {
            c.beginPath(); c.moveTo(-r, r * 0.1); c.lineTo(0, -r * 0.8); c.lineTo(r, r * 0.1); c.lineTo(r, r * 0.75); c.lineTo(0, -r * 0.15); c.lineTo(-r, r * 0.75); c.closePath();
        } else if (nr === 3) { c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.moveTo(r * 0.45, 0); c.arc(0, 0, r * 0.45, 0, 7, true); }
        else { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); }
        c.fill('evenodd'); c.stroke();
    }
    /* Eine Kiste, Mitte bei (x, y). E = Pixel je Kistenbreite, zeit fuer Schimmer und Wackeln */
    function malKiste(c, k, x, y, E, zeit, rot, qx, qy) {
        var b = k.w * E, h = k.h * E, f, i, wb, s;
        c.save(); c.translate(x, y); if (rot) { c.rotate(rot); } c.scale(qx || 1, qy || 1);
        c.lineWidth = 3; c.strokeStyle = '#0e1420'; c.lineJoin = 'round';
        if (k.art === 'planke') {
            rr(c, -b / 2, -h / 2, b, h, 6); c.fillStyle = '#ffc531'; c.fill();
            c.save(); c.clip(); c.fillStyle = '#1b2233';
            for (i = -b / 2 - h; i < b / 2; i += h * 1.7) {
                c.beginPath(); c.moveTo(i, h / 2); c.lineTo(i + h * 0.85, h / 2); c.lineTo(i + h * 1.85, -h / 2); c.lineTo(i + h, -h / 2); c.closePath(); c.fill();
            }
            c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-b / 2, -h / 2, b, h * 0.22);
            c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-b / 2, h * 0.28, b, h * 0.22);
            c.restore();
            rr(c, -b / 2, -h / 2, b, h, 6); c.stroke();
            c.fillStyle = '#9aa7b8';
            [-b / 2 + h * 0.5, b / 2 - h * 0.5].forEach(function (px) { c.beginPath(); c.arc(px, 0, h * 0.2, 0, 7); c.fill(); c.stroke(); });
        } else if (k.art === 'gelee') {
            wb = Math.sin(zeit * 9 + k.farbe) * 0.05; c.scale(1 + wb, 1 - wb);
            rr(c, -b / 2, -h / 2, b, h, h * 0.34); c.fillStyle = 'rgba(96,235,130,.86)'; c.strokeStyle = '#126b34'; c.fill(); c.stroke();
            c.fillStyle = 'rgba(255,255,255,.5)';
            rr(c, -b * 0.4, -h * 0.38, b * 0.8, h * 0.2, h * 0.1); c.fill();
            [[-0.25, 0.12, 0.09], [0.1, 0.2, 0.06], [0.3, -0.02, 0.07], [-0.05, -0.05, 0.045]].forEach(function (p) {
                c.beginPath(); c.arc(p[0] * b, p[1] * h, p[2] * b, 0, 7); c.fill();
            });
            c.fillStyle = 'rgba(10,80,40,.25)'; rr(c, -b * 0.42, h * 0.22, b * 0.84, h * 0.16, h * 0.08); c.fill();
        } else {
            f = k.art === 'gold' ? ['#ffd94a', '#d99a06'] : FARBEN[k.farbe % FARBEN.length];
            rr(c, -b / 2, -h / 2, b, h, 8); c.fillStyle = f[0]; c.fill(); c.stroke();
            s = Math.max(6, h * 0.13);
            rr(c, -b / 2 + s, -h / 2 + s, b - 2 * s, h - 2 * s, 4); c.fillStyle = f[1]; c.fill();
            c.lineWidth = 2; c.strokeStyle = 'rgba(14,20,32,.5)'; c.stroke();
            /* Streben links und rechts */
            c.lineWidth = Math.max(4, h * 0.1); c.strokeStyle = f[0];
            c.beginPath(); c.moveTo(-b / 2 + s, h / 2 - s); c.lineTo(-b * 0.2, -h / 2 + s); c.moveTo(b / 2 - s, h / 2 - s); c.lineTo(b * 0.2, -h / 2 + s); c.stroke();
            c.fillStyle = 'rgba(255,255,255,.3)'; rr(c, -b / 2 + 3, -h / 2 + 3, b - 6, s * 0.7, 3); c.fill();
            c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -b / 2 + 3, h / 2 - 3 - s * 0.7, b - 6, s * 0.7, 3); c.fill();
            c.fillStyle = '#0e1420';
            [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { c.beginPath(); c.arc(p[0] * (b / 2 - s * 0.55), p[1] * (h / 2 - s * 0.55), 2.2, 0, 7); c.fill(); });
            if (k.art === 'gold') {
                c.fillStyle = '#fff8d0'; c.strokeStyle = '#8a5a00'; c.lineWidth = 2; stern(c, 0, 0, h * 0.3, 5, 0.45); c.fill(); c.stroke();
                c.save(); rr(c, -b / 2, -h / 2, b, h, 8); c.clip();
                i = ((zeit * 0.9) % 1.6 - 0.3) * b * 1.2 - b / 2;
                c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(i, h / 2); c.lineTo(i + h * 0.35, h / 2); c.lineTo(i + h * 0.95, -h / 2); c.lineTo(i + h * 0.6, -h / 2); c.closePath(); c.fill();
                c.restore();
            } else { emblem(c, k.farbe % 5, h * 0.24); }
        }
        c.restore();
    }

    /* kurzer eigener Ton (Rutschpfeife, steigende Perfekt-Toene); haelt sich an die Einstellung "Ton" */
    function pieps(f1, f2, dauer, form, laut, ab) {
        if (!LB.stand || LB.stand.einstellungen.ton === false) { return; }
        try {
            var c = LB.ton.audio(); if (!c || c.state !== 'running') { return; }
            var t0 = c.currentTime + (ab || 0), o = c.createOscillator(), g = c.createGain();
            o.type = form || 'sine'; o.frequency.setValueAtTime(f1, t0);
            if (f2 !== f1) { o.frequency.exponentialRampToValueAtTime(f2, t0 + dauer); }
            g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
            o.connect(g); g.connect(LB.ton.kanal('ton', c)); o.start(t0); o.stop(t0 + dauer + 0.03);
        } catch (e) { /* Ton ist nie ein Grund fuer einen Absturz */ }
    }

    var SPIEL = {
        id: 'turm', art: 'spass', n: 'Turmbau', bild: '🏗️', braucht: 'haende-gigant-s',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'turm', dauer: DAUER, ziel: ZIEL, tipp: 'Tippen = Kiste los!' });
            F.feld.innerHTML = '<canvas></canvas><div class="tu-rob"><div class="tu-rob-i">' + LB.robot.svg(S.robot, { klasse: 'rb-flug' }) + '</div></div>';
            var cv = LB.q('canvas', F.feld), c = cv.getContext('2d'), rob = LB.q('.tu-rob', F.feld), robI = LB.q('.tu-rob-i', F.feld);
            var W = 0, H = 0, E = 100, hr = 180, wr = 136, topLinie = 0, boden0 = 0;
            var gestartet = false, lauf = 0, blitz = 0, zeit = 0, i;
            var teilchen = [], texte = [], kipper = [], sterne = [], wolken = [], stadt = [];
            var merk = S.turm = S.turm || { best: 0 }, bestAlt = merk.best || 0, rekordGefeiert = false;
            var w = welt(Math.random, melde);
            F.extra.hoehe = 0; F.extra.wuerfe = 0; F.extra.perfekt = 0; F.extra.gekippt = 0; F.extra.gold = 0; F.extra.perfektSerie = 0; F.extra.rekord = false;

            function groesse() {
                var r = F.feld.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
                W = r.width || 1; H = r.height || 1;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                c.setTransform(dpr, 0, 0, dpr, 0, 0);
                E = Math.min(W / 5.4, H * 0.2, 190);
                hr = LB.klemm(H * 0.22, 140, 210); wr = hr * 400 / 530;
                topLinie = Math.max(H * 0.6, 80 + hr + 16 + (KH + FALL) * E + 8);
                boden0 = Math.max(H * 0.88, topLinie + 20);
                rob.style.height = hr + 'px';
            }
            groesse();
            for (i = 0; i < 80; i++) { sterne.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.5, f: Math.random() * 6 }); }
            for (i = 0; i < 9; i++) { wolken.push({ x: Math.random() * 2.4 - 0.7, h: 1.6 + i * 0.42 + Math.random() * 0.3, s: 0.7 + Math.random() * 0.7, v: 0.01 + Math.random() * 0.02 }); }
            for (i = 0; i < 22; i++) { stadt.push({ x: (i - 11) * 0.62 + Math.random() * 0.2, b: 0.4 + Math.random() * 0.32, h: 0.5 + Math.random() * 1.7, f: i % 2, k: i % 5 === 2 }); }

            /* Kamera: so viele Kistenbreiten ist die Welt nach unten gerutscht */
            function kamera() { return Math.max(0, topLinie + w.kran * E - boden0) / E; }
            function sx(x) { return W / 2 + (x - w.cx) * E; }
            function sy(y) { return boden0 + kamera() * E - y * E; }

            function stieb(x, y, n, farben, kraft, form, hoch) {
                for (var k = 0; k < n; k++) {
                    var a = Math.random() * Math.PI * 2, v = (0.6 + Math.random()) * (kraft || 2);
                    teilchen.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (hoch || 0), l: 0.5 + Math.random() * 0.5, l0: 1, f: LB.wahl(farben), r: 3 + Math.random() * 5, form: form || 'kreis', d: Math.random() * 6 });
                }
            }
            function staub(k) {
                for (var n = 0; n < 12; n++) {
                    var s = n % 2 ? 1 : -1;
                    teilchen.push({ x: k.x + s * k.w * (0.2 + Math.random() * 0.3), y: k.y + 0.02, vx: s * (0.8 + Math.random() * 1.8), vy: 0.3 + Math.random() * 0.9, l: 0.35 + Math.random() * 0.3, l0: 0.65, f: 'rgba(235,240,250,.8)', r: 5 + Math.random() * 7, form: 'kreis', d: 0, leicht: true });
                }
            }
            function schrift(x, y, t, farbe, gr) { texte.push({ x: x, y: y, t: t, f: farbe, gr: gr || 1, l: 1.1 }); }
            function laune(klasse) { robI.classList.remove('tu-froh', 'tu-ups'); void robI.offsetWidth; robI.classList.add(klasse); }
            function fxAn(x, y, zeichen, n) { var r = F.feld.getBoundingClientRect(); LB.fx.funken(r.left + sx(x), r.top + sy(y), zeichen, n); }

            function melde(was, k, zahl) {
                var n = w.turm.length - 1, my;
                if (was === 'los') { F.extra.wuerfe = w.wuerfe; pieps(640, 320, 0.26, 'sine', 0.06); return; }
                if (was === 'neu') { if (gestartet) { stieb(w.kranX(), w.kran + FALL + k.h / 2, 5, ['#29e6ff', '#ffffff'], 1.4); } return; }
                if (was === 'land') {
                    my = k.y + k.h / 2;
                    F.punkt(zahl); F.extra.hoehe = n; F.extra.perfektSerie = Math.max(F.extra.perfektSerie, w.serie);
                    staub(k); LB.ton.spiel('einrasten');
                    schrift(k.x, k.y + k.h + 0.25, '+' + zahl, k.art === 'gold' ? '#ffd94a' : (k.perfekt ? '#7dff8a' : '#ffffff'), zahl > 1 ? 1.35 : 1);
                    if (k.perfekt) {
                        F.extra.perfekt += 1; blitz = Math.max(blitz, 0.35); laune('tu-froh');
                        stieb(k.x, my, 16, ['#ffffff', '#ffe14a', '#7dff8a'], 3, 'stern', 1.5);
                        pieps(660 * Math.pow(1.122, Math.min(8, w.serie - 1)), 1320 * Math.pow(1.122, Math.min(8, w.serie - 1)), 0.22, 'triangle', 0.14, 0.04);
                        fxAn(k.x, my, ['✨', '⭐'], 7);
                        if (w.serie >= 2) { schrift(k.x, k.y + k.h + 0.7, w.serie + '× Perfekt!', '#ffe14a', 1.1); }
                    }
                    if (k.art === 'gold') { F.extra.gold += 1; LB.ton.spiel('stern'); stieb(k.x, my, 22, ['#ffd94a', '#fff3a0', '#ffffff'], 3.4, 'stern', 2); fxAn(k.x, my, ['⭐', '🌟'], 8); }
                    if (k.art === 'gelee') { stieb(k.x, my, 10, ['#7dff8a', '#c8ffd0'], 2.2); pieps(180, 420, 0.18, 'sine', 0.12); pieps(240, 520, 0.16, 'sine', 0.1, 0.16); }
                    if (n > 0 && n % 5 === 0) {         /* alle fuenf Kisten ein kleines Fest */
                        LB.ton.spiel('gut'); blitz = 0.6; laune('tu-froh');
                        stieb(k.x - 1.2, k.y + 1.6, 22, ['#ff5a3c', '#ffd94a', '#ffffff'], 3.2, 'stern');
                        stieb(k.x + 1.2, k.y + 1.9, 22, ['#29e6ff', '#7dff8a', '#ffffff'], 3.2, 'stern');
                        if (n % 10 === 0) { LB.fx.konfetti(); }
                    }
                    if (n > merk.best) {
                        merk.best = n;
                        if (bestAlt > 0 && !rekordGefeiert) { rekordGefeiert = true; F.extra.rekord = true; LB.ton.spiel('kapsel'); LB.fx.konfetti(); schrift(k.x, k.y + k.h + 1.1, 'Rekord!', '#ff9df0', 1.5); }
                    }
                    return;
                }
                /* gekippt oder ganz daneben: die Kiste purzelt, sonst passiert nichts */
                F.extra.gekippt += 1; F.bumm(); laune('tu-ups');
                pieps(880, 140, 0.7, 'sine', 0.1, 0.05);
                kipper.push({ k: k, x: k.x, y: k.y + k.h / 2, vx: zahl * (was === 'kipp' ? 1.5 : 0.5), vy: was === 'kipp' ? 3.2 : -k.vy * 0.5, rot: 0, vr: zahl * (was === 'kipp' ? 6.5 : 3.5), unten: false });
                if (was === 'kipp') { stieb(k.x - zahl * k.w * 0.3, k.y, 8, ['#ffffff', '#ffc531'], 2); }
            }

            function schritt(dt) {
                var k, d;
                zeit += dt;
                if (!gestartet) { return; }
                lauf = Math.min(1, lauf + dt * 2);
                w.schritt(dt);
                if (blitz > 0) { blitz = Math.max(0, blitz - dt * 1.8); }
                for (k = kipper.length - 1; k >= 0; k--) {
                    d = kipper[k]; d.vy -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
                    if (d.y < 0.2 && !d.unten) {            /* unten angekommen: Staubwolke, einmal huepfen */
                        d.unten = true; d.y = 0.2; d.vy = 3; d.vr *= 0.5;
                        if (sy(0) < H + 40) { staub({ x: d.x, y: 0, w: 1 }); LB.ton.spiel('puff'); }
                    }
                    if (d.y < -1.5 || sy(d.y) > H + E * 2) { kipper.splice(k, 1); }
                }
                for (k = teilchen.length - 1; k >= 0; k--) {
                    d = teilchen[k]; d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= (d.leicht ? 1.5 : 7) * dt; d.d += dt * 5;
                    if (d.l <= 0) { teilchen.splice(k, 1); }
                }
                for (k = texte.length - 1; k >= 0; k--) { d = texte[k]; d.l -= dt; d.y += dt * 0.7; if (d.l <= 0) { texte.splice(k, 1); } }
                wolken.forEach(function (o) { o.x += o.v * dt; if (o.x > 1.7) { o.x = -0.7; } });
            }

            /* Punkt am Roboter (Anteile seiner Breite / Hoehe), mitgedreht */
            function amRob(rx, ry, winkel, fx, fy) {
                var dx = (fx - 0.5) * wr, dy = (fy - 0.5) * hr, co = Math.cos(winkel), si = Math.sin(winkel);
                return [rx + dx * co - dy * si, ry + hr / 2 + dx * si + dy * co];
            }
            function kette(x1, y1, x2, y2) {
                c.strokeStyle = '#0e1420'; c.lineWidth = 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
                c.strokeStyle = '#c3cede'; c.lineWidth = 2.4; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
                c.fillStyle = '#ffc531'; c.strokeStyle = '#0e1420'; c.lineWidth = 2;
                c.beginPath(); c.arc(x2, y2, 5.5, 0, 7); c.fill(); c.stroke();
            }

            function mal() {
                var kam = kamera(), bodenY = boden0 + kam * E, a = LB.klemm(kam / 9, 0, 1), g, k, d, x, y, q, n = w.turm.length - 1;
                var hx = w.kranX(), vor = AMP * 0.17 * Math.cos(w.phase) * lauf, rxWelt = hx + vor, rx = sx(rxWelt);
                var hangY = sy(w.kran + FALL), robTop = hangY - KH * E - 16 - hr + Math.sin(zeit * 5) * 3, winkel = vor * 0.42, ha, hb, kh, obx;

                /* Himmel: unten Tag, oben Weltall */
                g = c.createLinearGradient(0, 0, 0, H);
                g.addColorStop(0, mix([62, 140, 232], [6, 9, 32], a)); g.addColorStop(1, mix([196, 232, 255], [62, 44, 128], a));
                c.fillStyle = g; c.fillRect(0, 0, W, H);
                if (a > 0.05) {
                    c.fillStyle = '#fff';
                    sterne.forEach(function (s) { c.globalAlpha = a * (0.45 + 0.4 * Math.sin(zeit * 2 + s.f)); c.beginPath(); c.arc(s.x * W, (s.y * H + kam * 14) % H, s.r, 0, 7); c.fill(); });
                    c.globalAlpha = 1;
                }
                /* Dinge am Himmel (ziehen langsamer vorbei als der Turm) */
                function fern(h) { return boden0 - h * E + kam * E * 0.6; }
                y = fern(8.6); if (y > -200 && y < H + 200) {          /* Planet mit Ring */
                    x = W * 0.62; c.fillStyle = '#ffb36b'; c.beginPath(); c.arc(x, y, E * 0.42, 0, 7); c.fill();
                    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(x + E * 0.1, y + E * 0.08, E * 0.42, -0.6, 2.2); c.fill();
                    c.strokeStyle = '#ffe9b8'; c.lineWidth = 6; c.beginPath(); c.ellipse(x, y, E * 0.75, E * 0.18, -0.35, 0, 7); c.stroke();
                }
                y = fern(6.9); if (y > -200 && y < H + 200) {          /* Mond */
                    x = W * 0.82; c.fillStyle = '#f3f1dc'; c.beginPath(); c.arc(x, y, E * 0.36, 0, 7); c.fill();
                    c.fillStyle = 'rgba(120,120,110,.35)';
                    [[-0.12, -0.08, 0.09], [0.12, 0.1, 0.07], [0.02, -0.2, 0.05]].forEach(function (p) { c.beginPath(); c.arc(x + p[0] * E, y + p[1] * E, p[2] * E, 0, 7); c.fill(); });
                }
                y = fern(10.4); if (y > -200 && y < H + 200) {         /* Ufo */
                    x = W * 0.3 + Math.sin(zeit * 0.9) * W * 0.12;
                    c.fillStyle = 'rgba(160,255,240,.75)'; c.beginPath(); c.ellipse(x, y - E * 0.1, E * 0.2, E * 0.18, 0, Math.PI, 0); c.fill();
                    c.fillStyle = '#b9c4d8'; c.strokeStyle = '#0e1420'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, E * 0.48, E * 0.13, 0, 0, 7); c.fill(); c.stroke();
                    c.fillStyle = '#ffd94a'; [-0.28, 0, 0.28].forEach(function (p) { c.beginPath(); c.arc(x + p * E, y + E * 0.02, E * 0.04, 0, 7); c.fill(); });
                }
                y = fern(5.6); if (y > -200 && y < H + 200) {          /* Ballon */
                    x = W * 0.16 + Math.sin(zeit * 0.5) * 14;
                    c.strokeStyle = '#0e1420'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - E * 0.14, y + E * 0.2); c.lineTo(x - E * 0.07, y + E * 0.46); c.moveTo(x + E * 0.14, y + E * 0.2); c.lineTo(x + E * 0.07, y + E * 0.46); c.stroke();
                    c.fillStyle = '#ff5a3c'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, E * 0.27, E * 0.31, 0, 0, 7); c.fill(); c.stroke();
                    c.fillStyle = '#ffd94a'; c.beginPath(); c.ellipse(x, y, E * 0.1, E * 0.31, 0, 0, 7); c.fill();
                    c.fillStyle = '#8a5a3c'; rr(c, x - E * 0.08, y + E * 0.46, E * 0.16, E * 0.12, 3); c.fill(); c.stroke();
                }
                wolken.forEach(function (o) {
                    var wy = fern(o.h), wx = o.x * W, r = E * 0.2 * o.s;
                    if (wy < -120 || wy > H + 120) { return; }
                    c.fillStyle = 'rgba(255,255,255,' + (0.85 - a * 0.45) + ')';
                    [[-1.3, 0.2, 0.9], [-0.4, -0.35, 1.2], [0.6, -0.15, 1.05], [1.4, 0.25, 0.8]].forEach(function (p) { c.beginPath(); c.arc(wx + p[0] * r, wy + p[1] * r, p[2] * r, 0, 7); c.fill(); });
                    c.fillRect(wx - r * 1.5, wy, r * 3.2, r * 0.95);
                });
                /* Stadt und Baustelle am Boden */
                y = boden0 + kam * E * 0.8;
                if (y < H + E * 2.6) {
                    stadt.forEach(function (s) {
                        var bx = W / 2 + s.x * E - w.cx * E * 0.3, bh = s.h * E, bb = s.b * E, zz;
                        c.fillStyle = s.f ? '#5f7fb8' : '#4d6aa3'; c.fillRect(bx, y - bh, bb, bh + E);
                        c.fillStyle = 'rgba(255,240,170,.75)';
                        for (zz = 0; zz < Math.floor(bh / 26) - 1; zz++) { c.fillRect(bx + bb * 0.2, y - bh + 10 + zz * 26, bb * 0.22, 10); c.fillRect(bx + bb * 0.58, y - bh + 10 + zz * 26, bb * 0.22, 10); }
                        if (s.k) {                              /* Baukran */
                            c.strokeStyle = '#e8a41a'; c.lineWidth = 5; c.beginPath(); c.moveTo(bx + bb / 2, y - bh); c.lineTo(bx + bb / 2, y - bh - E * 0.9);
                            c.moveTo(bx + bb / 2 - E * 0.3, y - bh - E * 0.8); c.lineTo(bx + bb / 2 + E * 0.8, y - bh - E * 0.8); c.stroke();
                            c.lineWidth = 2; c.beginPath(); c.moveTo(bx + bb / 2 + E * 0.6, y - bh - E * 0.8); c.lineTo(bx + bb / 2 + E * 0.6, y - bh - E * 0.45); c.stroke();
                        }
                    });
                }
                if (bodenY < H + 10) {
                    g = c.createLinearGradient(0, bodenY, 0, bodenY + E * 0.8); g.addColorStop(0, '#6b7890'); g.addColorStop(0.12, '#3a4458'); g.addColorStop(1, '#1b2233');
                    c.fillStyle = g; c.fillRect(0, bodenY, W, H - bodenY + 2);
                    c.fillStyle = '#ffc531'; for (x = (-(w.cx * E) % 80 + 80) % 80 - 80; x < W; x += 80) { c.fillRect(x, bodenY + 22, 44, 7); }
                    /* Sockel */
                    k = w.turm[0]; x = sx(k.x);
                    c.lineWidth = 3; c.strokeStyle = '#0e1420'; c.fillStyle = '#aab4c6'; rr(c, x - k.w * E / 2, bodenY - 4, k.w * E, 18, 5); c.fill(); c.stroke();
                }
                /* Marke: bisher hoechster Turm */
                if (bestAlt > 0 && !rekordGefeiert) {
                    y = sy(bestAlt * KH);
                    if (y > 70 && y < H) {
                        c.strokeStyle = 'rgba(255,157,240,.9)'; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]);
                        c.fillStyle = '#ff9df0'; c.strokeStyle = '#0e1420'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, y); c.lineTo(14, y - 34); c.lineTo(46, y - 24); c.lineTo(14, y - 14); c.closePath(); c.fill(); c.stroke();
                    }
                }
                /* Turm */
                for (k = 1; k < w.turm.length; k++) {
                    d = w.turm[k]; y = sy(d.y);
                    if (y < -E || y - d.h * E > H + 4) { continue; }
                    q = d.alt < 0.6 ? Math.exp(-d.alt * 8) * Math.cos(d.alt * 22) * (d.art === 'gelee' ? 0.34 : 0.2) : 0;
                    malKiste(c, d, sx(d.x + w.schwank(k)), y - d.h * E / 2 * (1 - q), E, d.art === 'gelee' ? zeit * 0.35 : zeit, 0, 1 + q * 0.5, 1 - q);
                }
                /* Zielstrahl des Roboters: zeigt, wohin die Kiste faellt; hell, wenn sie liegen bleiben wuerde */
                obx = w.obenX();
                if (w.haken && gestartet) {
                    q = Math.abs(hx - obx) < w.grenze(w.haken);
                    x = sx(hx); y = sy(w.hoehe);
                    g = c.createLinearGradient(0, hangY, 0, y);
                    g.addColorStop(0, q ? 'rgba(125,255,138,.15)' : 'rgba(255,255,255,.05)'); g.addColorStop(1, q ? 'rgba(125,255,138,.75)' : 'rgba(255,255,255,.32)');
                    c.fillStyle = g; c.fillRect(x - (q ? 7 : 4), hangY, q ? 14 : 8, y - hangY);
                    c.fillStyle = q ? 'rgba(125,255,138,.95)' : 'rgba(255,255,255,.5)';
                    rr(c, x - w.haken.w * E * 0.5, y - 6, w.haken.w * E, 7, 3); c.fill();
                }
                /* gepurzelte Kisten */
                kipper.forEach(function (o) { malKiste(c, o.k, sx(o.x), sy(o.y), E, zeit, o.rot, 1, 1); });
                /* Rotor auf dem Kopf (so fliegt der Kran) */
                ha = amRob(rx, robTop, winkel, 0.5, 0.13); hb = amRob(rx, robTop, winkel, 0.5, 0.0);
                c.strokeStyle = '#0e1420'; c.lineWidth = 7; c.beginPath(); c.moveTo(ha[0], ha[1]); c.lineTo(hb[0], hb[1]); c.stroke();
                c.strokeStyle = '#9aa7b8'; c.lineWidth = 3; c.beginPath(); c.moveTo(ha[0], ha[1]); c.lineTo(hb[0], hb[1]); c.stroke();
                c.save(); c.translate(hb[0], hb[1]); c.rotate(winkel);
                c.fillStyle = 'rgba(210,235,255,.28)'; c.beginPath(); c.ellipse(0, 0, wr * 0.62, hr * 0.035, 0, 0, 7); c.fill();
                q = Math.cos(zeit * 34); c.fillStyle = '#2a3342'; c.strokeStyle = '#0e1420'; c.lineWidth = 2;
                c.beginPath(); c.ellipse(0, 0, wr * 0.6 * Math.max(0.18, Math.abs(q)), hr * 0.02, 0, 0, 7); c.fill(); c.stroke();
                c.fillStyle = '#ffc531'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.stroke();
                c.restore();
                /* Ketten von den Greifern zur Kiste */
                ha = amRob(rx, robTop, winkel, 0.107, 0.6); hb = amRob(rx, robTop, winkel, 0.893, 0.6);
                k = w.haken;
                if (k) {
                    q = Math.min(1, k.alt / 0.14); q = q < 1 ? q * (1.25 - 0.25 * q) : 1; kh = k.h * E; x = sx(hx); y = hangY - kh;
                    kette(ha[0], ha[1], x - k.w * E * 0.34, y + 3); kette(hb[0], hb[1], x + k.w * E * 0.34, y + 3);
                    malKiste(c, k, x, hangY - kh / 2, E, zeit, -vor * 0.25, q, q);
                } else {
                    kette(ha[0], ha[1], ha[0] + vor * 20, hangY - KH * E + 6); kette(hb[0], hb[1], hb[0] + vor * 20, hangY - KH * E + 6);
                }
                if (w.fall) { d = w.fall; malKiste(c, d, sx(d.x), sy(d.y) - d.h * E / 2, E, zeit, 0, 0.96, 1.05); }
                /* Funken */
                for (k = 0; k < teilchen.length; k++) {
                    d = teilchen[k]; c.globalAlpha = Math.max(0, Math.min(1, d.l / d.l0 * 1.6)); c.fillStyle = d.f; x = sx(d.x); y = sy(d.y);
                    if (d.form === 'stern') { c.save(); c.translate(x, y); c.rotate(d.d); stern(c, 0, 0, d.r * 1.5, 4, 0.38); c.fill(); c.restore(); }
                    else { c.beginPath(); c.arc(x, y, d.r, 0, 7); c.fill(); }
                }
                c.globalAlpha = 1;
                /* Punkte-Zahlen */
                c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
                for (k = 0; k < texte.length; k++) {
                    d = texte[k]; c.globalAlpha = Math.min(1, d.l * 2.2); c.font = '900 ' + Math.round(E * 0.3 * d.gr) + 'px "Arial Narrow", "Segoe UI", sans-serif';
                    c.lineWidth = 6; c.strokeStyle = '#0e1420'; c.strokeText(d.t, sx(d.x), sy(d.y)); c.fillStyle = d.f; c.fillText(d.t, sx(d.x), sy(d.y));
                }
                c.globalAlpha = 1;
                /* Hoehenschild am Turm */
                if (n > 0) {
                    d = w.oben(); x = sx(d.x + w.schwank(n)) - d.w * E / 2 - 46; y = sy(w.hoehe) + 4;
                    x = Math.max(44, x);
                    c.fillStyle = '#0d1426'; c.strokeStyle = '#29e6ff'; c.lineWidth = 3; rr(c, x - 36, y, 72, 40, 12); c.fill(); c.stroke();
                    c.fillStyle = '#fff'; c.font = '900 26px "Arial Narrow", "Segoe UI", sans-serif'; c.fillText(n, x + 8, y + 21);
                    c.fillStyle = '#29e6ff'; c.beginPath(); c.moveTo(x - 24, y + 27); c.lineTo(x - 16, y + 12); c.lineTo(x - 8, y + 27); c.closePath(); c.fill();
                }
                if (blitz > 0 && S.einstellungen.effekte !== false) { c.fillStyle = 'rgba(255,255,255,' + (blitz * 0.5) + ')'; c.fillRect(0, 0, W, H); }
                rob.style.transform = 'translate(' + rx + 'px,' + robTop + 'px) translate(-50%,0) rotate(' + (winkel * 57.3) + 'deg)';
            }

            function tipp(e) {
                if (e && e.preventDefault) { e.preventDefault(); }
                if (F.tot()) { return; }
                if (!gestartet) { gestartet = true; F.los(); return; }     /* der erste Tipp startet nur */
                w.los();
            }
            F.horche(F.feld, 'pointerdown', tipp);
            F.horche(window, 'keydown', function (e) { if ((e.code === 'Space' || e.code === 'ArrowDown') && !e.repeat) { tipp(e); } });
            F.horche(window, 'resize', groesse);
            F.schleife(schritt, mal);

            /* Nur fuer tests\t-turm.js: die Bilder entstehen in virtueller Zeit, die Schleife laeuft dort nicht von selbst */
            SPIEL.test = {
                F: F, w: w, tipp: tipp,
                vor: function (n, dt, vorher) {
                    for (var k = 0; k < n && !F.tot(); k++) {
                        if (vorher) { vorher(w, k); }
                        if (F.laeuft()) { F.zeit += dt; schritt(dt); }
                        if (F.zeit >= DAUER) { mal(); F.ende(false); return; }
                    }
                    mal();
                }
            };
            return function () { SPIEL.test = null; F.aufraeumen(); };
        }
    };
    SPIEL.welt = welt; SPIEL.werte = { dauer: DAUER, ziel: ZIEL, amp: AMP, perfekt: PERFEKT };
    LB.spiele.reg(SPIEL);
})();
