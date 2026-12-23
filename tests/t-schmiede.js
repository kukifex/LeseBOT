/* Spieltest "Silben-Schmiede": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=schmiede&mit=js/spiele/schmiede.js,css/s-schmiede.css,tests/t-schmiede.js   (Shot.ps1 -WarteMs 90000)
   Schalter: halt=start | hilfe | schlag | panne | fertig  -> dort anhalten (fuer ein Bild dieses Zustands)
             buchst=m.a.l.o.i.s.e                 -> eigener Buchstabenstand statt demo
   Ablauf: 1. Lesemoment: Hammer ohne Bloecke, Block hin und zurueck, lange warten (Ansage, Hilfe), loesen.
           2. Lesemoment: zweimal daneben (Panne, dann Hilfe), loesen. 3. bis 5.: gleich passend. Dann Ergebnis-Bildschirm. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', log = [];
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
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function zahl(typ, f) { return log.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }
    function letztes(typ) { var l = log.filter(function (e) { return e.typ === typ; }); return l[l.length - 1] ? l[l.length - 1].d : null; }
    function halt(name) {
        if (HALT !== name) { return; }
        T('Halt: ' + name);
        var id = setTimeout(function () {}, 0);
        while (id >= 0) { clearTimeout(id); clearInterval(id); id--; }
        document.getAnimations().forEach(function (an) {
            try { if (an instanceof CSSTransition) { an.finish(); } else { an.currentTime = 350; an.pause(); } } catch (e) { /* egal */ }
        });
        throw { halt: true };
    }
    function wortJetzt() {
        var b = q('.sm-bild').textContent;
        return LB.inhalt.WOERTER.filter(function (w) { return w.bild === b; })[0];
    }
    function aufBank() { return qa('.sm-platz > .sm-block'); }
    function aufAmboss() { return qa('.sm-slot > .sm-block'); }
    function block(text) { var b = aufBank().filter(function (x) { return x.dataset.t === text; })[0]; if (!b) { throw new Error('Block fehlt: ' + text); } return b; }
    async function lege(texte) { for (var i = 0; i < texte.length; i++) { tippe(block(texte[i])); await warte(150); } }
    async function loese(w) { await lege(w.silben); tippe(q('.sm-hau')); await warte(700); }

    /* Was man sieht: Anzahl, Lesbarkeit, Groessen, nichts ausserhalb, keine verbotenen Woerter */
    function schau(nr) {
        var w = wortJetzt(), bl = aufBank(), ok = true, klein = 999, eng = 999, iw = window.innerWidth, ih = window.innerHeight, texte = [];
        if (!w) { pruef(nr + ': Wort zum Bild gefunden', false); return null; }
        bl.forEach(function (b) {
            var r = b.getBoundingClientRect(), fs = parseFloat(getComputedStyle(b.firstChild).fontSize), s = b.firstChild.getBoundingClientRect();
            texte.push(b.dataset.t);
            if (!LB.lernen.lesbar(b.dataset.t)) { ok = false; T(nr + ': nicht lesbar: ' + b.dataset.t, false); }
            if (!b.firstChild.classList.contains('lesetext')) { ok = false; }
            if (r.left < 0 || r.top < 0 || r.right > iw || r.bottom > ih) { ok = false; T(nr + ': Block ausserhalb', false); }
            if (s.left < r.left || s.right > r.right) { ok = false; T(nr + ': Schild breiter als Block: ' + b.dataset.t, false); }
            klein = Math.min(klein, fs); eng = Math.min(eng, r.width, r.height);
        });
        var da = w.silben.every(function (s) { return texte.indexOf(s) >= 0; });
        var zeilen = qa('.sm-platz').map(function (p) { return Math.round(p.getBoundingClientRect().top); }).filter(function (t, i, l) { return l.indexOf(t) === i; }).length;
        if (zeilen !== 1) { ok = false; T(nr + ': Werkbank bricht um (' + zeilen + ' Zeilen)', false); }
        q('.sm-stange').style.transition = 'none';             /* Ruhelage messen: auf einem ausgelasteten Rechner faehrt der Hammer hier noch hoch */
        var kb = q('.sm-kopf').getBoundingClientRect().bottom, st = q('.sm-slot').getBoundingClientRect().top;
        q('.sm-stange').style.transition = '';
        if (st - kb < 8) { ok = false; T(nr + ': Hammer haengt in den Bloecken (' + Math.round(st - kb) + 'px Abstand)', false); }
        var gross = texte.filter(function (t) { return t.charAt(0) !== t.charAt(0).toLowerCase(); }).length;
        pruef(nr + ': ' + w.text + ' [' + texte.join(' ') + '] Schrift ' + klein + 'px, Block min ' + Math.round(eng) + 'px',
            ok && da && bl.length >= 4 && bl.length <= 5 && klein >= 28 && eng >= 56 && gross >= 2 && qa('.sm-slot').length === w.silben.length);
        return w;
    }

    async function lauf() {
        var S = LB.stand, n, w, i, r, vor, hau, vt;
        if (P.get('buchst')) { S.grapheme.bekannt = P.get('buchst').split('.'); LB.app.zeige('schmiede'); await warte(300); }
        var sp = LB.spiele.hol('schmiede');
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + ' (das Bild wird danach in voller Groesse neu gezeichnet)');
        pruef('angemeldet: art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp), sp && sp.art === 'lesen' && sp.ab === 1);
        if (q('.hinweis')) {
            pruef('zu wenig Stoff (' + S.grapheme.bekannt.join(' ') + '): bereit() = false und Hinweis statt Spiel', !LB.spiele.bereit(sp));
            return;
        }
        n = S.einstellungen.runde; hau = q('.sm-hau');
        r = hau.getBoundingClientRect();
        pruef('Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte; Hammer-Knopf ' + Math.round(r.width) + 'x' + Math.round(r.height),
            !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && r.height >= 56 && r.bottom <= window.innerHeight);
        halt('start');

        /* ---- 1. Lesemoment: Bedienung, Warten, Hilfe nach Wartezeit ---- */
        w = schau(1);
        tippe(hau); await warte(200);
        pruef('1: Hammer ohne Bloecke zaehlt nicht', zahl('versuch') === 0);
        var fremd = aufBank().filter(function (b) { return b.dataset.r === '-1'; })[0];
        tippe(fremd); await warte(300);
        pruef('1: Tippen legt den Block auf den Amboss', aufAmboss().length === 1 && aufAmboss()[0] === fremd);
        tippe(fremd); await warte(300);
        pruef('1: Tippen auf dem Amboss legt ihn zurueck', aufAmboss().length === 0 && aufBank().length === qa('.sm-platz').length);
        tippe(q('.rd-ohr')); await warte(200);
        pruef('1: Ohr-Knopf sagt die Ansage noch einmal', zahl('anleitung', function (d) { return !d.auto; }) === 1 && !!q('.fx-blase'));
        tippe(fremd); await warte(100);                 /* ein unpassender Block liegt, dann lange nichts */
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        pruef('1: Ansage von selbst wiederholt (' + zahl('anleitung', function (d) { return d.auto; }) + 'x)', zahl('anleitung', function (d) { return d.auto; }) >= 1);
        pruef('1: Hilfe nach Wartezeit steht in der Auswertung', zahl('hilfe', function (d) { return d.grund === 'wartezeit' && d.item === w.id; }) === 1);
        var tipp = qa('.sm-block.tipp');
        pruef('1: passende Bloecke leuchten der Reihe nach (' + tipp.map(function (b) { return b.dataset.nr + '=' + b.dataset.t; }).join(' ') + '), unpassender ist zurueck',
            tipp.length === w.silben.length && tipp.every(function (b) { return w.silben[b.dataset.nr - 1] === b.dataset.t; }) && aufAmboss().length === 0);
        halt('hilfe');
        if (HALT === 'schlag') { q('.sm-stange').style.transition = 'none'; }      /* Bild: der Hammer liegt auf den Bloecken */
        await lege(w.silben); tippe(hau);
        /* wohin faehrt der Hammer? (Uebergaenge laufen in der Testzeit nicht mit, deshalb rechnen statt messen) */
        var hub = parseFloat(getComputedStyle(q('.sm-fall')).getPropertyValue('--hub')), unten = q('.sm-fall').getBoundingClientRect().top + hub + q('.sm-kopf').offsetHeight;
        var oben = q('.sm-slot').getBoundingClientRect().top;
        pruef('1: Hammer faellt bis auf die Bloecke (' + Math.round(unten - oben) + 'px unter der Oberkante)', unten - oben >= 0 && unten - oben <= 14);
        await warte(120); halt('schlag');
        await warte(600);
        pruef('1: geschweisst: "' + (q('.sm-wort') ? q('.sm-wort').textContent : '?') + '" ' + q('.sm-ding').textContent,
            q('.sm-wort') && q('.sm-wort').textContent === w.text && q('.sm-wort').classList.contains('lesetext') && q('.sm-ding.da').textContent === w.bild);
        r = letztes('lesemoment');
        pruef('1: Lesemoment mit Hilfe, 1 Schlag', r && r.item === w.id && r.selbst === false && r.hilfe === true && r.versuche === 1 && r.stufe === 'silbe' && r.spiel === 'schmiede');
        halt('fertig');
        await warte(2400);

        /* ---- 2. Lesemoment: zweimal daneben ---- */
        vor = w; w = schau(2);
        pruef('2: neues Wort', w.id !== vor.id);
        vt = zahl('versuch');
        await lege(w.silben.slice().reverse()); tippe(hau); await warte(500);
        r = letztes('versuch');
        pruef('2: verdreht gehaemmert = Versuch daneben ("' + r.wahl + '"), Rauch', zahl('versuch') === vt + 1 && r.ok === false && r.ziel === w.text && !!q('.sm-rauch.puff'));
        halt('panne');
        pruef('2: waehrend der Panne ist der Hammer gesperrt', (tippe(hau), zahl('versuch') === vt + 1));
        await warte(2600);
        pruef('2: Bloecke sind zurueck, noch keine Hilfe', aufAmboss().length === 0 && qa('.sm-block.tipp').length === 0);
        fremd = aufBank().filter(function (b) { return b.dataset.r === '-1'; })[0];
        tippe(fremd); await warte(150);
        await lege(w.silben.slice(1)); tippe(hau); await warte(3200);
        pruef('2: zweiter Fehlschlag -> Hilfe (Fehlgriffe)', zahl('versuch') === vt + 2 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe' && d.item === w.id; }) === 1 &&
            qa('.sm-block.tipp').length === w.silben.length);
        await loese(w);
        r = letztes('lesemoment');
        pruef('2: geloest mit 3 Schlaegen, nicht allein', r.item === w.id && r.versuche === 3 && r.selbst === false && q('.sm-wort').textContent === w.text);
        await warte(2400);

        /* ---- 3. bis letzter Lesemoment: gleich passend ---- */
        for (i = 3; i <= n; i++) {
            w = schau(i);
            await loese(w);
            r = letztes('lesemoment');
            pruef(i + ': allein geloest', r.item === w.id && r.selbst === true && r.versuche === 1);
            if (i < n) { await warte(2400); }
        }
        var text = q('#buehne').innerText;
        await warte(3000);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis') && r && r.spiel === 'schmiede' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Zellen: ' + zahl('lesemoment') + ' Lesemomente, ' + zahl('versuch') + ' Schlaege', zahl('lesemoment') === n && zahl('versuch') === n + 2);
        pruef('keine verbotenen Woerter', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(text));
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e), false); } });
        }, 600);
    });
})();
