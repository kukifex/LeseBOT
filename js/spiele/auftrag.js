/* Lese-Spiel "Lackier-Auftrag": Krakel hat dem eigenen Roboter die Farbe abgewaschen – er steht grau grundiert in der
   Lackierkabine. Auf dem Auftragszettel steht ein kurzer Satz, was zu malen ist ("Mal den Kopf rot."). Farbtopf antippen
   (nur Farbe, kein Schild), dann ein Teil des Roboters: es nimmt die Farbe sofort an. "Fertig" prueft den Auftrag.
   Stimmt er: der Roboter stellt sich stolz hin, die Farbe bleibt fuer den Rest der Runde. Stimmt er nicht: die Farbe tropft
   wieder ab (zurueck auf den Stand vor diesem Auftrag) und es geht noch einmal.
   Warum: Verstehen von Anfang an ("lies und mal") – und der Wechsel zwischen Lesen und Malen haelt Kinder bei der Sache.
   Drei Stufen: ein Auftrag / zwei Auftraege auf einem Zettel / ein Auftrag mit "nicht". Der Stand liegt in LB.stand.auftrag
   = { st: 1…3, v: [1 = allein geloest, 0 = nicht] }: hoch nach 4 von den letzten 5 allein, runter bei hoechstens 2 von 6.
   Gemalt wird nur auf einer Kopie fuer dieses Spiel: LB.stand.robot bleibt, wie er ist.
   Rahmen: LB.runde (README, "Game contract"). Ein Lesemoment = ein Zettel, ein Versuch = ein Druck auf "Fertig". */
