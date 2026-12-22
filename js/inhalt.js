/* Inhalt: Schriftzeichen (Grapheme), Woerter mit Silben und Bild, Filter nach dem Buchstabenstand.
   Regel: Ein Text ist nur lesbar, wenn ALLE seine Grapheme im Elternbereich freigegeben sind. */
(function () {
    'use strict';
    var LB = window.LB;

    /* Tafel fuer den Elternbereich. id klein geschrieben; Gross- und Kleinbuchstabe gelten zusammen. */
    var GRUPPEN = [
        { n: 'Selbstlaute', z: ['a', 'e', 'i', 'o', 'u'] },
        { n: 'Mitlaute', z: ['m', 'l', 'n', 'r', 's', 't', 'p', 'f', 'h', 'd', 'b', 'g', 'k', 'w', 'z', 'j', 'v', 'c', 'x', 'y', 'q'] },
        { n: 'Umlaute und ß', z: ['ä', 'ö', 'ü', 'ß'] },
        { n: 'Zwielaute', z: ['ei', 'au', 'eu', 'äu', 'ie', 'ai'] },
        { n: 'Zeichengruppen', z: ['sch', 'ch', 'ck', 'st', 'sp', 'ng', 'pf', 'tz', 'qu'] },
        { n: 'Besonderes', z: ['dd', 'dh'] }
    ];
    var NAME = { dd: 'doppelt (mm, ll, tt …)', dh: 'Dehnungs-h (ah, oh, uh …)', st: 'St am Anfang', sp: 'Sp am Anfang' };
    var VOKALE = 'aeiouäöü';
    var ZWEI = ['ch', 'ck', 'ie', 'ei', 'ai', 'au', 'eu', 'äu', 'ng', 'pf', 'tz', 'qu'];

    /* Welche Grapheme braucht dieses Wort? Laengstes Zeichen zuerst; das Wortmaterial ist so gewaehlt, dass das stimmt. */
    function braucht(text) {
        var aus = [], merk = {};
        function nimm(g) { if (!merk[g]) { merk[g] = 1; aus.push(g); } }
        String(text).toLowerCase().split(/[^a-zäöüß]+/).forEach(function (w) {
            var i = 0, c, c2;
            while (i < w.length) {
                if (w.substr(i, 3) === 'sch') { nimm('sch'); i += 3; continue; }
                c2 = w.substr(i, 2);
                if (i === 0 && (c2 === 'st' || c2 === 'sp')) { nimm(c2); i += 2; continue; }
                if (ZWEI.indexOf(c2) >= 0) { nimm(c2); i += 2; continue; }
                c = w.charAt(i);
                if (c2.length === 2 && c2.charAt(1) === c && VOKALE.indexOf(c) < 0) { nimm(c); nimm('dd'); i += 2; continue; }
                if (VOKALE.indexOf(c) >= 0 && w.charAt(i + 1) === 'h' && (i + 2 >= w.length || VOKALE.indexOf(w.charAt(i + 2)) < 0)) {
                    nimm(c); nimm('dh'); i += 2; continue;
                }
                nimm(c); i += 1;
            }
        });
        return aus;
    }

    function menge(liste) { var m = {}; (liste || []).forEach(function (g) { m[g] = 1; }); return m; }
    function lesbar(text, bekannt) {
        var m = Array.isArray(bekannt) ? menge(bekannt) : bekannt;
        return braucht(text).every(function (g) { return m[g]; });
    }

    /* Woerter: Artikel Wort | Silben | Bild. Nur Dinge mit eindeutigem Bild. */
    var ROH = [
        'die Oma|O-ma|👵', 'der Opa|O-pa|👴', 'die Mama|Ma-ma|👩', 'der Papa|Pa-pa|👨', 'das Lama|La-ma|🦙',
        'die Limo|Li-mo|🥤', 'die Lupe|Lu-pe|🔍', 'das Sofa|So-fa|🛋️', 'die Rose|Ro-se|🌹', 'die Nase|Na-se|👃',
        'der Hase|Ha-se|🐰', 'die Hose|Ho-se|👖', 'die Dose|Do-se|🥫', 'der Mond|Mond|🌙', 'die Sonne|Son-ne|☀️',
        'das Auto|Au-to|🚗', 'der Bus|Bus|🚌', 'das Rad|Rad|🚲', 'der Hut|Hut|🎩', 'das Tor|Tor|🥅',
        'die Tür|Tür|🚪', 'das Haus|Haus|🏠', 'die Maus|Maus|🐭', 'der Baum|Baum|🌳', 'der Ball|Ball|⚽',
        'das Boot|Boot|⛵', 'der Fisch|Fisch|🐟', 'das Bett|Bett|🛏️', 'die Ente|En-te|🦆', 'der Igel|I-gel|🦔',
        'der Löwe|Lö-we|🦁', 'der Tiger|Ti-ger|🐯', 'der Dino|Di-no|🦖', 'der Hai|Hai|🦈', 'der Wal|Wal|🐋',
        'die Kuh|Kuh|🐮', 'das Reh|Reh|🦌', 'der Hund|Hund|🐶', 'die Katze|Kat-ze|🐱', 'der Vogel|Vo-gel|🐦',
        'die Biene|Bie-ne|🐝', 'der Käfer|Kä-fer|🐞', 'die Raupe|Rau-pe|🐛', 'der Affe|Af-fe|🐵', 'der Bär|Bär|🐻',
        'das Pferd|Pferd|🐴', 'das Schaf|Schaf|🐑', 'das Schwein|Schwein|🐷', 'der Frosch|Frosch|🐸', 'die Eule|Eu-le|🦉',
        'der Wolf|Wolf|🐺', 'das Ei|Ei|🥚', 'das Eis|Eis|🍦', 'der Apfel|Ap-fel|🍎', 'die Birne|Bir-ne|🍐',
        'die Banane|Ba-na-ne|🍌', 'die Melone|Me-lo-ne|🍉', 'die Tomate|To-ma-te|🍅', 'die Zitrone|Zi-tro-ne|🍋', 'die Kirsche|Kir-sche|🍒',
        'das Brot|Brot|🍞', 'der Käse|Kä-se|🧀', 'die Pizza|Piz-za|🍕', 'der Kuchen|Ku-chen|🍰', 'die Milch|Milch|🥛',
        'der Salat|Sa-lat|🥗', 'der Pilz|Pilz|🍄', 'die Tulpe|Tul-pe|🌷', 'der Stern|Stern|⭐', 'die Wolke|Wol-ke|☁️',
        'der Regen|Re-gen|🌧️', 'das Feuer|Feu-er|🔥', 'der Blitz|Blitz|⚡', 'der Berg|Berg|⛰️', 'die Insel|In-sel|🏝️',
        'die Rakete|Ra-ke-te|🚀', 'der Roboter|Ro-bo-ter|🤖', 'das Ufo|U-fo|🛸', 'der Zug|Zug|🚂', 'das Schiff|Schiff|🚢',
        'der Laster|Las-ter|🚚', 'der Traktor|Trak-tor|🚜', 'der Kran|Kran|🏗️', 'die Ampel|Am-pel|🚦', 'der Hammer|Ham-mer|🔨',
        'die Schere|Sche-re|✂️', 'der Pinsel|Pin-sel|🖌️', 'der Stift|Stift|✏️', 'das Buch|Buch|📖', 'die Uhr|Uhr|⏰',
        'die Lampe|Lam-pe|💡', 'der Schlüssel|Schlüs-sel|🔑', 'die Kerze|Ker-ze|🕯️', 'die Krone|Kro-ne|👑', 'der Ring|Ring|💍',
        'die Brille|Bril-le|👓', 'der Schuh|Schuh|👟', 'die Socke|So-cke|🧦', 'die Jacke|Ja-cke|🧥', 'die Tasche|Ta-sche|👜',
        'der Koffer|Kof-fer|🧳', 'das Geschenk|Ge-schenk|🎁', 'der Ballon|Bal-lon|🎈', 'die Trommel|Trom-mel|🥁', 'die Gitarre|Gi-tar-re|🎸',
        'der Würfel|Wür-fel|🎲', 'die Maske|Mas-ke|🎭', 'der Pokal|Po-kal|🏆', 'die Fahne|Fah-ne|🚩', 'der Magnet|Ma-gnet|🧲',
        'die Batterie|Bat-te-rie|🔋', 'die Schraube|Schrau-be|🔩', 'der Anker|An-ker|⚓', 'die Glocke|Glo-cke|🔔', 'der Besen|Be-sen|🧹',
        'das Zelt|Zelt|⛺', 'die Hand|Hand|✋', 'der Fuß|Fuß|🦶', 'das Auge|Au-ge|👁️', 'das Ohr|Ohr|👂',
        'der Zahn|Zahn|🦷', 'das Herz|Herz|❤️', 'der Ninja|Nin-ja|🥷', 'der Drache|Dra-che|🐉', 'der Geist|Geist|👻',
        'der König|Kö-nig|🤴', 'der Kaktus|Kak-tus|🌵', 'die Palme|Pal-me|🌴', 'die Tanne|Tan-ne|🌲', 'die Nuss|Nuss|🌰',
        'der Mais|Mais|🌽', 'die Möhre|Möh-re|🥕', 'der Keks|Keks|🍪', 'der Lolli|Lol-li|🍭', 'der Honig|Ho-nig|🍯',
        'die Tasse|Tas-se|☕', 'der Löffel|Löf-fel|🥄', 'das Radio|Ra-di-o|📻', 'die Kamera|Ka-me-ra|📷', 'der Brief|Brief|✉️',
        'das Paket|Pa-ket|📦', 'die Welt|Welt|🌍', 'der Pinguin|Pin-gu-in|🐧', 'der Elefant|E-le-fant|🐘', 'die Giraffe|Gi-raf-fe|🦒',
        'das Zebra|Ze-bra|🦓', 'das Kamel|Ka-mel|🐫', 'der Delfin|Del-fin|🐬', 'die Krake|Kra-ke|🐙', 'die Schnecke|Schne-cke|🐌',
        'die Spinne|Spin-ne|🕷️', 'die Schlange|Schlan-ge|🐍', 'das Krokodil|Kro-ko-dil|🐊', 'der Papagei|Pa-pa-gei|🦜', 'der Hahn|Hahn|🐓',
        'das Küken|Kü-ken|🐥', 'der Adler|Ad-ler|🦅', 'die Ameise|A-mei-se|🐜'
    ];
    /* Bilder, die man verwechseln kann: nie zusammen in einer Auswahl */
    var VERWECHSELBAR = [
        ['Boot', 'Schiff', 'Anker'], ['Baum', 'Tanne', 'Palme', 'Kaktus'], ['Rose', 'Tulpe'], ['Mama', 'Oma'], ['Papa', 'Opa', 'König'],
        ['Hund', 'Wolf'], ['Löwe', 'Tiger', 'Katze'], ['Vogel', 'Papagei', 'Adler', 'Eule', 'Küken', 'Hahn', 'Ente', 'Pinguin'],
        ['Wal', 'Hai', 'Fisch', 'Delfin'], ['Laster', 'Bus', 'Auto', 'Traktor', 'Kran'], ['Regen', 'Wolke', 'Blitz'],
        ['Käfer', 'Ameise', 'Spinne', 'Biene'], ['Schuh', 'Socke', 'Fuß'], ['Auge', 'Brille'], ['Raupe', 'Schlange', 'Schnecke'],
        ['Krokodil', 'Dino', 'Drache'], ['Rakete', 'Ufo'], ['Mond', 'Stern', 'Sonne', 'Welt'], ['Limo', 'Milch', 'Tasse', 'Dose'],
        ['Schaf', 'Lama', 'Kamel'], ['Pferd', 'Zebra', 'Reh'], ['Brief', 'Paket', 'Geschenk'], ['Kerze', 'Lampe', 'Feuer'],
        ['Zitrone', 'Melone', 'Apfel', 'Birne'], ['Kuchen', 'Keks', 'Brot'], ['Hose', 'Jacke'], ['Tasche', 'Koffer'], ['Hase', 'Maus'],
        ['Affe', 'Bär'], ['Eis', 'Lolli'], ['Tor', 'Tür', 'Haus', 'Zelt'], ['Zug', 'Bus'], ['Berg', 'Insel'], ['Ei', 'Küken'], ['Ninja', 'Maske', 'Geist']
    ];
    var partner = {};
    VERWECHSELBAR.forEach(function (gr) {
        gr.forEach(function (a) { partner[a] = partner[a] || {}; gr.forEach(function (b) { if (a !== b) { partner[a][b] = 1; } }); });
    });

    var WOERTER = ROH.map(function (z) {
        var t = z.split('|'), a = t[0].split(' ');
        return { id: 'w-' + a[1].toLowerCase(), art: a[0], text: a[1], silben: t[1].split('-'), bild: t[2], g: braucht(a[1]) };
    });

    function woerter(bekannt) {
        var m = menge(bekannt);
        return WOERTER.filter(function (w) { return w.g.every(function (g) { return m[g]; }); });
    }

    /* Offene Silben aus bekannten Zeichen: Mitlaut + Selbstlaut (ma, lo, schu, bei …) */
    var MITLAUT_START = ['m', 'l', 'n', 'r', 's', 't', 'p', 'f', 'h', 'd', 'b', 'g', 'k', 'w', 'z', 'j', 'sch'];
    var SELBSTLAUT = ['a', 'e', 'i', 'o', 'u', 'ei', 'au'];
    function silben(bekannt) {
        var m = menge(bekannt), aus = [];
        MITLAUT_START.forEach(function (k) {
            if (!m[k]) { return; }
            SELBSTLAUT.forEach(function (v) { if (m[v]) { aus.push({ id: 's-' + k + v, text: k + v, g: [k, v] }); } });
        });
        return aus;
    }

    /* Einzelne Buchstaben (nur echte Einzelzeichen, keine Gruppen) */
    function buchstaben(bekannt) {
        return (bekannt || []).filter(function (g) { return g.length === 1 && g !== 'ß'; }).map(function (g) {
            return { id: 'b-' + g, text: g, g: [g] };
        });
    }

    function verwechselbar(a, b) { return !!(partner[a] && partner[a][b]); }

    /* Schnellwahl im Elternbereich */
    function alleZeichen() { var a = []; GRUPPEN.forEach(function (g) { a = a.concat(g.z); }); return a; }

    LB.inhalt = {
        GRUPPEN: GRUPPEN, NAME: NAME, WOERTER: WOERTER,
        braucht: braucht, lesbar: lesbar, woerter: woerter, silben: silben, buchstaben: buchstaben,
        verwechselbar: verwechselbar, alleZeichen: alleZeichen
    };
})();
