/* Test "Schatzkarte": prueft alle Saetze und Szenen und spielt eine ganze Runde mit kuenstlichen Klicks; meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=schatz&mit=js/spiele/schatz.js,css/s-schatz.css,tests/t-schatz.js
   Schalter: halt=start|fehl|hilfe|schatz|warten   (bleibt dort stehen, fuer ein Bild)
             satzstufe=1|2|3                       (Schwierigkeit erzwingen)
             satz=sz-unter-sofa                    (nur diesen Satz ziehen – fuer Bilder einzelner Szenen)
             nurdaten=1                            (nur die Pruefung der Saetze, ohne Spiel) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), halt = p.get('halt') || '';
    var letzte = null, ereignisse = [], fehler = 0;

    function log(t, ok) { if (ok === false) { fehler += 1; } LB.testlog(t, ok); }
    function pruef(t, ok) { log(t, !!ok); return !!ok; }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function klick(el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    function fleck(i) { return LB.q('.sz-fleck[data-i="' + i + '"]'); }
    function richtig() { var i = -1; letzte.optionen.forEach(function (o, k) { if (o.ok) { i = k; } }); return i; }
    function falsche() { var a = []; letzte.optionen.forEach(function (o, k) { if (!o.ok && !fleck(k).disabled) { a.push(k); } }); return a; }
    function zahl(typ, f) { return ereignisse.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }
    function voll() { return LB.qa('.rd-fort i.voll').length; }
    /* Pikos Sprechblase (Lage ohne die Einblend-Bewegung) darf keinen Lesetext und kein Bild der Aufgabe verdecken */
    function blaseFrei(sel) {
        var b = LB.q('.fx-blase'), l, o;
        if (!b) { return false; }
        l = b.offsetLeft - b.offsetWidth / 2; o = b.offsetTop;
        return LB.qa(sel).every(function (x) {
            var q = x.getBoundingClientRect();
            return !q.width || l + b.offsetWidth < q.left || l > q.right || o + b.offsetHeight < q.top || o > q.bottom;
        });
    }    /* HALT: alle Uhren anhalten, dann bleibt das Bild stehen (das Spiel selbst bleibt heil und passt sich der Bildgroesse an) */
    var uhren = [], zeitEin = window.setTimeout, zeitImmer = window.setInterval, eingefroren = false;
    window.setTimeout = function () { if (eingefroren) { return 0; } var id = zeitEin.apply(window, arguments); uhren.push(id); return id; };
    window.setInterval = function () { if (eingefroren) { return 0; } var id = zeitImmer.apply(window, arguments); uhren.push(id); return id; };
    function stopp(name) {
        eingefroren = true; uhren.forEach(function (id) { clearTimeout(id); clearInterval(id); });
        log('HALT ' + name);
    }

    /* Aufgaben, Ziehung und Ereignisse mitlesen */
    var holEigene = LB.lernen.eigene;
    LB.lernen.eigene = function () { letzte = holEigene.apply(LB.lernen, arguments); return letzte; };
    var holZieh = LB.lernen.zieh;
    LB.lernen.zieh = function (liste, gesperrt, rnd) {
        var id = p.get('satz'), alle = LB.spiele.hol('schatz').intern.SAETZE, fest = id ? alle.filter(function (s) { return s.id === id; })[0] : null;
        return fest || holZieh.call(LB.lernen, liste, gesperrt, rnd);
    };
    var holEreignis = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { ereignisse.push({ typ: typ, d: d || {} }); return holEreignis.apply(LB.speicher, arguments); };

    function ohneBewegung() {
        var s = document.createElement('style');
        s.textContent = '.sz-szene *, .sz-szene *::before { transition: none !important; animation: none !important; }';
        document.head.appendChild(s);
    }

    /* ---------- Saetze und Szenen ---------- */
    function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function pruefeDaten() {
        var I = LB.spiele.hol('schatz').intern, S = I.SAETZE, O = I.ORTE, ids = {}, doppelt = [], text = [], szene = [], lage = [], abstand = [], je = { 1: 0, 2: 0, 3: 0 }, k;
        var rnd = LB.zufall(4711), minOpt = 99, maxOpt = 0;
        S.forEach(function (s) {
            var soll, n, sz, ok, schluessel, T = s.ziel;
            je[s.st] += 1;
            if (ids[s.id] || !/^sz-[a-z-]+$/.test(s.id)) { doppelt.push(s.id); } ids[s.id] = 1;
            /* der Satz sagt genau das, was die Daten als Ziel fuehren */
            soll = s.nicht ? 'Es ist nicht ' + I.wo(s.nicht.typ, s.nicht.rel, s.nicht.farbe) + '. Es ist ' + I.wo(T.typ, T.rel, T.farbe) + '.' : gross(I.wo(T.typ, T.rel, T.farbe)) + '.';
            if (soll !== s.t || !O[T.typ].p[T.rel] || (s.nicht && !O[s.nicht.typ].p[s.nicht.rel]) || !LB.lernen.lesbar(s.t)) { text.push(s.id + ' "' + s.t + '" / "' + soll + '"'); }
            if (/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(s.t)) { text.push(s.id + ' verbotenes Wort'); }
            /* 40 Szenen je Satz: genau ein Ziel, 5 bis 6 Verstecke, keines doppelt, alle Schilder lesbar, "nicht"-Versteck vorhanden und nicht das Ziel */
            for (n = 0; n < 40; n++) {
                sz = I.szene(s, rnd); schluessel = {}; ok = sz.optionen.filter(function (o) { return o.ok; }).length === 1;
                minOpt = Math.min(minOpt, sz.optionen.length); maxOpt = Math.max(maxOpt, sz.optionen.length);
                if (sz.optionen.length < 5 || sz.optionen.length > 6) { ok = false; }
                sz.optionen.forEach(function (o) { if (schluessel[o.text]) { ok = false; } schluessel[o.text] = 1; });
                sz.dinge.forEach(function (d) {
                    if (!LB.lernen.lesbar(O[d.typ].n)) { ok = false; }
                    d.orte.forEach(function (x) { if (!O[d.typ].p[x.rel]) { ok = false; } });
                    if (/^am|am$/.test(d.orte.map(function (x) { return x.rel; }).join(' ')) && d.orte.some(function (x) { return x.rel === 'neben'; })) { ok = false; }
                });
                if (!schluessel[I.wo(T.typ, T.rel, s.art === 'farbe' ? T.farbe : null)]) { ok = false; }
                if (s.nicht && (!schluessel[I.wo(s.nicht.typ, s.nicht.rel, s.art === 'farbe' ? s.nicht.farbe : null)] ||
                    sz.optionen.some(function (o) { return o.ok && o.text === I.wo(s.nicht.typ, s.nicht.rel, s.art === 'farbe' ? s.nicht.farbe : null); }))) { ok = false; }
                if (!ok) { szene.push(s.id); break; }
                /* Lage / Farbe: weder das Ding allein noch die Lage / Farbe allein verraet das Versteck */
                if (s.art === 'lage') {
                    if (sz.dinge.filter(function (d) { return d.typ === T.typ; })[0].orte.length < 2 ||
                        sz.dinge.filter(function (d) { return d.orte.some(function (x) { return x.rel === T.rel; }); }).length < 2) { lage.push(s.id); break; }
                }
                if (s.art === 'farbe') {
                    if (sz.dinge.filter(function (d) { return d.typ === T.typ; }).length < 2 ||
                        sz.dinge.filter(function (d) { return d.farbe === T.farbe; }).length < 2) { lage.push(s.id); break; }
                }
            }
        });
        /* Verstecke eines Dings ueberdecken sich nicht (Mitten mindestens 64 Einheiten auseinander) und liegen im Kasten */
        for (k in O) {
            Object.keys(O[k].p).forEach(function (a, i, alle) {
                var pa = O[k].p[a];
                if (pa[0] < 28 || pa[0] > 272 || pa[1] < 30 || pa[1] > 240) { abstand.push(k + ' ' + a + ' am Rand'); }
                alle.slice(i + 1).forEach(function (b) {
                    var pb = O[k].p[b], d = Math.sqrt(Math.pow(pa[0] - pb[0], 2) + Math.pow(pa[1] - pb[1], 2));
                    if (/^(am|neben)$/.test(a) && /^(am|neben)$/.test(b)) { return; }      /* derselbe Platz, nie zusammen in einer Szene (unten geprueft) */
                    if (d < 64) { abstand.push(k + ' ' + a + '/' + b + ' ' + Math.round(d)); }
                });
            });
        }
        pruef(S.length + ' Saetze (leicht ' + je[1] + ', mittel ' + je[2] + ', schwer ' + je[3] + '), mindestens 45', S.length >= 45 && je[1] >= 6 && je[2] >= 6 && je[3] >= 6);
        pruef('IDs fest und eindeutig' + (doppelt.length ? ': ' + doppelt.join(', ') : ''), !doppelt.length);
        pruef('Satz = Ziel der Daten, lesbar' + (text.length ? ': ' + text.join('; ') : ''), !text.length);
        pruef('jede Szene: genau EIN Ziel, ' + minOpt + '–' + maxOpt + ' Verstecke, Schilder lesbar' + (szene.length ? ': ' + szene.join(', ') : ''), !szene.length);
        pruef('Lage / Farbe: Ding allein reicht nie' + (lage.length ? ': ' + lage.join(', ') : ''), !lage.length);
        pruef('Verstecke eines Dings getrennt' + (abstand.length ? ': ' + abstand.join(', ') : ''), !abstand.length);
    }

    /* Nur ein Teil der Buchstaben freigegeben: was dann noch angeboten wird, muss ganz lesbar sein (Satz UND alle Schilder) */
    function pruefeTeilstand() {
        var I = LB.spiele.hol('schatz').intern, G = LB.stand.grapheme, alle = G.bekannt, rnd = LB.zufall(99), schlecht = [], n = 0, ohne = ['dd', 'sch', 'au', 'ü', 'ch'];
        G.bekannt = alle.filter(function (g) { return ohne.indexOf(g) < 0; });
        I.vorrat().forEach(function (s) {
            var k, sz, ok = LB.lernen.lesbar(s.t);
            n += 1;
            for (k = 0; k < 25 && ok; k++) {
                sz = I.szene(s, rnd);
                ok = sz.optionen.length >= 4 && sz.optionen.length <= 6 && sz.optionen.filter(function (o) { return o.ok; }).length === 1 &&
                    sz.dinge.every(function (d) { return LB.lernen.lesbar(I.ORTE[d.typ].n); });
            }
            if (!ok) { schlecht.push(s.id); }
        });
        pruef('ohne ' + ohne.join(' ') + ': ' + n + ' Saetze bleiben, alle samt Schildern lesbar, bereit = ' + LB.spiele.hol('schatz').bereit() +
            (schlecht.length ? ': ' + schlecht.join(', ') : ''), !schlecht.length && n > 0 && n < I.SAETZE.length &&
            !I.vorrat().some(function (s) { return /Fass|Tonne|Tisch|Auto|blau|grün|nicht/.test(s.t); }));
        G.bekannt = ['m', 'a', 'l', 'o', 'i'];
        pruef('nur m a l o i: nichts lesbar, nicht bereit', I.vorrat().length === 0 && LB.spiele.hol('schatz').bereit() === false);
        G.bekannt = alle;
    }

    async function lauf() {
        var S = LB.stand, sp = LB.spiele.hol('schatz'), i, f, t, akku0, z;
        ohneBewegung();
        pruef('angemeldet: lesen, ab 6, bereit', sp && sp.art === 'lesen' && sp.ab === 6 && sp.bereit() === true);
        pruefeDaten();
        pruefeTeilstand();
        if (p.get('nurdaten')) { return log(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: Daten in Ordnung', !fehler); }

        /* Schwierigkeit steigt und faellt */
        S.schatz = { stufe: 1, lauf: [1, 1, 0, 1, 1] }; LB.melde('runde', { spiel: 'schatz' });
        z = S.schatz.stufe; S.schatz.lauf = [0, 0, 1, 0, 0, 1]; LB.melde('runde', { spiel: 'schatz' });
        pruef('Schwierigkeit: 4 von 5 allein -> 2, 2 von 6 -> zurueck auf 1', z === 2 && S.schatz.stufe === 1 && zahl('stufe', function (d) { return d.spiel === 'schatz'; }) === 2);
        ereignisse = [];

        S.schatz = { stufe: parseInt(p.get('satzstufe'), 10) || 1, lauf: [] };
        S.gesehen = {}; akku0 = S.akku;
        LB.app.zeige('schatz');
        await warte(700);

        /* Aufbau */
        t = LB.qa('.sz-fleck');
        if (p.get('mass')) { log('Gitter ' + LB.q('.sz-gitter').clientWidth + 'x' + LB.q('.sz-gitter').clientHeight + ', Kasten ' + LB.q('.sz-kasten').style.width + ', Fenster ' + window.innerWidth + 'x' + window.innerHeight + ', Zettel ' + LB.q('.sz-zettel').offsetHeight + ', oben ' + LB.q('.rd-oben').offsetHeight); }
        pruef('Satz "' + letzte.zielText + '" (' + letzte.item + '), ' + t.length + ' Verstecke', t.length === letzte.optionen.length && LB.q('.sz-text').textContent.replace(/\s+/g, ' ').trim() === letzte.zielText);
        pruef('Aufgabe: Stufe satz, Art schatz', letzte.stufe === 'satz' && letzte.art === 'schatz' && letzte.spiel === 'schatz');
        pruef('Lesetext >= 28 px (Zettel und Schilder)', LB.qa('.rd-schatz .lesetext').every(function (x) { return parseFloat(getComputedStyle(x).fontSize) >= 28; }));
        pruef('Satz passt auf den Zettel', LB.qa('.sz-text .lesetext').every(function (x) { return x.offsetWidth <= LB.q('.sz-text').clientWidth; }));
        f = t.filter(function (x) {
            var r = x.getBoundingClientRect(), s = LB.q('.sz-szene').getBoundingClientRect();
            return !(r.width >= 56 && r.height >= 56 && r.left >= s.left && r.right <= s.right && r.top >= s.top - 1 && r.bottom <= s.bottom + 1);
        }).map(function (x) { var r = x.getBoundingClientRect(); return x.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' @' + Math.round(r.left) + ',' + Math.round(r.top); });
        pruef('Verstecke >= 56 px (' + Math.round(t[0].getBoundingClientRect().width) + ') und im Bild' + (f.length ? ': ' + f.join('; ') : ''), !f.length);
        pruef('Verstecke ueberdecken sich nicht', t.every(function (x, a) {
            return t.every(function (y, b) {
                var r = x.getBoundingClientRect(), q = y.getBoundingClientRect();
                return a === b || Math.sqrt(Math.pow(r.left - q.left, 2) + Math.pow(r.top - q.top, 2)) >= r.width * 0.98;
            });
        }));
        pruef('Schilder verdecken kein Versteck', LB.qa('.sz-name').every(function (n) {
            var r = n.getBoundingClientRect();
            return t.every(function (y) { var q = y.getBoundingClientRect(); return r.right < q.left + 6 || r.left > q.right - 6 || r.bottom < q.top + 6 || r.top > q.bottom - 6; });
        }));
        klick(LB.q('.rd-ohr')); await warte(100);
        f = LB.q('.fx-blase .txt');
        pruef('Ohr-Knopf sagt, was zu tun ist: "' + (f ? f.textContent : '') + '"', f && f.textContent.indexOf('Fass') < 0 && zahl('anleitung') === 1);
        pruef('Sprechblase verdeckt weder Zettel noch Schilder noch Verstecke', blaseFrei('.sz-zettel, .sz-name, .sz-fleck'));
        pruef('kein verbotenes Wort', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(LB.q('.rd-schatz').textContent + (f ? f.textContent : '')));
        if (halt === 'start') { return stopp('start'); }

        /* 1. Lesemoment: ein Fehlgriff, dann das Ziel */
        i = falsche()[0]; klick(fleck(i));
        await warte(600);
        f = LB.q('.fx-blase .txt');
        pruef('Fehlgriff: Panne "' + (f ? f.textContent : '') + '"', fleck(i).classList.contains('panne') && !!f && zahl('versuch', function (d) { return d.ok === false && d.item === letzte.item; }) === 1);
        if (halt === 'fehl') { return stopp('fehl'); }
        klick(fleck(richtig())); await warte(200);
        pruef('waehrend der Panne zaehlt kein zweiter Klick', zahl('versuch') === 1);
        await warte(2200);
        pruef('Versteck ist danach leer und gesperrt, noch keine Hilfe', fleck(i).disabled && fleck(i).classList.contains('leer') && !LB.q('.sz-fleck.tipp'));
        i = richtig(); klick(fleck(i));
        await warte(600);
        pruef('Ziel: Paket springt heraus', fleck(i).classList.contains('schatz') && LB.q('i', fleck(i)).textContent === '📦' && LB.qa('.sz-beute i.da').length === 1 && LB.qa('.sz-beute i').length === 5);
        if (halt === 'schatz') { return stopp('schatz'); }
        await warte(1700);
        pruef('weiter zum 2. Lesemoment', voll() === 1 && !LB.q('.sz-fleck.schatz'));

        /* 2. Lesemoment: zwei Fehlgriffe -> Hilfe */
        f = falsche();
        klick(fleck(f[0])); await warte(2900);
        klick(fleck(f[1])); await warte(2900);
        pruef('nach zwei Fehlgriffen leuchtet das Ziel', fleck(richtig()).classList.contains('tipp') && LB.qa('.sz-fleck.tipp').length === 1);
        pruef('Hilfe steht in der Auswertung (fehlgriffe)', zahl('hilfe', function (d) { return d.grund === 'fehlgriffe' && d.spiel === 'schatz' && /^sz-/.test(d.item); }) === 1);
        if (halt === 'hilfe') { return stopp('hilfe'); }
        klick(fleck(richtig())); await warte(2300);
        pruef('weiter zum 3. Lesemoment', voll() === 2);

        /* 3. Lesemoment: langes Warten -> Piko wiederholt, dann Hilfe vom Rahmen */
        S.einstellungen.wiederholNach = 2; S.einstellungen.hilfeNach = 5;
        i = zahl('anleitung', function (d) { return d.auto; });
        await warte(6800);
        pruef('nach Warten: Ansage wiederholt', zahl('anleitung', function (d) { return d.auto; }) > i);
        pruef('nach langem Warten: Hilfe (wartezeit), Ziel leuchtet', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 1 && fleck(richtig()).classList.contains('tipp'));
        S.einstellungen.wiederholNach = 12; S.einstellungen.hilfeNach = 30;
        if (halt === 'warten') { return stopp('warten'); }
        klick(fleck(richtig())); await warte(2300);

        /* 4. und 5. Lesemoment: gleich das Ziel */
        for (i = 0; i < 2; i++) { klick(fleck(richtig())); await warte(2400); }
        pruef('Ergebnis-Bildschirm mit Weiter-Knopf', !!LB.q('.ergebnis [data-w]'));
        pruef('Auswertung: 5 Lesemomente (Stufe satz), 2 selbst, 8 Versuche', zahl('lesemoment', function (d) { return d.stufe === 'satz' && /^sz-/.test(d.item); }) === 5 &&
            zahl('lesemoment', function (d) { return d.selbst; }) === 2 && zahl('versuch') === 8);
        pruef('fuenf verschiedene Saetze in der Runde', (function () { var m = {}; ereignisse.forEach(function (e) { if (e.typ === 'lesemoment') { m[e.d.item] = 1; } }); return Object.keys(m).length === (p.get('satz') ? 1 : 5); })());
        pruef('Runde gemeldet (n 5, kein Abbruch)', zahl('runde', function (d) { return d.spiel === 'schatz' && d.n === 5 && !d.abbruch; }) === 1);
        pruef('Akku geladen', S.akku > akku0 || S.akku === S.einstellungen.akkuMax);
        pruef('Verlauf fuer die Schwierigkeit gefuehrt', S.schatz.lauf.length >= 1 && S.schatz.lauf.length <= 5);
        pruef('keine Skriptfehler', LB.fehler.length === 0);
        log(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: alles in Ordnung', !fehler);
    }

    window.addEventListener('load', function () {
        setTimeout(function () { lauf().catch(function (e) { log('Abbruch: ' + (e && e.message), false); }); }, 300);
    });
})();
