/* Test des Lernkerns (inhalt.js, lernen.js, statistik.js): Wortbau, Verwechsler, Wiederkehr nach Tagen, Vorschlag, Auswertung.
   Aufruf: dev.html?demo=1&mit=tests/t-lernen.js&schirm=hangar        (Bild etwa 1600 x 1500; Ampel oben links)
   Schalter: bild=1  danach die Auswertung im Elternbereich zeigen (mit tests/lang.css und tests/demo-daten.js laden)
             teil=listen|rest   nur die Wortlisten gross drucken / alles ausser den Listen */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), fehler = 0, ereignisse = [];
    var TAG = 86400000, jetzt0 = LB.jetzt;
    var WENIG = ['m', 'a', 'l', 'o', 'i'], MITTEL = ['m', 'a', 'l', 'o', 'i', 's', 'e', 'n', 'r', 't', 'u'];
    var FELDER = ['uid', 'spiel', 'stufe', 'art', 'item', 'zielText', 'g', 'zettel', 'optionen', 'versuche', 'hilfe', 'start'];

    function breit() {
        var d = document.getElementById('testlog');
        if (d && !d.dataset.breit) {
            d.dataset.breit = '1';
            d.style.cssText = 'position:fixed;left:70px;top:0;right:0;bottom:0;z-index:98;margin:0;padding:6px 10px;background:#0b1020;color:#fff;' +
                'font:' + (P.get('teil') === 'listen' ? '13px/1.4' : '11px/1.28') + ' Consolas,monospace;white-space:pre-wrap;column-count:' + (P.get('teil') === 'listen' ? 2 : 3) + ';column-gap:18px;overflow:hidden;pointer-events:none';
        }
    }
    function log(t, ok) { if (ok === false) { fehler += 1; } LB.testlog(t, ok); breit(); }
    function pruef(t, ok, info) { log(t + (!ok && info != null ? ' → ' + info : ''), !!ok); return !!ok; }
    function titel(t) { log('── ' + t + ' ──'); }

    /* Ereignisse mitlesen. Solange "still" gilt (Teile 1–7), gehen sie nicht in die Ereignisliste des Spiels:
       die Auswertung in Teil 8 soll nur das erfundene Jahr und ihren eigenen Spielstand sehen. */
    var ereignis0 = LB.speicher.ereignis, still = false;
    LB.speicher.ereignis = function (typ, d) {
        ereignisse.push({ typ: typ, d: d || {} });
        return still ? { t: LB.jetzt(), typ: typ } : ereignis0.apply(LB.speicher, arguments);
    };
    function zahl(typ, f) { return ereignisse.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }

    function frisch(bek, stufe) {
        var S = LB.stand;
        S.grapheme.bekannt = bek.slice(); S.grapheme.fokus = []; S.einstellungen.lesestufe = stufe || 'wort';
        S.lernen = { stufe: {}, items: {}, verlauf: {} };
    }
    function okIdx(a) { var i = -1; a.optionen.forEach(function (o, k) { if (o.ok) { i = k; } }); return i; }
    function falschIdx(a) { var i = -1; a.optionen.forEach(function (o, k) { if (!o.ok && i < 0) { i = k; } }); return i; }
    function spiele(a, selbst) { if (!selbst) { LB.lernen.versuch(a, falschIdx(a)); } LB.lernen.versuch(a, okIdx(a)); return LB.lernen.geschafft(a); }
    function texte(a) { return a.optionen.map(function (o) { return o.text.toLowerCase(); }); }

    /* ---------- 1. Wortbau: die vier Listen ---------- */
    function listen() {
        var I = LB.inhalt, W = I.WOERTER, s, l, soll;
        titel('1. Wortbau: vier Listen (' + W.length + ' Wörter)');
        for (s = 1; s <= 4; s++) {
            l = W.filter(function (w) { return w.bau === s; });
            if (P.get('teil') !== 'rest') { log('Bau ' + s + ' – ' + I.BAUNAME[s] + ' (' + l.length + '): ' + l.map(function (w) { return w.silben.join('-'); }).join('  ')); }
            pruef('Bau ' + s + ': ' + l.length + ' Wörter', l.length >= 20);
        }
        pruef('jedes Wort hat bau 1–4', W.every(function (w) { return w.bau >= 1 && w.bau <= 4 && w.bau === I.bau(w.silben); }));
        soll = { Lama: 1, Limo: 1, Oma: 1, Auto: 1, Hase: 1, Banane: 1, Ei: 1, Kuh: 1, Schokolade: 1, Igel: 2, Vogel: 2, Tiger: 2, Salat: 2, Kuchen: 2,
            Hund: 3, Hut: 3, Ente: 3, Lampe: 3, Sonne: 3, Fisch: 3, Katze: 3, Uhr: 3, Ring: 3, Frosch: 4, Stift: 4, Pferd: 4, Krokodil: 4, Wurst: 4, Pfau: 4, Schnee: 4, Zebra: 4, Keks: 4 };
        l = Object.keys(soll).filter(function (t) { var w = W.filter(function (x) { return x.text === t; })[0]; return !w || w.bau !== soll[t]; });
        pruef('Stichproben stimmen (' + Object.keys(soll).length + ' Wörter, u. a. Lama 1, Igel 2, Hund 3, Frosch 4)', !l.length, l.join(','));
        var z = I.zerlege('Schuh'), y = I.zerlege('Stern'), x = I.zerlege('Zahn');
        pruef('Zerlegung: Schuh = sch|uh|, Stern = s,t|e|r,n, Zahn = z|ah|n', z.an.join() === 'sch' && z.kern === 'uh' && !z.aus.length && y.an.join() === 's,t' && y.aus.join() === 'r,n' && x.kern === 'ah' && x.aus.join() === 'n',
            JSON.stringify([z, y, x]));
        pruef('LB.inhalt.wort(id) findet das Wort', I.wort('w-lama') && I.wort('w-lama').text === 'Lama' && I.wort('w-gibtsnicht') === null);
        l = I.ENDSILBEN;
        log('Endsilben (' + l.length + '): ' + l.map(function (e) { return e.text; }).join(' '));
        pruef('Endsilben: nur -el/-en/-er, Form wie Silben, eigene IDs', l.length >= 15 && l.every(function (e) {
            return /^[a-zäöüß]+e[lnr]$/.test(e.text) && e.id === 's-' + e.text && e.end === true && e.g.join() === I.braucht(e.text).join() &&
                W.some(function (w) { return w.silben.length > 1 && w.silben[w.silben.length - 1].toLowerCase() === e.text; });
        }) && I.silben(I.alleZeichen()).every(function (o) { return !l.some(function (e) { return e.id === o.id; }); }));
        pruef('Blitzwörter und Wortliste unverändert da (' + I.BLITZ.length + ' / ' + W.length + ')', I.BLITZ.length === 65 && W.length === 323 && I.BLITZ[0].id === 'bw-im' && I.blitz(WENIG).map(function (w) { return w.text; }).join() === 'im,am,mal');
    }

    /* ---------- 2. Stufe hoch / runter ---------- */
    function stufen() {
        var alle = LB.inhalt.alleZeichen(), S = LB.stand, rnd = LB.zufall(11), i, a, b, n0;
        titel('2. Wortbau-Stufe hoch / runter');
        frisch(alle, 'wort');
        b = LB.lernen.bau();
        pruef('Start: Stufe 1, lesbar je Stufe ' + b.lesbar.join(' / '), b.stufe === 1 && b.effektiv === 1 && S.lernen.bau === 1);
        pruef('Vorrat auf Stufe 1: nur Bau 1 (' + LB.lernen.pool().length + ' Wörter)', LB.lernen.pool().every(function (w) { return w.bau === 1; }));
        for (i = 0; i < 7; i++) { spiele(LB.lernen.aufgabe('kran', {}, rnd), true); }
        pruef('7 Treffer: noch Stufe 1', S.lernen.bau === 1 && S.lernen.bauV.length === 7);
        spiele(LB.lernen.aufgabe('kran', {}, rnd), true);
        pruef('8 von 10 beim ersten Griff: Stufe 2, Verlauf beginnt neu', S.lernen.bau === 2 && S.lernen.bauV.length === 0, S.lernen.bau);
        pruef('Ereignis stufe { spiel: bau, von: 1, nach: 2 }', zahl('stufe', function (d) { return d.spiel === 'bau' && d.von === 1 && d.nach === 2; }) === 1);
        pruef('Vorrat jetzt Bau 1 und 2', LB.lernen.pool().some(function (w) { return w.bau === 2; }) && LB.lernen.pool().every(function (w) { return w.bau <= 2; }));
        for (i = 0; i < 5; i++) { spiele(LB.lernen.aufgabe('kran', {}, rnd), false); }
        pruef('5 Fehlgriffe: noch Stufe 2', S.lernen.bau === 2);
        spiele(LB.lernen.aufgabe('kran', {}, rnd), false);
        pruef('höchstens 4 von 10: zurück auf Stufe 1 (Ereignis von 2 nach 1)', S.lernen.bau === 1 && zahl('stufe', function (d) { return d.spiel === 'bau' && d.von === 2 && d.nach === 1; }) === 1, S.lernen.bau);
        for (i = 0; i < 10; i++) { spiele(LB.lernen.aufgabe('kran', {}, rnd), i < 2 || i > 4); }
        pruef('7 von 10: bleibt Stufe 1', S.lernen.bau === 1 && S.lernen.bauV.join('') === '1100011111', S.lernen.bauV.join(''));
        n0 = zahl('stufe');
        for (i = 0; i < 6; i++) { spiele(LB.lernen.aufgabe('kran', {}, rnd), false); }
        pruef('auf Stufe 1 geht es nicht tiefer (kein Ereignis)', S.lernen.bau === 1 && zahl('stufe') === n0);
        S.lernen.bauV = [];
        /* Woerter oberhalb des Vorrats (Spiel mit eigener Liste) zaehlen nicht */
        for (i = 0; i < 9; i++) {
            a = LB.lernen.eigene({ spiel: 'schmiede', stufe: 'wort', item: 'w-frosch', zielText: 'Frosch' });
            LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
        }
        pruef('9-mal „Frosch“ (Bau 4) aus einer eigenen Liste: zählt nicht für Stufe 1', S.lernen.bau === 1 && S.lernen.bauV.length === 0);
        for (i = 0; i < 9; i++) {
            a = LB.lernen.eigene({ spiel: 'schmiede', stufe: 'wort', item: 'w-lama', zielText: 'Lama' });
            LB.lernen.versuch(a, 0); LB.lernen.geschafft(a);
        }
        pruef('8-mal „Lama“ (Bau 1) aus einer eigenen Liste: zählt', S.lernen.bau === 2);
        for (i = 0; i < 40; i++) { spiele(LB.lernen.aufgabe('kran', {}, rnd), true); }
        pruef('weiter mit lauter Treffern: Stufe 4, nicht höher', S.lernen.bau === 4 && LB.lernen.bau().effektiv === 4 && LB.lernen.pool().length === LB.inhalt.WOERTER.length, S.lernen.bau);
        /* wenige Buchstaben: die naechste Stufe, die wirklich Woerter bringt */
        frisch(MITTEL, 'wort');
        b = LB.lernen.bau();
        log('[m a l o i s e n r t u] lesbar je Stufe ' + b.lesbar.join(' / ') + ', Start-Vorrat bis Stufe ' + b.effektiv);
        for (i = 0; i < 8; i++) { spiele(LB.lernen.aufgabe('kran', {}, rnd), true); }
        a = LB.lernen.bau();
        pruef('hoch mit wenigen Buchstaben: von ' + b.effektiv + ' auf ' + a.effektiv + ', der Vorrat wächst', a.effektiv > b.effektiv && b.lesbar[a.effektiv - 1] > 0);
        S.lernen.bau = 7; pruef('kaputter Wert im Spielstand wird Stufe 1', LB.lernen.bau().stufe === 1);
    }

    /* ---------- 3. Vorrat nie leer ---------- */
    function vorraete() {
        var S = LB.stand, I = LB.inhalt;
        titel('3. Vorrat nie leer');
        [['m a l o i', WENIG], ['m a l o i s e n r t u', MITTEL], ['alle', I.alleZeichen()], ['m a l o i + sch, ei', WENIG.concat(['sch', 'ei'])]].forEach(function (fall) {
            var s, p, lesb, mist = [], gr = [];
            frisch(fall[1], 'wort'); lesb = I.woerter(fall[1]);
            for (s = 1; s <= 4; s++) {
                S.lernen.bau = s; p = LB.lernen.pool(); gr.push(p.length);
                if (!p.length && lesb.length) { mist.push('Stufe ' + s + ' leer'); }
                if (p.length < Math.min(6, lesb.length)) { mist.push('Stufe ' + s + ' nur ' + p.length); }
                if (!p.every(function (w) { return I.lesbar(w.text, fall[1]) && w.bau <= LB.lernen.bau().effektiv; })) { mist.push('Stufe ' + s + ' falsches Wort'); }
            }
            pruef('[' + fall[0] + ']: ' + lesb.length + ' lesbar, Vorrat je Stufe ' + gr.join(' / '), !mist.length, mist.join(' | '));
        });
    }

    /* ---------- 4. Aufgaben ---------- */
    function pruefAufgaben(bek, st, n, seed) {
        var I = LB.inhalt, rnd = LB.zufall(seed), mist = [], i, a, fremd = 0, wenigKisten = 0, bild = 0, vor = st === 'wort' ? LB.lernen.pool() : null, inVorrat = {}, eff = LB.lernen.bau().effektiv;
        (vor || []).forEach(function (w) { inVorrat[w.text] = 1; });
        for (i = 0; i < n; i++) {
            a = LB.lernen.aufgabe('kran', {}, rnd);
            if (!a) { mist.push('keine Aufgabe'); break; }
            if (!FELDER.every(function (f) { return a[f] !== undefined; })) { mist.push('Feld fehlt'); }
            if (a.stufe !== st) { mist.push('Stufe ' + a.stufe); }
            var ok = a.optionen.filter(function (o) { return o.ok; }), merk = {};
            if (ok.length !== 1) { mist.push(a.zielText + ': ' + ok.length + ' richtige'); continue; }
            if (ok[0].text.toLowerCase() !== a.zielText.toLowerCase()) { mist.push(a.zielText + ': richtige zeigt ' + ok[0].text); }
            if (a.optionen.length < 3 || a.optionen.length > 4) { mist.push(a.zielText + ': ' + a.optionen.length + ' Möglichkeiten'); }
            if (a.optionen.length < 4) { wenigKisten += 1; }
            a.optionen.forEach(function (o) {
                var t = o.text.toLowerCase();
                if (merk[t]) { mist.push(a.zielText + ': doppelt ' + o.text); } merk[t] = 1;
                if (!I.lesbar(o.text, bek)) { mist.push('nicht lesbar: ' + o.text); }
                if (st === 'wort') {
                    if (!o.ok && !inVorrat[o.text]) { fremd += 1; }
                    a.optionen.forEach(function (p) { if (I.verwechselbar(o.text, p.text)) { mist.push('verwechselbar: ' + o.text + '/' + p.text); } });
                }
            });
            if (a.zettel.text && !I.lesbar(a.zettel.text, bek)) { mist.push('Zettel nicht lesbar: ' + a.zettel.text); }
            if (st === 'wort') {
                if (!inVorrat[a.zielText] || I.wort(a.item).bau > eff) { mist.push('Ziel nicht im Vorrat: ' + a.zielText); }
                if (a.art === 'wort-bild') { bild += 1; if (!a.optionen.every(function (o) { return o.bild; })) { mist.push('Bild fehlt'); } } else if (!a.zettel.bild) { mist.push('Zettel ohne Bild'); }
            }
            if (st === 'silbe' && (a.zettel.sprich !== a.zielText || a.zettel.text !== a.zielText.toUpperCase())) { mist.push('Silben-Zettel: ' + JSON.stringify(a.zettel)); }
        }
        return { mist: mist, fremd: fremd, wenig: wenigKisten };
    }
    /* Ein benutzter Spielstand: Verlauf, Termine und Verwechsler quer durch alles */
    function benutze(bek, seed) {
        var S = LB.stand, I = LB.inhalt, rnd = LB.zufall(seed), L = S.lernen, alles, n, i, x, y, jetzt = LB.jetzt();
        alles = I.buchstaben(bek).concat(I.silben(bek), I.endsilben(bek), I.woerter(bek));
        alles.forEach(function (e) {
            if (rnd() < 0.4) { return; }
            n = 1 + Math.floor(rnd() * 8); x = Math.floor(rnd() * 5);
            L.items[e.id] = { n: n, ok: Math.floor(rnd() * (n + 1)), s: x, z: jetzt - Math.floor(rnd() * 20) * TAG, i: Math.floor(rnd() * 5), f: jetzt + Math.floor(rnd() * 20 - 10) * TAG };
        });
        L.verw = {};
        [I.buchstaben(bek), I.silben(bek).concat(I.endsilben(bek)), I.woerter(bek)].forEach(function (l) {
            for (i = 0; i < 60 && l.length > 1; i++) { x = LB.wahl(l, rnd).text; y = LB.wahl(l, rnd).text; if (x !== y) { L.verw[x + '>' + y] = 1 + Math.floor(rnd() * 5); } }
        });
        if (bek.indexOf('m') >= 0 && bek.indexOf('a') >= 0) { L.verw['ma>am'] = 4; }
    }
    function aufgaben() {
        var I = LB.inhalt, S = LB.stand, zeig = [];
        titel('4. Aufgaben: je 500 je Stufe und Buchstabenstand');
        [['m a l o i', WENIG], ['m a l o i s e n r t u', MITTEL], ['alle', I.alleZeichen()], ['m a l o i + sch, ei, h (6 Wörter)', WENIG.concat(['sch', 'ei', 'h'])]].forEach(function (fall, nr) {
            ['buchstabe', 'silbe', 'wort'].forEach(function (st) {
                var r, s, zus = [], mist = [], fremd = 0;
                frisch(fall[1], st);
                if (LB.lernen.moeglich().indexOf(st) < 0) { log('[' + fall[0] + '] ' + st + ': nicht möglich (zu wenig Stoff) – wie vorgesehen'); return; }
                if (st === 'wort') {
                    for (s = 1; s <= 4; s++) { S.lernen.bau = s; r = pruefAufgaben(fall[1], st, 500, 100 + s); mist = mist.concat(r.mist); fremd += r.fremd; zus.push('Bau ' + s + ': ' + LB.lernen.pool().length + ' im Vorrat'); }
                    S.lernen.bau = 1;
                } else { r = pruefAufgaben(fall[1], st, 500, 7 + nr); mist = r.mist; }
                pruef('[' + fall[0] + '] ' + st + ' neu: ' + (st === 'wort' ? '4 × 500, ' + zus.join(', ') + ', falsche von außerhalb des Vorrats: ' + fremd : '500, davon mit nur 3 Möglichkeiten ' + r.wenig), !mist.length, mist.slice(0, 4).join(' | '));
                /* dasselbe mit Verlauf, Terminen, Verwechslern, Endsilben (bau 3) */
                frisch(fall[1], st); S.lernen.bau = 3; benutze(fall[1], 31 + nr);
                r = pruefAufgaben(fall[1], st, 500, 55 + nr);
                pruef('[' + fall[0] + '] ' + st + ' mit Verlauf, Terminen und ' + Object.keys(S.lernen.verw).length + ' Verwechslern: 500', !r.mist.length, r.mist.slice(0, 4).join(' | '));
                if (nr === 2) { var a = LB.lernen.aufgabe('kran', {}, LB.zufall(3)); zeig.push(st + ': ' + (a.zettel.text || a.zettel.bild) + ' → ' + a.optionen.map(function (o) { return (o.ok ? '[' : '') + (o.bild && a.art === 'wort-bild' ? o.bild + o.text : o.text) + (o.ok ? ']' : ''); }).join(' ')); }
            });
        });
        zeig.forEach(function (z) { log('Beispiel ' + z); });
        /* Endsilben: erst wenn die offenen Silben laufen */
        frisch(I.alleZeichen(), 'silbe');
        var offen = I.silben(I.alleZeichen()).length, sv = LB.lernen.silbenVorrat(), i;
        pruef('Silben am Anfang: nur offene (' + sv.length + ')', sv.length === offen && !sv.some(function (x) { return x.end; }));
        for (i = 0; i < 8; i++) { S.lernen.items[I.silben(I.alleZeichen())[i * 5].id] = { n: 1, ok: 1, s: 1, z: LB.jetzt() }; }
        sv = LB.lernen.silbenVorrat();
        pruef('nach 8 offenen Silben beim ersten Griff: Endsilben dabei (' + sv.filter(function (x) { return x.end; }).length + ')', sv.length > offen && sv.filter(function (x) { return x.end; }).length === I.ENDSILBEN.length);
        frisch(WENIG, 'silbe'); S.lernen.bau = 3;
        pruef('[m a l o i]: keine Endsilbe lesbar, Vorrat bleibt', LB.lernen.silbenVorrat().length === I.silben(WENIG).length);
        frisch(MITTEL, 'silbe'); S.lernen.bau = 2; sv = LB.lernen.silbenVorrat().filter(function (x) { return x.end; });
        pruef('[m a l o i s e n r t u] ab Bau 2: Endsilben ' + sv.map(function (x) { return x.text; }).join(' '), sv.length >= 3 && sv.every(function (x) { return I.lesbar(x.text, MITTEL); }));
        var r = pruefAufgaben(MITTEL, 'silbe', 500, 77), rnd = LB.zufall(5), a, gesehen = 0;
        for (i = 0; i < 300; i++) { a = LB.lernen.aufgabe('funk', {}, rnd); if (/e[lnr]$/.test(a.zielText) && a.zielText.length === 3) { gesehen += 1; } }
        pruef('500 Silben-Aufgaben mit Endsilben in Ordnung; Endsilbe als Ziel ' + gesehen + ' von 300', !r.mist.length && gesehen > 10, r.mist.slice(0, 3).join(' | '));
    }

    /* ---------- 5. Verwechsler ---------- */
    function verwechsler() {
        var I = LB.inhalt, S = LB.stand, alle = I.alleZeichen(), rnd, i, a, n, mit, vor, v, k;
        titel('5. Verwechsler: eigene und ähnliche Zeichen');
        function quote(st, item, text, seed, lauf) {
            var r = LB.zufall(seed), nn = 0, m = 0, x, j;
            for (j = 0; j < (lauf || 3000) && nn < 40; j++) { x = LB.lernen.aufgabe('kran', {}, r); if (x.item === item) { nn += 1; if (texte(x).indexOf(text) >= 0) { m += 1; } } }
            return [m, nn];
        }
        function falsch(st, item, ziel, wahl, mal) {
            for (var j = 0; j < mal; j++) {
                var x = LB.lernen.eigene({ spiel: 'kran', stufe: st, art: 't', item: item, zielText: ziel, optionen: [{ text: ziel, ok: true }, { text: wahl, ok: false }] });
                LB.lernen.versuch(x, 1); LB.lernen.versuch(x, 0); LB.lernen.geschafft(x);
            }
        }
        /* Buchstaben */
        frisch(alle, 'buchstabe');
        vor = quote('buchstabe', 'b-m', 's', 5);
        falsch('buchstabe', 'b-m', 'm', 'S', 3);
        pruef('Fehlgriff m → S dreimal: im Spielstand als m>s = 3', S.lernen.verw['m>s'] === 3, JSON.stringify(S.lernen.verw));
        mit = quote('buchstabe', 'b-m', 's', 5);
        pruef('„s“ steht danach immer neben „m“ (vorher ' + vor[0] + ' von ' + vor[1] + ', jetzt ' + mit[0] + ' von ' + mit[1] + ')', mit[1] >= 20 && mit[0] === mit[1] && vor[0] < vor[1] / 2);
        mit = quote('buchstabe', 'b-s', 'm', 6);
        pruef('auch umgekehrt: „m“ neben „s“ (' + mit[0] + ' von ' + mit[1] + ')', mit[1] >= 20 && mit[0] === mit[1]);
        frisch(alle, 'buchstabe'); rnd = LB.zufall(9); n = 0; mit = 0; var zwei = 0;
        for (i = 0; i < 4000 && n < 60; i++) {
            a = LB.lernen.aufgabe('kran', {}, rnd);
            if (a.item === 'b-b' || a.item === 'b-d' || a.item === 'b-p' || a.item === 'b-q') { n += 1; k = texte(a).filter(function (t) { return 'bdpq'.indexOf(t) >= 0; }).length; if (k >= 3) { zwei += 1; } if (k === 4) { mit += 1; } }
        }
        pruef('b, d, p, q: immer mindestens zwei Ähnliche daneben (' + zwei + ' von ' + n + ', alle vier zusammen ' + mit + '-mal)', n >= 40 && zwei === n && mit < n / 2, mit + '/' + zwei + '/' + n);
        pruef('ähnliche Gruppen: m n u · ei ie · a o · f t · h k · v w · au eu', I.aehnlich('m').join() === 'n,u' && I.aehnlich('ei').join() === 'ie' && I.aehnlich('o').join() === 'a' && I.aehnlich('t').join() === 'f' &&
            I.aehnlich('k').join() === 'h' && I.aehnlich('w').join() === 'v' && I.aehnlich('eu').join() === 'au' && I.aehnlich('b').join() === 'd,p,q' && !I.aehnlich('s').length);
        /* Silben */
        frisch(alle, 'silbe');
        v = I.aehnlicheSilben({ id: 's-ba', text: 'ba', g: ['b', 'a'] }, alle).join(' ');
        pruef('ähnliche Silben zu „ba“: ' + v + '; zu „mei“: ' + I.aehnlicheSilben({ id: 's-mei', text: 'mei', g: ['m', 'ei'] }, alle).join(' '), v === 'da pa bo' && I.aehnlicheSilben({ id: 's-mei', text: 'mei', g: ['m', 'ei'] }, alle).join(' ') === 'nei mie');
        pruef('… nur aus freigegebenen Zeichen ([b a d]: ' + I.aehnlicheSilben({ id: 's-ba', text: 'ba', g: ['b', 'a'] }, ['b', 'a', 'd']).join(' ') + ')', I.aehnlicheSilben({ id: 's-ba', text: 'ba', g: ['b', 'a'] }, ['b', 'a', 'd']).join(' ') === 'da');
        rnd = LB.zufall(4); n = 0; mit = 0;
        for (i = 0; i < 6000 && n < 40; i++) { a = LB.lernen.aufgabe('kran', {}, rnd); if (a.item === 's-ba') { n += 1; if (texte(a).some(function (t) { return t === 'da' || t === 'pa' || t === 'bo'; })) { mit += 1; } } }
        pruef('neben „ba“ steht immer da, pa oder bo (' + mit + ' von ' + n + ')', n >= 15 && mit === n);
        vor = quote('silbe', 's-ma', 'lo', 12, 9000);
        falsch('silbe', 's-ma', 'ma', 'lo', 2);
        mit = quote('silbe', 's-ma', 'lo', 12, 9000);
        pruef('Fehlgriff ma → lo: „lo“ steht danach immer neben „ma“ (vorher ' + vor[0] + ' von ' + vor[1] + ', jetzt ' + mit[0] + ' von ' + mit[1] + ')', S.lernen.verw['ma>lo'] === 2 && mit[1] >= 10 && mit[0] === mit[1] && vor[0] < vor[1] / 2);
        /* Woerter */
        frisch(alle, 'wort');
        vor = quote('wort', 'w-lama', 'kiwi', 21, 6000);
        falsch('wort', 'w-lama', 'Lama', 'Kiwi', 2);
        mit = quote('wort', 'w-lama', 'kiwi', 21, 6000);
        pruef('Fehlgriff Lama → Kiwi: „Kiwi“ steht danach immer neben „Lama“ (vorher ' + vor[0] + ' von ' + vor[1] + ', jetzt ' + mit[0] + ' von ' + mit[1] + ')', S.lernen.verw['Lama>Kiwi'] === 2 && mit[1] >= 10 && mit[0] === mit[1] && vor[0] < vor[1] / 2);
        falsch('wort', 'w-oma', 'Oma', 'Mama', 5);
        mit = quote('wort', 'w-oma', 'mama', 22, 6000);
        pruef('ein gemerktes Paar mit verwechselbaren Bildern (Oma/Mama) kommt trotzdem nie zusammen (' + mit[0] + ' von ' + mit[1] + ')', mit[1] >= 10 && mit[0] === 0);
        /* getippte Woerter (Terminal) und Saetze werden nicht gemerkt */
        n = Object.keys(S.lernen.verw).length;
        a = LB.lernen.eigene({ spiel: 'terminal', stufe: 'schreiben', item: 'w-lama', zielText: 'Lama' }); LB.lernen.versuch(a, { text: 'Lmaa', ok: false });
        a = LB.lernen.eigene({ spiel: 'mixer', stufe: 'satz', item: 'x1', zielText: 'Oma mag Limo', optionen: [{ text: 'Oma mag Limo', ok: true }, { text: 'Opa mag Limo', ok: false }] }); LB.lernen.versuch(a, 1);
        a = LB.lernen.eigene({ spiel: 'blitz', stufe: 'blitz', item: 'bw-der', zielText: 'der', optionen: [{ text: 'der', ok: true }, { text: 'Die', ok: false }] }); LB.lernen.versuch(a, 1);
        pruef('getippte Wörter und Sätze nicht gemerkt, Blitzwort schon (der>die)', Object.keys(S.lernen.verw).length === n + 1 && S.lernen.verw['der>die'] === 1);
        /* Deckel */
        frisch(alle, 'buchstabe'); S.lernen.verw = { 'b>d': 9 };
        for (i = 0; i < 260; i++) { a = LB.lernen.eigene({ spiel: 'kran', stufe: 'silbe', item: 'x', zielText: 'z' + i, optionen: [{ text: 'z' + i, ok: true }, { text: 'y' + i, ok: false }] }); LB.lernen.versuch(a, 1); if (i === 100) { LB.lernen.versuch(a, 1); } }
        v = S.lernen.verw; k = Object.keys(v);
        pruef('höchstens 200 Paare; die häufigen und die neuesten bleiben (' + k.length + ')', k.length === 200 && v['b>d'] === 9 && v['z100>y100'] === 2 && v['z259>y259'] === 1 && v['z0>y0'] === undefined);
        pruef('LB.lernen.verwechselt: häufigstes zuerst, beide Richtungen', LB.lernen.verwechselt('buchstabe', 'D').join() === 'b' && LB.lernen.verwechselt('silbe', 'y100')[0] === 'z100');
    }

    /* ---------- 6. Wiederkehr nach Tagen ---------- */
    function termine() {
        var I = LB.inhalt, S = LB.stand, uhr = new Date(2027, 0, 12, 16, 30).getTime(), it, folge = [], i, n, liste = [], zaehl = {}, rnd, x, g;
        titel('6. Wiederkehr nach Tagen (Uhr angehalten: 12.01.2027 16:30)');
        LB.jetzt = function () { return uhr; };
        frisch(I.alleZeichen(), 'wort');
        function mitternacht(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
        function tageBis(e) { return Math.round((mitternacht(LB.lernen.faelligZeit(e)) - mitternacht(uhr)) / TAG); }
        function moment(id, selbst, hilfe) {
            var a = LB.lernen.eigene({ spiel: 'mixer', stufe: 'satz', item: id, zielText: 'Oma mag Limo', optionen: [{ text: 'Oma mag Limo', ok: true }, { text: 'Opa mag Limo', ok: false }] });
            if (hilfe) { a.hilfe = true; } else if (!selbst) { LB.lernen.versuch(a, 1); }
            LB.lernen.versuch(a, 0); LB.lernen.geschafft(a); return S.lernen.items[id];
        }
        pruef('Neues ist nicht „fällig“', LB.lernen.faellig('t-x') === false && LB.lernen.gewicht({ id: 't-x', g: [] }) === 3);
        it = moment('t-x', true);
        pruef('erster Treffer: Termin morgen ab Mitternacht, heute nicht mehr fällig', tageBis(it) === 1 && LB.lernen.faelligZeit(it) === mitternacht(uhr + TAG) && !LB.lernen.faellig('t-x'));
        it = moment('t-x', true);
        pruef('zweiter Treffer am selben Tag schiebt nichts weiter', tageBis(it) === 1 && it.i === 0 && it.n === 2);
        for (i = 0; i < 6; i++) { uhr = LB.lernen.faelligZeit(it) + 9 * 3600000; n = LB.lernen.faellig('t-x'); it = moment('t-x', true); folge.push(tageBis(it)); if (!n) { folge.push('nicht fällig'); } }
        pruef('Treffer jeweils zum Termin: Abstand ' + folge.join(' → ') + ' Tage', folge.join() === '3,7,14,30,30,30');
        it = moment('t-x', false);
        pruef('Fehlgriff: Termin morgen, Abstand beginnt neu', tageBis(it) === 1 && it.i === 0 && it.s === 0);
        uhr += TAG; it = moment('t-x', true);
        pruef('am nächsten Tag getroffen: 3 Tage', tageBis(it) === 3);
        uhr += 3 * TAG; it = moment('t-x', false, true);
        pruef('mit Hilfe gelöst: Termin morgen', tageBis(it) === 1 && it.i === 0);
        S.lernen.items['t-alt'] = { n: 5, ok: 5, s: 5, z: uhr - 2 * TAG }; S.lernen.items['t-heute'] = { n: 5, ok: 5, s: 5, z: uhr - 3600000 };
        pruef('Einträge aus altem Spielstand (ohne Termin): fällig ab dem Tag nach dem letzten Mal', LB.lernen.faellig('t-alt') && !LB.lernen.faellig('t-heute'));
        /* Gewichte */
        S.lernen.items.g1 = { n: 4, ok: 4, s: 4, z: uhr - 5 * TAG, i: 1, f: uhr - 3600000 };         /* sicher, faellig */
        S.lernen.items.g2 = { n: 4, ok: 4, s: 4, z: uhr - TAG, i: 2, f: uhr + 5 * TAG };              /* sicher, nicht faellig */
        S.lernen.items.g3 = { n: 2, ok: 1, s: 0, z: uhr, i: 0, f: mitternacht(uhr + TAG) };            /* heute verfehlt */
        S.lernen.items.g4 = { n: 2, ok: 1, s: 0, z: uhr - TAG, i: 0, f: mitternacht(uhr) };            /* gestern verfehlt */
        S.lernen.items.g5 = { n: 2, ok: 2, s: 2, z: uhr - TAG, i: 1, f: uhr + 2 * TAG };               /* uebt, nicht faellig */
        g = ['g1', 'g2', 'g3', 'g4', 'g5', 'g-neu'].map(function (id) { return Math.round(LB.lernen.gewicht({ id: id, g: ['m'] }) * 100) / 100; });
        pruef('Gewichte: sicher+fällig 4 · sicher vor dem Termin 0,33 · heute verfehlt 5 · gestern verfehlt 20 · übt 3 · neu 3', g.join() === '4,0.33,5,20,3,3', g.join());
        S.grapheme.fokus = ['m'];
        pruef('Fokus-Zeichen: weiter mal drei (sicher+fällig 12, neu 9)', LB.lernen.gewicht({ id: 'g1', g: ['m'] }) === 12 && LB.lernen.gewicht({ id: 'g-neu', g: ['m', 'a'] }) === 9 && LB.lernen.gewicht({ id: 'g-neu', g: ['a'] }) === 3);
        S.grapheme.fokus = [];
        /* 2000-mal ziehen: 5 faellige gegen 5 nicht faellige, sonst gleich */
        for (i = 0; i < 10; i++) {
            liste.push({ id: 'z' + i, g: ['a'] });
            S.lernen.items['z' + i] = { n: 4, ok: 4, s: 4, z: uhr - 6 * TAG, i: 2, f: i < 5 ? uhr - 3600000 : uhr + 4 * TAG };
        }
        rnd = LB.zufall(2027);
        for (i = 0; i < 2000; i++) { x = LB.lernen.zieh(liste, {}, rnd); zaehl[x.id] = (zaehl[x.id] || 0) + 1; }
        n = 0; for (i = 0; i < 5; i++) { n += zaehl['z' + i] || 0; }
        pruef('2000-mal gezogen (LB.lernen.zieh, eigene Liste): fällige ' + n + ', nicht fällige ' + (2000 - n) + ' (erwartet etwa 12 : 1)', n > 1750 && n < 1930 && 2000 - n > 70);
        x = LB.lernen.zieh(liste, { z0: 1, z1: 1, z2: 1, z3: 1, z4: 1, z5: 1, z6: 1, z7: 1, z8: 1 }, rnd);
        pruef('gesperrte Einträge der Runde bleiben gesperrt', x.id === 'z9');
        /* dasselbe ueber aufgabe(): faellige Woerter kommen oefter */
        frisch(I.alleZeichen(), 'wort'); liste = LB.lernen.pool(); zaehl = {};
        liste.forEach(function (w, k) { S.lernen.items[w.id] = { n: 4, ok: 4, s: 4, z: uhr - 6 * TAG, i: 2, f: k % 2 ? uhr - 3600000 : uhr + 4 * TAG }; });
        rnd = LB.zufall(6); n = 0;
        for (i = 0; i < 2000; i++) { x = LB.lernen.aufgabe('kran', {}, rnd); if (LB.lernen.faellig(x.item)) { n += 1; } }
        pruef('2000 Wort-Aufgaben, halber Vorrat fällig: Ziel ist ' + n + '-mal ein fälliges Wort', n > 1750);
        LB.jetzt = jetzt0;
    }

    /* ---------- 7. Vorschlag ---------- */
    function vorschlaege() {
        var I = LB.inhalt;
        titel('7. Vorschlag: welche Zeichen freigeben?');
        [['m a l o i', WENIG], ['m a l o i s e n r t u', MITTEL], ['alle', I.alleZeichen()], ['nichts', []]].forEach(function (fall) {
            var v, mist = [], vorher = I.woerter(fall[1]).length, i;
            frisch(fall[1], 'wort');
            v = LB.lernen.vorschlag();
            if (v.length > 6) { mist.push('mehr als sechs'); }
            if (JSON.stringify(v) !== JSON.stringify(LB.lernen.vorschlag(fall[1]))) { mist.push('mit Liste anders als ohne'); }
            v.forEach(function (x) {
                var mit = fall[1].concat([x.zeichen]), neu = I.woerter(mit).length - vorher;
                if (fall[1].indexOf(x.zeichen) >= 0) { mist.push(x.zeichen + ' ist schon frei'); }
                if (neu !== x.neueWoerter || neu < 1) { mist.push(x.zeichen + ': ' + x.neueWoerter + ' statt ' + neu); }
                if (!x.beispiele.length || x.beispiele.length > 3 || x.beispiele.length !== Math.min(3, neu)) { mist.push(x.zeichen + ': ' + x.beispiele.length + ' Beispiele'); }
                x.beispiele.forEach(function (t) { if (I.lesbar(t, fall[1]) || !I.lesbar(t, mit)) { mist.push(x.zeichen + ': Beispiel ' + t); } });
                if (x.leicht !== I.woerter(mit).filter(function (w) { return w.bau <= 2 && !I.lesbar(w.text, fall[1]); }).length) { mist.push(x.zeichen + ': leicht ' + x.leicht); }
            });
            for (i = 1; i < v.length; i++) { if (v[i].neueWoerter + v[i].leicht > v[i - 1].neueWoerter + v[i - 1].leicht) { mist.push('Reihenfolge'); } }
            if (fall[0] === 'alle' && v.length) { mist.push('bei allen Zeichen nicht leer'); }
            if (fall[0] !== 'alle' && fall[0] !== 'nichts' && v.length < 4) { mist.push('nur ' + v.length); }
            pruef('[' + fall[0] + '] (' + vorher + ' lesbar): ' + (v.map(function (x) { return x.zeichen + ' +' + x.neueWoerter + ' (leicht ' + x.leicht + ': ' + x.beispiele.join(', ') + ')'; }).join(' · ') || 'kein Vorschlag'), !mist.length, mist.join(' | '));
        });
    }

    /* ---------- 8. Auswertung mit dem erfundenen Jahr ---------- */
    function ladeDemo() {
        return LB.speicher.ereignisse().then(function (ev) {
            if (ev.filter(function (e) { return e.typ === 'runde'; }).length > 50) { return; }
            return new Promise(function (ok, nein) {
                var s = document.createElement('script'); s.src = 'tests/demo-daten.js'; s.onload = ok; s.onerror = function () { nein(new Error('tests/demo-daten.js lädt nicht')); };
                document.head.appendChild(s);
            });
        });
    }
    function auswertung() {
        var I = LB.inhalt, S = LB.stand, alle = I.alleZeichen(), rnd = LB.zufall(77), uhr = jetzt0(), i, a, r, h, t;
        titel('8. Auswertung (erfundenes Jahr aus tests/demo-daten.js)');
        /* ein Spielstand mit Geschichte: vor fuenf Tagen und heute gespielt, alle Stufen, dazu Blitzwoerter */
        frisch(alle, 'auto');
        LB.jetzt = function () { return uhr; };
        [-5 * TAG, -TAG, 0].forEach(function (dt) {
            uhr = jetzt0() + dt;
            ['buchstabe', 'silbe', 'wort'].forEach(function (st) {
                S.einstellungen.lesestufe = st;
                for (i = 0; i < 30; i++) { a = LB.lernen.aufgabe('kran', {}, rnd); spiele(a, rnd() < (st === 'wort' ? 0.9 : 0.7)); }
            });
            I.blitz(alle).slice(0, 14).forEach(function (w, k) {
                a = LB.lernen.eigene({ spiel: 'blitz', stufe: 'blitz', art: 'blitz', item: w.id, zielText: w.text, g: w.g, optionen: [{ text: w.text, ok: true }, { text: I.BLITZ[(k + 5) % 20].text, ok: false }] });
                spiele(a, k % 4 !== 0);
            });
        });
        LB.jetzt = jetzt0; S.einstellungen.lesestufe = 'auto';
        return ladeDemo().then(function () { return LB.speicher.ereignisse(); }).then(function (ev) {
            r = LB.statistik.rechne(ev, S, 365); h = LB.statistik.html(r); t = LB.statistik.text(r);
            pruef('gerechnet: ' + ev.length + ' Ereignisse, ' + r.gesamt.lesemomente + ' Lesemomente, ' + r.gesamt.tage + ' Spieltage', r.gesamt.lesemomente > 800 && r.gesamt.tage > 100);
            pruef('Wortbau: Stufe ' + r.bau.stufe + ' (im Spiel bis ' + r.bau.effektiv + '), Verlauf ' + r.bau.verlauf.join('') + ', ' + r.bau.wechsel.length + ' Wechsel', r.bau.stufe === S.lernen.bau && r.bau.stufe >= 2 && r.bau.wechsel.length >= 1 && r.stand.bau === r.bau.stufe);
            pruef('Wörter nach Bau: lesbar ' + r.bau.jeStufe.map(function (x) { return x.lesbar; }).join(' / ') + ', schon gelesen ' + r.bau.jeStufe.map(function (x) { return x.gesehen; }).join(' / ') +
                ', sicher ' + r.bau.jeStufe.map(function (x) { return x.sicher; }).join(' / ') + ', schwierig ' + r.bau.jeStufe.map(function (x) { return x.schwierig; }).join(' / '),
                r.bau.jeStufe.length === 4 && r.bau.jeStufe.reduce(function (s, x) { return s + x.lesbar; }, 0) === LB.inhalt.WOERTER.length && r.bau.jeStufe.every(function (x) { return x.gesamt === x.lesbar && x.gesehen >= x.sicher + x.schwierig; }) && r.bau.jeStufe[0].gesehen > 10);
            pruef('Heute fällig: ' + r.faellig.heute + ' von ' + r.faellig.eintraege + ' (morgen ' + r.faellig.morgen + '), je Art ' + Object.keys(r.faellig.jeArt).map(function (k) { return k + ' ' + r.faellig.jeArt[k].heute + '/' + r.faellig.jeArt[k].eintraege; }).join(', '),
                r.faellig.heute > 5 && r.faellig.morgen > 5 && r.faellig.eintraege === Object.keys(S.lernen.items).length && r.faellig.jeArt.blitz && r.faellig.jeArt.wort && r.faellig.liste.length === Math.min(120, r.faellig.heute));
            pruef('Verwechsler aus dem Spielstand: ' + Object.keys(r.verwStand).length + ' Paare, aus den Ereignissen: ' + Object.keys(r.verwechslung).length, Object.keys(r.verwStand).length === Object.keys(S.lernen.verw).length && Object.keys(r.verwStand).length > 10);
            pruef('Blitzwörter: ' + r.blitz.gesehen + ' von ' + r.blitz.lesbar + ' lesbaren schon dran (im Spiel ' + r.blitz.von + ')', r.blitz.gesehen === 14 && r.blitz.lesbar === r.blitz.von && r.blitz.offen.length === r.blitz.von - 14 && r.stufen.blitz && r.stufen.blitz.n === 42);
            var kopf = ['Wortbau: Stufe', 'Wörter nach Bau', 'Wechsel der Wortbau-Stufe', 'Heute fällig:', 'Blitzwörter:', 'Lernstand: Blitzwörter', 'Im Spielstand gemerkt', 'Vorschlag: Welche Zeichen',
                'Kalender', 'Monate', 'Lernstand je Zeichen', 'Lernstand: Wörter', 'Raten oder Lesen?', 'Stufenwechsel', 'Verwechselte Buchstaben und Silben', 'Lesbare Wörter, die noch nie dran waren'];
            pruef('Darstellung: alle Blöcke da (' + kopf.length + ' Überschriften, ' + h.length + ' Zeichen)', kopf.every(function (k) { return h.indexOf(k) >= 0; }), kopf.filter(function (k) { return h.indexOf(k) < 0; }).join(' | '));
            pruef('Darstellung: kein „undefined“, „NaN“, „[object“', !/undefined|NaN|\[object/.test(h + t), (h + t).match(/.{30}(undefined|NaN|\[object).{20}/));
            pruef('Stufenwechsel der Spiele ohne die Wortbau-Wechsel', r.stufenwechsel.every(function (x) { return x.spiel !== 'bau'; }) && r.stufenwechsel.length >= 1);
            a = t.split('\n').filter(function (z) { return z.indexOf('Wortbau') === 0; });
            pruef('Kurzbericht: ' + a[0], a.length === 1 && a[0].indexOf('Stufe ' + r.bau.effektiv + ' von 4') > 0);
            /* wenige Buchstaben: Vorschlag als Tabelle, Hinweis auf zu wenige Woerter */
            var S2 = JSON.parse(JSON.stringify(S)); S2.grapheme.bekannt = MITTEL.slice(); S2.lernen.bau = 1;
            var r2 = LB.statistik.rechne(ev, S2, 30), h2 = LB.statistik.html(r2);
            pruef('[m a l o i s e n r t u]: Vorschlag in der Auswertung (' + r2.vorschlag.map(function (v) { return v.zeichen; }).join(' ') + ')', r2.vorschlag.length >= 4 && h2.indexOf('zum Beispiel') > 0 && !/undefined|NaN/.test(h2));
            var S3 = JSON.parse(JSON.stringify(S)); S3.lernen = { stufe: {}, items: {}, verlauf: {} }; S3.grapheme.bekannt = WENIG.slice();
            var r3 = LB.statistik.rechne([], S3, 0), h3 = LB.statistik.html(r3);
            pruef('leerer Spielstand, keine Ereignisse: Auswertung steht trotzdem (Wortbau ' + r3.bau.stufe + '/' + r3.bau.effektiv + ', fällig ' + r3.faellig.heute + ')', h3.indexOf('Wörter nach Bau') > 0 && r3.faellig.heute === 0 && !/undefined|NaN/.test(h3 + LB.statistik.text(r3)));
            pruef('ohne Spielstand (rechne(ev)): keine Lernstand-Blöcke, kein Fehler', LB.statistik.html(LB.statistik.rechne(ev)).indexOf('Wörter nach Bau') < 0);
        });
    }

    function lauf() {
        if (!LB.stand) { return setTimeout(lauf, 50); }
        var teile = [listen, stufen, vorraete, aufgaben, verwechsler, termine, vorschlaege], p = Promise.resolve();
        still = true;
        try {
            teile.forEach(function (f) { if (P.get('teil') === 'listen' && f !== listen) { return; } f(); });
        } catch (e) { log('ABBRUCH: ' + e.message + ' ' + String(e.stack || '').split('\n')[1], false); }
        LB.jetzt = jetzt0; still = false;
        if (P.get('teil') !== 'listen') { p = auswertung(); }
        p.catch(function (e) { log('ABBRUCH Auswertung: ' + (e && e.message) + ' ' + String(e && e.stack || '').split('\n')[1], false); }).then(function () {
            LB.jetzt = jetzt0;
            pruef('keine Skriptfehler', LB.fehler.length === 0, LB.fehler.join(' | '));
            log(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: alles in Ordnung', !fehler);
            var d = document.getElementById('testlog');
            if (P.get('bild') === '1') { if (d) { d.style.display = 'none'; } LB.app.zeige('eltern', { test: true, id: 'auswertung' }); }
            if (P.get('bild') === '2') {            /* nur die Auswertung der letzten 7 Tage, ohne Elternbereich: kurz genug fuer ein Bild */
                if (d) { d.style.display = 'none'; }
                LB.speicher.ereignisse().then(function (ev) {
                    var S2 = LB.stand, k = document.createElement('div');
                    if (P.get('stand') === 'mittel') { S2 = JSON.parse(JSON.stringify(LB.stand)); S2.grapheme.bekannt = MITTEL.slice(); S2.lernen.bau = 1; }
                    k.className = 'eltern'; k.style.cssText = 'position:absolute;left:70px;top:0;width:1100px;padding:16px;background:#f3f5fa;color:#1a2233;z-index:97;height:auto';
                    k.innerHTML = '<div class="el-inhalt">' + LB.statistik.html(LB.statistik.rechne(ev, S2, 7)) + '</div>';
                    document.getElementById('buehne').style.display = 'none'; document.body.appendChild(k);
                });
            }
        });
    }
    window.addEventListener('load', function () { setTimeout(lauf, 300); });
})();
