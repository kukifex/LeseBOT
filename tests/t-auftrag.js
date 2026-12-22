/* Spieltest "Lackier-Auftrag" (js/spiele/auftrag.js). Aufruf (README, "Testing a game"):
     dev.html?demo=1&schirm=auftrag&mit=js/spiele/auftrag.js,css/s-auftrag.css,tests/t-auftrag.js      (Shot.ps1 -WarteMs 90000)
   Teil A rechnet: Saetze je Stufe (alle Saetze der Stufe 1 stehen im Protokoll zum Nachlesen), Satzbau, feste IDs, genau EIN
          Anstrich erfuellt jeden Auftrag, die verbotene Farbe ist ein Topf, Stufenregel, Buchstabenstaende.
   Teil B: zu wenige Buchstaben (m a l o i) -> bereit() = false und Hinweis statt Spiel.
   Teil C: eine ganze Runde auf Stufe 1: Fertig ohne Farbe, Teil ohne Topf, lange warten (Ansage, Hilfe: Topf und Teil leuchten
          der Reihe nach), zweimal daneben (Farbe tropft ab, Hilfe), Schwamm, dann bis zum Ergebnis-Bildschirm.
          Danach: LB.stand.robot ist unveraendert, LB.stand.auftrag stimmt.
   Teil D: Stufe hoch nach 4 von 5, Zettel mit zwei Auftraegen, Zettel mit "nicht".
   Schalter: halt=start | hilfe | gemalt | stolz | tropft | zwei | nicht -> dort anhalten (fuer ein Bild dieses Zustands)
             rob=<Zahl>  -> vorher einen anderen Roboter zusammenstellen; mit halt=bunt alle fuenf Teile anmalen, mit halt=grund nur grundiert */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', log = [];
    var MITTEL = ['m', 'a', 'l', 'o', 'i', 'e', 's', 'n', 't', 'r', 'u', 'd', 'k', 'pf'];
    var alt = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { log.push({ typ: typ, d: d || {} }); return alt.apply(this, arguments); };

    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tippe(el) {            /* wie ein Finger: erst pointerdown (der Rahmen misst damit die Wartezeit), dann click */
        if (!el) { throw new Error('Element fehlt'); }
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function zahl(typ, f) { return log.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }
    function letztes(typ) { var l = log.filter(function (e) { return e.typ === typ; }); return l[l.length - 1] ? l[l.length - 1].d : null; }
    function ruck() {
        if (!document.getAnimations) { return; }
        document.getAnimations().forEach(function (an) {
            if (window.CSSTransition && an instanceof window.CSSTransition) { try { an.finish(); } catch (e) { /* egal */ } }
        });
    }
    setInterval(ruck, 90);
    function halt(name) {
        if (HALT !== name) { return; }
        T('Halt: ' + name);
        ruck();
        var id = setTimeout(function () {}, 0);
        while (id >= 0) { clearTimeout(id); clearInterval(id); id--; }
        document.getAnimations().forEach(function (an) {
            try { if (window.CSSTransition && an instanceof window.CSSTransition) { an.finish(); } else { an.currentTime = 260; an.pause(); } } catch (e) { /* egal */ }
        });
        throw { halt: true };
    }
    function G() { return LB.auftrag; }
    function J() { return G().jetzt(); }
    function topf(id) { return q('.la-topf[data-f="' + id + '"]'); }
    function zone(z) { return q('.la-zone[data-z="' + z + '"]'); }
    function male(z, f) { tippe(topf(f)); tippe(zone(z)); }
    function fertig() { tippe(q('.la-fertig')); }
    function loese() { var s = J().satz; Object.keys(s.soll).forEach(function (t) { male(t, s.soll[t]); }); fertig(); }
    function teil(id) { return G().TEILE.filter(function (t) { return t.id === id; })[0]; }
    function rgbVon(farbId) { var h = G().FARBEN.filter(function (x) { return x.id === farbId; })[0].f, n = parseInt(h.slice(1), 16); return 'rgb(' + (n >> 16) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ')'; }
    function lackAuf(z) { return teil(z).gr.map(function (kl) { var g = q('.la-rob .' + kl); return g ? g.getAttribute('data-la') : '?'; }).filter(function (x, i, l) { return l.indexOf(x) === i; }).join('/'); }
    function gleich(x, y) { return JSON.stringify(sortiert(x)) === JSON.stringify(sortiert(y)); }
    function sortiert(o) { var aus = {}; Object.keys(o || {}).sort().forEach(function (k) { aus[k] = o[k]; }); return aus; }
    function andererTeil(s) { return G().TEILE.filter(function (t) { return !s.soll[t.id]; })[0].id; }
    function andereFarbe(s, z) { var j = J(); return G().FARBEN.filter(function (f) { return f.id !== s.soll[Object.keys(s.soll)[0]] && f.id !== (j.farbe[z] || '') && (!s.nicht || f.id !== s.nicht[Object.keys(s.nicht)[0]]); })[0].id; }
    function mitZeichen(liste, fn) {
        var merk = LB.stand.grapheme.bekannt, aus;
        LB.stand.grapheme.bekannt = liste;
        try { aus = fn(); } finally { LB.stand.grapheme.bekannt = merk; }
        return aus;
    }
    async function mitZeichenSpaeter(liste, fn) {
        var merk = LB.stand.grapheme.bekannt;
        LB.stand.grapheme.bekannt = liste;
        try { await fn(); } finally { LB.stand.grapheme.bekannt = merk; }
    }

    /* ---------- Teil A: rechnen ---------- */
    var TW = 'den Kopf|die Arme|den Bauch|die Beine|die Füße', FW = 'rot|blau|gelb|grün|lila|rosa|braun|schwarz';
    var RE1 = new RegExp('^Mal (' + TW + ') (' + FW + ')\\.$'), RE3 = new RegExp('^Mal (' + TW + ') nicht (' + FW + ')\\. Mal (ihn|sie) (' + FW + ')\\.$');
    function einzig(s, basis) {                  /* wie viele der 9^5 Anstriche erfuellen den Auftrag – und ist es der gemeinte? */
        var g = G(), ids = [null].concat(g.FARBEN.map(function (f) { return f.id; })), T5 = g.TEILE, n = 0, gut = null, z = {}, i, k, c;
        for (i = 0; i < 59049; i++) {
            c = i;
            for (k = 0; k < 5; k++) { z[T5[k].id] = ids[c % 9]; c = Math.floor(c / 9); }
            if (g.erfuellt(s, z, basis)) { n += 1; gut = JSON.stringify(z); }
        }
        if (n !== 1) { return false; }
        gut = JSON.parse(gut);
        return T5.every(function (t) { return (gut[t.id] || null) === (s.soll[t.id] || basis[t.id] || null); });
    }
    function rechne() {
        var g = G(), p = g.pools(), alle = p[1].concat(p[2], p[3]), ids = {}, schlecht = [], i, zeile, probe, basis = { kopf: 'rot', beine: 'blau', fuesse: 'rosa' }, mitBasis = 0, n;
        pruef('A: Saetze mit allen Zeichen: Stufe 1 ' + p[1].length + ', Stufe 2 ' + p[2].length + ', Stufe 3 ' + p[3].length + ', hoechste Stufe ' + g.maxStufe(),
            p[1].length === 40 && p[2].length === 560 && p[3].length === 280 && g.maxStufe() === 3);
        T('A: alle Saetze der Stufe 1 (zum Nachlesen):');
        for (i = 0; i < p[1].length; i += 4) { zeile = p[1].slice(i, i + 4).map(function (s) { return s.text; }).join('  '); T('   ' + zeile); }
        T('A: Proben Stufe 2: ' + [0, 97, 251, 333, 480, 559].map(function (k) { return p[2][k].text; }).join(' | '));
        T('A: Proben Stufe 3: ' + [0, 61, 119, 170, 222, 279].map(function (k) { return p[3][k].text; }).join(' | '));
        alle.forEach(function (s) {
            var m, teile, ok = true;
            if (ids[s.id]) { schlecht.push('ID doppelt ' + s.id); } ids[s.id] = 1;
            if (s.text !== s.saetze.join(' ') || !LB.lernen.lesbar(s.text) || !s.g.length) { schlecht.push('Text ' + s.id); }
            if (s.st === 1) { ok = s.saetze.length === 1 && RE1.test(s.text) && /^la-[a-z]+-[a-z]+$/.test(s.id) && Object.keys(s.soll).length === 1 && !s.nicht; }
            if (s.st === 2) {
                teile = Object.keys(s.soll);
                ok = s.saetze.length === 2 && RE1.test(s.saetze[0]) && RE1.test(s.saetze[1]) && /^la2-[a-z]+-[a-z]+-[a-z]+-[a-z]+$/.test(s.id) && teile.length === 2 && s.soll[teile[0]] !== s.soll[teile[1]] && !s.nicht;
            }
            if (s.st === 3) {
                m = RE3.exec(s.text); teile = Object.keys(s.soll);
                ok = s.saetze.length === 2 && !!m && /^la3-[a-z]+-[a-z]+-[a-z]+$/.test(s.id) && teile.length === 1 && s.nicht && s.nicht[teile[0]] && s.nicht[teile[0]] !== s.soll[teile[0]] &&
                    (m[3] === 'ihn') === /^den /.test(m[1]) && m[2] !== m[4] && !!g.FARBEN.filter(function (f) { return f.id === s.nicht[teile[0]] && f.w === m[2]; })[0];
            }
            /* die Woerter im Satz passen zu dem, was verlangt wird */
            Object.keys(s.soll).forEach(function (t) {
                var tw = g.TEILE.filter(function (x) { return x.id === t; })[0], fw = g.FARBEN.filter(function (x) { return x.id === s.soll[t]; })[0];
                if (!tw || !fw || s.text.indexOf(tw.art + ' ' + tw.w + ' ') < 0 || s.text.indexOf(' ' + fw.w + '.') < 0 || s.id.indexOf(t + '-') < 0 || s.id.indexOf(fw.id) < 0) { ok = false; }
            });
            if (!ok) { schlecht.push(s.id + ' "' + s.text + '"'); }
        });
        pruef('A: ' + alle.length + ' Saetze: Satzbau (Artikel, Fürwort, Punkt), feste IDs ohne Doppelte, alle lesbar' + (schlecht.length ? ' – ' + schlecht.slice(0, 4).join('; ') : ''), !schlecht.length);
        /* genau ein Anstrich: alle der Stufe 1, je 14 Proben der Stufen 2 und 3; einmal grundiert, einmal mit Farbe von vorher */
        probe = p[1].concat(p[2].filter(function (s, k) { return k % 40 === 7; }), p[3].filter(function (s, k) { return k % 20 === 3; }));
        schlecht = [];
        probe.forEach(function (s) {
            if (!einzig(s, {})) { schlecht.push(s.id); }
            if (g.passt(s, basis)) { mitBasis += 1; if (!einzig(s, basis)) { schlecht.push(s.id + ' (mit Farbe von vorher)'); } }
        });
        pruef('A: genau ein Anstrich erfuellt den Auftrag: ' + probe.length + ' Saetze grundiert, ' + mitBasis + ' davon auch mit Farbe von vorher' + (schlecht.length ? ' – ' + schlecht.slice(0, 4).join('; ') : ''),
            !schlecht.length && probe.length >= 60 && mitBasis >= 30);
        n = p[3].filter(function (s) {
            var t = Object.keys(s.soll)[0], z = {}; z[t] = s.nicht[t];
            return !g.erfuellt(s, z, {}) && g.FARBEN.some(function (f) { return f.id === s.nicht[t]; });
        }).length;
        pruef('A: "nicht": die verbotene Farbe ist eine der Topf-Farben und erfuellt den Auftrag nie (' + n + ' von ' + p[3].length + ')', n === p[3].length);
        pruef('A: Stufenregel (hoch nach 4 von 5 allein, runter bei hoechstens 2 von 6)',
            g.stufeNach(1, [1, 1, 1, 1], 3) === 1 && g.stufeNach(1, [1, 1, 1, 0, 1], 3) === 2 && g.stufeNach(1, [0, 1, 1, 1, 1], 3) === 2 && g.stufeNach(1, [0, 0, 1, 1, 1], 3) === 1 &&
            g.stufeNach(2, [0, 0, 1, 0, 0, 1], 3) === 1 && g.stufeNach(2, [1, 0, 1, 0, 0, 1], 3) === 2 && g.stufeNach(2, [0, 0, 1, 1, 0], 3) === 2 && g.stufeNach(3, [1, 1, 1, 1, 1], 3) === 3 &&
            g.stufeNach(1, [0, 0, 0, 0, 0, 0], 3) === 1 && g.stufeNach(1, [1, 1, 1, 1, 1], 1) === 1 && g.stufeNach(3, [1, 0, 0, 0, 0, 1], 3) === 2);
        /* Buchstabenstaende */
        mitZeichen(['m', 'a', 'l', 'o', 'i'], function () {
            var w = g.pools();
            pruef('A: m a l o i: ' + w[1].length + ' Saetze, bereit() = ' + LB.spiele.bereit(LB.spiele.hol('auftrag')), w[1].length === 0 && !LB.spiele.bereit(LB.spiele.hol('auftrag')));
        });
        mitZeichen(MITTEL, function () {
            var w = g.pools();
            pruef('A: ' + MITTEL.join(' ') + ': ' + w[1].map(function (s) { return s.text; }).join(' ') + ' -> bereit() = ' + LB.spiele.bereit(LB.spiele.hol('auftrag')),
                w[1].length === 3 && !LB.spiele.bereit(LB.spiele.hol('auftrag')));
        });
        mitZeichen(MITTEL.concat(['ie', 'f', 'ü', 'ß']), function () {
            var w = g.pools(), al = w[1].concat(w[2], w[3]);
            pruef('A: dazu ie f ü ß (Kopf, Arme, Füße x rot, lila, rosa): Stufe 1 ' + w[1].length + ', Stufe 2 ' + w[2].length + ', Stufe 3 ' + w[3].length + ' (ohne ch kein "nicht"), hoechste Stufe ' + g.maxStufe() + ', alles lesbar',
                w[1].length === 9 && w[2].length === 18 && w[3].length === 0 && g.maxStufe() === 2 && LB.spiele.bereit(LB.spiele.hol('auftrag')) && al.every(function (s) { return LB.lernen.lesbar(s.text); }));
        });
    }

    /* Was man sieht: Toepfe ohne Schrift, Flaechen gross genug, Zettel lesbar */
    function schau(nr) {
        var j = J(), ok = true, eng = 999, iw = window.innerWidth, ih = window.innerHeight, toepfe = qa('.la-topf'), zonen = qa('.la-zone'), ps = qa('.la-text p'), z = q('.la-zettel').getBoundingClientRect(), klein = 999, r;
        toepfe.forEach(function (t) {
            r = t.getBoundingClientRect(); eng = Math.min(eng, r.width, r.height);
            if (/[A-Za-zÄÖÜäöüß0-9]/.test(t.textContent)) { ok = false; T(nr + ': Topf mit Schrift', false); }
            if (r.left < 0 || r.top < 0 || r.right > iw || r.bottom > ih) { ok = false; T(nr + ': Topf ausserhalb', false); }
        });
        zonen.forEach(function (el) {
            r = el.getBoundingClientRect(); eng = Math.min(eng, r.width, r.height);
            if (r.left < -2 || r.right > iw + 2 || r.bottom > ih + 2) { ok = false; T(nr + ': Flaeche ' + el.dataset.z + ' ausserhalb', false); }
        });
        r = q('.la-fertig').getBoundingClientRect(); eng = Math.min(eng, r.width, r.height);
        if (r.bottom > ih || r.right > iw) { ok = false; T(nr + ': Fertig-Knopf ausserhalb', false); }
        ps.forEach(function (p) {
            r = p.getBoundingClientRect(); klein = Math.min(klein, parseFloat(getComputedStyle(p).fontSize));
            if (!p.classList.contains('lesetext') || r.left < z.left + 4 || r.right > z.right - 4 || r.top < z.top || r.bottom > z.bottom) { ok = false; T(nr + ': Satz passt nicht auf den Zettel: ' + p.textContent, false); }
        });
        pruef(nr + ': Zettel "' + ps.map(function (p) { return p.textContent; }).join(' ') + '" ' + klein + 'px; ' + toepfe.length + ' Toepfe ohne Schrift, ' + zonen.length + ' Flaechen, kleinste Tippflaeche ' + Math.round(eng) + 'px',
            ok && ps.map(function (p) { return p.textContent; }).join(' ') === j.satz.text && LB.lernen.lesbar(j.satz.text) && klein >= 30 && eng >= 56 && toepfe.length === 9 && zonen.length === 6);
    }

    /* ---------- Teil C: ganze Runde auf Stufe 1 ---------- */
    async function teilC() {
        var S = LB.stand, n = S.einstellungen.runde, vorher = JSON.stringify(S.robot), j, r, s, vt, t, f, w, x, blase, i, text;
        S.auftrag = { st: 1, v: [] }; S.gesehen.auftrag = 0;
        LB.app.zeige('auftrag'); await warte(300);
        j = J(); s = j.satz;
        pruef('C: Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte; Zettel der Stufe ' + s.st + ' (' + s.id + ')', !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && j.n === n && s.st === 1);
        schau('C');
        pruef('C: der Roboter steht grundiert da (' + G().TEILE.map(function (x2) { return lackAuf(x2.id); }).join(' ') + ')', G().TEILE.every(function (x2) { return lackAuf(x2.id) === 'grund'; }) &&
            q('.la-rob .rb-ruecken').getAttribute('data-la') === 'grund');
        await warte(1300);
        blase = q('.fx-blase');
        pruef('C: Einstieg nennt Krakel ("' + (blase ? blase.textContent.slice(0, 40) : '') + '…")', blase && /Krakel/.test(blase.textContent));
        fertig(); await warte(100);
        pruef('C: Fertig ohne Farbe zaehlt nicht', zahl('versuch') === 0 && J().a && !J().zu);
        tippe(zone('kopf')); await warte(100);
        pruef('C: Teil ohne Topf: nichts wird gemalt', Object.keys(J().farbe).length === 0 && lackAuf('kopf') === 'grund');
        zone('beine').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        r = zone('beine').classList.contains('an');
        zone('beine').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
        pruef('C: beim Beruehren leuchtet die Flaeche auf', r && !zone('beine').classList.contains('an'));
        if (HALT === 'start') { await warte(4000); }
        halt('start');

        /* ---- 1. Zettel: Ohr, lange warten, Hilfe nach Wartezeit ---- */
        t = Object.keys(s.soll)[0]; f = s.soll[t];
        tippe(q('.rd-ohr')); await warte(300);
        pruef('1: Ohr-Knopf sagt die Ansage, sie nennt weder Teil noch Farbe', zahl('anleitung', function (d) { return !d.auto; }) === 1 && /Zettel/.test(q('.fx-blase').textContent) &&
            q('.fx-blase').textContent.indexOf(teil(t).w) < 0);
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        pruef('1: Ansage von selbst wiederholt (' + zahl('anleitung', function (d) { return d.auto; }) + 'x)', zahl('anleitung', function (d) { return d.auto; }) >= 1);
        pruef('1: Hilfe nach Wartezeit steht in der Auswertung; zuerst leuchtet der Topf (' + f + ')', zahl('hilfe', function (d) { return d.grund === 'wartezeit' && d.item === s.id; }) === 1 &&
            qa('.tipp').length === 1 && topf(f).classList.contains('tipp'));
        tippe(topf(f)); await warte(100);
        pruef('1: Topf gewaehlt -> jetzt leuchtet das Teil (' + t + ')', topf(f).classList.contains('an') && !topf(f).classList.contains('tipp') && qa('.la-zone.tipp').length >= 1 &&
            qa('.la-zone.tipp').every(function (el) { return el.dataset.z === t; }) && q('.la-zonen').classList.contains('la-wahl'));
        halt('hilfe');
        tippe(zone(t)); await warte(100);
        x = q('.la-rob .' + teil(t).gr[0] + ' .a') || q('.la-rob .' + teil(t).gr[0] + ' .m');
        pruef('1: das Teil nimmt die Farbe sofort an (' + lackAuf(t) + ', gemalt in ' + (x ? getComputedStyle(x).fill : '?') + '), jetzt leuchtet Fertig', lackAuf(t) === f && J().farbe[t] === f &&
            x && (x.classList.contains('a') ? getComputedStyle(x).fill === rgbVon(f) : getComputedStyle(x).fill !== 'rgb(151, 163, 180)') && q('.la-fertig').classList.contains('tipp') && q('.la-fertig').classList.contains('bereit'));
        halt('gemalt');
        fertig(); await warte(400);
        r = letztes('lesemoment'); w = letztes('versuch');
        pruef('1: Fertig: Versuch "' + w.wahl + '", Lesemoment mit Hilfe, Roboter stolz', w.ok === true && w.wahl === teil(t).w + ' ' + G().FARBEN.filter(function (y) { return y.id === f; })[0].w && w.ziel === s.text &&
            r && r.item === s.id && r.selbst === false && r.hilfe === true && r.versuche === 1 && r.stufe === 'satz' && r.spiel === 'auftrag' && r.art === 'auftrag' &&
            /rb-jubel/.test(q('.la-rob > svg.rb').getAttribute('class')) && q('.la-buehne').classList.contains('stolz'));
        halt('stolz');
        await warte(1700);

        /* ---- 2. Zettel: zweimal daneben, dann mit Schwamm ---- */
        j = J(); x = s; s = j.satz; t = Object.keys(s.soll)[0]; f = s.soll[t]; vt = zahl('versuch');
        pruef('2: neuer Zettel (' + s.id + '), die Farbe von eben bleibt (' + JSON.stringify(j.basis) + ')', s.id !== x.id && gleich(j.basis, x.soll) && gleich(j.farbe, x.soll) && j.topf === null &&
            /rb-idle/.test(q('.la-rob > svg.rb').getAttribute('class')) && s.soll[t] !== (j.basis[t] || null));
        schau('2');
        w = andererTeil(s);
        male(w, f); fertig(); await warte(300);
        r = letztes('versuch');
        pruef('2: richtige Farbe auf dem falschen Teil ("' + r.wahl + '"): Versuch daneben, die Farbe tropft', zahl('versuch') === vt + 1 && r.ok === false && r.ziel === s.text && r.stufe === 'satz' &&
            q('.la-buehne').classList.contains('tropft') && qa('.la-tropfen').length >= 5 && qa('.la-rob .la-ab').length >= 1);
        halt('tropft');
        fertig(); male(t, f);
        pruef('2: waehrend es tropft, ist gesperrt', zahl('versuch') === vt + 1);
        await warte(2600);
        pruef('2: die Farbe ist wieder ab (Stand wie vor dem Zettel), noch keine Hilfe', gleich(J().farbe, j.basis) && lackAuf(w) === (j.basis[w] || 'grund') && qa('.tipp').length === 0 &&
            !q('.la-buehne').classList.contains('tropft') && qa('.la-rob .la-ab').length === 0);
        male(t, f); male(w, andereFarbe(s, w)); fertig(); await warte(2700);
        pruef('2: richtiges Teil richtig, aber ein Teil zu viel: daneben -> Hilfe (Fehlgriffe), der Topf leuchtet', zahl('versuch') === vt + 2 && letztes('versuch').ok === false &&
            zahl('hilfe', function (d) { return d.grund === 'fehlgriffe' && d.item === s.id; }) === 1 && gleich(J().farbe, j.basis) && topf(f).classList.contains('tipp'));
        male(t, f); male(w, andereFarbe(s, w));
        pruef('2: wieder ein Teil zu viel -> der Schwamm leuchtet', qa('.tipp').length === 1 && topf('schwamm').classList.contains('tipp'));
        tippe(topf('schwamm'));
        r = qa('.la-zone.tipp').length >= 1 && qa('.la-zone.tipp').every(function (el) { return el.dataset.z === w; });
        tippe(zone(w));
        pruef('2: Schwamm wischt das Teil auf den Stand von vorher, dann leuchtet Fertig', r && (J().farbe[w] || null) === (j.basis[w] || null) && lackAuf(w) === (j.basis[w] || 'grund') &&
            q('.la-fertig').classList.contains('tipp'));
        fertig(); await warte(400);
        r = letztes('lesemoment');
        pruef('2: geloest mit 3 Versuchen, nicht allein', r.item === s.id && r.versuche === 3 && r.selbst === false && zahl('versuch') === vt + 3);
        await warte(1700);

        /* ---- 3. bis letzter Zettel: gleich passend ---- */
        for (i = 3; i <= n; i++) {
            s = J().satz;
            if (i === 3) { schau('3'); }
            loese(); await warte(400);
            r = letztes('lesemoment');
            pruef(i + ': allein geloest ("' + s.text + '")', r.item === s.id && r.selbst === true && r.versuche === 1 && s.st === 1);
            if (i < n) { await warte(1700); }
        }
        text = q('#buehne').innerText;
        await warte(3200);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis, .abschluss, [data-w]') && !q('.la') && r && r.spiel === 'auftrag' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Zellen: ' + zahl('lesemoment') + ' Lesemomente, ' + zahl('versuch') + ' Versuche', zahl('lesemoment') === n && zahl('versuch') === n + 2);
        pruef('LB.stand.robot ist nach dem Spiel unveraendert', JSON.stringify(S.robot) === vorher);
        pruef('LB.stand.auftrag = ' + JSON.stringify(S.auftrag), S.auftrag.st === 1 && n === 5 ? JSON.stringify(S.auftrag.v) === '[0,0,1,1,1]' : S.auftrag.v.length === n);
        pruef('keine verbotenen Woerter', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(text + ' ' + q('#buehne').innerText));
    }

    /* ---------- Teil D: Stufen ---------- */
    async function teilD() {
        var S = LB.stand, j, s, r, t, vt, teile;
        if (HALT === 'zwei') { S.auftrag = { st: 1, v: [0, 0, 1, 1, 1] }; }
        if (HALT !== 'nicht') {
            LB.app.zeige('auftrag'); await warte(300);
            s = J().satz; loese(); await warte(400);
            r = letztes('stufe');
            pruef('D: 4 von den letzten 5 allein -> Stufe 2 (' + JSON.stringify(S.auftrag) + ')', J() && s.st === 1 && S.auftrag.st === 2 && S.auftrag.v.length === 0 && r && r.spiel === 'auftrag' && r.von === 1 && r.nach === 2);
            await warte(1700);
            j = J(); s = j.satz; teile = Object.keys(s.soll); vt = zahl('versuch');
            pruef('D: Zettel mit zwei Auftraegen: "' + s.text + '" (' + s.id + ')', s.st === 2 && /^la2-/.test(s.id) && qa('.la-text p').length === 2 && teile.length === 2);
            schau('D2');
            halt('zwei');
            male(teile[0], s.soll[teile[0]]); fertig(); await warte(2700);
            pruef('D: nur der erste Auftrag gemalt: daneben', zahl('versuch') === vt + 1 && letztes('versuch').ok === false && gleich(J().farbe, j.basis));
            loese(); await warte(400);
            r = letztes('lesemoment');
            pruef('D: beide gemalt: geloest', r.item === s.id && r.versuche === 2 && lackAuf(teile[0]) === s.soll[teile[0]] && lackAuf(teile[1]) === s.soll[teile[1]] && gleich(S.auftrag, { st: 2, v: [0] }));
        }
        S.auftrag = { st: 3, v: [] };
        LB.app.zeige('auftrag'); await warte(300);
        s = J().satz;
        pruef('D: Stufe 3: die Runde beginnt mit einem leichteren Zettel (Stufe ' + s.st + ')', s.st === 2);
        loese(); await warte(2200);
        j = J(); s = j.satz; t = Object.keys(s.soll)[0]; vt = zahl('versuch');
        pruef('D: Zettel mit "nicht": "' + s.text + '" (' + s.id + '), die verbotene Farbe ' + s.nicht[t] + ' ist ein Topf', s.st === 3 && /^la3-/.test(s.id) && / nicht /.test(q('.la-text').textContent) &&
            qa('.la-text p').length === 2 && !!topf(s.nicht[t]) && !!topf(s.soll[t]) && gleich(S.auftrag, { st: 3, v: [] }));
        schau('D3');
        halt('nicht');
        male(t, s.nicht[t]); fertig(); await warte(2700);
        pruef('D: mit der verbotenen Farbe gemalt: daneben, Farbe wieder ab', zahl('versuch') === vt + 1 && letztes('versuch').ok === false && gleich(J().farbe, j.basis));
        loese(); await warte(400);
        r = letztes('lesemoment');
        pruef('D: mit der anderen Farbe: geloest; Stand ' + JSON.stringify(S.auftrag), r.item === s.id && r.versuche === 2 && r.selbst === false && lackAuf(t) === s.soll[t] && gleich(S.auftrag, { st: 3, v: [0] }));
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
    }

    /* Nur fuer Bilder: ein anderer Roboter, alle Teile angemalt */
    function baue(seed) {
        var rnd = LB.zufall(seed * 7919 + 13), S = LB.stand, RB = LB.robot;
        RB.REIHE.forEach(function (p) {
            var l = RB.jePlatz[p] || [], x = l[Math.floor(rnd() * l.length)];
            if (x) { S.robot.teile[p] = RB.PLATZ[p].seiten ? [x.id, x.id] : x.id; }
        });
        S.robot.farben = { c1: RB.FARBEN[Math.floor(rnd() * RB.FARBEN.length)][0], c2: RB.FARBEN[Math.floor(rnd() * RB.FARBEN.length)][0], c3: RB.LICHT[Math.floor(rnd() * RB.LICHT.length)][0] };
    }
    async function bild(seed) {
        var F = G().FARBEN, T5 = G().TEILE, i;
        baue(seed);
        LB.app.zeige('auftrag'); await warte(5200);
        T('Roboter ' + seed + ': ' + LB.robot.REIHE.map(function (p) { var v = LB.stand.robot.teile[p]; return Array.isArray(v) ? v[0] : v; }).join(' '));
        halt('grund');
        for (i = 0; i < T5.length; i++) { male(T5[i].id, F[(seed + i * 3) % F.length].id); }
        T('gemalt: ' + T5.map(function (t) { return t.w + ' ' + F.filter(function (f) { return f.id === J().farbe[t.id]; })[0].w; }).join(', '));
        await warte(800);
        halt('bunt');
    }

    async function lauf() {
        var S = LB.stand, sp = LB.spiele.hol('auftrag');
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + ' (das Bild wird danach in voller Groesse neu gezeichnet)');
        if (P.get('rob')) { return bild(parseInt(P.get('rob'), 10) || 1); }
        pruef('angemeldet: art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp) + ' (' + S.grapheme.bekannt.length + ' Zeichen)',
            sp && sp.art === 'lesen' && sp.ab === 5 && sp.n === 'Lackier-Auftrag' && (P.get('demo') === 'wenig' ? !LB.spiele.bereit(sp) : LB.spiele.bereit(sp)));
        if (P.get('demo') === 'wenig') {
            pruef('m a l o i: bereit() = false, Hinweis statt Spiel', !LB.spiele.bereit(sp) && !!q('.hinweis') && !q('.la') && LB.spiele.lesespiele().indexOf(sp) < 0);
            return;
        }
        if (!HALT) {
            rechne();
            await mitZeichenSpaeter(['m', 'a', 'l', 'o', 'i'], async function () {
                LB.app.zeige('auftrag'); await warte(200);
                pruef('B: m a l o i: bereit() = false, Hinweis statt Spiel', !LB.spiele.bereit(sp) && !!q('.hinweis') && !q('.la'));
            });
        }
        if (HALT !== 'zwei' && HALT !== 'nicht') { await teilC(); }
        await teilD();
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e) + (e && e.stack ? ' ' + String(e.stack).split('\n')[1] : ''), false); } });
        }, 600);
    });
})();
