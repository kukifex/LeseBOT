/* Test fuer js/mod/witze.js (Witz-Chips). Aufruf (nur als Datei, mit ?demo=…):
   dev.html?demo=1&mit=js/mod/witze.js,css/s-witze.css,tests/t-witze.js&schirm=hangar      ganzer Durchlauf, Ergebnis als Liste
   …&liste=1|2|3        alle Witze dieser Stufe zum Durchlesen (mit Vermerk, ab welchem Zeichenstand sie lesbar sind)
   …&szene=<name>       ein Bildschirm fuer ein Bild:
        chip (verdeckt) | offen (umgedreht; &witz=<id> waehlt den Witz) | sammlung | sammlung-offen | leer
        karte (Abschluss-Bildschirm mit Chip) | karte-offen | hangar (Knopf mit Marke) */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), szene = P.get('szene'), liste = P.get('liste');
    var zeilen = [], fehler = 0, ereignisse = [], gesprochen = [];
    var SET1 = ['m', 'a', 'l', 'o', 'i'], SET2 = SET1.concat(['s', 'e', 'n', 'r', 't', 'u', 'd', 'h', 'k']);
    var VERBOTEN = /(^|[^a-zäöüß])(aufgabe|übung|richtig|falsch|level|lesen|lernen)([^a-zäöüß]|$)/i;
    var MEINE = ['hangar', 'witz', 'witze'];

    function log(text, ok) { zeilen.push([text, ok]); if (ok === false) { fehler += 1; } LB.testlog(text, ok); }
    function pruef(text, ok, mehr) { log(text + (ok ? '' : ' → ' + (mehr === undefined ? '' : mehr)), !!ok); return !!ok; }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tipp(el) {
        if (!el) { return false; }
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return true;
    }
    function B() { return document.getElementById('buehne'); }
    function W() { return LB.witze.stand(); }
    function da(el) { var r = el && el.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0; }
    function zahl(was, f) { return ereignisse.filter(function (e) { return e.typ === 'witz' && e.d.was === was && (!f || f(e.d)); }).length; }
    function runde() { LB.melde('runde', { spiel: 'kran', n: 5, selbst: 5 }); }
    function still() {
        if (!document.getAnimations) { return; }
        document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) { /* endlose Bewegung */ } });
    }
    function ziele(wurzel, wo) {
        var alle = LB.qa('button', wurzel).filter(da);
        var klein = alle.filter(function (b) { var r = b.getBoundingClientRect(); return r.width < 56 || r.height < 56; });
        pruef(wo + ': ' + alle.length + ' Tippflächen ≥ 56 px', alle.length > 0 && !klein.length,
            klein.map(function (b) { var r = b.getBoundingClientRect(); return (b.className || b.textContent) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); }).join(', '));
    }
    function worte(wo, ohne) {
        var t = B().textContent, m;
        (ohne || []).forEach(function (z) { t = t.split(z).join(' '); });       /* der Witz selbst ist Lesestoff, kein Bedientext */
        m = VERBOTEN.exec(t);
        pruef(wo + ': keine verbotenen Wörter', !m, m && m[2]);
    }
    /* Zwischenbilder anderer Dateien wegklicken, bis ein Bildschirm von hier oder der Hangar da ist */
    async function durch() {
        var n = 0, k;
        while (n++ < 8 && MEINE.indexOf(LB.app.aktuell()) < 0) {
            k = LB.q('.wahlkarte', B()) || LB.qa('button', B()).filter(function (b) { return /Weiter/.test(b.textContent); })[0];
            if (!k) { break; }
            tipp(k); await warte(700);
        }
        return LB.app.aktuell();
    }
    function hangarKnopf() { return LB.qa('.hg-klein button', B()).filter(function (k) { return LB.q('.wort', k).textContent === 'Witze'; })[0] || null; }
    function stufenZahl(l) { var j = { 1: 0, 2: 0, 3: 0 }; l.forEach(function (w) { j[w.stufe] += 1; }); return l.length + ' (Stufe 1: ' + j[1] + ', 2: ' + j[2] + ', 3: ' + j[3] + ')'; }

    /* Ereignisse und Vorlesen mitlesen */
    var holEreignis = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { ereignisse.push({ typ: typ, d: d || {} }); return holEreignis.apply(LB.speicher, arguments); };
    var holSprich = LB.ton.sprich;
    LB.ton.sprich = function (t) { gesprochen.push(String(t)); return holSprich.apply(LB.ton, arguments); };

    function ruhe() {       /* andere Module sollen den Ablauf nicht unterbrechen */
        if (LB.familie && LB.familie.stand) { try { LB.familie.stand().agentenbuch.an = false; } catch (e) { /* egal */ } }
        LB.stand.gesehen.hangar = 1;
    }
    function tafel(titel, html) {
        var alt = document.getElementById('testlog'), o;
        if (alt) { alt.style.display = 'none'; }
        LB.qa('.fx-blase, #fx').forEach(function (e) { e.remove(); });
        o = LB.el('div', { style: 'position:fixed;inset:0;z-index:97;overflow:auto;padding:10px 14px 10px 78px;background:#0b1020;color:#fff;font:14px/1.34 Consolas,monospace' },
            '<div style="font-weight:700;font-size:17px;margin-bottom:6px">' + titel + '</div>' + html);
        document.body.appendChild(o);
    }

    /* ---------- Witze zum Durchlesen ---------- */
    function zeigListe(st) {
        var alle = LB.witze.WITZE.filter(function (w) { return w.stufe === st; }), v1 = LB.witze.verfuegbar(SET1), v2 = LB.witze.verfuegbar(SET2);
        tafel('Witz-Chips Stufe ' + st + ': ' + alle.length + ' Stück   [1] = lesbar mit m a l o i   [2] = mit m a l o i s e n r t u d h k   sonst alle Zeichen',
            '<div style="columns:' + (P.get('spalten') || 3) + ';column-gap:26px">' + alle.map(function (w) {
                var m = v1.indexOf(w) >= 0 ? '[1] ' : (v2.indexOf(w) >= 0 ? '[2] ' : '');
                return '<div style="break-inside:avoid;margin-bottom:9px"><span style="color:#8fa3d6">' + w.bild + ' ' + m + LB.esc(w.id.slice(3)) + '</span><br>' +
                    w.zeilen.map(function (z) { return '<span style="font:600 16px/1.3 \'Segoe UI\',sans-serif;color:#fff">' + LB.esc(z) + '</span>'; }).join('<br>') + '</div>';
            }).join('') + '</div>');
        LB.testlog('Stufe ' + st + ': ' + alle.length + ' Witze gedruckt', alle.length > 0);
    }

    /* ---------- einzelne Bilder ---------- */
    function gibViele(n, gelesen) {
        var rnd = LB.zufall(11), id, i;
        LB.stand.witze = null;
        for (i = 0; i < n; i++) { id = LB.witze.naechster(rnd); if (!id) { break; } LB.witze.gib(id); }
        W().wartet = null;
        W().ids.slice(0, gelesen).forEach(function (x) { W().gelesen[x] = 1; });
    }
    var SZENEN = {
        chip: function () { LB.stand.witze = null; runde(); runde(); LB.app.weiter(); return durch(); },
        offen: async function () {
            var id = P.get('witz') && LB.witze.WITZE.some(function (w) { return w.id === P.get('witz'); }) ? P.get('witz') : null;
            LB.stand.witze = null;
            if (!id) { gibViele(5, 5); id = LB.witze.naechster(LB.zufall(3)); }
            LB.witze.gib(id); LB.app.zeige('witz', { id: id });
            await warte(100); tipp(LB.q('.wz-rueck', B()));
        },
        sammlung: function () { gibViele(17, 14); LB.app.zeige('witze'); },
        'sammlung-offen': async function () { gibViele(17, 14); LB.app.zeige('witze'); await warte(100); tipp(LB.qa('.wz-karte:not(.neu-chip)', B())[2]); },
        leer: function () { LB.stand.witze = null; LB.app.zeige('witze'); },
        karte: function () { gibViele(3, 3); W().runden = 1; runde(); LB.app.zeige('ergebnis', {}); },
        'karte-offen': async function () { gibViele(3, 3); W().runden = 1; runde(); LB.app.zeige('ergebnis', {}); await warte(100); tipp(LB.q('.wz-eg', B()).closest('.eg-karte')); },
        hangar: function () { gibViele(6, 4); LB.app.zeige('hangar'); }
    };

    /* ---------- ganzer Durchlauf ---------- */
    async function lauf() {
        var S = LB.stand, Wz = LB.witze, alle = Wz.WITZE, G = S.grapheme, bekanntAlle = G.bekannt.slice();
        S.einstellungen.satzMax = 0;            /* hier zaehlen alle Witze; die Vorgabe (hoechstens fuenf Woerter je Satz) prueft t-satz.js */
        var je = { 1: 0, 2: 0, 3: 0 }, ids = {}, schlecht = [], v1, v2, vA, id, x, k, lg, t, i, n, alt, gesehen, erste;
        ruhe();

        log('— Witze —');
        alle.forEach(function (w) {
            var max = { 1: 2, 2: 3, 3: 4 }[w.stufe];
            je[w.stufe] = (je[w.stufe] || 0) + 1;
            if (ids[w.id] || !/^wz-[a-z0-9-]+$/.test(w.id)) { schlecht.push(w.id + ' (id)'); } ids[w.id] = 1;
            if (!max || w.zeilen.length < 2 || w.zeilen.length > max || (w.stufe === 1 && w.zeilen.length !== 2)) { schlecht.push(w.id + ' (' + w.zeilen.length + ' Zeilen)'); }
            if (!w.bild) { schlecht.push(w.id + ' (Bild)'); }
            w.zeilen.forEach(function (z) {
                if (!z || z !== z.trim() || z.length > 46 || /\d/.test(z) || VERBOTEN.test(z)) { schlecht.push(w.id + ' "' + z + '"'); }
            });
        });
        pruef(alle.length + ' Witze (Stufe 1: ' + je[1] + ', Stufe 2: ' + je[2] + ', Stufe 3: ' + je[3] + '), mindestens 80', alle.length >= 80 && je[1] >= 20 && je[2] >= 15 && je[3] >= 15);
        pruef('ids fest und eindeutig; Stufe 1 = 2 Zeilen, Stufe 2 ≤ 3, Stufe 3 ≤ 4; Zeilen ≤ 46 Zeichen, keine Ziffern, keine verbotenen Wörter', !schlecht.length, schlecht.join('; '));
        v1 = Wz.verfuegbar(SET1); v2 = Wz.verfuegbar(SET2); vA = Wz.verfuegbar(LB.inhalt.alleZeichen());
        log('lesbar mit m a l o i: ' + stufenZahl(v1));
        log('lesbar mit m a l o i s e n r t u d h k: ' + stufenZahl(v2));
        log('lesbar mit allen Zeichen: ' + stufenZahl(vA));
        pruef('Verfügbarkeit: wenige Zeichen ≥ 5, vierzehn Zeichen ≥ 20, alle Zeichen = alle Witze', v1.length >= 5 && v2.length >= 20 && v2.length > v1.length && vA.length === alle.length,
            v1.length + ' / ' + v2.length + ' / ' + vA.length + ' – nicht lesbar: ' + alle.filter(function (w) { return vA.indexOf(w) < 0; }).map(function (w) { return w.id; }).join(' '));
        pruef('verfuegbar() heißt: jedes Wort jeder Zeile ist lesbar', [SET1, SET2].every(function (set) {
            return alle.every(function (w) { return w.zeilen.every(function (z) { return LB.inhalt.lesbar(z, set); }) === (Wz.verfuegbar(set).indexOf(w) >= 0); });
        }));

        log('— Übergabe auf dem Abschluss-Bildschirm —');
        S.witze = null; ereignisse = [];
        runde();
        pruef('nach Runde 1: kein Chip', W().ids.length === 0 && !W().wartet, JSON.stringify(W()));
        runde();
        id = W().ids[0]; x = alle.filter(function (w) { return w.id === id; })[0];
        pruef('nach Runde 2: ein Chip (Stufe 1) wartet, Ereignis bekommen', W().ids.length === 1 && W().wartet === id && x && x.stufe === 1 && zahl('bekommen') === 1, JSON.stringify(W()));
        try { LB.app.zeige('ergebnis', {}); } catch (e) { log('Rahmen ohne Bildschirm "ergebnis": ' + e.message, false); }
        await warte(200);
        k = LB.q('.eg-karte .wz-chip', B()); k = k && k.closest('.eg-karte');
        if (pruef('Abschluss-Bildschirm: verdeckter Chip als Karte (Knopf)', !!k && k.tagName === 'BUTTON' && /Witz-Chip/.test(k.textContent) && !!LB.q('.wz-zu', k) && x.zeilen.every(function (z) { return B().textContent.indexOf(z) < 0; }))) {
            pruef('damit vorgestellt: wartet nicht mehr, der Bildschirm witz käme nicht', !W().wartet && Wz.vorHangar() === null && Wz.karte() === null);
            pruef('Karte ≥ 56 px', k.getBoundingClientRect().width >= 56 && k.getBoundingClientRect().height >= 56);
            gesprochen = [];
            tipp(k); await warte(150); still();
            lg = LB.q('.wz-lage', B());
            t = lg ? LB.qa('.wz-zeile', lg) : [];
            pruef('Tippen dreht den Chip um: der Witz in Klasse lesetext', !!lg && t.length === x.zeilen.length && t.every(function (z, j) { return z.textContent === x.zeilen[j] && z.classList.contains('lesetext') && da(z); }));
            pruef('Lesetext ≥ 28 px (' + (t[0] ? getComputedStyle(t[0]).fontSize : '?') + ') und im Blatt', t.every(function (z) {
                var r = z.getBoundingClientRect(), b = LB.q('.wz-blatt', lg).getBoundingClientRect();
                return parseFloat(getComputedStyle(z).fontSize) >= 28 && r.left >= b.left && r.right <= b.right + 1 && z.scrollWidth <= z.parentNode.clientWidth + 1;
            }));
            ziele(lg, 'offener Chip');
            pruef('nichts wird von selbst vorgelesen', zahl('vorgelesen') === 0 && !gesprochen.some(function (g) { return g.indexOf(x.zeilen[0]) >= 0; }), gesprochen.join(' | '));
            tipp(LB.q('.wz-ohr', lg));
            pruef('Ohr-Knopf liest vor, steht in der Auswertung', gesprochen[gesprochen.length - 1] === x.zeilen.join(' ') && zahl('vorgelesen', function (d) { return d.id === id && d.weg === 'abschluss'; }) === 1, gesprochen.join(' | '));
            worte('offener Chip', x.zeilen);
            tipp(LB.q('.wz-haha', lg)); await warte(100);
            pruef('„Haha!“: Chip behalten, Karte abgehakt, Ereignis gelesen (weg abschluss)', !LB.q('.wz-lage', B()) && k.classList.contains('an') && W().gelesen[id] === 1 &&
                zahl('gelesen', function (d) { return d.id === id && d.weg === 'abschluss' && d.ohr === 1 && d.ms >= 0; }) === 1, JSON.stringify(W().gelesen));
            tipp(k); await warte(100);
            tipp(LB.q('.wz-haha', B())); await warte(100);
            pruef('noch einmal antippen: wieder lesbar, Ereignis nochmal', zahl('nochmal', function (d) { return d.id === id; }) === 1 && W().gelesen[id] === 2 && zahl('gelesen') === 1);
            tipp(LB.q('[data-w]', B())); await warte(100);
            if (LB.app.aktuell() === 'ergebnis') { tipp(LB.q('[data-w]', B())); await warte(100); }      /* der Rahmen erinnert einmal an die Bauplan-Wahl */
            await durch();
            pruef('Weiter: kein zweiter Auftritt des Chips, Hangar', LB.app.aktuell() === 'hangar', LB.app.aktuell());
            pruef('Hangar: Knopf Witze, keine Marke (nichts ungelesen)', !!hangarKnopf() && !LB.q('.neu', hangarKnopf()));
        }

        log('— Karte nicht angetippt —');
        runde(); runde();
        try { LB.app.zeige('ergebnis', {}); } catch (e) { /* oben gemeldet */ }
        await warte(100);
        pruef('zweiter Chip nach Runde 4', W().ids.length === 2 && !!LB.q('.eg-karte .wz-chip', B()), W().ids.join(' '));
        tipp(LB.q('[data-w]', B())); await warte(100);
        if (LB.app.aktuell() === 'ergebnis') { tipp(LB.q('[data-w]', B())); await warte(100); }
        await durch();
        k = hangarKnopf();
        pruef('nicht angetippt: kein Bildschirm witz; der Chip liegt ungelesen in der Sammlung, Marke 1', LB.app.aktuell() === 'hangar' && !W().wartet && Wz.ungelesen() === 1 &&
            !!k && !!LB.q('.neu', k) && LB.q('.neu', k).textContent === '1', LB.app.aktuell() + ' ' + Wz.ungelesen());

        log('— Ersatzweg: Bildschirm witz —');
        runde(); runde();
        id = W().wartet; x = alle.filter(function (w) { return w.id === id; })[0];
        LB.app.weiter(); await durch(); await warte(700);
        t = LB.q('.fx-blase .txt');
        if (pruef('ohne Abschluss-Karte zeigt vorHangar den Bildschirm witz', LB.app.aktuell() === 'witz' && !!x && da(LB.q('.wz-rueck', B())), LB.app.aktuell())) {
            pruef('verdeckt: der Witz ist noch nicht zu sehen; Piko sagt „' + (t ? t.textContent : '') + '“', LB.qa('.wz-zeile', B()).every(function (z) { return !da(z); }) && !!t);
            pruef('Pikos Blase verdeckt weder Chip noch Knopf', (function () {
                var b = LB.q('.fx-blase'), o = b.offsetTop, u = o + b.offsetHeight;
                return [LB.q('.wz-rueck', B()), LB.q('.wz-weiter', B())].every(function (e) { var r = e.getBoundingClientRect(); return u <= r.top + 12 || o >= r.bottom; });
            })());
            pruef('damit vorgestellt: wartet nicht mehr, keine Karte, kein zweiter Bildschirm', !W().wartet && Wz.karte() === null && Wz.vorHangar() === null);
            ziele(B(), 'witz verdeckt'); worte('witz verdeckt');
            tipp(LB.q('.wz-rueck', B())); await warte(100); still();
            t = LB.qa('.wz-zeile', B());
            pruef('Antippen dreht um: ' + t.length + ' Zeilen lesetext; jetzt führt nur „Haha!“ weiter', t.length === x.zeilen.length && t.every(function (z, j) { return da(z) && z.textContent === x.zeilen[j]; }) &&
                !da(LB.q('.wz-rueck', B())) && !LB.q('.fx-blase') && !da(LB.q('.wz-weiter', B())));
            ziele(B(), 'witz offen');
            tipp(LB.q('.wz-haha', B())); await warte(100); await durch();
            pruef('„Haha!“: gelesen (weg schirm), weiter zum Hangar', LB.app.aktuell() === 'hangar' && W().gelesen[id] === 1 && zahl('gelesen', function (d) { return d.id === id && d.weg === 'schirm'; }) === 1, LB.app.aktuell());
        }
        runde(); runde();
        LB.app.weiter(); await durch();
        k = LB.qa('button', B()).filter(function (b) { return /Weiter/.test(b.textContent); })[0];       /* so klicken auch die Tests anderer Module Zwischenbilder weg */
        tipp(k); await warte(100); await durch();
        pruef('„Weiter“ auf dem Bildschirm witz (ohne Umdrehen): zum Hangar, Chip bleibt ungelesen (jetzt 2), kommt nicht wieder', LB.app.aktuell() === 'hangar' && Wz.ungelesen() === 2 && Wz.vorHangar() === null && W().ids.length === 4,
            LB.app.aktuell() + ' ' + Wz.ungelesen() + ' ' + W().ids.length);

        log('— Sammlung —');
        k = hangarKnopf();
        pruef('Hangar: Marke 2', !!k && !!LB.q('.neu', k) && LB.q('.neu', k).textContent === '2');
        ziele(LB.q('.hg-klein', B()), 'Hangar-Knöpfe');
        tipp(k); await warte(100);
        pruef('Knopf öffnet die Sammlung', LB.app.aktuell() === 'witze', LB.app.aktuell());
        t = LB.q('.wz-zahl', B());
        pruef('Zähler „' + (t ? t.textContent : '') + '“', !!t && t.textContent === '4 von ' + alle.length);
        pruef('vier Chips als Karten, zwei davon verdeckt mit „Neu“', LB.qa('.wz-karte', B()).length === 4 && LB.qa('.wz-karte.neu-chip .neu', B()).length === 2 && LB.qa('.wz-karte .wz-da', B()).length === 2);
        ziele(B(), 'Sammlung'); worte('Sammlung');
        k = LB.qa('.wz-karte:not(.neu-chip)', B())[0]; id = k.dataset.id;
        tipp(k); await warte(100); still();
        x = alle.filter(function (w) { return w.id === id; })[0];
        pruef('gelesenen Chip antippen: Witz steht wieder da', LB.qa('.wz-lage .wz-zeile', B()).map(function (z) { return z.textContent; }).join('|') === x.zeilen.join('|'));
        tipp(LB.q('.wz-haha', B())); await warte(100);
        pruef('Ereignis nochmal (weg sammlung)', zahl('nochmal', function (d) { return d.id === id && d.weg === 'sammlung'; }) === 1 && !LB.q('.wz-lage', B()));
        k = LB.q('.wz-karte.neu-chip', B()); id = k.dataset.id;
        tipp(k); await warte(100);
        tipp(LB.q('.wz-haha', B())); await warte(100);
        pruef('verdeckten Chip antippen: gelesen (weg sammlung), nur noch einer „Neu“', zahl('gelesen', function (d) { return d.id === id && d.weg === 'sammlung'; }) === 1 && LB.qa('.wz-karte.neu-chip', B()).length === 1);
        tipp(LB.q('.wz-raus', B())); await warte(100);
        k = hangarKnopf();
        pruef('zurück im Hangar: Marke 1', LB.app.aktuell() === 'hangar' && !!k && LB.q('.neu', k).textContent === '1');
        pruef('Ereignisse: bekommen 4, gelesen 3, vorgelesen 1, nochmal 2 – sonst nichts', zahl('bekommen') === 4 && zahl('gelesen') === 3 && zahl('vorgelesen') === 1 && zahl('nochmal') === 2 &&
            ereignisse.filter(function (e) { return e.typ === 'witz'; }).length === 10, ereignisse.filter(function (e) { return e.typ === 'witz'; }).map(function (e) { return e.d.was; }).join(' '));

        log('— nie doppelt, bis alle verteilt sind —');
        S.witze = null; gesehen = {}; n = 0; erste = [];
        for (i = 1; i <= 2 * alle.length + 20; i++) {
            runde();
            k = Wz.karte();
            if (i % 2 === 1 && k) { n += 1000; }                       /* Chip nach einer ungeraden Runde */
            if (k) { id = W().ids[W().ids.length - 1]; if (gesehen[id]) { n += 1; } gesehen[id] = 1; erste.push(alle.filter(function (w) { return w.id === id; })[0].stufe); }
            if (Wz.karte() || Wz.vorHangar()) { n += 1; }               /* derselbe Chip ein zweites Mal */
        }
        x = Wz.verfuegbar().length;          /* mit allen Zeichen sind das alle Witze */
        pruef('nach ' + (2 * alle.length) + ' Runden: alle ' + x + ' lesbaren Chips, jeder genau einmal, nur nach geraden Runden; danach kommt nichts mehr', n === 0 && W().ids.length === x && Object.keys(gesehen).length === x,
            n + ' / ' + W().ids.length);
        pruef('kurze zuerst: Chips 1–5 Stufe 1, Chips 6–10 höchstens Stufe 2', erste.slice(0, 5).every(function (s) { return s === 1; }) && erste.slice(5, 10).every(function (s) { return s <= 2; }), erste.slice(0, 12).join(' '));

        log('— nur m a l o i freigegeben —');
        G.bekannt = SET1.slice(); S.witze = null;
        for (i = 0; i < 60; i++) { runde(); Wz.karte(); }
        pruef('es kommen genau die ' + v1.length + ' lesbaren Witze, dann keiner mehr', W().ids.length === v1.length && W().ids.every(function (y) { return v1.some(function (w) { return w.id === y; }); }), W().ids.length);
        G.bekannt = []; S.witze = null;
        for (i = 0; i < 6; i++) { runde(); }
        pruef('nichts freigegeben: kein Chip, kein Fehler, kein Knopf im Hangar', W().ids.length === 0 && Wz.vorHangar() === null && Wz.karte() === null);
        G.bekannt = bekanntAlle;
        LB.app.zeige('hangar');
        pruef('ohne Chips: kein Knopf Witze', !hangarKnopf());
        pruef('keine Skriptfehler', LB.fehler.length === 0, LB.fehler.join(' | '));
        ende();
    }
    function ende() {
        var gut = zeilen.filter(function (z) { return z[1] === true; }).length, schlecht = zeilen.filter(function (z) { return z[1] === false; }).length;
        tafel('<span style="color:' + (schlecht || LB.fehler.length ? '#ff6b5a' : '#7dff8a') + '">t-witze: ' + gut + ' ok, ' + schlecht + ' FEHLER, Skriptfehler ' + LB.fehler.length + '</span>',
            '<div style="columns:2;column-gap:22px">' + zeilen.map(function (z) {
                return '<div style="break-inside:avoid;color:' + (z[1] === false ? '#ff6b5a' : (z[1] === true ? '#b9f7c0' : '#ffd23c')) + '">' + (z[1] === false ? 'FEHLER ' : (z[1] === true ? 'ok ' : '')) + LB.esc(z[0]) + '</div>';
            }).join('') + LB.fehler.map(function (f) { return '<div style="color:#ff6b5a">SKRIPT ' + LB.esc(f) + '</div>'; }).join('') + '</div>');
    }

    window.addEventListener('load', function () {
        setTimeout(function () {
            if (!LB.witze) { return LB.testlog('js/mod/witze.js ist nicht geladen', false); }
            if (liste) { return zeigListe(parseInt(liste, 10) || 1); }
            if (szene) {
                ruhe();
                if (!SZENEN[szene]) { return LB.testlog('Szene unbekannt: ' + szene, false); }
                return Promise.resolve(SZENEN[szene]()).then(function () { return warte(900); }).then(still).catch(function (e) { LB.testlog('Szene ' + szene + ': ' + (e && e.message), false); });
            }
            lauf().catch(function (e) { log('Abbruch: ' + (e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' ') : e), false); ende(); });
        }, 300);
    });
})();
