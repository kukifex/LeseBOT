/* Spiel "Laser-Naht": Krakel hat Zeichen aus den Blechschildern gesaegt. Das Kind faehrt mit dem Finger (oder Stift) die Rille entlang,
   die Naht glueht, das Schild ist wieder ganz. Formen: Grundschrift, die Schrift der Schule (Wege und Rechnung: js/mod/spur.js).
   Warum: Wer einen Buchstaben selbst schreibt, praegt ihn sich besser ein als beim Ansehen; dazu steht jeder Buchstabe in einem Wort mit
   Bild ("_ma" 👵), damit Laut und Zeichen zusammenbleiben.
   Je Buchstabe drei Schritte (LB.stand.naht.b[z].gut):  0 = ein Funke macht es vor, dann nachfahren / 1–2 = nur die Rille /
   ab 3 = ohne Rille aus dem Kopf (geprueft wird nur die Form; passt sie nicht, erscheint die Rille wieder, ohne Panne).
   Letzter Moment jeder Runde: ein ganzes kurzes Wort nachfahren – und dann das passende Bild finden (das ist echtes Lesen).
   Schreiben zaehlt nicht als Lese-Beleg fuer den Buchstaben (g: []); eigene Auswertung: LB.naht.html().
   Abrutschen kostet nichts; ab dem vierten Mal zaehlt der Moment nicht mehr als "allein". Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    var ANSAGE = { spur: 'Fahr mit dem Finger die Rille entlang. Fang beim Punkt an.', frei: 'Welches Zeichen fehlt? Mal es auf das Blech. Dann drück auf Fertig.', wort: 'Fahr alle Rillen entlang. Was steht dann auf dem Schild?', bild: 'Was steht auf dem Schild? Tippe das Bild an.' };
    var INTRO = 'Krakel hat Zeichen aus den Schildern gesägt! Schweiß sie mit dem Laser wieder ein.';
    var LOB = ['Das hält!', 'Fest wie Stahl!', 'Super Naht!', 'Das glüht!', 'Bombenfest!'];
    var OBEN = -34, UNTEN = 152, LUECKE = 20;

    function kl(z) { return z.toLowerCase(); }
    /* Alle Buchstaben, die dran sein koennen: freigegeben, und es gibt ein lesbares Wort mit Bild dazu */
    function liste() {
        var W = LB.inhalt.woerter(LB.lernen.bekannt()).filter(function (w) { return w.text.length <= 9; }), m = {}, aus = [];
        LB.lernen.bekannt().forEach(function (g) {
            if (g.length !== 1) { return; }
            [g === 'ß' ? '' : g.toUpperCase(), g].forEach(function (z) {
                if (!z || !LB.spur.hol(z)) { return; }
                var l = W.filter(function (w) { return z === g ? einzeln(w.text, g) > 0 : w.text.charAt(0) === z && w.g.indexOf(g) >= 0 && einzeln(kl(w.text), g) === 0; });
                if (l.length && !m[z]) { m[z] = 1; aus.push({ id: 'na-' + z, text: z, g: [g], w: l }); }
            });
        });
        return aus;
    }
    /* Stelle des Buchstabens im Wort, aber nur, wo er fuer sich steht (nicht das u in "au", nicht das s in "sch") */
    function einzeln(wort, g) {
        var i = 0, st = LB.spiele.hol('check').intern.stuecke(wort), k;
        for (k = 0; k < st.length; k++) { if (st[k].t === g) { return i; } i += st[k].t.length; }
        return -1;
    }
    function kurze() { return LB.inhalt.woerter(LB.lernen.bekannt()).filter(function (w) { return w.text.length >= 2 && w.text.length <= 4 && w.text.split('').every(function (z) { return LB.spur.hol(z); }); }); }
    function stand() { var S = LB.stand; if (!S.naht || typeof S.naht !== 'object') { S.naht = { b: {} }; } if (!S.naht.b) { S.naht.b = {}; } return S.naht; }
    function buch(z) { var b = stand().b; return b[z] || (b[z] = { n: 0, gut: 0, z: 0 }); }
    function schritt(z) { var g = buch(z).gut; return g >= 3 ? 3 : (g >= 1 ? 2 : 1); }

    function punkteText(p, bis) { var s = '', i; for (i = 0; i <= bis && i < p.length; i++) { s += (i ? ' ' : '') + p[i][0].toFixed(1) + ',' + p[i][1].toFixed(1); } return s; }
    function strichSvg(s, klasse) { return s.punkt ? '<circle class="' + klasse + ' tupf" cx="' + s.pts[0][0] + '" cy="' + s.pts[0][1] + '" r="9"/>' : '<path class="' + klasse + '" d="' + s.d + '"/>'; }

    var blick = null;
    LB.spiele.reg({
        id: 'naht', art: 'schreiben', n: 'Laser-Naht', bild: '👨‍🏭', ab: 2,
        bereit: function () { return liste().length >= 5; },
        intern: { liste: liste, kurze: kurze, einzeln: einzeln, stand: stand, buch: buch, schritt: schritt, jetzt: function () { return blick ? blick() : null; } },
        start: function (B) {
            var L = liste();
            if (L.length < 5) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var a = null, art = '', wort = null, ziel = null, zeichen = [], dran = 0, F = null, zu = true, abzahl = 0, gewarnt = false, gesperrt = {}, wortWeg = {};
            var zeiger = null, stift = false, frei = [], strich = null, demo = null, raf = 0, teilchen = [], letzterTon = 0, spitze = null, leinwand, ctx, ppu = 1;
            var R = LB.runde.neu(B, { spiel: 'naht', neu: neu, hilfe: function () { hilf(); }, intro: INTRO });
            R.mitte.innerHTML = '<div class="nt-oben"></div>';
            R.feld.innerHTML = '<div class="nt-halle"><div class="nt-blech"><i></i><i></i><i></i><i></i><svg class="nt-svg" preserveAspectRatio="xMidYMid meet"></svg><canvas class="nt-funken"></canvas></div>' +
                '<div class="nt-leiste"><button class="nt-k nt-zeig" aria-label="Zeig es mir"><span>👀</span></button><button class="nt-k nt-weg" aria-label="Wegwischen"><span>🧽</span></button>' +
                '<button class="knopf los nt-ok"><span class="ic">🔥</span><span class="wort">Fertig</span></button></div><div class="nt-bilder"></div></div>';
            var oben = LB.q('.nt-oben', B), blech = LB.q('.nt-blech', B), svg = LB.q('.nt-svg', B), kZeig = LB.q('.nt-zeig', B), kWeg = LB.q('.nt-weg', B), kOk = LB.q('.nt-ok', B), bilder = LB.q('.nt-bilder', B), halle = LB.q('.nt-halle', B);
            leinwand = LB.q('.nt-funken', B); ctx = leinwand.getContext('2d');

            /* ---------- Aufbau ---------- */
            function neu() {
                var W;
                zu = true; abzahl = 0; gewarnt = false; frei = []; strich = null; zeiger = null; demo = null; dran = 0; ziel = null;
                bilder.innerHTML = ''; halle.className = 'nt-halle'; blech.className = 'nt-blech';
                W = R.nr === R.n - 1 ? kurze() : [];
                if (W.length >= 3) { return neuWort(LB.lernen.zieh(W, {})); }
                neuZeichen();
            }
            function neuZeichen() {
                var l, z;
                ziel = LB.lernen.zieh(L, gesperrt); gesperrt[ziel.id] = 1; z = ziel.text;
                /* gross und klein desselben Buchstabens nicht in einer Runde, wenn genug andere da sind */
                L.forEach(function (x) { if (kl(x.text) === kl(z)) { gesperrt[x.id] = 1; } });
                l = ziel.w.filter(function (w) { return !wortWeg[w.id]; }); l = l.length ? l : ziel.w;
                l = l.slice().sort(function (x, y) { return x.text.length - y.text.length; }).slice(0, 8);
                wort = LB.wahl(l); wortWeg[wort.id] = 1;
                art = schritt(z) === 3 ? 'frei' : 'spur';
                a = LB.lernen.eigene({ spiel: 'naht', stufe: 'schreiben', art: art === 'frei' ? 'frei' : 'nachfahren', item: ziel.id, zielText: z, g: [], zettel: { wort: wort.text, bild: wort.bild } });
                zeichen = [{ z: z, x: 0 }];
                malOben(false); male(); weiterMit(0);
                R.aufgabe(a, ANSAGE[art]);
                if (R.nr > 0) { LB.fx.sag(ANSAGE[art], { dauer: 2600 }); }
                (function (w) { R.spaeter(function () { if (!zu && wort === w) { LB.ton.sprich(w.text); } }, R.nr > 0 ? 2700 : 7600); })(wort);      /* erst nach Pikos Ansage */
                if (art === 'spur' && schritt(z) === 1) { R.spaeter(function () { if (F && !F.getan().length && !F.jetzt() && zeiger === null) { macheVor(); } }, 700); }
            }
            function neuWort(w) {
                var x = 0;
                wort = w; art = 'wort';
                a = LB.lernen.eigene({ spiel: 'naht', stufe: 'wort', art: 'schild', item: w.id, zielText: w.text, optionen: auswahl(w) });
                zeichen = w.text.split('').map(function (z) { var e = { z: z, x: x }; x += LB.spur.hol(z).b + LUECKE; return e; });
                malOben(false); male(); weiterMit(0);
                R.aufgabe(a, ANSAGE.wort);
                if (R.nr > 0) { LB.fx.sag(ANSAGE.wort, { dauer: 2600 }); }
            }
            /* drei Bilder: das Wort und zwei, die man nicht mit ihm verwechselt – moeglichst mit gleichem Anfang */
            function auswahl(w) {
                var W = LB.misch(LB.inhalt.woerter(LB.lernen.bekannt()).filter(function (x) { return x.id !== w.id && x.bild !== w.bild && !LB.inhalt.verwechselbar(x.text, w.text); })), aus = [w];
                W.sort(function (x, y) { return (y.text.charAt(0) === w.text.charAt(0) ? 1 : 0) - (x.text.charAt(0) === w.text.charAt(0) ? 1 : 0); });
                W.forEach(function (x) { if (aus.length < 3 && !aus.some(function (y) { return LB.inhalt.verwechselbar(x.text, y.text) || x.bild === y.bild; })) { aus.push(x); } });
                return LB.misch(aus).map(function (x) { return { text: x.text, ok: x.id === w.id, bild: x.bild }; });
            }
            function malOben(ganz) {
                var t = wort.text, i;
                if (art === 'wort') { oben.innerHTML = '<span class="nt-bild frage">' + (ganz ? wort.bild : '❓') + '</span>'; return; }
                i = ziel.text === kl(ziel.text) ? einzeln(t, ziel.text) : 0;
                oben.innerHTML = '<button class="nt-bild" aria-label="Das Wort anhören">' + wort.bild + '</button><span class="nt-wort lesetext">' + LB.esc(t.slice(0, i)) +
                    (ganz ? '<b>' + LB.esc(ziel.text) + '</b>' : '<i></i>') + LB.esc(t.slice(i + 1)) + '</span>';
            }
            function breite() { var e = zeichen[zeichen.length - 1]; return e.x + LB.spur.hol(e.z).b; }
            function male() {
                var b = breite(), rand = art === 'wort' ? 24 : 60, s;
                svg.setAttribute('viewBox', (-rand) + ' ' + OBEN + ' ' + (b + 2 * rand) + ' ' + (UNTEN - OBEN));
                s = '<rect class="nt-band" x="-900" y="42" width="2400" height="58"/><path class="nt-grund" d="M-900 100 H1500"/>';
                zeichen.forEach(function (e, i) {
                    var w = LB.spur.hol(e.z).wege[0];
                    s += '<g class="nt-z" data-i="' + i + '" transform="translate(' + e.x + ' 0)">';
                    if (art !== 'frei') { s += w.map(function (x) { return strichSvg(x, 'nt-rand'); }).join('') + w.map(function (x) { return strichSvg(x, 'nt-rille'); }).join(''); }
                    s += '<g class="nt-naehte"></g><g class="nt-zeichen"></g></g>';
                });
                svg.innerHTML = s + '<circle class="nt-kopf" r="9" cx="-999" cy="0"/>';
                halle.classList.toggle('ohne', art === 'frei');
                kWeg.hidden = kOk.hidden = art !== 'frei'; kZeig.hidden = false;
                masse(); R.spaeter(masse, 60);
            }
            function masse() {
                var r = blech.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
                leinwand.width = Math.max(1, Math.round(r.width * d)); leinwand.height = Math.max(1, Math.round(r.height * d)); ctx.setTransform(d, 0, 0, d, 0, 0);
                ppu = svg.getBoundingClientRect().height / (UNTEN - OBEN) || 1;
            }
            function gruppe(i) { return LB.q('.nt-z[data-i="' + i + '"]', svg); }
            function weiterMit(i) {
                dran = i; F = LB.spur.fuehrer(zeichen[i].z); zu = false;
                LB.qa('.nt-z', svg).forEach(function (g, k) { g.classList.toggle('dran', k === i); g.classList.toggle('spaeter', k > i); });
                malPunkt();
            }
            /* Startpunkt mit Pfeil am naechsten Strich */
            function malPunkt() {
                var g = gruppe(dran), box = g && LB.q('.nt-zeichen', g), s, p, q, w, i;
                if (!box) { return; }
                if (art === 'frei' || !F || F.fertig()) { box.innerHTML = ''; return; }
                s = F.naechster(); i = F.jetzt() ? F.jetzt().i : 0; s = F.jetzt() ? { pts: F.jetzt().pts, punkt: false } : s;
                if (!s) { box.innerHTML = ''; return; }
                p = s.pts[i]; q = s.pts[Math.min(s.pts.length - 1, i + 9)]; w = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
                box.innerHTML = '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><circle class="nt-start" r="10"/>' + (s.punkt ? '' : '<path class="nt-pfeil" transform="rotate(' + w.toFixed(0) + ')" d="M-4 0 H5 M1 -4.5 L5.5 0 L1 4.5"/>') + '</g>';
            }
            function naht(i) { return LB.q('.nt-naehte', gruppe(i)); }
            function malNaht() {
                var n = naht(dran), j = F.jetzt(), alt = LB.q('.lauf', n);
                if (!j) { if (alt) { alt.remove(); } return; }
                if (!alt) { alt = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); alt.setAttribute('class', 'nt-naht lauf'); n.appendChild(alt); }
                alt.setAttribute('points', punkteText(j.pts, j.i));
            }
            function kopfAn(p) { var k = LB.q('.nt-kopf', svg), x = zeichen[dran].x; if (p) { k.setAttribute('cx', p[0] + x); k.setAttribute('cy', p[1]); } else { k.setAttribute('cx', -999); } }

            /* ---------- Funken ---------- */
            function spruehe(px, py, n) {
                var i, w;
                for (i = 0; i < n && teilchen.length < 90; i++) { w = -Math.PI * LB.rnd(); teilchen.push({ x: px, y: py, vx: Math.cos(w) * (60 + LB.rnd() * 200), vy: Math.sin(w) * (60 + LB.rnd() * 220), t: 0.35 + LB.rnd() * 0.4 }); }
                if (!raf) { letztBild = 0; raf = requestAnimationFrame(bildlauf); }
            }
            var letztBild = 0;
            function bildlauf(t) {
                var dt = Math.min(0.05, letztBild ? (t - letztBild) / 1000 : 0.016), i, k, r;
                letztBild = t; raf = 0;
                if (R.tot()) { return; }
                if (demo) { demoSchritt(dt); }
                r = leinwand.getBoundingClientRect(); ctx.clearRect(0, 0, r.width, r.height); ctx.lineCap = 'round';
                for (i = teilchen.length - 1; i >= 0; i--) {
                    k = teilchen[i]; k.t -= dt; if (k.t <= 0) { teilchen.splice(i, 1); continue; }
                    k.vy += 700 * dt; k.x += k.vx * dt; k.y += k.vy * dt;
                    ctx.strokeStyle = k.t > 0.4 ? '#fffbe0' : (k.t > 0.2 ? '#ffd23c' : '#ff8a1e'); ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x - k.vx * 0.025, k.y - k.vy * 0.025); ctx.stroke();
                }
                if (demo || teilchen.length) { raf = requestAnimationFrame(bildlauf); }
            }
            /* Punkt der Rille → Stelle auf der Leinwand */
            function aufBlech(p) { var m = svg.getScreenCTM(), r = blech.getBoundingClientRect(); return m ? [m.a * (p[0] + zeichen[dran].x) + m.e - r.left - blech.clientLeft, m.d * p[1] + m.f - r.top - blech.clientTop] : [0, 0]; }

            /* ---------- Vormachen: ein Funke faehrt alle Striche ab ---------- */
            function macheVor() {
                var n = naht(dran);
                if (art === 'frei' || zu || !F || F.fertig()) { return; }
                demo = { s: (LB.spur.hol(zeichen[dran].z).wege.filter(function (w) { return F.getan().every(function (d) { return w.some(function (s) { return s.d === d; }); }); })[0] || []).filter(function (s) { return F.getan().indexOf(s.d) < 0; }), nr: 0, i: 0, pause: 0.25 };
                demo.el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); demo.el.setAttribute('class', 'nt-demo'); n.appendChild(demo.el);
                blech.classList.add('vor');
                if (!raf) { letztBild = 0; raf = requestAnimationFrame(bildlauf); }
            }
            function demoSchritt(dt) {
                var s = demo.s[demo.nr], p, q;
                if (demo.pause > 0) { demo.pause -= dt; return; }
                if (!s) { return demoAus(); }
                demo.i += dt * 48; p = s.pts[Math.min(s.pts.length - 1, Math.floor(demo.i))]; kopfAn(p);
                q = LB.q('[data-n="' + demo.nr + '"]', demo.el);
                if (!q) { q = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); q.setAttribute('data-n', demo.nr); demo.el.appendChild(q); }
                q.setAttribute('points', s.punkt ? p[0] + ',' + p[1] + ' ' + (p[0] + 0.1) + ',' + p[1] : punkteText(s.pts, Math.floor(demo.i)));
                if (demo.i >= s.pts.length + 2) { demo.nr += 1; demo.i = 0; demo.pause = demo.nr < demo.s.length ? 0.3 : 0.5; }
            }
            function demoAus() { if (demo) { if (demo.el) { demo.el.remove(); } demo = null; kopfAn(null); blech.classList.remove('vor'); malPunkt(); } }

            /* ---------- Finger ---------- */
            function ort(e) { var m = svg.getScreenCTM(); return m ? [(e.clientX - m.e) / m.a - zeichen[dran].x, (e.clientY - m.f) / m.d] : [0, 0]; }
            function zisch(p, n) {
                var b = aufBlech(p), t = LB.jetzt();
                spruehe(b[0], b[1], n || 2);
                if (t - letzterTon > 110) { letzterTon = t; LB.ton.spiel('zisch'); }
            }
            function runter(e) {
                var p, r;
                if (R.tot() || zu || !F || (zeiger !== null && !(e.pointerType === 'pen' && !stift))) { return; }
                e.preventDefault(); demoAus();
                zeiger = e.pointerId; stift = e.pointerType === 'pen';
                try { blech.setPointerCapture(e.pointerId); } catch (x) { /* kuenstliche Klicks im Test */ }
                p = ort(e);
                if (art === 'frei') { strich = [p]; frei.push(strich); malFrei(); zisch(p, 3); return; }
                r = F.unten(p);
                if (r.daneben) { zeiger = null; blink(); return; }
                antwort(r, p);
            }
            function ziehen(e) {
                var p, r;
                if (zeiger !== e.pointerId || zu || !F) { return; }
                e.preventDefault(); p = ort(e);
                if (art === 'frei') { if (strich && LB.spur.abst(strich[strich.length - 1], p) > 1.5) { strich.push(p); malFrei(); zisch(p, 1); } return; }
                r = F.zieh(p); antwort(r, p);
            }
            function hoch(e) {
                if (zeiger !== e.pointerId) { return; }
                zeiger = null; stift = false;
                if (art === 'frei') { strich = null; kopfAn(null); return; }
                if (F && !zu) { antwort(F.hoch(), null); malPunkt(); kopfAn(null); }
            }
            function blink() { var g = gruppe(dran), k = g && LB.q('.nt-start', g); LB.ton.spiel('klick'); if (k) { k.classList.remove('hier'); void k.getBoundingClientRect(); k.classList.add('hier'); } }
            function antwort(r, p) {
                var j = F.jetzt();
                if (r.fertig) {
                    naht(dran).insertAdjacentHTML('beforeend', strichSvg(r.fertig, 'nt-naht'));
                    LB.ton.spiel('schraube'); zisch(r.fertig.pts[r.fertig.pts.length - 1], 10); malNaht(); malPunkt();
                    if (F.fertig()) { return zeichenFertig(); }
                }
                if (r.fort && j) { malNaht(); kopfAn(j.pts[j.i]); zisch(j.pts[j.i], 2); LB.q('.nt-zeichen', gruppe(dran)).innerHTML = ''; }
                if (r.ab) {
                    abzahl += 1; LB.ton.spiel('puff'); blech.classList.remove('ab'); void blech.offsetWidth; blech.classList.add('ab'); malPunkt();
                    if (abzahl >= 4 && !gewarnt) { gewarnt = true; a.hilfe = true; LB.fx.sag('Ganz langsam! Bleib in der Rille.', { dauer: 2000 }); }
                }
            }
            function malFrei() {
                naht(0).innerHTML = frei.map(function (s) { return '<polyline class="nt-naht" points="' + punkteText(s.length > 1 ? s : [s[0], [s[0][0] + 0.1, s[0][1]]], 9999) + '"/>'; }).join('');
            }

            /* ---------- Geschafft? ---------- */
            function zeichenFertig() {
                zu = true; zeiger = null; kopfAn(null); gruppe(dran).classList.add('ganz'); gruppe(dran).classList.remove('dran');
                if (art === 'wort' && dran < zeichen.length - 1) { LB.ton.spiel('einrasten'); R.spaeter(function () { weiterMit(dran + 1); }, 260); return; }
                if (art === 'wort') { return R.spaeter(frage, 500); }
                buche(!a.hilfe); fertig();
            }
            function buche(gut) { var b = buch(ziel.text); b.n += 1; b.z = LB.jetzt(); if (gut) { b.gut += 1; } else if (art === 'frei' || b.gut >= 3) { b.gut = 1; } }
            function fertig() {
                zu = true; blech.classList.add('fertig'); malOben(true); LB.ton.spiel('einrasten');
                R.versuch(a, { text: ziel.text, ok: true });
                R.geschafft(a, blech, { zeichen: [wort.bild, '✨', '🔥'], lob: wort.text + '! ' + LB.wahl(LOB), pause: 2300 });
            }
            function pruefeFrei() {
                var e;
                if (zu || art !== 'frei') { return; }
                if (!frei.length) { LB.fx.ruettel(blech); return LB.fx.sag('Mal erst das Zeichen auf das Blech.', { dauer: 2000 }); }
                e = LB.spur.pruefe(frei, ziel.text);
                LB.speicher.ereignis('naht', { was: 'frei', z: ziel.text, ok: e.ok, best: e.best, d: Math.round(e.d * 1000) / 1000, db: Math.round(e.db * 1000) / 1000, striche: frei.length });
                if (e.ok) { buche(true); gruppe(0).classList.add('ganz'); return fertig(); }
                R.versuch(a, { text: 'andere Form' + (e.best ? ' (wie ' + e.best + ')' : ''), ok: false });
                mitRille('Fast! Hier ist die Rille. Fahr sie entlang.');
            }
            /* aus "aus dem Kopf" wird nachfahren */
            function mitRille(text) {
                a.hilfe = true; buch(ziel.text).gut = 1; art = 'spur'; frei = []; strich = null; zeiger = null;
                male(); weiterMit(0); R.aufgabe(a, ANSAGE.spur); a.hilfe = true;
                LB.fx.sag(text, { dauer: 2400 }); R.spaeter(macheVor, 900);
            }
            function hilf() {
                if (!a || R.tot()) { return; }
                if (halle.classList.contains('raten')) { LB.qa('.nt-b', bilder).forEach(function (k, i) { if (a.optionen[i].ok) { k.classList.add('tipp'); } }); return; }
                if (zu) { return; }
                if (art === 'frei') { return mitRille('Schau, so geht es.'); }
                macheVor(); LB.fx.sag('Schau, so geht es.', { dauer: 1800 });
            }
            /* Wort fertig: Was steht da? */
            function frage() {
                halle.classList.add('raten'); kZeig.hidden = true;
                bilder.innerHTML = a.optionen.map(function (o, i) { return '<button class="nt-b" data-i="' + i + '">' + o.bild + '</button>'; }).join('');
                R.aufgabe(a, ANSAGE.bild); a.start = LB.jetzt(); LB.fx.sag(ANSAGE.bild, { dauer: 2400 });
            }
            function rate(k) {
                var i = parseInt(k.dataset.i, 10);
                if (k.disabled || a.fertig) { return; }
                if (R.versuch(a, i)) {
                    a.fertig = true; k.classList.add('da'); malOben(true); blech.classList.add('fertig');
                    LB.qa('.nt-b', bilder).forEach(function (x) { if (x !== k) { x.classList.add('weg'); } });
                    return R.geschafft(a, k, { zeichen: [wort.bild, '✨', '🔥'], lob: wort.text + '! ' + LB.wahl(LOB), pause: 2300 });
                }
                k.disabled = true; k.classList.add('weg');
                if (R.fehl(a, k)) { hilf(); }
            }
            blech.addEventListener('pointerdown', runter); blech.addEventListener('pointermove', ziehen); blech.addEventListener('pointerup', hoch); blech.addEventListener('pointercancel', hoch);
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button');
                if (!k || R.tot()) { return; }
                if (k.classList.contains('nt-b')) { return rate(k); }
                if (zu) { return; }
                if (k === kZeig) { LB.speicher.ereignis('naht', { was: 'zeig', z: zeichen[dran].z, art: art }); if (art === 'frei') { return mitRille('Schau, so geht es.'); } if (art === 'spur' && schritt(ziel.text) > 1) { a.hilfe = true; } demoAus(); return macheVor(); }
                if (k === kWeg) { frei = []; strich = null; malFrei(); return LB.ton.spiel('puff'); }
                if (k === kOk) { pruefeFrei(); }
            });
            R.mitte.addEventListener('click', function (e) { if (art !== 'wort' && e.target.closest('.nt-bild')) { LB.ton.sprich(wort.text); } });
            window.addEventListener('resize', masse);
            blick = function () { return { a: a, art: art, wort: wort, ziel: ziel, zeichen: zeichen, dran: dran, F: F, zu: zu, demo: !!demo, svg: svg, blech: blech, ab: abzahl }; };
            R.start();
            return function () { window.removeEventListener('resize', masse); if (raf) { cancelAnimationFrame(raf); raf = 0; } blick = null; R.aufraeumen(); };
        }
    });

    /* Auswertung: welche Buchstaben gehen schon aus dem Kopf? */
    LB.naht = {
        html: function () {
            var b = stand().b, k = Object.keys(b).filter(function (z) { return b[z].n; }).sort(function (x, y) { return x.localeCompare(y, 'de'); });
            function reihe(t, l) { return l.length ? '<br><b>' + t + ':</b> <span class="lesetext">' + l.map(LB.esc).join(' ') + '</span>' : ''; }
            if (!k.length) { return ''; }
            return '<div class="el-kasten"><b>Buchstaben schreiben (Spiel „Laser-Naht“, Grundschrift)</b>' +
                reihe('aus dem Kopf', k.filter(function (z) { return b[z].gut > 3; })) + reihe('als Nächstes aus dem Kopf', k.filter(function (z) { return b[z].gut === 3; })) +
                reihe('mit Rille sicher', k.filter(function (z) { return b[z].gut === 1 || b[z].gut === 2; })) + reihe('noch mit Vormachen', k.filter(function (z) { return b[z].gut < 1; })) + '</div>';
        }
    };
})();
