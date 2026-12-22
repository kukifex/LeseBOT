/* Lese-Spiel "Blitz-Funk": haeufige kleine Woerter (der, die, das, ich, ist, und …) als Ganzes erkennen – der zweite Weg zum Wort
   neben dem Erlesen. Piko funkt ein Wort (Stimme des Geraets, der Lautsprecher-Knopf sagt es noch einmal). Auf vier Masten
   (Blitzableitern) stehen Woerter: das gefunkte und drei, die ihm aehnlich sehen (gleicher Anfang oder gleiche Laenge).
   Passender Mast: Der Blitz schlaegt ein und laedt den Roboter. Anderer Mast: Es zischt nur.
   Ohne deutsche Stimme (oder Sprache im Elternbereich aus): stille Fassung – das Wort steht zwei Sekunden auf Pikos Bildschirm,
   verschwindet, dann gehen die Schilder der Masten an.
   Vorrat: die ersten Woerter der Liste LB.inhalt.BLITZ (von leicht nach schwer); er waechst um drei, sobald zwei Drittel des
   Vorrats zweimal beim ersten Griff geloest wurden (LB.stand.blitz.pool).
   Mit Stimme folgt das Wort auf alles, was Piko sagt (Ansage, Ohr-Knopf, Panne, Satz der Geschichte): Es ist immer das Letzte,
   was das Kind hoert. Tippt es einen Mast an, bevor das Wort gefunkt ist, kommt erst das Wort – der Griff zaehlt nicht.
   Eigene Ereignisse: blitz { was: 'nochmal' } (Knopf gedrueckt) und blitz { was: 'vorrat', n } (Vorrat gewachsen).
   Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    var START = 6, MEHR = 3, ZEIG_MS = 2000;
    /* Paare, die eine Geraetestimme kaum unterscheidbar spricht: mit Ton nie zusammen zur Wahl (in der stillen Fassung schon) */
    var HOERGLEICH = [['im', 'in'], ['am', 'an'], ['hin', 'in'], ['hin', 'im'], ['her', 'er']];
    var ZISCH = ['Pffft! Kein Blitz!', 'Zisch! Bloß Funken!', 'Pfff! Verpufft!', 'Bzzz! Kurzschluss!'];
    /* Die Saetze enthalten absichtlich keines der Blitzwoerter: In der Sprechblase steht nie das gesuchte Wort. */
    var ANSAGE = {
        ton: 'Welches Wort funkt Piko? Finde den passenden Mast. Tippe drauf!',
        stumm: 'Welches Wort zeigt Piko? Schau genau! Finde dann den passenden Mast. Tippe drauf!'
    };
    var INTRO = 'Krakel klaut den Strom! Fang Blitze: Piko funkt Wörter. Tippe immer den passenden Mast!';
    var spiel;

    function lesbare() { return LB.inhalt.blitz(LB.lernen.bekannt()); }
    function mitTon() { return LB.stand.einstellungen.sprache !== false && !!LB.ton.hatStimme(); }
    function stand() {
        var S = LB.stand;
        if (!S.blitz || typeof S.blitz !== 'object') { S.blitz = {}; }
        if (!(S.blitz.pool >= START)) { S.blitz.pool = START; }
        return S.blitz;
    }
    function vorrat(liste) { return (liste || lesbare()).slice(0, stand().pool); }
    /* sicher = zweimal beim ersten Griff geloest (egal in welchem Spiel: der Lernstand haengt am Wort) */
    function sicher(w) { var it = LB.stand.lernen.items[w.id]; return !!it && it.ok >= 2; }
    /* Vorrat um drei Woerter erweitern, wenn zwei Drittel des jetzigen Vorrats sicher sind. Liefert true, wenn erweitert wurde. */
    function erweitere(liste) {
        var st = stand(), pool;
        liste = liste || lesbare();
        if (st.pool >= liste.length) { return false; }
        pool = liste.slice(0, st.pool);
        if (pool.filter(sicher).length * 3 < pool.length * 2) { return false; }
        st.pool = Math.min(liste.length, st.pool + MEHR);
        LB.speicher.ereignis('blitz', { was: 'vorrat', n: st.pool, von: liste.length });
        return true;
    }

    function aehnlich(a, b) { return a.charAt(0) === b.charAt(0) || a.length === b.length; }
    function hoergleich(a, b) { return HOERGLEICH.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); }
    function naehe(a, b) {
        return (a.charAt(0) === b.charAt(0) ? 3 : 0) + (a.length === b.length ? 2 : 0) + (a.charAt(a.length - 1) === b.charAt(b.length - 1) ? 1 : 0);
    }
    /* Womit hat dieses Kind das Wort schon verwechselt? (Lernkern, wenn er das fuehrt – sonst nichts) */
    function eigeneVerw(text) { try { return LB.lernen.verwechselt ? LB.lernen.verwechselt('blitz', text) : []; } catch (e) { return []; } }
    /* Leseaufgabe: Ziel + drei Woerter aus derselben Liste, die ihm aehnlich sehen; was das Kind selbst schon damit verwechselt hat,
       kommt bevorzugt wieder. ton = mit Stimme (dann keine Hoer-Zwillinge). */
    function baue(ziel, liste, ton, rnd) {
        rnd = rnd || LB.rnd;
        var imVorrat = {}, kand, andere, eig = eigeneVerw(ziel.text);
        vorrat(liste).forEach(function (w) { imVorrat[w.id] = 1; });
        kand = liste.filter(function (w) { return w.id !== ziel.id && !(ton && hoergleich(ziel.text, w.text)); });
        function ordne(l) {
            return l.map(function (w) { return { w: w, p: naehe(ziel.text, w.text) + (imVorrat[w.id] ? 0.5 : 0) + (eig.indexOf(w.text) >= 0 ? 4 : 0) + rnd() * 1.5 }; })
                .sort(function (x, y) { return y.p - x.p; }).map(function (x) { return x.w; });
        }
        andere = ordne(kand.filter(function (w) { return aehnlich(ziel.text, w.text); }))
            .concat(ordne(kand.filter(function (w) { return !aehnlich(ziel.text, w.text); }))).slice(0, 3);
        return LB.lernen.eigene({
            spiel: 'blitz', stufe: 'blitz', art: 'blitz', item: ziel.id, zielText: ziel.text, g: ziel.g.slice(), zettel: { sprich: ziel.text, ton: !!ton },
            optionen: LB.misch([ziel].concat(andere).map(function (w) { return { text: w.text, ok: w.id === ziel.id }; }), rnd)
        });
    }

    LB.spiele.reg(spiel = {
        id: 'blitz', art: 'lesen', n: 'Blitz-Funk', bild: '⚡', ab: 2,
        bereit: function () { return lesbare().length >= START; },
        /* Griffe fuer tests\t-blitz.js */
        test: { START: START, MEHR: MEHR, ZEIG_MS: ZEIG_MS, ANSAGE: ANSAGE, INTRO: INTRO, ZISCH: ZISCH, lesbare: lesbare, stand: stand, vorrat: vorrat, sicher: sicher,
            erweitere: erweitere, baue: baue, aehnlich: aehnlich, hoergleich: hoergleich, mitTon: mitTon },
        start: function (B) {
            if (!spiel.bereit()) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, zu = false, geloest = false, hilfeDa = false, ton = false, nr = 0, funkNr = 0, zeigNr = 0, mo = null, langsamOffen = false, wartHilfe = false;
            var R = LB.runde.neu(B, { spiel: 'blitz', neu: neu, hilfe: zeigeTipp, intro: INTRO });
            R.mitte.innerHTML = '<div class="bz-funk"><div class="bz-piko">' + (LB.figur ? LB.figur.piko() : '') + '</div>' +
                '<div class="bz-schirm"><div class="bz-welle"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="bz-swort lesetext"></span></div>' +
                '<button class="bz-laut" aria-label="Noch einmal hören"><span>🔊</span></button></div>';
            R.feld.innerHTML = '<div class="bz-himmel"><div class="bz-wolken"><div class="bz-krakel">' + (LB.figur ? LB.figur.krakel() : '') + '</div></div>' +
                '<svg class="bz-blitz" aria-hidden="true"></svg><div class="bz-reihe"></div><div class="bz-boden"></div></div>';
            var himmel = LB.q('.bz-himmel', B), wolken = LB.q('.bz-wolken', B), blitz = LB.q('.bz-blitz', B), reihe = LB.q('.bz-reihe', B);
            var schirm = LB.q('.bz-schirm', B), swort = LB.q('.bz-swort', B), laut = LB.q('.bz-laut', B);

            function neu() {
                var liste = lesbare(), pool, ziel, zuletzt = a ? a.item : null, i;
                erweitere(liste);
                pool = vorrat(liste);
                for (i = 0; i < 6; i++) { ziel = LB.lernen.zieh(pool, benutzt); if (ziel.id !== zuletzt) { break; } }   /* nie zweimal dasselbe hintereinander */
                ton = mitTon();
                a = baue(ziel, liste, ton);
                nr += 1; benutzt[a.item] = 1; zu = false; geloest = false; hilfeDa = false; funkNr += 1; zeigNr += 1; langsamOffen = false; wartHilfe = false;
                reihe.innerHTML = a.optionen.map(function (o, i) {
                    return '<button class="bz-mast" data-i="' + i + '"><i class="bz-kugel"></i><i class="bz-stab"></i>' +
                        '<span class="bz-schild lesetext">' + LB.esc(o.text) + '</span><i class="bz-sockel"></i></button>';
                }).join('');
                himmel.classList.remove('hell'); blitz.innerHTML = ''; R.rob.classList.remove('bz-laedt');
                schirm.classList.remove('zeigt', 'spricht'); swort.textContent = '';
                laut.firstChild.textContent = ton ? '🔊' : '👀';
                laut.setAttribute('aria-label', ton ? 'Noch einmal hören' : 'Noch einmal zeigen');
                masse();
                R.aufgabe(a, ton ? ANSAGE.ton : ANSAGE.stumm);
                if (ton) { funkeBald(nr === 1 ? 900 : 400); }
                else { zu = true; reihe.classList.add('verdeckt'); var lauf = zeigNr; R.spaeter(function () { if (lauf === zeigNr) { zeigeWort(false); } }, nr === 1 ? 1400 : 500); }
            }
            /* Schrift so gross wie moeglich; das laengste Wort muss auf das Schild passen (auch nach dem Drehen des Tablets) */
            function masse() {
                var maxLen = 3, f, breit, px, i;
                if (!a) { return; }
                a.optionen.forEach(function (o) { if (o.text.length > maxLen) { maxLen = o.text.length; } });
                f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                breit = Math.min(260, (reihe.clientWidth - 24 - 10 * (a.optionen.length - 1)) / a.optionen.length) - 34;
                px = Math.max(36, Math.min(Math.round(76 * f), Math.floor(breit / (maxLen * 0.6))));
                reihe.style.setProperty('--fs', px + 'px');
                /* nachmessen (andere Schrift auf dem Geraet, grosse Leseschrift): kein Wort darf abgeschnitten sein */
                for (i = 0; i < 14 && px > 36 && LB.qa('.bz-schild', reihe).some(function (s) { return s.scrollWidth > s.clientWidth + 1; }); i++) {
                    px = Math.max(36, px - 4); reihe.style.setProperty('--fs', px + 'px');
                }
            }

            /* ---- mit Stimme ---- */
            function sprich(text, langsam) {
                var E = LB.stand.einstellungen, alt = E.stimmTempo;
                if (langsam) { E.stimmTempo = Math.max(0.5, (alt || 0.95) * 0.7); }     /* nur fuer diesen einen Satz */
                try { LB.ton.sprich(text); } finally { E.stimmTempo = alt; }
            }
            function funke(langsam) {
                if (!a || geloest || R.tot()) { return; }
                if (!a.gefunkt) { a.gefunkt = 1; a.start = LB.jetzt(); }                 /* die Zeit zaehlt ab dem ersten Hoeren */
                schirm.classList.add('spricht');
                var lauf = funkNr;
                R.spaeter(function () { if (lauf === funkNr) { schirm.classList.remove('spricht'); } }, langsam ? 1600 : 1000);
                sprich(a.zielText, langsam);
            }
            /* Das Wort funken, sobald die Stimme frei ist (Piko redet vielleicht noch: Ansage, Panne, Satz der Geschichte).
               Eine neue Bitte ersetzt die wartende; war die wartende "langsam" (Hilfe), bleibt es dabei. */
            function funkeBald(ms, langsam) {
                var lauf = ++funkNr, mal = 0;
                if (langsam) { langsamOffen = true; }
                (function warte(t) {
                    R.spaeter(function () {
                        var syn = window.speechSynthesis, l = langsamOffen;
                        if (lauf !== funkNr) { return; }
                        if (syn && (syn.speaking || syn.pending) && mal++ < 45) { return warte(200); }      /* hoechstens 9 s, dann trotzdem */
                        langsamOffen = false;
                        funke(l);
                    }, t);
                })(ms);
            }

            /* ---- stille Fassung: Wort auf Pikos Bildschirm ---- */
            function zeigeWort(bleibt) {
                if (!a || geloest || R.tot()) { return; }
                var lauf = ++zeigNr;
                swort.textContent = a.zielText; schirm.classList.add('zeigt'); LB.ton.spiel('ziel');
                if (bleibt) { reihe.classList.remove('verdeckt'); zu = false; return; }
                reihe.classList.add('verdeckt'); zu = true;
                R.spaeter(function () {
                    if (lauf !== zeigNr) { return; }
                    schirm.classList.remove('zeigt'); swort.textContent = ''; reihe.classList.remove('verdeckt'); zu = false;
                    if (!a.gefunkt) { a.gefunkt = 1; }
                    a.start = LB.jetzt();
                }, ZEIG_MS);
            }

            function zeigeTipp() {
                if (!a || geloest || R.tot()) { return; }
                if (zu && !reihe.classList.contains('verdeckt')) { R.spaeter(zeigeTipp, 2600); return; }      /* erst die Panne zu Ende */
                hilfeDa = true; wartHilfe = false;
                LB.qa('.bz-mast', reihe).forEach(function (x, i) { if (a.optionen[i].ok) { x.classList.add('tipp'); } });
                LB.fx.sag('Schau, dieser Mast leuchtet!', { dauer: 2200 });
                if (ton) { funkeBald(500, true); } else { zeigeWort(true); }
            }
            function nochmal() {
                if (!a || geloest || R.tot()) { return; }
                if (!ton && zu) { return; }                                             /* das Wort steht gerade da / Panne laeuft */
                LB.ton.spiel('klick');
                a.nochmal = (a.nochmal || 0) + 1;
                LB.speicher.ereignis('blitz', { was: 'nochmal', item: a.item, ziel: a.zielText, nr: a.nochmal, ton: ton });
                if (ton) { funkNr += 1; langsamOffen = false; funke(false); } else { zeigeWort(hilfeDa); }
            }
            /* Der Blitz: Zickzack von der Wolke in die Spitze des Mastes */
            function schlag(m) {
                var h = himmel.getBoundingClientRect(), k = LB.q('.bz-kugel', m).getBoundingClientRect(), w = wolken.getBoundingClientRect();
                var x1 = k.left + k.width / 2 - h.left, y1 = k.top + k.height / 2 - h.top, y0 = Math.max(0, Math.min(y1 - 60, w.top - h.top + w.height * 0.45));   /* aus der Wolke heraus */
                var x0 = x1 + (LB.rnd() - 0.5) * 140, n = 6, p = [], i, t, s;
                for (i = 0; i <= n; i++) {
                    t = i / n;
                    p.push((x0 + (x1 - x0) * t + (i && i < n ? (i % 2 ? 1 : -1) * (16 + LB.rnd() * 24) : 0)).toFixed(1) + ',' + (y0 + (y1 - y0) * t).toFixed(1));
                }
                s = p.join(' ');
                blitz.setAttribute('viewBox', '0 0 ' + Math.round(h.width) + ' ' + Math.round(h.height)); blitz.setAttribute('preserveAspectRatio', 'none');   /* dreht sich das Tablet, zieht der Blitz mit */
                blitz.innerHTML = '<polyline class="aussen" points="' + s + '"/><polyline class="innen" points="' + s + '"/>';
            }
            function tippe(i) {
                var m = reihe.children[i], hilfe;
                if (!a || zu || geloest || !m || m.disabled) { return; }
                if (ton && !a.gefunkt) { funkNr += 1; funke(false); return; }            /* noch nichts gehoert: erst das Wort, der Griff zaehlt nicht */
                zu = true;
                if (R.versuch(a, i)) {
                    geloest = true; funkNr += 1; zeigNr += 1;
                    schlag(m);
                    m.classList.remove('tipp'); m.classList.add('gut'); himmel.classList.add('hell'); R.rob.classList.add('bz-laedt');
                    schirm.classList.remove('spricht');
                    LB.ton.spiel('bumm');
                    R.geschafft(a, m, { zeichen: ['⚡', '✨', '⭐'], pause: 1800 });
                    R.spaeter(function () { blitz.innerHTML = ''; himmel.classList.remove('hell'); }, 1300);
                    return;
                }
                m.classList.add('zisch');
                hilfe = R.fehl(a, m, LB.wahl(ZISCH), ['💨', '✨', '💨']);
                wartHilfe = !!hilfe;                                                    /* gleich kommt die Hilfe mit dem langsamen Wort: vorher nicht noch einmal funken */
                R.spaeter(function () {
                    m.classList.remove('zisch'); m.classList.add('leer'); m.disabled = true; zu = false;
                    if (hilfe) { zeigeTipp(); }
                }, 2400);
            }

            R.feld.addEventListener('click', function (e) {
                var m = e.target.closest('.bz-mast'); if (!m || R.tot()) { return; }
                tippe(parseInt(m.dataset.i, 10));
            });
            laut.addEventListener('click', nochmal);
            /* Mit Stimme: Nach allem, was Piko sagt (Ansage am Start, Ohr-Knopf, Ansage von selbst, Panne, ein Satz der Geschichte),
               folgt das Wort noch einmal – es soll das Letzte sein, was das Kind hoert, und eine andere Ansage kann es abgeschnitten haben.
               Still: Nach der Ansage wird das Wort noch einmal gezeigt. */
            if (window.MutationObserver) {
                mo = new MutationObserver(function (liste) {
                    liste.forEach(function (x) {
                        Array.prototype.forEach.call(x.addedNodes, function (n) {
                            var t = n.classList && n.classList.contains('fx-blase') ? n.querySelector('.txt') : null;
                            if (!t || !a || geloest || R.tot()) { return; }
                            if (ton) { if (!wartHilfe) { funkeBald(700); } return; }
                            if (!zu && (t.textContent === ANSAGE.stumm || t.textContent === ANSAGE.ton || t.textContent === INTRO)) { zeigeWort(hilfeDa); }
                        });
                    });
                });
                mo.observe(document.body, { childList: true });
            }
            window.addEventListener('resize', masse);
            spiel.test.jetzt = function () { return { a: a, ton: ton, zu: zu, hilfeDa: hilfeDa }; };
            R.start();
            return function () { if (mo) { mo.disconnect(); } window.removeEventListener('resize', masse); spiel.test.jetzt = null; R.aufraeumen(); };
        }
    });
})();