(function () {
    'use strict';
    var LB = window.LB;
    var MIN = 6;                                          /* so viele lesbare Saetze braucht das Spiel (und jede hoehere Stufe) */
    var ANSAGE = 'Was steht auf dem Zettel? Tippe auf einen Farbtopf, dann auf deinen Roboter. Dann drück auf Fertig.';
    var INTRO = 'Krakel hat die Farbe abgewaschen! Mal, was auf dem Zettel steht: erst der Farbtopf, dann dein Roboter, dann Fertig.';
    var PATZER = ['Platsch! Die Farbe läuft wieder ab.', 'Oje, alles tropft herunter!', 'Blubb! Die Farbe hält nicht.', 'Pitsch, patsch – wieder ab!'];

    /* ---------- Teile und Farben: id bleibt fuer immer gleich (steht in der Auswertung) ----------
       w = Wort im Satz, art = Artikel im Wen-Fall, pron = Fuerwort im Wen-Fall, gr = Gruppen im Roboter-Bild */
    var TEILE = [
        { id: 'kopf', w: 'Kopf', art: 'den', pron: 'ihn', alt: { w: 'Helm', art: 'den', pron: 'ihn' }, gr: ['rb-kopfanker'] },
        { id: 'arme', w: 'Arme', art: 'die', pron: 'sie', gr: ['rb-armL', 'rb-armR'] },
        { id: 'bauch', w: 'Bauch', art: 'den', pron: 'ihn', gr: ['rb-torso', 'rb-kern', 'rb-extra'] },
        { id: 'beine', w: 'Beine', art: 'die', pron: 'sie', alt: { w: 'Hose', art: 'die', pron: 'sie' }, gr: ['rb-beine'] },
        { id: 'fuesse', w: 'Füße', art: 'die', pron: 'sie', gr: ['rb-fussL', 'rb-fussR'] }
    ];
    var FARBEN = [
        { id: 'rot', w: 'rot', f: '#e53935' }, { id: 'blau', w: 'blau', f: '#1e88e5' }, { id: 'gelb', w: 'gelb', f: '#fdd835', metall: '#dcb41c', tief: '#bd930f' },
        { id: 'gruen', w: 'grün', f: '#43a047' }, { id: 'lila', w: 'lila', f: '#8e24aa' }, { id: 'rosa', w: 'rosa', f: '#ff8fc0' },
        { id: 'braun', w: 'braun', f: '#8a5a2e', hell: 0.8 }, { id: 'schwarz', w: 'schwarz', f: '#232a36', hell: 0.45 }
    ];      /* hell: wie stark die hellen Toene aufgehellt werden (Schwarz soll schwarz bleiben); metall / tief: eigene dunkle Toene (Gelb wuerde sonst oliv) */
    /* Flaechen zum Antippen im Roboter-Bild (viewBox -200 -260 400 530): grosszuegige Rechtecke ueber den Teilen */
    var ZONEN = [
        { z: 'fuesse', x: -96, y: 198, b: 192, h: 68 }, { z: 'beine', x: -64, y: 94, b: 128, h: 104 },
        { z: 'bauch', x: -68, y: -82, b: 136, h: 176 }, { z: 'arme', x: -142, y: -114, b: 74, h: 236 }, { z: 'arme', x: 68, y: -114, b: 74, h: 236 },
        { z: 'kopf', x: -78, y: -230, b: 156, h: 148 }
    ];
    /* grau grundiert: so steht er da, bevor gemalt wird. Auch Warngelb, Glut, Horn und die Leuchtfarbe werden neutral –
       sonst saehe ein Teil schon gelb, rot oder gruen aus, bevor das Kind es gemalt hat; dunkles Metall wird mittelgrau, damit
       ein dunkles Bauteil nicht schon schwarz aussieht. */
    var GRUND = { a: '#c5cdda', b: '#e9edf3', m: '#97a3b4', d: '#606b7d', w: '#f6f8fb', y: '#dce2eb', r: '#b1bbca', e: '#8c97a9', g: '#f1fbff' };
    var TVON = {}, FVON = {};
    TEILE.forEach(function (t) { TVON[t.id] = t; });
    FARBEN.forEach(function (f) { FVON[f.id] = f; });

    function misch(hex, mit, anteil) {
        var a = parseInt(hex.slice(1), 16), b = parseInt(mit.slice(1), 16), aus = 0, i, x, y;
        for (i = 16; i >= 0; i -= 8) { x = (a >> i) & 255; y = (b >> i) & 255; aus = (aus << 8) | Math.round(x + (y - x) * anteil); }
        return '#' + ('000000' + aus.toString(16)).slice(-6);
    }
    /* Ein lackiertes Teil: ALLE Flaechen in Toenen der einen Farbe (Hauptflaechen satt, Zweitflaechen heller, Metall dunkler) –
       so ist bei jedem Bauteil unverwechselbar, welche Farbe es hat (auch bei Teilen, die fast nur aus dunklem Metall oder aus
       Leuchtflaechen bestehen), und die Form bleibt erkennbar. Glas, Schatten, Glanz und Umrisse bleiben. */
    function toene(f) {
        var x = f.f, h = f.hell || 1, tief = f.tief || misch(x, '#000000', 0.42);
        return { a: x, b: misch(x, '#ffffff', 0.5 * h), m: f.metall || misch(x, '#000000', 0.3), d: tief, w: misch(x, '#ffffff', 0.72 * h), y: misch(x, '#ffffff', 0.3 * h),
            r: misch(x, '#000000', 0.16), e: tief, g: misch(x, '#ffffff', 0.45 * h) };
    }

    /* ---------- Saetze aus Bausteinen ---------- */
    /* Frueher Stand: Ist "Mal die Arme rot." noch nicht lesbar, steht kurz "Arme rot." auf dem Zettel (kurz: true) – oder das andere
       Wort fuer dasselbe Teil (Kopf = Helm, Beine = Hose). Eigene IDs: vor = 'k-' (kurz) bzw. 'h-' / 'kh-' (anderes Wort). */
    function form(t, les) {
        var aus = null;
        [[t, false, ''], [t.alt, false, 'h-'], [t, true, 'k-'], [t.alt, true, 'kh-']].some(function (x) {
            var w = x[0];
            if (!w || !les(w.w) || (!x[1] && !(les('Mal') && les(w.art)))) { return false; }
            aus = { id: t.id, w: w.w, art: w.art, pron: w.pron, kurz: x[1], vor: x[2] };
            return true;
        });
        return aus;
    }
    function einer(t, f) { return t.kurz ? t.w + ' ' + f.w + '.' : 'Mal ' + t.art + ' ' + t.w + ' ' + f.w + '.'; }
    function fertig(s) { s.text = s.saetze.join(' '); s.g = LB.inhalt.braucht(s.text); return s; }
    function einfach(t, f) { var soll = {}; soll[t.id] = f.id; return fertig({ id: 'la-' + (t.vor || '') + t.id + '-' + f.id, st: 1, saetze: [einer(t, f)], soll: soll, nicht: null }); }
    function doppelt(t1, f1, t2, f2) {
        var soll = {}; soll[t1.id] = f1.id; soll[t2.id] = f2.id;
        return fertig({ id: 'la2-' + (t1.vor || '') + t1.id + '-' + f1.id + '-' + (t2.vor || '') + t2.id + '-' + f2.id, st: 2, saetze: [einer(t1, f1), einer(t2, f2)], soll: soll, nicht: null });
    }
    function nein(t, fn, f) {
        var soll = {}, nicht = {}; soll[t.id] = f.id; nicht[t.id] = fn.id;
        return fertig({ id: 'la3-' + (t.vor || '') + t.id + '-' + fn.id + '-' + f.id, st: 3, soll: soll, nicht: nicht,
            saetze: ['Mal ' + t.art + ' ' + t.w + ' nicht ' + fn.w + '.', 'Mal ' + t.pron + ' ' + f.w + '.'] });
    }
    /* Alle Saetze, deren Woerter mit den freigegebenen Zeichen lesbar sind, je Stufe (gemerkt, bis sich die Zeichen aendern) */
    var merk = { key: null, p: null };
    function pools() {
        var key = LB.lernen.bekannt().join(','), p = { 1: [], 2: [], 3: [] }, T = [], F = [];
        function les(w) { return LB.lernen.lesbar(w); }
        if (merk.key === key) { return merk.p; }
        T = TEILE.map(function (t) { return form(t, les); }).filter(Boolean);
        F = FARBEN.filter(function (f) { return les(f.w); });
        T.forEach(function (t) { F.forEach(function (f) { p[1].push(einfach(t, f)); }); });
        T.forEach(function (t1, i) {                       /* zwei Auftraege: immer von oben nach unten am Roboter, zwei verschiedene Farben */
            T.forEach(function (t2, j) {
                if (j <= i) { return; }
                F.forEach(function (f1) { F.forEach(function (f2) { if (f1 !== f2) { p[2].push(doppelt(t1, f1, t2, f2)); } }); });
            });
        });
        if (les('nicht')) {
            T.forEach(function (t) {
                if (t.kurz || !les(t.pron)) { return; }
                F.forEach(function (fn) { F.forEach(function (f) { if (fn !== f) { p[3].push(nein(t, fn, f)); } }); });
            });
        }
        merk = { key: key, p: p };
        return p;
    }
    function maxStufe() { var p = pools(); return p[3].length >= MIN && p[2].length >= MIN ? 3 : (p[2].length >= MIN ? 2 : 1); }

    /* Ist der Auftrag erfuellt? Genau dann, wenn die genannten Teile die genannte Farbe haben und ALLE anderen so sind wie
       vor dem Auftrag (basis). zustand / basis = { teil: Farb-ID oder nichts (= grundiert) } */
    function erfuellt(satz, zustand, basis) {
        return TEILE.every(function (t) { return (zustand[t.id] || null) === (satz.soll[t.id] || basis[t.id] || null); });
    }
    /* Passt der Satz zum Roboter, wie er gerade ist? Nichts, was schon so ist, und keine Farbe, die "nicht" verbietet. */
    function passt(satz, zustand) {
        return Object.keys(satz.soll).every(function (t) {
            var jetzt = zustand[t] || null;
            return satz.soll[t] !== jetzt && (!satz.nicht || satz.nicht[t] !== jetzt);
        });
    }

    /* ---------- Eigener Stand: Stufe 1…3 ---------- */
    function meins() {
        var S = LB.stand;
        if (!S.auftrag || typeof S.auftrag !== 'object') { S.auftrag = { st: 1, v: [] }; }
        if (!(S.auftrag.st >= 1 && S.auftrag.st <= 3)) { S.auftrag.st = 1; }
        if (!Array.isArray(S.auftrag.v)) { S.auftrag.v = []; }
        return S.auftrag;
    }
    /* Regel: hoch nach 4 von den letzten 5 allein, runter bei hoechstens 2 von den letzten 6. v = Verlauf dieser Stufe */
    function stufeNach(st, v, max) {
        function summe(l) { return l.reduce(function (x, y) { return x + y; }, 0); }
        if (v.length >= 5 && summe(v.slice(-5)) >= 4 && st < max) { return st + 1; }
        if (v.length >= 6 && summe(v.slice(-6)) <= 2 && st > 1) { return st - 1; }
        return st;
    }
    function merke(satzSt, selbst) {
        var M = meins(), neu;
        if (satzSt !== M.st) { return; }                   /* der leichtere Zettel am Anfang der Runde zaehlt nicht mit */
        M.v.push(selbst ? 1 : 0);
        if (M.v.length > 12) { M.v.shift(); }
        neu = stufeNach(M.st, M.v, maxStufe());
        if (neu !== M.st) {
            LB.speicher.ereignis('stufe', { spiel: 'auftrag', von: M.st, nach: neu });
            M.st = neu; M.v = [];
        }
    }
    /* Die Runde beginnt mit einem leichteren Zettel */
    function stufeFuer(nr) { var st = Math.min(meins().st, maxStufe()); return (nr === 0 && st > 1) ? st - 1 : st; }

    var blick = null;                                      /* fuer die Test-Seite: Blick in das laufende Spiel */

    LB.spiele.reg({
        id: 'auftrag', art: 'lesen', n: 'Lackier-Auftrag', bild: '🎨', ab: 5,
        bereit: function () { return pools()[1].length >= MIN; },
        start: function (B, daten) {
            if (pools()[1].length < MIN) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var S = LB.stand, benutzt = {}, a = null, satz = null, farbe = {}, basis = {}, topf = null, zu = true, hilfeAn = false;
            var erst = daten && daten.id ? String(daten.id) : '';            /* dev.html?…&id=la3-kopf-rot-blau zeigt zuerst diesen Zettel */
            var kopie = { teile: S.robot.teile, farben: S.robot.farben };     /* gleiche Teile; ohne Zusatzschichten, die nur am echten Roboter haengen */
            var KRAKEL = LB.figur ? LB.figur.krakel() : '';
            var R = LB.runde.neu(B, { spiel: 'auftrag', neu: neu, hilfe: function () { zeigeHilfe(); }, intro: INTRO });

            R.mitte.innerHTML = '<div class="la-funk"><span class="la-fk">' + KRAKEL + '</span><span class="la-fs">🧽</span><span class="la-fb">🫧</span></div>';
            R.feld.innerHTML = '<div class="la"><div class="la-buehne"><div class="la-lampen"><i></i><i></i><i></i></div><div class="la-licht"></div><div class="la-podest"></div>' +
                '<div class="la-rob">' + LB.robot.svg(kopie, { klasse: 'rb-idle' }) +
                '<svg class="la-zonen" viewBox="-200 -260 400 530" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">' + ZONEN.map(function (z) {
                    return '<rect class="la-zone" data-z="' + z.z + '" x="' + z.x + '" y="' + z.y + '" width="' + z.b + '" height="' + z.h + '" rx="18"/>';
                }).join('') + '</svg></div></div>' +
                '<div class="la-pult"><div class="la-zettel lesetafel"><i class="la-klemme"></i><div class="la-text"></div></div>' +
                '<div class="la-toepfe">' + FARBEN.map(function (f) {
                    return '<button class="la-topf" data-f="' + f.id + '" style="--f:' + f.f + '" aria-label="Farbtopf ' + f.w + '"><i></i></button>';
                }).join('') + '<button class="la-topf la-schwamm" data-f="schwamm" aria-label="Schwamm"><b>🧽</b></button></div>' +
                '<button class="knopf los la-fertig"><span class="ic">✔</span><span class="wort">Fertig</span></button></div></div>';
            var wurzel = LB.q('.la', B), buehne = LB.q('.la-buehne', B), rob = LB.q('.la-rob', B), robSvg = LB.q('.la-rob > svg.rb', B), zonen = LB.q('.la-zonen', B);
            var zettel = LB.q('.la-zettel', B), text = LB.q('.la-text', B), toepfe = LB.q('.la-toepfe', B), knopf = LB.q('.la-fertig', B);

            /* ----- Farbe auf die Kopie: je Gruppe neun Toene als CSS-Variablen (css/s-auftrag.css setzt sie auf die Farbklassen) ----- */
            function faerbe(gruppen, id) {
                var k = id ? toene(FVON[id]) : GRUND;
                gruppen.forEach(function (kl) {
                    LB.qa('.' + kl, robSvg).forEach(function (g) {
                        Object.keys(k).forEach(function (n) { g.style.setProperty('--la-' + n, k[n]); });
                        g.setAttribute('data-la', id || 'grund');
                    });
                });
            }
            function malTeil(t) { faerbe(t.gr, farbe[t.id] || null); }
            function malAlles() { TEILE.forEach(malTeil); }
            function geaendert() { return TEILE.filter(function (t) { return (farbe[t.id] || null) !== (basis[t.id] || null); }); }
            function zonenVon(z) { return LB.qa('.la-zone[data-z="' + z + '"]', zonen); }

            /* ----- Zettel: so gross wie moeglich, jeder Satz in einer Zeile (nie unter 30 px) ----- */
            function passe() {
                var lf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1, gr = Math.round(44 * lf), ps = LB.qa('p', text);
                function zuBreit() { return ps.some(function (p) { return p.offsetWidth > text.clientWidth; }); }
                text.classList.remove('eng');
                text.style.setProperty('--las', gr + 'px');
                while (gr > 30 && zuBreit()) { gr -= 2; text.style.setProperty('--las', gr + 'px'); }
                if (zuBreit()) { text.classList.add('eng'); }             /* dann lieber umbrechen als abschneiden */
            }
            function malZettel() {
                text.innerHTML = satz.saetze.map(function (s) { return '<p class="lesetext">' + LB.esc(s) + '</p>'; }).join('');
                zettel.classList.remove('la-neu'); void zettel.offsetWidth; zettel.classList.add('la-neu');
                passe();
            }

            /* ----- Ein Zettel = ein Lesemoment ----- */
            function neu() {
                var st = stufeFuer(R.nr), P = pools(), reihe = [st, st - 1, st - 2, st + 1, st + 2], kand = [], i, x = null;
                for (i = 0; i < reihe.length && !kand.length; i++) {
                    kand = (P[reihe[i]] || []).filter(function (s) { return passt(s, farbe); });
                }
                if (erst) { x = P[1].concat(P[2], P[3]).filter(function (s) { return s.id === erst; })[0] || null; erst = ''; }
                if (!x && !kand.length) { return R.ende(); }
                satz = x || LB.lernen.zieh(kand, benutzt);
                benutzt[satz.id] = 1;
                basis = {}; TEILE.forEach(function (t) { if (farbe[t.id]) { basis[t.id] = farbe[t.id]; } });
                hilfeAn = false; zu = false;
                nimm(null, true);
                robSvg.setAttribute('class', 'rb rb-idle'); buehne.classList.remove('stolz');
                a = LB.lernen.eigene({ spiel: 'auftrag', stufe: 'satz', art: 'auftrag', item: satz.id, zielText: satz.text, g: satz.g, zettel: { st: satz.st } });
                malZettel(); malKnopf();
                R.aufgabe(a, ANSAGE);
            }
            function malKnopf() { knopf.classList.toggle('bereit', !!a && geaendert().length > 0); }

            /* ----- Topf waehlen, Teil malen ----- */
            function nimm(id, still) {
                topf = id;
                LB.qa('.la-topf', toepfe).forEach(function (k) { k.classList.toggle('an', k.dataset.f === id); });
                zonen.classList.toggle('la-wahl', !!id);      /* nicht 'wahl' und nicht 'neu': diese Klassen gehoeren app.css */
                if (!still) { LB.ton.spiel('klick'); }
                malHilfe();
            }
            function spritz(el, e, f) {
                var b = buehne.getBoundingClientRect(), r = el.getBoundingClientRect(), i, d, w, s;
                var x = (e && (e.clientX || e.clientY) ? e.clientX : r.left + r.width / 2) - b.left, y = (e && (e.clientX || e.clientY) ? e.clientY : r.top + r.height / 2) - b.top;
                for (i = 0; i < 14; i++) {
                    w = Math.random() * Math.PI * 2; s = 40 + Math.random() * 90;
                    d = LB.el('i', { class: 'la-spritzer' });
                    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = f;
                    d.style.setProperty('--dx', Math.cos(w) * s + 'px'); d.style.setProperty('--dy', Math.sin(w) * s + 'px');
                    d.style.width = d.style.height = (8 + Math.random() * 16) + 'px';
                    buehne.appendChild(d);
                    (function (x2) { setTimeout(function () { x2.remove(); }, 650); })(d);
                }
            }
            function blink(z) {
                zonenVon(z).forEach(function (el) { el.classList.add('an'); });
                R.spaeter(function () { zonenVon(z).forEach(function (el) { el.classList.remove('an'); }); }, 320);
            }
            function male(el, e) {
                var z = el.dataset.z, t = TVON[z], f;
                if (zu || !a || !t) { return; }
                if (!topf) {
                    LB.ton.spiel('ziel'); LB.fx.ruettel(toepfe);
                    LB.fx.sag('Tippe erst auf einen Farbtopf.', { dauer: 2000 });
                    return;
                }
                f = topf === 'schwamm' ? (basis[z] || null) : topf;       /* der Schwamm wischt weg, was bei diesem Zettel dazukam */
                blink(z);
                if ((farbe[z] || null) === f) { LB.ton.spiel('ziel'); return; }
                if (f) { farbe[z] = f; } else { delete farbe[z]; }
                malTeil(t);
                spritz(el, e, topf === 'schwamm' ? '#dff4ff' : FVON[topf].f);
                LB.ton.spiel(topf === 'schwamm' ? 'greifer' : 'puff'); LB.ton.spiel('schraube');
                malKnopf(); malHilfe();
            }

            /* ----- Hilfe: Topf und Teil leuchten der Reihe nach; malen muss das Kind selbst ----- */
            function naechster() {
                var i, t;
                for (i = 0; i < TEILE.length; i++) { t = TEILE[i]; if (satz.soll[t.id] && farbe[t.id] !== satz.soll[t.id]) { return { topf: satz.soll[t.id], teil: t.id }; } }
                for (i = 0; i < TEILE.length; i++) { t = TEILE[i]; if (!satz.soll[t.id] && (farbe[t.id] || null) !== (basis[t.id] || null)) { return { topf: 'schwamm', teil: t.id }; } }
                return { fertig: true };
            }
            function malHilfe() {
                var n;
                LB.qa('.tipp', wurzel).forEach(function (el) { el.classList.remove('tipp'); });
                if (!hilfeAn || zu || !a || !satz) { return; }
                n = naechster();
                if (n.fertig) { knopf.classList.add('tipp'); return; }
                if (topf !== n.topf) { LB.q('.la-topf[data-f="' + n.topf + '"]', toepfe).classList.add('tipp'); return; }
                zonenVon(n.teil).forEach(function (el) { el.classList.add('tipp'); });
            }
            function zeigeHilfe() {
                hilfeAn = true;
                if (zu || !a) { return; }                  /* kommt, sobald die Farbe abgetropft ist */
                malHilfe();
                LB.fx.sag('Schau mal, was leuchtet!', { dauer: 2200 });
            }

            /* ----- Fertig: stimmt der Auftrag? ----- */
            function pruefe() {
                var anders, ok;
                if (zu || !a) { return; }
                anders = geaendert();
                if (!anders.length) {
                    LB.ton.spiel('ziel'); LB.fx.ruettel(knopf);
                    LB.fx.sag('Erst malen! Tippe auf einen Farbtopf.', { dauer: 2200 });
                    return;
                }
                zu = true; malHilfe();
                ok = erfuellt(satz, farbe, basis);
                R.versuch(a, { text: anders.map(function (t) { return t.w + ' ' + (farbe[t.id] ? FVON[farbe[t.id]].w : 'ohne Farbe'); }).join(', '), ok: ok });
                if (ok) { stolz(); } else { tropfe(anders); }
            }
            function stolz() {
                var war = a, st = satz.st, selbst;
                a = null; nimm(null, true); malKnopf();
                robSvg.setAttribute('class', 'rb rb-jubel'); buehne.classList.add('stolz');
                LB.ton.spiel('stern');
                selbst = R.geschafft(war, rob, { zeichen: ['✨', '⭐', '🎨', '✨'] });
                merke(st, selbst);
            }
            function tropfe(anders) {
                var hilfe, b = buehne.getBoundingClientRect();
                buehne.classList.add('tropft');
                anders.forEach(function (t) {
                    var f = farbe[t.id] ? FVON[farbe[t.id]].f : '#dff4ff';
                    t.gr.forEach(function (kl) { LB.qa('.' + kl, robSvg).forEach(function (g) { g.classList.add('la-ab'); }); });
                    zonenVon(t.id).forEach(function (el) {
                        var r = el.getBoundingClientRect(), i, d;
                        for (i = 0; i < 5; i++) {
                            d = LB.el('i', { class: 'la-tropfen' });
                            d.style.left = (r.left - b.left + r.width * (0.12 + 0.19 * i)) + 'px'; d.style.top = (r.top - b.top + r.height * (0.55 + 0.3 * Math.random())) + 'px';
                            d.style.background = f; d.style.animationDelay = (i * 0.09 + Math.random() * 0.15) + 's';
                            buehne.appendChild(d);
                            (function (x) { setTimeout(function () { x.remove(); }, 1500); })(d);
                        }
                    });
                });
                hilfe = R.fehl(a, rob, LB.wahl(PATZER), ['💧', '💦', '💧']);
                R.spaeter(function () {                    /* zurueck auf den Stand vor diesem Zettel */
                    farbe = {}; TEILE.forEach(function (t) { if (basis[t.id]) { farbe[t.id] = basis[t.id]; } });
                    malAlles();
                    LB.qa('.la-ab', robSvg).forEach(function (g) { g.classList.remove('la-ab'); });
                    buehne.classList.remove('tropft'); malKnopf();
                }, 1300);
                R.spaeter(function () {
                    zu = false;
                    if (hilfe || hilfeAn) { zeigeHilfe(); }
                }, 2400);
            }

            R.feld.addEventListener('click', function (e) {
                var k;
                if (R.tot()) { return; }
                k = e.target.closest('.la-zone'); if (k) { return male(k, e); }
                k = e.target.closest('button'); if (!k) { return; }
                if (k.classList.contains('la-fertig')) { return pruefe(); }
                if (k.classList.contains('la-topf') && !zu && a) { nimm(k.dataset.f); }
            });
            /* beim Beruehren zeigt der Roboter, welches Teil gemeint ist */
            zonen.addEventListener('pointerdown', function (e) {
                var k = e.target.closest('.la-zone'); if (!k || zu || !a) { return; }
                zonenVon(k.dataset.z).forEach(function (el) { el.classList.add('an'); });
            });
            function los() { LB.qa('.la-zone.an', zonen).forEach(function (el) { el.classList.remove('an'); }); }
            zonen.addEventListener('pointerup', los); zonen.addEventListener('pointercancel', los); zonen.addEventListener('pointerleave', los);
            window.addEventListener('resize', passe);

            robSvg.setAttribute('preserveAspectRatio', 'xMidYMax meet');   /* Fuesse immer unten auf dem Podest, auch wenn die Kabine schmal ist */
            faerbe(['rb-ruecken'], null);                   /* der Ruecken bleibt grundiert */
            malAlles();
            blick = function () {
                var k = {}; TEILE.forEach(function (t) { if (farbe[t.id]) { k[t.id] = farbe[t.id]; } });
                return { satz: satz, a: a, farbe: k, basis: basis, topf: topf, zu: zu, hilfe: hilfeAn, nr: R.nr, n: R.n, tot: R.tot() };
            };
            R.start();
            return function () { window.removeEventListener('resize', passe); blick = null; R.aufraeumen(); };
        }
    });

    /* Fuer die Test-Seite (tests/t-auftrag.js) */
    LB.auftrag = {
        MIN: MIN, TEILE: TEILE, FARBEN: FARBEN, pools: pools, maxStufe: maxStufe, erfuellt: erfuellt, passt: passt, stufeNach: stufeNach, stufeFuer: stufeFuer,
        jetzt: function () { return blick ? blick() : null; }
    };
})();
