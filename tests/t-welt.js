/* Test "Welt" (js/kampagne.js + css/s-welt.css): Kulisse je Gebiet, Pannen-Liste, Reise durch 15 Gebiete und 15 Stoerungen, Kapitel, Fund,
   Krakels Auftritte, Pikos Saetze. Meldet mit LB.testlog.
   Test:   dev.html?demo=1&schirm=karte&mit=css/s-welt.css,tests/t-welt.js
   Bilder: mit einem dieser Schalter laeuft KEIN Test, die Datei stellt nur den Zustand her:
       gebiet=0…14     dieses Gebiet ist dran            mission=3     so viele Einsaetze sind dort geschafft
       stoerung=0…     alle Gebiete geschafft, so viele Stoerungen behoben (die naechste ist dran)
       feier=<id>      Siegesfeier wartet (mit stoerung=… die kleine Feier): schirm=sieg
       effekte=0       Effekte aus
       krakel=auftritt|guck   Krakel bleibt stehen, zeit=<ms> haelt die Bewegung dort an; kante=links|rechts|unten, platz=<Prozent>
   Beispiel: dev.html?demo=1&schirm=kran&mit=css/s-welt.css,tests/t-welt.js&gebiet=2&krakel=auftritt&zeit=900 */
(function () {
    'use strict';
    var LB = window.LB, P = new URLSearchParams(location.search), st0 = window.setTimeout;
    var BILD = ['gebiet', 'mission', 'stoerung', 'feier', 'effekte', 'krakel'].some(function (k) { return P.get(k) != null; });

    function team(n) { return LB.kampagne.GEBIETE.slice(0, n).map(function (g) { return g.crew[0]; }); }

    /* ---------- Schalter fuer Bilder ---------- */
    if (BILD) {
        var oeffne0 = LB.speicher.oeffne;
        LB.speicher.oeffne = function () {
            return oeffne0.apply(LB.speicher, arguments).then(function (r) {
                var S = LB.stand, k = S.kampagne = S.kampagne || { gebiet: 0, mission: 0 };
                if (P.get('gebiet') != null) { k.gebiet = parseInt(P.get('gebiet'), 10) || 0; k.crew = team(k.gebiet); k.kapitel = 9; }
                if (P.get('stoerung') != null) { k.gebiet = LB.kampagne.GEBIETE.length; k.stoerungen = parseInt(P.get('stoerung'), 10) || 0; k.crew = team(k.gebiet); }
                if (P.get('mission') != null) { k.mission = parseInt(P.get('mission'), 10) || 0; }
                if (P.get('feier')) { k.feier = P.get('feier'); k.feierArt = P.get('stoerung') != null ? 'stoerung' : null; }
                if (P.get('effekte') === '0') { S.einstellungen.effekte = false; }
                if (P.get('krakel')) { st0(krakelBild, 80); }
                return r;
            });
        };
        return;
    }
    function krakelBild() {
        var el = LB.kampagne.gast(P.get('krakel'), { bleib: true, kante: P.get('kante') || undefined, platz: P.get('platz') != null ? parseFloat(P.get('platz')) : undefined });
        if (!el) { return; }
        void el.offsetWidth;
        el.getAnimations({ subtree: true }).forEach(function (a) { try { a.pause(); a.currentTime = parseFloat(P.get('zeit') || '900'); } catch (e) { /* egal */ } });
    }

    /* ---------- Test ---------- */
    function log(t, ok) {
        LB.testlog(t, ok);
        var d = document.getElementById('testlog'); if (d) { d.style.font = '11px/1.2 Consolas,monospace'; d.style.maxWidth = '52%'; }
    }
    function warte(ms) { return new Promise(function (r) { st0(r, ms); }); }
    function bis(fn, max) {
        return new Promise(function (r) {
            var t = 0;
            (function schau() { if (fn()) { return r(true); } t += 100; if (t > max) { return r(false); } st0(schau, 100); })();
        });
    }
    function klick(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 }));
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    function q(s, w) { return (w || document).querySelector(s); }
    function qa(s, w) { return Array.prototype.slice.call((w || document).querySelectorAll(s)); }

    async function lauf() {
        if (!(await bis(function () { return LB.stand && q('.karte-s'); }, 8000))) { return log('Karte startet nicht', false); }
        LB.app.ohneZwischen = true;                       /* keine Gutscheine, Extras … zwischen den Bildschirmen */
        var S = LB.stand, Kp = LB.kampagne, G = Kp.GEBIETE, k = Kp.stand(), b = document.body, PAN = LB.runde.PANNEN;
        var kapseln = 0, gebietEv = [], i, j, g, g2, n, e, ok, pa, klassen, allg, s, r, fr, or, cs, kw, el, x, y, l, a, a2;
        var kapsel0 = LB.belohnung.kapsel;
        LB.belohnung.kapsel = function () { kapseln += 1; return kapsel0.apply(LB.belohnung, arguments); };
        LB.an('gebiet', function (d) { gebietEv.push(d); });
        function gebietKlassen() { return G.filter(function (z) { return b.classList.contains('gebiet-' + z.id); }).map(function (z) { return z.id; }).join(','); }
        function pruefeKulisse(vor) {
            g2 = Kp.aktuell(); klassen = gebietKlassen(); pa = PAN.filter(function (p) { return p.gebiet; });
            log(vor + 'body: ' + klassen + (b.classList.contains('stoerung') ? ' + stoerung' : '') + ' · Pannen ' + allg + ' allgemein + ' + pa.length + ' ' + g2.id,
                klassen === g2.id && b.classList.contains('stoerung') === !!g2.stoerung &&
                PAN === LB.runde.PANNEN && PAN.length === allg + pa.length && pa.length >= 4 && pa.length <= 5 && pa.every(function (p) { return p.gebiet === g2.id; }));
        }

        /* --- Anfang: Werkstatt, Karte als Reise --- */
        allg = PAN.filter(function (p) { return !p.gebiet; }).length;
        log('allgemeine Pannen bleiben (' + allg + '), jede Panne hat Zeichen, Ton, Satz', allg >= 8 && PAN.every(function (p) { return p.z && p.z.length && p.ton && p.t; }));
        pruefeKulisse('Start: ');
        log('Karte: 5 Stationen mit Bild, Weg quer und hoch, noch kein Blättern', qa('.wl-ort .wl-bild svg').length === 5 && qa('.wl-pfad polyline.grund').length === 2 && qa('.wl-pfad .licht').length === 0 && !q('.wl-blatt'));
        log('Karte: Roboter an der Werkstatt, Krakel am Tor', !!q('.wl-ort.hier.wl-werkstatt .wl-rob svg') && !!q('.wl-tor .wl-krakel svg.kr-frech') && !q('.wl-tor.da') && !!q('.ka-unten [data-los]'));
        r = q('.ka-unten .knopf').getBoundingClientRect();
        log('Karte: Los-Knopf ' + Math.round(r.width) + ' x ' + Math.round(r.height) + ' px, Schrift der Namen ' + getComputedStyle(q('.wl-ort b')).fontSize, r.height >= 56 && parseFloat(getComputedStyle(q('.wl-ort b')).fontSize) >= 17);
        k.mission = 3; LB.app.zeige('karte');
        log('Karte: 3 von 5 Punkten, Weg leuchtet ein Stück', qa('.wl-ort.hier .ka-punkte i.voll').length === 3 && qa('.wl-ort.hier .ka-punkte i').length === 5 && qa('.wl-pfad .licht').length === 2);
        k.mission = 0;

        /* --- Texte: nichts Verbotenes --- */
        s = [];
        Object.keys(Kp.WELT).forEach(function (id) {
            var w = Kp.WELT[id];
            s = s.concat(w.sprueche, w.hilft, [w.stoerTor], w.pannen.map(function (p) { return p.t; }));
            if (w.pannen.length < 4 || w.pannen.length > 5 || w.sprueche.length < 5 || w.sprueche.length > 6 || w.hilft.length < 3) { s.push('LERNEN: Anzahl in ' + id); }
        });
        G.forEach(function (z) { s.push(z.tor, z.n, z.ort); });
        e = s.filter(function (t) { return /aufgabe|übung|richtig|falsch|level|lesen|lernen/i.test(t); });
        log(s.length + ' Sätze der Welt, keines der verbotenen Wörter' + (e.length ? ': ' + e.join(' | ') : ''), e.length === 0 && Object.keys(Kp.WELT).length === G.length);
        e = G.filter(function (z) { var w = Kp.WELT[z.id], wer = Kp.gaunerVon(z); return z.kapitel && (z.tor.indexOf(wer) < 0 || w.stoerTor.indexOf(wer) < 0 || !LB.crew.hol(z.crew[0]) || !LB.fernwelt.svg(z.id)); });
        log(G.length + ' Gebiete in ' + Kp.KAPITEL.length + ' Kapiteln: Gauner im Tor-Satz, Neue im Team bekannt, Zeichnung da' + (e.length ? ': ' + e.map(function (z) { return z.id; }).join() : ''), G.length === 15 && !e.length);

        /* --- Reise: alle Gebiete --- */
        for (i = 0; i < G.length; i++) {
            g = Kp.aktuell(); ok = g === G[i] && !g.stoerung;
            n = kapseln; for (j = 0; j < g.missionen; j++) { ok = ok && !Kp.torOffen(); Kp.rundeFertig('kran'); }
            ok = ok && kapseln === n + (g.fund ? 1 : 0);                                       /* lange Gebiete: ein Fund auf halbem Weg */
            ok = ok && Kp.torOffen() && k.mission === g.missionen;
            Kp.rundeFertig('kran'); ok = ok && k.mission === g.missionen;                    /* mehr als voll geht nicht */
            if (i === 1) {
                LB.app.zeige('karte');
                log('Karte am offenen Tor: Krakel groß, Knopf „Zum Tor“', !!q('.wl-tor.da') && !!q('.ka-unten [data-tor]') && qa('.wl-ort.fertig').length === 1);
            }
            n = kapseln; e = gebietEv.length;
            Kp.rundeFertig('tor');
            ok = ok && k.gebiet === i + 1 && k.mission === 0 && k.feier === g.id && !k.feierArt && kapseln === n + 1 && gebietEv.length === e + 1 && !gebietEv[e].stoerung && gebietEv[e].gebiet === g;
            log('Gebiet ' + (i + 1) + ' ' + g.n + ': ' + g.missionen + ' Einsätze, Tor, 1 Kapsel, Ereignis', ok);
            if (i === 0) {
                LB.app.zeige('sieg');
                log('Feier: „' + q('.sieg h2').textContent + '“, 1 im Team', /geschafft/.test(q('.sieg h2').textContent) && qa('.sg-crew').length === 1 && !q('.sg-stoer'));
                klick(q('.sieg [data-w]'));
                log('Feier beendet', !k.feier);
            }
            k.feier = null; S.zeigen = [];
            LB.app.zeige('karte');
            pruefeKulisse('→ ');
        }
        log('alle Gebiete geschafft: alle drei Gauner im Team, keine Störung gezählt', Kp.fertig() && k.stoerungen === 0 && k.crew.length === 15 && k.crew[4] === 'Krakel' && k.crew[9] === 'Kritzel' && k.crew[14] === 'Knurps');
        log('Karte: heile Welt, eine Station blinkt (' + (q('.wl-ort.stoer') || {}).className + '), Titel „' + q('.ka-oben h2').textContent + '“',
            qa('.wl-ort.fertig').length === 5 && qa('.wl-ort.stoer').length === 1 && !!q('.wl-ort.stoer.wl-werkstatt .wl-warn') && !!q('.wl-ort.stoer .wl-rob svg') &&
            !!q('.wl-tor.bei .wl-krakel svg.kr-freund') && /^Störung/.test(q('.ka-oben h2').textContent) && qa('.wl-ort.hier .ka-punkte i').length === 4);

        /* --- danach: Stoerungen, reihum --- */
        for (i = 0; i < G.length; i++) {
            g = Kp.aktuell(); ok = !!g.stoerung && g.id === G[i].id && g.missionen === 4 && g === Kp.STOERUNGEN[i];
            for (j = 0; j < 4; j++) { ok = ok && !Kp.torOffen(); Kp.rundeFertig('schatz'); }
            ok = ok && Kp.torOffen();
            n = kapseln; e = gebietEv.length;
            Kp.rundeFertig('tor');
            ok = ok && k.gebiet === G.length && k.stoerungen === i + 1 && k.mission === 0 && k.feier === g.id && k.feierArt === 'stoerung' && kapseln === n + 1 &&
                gebietEv.length === e + 1 && gebietEv[e].stoerung === true && gebietEv[e].gebiet === g;
            log('Störung ' + (i + 1) + ' ' + g.ort + ': 4 Einsätze, Tor, 1 Kapsel, Ereignis mit stoerung', ok);
            if (i === 0) {
                LB.app.zeige('sieg');
                log('kleine Feier: „' + q('.sieg h2').textContent + '“', q('.sieg h2').textContent === 'Störung behoben!' && !!q('.sieg.sg-stoer .sg-crew svg.kr-freund') && !q('.sieg [data-urkunde]'));
                klick(q('.sieg [data-w]'));
                log('Feier beendet', !k.feier && !k.feierArt);
            }
            k.feier = null; k.feierArt = null; S.zeigen = [];
            LB.app.zeige('karte');
            pruefeKulisse('→ ');
        }
        log('nach 15 Störungen ist wieder die Werkstatt dran', Kp.aktuell().id === 'werkstatt' && k.stoerungen === G.length);
        e = await LB.speicher.ereignisse();
        log('Ereignisliste: 15 × gebiet, 15 × stoerung', e.filter(function (z) { return z.typ === 'gebiet'; }).length === G.length && e.filter(function (z) { return z.typ === 'stoerung'; }).length === G.length);

        /* --- Kapitel 2: Karte mit zweiter Seite, Kritzel, Kulisse aus der Zeichnung, Einleitung einmal --- */
        k.gebiet = 7; k.mission = 3; k.stoerungen = 0; k.crew = team(7); k.kapitel = 0;
        LB.app.zeige('karte');
        log('Kapitel 2: Station „' + q('.ka-oben h2').textContent + '“, Kritzel am Tor, Geschenk am halben Weg, Pfeil zurück', q('.wl-k2 .wl-ort.hier').classList.contains('wl-tiefsee') && qa('.wl-ort').length === 5 && qa('.wl-ort.fertig').length === 2 &&
            q('.wl-tor .wl-krakel svg').outerHTML.indexOf(LB.figur.GAUNER.Kritzel.f[0]) > 0 && qa('.ka-punkte i.fund').length === 1 && !!q('.wl-vorige') && !q('.wl-naechste'));
        klick(q('.wl-vorige'));
        log('zurückgeblättert: ' + q('.ka-oben h2').textContent + ', alles geschafft, kein Tor', !!q('.wl-k1') && qa('.wl-ort.fertig').length === 5 && !q('.wl-tor') && !q('.wl-ort.hier') && !!q('.wl-naechste'));
        klick(q('.wl-naechste')); log('und wieder vor', !!q('.wl-k2 .wl-ort.hier'));
        log('Kulisse: Zeichnung am body', b.classList.contains('gebiet-fern') && /svg/.test(b.style.getPropertyValue('--kulisse')));
        LB.app.ohneZwischen = false; S.gesehen.intro = S.gesehen.krakel = 1; k.gebiet = 5; k.mission = 0; S.zeigen = [];
        a = LB.app.weiter(); s = LB.app.aktuell();
        for (i = 0; i < 6 && LB.app.aktuell() !== 'kapitel' && LB.app.aktuell() !== 'hangar'; i++) { k.feier = null; S.zeigen = []; S.bauplan = S.bauplan || null; LB.app.weiter({ ohneWahl: true }); }
        log('neues Kapitel: Einleitung mit drei Bildern (' + LB.app.aktuell() + ')', LB.app.aktuell() === 'kapitel' && k.kapitel === 1 && q('.ww-text').textContent === Kp.KAPITEL[1].bilder[0].t);
        klick(q('.ww-weiter')); log('zweites Bild: ' + q('.ww-name').textContent, q('.ww-krakel .ww-name').textContent === 'Kritzel');
        klick(q('.ww-weiter')); klick(q('.ww-weiter')); LB.app.weiter({ ohneWahl: true });
        log('danach nicht noch einmal (' + LB.app.aktuell() + ')', LB.app.aktuell() !== 'kapitel');
        LB.app.ohneZwischen = true; LB.app.zeige('karte');

        /* --- Figuren --- */
        a = LB.figur.krakel('', 'Krakel');
        log('Krakel ohne Miene wie bisher (ein </svg> am Ende)', a.split('</svg>').length === 2 && /<\/svg>$/.test(a) && LB.figur.krakel('xyz').length === a.length + 3);
        log('Mienen: ' + LB.figur.MIENEN.join(' '), LB.figur.MIENEN.length === 4 && LB.figur.MIENEN.every(function (m) {
            var t = LB.figur.krakel(m); return t.length > a.length + 60 && t.indexOf('class="rb fig ' + m + '"') > 0 && t.split('</svg>').length === 2;
        }) && LB.figur.piko('x').indexOf('rb fig x') > 0);

        /* --- In Kapitel 2 und 3 gehoeren Figur und Ansage in den Spielen dem Gauner von dort --- */
        s = [];
        [[1, 'Krakel'], [6, 'Kritzel'], [12, 'Knurps']].forEach(function (p) {
            k.gebiet = p[0]; k.mission = 1; k.stoerungen = 0; S.gesehen.schmiede = 1; delete S.gesehen['schmiede-' + p[1]];
            LB.app.zeige('schmiede'); a = q('.sm-krakel svg').style.getPropertyValue('--c1').trim();
            s.push(p[1] + ' ' + (a === LB.figur.GAUNER[p[1]].f[0]) + ' ' + (LB.figur.text('Krakel hat Helfer! Krakel') === p[1] + ' hat Helfer! Krakel') + ' ' + !!S.gesehen['schmiede-' + p[1]]);
        });
        log('Spiele zeigen den Gauner des Kapitels: ' + s.join(', '), s.join() === 'Krakel true true false,Kritzel true true true,Knurps true true true');
        LB.app.zeige('zettel'); log('Krakels Zettel schreibt immer Krakel', q('.zt-krakel svg').style.getPropertyValue('--c1').trim() === LB.figur.GAUNER.Krakel.f[0] && !S.gesehen['zettel-Knurps']);

        /* --- Krakel in einer Lese-Runde --- */
        k.gebiet = 1; k.mission = 2; k.stoerungen = 0;
        LB.app.zeige('kran');
        kw = q('.kw');
        if (!kw) { log('Krakel tritt nicht auf', false); } else {
            log('Krakel tritt auf (' + kw.className + ')', kw.classList.contains('kw-auftritt') && kw.classList.contains('kw-hoehle') && !!q('.kw-fig svg.kr-frech', kw) && !!q('.kw-ding', kw) && qa('.kw').length === 1);
            r = kw.getBoundingClientRect(); fr = q('.rd-feld').getBoundingClientRect(); or = q('.rd-oben').getBoundingClientRect(); cs = getComputedStyle(kw);
            log('Schicht liegt genau über dem Feld, nicht über der Kopfzeile', Math.abs(r.top - fr.top) < 1 && Math.abs(r.left - fr.left) < 1 && Math.abs(r.width - fr.width) < 1 && Math.abs(r.height - fr.height) < 1 && r.top >= or.bottom - 1);
            log('Schicht: fest, abgeschnitten, z ' + cs.zIndex + ' (Blase 40), nirgends Zeiger-Ereignisse', cs.position === 'fixed' && cs.overflow === 'hidden' && +cs.zIndex > 0 && +cs.zIndex < 40 &&
                cs.pointerEvents === 'none' && qa('*', kw).every(function (z) { return getComputedStyle(z).pointerEvents === 'none'; }));
            /* Krakel mitten auf eine Kiste stellen und durch ihn hindurch tippen */
            el = qa('.kr-kiste')[1]; fr = el.getBoundingClientRect(); x = fr.left + fr.width / 2; y = fr.top + fr.height / 2;
            a = q('.kw-fig', kw); a.style.animation = 'none'; a.style.transform = 'none'; a.style.left = (x - r.left - 46) + 'px'; a.style.top = (y - r.top - 50) + 'px';
            a2 = a.getBoundingClientRect();
            l = document.elementFromPoint(x, y);
            log('Krakel steht auf der Kiste, der Tipp trifft die Kiste (' + (l && l.className) + ')', a2.left < x && a2.right > x && a2.top < y && a2.bottom > y && !!l && !l.closest('.kw') && l.closest('.kr-kiste') === el);
            klick(l);
            log('Tipp durch Krakel hindurch: Kran peilt die Kiste an', el.classList.contains('ziel'));
            klick(kw);
            log('Tipp auf die Schicht selbst bewirkt nichts', LB.app.aktuell() === 'kran' && qa('.kr-kiste.ziel').length === 1);
        }
        ['links', 'rechts', 'unten'].forEach(function (kante) {
            var z = Kp.gast('guck', { kante: kante });
            log('Hereinschauen ' + kante, !!z && z.classList.contains('kw-guck') && z.classList.contains('kw-' + kante) && qa('.kw').length === 1 && !q('.kw-ding', z));
        });
        el = document.createElement('div'); el.className = 'ergebnis'; q('#buehne').appendChild(el);
        log('kein Krakel, solange ein Ergebnis zu sehen ist', Kp.gast('guck') === null && Kp.gast('auftritt') === null);
        el.remove();
        Kp.gast('guck');
        LB.app.zeige('hangar');
        log('Bildschirm gewechselt: Krakel ist weg', !q('.kw') && Kp.gast('guck') === null);

        S.einstellungen.effekte = false;
        LB.app.zeige('kran');
        log('Effekte aus: kein Krakel, body welt-ruhig', !q('.kw') && b.classList.contains('welt-ruhig') && Kp.gast('auftritt') === null && Kp.gast('guck') === null && !!q('.rd-kran'));
        S.einstellungen.effekte = true;
        LB.app.zeige('hangar');
        log('Effekte an: welt-ruhig ist weg', !b.classList.contains('welt-ruhig'));

        k.mission = Kp.aktuell().missionen;
        LB.app.zeige('tor');
        await warte(300);
        log('am Tor kein Krakel von außen (er sitzt schon dort), Kulisse bleibt', !!q('.rd-tor') && !q('.kw') && Kp.gast('guck') === null && gebietKlassen() === 'hoehle');
        k.mission = 2;

        k.gebiet = G.length; k.stoerungen = 2;
        LB.app.zeige('kran');
        kw = q('.kw');
        log('Störung: Krakel kommt freundlich (' + (kw && kw.className) + ')', !!kw && kw.classList.contains('kw-freund') && kw.classList.contains('kw-nebel') && !!q('svg.kr-freund', kw));
        kw = Kp.gast('guck', { kante: 'links' });
        log('Störung: er schaut freundlich herein', !!kw && !!q('svg.kr-freund', kw));
        LB.app.zeige('hangar');

        /* --- Krakels Zettel: dort sitzt Krakel schon am Schreibtisch – kein Auftritt, kein Hereinschauen --- */
        k.gebiet = 1; k.stoerungen = 0; k.mission = 2;
        if (LB.spiele.hol('zettel')) {
            LB.app.zeige('zettel');
            await warte(200);
            log('Krakels Zettel: kein Krakel von außen (' + (q('.rd-zettel') ? 'Spiel läuft' : 'Spiel fehlt') + ')', !!q('.rd-zettel') && !q('.kw') && Kp.gast('guck') === null && Kp.gast('auftritt') === null);
            LB.app.zeige('hangar');
        }

        /* --- kleines Tor einer Stoerung: drei Schloesser statt einer ganzen Runde --- */
        n = S.einstellungen.runde;
        k.gebiet = 1; k.stoerungen = 0; k.mission = Kp.aktuell().missionen;
        LB.app.zeige('tor'); await warte(200);
        a = qa('.to-klein').length;
        k.gebiet = G.length; k.stoerungen = 1; k.mission = Kp.aktuell().missionen;
        LB.app.zeige('tor'); await warte(200);
        log('Tor: im Gebiet ' + a + ' Schlösser (Runde ' + n + '), bei einer Störung ' + qa('.to-klein').length + ' Schlösser und ' + qa('.rd-fort i').length + ' Punkte',
            a === n && qa('.to-klein').length === Math.min(3, n) && qa('.rd-fort i').length === Math.min(3, n) && !!q('.rd-tor'));
        LB.app.zeige('hangar');

        /* --- Feierabend gilt auch am Tor --- */
        e = S.einstellungen.feierabend; a = JSON.stringify(S.heute || null);
        S.einstellungen.feierabend = 2; S.heute = { tag: LB.tag(), runden: 2, feierabend: LB.jetzt(), wach: false };
        LB.app.zeige('karte');
        log('Feierabend: die Karte zeigt „Zum Tor“', !!q('.ka-unten [data-tor]') && LB.heute.muede());
        klick(q('.ka-unten [data-tor]'));
        log('Feierabend: „Zum Tor“ führt in den Hangar, nicht ans Tor (' + LB.app.aktuell() + '), Piko sagt warum', LB.app.aktuell() === 'hangar' && !q('.rd-tor') && k.mission === Kp.aktuell().missionen &&
            !!q('.fx-blase') && /schläft/.test(q('.fx-blase').textContent));
        S.heute.wach = true;
        LB.app.zeige('karte'); klick(q('.ka-unten [data-tor]')); await warte(200);
        log('geweckt: „Zum Tor“ führt wieder ans Tor', LB.app.aktuell() === 'tor' && !!q('.rd-tor'));
        S.einstellungen.feierabend = e; S.heute = JSON.parse(a);
        LB.app.zeige('hangar');

        /* --- Urkunden-Datum: eine Stoerung ueberschreibt den Tag nicht, an dem das Gebiet geschafft wurde --- */
        if (S.familie && S.familie.gebietZeit) {
            S.familie.gebietZeit.werkstatt = 12345;
            LB.melde('gebiet', { gebiet: Kp.STOERUNGEN[0], nr: 5, stoerung: true, stoerungen: 1 });
            a = S.familie.gebietZeit.werkstatt;
            delete S.familie.gebietZeit.hoehle;
            LB.melde('gebiet', { gebiet: Kp.STOERUNGEN[1], nr: 5, stoerung: true, stoerungen: 2 });
            a2 = S.familie.gebietZeit.hoehle;
            LB.melde('gebiet', { gebiet: G[2], nr: 3 });
            log('Urkunde: Störung lässt das Datum des Gebiets stehen (' + a + '), setzt nur ein fehlendes; ein geschafftes Gebiet setzt es', a === 12345 && a2 > 12345 && S.familie.gebietZeit.nebel > 12345);
        }

        /* --- Pikos Saetze --- */
        k.gebiet = 2; k.stoerungen = 0; k.mission = 1;
        l = Kp.WELT.nebel.sprueche; s = [];
        for (i = 0; i < 12; i++) { s.push(Kp.spruch()); }
        a = s.filter(Boolean);
        log('spruch(): jede zweite Runde ein Satz (' + a.length + ' von 12), nie zweimal derselbe hintereinander', a.length === 6 && s.every(function (t, nr) { return !!t !== !!s[(nr + 1) % 12]; }) &&
            a.every(function (t, nr) { return l.indexOf(t) >= 0 && (nr === 0 || t !== a[nr - 1]); }));
        LB.app.zeige('hangar');                               /* der Rahmen hat "gefragt": dieser Wechsel verbraucht das Merkzeichen */
        /* Der Rahmen (spiele.js, R.start) sagt in einer Runde mit Satz erst Pikos Satz (nach etwa 0,5 s) und nach 4 s, was zu tun ist;
           in einer Runde ohne Satz kommt die Ansage gleich. ansage = wann zum ersten Mal ein anderer Text in der Blase steht. */
        async function runde() {
            var gesehen = '', wann = 0, ansage = 0, t, bl;
            LB.app.zeige('kran');
            for (t = 1; t <= 48; t++) {
                await warte(200); bl = q('.fx-blase .txt');
                if (bl && l.indexOf(bl.textContent) >= 0 && !gesehen) { gesehen = bl.textContent; wann = t * 200; }
                if (bl && bl.textContent && l.indexOf(bl.textContent) < 0 && !ansage) { ansage = t * 200; }
            }
            LB.app.zeige('hangar');
            return { t: gesehen, ms: wann, ansage: ansage };
        }
        a = await runde(); a2 = await runde();
        x = a.t ? a : a2; y = a.t ? a2 : a;                    /* x = die Runde mit Pikos Satz, y = die ohne */
        log('Lese-Runde: Pikos Satz in genau einer von zwei Runden („' + x.t + '“ nach ' + x.ms + ' ms, die Ansage danach nach ' + x.ansage + ' ms; ohne Satz kommt die Ansage nach ' + y.ansage + ' ms)',
            !!a.t !== !!a2.t && x.ms > 0 && x.ms <= 1500 && x.ansage >= 3800 && x.ansage > x.ms && y.ansage > 0 && y.ansage <= 1500);
        k.gebiet = G.length; k.stoerungen = 3;
        s = []; for (i = 0; i < 4; i++) { s.push(Kp.spruch()); }
        log('Störung: Sätze, in denen Krakel hilft', s.filter(Boolean).length === 2 && s.filter(Boolean).every(function (t) { return Kp.WELT.himmel.hilft.indexOf(t) >= 0; }));
        LB.app.zeige('hangar');

        /* --- Schlussbild: Karte mitten in der Reise --- */
        k.gebiet = 2; k.stoerungen = 0; k.mission = 5; k.crew = ['Kora', 'Volt'];
        LB.app.zeige('karte');
        log('FERTIG – Fehler im Skript: ' + LB.fehler.length + (LB.fehler.length ? ' ' + LB.fehler.join(' | ') : ''), LB.fehler.length === 0);
    }
    window.addEventListener('DOMContentLoaded', function () { lauf().catch(function (e) { log('Test abgebrochen: ' + (e && e.message), false); }); });
})();
