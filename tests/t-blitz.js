/* Spieltest "Blitz-Funk": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=blitz&mit=js/spiele/blitz.js,css/s-blitz.css,tests/t-blitz.js   (Shot.ps1 -WarteMs 90000)
   Die Stimme des Geraets ist ersetzt: LB.ton.sprich schreibt nur mit, was gesprochen wuerde (Text und Tempo).
   Ohne Schalter: eine ganze Runde mit Stimme, danach zwei Lesemomente der stillen Fassung (Abbruch mit dem Kreuz).
   Der Test stellt kurze Wartezeiten ein (Hilfe nach 12 s), damit beides in die Testzeit passt.
   Schalter: stumm=1                                   -> die ganze Runde in der stillen Fassung (als haette das Geraet keine deutsche Stimme)
             halt=start | zeigt | hilfe | blitz | panne | ende -> dort anhalten (fuer ein Bild dieses Zustands)
             ohnelog=1                                 -> das Protokoll nicht ueber das Bild legen (die Ampel bleibt)
   Ablauf: 1. Lesemoment: Lautsprecher, Ohr, lange warten (Ansage von selbst, Hilfe), loesen.
           2. Lesemoment: zweimal daneben (Zischen, dann Hilfe), loesen. 3. bis 5.: gleich passend. Ergebnis-Bildschirm.
           Danach Pruefungen ohne Bildschirm: Wahlmoeglichkeiten aller Woerter, Vorrat waechst, Saetze. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', STUMM = P.get('stumm') === '1', log = [], gesprochen = [], blasen = [];
    var echteStimmen = LB.ton.stimmen().length;
    var alt = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { log.push({ typ: typ, d: d || {} }); return alt.apply(this, arguments); };
    /* Stimme ersetzen: nichts wird wirklich gesprochen */
    LB.ton.hatStimme = function () { return !STUMM; };
    LB.ton.sprich = function (text) { gesprochen.push({ text: String(text), tempo: LB.stand.einstellungen.stimmTempo }); };
    if (window.speechSynthesis) { try { window.speechSynthesis.speak = function () {}; } catch (e) { /* egal */ } }
    if (P.get('ohnelog')) { document.write('<style>#testlog { display: none; }</style>'); }
    new MutationObserver(function (l) {
        l.forEach(function (x) { Array.prototype.forEach.call(x.addedNodes, function (n) { if (n.classList && n.classList.contains('fx-blase')) { blasen.push(n.textContent); } }); });
    }).observe(document.documentElement, { childList: true, subtree: true });

    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    async function bis(fn, max) { var t = 0; while (!fn() && t < (max || 4000)) { await warte(50); t += 50; } return fn(); }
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
    var G = function () { return LB.spiele.hol('blitz').test; };
    function ziel() { return G().jetzt().a.zielText; }
    function masten() { return qa('.bz-mast'); }
    function schild(m) { return m.querySelector('.bz-schild').textContent; }
    function passend() { var z = ziel(); return masten().filter(function (m) { return schild(m) === z; }); }
    function daneben() { var z = ziel(); return masten().filter(function (m) { return schild(m) !== z && !m.disabled; }); }
    function spricht() { return gesprochen.length ? gesprochen[gesprochen.length - 1] : { text: '', tempo: 0 }; }
    function kleinWoerter(t) { return String(t).toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean); }

    /* Was man sieht: vier Masten, lesbar, gross genug, nichts ausserhalb, genau ein passender */
    function schau(nr) {
        var m = masten(), ok = true, klein = 999, eng = 999, iw = window.innerWidth, ih = window.innerHeight, texte = [], z = ziel(), l = q('.bz-laut').getBoundingClientRect();
        m.forEach(function (b) {
            var r = b.getBoundingClientRect(), s = b.querySelector('.bz-schild'), fs = parseFloat(getComputedStyle(s).fontSize), sr = s.getBoundingClientRect();
            texte.push(s.textContent);
            if (!LB.lernen.lesbar(s.textContent)) { ok = false; T(nr + ': nicht lesbar: ' + s.textContent, false); }
            if (!s.classList.contains('lesetext')) { ok = false; T(nr + ': Schild ohne lesetext', false); }
            if (s.textContent !== s.textContent.toLowerCase()) { ok = false; T(nr + ': nicht klein geschrieben: ' + s.textContent, false); }
            if (r.left < 0 || r.top < 0 || r.right > iw || r.bottom > ih) { ok = false; T(nr + ': Mast ausserhalb', false); }
            if (s.scrollWidth > s.clientWidth + 1) { ok = false; T(nr + ': Wort passt nicht auf das Schild: ' + s.textContent, false); }
            klein = Math.min(klein, fs); eng = Math.min(eng, r.width, r.height, sr.height);
        });
        var doppelt = texte.filter(function (t, i) { return texte.indexOf(t) !== i; }).length;
        var nah = texte.filter(function (t) { return t !== z && G().aehnlich(z, t); }).length;
        pruef(nr + ': Funk "' + z + '", Masten [' + texte.join(' ') + '], ' + nah + ' davon sehen ihm aehnlich; Schrift ' + klein + 'px, kleinste Tippflaeche ' + Math.round(eng) + 'px, Lautsprecher ' + Math.round(l.width) + 'px',
            ok && m.length === 4 && passend().length === 1 && !doppelt && nah === 3 && klein >= 36 && eng >= 56 && l.width >= 56 && l.height >= 56 && l.bottom <= ih);
        if (!STUMM) { pruef(nr + ': kein Hoer-Zwilling zur Wahl (im/in, am/an …)', texte.every(function (t) { return !G().hoergleich(z, t); })); }
    }
    async function loese() { tippe(passend()[0]); await warte(300); }

    /* ---------- Pruefungen ohne Bildschirm ---------- */
    function rein() {
        var S = LB.stand, liste = G().lesbare(), fehler = 0, pos = [0, 0, 0, 0], bsp = [], n = 0, merkStand = S.blitz, merkItems = S.lernen.items, i, ev0;
        [true, false].forEach(function (ton) {
            liste.forEach(function (w) {
                var k, a, t, ok, kand = liste.filter(function (x) { return x.id !== w.id && G().aehnlich(w.text, x.text) && !(ton && G().hoergleich(w.text, x.text)); }).length;
                for (k = 0; k < 6; k++) {
                    a = G().baue(w, liste, ton); n += 1; t = a.optionen.map(function (o) { return o.text; });
                    ok = a.optionen.length === 4 && a.optionen.filter(function (o) { return o.ok; }).length === 1 && a.optionen.filter(function (o) { return o.ok; })[0].text === w.text &&
                        t.every(function (x, j) { return t.indexOf(x) === j && LB.lernen.lesbar(x); }) && a.item === w.id && a.stufe === 'blitz' && a.art === 'blitz' && a.spiel === 'blitz' && a.zielText === w.text &&
                        (kand < 3 || a.optionen.every(function (o) { return o.ok || G().aehnlich(w.text, o.text); })) &&
                        (!ton || a.optionen.every(function (o) { return !G().hoergleich(w.text, o.text); }));
                    if (!ok) { fehler += 1; if (fehler < 4) { T('Wahl nicht in Ordnung: ' + w.text + ' -> ' + t.join(' '), false); } }
                    a.optionen.forEach(function (o, j) { if (o.ok) { pos[j] += 1; } });
                    if (k === 0 && !ton && ['der', 'im', 'ich', 'und', 'nicht'].indexOf(w.text) >= 0) { bsp.push(w.text + ': ' + t.filter(function (x) { return x !== w.text; }).join(' ')); }
                }
            });
        });
        pruef(n + ' Aufgaben aus ' + liste.length + ' Woertern: je 4 lesbare Woerter, genau eins passt, die drei anderen sehen aehnlich aus (gleicher Anfang oder gleiche Laenge)', fehler === 0 && n > 0);
        T('Beispiele: ' + bsp.join(' | '));
        pruef('Platz des passenden Mastes gleichmaessig: ' + pos.join(' / '), pos.every(function (p) { return p > n * 0.17; }));
        /* Vorrat: beginnt mit den ersten sechs, waechst um drei, sobald zwei Drittel zweimal beim ersten Griff geloest sind */
        S.blitz = undefined; S.lernen.items = {}; ev0 = zahl('blitz', function (d) { return d.was === 'vorrat'; });
        var v = G().vorrat(liste).map(function (w) { return w.text; });
        pruef('Vorrat am Anfang: ' + v.join(' ') + ' (die ersten ' + G().START + ' der Liste)', S.blitz.pool === 6 && v.join() === liste.slice(0, 6).map(function (w) { return w.text; }).join());
        function sicher(k, ok) { for (i = 0; i < k; i++) { S.lernen.items[liste[i].id] = { n: 3, ok: ok, s: ok, z: 1 }; } }
        sicher(6, 1);
        pruef('alle sechs erst EINMAL beim ersten Griff: Vorrat bleibt', G().erweitere(liste) === false && S.blitz.pool === 6);
        sicher(3, 2);
        pruef('drei von sechs zweimal beim ersten Griff: Vorrat bleibt', G().erweitere(liste) === false && S.blitz.pool === 6);
        sicher(4, 2);
        var gewachsen = G().erweitere(liste);
        pruef('vier von sechs: Vorrat waechst auf 9 (' + G().vorrat(liste).slice(6).map(function (w) { return w.text; }).join(' ') + ' dazu), Ereignis geschrieben',
            gewachsen === true && S.blitz.pool === 9 && G().vorrat(liste).length === 9 && zahl('blitz', function (d) { return d.was === 'vorrat'; }) === ev0 + 1 && letztes('blitz').n === 9);
        pruef('gleich noch einmal: bleibt bei 9 (erst 4 von 9 sicher)', G().erweitere(liste) === false && S.blitz.pool === 9);
        sicher(6, 2);
        pruef('sechs von neun: waechst auf 12', G().erweitere(liste) === true && S.blitz.pool === 12);
        sicher(liste.length, 2);
        for (i = 0; i < 40; i++) { G().erweitere(liste); }
        pruef('alles sicher: Vorrat endet bei der ganzen Liste (' + S.blitz.pool + ' von ' + liste.length + ')', S.blitz.pool === liste.length && G().erweitere(liste) === false);
        S.blitz = merkStand; S.lernen.items = merkItems;
        /* eigene Verwechsler (fuehrt der Lernkern: LB.lernen.verwechselt) kommen als falsche Moeglichkeit bevorzugt wieder */
        if (LB.lernen.verwechselt) {
            var merkV = S.lernen.verw, der = liste.filter(function (w) { return w.text === 'der'; })[0], immer = 0, ohne = 0;
            function mitNur() { return G().baue(der, liste, false).optionen.some(function (o) { return o.text === 'nur'; }) ? 1 : 0; }
            S.lernen.verw = {}; for (i = 0; i < 20; i++) { ohne += mitNur(); }
            S.lernen.verw = { 'der>nur': 2 }; for (i = 0; i < 20; i++) { immer += mitNur(); }
            S.lernen.verw = merkV;
            pruef('eigene Verwechsler kommen bevorzugt wieder: nach "der → nur" steht "nur" in ' + immer + ' von 20 Aufgaben zu "der" (ohne den Eintrag in ' + ohne + ')', immer === 20 && ohne < 20);
        } else { T('Lernkern fuehrt keine Verwechsler: Pruefung uebersprungen'); }
        /* Saetze: sagen, was zu tun ist; nie ein Blitzwort darin (in der Sprechblase steht nie die Loesung) */
        var alle = LB.inhalt.BLITZ.map(function (w) { return w.text; }), saetze = [G().ANSAGE.ton, G().ANSAGE.stumm, G().INTRO, 'Schau, dieser Mast leuchtet!'].concat(G().ZISCH);
        var drin = saetze.filter(function (s) { return kleinWoerter(s).some(function (w) { return alle.indexOf(w) >= 0; }); });
        pruef('Ansagen, Einstieg und Pannen enthalten kein einziges Blitzwort' + (drin.length ? ': ' + drin.join(' | ') : ''), drin.length === 0);
        pruef('Einstieg nennt Krakel: "' + G().INTRO + '"', /Krakel/.test(G().INTRO));
        pruef('keine verbotenen Woerter in Saetzen und Sprechblasen (' + blasen.length + ' Blasen)', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(saetze.concat(blasen).join(' ')));
    }

    var S, n, item, L = '', blasenAb = 0;
    function zeigt() { return q('.bz-schirm').classList.contains('zeigt'); }
    function verdeckt() { return q('.bz-reihe').classList.contains('verdeckt'); }

    /* ---- 1. Lesemoment: Funk oder Zeigen, Knopf, Ohr; mit mitWarten auch Ansage von selbst und Hilfe nach langem Warten ---- */
    async function moment1(mitWarten) {
        var r, vt, g0, t0, dauer, p, h0 = zahl('hilfe'), a0 = zahl('anleitung', function (d) { return !d.auto; }), b0 = zahl('blitz', function (d) { return d.was === 'nochmal'; });
        pruef(L + 'Fassung: ' + (G().jetzt().ton ? 'mit Stimme' : 'still'), G().jetzt().ton === !STUMM);
        item = G().jetzt().a.item;
        if (STUMM) {
            pruef(L + '1: vor dem Zeigen sind die Schilder aus', verdeckt() && getComputedStyle(q('.bz-schild')).color === 'rgba(0, 0, 0, 0)');
            vt = zahl('versuch'); tippe(masten()[0]); tippe(masten()[1]);
            pruef(L + '1: Tippen auf ein Schild, das aus ist, zaehlt nicht', zahl('versuch') === vt);
            await bis(zeigt, 3000);
            t0 = Date.now(); r = q('.bz-swort');
            pruef(L + '1: das Wort "' + r.textContent + '" steht auf Pikos Bildschirm (' + parseFloat(getComputedStyle(r).fontSize) + 'px), Schilder aus',
                r.textContent === ziel() && r.classList.contains('lesetext') && parseFloat(getComputedStyle(r).fontSize) >= 36 && r.getBoundingClientRect().width > 20 &&
                r.scrollWidth <= q('.bz-schirm').clientWidth && verdeckt());
            halt('zeigt');
            await bis(function () { return !zeigt(); }, 4000);
            dauer = Date.now() - t0;
            pruef(L + '1: nach ' + dauer + ' ms ist das Wort weg und die Schilder sind an', dauer >= 1900 && dauer <= 2200 && q('.bz-swort').textContent === '' && !verdeckt());
            pruef(L + '1: nichts gesprochen', gesprochen.length === 0);
        } else {
            await warte(1600);
            pruef('1: nach der Ansage funkt Piko das Wort einmal: "' + gesprochen.map(function (g) { return g.text; }).join('", "') + '"', gesprochen.length === 1 && gesprochen[0].text === ziel() && gesprochen[0].tempo === S.einstellungen.stimmTempo);
        }
        pruef(L + '1: Einstieg des Spiels (mit Krakel) als Sprechblase', blasen.slice(blasenAb).indexOf(G().INTRO) >= 0 && /Krakel/.test(G().INTRO) && S.gesehen.blitz === 1);
        schau(L + '1');
        halt('start');
        g0 = gesprochen.length;
        tippe(q('.bz-laut')); await warte(200);
        r = letztes('blitz');
        if (STUMM) {
            pruef(L + '1: Knopf zeigt das Wort noch einmal, Schilder solange aus; steht in der Auswertung (blitz: nochmal)', zeigt() && q('.bz-swort').textContent === ziel() &&
                verdeckt() && r && r.was === 'nochmal' && r.ziel === ziel() && r.ton === false && zahl('blitz', function (d) { return d.was === 'nochmal'; }) === b0 + 1);
            await warte(2100);
            pruef(L + '1: danach wieder weg', !zeigt() && !verdeckt());
        } else {
            pruef('1: Lautsprecher sagt das Wort noch einmal; steht in der Auswertung (blitz: nochmal)', gesprochen.length === g0 + 1 && spricht().text === ziel() && r && r.was === 'nochmal' && r.ziel === ziel() && r.nr === 1 &&
                zahl('blitz', function (d) { return d.was === 'nochmal'; }) === b0 + 1);
        }
        g0 = gesprochen.length;
        tippe(q('.rd-ohr')); await warte(STUMM ? 300 : 1200); if (!STUMM) { await bis(function () { return gesprochen.length > g0; }, 4000); }
        pruef(L + '1: Ohr-Knopf sagt die Ansage noch einmal' + (STUMM ? ', das Wort wird wieder gezeigt' : ', danach folgt das Wort'), zahl('anleitung', function (d) { return !d.auto; }) === a0 + 1 &&
            (STUMM ? zeigt() : (gesprochen.length === g0 + 1 && spricht().text === ziel())));
        if (mitWarten) {
            g0 = gesprochen.length;
            await warte((S.einstellungen.hilfeNach + 3) * 1000);
            pruef(L + '1: Ansage von selbst wiederholt (' + zahl('anleitung', function (d) { return d.auto; }) + 'x)' + (STUMM ? '' : ', das Wort folgt jedes Mal'),
                zahl('anleitung', function (d) { return d.auto; }) >= 1 && (STUMM || gesprochen.length >= g0 + 2));
            pruef(L + '1: Hilfe nach Wartezeit steht in der Auswertung', zahl('hilfe', function (d) { return d.grund === 'wartezeit' && d.item === item && d.spiel === 'blitz'; }) === 1 && zahl('hilfe') === h0 + 1);
            pruef(L + '1: der passende Mast leuchtet', qa('.bz-mast.tipp').length === 1 && qa('.bz-mast.tipp')[0] === passend()[0]);
            if (STUMM) { pruef(L + '1: Hilfe = das Wort bleibt auf dem Bildschirm stehen, Schilder an', zeigt() && q('.bz-swort').textContent === ziel() && !verdeckt()); }
            else { pruef('1: Hilfe = das Wort wird langsam gesprochen (Tempo ' + spricht().tempo.toFixed(2) + ' statt ' + S.einstellungen.stimmTempo + '), Einstellung danach unveraendert', spricht().text === ziel() && spricht().tempo < S.einstellungen.stimmTempo * 0.8 && S.einstellungen.stimmTempo === 0.95); }
            halt('hilfe');
        } else if (STUMM) { await bis(function () { return !zeigt(); }, 3000); }
        p = passend()[0]; await loese();
        pruef(L + '1: Blitz schlaegt in den Mast, Roboter wird geladen', p.classList.contains('gut') && qa('.bz-blitz polyline').length === 2 && q('.bz-himmel').classList.contains('hell') && q('.rd-rob').classList.contains('bz-laedt'));
        r = letztes('lesemoment');
        pruef(L + '1: Lesemoment ' + r.item + ' (' + r.stufe + ', ' + r.art + ') ' + (mitWarten ? 'mit Hilfe' : 'allein') + ', 1 Versuch', r.item === item && /^bw-/.test(r.item) && r.stufe === 'blitz' && r.art === 'blitz' && r.spiel === 'blitz' &&
            r.selbst === !mitWarten && r.hilfe === !!mitWarten && r.versuche === 1);
        halt('blitz');
        await warte(2300);
    }

    /* ---- 2. Lesemoment: zweimal daneben ---- */
    async function moment2() {
        var r, vt, f, g0, h0 = zahl('hilfe');
        if (STUMM) { await bis(zeigt, 2000); await bis(function () { return !zeigt(); }, 3000); }
        pruef(L + '2: neues Wort (' + ziel() + '), Blitz und Hilfe sind weg' + (STUMM ? '' : ', Piko hat es gefunkt'), G().jetzt().a.item !== item && !q('.bz-blitz polyline') && !q('.bz-mast.tipp') && !q('.bz-mast.gut') && !q('.rd-rob').classList.contains('bz-laedt') &&
            (STUMM || spricht().text === ziel()));
        schau(L + '2');
        vt = zahl('versuch'); g0 = gesprochen.length;
        f = daneben()[0]; tippe(f); await warte(300);
        r = letztes('versuch');
        pruef(L + '2: daneben = Versuch ("' + r.wahl + '" statt "' + r.ziel + '"), es zischt nur', zahl('versuch') === vt + 1 && r.ok === false && r.ziel === ziel() && r.anz === 4 && f.classList.contains('zisch') && !q('.bz-blitz polyline'));
        halt('panne');
        tippe(passend()[0]);
        pruef(L + '2: waehrend der Panne ist das Tippen gesperrt', zahl('versuch') === vt + 1);
        await warte(2600);
        pruef(L + '2: dieser Mast ist aus, noch keine Hilfe', f.disabled && f.classList.contains('leer') && !f.classList.contains('zisch') && qa('.bz-mast.tipp').length === 0 && zahl('hilfe') === h0);
        if (!STUMM) { pruef('2: nach der Panne funkt Piko das Wort von selbst noch einmal (normales Tempo)', gesprochen.length === g0 + 1 && spricht().text === ziel() && spricht().tempo === S.einstellungen.stimmTempo); }
        g0 = gesprochen.length;
        f = daneben()[0]; tippe(f); await warte(3600);
        pruef(L + '2: zweiter Fehlgriff -> Hilfe (Fehlgriffe): Mast leuchtet' + (STUMM ? ', Wort bleibt stehen' : ', Wort langsam gesprochen'), zahl('versuch') === vt + 2 && zahl('hilfe') === h0 + 1 && letztes('hilfe').grund === 'fehlgriffe' &&
            qa('.bz-mast.tipp').length === 1 && qa('.bz-mast.tipp')[0] === passend()[0] &&
            (STUMM ? (zeigt() && q('.bz-swort').textContent === ziel() && !verdeckt()) : (gesprochen.length === g0 + 1 && spricht().text === ziel() && spricht().tempo < 0.8)));     /* genau einmal: nur das langsame Wort der Hilfe */
        await loese();
        r = letztes('lesemoment');
        pruef(L + '2: geloest mit 3 Versuchen, nicht allein', r.versuche === 3 && r.selbst === false);
    }

    /* Ohne den Schalter stumm=1: nach der Runde mit Stimme noch zwei Lesemomente der stillen Fassung, dann Abbruch mit dem Kreuz */
    async function stillKurz() {
        var r;
        STUMM = true; L = 'still ';
        delete S.gesehen.blitz; log.length = 0; gesprochen = []; blasenAb = blasen.length;
        LB.app.zeige('blitz'); await warte(300);
        T('--- stille Fassung (als haette das Geraet keine deutsche Stimme): zwei Lesemomente ---');
        await moment1(false);
        await moment2();
        tippe(q('.rd-raus')); await warte(300);
        r = letztes('runde');
        pruef('still: Kreuz bricht ab (runde: abbruch nach ' + (r && r.n) + '), nichts wurde gesprochen', r && r.spiel === 'blitz' && r.abbruch === true && r.n === 2 && !q('.rd-blitz') && gesprochen.length === 0);
    }

    async function lauf() {
        var i, r, vt, p, g0;
        var sp = LB.spiele.hol('blitz'), les = G().lesbare();
        S = LB.stand;
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + '; deutsche Stimmen auf diesem Rechner: ' + echteStimmen + '; Fassung im Test: ' + (STUMM ? 'still' : 'mit Stimme (ersetzt), danach kurz still'));
        pruef('angemeldet: art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp) + ' (' + les.length + ' haeufige kleine Woerter lesbar: ' + les.slice(0, 8).map(function (w) { return w.text; }).join(' ') + (les.length > 8 ? ' …' : '') + ')',
            sp && sp.art === 'lesen' && sp.ab === 2 && sp.n === 'Blitz-Funk' && LB.spiele.bereit(sp) === (les.length >= 6));
        if (q('.hinweis')) {
            r = q('.hinweis button').getBoundingClientRect();
            pruef('zu wenig Stoff (' + S.grapheme.bekannt.join(' ') + '): Hinweis statt Spiel, Zurueck-Knopf ' + Math.round(r.width) + 'x' + Math.round(r.height), !LB.spiele.bereit(sp) && les.length < 6 && r.height >= 56);
            S.zaehler.leseRunden = 9;
            pruef('wird dann auch nicht zur Wahl angeboten', LB.spiele.lesespiele().every(function (s) { return s.id !== 'blitz'; }));
            halt('start');
            tippe(q('.hinweis button')); await warte(300);
            pruef('Zurueck fuehrt in den Hangar', LB.app.aktuell() === 'hangar');
            pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
            return;
        }
        S.einstellungen.hilfeNach = 12; S.einstellungen.wiederholNach = 5;      /* kurze Wartezeiten, damit beide Fassungen in die Testzeit passen */
        n = S.einstellungen.runde;
        pruef('Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte; Piko und Krakel im Bild', !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && !!q('.bz-piko svg') && !!q('.bz-krakel svg'));
        await moment1(true);
        await moment2();

        /* ---- 3. bis letzter Lesemoment: gleich passend ---- */
        for (i = 3; i <= n; i++) {
            if (i === 3 && !STUMM) {
                await warte(1700); g0 = gesprochen.length; vt = zahl('versuch');      /* 200 ms nach dem Aufbau, das Wort kaeme erst nach 400 ms */
                tippe(masten()[0]);
                pruef('3: Tippen, bevor das Wort gefunkt ist, zaehlt nicht – Piko funkt es dann sofort', zahl('versuch') === vt && gesprochen.length === g0 + 1 && spricht().text === ziel());
                await warte(400);
            } else { await warte(2300); }
            if (STUMM) { await bis(zeigt, 2000); await bis(function () { return !zeigt(); }, 3000); }
            schau(i);
            if (i === n) {      /* die laengsten Woerter der Liste probeweise auf die Schilder schreiben: das Spiel misst nach und verkleinert die Schrift */
                var sch = qa('.bz-schild'), altT = sch.map(function (s) { return s.textContent; }), lang = ['nicht', 'schon', 'bist', 'eine'], fs;
                sch.forEach(function (s, j) { s.textContent = lang[j]; }); window.dispatchEvent(new Event('resize'));
                fs = parseFloat(getComputedStyle(sch[0]).fontSize);
                pruef(i + ': auch die laengsten Woerter (nicht, schon) passen ganz auf die Schilder, Schrift dann ' + fs + 'px', fs >= 36 && sch.every(function (s) { return s.scrollWidth <= s.clientWidth + 1; }));
                sch.forEach(function (s, j) { s.textContent = altT[j]; }); window.dispatchEvent(new Event('resize'));
            }
            p = ziel();
            await loese();
            r = letztes('lesemoment');
            pruef(i + ': allein geloest (' + r.item + ')', r.selbst === true && r.versuche === 1 && r.ziel === p && r.hilfe === false);
        }
        halt('ende');
        var text = q('#buehne').innerText, items = log.filter(function (e) { return e.typ === 'lesemoment'; }).map(function (e) { return e.d.item; });
        var imSpiel = gesprochen.slice();      /* was der Ergebnis-Bildschirm des Rahmens danach sagt, gehoert nicht zum Spiel */
        await warte(3200);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis') && r && r.spiel === 'blitz' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Eintraege der Runde: ' + items.join(' ') + ' – jedes Wort nur einmal, alle aus dem Vorrat', zahl('lesemoment') === n && zahl('versuch') === n + 2 &&
            items.every(function (x, j) { return items.indexOf(x) === j && G().vorrat().some(function (w) { return w.id === x; }); }));
        pruef('gesprochen wurden nur die Woerter selbst (' + imSpiel.length + 'x): ' + imSpiel.map(function (g) { return g.text; }).filter(function (x, j, l) { return l.indexOf(x) === j; }).join(' '),
            STUMM ? imSpiel.length === 0 : (imSpiel.length >= n && imSpiel.every(function (g) { return items.indexOf('bw-' + g.text) >= 0; })));
        pruef('Vorrat nach dieser Runde noch ' + S.blitz.pool + ' (drei Woerter erst einmal allein geloest)', S.blitz.pool === 6);
        pruef('keine verbotenen Woerter im Spiel', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(text));
        if (!STUMM) { await stillKurz(); }
        rein();
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e) + (e && e.stack ? ' ' + String(e.stack).split('\n')[1] : ''), false); } });
        }, 600);
    });
})();
