/* Spur: die Wege der Buchstaben in Grundschrift und die Rechnung dazu (ohne Bildschirm).
   Gebraucht vom Spiel "Laser-Naht" (js/spiele/naht.js).
   Formen und Schreibwege: selbst gezeichnet nach den Bewegungsgruppen der Grundschrift (Grundschulverband, "Kommentar fuer Lehrerinnen
   und Lehrer zur Kartei Teil 1", grundschulverband.de, gelesen 23.12.2026): von links nach rechts und von oben nach unten; Linksoval
   gegen den Uhrzeigersinn (o a d g q c e C O G Q); Abstrich mit Arkade (h m n r b p); Zickzack (v w V W M N A); Kleinbuchstaben mit
   Abstrich enden im Wendebogen; f und ß gehen in den Keller.
   Derselbe Kommentar: Waehlt ein Kind einen anderen Weg und der Buchstabe bleibt klar, hat der eigene Weg Vorrang. Darum:
   Striche in beliebiger Reihenfolge, Querstriche in beide Richtungen, bei M N A mehrere Wege.
   Masse: Grundlinie y = 100, Dach y = 0, Mittelband 42–100, Keller bis 142. */
(function () {
    'use strict';
    var LB = window.LB;
    var KLEIN = {
        a: ['M46 51 C38 38 8 38 8 71 C8 105 40 106 46 66 L46 44 L46 88 C46 98 53 102 60 95'],
        b: ['M10 0 L10 99 L10 66 C14 40 54 38 54 71 C54 104 18 106 10 88'],
        c: ['M50 52 C40 37 8 38 8 71 C8 104 40 106 52 90'],
        d: ['M46 51 C38 38 8 38 8 71 C8 105 40 106 46 66 L46 0 L46 88 C46 98 53 102 60 95'],
        e: ['M9 70 L50 70 C50 33 8 33 8 71 C8 105 40 106 52 90'],
        f: ['M46 8 C36 -5 22 2 22 22 L22 140', '-M6 44 L42 44'],
        g: ['M46 51 C38 38 8 38 8 71 C8 105 40 106 46 66 L46 44 L46 118 C46 146 18 146 8 130'],
        h: ['M10 0 L10 100 L10 66 C14 38 46 34 46 62 L46 88 C46 98 53 102 60 95'],
        i: ['M10 42 L10 88 C10 98 17 102 24 95', 'M10 20'],
        j: ['M26 42 L26 120 C26 142 10 146 2 134', 'M26 20'],
        k: ['M10 0 L10 100', 'M46 44 L13 72 L38 95 C44 101 50 101 56 95'],
        l: ['M10 0 L10 88 C10 98 17 102 24 95'],
        m: ['M10 42 L10 100 L10 64 C13 38 42 36 42 60 L42 100 L42 64 C45 38 74 36 74 60 L74 88 C74 98 81 102 88 95'],
        n: ['M10 42 L10 100 L10 66 C14 38 46 34 46 62 L46 88 C46 98 53 102 60 95'],
        o: ['M34 42 C0 42 0 100 34 100 C68 100 68 42 34 42'],
        p: ['M10 42 L10 142 L10 66 C14 40 54 38 54 71 C54 104 18 106 10 88'],
        q: ['M46 51 C38 38 8 38 8 71 C8 105 40 106 46 66 L46 44 L46 142'],
        r: ['M10 42 L10 100 L10 66 C14 46 28 38 44 47'],
        s: ['M46 51 C36 36 10 40 10 56 C10 74 48 66 48 84 C48 105 16 105 6 90'],
        t: ['M20 12 L20 86 C20 99 30 103 40 95', '-M4 44 L38 44'],
        u: ['M10 42 L10 78 C10 108 46 108 46 78 L46 42 L46 88 C46 98 53 102 60 95'],
        v: ['M6 42 L29 100 L52 42'],
        w: ['M6 42 L24 100 L42 46 L60 100 L78 42'],
        x: ['M8 42 L50 100', 'M50 42 L8 100'],
        y: ['M8 42 L30 96', 'M52 42 L14 142'],
        z: ['M8 42 L50 42 L8 100 L52 100'],
        'ß': ['M10 142 L10 26 C10 -8 48 -6 46 20 C45 38 34 44 24 45 C62 48 60 102 22 98']
    };
    var GROSS = {
        A: [['M4 100 L36 0 L68 100', '-M15 66 L57 66'], ['M36 0 L4 100', 'M36 0 L68 100', '-M15 66 L57 66']],
        B: ['M8 0 L8 100', 'M8 0 C60 0 60 48 10 48 C72 48 72 100 8 100'],
        C: ['M64 17 C46 -11 6 0 6 50 C6 102 48 111 66 84'],
        D: ['M8 0 L8 100', 'M8 0 C80 0 80 100 8 100'],
        E: ['M8 0 L8 100', '-M8 0 L54 0', '-M8 50 L48 50', '-M8 100 L54 100'],
        F: ['M8 0 L8 100', '-M8 0 L54 0', '-M8 50 L48 50'],
        G: ['M64 17 C46 -11 6 0 6 50 C6 104 44 108 64 90 L64 56 L42 56'],
        H: ['M8 0 L8 100', 'M58 0 L58 100', '-M8 50 L58 50'],
        I: ['M10 0 L10 100'],
        J: ['M40 0 L40 74 C40 108 12 108 4 88'],
        K: ['M8 0 L8 100', 'M56 0 L10 54 L58 100'],
        L: ['M8 0 L8 100 L54 100'],
        M: [['M8 100 L8 0 L42 62 L76 0 L76 100'], ['M8 0 L8 100', 'M8 0 L42 62 L76 0 L76 100']],
        N: [['M8 100 L8 0 L60 100 L60 0'], ['M8 0 L8 100', 'M8 0 L60 100 L60 0'], ['M8 0 L8 100', 'M8 0 L60 100', 'M60 0 L60 100']],
        O: ['M40 0 C-6 0 -6 100 40 100 C86 100 86 0 40 0'],
        P: ['M8 0 L8 100', 'M8 0 C68 0 68 56 8 56'],
        Q: ['M40 0 C-6 0 -6 100 40 100 C86 100 86 0 40 0', 'M48 74 L74 104'],
        R: ['M8 0 L8 100', 'M8 0 C66 0 66 54 10 54 L60 100'],
        S: ['M58 14 C42 -10 8 -3 8 25 C8 54 60 46 60 74 C60 107 16 108 4 84'],
        T: ['M34 0 L34 100', '-M4 0 L64 0'],
        U: ['M8 0 L8 66 C8 112 60 112 60 66 L60 0'],
        V: ['M4 0 L36 100 L68 0'],
        W: ['M4 0 L25 100 L46 18 L67 100 L88 0'],
        X: ['M6 0 L60 100', 'M60 0 L6 100'],
        Y: ['M6 0 L35 50', 'M64 0 L35 50 L35 100'],
        Z: ['M6 0 L58 0 L6 100 L60 100']
    };
    /* Umlaute = Grundbuchstabe und zwei Punkte */
    [['ä', 'a', 18, 40, 20], ['ö', 'o', 24, 46, 20], ['ü', 'u', 18, 40, 20]].forEach(function (u) { KLEIN[u[0]] = KLEIN[u[1]].concat(['M' + u[2] + ' ' + u[4], 'M' + u[3] + ' ' + u[4]]); });
    [['Ä', 'A', 14, 58], ['Ö', 'O', 26, 54], ['Ü', 'U', 22, 46]].forEach(function (u) {
        var p = ['M' + u[2] + ' -20', 'M' + u[3] + ' -20'], g = GROSS[u[1]];
        GROSS[u[0]] = Array.isArray(g[0]) ? g.map(function (w) { return w.concat(p); }) : g.concat(p);
    });

    var SCHRITT = 2;                                       /* Abstand der Stuetzpunkte */
    /* Weg in Punkte zerlegen: M x y, L x y, C … (nur diese drei), danach gleichmaessig alle SCHRITT Einheiten */
    function punkte(d) {
        var t = d.replace(/([MLC])/g, ' $1 ').trim().split(/\s+/), i = 0, roh = [], x = 0, y = 0, k, a, u, v;
        function z() { return parseFloat(t[i++]); }
        while (i < t.length) {
            k = t[i++];
            if (k === 'M' || k === 'L') { x = z(); y = z(); roh.push([x, y]); }
            else if (k === 'C') {
                do {
                    a = [x, y, z(), z(), z(), z(), z(), z()];
                    for (u = 1; u <= 40; u++) {
                        v = u / 40;
                        roh.push([0, 1].map(function (n) { var w = 1 - v; return w * w * w * a[n] + 3 * w * w * v * a[2 + n] + 3 * w * v * v * a[4 + n] + v * v * v * a[6 + n]; }));
                    }
                    x = a[6]; y = a[7];
                } while (i < t.length && !/[MLC]/.test(t[i]));
            }
        }
        return gleich(roh, SCHRITT);
    }
    function abst(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }
    function laenge(p) { var s = 0, i; for (i = 1; i < p.length; i++) { s += abst(p[i - 1], p[i]); } return s; }
    function gleich(p, schritt) {
        var aus = [p[0]], rest = 0, i, l, t;
        for (i = 1; i < p.length; i++) {
            l = abst(p[i - 1], p[i]); t = schritt - rest;
            while (t <= l) { aus.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t / l, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t / l]); t += schritt; }
            rest = l - (t - schritt);
        }
        if (p.length > 1 && abst(aus[aus.length - 1], p[p.length - 1]) > 0.2) { aus.push(p[p.length - 1]); }
        return aus;
    }

    var fertig = {};
    /* { z, b: Breite, wege: [[Strich…]…] }, Strich = { d, pts, punkt: nur ein Tupfer, hin: geht in beide Richtungen } */
    function hol(z) {
        var roh, b = 0;
        if (fertig[z]) { return fertig[z]; }
        roh = KLEIN[z] || GROSS[z];
        if (!roh) { return null; }
        if (!Array.isArray(roh[0])) { roh = [roh]; }
        roh = roh.map(function (w) {
            return w.map(function (d) {
                var hin = d.charAt(0) === '-', p;
                d = hin ? d.slice(1) : d; p = punkte(d);
                p.forEach(function (q) { b = Math.max(b, q[0]); });
                return { d: d, pts: p, punkt: p.length === 1, hin: hin };
            });
        });
        return (fertig[z] = { z: z, b: b, wege: roh });
    }

    /* ---------- Fuehrer: folgt dem Finger auf der Rille ----------
       unten(p), zieh(p), hoch(): Finger auf, bewegt, ab. Antwort: { los, fort, fertig: Strich, ab: abgerutscht } */
    var NAH = 16, WEG = 27, START = 25, FENSTER = 12;
    function fuehrer(z) {
        var B = hol(z), getan = [], akt = null, wahl = [], letzt = null, F = {}, abGemeldet = false;
        function wegeOffen() { return B.wege.filter(function (w) { return getan.every(function (d) { return w.some(function (s) { return s.d === d; }); }); }); }
        function offen() {
            var da = {}, aus = [];
            wegeOffen().forEach(function (w) { w.forEach(function (s) { if (getan.indexOf(s.d) < 0 && !da[s.d]) { da[s.d] = 1; aus.push(s); } }); });
            return aus;
        }
        function spuren(s) { var a = [{ s: s, pts: s.pts, i: 0 }]; if (s.hin) { a.push({ s: s, pts: s.pts.slice().reverse(), i: 0 }); } return a; }
        function nahe(p, r, ohnePunkt) {
            var aus = [];
            offen().forEach(function (s) { if (!(ohnePunkt && s.punkt)) { spuren(s).forEach(function (x) { x.a = abst(p, x.pts[0]); if (x.a <= r) { aus.push(x); } }); } });
            return aus.sort(function (a, b) { return a.a - b.a; });
        }
        function abschliessen(x) { getan.push(x.s.d); akt = null; wahl = []; return x.s; }
        /* einen Schritt weiter auf einer Spur; liefert den Abstand zum naechsten Punkt voraus */
        function schritt(x, p) {
            var j, best = x.i, m = 1e9, a, e = Math.min(x.pts.length - 1, x.i + FENSTER);
            for (j = x.i; j <= e; j++) { a = abst(p, x.pts[j]); if (a < m - 0.001) { m = a; best = j; } }
            if (m <= NAH) { x.i = best; }
            return m;
        }
        function einzeln(p, aus) {
            var x, a, m;
            if (!akt && wahl.length) {                      /* mehrere Striche beginnen hier: die Bewegung entscheidet */
                wahl.forEach(function (y) { y.m = schritt(y, p); });
                m = wahl.slice().sort(function (y, w) { return w.i - y.i; });
                if (m[0].i >= 5 && (m.length < 2 || m[0].i - m[1].i >= 3 || m[0].i >= 14)) { akt = m[0]; wahl = []; aus.fort = true; }
                return;
            }
            if (!akt) {                                     /* ohne Absetzen weiter in den naechsten Strich */
                x = nahe(p, 9, true);
                if (x.length) { wahl = x; aus.los = true; }
                return;
            }
            a = akt.i; m = schritt(akt, p);
            if (akt.i > a) { aus.fort = true; }
            if (m > WEG) { if (!abGemeldet) { aus.ab = true; abGemeldet = true; } } else if (m <= NAH) { abGemeldet = false; }
            if (akt.i >= akt.pts.length - 2) { aus.fertig = abschliessen(akt); }
        }
        /* So viele Stuetzpunkte duerfen am Ende fehlen (wer neben der Rille faehrt, hebt frueher ab): 12 bis 20 Einheiten */
        function rest(x) { return Math.max(6, Math.min(10, x.pts.length * 0.16)); }
        F.unten = function (p) {
            var n, aus = {};
            letzt = p; abGemeldet = false;
            if (akt) {
                if (abst(p, akt.pts[akt.i]) <= START) { aus.los = true; return aus; }
                if (abst(p, akt.pts[0]) <= START) { akt.i = 0; aus.los = true; return aus; }
                aus.daneben = true; return aus;
            }
            n = nahe(p, START);
            if (!n.length) { aus.daneben = true; return aus; }
            if (n[0].s.punkt) { aus.fertig = abschliessen(n[0]); return aus; }
            wahl = n.filter(function (x) { return !x.s.punkt && x.a <= n[0].a + 8; }); aus.los = true;
            return aus;
        };
        F.zieh = function (p) {
            var aus = {}, n, i, q = letzt;
            if (!letzt) { return aus; }
            n = Math.max(1, Math.ceil(abst(letzt, p) / 3));
            for (i = 1; i <= n; i++) { einzeln([q[0] + (p[0] - q[0]) * i / n, q[1] + (p[1] - q[1]) * i / n], aus); if (F.fertig()) { break; } }
            letzt = p;
            return aus;
        };
        F.hoch = function () {
            var aus = {}, kurz;
            letzt = null; wahl = [];
            /* dieselbe Spur, aber mit Absetzen (N in drei Strichen): Der kuerzere Strich ist hier zu Ende */
            if (akt && akt.pts.length - 1 - akt.i > rest(akt)) {
                kurz = offen().filter(function (s) { var e = s.pts.length - 1; return s !== akt.s && !s.punkt && Math.abs(e - akt.i) <= 6 && abst(s.pts[0], akt.pts[0]) < 1 && abst(s.pts[e], akt.pts[e] || [999, 999]) < 3; })[0];
                if (kurz) { aus.fertig = abschliessen({ s: kurz }); return aus; }
            }
            if (akt && akt.pts.length - 1 - akt.i <= rest(akt)) { aus.fertig = abschliessen(akt); }
            else if (akt && akt.i < 4) { akt = null; }
            return aus;
        };
        F.fertig = function () { return B.wege.some(function (w) { return w.length === getan.length && w.every(function (s) { return getan.indexOf(s.d) >= 0; }); }); };
        F.offen = offen;
        F.jetzt = function () { return akt; };
        F.getan = function () { return getan.slice(); };
        /* der Strich, der als naechster gezeigt wird (beim ersten Weg bleiben, solange er noch passt) */
        F.naechster = function () { return akt ? akt.s : ((wegeOffen()[0] || []).filter(function (s) { return getan.indexOf(s.d) < 0; })[0] || null); };
        return F;
    }

    /* ---------- Freihand: Ist das der gesuchte Buchstabe? ----------
       Vergleicht zwei Punktwolken (Verfahren "$P", Vatavu, Anthony, Wobbrock 2012): Zahl, Reihenfolge und Richtung der Striche sind egal,
       nur die Form zaehlt. Groesse und Platz ebenso – darum sind o und O, s und S … hier gleich. */
    var N = 48, GLEICH = ['cC', 'oO', 'öÖ', 'sS', 'vV', 'wW', 'xX', 'zZ', 'uU', 'üÜ', 'kK', 'pP', 'lI', 'yY', 'jJ'];
    function wolke(striche) {
        var l = striche.map(laenge), g = l.reduce(function (a, b) { return a + b; }, 0) || 1, zahl, aus = [], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, m, cx = 0, cy = 0;
        zahl = l.map(function (x) { return Math.max(3, Math.round(N * x / g)); });
        while ((m = zahl.reduce(function (a, b) { return a + b; }, 0)) !== N) { zahl[zahl.indexOf(Math.max.apply(null, zahl))] += m > N ? -1 : 1; }
        striche.forEach(function (s, i) {
            var n = zahl[i], k, ziel, weg, j;
            for (k = 0; k < n; k++) {
                ziel = l[i] * k / Math.max(1, n - 1); weg = 0; j = 1;
                while (j < s.length - 1 && weg + abst(s[j - 1], s[j]) < ziel) { weg += abst(s[j - 1], s[j]); j++; }
                if (s.length < 2 || l[i] < 0.01) { aus.push(s[0].slice()); }
                else { m = Math.min(1, (ziel - weg) / (abst(s[j - 1], s[j]) || 1)); aus.push([s[j - 1][0] + (s[j][0] - s[j - 1][0]) * m, s[j - 1][1] + (s[j][1] - s[j - 1][1]) * m]); }
            }
        });
        aus.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
        m = Math.max(x1 - x0, y1 - y0, 1);
        aus.forEach(function (p) { cx += p[0] / N; cy += p[1] / N; });
        return aus.map(function (p) { return [(p[0] - cx) / m, (p[1] - cy) / m]; });
    }
    function wolkenAbstand(a, b) {
        var best = 1e9, s;
        function lauf(x, y, start) {
            var frei = [], summe = 0, i = start, n, j, m, k, d, g = 0;
            for (j = 0; j < N; j++) { frei.push(j); }
            for (n = 0; n < N; n++) {
                m = 1e9; k = 0;
                for (j = 0; j < frei.length; j++) { d = abst(x[i], y[frei[j]]); if (d < m) { m = d; k = j; } }
                frei.splice(k, 1); summe += m * (1 - n / N); g += 1 - n / N; i = (i + 1) % N;
            }
            return summe / g;
        }
        for (s = 0; s < N; s += 7) { best = Math.min(best, lauf(a, b, s), lauf(b, a, s)); }
        return best;
    }
    var muster = null;
    function alleMuster() {
        if (!muster) { muster = Object.keys(KLEIN).concat(Object.keys(GROSS)).map(function (z) { return { z: z, w: wolke(hol(z).wege[0].map(function (s) { return s.pts; })) }; }); }
        return muster;
    }
    function gleichwertig(a, b) { return a === b || GLEICH.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }); }
    var GRENZE = 0.13, VORSPRUNG = 1.12;
    /* striche = [[[x, y], …], …] → { ok, d: Abstand zum Ziel, best: aehnlichstes Zeichen, db } */
    function pruefe(striche, z) {
        var s = striche.filter(function (x) { return x.length; }), w, d = 1e9, db = 1e9, best = '', alle, gross, tupfer;
        if (!s.length || !hol(z)) { return { ok: false, d: 9, best: '', db: 9 }; }
        w = wolke(s);
        alleMuster().forEach(function (m) { var a = wolkenAbstand(w, m.w); if (gleichwertig(m.z, z)) { d = Math.min(d, a); } if (a < db) { db = a; best = m.z; } });
        /* Die Punkte von i j ä ö ü sind klein und fallen im Vergleich kaum auf: Es muessen genug kurze Tupfer da sein */
        alle = [].concat.apply([], s); gross = Math.max.apply(null, [0, 1].map(function (k) { var v = alle.map(function (p) { return p[k]; }); return Math.max.apply(null, v) - Math.min.apply(null, v); }));
        tupfer = s.filter(function (x) { return laenge(x) < 0.25 * gross; }).length;
        return { ok: d <= GRENZE && d <= db * VORSPRUNG && tupfer >= hol(z).wege[0].filter(function (x) { return x.punkt; }).length, d: d, best: best, db: db };
    }

    LB.spur = { KLEIN: KLEIN, GROSS: GROSS, hol: hol, punkte: punkte, laenge: laenge, abst: abst, fuehrer: fuehrer, pruefe: pruefe, gleichwertig: gleichwertig };
})();
