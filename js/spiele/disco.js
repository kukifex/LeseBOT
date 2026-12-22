/* Spass-Spiel "Robo-Disco" (ohne Lesen): Der eigene Roboter tanzt gross in der Mitte. Von seiner Buehne rollen Leuchtkugeln im Takt
   zu vier grossen Farbfeldern. Tippt man das Feld, wenn die Kugel ankommt, gibt es Punkte, Funken und eine neue Tanzfigur.
   Verpassen kostet nichts. Blindes Haemmern lohnt nicht: nur ein Feld mit einer Kugel im Fenster zaehlt, und wer dreimal kurz
   hintereinander ins Leere tippt, ueberhitzt die Anlage – dann ist knapp zwei Sekunden Pause (Licht aus, Musik dumpf, Felder grau).
   Musik: Bassdrum, Snare, Hi-Hat, Bass und Melodie aus dem Tongenerator des Browsers, 100 Schlaege je Minute, keine Dateien.
   Aufbau: welt() kennt weder Bildschirm noch Ton (der Test spielt sie durch), musikNeu() macht den Takt, start() zeichnet. */
(function () {
    'use strict';
    var LB = window.LB;
    var DAUER = 45, ZIEL = 54;
    var BEAT = 0.6, S16 = BEAT / 4;         /* 100 bpm; ein Sechzehntel */
    var WEG = 4 * BEAT;                     /* so lange rollt eine Kugel bis zum Feld */
    var FRUEH = 0.32, SPAET = 0.38;         /* Fenster: so viel zu frueh / zu spaet zaehlt noch */
    var PERFEKT = 0.12;                     /* so nah am Schlag = 2 Punkte */
    var HITZE_AUS = 3, HITZE_AN = 1.2;      /* Tipps ins Leere heizen (je 1), eine Sekunde kuehlt 1 ab: bei 3 ist Pause, bis 1.2 erreicht ist */
    var BAHN = [['#ff5252', '#a01c2a'], ['#3d9bff', '#1a4a9c'], ['#ffd23c', '#a87200'], ['#4be36b', '#1a7236']];

    /* ---------- Die Kugeln eines Liedes: erst jeder zweite Schlag, dann drei je Takt, dann jeder Schlag ---------- */
    function plan(rnd) {
        var noten = [], b = Math.floor(rnd() * 4), takt, b0, n, fig, r, k, l, b2;
        function setz(schlag, bahn) { noten.push({ t: schlag * BEAT, b: bahn, zu: 0 }); }
        function nachbar(x) { var y = x + (rnd() < 0.5 ? -1 : 1); return y < 0 ? 1 : (y > 3 ? 2 : y); }
        for (takt = 1; takt <= 17; takt++) {
            b0 = takt * 4;
            if (takt <= 4) { setz(b0, b); b = nachbar(b); setz(b0 + 2, b); if (rnd() < 0.5) { b = nachbar(b); } continue; }
            n = takt <= 10 ? 3 : 4; fig = Math.floor(rnd() * 4); b2 = nachbar(b); l = b;
            if (fig === 0) { if (n === 4) { b = b <= 1 ? 0 : 3; } r = b <= 1 ? 1 : -1; }
            for (k = 0; k < n; k++) {
                if (fig === 0) { l = b + r * k; }                       /* Treppe */
                else if (fig === 1) { l = k < 2 ? b : b2; }             /* zwei gleiche, dann daneben */
                else if (fig === 2) { l = k % 2 ? b2 : b; }             /* hin und her */
                else { l = k ? nachbar(l) : b; }                        /* frei */
                setz(b0 + k, l);
                if (takt >= 12 && k === 2 && rnd() < 0.35) { setz(b0 + 2.5, l); }     /* Doppelschlag */
            }
            b = rnd() < 0.5 ? l : nachbar(l);
        }
        setz(72, b);
        noten.sort(function (x, y) { return x.t - y.t; });
        return noten;
    }

    /* ---------- Spielwelt ---------- */
    /* melde(was, …): 'treffer' (note, punkte, perfekt) | 'leer' (bahn) | 'ueberhitzt' (bahn) | 'aus' (bahn) | 'wieder' | 'verpasst' (note, serieVorher) */
    function welt(rnd, melde) {
        var w = { t: 0, noten: plan(rnd), erste: 0, serie: 0, beste: 0, stimmung: 0, hitze: 0, aus: false, treffer: 0, perfekt: 0, verpasst: 0, leer: 0, ueberhitzt: 0 };
        /* die Kugel der Bahn b, die gerade im Fenster ist */
        w.offen = function (b) {
            for (var i = w.erste, n; i < w.noten.length; i++) { n = w.noten[i]; if (n.t - w.t > FRUEH) { break; } if (n.b === b && !n.zu) { return n; } }
            return null;
        };
        w.tipp = function (b) {
            var n, p, perfekt;
            if (w.aus) { melde('aus', b); return 0; }         /* in der Pause zaehlt nichts; sie wird durch Tippen aber auch nicht laenger */
            n = w.offen(b);
            if (!n) {
                w.leer += 1; w.hitze = Math.min(HITZE_AUS, w.hitze + 1);
                if (w.hitze >= HITZE_AUS) { w.aus = true; w.ueberhitzt += 1; w.serie = 0; w.stimmung = 0; melde('ueberhitzt', b); } else { melde('leer', b); }
                return 0;
            }
            perfekt = Math.abs(w.t - n.t) <= PERFEKT; p = perfekt ? 2 : 1;
            n.zu = 1; n.weg = w.t; w.treffer += 1; if (perfekt) { w.perfekt += 1; }
            w.serie += 1; w.beste = Math.max(w.beste, w.serie); w.stimmung = Math.min(12, w.stimmung + 1);
            w.hitze = Math.max(0, w.hitze - 0.5);
            if (w.serie % 10 === 0) { p += 5; }                 /* zehn am Stueck: Bonus */
            melde('treffer', n, p, perfekt);
            return p;
        };
        w.schritt = function (dt) {
            var n, alt;
            w.t += dt; w.hitze = Math.max(0, w.hitze - dt);
            if (w.aus && w.hitze < HITZE_AN) { w.aus = false; melde('wieder', 0); }
            while (w.erste < w.noten.length) {
                n = w.noten[w.erste];
                if (!n.zu) {
                    if (w.t - n.t <= SPAET) { break; }
                    n.zu = 2; n.weg = w.t; w.verpasst += 1; alt = w.serie; w.serie = 0; w.stimmung = Math.max(0, w.stimmung - 2);
                    melde('verpasst', n, alt);
                }
                w.erste += 1;
            }
        };
        return w;
    }

    /* ---------- Musik ---------- */
    /* Vier Takte im Kreis: C – a – F – G. Je Takt: Grundton des Basses, Melodie in Achteln (0 = Pause), Toene der vier Felder */
    var LIED = [
        { bass: 65.41, mel: [659, 784, 880, 784, 659, 784, 1047, 0], feld: [262, 330, 392, 523] },
        { bass: 55.00, mel: [880, 784, 659, 784, 880, 1047, 880, 0], feld: [220, 262, 330, 440] },
        { bass: 87.31, mel: [880, 698, 880, 1047, 880, 698, 523, 0], feld: [262, 349, 440, 523] },
        { bass: 98.00, mel: [784, 988, 1175, 988, 784, 587, 784, 988], feld: [294, 392, 494, 587] }
    ];
    function musikNeu() {
        var ac = null, master = null, filt = null, rausch = null, naechst = 0, M = { zahl: 0, stumm: false };
        function bereit() {
            var i, d;
            if (M.stumm || !LB.stand || LB.stand.einstellungen.ton === false) { return false; }
            try {
                if (!ac) {
                    ac = LB.ton.audio(); if (!ac) { return false; }
                    master = ac.createGain(); master.gain.value = 0.85;
                    filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 16000;
                    master.connect(filt); filt.connect(ac.destination);
                    rausch = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); d = rausch.getChannelData(0);
                    for (i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
                }
                return ac.state === 'running';
            } catch (e) { ac = null; return false; }
        }
        function osz(form, f1, f2, t, dauer, laut, an) {
            var o = ac.createOscillator(), g = ac.createGain();
            o.type = form; o.frequency.setValueAtTime(f1, t);
            if (f2 && f2 !== f1) { o.frequency.exponentialRampToValueAtTime(f2, t + dauer); }
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + (an || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
            o.connect(g); g.connect(master); o.start(t); o.stop(t + dauer + 0.03); M.zahl += 1;
        }
        function zisch(t, dauer, laut, art, freq) {
            var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
            s.buffer = rausch; f.type = art; f.frequency.value = freq;
            g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
            s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5, dauer + 0.03); M.zahl += 1;
        }
        /* ein Sechzehntel des Liedes zum Zeitpunkt t; stufe 0 = nur Schlagzeug und Bass, 1 = mit Melodie, 2 = mit Glitzer */
        function schlag(s, t, stufe) {
            var im = s % 16, takt = LIED[Math.floor(s / 16) % 4], f;
            if (s === 288) {                                    /* Schlussakkord */
                osz('sine', 150, 45, t, 0.3, 0.55); zisch(t, 1.1, 0.22, 'highpass', 5000);
                [262, 330, 392, 523, 1047].forEach(function (x) { osz('triangle', x, x, t, 1.3, 0.11, 0.02); });
                return;
            }
            if (s > 288) { return; }
            if (im % 4 === 0) { osz('sine', 150, 45, t, 0.24, 0.55); osz('triangle', 900, 180, t, 0.03, 0.1); }          /* Bassdrum auf jedem Schlag */
            if (im === 4 || im === 12) { zisch(t, 0.17, 0.26, 'highpass', 1700); osz('triangle', 230, 150, t, 0.1, 0.16); }   /* Snare auf 2 und 4 */
            if (im % 4 === 2) { zisch(t, 0.11, 0.1, 'highpass', 7500); }                                                /* offene Hi-Hat dazwischen */
            else if (stufe >= 2 || im % 4 === 0) { zisch(t, 0.035, 0.05, 'highpass', 9000); }
            if (im % 2 === 0) { f = takt.bass * (im % 4 === 2 ? 2 : 1); osz('triangle', f, f, t, 0.2, 0.3); osz('square', f, f, t, 0.16, 0.035); }   /* Disco-Bass: Grundton, Oktave */
            if (stufe >= 1 && im % 2 === 0) { f = takt.mel[im / 2]; if (f) { osz('square', f, f, t, 0.24, 0.05); osz('triangle', f, f, t, 0.26, 0.07); } }
            if (stufe >= 2) { f = takt.feld[[0, 2, 1, 3][im % 4]] * 4; osz('sine', f, f, t, 0.1, 0.035); }
        }
        /* je Bild: alles einplanen, was in der naechsten Zehntelsekunde des Liedes faellig wird */
        M.lauf = function (liedZeit, stufe) {
            var ok = bereit(), ab;
            while (naechst * S16 < liedZeit + 0.1) {
                ab = naechst * S16 - liedZeit;
                if (ok && ab > -0.08) { try { schlag(naechst, ac.currentTime + Math.max(0, ab), stufe); } catch (e) { /* still */ } }
                naechst += 1;
            }
        };
        M.treffer = function (bahn, perfekt, liedZeit) {
            if (!bereit()) { return; }
            try {
                var f = LIED[Math.floor(liedZeit / BEAT / 4) % 4].feld[bahn] * 2, t = ac.currentTime;
                osz('triangle', f, f, t, 0.28, 0.2); osz('sine', f * 2, f * 2, t, 0.2, 0.07);
                if (perfekt) { osz('sine', f * 4, f * 6, t + 0.03, 0.2, 0.05); }
            } catch (e) { /* still */ }
        };
        /* bei jedem Tipp: ein angehaltener Tongenerator (Tablet war kurz weg) darf nur aus einer Beruehrung heraus wieder anlaufen */
        M.wecke = function () { if (ac && ac.state !== 'running' && !M.stumm) { LB.ton.audio(); } };
        M.leer = function () { if (bereit()) { try { osz('sine', 170, 90, ac.currentTime, 0.09, 0.16); } catch (e) { /* still */ } } };
        M.pause = function (an) {
            if (!bereit()) { return; }
            try {
                filt.frequency.cancelScheduledValues(ac.currentTime);
                filt.frequency.setTargetAtTime(an ? 420 : 16000, ac.currentTime, an ? 0.05 : 0.12);
                if (an) { osz('sawtooth', 420, 55, ac.currentTime, 0.55, 0.12); }
            } catch (e) { /* still */ }
        };
        M.zustand = function () { return ac ? ac.state : 'kein Tongenerator'; };
        M.stopp = function () {
            if (!ac || !master) { return; }
            try { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(0, ac.currentTime); filt.disconnect(); master.disconnect(); } catch (e) { /* still */ }
            master = null; ac = null; M.stumm = true;
        };
        /* nur fuer den Test: einen Takt wirklich einplanen, egal ob der Tongenerator schon laeuft */
        M.probe = function () {
            var vorher = M.zahl, s;
            if (!LB.ton.audio()) { return 'kein Tongenerator'; }
            bereit(); if (!ac) { return 'kein Tongenerator'; }
            for (s = 0; s < 16; s++) { schlag(s, ac.currentTime + 0.05 + s * S16, 2); }
            schlag(288, ac.currentTime + 3, 2);
            return (M.zahl - vorher) + ' Klaenge fuer einen Takt, Tongenerator ' + ac.state;
        };
        return M;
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
        for (i = 0; i < zacken * 2; i++) { a = -Math.PI / 2 + i * Math.PI / zacken; rad = i % 2 ? r * innen : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
        c.closePath();
    }
    /* Zeichen der vier Bahnen (auch ohne Farbe unterscheidbar): Stern, Ring, Blitz, Raute */
    function zeichen(c, nr, x, y, r) {
        if (nr === 0) { stern(c, x, y, r, 5, 0.45); }
        else if (nr === 1) { c.beginPath(); c.arc(x, y, r * 0.9, 0, 7); c.moveTo(x + r * 0.45, y); c.arc(x, y, r * 0.45, 0, 7, true); }
        else if (nr === 2) {
            c.beginPath(); c.moveTo(x + r * 0.25, y - r); c.lineTo(x - r * 0.6, y + r * 0.15); c.lineTo(x - r * 0.05, y + r * 0.15); c.lineTo(x - r * 0.3, y + r);
            c.lineTo(x + r * 0.6, y - r * 0.2); c.lineTo(x + r * 0.05, y - r * 0.2); c.closePath();
        } else { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.85, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.85, y); c.closePath(); }
    }

    var POSEN = ['rb-jubel', 'rb-wink', 'rb-flug', 'rb-idle'];
    var SPIEL = {
        id: 'disco', art: 'spass', n: 'Robo-Disco', bild: '🪩', braucht: 'ruecken-hightech-a',
        start: function (B) {
            var S = LB.stand, F = LB.spass.neu(B, { spiel: 'disco', dauer: DAUER, ziel: ZIEL, tipp: 'Tippe das Feld, wenn die Kugel da ist!' });
            F.feld.innerHTML = '<canvas></canvas><div class="di-rob"><div class="di-halt di-h0"><div class="di-eins">' +
                LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div></div></div>';
            var cv = LB.q('canvas', F.feld), c = cv.getContext('2d'), rob = LB.q('.di-rob', F.feld), halt = LB.q('.di-halt', F.feld), eins = LB.q('.di-eins', F.feld), svg = LB.q('svg', rob);
            var W = 0, H = 0, padH = 0, padB = 0, padY = 0, luecke = 12, yA = 0, hr = 0, wr = 0, robTop = 0, py = 0, rN = 40, px = [0, 0, 0, 0], xA = [0, 0, 0, 0];
            var gestartet = false, zeit = 0, poseNr = 3, haltNr = 0, dunkel = 0, i;
            var blitz = [0, 0, 0, 0], dumpf = [0, 0, 0, 0], teilchen = [], texte = [], ringe = [], flecken = [], serieZoom = 0;
            var musik = musikNeu(), w = welt(Math.random, melde);
            F.extra.noten = w.noten.length; F.extra.treffer = 0; F.extra.perfekt = 0; F.extra.verpasst = 0; F.extra.leer = 0; F.extra.besteSerie = 0; F.extra.ueberhitzt = 0;

            function groesse() {
                var r = F.feld.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1), k;     /* viel Licht uebereinander: 1,5-fach reicht und schont das Tablet */
                W = r.width || 1; H = r.height || 1;
                cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                c.setTransform(dpr, 0, 0, dpr, 0, 0);
                padH = LB.klemm(H * 0.2, 120, 200); padB = (W - luecke * 5) / 4; padY = H - padH - luecke; py = padY + padH / 2;
                yA = padY - LB.klemm(H * 0.26, 170, 330);
                hr = Math.max(120, Math.min((yA + 4 - 76) / 0.966, W * 0.58 / 0.755)); wr = hr * 0.755; robTop = yA + 4 - hr * 0.966;
                rN = Math.min(padH * 0.25, padB * 0.3, 46);
                for (k = 0; k < 4; k++) { px[k] = luecke + padB / 2 + k * (padB + luecke); xA[k] = W / 2 + (k - 1.5) * wr * 0.27; }
                rob.style.height = hr + 'px'; rob.style.left = (W / 2 - wr / 2) + 'px'; rob.style.top = robTop + 'px';
            }
            groesse();
            for (i = 0; i < 16; i++) { flecken.push({ a: Math.random() * 6.3, r: 0.25 + Math.random() * 0.75, v: 0.25 + Math.random() * 0.3, f: i % 4 }); }

            /* Ort einer Kugel: p = 0 an der Buehne, 1 im Feld, danach rollt sie unten hinaus */
            function ort(n, t) {
                var p = 1 - (n.t - t) / WEG, y0 = yA + 16;
                return { p: p, x: xA[n.b] + (px[n.b] - xA[n.b]) * p, y: y0 + (py - y0) * p, s: 0.55 + 0.45 * Math.min(1, Math.max(0, p)) };
            }
            function stieb(x, y, n, farben, kraft, form) {
                for (var k = 0; k < n; k++) {
                    var a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * (kraft || 300);
                    teilchen.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, l: 0.45 + Math.random() * 0.4, f: LB.wahl(farben), r: 3 + Math.random() * 5, form: form || 'kreis', d: Math.random() * 6 });
                }
            }
            function schrift(x, y, t, farbe, gr) { texte.push({ x: x, y: y, t: t, f: farbe, gr: gr || 1, l: 1 }); }
            function einmal(klasse) { eins.classList.remove('di-dreh', 'di-hops', 'di-ups'); void eins.offsetWidth; eins.classList.add(klasse); }
            /* neue Tanzfigur: Arme ueber die Klasse des Roboters, Haltung ueber den Rahmen darum */
            function pose(k, h) {
                if (k == null) { do { k = Math.floor(Math.random() * 4); } while (k === poseNr); }
                if (h == null) { do { h = 1 + Math.floor(Math.random() * 8); } while (h === haltNr); }
                poseNr = k; haltNr = h;
                svg.setAttribute('class', 'rb ' + POSEN[k]); halt.className = 'di-halt di-h' + h;
            }

            function melde(was, a, b, perfekt) {
                var x, y, f;
                if (was === 'treffer') {
                    x = px[a.b]; y = py; f = BAHN[a.b];
                    F.punkt(b); F.extra.treffer = w.treffer; F.extra.perfekt = w.perfekt; F.extra.besteSerie = w.beste;
                    blitz[a.b] = 1; serieZoom = 1;
                    musik.treffer(a.b, perfekt, w.t);
                    stieb(x, y, perfekt ? 22 : 12, [f[0], '#ffffff', '#fff3a0'], perfekt ? 420 : 300, perfekt ? 'stern' : 'kreis');
                    ringe.push({ x: x, y: y, l: 0.4, f: f[0], r: rN });
                    schrift(x, padY - 16, '+' + b, perfekt ? '#fff3a0' : '#ffffff', b > 2 ? 1.6 : (perfekt ? 1.25 : 1));
                    pose();
                    if (w.serie % 5 === 0) { einmal('di-dreh'); } else if (perfekt) { einmal('di-hops'); }
                    rob.style.filter = 'drop-shadow(0 0 ' + (10 + Math.min(20, w.serie * 2)) + 'px ' + f[0] + ')';
                    if (perfekt) { var r = F.feld.getBoundingClientRect(); LB.fx.funken(r.left + x, r.top + y, ['✨', '⭐'], 5); }
                    if (w.serie % 10 === 0) {               /* zehn am Stueck: Konfetti, Fanfare, alle Lichter */
                        LB.fx.konfetti(); LB.ton.spiel(w.serie >= 20 ? 'kapsel' : 'gut');
                        schrift(W / 2, robTop + hr * 0.3, w.serie + '×!', '#ff9df0', 2.4);
                        for (x = 0; x < 4; x++) { stieb(px[x], py, 14, [BAHN[x][0], '#ffffff'], 460, 'stern'); blitz[x] = 1; }
                    }
                } else if (was === 'verpasst') {
                    F.extra.verpasst = w.verpasst; dumpf[a.b] = 0.5;
                    if (b >= 3) { pose(3, 0); einmal('di-ups'); rob.style.filter = ''; }
                } else if (was === 'leer') {
                    F.extra.leer = w.leer; dumpf[a] = 0.35; musik.leer();
                } else if (was === 'ueberhitzt') {
                    F.extra.leer = w.leer; F.extra.ueberhitzt = w.ueberhitzt;
                    F.bumm(); musik.pause(true); pose(3, 0); einmal('di-ups'); rob.style.filter = '';
                    for (x = 0; x < 4; x++) { stieb(px[x], py, 8, ['#9aa7b8', '#5d6880'], 220); }
                } else if (was === 'wieder') {
                    musik.pause(false); LB.ton.spiel('zelle'); for (x = 0; x < 4; x++) { blitz[x] = 0.7; }
                }
            }

            function schritt(dt) {
                var k, d;
                zeit += dt;
                if (!gestartet) { return; }
                w.schritt(dt);
                musik.lauf(w.t, w.aus ? 0 : (w.stimmung >= 8 ? 2 : (w.stimmung >= 2 ? 1 : 0)));
                dunkel += ((w.aus ? 1 : 0) - dunkel) * Math.min(1, dt * 8);
                serieZoom = Math.max(0, serieZoom - dt * 4);
                for (k = 0; k < 4; k++) { blitz[k] = Math.max(0, blitz[k] - dt * 3.5); dumpf[k] = Math.max(0, dumpf[k] - dt); }
                for (k = teilchen.length - 1; k >= 0; k--) {
                    d = teilchen[k]; d.l -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 700 * dt; d.d += dt * 6;
                    if (d.l <= 0) { teilchen.splice(k, 1); }
                }
                for (k = ringe.length - 1; k >= 0; k--) { d = ringe[k]; d.l -= dt; d.r += dt * 260; if (d.l <= 0) { ringe.splice(k, 1); } }
                for (k = texte.length - 1; k >= 0; k--) { d = texte[k]; d.l -= dt; d.y -= dt * 70; if (d.l <= 0) { texte.splice(k, 1); } }
                if (w.t > 72 * BEAT + 0.4 && poseNr !== 0 && !w.aus) { pose(0, 5); einmal('di-hops'); }       /* Schlusspose */
            }

            function mal() {
                var t = w.t, takt = t / BEAT, puls = gestartet ? Math.exp(-(takt - Math.floor(takt)) * 4) : 0.25, an = 1 - dunkel;
                var stufe = w.stimmung / 12 * an, fieber = w.serie >= 10 && S.einstellungen.effekte !== false, farbton = (t * 40) % 360, g, k, n, o, x, y, r, e, zahl, licht, bb, bh, sx2, sy2;

                /* Wand */
                g = c.createLinearGradient(0, 0, 0, yA);
                g.addColorStop(0, fieber ? 'hsl(' + farbton + ',60%,14%)' : '#12082e'); g.addColorStop(1, fieber ? 'hsl(' + ((farbton + 60) % 360) + ',65%,24%)' : '#2a1160');
                c.fillStyle = g; c.fillRect(0, 0, W, yA + 20);
                /* Lautstaerke-Balken an der Wand */
                zahl = 20; bb = W / zahl;
                for (k = 0; k < zahl; k++) {
                    bh = (0.12 + 0.88 * Math.abs(Math.sin(k * 1.7 + Math.floor(t / S16) * 2.1))) * (yA - 90) * 0.55 * (0.3 + 0.7 * puls) * (0.35 + 0.65 * stufe) * (0.25 + 0.75 * an);
                    c.fillStyle = 'hsla(' + ((k * 18 + farbton) % 360) + ',90%,60%,' + (0.22 + 0.25 * stufe) + ')';
                    rr(c, k * bb + 4, yA + 10 - bh, bb - 8, bh, 6); c.fill();
                }
                /* Lichtflecken der Discokugel */
                c.globalCompositeOperation = 'lighter';
                flecken.forEach(function (fl) {
                    var a = fl.a + t * fl.v, fx = W / 2 + Math.cos(a) * W * 0.55 * fl.r, fy = 80 + (0.5 + 0.5 * Math.sin(a * 1.3 + fl.f)) * (yA - 110);
                    c.fillStyle = BAHN[fl.f][0]; c.globalAlpha = (0.1 + 0.25 * puls) * (0.4 + 0.6 * stufe) * an + 0.04;
                    c.beginPath(); c.ellipse(fx, fy, 16 + fl.r * 10, 10 + fl.r * 6, a, 0, 7); c.fill();
                });
                /* Scheinwerfer */
                licht = 2 + Math.round(stufe * 4);
                for (k = 0; k < licht; k++) {
                    x = W * (k + 0.5) / licht; e = x + Math.sin(t * (0.8 + k * 0.13) + k * 1.9) * W * 0.28; r = 50 + W * 0.05;
                    g = c.createLinearGradient(x, 50, e, H * 0.82);
                    g.addColorStop(0, BAHN[(k + (fieber ? Math.floor(takt) : 0)) % 4][0]); g.addColorStop(1, 'rgba(0,0,0,0)');
                    c.globalAlpha = (0.16 + (S.einstellungen.effekte === false ? 0.05 : 0.2) * puls + 0.12 * stufe) * (0.15 + 0.85 * an);     /* Effekte aus: Licht blinkt kaum */
                    c.fillStyle = g; c.beginPath(); c.moveTo(x - 7, 50); c.lineTo(x + 7, 50); c.lineTo(e + r, H * 0.82); c.lineTo(e - r, H * 0.82); c.closePath(); c.fill();
                }
                c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
                /* Discokugel links, Lautsprecher neben der Buehne */
                bb = (W - wr) / 2; x = bb * 0.5; r = LB.klemm(bb * 0.3, 26, 56); y = 84 + r;
                c.strokeStyle = '#8f9bb5'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - r); c.stroke();
                g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#b9c6e6'); g.addColorStop(1, '#4a567a');
                c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#0e1420'; c.lineWidth = 3; c.stroke();
                c.save(); c.beginPath(); c.arc(x, y, r - 1.5, 0, 7); c.clip(); c.strokeStyle = 'rgba(14,20,32,.45)'; c.lineWidth = 1.5;
                for (k = -3; k <= 3; k++) {
                    c.beginPath(); c.ellipse(x, y + k * r * 0.28, r, r * 0.12, 0, 0, 7); c.stroke();
                    c.beginPath(); c.ellipse(x + Math.sin(t * 0.8 + k * 0.45) * r, y, Math.abs(Math.cos(t * 0.8 + k * 0.45)) * r * 0.3 + 1, r, 0, 0, 7); c.stroke();
                }
                for (k = 0; k < 5; k++) {
                    o = t * 1.6 + k * 1.3; c.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.5 * puls) * an + ')';
                    c.fillRect(x + Math.cos(o) * r * 0.6 - 4, y + Math.sin(o * 1.7) * r * 0.6 - 4, 8, 8);
                }
                c.restore();
                bb = Math.min(150, (W - wr) / 2 - 26); bh = bb * 1.45;
                if (bb > 60) {
                    [-1, 1].forEach(function (seite) {
                        var bx = W / 2 + seite * (wr * 0.5 + bb * 0.5 + 12) - bb / 2, by = yA + 22 - bh, q;
                        c.fillStyle = '#161a2c'; c.strokeStyle = '#0e1420'; c.lineWidth = 3; rr(c, bx, by, bb, bh, 12); c.fill(); c.stroke();
                        c.fillStyle = '#232a44'; rr(c, bx + 7, by + 7, bb - 14, bh - 14, 8); c.fill();
                        [[0.3, 0.19], [0.7, 0.3]].forEach(function (m) {
                            q = m[1] * bb * (1 + 0.14 * puls * an);
                            c.fillStyle = '#0b0e1a'; c.beginPath(); c.arc(bx + bb / 2, by + bh * m[0], q * 1.12, 0, 7); c.fill();
                            c.fillStyle = '#3a4468'; c.beginPath(); c.arc(bx + bb / 2, by + bh * m[0], q, 0, 7); c.fill(); c.stroke();
                            c.fillStyle = BAHN[seite < 0 ? 1 : 0][0]; c.globalAlpha = 0.35 + 0.6 * puls * an; c.beginPath(); c.arc(bx + bb / 2, by + bh * m[0], q * 0.42, 0, 7); c.fill(); c.globalAlpha = 1;
                        });
                    });
                }
                /* Tanzboden */
                g = c.createLinearGradient(0, yA, 0, H); g.addColorStop(0, fieber ? 'hsl(' + ((farbton + 180) % 360) + ',55%,26%)' : '#3a1c78'); g.addColorStop(1, '#0c0620');
                c.fillStyle = g; c.fillRect(0, yA + 14, W, H - yA);
                c.strokeStyle = 'rgba(255,255,255,' + (0.07 + 0.08 * puls * an) + ')'; c.lineWidth = 2;
                for (k = 0; k < 7; k++) { e = Math.pow((k + (takt - Math.floor(takt))) / 7, 1.8); y = yA + 16 + e * (H - yA); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
                for (k = -6; k <= 6; k++) { c.beginPath(); c.moveTo(W / 2 + k * wr * 0.2, yA + 14); c.lineTo(W / 2 + k * W * 0.22, H); c.stroke(); }
                /* Buehne */
                r = wr * 0.66;
                c.fillStyle = '#1a1030'; c.strokeStyle = '#0e1420'; c.lineWidth = 3; c.beginPath(); c.ellipse(W / 2, yA + 20, r, 22, 0, 0, 7); c.fill(); c.stroke();
                c.fillStyle = fieber ? 'hsl(' + farbton + ',80%,62%)' : '#7a4dff'; c.beginPath(); c.ellipse(W / 2, yA + 6, r, 22, 0, 0, 7); c.fill(); c.stroke();
                c.fillStyle = 'rgba(255,255,255,' + (0.18 + 0.4 * puls * an) + ')'; c.beginPath(); c.ellipse(W / 2, yA + 6, r * 0.82, 15, 0, 0, 7); c.fill();
                /* Bahnen */
                for (k = 0; k < 4; k++) {
                    o = w.offen(k) && !w.aus;
                    g = c.createLinearGradient(0, yA + 16, 0, padY); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, BAHN[k][0]);
                    c.globalAlpha = (o ? 0.5 : 0.24) * (0.3 + 0.7 * an); c.fillStyle = g;
                    c.beginPath(); c.moveTo(xA[k] - rN * 0.5, yA + 16); c.lineTo(xA[k] + rN * 0.5, yA + 16); c.lineTo(px[k] + rN * 1.05, padY + 4); c.lineTo(px[k] - rN * 1.05, padY + 4); c.closePath(); c.fill();
                }
                c.globalAlpha = 1;
                /* Felder */
                for (k = 0; k < 4; k++) {
                    o = w.offen(k) && !w.aus; x = px[k] - padB / 2; e = blitz[k];
                    c.save(); c.translate(px[k], py); c.scale(1 + e * 0.05, 1 + e * 0.05); c.translate(-px[k], -py);
                    if (o) { c.fillStyle = BAHN[k][0]; c.globalAlpha = 0.35 + 0.25 * puls; rr(c, x - 7, padY - 7, padB + 14, padH + 14, 30); c.fill(); c.globalAlpha = 1; }
                    c.fillStyle = '#0e1420'; rr(c, x, padY + 7, padB, padH, 24); c.fill();
                    g = c.createLinearGradient(0, padY, 0, padY + padH);
                    if (w.aus) { g.addColorStop(0, '#59617a'); g.addColorStop(1, '#2c3245'); }
                    else { g.addColorStop(0, BAHN[k][0]); g.addColorStop(1, BAHN[k][1]); }
                    c.fillStyle = g; c.strokeStyle = '#0e1420'; c.lineWidth = 4; rr(c, x, padY, padB, padH, 24); c.fill(); c.stroke();
                    c.fillStyle = 'rgba(255,255,255,.22)'; rr(c, x + 10, padY + 8, padB - 20, padH * 0.2, 12); c.fill();
                    if (!o && !w.aus) { c.fillStyle = 'rgba(8,10,30,' + (0.3 + dumpf[k] * 0.6) + ')'; rr(c, x, padY, padB, padH, 24); c.fill(); }     /* ohne Kugel: gedimmt */
                    /* Zielring mit dem Zeichen der Bahn */
                    c.lineWidth = 6; c.strokeStyle = o ? '#ffffff' : 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(px[k], py, rN + 6 + (o ? puls * 4 : 0), 0, 7); c.stroke();
                    c.fillStyle = 'rgba(14,20,32,.35)'; c.beginPath(); c.arc(px[k], py, rN + 3, 0, 7); c.fill();
                    if (w.aus) {                 /* Pause: zwei Balken, der Ring laeuft ab, bis es weitergeht */
                        c.fillStyle = '#c3cede'; c.fillRect(px[k] - rN * 0.42, py - rN * 0.45, rN * 0.3, rN * 0.9); c.fillRect(px[k] + rN * 0.12, py - rN * 0.45, rN * 0.3, rN * 0.9);
                        c.strokeStyle = '#29e6ff'; c.lineWidth = 6; c.beginPath();
                        c.arc(px[k], py, rN + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * LB.klemm((w.hitze - HITZE_AN) / (HITZE_AUS - HITZE_AN), 0, 1)); c.stroke();
                    } else { c.fillStyle = 'rgba(255,255,255,' + (o ? 0.95 : 0.5) + ')'; zeichen(c, k, px[k], py, rN * 0.62); c.fill('evenodd'); }
                    if (e > 0) { c.fillStyle = 'rgba(255,255,255,' + e * 0.65 + ')'; rr(c, x, padY, padB, padH, 24); c.fill(); }
                    c.restore();
                }
                /* Kugeln */
                for (k = w.noten.length - 1; k >= 0; k--) {
                    n = w.noten[k];
                    if (n.t - t > WEG || n.zu === 1 || (n.zu === 2 && t - n.weg > 0.45) || !gestartet) { continue; }
                    o = ort(n, t); r = rN * o.s; x = o.x; y = o.y;
                    if (n.zu === 2) { c.globalAlpha = Math.max(0, 1 - (t - n.weg) / 0.45) * 0.7; c.fillStyle = '#6a7390'; c.beginPath(); c.arc(x, y, r * 0.9, 0, 7); c.fill(); c.globalAlpha = 1; continue; }
                    c.globalAlpha = Math.min(1, o.p * 12) * (0.35 + 0.65 * an);
                    c.fillStyle = BAHN[n.b][0]; c.globalAlpha *= 0.3; c.beginPath(); c.arc(x, y, r * 1.35, 0, 7); c.fill(); c.globalAlpha /= 0.3;
                    g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, BAHN[n.b][0]); g.addColorStop(1, BAHN[n.b][1]);
                    c.fillStyle = g; c.strokeStyle = '#0e1420'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
                    c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(14,20,32,.6)'; c.lineWidth = 2; zeichen(c, n.b, x, y, r * 0.55); c.fill('evenodd'); c.stroke();
                    c.globalAlpha = 1;
                }
                /* die ersten drei Male zeigt ein Pfeil auf das Feld, das jetzt dran ist */
                if (w.treffer < 3 && !w.aus) {
                    for (k = 0; k < 4; k++) {
                        if (!w.offen(k)) { continue; }
                        y = padY - 22 - Math.abs(Math.sin(t * 9)) * 18; r = rN * 0.62;
                        c.fillStyle = '#ffffff'; c.strokeStyle = '#0e1420'; c.lineWidth = 4; c.lineJoin = 'round';
                        c.beginPath(); c.moveTo(px[k], y); c.lineTo(px[k] - r, y - r); c.lineTo(px[k] - r * 0.4, y - r); c.lineTo(px[k] - r * 0.4, y - r * 2); c.lineTo(px[k] + r * 0.4, y - r * 2);
                        c.lineTo(px[k] + r * 0.4, y - r); c.lineTo(px[k] + r, y - r); c.closePath(); c.fill(); c.stroke();
                    }
                }
                /* Ringe, Funken, Zahlen */
                ringe.forEach(function (d) { c.globalAlpha = Math.max(0, d.l / 0.4); c.strokeStyle = d.f; c.lineWidth = 8; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.stroke(); });
                for (k = 0; k < teilchen.length; k++) {
                    o = teilchen[k]; c.globalAlpha = Math.max(0, Math.min(1, o.l * 2.5)); c.fillStyle = o.f;
                    if (o.form === 'stern') { c.save(); c.translate(o.x, o.y); c.rotate(o.d); stern(c, 0, 0, o.r * 1.6, 4, 0.38); c.fill(); c.restore(); }
                    else { c.beginPath(); c.arc(o.x, o.y, o.r, 0, 7); c.fill(); }
                }
                c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
                for (k = 0; k < texte.length; k++) {
                    o = texte[k]; c.globalAlpha = Math.min(1, o.l * 2.5); c.font = '900 ' + Math.round(38 * o.gr) + 'px "Arial Narrow", "Segoe UI", sans-serif';
                    c.lineWidth = 7; c.strokeStyle = '#0e1420'; c.strokeText(o.t, o.x, o.y); c.fillStyle = o.f; c.fillText(o.t, o.x, o.y);
                }
                c.globalAlpha = 1;
                /* Serie: Zahl im Stern rechts oben, waechst mit */
                if (w.serie >= 2) {
                    sx2 = W - (W - wr) / 4; sy2 = 84 + Math.min(70, (W - wr) / 4 * 0.9); r = Math.min(62, (W - wr) / 4 * 0.86) * (1 + serieZoom * 0.25 + Math.min(0.3, w.serie * 0.015));
                    c.save(); c.translate(sx2, sy2); c.rotate(Math.sin(t * 3) * 0.12);
                    c.fillStyle = w.serie >= 10 ? '#ff5ad2' : (w.serie >= 5 ? '#ff8a1e' : '#ffd23c'); c.strokeStyle = '#0e1420'; c.lineWidth = 4; stern(c, 0, 0, r, 10, 0.78); c.fill(); c.stroke();
                    c.fillStyle = '#ffffff'; c.font = '900 ' + Math.round(r * 0.8) + 'px "Arial Narrow", "Segoe UI", sans-serif'; c.lineWidth = 6; c.strokeText(w.serie, 0, 2); c.fillText(w.serie, 0, 2);
                    c.restore();
                }
                /* Pause nach dem Haemmern: das Licht geht aus, nur die Felder bleiben sichtbar */
                if (dunkel > 0.02) { c.fillStyle = 'rgba(4,4,16,' + dunkel * 0.4 + ')'; c.fillRect(0, 0, W, padY - 10); }
                rob.style.transform = 'translateY(' + (-puls * (6 + 10 * stufe) * an) + 'px) scale(' + (1 + puls * 0.025 * an) + ')';
                rob.classList.toggle('di-aus', w.aus);
            }

            /* Welche Bahn ist gemeint? Unten zaehlt die Spalte, auf dem Tanzboden die naechste Bahn (Kinder tippen gern auf die Kugel selbst) */
            function bahnBei(x, y) {
                var f = LB.klemm((y - yA - 16) / (py - yA - 16), 0, 1), best = 0, d = 1e9, k, m;
                for (k = 0; k < 4; k++) { m = Math.abs(xA[k] + (px[k] - xA[k]) * f - x); if (m < d) { d = m; best = k; } }
                return best;
            }
            function tipp(e) {
                var r, x, y;
                if (e.preventDefault) { e.preventDefault(); }
                if (F.tot()) { return; }
                if (!gestartet) { gestartet = true; F.los(); return; }          /* der erste Tipp startet die Musik */
                musik.wecke();
                r = F.feld.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top;
                if (y < yA - 6) { if (!w.aus) { einmal('di-dreh'); } return; }   /* Tipp auf den Roboter: er dreht sich, sonst nichts */
                w.tipp(bahnBei(x, y));
            }
            F.horche(F.feld, 'pointerdown', tipp);
            F.horche(window, 'keydown', function (e) {          /* am Rechner: Tasten 1 bis 4 oder D F J K */
                var k = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 }[e.code];
                if (k == null || e.repeat || F.tot()) { return; }
                if (!gestartet) { gestartet = true; F.los(); return; }
                w.tipp(k);
            });
            F.horche(window, 'resize', groesse);
            F.schleife(schritt, mal);

            /* Nur fuer tests\t-disco.js: die Bilder entstehen in virtueller Zeit, die Schleife laeuft dort nicht von selbst */
            SPIEL.test = {
                F: F, w: w, musik: musik,
                feld: function (k) { var r = F.feld.getBoundingClientRect(); return { x: r.left + px[k], y: r.top + py }; },
                kugel: function (n) { var r = F.feld.getBoundingClientRect(), o = ort(n, w.t); return { x: r.left + o.x, y: r.top + o.y }; },
                figur: function () { return svg.getAttribute('class') + ' / ' + halt.className; },
                vor: function (n, dt, vorher) {
                    for (var k = 0; k < n && !F.tot(); k++) {
                        if (vorher) { vorher(w, k); }
                        if (F.laeuft()) { F.zeit += dt; schritt(dt); }
                        if (F.zeit >= DAUER) { mal(); F.ende(false); return; }
                    }
                    mal();
                }
            };
            return function () { SPIEL.test = null; musik.stopp(); F.aufraeumen(); };
        }
    };
    SPIEL.welt = welt; SPIEL.werte = { dauer: DAUER, ziel: ZIEL, beat: BEAT, frueh: FRUEH, spaet: SPAET, perfekt: PERFEKT };
    LB.spiele.reg(SPIEL);
})();
