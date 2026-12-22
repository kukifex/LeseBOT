/* Spieltest "Anlaut-Radar": prueft den Stoff (Woerter, Zeichen, Tasten) und spielt eine ganze Runde mit kuenstlichen Klicks; meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=anlaut&mit=js/spiele/anlaut.js,css/s-anlaut.css,tests/t-anlaut.js   (Shot.ps1 -WarteMs 90000; der Lauf braucht
           etwa 60 s Testzeit – die letzte Zeile "ZU ENDE" muss im Bild stehen)
           demo=wenig (m a l o i) muss genauso durchlaufen und nur diese Zeichen anbieten.
   Schalter: halt=start | hilfe | fest | panne | ende  -> dort anhalten (fuer ein Bild dieses Zustands)
             stimme=0                                  -> so tun, als gaebe es keine deutsche Stimme (sonst: Stimme "da", Gesprochenes wird mitgeschrieben)
   Ablauf: 1. Lesemoment: Lautsprecher, Ohr, lange warten (Ansage, Hilfe), loesen. 2.: zweimal daneben (Rauschen, dann Hilfe), loesen.
           3. bis letzter: gleich passend. Dann Ergebnis-Bildschirm. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', STUMM = P.get('stimme') === '0';
    var log = [], gesprochen = [], letzte = null, texte = [];

    /* Stimme: auf dem Testrechner nicht verlaesslich da – hier "gibt" es sie, und was das Spiel sagen laesst, wird notiert */
    LB.ton.hatStimme = function () { return !STUMM; };
    LB.ton.sprich = function (t) { gesprochen.push(String(t)); };
    var altEreignis = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { log.push({ typ: typ, d: d || {} }); return altEreignis.apply(this, arguments); };
    var altEigene = LB.lernen.eigene;
    LB.lernen.eigene = function () { letzte = altEigene.apply(LB.lernen, arguments); return letzte; };

    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); return !!ok; }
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
    function tasten() { return qa('.al-taste'); }
    function passend() { return tasten().filter(function (t) { return letzte.optionen[+t.dataset.i].ok; }); }
    function daneben() { return tasten().filter(function (t) { return !letzte.optionen[+t.dataset.i].ok && !t.disabled; }); }
    function gesagt(wort) { return gesprochen.filter(function (t) { return t === wort; }).length; }
    async function loese() { tippe(passend()[0]); await warte(600); }

    /* ---------- Stoff ---------- */
    function pruefeStoff() {
        var I = LB.spiele.hol('anlaut').intern, W = LB.inhalt.WOERTER, alle = LB.inhalt.alleZeichen(), b = LB.lernen.bekannt(), m = {};
        var L = I.zeichenliste(alle), nW = 0, schlecht = [], weg, Lb = I.zeichenliste(b), i, k, Z, a, fehler = [], gesehen = {}, pos = [0, 0, 0, 0, 0], n = 0, nah = 0, nahMoeglich = 0;
        b.forEach(function (g) { m[g] = 1; });
        L.forEach(function (z) {
            z.woerter.forEach(function (w) {
                var t = w.text.toLowerCase(); nW += 1;
                if (t.indexOf(z.z) !== 0 || 'vcyxq'.indexOf(t.charAt(0)) >= 0 || LB.inhalt.braucht(w.text)[0] !== z.z || !w.bild) { schlecht.push(w.text); }
            });
            if (z.id !== 'an-' + z.z || z.g.length !== 1 || z.g[0] !== z.z) { schlecht.push(z.id); }
        });
        pruef('Stoff: ' + L.length + ' Zeichen [' + L.map(function (z) { return z.z + ':' + z.woerter.length; }).join(' ') + '], ' + nW + ' von ' + W.length + ' Woertern; jedes faengt mit seinem Zeichen an' +
            (schlecht.length ? ' – NICHT: ' + schlecht.join(' ') : ''), !schlecht.length && L.length >= 20 && nW >= 250);
        weg = W.filter(function (w) { return !I.anlautVon(w.text); }).map(function (w) { return w.text; });
        pruef('weggelassen, weil der Anfang nicht regelmaessig klingt: ' + weg.join(' '), weg.length > 0 && nW + weg.length === W.length &&
            weg.every(function (t) { return 'VCYXQ'.indexOf(t.charAt(0)) >= 0; }) && !L.some(function (z) { return 'vcyxq'.indexOf(z.z.charAt(0)) >= 0; }));
        pruef('freigegeben (' + b.length + ' Zeichen): Tasten moeglich fuer [' + Lb.map(function (z) { return z.z; }).join(' ') + '], bereit ' + I.bereit(),
            Lb.every(function (z) { return m[z.z]; }) && I.bereit() === (I.spielbar(b, 'an', 4).length >= 4) && (P.get('demo') !== 'wenig' || (Lb.length === 5 && I.bereit())));
        pruef('Schilder: ' + ['m', 'a', 'sch', 'st', 'ei', 'au', 'pf'].map(I.schild).join(' | '), I.schild('m') === 'M m' && I.schild('sch') === 'Sch' && I.schild('ei') === 'Ei');
        pruef('Fallen ausgeschlossen: Sch nie neben S / St / Sp, Ei nie neben E, Au nie neben A, Pf nie neben P / F – aber S neben Sch, B neben P',
            I.passtNicht('sch', 's') && I.passtNicht('sch', 'st') && I.passtNicht('st', 'sch') && I.passtNicht('st', 's') && I.passtNicht('sp', 'sch') && I.passtNicht('ei', 'e') &&
            I.passtNicht('au', 'a') && I.passtNicht('eu', 'e') && I.passtNicht('pf', 'p') && I.passtNicht('pf', 'f') && I.passtNicht('f', 'pf') && I.passtNicht('z', 't') &&
            !I.passtNicht('s', 'sch') && !I.passtNicht('b', 'p') && !I.passtNicht('e', 'ei') && !I.passtNicht('m', 'n') && !I.passtNicht('t', 'z') && !I.passtNicht('z', 's'));
        /* 80 Runden zu 5 Lesemomenten ziehen */
        for (i = 0; i < 80; i++) {
            Z = { benutzt: {}, woerter: {}, zuletzt: '' }; var vor = '', wr = {};
            for (k = 0; k < 5; k++) {
                a = I.aufgabe('anlaut', Z, { stelle: 'an', tasten: 4 }); n += 1;
                if (!a) { fehler.push('keine Aufgabe'); continue; }
                var ok = a.optionen.filter(function (o) { return o.ok; }), tx = a.optionen.map(function (o) { return o.text; }), z = a.zielText, w = a.zettel.wort;
                if (ok.length !== 1 || ok[0].text !== z) { fehler.push(z + ': nicht genau eine passende Taste'); }
                if (a.optionen.length !== 4) { fehler.push(z + ': ' + a.optionen.length + ' Tasten'); }
                if (tx.some(function (t, j) { return tx.indexOf(t) !== j; })) { fehler.push(z + ': Taste doppelt'); }
                if (tx.some(function (t) { return !m[t] || 'vcyxq'.indexOf(t.charAt(0)) >= 0; })) { fehler.push(z + ': Taste nicht freigegeben [' + tx.join(' ') + ']'); }
                if (tx.some(function (t) { return t !== z && I.passtNicht(z, t, 'an'); })) { fehler.push(z + ': Falle unter [' + tx.join(' ') + ']'); }
                if (w.toLowerCase().indexOf(z) !== 0 || !a.zettel.bild) { fehler.push(w + ' faengt nicht mit ' + z + ' an'); }
                if (a.item !== 'an-' + z || a.stufe !== 'laut' || a.art !== 'anlaut' || a.g.join() !== z || a.spiel !== 'anlaut') { fehler.push(z + ': Eintrag ' + a.item); }
                if (z === vor) { fehler.push(z + ' zweimal hintereinander'); }
                if (wr[w]) { fehler.push(w + ' zweimal in einer Runde'); }
                if (I.kandidaten(z, b, 'an').some(function (d) { return I.paar(I.NAH, z, d); })) { nahMoeglich += 1; if (tx.some(function (t) { return I.paar(I.NAH, z, t); })) { nah += 1; } }
                vor = z; wr[w] = 1; gesehen[z] = 1; a.optionen.forEach(function (o, j) { if (o.ok) { pos[j] += 1; } });
            }
        }
        pruef(n + ' gezogene Lesemomente: genau eine passende Taste, 4 verschiedene freigegebene Zeichen, keine Falle, Wort passt, kein Wort doppelt' +
            (fehler.length ? ' – ' + fehler.slice(0, 6).join('; ') : ''), !fehler.length);
        pruef('dabei ' + Object.keys(gesehen).length + ' von ' + I.spielbar(b, 'an', 4).length + ' Zeichen gezogen; aehnliches Zeichen dabei in ' + nah + ' von ' + nahMoeglich +
            ' Faellen; Platz der passenden Taste ' + pos.slice(0, 4).join(' / '), Object.keys(gesehen).length >= Math.min(5, Lb.length) && nah === nahMoeglich &&
            pos.slice(0, 4).every(function (x) { return x > n * 0.12; }));
    }

    /* Was man sieht: Tasten, Groessen, nichts ausserhalb, das Wort steht nirgends */
    function schau(nr) {
        var I = LB.spiele.hol('anlaut').intern, t = tasten(), ok = true, klein = 999, eng = 999, iw = window.innerWidth, ih = window.innerHeight, sch = [], b = LB.lernen.bekannt();
        var ding = q('.al-ding'), dfs = parseFloat(getComputedStyle(ding).fontSize), laut = q('.al-laut'), lr = laut.getBoundingClientRect(), wort = letzte.zettel.wort, text = q('#buehne').innerText;
        texte.push(text);
        t.forEach(function (k) {
            var r = k.getBoundingClientRect(), s = k.querySelector('.al-schild'), fs = parseFloat(getComputedStyle(s).fontSize), sr = s.getBoundingClientRect(), o = letzte.optionen[+k.dataset.i];
            sch.push(s.textContent);
            if (s.textContent !== I.schild(o.text) || b.indexOf(o.text) < 0) { ok = false; T(nr + ': Schild passt nicht: ' + s.textContent, false); }
            if (!s.classList.contains('lesetext')) { ok = false; T(nr + ': Schild ohne lesetext', false); }
            if (r.left < 0 || r.top < 0 || r.right > iw + 1 || r.bottom > ih + 1) { ok = false; T(nr + ': Taste ausserhalb', false); }
            if (sr.left < r.left || sr.right > r.right || s.scrollWidth > s.clientWidth + 1) { ok = false; T(nr + ': Schild zu breit: ' + s.textContent, false); }
            klein = Math.min(klein, fs); eng = Math.min(eng, r.width, r.height);
        });
        pruef(nr + ': Bild ' + ding.textContent + ' (' + wort + ', ' + Math.round(dfs) + 'px), Tasten [' + sch.join(' | ') + '] Schrift ' + klein + 'px, Taste min ' + Math.round(eng) + 'px',
            ok && t.length === 4 && passend().length === 1 && ding.textContent === letzte.zettel.bild && dfs >= 100 && klein >= 40 && eng >= 56 &&
            wort.toLowerCase().indexOf(letzte.zielText) === 0 && (text.indexOf(wort) < 0 || wort === I.schild(letzte.zielText)) && q('.al-wort').hidden &&     /* "Ei" ist Wort und Zeichen zugleich */
            (STUMM ? laut.hidden : (lr.width >= 56 && lr.height >= 56 && lr.left >= 0)) && qa('.al-stelle i.an').length === 1 && q('.al-stelle i') === q('.al-stelle i.an'));
    }

    async function lauf() {
        var S = LB.stand, n, i, r, vt, f, item, wort, sp = LB.spiele.hol('anlaut'), faecher, t0 = LB.jetzt();
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + ' (das Bild wird danach in voller Groesse neu gezeichnet)');
        pruef('angemeldet: ' + (sp && sp.n) + ' ' + (sp && sp.bild) + ', art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp),
            sp && sp.art === 'lesen' && sp.ab === 0 && sp.n === 'Anlaut-Radar' && LB.spiele.bereit(sp));
        r = letzte; pruefeStoff(); letzte = r;            /* die Aufgabe auf dem Bildschirm bleibt die mitgelesene */
        if (q('.hinweis') || !letzte) { pruef('Hinweis statt Spiel', false); return; }
        n = S.einstellungen.runde; faecher = qa('.al-fach');
        pruef('Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte, Laderaum mit ' + faecher.length + ' Faechern, Radar, Krakel',
            !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && faecher.length === n && !!q('.al-radar') && !!q('.al-krakel svg'));
        halt('start');

        /* ---- 1. Lesemoment: Lautsprecher, Ohr, Warten, Hilfe nach Wartezeit ---- */
        schau(1); wort = letzte.zettel.wort; item = letzte.item;
        if (!STUMM) {
            tippe(q('.al-laut')); await warte(150);
            pruef('1: Lautsprecher sagt das ganze Wort "' + wort + '" (steht in der Auswertung)', gesagt(wort) === 1 && zahl('anlaut', function (d) { return d.was === 'hoeren' && d.wort === wort; }) === 1);
        }
        tippe(q('.rd-ohr')); await warte(200);
        pruef('1: Ohr-Knopf sagt die Ansage noch einmal', zahl('anleitung', function (d) { return !d.auto; }) === 1 && !!q('.fx-blase') &&
            /fängt/.test(q('.fx-blase').textContent) && q('.fx-blase').textContent.indexOf(wort) < 0);
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        pruef('1: Ansage von selbst wiederholt (' + zahl('anleitung', function (d) { return d.auto; }) + 'x)', zahl('anleitung', function (d) { return d.auto; }) >= 1);
        r = letztes('hilfe');
        pruef('1: Hilfe nach Wartezeit steht in der Auswertung (' + (r && r.item) + ', ' + (r && r.stufe) + ')', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 1 && r.item === item && r.stufe === 'laut');
        f = q('.al-wort');
        pruef('1: die passende Taste leuchtet, das Wort steht da: "' + f.textContent + '", hervorgehoben "' + (f.querySelector('b') || {}).textContent + '"',
            qa('.al-taste.tipp').length === 1 && qa('.al-taste.tipp')[0] === passend()[0] && !f.hidden && f.textContent === wort &&
            f.querySelector('b').textContent.toLowerCase() === letzte.zielText && wort.indexOf(f.querySelector('b').textContent) === 0);
        await warte(2400);
        if (!STUMM) { pruef('1: nach der Hilfe sagt der Funk das Wort', gesagt(wort) === 2); }
        halt('hilfe');
        await loese();
        pruef('1: Radar rastet ein, Taste gruen', q('.al-radar').classList.contains('fest') && passend()[0].classList.contains('gut'));
        r = letztes('lesemoment');
        pruef('1: Lesemoment ' + r.item + ' (' + r.stufe + ', ' + r.art + ', Zeichen ' + r.g + ') mit Hilfe, 1 Versuch', r.item === item && r.selbst === false && r.hilfe === true && r.versuche === 1 &&
            r.spiel === 'anlaut' && r.stufe === 'laut' && r.art === 'anlaut' && r.ziel === item.slice(3) && r.g.join() === item.slice(3));
        halt('fest');
        await warte(1300);
        pruef('1: das Ding liegt im Laderaum', faecher[0].classList.contains('voll') && faecher[0].textContent === letzte.zettel.bild && !q('.al-flug'));
        await warte(900);

        /* ---- 2. Lesemoment: zweimal daneben ---- */
        schau(2); wort = letzte.zettel.wort;
        pruef('2: neues Zeichen, Radar wieder frei', letzte.item !== item && !q('.al-radar').classList.contains('fest'));
        vt = zahl('versuch'); i = gesagt(wort);
        f = daneben()[0]; tippe(f); await warte(600);
        r = letztes('versuch');
        pruef('2: daneben getippt = Versuch ("' + r.wahl + '" statt "' + r.ziel + '"), Rauschen', zahl('versuch') === vt + 1 && r.ok === false && r.item === letzte.item &&
            q('.al-radar').classList.contains('rauscht') && getComputedStyle(q('.al-schnee')).display !== 'none');
        halt('panne');
        pruef('2: waehrend des Rauschens zaehlt kein Tippen', (tippe(daneben()[1]), tippe(passend()[0]), zahl('versuch') === vt + 1));
        await warte(2500);
        pruef('2: diese Taste ist aus, noch keine Hilfe' + (STUMM ? '' : ', der Funk nennt das Ding'), f.disabled && f.classList.contains('aus') && qa('.al-taste.tipp').length === 0 &&
            !q('.al-radar').classList.contains('rauscht') && q('.al-wort').hidden && (STUMM || gesagt(wort) === i + 1));
        f = daneben()[0]; tippe(f); await warte(3200);
        pruef('2: zweiter Fehlgriff -> Hilfe (Fehlgriffe): Taste leuchtet, Wort steht da', zahl('versuch') === vt + 2 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe'; }) === 1 &&
            qa('.al-taste.tipp').length === 1 && qa('.al-taste.tipp')[0] === passend()[0] && !q('.al-wort').hidden && q('.al-wort').textContent === wort);
        await loese();
        r = letztes('lesemoment');
        pruef('2: geloest mit 3 Versuchen, nicht allein', r.versuche === 3 && r.selbst === false);
        await warte(2200);

        /* ---- 3. bis letzter Lesemoment: gleich passend ---- */
        for (i = 3; i <= n; i++) {
            schau(i); item = letzte.item;
            await loese();
            r = letztes('lesemoment');
            pruef(i + ': allein geloest (' + r.item + '), nur das Zeichen wird gezeigt: "' + q('.al-wort').textContent + '"', r.selbst === true && r.versuche === 1 && r.item === item &&
                !q('.al-wort').hidden && q('.al-wort').textContent === LB.spiele.hol('anlaut').intern.schild(letzte.zielText));
            if (i < n) { await warte(2200); }
        }
        var items = log.filter(function (e) { return e.typ === 'lesemoment'; }).map(function (e) { return e.d.item; });
        await warte(3200);
        halt('ende');
        texte.push(q('#buehne').innerText);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis') && r && r.spiel === 'anlaut' && r.art === 'lesen' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Eintraege der Runde: ' + items.join(' '), zahl('lesemoment') === n && zahl('versuch') === n + 2 && zahl('hilfe') === 2 &&
            items.every(function (x) { return /^an-/.test(x) && LB.lernen.bekannt().indexOf(x.slice(3)) >= 0; }) && zahl('anlaut', function (d) { return d.was === 'wort'; }) === n);
        pruef('Lernstand je Zeichen: ' + items.map(function (x) { var it = S.lernen.items[x]; return x + ' ' + (it ? it.ok + '/' + it.n : '?'); }).join(', ') + '; keine eigene Stufe',
            items.every(function (x) { return S.lernen.items[x] && S.lernen.items[x].n >= 1; }) && S.lernen.items[items[n - 1]].s >= 1 && !S.lernen.stufe.anlaut);
        if (!STUMM) {
            pruef('gesprochen wurden nur ganze Woerter: ' + gesprochen.join(', '), gesprochen.length >= 4 && gesprochen.every(function (t) {
                return t.length >= 2 && (LB.inhalt.WOERTER.some(function (w) { return w.text === t; }) || / |!/.test(t));
            }));
        } else { pruef('ohne Stimme: nichts gesprochen, kein Lautsprecher-Knopf', gesprochen.filter(function (t) { return !/ /.test(t); }).length === 0); }
        pruef('keine verbotenen Woerter', !texte.some(function (t) { return /Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(t); }));
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
        pruef('ZU ENDE nach ' + Math.round((LB.jetzt() - t0) / 1000) + ' s Testzeit (fehlt diese Zeile, war -WarteMs zu kurz)', true);
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e), false); } });
        }, 600);
    });
})();
