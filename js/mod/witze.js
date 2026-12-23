/* Witz-Chips: Nach jeder zweiten fertigen Lese-Runde gibt es einen Chip mit einem Witz, einem Raetsel oder einem Quatsch-Reim.
   Hier ist das Selberlesen das Geschenk – ein Witz, den er selbst gelesen hat, wird weitererzaehlt (Plan 3.2).
   - Ein Witz wird nur ausgegeben, wenn JEDES Wort mit den freigegebenen Zeichen lesbar ist (LB.lernen.lesbar).
   - Drei Laengen: Stufe 1 = zwei sehr kurze Zeilen, Stufe 2 = bis zu drei, Stufe 3 = bis zu vier.
   - Uebergabe: verdeckter Chip als Karte auf dem Abschluss-Bildschirm (LB.app.abschlussKarte). Fragt der Rahmen diese Karte
     nicht ab, zeigt LB.app.vorHangar stattdessen den Bildschirm 'witz'. Der Chip haengt genau einmal in LB.stand.witze.wartet:
     wer ihn zuerst vorstellt, nimmt ihn dort heraus – deshalb erscheint er nie zweimal. Nicht angetippt = liegt ungelesen
     in der Sammlung (Marke am Knopf "Witze" im Hangar).
   - Vorgelesen wird nur auf Knopfdruck (Ohr), und das steht in der Auswertung.
   Spielstand: LB.stand.witze = { ids: [eigene Chips in der Reihenfolge], gelesen: { id: wie oft }, runden, wartet }.
   Ereignisse 'witz': was = bekommen | gelesen | vorgelesen | nochmal;  weg = abschluss | schirm | sammlung. */
