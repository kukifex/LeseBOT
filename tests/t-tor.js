/* Test "Passwort-Tor": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   dev.html?demo=1&schirm=tor&mit=js/spiele/tor.js,css/s-tor.css,tests/t-tor.js
   &halt=fehl | tipp | offen | zieh | finale | sieg  haelt an dieser Stelle an (alle Zeitgeber werden geloescht) – fuer ein Bild dieses Zustands. */
(function () {
    'use strict';
    var LB = window.LB, halt = new URLSearchParams(location.search).get('halt') || '';
    var letzte = null, R = null, zeitgeber = [], takte = [];
    var st0 = window.setTimeout, si0 = window.setInterval;
    window.setTimeout = function () { var id = st0.apply(window, arguments); zeitgeber.push(id); return id; };
    window.setInterval = function () { var id = si0.apply(window, arguments); takte.push(id); return id; };

    var aufgabe0 = LB.lernen.aufgabe, neu0 = LB.runde.neu;
    LB.lernen.aufgabe = function () { letzte = aufgabe0.apply(LB.lernen, arguments); return letzte; };
    LB.runde.neu = function () { R = neu0.apply(LB.runde, arguments); return R; };

    function log(t, ok) { LB.testlog(t, ok); }
    /* ein Tipp wie vom Finger: Zeiger runter, Zeiger hoch, Klick (der Rahmen misst die Wartezeit am Zeiger) */
    function klick(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function warte(ms) { return new Promise(function (r) { st0(r, ms); }); }
    function bis(fn, max) {
        return new Promise(function (r) {
            var t = 0;
            (function schau() { if (fn()) { return r(true); } t += 100; if (t > max) { return r(false); } st0(schau, 100); })();
        });
    }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function zeiger(el, typ, x, y) { el.dispatchEvent(new PointerEvent(typ, { bubbles: true, pointerId: 7, clientX: x, clientY: y })); }
    /* Bild eines Zustands: nichts laeuft mehr weiter, Bewegungen stehen am Ende (der Abflug in der Mitte) */
    function stopp(name) {
        zeitgeber.forEach(clearTimeout); takte.forEach(clearInterval);
        document.getAnimations().forEach(function (an) {
            var n = an.animationName || '';
            try {
                if (n === 'to-flitz' || n === 'to-kreisel' || n === 'to-spur') { an.pause(); an.currentTime = 620; }
                else if (n === 'konfetti') { an.pause(); an.currentTime = 900; }
                else if (n === 'funke') { an.pause(); an.currentTime = 300; }
                else { an.finish(); }
            } catch (e) { try { an.pause(); an.currentTime = 200; } catch (e2) { /* egal */ } }
        });
        log('HALT ' + name);
        var d = document.getElementById('testlog');     /* Protokoll klein in die Ecke, damit das Bild frei ist */
        if (d) { d.style.top = 'auto'; d.style.bottom = '0'; d.style.right = 'auto'; d.style.left = '0'; d.style.font = '9px/1.1 Consolas,monospace'; d.style.maxWidth = '24%'; }
    }
    function richtig() { var i = -1; letzte.optionen.forEach(function (o, n) { if (o.ok) { i = n; } }); return i; }
    function falsche() { var l = []; letzte.optionen.forEach(function (o, n) { if (!o.ok) { l.push(n); } }); return l; }
    function taste(n) { return qa('.to-key')[n]; }
    function ereignisse(typ) { return LB.speicher.ereignisse().then(function (ev) { return ev.filter(function (e) { return e.typ === typ && (e.spiel === 'tor' || typ === 'gebiet'); }); }); }

    async function lauf() {
        if (!(await bis(function () { return LB.stand && q('.rd-tor .to-key'); }, 8000))) { return log('Spiel startet nicht', false); }
        var S = LB.stand, g = LB.kampagne.aktuell(), geb0 = S.kampagne.gebiet, ev, f, k, r, l, n, i;
        if (halt === 'start') {                           /* erster Start, wie er ohne Test aussieht: Ketten ausgemessen? */
            await warte(1500);
            qa('.to-ketten i').forEach(function (x, nr) { log('Kette ' + nr + ': top ' + x.style.top + ' breit ' + x.style.width + ' ' + x.style.transform); });
            log('Tor innen ' + q('.to-innen').clientWidth + ' x ' + q('.to-innen').clientHeight + ', Fenster ' + window.innerWidth + ' x ' + window.innerHeight);
            return stopp('start');
        }
        S.kampagne.mission = g.missionen;                 /* das Tor ist offen */
        S.einstellungen.wiederholNach = 3; S.einstellungen.hilfeNach = 6;
        log('Tor offen (' + g.n + ')', LB.kampagne.torOffen());
        LB.app.zeige('tor');
        await warte(400);
        n = R.n;
        log(qa('.to-klein').length + ' Schlösser für ' + n + ' Lesemomente', qa('.to-klein').length === n);
        log('4 Schlüssel, Art ' + letzte.art + ' / ' + letzte.stufe, qa('.to-key').length === letzte.optionen.length);
        var klein = Math.min.apply(null, qa('.to-key').map(function (x) { var b = x.getBoundingClientRect(); return Math.min(b.width, b.height); }));
        log('kleinstes Tippziel ' + Math.round(klein) + ' px', klein >= 56);
        var schrift = Math.min.apply(null, qa('.to-kt.text, .to-ainhalt.text').map(function (x) { return parseFloat(getComputedStyle(x).fontSize); }).concat([99]));
        log('kleinste Leseschrift ' + Math.round(schrift) + ' px', schrift >= 28);

        /* Schloss 1: zweimal daneben, dann leuchtet der passende Schluessel, dann passt es */
        f = falsche();
        klick(taste(f[0]));
        await warte(700);
        ev = await ereignisse('versuch');
        log('Fehlgriff mitgeschrieben', ev.length === 1 && ev[0].ok === false);
        log('Krakel kichert', q('.to-krakel').classList.contains('kichert') && !q('.to-spruch').hidden);
        if (halt === 'fehl') { return stopp('fehl'); }
        await warte(2500);
        log('falscher Schlüssel ist verbogen und gesperrt', taste(f[0]).classList.contains('krumm') && taste(f[0]).disabled);
        log('noch kein Leuchten nach einem Fehlgriff', !q('.to-key.tipp'));
        klick(taste(f[0]));                                /* gesperrter Schluessel: nichts passiert */
        await warte(600);
        ev = await ereignisse('versuch');
        log('gesperrter Schlüssel zählt nicht', ev.length === 1);
        klick(taste(f[1]));
        await warte(3300);
        log('Hilfe nach zwei Fehlgriffen: der passende leuchtet', taste(richtig()).classList.contains('tipp') && qa('.to-key.tipp').length === 1);
        if (halt === 'tipp') { return stopp('tipp'); }
        klick(taste(richtig()));
        await warte(1500);
        log('Schloss springt auf', q('.to-gschloss').classList.contains('offen') && qa('.to-klein.offen').length === 1);
        log('Krakel wird nervös (n1) und sagt etwas', q('.to-krakel').classList.contains('n1') && !q('.to-spruch').hidden);
        if (halt === 'offen') { return stopp('offen'); }
        await warte(2000);
        log('Fortschritt 1, nächstes Schloss', qa('.rd-fort i.voll').length === 1 && qa('.to-klein.dran').length === 1 && !q('.to-gschloss').classList.contains('offen'));

        /* Schloss 2: nichts tun – erst wiederholt Piko die Ansage, dann zeigt das Spiel den Schluessel */
        await warte(7500);
        ev = await LB.speicher.ereignisse();
        log('Ansage von selbst wiederholt', ev.some(function (e) { return e.typ === 'anleitung' && e.spiel === 'tor' && e.auto; }));
        log('Hilfe nach Warten', ev.some(function (e) { return e.typ === 'hilfe' && e.spiel === 'tor' && e.grund === 'wartezeit'; }) && taste(richtig()).classList.contains('tipp'));
        klick(taste(richtig()));
        await warte(3600);
        log('Fortschritt 2', qa('.rd-fort i.voll').length === 2);

        /* Schloss 3: ziehen. Erst daneben loslassen (zaehlt nicht), dann ueber dem Schloss */
        k = taste(richtig()); r = k.getBoundingClientRect(); l = q('.to-loch i').getBoundingClientRect();
        ev = await ereignisse('versuch'); i = ev.length;
        zeiger(k, 'pointerdown', r.left + 30, r.top + 30);
        zeiger(k, 'pointermove', r.left + 90, r.top - 20);
        log('Schlüssel folgt dem Finger', k.classList.contains('zieh') && /translate/.test(k.style.transform));
        zeiger(k, 'pointerup', r.left + 90, r.top - 20);
        klick(k);                                          /* der Klick nach dem Ziehen darf nichts ausloesen */
        await warte(300);
        ev = await ereignisse('versuch');
        log('daneben losgelassen: Schlüssel zurück, kein Versuch', ev.length === i && !k.style.transform);
        await warte(500);
        zeiger(k, 'pointerdown', r.left + 30, r.top + 30);
        zeiger(k, 'pointermove', l.left + 10, l.top + 60);
        if (halt === 'zieh') { return stopp('zieh'); }
        log('Schloss zeigt: hier loslassen', q('.to-gross').classList.contains('ziel'));
        zeiger(k, 'pointerup', l.left + 10, l.top + 10);
        await warte(1000);
        log('gezogener Schlüssel öffnet das Schloss', q('.to-gschloss').classList.contains('offen') && qa('.to-klein.offen').length === 3);
        await warte(2700);

        /* uebrige Schloesser bis auf das letzte */
        while (R.nr < n - 1) { klick(taste(richtig())); await warte(3600); }
        log('vor dem letzten Schloss: Krakel n' + (q('.to-krakel').className.match(/n(\d)/) || [])[1], qa('.rd-fort i.voll').length === n - 1);

        /* letztes Schloss: Finale im Feld, erst danach der letzte Lesemoment */
        klick(taste(richtig()));
        await warte(1900);
        ev = await ereignisse('lesemoment');
        log('Tor schwingt auf, Lesemoment noch nicht gemeldet', q('.to-szene').classList.contains('auf') && q('.to-szene').classList.contains('los') && ev.length === n - 1);
        await warte(800);
        log('Krakel flitzt davon', q('.to-krakel').classList.contains('flitzt'));
        if (halt === 'finale') { return stopp('finale'); }
        if (!(await bis(function () { return q('.ergebnis'); }, 9000))) { return log('kein Ergebnisbild', false); }
        ev = await ereignisse('lesemoment');
        log('Ergebnisbild, ' + ev.length + ' Lesemomente', ev.length === n);
        log('selbst gelöst ' + ev.filter(function (e) { return e.selbst; }).length + ' von ' + n + ' (erwartet ' + (n - 2) + ')', ev.filter(function (e) { return e.selbst; }).length === n - 2);
        ev = await ereignisse('runde');
        log('Runde mitgeschrieben', ev.length === 1 && ev[0].n === n && !ev[0].abbruch);
        log('Gebiet ' + geb0 + ' → ' + S.kampagne.gebiet + ', Feier: ' + S.kampagne.feier, S.kampagne.gebiet === geb0 + 1 && S.kampagne.feier === g.id && S.kampagne.mission === 0);
        if (halt === 'ergebnis') { return stopp('ergebnis'); }
        klick(q('.ergebnis [data-w]'));
        await warte(300);
        log('danach Siegesfeier', LB.app.aktuell() === 'sieg');
        log('FERTIG – Fehler im Skript: ' + LB.fehler.length, LB.fehler.length === 0);
    }
    window.addEventListener('DOMContentLoaded', function () { lauf().catch(function (e) { log('Test abgebrochen: ' + (e && e.message), false); }); });
})();
