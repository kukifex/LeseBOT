/* Spieltest "Blitz-Scanner": spielt eine ganze Runde mit kuenstlichen Klicks und meldet mit LB.testlog.
   Aufruf: dev.html?demo=1&schirm=scanner&mit=js/spiele/scanner.js,css/s-scanner.css,tests/t-scanner.js   (Shot.ps1 -WarteMs 90000)
   Schalter: halt=start | blitzt | wahl | hilfe | da | stoer | wort | ende -> dort anhalten (fuer ein Bild dieses Zustands)
             ohnelog=1 -> das Protokoll nicht ueber das Bild legen (die Ampel bleibt)
   Der Test stellt sechs Lesemomente je Runde und kurze Wartezeiten ein (Hilfe nach 12 s), damit alles in die Testzeit passt.
   Ablauf: 1 (Bild)  Scan, "Noch mal", lange warten -> Hilfe des Spiels (das Wort bleibt stehen), loesen
           2 (Wort)  zweimal daneben -> Bildstoerung, Zeit laenger, Hilfe nach Fehlgriffen, loesen
           3 (Bild)  lange warten ohne "Noch mal" -> Hilfe des Rahmens, loesen
           4 (Wort)  "Noch mal", dann zweimal daneben -> Hilfe trotzdem, Zeit an der Obergrenze, loesen
           5 (Bild), 6 (Wort) gleich passend -> Zeit kuerzer. Ergebnis-Bildschirm.
           Danach Pruefungen ohne Bildschirm: Zeitregel und Grenzen, alle Bild- und Wort-Aufgaben, Saetze. */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', log = [], blasen = [];
    var alt = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { log.push({ typ: typ, d: d || {} }); return alt.apply(this, arguments); };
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
    async function bis(fn, max) { var t = 0; while (!fn() && t < (max || 4000)) { await warte(25); t += 25; } return fn(); }
    function tippe(el) {            /* wie ein Finger: erst pointerdown (der Rahmen misst damit die Wartezeit), dann click */
        if (!el) { throw new Error('Element fehlt'); }
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function zahl(typ, f) { return log.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }
    function letztes(typ, f) { var l = log.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }); return l[l.length - 1] ? l[l.length - 1].d : null; }
    function halt(name) {
        if (HALT !== name) { return; }
        T('Halt: ' + name);
        var id = setTimeout(function () {}, 0);
        while (id >= 0) { clearTimeout(id); clearInterval(id); id--; }
        document.getAnimations().forEach(function (an) {
            try { if (an instanceof CSSTransition) { an.finish(); } else { an.currentTime = 400; an.pause(); } } catch (e) { /* egal */ }
        });
        throw { halt: true };
    }
    var G = function () { return LB.spiele.hol('scanner').test; };
    function J() { return G().jetzt(); }
    function ziel() { return J().a.zielText; }
    function karten() { return qa('.sc-karte'); }
    function passend() { return karten().filter(function (k, i) { return J().a.optionen[i].ok; }); }
    function daneben() { return karten().filter(function (k, i) { return !J().a.optionen[i].ok && !k.disabled; }); }
    function visier(k) { return q('.sc-visier').classList.contains(k); }
    function zeitEv() { return log.filter(function (e) { return e.typ === 'scanner' && e.d.was === 'zeit'; }).map(function (e) { return e.d; }); }
    function kleinWoerter(t) { return String(t).toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean); }
    function ohneUhr() { return !/\d/.test(q('.rd-feld').innerText + q('.rd-mitte').innerText) && !q('.rd-feld progress, .rd-feld meter, .rd-mitte progress, .rd-mitte meter'); }
    function zu() { return q('.sc-wahl').classList.contains('zu') && qa('.sc-tafel > span').every(function (s) { return getComputedStyle(s).visibility === 'hidden'; }); }

    /* Scan druecken, pruefen, was waehrend des Blitzes zu sehen ist, warten bis das Visier dunkel ist. Liefert die gemessene Zeit. */
    async function scanne(nr, mitPruefung) {
        var w = q('.sc-wort'), t0, dauer, soll = J().zeit, vt = zahl('versuch'), v, wr, fs;
        tippe(q('.sc-knopf')); t0 = Date.now();
        if (mitPruefung) {
            v = q('.sc-visier').getBoundingClientRect(); wr = w.getBoundingClientRect(); fs = parseFloat(getComputedStyle(w).fontSize);
            pruef(nr + ': das Wort "' + w.textContent + '" blitzt im Visier auf (' + fs + 'px), Karten umgedreht, kein Zaehler / Balken / keine Zahl im Bild',
                J().phase === 'blitz' && visier('an') && w.textContent === ziel() && LB.lernen.lesbar(w.textContent) && w.classList.contains('lesetext') && fs >= 36 &&
                wr.width > 20 && wr.left >= v.left && wr.right <= v.right && wr.top >= v.top && wr.bottom <= v.bottom && zu() && q('.sc-knopf').disabled && ohneUhr());
            tippe(karten()[0]); tippe(karten()[1]);
            pruef(nr + ': Tippen auf eine umgedrehte Karte zaehlt nicht', zahl('versuch') === vt);
        }
        if (nr === 1) { halt('blitzt'); }
        await bis(function () { return J().phase === 'wahl'; }, 4000);
        dauer = Date.now() - t0;
        pruef(nr + ': nach ' + dauer + ' ms (Soll ' + soll + ') ist das Visier dunkel, das Wort ist weg, die Karten sind offen',
            dauer >= soll - 60 && dauer <= soll + 120 && visier('dunkel') && w.textContent === '' && !zu() && !q('.sc-knopf').disabled && q('.sc-knopf .wort').textContent === 'Noch mal');
        return dauer;
    }
    /* Was man beim Waehlen sieht */
    function schau(nr) {
        var a = J().a, k = karten(), ok = true, eng = 999, klein = 999, iw = window.innerWidth, ih = window.innerHeight, texte = [], kn = q('.sc-knopf').getBoundingClientRect(), i, j, nah = 0;
        k.forEach(function (b, x) {
            var r = b.getBoundingClientRect(), t = b.querySelector('.sc-tafel'), fs = parseFloat(getComputedStyle(t).fontSize), o = a.optionen[x];
            texte.push(t.textContent);
            if (r.left < 0 || r.top < 0 || r.right > iw || r.bottom > ih) { ok = false; T(nr + ': Karte ausserhalb', false); }
            eng = Math.min(eng, r.width, r.height); klein = Math.min(klein, fs);
            if (a.stufe === 'blitz') {
                if (!t.classList.contains('lesetext') || t.textContent !== o.text || !LB.lernen.lesbar(o.text) || t.scrollWidth > t.clientWidth + 1) { ok = false; T(nr + ': Wortkarte nicht in Ordnung: ' + o.text, false); }
                if (!o.ok && G().aehnlich(a.zielText, o.text)) { nah += 1; }
            } else if (t.textContent !== o.bild || t.classList.contains('lesetext')) { ok = false; T(nr + ': Bildkarte nicht in Ordnung: ' + o.text, false); }
        });
        for (i = 0; i < a.optionen.length; i++) {
            for (j = i + 1; j < a.optionen.length; j++) {
                if (a.stufe === 'wort' && (LB.inhalt.verwechselbar(a.optionen[i].text, a.optionen[j].text) || a.optionen[i].bild === a.optionen[j].bild)) { ok = false; T(nr + ': verwechselbare Bilder: ' + a.optionen[i].text + ' / ' + a.optionen[j].text, false); }
                if (a.optionen[i].text === a.optionen[j].text) { ok = false; }
            }
        }
        if (a.stufe === 'wort' && q('#buehne').innerText.indexOf(a.zielText) >= 0) { ok = false; T(nr + ': das Wort steht noch irgendwo im Bild', false); }
        pruef(nr + ': ' + (a.stufe === 'blitz' ? 'kleines Wort "' + a.zielText + '", vier geschriebene Woerter [' + texte.join(' ') + '], ' + nah + ' sehen ihm aehnlich, Schrift ' + klein + 'px' :
            'Namenwort "' + a.zielText + '", vier Bilder ' + texte.join(' ') + ' (' + a.optionen.map(function (o) { return o.text; }).join(', ') + '), keine zwei verwechselbar') +
            '; kleinste Karte ' + Math.round(eng) + 'px, Knopf ' + Math.round(kn.width) + 'x' + Math.round(kn.height),
            ok && k.length === 4 && passend().length === 1 && eng >= 56 && kn.height >= 56 && kn.bottom <= ih && kn.right <= iw && (a.stufe === 'wort' || (klein >= 36 && nah === 3)) &&
            a.item === (a.stufe === 'blitz' ? 'bw-' + a.zielText : 'w-' + a.zielText.toLowerCase()) && a.art === 'scanner' && ohneUhr());
    }

    /* ---------- Pruefungen ohne Bildschirm ---------- */
    function rein() {
        var S = LB.stand, merk = S.scanner, s, i, min = 9999, max = 0, ok, alle = G().alleNomen(), kurz = G().nomen(), kl = G().kleine(), fehler = 0, drei = 0, n = 0, bsp = [], pos = [0, 0, 0, 0];
        S.scanner = undefined; s = G().stand();
        pruef('Zeitregel: Start ' + s.ms + ' ms', s.ms === 2000 && s.folge === 0);
        G().passeAn('allein');
        ok = s.ms === 2000; G().passeAn('allein');
        pruef('zwei Treffer beim ersten Griff in Folge: 0,2 s kuerzer (' + s.ms + ')', ok && s.ms === 1800);
        G().passeAn('allein'); G().passeAn('hilfe'); G().passeAn('allein');
        pruef('Treffer – mit Hilfe – Treffer: keine Folge, Zeit bleibt (' + s.ms + ')', s.ms === 1800);
        G().passeAn('allein');
        pruef('dann noch ein Treffer: ' + s.ms, s.ms === 1600);
        G().passeAn('allein'); G().passeAn('fehl');
        pruef('ein Fehlgriff: 0,3 s laenger (' + s.ms + '), Folge beginnt neu', s.ms === 1900 && s.folge === 0);
        for (i = 0; i < 80; i++) { G().passeAn('allein'); min = Math.min(min, s.ms); }
        pruef('80 Treffer in Folge: nie unter 0,6 s (kleinster Wert ' + min + ', jetzt ' + s.ms + ')', min === 600 && s.ms === 600);
        for (i = 0; i < 30; i++) { G().passeAn('fehl'); max = Math.max(max, s.ms); }
        pruef('30 Fehlgriffe: nie ueber 2,5 s (groesster Wert ' + max + ', jetzt ' + s.ms + ')', max === 2500 && s.ms === 2500);
        S.scanner = { ms: 99999, folge: -3 }; ok = G().stand().ms === 2000 && G().stand().folge === 0; S.scanner = { ms: 'x' };
        pruef('kaputter gespeicherter Wert wird auf den Start gesetzt', ok && G().stand().ms === 2000);
        S.scanner = merk;
        /* alle Namenwoerter: vier Bilder, eins passt, nie zwei verwechselbare */
        alle.forEach(function (w) {
            var k, a, o, x, y, gut;
            for (k = 0; k < 3; k++) {
                a = G().bildAufgabe(w, alle); n += 1;
                if (!a) { fehler += 1; if (fehler < 4) { T('keine Aufgabe fuer ' + w.text, false); } continue; }
                o = a.optionen; gut = o.filter(function (z) { return z.ok; }).length === 1 && o.filter(function (z) { return z.ok; })[0].text === w.text && a.item === w.id && a.stufe === 'wort' && a.art === 'scanner' &&
                    a.spiel === 'scanner' && LB.lernen.lesbar(a.zielText) && o.every(function (z) { return !!z.bild; });
                for (x = 0; x < o.length; x++) { for (y = x + 1; y < o.length; y++) { if (LB.inhalt.verwechselbar(o[x].text, o[y].text) || o[x].bild === o[y].bild) { gut = false; } } }
                if (o.length === 3) { drei += 1; } else if (o.length !== 4) { gut = false; }
                if (!gut) { fehler += 1; if (fehler < 4) { T('Bild-Aufgabe nicht in Ordnung: ' + w.text + ' -> ' + o.map(function (z) { return z.text; }).join(' '), false); } }
                o.forEach(function (z, j) { if (z.ok) { pos[j] += 1; } });
                if (k === 0 && ['Hase', 'Hund', 'Mond'].indexOf(w.text) >= 0) { bsp.push(w.text + ': ' + o.filter(function (z) { return !z.ok; }).map(function (z) { return z.text + ' ' + z.bild; }).join(', ')); }
            }
        });
        pruef(n + ' Bild-Aufgaben aus ' + alle.length + ' Namenwoertern: genau ein passendes Bild, nie zwei verwechselbare zusammen (' + drei + ' mit nur drei Bildern)', fehler === 0 && n > 0 && drei === 0);
        T('Beispiele: ' + bsp.join(' | '));
        pruef('Platz des passenden Bildes gleichmaessig: ' + pos.join(' / '), pos.every(function (p) { return p > n * 0.17; }));
        var vorratLK = LB.lernen.pool ? LB.lernen.pool() : null;
        pruef('auf einen Blick: gezogen werden ' + kurz.length + ' Namenwoerter mit hoechstens ' + G().KURZ + ' Buchstaben (von ' + alle.length + ')' +
            (vorratLK ? ', alle aus dem Vorrat des Lernkerns bis zur Bau-Stufe des Kindes (' + vorratLK.length + ' Woerter, z. B. ' + kurz.slice(0, 5).map(function (w) { return w.text; }).join(' ') + ')' : ''),
            kurz.length >= 6 && kurz.every(function (w) { return w.text.length <= G().KURZ; }) && (!vorratLK || vorratLK.length < 6 || kurz.every(function (w) { return vorratLK.indexOf(w) >= 0; })));
        fehler = 0; n = 0;
        kl.forEach(function (w) {
            var k, a, t;
            for (k = 0; k < 4; k++) {
                a = G().wortAufgabe(w, kl); n += 1; t = a.optionen.map(function (o) { return o.text; });
                if (!(t.length === 4 && a.optionen.filter(function (o) { return o.ok; }).length === 1 && a.optionen.filter(function (o) { return o.ok; })[0].text === w.text && a.item === w.id && a.stufe === 'blitz' &&
                    a.art === 'scanner' && t.every(function (x, j) { return t.indexOf(x) === j && LB.lernen.lesbar(x) && (x === w.text || G().aehnlich(w.text, x)); }))) {
                    fehler += 1; if (fehler < 4) { T('Wort-Aufgabe nicht in Ordnung: ' + w.text + ' -> ' + t.join(' '), false); }
                }
            }
        });
        pruef(n + ' Wort-Aufgaben aus ' + kl.length + ' kleinen Woertern: vier lesbare Woerter, eins passt, die anderen sehen aehnlich aus', fehler === 0 && n > 0);
        pruef('kleine Woerter kommen aus dem Vorrat des Blitz-Funks (hier die ersten ' + G().kleineVorrat().length + ': ' + G().kleineVorrat().map(function (w) { return w.text; }).join(' ') + ')',
            G().kleineVorrat().length === Math.max(6, (S.blitz && S.blitz.pool) || 0));
        var alleBw = LB.inhalt.BLITZ.map(function (w) { return w.text; }), saetze = [G().ANSAGE.wort, G().ANSAGE.blitz, G().INTRO, 'Jetzt bleibt dein Wort stehen. Schau genau!'].concat(G().STOER);
        var drin = saetze.filter(function (x) { return kleinWoerter(x).some(function (w) { return alleBw.indexOf(w) >= 0; }); });
        pruef('Ansagen, Einstieg und Pannen enthalten keines der kleinen Woerter' + (drin.length ? ': ' + drin.join(' | ') : ''), drin.length === 0);
        pruef('Einstieg nennt Krakel: "' + G().INTRO + '"', /Krakel/.test(G().INTRO));
        pruef('keine verbotenen Woerter in Saetzen und Sprechblasen (' + blasen.length + ' Blasen)', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(saetze.concat(blasen).join(' ')));
    }

    async function lauf() {
        var S = LB.stand, n, r, vt, f, p, item, d, z, e;
        var sp = LB.spiele.hol('scanner'), nom = G().alleNomen();
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight);
        pruef('angemeldet: art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp) + ' (' + nom.length + ' Namenwoerter lesbar' + (nom.length < 8 ? ': ' + nom.map(function (w) { return w.text; }).join(' ') : '') + ')',
            sp && sp.art === 'lesen' && sp.ab === 6 && sp.n === 'Blitz-Scanner' && LB.spiele.bereit(sp) === (nom.length >= 6));
        if (q('.hinweis')) {
            r = q('.hinweis button').getBoundingClientRect();
            pruef('zu wenig Stoff (' + S.grapheme.bekannt.join(' ') + '): Hinweis statt Spiel, Zurueck-Knopf ' + Math.round(r.width) + 'x' + Math.round(r.height), !LB.spiele.bereit(sp) && nom.length < 6 && r.height >= 56);
            S.zaehler.leseRunden = 9;
            pruef('wird dann auch nicht zur Wahl angeboten', LB.spiele.lesespiele().every(function (s) { return s.id !== 'scanner'; }));
            tippe(q('.hinweis button')); await warte(300);
            pruef('Zurueck fuehrt in den Hangar', LB.app.aktuell() === 'hangar');
            pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
            return;
        }
        /* sechs Lesemomente, kurze Wartezeiten – dann die Runde frisch beginnen */
        S.einstellungen.runde = 6; S.einstellungen.hilfeNach = 12; S.einstellungen.wiederholNach = 5; delete S.gesehen.scanner; S.scanner = undefined;
        log.length = 0; blasen.length = 0;
        LB.app.zeige('scanner'); await warte(900);
        n = 6;

        /* ---- 1 (Bild): Scan, Noch mal, warten ---- */
        r = q('.sc-knopf').getBoundingClientRect();
        pruef('Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte; Einstieg des Spiels (mit Krakel) als Sprechblase', !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && blasen.indexOf(G().INTRO) >= 0 && /Krakel/.test(G().INTRO));
        pruef('1: vor dem Scan: Zielkreis im Visier, kein Wort, Karten umgedreht, Knopf "' + q('.sc-knopf .wort').textContent + '" ' + Math.round(r.width) + 'x' + Math.round(r.height) + ', Anzeigezeit ' + J().zeit + ' ms (nirgends im Bild)',
            J().phase === 'bereit' && visier('bereit') && q('.sc-wort').textContent === '' && zu() && q('.sc-knopf .wort').textContent === 'Scan' && r.height >= 56 && J().zeit === 2000 &&
            q('#buehne').innerText.indexOf(ziel()) < 0 && ohneUhr() && J().a.stufe === 'wort');
        vt = zahl('versuch'); tippe(karten()[0]);
        pruef('1: Karte antippen vor dem Scan zaehlt nicht', zahl('versuch') === vt && J().phase === 'bereit');
        halt('start');
        await scanne(1, true);
        schau(1);
        halt('wahl');
        item = J().a.item;
        tippe(q('.sc-knopf')); await warte(100);
        e = letztes('scanner');
        pruef('1: "Noch mal" zeigt das Wort noch einmal, Karten solange umgedreht; steht in der Auswertung (scanner: nochmal, ' + (e && e.ms) + ' ms)',
            J().phase === 'blitz' && visier('an') && q('.sc-wort').textContent === ziel() && zu() && e && e.was === 'nochmal' && e.item === item && e.ms === 2000 && J().a.hilfe === true);
        d = Date.now(); await bis(function () { return J().phase === 'wahl'; }, 4000); d = Date.now() - d + 100;
        pruef('1: wieder gleich lang (' + d + ' ms), danach dunkel', d >= 1940 && d <= 2120 && visier('dunkel') && q('.sc-wort').textContent === '');
        tippe(q('.rd-ohr')); await warte(200);
        pruef('1: Ohr-Knopf sagt die Ansage noch einmal', zahl('anleitung', function (x) { return !x.auto; }) === 1 && blasen.indexOf(G().ANSAGE.wort) >= 0);
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        pruef('1: Ansage von selbst wiederholt (' + zahl('anleitung', function (x) { return x.auto; }) + 'x)', zahl('anleitung', function (x) { return x.auto; }) >= 1);
        pruef('1: nach "Noch mal" und langem Warten hilft das Spiel selbst (hilfe: wartezeit)', zahl('hilfe', function (x) { return x.grund === 'wartezeit' && x.item === item && x.spiel === 'scanner'; }) === 1 && zahl('hilfe') === 1);
        pruef('1: Hilfe = das Wort bleibt stehen, waehrend die Karten offen sind', visier('an') && visier('bleibt') && q('.sc-wort').textContent === ziel() && !zu() && J().phase === 'wahl' && q('.sc-knopf').disabled);
        halt('hilfe');
        p = passend()[0]; z = ziel(); tippe(p); await warte(300);
        pruef('1: Scan komplett – ' + q('.sc-fbild').textContent + ' mit dem Wort "' + q('.sc-fwort').textContent + '" hergebeamt', visier('da') && q('.sc-fbild').textContent === J().a.optionen[karten().indexOf(p)].bild &&
            q('.sc-fwort').textContent === z && q('.sc-fwort').classList.contains('lesetext') && parseFloat(getComputedStyle(q('.sc-fwort')).fontSize) >= 36 && p.classList.contains('gut'));
        r = letztes('lesemoment'); e = zeitEv();
        pruef('1: Lesemoment ' + r.item + ' (' + r.stufe + ', ' + r.art + ') nicht allein (Noch mal), 1 Versuch; Ereignis scanner { ms: ' + e[0].ms + ', ok: ' + e[0].ok + ' }',
            r.item === item && /^w-/.test(r.item) && r.stufe === 'wort' && r.art === 'scanner' && r.spiel === 'scanner' && r.selbst === false && r.hilfe === true && r.versuche === 1 &&
            e.length === 1 && e[0].ms === 2000 && e[0].ok === false && e[0].nochmal === 1 && S.scanner.ms === 2000);
        halt('da');
        await warte(2300);

        /* ---- 2 (Wort): zweimal daneben ---- */
        pruef('2: jetzt ein kleines Wort (' + J().a.item + '), Visier wieder bereit', J().a.stufe === 'blitz' && /^bw-/.test(J().a.item) && J().phase === 'bereit' && zu() && q('.sc-fwort').textContent === '');
        await scanne(2, true);
        schau(2);
        halt('wort');
        vt = zahl('versuch');
        f = daneben()[0]; tippe(f); await warte(300);
        r = letztes('versuch');
        pruef('2: daneben = Versuch ("' + r.wahl + '" statt "' + r.ziel + '"), Bildstoerung; Anzeigezeit sofort 0,3 s laenger (' + S.scanner.ms + ')',
            zahl('versuch') === vt + 1 && r.ok === false && r.ziel === ziel() && r.anz === 4 && visier('stoer') && S.scanner.ms === 2300 && S.scanner.folge === 0);
        halt('stoer');
        e = zahl('scanner'); tippe(passend()[0]); tippe(q('.sc-knopf'));
        pruef('2: waehrend der Stoerung sind Karten und Knopf gesperrt', zahl('versuch') === vt + 1 && zahl('scanner') === e);
        await warte(2600);
        pruef('2: diese Karte ist aus, noch keine Hilfe', f.disabled && f.classList.contains('leer') && !visier('stoer') && !visier('bleibt') && zahl('hilfe') === 1);
        f = daneben()[0]; tippe(f); await warte(3000);
        pruef('2: zweiter Fehlgriff -> Hilfe (Fehlgriffe): das Wort bleibt stehen; Zeit nicht noch einmal laenger (' + S.scanner.ms + ')', zahl('versuch') === vt + 2 &&
            zahl('hilfe', function (x) { return x.grund === 'fehlgriffe'; }) === 1 && visier('bleibt') && q('.sc-wort').textContent === ziel() && S.scanner.ms === 2300);
        z = ziel(); tippe(passend()[0]); await warte(300);
        r = letztes('lesemoment'); e = zeitEv();
        pruef('2: geloest mit 3 Versuchen; das Wort steht gross im Visier; Ereignis scanner { ms: ' + e[1].ms + ', ok: ' + e[1].ok + ' }', r.versuche === 3 && r.selbst === false && r.stufe === 'blitz' && visier('da') && visier('nurwort') &&
            q('.sc-fwort').textContent === z && e[1].ms === 2000 && e[1].ok === false);
        await warte(2300);

        /* ---- 3 (Bild): warten ohne "Noch mal" -> Hilfe des Rahmens ---- */
        d = await scanne(3, false);
        pruef('3: die laengere Zeit gilt jetzt wirklich (' + d + ' ms)', d >= 2240 && J().zeit === 2300);
        schau(3);
        item = J().a.item;
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        pruef('3: langes Warten -> Hilfe des Rahmens (hilfe: wartezeit), das Wort bleibt stehen', zahl('hilfe', function (x) { return x.grund === 'wartezeit' && x.item === item; }) === 1 && zahl('hilfe') === 3 &&
            visier('bleibt') && q('.sc-wort').textContent === ziel() && !zu());
        /* das laengste Wort der Liste probeweise ins Visier schreiben: das Spiel misst nach und verkleinert die Schrift */
        var w = q('.sc-wort'), altW = w.textContent, vr, wr;
        w.textContent = 'Regenbogen'; window.dispatchEvent(new Event('resize'));
        vr = q('.sc-visier').getBoundingClientRect(); wr = w.getBoundingClientRect();
        pruef('3: auch ein Wort mit zehn Buchstaben passt ganz ins Visier (Schrift dann ' + parseFloat(getComputedStyle(w).fontSize) + 'px)', parseFloat(getComputedStyle(w).fontSize) >= 36 && wr.left >= vr.left + 8 && wr.right <= vr.right - 8);
        w.textContent = altW; window.dispatchEvent(new Event('resize'));
        tippe(passend()[0]); await warte(300);
        r = letztes('lesemoment');
        pruef('3: geloest, nicht allein', r.selbst === false && r.hilfe === true && r.versuche === 1 && S.scanner.ms === 2300);
        await warte(2300);

        /* ---- 4 (Wort): Noch mal, dann zweimal daneben ---- */
        await scanne(4, false);
        schau(4);
        tippe(q('.sc-knopf')); await bis(function () { return J().phase === 'blitz'; }, 500); await bis(function () { return J().phase === 'wahl'; }, 4000);
        f = daneben()[0]; tippe(f); await warte(2700);
        pruef('4: Fehlgriff nach "Noch mal": Zeit an der Obergrenze (' + S.scanner.ms + ', nie ueber 2500)', S.scanner.ms === 2500 && !visier('bleibt'));
        vt = zahl('hilfe');
        f = daneben()[0]; tippe(f); await warte(3000);
        pruef('4: zweiter Fehlgriff nach "Noch mal": die Hilfe kommt trotzdem (hilfe: fehlgriffe), das Wort bleibt stehen', zahl('hilfe') === vt + 1 && letztes('hilfe').grund === 'fehlgriffe' &&
            letztes('hilfe').item === J().a.item && visier('bleibt') && q('.sc-wort').textContent === ziel());
        tippe(passend()[0]); await warte(300);
        r = letztes('lesemoment');
        pruef('4: geloest mit 3 Versuchen', r.versuche === 3 && r.selbst === false && S.scanner.ms === 2500);
        await warte(2300);

        /* ---- 5 (Bild), 6 (Wort): gleich passend ---- */
        d = await scanne(5, false);
        schau(5);
        z = ziel(); tippe(passend()[0]); await warte(300);
        r = letztes('lesemoment');
        pruef('5: allein geloest (' + r.item + ') nach ' + d + ' ms Anzeige; ein Treffer aendert die Zeit noch nicht (' + S.scanner.ms + ')', r.selbst === true && r.versuche === 1 && r.ziel === z && S.scanner.ms === 2500 && S.scanner.folge === 1);
        await warte(2300);
        await scanne(6, false);
        schau(6);
        var taf = qa('.sc-tafel'), altT = taf.map(function (t) { return t.firstChild.textContent; }), lang = ['nicht', 'schon', 'bist', 'eine'];
        taf.forEach(function (t, j) { t.firstChild.textContent = lang[j]; }); window.dispatchEvent(new Event('resize'));
        pruef('6: auch die laengsten kleinen Woerter passen ganz auf die Karten (Schrift dann ' + parseFloat(getComputedStyle(taf[0]).fontSize) + 'px)',
            parseFloat(getComputedStyle(taf[0]).fontSize) >= 36 && taf.every(function (t) { return t.scrollWidth <= t.clientWidth + 1; }));
        taf.forEach(function (t, j) { t.firstChild.textContent = altT[j]; }); window.dispatchEvent(new Event('resize'));
        z = ziel(); tippe(passend()[0]); await warte(300);
        r = letztes('lesemoment');
        pruef('6: allein geloest (' + r.item + '); zweiter Treffer in Folge: Anzeigezeit 0,2 s kuerzer (' + S.scanner.ms + ')', r.selbst === true && r.versuche === 1 && r.ziel === z && S.scanner.ms === 2300 && S.scanner.folge === 0);
        halt('ende');
        var text = q('#buehne').innerText, items = log.filter(function (x) { return x.typ === 'lesemoment'; }).map(function (x) { return x.d.item; });
        await warte(3200);
        r = letztes('runde'); e = zeitEv();
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis') && r && r.spiel === 'scanner' && r.n === n && r.selbst === 2 && r.abbruch === false && S.akku >= 1);
        pruef('Eintraege der Runde: ' + items.join(' ') + ' (Bild und kleines Wort im Wechsel)', zahl('lesemoment') === n && zahl('versuch') === n + 4 &&
            items.every(function (x, j) { return items.indexOf(x) === j && /^(w|bw)-/.test(x) && (/^bw-/.test(x)) === (j % 2 === 1); }));
        pruef('Anzeigezeit in den Ereignissen (scanner: ms / ok): ' + e.map(function (x) { return x.ms + (x.ok ? ' ja' : ' nein'); }).join(', '),
            e.length === n && e.map(function (x) { return x.ms; }).join() === '2000,2000,2300,2300,2500,2500' && e.map(function (x) { return x.ok ? 1 : 0; }).join('') === '000011');
        pruef('keine verbotenen Woerter im Spiel', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(text));
        rein();
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e) + (e && e.stack ? ' ' + String(e.stack).split('\n')[1] : ''), false); } });
        }, 600);
    });
})();
