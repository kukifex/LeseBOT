/* Test "Robo-Comic" – wird ueber dev.html?demo=1&schirm=comic&mit=js/spiele/comic.js,css/s-comic.css,tests/t-comic.js geladen.
   &t=spiel (Vorgabe): ein ganzer Comic mit kuenstlichen Klicks – ein Fehlgriff, Hilfe nach zwei Fehlgriffen, Hilfe nach Warten, Film, Ende waehlen,
       Ergebnis, Ereignisse.  &halt=start | falsch | hilfe | peng | warte | film | ende | schluss: dort anhalten (fuer ein Bild).
   &t=inhalt[&st=1|2|3|f]: JEDEN Comic pruefen (genau ein passendes Bild, Unterschiede wie angesagt, Zeichenliste, Satzform), Zahl der spielbaren
       Comics je Buchstabenstand, die Fortsetzungsgeschichte; mit &st= alle Saetze dieser Stufe ins Protokoll.
       Die Comics fuer November, Dezember und Januar (wenige Buchstaben) werden in t=spiel UND t=inhalt gezaehlt und geprueft.
   &t=galerie&id=hut,radio: alle Bilder dieser Comics nebeneinander (das erste Bild jeder Zeile ist das passende).
   &t=bild: nur den Startzustand zeigen.
   Schalter fuer alle: &id=<comic> (diesen Comic spielen), &vor=<n> (so viele Comics sind schon gelesen), &runde=<n> (Lesemomente je Runde),
   &schrift=0|1|2 (Schriftgroesse aus dem Elternbereich), &stufe=<n>. */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), modus = p.get('t') || 'spiel', halt = p.get('halt') || '', aus = false;
    function log(t, ok) { LB.testlog(t, ok); }
    function klick(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));     /* der Rahmen misst Warten am pointerdown */
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function fertigAnim() {
        document.getAnimations().forEach(function (a) {
            try { if (a.effect && a.effect.getComputedTiming().iterations === Infinity) { a.currentTime = 350; } else { a.finish(); } } catch (e) { /* egal */ }
        });
    }
    function warteAuf(fn, dann, n) {
        n = n || 0;
        if (aus) { return; }
        if (fn()) { return dann(); }
        if (n > 400) { return log('Zeit abgelaufen beim Warten auf: ' + String(fn).slice(0, 80), false); }
        setTimeout(function () { warteAuf(fn, dann, n + 1); }, 100);
    }
    /* Schritte nacheinander: [Wartezeit vorher in ms, Funktion] */
    function folge(schritte, dann) {
        var i = 0;
        (function weiter() {
            if (aus) { return; }
            if (i >= schritte.length) { if (dann) { dann(); } return; }
            var s = schritte[i++];
            setTimeout(function () { if (aus) { return; } try { s[1](); } catch (e) { log('Ausnahme: ' + e.message, false); } weiter(); }, s[0]);
        })();
    }
    function T() { return LB.spiele.hol('comic').test; }
    function L() { return T().lauf(); }
    /* anteil: einmalige Bewegungen an dieser Stelle anhalten (0.3 = nach 30 %) statt sie zu Ende laufen zu lassen */
    function stopp(name, anteil) {
        var d = document.getElementById('testlog');
        if (halt !== name) { return false; }
        if (anteil) {
            document.getAnimations().forEach(function (a) {
                try {
                    var t = a.effect.getComputedTiming();
                    if (t.iterations === Infinity) { a.currentTime = 350; } else { a.pause(); a.currentTime = (t.duration || 0) * anteil; }
                } catch (e) { /* egal */ }
            });
        } else { fertigAnim(); }
        if (L()) { L().R.aufraeumen(); } aus = true; log('angehalten bei: ' + name);
        if (d) { d.style.display = 'none'; }      /* fuer das Bild: nur die Ampel bleibt */
        return true;
    }
    function passend() { var l = L(); return qa('.cm-bild').filter(function (el) { return l.a.optionen[parseInt(el.dataset.i, 10)].ok; })[0]; }
    function andere() { var l = L(); return qa('.cm-bild').filter(function (el) { return !l.a.optionen[parseInt(el.dataset.i, 10)].ok && !el.disabled; }); }
    function voll() { return qa('.rd-fort i.voll').length; }
    function px(el, was) { return parseFloat(getComputedStyle(el)[was || 'fontSize']); }
    function klein(sel) { var m = 9999; qa(sel).forEach(function (b) { var r = b.getBoundingClientRect(); m = Math.min(m, r.width, r.height); }); return Math.round(m); }
    function mit(zeichen, fn) { var alt = LB.stand.grapheme.bekannt, r; LB.stand.grapheme.bekannt = zeichen; try { r = fn(); } finally { LB.stand.grapheme.bekannt = alt; } return r; }
    function breitesProtokoll() { var d = document.getElementById('testlog'); if (d) { d.style.maxWidth = '99%'; d.style.left = '70px'; d.style.fontSize = '14px'; } }

    /* ---------- Frueh lesbare Comics: drei Buchstabenstaende im ersten Schuljahr ---------- */
    var B = LB.inhalt.bisZeichen, EINS = B('f'), ZT = B('t'), ZD = B('d'), ZB = B('b');      /* Staende nach den Buchstabenheften der Schule */
    function pruefeFrueh() {
        var t = T(), vorher = [], alt = LB.stand.comic, runde = LB.stand.einstellungen.runde;
        [['Heft 1', EINS, 3], ['Heft 2 bis T', ZT, 9], ['Heft 2 bis D', ZD, 3], ['Heft 2', ZB, 10]].forEach(function (x) {
            mit(x[1], function () {
                var l = t.spielbar(), ids = l.map(function (c) { return c.id; }), neu = l.filter(function (c) { return vorher.indexOf(c.id) < 0; }), f = [], g = [], b = 0;
                log(x[0] + ' (' + x[1].join(' ') + '): ' + l.length + ' Comics lesbar, neu dazu ' + neu.length + ' (mindestens ' + x[2] + '): ' + neu.map(function (c) { return c.id; }).join(', '),
                    neu.length >= x[2] && LB.spiele.bereit(LB.spiele.hol('comic')) && vorher.every(function (id) { return ids.indexOf(id) >= 0; }));
                l.forEach(function (c) {
                    t.alleTexte(c).concat([c.n]).forEach(function (s) { if (!LB.lernen.lesbar(s)) { f.push(c.id + ': nicht lesbar „' + s + '“'); } });
                    c.p.forEach(function (feld) {
                        if (feld.b.length !== 3) { f.push(c.id + '-' + feld.nr + ': nicht drei Bilder'); }
                        feld.b.forEach(function (s, i) {
                            var j, u; b += 1;
                            t.pruefe(s, c.ort).forEach(function (e) { f.push(c.id + '-' + feld.nr + ': ' + e); });
                            if (i) { t.unterschied(feld.b[0], s, c.ort).forEach(function (art) { if (feld.d.indexOf(art) < 0) { f.push(c.id + '-' + feld.nr + ': ' + art); } }); }
                            for (j = 0; j < i; j++) { u = t.unterschied(feld.b[j], s, c.ort); if (!u.length) { f.push(c.id + '-' + feld.nr + ': zwei gleiche Bilder'); } }
                            if (/undefined|NaN/.test(t.bild(s, c.ort))) { f.push(c.id + '-' + feld.nr + ': Zeichnung kaputt (' + s + ')'); }
                        });
                    });
                    c.e.forEach(function (e) { b += 1; t.pruefe(e.b, c.ort).forEach(function (s) { f.push(c.id + '-' + e.id + ': ' + s); }); if (/undefined|NaN/.test(t.bild(e.b, c.ort))) { f.push(c.id + '-' + e.id + ': Zeichnung kaputt'); } });
                });
                log(x[0] + ': Titel, Sätze, Enden lesbar und ' + b + ' Bildbeschreibungen in Ordnung' + (f.length ? ' – ' + f.join('; ') : ''), f.length === 0);
                /* Auswahl: nie zweimal derselbe hintereinander, nichts Unlesbares, viele verschiedene – bei jeder Rundenlaenge, mit und ohne Fehlgriffe */
                [3, 4, 5, 6, 8].forEach(function (n) {
                    [0, 4].forEach(function (fehl) {
                        var i, c, letzt = '', m = {};
                        LB.stand.einstellungen.runde = n; LB.stand.comic = null;
                        for (i = 0; i < 30; i++) {
                            c = t.waehle(t.spielbar());
                            if (!c || ids.indexOf(c.id) < 0) { g.push('unlesbar'); break; }
                            if (c.id === letzt) { g.push(n + '/' + fehl + ': zweimal ' + c.id); }
                            letzt = c.id; m[c.id] = 1; t.buche(c, fehl, 'a');
                        }
                        if (Object.keys(m).length < 3) { g.push(n + '/' + fehl + ': nur ' + Object.keys(m).join(', ')); }
                    });
                });
                log(x[0] + ': 30 Comics hintereinander bei jeder Rundenlänge, auch wenn die Geschichte noch nicht lesbar ist (Folge 1 ' + (ids.indexOf('f1') >= 0 ? 'lesbar' : 'nicht lesbar') + ')' +
                    (g.length ? ' – ' + g.join('; ') : ''), g.length === 0);
                vorher = ids;
            });
        });
        LB.stand.comic = alt; LB.stand.einstellungen.runde = runde;
    }

    /* ---------- Inhalt aller Comics ---------- */
    function woerter(t) { return t.replace(/[.!?…,:]/g, ' ').split(/\s+/).filter(function (w) { return w; }).length; }
    function saetze(t) { return (t.match(/[.!?…]+/g) || []).length; }
    function pruefeInhalt() {
        var t = T(), VERBOTEN = /(^|[^a-zäöüß])(aufgabe|übung|richtig|falsch|level|lesen|lernen)([^a-zäöüß]|$)/i;
        var NEIN = /(^|[^a-zäöüß])(nicht|nichts|kein|keine|keinen|keiner|keinem|nie|niemand|ohne)([^a-zäöüß]|$)/i;
        var ids = {}, summe = { 1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0], f: [0, 0, 0] }, zeig = p.get('st') || '', rot = 0, laengen = {};
        log('x'); breitesProtokoll(); document.getElementById('testlog').lastChild.remove();
        function form(s, f, wo) {
            if (!/^[A-ZÄÖÜ]/.test(s) || !/[.!?…]$/.test(s) || / {2}/.test(s) || /\s[.!?,]/.test(s)) { f.push(wo + ': Satzform "' + s + '"'); }
            if (VERBOTEN.test(s)) { f.push(wo + ': verbotenes Wort in "' + s + '"'); }
        }
        t.COMICS.forEach(function (c) {
            var f = [], k = c.folge ? 'f' : c.st, texte = t.alleTexte(c), eid = {}, braucht, min = t.zuschnitt(c, 3).length;
            if (ids[c.id] || !/^[a-z0-9]+$/.test(c.id)) { f.push('Kennung'); } ids[c.id] = 1;
            if ([1, 2, 3].indexOf(c.st) < 0) { f.push('Stufe'); }
            if (c.p.length < 3 || c.p.length > 6) { f.push(c.p.length + ' Felder'); }
            if (c.e.length < 2 || c.e.length > 3) { f.push(c.e.length + ' Enden'); }
            if (!t.ORTE[c.ort]) { f.push('Ort'); }
            laengen[min + '–' + c.p.length] = (laengen[min + '–' + c.p.length] || 0) + 1;
            summe[k][0] += 1; summe[k][1] += c.p.length; summe[k][2] += c.e.length;
            c.p.forEach(function (feld, i) {
                var wo = 'Feld ' + (i + 1), da = {}, gleich = {}, w = woerter(feld.t), s = saetze(feld.t);
                if (feld.nr !== i + 1) { f.push(wo + ': Nummer'); }
                if (feld.b.length < 2 || feld.b.length > 3) { f.push(wo + ': ' + feld.b.length + ' Bilder'); }
                feld.b.forEach(function (b) {
                    var e = t.pruefe(b, c.ort), key = JSON.stringify(t.lies(b, c.ort));
                    if (e.length) { f.push(wo + ': ' + b + ' → ' + e.join(', ')); }
                    if (gleich[key]) { f.push(wo + ': zwei gleiche Bilder (' + b + ')'); } gleich[key] = 1;
                });
                feld.b.slice(1).forEach(function (b) {
                    var u = t.unterschied(feld.b[0], b, c.ort);
                    if (!u.length) { f.push(wo + ': kein Unterschied zu ' + b); }
                    u.forEach(function (art) { da[art] = 1; if (feld.d.indexOf(art) < 0) { f.push(wo + ': Unterschied „' + art + '“ nicht angesagt (' + b + ')'); } });
                });
                feld.d.forEach(function (art) { if (art !== 'nicht' && !da[art]) { f.push(wo + ': „' + art + '“ angesagt, aber kein Bild unterscheidet sich so'); } });
                if (NEIN.test(feld.t) !== (feld.d.indexOf('nicht') >= 0)) { f.push(wo + ': Verneinung im Satz und Angabe „nicht“ passen nicht zusammen'); }
                form(feld.t, f, wo);
                if (!LB.inhalt.lesbar(feld.t, c.z)) { f.push(wo + ': mit den angegebenen Zeichen nicht lesbar'); }
                if (!c.folge && c.st === 1 && (w < 2 || w > 4 || s !== 1)) { f.push(wo + ': Stufe 1 braucht 2 bis 4 Wörter (' + w + ')'); }
                if (!c.folge && c.st === 2 && (w < 4 || w > 9 || s !== 1)) { f.push(wo + ': Stufe 2 braucht einen ganzen Satz (' + w + ' Wörter, ' + s + ' Sätze)'); }
                if (!c.folge && c.st === 3 && s < 2 && !NEIN.test(feld.t)) { f.push(wo + ': Stufe 3 braucht zwei Sätze oder eine Verneinung'); }
                if (c.folge && w > 9) { f.push(wo + ': zu lang für die Geschichte (' + w + ' Wörter)'); }
            });
            c.e.forEach(function (e) {
                var er = t.pruefe(e.b, c.ort);
                if (eid[e.id] || !/^[a-z]$/.test(e.id)) { f.push('Ende ' + e.id + ': Kennung'); } eid[e.id] = 1;
                if (er.length) { f.push('Ende ' + e.id + ': ' + e.b + ' → ' + er.join(', ')); }
                form(e.t, f, 'Ende ' + e.id);
                if (!LB.inhalt.lesbar(e.t, c.z)) { f.push('Ende ' + e.id + ': mit den angegebenen Zeichen nicht lesbar'); }
                if (!c.folge && c.st === 1 && woerter(e.t) > 5) { f.push('Ende ' + e.id + ': zu lang für Stufe 1'); }
            });
            if (c.folge) { if (!c.weiter) { f.push('Fortsetzungssatz fehlt'); } else { form(c.weiter, f, 'Fortsetzung'); } } else if (c.weiter) { f.push('Fortsetzungssatz ohne Folge'); }
            braucht = LB.inhalt.braucht(texte.join(' ')).sort();
            if (braucht.join(' ') !== c.z.slice().sort().join(' ')) { f.push('Zeichenliste stimmt nicht, gebraucht: ' + braucht.join(' ')); }
            if (f.length) { rot += 1; log(c.id + ': ' + f.join('; '), false); }
            if (zeig && String(k) === zeig) {
                log(c.id + ' „' + c.n + '“' + (c.folge ? ' Folge ' + c.folge : '') + ' [' + c.z.length + ' Zeichen: ' + c.z.join(' ') + ']\n   ' +
                    c.p.map(function (x) { return x.nr + (x.k ? '°' : '') + ') ' + x.t; }).join('  ') + '\n   → ' + c.e.map(function (x) { return x.id + ') ' + x.t; }).join('  ') +
                    (c.weiter ? '\n   … ' + c.weiter : ''));
            }
        });
        log(t.COMICS.length + ' Comics geprüft: je Feld genau ein passendes Bild, Unterschiede wie angesagt, Zeichenlisten, Satzform' + (rot ? ' – ' + rot + ' mit Fehlern' : ''), rot === 0);
        ['1', '2', '3', 'f'].forEach(function (k) {
            log((k === 'f' ? 'Geschichte' : 'Stufe ' + k) + ': ' + summe[k][0] + ' Comics, ' + summe[k][1] + ' Felder, ' + summe[k][2] + ' Enden',
                k === 'f' ? summe[k][0] >= 8 : summe[k][0] >= 6);
        });
        log('zusammen ' + (summe[1][0] + summe[2][0] + summe[3][0]) + ' Comics in drei Stufen und ' + summe.f[0] + ' Folgen; Felder von–bis: ' +
            Object.keys(laengen).sort().map(function (x) { return x + ' (' + laengen[x] + '×)'; }).join(', '), summe[1][0] + summe[2][0] + summe[3][0] >= 18);
        log('Folgen der Geschichte lückenlos 1 bis ' + t.FOLGEN.length, t.FOLGEN.every(function (c, i) { return c.folge === i + 1 && !!c.weiter; }));
        /* Buchstabenstaende */
        [['m a l o i', 'm a l o i'.split(' ')], ['m a l o i s e n r t u d h k', 'm a l o i s e n r t u d h k'.split(' ')], ['alle Zeichen', LB.inhalt.alleZeichen()]].forEach(function (x, i) {
            var l = mit(x[1], function () { return t.spielbar(); }), b = mit(x[1], function () { return LB.spiele.bereit(LB.spiele.hol('comic')); });
            log('spielbar mit ' + x[0] + ': ' + l.length + ' Comics' + (l.length && l.length < 12 ? ' (' + l.map(function (c) { return c.id; }).join(', ') + ')' : '') + ', bereit() = ' + b,
                i === 0 ? b === (l.length >= 2) : (b && l.length >= (i === 1 ? 6 : t.COMICS.length)));
        });
        pruefeFrueh();
        /* kein Comic mit unbekannten Zeichen in der Liste */
        var bekannt = LB.inhalt.alleZeichen();
        log('alle angegebenen Zeichen gibt es im Elternbereich', t.COMICS.every(function (c) { return c.z.every(function (g) { return bekannt.indexOf(g) >= 0; }); }));
        mit(bekannt, geschichte);          /* die Geschichte immer mit allen Zeichen pruefen, auch wenn die Seite mit wenigen gestartet wurde */
    }
    /* Die Fortsetzungsgeschichte: jeder dritte Comic, der Reihe nach, wird gemerkt; Stufe hoch und runter */
    function geschichte() {
        var t = T(), alt = LB.stand.comic, reihe = [], i, c, C0, liste = t.spielbar(), frei, ok;
        LB.stand.comic = null; C0 = t.stand();
        for (i = 0; i < 27; i++) { c = t.waehle(liste); reihe.push(c); t.buche(c, 0, 'a'); }
        ok = reihe.every(function (x, k) { return (k % 3 === 2) === !!x.folge; });
        log('27 Comics hintereinander: ' + reihe.map(function (x) { return x.id; }).join(' '), ok);
        log('jeder dritte ist eine Folge, in der Reihenfolge 1 bis 8, danach wieder Folge 1',
            ok && reihe.filter(function (x) { return x.folge; }).map(function (x) { return x.folge; }).join('') === '123456781');
        frei = reihe.filter(function (x) { return !x.folge; }).map(function (x) { return x.id; });
        log('kein Comic kommt zweimal, bevor alle dran waren (' + frei.length + ' verschiedene)', frei.every(function (x, k) { return frei.indexOf(x) === k; }));
        log('gemerkt: ' + C0.n + ' gelesen, Geschichte bei Folge ' + C0.folge + ', Enden: ' + Object.keys(C0.enden).length + ', Stufe ' + C0.stufe,
            C0.n === 27 && C0.folge === 9 && Object.keys(C0.enden).length === 26 && C0.stufe === 3 && C0.zuletzt === reihe[26].id);
        /* Stufe: nach einem Comic mit hoechstens einem Fehlgriff hoch, nach drei oder mehr runter */
        LB.stand.comic = null; C0 = t.stand(); c = t.COMICS[0];
        var s = [C0.stufe]; [1, 0, 2, 3, 2, 5, 4, 0].forEach(function (fehl) { t.buche(c, fehl, 'a'); s.push(C0.stufe); });
        log('Stufe nach Comics mit 1, 0, 2, 3, 2, 5, 4, 0 Fehlgriffen: ' + s.join(' → '), s.join('') === '123322112');
        /* in Stufe 1 nur Comics der Stufe 1, in Stufe 3 zuerst die schwersten */
        LB.stand.comic = { stufe: 1 }; ok = true; for (i = 0; i < 12; i++) { if (t.waehle(liste).st !== 1) { ok = false; } }
        log('Stufe 1: nur Comics der Stufe 1', ok);
        LB.stand.comic = { stufe: 3 }; log('Stufe 3: zuerst ein Comic der Stufe 3', t.waehle(liste).st === 3);
        /* Rundenlaenge */
        var runde = LB.stand.einstellungen.runde, zeilen = [];
        [3, 4, 5, 6, 8].forEach(function (n) {
            var m = {}; LB.stand.einstellungen.runde = n; LB.stand.comic = { stufe: 3 };
            for (i = 0; i < 60; i++) { c = t.waehle(liste); m[t.zuschnitt(c, Math.max(3, Math.min(6, n))).length] = 1; LB.stand.comic.zuletzt = c.id; }
            zeilen.push(n + ' → ' + Object.keys(m).sort().join('/'));
        });
        LB.stand.einstellungen.runde = runde;
        log('Lesemomente je Runde → Felder der gewählten Comics: ' + zeilen.join(', '), true);
        LB.stand.comic = alt;
        log('Skriptfehler: ' + LB.fehler.length, LB.fehler.length === 0);
    }

    /* ---------- Galerie: alle Bilder ausgewaehlter Comics ---------- */
    function galerie() {
        var t = T(), ids = (p.get('id') || 'hut').split(','), h = '<style>#gal{position:fixed;inset:0;z-index:90;background:#fff;color:#111;font:14px/1.25 Segoe UI,sans-serif;display:flex;gap:14px;padding:8px 8px 8px 70px;overflow:hidden}' +
            '.g-c{flex:1;min-width:0}.g-c h3{margin:0 0 4px;font-size:16px}.g-t{font:700 17px Segoe UI,sans-serif;margin:5px 0 2px}.g-t i{font:12px Consolas,monospace;color:#777}' +
            '.g-b{display:flex;gap:6px}.g-bild{flex:1;min-width:0;max-width:250px}.g-bild>div{aspect-ratio:4/3;border:3px solid #0e1420}.g-bild.ok>div{border-color:#1faa3c;border-width:5px}' +
            '.g-bild small{display:block;font:11px Consolas,monospace;color:#555;white-space:nowrap;overflow:hidden}</style><div id="gal">';
        function reihe(titel, bilder, ort, erstes) {
            return '<div class="g-t">' + titel + '</div><div class="g-b">' + bilder.map(function (b, i) {
                return '<div class="g-bild' + (erstes && !i ? ' ok' : '') + '"><div>' + t.bild(b, ort) + '</div><small>' + LB.esc(b) + '</small></div>';
            }).join('') + '</div>';
        }
        ids.forEach(function (id) {
            var c = t.COMICS.filter(function (x) { return x.id === id; })[0];
            if (!c) { h += '<div class="g-c"><h3>' + LB.esc(id) + ' gibt es nicht</h3></div>'; return; }
            h += '<div class="g-c"><h3>' + c.id + ' · Stufe ' + c.st + ' · ' + LB.esc(c.n) + ' · ' + t.ORTE[c.ort].n + '</h3>' +
                c.p.map(function (f) { return reihe(f.nr + '. ' + LB.esc(f.t) + ' <i>' + f.d.join(' ') + '</i>', f.b, c.ort, true); }).join('') +
                reihe('Enden: ' + c.e.map(function (e) { return e.id + ') ' + LB.esc(e.t); }).join('  ') + (c.weiter ? '  … ' + LB.esc(c.weiter) : ''), c.e.map(function (e) { return e.b; }), c.ort, false) + '</div>';
        });
        document.body.insertAdjacentHTML('beforeend', h + '</div>');
        setTimeout(fertigAnim, 300);
    }

    /* ---------- Ein ganzer Comic ---------- */
    function spiele() {
        var comic, n, ende1 = '', falsch1 = null, wahl = '', L0 = [];
        function loese(nr) {   /* ein Feld gleich passend antippen */
            return [
                [500, function () { var l = L(), ziel = l.a.zielText; klick(passend()); log('Feld ' + nr + ': „' + ziel + '“ – passendes Bild angetippt', l.a.versuche === 1 || nr <= 2); }],
                [2700, function () { log('Feld ' + nr + ' gelöst, Fortschritt ' + voll(), voll() === nr && qa('.cm-feld.voll').length === nr); }]
            ];
        }
        var schritte = [
            [300, function () {
                var l = L(), text = q('.cm-text'), bilder = qa('.cm-bild');
                comic = l.comic; n = l.felder.length; L0 = l.felder.slice();
                log('Start: Comic „' + comic.id + '“ (Stufe ' + comic.st + (comic.folge ? ', Folge ' + comic.folge : '') + ') mit ' + n + ' leeren Feldern, Runde hat ' + qa('.rd-fort i').length + ' Lesemomente',
                    qa('.cm-feld.leer').length === n && qa('.rd-fort i').length === n && n >= 3 && n <= 6);
                log('Bildsatz „' + text.textContent + '“: Klasse lesetext, ' + px(text) + ' px, lesbar', text.textContent === l.a.zielText && text.classList.contains('lesetext') && px(text) >= 30 && LB.lernen.lesbar(text.textContent));
                log(bilder.length + ' Bilder zur Wahl, genau eines passt, kein Buchstabe in den Bildern', bilder.length === l.felder[0].b.length && bilder.length >= 2 &&
                    l.a.optionen.filter(function (o) { return o.ok; }).length === 1 && bilder.every(function (b) { return !!b.querySelector('svg.cm-sz'); }) &&
                    qa('.cm-bild text').every(function (x) { return !/[A-Za-zÄÖÜäöüß]/.test(x.textContent); }));
                log('Aufgabe für die Auswertung: ' + l.a.item + ', Stufe ' + l.a.stufe + ', Art ' + l.a.art + '; Bilder in Worten: ' + l.a.optionen.map(function (o) { return o.text; }).join(' // '),
                    /^cm-[a-z0-9]+-\d$/.test(l.a.item) && l.a.stufe === 'text' && l.a.art === 'comic' && l.a.optionen.every(function (o) { return o.text.length > 5; }));
                log('kleinste Tippfläche ' + klein('.cm-bild, .rd-ohr, .rd-raus') + ' px', klein('.cm-bild, .rd-ohr, .rd-raus') >= 56);
                var s = q('.cm-seite').getBoundingClientRect(), raus = qa('.cm-bild, .cm-text, .cm-feld').filter(function (e) { var r = e.getBoundingClientRect(); return r.left < s.left - 1 || r.right > s.right + 1 || r.bottom > s.bottom + 1 || r.top < s.top - 1; }).length;
                log('nichts ragt aus der Seite (' + Math.round(s.width) + ' × ' + Math.round(s.height) + ' px, Bild ' + Math.round(bilder[0].getBoundingClientRect().width) + ' × ' + Math.round(bilder[0].getBoundingClientRect().height) + ')', raus === 0);
            }],
            [500, function () {
                var b = q('.fx-blase'), t = q('.cm-text').getBoundingClientRect(), r = b ? b.getBoundingClientRect() : null;
                log('Einleitung nennt Krakel: ' + (b ? b.textContent : '–'), !!b && /Krakel/.test(b.textContent));
                log('Bildsatz liegt nicht unter Pikos Sprechblase (Blase bis ' + (r ? Math.round(r.bottom) : '–') + ', Satz ab ' + Math.round(t.top) + ')', !!r && t.top >= r.bottom);
                stopp('start');
            }],
            /* Feld 1: zweimal daneben, dann leuchtet das passende Bild */
            [400, function () {
                var l = L(); falsch1 = andere()[0]; ende1 = l.a.optionen[parseInt(falsch1.dataset.i, 10)].text;
                klick(falsch1);
                log('Fehlgriff 1 auf „' + ende1 + '“: Bild zerknüllt', l.a.versuche === 1 && falsch1.classList.contains('knuell') && voll() === 0);
            }],
            [700, function () {
                var b = q('.fx-blase');
                log('Panne mit Spruch: ' + (b ? b.textContent : '–'), !!b && !/falsch|richtig/i.test(b.textContent) && !q('.cm-bild.tipp'));
                stopp('falsch', 0.3);
            }],
            [1700, function () {
                var rest = andere();
                log('das Bild ist weg, noch keine Hilfe, ' + rest.length + ' anderes Bild übrig', falsch1.disabled && falsch1.classList.contains('weg') && !q('.cm-bild.tipp') && rest.length === L().felder[0].b.length - 2);
                if (rest.length) { klick(rest[0]); log('Fehlgriff 2', L().a.versuche === 2); }
            }],
            [2400, function () {
                var l = L(), pa = passend();
                log('Hilfe nach dem zweiten Fehlgriff: das passende Bild leuchtet', pa.classList.contains('tipp') && l.a.hilfe === true && qa('.cm-bild.tipp').length === 1);
                if (stopp('hilfe')) { return; }
                klick(pa);
            }],
            [700, function () {
                var f = q('.cm-feld[data-i="0"]');
                log('das Bild rastet mit einem Knall in Feld 1 ein: ' + (q('.cm-peng') ? q('.cm-peng').textContent : '–'), f.classList.contains('voll') && !!f.querySelector('svg.cm-sz') && !!q('.cm-peng'));
                stopp('peng', 0.5);
            }],
            [2100, function () {
                var l = L();
                log('Feld 1 gelöst (mit Hilfe), Fortschritt ' + voll() + '; nächster Satz „' + q('.cm-text').textContent + '“', voll() === 1 && q('.cm-text').textContent === l.felder[1].t && q('.cm-feld[data-i="1"]').classList.contains('dran'));
            }],
            /* Feld 2: nichts tun – nach 30 s kommt die Hilfe von selbst */
            [31500, function () {
                var l = L();
                log('Hilfe nach langem Warten: das passende Bild leuchtet', passend().classList.contains('tipp') && l.a.hilfe === true);
                if (stopp('warte')) { return; }
                klick(passend());
            }],
            [2700, function () { log('Feld 2 gelöst, Fortschritt ' + voll(), voll() === 2); }]
        ];
        folge(schritte, function () {
            var s2 = [], k;
            for (k = 3; k < n; k++) { s2 = s2.concat(loese(k)); }
            s2.push([500, function () { klick(passend()); log('letztes Feld ' + n + ' angetippt', L().a.versuche === 1); }]);
            s2.push([900, function () {
                log('alle ' + n + ' Felder voll; der letzte Lesemoment wird erst nach dem Ende gebucht (Fortschritt ' + voll() + ')', qa('.cm-feld.voll').length === n && voll() === n - 1);
            }]);
            s2.push([2100, function () {
                var t = q('.cm-gross .cm-text');
                log('Film läuft: Feld 1 groß mit Satz „' + (t ? t.textContent : '–') + '“, bewegt, Feld in der Leiste leuchtet', !!q('.cm-rahmen svg.cm-sz.lebt') && !!t && t.textContent === L().felder[0].t &&
                    qa('.cm-feld.an').length === 1 && q('.cm-feld[data-i="0"]').classList.contains('an') && L().phase === 'film');
                if (stopp('film')) { return; }
                klick(q('.cm-rahmen'));
                log('Tippen im Film springt zum nächsten Feld: „' + q('.cm-gross .cm-text').textContent + '“', q('.cm-gross .cm-text').textContent === L().felder[1].t && q('.cm-feld[data-i="1"]').classList.contains('an'));
            }]);
            for (k = 2; k <= n; k++) { s2.push([250, function () { if (q('.cm-rahmen') && L().phase === 'film') { klick(q('.cm-rahmen')); } }]); }
            folge(s2, function () {
                warteAuf(function () { return !!q('.cm-ende'); }, function () {
                    var enden = qa('.cm-ende');
                    log(enden.length + ' geschriebene Enden zur Wahl: ' + enden.map(function (e) { return e.textContent; }).join(' / '), enden.length === comic.e.length && enden.length >= 2 &&
                        enden.every(function (e) { return e.classList.contains('lesetext') && px(e) >= 30 && LB.lernen.lesbar(e.textContent) && !e.querySelector('svg'); }) && !q('.cm-bild'));
                    log('kleinste Tippfläche ' + klein('.cm-ende') + ' px; vor der Wahl ist noch nichts gemerkt', klein('.cm-ende') >= 56 && (LB.stand.comic.gelesen[comic.id] || 0) === 0);
                    folge([
                        [600, function () { var b = q('.fx-blase'); log('Piko fragt: ' + (b ? b.textContent : '–'), !!b && /weiter/.test(b.textContent)); stopp('ende'); }],
                        [13000, function () { log('13 s bei den Enden gewartet: nichts leuchtet, nichts gewählt, die Enden stehen noch da', qa('.cm-ende').length === comic.e.length && !q('.tipp') && L().phase === 'ende'); }],
                        [400, function () { var e = qa('.cm-ende')[1]; wahl = e.dataset.e; klick(e); }],
                        [300, function () {
                            var C0 = LB.stand.comic, e = comic.e.filter(function (x) { return x.id === wahl; })[0], t = q('.cm-buehne.schluss .cm-text'), w = q('.cm-weiter');
                            log('letztes großes Bild mit dem gewählten Ende „' + e.t + '“', !!t && t.textContent.indexOf(e.t) === 0 && !!q('.cm-buehne.schluss .cm-rahmen svg.cm-sz') && px(t) >= 30);
                            if (comic.folge) { log('Fortsetzungssatz: ' + (q('.cm-fort') ? q('.cm-fort').textContent : '–'), !!q('.cm-fort') && q('.cm-fort').textContent === comic.weiter); }
                            log('gemerkt: ' + C0.n + ' Comic gelesen, Ende ' + C0.enden[comic.id] + ', Geschichte bei Folge ' + C0.folge + ', Stufe ' + C0.stufe,
                                C0.n === (parseInt(p.get('vor'), 10) || 0) + 1 && C0.gelesen[comic.id] === 1 && C0.enden[comic.id] === wahl && C0.zuletzt === comic.id && C0.folge === (comic.folge ? 1 : 0) && C0.stufe === 1);
                            log('Weiter-Knopf ' + klein('.cm-weiter') + ' px', !!w && klein('.cm-weiter') >= 56);
                        }],
                        [700, function () { if (stopp('schluss')) { return; } klick(q('.cm-weiter')); }],
                        [400, function () { log('letzter Lesemoment gebucht, Fortschritt ' + voll(), voll() === n); }],
                        [2600, function () {
                            log('Ergebnis-Bildschirm', !q('.cm-seite') && (!!q('.ergebnis') || !q('.rd-comic')));
                            LB.speicher.ereignisse().then(function (ev) {
                                function alle(typ, f) { return ev.filter(function (e) { return e.typ === typ && (typ === 'comic' || e.spiel === 'comic') && (!f || f(e)); }); }
                                var v = alle('versuch'), lm = alle('lesemoment'), hi = alle('hilfe'), cm = alle('comic'), ru = alle('runde');
                                log('Auswertung: ' + v.length + ' Versuche (' + alle('versuch', function (e) { return !e.ok; }).length + ' daneben), ' + lm.length + ' Lesemomente, ' + hi.length + ' Hilfen (' +
                                    hi.map(function (e) { return e.grund; }).join(', ') + '), ' + alle('anleitung', function (e) { return e.auto; }).length + ' Ansagen von selbst, ' + ru.length + ' Runde',
                                    v.length === n + 2 && alle('versuch', function (e) { return !e.ok; }).length === 2 && lm.length === n && hi.length === 2 && hi[0].grund === 'fehlgriffe' && hi[1].grund === 'wartezeit' &&
                                    ru.length === 1 && ru[0].n === n && !ru[0].abbruch && alle('anleitung', function (e) { return e.auto; }).length === 3);
                                log('Versuch schreibt Stufe text, Art comic, Satz und gewähltes Bild: ' + v[0].ziel + ' ← ' + v[0].wahl,
                                    v.every(function (e) { return e.stufe === 'text' && e.art === 'comic' && /^cm-[a-z0-9]+-\d$/.test(e.item) && e.ziel && e.wahl; }) && v[0].wahl === ende1);
                                log('Lesemomente: ' + lm.map(function (e) { return e.item + (e.selbst ? ' selbst' : ' mit Hilfe') + ' ' + Math.round(e.ms / 100) / 10 + ' s'; }).join(', '),
                                    !lm[0].selbst && lm[0].versuche === 3 && !lm[1].selbst && lm.slice(2).every(function (e) { return e.selbst; }) && lm[n - 1].ms < 4000 &&
                                    lm.map(function (e) { return e.item; }).join() === L0.map(function (x) { return 'cm-' + comic.id + '-' + x.nr; }).join());
                                log('Ereignis comic: ' + JSON.stringify(cm[0]), cm.length === 1 && cm[0].comic === comic.id && cm[0].ende === wahl && cm[0].fehl === 2 && cm[0].felder === n);
                                log('Akku: ' + LB.stand.akku + ', Lese-Runden: ' + LB.stand.zaehler.leseRunden, LB.stand.akku >= 1);
                                log('Skriptfehler: ' + LB.fehler.length, LB.fehler.length === 0);
                                fertigAnim();
                            });
                        }]
                    ]);
                });
            });
        });
    }

    window.addEventListener('DOMContentLoaded', function () {
        warteAuf(function () { return !!(LB.stand && (q('.rd-comic .cm-bild') || q('.hinweis'))); }, function () {
            var neu = false;
            if (q('.hinweis')) {
                log('Hinweis für die Eltern statt Spiel; bereit() = ' + LB.spiele.bereit(LB.spiele.hol('comic')) + ', spielbar: ' + T().spielbar().length, !LB.spiele.bereit(LB.spiele.hol('comic')));
                if (modus === 'inhalt') { pruefeInhalt(); }
                return;
            }
            if (modus === 'inhalt') { L().R.aufraeumen(); return pruefeInhalt(); }
            if (modus === 'galerie') { L().R.aufraeumen(); return galerie(); }
            if (p.get('vor')) { LB.stand.comic = { n: parseInt(p.get('vor'), 10) }; neu = true; }
            if (p.get('stufe')) { LB.stand.comic = LB.stand.comic || {}; LB.stand.comic.stufe = parseInt(p.get('stufe'), 10); neu = true; }
            if (p.get('runde')) { LB.stand.einstellungen.runde = parseInt(p.get('runde'), 10); neu = true; }
            if (p.get('schrift')) { LB.stand.einstellungen.schrift = parseInt(p.get('schrift'), 10); LB.app.schriftSetzen(); neu = true; }
            if (neu) { LB.stand.gesehen.comic = 0; LB.app.zeige('comic', { id: p.get('id') }); }
            if (modus === 'bild') { return setTimeout(function () { L().R.aufraeumen(); fertigAnim(); }, 900); }
            pruefeFrueh();
            spiele();
        });
    });
})();
