/* Schreib-Spiel "Geheimwort-Terminal": ein altes Terminal im Hangar. Die Tastatur zeigt nur die freigegebenen Zeichen
   (Zeichengruppen wie sch, ei als eine Taste). Jedes Wort aus dem Wortschatz ist ein Geheimwort: tippen, "Los" – und im Hangar
   passiert etwas Albernes mit dem Ding. Die Runde verlangt nichts Bestimmtes: jedes neue richtige Wort ist ein geloester Moment.
   Drei Bildkarten (nur Bild) schlagen etwas vor; nach zwei Fehlversuchen oder langem Warten erscheinen blasse Buchstaben zum Nachtippen.
   Ein Unsinnswort verpufft freundlich – nie ein rotes Zeichen. Gefundene Woerter: LB.stand.terminal.gefunden (Wort-IDs). */
(function () {
    'use strict';
    var LB = window.LB;
    var ANSAGE = 'Tippe ein Geheimwort und drück auf Los.';
    var MAXLEN = 10;
    var OHNE_TASTE = { dd: 1, dh: 1 };            /* Regeln, keine Zeichen */
    var VOKALE = 'aeiouäöü';

    /* Was passiert mit welchem Wort? Alles andere: wird riesig und zerplatzt. */
    var WIRKUNG = {
        lauf: 'Oma Opa Mama Papa Lama Maus Igel Löwe Tiger Dino Kuh Reh Hund Katze Käfer Raupe Affe Bär Pferd Schaf Schwein Wolf Pinguin Elefant Giraffe Zebra Kamel Krake Schnecke Spinne Schlange Krokodil Hahn Küken Ameise Ente König Ninja Roboter',
        kreis: 'Vogel Biene Eule Papagei Adler Drache Geist Ufo Mond Welt',
        huepf: 'Ball Frosch Hase Fisch Hai Wal Delfin Würfel',
        flitz: 'Auto Bus Rad Zug Laster Traktor Boot Schiff',
        hoch: 'Rakete Ballon',
        hut: 'Hut Krone',
        gesicht: 'Maske Brille',
        kalt: 'Eis',
        blitz: 'Blitz Sonne Lampe Stern Feuer Kerze',
        regen: 'Regen Wolke Apfel Birne Banane Melone Tomate Zitrone Kirsche Keks Lolli Nuss Mais Möhre Pilz Schraube Herz Socke Ei Limo Käse Pizza Brot Kuchen',
        halt: 'Hammer Schere Pinsel Stift Buch Lupe Schlüssel Pokal Fahne Magnet Batterie Gitarre Trommel Glocke Besen Anker Koffer Tasche Geschenk Paket Brief Kamera Radio Uhr Tasse Löffel Ring Schuh Jacke Hose Dose Milch Honig Salat Rose Tulpe'
    };
    var KLANG = {
        lauf: ['troete'], kreis: ['stern'], huepf: ['ziel', 'ziel', 'ziel', 'ziel'], flitz: ['turbo'], hoch: ['turbo'], hut: ['einrasten'], gesicht: ['einrasten'],
        kalt: ['stern', 'schraube'], blitz: ['bumm'], regen: ['schraube', 'schraube', 'schraube', 'schraube'], halt: ['kapsel'], riesig: ['turbo', 'bumm']
    };
    var WIE = {};
    Object.keys(WIRKUNG).forEach(function (typ) { WIRKUNG[typ].split(' ').forEach(function (w) { WIE[w] = typ; }); });

    function tippbar() { return LB.inhalt.woerter(LB.lernen.bekannt()); }
    /* Die Bildkarten schlagen Woerter bis zur Wortbau-Stufe des Kindes vor (LB.lernen.pool); getippt werden darf jedes Wort */
    function vorschlagbar() {
        var p = null;
        try { p = LB.lernen.pool ? LB.lernen.pool() : null; } catch (e) { p = null; }
        return p && p.length >= 6 ? p : tippbar();
    }
    /* Tasten in fester Reihenfolge: Selbstlaute, Mitlaute nach dem ABC, dann Gruppen */
    function tasten() {
        var m = {}, aus = { v: [], k: [], g: [] };
        LB.lernen.bekannt().forEach(function (z) { m[z] = 1; });
        LB.inhalt.GRUPPEN.forEach(function (gr) {
            gr.z.forEach(function (z) {
                if (!m[z] || OHNE_TASTE[z]) { return; }
                if (z.length > 1) { aus.g.push(z); } else if (VOKALE.indexOf(z) >= 0) { aus.v.push(z); } else { aus.k.push(z); }
            });
        });
        aus.k.sort(function (a, b) { return (a === 'ß') - (b === 'ß') || (a < b ? -1 : 1); });
        return aus;
    }
    function gross(t) { return t && t.charAt(0) !== 'ß' ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
    /* Abstand zweier Woerter (Zeichen einfuegen, loeschen, tauschen) – um zu vermuten, welches Wort gemeint war */
    function abstand(a, b) {
        var v = [], i, j, alt, neu;
        for (j = 0; j <= b.length; j++) { v[j] = j; }
        for (i = 1; i <= a.length; i++) {
            alt = v[0]; v[0] = i;
            for (j = 1; j <= b.length; j++) {
                neu = Math.min(v[j] + 1, v[j - 1] + 1, alt + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
                alt = v[j]; v[j] = neu;
            }
        }
        return v[b.length];
    }

    LB.spiele.reg({
        id: 'terminal', art: 'schreiben', n: 'Geheimwort-Terminal', bild: '⌨️', ab: 3,
        bereit: function () { return tippbar().length >= 6; },
        start: function (B) {
            if (tippbar().length < 6) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var S = LB.stand, T = S.terminal || (S.terminal = { gefunden: [] });
            if (!Array.isArray(T.gefunden)) { T.gefunden = []; }
            var a = null, zu = false, gefunden = false, gedrueckt = [], geist = null, gewaehlt = null, karten = [], runde = {}, vermutet = null, T2 = tasten();

            var R = LB.runde.neu(B, {
                spiel: 'terminal', neu: neu, hilfe: function () { zeigeGeist('wartezeit'); },
                intro: 'Krakel hat die Geheimwörter versteckt! Tippe eins und drück auf Los.'
            });
            R.mitte.innerHTML = '<div class="te-zaehler lesetafel"><span class="lesetext"><b>0</b> von ' + LB.inhalt.WOERTER.length + '</span></div><div class="te-streifen"></div>';
            function tastenHtml(liste, klasse) {
                return liste.map(function (z) { return '<button class="te-t ' + klasse + '" data-k="' + z + '">' + z + '</button>'; }).join('');
            }
            var anzahl = T2.v.length + T2.k.length + T2.g.length;
            R.feld.innerHTML = '<div class="te-szene"><div class="te-holo" hidden><span></span></div>' +
                '<div class="te-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '<span class="te-auf"></span></div>' +
                '<div class="te-fx"></div><div class="te-karten"></div></div>' +
                '<div class="te-term"><div class="te-zeile"><div class="te-schirm"><div class="te-text lesetext"></div></div>' +
                '<button class="te-weg" aria-label="Löschen">⌫</button>' +
                '<button class="knopf los te-los"><span class="ic">▶</span><span class="wort">Los</span></button></div>' +
                '<div class="te-tasten' + (anzahl <= 14 ? ' wenige' : (anzahl <= 26 ? ' mittel' : '')) + '">' +
                tastenHtml(T2.v, 'v') + tastenHtml(T2.k, 'k') + tastenHtml(T2.g, 'g') + '</div></div>';
            var szene = LB.q('.te-szene', B), holo = LB.q('.te-holo', B), rob = LB.q('.te-rob', B), auf = LB.q('.te-auf', B), fx = LB.q('.te-fx', B);
            var kartenEl = LB.q('.te-karten', B), schirm = LB.q('.te-schirm', B), textEl = LB.q('.te-text', B), tastenEl = LB.q('.te-tasten', B);
            var zaehler = LB.q('.te-zaehler b', B), streifen = LB.q('.te-streifen', B);

            function text() { return gedrueckt.join(''); }
            function wortZu(id) { return LB.inhalt.WOERTER.filter(function (w) { return w.id === id; })[0] || null; }
            function finde(t) { return LB.inhalt.WOERTER.filter(function (w) { return w.text.toLowerCase() === t; })[0] || null; }

            /* Bildschirm: getippte Zeichen, dahinter (bei Hilfe) die blassen Buchstaben des Wortes zum Uebertippen */
            function mal() {
                var t = gross(text()), g = geist ? geist.text : '', n = Math.max(t.length + 1, g.length), s = '', i, c;
                for (i = 0; i < n; i++) {
                    c = i < t.length ? t.charAt(i) : (i < g.length ? g.charAt(i) : '');
                    s += '<i class="' + (i >= t.length && c ? 'geist ' : '') + (i === t.length ? 'hier' : '') + '">' + (c ? LB.esc(c) : '&nbsp;') + '</i>';
                }
                textEl.innerHTML = s;
                /* am Wortanfang zeigen die Tasten Grossbuchstaben – so wie das Wort dann dasteht */
                var anfang = !gedrueckt.length;
                LB.qa('.te-t', tastenEl).forEach(function (b) { b.textContent = anfang ? gross(b.dataset.k) : b.dataset.k; });
            }
            function malZaehler(neuFund) {
                zaehler.textContent = T.gefunden.length;
                streifen.innerHTML = T.gefunden.slice(-12).reverse().map(function (id) { var w = wortZu(id); return w ? '<span>' + w.bild + '</span>' : ''; }).join('');
                if (neuFund) { LB.fx.funkenAn(zaehler, ['⭐', '✨'], 8); }
            }
            /* Drei Bildkarten: ein kurzes, ein mittleres, ein beliebiges Wort; lieber noch nicht gefundene */
            function gibKarten() {
                var liste = vorschlagbar(), sperre = {}, grenzen = [4, 6, 99], topf, max, k;
                karten = karten.filter(function (w) { return !runde[w.id]; });
                Object.keys(runde).forEach(function (id) { sperre[id] = 1; });
                karten.forEach(function (w) { sperre[w.id] = 1; });
                function frei(w) { return !sperre[w.id] && !karten.some(function (c) { return LB.inhalt.verwechselbar(c.text, w.text); }); }
                while (karten.length < 3) {
                    max = grenzen[karten.length];
                    topf = liste.filter(function (w) { return frei(w) && w.text.length <= max && T.gefunden.indexOf(w.id) < 0; });
                    if (!topf.length) { topf = liste.filter(function (w) { return frei(w) && w.text.length <= max; }); }
                    if (!topf.length) { topf = liste.filter(function (w) { return frei(w); }); }
                    if (!topf.length) { topf = liste.filter(function (w) { return !sperre[w.id]; }); }
                    if (!topf.length) { break; }
                    k = LB.lernen.zieh(topf, sperre); sperre[k.id] = 1; karten.push(k);
                }
                if (gewaehlt && karten.indexOf(gewaehlt) < 0) { gewaehlt = null; }
                malKarten();
            }
            function malKarten() {
                kartenEl.innerHTML = karten.map(function (w, i) {
                    return '<button class="te-karte' + (w === gewaehlt ? ' an' : '') + '" data-i="' + i + '" aria-label="Bild">' + w.bild + '</button>';
                }).join('');
                holo.hidden = !gewaehlt;
                if (gewaehlt) { holo.firstChild.textContent = gewaehlt.bild; }
            }
            /* Karte antippen: Bild gross zeigen und das Wort hoeren. Getippt wird nichts. */
            function waehle(i) {
                var w = karten[i]; if (!w || zu) { return; }
                gewaehlt = w; malKarten();
                holo.classList.remove('plopp'); void holo.offsetWidth; holo.classList.add('plopp');
                LB.ton.spiel('ziel'); LB.ton.sprich(w.text);
                LB.speicher.ereignis('terminal', { art: 'karte', item: w.id });
            }

            function raeume() {
                fx.innerHTML = ''; auf.innerHTML = '';
                szene.className = 'te-szene';
                if (rob.firstChild) { rob.firstChild.setAttribute('class', 'rb rb-idle'); }
            }
            /* Das Ding erscheint gross und macht etwas Albernes */
            function wirke(w) {
                var typ = WIE[w.text] || 'riesig', bild = w.bild, i, h = rob.clientHeight || 200;
                raeume();
                holo.hidden = true;
                szene.className = 'te-szene te-w-' + typ;
                szene.style.setProperty('--rad', Math.round(Math.min(szene.clientHeight * 0.36, szene.clientWidth * 0.17)) + 'px');
                auf.style.fontSize = Math.round(h * 0.24) + 'px';
                function ding(wo, klasse, html, stil) {
                    var d = LB.el('span', { class: 'te-e ' + klasse }, html);
                    if (stil) { d.style.cssText = stil; }
                    wo.appendChild(d); return d;
                }
                function regen(zeichen, n) {
                    for (i = 0; i < n; i++) {
                        ding(fx, 'te-e-regen', zeichen, 'left:' + (2 + Math.random() * 90).toFixed(1) + '%;font-size:' + Math.round(34 + Math.random() * 44) + 'px;animation-delay:' +
                            (Math.random() * 0.9).toFixed(2) + 's;animation-duration:' + (1.1 + Math.random() * 0.7).toFixed(2) + 's');
                    }
                }
                if (typ === 'halt' || typ === 'hut' || typ === 'gesicht' || typ === 'blitz') { rob.firstChild.setAttribute('class', 'rb rb-jubel'); }
                switch (typ) {
                case 'regen': regen(bild === '🌧️' ? '💧' : bild, 18); ding(fx, 'te-e-plopp', bild); break;
                case 'lauf': ding(fx, 'te-e-lauf', '<i>' + bild + '</i>'); break;
                case 'flitz': ding(fx, 'te-e-flitz', '<i>' + bild + '</i><b>💨</b>'); break;
                case 'huepf': ding(fx, 'te-e-huepf', '<i>' + bild + '</i>'); break;
                case 'kreis': ding(fx, 'te-e-kreis', '<u><i>' + bild + '</i></u>'); break;
                case 'hoch': ding(fx, 'te-e-hoch', '<i>' + bild + '</i>'); break;
                case 'hut': ding(auf, 'te-e-hut', bild); break;
                case 'gesicht': ding(auf, 'te-e-gesicht', bild); break;
                case 'halt': ding(auf, 'te-e-halt', bild); break;
                case 'kalt': regen('❄️', 14); ding(auf, 'te-e-halt', bild); break;
                case 'blitz': ding(fx, 'te-e-riesig', bild); break;
                default: ding(fx, 'te-e-riesig', bild);
                }
                (KLANG[typ] || []).forEach(function (name, n) { R.spaeter(function () { LB.ton.spiel(name); }, 450 + n * 280); });
                LB.speicher.ereignis('terminal', { art: 'wirkung', item: w.id, wie: typ });
            }

            function neu() {
                raeume(); gedrueckt = []; geist = null; vermutet = null; zu = false; gefunden = false;
                schirm.classList.remove('treffer', 'zisch');
                if (tippbar().every(function (w) { return runde[w.id]; })) { runde = {}; }   /* alles schon getippt: von vorn */
                gibKarten(); mal(); malZaehler(false);
                /* Platzhalter bis zum Treffer: erst dann steht fest, welches Wort dieser Moment war */
                a = LB.lernen.eigene({ spiel: 'terminal', stufe: 'schreiben', art: 'terminal', item: 'terminal-frei', zielText: '' });
                R.aufgabe(a, ANSAGE);
            }
            function tippe(k) {
                if (zu) { return; }
                if ((text() + k).length > MAXLEN) { LB.fx.ruettel(schirm); return; }
                gedrueckt.push(k); LB.ton.spiel('klick'); mal();
            }
            function loesche() {
                if (zu || !gedrueckt.length) { return; }
                gedrueckt.pop(); LB.ton.spiel('klick'); mal();
            }
            function los() {
                if (zu) { return; }
                var t = text(), w;
                if (!t) { LB.fx.sag('Tippe erst ein Wort.', { dauer: 1800 }); LB.fx.ruettel(schirm); return; }
                w = finde(t);
                if (w && !runde[w.id]) { return treffer(w, t); }
                if (w) { return nochmal(w); }
                daneben(t);
            }
            function treffer(w, t) {
                zu = true; gefunden = true; runde[w.id] = 1;
                var b = LB.lernen.eigene({ spiel: 'terminal', stufe: 'schreiben', art: 'terminal', item: w.id, zielText: w.text });
                b.versuche = a.versuche; b.hilfe = a.hilfe; b.start = a.start;      /* Fehlversuche und Hilfe dieses Moments zaehlen mit */
                var neuFund = T.gefunden.indexOf(w.id) < 0, mitGeist = !!geist && geist.id === w.id;
                R.versuch(b, { text: gross(t), ok: true });
                if (neuFund) { T.gefunden.push(w.id); }
                LB.speicher.ereignis('terminal', { art: 'fund', item: w.id, text: w.text, neu: neuFund, anzahl: T.gefunden.length, geist: mitGeist, karte: karten.indexOf(w) >= 0 });
                geist = null; gewaehlt = null; mal();
                schirm.classList.add('treffer');
                wirke(w); malZaehler(neuFund);
                R.geschafft(b, schirm, { zeichen: [w.bild, '✨', '⭐'], pause: 2800 });
            }
            /* Richtig geschrieben, aber in dieser Runde schon gezaehlt: der Spass kommt noch einmal, ein Schritt ist es nicht */
            function nochmal(w) {
                zu = true;
                schirm.classList.add('treffer');
                wirke(w);
                LB.fx.sag('Das hatten wir gerade schon. Tippe ein neues!', { dauer: 2400 });
                LB.speicher.ereignis('terminal', { art: 'nochmal', item: w.id, text: w.text });
                R.spaeter(function () { raeume(); gedrueckt = []; schirm.classList.remove('treffer'); malKarten(); mal(); zu = false; }, 2500);
            }
            /* Welches Wort war wohl gemeint? Sehr aehnliches Wort, sonst die gewaehlte Karte, sonst die blassen Buchstaben. */
            function vermute(t) {
                var best = null, bd = 99;
                function nah(w) { return abstand(t, w.text.toLowerCase()) <= (w.text.length >= 6 ? 2 : 1); }
                if (gewaehlt && nah(gewaehlt)) { return gewaehlt; }
                if (geist && nah(geist)) { return geist; }
                tippbar().forEach(function (w) { var d = abstand(t, w.text.toLowerCase()); if (d < bd) { bd = d; best = w; } });
                if (best && bd <= (best.text.length >= 6 ? 2 : 1)) { return best; }
                if (gewaehlt && abstand(t, gewaehlt.text.toLowerCase()) <= Math.ceil(gewaehlt.text.length * 0.6)) { return gewaehlt; }
                return geist || null;
            }
            /* Kein Geheimwort: freundliches Verpuffen, die Zeile wird leer. Ab dem zweiten Mal kommen die blassen Buchstaben. */
            function daneben(t) {
                zu = true;
                vermutet = vermute(t);
                a.item = vermutet ? vermutet.id : 'terminal-frei'; a.zielText = vermutet ? vermutet.text : '';
                a.g = vermutet ? vermutet.g.slice() : []; a.optionen = [{ text: a.zielText, ok: true }];
                R.versuch(a, { text: gross(t), ok: false });
                var hilfe = R.fehl(a, schirm, 'Hm, das kenne ich nicht.');
                schirm.classList.add('zisch');
                R.spaeter(function () {
                    schirm.classList.remove('zisch'); gedrueckt = [];
                    if (hilfe) { zeigeGeist('fehlversuche'); } else { mal(); }
                    zu = false;
                }, 1800);
            }
            /* Hilfe: die Buchstaben eines Wortes blass in der Zeile, zum Uebertippen. Getippt wird weiter selbst. */
            function zeigeGeist(grund) {
                if (R.tot() || gefunden) { return; }       /* Wort schon gefunden (Pause bis zum naechsten): nichts mehr zu zeigen */
                var w = geist || gewaehlt || vermutet || karten[0];
                if (!w) { return; }
                geist = w;
                if (karten.indexOf(w) >= 0) { gewaehlt = w; }
                malKarten(); holo.hidden = false; holo.firstChild.textContent = w.bild;
                if (grund === 'wartezeit' && gedrueckt.length && w.text.toLowerCase().indexOf(text()) !== 0) { gedrueckt = []; }   /* Angefangenes passt nicht: Zeile frei */
                mal();
                LB.speicher.ereignis('terminal', { art: 'geist', item: w.id, grund: grund });
                LB.fx.sag('Schau, die blassen Buchstaben! Tippe sie nach.', { dauer: 3000 });
            }

            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button'); if (!k || R.tot()) { return; }
                if (k.classList.contains('te-t')) { return tippe(k.dataset.k); }
                if (k.classList.contains('te-weg')) { return loesche(); }
                if (k.classList.contains('te-los')) { return los(); }
                if (k.classList.contains('te-karte')) { return waehle(parseInt(k.dataset.i, 10)); }
            });
            R.start();
            return R.aufraeumen;
        }
    });
})();
