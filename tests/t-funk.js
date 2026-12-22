/* Spieltest "Buchstaben-Funk": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   Aufruf: dev.html?demo=wenig&schirm=funk&mit=js/spiele/funk.js,css/s-funk.css,tests/t-funk.js   (Shot.ps1 -WarteMs 90000)
   Schalter: halt=start | hilfe | panne | fertig  -> dort anhalten (fuer ein Bild dieses Zustands)
             buchst=m.a.l                         -> eigener Buchstabenstand statt demo
   Ablauf: 1. Lesemoment: Senden ohne Sender, Sender waehlen, lange warten (Ansage, Hilfe), loesen.
           2. Lesemoment: zweimal daneben (Rauschen, dann Hilfe), loesen. 3. bis 5.: gleich passend. Dann Ergebnis-Bildschirm. */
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
    function sender() { return qa('.fk-sender'); }
    function zettel() { return q('.fk-ztext').textContent; }
    function passend() { var z = zettel().toLowerCase(); return sender().filter(function (s) { return s.textContent.toLowerCase() === z; }); }
    function daneben() { var z = zettel().toLowerCase(); return sender().filter(function (s) { return s.textContent.toLowerCase() !== z && !s.disabled; }); }
    async function loese() { tippe(passend()[0]); await warte(450); tippe(q('.fk-senden')); await warte(900); }

    /* Was man sieht: Anzahl, Lesbarkeit, Groessen, nichts ausserhalb, genau ein passender Sender */
    function schau(nr) {
        var z = zettel(), s = sender(), ok = true, klein = 999, eng = 999, iw = window.innerWidth, ih = window.innerHeight, texte = [];
        var zs = q('.fk-ztext'), zfs = parseFloat(getComputedStyle(zs).fontSize);
        s.forEach(function (b) {
            var r = b.getBoundingClientRect(), sch = b.querySelector('.fk-schild'), fs = parseFloat(getComputedStyle(sch).fontSize), sr = sch.getBoundingClientRect();
            texte.push(sch.textContent);
            if (!LB.lernen.lesbar(sch.textContent)) { ok = false; T(nr + ': nicht lesbar: ' + sch.textContent, false); }
            if (!sch.classList.contains('lesetext')) { ok = false; }
            if (r.left < 0 || r.top < 0 || r.right > iw || r.bottom > ih) { ok = false; T(nr + ': Sender ausserhalb', false); }
            if (sr.left < r.left || sr.right > r.right || sch.scrollWidth > sch.clientWidth + 1) { ok = false; T(nr + ': Schild zu breit: ' + sch.textContent, false); }
            klein = Math.min(klein, fs); eng = Math.min(eng, r.width, r.height);
        });
        var doppelt = texte.filter(function (t, i) { return texte.indexOf(t) !== i; }).length;
        pruef(nr + ': Zettel "' + z + '" (' + zfs + 'px), Sender [' + texte.join(' ') + '] Schrift ' + klein + 'px, Sender min ' + Math.round(eng) + 'px',
            ok && s.length >= 3 && s.length <= 4 && passend().length === 1 && passend()[0].textContent !== z && !doppelt && LB.lernen.lesbar(z) &&
            zs.classList.contains('lesetext') && zfs >= 28 && klein >= 28 && eng >= 56);
    }

    async function lauf() {
        var S = LB.stand, n, i, r, vt, senden, p, f, item;
        if (P.get('buchst')) { S.grapheme.bekannt = P.get('buchst').split('.'); LB.app.zeige('funk'); await warte(300); }
        var sp = LB.spiele.hol('funk'), woerter = LB.inhalt.woerter(LB.lernen.bekannt()).length;
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + ' (das Bild wird danach in voller Groesse neu gezeichnet)');
        pruef('angemeldet: art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp) + ' (' + woerter + ' Woerter lesbar, Stufe ' + LB.lernen.stufe('funk') + ')',
            sp && sp.art === 'lesen' && sp.ab === 0 && LB.spiele.bereit(sp) === (woerter < 12 && LB.inhalt.buchstaben(LB.lernen.bekannt()).length >= 3));
        if (q('.hinweis')) { pruef('zu wenig Stoff (' + S.grapheme.bekannt.join(' ') + '): Hinweis statt Spiel', !LB.spiele.bereit(sp)); return; }
        n = S.einstellungen.runde; senden = q('.fk-senden');
        r = senden.getBoundingClientRect();
        pruef('Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte; Senden-Knopf ' + Math.round(r.width) + 'x' + Math.round(r.height),
            !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && r.height >= 56 && r.bottom <= window.innerHeight);
        halt('start');

        /* ---- 1. Lesemoment: Bedienung, Warten, Hilfe nach Wartezeit ---- */
        schau(1);
        tippe(senden); await warte(200);
        pruef('1: Senden ohne Sender zaehlt nicht', zahl('versuch') === 0);
        f = daneben()[0]; tippe(f); await warte(450);
        q('.fk-zeiger').getAnimations().forEach(function (an) { try { an.finish(); } catch (e) { /* egal */ } });   /* Uebergaenge laufen in der Testzeit nicht mit */
        var zr = q('.fk-zeiger').getBoundingClientRect(), fr = f.getBoundingClientRect(), ab = Math.round(zr.left + zr.width / 2 - fr.left - fr.width / 2);
        pruef('1: Tippen stellt den Zeiger auf den Sender (Abstand ' + ab + 'px)', f.classList.contains('ziel') && Math.abs(ab) < 6);
        tippe(q('.rd-ohr')); await warte(200);
        pruef('1: Ohr-Knopf sagt die Ansage noch einmal', zahl('anleitung', function (d) { return !d.auto; }) === 1 && !!q('.fx-blase'));
        tippe(f); await warte(100);
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        item = letztes('hilfe') && letztes('hilfe').item;
        pruef('1: Ansage von selbst wiederholt (' + zahl('anleitung', function (d) { return d.auto; }) + 'x)', zahl('anleitung', function (d) { return d.auto; }) >= 1);
        pruef('1: Hilfe nach Wartezeit steht in der Auswertung (' + item + ')', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 1);
        pruef('1: der passende Sender leuchtet', qa('.fk-sender.tipp').length === 1 && qa('.fk-sender.tipp')[0] === passend()[0]);
        halt('hilfe');
        await loese();
        pruef('1: Antenne an, Team winkt auf dem Bildschirm', q('.fk-mast').classList.contains('an') && q('.fk-monitor').classList.contains('da') && !!q('.fk-crew svg.rb-wink'));
        r = letztes('lesemoment');
        pruef('1: Lesemoment ' + r.item + ' (' + r.stufe + ', ' + r.art + ') mit Hilfe, 1 Versuch', r.item === item && r.selbst === false && r.hilfe === true && r.versuche === 1 && r.spiel === 'funk' &&
            (r.stufe === 'buchstabe' || r.stufe === 'silbe'));
        halt('fertig');
        await warte(2200);

        /* ---- 2. Lesemoment: zweimal daneben ---- */
        schau(2);
        pruef('2: Bildschirm und Antenne wieder aus', !q('.fk-mast').classList.contains('an') && !q('.fk-monitor').classList.contains('da') && !q('.fk-crew svg'));
        vt = zahl('versuch');
        f = daneben()[0]; tippe(f); await warte(450); tippe(senden); await warte(800);
        r = letztes('versuch');
        pruef('2: daneben gesendet = Versuch ("' + r.wahl + '" statt "' + r.ziel + '"), Rauschen', zahl('versuch') === vt + 1 && r.ok === false && q('.fk-monitor').classList.contains('rauscht'));
        halt('panne');
        pruef('2: waehrend des Rauschens ist Senden gesperrt', (tippe(senden), zahl('versuch') === vt + 1));
        await warte(2700);
        pruef('2: dieser Sender ist aus, noch keine Hilfe', f.disabled && f.classList.contains('leer') && qa('.fk-sender.tipp').length === 0 && !q('.fk-monitor').classList.contains('rauscht'));
        f = daneben()[0]; tippe(f); await warte(450); tippe(senden); await warte(3500);
        pruef('2: zweiter Fehlgriff -> Hilfe (Fehlgriffe)', zahl('versuch') === vt + 2 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe'; }) === 1 &&
            qa('.fk-sender.tipp').length === 1 && qa('.fk-sender.tipp')[0] === passend()[0]);
        await loese();
        r = letztes('lesemoment');
        pruef('2: geloest mit 3 Versuchen, nicht allein', r.versuche === 3 && r.selbst === false);
        await warte(2200);

        /* ---- 3. bis letzter Lesemoment: gleich passend ---- */
        for (i = 3; i <= n; i++) {
            schau(i);
            p = passend()[0].textContent;
            await loese();
            r = letztes('lesemoment');
            pruef(i + ': allein geloest (' + r.item + ', ' + r.stufe + ')', r.selbst === true && r.versuche === 1 && r.ziel.toLowerCase() === p.toLowerCase());
            if (i < n) { await warte(2200); }
        }
        var text = q('#buehne').innerText, items = log.filter(function (e) { return e.typ === 'lesemoment'; }).map(function (e) { return e.d.item; });
        await warte(3000);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis') && r && r.spiel === 'funk' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Eintraege der Runde: ' + items.join(' '), zahl('lesemoment') === n && zahl('versuch') === n + 2);
        pruef('keine verbotenen Woerter', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(text));
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e), false); } });
        }, 600);
    });
})();
