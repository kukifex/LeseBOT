/* Spieltest "Silben-Teppich" (js/spiele/teppich.js). Aufruf (README, "Testing a game"):
     dev.html?demo=1&schirm=teppich&mit=js/spiele/teppich.js,css/s-teppich.css,tests/t-teppich.js      (Shot.ps1 -WarteMs 90000)
   Die Stimme des Geraets wird hier vertreten (LB.ton.hatStimme / LB.ton.sprich), damit beide Fassungen geprueft werden:
   Teil A rechnet: jede Reihe hat genau eine tragende Platte, drei verschiedene lesbare Silben, die anderen teilen Mitlaut oder
          Selbstlaut oder sind das umgedrehte Paar – fuer alle Zeichen, einen fruehen Stand und m a l o i.
   Teil B: zu wenige Buchstaben -> bereit() = false und Hinweis statt Spiel.
   Teil C: ohne Stimme -> GROSSE Silbe auf der Fahne, kleine auf den Platten, nichts wird gesprochen; eine Reihe.
   Teil D: mit Stimme eine ganze Runde: Lautsprecher, Tipp in eine fremde Reihe, lange warten (Ansage, Hilfe), zweimal daneben
          (Platte weg, Hilfe), dann bis zur anderen Seite und zum Ergebnis-Bildschirm.
   Schalter: demo=wenig -> dieselbe Runde mit m a l o i (genau 6 Silben).
             halt=ohne | start | warten | panne | weg | hilfe | mitte | drueben -> dort anhalten (fuer ein Bild dieses Zustands)
             stimme=0 -> das Spiel startet ohne Stimme (nur fuer Bilder ohne diese Testdatei gedacht; der Test stellt selbst um) */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), HALT = P.get('halt') || '', log = [], gesagt = [], stimmeAn = P.get('stimme') !== '0';
    var FRUEH = ['m', 'a', 'l', 'o', 'i', 'e', 's', 'n', 't', 'r', 'u'];
    var alt = LB.speicher.ereignis;
    LB.speicher.ereignis = function (typ, d) { log.push({ typ: typ, d: d || {} }); return alt.apply(this, arguments); };
    LB.ton.hatStimme = function () { return stimmeAn; };
    LB.ton.sprich = function (t) { gesagt.push(String(t)); };

    function T(t, ok) { LB.testlog(t, ok); }
    function pruef(t, ok) { LB.testlog(t, !!ok); }
    function q(s) { return document.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    /* Piko redet mit der eingebauten Stimme erst zu Ende, die Silbe kommt danach */
    async function bisGesagt(n) { for (var i = 0; i < 60 && gesagt.length < n; i++) { await warte(100); } }
    function tippe(el) {            /* wie ein Finger: erst pointerdown (der Rahmen misst damit die Wartezeit), dann click */
        if (!el) { throw new Error('Element fehlt'); }
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function zahl(typ, f) { return log.filter(function (e) { return e.typ === typ && (!f || f(e.d)); }).length; }
    function letztes(typ) { var l = log.filter(function (e) { return e.typ === typ; }); return l[l.length - 1] ? l[l.length - 1].d : null; }
    /* Uebergaenge laufen in der schnellen Testzeit nicht mit: ans Ende stellen, damit Lage und Bild stimmen */
    function ruck() {
        if (!document.getAnimations) { return; }
        document.getAnimations().forEach(function (an) {
            if (window.CSSTransition && an instanceof window.CSSTransition) { try { an.finish(); } catch (e) { /* egal */ } }
        });
    }
    var ruckT = setInterval(ruck, 90);
    function halt(name) {
        if (HALT !== name) { return; }
        T('Halt: ' + name);
        ruck();
        var id = setTimeout(function () {}, 0);
        while (id >= 0) { clearTimeout(id); clearInterval(id); id--; }
        document.getAnimations().forEach(function (an) {
            try { if (window.CSSTransition && an instanceof window.CSSTransition) { an.finish(); } else { an.currentTime = 110; an.pause(); } } catch (e) { /* egal */ }
        });
        throw { halt: true };
    }
    function J() { return LB.teppich.jetzt(); }
    function platten(r) { return qa('.tp-platte[data-r="' + r + '"]'); }
    function sichere(r) { var j = J(), i = -1; j.reihen[r].opt.forEach(function (o, n) { if (o.ok) { i = n; } }); return q('.tp-platte[data-r="' + r + '"][data-i="' + i + '"]'); }
    function andere(r) { var s = sichere(r); return platten(r).filter(function (p) { return p !== s; }); }
    function mitZeichen(liste, fn) {
        var merk = LB.stand.grapheme.bekannt, aus;
        LB.stand.grapheme.bekannt = liste;
        try { aus = fn(); } finally { LB.stand.grapheme.bekannt = merk; }
        return aus;
    }
    /* steht der Roboter auf diesem Element? (Mitte ueber dem Element, Fuesse an seiner Unterkante) */
    function stehtAuf(el) {
        var r = q('.tp-rob').getBoundingClientRect(), e = el.getBoundingClientRect(), mx = r.left + r.width / 2;
        return mx > e.left && mx < e.right && r.bottom > e.top + Math.min(10, e.height) - 3 && r.bottom < e.bottom + 14;
    }

    /* ---------- Teil A: Reihen nachrechnen ---------- */
    function rechne(name, zeichen) {
        return mitZeichen(zeichen, function () {
            var g = LB.teppich, liste = g.vorrat(), schlecht = [], um = 0, umMoeglich = 0, reihen = 0, plan, ids = {};
            liste.forEach(function (z) {
                var i, opt, ok, texte, k = z.g[0], v = z.g[1];
                for (i = 0; i < 30; i++) {
                    opt = g.reihe(z, liste); reihen += 1;
                    ok = opt.filter(function (o) { return o.ok; }); texte = opt.map(function (o) { return o.text; });
                    if (opt.length !== 3) { schlecht.push(z.text + ': ' + opt.length + ' Platten'); }
                    if (ok.length !== 1 || ok[0].text !== z.text) { schlecht.push(z.text + ': tragende Platten ' + ok.length); }
                    if (texte.filter(function (t, n) { return texte.indexOf(t) === n; }).length !== 3) { schlecht.push(z.text + ': doppelt ' + texte.join(' ')); }
                    if (k.length === 1 && v.length === 1) { umMoeglich += 1; }
                    opt.forEach(function (o) {
                        if (!LB.lernen.lesbar(o.text)) { schlecht.push(z.text + ': nicht lesbar ' + o.text); }
                        if (o.text !== o.text.toLowerCase()) { schlecht.push(z.text + ': nicht klein ' + o.text); }
                        if (o.ok) { return; }
                        if (o.um) { um += 1; if (o.text !== v + k) { schlecht.push(z.text + ': umgedreht ist ' + o.text); } return; }
                        if (o.text.indexOf(k) !== 0 && o.text.slice(-v.length) !== v && liste.length > 8) { schlecht.push(z.text + ': ' + o.text + ' teilt nichts'); }
                    });
                }
            });
            plan = liste.length >= g.MIN ? g.plane(5) : [];
            plan.forEach(function (r) { ids[r.ziel.id] = 1; });
            pruef('A ' + name + ': ' + liste.length + ' Silben, ' + reihen + ' Reihen gerechnet, umgedreht ' + um + ' (' + Math.round(um / Math.max(1, reihen) * 100) + ' %)' +
                (schlecht.length ? ' – ' + schlecht.slice(0, 4).join('; ') : ''), !schlecht.length && (liste.length < g.MIN || Object.keys(ids).length === 5));
            return liste.length;
        });
    }

    /* Was man sieht: Platten, Schrift, Groessen */
    function schau(nr, n) {
        var j = J(), ok = true, klein = 999, eng = 999, iw = window.innerWidth, alle = qa('.tp-platte'), r, i;
        for (r = 0; r < n; r++) {
            var pl = platten(r), texte = pl.map(function (p) { return p.textContent; }), tragend = j.reihen[r].opt.filter(function (o) { return o.ok; });
            if (pl.length !== 3 || tragend.length !== 1) { ok = false; T(nr + ': Reihe ' + r + ' hat ' + pl.length + ' Platten, ' + tragend.length + ' tragende', false); }
            if (texte.filter(function (t, k) { return texte.indexOf(t) === k; }).length !== 3) { ok = false; T(nr + ': Reihe ' + r + ' doppelt: ' + texte.join(' '), false); }
            for (i = 0; i < pl.length; i++) {
                var b = pl[i].getBoundingClientRect(), sp = pl[i].firstChild, fs = parseFloat(getComputedStyle(sp).fontSize), s = sp.getBoundingClientRect();
                if (texte[i] !== j.reihen[r].opt[i].text || !LB.lernen.lesbar(texte[i]) || texte[i] !== texte[i].toLowerCase()) { ok = false; T(nr + ': Platte ' + texte[i], false); }
                if (!sp.classList.contains('lesetext')) { ok = false; }
                if (b.left < 0 || b.right > iw) { ok = false; T(nr + ': Platte ausserhalb', false); }
                if (s.left < b.left + 4 || s.right > b.right - 4) { ok = false; T(nr + ': Silbe breiter als die Platte: ' + texte[i], false); }
                klein = Math.min(klein, fs); eng = Math.min(eng, b.width, b.height);
            }
        }
        pruef(nr + ': ' + alle.length + ' Platten in ' + n + ' Reihen, je eine tragende; Schrift ' + klein + 'px, Platte min ' + Math.round(eng) + 'px',
            ok && alle.length === n * 3 && klein >= 30 && eng >= 56);
    }

    /* ---------- Teil C: ohne Stimme ---------- */
    async function teilC() {
        var S = LB.stand, j, f, blase, vorher;
        stimmeAn = false; gesagt.length = 0; S.gesehen.teppich = 0;
        LB.app.zeige('teppich'); await warte(1300);
        j = J(); f = q('.tp-fahne'); blase = q('.fx-blase');
        pruef('C: ohne Stimme: Einstieg nennt Krakel und die Fahne ("' + (blase ? blase.textContent : '') + '")', blase && /Krakel/.test(blase.textContent) && /Fahne/.test(blase.textContent));
        pruef('C: Fahne zeigt die Silbe GROSS: ' + f.textContent + ' (Ziel ' + j.a.zielText + '), Schrift ' + parseFloat(getComputedStyle(f.firstChild).fontSize) + 'px',
            j.stimme === false && f.textContent === j.a.zielText.toUpperCase() && f.textContent !== j.a.zielText && f.firstChild.classList.contains('lesetext') &&
            parseFloat(getComputedStyle(f.firstChild).fontSize) >= 30);
        pruef('C: kein Lautsprecher-Knopf, Platten klein geschrieben', q('.tp-laut').hidden && getComputedStyle(q('.tp-laut')).display === 'none' &&
            qa('.tp-platte').every(function (p) { return p.textContent === p.textContent.toLowerCase(); }));
        schau('C', j.n);
        await warte(4200);
        halt('ohne');
        tippe(f); tippe(q('.rd-ohr')); await warte(900);
        pruef('C: nichts wird mit LB.ton.sprich gesprochen, Ohr-Knopf sagt die Ansage zur Fahne', gesagt.length === 0 && zahl('anhoeren') === 0 &&
            zahl('anleitung', function (d) { return !d.auto; }) === 1 && /Fahne/.test(q('.fx-blase').textContent));
        vorher = j.a.zielText;
        tippe(sichere(0)); await warte(700);
        pruef('C: tragende Platte: Lesemoment allein', letztes('lesemoment') && letztes('lesemoment').ziel === vorher && letztes('lesemoment').selbst === true);
        await warte(2100);
        j = J();
        pruef('C: zweite Reihe, Fahne zeigt ' + f.textContent, j.nr === 1 && f.textContent === j.a.zielText.toUpperCase() && gesagt.length === 0);
    }

    /* ---------- Teil D: mit Stimme, ganze Runde ---------- */
    async function teilD(neuStart) {
        var S = LB.stand, n, j, r, i, f, vt, ziel, falsch, text, blase, v0 = zahl('versuch'), l0 = zahl('lesemoment'), al0 = zahl('anleitung'), erst;
        stimmeAn = true; gesagt.length = 0;
        if (neuStart) { LB.app.zeige('teppich'); }
        erst = !S.gesehen.teppich || !neuStart;
        await warte(300);
        n = S.einstellungen.runde; j = J(); f = q('.tp-fahne');
        r = q('.tp-laut').getBoundingClientRect();
        pruef('D: Rahmen: Roboter, Ohr, ' + qa('.rd-fort i').length + ' Punkte; Lautsprecher ' + Math.round(r.width) + 'x' + Math.round(r.height) + ', auf der Fahne steht nichts',
            !!q('.rd-rob svg') && !!q('.rd-ohr') && qa('.rd-fort i').length === n && j.n === n && j.stimme === true && r.width >= 56 && r.height >= 56 &&
            f.textContent.trim() === '' && !!q('.tp-fahne svg'));
        schau('D', n);
        pruef('D: Roboter steht vorn auf der Startplatte, Reihe 1 ist dran', stehtAuf(q('.tp-pad')) && qa('.tp-reihe.dran').length === 1 && q('.tp-reihe.dran').dataset.r === '0');
        await warte(1500);
        blase = q('.fx-blase');
        pruef('D: Einstieg oder Ansage ("' + (blase ? blase.textContent.slice(0, 44) : '') + '…"), nennt die Silbe nicht', blase && (/Krakel/.test(blase.textContent) || /Hör zu/.test(blase.textContent)) &&
            blase.textContent.indexOf(' ' + j.a.zielText + ' ') < 0);
        await bisGesagt(1);
        pruef('D: Piko sagt die Silbe nach der Ansage: "' + gesagt.join('", "') + '"', gesagt.length === 1 && gesagt[0] === j.a.zielText);
        if (HALT === 'start') { await warte(3600); }
        halt('start');
        tippe(q('.tp-laut')); tippe(f);
        pruef('D: Lautsprecher und Fahne sagen sie noch einmal (' + gesagt.length + 'x), steht in der Auswertung', gesagt.length === 3 && gesagt[2] === j.a.zielText && zahl('anhoeren') === 2);
        tippe(platten(2)[0]); tippe(platten(n - 1)[1]); await warte(200);
        pruef('D: Tipp in eine fernere Reihe zaehlt nicht', zahl('versuch') === v0 && J().nr === 0);

        /* ---- 1. Reihe: Ohr, lange warten, Hilfe nach Wartezeit ---- */
        tippe(q('.rd-ohr')); await warte(1000); await bisGesagt(4);
        pruef('1: Ohr-Knopf sagt die Ansage, danach nennt Piko die Silbe wieder', zahl('anleitung', function (d) { return !d.auto; }) >= 1 && gesagt.length === 4 && gesagt[3] === j.a.zielText);
        ziel = j.a.item;
        await warte((S.einstellungen.hilfeNach + 2) * 1000);
        pruef('1: Ansage von selbst wiederholt (' + (zahl('anleitung', function (d) { return d.auto; })) + 'x), Silbe jedes Mal danach (' + gesagt.length + 'x gesagt)',
            zahl('anleitung', function (d) { return d.auto; }) >= 1 && gesagt.length >= 6);
        pruef('1: Hilfe nach Wartezeit steht in der Auswertung, die tragende Platte leuchtet', zahl('hilfe', function (d) { return d.grund === 'wartezeit' && d.item === ziel; }) === 1 &&
            qa('.tp-platte.tipp').length === 1 && q('.tp-platte.tipp') === sichere(0));
        halt('warten');
        tippe(sichere(0)); await warte(700);
        r = letztes('lesemoment');
        pruef('1: er huepft auf die Platte, sie bleibt hell; Lesemoment mit Hilfe, 1 Griff', sichere(0).classList.contains('fest') && q('.tp-reihe[data-r="0"]').classList.contains('durch') &&
            stehtAuf(sichere(0)) && r && r.item === ziel && r.selbst === false && r.hilfe === true && r.versuche === 1 && r.stufe === 'silbe' && r.spiel === 'teppich' && r.art === 'teppich');
        await warte(2100);

        /* ---- 2. Reihe: zweimal daneben ---- */
        j = J(); ziel = j.a.item; falsch = andere(1); vt = zahl('versuch'); i = gesagt.length;
        pruef('2: naechste Reihe ist dran, neue Silbe, Piko sagt sie', j.nr === 1 && q('.tp-reihe.dran').dataset.r === '1' && gesagt[gesagt.length - 1] === j.a.zielText);
        tippe(falsch[0]); await warte(520);
        r = letztes('versuch');
        pruef('2: falsche Platte "' + r.wahl + '" statt "' + r.ziel + '": Versuch daneben, sie flackert, er steht wackelnd darauf',
            zahl('versuch') === vt + 1 && r.ok === false && r.wahl === falsch[0].textContent && r.anz === 3 && r.spiel === 'teppich' && r.stufe === 'silbe' &&
            falsch[0].classList.contains('flackert') && q('.tp-fig').classList.contains('wackel') && stehtAuf(falsch[0]));
        halt('panne');
        tippe(sichere(1));
        pruef('2: waehrend der Panne ist gesperrt', zahl('versuch') === vt + 1);
        await warte(2500);
        pruef('2: die Platte ist weg, er steht wieder auf seiner Platte, noch keine Hilfe, Silbe noch einmal gesagt', falsch[0].classList.contains('weg') && falsch[0].disabled &&
            stehtAuf(sichere(0)) && qa('.tp-platte.tipp').length === 0 && gesagt.length === i + 1 && gesagt[i] === j.a.zielText);
        halt('weg');
        tippe(falsch[0]); await warte(100);
        pruef('2: die Platte, die weg ist, zaehlt nicht mehr', zahl('versuch') === vt + 1);
        tippe(falsch[1]); await warte(3200);
        pruef('2: zweiter Fehlgriff -> Hilfe (Fehlgriffe), die tragende Platte leuchtet', zahl('versuch') === vt + 2 && zahl('hilfe', function (d) { return d.grund === 'fehlgriffe' && d.item === ziel; }) === 1 &&
            qa('.tp-platte.tipp').length === 1 && q('.tp-platte.tipp') === sichere(1) && falsch[1].classList.contains('weg'));
        halt('hilfe');
        tippe(sichere(1)); await warte(700);
        r = letztes('lesemoment');
        pruef('2: geloest mit 3 Griffen, nicht allein', r.item === ziel && r.versuche === 3 && r.selbst === false && stehtAuf(sichere(1)));
        await warte(2100);

        /* ---- 3. bis letzte Reihe: gleich die tragende Platte ---- */
        for (i = 2; i < n; i++) {
            j = J(); ziel = j.a.item;
            tippe(sichere(i)); await warte(700);
            r = letztes('lesemoment');
            pruef((i + 1) + ': allein geloest ("' + r.ziel + '")', j.nr === i && r.item === ziel && r.selbst === true && r.versuche === 1 && stehtAuf(sichere(i)));
            if (i === 2) { halt('mitte'); }
            if (i < n - 1) { await warte(2100); }
        }
        await warte(1500);
        r = q('.tp-rob').getBoundingClientRect(); f = q('.tp').getBoundingClientRect();
        pruef('Drueben: Roboter bei der Kiste, Kiste offen, Krakel weg, Roboter ganz im Bild', stehtAuf(q('.tp-platz')) && q('.tp-kiste').classList.contains('offen') &&
            q('.tp-krakel').classList.contains('weg') && /rb-jubel/.test(q('.tp-fig svg').getAttribute('class')) && r.top >= f.top - 4 && r.bottom <= f.bottom + 2);
        halt('drueben');
        text = q('#buehne').innerText;
        await warte(3500);
        r = letztes('runde');
        pruef('Ergebnis-Bildschirm, Runde: n ' + (r && r.n) + ', allein ' + (r && r.selbst) + ', Akku ' + S.akku,
            !!q('.ergebnis, .abschluss, [data-w]') && !q('.tp') && r && r.spiel === 'teppich' && r.n === n && r.selbst === n - 2 && r.abbruch === false && S.akku >= 1);
        pruef('Zellen: ' + (zahl('lesemoment') - l0) + ' Lesemomente, ' + (zahl('versuch') - v0) + ' Griffe', zahl('lesemoment') - l0 === n && zahl('versuch') - v0 === n + 2);
        pruef('keine verbotenen Woerter', !/Aufgabe|Übung|richtig|falsch|Level|Lesen|Lernen/i.test(text + ' ' + q('#buehne').innerText));
        pruef('nach dem Spiel wird nichts mehr gesagt', (i = gesagt.length, await warte(2500), gesagt.length === i));
        pruef('keine Skriptfehler', LB.fehler.length === 0 && !q('#fehlerbox'));
        void al0; void erst;
    }

    async function lauf() {
        var S = LB.stand, sp = LB.spiele.hol('teppich'), wenig = P.get('demo') === 'wenig', anz;
        T('Fenster beim Spielen: ' + window.innerWidth + ' x ' + window.innerHeight + ' (das Bild wird danach in voller Groesse neu gezeichnet)');
        pruef('angemeldet: art ' + (sp && sp.art) + ', ab ' + (sp && sp.ab) + ', bereit ' + LB.spiele.bereit(sp) + ' (' + S.grapheme.bekannt.length + ' Zeichen)',
            sp && sp.art === 'lesen' && sp.ab === 1 && sp.n === 'Silben-Teppich' && LB.spiele.bereit(sp) && !q('.hinweis'));
        if (!HALT) {
            rechne('alle Zeichen', LB.inhalt.alleZeichen());
            rechne('frueher Stand', FRUEH);
            anz = rechne('m a l o i', ['m', 'a', 'l', 'o', 'i']);
            pruef('A: m a l o i gibt genau ' + anz + ' Silben – das Spiel ist dann bereit', anz === 6 && mitZeichen(['m', 'a', 'l', 'o', 'i'], function () { return LB.spiele.bereit(sp); }));
            /* Teil B */
            await mitZeichenSpaeter(['m', 'a', 'l'], async function () {
                LB.app.zeige('teppich'); await warte(200);
                pruef('B: m a l (2 Silben): bereit() = false, Hinweis statt Spiel', !LB.spiele.bereit(sp) && !!q('.hinweis') && !q('.tp'));
            });
        }
        if (wenig) { T('Buchstabenstand: m a l o i'); }
        if (!HALT || HALT === 'ohne') { await teilC(); }
        await teilD(!HALT || HALT === 'ohne');
    }
    async function mitZeichenSpaeter(liste, fn) {
        var merk = LB.stand.grapheme.bekannt;
        LB.stand.grapheme.bekannt = liste;
        try { await fn(); } finally { LB.stand.grapheme.bekannt = merk; }
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            lauf().catch(function (e) { if (!e || !e.halt) { T('Abbruch: ' + (e && e.message ? e.message : e), false); } }).then(function () { void ruckT; });
        }, 600);
    });
})();
