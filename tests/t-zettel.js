/* Test "Krakels Zettel": prueft 300+ gebaute Zettel und spielt eine ganze Runde mit kuenstlichen Tipps; meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=zettel&mit=js/spiele/zettel.js,css/s-zettel.css,tests/t-zettel.js
   Schalter: nurdaten=1                 nur die Pruefung der Zettel (mit 30 gedruckten Beispielen), ohne Spiel
             halt=start|fehlA|hilfeA|karten|fehlB|hilfeB|danke|warten      bleibt dort stehen (fuer ein Bild)
             zstufe=1|2|3               Schwierigkeit erzwingen
             szene=zt-hund-hat-ball     nur diese Szene ziehen (fuer Bilder einzelner Zettel)
             liste=0                    am Ende keine Ergebnis-Tafel (dann sieht man den Abschluss-Bildschirm) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), halt = p.get('halt') || '';
    var letzte = null, ereignisse = [], gesprochen = [], zeilen = [], fehler = 0, beispiele = [];
    var VERBOTEN = /(^|[^a-zäöüß])(aufgabe|übung|richtig|falsch|level|lesen|lernen)([^a-zäöüß]|$)/i;
    var ANSAGE_B = 'Welches Wort passt zum Bild? Tippe die Karte an.';

    function log(t, ok) { zeilen.push([t, ok]); if (ok === false) { fehler += 1; } LB.testlog(t, ok); }
    function pruef(t, ok, mehr) { log(t + (ok ? '' : ' → ' + (mehr === undefined ? '' : mehr)), !!ok); return !!ok; }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tipp(el) {
        if (!el) { return false; }
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return true;
    }
    function I() { return LB.spiele.hol('zettel').intern; }
    function fliesen() { return LB.qa('.zt-wort'); }
    function fliese(i) { return LB.q('.zt-wort[data-i="' + i + '"]'); }
    function karte(i) { return LB.q('.zt-karte[data-k="' + i + '"]'); }
    function satzJetzt() { return fliesen().map(function (x) { return x.textContent; }).join(' '); }
    /* Platz des Worts, das nicht passt: dort weicht der Zettel vom richtigen Satz ab */
    function falschIdx() { var z = letzte.zielText.split(' '), f = -1; fliesen().forEach(function (x, i) { if (x.textContent !== z[i]) { f = i; } }); return f; }
    function passende() { var f = falschIdx(), a = []; fliesen().forEach(function (x, i) { if (i !== f && !x.disabled) { a.push(i); } }); return a; }
    function okKarte() { var i = -1; letzte.optionen.forEach(function (o, k) { if (o.ok) { i = k; } }); return i; }
    function falscheKarten() { var a = []; letzte.optionen.forEach(function (o, k) { if (!o.ok && !karte(k).disabled) { a.push(k); } }); return a; }
    function zahl(typ, f) { return ereignisse.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }
    function voll() { return LB.qa('.rd-fort i.voll').length; }
    function blase() { var b = LB.q('.fx-blase .txt'); return b ? b.textContent : ''; }
    function sichtbar(el) { return !!el && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0; }
    /* Plaettchen im Fluss des Satzes: keines liegt ueber einem anderen, alle auf dem Zettel (Lage ohne Drehung des Zettels) */
    function fliesenOrdentlich() {
        var t = fliesen(), s = LB.q('.zt-satz');
        return t.every(function (x, a) {
            return x.offsetLeft >= 0 && x.offsetLeft + x.offsetWidth <= s.clientWidth + 1 && x.offsetTop >= 0 && x.offsetTop + x.offsetHeight <= s.clientHeight + 1 &&
                t.every(function (y, b) {
                    return a === b || x.offsetLeft + x.offsetWidth <= y.offsetLeft + 1 || y.offsetLeft + y.offsetWidth <= x.offsetLeft + 1 ||
                        x.offsetTop + x.offsetHeight <= y.offsetTop + 1 || y.offsetTop + y.offsetHeight <= x.offsetTop + 1;
                });
        });
    }
    /* Das Bild passt ganz ins Foto (nichts abgeschnitten) */
    function bildPasst() {
        var b = LB.q('.zt-bild');
        return b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1 && LB.qa('.zt-gr', b).every(function (g) { return g.offsetWidth <= b.clientWidth && g.offsetWidth > 40; });
    }
    /* Pikos Sprechblase (Lage ohne die Einblend-Bewegung) darf weder Zettel noch Karten noch die Bilder im Foto verdecken */
    function blaseFrei(sel) {
        var b = LB.q('.fx-blase'), l, o;
        if (!b) { return false; }
        l = b.offsetLeft - b.offsetWidth / 2; o = b.offsetTop;
        return LB.qa(sel).every(function (x) {
            var q = x.getBoundingClientRect();
            return !q.width || l + b.offsetWidth < q.left || l > q.right || o + b.offsetHeight < q.top || o > q.bottom;
        });
    }
    /* HALT: alle Uhren anhalten, dann bleibt das Bild stehen */
    var uhren = [], zeitEin = window.setTimeout, zeitImmer = window.setInterval, eingefroren = false;
    window.setTimeout = function () { if (eingefroren) { return 0; } var id = zeitEin.apply(window, arguments); uhren.push(id); return id; };
    window.setInterval = function () { if (eingefroren) { return 0; } var id = zeitImmer.apply(window, arguments); uhren.push(id); return id; };
    function stopp(name) {
        eingefroren = true; uhren.forEach(function (id) { clearTimeout(id); clearInterval(id); });
        if (document.getAnimations) { document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { a.pause(); a.currentTime = 150; } }); }
        LB.testlog('HALT ' + name + (fehler ? ' – bis hier ' + fehler + ' FEHLER' : ''), fehler ? false : undefined);
        if (!fehler) { LB.qa('#testlog, #ampel').forEach(function (x) { x.style.display = 'none'; }); }       /* Bild ohne Testanzeige; bei Fehlern bleibt sie stehen */
    }

    /* Aufgaben, Ziehung, Ereignisse, Sprache mitlesen */
    var holEigene = LB.lernen.eigene;
    LB.lernen.eigene = function () { letzte = holEigene.apply(LB.lernen, arguments); return letzte; };
    var holZieh = LB.lernen.zieh;
    LB.lernen.zieh = function (liste, gesperrt, rnd) {
        var id = p.get('szene'), fest = id && LB.spiele.hol('zettel') ? I().SZENEN.filter(function (s) { return s.id === id; })[0] : null;
        return fest || holZieh.call(LB.lernen, liste, gesperrt, rnd);
    };
    var holEreignis = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { ereignisse.push({ typ: typ, d: d || {} }); return holEreignis.apply(LB.speicher, arguments); };
    var holSprich = LB.ton.sprich;
    LB.ton.sprich = function (t) { gesprochen.push(String(t)); return holSprich.apply(LB.ton, arguments); };

    /* ---------- Grammatik, unabhaengig vom Spiel nachgerechnet ---------- */
    var ART = { der: ['Der', 'einen', 'en'], die: ['Die', 'eine', 'e'], das: ['Das', 'ein', 'es'] };
    var ZAHLWORT = { zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6 };
    function nomen(t) { return LB.inhalt.WOERTER.filter(function (w) { return w.text === t; })[0] || null; }
    /* Ein Satz des Zettels: '' wenn er ein richtiger deutscher Satz nach einem der vier Muster ist, sonst der Grund */
    function grammatik(s) {
        var m = /^(Der|Die|Das) (\S+) (\S+)(?: (.+))?\.$/.exec(s), X = I(), wer, was, r, farbe, mehr;
        if (!m) { return 'Muster'; }
        wer = nomen(m[2]);
        if (!wer || X.WER.indexOf(m[2]) < 0) { return 'wer ' + m[2]; }
        if (ART[wer.art][0] !== m[1]) { return 'Begleiter ' + m[1] + ' ' + m[2]; }
        if (!m[4]) { return X.VERBEN[m[3]] ? '' : 'Tunwort ' + m[3]; }
        if (!Object.prototype.hasOwnProperty.call(X.TUN, m[3])) { return 'Tunwort mit Ergänzung ' + m[3]; }
        r = m[4].split(' ');
        if (ZAHLWORT[r[0]]) {
            mehr = Object.keys(X.MEHR).map(function (k) { return X.MEHR[k]; });
            return (r.length === 2 && mehr.indexOf(r[1]) >= 0 && m[3] === 'hat') ? '' : 'Mehrzahl ' + m[4];
        }
        was = nomen(r[r.length - 1]);
        if (!was) { return 'was ' + r[r.length - 1]; }
        if (ART[was.art][1] !== r[0]) { return 'Begleiter ' + r[0] + ' ' + was.text; }
        if (r.length === 2) { return X.WAS.indexOf(was.text) >= 0 ? '' : 'kein Ding ' + was.text; }
        if (r.length !== 3) { return 'Länge'; }
        farbe = X.FARBEN.filter(function (f) { return r[1] === (f === 'lila' ? 'lila' : f + ART[was.art][2]); })[0];
        return farbe ? '' : 'Farbwort ' + r[1] + ' ' + was.text;
    }
    function saetze(t) { return t.match(/[^.]+\./g).map(function (x) { return x.trim(); }); }
    function farbeVon(wort) { return I().FARBEN.filter(function (f) { return wort.indexOf(f) === 0; })[0]; }

    /* ---------- 342 gebaute Zettel ---------- */
    function pruefeDaten() {
        var X = I(), S = X.SZENEN, rnd = LB.zufall(2026), je = { 1: 0, 2: 0, 3: 0 }, ids = {}, doppelt = [], n = 0, wo = {}, anfang = 0, anfangMoeglich = 0;
        var f = { eins: [], karte: [], gramm: [], lesbar: [], bild: [], art: [], wort: [] }, i, k;
        S.forEach(function (sz) { je[sz.st] += 1; if (ids[sz.id] || !/^zt-[a-z0-9-]+$/.test(sz.id)) { doppelt.push(sz.id); } ids[sz.id] = 1; });
        pruef(S.length + ' Szenen (Namenwort ' + je[1] + ', Farbe / Zahl ' + je[2] + ', Tunwort / zwei Sätze ' + je[3] + '), keine fällt wegen eines fehlenden Worts weg',
            S.length >= 90 && je[1] >= 30 && je[2] >= 20 && je[3] >= 25 && !X.KAPUTT.length, 'weg: ' + X.KAPUTT.join(', '));
        pruef('IDs fest und eindeutig (zt-…)', !doppelt.length, doppelt.join(', '));
        pruef('Wortschatz: ' + X.WER.length + ' Figuren, ' + X.WAS.length + ' Dinge, ' + Object.keys(X.VERBEN).length + ' Tunwörter, ' + X.FARBEN.length + ' Farben; Figuren und Dinge getrennt',
            X.WER.length >= 50 && X.WAS.length >= 100 && !X.WER.some(function (t) { return X.WAS.indexOf(t) >= 0; }));
        for (i = 0; i < S.length * 3; i++) {
            (function (sz) {
                var z = X.bau(sz, rnd), a, b, anders = [], ok, bilder = [], marken = [], gruppe, c, zf, zr, m;
                n += 1;
                if (!z) { f.eins.push(sz.id + ' (kein Zettel)'); return; }
                m = sz.id + ' „' + z.falschSatz + '“';
                /* genau ein falsches Wort */
                a = z.falschSatz.split(' '); b = z.ziel.split(' ');
                a.forEach(function (w, j) { if (w !== b[j]) { anders.push(j); } });
                if (a.length !== b.length || anders.length !== 1 || anders[0] !== z.idx || z.ziel !== sz.ziel || z.falsch === z.richtig) { f.eins.push(m); }
                /* genau eine passende Karte */
                ok = z.karten.filter(function (x) { return x.ok; });
                if (z.karten.length !== 3 || ok.length !== 1 || ok[0].text !== z.richtig || z.karten.some(function (x) { return x.text === z.falsch; }) ||
                    z.karten[0].text === z.karten[1].text || z.karten[0].text === z.karten[2].text || z.karten[1].text === z.karten[2].text ||
                    z.karten.some(function (x) { return (X.satz(z.tokens, z.idx, x.text) === z.ziel) !== x.ok; })) { f.karte.push(m + ' ' + z.karten.map(function (x) { return x.text; }).join('/')); }
                /* jeder Satz, auch mit dem falschen Wort und mit jeder Karte, ist ein richtiger deutscher Satz */
                [z.ziel, z.falschSatz].concat(z.karten.map(function (x) { return X.satz(z.tokens, z.idx, x.text); })).forEach(function (t) {
                    saetze(t).forEach(function (s) { var g = grammatik(s); if (g) { f.gramm.push('„' + s + '“ (' + g + ')'); } });
                });
                if (!LB.lernen.lesbar(z.falschSatz) || !LB.lernen.lesbar(z.ziel) || z.karten.some(function (x) { return !LB.lernen.lesbar(x.text); })) { f.lesbar.push(m); }
                if (VERBOTEN.test(z.falschSatz + ' ' + z.karten.map(function (x) { return x.text; }).join(' '))) { f.wort.push(m); }
                /* das Bild zeigt das Richtige und widerspricht dem falschen Wort (und den falschen Karten) */
                z.bild.forEach(function (g) { bilder.push(g.wer); bilder = bilder.concat(g.dinge); marken.push(g.mark); });
                c = sz.teile[z.tokens[z.idx].ci]; gruppe = z.bild[z.tokens[z.idx].ci];
                if (z.bild.length !== sz.teile.length) { f.bild.push(m + ' Gruppen'); }
                z.karten.filter(function (x) { return !x.ok; }).map(function (x) { return x.text; }).concat([z.falsch]).forEach(function (t) {
                    var nw = nomen(t), nr = nomen(z.richtig);
                    if (z.feld === 'wer' || z.feld === 'was') {
                        if (!nw || !nr || nw.art !== nr.art || bilder.indexOf(nw.bild) >= 0 || bilder.indexOf(nr.bild) < 0 || LB.inhalt.verwechselbar(t, z.richtig) || LB.inhalt.verwechselbar(z.richtig, t) ||
                            (z.feld === 'wer' ? X.WER : X.WAS).indexOf(t) < 0) { f.bild.push(m + ' ' + t); }
                    } else if (z.feld === 'tut') {
                        if (!X.VERBEN[t] || !X.VERBEN[z.richtig] || marken.indexOf(X.VERBEN[t]) >= 0 || gruppe.mark !== X.VERBEN[z.richtig] || X.gleich(X.VERB_GLEICH, t, z.richtig)) { f.bild.push(m + ' ' + t); }
                    } else if (z.feld === 'farbe') {
                        zf = farbeVon(t); zr = farbeVon(z.richtig);
                        if (!zf || !zr || zf === zr || X.gleich(X.FARB_GLEICH, zf, zr) || gruppe.dinge.length !== 1 || gruppe.dinge[0] !== X.FARBDING[c.was][zr] ||
                            gruppe.dinge[0] === X.FARBDING[c.was][zf]) { f.bild.push(m + ' ' + t); }
                    } else if (z.feld === 'zahl') {
                        if (!ZAHLWORT[t] || ZAHLWORT[t] === gruppe.dinge.length || ZAHLWORT[z.richtig] !== gruppe.dinge.length || gruppe.dinge.length > 5) { f.bild.push(m + ' ' + t); }
                    } else { f.art.push(m); }
                });
                if (['wer', 'was', 'tut', 'farbe', 'zahl'].indexOf(z.feld) < 0 || (sz.st === 1 && z.feld !== 'wer' && z.feld !== 'was') || (sz.st === 2 && z.feld !== 'farbe' && z.feld !== 'zahl') ||
                    (sz.st === 3 && sz.teile.length === 1 && z.feld !== 'tut')) { f.art.push(m + ' ' + z.feld); }
                wo[sz.st + ' ' + z.feld] = (wo[sz.st + ' ' + z.feld] || 0) + 1;
                /* falsche Karten moeglichst mit demselben Anfangsbuchstaben */
                if (z.feld === 'wer' || z.feld === 'was') {
                    anfangMoeglich += 1;
                    if (z.karten.some(function (x) { return !x.ok && x.text.charAt(0) === z.richtig.charAt(0); })) { anfang += 1; }
                }
                if (i % 12 === 0 && beispiele.length < 30) {
                    beispiele.push(sz.st + '  ' + z.bild.map(function (g) { return g.wer + (g.mark || '') + g.dinge.join(''); }).join('  |  ') + '   ' + z.falschSatz + '   →   ' +
                        z.karten.map(function (x) { return x.ok ? '[' + x.text + ']' : x.text; }).join(' / '));
                }
            })(S[i % S.length]);
        }
        pruef(n + ' Zettel gebaut: in jedem genau EIN falsches Wort', !f.eins.length, f.eins.slice(0, 6).join('; '));
        pruef('genau EINE passende Karte von drei, das falsche Wort ist keine Karte', !f.karte.length, f.karte.slice(0, 6).join('; '));
        pruef('Satz ist ein richtiger deutscher Satz (Begleiter, Fall, Farb-Endung, Mehrzahl) – auch mit dem falschen Wort und mit jeder Karte', !f.gramm.length, f.gramm.slice(0, 6).join('; '));
        pruef('Satz und Karten lesbar, keine verbotenen Wörter', !f.lesbar.length && !f.wort.length, f.lesbar.concat(f.wort).slice(0, 6).join('; '));
        pruef('Bild zeigt das passende Wort und widerspricht dem falschen und den falschen Karten (nichts Verwechselbares)', !f.bild.length, f.bild.slice(0, 6).join('; '));
        pruef('Wortart des Fehlers passt zur Schwierigkeit', !f.art.length, f.art.slice(0, 6).join('; '));
        k = Object.keys(wo).sort().map(function (x) { return x + ': ' + wo[x]; }).join(', ');
        pruef('der Fehler steckt mal vorn, mal hinten (' + k + ')', wo['1 wer'] > 20 && wo['1 was'] > 20 && wo['2 farbe'] > 10 && wo['2 zahl'] > 10 && wo['3 tut'] > 20 && (wo['3 wer'] || 0) + (wo['3 was'] || 0) > 5);
        log('falsche Karte mit gleichem Anfangsbuchstaben: bei ' + anfang + ' von ' + anfangMoeglich + ' Namenwort-Zetteln');
    }

    /* Nur ein Teil der Zeichen freigegeben: was dann noch angeboten wird, muss ganz lesbar sein */
    function pruefeTeilstand() {
        var X = I(), G = LB.stand.grapheme, alle = G.bekannt, rnd = LB.zufall(77), schlecht = [], n = 0, ohne = ['sch', 'ch', 'ä', 'ö', 'ü', 'ß', 'pf', 'ck', 'tz', 'dd'], voll = X.vorrat().length;
        G.bekannt = alle.filter(function (g) { return ohne.indexOf(g) < 0; });
        X.vorrat().forEach(function (sz) {
            var k, z;
            n += 1;
            for (k = 0; k < 12; k++) {
                z = X.bau(sz, rnd);
                if (!z || !LB.lernen.lesbar(z.falschSatz) || z.karten.length !== 3 || z.karten.some(function (x) { return !LB.lernen.lesbar(x.text); })) { schlecht.push(sz.id); break; }
            }
        });
        pruef('ohne ' + ohne.join(' ') + ': ' + n + ' von ' + voll + ' Szenen bleiben, alle samt Karten lesbar, bereit = ' + LB.spiele.hol('zettel').bereit(),
            !schlecht.length && n > 8 && n < voll && !X.vorrat().some(function (sz) { return /sch|ch|[äöüß]/i.test(sz.ziel); }), schlecht.slice(0, 6).join(', '));
        G.bekannt = ['m', 'a', 'l', 'o', 'i', 's', 'e', 'n', 'r', 't', 'u', 'd', 'h', 'k'];
        log('mit m a l o i s e n r t u d h k: ' + X.vorrat().length + ' Szenen, bereit = ' + LB.spiele.hol('zettel').bereit());
        G.bekannt = ['m', 'a', 'l', 'o', 'i'];
        pruef('nur m a l o i: nichts lesbar, nicht bereit', X.vorrat().length === 0 && LB.spiele.hol('zettel').bereit() === false);
        G.bekannt = alle;
    }

    function tafel() {
        var gut = zeilen.filter(function (z) { return z[1] === true; }).length, alt = document.getElementById('testlog'), o;
        if (p.get('liste') === '0') { return; }
        if (alt) { alt.style.display = 'none'; }
        LB.qa('.fx-blase, #fx').forEach(function (e) { e.remove(); });
        o = LB.el('div', { style: 'position:fixed;inset:0;z-index:97;overflow:auto;padding:10px 14px 10px 78px;background:#0b1020;color:#fff;font:13px/1.32 Consolas,monospace' },
            '<div style="font-weight:700;font-size:17px;margin-bottom:6px;color:' + (fehler || LB.fehler.length ? '#ff6b5a' : '#7dff8a') + '">t-zettel: ' + gut + ' ok, ' + fehler + ' FEHLER, Skriptfehler ' + LB.fehler.length + '</div>' +
            '<div style="columns:2;column-gap:22px">' + zeilen.map(function (z) {
                return '<div style="break-inside:avoid;color:' + (z[1] === false ? '#ff6b5a' : (z[1] === true ? '#b9f7c0' : '#ffd23c')) + '">' + (z[1] === false ? 'FEHLER ' : (z[1] === true ? 'ok ' : '')) + LB.esc(z[0]) + '</div>';
            }).join('') + LB.fehler.map(function (x) { return '<div style="color:#ff6b5a">SKRIPT ' + LB.esc(x) + '</div>'; }).join('') + '</div>' +
            '<div style="margin-top:10px;font:600 15px/1.5 \'Segoe UI\',\'Segoe UI Emoji\',sans-serif;columns:' + (p.get('nurdaten') ? 1 : 2) + ';column-gap:22px">' +
            beispiele.map(function (b) { return '<div style="break-inside:avoid">' + LB.esc(b) + '</div>'; }).join('') + '</div>');
        document.body.appendChild(o);
    }

    /* Im Bild laufen Bewegungen nicht weiter (gestellte Uhr): ohne sie zeigt jedes Bild den fertigen Zustand */
    function ohneBewegung() {
        var s = document.createElement('style');
        s.textContent = '.zt-tisch *, .zt-tisch *::before, .zt-tisch *::after { transition: none !important; animation: none !important; }';
        document.head.appendChild(s);
    }

    async function lauf() {
        var S = LB.stand, sp = LB.spiele.hol('zettel'), i, f, t, k, akku0, z, a1;
        ohneBewegung();
        pruef('angemeldet: Krakels Zettel, lesen, ab 9, bereit', !!sp && sp.art === 'lesen' && sp.ab === 9 && sp.n === 'Krakels Zettel' && sp.bereit() === true);
        pruefeDaten();
        pruefeTeilstand();
        if (p.get('nurdaten')) { log(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: Daten in Ordnung', !fehler); return tafel(); }

        /* Schwierigkeit steigt und faellt */
        S.zettel = { stufe: 1, lauf: [1, 1, 0, 1, 1] }; LB.melde('runde', { spiel: 'zettel' });
        z = S.zettel.stufe; S.zettel.lauf = [0, 0, 1, 0, 0, 1]; LB.melde('runde', { spiel: 'zettel' });
        pruef('Schwierigkeit: 4 von 5 allein → 2, 2 von 6 → zurück auf 1 (LB.stand.zettel)', z === 2 && S.zettel.stufe === 1 && zahl('stufe', function (d) { return d.spiel === 'zettel'; }) === 2);
        ereignisse = [];

        S.zettel = { stufe: parseInt(p.get('zstufe'), 10) || 1, lauf: [] };
        S.gesehen = { intro: 1, hangar: 1 }; akku0 = S.akku;
        LB.app.zeige('zettel');
        await warte(700);

        /* Aufbau */
        t = fliesen(); f = falschIdx();
        pruef('Intro von Piko: „' + blase() + '“', /Krakel/.test(blase()) && !VERBOTEN.test(blase()));
        pruef('Zettel „' + satzJetzt() + '“ (' + letzte.item + '), richtig wäre „' + letzte.zielText + '“: genau ein Plättchen weicht ab', f >= 0 && t.length === letzte.zielText.split(' ').length &&
            t.filter(function (x, j) { return x.textContent !== letzte.zielText.split(' ')[j]; }).length === 1);
        pruef('Aufgabe: Stufe satz, Art zettel, feste ID, drei Karten als Möglichkeiten', letzte.stufe === 'satz' && letzte.art === 'zettel' && letzte.spiel === 'zettel' && /^zt-/.test(letzte.item) && letzte.optionen.length === 3);
        pruef('jedes Wort ist ein eigenes Plättchen (Knopf, Klasse lesetext, ≥ 28 px, ≥ 56 px)', t.every(function (x) {
            var r = x.getBoundingClientRect();
            return x.tagName === 'BUTTON' && x.classList.contains('lesetext') && parseFloat(getComputedStyle(x).fontSize) >= 28 && r.width >= 56 && r.height >= 56;
        }), t.map(function (x) { var r = x.getBoundingClientRect(); return Math.round(r.width) + '×' + Math.round(r.height); }).join(' '));
        pruef('Plättchen liegen auf dem Zettel, der Zettel im Feld', (function () {
            var zr = LB.q('.zt-zettel').getBoundingClientRect(), fr = LB.q('.zt-tisch').getBoundingClientRect();
            return t.every(function (x) { var r = x.getBoundingClientRect(); return r.left >= zr.left - 8 && r.right <= zr.right + 8 && r.top >= zr.top - 8 && r.bottom <= zr.bottom + 8; }) &&
                zr.left >= fr.left && zr.right <= fr.right + 1 && zr.top >= fr.top && zr.bottom <= fr.bottom + 1;
        })());
        pruef('Bild neben dem Zettel: Figur und Ding als Bild, kein Text', LB.qa('.zt-bild .zt-wer').length >= 1 && !/[a-zäöü]/i.test(LB.q('.zt-bild').textContent) && sichtbar(LB.q('.zt-foto')));
        pruef('das Bild passt ganz ins Foto (Schrift ' + getComputedStyle(LB.q('.zt-bild')).fontSize + '), die Plättchen liegen nebeneinander', bildPasst() && fliesenOrdentlich());
        pruef('Krakel ist da (Figur), Karten noch verdeckt und gesperrt', !!LB.q('.zt-krakel svg') && !sichtbar(LB.q('.zt-karten')) && LB.qa('.zt-karte').length === 3 && LB.qa('.zt-karte').every(function (x) { return x.disabled; }));
        tipp(LB.q('.rd-ohr')); await warte(100);
        pruef('Ohr-Knopf sagt, was zu tun ist (ohne die Lösung): „' + blase() + '“', /passt nicht/.test(blase()) && blase().indexOf(t[f].textContent.replace('.', '')) < 0 && zahl('anleitung') === 1);
        pruef('Sprechblase verdeckt weder Plättchen noch Foto', blaseFrei('.zt-wort, .zt-foto'));
        pruef('kein verbotenes Wort', !VERBOTEN.test(LB.q('.rd-zettel').textContent + ' ' + blase()));
        if (halt === 'start') { return stopp('start'); }

        /* 1. Zettel: Fehlgriff in A, dann das Wort; Fehlgriff in B → Hilfe (Karte leuchtet), dann die Karte */
        i = passende()[0]; tipp(fliese(i));
        await warte(300);
        pruef('Fehlgriff in A: Panne „' + blase() + '“, Krakel kichert „' + LB.q('.zt-kblase').textContent + '“', /kichert/.test(blase()) && LB.q('.zt-kblase').textContent === 'Hihi!' && LB.q('.zt-krakel').classList.contains('kichert') &&
            zahl('versuch', function (d) { return d.ok === false && d.item === letzte.item && d.wahl === fliese(i).textContent.replace('.', ''); }) === 1);
        if (halt === 'fehlA') { return stopp('fehlA'); }
        tipp(fliese(f)); await warte(100);
        pruef('während der Panne zählt kein zweiter Tipp', zahl('versuch') === 1);
        await warte(2300);
        pruef('das Plättchen tritt zurück und ist gesperrt, noch keine Hilfe', fliese(i).disabled && fliese(i).classList.contains('passt') && !LB.q('.zt-wort.tipp'));
        tipp(fliese(f)); await warte(600);
        a1 = letzte;
        pruef('Wort gefunden: durchgekritzelt, drei Karten erscheinen, neue Ansage „' + blase() + '“', fliese(f).classList.contains('weg') && fliese(f).disabled && sichtbar(LB.q('.zt-karten')) &&
            LB.qa('.zt-karte').every(function (x) { return !x.disabled && x.classList.contains('lesetext'); }) && blase() === ANSAGE_B && zahl('versuch', function (d) { return d.ok === true; }) === 1);
        t = LB.qa('.zt-karte');
        pruef('Karten: ≥ 28 px, ≥ 56 px, nebeneinander im Feld; genau eine passt', t.every(function (x) {
            var r = x.getBoundingClientRect(), fr = LB.q('.zt-tisch').getBoundingClientRect();
            return parseFloat(getComputedStyle(x).fontSize) >= 28 && r.width >= 56 && r.height >= 56 && r.left >= fr.left && r.right <= fr.right && r.bottom <= fr.bottom;
        }) && letzte.optionen.filter(function (o) { return o.ok; }).length === 1 && t.map(function (x) { return x.textContent; }).join('|') === letzte.optionen.map(function (o) { return o.text; }).join('|'),
            t.map(function (x) { var r = x.getBoundingClientRect(); return x.textContent + ' ' + getComputedStyle(x).fontSize + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + ' @' + Math.round(r.left) + ',' + Math.round(r.bottom); }).join('; ') +
            ' Feld bis ' + Math.round(LB.q('.zt-tisch').getBoundingClientRect().right) + ',' + Math.round(LB.q('.zt-tisch').getBoundingClientRect().bottom));
        tipp(LB.q('.rd-ohr')); await warte(100);
        pruef('Ohr-Knopf in Schritt B sagt die neue Ansage', blase() === ANSAGE_B && blaseFrei('.zt-wort, .zt-karte, .zt-foto'));
        if (halt === 'karten') { return stopp('karten'); }
        k = falscheKarten()[0]; tipp(karte(k));
        await warte(300);
        pruef('Fehlgriff in B: Panne „' + blase() + '“, Krakel kichert', /kichert/.test(blase()) && LB.q('.zt-kblase').textContent === 'Hihi!' && zahl('versuch', function (d) { return d.ok === false && d.pos === k; }) === 1);
        if (halt === 'fehlB') { return stopp('fehlB'); }
        await warte(2400);
        pruef('falsche Karte ist weg; zweiter Fehlgriff → die passende Karte leuchtet (Hilfe: fehlgriffe)', karte(k).disabled && karte(k).classList.contains('raus') && karte(okKarte()).classList.contains('tipp') &&
            LB.qa('.zt-karte.tipp').length === 1 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe' && d.spiel === 'zettel' && /^zt-/.test(d.item); }) === 1);
        if (halt === 'hilfeB') { return stopp('hilfeB'); }
        gesprochen = [];
        tipp(karte(okKarte())); await warte(500);
        pruef('passende Karte: der Satz stimmt jetzt („' + satzJetzt() + '“), das neue Wort steht an seinem Platz im Satz', satzJetzt() === letzte.zielText && fliese(f).classList.contains('drin') &&
            getComputedStyle(fliese(f)).position !== 'absolute' && fliesenOrdentlich());
        pruef('Krakel sagt „' + LB.q('.zt-kblase').textContent + '“ und stempelt den Zettel', LB.q('.zt-kblase').textContent === 'Oh! Danke!' && LB.q('.zt-zettel').classList.contains('fertig') &&
            getComputedStyle(LB.q('.zt-stempel')).display !== 'none' && LB.qa('.zt-stapel i.da').length === 1 && LB.qa('.zt-stapel i').length === 5);
        pruef('erst lobt Piko („' + blase() + '“) – Krakels Satz ist noch nicht gesprochen', blase().length > 1 && gesprochen.indexOf('Oh! Danke!') < 0, gesprochen.join(' | '));
        if (halt === 'danke') { return stopp('danke'); }
        await warte(1100);
        pruef('danach wird „Oh! Danke!“ gesprochen', gesprochen.indexOf('Oh! Danke!') >= 0, gesprochen.join(' | '));
        await warte(1800);
        pruef('weiter zum 2. Zettel (neuer Satz, Karten wieder verdeckt)', voll() === 1 && letzte !== a1 && !sichtbar(LB.q('.zt-karten')) && !LB.q('.zt-zettel').classList.contains('fertig'));

        /* 2. Zettel: zwei Fehlgriffe in A → das Wort wackelt */
        f = falschIdx(); t = passende();
        tipp(fliese(t[0])); await warte(2700);
        tipp(fliese(t[1])); await warte(2700);
        pruef('nach zwei Fehlgriffen in A wackelt das Wort, das nicht passt', fliese(f).classList.contains('tipp') && LB.qa('.zt-wort.tipp').length === 1 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe'; }) === 2);
        if (halt === 'hilfeA') { return stopp('hilfeA'); }
        tipp(fliese(f)); await warte(500);
        tipp(karte(okKarte())); await warte(3000);
        pruef('weiter zum 3. Zettel', voll() === 2);

        /* 3. Zettel: langes Warten in A → Piko wiederholt, dann Hilfe vom Rahmen */
        S.einstellungen.wiederholNach = 2; S.einstellungen.hilfeNach = 5;
        i = zahl('anleitung', function (d) { return d.auto; }); f = falschIdx();
        await warte(6800);
        pruef('nach Warten: Ansage wiederholt', zahl('anleitung', function (d) { return d.auto; }) > i);
        pruef('nach langem Warten in A: Hilfe (wartezeit), das Wort wackelt', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 1 && fliese(f).classList.contains('tipp'));
        if (halt === 'warten') { return stopp('warten'); }
        tipp(fliese(f)); await warte(500);
        tipp(karte(okKarte())); await warte(3000);

        /* 4. Zettel: Wort gleich gefunden, dann langes Warten in B → die Karte leuchtet */
        f = falschIdx(); tipp(fliese(f)); await warte(300);
        await warte(6800);
        pruef('nach langem Warten in B: Hilfe (wartezeit), die passende Karte leuchtet', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 2 && karte(okKarte()).classList.contains('tipp') && !LB.q('.zt-wort.tipp'));
        S.einstellungen.wiederholNach = 12; S.einstellungen.hilfeNach = 30;
        tipp(karte(okKarte())); await warte(3000);

        /* 5. Zettel: alles beim ersten Griff */
        f = falschIdx(); tipp(fliese(f)); await warte(500);
        tipp(karte(okKarte())); await warte(3200);
        pruef('Abschluss-Bildschirm mit Weiter-Knopf', !!LB.q('.ergebnis [data-w]'));
        pruef('Auswertung: 5 Lesemomente (Stufe satz, zt-…), einer davon selbst; 14 Versuche', zahl('lesemoment', function (d) { return d.stufe === 'satz' && /^zt-/.test(d.item) && d.spiel === 'zettel'; }) === 5 &&
            zahl('lesemoment', function (d) { return d.selbst; }) === 1 && zahl('versuch') === 14, zahl('lesemoment') + ' / ' + zahl('lesemoment', function (d) { return d.selbst; }) + ' / ' + zahl('versuch'));
        pruef('Versuche: Ziel = der richtige Satz, Wahl = angetipptes Wort oder Karte', ereignisse.filter(function (e) { return e.typ === 'versuch'; }).every(function (e) {
            return /^(Der|Die|Das) .+\.$/.test(e.d.ziel) && typeof e.d.wahl === 'string' && e.d.wahl.length > 1 && typeof e.d.ok === 'boolean';
        }));
        pruef('fünf verschiedene Szenen in der Runde', (function () { var m = {}; ereignisse.forEach(function (e) { if (e.typ === 'lesemoment') { m[e.d.item] = 1; } }); return Object.keys(m).length === (p.get('szene') ? 1 : 5); })());
        pruef('Runde gemeldet (n 5, kein Abbruch)', zahl('runde', function (d) { return d.spiel === 'zettel' && d.n === 5 && !d.abbruch; }) === 1);
        pruef('Akku geladen', S.akku > akku0 || S.akku === S.einstellungen.akkuMax);
        pruef('Verlauf für die Schwierigkeit geführt (LB.stand.zettel.lauf)', S.zettel.lauf.length >= 1 && S.zettel.lauf.length <= 5, JSON.stringify(S.zettel));
        pruef('keine Skriptfehler', LB.fehler.length === 0, LB.fehler.join(' | '));
        log(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: alles in Ordnung', !fehler);
        tafel();
    }

    window.addEventListener('load', function () {
        setTimeout(function () {
            if (!LB.spiele.hol('zettel')) { return LB.testlog('js/spiele/zettel.js ist nicht geladen', false); }
            lauf().catch(function (e) { log('Abbruch: ' + (e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' ') : e), false); tafel(); });
        }, 300);
    });
})();
