/* Test fuer das Lese-Spiel "Robo-Programmierer" (js/spiele/programm.js). Aufruf (siehe README, "Testing a game"):
     dev.html?demo=1&schirm=programm&mit=js/spiele/programm.js,css/s-programm.css,tests/t-programm.js
   Teil 1 rechnet: jede Bahn ist gueltig, die gedachte Loesung faehrt bis zur Kiste, mit den ausgeteilten Karten gibt es
   keinen zweiten Weg, und fuer fruehe Buchstabenstaende bleiben genug Kurse.
   Teil 2 spielt eine ganze Runde mit Klicks: Start ohne Karten, Karte zuruecknehmen, zweimal ein Programm, das nicht ankommt,
   die Hilfe nach dem zweiten Mal, die Hilfe nach langem Warten, dann bis zum Ergebnis-Bildschirm.
   Nur fuer Bilder: &szene=voll | panne | hilfe | ziel haelt das Spiel in diesem Zustand an (zusammen mit &id=<Kurs>),
   &schrift=2 stellt vorher die grosse Schrift ein. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), szene = P.get('szene') || '';
    var FRUEH = ['m', 'a', 'l', 'o', 'i', 'e', 's', 'n', 't', 'r', 'u'];

    function log(t, ok) { LB.testlog(t, ok); }
    function klick(el) { if (el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } return !!el; }
    /* Uebergaenge laufen in der schnellen Testzeit nicht mit: sofort ans Ende stellen, damit das Bild den Endzustand zeigt */
    function ruck() {
        if (!document.getAnimations) { return; }
        document.getAnimations().forEach(function (an) {
            if (window.CSSTransition && an instanceof window.CSSTransition) { try { an.finish(); } catch (e) { /* egal */ } }
        });
    }
    setInterval(ruck, 90);
    function warte(bed, dann, maxMs, was) {
        var t0 = Date.now();
        (function p() {
            var ok = false;
            try { ok = bed(); } catch (e) { ok = false; }
            if (ok) { return dann(); }
            if (Date.now() - t0 > (maxMs || 8000)) { log('Zeit abgelaufen: ' + was, false); return; }
            setTimeout(p, 80);
        })();
    }
    /* Bild einfrieren: alle Wecker loeschen, Uebergaenge ans Ende */
    function halt() {
        ruck();
        var id = setTimeout(function () { /* nur fuer die Nummer */ }, 0);
        while (id > 0) { clearTimeout(id); clearInterval(id); id -= 1; }
        ruck();
    }
    function G() { return LB.programm; }
    function J() { return G().jetzt(); }
    function karte(id) { return LB.q('.pg-karte[data-k="' + id + '"]'); }
    function lege(liste) { liste.forEach(function (id) { klick(karte(id)); }); }
    function leere() { LB.qa('.pg-slot.voll').forEach(function (el) { klick(el); }); }
    function gleich(x, y) { return x.length === y.length && x.every(function (v, i) { return v === y[i]; }); }
    function einzeln(l) { var aus = []; l.forEach(function (x) { if (aus.indexOf(x) < 0) { aus.push(x); } }); return aus; }
    /* Ein Programm aus den ausgeteilten Karten, das voll ist und NICHT ankommt (moeglichst eines mit Missgeschick) */
    function daneben(j) {
        var n = j.kurs.l.length, best = null, i, c, p, erg, m = Math.pow(j.karten.length, n);
        for (i = 0; i < m; i++) {
            p = []; c = i;
            while (p.length < n) { p.push(j.karten[c % j.karten.length]); c = Math.floor(c / j.karten.length); }
            erg = G().simuliere(j.kurs, p);
            if (erg.ziel) { continue; }
            if (erg.ende === 'panne' && erg.schritte.length > 1) { return p; }
            if (!best) { best = p; }
        }
        return best;
    }

    /* ---------- Teil 1: alle Kurse nachrechnen ---------- */
    function mitZeichen(liste, fn) {
        var alt = LB.stand.grapheme.bekannt, aus;
        LB.stand.grapheme.bekannt = liste;
        try { aus = fn(); } finally { LB.stand.grapheme.bekannt = alt; }
        return aus;
    }
    function rechne() {
        var g = G(), schlecht = [], jeStufe = [0, 0, 0, 0], ids = {}, alle = g.BEFEHLE.map(function (b) { return b.id; }), benutztB = {};
        g.KURSE.forEach(function (k) {
            var p = [], n = k.b.length, c, t, erg, basis, i, kt, soll = 3 + g.stufeVon(k);
            if (ids[k.id]) { p.push('ID doppelt'); } ids[k.id] = 1;
            if (n < 5 || n > 7) { p.push('Breite ' + n); }
            if (k.l.length < 2 || k.l.length > 4) { p.push('Befehle ' + k.l.length); }
            jeStufe[g.stufeVon(k)] += 1;
            for (c = 0; c < n; c++) {
                t = g.feld(k, c);
                if (t.art === 'rampe') {
                    if (g.feld(k, c - t.r).art !== 'boden' || g.feld(k, c + t.r).art !== 'boden' || g.feld(k, c - t.r).h !== g.feld(k, c + t.r).h + 1) { p.push('Rampe in Feld ' + c + ' passt nicht'); }
                } else if (t.art === 'boden' && !(t.h >= 0 && t.h <= 2)) { p.push('Hoehe in Feld ' + c); }
            }
            if (g.feld(k, k.s).art !== 'boden' || g.feld(k, k.z).art !== 'boden' || k.s === k.z) { p.push('Start oder Kiste steht nicht auf Boden'); }
            k.l.forEach(function (id) { if (alle.indexOf(id) < 0) { p.push('Befehl unbekannt: ' + id); } benutztB[id] = 1; });
            erg = g.simuliere(k, k.l);
            if (!erg.ziel || erg.schritte.length !== k.l.length) { p.push('Loesung kommt nicht (erst am Ende) an: ' + erg.ende + ' ' + erg.wie); }
            if (erg.schritte.some(function (e) { return e.art !== 'ok'; })) { p.push('Loesung enthaelt einen Schritt ohne Wirkung'); }
            basis = g.loesungen(k, einzeln(k.l), k.l.length);
            if (basis.length !== 1 || !gleich(basis[0], k.l)) { p.push('mit den eigenen Karten ' + basis.length + ' Wege'); }
            for (i = 0; i < 8; i++) {                                   /* achtmal austeilen (alle Zeichen frei) */
                kt = g.verteile(k, Math.random);
                if (kt.length !== soll) { p.push('Karten: ' + kt.length + ' statt ' + soll); break; }
                if (einzeln(kt).length !== kt.length) { p.push('Karte doppelt'); break; }
                if (!k.l.every(function (id) { return kt.indexOf(id) >= 0; })) { p.push('Loesungs-Karte fehlt'); break; }
                if (!kt.every(function (id) { return LB.lernen.lesbar(g.wort(id)); })) { p.push('Karte nicht lesbar'); break; }
                if (g.zaehle(k, kt, k.l.length) !== 1) { p.push('ausgeteilt [' + kt.join(' ') + ']: ' + g.zaehle(k, kt, k.l.length) + ' Wege'); break; }
            }
            if (p.length) { schlecht.push(k.id + ': ' + p.join('; ')); }
        });
        log(g.KURSE.length + ' Kurse (' + jeStufe[1] + ' mit 2, ' + jeStufe[2] + ' mit 3, ' + jeStufe[3] + ' mit 4 Befehlen): Bahn gültig, Lösung fährt zur Kiste, ' +
            'kein zweiter Weg mit den ausgeteilten Karten', !schlecht.length && g.KURSE.length >= 14 && jeStufe[1] >= 4 && jeStufe[2] >= 4 && jeStufe[3] >= 4);
        schlecht.forEach(function (s) { log(s, false); });
        log('Befehle in Lösungen: ' + Object.keys(benutztB).map(g.wort).join(' '));
        /* Buchstabenstaende */
        var wenig = mitZeichen(['m', 'a', 'l', 'o', 'i'], function () { return g.spielbare().length; });
        var frueh = mitZeichen(FRUEH, function () {
            var l = g.spielbare(), w = {};
            l.forEach(function (k) { g.verteile(k, Math.random).forEach(function (id) { w[g.wort(id)] = 1; if (!LB.lernen.lesbar(g.wort(id))) { w['NICHT LESBAR ' + id] = 1; } }); });
            return { n: l.length, w: Object.keys(w), ok: l.every(function (k) { return g.zaehle(k, g.verteile(k, Math.random), k.l.length) === 1; }) };
        });
        var mitDd = mitZeichen(FRUEH.concat(['dd', 'h']), function () { return g.spielbare().length; });
        log('m a l o i: ' + wenig + ' Kurse → Spiel wird nicht angeboten', wenig < 6 && mitZeichen(['m', 'a', 'l', 'o', 'i'], function () { return !LB.spiele.bereit(LB.spiele.hol('programm')); }));
        log(FRUEH.join(' ') + ': ' + frueh.n + ' Kurse, Karten: ' + frueh.w.join(' '), frueh.n >= 6 && frueh.ok && frueh.w.join(' ').indexOf('NICHT') < 0);
        log('dazu Doppelte und h: ' + mitDd + ' Kurse; alle Zeichen: ' + g.spielbare().length, mitDd > frueh.n && g.spielbare().length === g.KURSE.length);
        /* Simulator: ein paar feste Faelle */
        var k4 = g.KURSE.filter(function (k) { return k.id === 'd4'; })[0];
        var f1 = g.simuliere(k4, ['vor', 'vor', 'vor']), f2 = g.simuliere(k4, ['huepf', 'vor', 'vor']), f3 = g.simuliere(k4, ['halt', 'vor', 'vor']), f4 = g.simuliere(k4, ['tut', 'dreh', 'rum']);
        log('Simulator: vor ins Loch = ' + f1.wie + ', hüpf ins Loch = ' + f2.wie + ', halt = ' + f3.ende + ', tut dreh rum = ' + f4.ende + ' (schaut nach ' + f4.f + ')',
            f1.wie === 'loch' && f1.schritte.length === 2 && f2.wie === 'loch' && f3.ende === 'halt' && f4.ende === 'offen' && f4.f === -1 && f4.x === 0);
    }

    /* ---------- Teil 2: eine Runde spielen ---------- */
    var gespielt = 0;
    function loese(dann) {                                    /* Loesung legen, Start, auf den naechsten Kurs oder das Ende warten */
        var j = J(), nr = j.nr;
        leere(); lege(j.kurs.l); klick(LB.q('.pg-start'));
        warte(function () { return LB.q('.ergebnis') || (J() && J().nr === nr + 1 && !J().laeuft && J().a !== j.a); }, function () { gespielt += 1; dann(); }, 12000, 'Kurs ' + j.kurs.id + ' lösen');
    }
    function folgeLicht(dann, zaehler) {                      /* immer antippen, was leuchtet, bis Start leuchtet */
        var el = LB.q('.pg .tipp');
        if (!el) { log('Hilfe: nichts leuchtet', false); return dann(); }
        if (el.classList.contains('pg-start')) { return dann(); }
        if ((zaehler || 0) > 14) { log('Hilfe: Start leuchtet nie', false); return dann(); }
        klick(el);
        setTimeout(function () { folgeLicht(dann, (zaehler || 0) + 1); }, 60);
    }
    function ersterKurs() {
        var j = J(), falsch;
        log('Start: Kurs ' + j.kurs.id + ' [' + j.kurs.b + '], Karten: ' + j.karten.map(G().wort).join(' ') + ', Plätze: ' + LB.qa('.pg-slot').length,
            LB.qa('.pg-karte').length === j.karten.length && j.karten.length >= 4 && LB.qa('.pg-slot').length === j.kurs.l.length && !!LB.q('.pg-rob svg') && !!LB.q('.pg-kiste'));
        /* Karten zeigen nur das Wort */
        log('Karten zeigen das Wort (mindestens 32 px), darunter das Bild der Bewegung, solange das Wort nicht sitzt', LB.qa('.pg-karte').every(function (el) {
            var k = (LB.stand.programm.wort[el.dataset.k] || 0) >= 3; return el.children.length === (k ? 1 : 2) && !!LB.q('.pg-bild', el) === !k && el.scrollHeight <= el.clientHeight + 1 && el.firstChild.className === 'lesetext' && el.textContent === G().wort(el.dataset.k) && parseFloat(getComputedStyle(el.firstChild).fontSize) >= 32;
        }));
        log('Tippflächen mindestens 56 px', LB.qa('.pg-karte, .pg-slot, .pg-start').every(function (el) { var r = el.getBoundingClientRect(); return r.width >= 56 && r.height >= 56; }));
        /* Start ohne Karten: kein Versuch */
        klick(LB.q('.pg-start'));
        log('Start mit leeren Plätzen zählt nicht als Versuch', J().a.versuche === 0 && !J().laeuft);
        /* Karte legen und wieder nehmen */
        var gesagt = '', sprich0 = LB.ton.sprich; LB.ton.sprich = function (t) { gesagt = t; };
        klick(LB.q('.pg-karte')); LB.ton.sprich = sprich0;
        log('Antippen: Piko liest die Karte vor und erklärt sie („' + gesagt + '“)', gesagt.toLowerCase().indexOf(LB.q('.pg-karte').firstChild.textContent + '!') === 0 && gesagt.length > 8 && !!LB.q('.pg-slot .pg-bild'));
        var lag = J().prog[0];
        klick(LB.q('.pg-slot.voll'));
        log('Karte legen und durch Tippen auf den Platz zurücknehmen', !!lag && J().prog.every(function (x) { return x === null; }));
        /* erstes Programm, das nicht ankommt */
        falsch = daneben(j);
        lege(falsch); klick(LB.q('.pg-start'));
        log('Programm daneben: ' + falsch.map(G().wort).join(' ') + ' → Lauf beginnt, ein Versuch', J().laeuft && J().a.versuche === 1);
        if (szene === 'panne') { return setTimeout(function () { var t = setInterval(function () { if (LB.q('.pg-slot.hakt') || !J().laeuft) { clearInterval(t); setTimeout(halt, 500); } }, 50); }, 300); }
        warte(function () { return !J().laeuft; }, function () {
            log('Roboter wieder am Start, Programm liegt noch, keine Hilfe nach dem ersten Mal',
                gleich(J().prog, falsch) && !J().hilfe && !LB.q('.pg .tipp') && J().a === j.a);
            klick(LB.q('.pg-start'));                         /* zweites Mal dasselbe */
            warte(function () { return !J().laeuft; }, function () {
                var licht = LB.q('.pg .tipp');
                log('zweites Mal daneben → Hilfe: es leuchtet ' + (licht ? (licht.dataset.k ? 'Karte ' + G().wort(licht.dataset.k) : (licht.classList.contains('pg-slot') ? 'Platz ' + (parseInt(licht.dataset.i, 10) + 1) + ' (Karte wieder nehmen)' : 'Start')) : 'nichts'),
                    J().a.versuche === 2 && J().hilfe && J().a.hilfe && !!licht);
                if (szene === 'hilfe') { leere(); return setTimeout(halt, 200); }
                folgeLicht(function () {
                    log('dem Leuchten gefolgt → Programm = Lösung (' + J().prog.map(G().wort).join(' ') + '), Start leuchtet', gleich(J().prog, j.kurs.l) && LB.q('.pg-start').classList.contains('tipp'));
                    var nr = J().nr;
                    klick(LB.q('.pg-start'));
                    warte(function () { return J().nr === nr + 1 && !J().laeuft && J().a !== j.a; }, function () { gespielt += 1; log('Kiste geholt (mit Hilfe), nächster Kurs ' + J().kurs.id, true); zweiterKurs(); }, 12000, 'ersten Kurs lösen');
                });
            }, 9000, 'zweiter Lauf');
        }, 9000, 'erster Lauf');
    }
    function zweiterKurs() {                                  /* Hilfe nach langem Warten */
        var E = LB.stand.einstellungen, alt = E.hilfeNach, j = J();
        E.hilfeNach = 3;
        warte(function () { return J().hilfe && LB.q('.pg .tipp'); }, function () {
            E.hilfeNach = alt;
            var licht = LB.q('.pg .tipp');
            log('langes Warten → Hilfe des Rahmens: Karte ' + (licht.dataset.k ? G().wort(licht.dataset.k) : '?') + ' leuchtet (erste Karte der Lösung)', licht.dataset.k === j.kurs.l[0] && j.a.hilfe === true);
            folgeLicht(function () {
                var nr = J().nr;
                klick(LB.q('.pg-start'));
                warte(function () { return LB.q('.ergebnis') || (J().nr === nr + 1 && !J().laeuft && J().a !== j.a); }, function () { gespielt += 1; rest(); }, 12000, 'zweiten Kurs lösen');
            });
        }, 9000, 'Hilfe nach Warten');
    }
    function rest() {
        if (LB.q('.ergebnis')) { return ende(); }
        if (gespielt > 12) { log('Runde endet nicht', false); return; }
        loese(rest);
    }
    function ende() {
        log('Ergebnis-Bildschirm nach ' + gespielt + ' Kursen', gespielt === LB.stand.einstellungen.runde && !!LB.q('.ergebnis .knopf.los'));
        LB.speicher.ereignisse().then(function (ev) {
            function n(typ, f) { return ev.filter(function (e) { return e.typ === typ && e.spiel === 'programm' && (!f || f(e)); }).length; }
            var v = ev.filter(function (e) { return e.typ === 'versuch' && e.spiel === 'programm'; }), m = ev.filter(function (e) { return e.typ === 'lesemoment' && e.spiel === 'programm'; });
            log('Auswertung: ' + v.length + ' Versuche (' + n('versuch', function (e) { return !e.ok; }) + ' daneben), ' + m.length + ' Lesemomente (' + n('lesemoment', function (e) { return e.selbst; }) +
                ' allein), Hilfe ' + n('hilfe') + '×, Runde ' + n('runde') + '×',
                v.length === gespielt + 2 && n('versuch', function (e) { return !e.ok; }) === 2 && m.length === gespielt && n('lesemoment', function (e) { return e.selbst; }) === gespielt - 2 &&
                n('hilfe', function (e) { return e.grund === 'fehlgriffe'; }) === 1 && n('hilfe', function (e) { return e.grund === 'wartezeit'; }) === 1 && n('runde', function (e) { return !e.abbruch; }) === 1);
            log('Einträge: ' + m.map(function (e) { return e.item + ' „' + e.ziel + '“'; }).join(', '),
                m.every(function (e) { return /^pg-[a-e]\d+$/.test(e.item) && e.stufe === 'wort' && e.art === 'programm' && e.g && e.g.length; }) &&
                v.every(function (e) { return typeof e.wahl === 'string' && e.wahl.length > 0; }));
            log('Stand: Schwierigkeit ' + JSON.stringify(LB.stand.programm) + ', Lese-Runden ' + LB.stand.zaehler.leseRunden + ', Akku ' + LB.stand.akku, LB.stand.programm && LB.stand.programm.st >= 1 && LB.stand.zaehler.leseRunden === 1);
            log('Skriptfehler: ' + (LB.fehler.length ? LB.fehler.join(' | ') : 'keine'), !LB.fehler.length);
        });
    }

    window.addEventListener('DOMContentLoaded', function () {
        warte(function () { return LB.stand && (LB.q('.pg-karte') || LB.q('.hinweis')); }, function () {
            if (LB.q('.hinweis')) { log('Hinweis für die Eltern statt Spiel (zu wenige Buchstaben)', !LB.spiele.bereit(LB.spiele.hol('programm'))); return; }
            if (P.get('schrift')) {                           /* &schrift=2: grosse Schrift aus dem Elternbereich, Spiel neu aufbauen */
                LB.stand.einstellungen.schrift = parseInt(P.get('schrift'), 10); LB.app.schriftSetzen();
                LB.app.zeige('programm', { id: P.get('id') });
            }
            if (szene === 'voll') { lege(J().kurs.l); return setTimeout(halt, 300); }
            if (szene === 'ziel') {
                lege(J().kurs.l); klick(LB.q('.pg-start'));
                return setTimeout(function () { var t = setInterval(function () { if (LB.q('.pg-kiste.hoch')) { clearInterval(t); setTimeout(halt, 350); } }, 50); }, 300);
            }
            if (szene === 'panne' || szene === 'hilfe') { return ersterKurs(); }
            try { rechne(); } catch (e) { log('Rechnen: ' + e.message, false); }
            setTimeout(ersterKurs, 700);
        }, 6000, 'Spiel erscheint');
    });
})();
