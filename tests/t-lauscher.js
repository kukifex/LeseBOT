/* Spieltest "Lauscher": prueft den Stoff fuer das Wortende und spielt eine ganze Runde mit kuenstlichen Klicks; meldet mit LB.testlog.
   Die Stimme wird ersetzt: sie "ist da", und was das Spiel sprechen laesst, wird mitgeschrieben (nur ganze Woerter duerfen es sein).
   Aufruf: dev.html?demo=1&schirm=lauscher&mit=js/spiele/anlaut.js,js/spiele/lauscher.js,css/s-lauscher.css,tests/t-lauscher.js   (Shot.ps1 -WarteMs 90000;
           der Lauf braucht etwa 70 s Testzeit, mit sicher=1 etwa 80 s – die letzte Zeile "ZU ENDE" muss im Bild stehen)
           (anlaut.js liefert den Stoff; ist das Spiel schon in dev.html eingetragen, genuegt mit=tests/t-lauscher.js)
           demo=wenig (m a l o i) muss genauso durchlaufen und nur diese Zeichen anbieten.
   Schalter: sicher=1    -> sieben Zeichen gelten als sicher: fuenf Tasten, der dritte Lesemoment fragt nach dem Wortende
             stimme=0    -> so tun, als gaebe es keine deutsche Stimme: das Spiel wird nicht angeboten, Hinweis statt Spiel
             nurstoff=1  -> nur die Wortlisten (Anfang / Ende) ausgeben, ohne Spiel
             halt=start | wort | hilfe | fest | panne | ende | ergebnis  -> dort anhalten (fuer ein Bild dieses Zustands; ende = Lesemoment zum Wortende)
   Ablauf: 1. Lesemoment: Wort kommt nach der Ansage, Lautsprecher, Ohr, lange warten (Ansage, Hilfe), loesen.
           2.: Taste vor dem Wort, zweimal daneben (Rauschen, dann Hilfe), loesen. 3. bis letzter: gleich passend. Dann Ergebnis-Bildschirm. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', STUMM = P.get('stimme') === '0', SICHER = P.get('sicher') === '1';
    var log = [], gesprochen = [], letzte = null, texte = [];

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
    function tasten() { return qa('.ls-taste'); }
    function passend() { return tasten().filter(function (t) { return letzte.optionen[+t.dataset.i].ok; }); }
    function daneben() { return tasten().filter(function (t) { return !letzte.optionen[+t.dataset.i].ok && !t.disabled; }); }
    function gesagt(wort) { return gesprochen.filter(function (t) { return t === wort; }).length; }
    async function loese() { tippe(passend()[0]); await warte(600); }
    async function bis(fn, ms) { var t = 0; while (!fn() && t < ms) { await warte(100); t += 100; } return fn(); }
    function I() { return LB.spiele.hol('anlaut').intern; }

    /* ---------- Stoff ---------- */
    function pruefeStoff() {
        var W = LB.inhalt.WOERTER, alle = LB.inhalt.alleZeichen(), b = LB.lernen.bekannt(), m = {}, E = I().endliste(alle), Eb = I().endliste(b), nW = 0, schlecht = [];
        var i, k, Z, a, fehler = [], gesehen = {}, n = 0, sp = LB.spiele.hol('lauscher');
        b.forEach(function (g) { m[g] = 1; });
        E.forEach(function (z) {
            z.woerter.forEach(function (w) {
                var t = w.text.toLowerCase(); nW += 1;
                if (t.slice(-1) !== z.z || 'fklmnpst'.indexOf(z.z) < 0 || t.slice(-2, -1) === z.z || /(sch|ch|ck|ng|tz|pf)$/.test(t) || 'vcyxq'.indexOf(t.charAt(0)) >= 0) { schlecht.push(w.text); }
            });
            if (z.id !== 'aus-' + z.z || z.z.length !== 1) { schlecht.push(z.id); }
        });
        pruef('Wortende: ' + E.length + ' Zeichen [' + E.map(function (z) { return z.z + ':' + z.woerter.length; }).join(' ') + '], ' + nW + ' Woerter; jedes hoert mit seinem Zeichen auf, kein b d g r h z ß, nichts Doppeltes' +
            (schlecht.length ? ' – NICHT: ' + schlecht.join(' ') : ''), !schlecht.length && E.length >= 6 && nW >= 60);
        pruef('nicht als Wortende: Hund Zug Rad Honig (hart), Ball Bett Schiff (doppelt), Tor Uhr Kuh (r, h), Fisch Buch Ring Blitz (Gruppe), Herz Fuß Ballon; wohl: Baum Kran Igel Hut Schaf Bus Geschenk',
            ['Hund', 'Zug', 'Rad', 'Honig', 'Ball', 'Bett', 'Schiff', 'Tor', 'Uhr', 'Kuh', 'Fisch', 'Buch', 'Ring', 'Blitz', 'Herz', 'Fuß', 'Ballon', 'Oma'].every(function (t) { return !I().auslautVon(t); }) &&
            I().auslautVon('Baum') === 'm' && I().auslautVon('Kran') === 'n' && I().auslautVon('Igel') === 'l' && I().auslautVon('Hut') === 't' && I().auslautVon('Schaf') === 'f' &&
            I().auslautVon('Bus') === 's' && I().auslautVon('Geschenk') === 'k' && I().auslautVon('Stuhl') === 'l' && I().auslautVon('Zahn') === 'n');
        pruef('Fallen am Wortende: T nie neben D, P nie neben B, K nie neben G, S nie neben Z, keine Gruppen', I().passtNicht('t', 'd', 'aus') && I().passtNicht('p', 'b', 'aus') &&
            I().passtNicht('k', 'g', 'aus') && I().passtNicht('s', 'z', 'aus') && I().passtNicht('n', 'sch', 'aus') && !I().passtNicht('n', 'm', 'aus') && !I().passtNicht('n', 'd', 'aus'));
        /* 60 Runden zu 5: Wortende mit fuenf Tasten (wenn es fuenf gibt) */
        for (i = 0; i < 60 && Eb.length; i++) {
            Z = { benutzt: {}, woerter: {}, zuletzt: '' };
            for (k = 0; k < 5; k++) {
                a = I().aufgabe('lauscher', Z, { stelle: 'aus', tasten: 5 }); n += 1;
                if (!a) { fehler.push('keine Aufgabe'); continue; }
                var ok = a.optionen.filter(function (o) { return o.ok; }), tx = a.optionen.map(function (o) { return o.text; }), z = a.zielText, w = a.zettel.wort;
                if (ok.length !== 1 || ok[0].text !== z) { fehler.push(z + ': nicht genau eine passende Taste'); }
                if (a.optionen.length < 4 || a.optionen.length > 5) { fehler.push(z + ': ' + a.optionen.length + ' Tasten'); }
                if (tx.some(function (t, j) { return tx.indexOf(t) !== j || !m[t] || t.length !== 1 || 'vcyxq'.indexOf(t) >= 0; })) { fehler.push(z + ': Tasten [' + tx.join(' ') + ']'); }
                if (tx.some(function (t) { return t !== z && I().passtNicht(z, t, 'aus'); })) { fehler.push(z + ': Falle unter [' + tx.join(' ') + ']'); }
                if (w.toLowerCase().slice(-1) !== z || a.zettel.stelle !== 'aus') { fehler.push(w + ' hoert nicht mit ' + z + ' auf'); }
                if (a.item !== 'aus-' + z || a.stufe !== 'laut' || a.art !== 'auslaut' || a.g.join() !== z || a.spiel !== 'lauscher') { fehler.push(z + ': Eintrag ' + a.item); }
                gesehen[z] = 1;
            }
        }
        pruef(n + ' gezogene Lesemomente zum Wortende (freigegeben: [' + Eb.map(function (z) { return z.z; }).join(' ') + '], gezogen [' + Object.keys(gesehen).join(' ') + ']): genau eine passende Taste, nur freigegebene Einzelbuchstaben, keine Falle' +
            (fehler.length ? ' – ' + fehler.slice(0, 6).join('; ') : ''), !fehler.length && (n > 0 || P.get('demo') === 'wenig' || !Eb.length));
        a = I().aufgabe('lauscher', { benutzt: {}, woerter: {}, zuletzt: '' }, { stelle: 'an', tasten: 4 });
        pruef('Wortanfang: derselbe Eintrag wie im Anlaut-Radar (' + a.item + ', Spiel ' + a.spiel + ')', /^an-/.test(a.item) && a.spiel === 'lauscher' && a.stufe === 'laut' && a.art === 'anlaut');
        STUMM = !STUMM; k = LB.spiele.bereit(sp); STUMM = !STUMM;
        pruef('angeboten nur mit deutscher Stimme: bereit ' + LB.spiele.bereit(sp) + ', mit umgekehrter Stimme ' + k, LB.spiele.bereit(sp) === (!STUMM && I().bereit()) && k === (STUMM && I().bereit()));
        i = LB.stand.einstellungen.sprache; LB.stand.einstellungen.sprache = false; k = LB.spiele.bereit(sp); LB.stand.einstellungen.sprache = i;
        pruef('… und nur, wenn die Sprache im Elternbereich an ist (abgestellt: bereit ' + k + ')', k === false);
    }
    function nurStoff() {
        var alle = LB.inhalt.alleZeichen();
        T('ANFANG');
        I().zeichenliste(alle).forEach(function (z) { T(I().schild(z.z) + ': ' + z.woerter.map(function (w) { return w.text; }).join(' ')); });
        T('ENDE');
        I().endliste(alle).forEach(function (z) { T(z.z + ': ' + z.woerter.map(function (w) { return w.text; }).join(' ')); });
    }

    /* Was man sieht: Tasten, Groessen, nichts ausserhalb; weder Wort noch Bild stehen irgendwo */
    function schau(nr, anz) {
        var t = tasten(), ok = true, klein = 999, eng = 999, iw = window.innerWidth, ih = window.innerHeight, sch = [], b = LB.lernen.bekannt();
        var box = q('.ls-box'), br = box.getBoundingClientRect(), wort = letzte.zettel.wort, text = q('#buehne').innerText, aus = letzte.zettel.stelle === 'aus', st = qa('.ls-stelle i');
        texte.push(text);
        t.forEach(function (k) {
            var r = k.getBoundingClientRect(), s = k.querySelector('.ls-schild'), fs = parseFloat(getComputedStyle(s).fontSize), sr = s.getBoundingClientRect(), o = letzte.optionen[+k.dataset.i];
            sch.push(s.textContent);
            if (s.textContent !== I().schild(o.text) || b.indexOf(o.text) < 0) { ok = false; T(nr + ': Schild passt nicht: ' + s.textContent, false); }
            if (!s.classList.contains('lesetext')) { ok = false; T(nr + ': Schild ohne lesetext', false); }
            if (r.left < 0 || r.top < 0 || r.right > iw + 1 || r.bottom > ih + 1) { ok = false; T(nr + ': Taste ausserhalb', false); }
            if (sr.left < r.left || sr.right > r.right || s.scrollWidth > s.clientWidth + 1) { ok = false; T(nr + ': Schild zu breit: ' + s.textContent, false); }
            klein = Math.min(klein, fs); eng = Math.min(eng, r.width, r.height);
        });
        pruef(nr + ': ' + (aus ? 'ENDE' : 'Anfang') + ' von "' + wort + '", Tasten [' + sch.join(' | ') + '] Schrift ' + klein + 'px, Taste min ' + Math.round(eng) + 'px, Lautsprecher ' + Math.round(br.width) + 'px',
            ok && t.length === anz && passend().length === 1 && klein >= 40 && eng >= 56 && br.width >= 150 && br.left >= 0 && br.right <= iw && br.top >= 0 &&
            (aus ? wort.toLowerCase().slice(-1) === letzte.zielText : wort.toLowerCase().indexOf(letzte.zielText) === 0) &&
            (text.indexOf(wort) < 0 || wort === I().schild(letzte.zielText)) &&         /* "Ei" ist Wort und Zeichen zugleich */
            (q('.rd-feld').innerText + q('.rd-mitte').innerText).indexOf(letzte.zettel.bild) < 0 &&       /* nur das Spiel selbst: der Ohr-Knopf des Rahmens zeigt dasselbe Bild wie das Wort "Ohr" */
            q('.ls-wort').hidden && q('.ls-kappe').textContent === '🔊' &&
            qa('.ls-stelle i.an').length === 1 && st[aus ? st.length - 1 : 0].classList.contains('an') && q('.ls-raum').classList.contains('ende') === aus);
    }

    async function lauf() {
        var S = LB.stand, n, i, r, vt, f, item, wort, alt, sp = LB.spiele.hol('lauscher'), faecher, anz = SICHER ? 5 : 4, sage = 0, E, t0 = LB.jetzt();
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + ' (das Bild wird danach in voller Groesse neu gezeichnet)');
        if (!LB.spiele.hol('anlaut')) { pruef('anlaut.js fehlt (liefert den Stoff): mit=js/spiele/anlaut.js,…', false); return; }
        if (P.get('nurstoff')) { nurStoff(); return; }
        pruef('angemeldet: ' + (sp && sp.n) + ' ' + (sp && sp.bild) + ', art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab), sp && sp.art === 'lesen' && sp.ab === 1 && sp.n === 'Lauscher');
        r = letzte; pruefeStoff(); letzte = r;
        if (STUMM) {
            pruef('ohne Stimme: nicht bereit, Hinweis fuer die Eltern statt Spiel, nichts gesprochen', !LB.spiele.bereit(sp) && !!q('.hinweis') && !q('.ls-box') && /Stimme/.test(q('.hinweis').textContent) && !gesprochen.length);
            pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
            return;
        }
        pruef('schwerer erst ab ' + sp.intern.SICHER_AB + ' sicheren Zeichen: jetzt ' + I().sichere() + ' sicher -> ' + (sp.intern.schwer() ? 'fuenf Tasten und Wortende' : 'vier Tasten, nur Wortanfang'), sp.intern.schwer() === false);
        if (SICHER) {
            I().zeichenliste().slice(0, 7).forEach(function (z) { S.lernen.items[z.id] = { n: 3, ok: 3, s: 3, z: LB.jetzt() }; });
            pruef('sieben Zeichen sicher gemacht -> schwerer: ' + sp.intern.schwer(), sp.intern.schwer() === true);
            gesprochen.length = 0; log.length = 0; S.gesehen.lauscher = 0;
            LB.app.zeige('lauscher'); await warte(100);
        }
        if (q('.hinweis') || !letzte) { pruef('Hinweis statt Spiel', false); return; }
        n = S.einstellungen.runde; faecher = qa('.ls-fach');
        pruef('Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte, ' + faecher.length + ' Faecher, Lautsprecher, Piko, Krakel',
            !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && faecher.length === n && !!q('.ls-box') && !!q('.ls-piko svg') && !!q('.ls-krakel svg'));
        halt('start');

        /* ---- 1. Lesemoment: das Wort kommt nach Pikos Ansage; Lautsprecher, Ohr, Warten, Hilfe ---- */
        schau(1, anz); wort = letzte.zettel.wort; item = letzte.item;
        pruef('1: solange Piko noch spricht, ist kein Wort gesagt', gesprochen.length === 0 && !letzte.gesagt);
        r = LB.jetzt(); await bis(function () { return letzte.gesagt; }, 25000);
        pruef('1: nach ' + Math.round((LB.jetzt() - r) / 100) / 10 + ' s (Piko ist fertig, keine Sprechblase mehr) sagt der Funk das ganze Wort "' + wort + '" – sonst nichts: [' + gesprochen.join(', ') + ']',
            gesprochen.length === 1 && gesprochen[0] === wort && zahl('lauscher') === 0 && !q('.fx-blase'));
        halt('wort');
        tippe(q('.ls-box')); await warte(150);
        r = letztes('lauscher');
        pruef('1: Lautsprecher antippen = noch einmal (steht in der Auswertung: ' + JSON.stringify(r) + ')', gesagt(wort) === 2 && zahl('lauscher', function (d) { return d.was === 'nochmal'; }) === 1 && r.item === item && r.wort === wort &&
            q('.ls-box').classList.contains('spricht'));
        tippe(q('.rd-ohr')); await warte(200);
        pruef('1: Ohr-Knopf sagt die Ansage noch einmal (ohne das Wort im Text)', zahl('anleitung', function (d) { return !d.auto; }) === 1 && !!q('.fx-blase') &&
            /fängt/.test(q('.fx-blase').textContent) && q('.fx-blase').textContent.indexOf(wort) < 0);
        pruef('1: … waehrend Piko spricht, wartet das Wort', gesagt(wort) === 2);
        await bis(function () { return gesagt(wort) === 3; }, 9000); await warte(1500);
        pruef('1: … und danach kommt das Wort von selbst noch einmal (einmal)', gesagt(wort) === 3 && zahl('lauscher', function (d) { return d.was === 'nochmal'; }) === 1);
        /* fuer das lange Warten kuerzere Fristen (sonst reicht die Testzeit von 90 s nicht): Wiederholung nach 6 s, Hilfe nach 20 s */
        E = { w: S.einstellungen.wiederholNach, h: S.einstellungen.hilfeNach }; S.einstellungen.wiederholNach = 6; S.einstellungen.hilfeNach = 20;
        q('.ls-raum').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        S.einstellungen.wiederholNach = E.w; S.einstellungen.hilfeNach = E.h;
        sage = zahl('anleitung', function (d) { return d.auto; });
        pruef('1: Ansage von selbst wiederholt (' + sage + 'x), das Wort jedes Mal dazu (' + gesagt(wort) + 'x gesagt)', sage >= 1 && gesagt(wort) >= 3 + sage);
        r = letztes('hilfe');
        pruef('1: Hilfe nach Wartezeit steht in der Auswertung (' + (r && r.item) + ', ' + (r && r.stufe) + ')', zahl('hilfe', function (d) { return d.grund === 'wartezeit'; }) === 1 && r.item === item && r.stufe === 'laut');
        f = q('.ls-wort');
        pruef('1: die passende Taste leuchtet, Bild und Wort stehen da: ' + f.textContent + ', hervorgehoben "' + (f.querySelector('b') || {}).textContent + '"',
            qa('.ls-taste.tipp').length === 1 && qa('.ls-taste.tipp')[0] === passend()[0] && !f.hidden && f.querySelector('.lesetext').textContent === wort &&
            q('.ls-bild').textContent === letzte.zettel.bild && f.querySelector('b').textContent.toLowerCase() === letzte.zielText && wort.indexOf(f.querySelector('b').textContent) === 0);
        await warte(2400);
        halt('hilfe');
        await loese();
        pruef('1: Treffer: der Lautsprecher zeigt das Bild, Taste gruen', q('.ls-box').classList.contains('da') && q('.ls-kappe').textContent === letzte.zettel.bild && passend()[0].classList.contains('gut'));
        r = letztes('lesemoment');
        pruef('1: Lesemoment ' + r.item + ' (' + r.stufe + ', ' + r.art + ', Zeichen ' + r.g + ') mit Hilfe, 1 Versuch', r.item === item && r.selbst === false && r.hilfe === true && r.versuche === 1 &&
            r.spiel === 'lauscher' && r.stufe === 'laut' && r.art === 'anlaut' && r.ziel === item.slice(3) && r.g.join() === item.slice(3));
        halt('fest');
        await warte(1600);
        pruef('1: das Bild liegt im Fach', faecher[0].classList.contains('voll') && faecher[0].textContent === letzte.zettel.bild && !q('.ls-flug') && q('.ls-kappe').textContent === '🔊');
        alt = letzte; await bis(function () { return letzte !== alt; }, 3000);

        /* ---- 2. Lesemoment: Taste vor dem Wort, dann zweimal daneben ---- */
        schau(2, anz); wort = letzte.zettel.wort;
        vt = zahl('versuch');
        f = daneben()[0]; tippe(f); await warte(600);
        pruef('2: Taste vor dem Wort: kein Versuch, stattdessen kommt das Wort', zahl('versuch') === vt && gesagt(wort) === 1 && letzte.gesagt && !f.classList.contains('ziel'));
        await warte(1800);
        pruef('2: das Wort kommt dann nicht noch einmal von selbst', gesagt(wort) === 1);
        tippe(f); await warte(600);
        r = letztes('versuch');
        pruef('2: daneben getippt = Versuch ("' + r.wahl + '" statt "' + r.ziel + '"), Rauschen, Krakel lacht', zahl('versuch') === vt + 1 && r.ok === false && r.item === letzte.item &&
            q('.ls-raum').classList.contains('rauscht') && getComputedStyle(q('.ls-schnee')).display !== 'none' && q('.ls-krakel').classList.contains('lacht'));
        halt('panne');
        pruef('2: waehrend des Rauschens zaehlt kein Tippen, auch der Lautsprecher schweigt', (tippe(daneben()[1]), tippe(passend()[0]), tippe(q('.ls-box')), zahl('versuch') === vt + 1 && gesagt(wort) === 1));
        await warte(2500);
        pruef('2: diese Taste ist aus, noch keine Hilfe', f.disabled && f.classList.contains('aus') && qa('.ls-taste.tipp').length === 0 &&
            !q('.ls-raum').classList.contains('rauscht') && q('.ls-wort').hidden);
        await bis(function () { return gesagt(wort) === 2; }, 4000);
        pruef('2: nach der Panne kommt das Wort noch einmal von selbst', gesagt(wort) === 2);
        f = daneben()[0]; tippe(f); await warte(3200);
        pruef('2: zweiter Fehlgriff -> Hilfe (Fehlgriffe): Taste leuchtet, Bild und Wort stehen da', zahl('versuch') === vt + 2 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe'; }) === 1 &&
            qa('.ls-taste.tipp').length === 1 && qa('.ls-taste.tipp')[0] === passend()[0] && !q('.ls-wort').hidden && q('.ls-wort .lesetext').textContent === wort);
        await loese();
        r = letztes('lesemoment');
        pruef('2: geloest mit 3 Versuchen, nicht allein', r.versuche === 3 && r.selbst === false);
        alt = letzte; await bis(function () { return letzte !== alt; }, 4000);

        /* ---- 3. bis letzter Lesemoment: gleich passend (mit sicher=1 ist der 3. das Wortende) ---- */
        for (i = 3; i <= n; i++) {
            schau(i, anz); item = letzte.item; wort = letzte.zettel.wort;
            if (SICHER && i === 3) {
                pruef('3: jetzt das Wortende: Eintrag ' + item + ', Ansage: "' + (q('.fx-blase') ? q('.fx-blase').textContent : '') + '"', /^aus-/.test(item) && letzte.art === 'auslaut' && !!q('.fx-blase') &&
                    /Ende/.test(q('.fx-blase').textContent) && /hört/.test(q('.fx-blase').textContent) && gesagt(wort) === 0);
                tippe(q('.rd-ohr')); await warte(200);
                pruef('3: der Ohr-Knopf sagt die Ansage fuer das Ende', /hört das Wort auf/.test(q('.fx-blase').textContent));
            } else if (SICHER) { pruef(i + ': wieder der Wortanfang (' + item + ')', /^an-/.test(item)); }
            await bis(function () { return letzte.gesagt; }, 25000);
            pruef(i + ': der Funk sagt "' + wort + '"', gesagt(wort) >= 1);
            if (SICHER && i === 3) { halt('ende'); }
            await loese();
            r = letztes('lesemoment');
            pruef(i + ': allein geloest (' + r.item + ', ' + r.art + '), gezeigt wird nur das Zeichen: "' + q('.ls-wort').textContent + '"', r.selbst === true && r.versuche === 1 && r.item === item &&
                !q('.ls-wort').hidden && q('.ls-wort').textContent === I().schild(letzte.zielText));
            if (i < n) { alt = letzte; await bis(function () { return letzte !== alt; }, 4000); }
        }
        var items = log.filter(function (e) { return e.typ === 'lesemoment'; }).map(function (e) { return e.d.item; });
        await warte(3400);
        halt('ergebnis');
        texte.push(q('#buehne').innerText);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis') && r && r.spiel === 'lauscher' && r.art === 'lesen' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Eintraege der Runde: ' + items.join(' '), zahl('lesemoment') === n && zahl('versuch') === n + 2 && zahl('hilfe') === 2 &&
            items.every(function (x) { return /^(an|aus)-/.test(x) && LB.lernen.bekannt().indexOf(x.replace(/^(an|aus)-/, '')) >= 0; }) &&
            zahl('lauscher', function (d) { return d.was === 'wort'; }) === n && (!SICHER || n < 3 || /^aus-/.test(items[2])) && (SICHER || items.every(function (x) { return /^an-/.test(x); })));
        pruef('Lernstand je Zeichen: ' + items.map(function (x) { var it = S.lernen.items[x]; return x + ' ' + (it ? it.ok + '/' + it.n : '?'); }).join(', ') + '; keine eigene Stufe',
            items.every(function (x) { return S.lernen.items[x] && S.lernen.items[x].n >= 1; }) && !S.lernen.stufe.lauscher);
        pruef('gesprochen wurden nur ganze Woerter: ' + gesprochen.filter(function (t, j) { return gesprochen.indexOf(t) === j; }).join(', '), gesprochen.length >= n && gesprochen.every(function (t) {
            return t.length >= 2 && (LB.inhalt.WOERTER.some(function (w) { return w.text === t; }) || / |!/.test(t));
        }));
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
