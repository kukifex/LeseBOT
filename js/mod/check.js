/* Funk-Check: das Spiel findet selbst heraus, welche Buchstaben das Kind kennt, und fuehrt den Stand nach.
   Warum: Alles in der App haengt am Buchstabenstand. Eine Tafel, die Eltern jede Woche nachpflegen muessen, veraltet –
   dann ist der Stoff zu leicht oder (schlimmer) nicht lesbar.
   Drei Teile:
   1. Bildschirm 'start' (nur beim allerersten Mal, fuer Eltern): "Das Spiel findet es heraus" oder "selbst ankreuzen".
   2. Spiel 'check': Bild ansehen, Anfang antippen – oder "weiss ich nicht". Keine Panne, keine Loesung: Es misst, es uebt nicht.
      Beim ersten Mal hoechstens 40 Bilder (etwa drei Minuten), spaeter einmal in der Woche hoechstens 20 – nur solange noch
      Zeichen fehlen. Spaetere Laeufe nehmen Zeichen nur dazu, nie weg.
   3. Bildschirm 'zeichen' ("Neues Zeichen"): Laeuft das Lesen gut, kommt alle paar Tage ein neues Zeichen dazu – mit drei Bildern vorgestellt.
   Schalter und Liste: Elternbereich → Buchstaben (eltern.js ruft elternHtml / elternKlick).
   Grenzen: Gemessen wird der Anlaut am Bild (kennt das Kind Laut und Zeichen?), nicht das Zusammenziehen. Zeichen, mit denen kein Wort
   anfaengt (ie, ch, ck, ng …), kann der Check nicht pruefen; die kommen nur ueber Teil 3 oder die Tafel dazu.
   Die Reihenfolge ORDER ist die der Schule (LB.inhalt.HEFTE: "Flex und Flora 1", Buchstabenhefte 1-3).
   Spielstand: LB.stand.check = { auto, erst, zuletzt, angebotenAm, v: [1/0 der letzten 20 Lesemomente], runden, neuOk, neuTag, neu: [{ z, t, woher }], fokus: [], test: { z: Zeit } } */
