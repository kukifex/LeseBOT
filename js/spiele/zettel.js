/* Lese-Spiel "Krakels Zettel" (Satzstufe): Rollenwechsel – Krakel lernt auch schreiben, und das Kind ist der, der es kann (Plan 3.4).
   Ein zerknitterter Zettel von Krakel zeigt einen kurzen Satz, daneben ein BILD von dem, was wirklich da ist. EIN Wort im Satz
   passt nicht: Bild 🐶⚽ – "Der Hund hat einen Hut."
     Schritt A: das Wort antippen, das nicht passt (jedes Wort ist ein eigenes Plaettchen).
     Schritt B: drei Wortkarten – die waehlen, mit der der Satz zum Bild passt (Ball / Bus / Bett).
   Danach sagt Krakel "Oh! Danke!" und stempelt den Zettel. Ein Zettel = ein Lesemoment. Fehlgriff in A oder B = Panne
   (Krakel kichert), dann noch einmal. Hilfe: in A wackelt das Wort, in B leuchtet die Karte.
   Die Zettel entstehen aus Daten: Szenen "wer tut was" ueber einem Wortschatz mit Bild (Namenwoerter aus LB.inhalt.WOERTER,
   dazu Tunwoerter, Farben, Zahlen von hier). Der Satz wird mit richtigem Begleiter und Fall gebaut; das falsche Wort kommt
   aus derselben Wortart (und bei Namenwoertern mit demselben Begleiter, damit der Satz ein richtiger Satz bleibt) und ist
   auf dem Bild eindeutig nicht zu sehen.
   Drei Schwierigkeiten: 1 = falsches Namenwort, 2 = falsche Farbe oder Zahl, 3 = falsches Tunwort oder Zettel mit zwei Saetzen.
   Sie steigt und faellt mit dem Erfolg (LB.stand.zettel). Vertrag: README.md, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;

    var ANSAGE_A = 'Ein Wort auf dem Zettel passt nicht zum Bild. Tippe es an.';
    var ANSAGE_B = 'Welches Wort passt zum Bild? Tippe die Karte an.';
    var INTRO = 'Krakel schreibt jetzt auch! Aber ein Wort passt nicht zum Bild. Hilf ihm!';

    /* ---------- Wortschatz ---------- */
    /* Wer etwas tut (Tiere und Figuren) und was man haben kann (Dinge): Texte aus LB.inhalt.WOERTER, dort stehen Begleiter und Bild.
       Die beiden Listen ueberschneiden sich nicht; als "was" stehen nur Dinge, deren Wen-Fall wie der Wer-Fall lautet. */
    var WER = ('Opa Papa Hase Igel Löwe Tiger Dino Hund Affe Bär Frosch Wolf Roboter Ninja Drache Geist König Pinguin Elefant Papagei Hahn Adler ' +
        'Koala Panda Hamster Biber Gorilla Koch Vampir Zauberer Pfau Oma Mama Maus Ente Kuh Katze Biene Raupe Eule Giraffe Krake Schnecke Spinne ' +
        'Taube Robbe Ratte Ziege Krabbe Fee Fledermaus Lama Reh Pferd Schaf Schwein Zebra Kamel Krokodil Küken Huhn Nashorn Känguru Monster Nilpferd ' +
        'Esel Pudel Pilot Held Maler Mammut Astronaut').split(' ');
    var WAS = ('Bus Hut Ball Apfel Kuchen Pilz Stern Zug Laster Traktor Hammer Pinsel Stift Schlüssel Ring Schuh Koffer Ballon Würfel Pokal Magnet Anker ' +
        'Besen Kaktus Keks Lolli Löffel Brief Roller Kürbis Teller Eimer Schwamm Spiegel Schal Stiefel Rucksack Schirm Stuhl Reifen Diamant Kompass ' +
        'Schlitten Knochen Handschuh Salat ' +
        'Lupe Rose Hose Dose Banane Birne Melone Tomate Zitrone Pizza Tulpe Rakete Schere Uhr Lampe Kerze Krone Brille Socke Jacke Tasche Trommel ' +
        'Gitarre Maske Fahne Batterie Schraube Glocke Nuss Möhre Tasse Kamera Kiwi Tüte Säge Vase Geige Feder Blume Gurke Zwiebel Kartoffel Ananas ' +
        'Brezel Torte Suppe Seife Mütze Kette Münze Trompete Karte Angel Wurst Krawatte Kanne Zeitung Muschel ' +
        'Sofa Auto Rad Haus Boot Bett Ei Eis Brot Ufo Schiff Buch Geschenk Zelt Radio Paket Kanu Mofa Klo Hemd Kleid Schloss Taxi Heft Lineal ' +
        'Fernrohr Telefon Klavier Schild Pflaster Flugzeug Herz ' +
        'Mandarine Sandale Unterhose Leiter Waffel Muffin Nest').split(' ');
    var NOMEN = {};
    LB.inhalt.WOERTER.forEach(function (w) { NOMEN[w.text] = w; });
    function gibtEs(t) { return !!NOMEN[t]; }
    WER = WER.filter(gibtEs); WAS = WAS.filter(gibtEs);
    var IST_WER = {}, IST_WAS = {};
    WER.forEach(function (t) { IST_WER[t] = 1; }); WAS.forEach(function (t) { IST_WAS[t] = 1; });

    var DER = { der: 'Der', die: 'Die', das: 'Das' };               /* Wer-Fall */
    var EIN = { der: 'einen', die: 'eine', das: 'ein' };            /* Wen-Fall */
    var ENDE = { der: 'en', die: 'e', das: 'es' };                  /* Farbwort im Wen-Fall nach ein / eine / einen */

    /* Tunwoerter mit Ergaenzung (Zeichen zwischen den beiden Bildern) … */
    var TUN = { hat: '', isst: '🍴', malt: '🖌️', sucht: '🔍' };
    /* … und ohne: das Zeichen neben der Figur zeigt, was sie tut */
    var VERBEN = {
        'schläft': '💤', singt: '🎤', schwimmt: '🌊', rennt: '💨', badet: '🛁', duscht: '🚿', malt: '🎨', trinkt: '🥤', kocht: '🍳',
        angelt: '🎣', trommelt: '🥁', zaubert: '🪄', fegt: '🧹', 'sägt': '🪚', 'hämmert': '🔨', 'würfelt': '🎲', schreibt: '✏️',
        winkt: '👋', putzt: '🧽', klingelt: '🔔', filmt: '🎥',
        turnt: '🤸', rudert: '🚣', hupt: '📣', redet: '💬', niest: '🤧'
    };
    /* Bilder, die sich zu aehnlich sind: nie als falsches Wort oder Karte zum anderen */
    var VERB_GLEICH = [['badet', 'duscht', 'schwimmt', 'putzt', 'trinkt'], ['malt', 'schreibt'], ['kocht', 'trinkt'], ['sägt', 'hämmert'],
        ['singt', 'trommelt', 'klingelt', 'filmt'], ['fegt', 'zaubert'], ['rennt', 'schläft'],
        ['turnt', 'rennt'], ['rudert', 'schwimmt', 'badet', 'angelt'], ['hupt', 'singt', 'trommelt', 'klingelt', 'redet'], ['redet', 'singt'], ['niest', 'schläft', 'rennt']];
    var FARBEN = ['rot', 'blau', 'grün', 'gelb', 'lila'];
    var FARB_GLEICH = [['blau', 'lila'], ['grün', 'gelb']];
    /* Dinge, die es als Bild in mehreren Farben gibt */
    var FARBDING = {
        Herz: { rot: '❤️', blau: '💙', 'grün': '💚', gelb: '💛', lila: '💜' },
        Buch: { rot: '📕', blau: '📘', 'grün': '📗' },
        Apfel: { rot: '🍎', 'grün': '🍏' },
        Auto: { rot: '🚗', blau: '🚙' }
    };
    var ZAHLEN = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs' };      /* im Bild hoechstens fuenf; "sechs" nur als falsches Wort oder Karte */
    var MEHR = {
        Ball: 'Bälle', Apfel: 'Äpfel', Ei: 'Eier', Keks: 'Kekse', Stern: 'Sterne', Hut: 'Hüte', Banane: 'Bananen', Rose: 'Rosen', Dose: 'Dosen',
        Kerze: 'Kerzen', Socke: 'Socken', Birne: 'Birnen', Tomate: 'Tomaten', Pilz: 'Pilze', Ring: 'Ringe', Schuh: 'Schuhe', Lolli: 'Lollis',
        Blume: 'Blumen', Nuss: 'Nüsse', Möhre: 'Möhren', Krone: 'Kronen', Glocke: 'Glocken', Schraube: 'Schrauben', Münze: 'Münzen', Ballon: 'Ballons'
    };
    function gleich(gruppen, a, b) { return gruppen.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }); }
    function beuge(farbe, art) { return farbe === 'lila' ? 'lila' : farbe + ENDE[art]; }

    /* ---------- Szenen ----------
       'Wer tut [Was]'  |  'Wer hat Farbe Ding'  |  'Wer hat Zahl Ding'  |  zwei Saetze mit ' + '. Die feste ID entsteht aus dem Text. */
    var ROH = {
        1: ['Hund hat Ball', 'Hase hat Hut', 'Dino hat Lolli', 'Lama hat Rose', 'Oma hat Rad', 'Roboter hat Schraube', 'Ninja hat Banane', 'Katze hat Socke',
            'Maus hat Keks', 'Bär hat Ballon', 'Affe hat Trommel', 'Löwe hat Krone', 'Tiger hat Brille', 'Ente hat Schirm', 'Igel hat Apfel',
            'Frosch hat Gitarre', 'Eule hat Buch', 'Pinguin hat Schal', 'Elefant hat Koffer', 'Kuh hat Glocke', 'Pferd hat Schuh', 'Schaf hat Mütze',
            'Schwein hat Eimer', 'Drache hat Kerze', 'Geist hat Lampe', 'König hat Pokal', 'Monster hat Geschenk', 'Krokodil hat Seife',
            'Papagei hat Fahne', 'Opa hat Radio', 'Mama hat Tasche', 'Papa hat Hammer', 'Dino isst Pizza', 'Hund isst Wurst', 'Hase isst Möhre',
            'Affe isst Banane', 'Maus isst Kuchen', 'Bär isst Eis', 'Lama isst Melone', 'Oma isst Torte', 'Roboter isst Batterie', 'Katze malt Haus',
            'Ninja malt Stern', 'Ente malt Blume', 'Koala malt Herz', 'Hund sucht Knochen', 'Opa sucht Brille', 'Vampir sucht Schlüssel',
            'Fee sucht Ring', 'Zauberer sucht Hut',
            /* frueh lesbar (Stand um Weihnachten der 1. Klasse): nur der / das, keine ie, ch, doppelten Mitlaute */
            'Dino hat Hut', 'Opa hat Unterhose', 'Hund hat Rose', 'Esel hat Lupe', 'Pudel hat Sandale', 'Pilot hat Tomate', 'Held hat Hose', 'Hase hat Melone',
            'Lama hat Hut', 'Maler hat Leiter', 'Esel malt Rad', 'Dino malt Rose', 'Hund malt Ei', 'Opa hat Rad', 'Pudel hat Eis', 'Held hat Nest', 'Lama hat Lampe',
            'Adler hat Dose', 'Papa hat Mandarine', 'Pilot malt Hut'],
        2: ['Hund hat rot Herz', 'Dino hat blau Herz', 'Oma hat grün Herz', 'Roboter hat gelb Herz', 'Lama hat lila Herz', 'Katze hat blau Herz',
            'Eule hat rot Buch', 'Opa hat blau Buch', 'Frosch hat grün Buch', 'Igel hat rot Apfel', 'Raupe hat grün Apfel', 'Bär hat rot Auto',
            'Hase hat blau Auto',
            'Affe hat 3 Banane', 'Hund hat 2 Ball', 'Hase hat 4 Möhre', 'Maus hat 5 Keks', 'Oma hat 2 Hut', 'Dino hat 3 Ei', 'Roboter hat 4 Schraube',
            'Ente hat 2 Schuh', 'Bär hat 5 Stern', 'Igel hat 3 Apfel', 'Katze hat 2 Socke', 'Lama hat 4 Rose', 'König hat 3 Krone', 'Kuh hat 2 Glocke',
            'Ninja hat 5 Lolli', 'Fee hat 4 Ring'],
        3: ['Hund schläft', 'Ente schwimmt', 'Dino rennt', 'Oma singt', 'Bär angelt', 'Affe trommelt', 'Hase zaubert', 'Roboter putzt', 'Katze malt',
            'Lama trinkt', 'Opa kocht', 'Elefant duscht', 'Schwein badet', 'Ninja winkt', 'Papa sägt', 'Biber hämmert', 'Mama fegt', 'König würfelt',
            'Eule schreibt', 'Pinguin filmt', 'Maus klingelt',
            'Hund hat Ball + Katze schläft', 'Dino rennt + Maus hat Keks', 'Oma singt + Opa kocht', 'Affe hat Banane + Bär angelt',
            'Hase zaubert + Ente schwimmt', 'Roboter hat Schraube + Ninja winkt', 'Lama trinkt + Igel hat Apfel', 'Löwe hat Krone + Tiger schläft',
            'Mama fegt + Papa sägt', 'Frosch hat Gitarre + Eule singt', 'Schwein badet + Kuh hat Glocke', 'König würfelt + Drache hat Kerze',
            'Pinguin hat Schal + Elefant duscht', 'Geist hat Lampe + Monster rennt',
            'Esel turnt', 'Opa rudert', 'Hund malt', 'Held redet', 'Dino hupt', 'Pudel turnt', 'Lama rudert', 'Papa hupt',
            'Dino turnt + Lama hat Hut', 'Hund hat Rose + Esel malt', 'Opa rudert + Held hupt', 'Pilot redet + Pudel malt']
    };
    function kennung(text) {
        return 'zt-' + text.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-');
    }
    /* 'Hund hat 2 Ball' → { wer, tut, was, zahl } – oder null, wenn ein Wort fehlt (dann faellt die Szene weg) */
    function teil(text) {
        var t = text.split(' '), c = { wer: t[0], tut: t[1] };
        if (!IST_WER[c.wer]) { return null; }
        if (t.length === 2) { return VERBEN[c.tut] ? c : null; }
        if (!Object.prototype.hasOwnProperty.call(TUN, c.tut)) { return null; }
        c.was = t[t.length - 1];
        if (!NOMEN[c.was]) { return null; }
        if (t.length === 3) { return IST_WAS[c.was] ? c : null; }
        if (/^\d$/.test(t[2])) { c.zahl = parseInt(t[2], 10); return (MEHR[c.was] && c.zahl >= 2 && c.zahl <= 5) ? c : null; }
        c.farbe = t[2];
        return (FARBDING[c.was] && FARBDING[c.was][c.farbe]) ? c : null;
    }
    var KAPUTT = [], SZENEN = [];
    [1, 2, 3].forEach(function (st) {
        ROH[st].forEach(function (text) {
            var teile = text.split(' + ').map(teil), sz;
            if (teile.some(function (c) { return !c; })) { KAPUTT.push(text); return; }
            sz = { id: kennung(text), st: st, teile: teile };
            sz.ziel = satz(woerter(sz));
            sz.g = LB.inhalt.braucht(sz.ziel);
            SZENEN.push(sz);
        });
    });

    /* ---------- Satz ---------- */
    /* Die Woerter eines Zettels in der richtigen Fassung: [{ t, ci: Satz, feld: wer | tut | was | farbe | zahl | '', ende }] */
    function woerter(sz) {
        var aus = [];
        sz.teile.forEach(function (c, ci) {
            var wer = NOMEN[c.wer], was = c.was ? NOMEN[c.was] : null, a;
            a = [{ t: DER[wer.art], feld: '' }, { t: wer.text, feld: 'wer' }, { t: c.tut, feld: 'tut' }];
            if (c.zahl) { a.push({ t: ZAHLEN[c.zahl], feld: 'zahl' }, { t: MEHR[was.text], feld: '' }); }
            else if (c.farbe) { a.push({ t: EIN[was.art], feld: '' }, { t: beuge(c.farbe, was.art), feld: 'farbe' }, { t: was.text, feld: '' }); }
            else if (was) { a.push({ t: EIN[was.art], feld: '' }, { t: was.text, feld: 'was' }); }
            a.forEach(function (x) { x.ci = ci; });
            a[a.length - 1].ende = true;
            aus = aus.concat(a);
        });
        return aus;
    }
    function satz(w, idx, ersatz) {
        return w.map(function (x, i) { return (i === idx ? ersatz : x.t) + (x.ende ? '.' : ''); }).join(' ');
    }

    /* ---------- Was kann auf diesem Zettel falsch sein, und womit? ---------- */
    function felder(sz) {
        if (sz.st === 1) { return ['wer', 'was']; }
        if (sz.st === 2) { return ['farbe', 'zahl']; }
        return sz.teile.length === 1 ? ['tut'] : ['wer', 'was', 'tut'];
    }
    /* Alle lesbaren Woerter, die an dieser Stelle NICHT zum Bild passen (gleiche Wortart; Namenwoerter mit gleichem Begleiter).
       Daraus kommen das falsche Wort und die beiden falschen Karten. */
    function kandidaten(sz, ci, feld) {
        var c = sz.teile[ci], drin = {}, recht, art, liste;
        sz.teile.forEach(function (x) { drin[x.wer] = 1; drin[x.tut] = 1; if (x.was) { drin[x.was] = 1; } });
        if (feld === 'wer' || feld === 'was') {
            if (feld === 'was' && (!c.was || c.zahl || c.farbe)) { return []; }
            recht = c[feld]; art = NOMEN[recht].art;
            liste = (feld === 'wer' ? WER : WAS).filter(function (t) {
                return NOMEN[t].art === art && !drin[t] && !LB.inhalt.verwechselbar(recht, t) && !LB.inhalt.verwechselbar(t, recht);
            });
        } else if (feld === 'tut') {
            if (!VERBEN[c.tut] || c.was) { return []; }                         /* nur Tunwoerter ohne Ergaenzung: die zeigt das Bild eindeutig */
            liste = Object.keys(VERBEN).filter(function (t) { return !drin[t] && !gleich(VERB_GLEICH, c.tut, t); });
        } else if (feld === 'farbe') {
            if (!c.farbe) { return []; }
            liste = FARBEN.filter(function (f) { return f !== c.farbe && !gleich(FARB_GLEICH, c.farbe, f); }).map(function (f) { return beuge(f, NOMEN[c.was].art); });
        } else {
            if (!c.zahl) { return []; }
            liste = Object.keys(ZAHLEN).filter(function (n) { return parseInt(n, 10) !== c.zahl; }).map(function (n) { return ZAHLEN[n]; });
        }
        return liste.filter(function (t) { return LB.lernen.lesbar(t); });
    }
    /* Stellen, an denen der Fehler stecken kann: es braucht ein falsches Wort und zwei falsche Karten */
    function stellen(sz) {
        var aus = [];
        if (!LB.lernen.lesbar(sz.ziel)) { return aus; }
        sz.teile.forEach(function (c, ci) {
            felder(sz).forEach(function (feld) { if (kandidaten(sz, ci, feld).length >= 3) { aus.push({ ci: ci, feld: feld }); } });
        });
        return aus;
    }
    function spielbar(sz) { return stellen(sz).length > 0; }
    function vorrat(st) { return SZENEN.filter(function (sz) { return (!st || sz.st === st) && LB.satz.kurz(sz.ziel) && spielbar(sz); }); }
    /* Wortbau-Stufe des Kindes (LB.lernen.pool): die Namenwoerter, die fuer es gerade dran sind – { Text: 1 } oder null */
    function poolMenge() {
        var p = null, m = {};
        try { p = LB.lernen.pool ? LB.lernen.pool() : null; } catch (e) { p = null; }
        if (!p || !p.length) { return null; }
        p.forEach(function (w) { m[w.text] = 1; });
        return m;
    }
    /* Zettel, deren Namenwoerter alle zu seiner Stufe gehoeren – nur wenn davon genug uebrig bleiben, sonst alle */
    function imPool(liste, mindestens) {
        var m = poolMenge(), eng;
        if (!m) { return liste; }
        eng = liste.filter(function (sz) { return sz.teile.every(function (c) { return m[c.wer] && (!c.was || m[c.was]); }); });
        return eng.length >= mindestens ? eng : liste;
    }

    /* ---------- Einen Zettel bauen ----------
       { sz, idx: Platz des falschen Worts, feld, tokens, richtig, falsch, karten: [{ text, ok }], ziel, falschSatz, bild: [{ wer, mark, dinge }], funde } */
    function bau(sz, rnd) {
        rnd = rnd || LB.rnd;
        var orte = stellen(sz), ort, kand, falsch, rest, nah, andere, tokens, idx = -1, richtig, c, pm, eng;
        if (!orte.length) { return null; }
        ort = LB.wahl(orte, rnd);
        kand = kandidaten(sz, ort.ci, ort.feld);
        /* das falsche Namenwort und die falschen Karten aus den Woertern seiner Wortbau-Stufe, wenn es davon genug gibt */
        pm = (ort.feld === 'wer' || ort.feld === 'was') ? poolMenge() : null;
        eng = pm ? kand.filter(function (t) { return pm[t]; }) : [];
        if (eng.length >= 3) { kand = eng; }
        falsch = LB.wahl(kand, rnd);
        tokens = woerter(sz);
        tokens.forEach(function (x, i) { if (x.ci === ort.ci && x.feld === ort.feld) { idx = i; } });
        richtig = tokens[idx].t;
        /* falsche Karten: moeglichst mit demselben Anfangsbuchstaben wie die passende */
        rest = LB.misch(kand.filter(function (t) { return t !== falsch; }), rnd);
        nah = rest.filter(function (t) { return t.charAt(0).toLowerCase() === richtig.charAt(0).toLowerCase(); });
        andere = nah.concat(rest.filter(function (t) { return nah.indexOf(t) < 0; })).slice(0, 2);
        c = [];
        sz.teile.forEach(function (x) { c.push(NOMEN[x.wer].id); if (x.was) { c.push(NOMEN[x.was].id); } });
        return {
            sz: sz, idx: idx, feld: ort.feld, tokens: tokens, richtig: richtig, falsch: falsch,
            karten: LB.misch([{ text: richtig, ok: true }].concat(andere.map(function (t) { return { text: t, ok: false }; })), rnd),
            ziel: sz.ziel, falschSatz: satz(tokens, idx, falsch), bild: bild(sz), funde: c
        };
    }
    /* Das Bild: je Satz die Figur, daneben das Zeichen fuer ihr Tun und die Dinge */
    function bild(sz) {
        return sz.teile.map(function (c) {
            var was = c.was ? NOMEN[c.was] : null, dinge = [], i;
            if (c.zahl) { for (i = 0; i < c.zahl; i++) { dinge.push(was.bild); } }
            else if (c.farbe) { dinge.push(FARBDING[c.was][c.farbe]); }
            else if (was) { dinge.push(was.bild); }
            return { wer: NOMEN[c.wer].bild, mark: was ? TUN[c.tut] : VERBEN[c.tut], dinge: dinge };
        });
    }

    /* ---------- Schwierigkeit ---------- */
    function zustand() {
        var S = LB.stand;
        if (!S.zettel || typeof S.zettel !== 'object') { S.zettel = { stufe: 1, lauf: [] }; }
        if (!Array.isArray(S.zettel.lauf)) { S.zettel.lauf = []; }
        S.zettel.stufe = LB.klemm(parseInt(S.zettel.stufe, 10) || 1, 1, 3);
        return S.zettel;
    }
    /* Die gemerkte Schwierigkeit, sonst die naechste, fuer die mindestens vier Zettel gehen (0 = es gibt keine) */
    function stufe() {
        var z = zustand(), k;
        for (k = z.stufe; k >= 1; k--) { if (vorrat(k).length >= 4) { return k; } }
        for (k = z.stufe + 1; k <= 3; k++) { if (vorrat(k).length >= 4) { return k; } }
        return 0;
    }
    function summe(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    /* Nach jeder Runde: 4 der letzten 5 Zettel ohne Fehlgriff und ohne Hilfe -> schwerer; hoechstens 2 der letzten 6 -> leichter */
    function anpassen() {
        var z = zustand(), st = stufe(), l = z.lauf, neu = 0;
        if (!st) { return; }
        if (l.length >= 5 && summe(l.slice(-5)) >= 4 && st < 3 && vorrat(st + 1).length >= 4) { neu = st + 1; }
        else if (l.length >= 6 && summe(l.slice(-6)) <= 2 && st > 1 && vorrat(st - 1).length >= 4) { neu = st - 1; }
        if (neu) {
            z.stufe = neu; z.lauf = [];
            LB.speicher.ereignis('stufe', { spiel: 'zettel', von: 'Zettel ' + st, nach: 'Zettel ' + neu });
        } else if (z.stufe !== st) { z.stufe = st; }
    }
    LB.an('runde', function (d) { if (d && d.spiel === 'zettel') { anpassen(); } });

    function bereit() { return vorrat().length >= 8 && stufe() > 0; }

    LB.spiele.reg({
        id: 'zettel', art: 'lesen', n: 'Krakels Zettel', bild: '📝', ab: 9,
        bereit: bereit,
        /* fuer tests/t-zettel.js */
        intern: { SZENEN: SZENEN, KAPUTT: KAPUTT, WER: WER, WAS: WAS, NOMEN: NOMEN, TUN: TUN, VERBEN: VERBEN, VERB_GLEICH: VERB_GLEICH, FARBEN: FARBEN, FARB_GLEICH: FARB_GLEICH,
            FARBDING: FARBDING, ZAHLEN: ZAHLEN, MEHR: MEHR, DER: DER, EIN: EIN, ENDE: ENDE, bau: bau, bild: bild, satz: satz, woerter: woerter, kandidaten: kandidaten,
            stellen: stellen, vorrat: vorrat, stufe: stufe, zustand: zustand, gleich: gleich },
        start: function (B) {
            if (!bereit()) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var benutzt = {}, a = null, z = null, phase = 'A', zu = false;
            var st = stufe(), genug = Math.max(6, (LB.stand.einstellungen.runde || 5) + 1);
            var haupt = imPool(vorrat(st), genug), leicht = st > 1 ? imPool(vorrat(st - 1), genug) : [];

            function zeigeTipp() {
                if (!a || !z) { return; }
                if (phase === 'A') {
                    wort(z.idx).classList.add('tipp');
                    LB.fx.sag('Schau mal, ein Wort wackelt!', { dauer: 2200 });
                } else {
                    LB.qa('.zt-karte', kartenEl).forEach(function (k) { if (z.karten[parseInt(k.dataset.k, 10)].ok) { k.classList.add('tipp'); } });
                    LB.fx.sag('Schau mal, eine Karte leuchtet!', { dauer: 2200 });
                }
            }
            var R = LB.runde.neu(B, { spiel: 'zettel', fest: true, neu: neu, hilfe: zeigeTipp, intro: INTRO });
            /* Oben im Feld ist ein Streifen ohne Text (Leine mit den fertigen Zetteln): dort erscheint Pikos Sprechblase */
            R.mitte.innerHTML = '<div class="zt-kopf"><span>📝</span></div>';
            R.feld.innerHTML = '<div class="zt-tisch"><div class="zt-band"><div class="zt-leine"></div><div class="zt-stapel"></div></div>' +
                '<div class="zt-flaeche"><div class="zt-links"><div class="zt-foto"><div class="zt-bild" aria-hidden="true"></div></div>' +
                '<div class="zt-krakel">' + LB.figur.krakel('', 'Krakel') + '<div class="zt-kblase"></div></div></div>' +
                '<div class="zt-rechts"><div class="zt-zettel lesetafel"><div class="zt-satz"></div><span class="zt-pfote" aria-hidden="true">🐾</span>' +
                '<span class="zt-stempel" aria-hidden="true">🐾</span></div><div class="zt-karten"></div></div></div></div>';
            var bildEl = LB.q('.zt-bild', B), satzEl = LB.q('.zt-satz', B), zettel = LB.q('.zt-zettel', B), kartenEl = LB.q('.zt-karten', B);
            var krakel = LB.q('.zt-krakel', B), kblase = LB.q('.zt-kblase', B), stapel = LB.q('.zt-stapel', B), rechts = LB.q('.zt-rechts', B);
            var blaseNr = 0;

            function wort(i) { return LB.q('.zt-wort[data-i="' + i + '"]', satzEl); }
            /* Leine mit den Zetteln dieser Runde: ein Platz je Lesemoment, fertige tragen Krakels Stempel */
            function malStapel() { var s = '', i; for (i = 0; i < R.n; i++) { s += '<i' + (i < R.nr ? ' class="da">🐾' : '>') + '</i>'; } stapel.innerHTML = s; }
            function krakelSagt(text, klasse, ms) {
                var nr = ++blaseNr;
                kblase.textContent = text;
                krakel.className = 'zt-krakel ' + (klasse || '');
                R.spaeter(function () { if (nr === blaseNr) { kblase.textContent = ''; krakel.className = 'zt-krakel'; } }, ms || 2000);
            }
            /* Schrift so gross wie moeglich: der Satz muss auf den Zettel passen, die drei Karten nebeneinander (nie unter 28 px) */
            function passe() {
                var f, g, k;
                if (!z) { return; }
                f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
                g = Math.round((window.innerWidth > window.innerHeight ? 48 : 52) * f); k = Math.round(40 * f);
                function satzZuGross() {
                    return rechts.scrollHeight > rechts.clientHeight + 1 || LB.qa('.zt-wort', satzEl).some(function (w) { return w.offsetWidth > satzEl.clientWidth; });
                }
                function kartenZuBreit() { return kartenEl.scrollWidth > kartenEl.clientWidth + 1; }
                kartenEl.style.setProperty('--ztk', k + 'px');
                while (k > 28 && kartenZuBreit()) { k -= 2; kartenEl.style.setProperty('--ztk', k + 'px'); }
                satzEl.style.setProperty('--zts', g + 'px');
                while (g > 28 && satzZuGross()) { g -= 2; satzEl.style.setProperty('--zts', g + 'px'); }
                passeBild();
            }
            /* Das Bild so gross, wie das Foto es hergibt: Bildzeichen sind je Geraet verschieden breit, also messen statt rechnen */
            function passeBild() {
                var n = 0, fs;
                bildEl.style.fontSize = '';
                fs = parseFloat(getComputedStyle(bildEl).fontSize) || 100;
                function zuGross() {
                    return bildEl.scrollWidth > bildEl.clientWidth + 1 || bildEl.scrollHeight > bildEl.clientHeight + 1 ||
                        LB.qa('.zt-gr', bildEl).some(function (x) { return x.offsetWidth > bildEl.clientWidth - 14; });
                }
                while (n++ < 16 && fs > 34 && zuGross()) { fs = Math.floor(fs * 0.93); bildEl.style.fontSize = fs + 'px'; }
            }
            function malBild() {
                var viele = z.bild.some(function (g) { return g.dinge.length > 1; });
                bildEl.className = 'zt-bild' + (z.bild.length > 1 ? ' zwei' : '') + (viele ? ' viele' : '');
                bildEl.innerHTML = z.bild.map(function (g) {
                    return '<div class="zt-gr"><span class="zt-wer">' + g.wer + '</span>' + (g.mark ? '<span class="zt-mark">' + g.mark + '</span>' : '') +
                        (g.dinge.length ? '<span class="zt-dinge n' + g.dinge.length + '">' + g.dinge.map(function (d) { return '<i>' + d + '</i>'; }).join('') + '</span>' : '') + '</div>';
                }).join('');
            }
            malStapel();

            function neu() {
                /* meist die aktuelle Schwierigkeit, ab und zu ein leichterer Zettel zum Durchatmen */
                var liste = (leicht.length && LB.rnd() < 0.25) ? leicht : haupt, sz = LB.lernen.zieh(liste, benutzt);
                z = sz ? bau(sz) : null;
                if (!z) { return R.ende(); }
                benutzt[sz.id] = 1; zu = false; phase = 'A';
                a = LB.lernen.eigene({ spiel: 'zettel', stufe: 'satz', art: 'zettel', item: sz.id, zielText: z.ziel, optionen: z.karten });
                a.funde = z.funde;                  /* die Namenwoerter des Satzes zaehlen fuer das Album */
                malBild();
                zettel.classList.remove('fertig');
                satzEl.innerHTML = z.tokens.map(function (t, i) {
                    return '<button class="zt-wort lesetext" data-i="' + i + '">' + LB.esc((i === z.idx ? z.falsch : t.t) + (t.ende ? '.' : '')) + '</button>' +
                        (t.ende && i < z.tokens.length - 1 ? '<span class="zt-umbruch"></span>' : '');
                }).join('');
                kartenEl.className = 'zt-karten';
                kartenEl.innerHTML = z.karten.map(function (k, i) { return '<button class="zt-karte lesetext" data-k="' + i + '" disabled>' + LB.esc(k.text) + '</button>'; }).join('');
                passe();
                a.start = LB.jetzt();
                R.aufgabe(a, ANSAGE_A);
            }

            /* Schritt A: welches Wort passt nicht? */
            function tippWort(k) {
                var i = parseInt(k.dataset.i, 10), text = i === z.idx ? z.falsch : z.tokens[i].t, hilfe;
                if (R.versuch(a, { text: text, ok: i === z.idx })) {
                    a.versuche -= 1;                /* gefunden ist erst die halbe Sache: als geloester Griff zaehlt die passende Karte in Schritt B */
                    LB.ton.spiel('ziel');
                    k.classList.remove('tipp'); k.classList.add('weg'); k.disabled = true;
                    phase = 'B';
                    kartenEl.classList.add('da');
                    LB.qa('.zt-karte', kartenEl).forEach(function (x) { x.disabled = false; });
                    krakelSagt('Ups!', 'staunt', 1600);
                    R.aufgabe(a, ANSAGE_B);
                    R.spaeter(function () { if (phase === 'B' && !zu) { LB.fx.sag(ANSAGE_B, { dauer: 3000 }); } }, 400);
                    return;
                }
                zu = true;
                hilfe = R.fehl(a, k, 'Krakel kichert. Das Wort passt doch!', ['🐾', '✏️', '💜']);
                krakelSagt('Hihi!', 'kichert', 2200);
                R.spaeter(function () {
                    k.classList.add('passt'); k.disabled = true; zu = false;
                    if (hilfe) { zeigeTipp(); }
                }, 2300);
            }
            /* Schritt B: welche Karte macht den Satz wahr? */
            function tippKarte(k) {
                var i = parseInt(k.dataset.k, 10), platz = wort(z.idx), meiner = z.sz, hilfe, selbst;
                zu = true;
                if (R.versuch(a, i)) {
                    LB.ton.spiel('einrasten');
                    platz.textContent = z.richtig + (z.tokens[z.idx].ende ? '.' : '');
                    platz.classList.remove('weg'); platz.classList.add('drin');
                    passe();                        /* das neue Wort kann laenger sein als das falsche */
                    LB.qa('.zt-karte', kartenEl).forEach(function (x) { x.disabled = true; x.classList.remove('tipp'); x.classList.add(x === k ? 'gut' : 'raus'); });
                    LB.qa('.zt-wort', satzEl).forEach(function (x) { x.disabled = true; x.classList.remove('passt'); });
                    zettel.classList.add('fertig');
                    krakelSagt('Oh! Danke!', 'freut', 2500);
                    selbst = R.geschafft(a, platz, { zeichen: ['🐾', '✨', '⭐'], pause: 2700 });
                    R.spaeter(function () { LB.ton.spiel('stern'); LB.ton.sprich('Oh! Danke!'); }, 1350);       /* nach Pikos Lob */
                    malStapel();
                    if (meiner.st === st) { zustand().lauf.push(selbst ? 1 : 0); if (zustand().lauf.length > 8) { zustand().lauf.shift(); } }
                    return;
                }
                hilfe = R.fehl(a, k, 'Krakel kichert. Die Karte passt nicht!', ['🐾', '✏️', '💜']);
                krakelSagt('Hihi!', 'kichert', 2200);
                R.spaeter(function () {
                    k.classList.add('raus'); k.disabled = true; zu = false;
                    if (hilfe) { zeigeTipp(); }
                }, 2300);
            }
            R.feld.addEventListener('click', function (e) {
                var k = e.target.closest('button');
                if (!k || R.tot() || zu || !a || !z || k.disabled) { return; }
                if (k.classList.contains('zt-wort') && phase === 'A') { return tippWort(k); }
                if (k.classList.contains('zt-karte') && phase === 'B') { return tippKarte(k); }
            });
            function dreh() { if (!R.tot()) { passe(); } }
            window.addEventListener('resize', dreh);
            R.start();
            return function () { window.removeEventListener('resize', dreh); R.aufraeumen(); };
        }
    });
})();