(function () {
    'use strict';
    var LB = window.LB;
    var JEDE = 2;                  /* nach so vielen fertigen Lese-Runden gibt es einen Chip */

    /* id | Stufe | Bild fuer die Sammlung | Zeilen …   (ids bleiben fest: sie stehen im Spielstand) */
    var ROH = [
        /* ---- nur m a l o i: Klang-Quatsch ---- */
        'lila-lama|1|🦙|Lila Lama Lola,|Lola Lama lila.',
        'mal-oma|1|🎨|Mila, mal mal Oma!|Oma? Lila Lama!',
        'limo-limo|1|🥤|Mama: Limo? Oma: Limo!|Lama: Limo! Limo! Limo!',
        'lama-aal|1|🦙|Mia am Lama: Ooo!|Mia am Aal: Iii!',
        'mama-lila|1|🖌️|Mal mal Mama lila!|Mama: Mia! Mia: La la la.',
        'oma-alma|1|👵|Oma Alma am Lama Lola.|Oma Lola am Lama Alma?',
        'aal-limo|1|🥤|Ooo! Lila Limo!|Iii! Aal-Limo!',
        'lama-reim|1|🦙|Lama, Lama, lila Lama,|mal mal Oma Alma lila!',
        /* ---- dazu s e n r t u d h k (ohne ei, ie, au, ch, sch, Doppelte) ---- */
        'dino-durst|1|🦖|Hat der Dino Durst?|Er trinkt den See leer.',
        'unterhose|1|🎩|Tim hat Omas Unterhose.|Als Hut!',
        'esel-lama|1|🦙|Der Esel: I-A!|Das Lama: A-I?',
        'mond-rund|1|🌙|Der Mond ist rund.|Hat er Torte im Mund?',
        'hintern-salat|1|🥗|Der Hund hat den Hintern im Salat.|Oma: Der Salat ist hin!',
        'limo-mond|1|🚀|Der Hund trinkt Limo.|Hui! Nun rast er um den Mond.',
        'laster-limo|1|🚚|Der Laster hat Durst.|Er tankt hundert Liter Limo.',
        'hundert-hunde|1|🐶|Hundert Hunde hinter Hasen,|hundert Hasen hinter Hunden.',
        'dino-kino|1|🎬|Der Dino ist im Kino.|Nun ist das Kino leer.',
        'salami-tee|1|🍵|Tim tunkt Salami in den Tee.|Oma: Hm. Ist das nun Salami-Tee?',
        'hamster-kekse|2|🐹|Der Hamster hat hundert Kekse im Mund.|Tim: Hast du Kekse?|Der Hamster: Hm? Nee!',
        'tante-kanu|2|🛶|Tante Ute ist im Kanu.|Der Hund turnt im Kanu.|Nun ist Tante Ute im See.',
        'lama-hut|2|🦙|Mama, das Lama hat Omas Hut!|Na und?|Der Hut ist nun im Lama.',
        'sandtorte|2|🏖️|Tom hat Sand im Mund.|Mama: Tom! Das ist Sand!|Tom: Nee. Das ist Sandtorte.',
        'hase-mond|2|🐰|Der Hase malt den Mond.|Er malt den Mond rosa.|Der Mond: Na, danke!',
        'monster-tee|2|👾|Das Monster trinkt Omas Tee.|Oma: Halt! Das ist Omas Tee!|Das Monster: Danke! Und nun Kekse!',
        'oma-rakete|2|🚀|Oma rast in der Rakete um den Mond.|Der Mond: Nanu?|Oma: Hast du Tee da?',
        'radio-hund|2|📻|Das Radio: Tra-la-la!|Der Hund: Hu-huuu!|Oma: Ist das nun Musik?',
        'tom-nudeln|3|🍝|Mama: Tom! Das Hemd ist rot!|Tom: Nur Tomate.|Mama: Und im Haar?|Tom: Nur Nudeln.',
        'hase-hosen|3|🐰|Der Hase hat Hosen,|der Esel hat Rosen,|das Lama hat Tee|und landet im See.',
        'hund-lila|3|🎨|Tim malt den Hund an.|Nun ist der Hund lila.|Mama: Tim!|Tim: Das ist Mode.',
        'tomate-raetsel|3|🍅|Es ist rot.|Es ist rund.|Es ist im Salat.|Na? Tomate!',
        /* ---- alle Zeichen: Stufe 1, Frage und Antwort ---- */
        'wasserhahn|1|🚰|Welcher Hahn kräht nie?|Der Wasserhahn!',
        'fledermaus|1|🦇|Welche Maus kann fliegen?|Die Fledermaus!',
        'loewenzahn|1|🌼|Welcher Zahn beißt nicht?|Der Löwenzahn!',
        'klobrille|1|👓|Welche Brille sitzt nie auf der Nase?|Die Klobrille!',
        'hering|1|🐟|Welcher Ring ist nicht rund?|Der Hering!',
        'handschuh|1|🧤|Welcher Schuh passt an keinen Fuß?|Der Handschuh!',
        'gluehbirne|1|💡|Welche Birne kann man nicht essen?|Die Glühbirne!',
        'gummibaer|1|🐻|Welcher Bär hat keine Zähne?|Der Gummibär!',
        'schneemann|1|⛄|Welcher Mann schmilzt in der Sonne?|Der Schneemann!',
        'globus|1|🌍|Welcher Bus fährt nie los?|Der Globus!',
        'spassvogel|1|🐦|Welcher Vogel hat keine Federn?|Der Spaßvogel!',
        'trompeter|1|🎺|Welcher Peter macht am meisten Krach?|Der Trom-Peter!',
        'seepferd|1|🌊|Welches Pferd hat keine Hufe?|Das Seepferd!',
        'schlafanzug|1|🚂|Welcher Zug hat keine Räder?|Der Schlafanzug!',
        'tisch|1|🪑|Was hat vier Beine und läuft nicht?|Der Tisch!',
        'nase|1|👃|Was läuft und hat keine Beine?|Deine Nase!',
        'handtuch|1|🛁|Was wird beim Trocknen nass?|Das Handtuch!',
        'pilz|1|🍄|Wer steht auf einem Bein im Wald?|Der Pilz!',
        'zebra|1|🦓|Was ist ein Pferd im Schlafanzug?|Ein Zebra!',
        'schaf-wolke|1|🐑|Was ist ein Schaf ohne Beine?|Eine Wolke!',
        'klomate|1|🚽|Was ist rot und sitzt auf dem Klo?|Eine Klomate!',
        'wanderine|1|🍊|Was ist orange und wandert?|Eine Wanderine!',
        'klopfsalat|1|🥬|Was ist grün und klopft an die Tür?|Ein Klopfsalat!',
        'gurken|1|🥒|Was ist grün und rennt durch den Wald?|Ein Rudel Gurken!',
        'dreieck|1|🔺|Was ist klein, grün und dreieckig?|Ein kleines grünes Dreieck!',
        'huhu|1|🦉|Was sitzt im Baum und winkt?|Ein Huhu!',
        'nuschel|1|🐚|Was liegt am Strand und redet undeutlich?|Eine Nuschel!',
        'karamel|1|🐫|Was ist süß und läuft durch die Wüste?|Ein Karamel!',
        'zwoelch|1|🦌|Was kommt nach dem Elch?|Der Zwölch!',
        'hasen-pups|1|🥕|Was ist unsichtbar und riecht nach Möhre?|Ein Hasen-Pups!',
        'ninja-pups|1|🥷|Was ist ganz leise und stinkt?|Ein Ninja-Pups!',
        'roboter-hund|1|🐕|Wie bellt ein Roboter-Hund?|Wau-Piep! Wau-Piep!',
        'roboter-niest|1|🤖|Wie niest ein Roboter?|Ha … ha … Schraube!',
        'bagger|1|🚜|Was ist gelb und kann nicht schwimmen?|Ein Bagger!',
        'tomate-aufzug|1|🍅|Was ist rot und fährt rauf und runter?|Eine Tomate im Aufzug!',
        'spuketti|1|👻|Was essen Geister am liebsten?|Spuketti!',
        'nachtisch|1|🦸|Was rettet der Held nach dem Essen?|Den Nachtisch!',
        'guertel|1|8️⃣|Was sagt die Null zur Acht?|Schöner Gürtel!',
        'wachsmalstift|1|🖍️|Was sagt der große Stift zum kleinen Stift?|Wachs mal, Stift!',
        'bienen|1|🐝|Warum summen Bienen?|Sie haben den Text vergessen!',
        'fisch-stumm|1|🐠|Warum sagt der Fisch nichts?|Er hat Wasser im Mund!',
        'halber-wurm|1|🍎|Was ist schlimmer als ein Wurm im Apfel?|Ein halber Wurm!',
        /* ---- alle Zeichen: Stufe 2 ---- */
        'bumerang|2|🪃|Ein Bumerang kommt nicht zurück.|Was ist er dann?|Ein Stock!',
        'ninjas-zimmer|2|🥷|Wie viele Ninjas sind hier im Zimmer?|Keiner? Siehst du!|So gut sind die.',
        'schnecke-reitet|2|🐢|Eine Schnecke reitet auf einer Schildkröte.|Sie ruft:|Hui! Nicht so schnell!',
        'keks-arzt|2|🍪|Ein Keks geht zum Arzt.|Was fehlt dir denn?|Ich bin so krümelig!',
        'vier-tiere|2|🐱|Oma: Tim, nenne mir vier Tiere!|Tim: Drei Hunde|und eine Katze.',
        'voegel-sueden|2|🐧|Warum fliegen Vögel im Winter in den Süden?|Zu Fuß ist es zu weit!',
        'huehner-eier|2|🥚|Warum legen Hühner Eier?|Wenn sie die Eier werfen,|gehen sie kaputt!',
        'giraffe|2|🦒|Warum hat die Giraffe einen langen Hals?|Weil ihr Kopf|so weit oben ist!',
        'drache-schnupfen|2|🐉|Der Drache hat Schnupfen.|Hatschi!|Ups. Jetzt brennt der Baum.',
        'roboter-chips|2|🤖|Roboter essen keine Suppe.|Was essen sie dann?|Chips!',
        'roboter-regen|2|🌧️|Ein Roboter steht im Regen.|Was macht er jetzt?|Quietsch! Er rostet.',
        'schraube-locker|2|🔩|Warum geht der Roboter zum Arzt?|Bei ihm ist|eine Schraube locker!',
        'katze-computer|2|🐭|Die Katze sitzt am Computer.|Was sucht sie da?|Die Maus!',
        'loch|2|🕳️|Je mehr du wegnimmst,|desto größer wird es.|Was ist das? Ein Loch!',
        'schnecke-stark|2|🐌|Welches Tier ist am stärksten?|Die Schnecke.|Sie trägt ihr Haus!',
        'geister-luegen|2|👻|Warum lügen Geister so schlecht?|Man kann durch sie|hindurchsehen!',
        'dino-pups|2|🌋|Der Dino pupst.|Alle rufen:|Hilfe, ein Vulkan!',
        'birne-maja|2|🍐|Was ist grün|und fliegt über die Wiese?|Die Birne Maja!',
        'pinguin|2|🐧|Was ist schwarz und weiß|und hüpft immer hoch?|Ein Pinguin mit Schluckauf!',
        'lawine|2|🏔️|Was ist weiß|und rollt den Berg hinauf?|Eine Lawine mit Heimweh!',
        /* ---- alle Zeichen: Stufe 3 ---- */
        'hund-hilft|3|🐕|Mama: Was machst du da?|Mia: Nichts.|Mama: Und der Hund?|Mia: Der hilft mir.',
        'zahnstocher|3|🦔|Zwei Zahnstocher gehen im Wald.|Da kommt ein Igel vorbei.|Der eine staunt:|Hier fährt ja ein Bus!',
        'ballons|3|🎈|Zwei Ballons fliegen durch die Wüste.|Der eine ruft:|Achtung, ein Kaktus!|Der andere: Wo? Pffffff …',
        'kiwi|3|🥝|Zwei Eier treffen sich.|Das eine sagt:|Du bist aber haarig!|Das andere: Ich bin eine Kiwi.',
        'banane-krumm|3|🍌|Warum ist die Banane krumm?|Weil niemand in den Urwald zog|und die Banane gerade bog!',
        'elefant-baum|3|🐘|Wie kommt ein Elefant vom Baum?|Er setzt sich auf ein Blatt|und wartet auf den Herbst.',
        'fliege-suppe|3|🍲|Herr Ober!|In meiner Suppe ist eine Fliege!|Pst, nicht so laut!|Sonst wollen alle eine.',
        'kerzen|3|🕯️|Zwei Kerzen reden.|Die eine fragt:|Ist Wasser gefährlich?|Die andere: Davon kannst du ausgehen!',
        'ninja-socken|3|🧦|Der Ninja schleicht ganz leise.|Keiner hört ihn.|Keiner sieht ihn.|Aber alle riechen seine Socken!',
        'buch-raetsel|3|📖|Es hat Blätter,|aber es ist kein Baum.|Was ist das?|Ein Buch!',
        'schafe-wolle|3|🐑|Zwei Schafe streiten sich.|Was machen sie?|Sie kriegen sich|in die Wolle!',
        'akku-leer|3|🔋|Der Roboter gähnt.|Piko fragt: Bist du müde?|Der Roboter: Nein.|Nur mein Akku ist leer.',
        'roboter-witz|3|🤖|Was sagt ein Roboter,|wenn er einen Witz hört?|Ha. Ha. Ha.|Ende der Durchsage.',
        'pommes|3|🍟|Mama: Lea, iss dein Gemüse!|Lea: Gleich!|Ich warte noch,|bis es Pommes wird.',
        'monster-bett|3|👾|Tim schaut unter sein Bett.|Da sitzt ein Monster.|Das Monster schreit:|Hilfe! Ein Kind!',
        'papagei|3|🦜|Der Pirat fragt den Papagei:|Wo ist der Schatz?|Der Papagei: Wo ist der Schatz?|Der Pirat: Das frage ich doch dich!'
    ];
    var NACH_ID = {};
    var WITZE = ROH.map(function (z) {
        var t = z.split('|'), w = { id: 'wz-' + t[0], stufe: parseInt(t[1], 10), bild: t[2], zeilen: t.slice(3) };
        w.g = LB.inhalt.braucht(w.zeilen.join(' '));
        if (NACH_ID[w.id]) { throw new Error('Witz doppelt: ' + w.id); }
        NACH_ID[w.id] = w;
        return w;
    });

    /* ---------- Spielstand ---------- */
    function W() {
        var S = LB.stand, w = S.witze;
        if (!w || typeof w !== 'object') { w = S.witze = { ids: [], gelesen: {} }; }
        if (!Array.isArray(w.ids)) { w.ids = []; }
        if (!w.gelesen || typeof w.gelesen !== 'object') { w.gelesen = {}; }
        if (typeof w.runden !== 'number') { w.runden = 0; }
        if (w.wartet && (!NACH_ID[w.wartet] || w.ids.indexOf(w.wartet) < 0)) { w.wartet = null; }
        if (w.wartet === undefined) { w.wartet = null; }
        return w;
    }
    function meine() { return W().ids.filter(function (id) { return !!NACH_ID[id]; }); }
    function ungelesen() { var w = W(); return meine().filter(function (id) { return !w.gelesen[id]; }).length; }
    function ev(was, w, mehr) {
        var d = { was: was, id: w.id, stufe: w.stufe }, k;
        for (k in (mehr || {})) { d[k] = mehr[k]; }
        LB.speicher.ereignis('witz', d);
    }

    /* ---------- Welche Witze gehen? ---------- */
    /* liste = Zeichenstand (sonst der des Kindes): alle Witze, bei denen jedes Wort lesbar ist */
    function verfuegbar(liste) {
        var m = {};
        (liste || LB.lernen.bekannt()).forEach(function (g) { m[g] = 1; });
        /* und kein Satz laenger, als die Eltern eingestellt haben (Vorgabe: fuenf Woerter) */
        return WITZE.filter(function (w) { return w.g.every(function (g) { return m[g]; }) && w.zeilen.every(function (z) { return LB.satz.kurz(z); }); });
    }
    /* Der naechste Chip: lesbar und noch nicht in der Sammlung. Kurze zuerst – die ersten fuenf Chips aus Stufe 1,
       bis zum zehnten hoechstens Stufe 2, danach alles; gibt die erlaubte Stufe nichts mehr her, die naechste. */
    function naechster(rnd) {
        var w = W(), hat = {}, frei, hoch, s, topf;
        w.ids.forEach(function (id) { hat[id] = 1; });
        frei = verfuegbar().filter(function (x) { return !hat[x.id]; });
        if (!frei.length) { return null; }
        hoch = Math.min(3, 1 + Math.floor(meine().length / 5));
        topf = frei.filter(function (x) { return x.stufe <= hoch; });
        for (s = hoch + 1; !topf.length && s <= 3; s++) { topf = frei.filter(function (x) { return x.stufe <= s; }); }
        return LB.wahl(topf.length ? topf : frei, rnd).id;
    }
    function gib(id) {
        var w = W(), x = NACH_ID[id];
        if (!x || w.ids.indexOf(id) >= 0) { return false; }
        w.ids.push(id); w.wartet = id;
        ev('bekommen', x, { nr: w.ids.length, runde: w.runden });
        LB.speicher.sichern();
        return true;
    }
    LB.an('runde', function () {
        var w = W(), id;
        w.runden += 1;
        if (w.runden % JEDE !== 0) { return; }
        if (w.wartet) { return; }                   /* der letzte Chip ist noch gar nicht vorgestellt worden */
        id = naechster();
        if (id) { gib(id); }
    });

    /* ---------- Ein Chip: verdeckt oder offen ---------- */
    function chipHtml(klasse, bild) {
        return '<span class="wz-chip ' + klasse + '" aria-hidden="true"><span class="wz-kern">' + (bild || '🤣') + '</span></span>';
    }
    /* Baut den Chip in wurzel. opt = { weg, offen: gleich aufgedeckt, fertig(): nach "Haha!" }.
       Liefert zu(): schreibt das Lesen mit, falls der Bildschirm ohne "Haha!" verlassen wird. */
    function ansicht(wurzel, id, opt) {
        var x = NACH_ID[id], w = W(), offen = false, start = 0, ohr = 0, erst = !w.gelesen[id], gemeldet = false;
        var el = LB.el('div', { 'class': 'wz-ansicht' },
            '<button class="wz-chip wz-gross wz-rueck" aria-label="Witz-Chip umdrehen"><span class="wz-kern">🤣</span></button>' +
            '<div class="wz-blatt lesetafel" hidden><div class="wz-text">' + x.zeilen.map(function (z) {
                return '<span class="lesetext wz-zeile">' + LB.esc(z) + '</span>';
            }).join('') + '</div><div class="wz-unten"><button class="rund wz-ohr" aria-label="Anhören">👂</button>' +
            '<button class="knopf los wz-haha"><span class="ic">🤣</span><span class="wort">Haha!</span></button></div></div>');
        var rueck = LB.q('.wz-rueck', el), blatt = LB.q('.wz-blatt', el), text = LB.q('.wz-text', el);
        /* Schrift so gross, dass keine Zeile umbricht (nie unter 30 px); reicht auch das nicht, darf die Zeile umbrechen */
        function passe() {
            var f, g, min;
            if (!document.body.contains(el)) { window.removeEventListener('resize', passe); return; }       /* Bildschirm ist weg */
            if (!offen) { return; }
            f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lesefaktor')) || 1;
            g = Math.round(46 * f); min = Math.max(30, Math.round(30 * f));
            text.classList.remove('bricht');
            function zuBreit() { return LB.qa('.wz-zeile', text).some(function (z) { return z.scrollWidth > text.clientWidth + 1; }); }
            text.style.setProperty('--wzs', g + 'px');
            while (g > min && zuBreit()) { g -= 2; text.style.setProperty('--wzs', g + 'px'); }
            if (zuBreit()) { text.classList.add('bricht'); }
        }
        function auf() {
            if (offen) { return; }
            offen = true; start = LB.jetzt();
            w.gelesen[id] = (w.gelesen[id] || 0) + 1;
            if (w.wartet === id) { w.wartet = null; }
            LB.speicher.sichern();
            rueck.hidden = true; blatt.hidden = false; el.classList.add('offen');
            LB.ton.spiel('einrasten');
            passe();
        }
        function melde() {
            if (!offen || gemeldet) { return; }
            gemeldet = true;
            ev(erst ? 'gelesen' : 'nochmal', x, { weg: opt.weg, ms: LB.jetzt() - start, ohr: ohr, n: w.gelesen[id] });
            LB.speicher.sichern();
        }
        rueck.addEventListener('click', auf);
        LB.q('.wz-ohr', el).addEventListener('click', function () {
            ohr += 1;
            LB.ton.spiel('klick'); LB.ton.sprich(x.zeilen.join(' '));
            ev('vorgelesen', x, { weg: opt.weg, nr: ohr });
        });
        LB.q('.wz-haha', el).addEventListener('click', function () {
            melde();
            LB.ton.still(); LB.ton.spiel('stern');
            LB.fx.funkenAn(LB.q('.wz-haha', el), ['🤣', '😂', '😆'], 10);
            window.removeEventListener('resize', passe);
            if (opt.fertig) { opt.fertig(); }
        });
        window.addEventListener('resize', passe);
        wurzel.appendChild(el);
        if (opt.offen) { auf(); }
        return function () { melde(); window.removeEventListener('resize', passe); };
    }
    /* Chip gross ueber dem Bildschirm (Abschluss-Bildschirm, Sammlung): liegt IN dem Bildschirm und verschwindet mit ihm */
    function lage(wurzel, id, weg, fertig) {
        var o = LB.el('div', { 'class': 'wz-lage' }), zu;
        wurzel.appendChild(o);                          /* erst einhaengen: die Schrift wird am sichtbaren Chip eingepasst */
        zu = ansicht(o, id, { weg: weg, offen: true, fertig: function () { o.remove(); if (fertig) { fertig(); } } });
        return function () { zu(); o.remove(); };
    }

    /* ---------- Weg 1: Karte auf dem Abschluss-Bildschirm ---------- */
    function karte() {
        var w = W(), id = w.wartet;
        if (!id) { return null; }
        w.wartet = null; LB.speicher.sichern();          /* hiermit vorgestellt: der Bildschirm 'witz' kommt nicht mehr */
        return {
            rang: 40,
            html: '<span class="eg-bild wz-eg">' + chipHtml('wz-mini wz-zu') + '</span><span class="wort">Witz-Chip</span><span class="neu">Neu</span>',
            klick: function (el) {
                var wurzel = (el && el.closest && el.closest('.schirm')) || document.getElementById('buehne');
                if (LB.q('.wz-lage', wurzel)) { return; }
                LB.ton.spiel('klick');
                lage(wurzel, id, 'abschluss', function () {
                    var neu = el && LB.q('.neu', el), chip = el && LB.q('.wz-chip', el);
                    if (neu) { neu.remove(); }
                    if (chip) { chip.classList.remove('wz-zu'); chip.classList.add('wz-da'); LB.q('.wz-kern', chip).textContent = NACH_ID[id].bild; }
                    if (el) { el.classList.add('an'); }
                });
            }
        };
    }
    LB.app.abschlussKarte(karte);

    /* ---------- Weg 2 (Ersatz): eigener Bildschirm vor dem Hangar ---------- */
    function vorHangar() {
        var w = W();
        return w.wartet ? { schirm: 'witz', daten: { id: w.wartet } } : null;
    }
    LB.app.vorHangar(vorHangar);

    LB.app.registriere('witz', function (B, daten) {
        var w = W(), id = (daten && NACH_ID[daten.id]) ? daten.id : w.wartet, timer = [], zu;
        if (daten && daten.test && !id) { id = naechster() || (meine()[0] || null); if (id && w.ids.indexOf(id) < 0) { gib(id); } }   /* fuer Bilder: schirm=witz */
        if (!id || w.ids.indexOf(id) < 0) { w.wartet = null; return LB.app.weiter(); }
        if (w.wartet === id) { w.wartet = null; LB.speicher.sichern(); }       /* hiermit vorgestellt */
        /* "Weiter" wie auf jedem Zwischenbild: ohne Umdrehen liegt der Chip ungelesen in der Sammlung. Umgedreht fuehrt nur "Haha!" weiter. */
        B.innerHTML = '<div class="wz-neu"><div class="strahlen"></div><h2>Ein Witz-Chip!</h2><div class="wz-platz"></div>' +
            '<button class="knopf klein wz-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button></div>';
        zu = ansicht(LB.q('.wz-platz', B), id, { weg: 'schirm', offen: false, fertig: function () { LB.app.weiter(); } });
        LB.q('.wz-rueck', B).addEventListener('click', function () { LB.q('.wz-neu', B).classList.add('offen'); LB.qa('.fx-blase').forEach(function (b) { b.remove(); }); });
        LB.q('.wz-weiter', B).addEventListener('click', function () { LB.ton.spiel('klick'); LB.app.weiter(); });
        LB.ton.spiel('kapsel');
        timer.push(setTimeout(function () {
            var b = LB.q('.wz-neu.offen', B) ? null : LB.fx.sag('Ein Witz-Chip! Tipp ihn an.', { dauer: 3200 });
            if (b) { b.classList.add('wz-blase'); }             /* oben am Rand: nicht ueber Chip und Knopf */
        }, 500));
        return function () { timer.forEach(clearTimeout); zu(); };
    });

    /* ---------- Sammlung ---------- */
    LB.app.registriere('witze', function (B) {
        var w = W(), zu = null;
        B.innerHTML = '<div class="wz-sammlung"><div class="wz-oben"><button class="rund wz-raus" aria-label="Zurück">✕</button>' +
            '<h2><span>🤣</span> Witze</h2><div class="wz-zahl"><b>' + meine().length + '</b> von ' + WITZE.length + '</div></div><div class="wz-gitter"></div></div>';
        var gitter = LB.q('.wz-gitter', B), wurzel = LB.q('.wz-sammlung', B);
        function mal() {
            var ids = meine();
            if (!ids.length) {
                gitter.innerHTML = '<div class="wz-leer"><span class="riesig">🤣</span><b>Nach manchen Einsätzen bekommst du einen Witz-Chip!</b></div>';
                return;
            }
            /* neue (ungelesene) zuerst, dann die juengsten */
            ids = ids.slice().reverse().sort(function (a, b) { return (w.gelesen[a] ? 1 : 0) - (w.gelesen[b] ? 1 : 0); });
            gitter.innerHTML = ids.map(function (id) {
                var da = !!w.gelesen[id];
                return '<button class="wz-karte' + (da ? '' : ' neu-chip') + '" data-id="' + id + '" aria-label="Witz-Chip">' +
                    chipHtml(da ? 'wz-da' : 'wz-zu', da ? NACH_ID[id].bild : '') + (da ? '' : '<span class="neu">Neu</span>') + '</button>';
            }).join('');
        }
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'), id;
            if (!k || !B.contains(k)) { return; }
            if (k.classList.contains('wz-raus')) { LB.ton.spiel('klick'); return LB.app.zeige('hangar'); }
            id = k.dataset.id;
            if (!id || !NACH_ID[id] || LB.q('.wz-lage', B)) { return; }
            LB.ton.spiel('klick');
            LB.qa('.fx-blase').forEach(function (b) { b.remove(); });
            zu = lage(wurzel, id, 'sammlung', function () { zu = null; mal(); });
        });
        mal();
        return function () { if (zu) { zu(); } LB.speicher.sichern(); };
    });

    LB.hangar.knopf({
        bild: '🤣', wort: 'Witze', klick: function () { LB.app.zeige('witze'); },
        sichtbar: function () { return meine().length > 0; },
        marke: function () { var n = ungelesen(); return n ? String(n) : ''; }
    });

    LB.witze = { WITZE: WITZE, JEDE: JEDE, stand: W, verfuegbar: verfuegbar, naechster: naechster, gib: gib, karte: karte, vorHangar: vorHangar, ungelesen: ungelesen };
})();