(function () {
    'use strict';
    var LB = window.LB;
    var ORDER = LB.inhalt.fibel();                              /* so kommen die Zeichen in der Schule dran */
    var START = ORDER.slice(0, 5);                              /* damit geht es los, wenn das Kind fast noch keine kennt */
    /* Bilder, die ein Kind sicher so nennt */
    var BILDER = {
        m: 'Maus Mond Melone', a: 'Affe Apfel Ananas', l: 'Löwe Lama Lampe', o: 'Oma Opa Ohr', i: 'Igel Insel', e: 'Ente Elefant Esel', s: 'Sonne Sofa Salat', n: 'Nase Nudel Nashorn',
        t: 'Tiger Tomate Tür', r: 'Rakete Rose Regen', u: 'Uhr Ufo', p: 'Papagei Pizza Pinguin', d: 'Dino Dose Delfin', h: 'Hase Hund Haus', ei: 'Ei Eis Eimer', f: 'Fisch Frosch Feuer',
        w: 'Wal Wolke Würfel', b: 'Ball Banane Bus', g: 'Gitarre Giraffe Gurke', k: 'Katze Kuh Krone', au: 'Auto Auge', sch: 'Schaf Schiff Schere', z: 'Zebra Zahn Zitrone',
        st: 'Stern Stift Stuhl', eu: 'Eule', sp: 'Spinne Spiegel', j: 'Jacke Junge'
    };
    var TAG = 86400000, WOCHE = 7;
    var AUS = (function () { var p = new URLSearchParams(location.search); return location.protocol === 'file:' && !!p.get('demo') && !p.get('check'); })();   /* stoert fremde Tests nicht */

    function A() { return LB.spiele.hol('anlaut').intern; }
    function nachText(t) { return LB.inhalt.WOERTER.filter(function (w) { return w.text === t; })[0] || null; }
    var bilderListe = null;
    function bilder(z) {
        if (!bilderListe) {
            bilderListe = {};
            Object.keys(BILDER).forEach(function (k) { bilderListe[k] = BILDER[k].split(' ').map(nachText).filter(Boolean); });
        }
        return bilderListe[z] || [];
    }
    function testbar() { return ORDER.filter(function (z) { return bilder(z).length > 0; }); }

    /* ---------- Spielstand ---------- */
    function stand() {
        var S = LB.stand, k = S.check;
        if (!k || typeof k !== 'object') { k = S.check = {}; }
        if (typeof k.auto !== 'boolean') { k.auto = true; }
        if (!k.regel2) { k.regel2 = 1; handRegel(k); }
        if (!k.neuTag) { k.neuTag = LB.jetzt(); }
        ['v', 'neu', 'fokus'].forEach(function (f) { if (!Array.isArray(k[f])) { k[f] = []; } });
        if (!k.test || typeof k.test !== 'object') { k.test = {}; }
        k.runden = k.runden || 0; k.neuOk = k.neuOk || 0; k.zuletzt = k.zuletzt || 0;
        return k;
    }
    /* Einmalig (23.12.2026): Haben die Eltern Buchstaben von Hand angekreuzt, gilt nur noch deren Auswahl. Was der Funk-Check oder das
       automatische Nachfuehren von sich aus dazugetan hat, wird wieder herausgenommen (k.entfernt; der Elternbereich nennt es). */
    function handRegel(k) {
        var G = LB.stand.grapheme, eigen = {}, hand;
        if (!Array.isArray(k.neu) || k.erst || !G.eingerichtet) { return; }
        k.neu.forEach(function (x) { eigen[x.z] = 1; });
        hand = G.bekannt.filter(function (z) { return !eigen[z]; });
        if (hand.length < 3 || hand.every(function (z) { return START.indexOf(z) >= 0; })) { return; }     /* START allein = "Das Spiel findet es heraus" */
        k.auto = false;
        k.entfernt = G.bekannt.filter(function (z) { return eigen[z]; });
        if (!k.entfernt.length) { return; }
        G.bekannt = hand;
        G.fokus = (G.fokus || []).filter(function (z) { return hand.indexOf(z) >= 0; });
        LB.speicher.ereignis('grapheme', { bekannt: hand.slice(), woerter: LB.inhalt.woerter(hand).length, woher: 'handregel', zeichen: k.entfernt.join(' ') });
    }
    /* Die Eltern haben selbst etwas an der Tafel geaendert: ab jetzt fuehrt nur noch ihre Hand die Liste */
    function vonHand() {
        var k = stand();
        k.entfernt = null;
        if (k.auto) { k.auto = false; LB.speicher.ereignis('einstellung', { was: 'checkAuto', wert: false, woher: 'hand' }); }
    }
    function kennt(z) { return LB.stand.grapheme.bekannt.indexOf(z) >= 0; }
    function tageSeit(t) { var a = new Date(t), b = new Date(LB.jetzt()); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((b - a) / TAG); }
    function notiere(z, woher) { var k = stand(); k.neu.push({ z: z, t: LB.jetzt(), woher: woher }); if (k.neu.length > 60) { k.neu.shift(); } }
    /* Fokus von Hand (Eltern) bleibt unberuehrt; eigene Fokus-Zeichen hoechstens max, aeltere gehen */
    function fokussiere(z, max) {
        var k = stand(), F = LB.stand.grapheme.fokus, weg;
        if (F.indexOf(z) >= 0) { return; }
        F.push(z); k.fokus.push(z);
        while (k.fokus.length > max) { weg = k.fokus.shift(); if (F.indexOf(weg) >= 0) { F.splice(F.indexOf(weg), 1); } }
    }
    function schreibe(woher, zeichen) {
        var G = LB.stand.grapheme;
        LB.speicher.ereignis('grapheme', { bekannt: G.bekannt.slice(), woerter: LB.inhalt.woerter(G.bekannt).length, woher: woher, zeichen: zeichen });
    }

    /* ---------- Die Pruefung (reine Rechnung, ohne Bildschirm) ----------
       o = { kand: Zeichen in der Reihenfolge, kenn: schon bekannte (fuer Mutmacher), max, rnd }
       Zwei Treffer = kennt es, zwei Fehlgriffe = kennt es nicht, "weiss ich nicht" zaehlt sofort als zwei Fehlgriffe.
       Nach sechs Treffern hintereinander genuegt einer (bis zum naechsten Fehlgriff, danach wieder ab drei). Vier Zeichen sind immer gleichzeitig im Rennen.
       Schluss: alles entschieden, max Bilder oder vier Zeichen hintereinander unbekannt. */
    function pruefung(o) {
        var rnd = o.rnd || LB.rnd, offen = o.kand.slice(), st = {}, ja = [], nein = [], kenn = (o.kenn || []).slice(), n = 0, folge = 0, schnell = false, neinFolge = 0, falsch = 0, letzt = '', max = o.max || 40, grenze = 6;
        /* angefangene Zeichen mit einem Treffer werden noch zu Ende gefragt, auch wenn schon vier hintereinander unbekannt waren */
        function rest() { return offen.filter(function (z) { return st[z] && st[z].ja > 0; }); }
        function fertig() { return !offen.length || n >= max || (neinFolge >= 4 && !rest().length); }
        return {
            fertig: fertig,
            naechste: function () {
                var f, wenig, z, mut = ja.concat(kenn).filter(function (x) { return x !== letzt; });
                if (fertig()) { return null; }
                /* Mutmacher: etwas Bekanntes nach zwei Fehlgriffen; spaetere Laeufe jedes dritte Mal */
                if (mut.length && (falsch >= 2 || (kenn.length && n % 3 === 0))) { falsch = 0; letzt = LB.wahl(mut, rnd); return { z: letzt, mut: true }; }
                f = neinFolge >= 4 ? rest() : offen.slice(0, 4);
                if (f.length > 1) { f = f.filter(function (x) { return x !== letzt; }); }
                wenig = Math.min.apply(null, f.map(function (x) { return (st[x] || { n: 0 }).n; }));
                z = LB.wahl(f.filter(function (x) { return (st[x] || { n: 0 }).n === wenig; }), rnd);
                letzt = z;
                return { z: z, mut: false };
            },
            /* wie: 'ja' | 'nein' | 'weissnicht' */
            antwort: function (q, wie) {
                var s;
                n += 1;
                if (q.mut) { return; }
                s = st[q.z] || (st[q.z] = { n: 0, ja: 0, nein: 0 });
                s.n += 1;
                if (wie === 'ja') { s.ja += 1; folge += 1; falsch = 0; if (folge >= grenze) { schnell = true; grenze = 3; } }
                else { s.nein += wie === 'weissnicht' ? 2 : 1; folge = 0; schnell = false; falsch += 1; }
                if (s.ja >= (schnell && !s.nein ? 1 : 2)) { ja.push(q.z); neinFolge = 0; offen.splice(offen.indexOf(q.z), 1); }
                else if (s.nein >= 2) { nein.push(q.z); neinFolge += 1; offen.splice(offen.indexOf(q.z), 1); }
            },
            n: function () { return n; }, max: max,
            ergebnis: function () { return { ja: ja.slice(), nein: nein.slice(), offen: offen.slice(), n: n }; }
        };
    }
    /* drei andere Tasten: aus der Naehe in der Reihenfolge (also aehnlich bekannt), nichts, was aehnlich klingt oder aussieht */
    function tasten(z, rnd) {
        var T = testbar(), hier = ORDER.indexOf(z), I = A();
        var k = T.filter(function (d) { return d !== z && !I.passtNicht(z, d, 'an') && !I.passtNicht(d, z, 'an') && !I.paar(I.NAH, z, d); });
        k = k.map(function (d) { return { d: d, w: Math.abs(ORDER.indexOf(d) - hier) + (rnd || LB.rnd)() * 5 }; }).sort(function (a, b) { return a.w - b.w; }).slice(0, 3).map(function (x) { return x.d; });
        return LB.misch([z].concat(k), rnd);
    }
    /* Ergebnis in den Buchstabenstand uebernehmen. erst: ersetzt den vorlaeufigen Stand; sonst nur dazu. Liefert die neuen Zeichen. */
    function uebernimm(erg, erst) {
        var G = LB.stand.grapheme, k = stand(), vorher = G.bekannt.slice(), neu, jetzt = LB.jetzt();
        erg.ja.concat(erg.nein).forEach(function (z) { k.test[z] = jetzt; });
        if (erst && erg.ja.length) {
            neu = erg.ja.slice();
            if (neu.length < 5) { START.forEach(function (z) { if (neu.indexOf(z) < 0) { neu.push(z); } }); }
            G.bekannt = ORDER.filter(function (z) { return neu.indexOf(z) >= 0; });
        } else { erg.ja.forEach(function (z) { if (!kennt(z)) { G.bekannt.push(z); } }); }
        neu = G.bekannt.filter(function (z) { return vorher.indexOf(z) < 0 || (erst && erg.ja.indexOf(z) >= 0); });
        G.fokus = G.fokus.filter(function (z) { return kennt(z); });
        neu.forEach(function (z) { notiere(z, 'check'); });
        if (neu.length) { schreibe('check', neu.join(' ')); }
        LB.speicher.sichern(true);
        return neu;
    }
    /* Welche Zeichen fragt der naechste Lauf? Noch nie gefragte zuerst, dann die am laengsten nicht gefragten */
    function kandidaten(erst) {
        var k = stand(), T = testbar();
        if (erst) { return T; }
        return T.filter(function (z) { return !kennt(z); }).sort(function (a, b) { return (k.test[a] || 0) - (k.test[b] || 0) || ORDER.indexOf(a) - ORDER.indexOf(b); });
    }
    function faellig() {
        var k, S = LB.stand;
        if (AUS || !S.grapheme.eingerichtet || LB.speicher.gast()) { return false; }
        k = stand();
        if (!k.auto || k.angebotenAm === LB.tag()) { return false; }
        if (k.erst) { return true; }
        return !!kandidaten(false).length && S.zaehler.leseRunden >= 1 && !LB.heute.muede() && (!k.zuletzt || tageSeit(k.zuletzt) >= WOCHE);
    }

    /* ---------- Teil 3: ein neues Zeichen, wenn es gut laeuft ---------- */
    LB.an('lesemoment', function (d) {
        var k, l, a = d && d.aufgabe;
        if (!a || a.spiel === 'check' || a.art === 'nachfahren' || LB.speicher.gast()) { return; }      /* nachfahren ist kein Beleg, dass das Lesen gut laeuft */
        k = stand(); l = k.neu[k.neu.length - 1];
        k.v.push(d.selbst ? 1 : 0); if (k.v.length > 20) { k.v.shift(); }
        if (l && l.woher === 'auto' && d.selbst && (a.g || []).indexOf(l.z) >= 0) { k.neuOk += 1; }
    });
    LB.an('runde', function (d) { if (d && d.spiel !== 'check' && !LB.speicher.gast()) { stand().runden += 1; } });
    /* das naechste Zeichen der Schule, fuer das es mindestens zwei Woerter mit Bild gibt */
    function naechstesZeichen() { return ORDER.filter(function (z) { return !kennt(z) && beispiele(z).length >= 2; })[0] || null; }
    function reif() {
        var k, l, gut;
        if (AUS || !LB.stand.grapheme.eingerichtet || LB.speicher.gast()) { return null; }
        k = stand();
        if (!k.auto || k.erst || LB.heute.muede() || k.runden < 4 || tageSeit(k.neuTag) < 2 || k.v.length < 15) { return null; }
        gut = k.v.reduce(function (a, b) { return a + b; }, 0) / k.v.length;
        l = k.neu[k.neu.length - 1];
        if (gut < 0.8 || (l && l.woher === 'auto' && kennt(l.z) && k.neuOk < 5)) { return null; }
        return naechstesZeichen();
    }
    function baueEin(z) {
        var k = stand();
        if (!kennt(z)) { LB.stand.grapheme.bekannt.push(z); }
        notiere(z, 'auto'); k.neuTag = LB.jetzt(); k.runden = 0; k.neuOk = 0;
        fokussiere(z, 2); schreibe('auto', z); LB.speicher.sichern(true);
    }

    /* Wort in Schriftzeichen zerlegen (gleiche Regeln wie LB.inhalt.braucht), um ein Zeichen mitten im Wort hervorzuheben */
    function stuecke(text) {
        var w = text.toLowerCase(), i = 0, aus = [], n, g, c, c2, V = 'aeiouäöü';
        while (i < w.length) {
            c = w.charAt(i); c2 = w.substr(i, 2); n = 1; g = [c];
            if (w.substr(i, 3) === 'sch') { n = 3; g = ['sch']; }
            else if ((i === 0 && (c2 === 'st' || c2 === 'sp')) || ['ch', 'ck', 'ie', 'ei', 'ai', 'au', 'eu', 'äu', 'ng', 'pf', 'tz', 'qu'].indexOf(c2) >= 0) { n = 2; g = [c2]; }
            else if (c2.length === 2 && c2.charAt(1) === c && V.indexOf(c) < 0) { n = 2; g = [c, 'dd']; }
            else if (V.indexOf(c) >= 0 && w.charAt(i + 1) === 'h' && (i + 2 >= w.length || V.indexOf(w.charAt(i + 2)) < 0)) { n = 2; g = [c, 'dh']; }
            aus.push({ t: text.substr(i, n), g: g }); i += n;
        }
        return aus;
    }
    function markiert(text, z) { return stuecke(text).map(function (s) { return s.g.indexOf(z) >= 0 ? '<b>' + LB.esc(s.t) + '</b>' : LB.esc(s.t); }).join(''); }
    /* drei Woerter mit dem Zeichen: am Anfang, wenn es geht, kurze zuerst */
    function beispiele(z) {
        var l = bilder(z).slice(), da = {};
        l.forEach(function (w) { da[w.id] = 1; });
        LB.inhalt.WOERTER.filter(function (w) { return !da[w.id] && w.g.indexOf(z) >= 0; }).sort(function (a, b) {
            return (stuecke(a.text)[0].g.indexOf(z) >= 0 ? 0 : 1) - (stuecke(b.text)[0].g.indexOf(z) >= 0 ? 0 : 1) || a.text.length - b.text.length;
        }).slice(0, 3).forEach(function (w) { l.push(w); });
        return l.slice(0, 3);
    }
    function grossesSchild(z) { return ['ie', 'ck', 'ng', 'tz', 'ch', 'äu', 'ß'].indexOf(z) >= 0 ? z : z === 'dd' ? 'mm ll' : (z === 'dh' ? 'ah oh' : A().schild(z)); }

    LB.app.vorHangar(function () {
        var z;
        if (faellig()) { return { schirm: 'check' }; }
        z = reif();
        return z ? { schirm: 'zeichen', daten: { z: z } } : null;
    });

    /* ---------- Bildschirm: neues Zeichen ---------- */
    LB.app.registriere('zeichen', function (B, daten) {
        var z = (daten && (daten.z || daten.id)) || naechstesZeichen(), W = z ? beispiele(z) : [], dran = {}, uhr = 0, fertig = false;
        if (!z || !W.length) { return LB.app.zeige('hangar'); }
        B.innerHTML = '<div class="fc fc-neu"><div class="strahlen"></div><h2>Neues Zeichen!</h2><div class="fc-gross lesetext">' + LB.esc(grossesSchild(z)) + '</div><div class="fc-karten">' +
            W.map(function (w, i) { return '<button class="fc-karte" data-i="' + i + '"><span class="fc-bild">' + w.bild + '</span><span class="lesetext">' + markiert(w.text, z) + '</span></button>'; }).join('') +
            '</div><button class="knopf los fc-ein"><span class="ic">🔧</span><span class="wort">Einbauen</span></button></div>';
        var knopf = LB.q('.fc-ein', B);
        LB.ton.spiel('kapsel');
        uhr = setTimeout(function () { LB.fx.sag('Ein neues Zeichen für deinen Funk! Tippe die drei Bilder an.', { dauer: 3400 }); }, 500);
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'), i;
            if (!k || fertig) { return; }
            if (k === knopf) {
                if (!knopf.classList.contains('bereit')) { LB.fx.ruettel(LB.q('.fc-karten', B)); return LB.fx.sag('Erst alle drei Bilder antippen!', { dauer: 1800 }); }
                fertig = true; clearTimeout(uhr); baueEin(z);
                LB.ton.spiel('einrasten'); LB.fx.konfetti(); LB.fx.funkenAn(LB.q('.fc-gross', B), ['⚡', '✨', '⭐'], 14);
                LB.q('.fc', B).classList.add('drin');
                uhr = setTimeout(function () { LB.app.weiter({ ohneWahl: true }); }, 1500);
                return;
            }
            i = k.dataset.i; if (i == null) { return; }
            dran[i] = 1; k.classList.add('an'); LB.ton.spiel('stern'); LB.ton.sprich(W[i].text);
            if (Object.keys(dran).length === W.length) { knopf.classList.add('bereit'); }
        });
        return function () { clearTimeout(uhr); };
    });

    /* ---------- Spiel: Funk-Check ---------- */
    LB.spiele.reg({
        id: 'check', art: 'lesen', n: 'Funk-Check', bild: '🛰️', ab: 0, boss: true,         /* boss: nie in der Auswahl der Einsaetze */
        intern: { ORDER: ORDER, START: START, BILDER: BILDER, bilder: bilder, testbar: testbar, pruefung: pruefung, tasten: tasten, uebernimm: uebernimm, kandidaten: kandidaten, faellig: faellig,
            stand: stand, reif: reif, naechstesZeichen: naechstesZeichen, baueEin: baueEin, stuecke: stuecke, markiert: markiert, beispiele: beispiele,
            scharf: function (an) { AUS = !an; } },
        start: function (B) {
            var S = LB.stand, k = stand(), erst = !!k.erst, P, q = null, wort = null, tot = false, zu = true, uhren = [], start = LB.jetzt(), seit = 0, letzte = {}, ruhe = 0, stufe = 0, nachEnde = null, selbst = 0, a = null;
            var kenn = erst ? [] : testbar().filter(kennt);
            P = pruefung({ kand: kandidaten(erst), kenn: kenn, max: erst ? 40 : 20 });
            k.angebotenAm = LB.tag();
            if (P.fertig()) { return LB.app.zeige('hangar'); }
            LB.speicher.ereignis('check', { was: 'start', erst: erst });
            B.innerHTML = '<div class="fc fc-spiel"><div class="fc-oben"><button class="rund fc-raus" aria-label="Zurück">✕</button><div class="fc-lampen">' + new Array(11).join('<i></i>') + '</div>' +
                '<div class="fc-zellen">' + new Array(Math.ceil(P.max / 10) + 1).join('<i></i>') + '</div></div>' +
                '<div class="fc-mitte"><div class="fc-himmel"><span class="fc-sat">🛰️</span><i></i><i></i><i></i></div><button class="fc-schirm" aria-label="Das Wort anhören"><span class="fc-bild"></span><span class="fc-ohr">🔊</span></button>' +
                '<div class="fc-piko">' + (LB.figur ? LB.figur.piko() : '') + '</div></div>' +
                '<div class="fc-pult"><div class="fc-reihe"></div><button class="fc-weiss"><span>🤷</span><em>Weiß ich nicht</em></button></div></div>';
            var reihe = LB.q('.fc-reihe', B), bild = LB.q('.fc-schirm .fc-bild', B), schirm = LB.q('.fc-schirm', B), lampen = LB.qa('.fc-lampen i', B), zellen = LB.qa('.fc-zellen i', B), stimme = A().stimmeDa();
            LB.q('.fc-ohr', B).hidden = !stimme;
            function spaeter(fn, ms) { uhren.push(setTimeout(function () { if (!tot) { fn(); } }, ms)); }
            function sagWort() { if (wort && stimme) { schirm.classList.remove('spricht'); void schirm.offsetWidth; schirm.classList.add('spricht'); LB.ton.sprich(wort.text); } }
            function neu() {
                var l;
                q = P.naechste();
                if (!q) { return schluss(); }
                l = bilder(q.z).filter(function (w) { return w.id !== letzte[q.z]; });
                wort = LB.wahl(l.length ? l : bilder(q.z)); letzte[q.z] = wort.id;
                q.t = tasten(q.z);
                /* schon freigegebene Zeichen zaehlen als gewoehnlicher Lesemoment (Auswertung, Wiederkehr) */
                a = q.mut && !erst ? LB.lernen.eigene({ spiel: 'check', stufe: 'laut', art: 'anlaut', item: 'an-' + q.z, zielText: q.z, g: [q.z], zettel: { wort: wort.text, bild: wort.bild }, optionen: q.t.map(function (t) { return { text: t, ok: t === q.z }; }) }) : null;
                bild.textContent = wort.bild; schirm.classList.remove('frisch'); void schirm.offsetWidth; schirm.classList.add('frisch');
                reihe.innerHTML = q.t.map(function (t) { return '<button class="fc-taste" data-t="' + t + '"><span class="lesetext">' + LB.esc(A().schild(t)) + '</span></button>'; }).join('');
                zu = false; seit = ruhe = LB.jetzt();
                if (P.n() > 0) { sagWort(); }
            }
            function antworte(t, el) {
                var ok = t === q.z, wie = ok ? 'ja' : (t ? 'nein' : 'weissnicht'), voll;
                if (zu) { return; }
                zu = true;
                if (a) {
                    if (t) { LB.lernen.versuch(a, q.t.indexOf(t)); }
                    if (!ok) { a.hilfe = true; }
                    LB.lernen.geschafft(a); a = null;
                }
                P.antwort(q, wie);
                if (ok) { selbst += 1; }
                LB.speicher.ereignis('check', { was: 'antwort', z: q.z, wort: wort.text, wahl: t || null, wie: wie, mut: q.mut, ms: LB.jetzt() - seit });
                el.classList.add(ok ? 'gut' : 'egal'); LB.ton.spiel(ok ? 'gut' : 'klick');       /* kein "falsch": Der Check misst nur */
                if (ok) { LB.fx.funkenAn(el, [wort.bild, '✨'], 5); }
                lampen[(P.n() - 1) % 10].className = ok ? 'an' : 'auch';
                voll = P.n() % 10 === 0;
                if (voll) { spaeter(etappe, 500); }
                spaeter(function () { if (voll) { lampen.forEach(function (i) { i.className = ''; }); } neu(); }, voll ? 2300 : 700);
            }
            function etappe() {
                var teil = LB.belohnung.schritt();
                if (zellen[stufe]) { zellen[stufe].className = 'voll'; }
                stufe += 1; LB.ton.spiel('zelle'); LB.fx.funkenAn(LB.q('.fc-zellen', B), ['⚡', '✨'], 10);
                LB.fx.sag(teil ? 'Ein Teil ist fertig! Weiter geht es!' : LB.wahl(['Eine Energiezelle für dich!', 'Der Funk wird stärker!', 'Super Empfang! Weiter so!']), { dauer: 1500 });
            }
            function schluss() {
                var erg = P.ergebnis(), neuZ, alle;
                if (tot) { return; }
                tot = true; clearInterval(wache); uhren.forEach(clearTimeout);
                neuZ = uebernimm(erg, erst); k.erst = false; k.zuletzt = LB.jetzt(); k.neuTag = LB.jetzt(); k.runden = 0;
                LB.belohnung.leseRundeFertig(); LB.heute.rundeFertig();
                LB.speicher.ereignis('check', { was: 'ende', erst: erst, ja: erg.ja, nein: erg.nein, offen: erg.offen, n: erg.n, neu: neuZ });
                LB.speicher.ereignis('runde', { spiel: 'check', art: 'lesen', n: erg.n, selbst: selbst, ms: LB.jetzt() - start, abbruch: false, teile: 0 });
                LB.melde('runde', { spiel: 'check', n: erg.n, selbst: selbst });
                LB.speicher.sichern(true);
                /* Der Funk-Code: alle Zeichen, die jetzt funken; neue leuchten gelb */
                alle = S.grapheme.bekannt;
                B.innerHTML = '<div class="fc fc-ende"><h2>' + (erst ? 'Dein Funk-Code!' : (neuZ.length ? 'Neue Zeichen im Funk!' : 'Der Funk läuft!')) + '</h2><div class="fc-code">' + alle.map(function (z, i) {
                    return '<span class="lesetext' + (!erst && neuZ.indexOf(z) >= 0 ? ' neu' : '') + '" style="animation-delay:' + (i * 0.06).toFixed(2) + 's">' + LB.esc(grossesSchild(z)) + '</span>';
                }).join('') + '</div><button class="knopf los"><span class="ic">▶</span><span class="wort">Weiter</span></button></div>';
                LB.ton.spiel('jubel'); LB.fx.konfetti(); LB.ton.sprich(erst ? 'Geschafft! Dein Funk steht!' : 'Geschafft! Der Funk läuft wieder!');
                LB.q('.knopf', B).addEventListener('click', function () { LB.ton.spiel('klick'); B.innerHTML = ''; nachEnde = LB.runde.abschluss(B, { spiel: 'check', n: erg.n, selbst: selbst, teile: [] }); }, { once: true });
            }
            B.addEventListener('click', function (e) {
                var b = e.target.closest('button'), erg;
                ruhe = LB.jetzt();
                if (!b || tot) { return; }
                if (b.classList.contains('fc-raus')) {
                    tot = true; clearInterval(wache); uhren.forEach(clearTimeout);
                    erg = P.ergebnis();
                    if (erg.ja.length >= 5 || !erst) { uebernimm(erg, erst); if (erst && erg.n >= 15) { k.erst = false; k.zuletzt = LB.jetzt(); } }
                    LB.speicher.ereignis('runde', { spiel: 'check', art: 'lesen', n: erg.n, selbst: selbst, ms: LB.jetzt() - start, abbruch: true, teile: 0 });
                    return LB.app.weiter();
                }
                if (zu) { return; }
                if (b === schirm) { LB.speicher.ereignis('check', { was: 'hoeren', z: q.z }); return sagWort(); }
                if (b.classList.contains('fc-taste')) { return antworte(b.dataset.t, b); }
                if (b.classList.contains('fc-weiss')) { return antworte('', b); }
            });
            var wache = setInterval(function () {
                if (tot || zu || document.hidden) { return; }
                if (LB.jetzt() - ruhe > 28000) { ruhe = LB.jetzt(); LB.fx.sag('Womit fängt es an? Tippe es an. Oder tippe: Weiß ich nicht.', { dauer: 3600 }); }
            }, 1000);
            neu(); zu = true;
            spaeter(function () { LB.fx.sag(LB.figur.text('Krakel stört den Funk! Schau das Bild an. Womit fängt es an?'), { dauer: 4200 }); zu = false; seit = ruhe = LB.jetzt(); }, 500);
            /* fuer Tests: das gerade gefragte Zeichen */
            LB.check.jetzt = function () { return tot ? null : { q: q, wort: wort, zu: zu, n: P.n(), P: P }; };
            return function () { tot = true; clearInterval(wache); uhren.forEach(clearTimeout); if (nachEnde) { nachEnde(); } };
        }
    });

    /* ---------- Bildschirm: allererster Start (fuer Eltern) ---------- */
    LB.app.registriere('start', function (B) {
        var S = LB.stand, alsApp = !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
        B.innerHTML = '<div class="eltern fc-start"><div class="el-inhalt"><h2>Willkommen bei LeseBOT</h2>' +
            '<p>Kurz für die Eltern: Das Spiel zeigt nur, was sich aus bekannten Buchstaben lesen lässt. Welche kennt Ihr Kind?</p>' +
            '<div class="fc-wahl"><button data-w="spiel"><span>🛰️</span><b>Das Spiel findet es heraus</b><em>empfohlen · etwa 3 Minuten · Ihr Kind sieht Bilder und tippt an, womit das Wort anfängt</em></button>' +
            '<button data-w="hand"><span>✏️</span><b>Selbst ankreuzen</b><em>dann kommen genau diese Buchstaben vor, keine anderen</em></button></div>' +
            '<p>Findet das Spiel es heraus, kommen später von allein neue Buchstaben dazu. Kreuzen Sie selbst an, ändern nur Sie die Liste. Umstellen geht jederzeit im Elternbereich (Zahnrad).</p>' +
            '<div class="reihe"><button class="el-knopf" data-w="ton">🔊 Ton testen</button><label class="el-knopf">💾 Schon gespielt? Sicherung laden<input type="file" accept="application/json,.json" class="fc-laden" hidden></label></div><div class="el-meldung"></div>' +
            (alsApp || location.protocol === 'file:' ? '' : '<p class="el-info"><b>Tipp für iPad und iPhone:</b> in Safari „Teilen“ → „Zum Home-Bildschirm“ und das Spiel von dort starten. Sonst kann Safari den Spielstand nach einiger Zeit löschen.</p>') +
            '</div></div>';
        B.addEventListener('click', function (e) {
            var k = e.target.closest('[data-w]'); if (!k) { return; }
            LB.ton.audio();
            if (k.dataset.w === 'ton') { LB.ton.spiel('jubel'); return LB.ton.sprich('Hallo! Ich bin Piko. Dein Roboter wartet auf dich!'); }
            if (k.dataset.w === 'hand') { stand().erst = false; stand().auto = false; return LB.app.zeige('eltern', { erst: true }); }
            S.grapheme.eingerichtet = true; S.grapheme.bekannt = START.slice(); stand().erst = true; stand().auto = true;
            LB.speicher.sichern(true); LB.app.weiter();
        });
        LB.q('.fc-laden', B).addEventListener('change', function (e) { LB.speicher.ausDatei(e.target.files && e.target.files[0], function (t) { LB.q('.el-meldung', B).textContent = t; }); });
    });

    /* ---------- Elternbereich, Reiter "Buchstaben" ---------- */
    var WOHER = { check: 'im Funk-Check gekonnt', auto: 'vom Spiel eingeführt' };
    function name(z) { return LB.inhalt.NAME[z] || A().schild(z); }
    function elternHtml() {
        var k = stand(), l = k.neu.slice(-12).reverse();
        return (k.entfernt && k.entfernt.length ? '<p class="el-info"><b>Wieder herausgenommen:</b> ' + k.entfernt.map(function (z) { return LB.esc(name(z)); }).join(', ') +
            '. Diese Buchstaben hatte das Spiel selbst dazugenommen. Ab jetzt gilt nur Ihre Auswahl. Sind sie schon bekannt, einfach wieder antippen.</p>' : '') +
            '<div class="el-kasten"><label class="el-zeile"><span><b>Buchstaben automatisch nachführen</b> (' + (k.auto ? 'an' : 'aus – es gelten nur Ihre Kreuze') + ')<br><span class="el-klein">Einmal in der Woche fragt ein kurzes Spiel („Funk-Check“) nach fehlenden Buchstaben. Läuft das Lesen gut (8 von 10 beim ersten Griff), ' +
            'führt das Spiel alle paar Tage einen neuen ein. Dabei kommen auch Buchstaben vor, die noch nicht angekreuzt sind. Wer selbst ankreuzt, schaltet das aus.</span></span><input type="checkbox" data-checkauto="1"' + (k.auto ? ' checked' : '') + '></label>' +
            '<div class="reihe"><button class="el-knopf" data-check="los">Funk-Check jetzt starten</button><span class="el-klein">' + (k.zuletzt ? 'Zuletzt am ' + new Date(k.zuletzt).toLocaleDateString('de-DE') + '.' : 'Noch nicht gelaufen.') + '</span></div>' +
            (l.length ? '<p class="el-klein"><b>Zuletzt dazugekommen:</b> ' + l.map(function (x) { return LB.esc(name(x.z)) + ' (' + WOHER[x.woher] + ', ' + new Date(x.t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ')'; }).join(' · ') + '</p>' : '') + '</div>';
    }
    function elternAuto(an) { stand().auto = !!an; LB.speicher.ereignis('einstellung', { was: 'checkAuto', wert: !!an }); LB.speicher.sichern(true); }

    LB.check = { vonHand: vonHand, elternHtml: elternHtml, elternAuto: elternAuto, stand: stand, jetzt: function () { return null; } };
})();
