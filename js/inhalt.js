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
    /* Reihenfolge der Schule: "Flex und Flora 1" (Westermann), Buchstabenhefte 1–3. Nur die Reihenfolge ist übernommen, kein Inhalt.
       Quellen (gelesen 23.12.2026): eduki.com Material 1056474 (Heft 1) und 1058739 (Heft 2: N W R T Au P Ei D Sch K H B); für Heft 3
       eduki.com Material 1064530. ng, tz, ck stehen am Schluss; dd, dh, q und ai kennt das Heft nicht als eigene Seite – sie stehen
       dort, wo die Wörter sie brauchen (Einschätzung). Danach richten sich Tafel, Funk-Check und neue Zeichen. */
    var HEFTE = [
        { n: 'Buchstabenheft 1', z: ['a', 'm', 'o', 'i', 'l', 'u', 'e', 's', 'f'] },
        { n: 'Buchstabenheft 2', z: ['n', 'w', 'r', 't', 'au', 'p', 'ei', 'd', 'sch', 'k', 'h', 'b'] },
        { n: 'Buchstabenheft 3', z: ['g', 'z', 'eu', 'ch', 'ie', 'sp', 'st', 'dd', 'j', 'v', 'ö', 'ü', 'ä', 'äu', 'pf', 'qu', 'ß', 'c', 'y', 'x', 'ng', 'tz', 'ck', 'dh', 'ai', 'q'] }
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
        'das Küken|Kü-ken|🐥', 'der Adler|Ad-ler|🦅', 'die Ameise|A-mei-se|🐜',
        /* zweite Lieferung (22.12.2026): vor allem einfache, lautgetreue Wörter */
        'die Kiwi|Ki-wi|🥝', 'die Mango|Man-go|🥭', 'der Koala|Ko-a-la|🐨', 'der Panda|Pan-da|🐼', 'die Tüte|Tü-te|🛍️',
        'die Säge|Sä-ge|🪚', 'die Taube|Tau-be|🕊️', 'die Robbe|Rob-be|🦭', 'die Ratte|Rat-te|🐀', 'die Pute|Pu-te|🦃',
        'das Kanu|Ka-nu|🛶', 'das Mofa|Mo-fa|🛵', 'der Roller|Rol-ler|🛴', 'die Vase|Va-se|🏺', 'die Geige|Gei-ge|🎻',
        'die Burg|Burg|🏰', 'der Turm|Turm|🗼', 'die Brücke|Brü-cke|🌉', 'die Hütte|Hüt-te|🛖', 'die Feder|Fe-der|🪶',
        'das Blatt|Blatt|🍃', 'die Blume|Blu-me|🌼', 'der Kürbis|Kür-bis|🎃', 'die Gurke|Gur-ke|🥒', 'die Zwiebel|Zwie-bel|🧅',
        'die Kartoffel|Kar-tof-fel|🥔', 'die Traube|Trau-be|🍇', 'die Ananas|A-na-nas|🍍', 'die Brezel|Bre-zel|🥨', 'die Butter|But-ter|🧈',
        'der Reis|Reis|🍚', 'die Suppe|Sup-pe|🍲', 'die Torte|Tor-te|🎂', 'der Saft|Saft|🧃', 'der Tee|Tee|🍵',
        'das Salz|Salz|🧂', 'das Messer|Mes-ser|🔪', 'der Teller|Tel-ler|🍽️', 'der Eimer|Ei-mer|🪣', 'die Seife|Sei-fe|🧼',
        'der Schwamm|Schwamm|🧽', 'die Dusche|Du-sche|🚿', 'die Wanne|Wan-ne|🛁', 'das Klo|Klo|🚽', 'der Spiegel|Spie-gel|🪞',
        'die Nadel|Na-del|🪡', 'der Faden|Fa-den|🧵', 'das Hemd|Hemd|👕', 'das Kleid|Kleid|👗', 'die Mütze|Müt-ze|🧢',
        'der Schal|Schal|🧣', 'der Stiefel|Stie-fel|👢', 'der Rucksack|Ruck-sack|🎒', 'der Schirm|Schirm|☂️', 'der Stuhl|Stuhl|🪑',
        'das Fenster|Fens-ter|🪟', 'das Schloss|Schloss|🔒', 'die Kette|Ket-te|⛓️', 'die Axt|Axt|🪓', 'der Reifen|Rei-fen|🛞',
        'das Taxi|Ta-xi|🚕', 'die Bahn|Bahn|🚋', 'die Welle|Wel-le|🌊', 'der Vulkan|Vul-kan|🌋', 'die Wüste|Wüs-te|🏜️',
        'der Planet|Pla-net|🪐', 'der Komet|Ko-met|☄️', 'der Schnee|Schnee|❄️', 'der Nebel|Ne-bel|🌫️', 'die Ziege|Zie-ge|🐐',
        'das Huhn|Huhn|🐔', 'der Schwan|Schwan|🦢', 'der Hamster|Hams-ter|🐹', 'der Biber|Bi-ber|🦫', 'der Otter|Ot-ter|🦦',
        'das Nashorn|Nas-horn|🦏', 'der Gorilla|Go-ril-la|🦍', 'das Känguru|Kän-gu-ru|🦘', 'die Krabbe|Krab-be|🦀', 'der Hummer|Hum-mer|🦞',
        'die Muschel|Mu-schel|🐚', 'die Mücke|Mü-cke|🦟', 'die Fliege|Flie-ge|🪰', 'der Wurm|Wurm|🪱', 'die Grille|Gril-le|🦗',
        'der Falter|Fal-ter|🦋', 'der Junge|Jun-ge|👦', 'der Koch|Koch|🧑‍🍳', 'die Fee|Fee|🧚', 'der Engel|En-gel|👼',
        'das Monster|Mons-ter|👾', 'der Vampir|Vam-pir|🧛', 'die Puppe|Pup-pe|🪆', 'das Heft|Heft|📓', 'die Zeitung|Zei-tung|📰',
        'das Lineal|Li-ne-al|📏', 'der Stecker|Ste-cker|🔌', 'das Fernrohr|Fern-rohr|🔭', 'die Antenne|An-ten-ne|📡', 'das Telefon|Te-le-fon|☎️',
        'der Film|Film|🎞️', 'die Trompete|Trom-pe-te|🎺', 'das Klavier|Kla-vier|🎹', 'die Münze|Mün-ze|🪙', 'der Diamant|Di-a-mant|💎',
        'der Bogen|Bo-gen|🏹', 'das Schild|Schild|🛡️', 'der Kompass|Kom-pass|🧭', 'die Karte|Kar-te|🗺️', 'der Schlitten|Schlit-ten|🛷',
        'die Angel|An-gel|🎣', 'das Pflaster|Pflas-ter|🩹', 'die Pille|Pil-le|💊', 'der Knochen|Kno-chen|🦴', 'der Mund|Mund|👄',
        'die Zunge|Zun-ge|👅', 'das Bein|Bein|🦵', 'der Arm|Arm|💪', 'der Wind|Wind|🌬️', 'der Regenbogen|Re-gen-bo-gen|🌈',
        'die Erdbeere|Erd-bee-re|🍓', 'der Tropfen|Trop-fen|💧', 'das Flugzeug|Flug-zeug|✈️', 'die Polizei|Po-li-zei|🚓', 'die Feuerwehr|Feu-er-wehr|🚒',
        'der Teufel|Teu-fel|😈', 'der Zauberer|Zau-be-rer|🧙', 'die Paprika|Pa-pri-ka|🫑', 'die Schokolade|Scho-ko-la-de|🍫', 'die Nudel|Nu-del|🍝',
        'die Wurst|Wurst|🌭', 'der Handschuh|Hand-schuh|🧤', 'die Krawatte|Kra-wat-te|👔', 'die Fledermaus|Fle-der-maus|🦇', 'das Nilpferd|Nil-pferd|🦛',
        'der Skorpion|Skor-pi-on|🦂', 'der Satellit|Sa-tel-lit|🛰️', 'das Mikroskop|Mi-kro-skop|🔬', 'das Kino|Ki-no|🎬', 'die Kanne|Kan-ne|🫖',
        'das Gehirn|Ge-hirn|🧠', 'der Pfau|Pfau|🦚',
        /* dritte Lieferung (23.12.2026): Wörter für den Stand um Weihnachten der 1. Klasse (m a l o i e s n t r u p d h ei), der Rest mit f w b g k au ck dd */
        'das Nest|Nest|🪺', 'die Note|No-te|🎵', 'der Esel|E-sel|🫏', 'die Unterhose|Un-ter-ho-se|🩲', 'die Leiter|Lei-ter|🪜',
        'der Pilot|Pi-lot|🧑‍✈️', 'der Pudel|Pu-del|🐩', 'die Sandale|San-da-le|👡', 'das Hotel|Ho-tel|🏨', 'der Maler|Ma-ler|🧑‍🎨',
        'die Erde|Er-de|🌎', 'der Held|Held|🦸', 'der Monitor|Mo-ni-tor|🖥️', 'die Tastatur|Tas-ta-tur|⌨️', 'der Turner|Tur-ner|🤸',
        'die Mandarine|Man-da-ri-ne|🍊', 'die Waffel|Waf-fel|🧇', 'der Muffin|Muf-fin|🧁', 'das Mammut|Mam-mut|🦣', 'die Pommes|Pom-mes|🍟',
        'der Astronaut|As-tro-naut|🧑‍🚀', 'der Stein|Stein|🪨', 'das Holz|Holz|🪵',
        /* vierte Lieferung (23.12.2026): Wörter für die Buchstabenhefte 1 und 2 */
        'der Elf|Elf|🧝', 'der See|See|🏞️', 'das Los|Los|🎟️', 'die Laterne|La-ter-ne|🏮', 'der Lift|Lift|🛗',
        'die Sirene|Si-re-ne|🚨', 'die Wolle|Wol-le|🧶', 'das Seil|Seil|🪢', 'die Auster|Aus-ter|🦪', 'der Pirat|Pi-rat|🏴‍☠️',
        'die Mauer|Mau-er|🧱', 'der Leopard|Le-o-pard|🐆', 'der Tornado|Tor-na-do|🌪️', 'der Orden|Or-den|🎖️', 'der Salamander|Sa-la-man-der|🦎',
        'das Faultier|Faul-tier|🦥', 'der Flamingo|Fla-min-go|🦩'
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
        ['Affe', 'Bär'], ['Eis', 'Lolli'], ['Tor', 'Tür', 'Haus', 'Zelt'], ['Zug', 'Bus'], ['Berg', 'Insel'], ['Ei', 'Küken'], ['Ninja', 'Maske', 'Geist'],
        ['Blume', 'Rose', 'Tulpe'], ['Huhn', 'Hahn', 'Küken', 'Pute', 'Pfau'], ['Taube', 'Vogel', 'Schwan', 'Ente', 'Fledermaus'], ['Ratte', 'Maus', 'Hamster'],
        ['Kanu', 'Boot', 'Schiff'], ['Mofa', 'Roller', 'Rad'], ['Burg', 'Turm', 'Haus', 'Hütte'], ['Kiwi', 'Mango', 'Apfel'], ['Gurke', 'Paprika'],
        ['Torte', 'Kuchen'], ['Saft', 'Limo', 'Tee', 'Tasse', 'Kanne', 'Milch'], ['Teller', 'Messer', 'Löffel'], ['Hemd', 'Kleid', 'Jacke', 'Krawatte'], ['Mütze', 'Hut'],
        ['Stiefel', 'Schuh'], ['Rucksack', 'Tasche', 'Koffer'], ['Schloss', 'Schlüssel', 'Kette'], ['Taxi', 'Auto', 'Polizei'], ['Bahn', 'Zug', 'Bus'],
        ['Planet', 'Komet', 'Mond', 'Stern', 'Welt', 'Satellit'], ['Schnee', 'Eis'], ['Nebel', 'Wolke', 'Wind'], ['Ziege', 'Schaf'], ['Biber', 'Otter', 'Robbe'],
        ['Krabbe', 'Hummer', 'Skorpion'], ['Mücke', 'Fliege', 'Grille', 'Biene'], ['Falter', 'Käfer'], ['Junge', 'Papa', 'Koch'], ['Fee', 'Engel'],
        ['Monster', 'Geist', 'Teufel', 'Vampir'], ['Heft', 'Buch', 'Zeitung'], ['Telefon', 'Radio'], ['Trompete', 'Geige', 'Gitarre', 'Klavier', 'Trommel'],
        ['Münze', 'Diamant', 'Ring'], ['Kompass', 'Uhr'], ['Karte', 'Brief'], ['Mund', 'Zunge', 'Zahn'], ['Bein', 'Fuß'], ['Arm', 'Hand'],
        ['Welle', 'Tropfen', 'Regen'], ['Flugzeug', 'Rakete'], ['Feuerwehr', 'Laster', 'Polizei'], ['Zauberer', 'König'], ['Nudel', 'Suppe', 'Salat', 'Reis'],
        ['Wurst', 'Brot', 'Brezel', 'Keks'], ['Nilpferd', 'Nashorn', 'Elefant'], ['Gorilla', 'Affe'], ['Koala', 'Panda', 'Bär'], ['Wurm', 'Raupe', 'Schlange'],
        ['Fernrohr', 'Mikroskop', 'Lupe'], ['Stecker', 'Batterie'], ['Antenne', 'Satellit'], ['Film', 'Kino', 'Kamera'], ['Spiegel', 'Fenster'],
        ['Seife', 'Schwamm'], ['Dusche', 'Wanne', 'Klo'], ['Nadel', 'Faden'], ['Feder', 'Blatt'], ['Pille', 'Pflaster'], ['Schild', 'Pokal'],
        ['Vulkan', 'Berg', 'Feuer'], ['Wüste', 'Insel', 'Kaktus'], ['Kürbis', 'Melone'], ['Traube', 'Kirsche', 'Erdbeere'], ['Bogen', 'Angel'],
        ['Säge', 'Axt', 'Hammer'], ['Schal', 'Faden'], ['Stuhl', 'Sofa'], ['Reifen', 'Rad', 'Ring'], ['Butter', 'Käse', 'Seife'], ['Schokolade', 'Keks'],
        ['Kartoffel', 'Zwiebel', 'Nuss'], ['Ananas', 'Palme'], ['Tüte', 'Tasche', 'Geschenk'], ['Vase', 'Kanne', 'Dose'], ['Gehirn', 'Herz'], ['Knochen', 'Zahn'],
        ['Känguru', 'Hase'], ['Muschel', 'Schnecke'], ['Puppe', 'Junge'], ['Lineal', 'Stift'], ['Regenbogen', 'Wolke'], ['Handschuh', 'Hand'], ['Schirm', 'Regen'],
        ['Brücke', 'Tor'], ['Eimer', 'Dose', 'Tasse'], ['Salz', 'Milch'], ['Schlitten', 'Schnee'],
        ['Nest', 'Vogel', 'Ei', 'Küken'], ['Esel', 'Pferd', 'Lama', 'Zebra'], ['Unterhose', 'Hose', 'Hemd'], ['Leiter', 'Turm'], ['Pilot', 'Flugzeug', 'Papa'],
        ['Pudel', 'Hund', 'Wolf', 'Schaf'], ['Sandale', 'Schuh', 'Stiefel', 'Socke'], ['Hotel', 'Haus', 'Burg', 'Turm'], ['Maler', 'Pinsel', 'Papa', 'Koch', 'Junge'],
        ['Erde', 'Welt', 'Planet', 'Mond', 'Komet'], ['Held', 'Ninja', 'Zauberer', 'Vampir', 'Papa'], ['Monitor', 'Tastatur', 'Film', 'Kino', 'Radio'],
        ['Turner', 'Junge', 'Papa'], ['Mandarine', 'Zitrone', 'Melone', 'Tomate', 'Apfel', 'Mango', 'Kürbis'], ['Waffel', 'Keks', 'Brot', 'Brezel'],
        ['Muffin', 'Kuchen', 'Torte', 'Eis'], ['Mammut', 'Elefant', 'Nashorn'], ['Pommes', 'Kartoffel', 'Wurst'], ['Astronaut', 'Rakete', 'Pilot'],
        ['Elf', 'Fee', 'Engel', 'Junge', 'Zauberer'], ['See', 'Insel', 'Berg', 'Welle'], ['Los', 'Zettel', 'Karte'], ['Laterne', 'Lampe', 'Kerze'], ['Sirene', 'Lampe', 'Feuerwehr', 'Polizei'],
        ['Wolle', 'Faden', 'Ball'], ['Seil', 'Faden', 'Kette', 'Wolle'], ['Auster', 'Muschel', 'Krabbe'], ['Pirat', 'Fahne'], ['Mauer', 'Haus', 'Burg', 'Turm'], ['Leopard', 'Tiger', 'Löwe', 'Katze'],
        ['Tornado', 'Wind', 'Wolke', 'Nebel'], ['Orden', 'Pokal', 'Ring', 'Münze'], ['Salamander', 'Krokodil', 'Dino', 'Drache'], ['Faultier', 'Affe', 'Bär', 'Koala'], ['Flamingo', 'Schwan', 'Vogel', 'Pfau', 'Ente'],
        ['Stein', 'Berg', 'Kartoffel', 'Nuss'],
 ['Holz', 'Baum'], ['Note', 'Trommel', 'Geige', 'Gitarre', 'Klavier', 'Trompete']
    ];
    var partner = {};
    VERWECHSELBAR.forEach(function (gr) {
        gr.forEach(function (a) { partner[a] = partner[a] || {}; gr.forEach(function (b) { if (a !== b) { partner[a][b] = 1; } }); });
    });

    /* ---------- Wortbau: wie schwer ist ein Wort von seinen Silben her? (Plan 2.1) ----------
       Reihenfolge aus dem Plan: offene Silben zuerst, dann Endsilben, dann geschlossene Silben, dann Mitlaut-Häufungen.
       Die Einteilung selbst ist eine Faustregel dieses Spiels, kein geprüftes Verfahren:
         1 = jede Silbe offen, keine Häufung                      La-ma, Li-mo, O-ma, Au-to, Ha-se, Ei, Kuh
         2 = erste Silbe offen, eine spätere geschlossen           I-gel, Vo-gel, Ti-ger, Sa-lat
         3 = erste Silbe geschlossen (auch einsilbig)              Hut, Hund, En-te, Lam-pe
         4 = Mitlaut-Häufung am Silbenanfang oder am Silbenende    Frosch, Stift, Pferd, Kro-ko-dil, Wurst
       Ein Mitlautzeichen sind auch: sch, ch, ck, ng, tz und doppelte Mitlaute. Dehnungs-h und doppelter Selbstlaut zählen
       zum Selbstlaut (Kuh, Zahn, Boot). Zwei Feinheiten, damit die Listen stimmen:
       - pf und qu am Silbenanfang gelten als Häufung (zwei Laute): sonst stünde „Pfau“ neben „Lama“.
       - l, m, n, r + EIN weiteres Mitlautzeichen am Silbenende ist noch Stufe 3 (Hund, Wolf, Berg – die klassischen
         „Hunde-Wörter“); zwei andere (Saft, Keks, Axt) oder drei (Wurst) sind Stufe 4. */
    var SELBSTLAUT2 = ['ei', 'ai', 'au', 'eu', 'äu', 'ie', 'aa', 'ee', 'oo'];
    var MITLAUT2 = ['ch', 'ck', 'ng', 'tz', 'pf', 'qu'];
    var GLATT = 'lmnr';
    var BAUNAME = { 1: 'offene Silben (La-ma)', 2: 'offen, dann geschlossen (I-gel)', 3: 'geschlossene Silbe (Hund, En-te)', 4: 'Mitlaut-Häufung (Frosch)' };
    /* Eine Silbe zerlegen: { an: [Mitlautzeichen davor], kern: Selbstlaut(e), aus: [Mitlautzeichen danach] } */
    function zerlege(silbe) {
        var s = String(silbe).toLowerCase(), i = 0, z = [], c, c2, k, erst = -1, letzt = -1;
        while (i < s.length) {
            c = s.charAt(i); c2 = s.substr(i, 2);
            if (s.substr(i, 3) === 'sch') { z.push(['M', 'sch']); i += 3; }
            else if (MITLAUT2.indexOf(c2) >= 0) { z.push(['M', c2]); i += 2; }
            else if (SELBSTLAUT2.indexOf(c2) >= 0) { z.push(['S', c2]); i += 2; }
            else if (VOKALE.indexOf(c) >= 0 || c === 'y') { z.push(['S', c]); i += 1; }
            else if (c2.length === 2 && c2.charAt(1) === c) { z.push(['M', c2]); i += 2; }
            else { z.push(['M', c]); i += 1; }
        }
        for (k = z.length - 1; k > 0; k--) {       /* Dehnungs-h: h nach Selbstlaut, danach kein Selbstlaut */
            if (z[k][1] === 'h' && z[k - 1][0] === 'S' && (k === z.length - 1 || z[k + 1][0] === 'M')) { z[k - 1][1] += 'h'; z.splice(k, 1); }
        }
        z.forEach(function (x, n) { if (x[0] === 'S') { if (erst < 0) { erst = n; } letzt = n; } });
        if (erst < 0) { return { an: z.map(function (x) { return x[1]; }), kern: '', aus: [] }; }
        return {
            an: z.slice(0, erst).map(function (x) { return x[1]; }),
            kern: z.slice(erst, letzt + 1).map(function (x) { return x[1]; }).join(''),
            aus: z.slice(letzt + 1).map(function (x) { return x[1]; })
        };
    }
    /* Stufe 1–4 aus den Silben eines Wortes */
    function bauVon(silben) {
        var t = (silben || []).map(zerlege), haeufung, zu;
        haeufung = t.some(function (x) {
            if (x.an.length >= 2 || x.an[0] === 'pf' || x.an[0] === 'qu') { return true; }
            if (x.aus.length >= 3) { return true; }
            return x.aus.length === 2 && !(x.aus[0].length === 1 && GLATT.indexOf(x.aus[0]) >= 0);
        });
        if (haeufung) { return 4; }
        zu = t.map(function (x) { return x.aus.length > 0; });
        if (zu[0]) { return 3; }
        return zu.some(function (x) { return x; }) ? 2 : 1;
    }

    var WOERTER = ROH.map(function (z) {
        var t = z.split('|'), a = t[0].split(' '), silben = t[1].split('-');
        return { id: 'w-' + a[1].toLowerCase(), art: a[0], text: a[1], silben: silben, bild: t[2], g: braucht(a[1]), bau: bauVon(silben) };
    });
    var WORT_NACH_ID = {};
    WOERTER.forEach(function (w) { WORT_NACH_ID[w.id] = w; });
    function wort(id) { return WORT_NACH_ID[id] || null; }

    /* Blitzwörter: häufige kleine Wörter, die als Ganzes gelernt werden (zweiter Weg zum Wort neben dem Erlesen).
       id = 'bw-' + Wort; stufe 'blitz'. Reihenfolge = ungefähr von leicht nach schwer. */
    var BLITZ = ['im', 'am', 'in', 'an', 'ist', 'es', 'so', 'da', 'wo', 'ja', 'und', 'mit', 'mag', 'hat', 'ein', 'eine', 'der', 'die', 'das',
        'du', 'er', 'wir', 'sie', 'ich', 'bin', 'bist', 'auf', 'aus', 'zu', 'bei', 'von', 'was', 'wer', 'nein', 'nicht', 'auch', 'aber', 'oder',
        'kann', 'will', 'hier', 'dort', 'nur', 'noch', 'schon', 'sehr', 'gut', 'neu', 'alt', 'rot', 'los', 'hin', 'her', 'vor', 'für',
        'mal', 'den', 'dem', 'mein', 'dein', 'sind', 'nun', 'unter', 'hinter', 'halt'
    ].map(function (w) { return { id: 'bw-' + w, text: w, g: braucht(w) }; });
    function blitz(bekannt) { var m = menge(bekannt); return BLITZ.filter(function (w) { return w.g.every(function (g) { return m[g]; }); }); }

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

    /* Endsilben (Plan 2.1, zweiter Schritt nach den offenen Silben): -el, -en, -er als letzte Silbe echter Wörter
       (I-gel, Re-gen, Ti-ger). Endsilben auf -e (Ha-se) stehen als „se“ schon bei den offenen Silben.
       Gleiche Form wie die offenen Silben ({ id, text, g }), dazu end: true und aus: ein Wort, aus dem die Silbe stammt. */
    var ENDSILBEN = (function () {
        var merk = {}, aus = [];
        WOERTER.forEach(function (w) {
            var s, t;
            if (w.silben.length < 2) { return; }
            s = w.silben[w.silben.length - 1].toLowerCase(); t = zerlege(s);
            if (merk[s] || t.an.length !== 1 || t.an[0] === 'pf' || t.an[0] === 'qu' || t.kern !== 'e' || t.aus.length !== 1 || 'lnr'.indexOf(t.aus[0]) < 0) { return; }
            merk[s] = 1;
            aus.push({ id: 's-' + s, text: s, g: braucht(s), end: true, aus: w.text });
        });
        return aus;
    })();
    function endsilben(bekannt) { var m = menge(bekannt); return ENDSILBEN.filter(function (x) { return x.g.every(function (g) { return m[g]; }); }); }

    /* Zeichen, die sich ähnlich sehen oder ähnlich klingen (Plan 2.4): stehen bevorzugt zusammen zur Wahl */
    var AEHNLICH = [['b', 'd', 'p', 'q'], ['m', 'n', 'u'], ['ei', 'ie'], ['a', 'o'], ['f', 't'], ['h', 'k'], ['v', 'w'], ['au', 'eu']];
    function aehnlich(zeichen) {
        var aus = [];
        AEHNLICH.forEach(function (gr) { if (gr.indexOf(zeichen) >= 0) { gr.forEach(function (c) { if (c !== zeichen && aus.indexOf(c) < 0) { aus.push(c); } }); } });
        return aus;
    }
    /* Silben, die einer Silbe ähnlich sehen: Anfangszeichen oder Selbstlaut gegen ein ähnliches bekanntes getauscht
       (ba → da, pa, bo; mei → mie). Liefert Texte; sie müssen keine Einträge von silben() sein. */
    var SILBEN_SELBSTLAUT = SELBSTLAUT.concat(['ie', 'eu']);
    function aehnlicheSilben(x, bekannt) {
        var m = menge(bekannt), k = x.g[0], rest = x.text.slice(k.length), aus = [];
        aehnlich(k).forEach(function (k2) { if (m[k2] && MITLAUT_START.indexOf(k2) >= 0) { aus.push(k2 + rest); } });
        if (!x.end) { aehnlich(rest).forEach(function (v2) { if (m[v2] && SILBEN_SELBSTLAUT.indexOf(v2) >= 0) { aus.push(k + v2); } }); }
        return aus.filter(function (t) { return t !== x.text && lesbar(t, m); });
    }

    /* Einzelne Buchstaben (nur echte Einzelzeichen, keine Gruppen) */
    function buchstaben(bekannt) {
        return (bekannt || []).filter(function (g) { return g.length === 1 && g !== 'ß'; }).map(function (g) {
            return { id: 'b-' + g, text: g, g: [g] };
        });
    }

    function verwechselbar(a, b) { return !!(partner[a] && partner[a][b]); }

    /* Schnellwahl im Elternbereich */
    function fibel() { var a = []; HEFTE.forEach(function (h) { a = a.concat(h.z); }); return a; }
    /* alles bis einschliesslich dieses Zeichens, in der Reihenfolge der Schule */
    function bisZeichen(z) { var f = fibel(), i = f.indexOf(z); return i < 0 ? [] : f.slice(0, i + 1); }
    function alleZeichen() { var a = []; GRUPPEN.forEach(function (g) { a = a.concat(g.z); }); return a; }

    LB.inhalt = {
        GRUPPEN: GRUPPEN, HEFTE: HEFTE, fibel: fibel, bisZeichen: bisZeichen, NAME: NAME, WOERTER: WOERTER, BLITZ: BLITZ, blitz: blitz,
        braucht: braucht, lesbar: lesbar, woerter: woerter, silben: silben, buchstaben: buchstaben,
        verwechselbar: verwechselbar, alleZeichen: alleZeichen,
        /* Wortbau (jedes Wort trägt bau: 1–4), Endsilben, ähnliche Zeichen */
        BAUNAME: BAUNAME, bau: bauVon, zerlege: zerlege, wort: wort,
        ENDSILBEN: ENDSILBEN, endsilben: endsilben, AEHNLICH: AEHNLICH, aehnlich: aehnlich, aehnlicheSilben: aehnlicheSilben
    };
})();
