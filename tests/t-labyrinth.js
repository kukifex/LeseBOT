/* Test "Schilder-Labyrinth": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=labyrinth&mit=js/spiele/labyrinth.js,css/s-labyrinth.css,tests/t-labyrinth.js
   Schalter: halt=start|fehl|zu|hilfe|offen|warten  (bleibt dort stehen, fuer ein Bild)
             stufe=buchstabe|silbe|wort             (Lesestufe erzwingen)
             art=bild-wort|wort-bild                (nur diese Richtung ziehen) */
(function () {
    'use strict';
    var LB = window.LB, p = new URLSearchParams(location.search), halt = p.get('halt') || '';
    var letzte = null, ereignisse = [], fehler = 0;

    function log(t, ok) { if (ok === false) { fehler += 1; } LB.testlog(t, ok); }
    /* HALT: alle Uhren anhalten, dann bleibt das Bild stehen (das Spiel selbst bleibt heil und passt sich der Bildgroesse an) */
    var uhren = [], zeitEin = window.setTimeout, zeitImmer = window.setInterval, eingefroren = false;
    window.setTimeout = function () { if (eingefroren) { return 0; } var id = zeitEin.apply(window, arguments); uhren.push(id); return id; };
    window.setInterval = function () { if (eingefroren) { return 0; } var id = zeitImmer.apply(window, arguments); uhren.push(id); return id; };
    function stopp(name) {
        eingefroren = true; uhren.forEach(function (id) { clearTimeout(id); clearInterval(id); });
        log('HALT ' + name);
    }
    function pruef(t, ok) { log(t, !!ok); return !!ok; }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function klick(el) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    function tore() { return LB.qa('.lb-tor'); }
    function richtig() { var i = -1; letzte.optionen.forEach(function (o, k) { if (o.ok) { i = k; } }); return i; }
    function falsche() { var a = []; letzte.optionen.forEach(function (o, k) { if (!o.ok && !tore()[k].disabled) { a.push(k); } }); return a; }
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
    }
    /* Aufgaben und Ereignisse mitlesen */
    var holAufgabe = LB.lernen.aufgabe;
    LB.lernen.aufgabe = function () {
        var a, n = 0, art = p.get('art');
        do { a = holAufgabe.apply(LB.lernen, arguments); n += 1; } while (a && art && a.art !== art && n < 60);
        letzte = a; return a;
    };
    var holEreignis = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { ereignisse.push({ typ: typ, d: d || {} }); return holEreignis.apply(LB.speicher, arguments); };

    /* fuer Bilder: Uebergaenge sofort am Ziel (die Bilduhr laeuft kuenstlich) */
    function ohneBewegung() {
        var s = document.createElement('style');
        s.textContent = '.lb-szene *, .lb-szene *::before { transition: none !important; } .lb-szene.wechsel .lb-blende { animation: none !important; }';
        document.head.appendChild(s);
    }

    async function lauf() {
        var S = LB.stand, sp = LB.spiele.hol('labyrinth'), t, i, f, akku0;
        ohneBewegung();
        pruef('angemeldet: lesen, ab 4, bereit', sp && sp.art === 'lesen' && sp.ab === 4 && sp.bereit() === true);
        if (p.get('stufe')) { S.einstellungen.lesestufe = p.get('stufe'); }
        S.gesehen = {}; akku0 = S.akku;
        LB.app.zeige('labyrinth');
        await warte(700);

        /* Aufbau */
        t = tore();
        pruef('Stufe ' + letzte.stufe + ' / ' + letzte.art + ': ' + t.length + ' Tore', t.length === letzte.optionen.length && t.length >= 3 && t.length <= 4);
        pruef('Zettel zeigt Bild oder Text', LB.q('.lb-zinhalt').textContent.length > 0);
        pruef('Schrift auf Schildern >= 28 px, nichts abgeschnitten', LB.qa('.lb-wort').every(function (w) {
            return parseFloat(getComputedStyle(w).fontSize) >= 28 && w.scrollWidth <= w.clientWidth + 1;
        }));
        pruef('Tore gross genug (>= 56 px)', t.every(function (x) { var r = x.getBoundingClientRect(); return r.width >= 56 && r.height >= 56; }));
        pruef('Tore im Bild', t.every(function (x) { var r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight; }));
        pruef('Ansage gesetzt, ohne Loesung', zahl('anleitung') === 0 && !!LB.q('.rd-ohr'));
        klick(LB.q('.rd-ohr')); await warte(100);
        f = LB.q('.fx-blase .txt');
        pruef('Ohr-Knopf sagt, was zu tun ist: "' + (f ? f.textContent : '') + '"', f && (' ' + f.textContent.toLowerCase().replace(/[^a-zäöüß]+/g, ' ') + ' ').indexOf(' ' + letzte.zielText.toLowerCase() + ' ') < 0 && zahl('anleitung') === 1);
        pruef('Sprechblase verdeckt weder Zettel noch Schilder', blaseFrei('.lb-zinhalt, .lb-schild'));
        pruef('kein verbotenes Wort', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(LB.q('.rd-labyrinth').textContent + (f ? f.textContent : '')));
        if (halt === 'start') { return stopp('start'); }

        /* 1. Lesemoment: ein Fehlgriff, dann richtig */
        i = falsche()[0]; klick(t[i]);
        await warte(900);
        pruef('Fehlgriff: Tor offen, Sackgasse', t[i].classList.contains('offen') && t[i].classList.contains('sack') && LB.q('.lb-fund', t[i]).innerHTML.length > 0);
        f = LB.q('.fx-blase .txt');
        pruef('Panne mit Satz: "' + (f ? f.textContent : '') + '"', !!f && zahl('versuch', function (d) { return d.ok === false; }) === 1);
        if (halt === 'fehl') { return stopp('fehl'); }
        klick(t[richtig()]);
        await warte(300);
        pruef('waehrend der Panne zaehlt kein zweiter Klick', zahl('versuch') === 1);
        await warte(2200);
        pruef('Tor bleibt zu, Roboter wieder an der Kreuzung', t[i].disabled && t[i].classList.contains('zu') && !t[i].classList.contains('offen') && !LB.q('.lb-rob').style.transform);
        pruef('noch keine Hilfe nach einem Fehlgriff', !LB.q('.lb-tor.tipp'));
        if (halt === 'zu') { return stopp('zu'); }
        klick(t[i]); await warte(200);
        pruef('geschlossenes Tor reagiert nicht', zahl('versuch') === 1);
        i = richtig(); klick(t[i]);
        await warte(950);
        pruef('richtiges Tor: offen, Fund sichtbar', t[i].classList.contains('richtig') && LB.q('.lb-fund', t[i]).textContent.length > 0);
        if (halt === 'offen') { return stopp('offen'); }
        await warte(2200);
        pruef('weiter zum 2. Lesemoment', voll() === 1 && tore().length >= 3 && !LB.q('.lb-tor.richtig'));

        /* 2. Lesemoment: zwei Fehlgriffe -> Hilfe, das richtige Tor leuchtet */
        t = tore(); f = falsche();
        klick(t[f[0]]); await warte(3300);
        klick(t[f[1]]); await warte(3300);
        pruef('nach zwei Fehlgriffen leuchtet das richtige Tor', t[richtig()].classList.contains('tipp') && LB.qa('.lb-tor.tipp').length === 1);
        pruef('Hilfe steht in der Auswertung (fehlgriffe)', zahl('hilfe', function (d) { return d.grund === 'fehlgriffe' && d.spiel === 'labyrinth'; }) === 1);
        if (halt === 'hilfe') { return stopp('hilfe'); }
        klick(t[richtig()]); await warte(3200);
        pruef('weiter zum 3. Lesemoment (mit Hilfe geloest)', voll() === 2 && zahl('lesemoment', function (d) { return d.selbst === false; }) === 2);

        /* 3. Lesemoment: langes Warten -> Piko wiederholt, dann Hilfe vom Rahmen */
        S.einstellungen.wiederholNach = 2; S.einstellungen.hilfeNach = 5;
        t = tore(); i = zahl('anleitung', function (d) { return d.auto; });
        await warte(6800);
        pruef('nach Warten: Ansage wiederholt', zahl('anleitung', function (d) { return d.auto; }) > i);
        pruef('nach langem Warten: Hilfe (wartezeit), Tor leuchtet', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 1 && t[richtig()].classList.contains('tipp'));
        S.einstellungen.wiederholNach = 12; S.einstellungen.hilfeNach = 30;
        if (halt === 'warten') { return stopp('warten'); }
        klick(t[richtig()]); await warte(3200);

        /* 4. und 5. Lesemoment: gleich richtig */
        for (i = 0; i < 2; i++) { t = tore(); klick(t[richtig()]); await warte(3300); }
        pruef('Ergebnis-Bildschirm mit Weiter-Knopf', !!LB.q('.ergebnis [data-w]'));
        pruef('Auswertung: 5 Lesemomente, 2 selbst, 8 Versuche', zahl('lesemoment') === 5 && zahl('lesemoment', function (d) { return d.selbst; }) === 2 && zahl('versuch') === 8);
        pruef('Runde gemeldet (n 5, kein Abbruch)', zahl('runde', function (d) { return d.spiel === 'labyrinth' && d.n === 5 && !d.abbruch; }) === 1);
        pruef('Akku geladen', S.akku > akku0 || S.akku === S.einstellungen.akkuMax);
        pruef('keine Skriptfehler', LB.fehler.length === 0);
        log(fehler ? 'ERGEBNIS: ' + fehler + ' FEHLER' : 'ERGEBNIS: alles in Ordnung', !fehler);
    }

    window.addEventListener('load', function () {
        setTimeout(function () { lauf().catch(function (e) { log('Abbruch: ' + (e && e.message), false); }); }, 300);
    });
})();
