/* Test "Funk-Check" (js/mod/check.js): Rechnung mit gespielten Kindern, Uebernahme, Faelligkeit, neues Zeichen, dann ein ganzer Lauf und der Startbildschirm.
   Aufruf: Test-Spiele.ps1 -Nur check   (dev.html?demo=1&check=1&schirm=hangar&mit=tests/t-check.js) */
(function () {
    'use strict';
    var LB = window.LB;
    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); return !!ok; }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function tippe(el) { if (!el) { throw new Error('Element fehlt'); } el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(100); t += 100; } return fn(); }
    function I() { return LB.spiele.hol('check').intern; }

    function stoff() {
        var A = LB.spiele.hol('anlaut').intern, fehlt = [], falsch = [], T1 = I().testbar(), wenig = [], falle = [], doppelt = [], i, t;
        Object.keys(I().BILDER).forEach(function (z) {
            I().BILDER[z].split(' ').forEach(function (w) { if (!I().bilder(z).some(function (x) { return x.text === w; })) { fehlt.push(w); } });
            I().bilder(z).forEach(function (w) { if (A.anlautVon(w.text) !== z) { falsch.push(z + ':' + w.text); } });
        });
        pruef('Bilder: ' + T1.length + ' pruefbare Zeichen [' + T1.join(' ') + '], alle Woerter vorhanden' + (fehlt.length ? ' – FEHLT ' + fehlt : ''), !fehlt.length && T1.length >= 26);
        pruef('jedes Wort faengt mit seinem Zeichen an' + (falsch.length ? ' – NICHT ' + falsch : ''), !falsch.length);
        T1.forEach(function (z) {
            for (i = 0; i < 30; i++) {
                t = I().tasten(z);
                if (t.length !== 4) { wenig.push(z); }
                if (t.some(function (d, k) { return t.indexOf(d) !== k; }) || t.filter(function (d) { return d === z; }).length !== 1) { doppelt.push(z); }
                if (t.some(function (d) { return d !== z && (A.passtNicht(z, d, 'an') || A.paar(A.NAH, z, d)); })) { falle.push(z + '/' + t); }
            }
        });
        pruef('Tasten: immer vier verschiedene, eine passende, keine Fallen' + (wenig.concat(doppelt, falle).slice(0, 4).join(' ')), !wenig.length && !doppelt.length && !falle.length);
        falsch = LB.inhalt.WOERTER.filter(function (w) {
            var g = {}, s = I().stuecke(w.text); s.forEach(function (x) { x.g.forEach(function (y) { g[y] = 1; }); });
            return Object.keys(g).sort().join() !== w.g.slice().sort().join() || s.map(function (x) { return x.t; }).join('') !== w.text;
        });
        pruef('Zerlegen wie der Buchstabenfilter, bei allen ' + LB.inhalt.WOERTER.length + ' Woertern' + (falsch.length ? ' – NICHT ' + falsch.slice(0, 5).map(function (w) { return w.text; }) : ''), !falsch.length);
        pruef('Hervorheben: ' + I().markiert('Biene', 'ie') + ' ' + I().markiert('Tasse', 'dd') + ' ' + I().markiert('Bahn', 'dh') + ' ' + I().markiert('Wolf', 'f'),
            I().markiert('Biene', 'ie') === 'B<b>ie</b>ne' && I().markiert('Tasse', 'dd') === 'Ta<b>ss</b>e' && I().markiert('Bahn', 'dh') === 'B<b>ah</b>n' && I().markiert('Wolf', 'f') === 'Wol<b>f</b>');
        falsch = LB.inhalt.alleZeichen().filter(function (z) { return I().beispiele(z).length < 2; });
        T('Zeichen mit weniger als zwei Beispielbildern (werden nie von selbst eingefuehrt): ' + (falsch.join(' ') || 'keins'));
    }
    /* Kind: kennt die Menge K, vertippt sich zu 5 %; Unbekanntes: halb "weiss ich nicht", halb geraten (1 aus 4) */
    function kind(K, rnd, raten) {
        return function (z) {
            if (K.indexOf(z) >= 0) { return rnd() < 0.95 ? 'ja' : 'nein'; }
            if (rnd() >= raten) { return 'weissnicht'; }
            return rnd() < 0.25 ? 'ja' : 'nein';
        };
    }
    function lauf(K, o, raten, seed) {
        var rnd = LB.zufall(seed), P = I().pruefung({ kand: o.kand, kenn: o.kenn, max: o.max, rnd: rnd }), c = kind(K, rnd, raten), f, letzte = '', dop = 0, reihe = 0, maxReihe = 0, w;
        while ((f = P.naechste())) { if (f.z === letzte && !(o.kand.length === 1)) { dop += 1; } letzte = f.z; w = c(f.z); reihe = w === 'ja' ? 0 : reihe + 1; maxReihe = Math.max(maxReihe, reihe); P.antwort(f, w); }
        f = P.ergebnis(); f.dop = dop; f.maxReihe = maxReihe; return f;
    }
    function rechnung() {
        var T1 = I().testbar(), faelle = { 'fuenf Zeichen': T1.slice(0, 5), 'zwoelf Zeichen': T1.slice(0, 12), 'zwanzig, andere Reihenfolge': T1.slice(0, 24).filter(function (z) { return ['p', 'h', 'e', 'ei'].indexOf(z) < 0; }), alle: T1, keins: [] };
        Object.keys(faelle).forEach(function (n) {
            var K = faelle[n], N = 200, i, e, sumN = 0, gefunden = 0, falsch = 0, dop = 0, laengste = 0;
            for (i = 0; i < N; i++) {
                e = lauf(K, { kand: T1, max: 40 }, 0.5, 1000 + i); sumN += e.n; dop += e.dop; laengste = Math.max(laengste, e.n);
                gefunden += e.ja.filter(function (z) { return K.indexOf(z) >= 0; }).length; falsch += e.ja.filter(function (z) { return K.indexOf(z) < 0; }).length;
            }
            pruef('200 Kinder "' + n + '": im Schnitt ' + (sumN / N).toFixed(1) + ' Bilder (hoechstens ' + laengste + '), gefunden ' + (K.length ? (gefunden / N).toFixed(1) + ' von ' + K.length : '–') + ', faelschlich ' + (falsch / N).toFixed(2),
                laengste <= 40 && falsch / N <= 0.8 && (!K.length || gefunden / N >= K.length * (n === 'alle' ? 0.9 : 0.85)));
        });
        var wieder = lauf(T1.slice(0, 12), { kand: T1.slice(10), kenn: T1.slice(0, 10), max: 20 }, 0.5, 7);
        pruef('spaeterer Lauf: ' + wieder.n + ' Bilder, dazu ' + wieder.ja.join(' '), wieder.n <= 20 && wieder.ja.indexOf(T1[10]) >= 0);
    }
    function uebernahme() {
        var S = LB.stand, k = I().stand(), G = S.grapheme, neu;
        G.bekannt = I().START.slice(); G.fokus = [];
        neu = I().uebernimm({ ja: ['m', 'a', 'e'], nein: ['o'], offen: [], n: 9 }, true);
        pruef('erster Lauf, nur drei gekonnt: aufgefuellt mit den Startzeichen → ' + G.bekannt.join(' '), ['m', 'a', 'l', 'o', 'i', 'e'].every(function (z) { return G.bekannt.indexOf(z) >= 0; }) && G.bekannt.length === 6);
        neu = I().uebernimm({ ja: ['m', 'a', 'l', 's', 'e', 't'], nein: ['o'], offen: [], n: 9 }, true);
        pruef('erster Lauf, sechs gekonnt: ersetzt den vorlaeufigen Stand → ' + G.bekannt.join(' '), G.bekannt.slice().sort().join('') === 'aelmst');
        neu = I().uebernimm({ ja: ['n'], nein: ['r'], offen: [], n: 9 }, false);
        pruef('spaeterer Lauf: nur dazu (neu ' + neu.join(' ') + ')', neu.join() === 'n' && G.bekannt.length === 7 && k.neu[k.neu.length - 1].z === 'n');
        pruef('naechster Lauf fragt zuerst nie gefragte, zuletzt verfehlte hinten', I().kandidaten(false).slice(-1)[0] === 'r' || I().kandidaten(false).indexOf('r') > 5);
        /* Faelligkeit */
        k.erst = false; k.angebotenAm = ''; k.zuletzt = 0; S.zaehler.leseRunden = 0; pruef('frisch, noch keine Runde: nicht faellig', !I().faellig());
        S.zaehler.leseRunden = 3; pruef('nach Runden: faellig', I().faellig());
        k.angebotenAm = LB.tag(); pruef('heute schon angeboten: nicht noch einmal', !I().faellig()); k.angebotenAm = '';
        k.zuletzt = LB.jetzt() - 3 * 86400000; pruef('vor drei Tagen gelaufen: noch nicht', !I().faellig());
        k.zuletzt = LB.jetzt() - 8 * 86400000; pruef('vor acht Tagen: wieder', I().faellig());
        k.auto = false; pruef('abgeschaltet: nie', !I().faellig()); k.auto = true; k.zuletzt = LB.jetzt();
        /* neues Zeichen */
        k.neu = []; k.runden = 5; k.neuTag = LB.jetzt() - 3 * 86400000; k.v = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1];
        neu = I().reif();
        pruef('laeuft gut: neues Zeichen "' + neu + '" aus der ersten Gruppe', !!neu && I().ORDER.slice(0, 15).indexOf(neu) >= 0 && G.bekannt.indexOf(neu) < 0);
        k.v = [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1]; pruef('laeuft holprig: keins', !I().reif()); k.v = k.v.map(function () { return 1; });
        k.neuTag = LB.jetzt() - 86400000; pruef('gestern erst eins bekommen: keins', !I().reif()); k.neuTag = LB.jetzt() - 3 * 86400000;
        k.runden = 2; pruef('zu wenige Runden: keins', !I().reif()); k.runden = 5;
        G.fokus = ['m']; I().baueEin(neu);
        pruef('eingebaut: bekannt, im Fokus, Fokus der Eltern bleibt (' + G.fokus.join(' ') + ')', G.bekannt.indexOf(neu) >= 0 && G.fokus.join() === 'm,' + neu);
        k.runden = 9; k.neuTag = LB.jetzt() - 9 * 86400000; k.neuOk = 2; pruef('letztes neues Zeichen sitzt noch nicht: warten', !I().reif()); k.neuOk = 5; pruef('sitzt: weiter', !!I().reif());
        G.bekannt = LB.inhalt.alleZeichen(); pruef('alles bekannt: kein Zeichen, kein Lauf', !I().reif() && (k.zuletzt = 0, !I().faellig()));
        /* Weg bis zu allen Zeichen: jedes Mal eins, keins doppelt, haengt nie */
        var folge = [], z, n = 0; G.bekannt = I().START.slice(); G.fokus = [];
        while ((z = I().naechstesZeichen()) && n++ < 60) { folge.push(z); G.bekannt.push(z); }
        pruef('Reihenfolge von selbst (' + folge.length + '): ' + folge.join(' '), folge.length >= 30 && folge.every(function (x, i) { return folge.indexOf(x) === i; }));
        G.bekannt = I().START.slice(); G.fokus = [];
    }
    /* Von Hand angekreuzte Buchstaben gewinnen: einmaliges Aufraeumen alter Staende und jede Aenderung an der Tafel */
    function handregel() {
        var S = LB.stand, G = S.grapheme, alt = JSON.stringify([S.check, S.grapheme]), k, zurueck;
        function setze(bekannt, neu, mehr) {
            S.check = { auto: true, neu: neu.map(function (z) { return { z: z, t: LB.jetzt(), woher: 'auto' }; }) };
            Object.keys(mehr || {}).forEach(function (x) { S.check[x] = mehr[x]; });
            G.bekannt = bekannt.slice(); G.eingerichtet = true; G.fokus = neu.slice(0, 1);
            return LB.check.stand();
        }
        k = setze(['m', 'a', 'l', 'o', 'i', 'e', 's', 't', 'r', 'n'], ['r', 'n']);
        pruef('alter Stand mit Handauswahl: selbst Dazugekommenes ist weg (' + G.bekannt.join(' ') + ')', G.bekannt.join('') === 'maloiest');
        pruef('Automatik ist danach aus, die Eltern sehen was entfernt wurde', k.auto === false && k.entfernt.join() === 'r,n' && !G.fokus.length);
        G.bekannt.push('r'); LB.check.stand();
        pruef('laeuft nur ein einziges Mal', G.bekannt.indexOf('r') >= 0);
        k = setze(I().START, []); pruef('nur die Startzeichen: Automatik bleibt an', k.auto === true && G.bekannt.length === I().START.length);
        k = setze(['m', 'a', 'l', 'o', 'i', 'e', 's', 't', 'r'], ['r'], { erst: true }); pruef('"Das Spiel findet es heraus": nichts wird entfernt', k.auto === true && G.bekannt.length === 9);
        LB.check.vonHand(); pruef('Eltern tippen die Tafel an: Automatik aus', LB.check.stand().auto === false);
        zurueck = JSON.parse(alt); S.check = zurueck[0]; S.grapheme = zurueck[1];
    }
    async function start() {
        var S = LB.stand, k = I().stand();
        S.grapheme = { bekannt: [], eingerichtet: false, fokus: [] }; S.zaehler.leseRunden = 0; k.erst = false; k.angebotenAm = ''; k.zuletzt = 0; k.neu = []; S.bauplan = S.bauplan || null;
        LB.app.neuStart(); await warte(300);
        pruef('allererster Start zeigt die Eltern-Wahl', LB.app.aktuell() === 'start' && qa('.fc-wahl button').length === 2);
        tippe(q('[data-w="hand"]')); await warte(200);
        pruef('"Selbst ankreuzen" fuehrt zur Tafel', LB.app.aktuell() === 'eltern' && !!q('[data-z="m"]'));
        LB.app.neuStart(); await warte(200);
        S.gesehen.intro = 1; S.zeigen = [];
        tippe(q('[data-w="spiel"]')); await warte(800);
        if (LB.app.aktuell() === 'wahl') { S.bauplan = null; LB.app.weiter({ ohneWahl: true }); await warte(500); }
        pruef('"Das Spiel findet es heraus" fuehrt zum Funk-Check (' + LB.app.aktuell() + ')', LB.app.aktuell() === 'check' && S.grapheme.eingerichtet);
    }
    async function spiele() {
        var S = LB.stand, K = I().testbar().slice(0, 9), n = 0, j, t, vorher = S.zaehler.leseRunden, akku = S.akku, bad = [], w, r;
        S.akku = 0;
        while (n < 60 && LB.app.aktuell() === 'check' && q('.fc-spiel')) {
            await bis(function () { j = LB.check.jetzt(); return !j || !j.zu; }, 6000);
            j = LB.check.jetzt(); if (!j) { break; }
            w = qa('.fc-taste');
            w.forEach(function (x) { r = x.getBoundingClientRect(); t = x.querySelector('span').getBoundingClientRect(); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || t.width > r.width || r.width < 88 || r.height < 88) { bad.push(x.textContent); } });
            if (K.indexOf(j.q.z) >= 0) { tippe(w.filter(function (x) { return x.dataset.t === j.q.z; })[0]); } else { tippe(q('.fc-weiss')); }
            n += 1; await warte(120);
            if (n === 3) { tippe(q('.fc-weiss')); await warte(50); if (LB.check.jetzt() && LB.check.jetzt().n !== 3) { pruef('Doppeltipp zaehlt nicht', false); } }
        }
        pruef('Tasten gross genug und im Bild' + (bad.length ? ' – NICHT ' + bad.slice(0, 5) : ''), !bad.length);
        await bis(function () { return q('.fc-ende'); }, 4000);
        pruef('Lauf mit ' + n + ' Bildern zu Ende, Funk-Code: ' + S.grapheme.bekannt.join(' '), !!q('.fc-ende') && S.grapheme.bekannt.slice().sort().join() === K.slice().sort().join());
        pruef('zaehlt als Lese-Runde, Akku +1', S.zaehler.leseRunden === vorher + 1 && S.akku === 1);
        tippe(q('.fc-ende .knopf')); await warte(400);
        pruef('danach der gewohnte Abschluss', !!q('.ergebnis') && !!q('[data-w]'));
        tippe(q('[data-w]')); await warte(600);
        pruef('dann der Hangar, kein zweiter Check (' + LB.app.aktuell() + ')', LB.app.aktuell() === 'hangar');
        LB.app.zeige('eltern', { test: true, id: 'buchstaben' }); await warte(300);
        pruef('Elternbereich: Schalter, Knopf und Liste', !!q('[data-checkauto]') && !!q('[data-check]') && /Zuletzt dazugekommen/.test(q('.el-inhalt').textContent));
        q('[data-checkauto]').checked = false; q('[data-checkauto]').dispatchEvent(new Event('change', { bubbles: true })); pruef('Schalter aus', I().stand().auto === false); I().stand().auto = true;
        LB.app.zeige('zeichen', { z: 'g' }); await warte(300);
        tippe(q('.fc-ein')); await warte(100); pruef('Einbauen erst nach den drei Bildern', S.grapheme.bekannt.indexOf('g') < 0);
        qa('.fc-karte').forEach(tippe); tippe(q('.fc-ein')); await warte(1900);
        pruef('neues Zeichen eingebaut, weiter zum Hangar', S.grapheme.bekannt.indexOf('g') >= 0 && LB.app.aktuell() === 'hangar');
    }
    window.addEventListener('load', function () {
        setTimeout(async function () {
            try { stoff(); rechnung(); uebernahme(); handregel(); await start(); await spiele(); pruef('keine Programmfehler ' + LB.fehler.join(' | '), !LB.fehler.length); T('ZU ENDE'); }
            catch (e) { T('ABBRUCH ' + e.message + ' ' + String(e.stack).split('\n')[1], false); }
        }, 700);
    });
})();
