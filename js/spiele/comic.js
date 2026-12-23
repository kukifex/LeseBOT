/* Lese-Spiel "Robo-Comic": eine Comic-Seite mit leeren Feldern. Feld fuer Feld erscheint ein Bildsatz, darunter liegen zwei oder
   drei Bilder. Das Kind tippt das Bild an, das zum Satz passt: Es rastet mit einem Knall in das Feld ein. Ein anderes Bild
   zerknuellt und huepft weg. Ist die Seite voll, laeuft sie einmal als kleiner Film; danach waehlt das Kind aus zwei oder drei
   geschriebenen Enden, wie es weitergeht (freie Wahl, nichts davon ist daneben).
   Die Bilder werden aus Bausteinen gezeichnet: sein Roboter (R), Piko (P), Krakel (K), der neue Roboter (B), Dinge (Emoji oder
   gezeichnet) vor einer Kulisse. Die Bilder eines Feldes unterscheiden sich nur in dem, was der Satz sagt.
   Jeder dritte Comic ist eine Folge der Fortsetzungsgeschichte "Krakel und die Schrauben". Vertrag: README, "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    function r(v) { return Math.round(v * 10) / 10; }
    function klemm(v, a, b) { return v < a ? a : (v > b ? b : v); }

    /* ================= Bausteine der Bilder ================= */
    var BODEN = 256;
    var FARBEN = {
        rot: ['#e8392f', '#a9241c'], blau: ['#2f7de8', '#1b54ad'], gelb: ['#ffd21f', '#c99a00'], gruen: ['#35b34a', '#1f7a30'],
        lila: ['#9a4bd8', '#6a2ca8'], rosa: ['#ff8ac4', '#d9578f'], braun: ['#8a5a3c', '#5e3b24'],
        holz: ['#c9853f', '#9a5f27'], grau: ['#9aa7b8', '#66748f'], nacht: ['#3b4257', '#20242f'], tuerkis: ['#29b6c9', '#128a9c']
    };
    var FARBNAME = { rot: 'rot', blau: 'blau', gelb: 'gelb', gruen: 'grün', lila: 'lila', rosa: 'rosa', braun: 'braun' };

    /* Figuren: h = Hoehe im Bild (von 300), v = Breite / Hoehe, kopf = wo ein Hut sitzt (Anteil von oben), hx / hy = Hand, hut = Hutgroesse */
    var FIG = {
        R: { n: 'Du', h: 176, v: 400 / 530, hx: .34, hy: .68, hut: .38, fuss: .034 },
        B: { n: 'der neue Roboter', h: 168, v: 400 / 530, hx: .34, hy: .68, hut: .38, fuss: .034 },
        K: { n: 'Krakel', h: 112, v: 120 / 130, kopf: .2, hx: .5, hy: .58, hut: .5 },
        P: { n: 'Piko', h: 80, v: 100 / 110, kopf: .21, hx: .52, hy: .58, hut: .6, schwebt: 38 }
    };
    function Em(e, n, s, o) { var d = { e: e, n: n, s: s || 1 }, k; for (k in (o || {})) { d[k] = o[k]; } return d; }
    function Z(z, n, std, o) { var d = { z: z, n: n, std: std, s: 1, b: 100, h: 100 }, k; for (k in (o || {})) { d[k] = o[k]; } return d; }
    /* Dinge: e = Emoji oder z(farben) = Zeichnung im Kasten 100 × 100 (Ursprung unten Mitte). leb = Lebewesen (zaehlt als "wer"), li = das Emoji schaut nach links (Husten, Pupswolke und Sauselinien gespiegelt),
       dy = schwebt so hoch, auf = Anteil der Hoehe, auf dem eine Figur steht, hinten = wird hinter die Figur gemalt (Tor),
       seit = Figur schaut seitlich dahinter hervor, top = wo etwas obenauf liegt */
    var DINGE = {
        dino: Em('🦖', 'der Dino', 1.25, { leb: 1, li: 1 }), lama: Em('🦙', 'das Lama', 1.2, { leb: 1, li: 1 }), hund: Em('🐶', 'der Hund', 1, { leb: 1 }), oma: Em('👵', 'Oma', 1.15, { leb: 1 }),
        radio: Em('📻', 'Radio', 1), trompete: Em('🎺', 'Trompete', .9), trommel: Em('🥁', 'Trommel', .9), limo: Em('🥤', 'Limo', .85), tee: Em('🍵', 'Tee', .8),
        salat: Em('🥗', 'Salat', .85), tomate: Em('🍅', 'Tomate', .75), melone: Em('🍉', 'Melone', .85), rose: Em('🌹', 'Rose', .8), keks: Em('🍪', 'Keks', .75),
        banane: Em('🍌', 'Banane', .8), laster: Em('🚚', 'Laster', 1.5, { hoch: .7 }), kran: Em('🏗️', 'Kran', 1.7, { seit: 1 }), rakete: Em('🚀', 'Rakete', 1.4, { seit: 1 }),
        mond: Em('🌙', 'Mond', 1.2, { dy: 105 }), ufo: Em('🛸', 'Ufo', 1.2, { dy: 90 }), stern: Em('⭐', 'Stern', .8, { dy: 118 }), 
        baum: Em('🌳', 'Baum', 1.8, { seit: 1 }), antenne: Em('📡', 'Antenne', 1.3, { auf: .74 }), wolke: Em('☁️', 'Wolke', 1.5, { dy: 62, auf: .58 }),
        orden: Em('🏅', 'Orden', .8), lupe: Em('🔍', 'Lupe', .8), pinsel: Em('🖌️', 'Pinsel', .8), besen: Em('🧹', 'Besen', .9),
        magnet: Em('🧲', 'Magnet', .8), herz: Em('❤️', 'Herz', .7), links: Em('⬅️', 'Pfeil nach links', .8), rechts: Em('➡️', 'Pfeil nach rechts', .8),
        teller: Em('🍽️', 'leerer Teller', .9), ballon: Em('🎈', 'Ballon', .9), zettel: Em('📄', 'Zettel', .75), seife: Em('🧼', 'Seife', .75),
        /* Dinge fuer die Comics, die schon mit wenigen Buchstaben gehen */
        esel: Em('🫏', 'der Esel', 1.15, { leb: 1, li: 1 }), elefant: Em('🐘', 'der Elefant', 1.5, { leb: 1, li: 1, auf: .78 }), wurm: Em('🪱', 'der Wurm', .75, { leb: 1 }), mofa: Em('🛵', 'Mofa', 1.15, { li: 1, auf: .5 }),
        opa: Em('👴', 'Opa', 1.15, { leb: 1 }), ente: Em('🦆', 'die Ente', .95, { leb: 1, li: 1 }), maus: Em('🐭', 'die Maus', .9, { leb: 1 }), wolf: Em('🐺', 'der Wolf', 1.1, { leb: 1 }),
        affe: Em('🐵', 'der Affe', 1.05, { leb: 1 }), wal: Em('🐋', 'der Wal', 1.35, { leb: 1, li: 1, auf: .72 }),
        melonenmond: Em('🍉', 'Melone am Himmel', 1.15, { dy: 105 }), palme: Em('🌴', 'Palme', 1.6), nudeln: Em('🍝', 'Nudeln', .85), suppe: Em('🍲', 'Suppe', .85), brot: Em('🍞', 'Brot', .8), waffel: Em('🧇', 'Waffel', .8), lampe: Em('🔦', 'Lampe', .8),
        mantel: Z(function (c) {
            return '<path d="M-16,-98 H16 L44,-72 L36,-46 L25,-54 L33,0 H-33 L-25,-54 L-36,-46 L-44,-72 Z" fill="' + c[0] + '"/><path d="M-16,-98 L0,-76 L16,-98 M0,-76 V0" fill="none"/>' +
                '<circle cx="9" cy="-56" r="4" fill="#fff6c8"/><circle cx="9" cy="-36" r="4" fill="#fff6c8"/><circle cx="9" cy="-16" r="4" fill="#fff6c8"/>';
        }, 'Mantel', 'rot', { b: 88, s: 1.1 }),
        farbtomate: Z(function (c) {
            return '<path d="M0,-70 Q42,-82 42,-38 Q42,0 0,0 Q-42,0 -42,-38 Q-42,-82 0,-70 Z" fill="' + c[0] + '"/><path d="M0,-72 L-6,-84 L4,-86 L5,-74 L22,-78 L11,-66 L18,-56 L2,-63 L-13,-55 L-9,-67 L-22,-76 Z" fill="#35b34a"/>' +
                '<path class="o" d="M-29,-42 Q-28,-56 -17,-60" fill="none" style="stroke:#fff;stroke-width:6;opacity:.6"/>';
        }, 'Tomate', 'rot', { b: 86, h: 88, s: .9 }),
        nest: Z(function () {
            return '<path d="M-62,-42 Q0,-28 62,-42 Q56,0 0,0 Q-56,0 -62,-42 Z" fill="#a8743a"/><path d="M-50,-26 L-14,-14 M-34,-34 L4,-6 M-6,-32 L34,-10 M22,-34 L50,-22 M52,-36 L14,-20 M-58,-40 L-74,-48 M58,-40 L74,-50" fill="none"/>';
        }, 'Nest', '', { b: 130, h: 44 }),
        wellen: Z(function () {
            return '<path d="M-74,0 V-24 Q-62,-40 -49,-26 Q-37,-14 -25,-28 Q-12,-42 0,-26 Q12,-14 25,-28 Q37,-42 49,-26 Q62,-14 74,-28 V0 Z" fill="#2f9df0"/><path class="o" d="M-58,-14 q10,-8 20,0 M-10,-12 q10,-8 20,0 M36,-14 q10,-8 20,0" fill="none" style="stroke:#fff;stroke-width:4;opacity:.8"/>';
        }, 'Wasser', '', { b: 148, h: 38 }),
        tasse: Z(function () {
            return '<path d="M44,-58 Q80,-62 70,-32 Q62,-14 36,-18" fill="none" style="stroke-width:13"/><path d="M44,-58 Q80,-62 70,-32 Q62,-14 36,-18" fill="none" style="stroke:#fff;stroke-width:7"/>' +
                '<path d="M-52,-72 H52 Q50,-6 22,0 H-22 Q-50,-6 -52,-72 Z" fill="#fff"/><path class="o" d="M-50.5,-70.5 H50.5 L49.5,-58 H-49.5 Z" fill="#b5762f"/><circle class="o" cx="0" cy="-32" r="11" fill="#29b6c9"/>';
        }, 'Teetasse', '', { b: 116, h: 72, s: .95, top: .04 }),
        ei: Z(function (c) {
            return '<path d="M0,-92 Q34,-78 34,-36 Q34,0 0,0 Q-34,0 -34,-36 Q-34,-78 0,-92 Z" fill="' + c[0] + '"/><circle class="o" cx="-12" cy="-58" r="7" fill="#fff" opacity=".7"/><circle class="o" cx="13" cy="-40" r="8" fill="#fff" opacity=".7"/><circle class="o" cx="-10" cy="-22" r="6" fill="#fff" opacity=".7"/>';
        }, 'Ei', 'gelb', { b: 70, h: 92, s: .95 }),
        schale: Z(function (c) {
            return '<path d="M-42,-48 L-28,-34 L-14,-50 L0,-34 L14,-50 L28,-34 L42,-48 Q46,0 0,0 Q-46,0 -42,-48 Z" fill="' + c[0] + '"/><circle class="o" cx="-18" cy="-20" r="6" fill="#fff" opacity=".7"/><circle class="o" cx="14" cy="-16" r="7" fill="#fff" opacity=".7"/>';
        }, 'Eierschale', 'gelb', { b: 90, h: 48 }),
        piratenhut: Z(function (c) {
            return '<path d="M-56,-4 Q-46,-44 -24,-40 Q0,-76 24,-40 Q46,-44 56,-4 Q0,-22 -56,-4 Z" fill="' + c[0] + '"/><path d="M-18,-22 L18,-40 M-18,-40 L18,-22" fill="none" style="stroke:#fff;stroke-width:5"/>' +
                '<circle class="o" cx="0" cy="-36" r="11" fill="#fff"/><circle class="o" cx="-4" cy="-37" r="2.4" fill="#0e1420"/><circle class="o" cx="4" cy="-37" r="2.4" fill="#0e1420"/><path d="M-4,-31 Q0,-28 4,-31" fill="none" style="stroke-width:2"/>';
        }, 'Piratenhut', 'nacht', { b: 112, h: 62, s: 1.25 }),
        insel: Z(function () {
            return '<path d="M-72,0 Q-46,-34 0,-34 Q46,-34 72,0 Z" fill="#f0d28a"/><path class="o" d="M-78,2 q12,-10 26,0 t26,0 t26,0 t26,0 t26,0 t26,0" fill="none" style="stroke:#fff;stroke-width:5;opacity:.9"/>';
        }, 'Insel', '', { b: 150, h: 34, top: .16, s: 1.1 }),
        truhe: Z(function () {
            return '<path d="M-48,-46 Q-48,-96 0,-96 Q48,-96 48,-46 Z" fill="#5e3b24"/><rect x="-50" y="-52" width="100" height="52" rx="5" fill="#9a5f27"/><path d="M-34,-52 V0 M34,-52 V0" fill="none" style="stroke:#ffc531;stroke-width:8"/>' +
                '<rect x="-11" y="-46" width="22" height="22" rx="4" fill="#ffd21f"/><circle class="o" cx="0" cy="-35" r="4" fill="#0e1420"/>';
        }, 'Truhe', '', { b: 104, h: 96, top: .3 }),
        truheauf: Z(function () {
            return '<path d="M-48,-50 L-54,-84 Q-50,-104 0,-104 Q50,-104 54,-84 L48,-50 Z" fill="#5e3b24"/><path class="o" d="M-42,-54 L-46,-82 Q-42,-94 0,-94 Q42,-94 46,-82 L42,-54 Z" fill="#3a2416"/><rect x="-50" y="-52" width="100" height="52" rx="5" fill="#9a5f27"/>' +
                '<path d="M-34,-52 V0 M34,-52 V0" fill="none" style="stroke:#ffc531;stroke-width:8"/><rect x="-11" y="-40" width="22" height="22" rx="4" fill="#ffd21f"/><circle class="o" cx="0" cy="-29" r="4" fill="#0e1420"/>';
        }, 'offene Truhe', '', { b: 108, h: 104, top: .44 }),
        schuessel: Z(function () {
            return '<path d="M-60,-46 q-8,-20 12,-20 q6,-16 22,-6 q12,-14 26,0 q16,-12 26,4 q20,-4 18,12 q14,2 6,14 Z" fill="#5cc43c"/><circle cx="-30" cy="-54" r="9" fill="#e8392f"/><circle cx="26" cy="-55" r="9" fill="#e8392f"/>' +
                '<path d="M-68,-48 H68 Q62,0 24,0 H-24 Q-62,0 -68,-48 Z" fill="#fff"/><path class="o" d="M-60,-30 H60 L57,-20 H-57 Z" fill="#35b34a"/>';
        }, 'Salat', '', { b: 138, h: 60, hoch: 1.45 }),
        hose: Z(function (c) {
            return '<path d="M-30,-84 H30 L36,0 H8 L0,-48 L-8,0 H-36 Z" fill="' + c[0] + '"/><rect x="-31" y="-86" width="62" height="14" rx="3" fill="' + c[1] + '"/><circle class="o" cx="-18" cy="-44" r="5" fill="#fff"/><circle class="o" cx="18" cy="-52" r="5" fill="#fff"/><circle class="o" cx="24" cy="-20" r="5" fill="#fff"/><circle class="o" cx="-23" cy="-18" r="5" fill="#fff"/>';
        }, 'Hose', 'rot', { b: 74, h: 86 }),
        vollmond: Z(function (c) {
            return '<circle cx="0" cy="-50" r="50" fill="' + c[0] + '"/><circle class="o" cx="-30" cy="-70" r="7" fill="' + c[1] + '" opacity=".6"/><circle class="o" cx="30" cy="-26" r="9" fill="' + c[1] + '" opacity=".6"/><circle class="o" cx="26" cy="-80" r="5" fill="' + c[1] + '" opacity=".6"/>' +
                '<circle class="o" cx="-15" cy="-56" r="5" fill="#0e1420"/><circle class="o" cx="15" cy="-56" r="5" fill="#0e1420"/><path d="M-16,-36 Q0,-22 16,-36" fill="none"/>';
        }, 'Mond', 'gelb', { b: 100, h: 100, dy: 62, s: 1.15, top: .04 }),
        wanne: Z(function (c) {
            return '<path d="M-46,-6 L-54,4 M46,-6 L54,4" fill="none" style="stroke-width:8"/><path d="M-70,-54 H70 Q66,0 34,0 H-34 Q-66,0 -70,-54 Z" fill="#fff"/><path class="o" d="M-68.5,-52.5 H68.5 L65,-34 H-65 Z" fill="' + c[0] + '"/><rect x="-76" y="-60" width="152" height="10" rx="5" fill="#eef2f8"/>';
        }, 'Wanne', 'blau', { b: 152, h: 60, s: .95, top: .06 }),
        sofa: Z(function (c) {
            return '<rect x="-56" y="-78" width="112" height="60" rx="14" fill="' + c[0] + '"/><path d="M0,-76 V-36" fill="none"/><rect x="-58" y="-38" width="116" height="26" rx="6" fill="' + c[1] + '"/>' +
                '<rect x="-72" y="-54" width="24" height="46" rx="10" fill="' + c[0] + '"/><rect x="48" y="-54" width="24" height="46" rx="10" fill="' + c[0] + '"/><path d="M-56,-8 V0 M56,-8 V0" fill="none" style="stroke-width:7"/>';
        }, 'Sofa', 'rosa', { b: 146, h: 78, top: .5, auf: .48 }),
        bett: Z(function (c) {
            return '<rect x="-74" y="-78" width="12" height="78" rx="5" fill="#9a5f27"/><rect x="62" y="-52" width="12" height="52" rx="5" fill="#9a5f27"/><rect x="-64" y="-30" width="128" height="18" fill="#c9853f"/>' +
                '<path d="M-62,-46 Q-20,-56 62,-46 V-22 H-62 Z" fill="' + c[0] + '"/><path class="o" d="M-61,-44 Q-20,-54 61,-44 V-36 Q-20,-46 -61,-36 Z" fill="#fff" opacity=".85"/>';
        }, 'Bett', 'blau', { b: 150, h: 54, top: .1 }),
        nudel: Z(function () {
            return '<path d="M-38,-10 Q-26,-40 -14,-18 T10,-18 T38,-30" fill="none" style="stroke-width:15"/><path d="M-38,-10 Q-26,-40 -14,-18 T10,-18 T38,-30" fill="none" style="stroke:#ffd98a;stroke-width:9"/>';
        }, 'Nudel', '', { b: 90, h: 42, s: 1.05 }),
        schraube: Z(function (c) {
            return '<g transform="rotate(32 0 -48)"><path d="M-11,-76 H11 L8,-20 L0,-2 L-8,-20 Z" fill="#c3ccd9"/><path d="M-11,-62 L11,-54 M-10,-48 L10,-40 M-9,-34 L9,-26 M-8,-21 L7,-15" fill="none"/>' +
                '<path d="M-27,-78 Q-27,-100 0,-100 Q27,-100 27,-78 Z" fill="' + c[0] + '"/><path d="M0,-99 V-86" fill="none"/></g>';
        }, 'Schraube', 'gelb', { b: 74, s: .8 }),
        werkzeug: Z(function () {
            return '<g transform="rotate(35 0 -48)"><rect x="-8" y="-72" width="16" height="60" rx="4" fill="#c3ccd9"/><circle cx="0" cy="-10" r="13" fill="#c3ccd9"/><circle cx="0" cy="-10" r="5" fill="#66748f"/>' +
                '<path d="M-21,-98 V-74 Q-21,-62 0,-62 Q21,-62 21,-74 V-98 H8 V-82 H-8 V-98 Z" fill="#c3ccd9"/></g>';
        }, 'Werkzeug', '', { b: 70, s: .9 }),
        hut: Z(function (c) {
            return '<ellipse cx="0" cy="-10" rx="50" ry="11" fill="' + c[1] + '"/><path d="M-30,-12 L-30,-74 Q0,-86 30,-74 L30,-12 Z" fill="' + c[0] + '"/>' +
                '<path class="o" d="M-28.5,-32 L28.5,-32 L28.5,-18 L-28.5,-18 Z" fill="#fff" opacity=".9"/>';
        }, 'Hut', 'nacht'),
        helm: Z(function (c) {
            return '<path d="M-46,-10 Q-48,-82 0,-82 Q48,-82 46,-10 Z" fill="' + c[0] + '"/><rect x="-54" y="-18" width="108" height="18" rx="9" fill="' + c[1] + '"/>' +
                '<circle cx="0" cy="-54" r="13" fill="#fff6c8"/><path class="o" d="M-34,-50 Q-30,-68 -16,-74" fill="none" style="stroke:#fff;stroke-width:6;opacity:.6"/>';
        }, 'Helm', 'gelb'),
        kiste: Z(function (c) {
            return '<rect x="-44" y="-70" width="88" height="70" rx="4" fill="' + c[0] + '"/><path d="M-44,-46 H44 M-44,-22 H44" fill="none"/>' +
                '<rect x="-50" y="-86" width="100" height="18" rx="5" fill="' + c[1] + '"/>';
        }, 'Kiste', 'holz', { top: .16 }),
        dose: Z(function (c) {
            return '<rect x="-30" y="-88" width="60" height="88" rx="9" fill="#c3ccd9"/><rect class="o" x="-28.5" y="-62" width="57" height="36" fill="' + c[0] + '"/>' +
                '<path d="M-30,-62 H30 M-30,-26 H30" fill="none"/><ellipse cx="0" cy="-86" rx="30" ry="7" fill="#eef2f8"/>';
        }, 'Dose', 'tuerkis', { top: .14 }),
        tor: Z(function (c) {
            return '<path d="M-74,0 V-118 Q-74,-190 0,-190 Q74,-190 74,-118 V0 Z" fill="' + c[0] + '"/><path d="M-50,0 V-116 Q-50,-164 0,-164 Q50,-164 50,-116 V0 Z" fill="#16224a"/>' +
                '<circle cx="0" cy="-177" r="7" fill="#fff6c8"/><circle class="o" cx="-22" cy="-120" r="2.5" fill="#fff"/><circle class="o" cx="18" cy="-140" r="2" fill="#fff"/><circle class="o" cx="26" cy="-92" r="2.5" fill="#fff"/>';
        }, 'Tor', 'grau', { b: 150, h: 190, hinten: 1, top: .02 }),
        kristall: Z(function (c) {
            return '<polygon points="0,-100 30,-62 20,0 -20,0 -30,-62" fill="' + c[0] + '"/>' +
                '<polygon class="o" points="0,-98 28,-62 0,-50" fill="#fff" opacity=".45"/><polygon class="o" points="-28,-62 0,-50 -19,-2" fill="' + c[1] + '" opacity=".55"/><path d="M0,-50 V0" fill="none"/>';
        }, 'Kristall', 'blau', { b: 76, seit: 1 }),
        knopf: Z(function (c) {
            return '<rect x="-42" y="-28" width="84" height="28" rx="6" fill="#9aa7b8"/><path d="M-30,-28 Q-30,-70 0,-70 Q30,-70 30,-28 Z" fill="' + c[0] + '"/>' +
                '<path class="o" d="M-17,-46 Q-12,-60 2,-62" fill="none" style="stroke:#fff;stroke-width:5;opacity:.7"/>';
        }, 'Knopf', 'rot', { h: 72 }),
        socke: Z(function (c) {
            return '<path d="M-14,-92 H18 V-40 L36,-16 Q42,0 22,0 H-4 Q-24,0 -18,-26 Z" fill="' + c[0] + '"/><rect x="-14" y="-92" width="32" height="15" fill="#fff"/>';
        }, 'Socke', 'rot', { b: 64 }),
        kuchen: Z(function (c) {
            return '<ellipse cx="0" cy="-7" rx="54" ry="10" fill="#eef2f8"/><rect x="-38" y="-56" width="76" height="50" rx="6" fill="' + c[0] + '"/>' +
                '<path d="M-38,-42 Q-28,-28 -19,-42 Q-9,-28 0,-42 Q9,-28 19,-42 Q28,-28 38,-42 V-50 Q38,-56 32,-56 H-32 Q-38,-56 -38,-50 Z" fill="#fffdf2"/><circle cx="0" cy="-64" r="9" fill="#e8392f"/>';
        }, 'Kuchen', 'braun', { h: 76, top: .2 }),
        farbe: Z(function (c) {
            return '<path d="M-30,-62 Q0,-108 30,-62" fill="none"/><path d="M-32,-62 H32 L27,0 H-27 Z" fill="#c3ccd9"/><ellipse cx="0" cy="-62" rx="32" ry="10" fill="' + c[0] + '"/>' +
                '<path d="M-30.5,-44 H30.5 L28.8,-20 H-28.8 Z" fill="' + c[0] + '"/>';
        }, 'Farbtopf', 'rot', { b: 70 }),
        ball: Z(function (c) {
            return '<circle cx="0" cy="-36" r="36" fill="' + c[0] + '"/><path d="M-32,-52 Q0,-30 32,-52 M-32,-20 Q0,-42 32,-20" fill="none"/><circle class="o" cx="-13" cy="-52" r="7" fill="#fff" opacity=".6"/>';
        }, 'Ball', 'rot', { b: 74, h: 74 }),
        schild: Z(function (c) {
            return '<rect x="-6" y="-112" width="12" height="112" fill="#8a5a3c"/><path d="M-42,-108 H22 L44,-86 L22,-64 H-42 Z" fill="' + c[0] + '"/>';
        }, 'Schild', 'gelb', { b: 90, h: 114 }),
        licht: Z(function () { return '<circle cx="0" cy="-30" r="15" fill="#fff6c8"/><circle class="o" cx="0" cy="-30" r="6" fill="#fff"/>'; }, 'Licht', '', { b: 40, h: 46, dy: 70 }),
        bild: Z(function () {
            return '<rect x="-46" y="-110" width="92" height="110" rx="3" fill="#fffdf2"/><path class="o" d="M-46,-110 h16 l-16,16 Z" fill="#c3ccd9"/>';
        }, 'Blatt', '', { b: 92, h: 110, s: 1.25 }),
        leiter: Z(function () {
            var s = '<rect x="-26" y="-140" width="9" height="140" fill="#c9853f"/><rect x="17" y="-140" width="9" height="140" fill="#c9853f"/>', i;
            for (i = 0; i < 5; i++) { s += '<rect x="-20" y="' + (-124 + i * 26) + '" width="40" height="7" fill="#c9853f"/>'; }
            return s;
        }, 'Leiter', '', { b: 56, h: 140, auf: .74 }),
        seil: Z(function () {
            return '<ellipse cx="0" cy="-13" rx="36" ry="13" fill="#d9b36f"/><ellipse cx="0" cy="-26" rx="32" ry="12" fill="#d9b36f"/><ellipse cx="0" cy="-39" rx="28" ry="11" fill="#d9b36f"/>' +
                '<ellipse class="o" cx="0" cy="-39" rx="13" ry="4" fill="#5e3b24"/><path d="M30,-14 Q52,-10 46,-34" fill="none"/>';
        }, 'Seil', '', { b: 80, h: 52 }),
        sack: Z(function (c) {
            return '<path d="M-34,-8 Q-48,-48 -14,-66 L-20,-86 H20 L14,-66 Q48,-48 34,-8 Q0,6 -34,-8 Z" fill="' + c[0] + '"/><path d="M-16,-67 H16" fill="none"/>';
        }, 'Sack', 'braun', { b: 80, h: 88, top: .1 }),
        stein: Z(function () { return '<path d="M-40,0 Q-50,-30 -20,-46 Q6,-58 30,-40 Q52,-22 40,0 Z" fill="#9aa7b8"/><path class="o" d="M-24,-34 Q-8,-46 10,-42" fill="none" style="stroke:#fff;stroke-width:5;opacity:.5"/>'; },
            'Stein', '', { b: 90, h: 56 })
    };
    /* Posen: w = Drehung, dy = hoeher / tiefer, sk = Groesse, kl = Klasse fuer den Roboter, z = Zeichen [Zeichen, x in Breiten, y in Hoehen ab oben, Groesse],
       ruf = Zeichen im Stern, laune = Gesicht in der kleinen Blase, linien = Sauselinien, schein = Lichtschein,
       duft = gruene Wolke hinten, sprung = Boegen am Boden, vh = hat ein Vorn und Hinten */
    var POSEN = {
        pupst: { n: 'pupst', duft: 1 }, hopst: { n: 'hopst', dy: -52, sprung: 1 }, schwebt: { n: 'schwebt', dy: -88 },
        ruft: { n: 'ruft', ruf: '!' }, staunt: { n: 'staunt', ruf: '?' },
        schlaeft: { n: 'schläft', w: -10, z: [['💤', .5, -.06, 34, 1]] }, schnarcht: { n: 'schnarcht', w: -10, z: [['💤', .5, -.08, 46, 1], ['💤', -.55, .1, 30, 1]] },
        froh: { n: 'froh', laune: '😄' }, lacht: { n: 'lacht', laune: '😆' }, sauer: { n: 'sauer', laune: '😠' }, traurig: { n: 'traurig', laune: '😢' },
        frech: { n: 'frech', laune: '😜' }, wach: { n: 'hellwach', laune: '😳' }, muede: { n: 'müde', laune: '🥱' }, satt: { n: 'satt', laune: '😋' }, leise: { n: 'leise', laune: '🤫' },
        idee: { n: 'hat eine Idee', z: [['💡', 0, -.22, 36, 1]] },
        jubelt: { n: 'jubelt', dy: -12, kl: 'cm-hoch', z: [['✨', .58, 0, 34], ['✨', -.58, .1, 28]] },
        winkt: { n: 'winkt', kl: 'cm-wink', z: [['👋', .64, .1, 34]] },
        rast: { n: 'rast', w: 9, linien: 1, z: [['💨', -.74, .78, 38]] },
        rennt: { n: 'rennt weg', w: 9, linien: 1, vh: 1, z: [['💨', -.74, .78, 38]] },   /* wie rast, aber auch der Dino und das Lama (schauen nach links) mit dem Gesicht voran */
        tanzt: { n: 'tanzt', w: -9, z: [['🎵', .62, 0, 32, 1], ['🎶', -.62, .12, 28, 1]] },
        toent: { n: 'macht Musik', z: [['🎵', .6, -.04, 34, 1], ['🎶', -.58, .1, 30, 1]] },
        turnt: { n: 'turnt', w: 180 }, kopf: { n: 'steht auf dem Kopf', w: 180 },
        malt: { n: 'malt', z: [['🖌️', .58, .4, 42], ['🎨', -.58, .58, 40]] },
        zieht: { n: 'zieht', w: -13, z: [['💦', .52, .05, 32, 1]] },
        faellt: { n: 'fällt', w: 58, z: [['💫', .5, -.08, 38]] },
        fliegt: { n: 'fliegt', dy: -58, kl: 'cm-flug', z: [['🔥', 0, 1.1, 32]] },
        huepft: { n: 'hängt in der Luft', dy: -40 },
        leuchtet: { n: 'leuchtet', schein: 1, z: [['✨', .62, 0, 36], ['✨', -.62, .25, 28], ['✨', .52, .88, 24]] },
        hustet: { n: 'hustet', w: 5, vh: 1, z: [['💨', .68, .25, 44], ['💨', .95, 0, 30]] },
        hin: { n: 'ist hin', w: 13, z: [['💥', .42, .02, 44], ['💨', -.52, .02, 38]] },
        gross: { n: 'groß', sk: 1.45 }, klein: { n: 'klein', sk: .55 },
        regnet: { n: 'regnet', z: [['💧', -.25, 1.1, 26], ['💧', .05, 1.32, 26], ['💧', .3, 1.12, 26]] },
        nass: { n: 'nass', z: [['💦', .58, .05, 34, 1], ['💧', -.52, .35, 24]] }
    };

    /* Kulissen (400 × 300, Boden bei y = 232). vorn = Schicht vor den Figuren (Nebel, Dunkelheit) */
    function sterne(saat, n) {
        var rnd = LB.zufall(saat), s = '', i;
        for (i = 0; i < n; i++) { s += '<circle class="o" cx="' + r(rnd() * 400) + '" cy="' + r(rnd() * 200) + '" r="' + r(1 + rnd() * 2) + '" fill="#fff" opacity="' + r(.5 + rnd() * .5) + '"/>'; }
        return s;
    }
    function streifen() {
        var s = '<rect y="226" width="400" height="14" fill="#ffc531"/>', x;
        for (x = -6; x < 400; x += 28) { s += '<path class="o" d="M' + x + ',240 l10,-14 h12 l-10,14 Z" fill="#20242f"/>'; }
        return s;
    }
    var HOEHLE = '<rect width="400" height="300" fill="#2c4a9a"/><path d="M-4,-4 H404 V40 L362,72 L332,30 L292,82 L250,34 L212,66 L170,28 L122,76 L80,36 L40,66 L-4,30 Z" fill="#17275c"/>' +
        '<polygon points="16,236 34,146 54,236" fill="#29e6ff"/><polygon points="48,236 60,182 76,236" fill="#ff6bf0"/><polygon points="338,236 356,138 376,236" fill="#ff6bf0"/>' +
        '<polygon points="364,236 380,176 398,236" fill="#29e6ff"/><polygon points="296,236 308,196 322,236" fill="#ffd23c"/><rect y="232" width="400" height="70" fill="#5b6bb0"/>';
    var ORTE = {
        W: { n: 'Werkstatt', z: function () {
            return '<rect width="400" height="300" fill="#6d8fd8"/><rect class="o" width="400" height="16" fill="#35508f"/>' +
                '<rect x="24" y="42" width="80" height="64" rx="6" fill="#cfefff"/><path d="M64,42 V106 M24,74 H104" fill="none"/>' +
                '<rect x="262" y="98" width="122" height="10" fill="#8a5a3c"/><rect x="274" y="72" width="26" height="26" fill="#ffc531"/><rect x="306" y="60" width="30" height="38" fill="#ff8a1e"/><rect x="344" y="76" width="24" height="22" fill="#3ddc6a"/>' +
                '<circle cx="186" cy="84" r="27" fill="#4a66b3" stroke-dasharray="9 7"/><circle cx="186" cy="84" r="9" fill="#22315a"/>' +
                '<rect y="232" width="400" height="70" fill="#4d5f8f"/>' + streifen();
        } },
        H: { n: 'Kristallhöhle', z: function () { return HOEHLE; } },
        D: { n: 'dunkle Höhle', z: function () { return HOEHLE; }, vorn: function () { return '<rect class="o" x="-4" y="-4" width="408" height="308" fill="#04071a" opacity=".8"/>'; } },
        N: { n: 'Nebelpfad', z: function () {
            return '<rect width="400" height="300" fill="#a9c2d0"/><ellipse class="o" cx="80" cy="236" rx="170" ry="74" fill="#c3d7e0"/><ellipse class="o" cx="330" cy="240" rx="150" ry="58" fill="#b7cdd8"/>' +
                '<path d="M34,236 V150 M34,186 L16,164 M34,172 L54,148 M366,236 V168 M366,196 L384,176" fill="none"/>' +
                '<rect y="232" width="400" height="70" fill="#86a58d"/><path d="M146,302 L184,232 H216 L254,302 Z" fill="#e0cfa2"/>';
        }, vorn: function () {
            return '<ellipse class="o" cx="70" cy="262" rx="150" ry="16" fill="#fff" opacity=".55"/><ellipse class="o" cx="330" cy="120" rx="140" ry="15" fill="#fff" opacity=".45"/>' +
                '<ellipse class="o" cx="310" cy="278" rx="130" ry="13" fill="#fff" opacity=".5"/><ellipse class="o" cx="90" cy="60" rx="120" ry="12" fill="#fff" opacity=".4"/>';
        } },
        S: { n: 'Himmelstation', z: function () {
            return '<rect width="400" height="300" fill="#62b4f5"/><rect class="o" width="400" height="86" fill="#3f8fe8"/><circle cx="50" cy="50" r="25" fill="#ffd23c"/>' +
                '<ellipse cx="112" cy="212" rx="72" ry="24" fill="#fff"/><ellipse cx="304" cy="204" rx="88" ry="28" fill="#fff"/><ellipse cx="214" cy="224" rx="62" ry="20" fill="#eaf4ff"/>' +
                '<rect y="232" width="400" height="70" fill="#aab6c6"/><path d="M0,248 H400" fill="none"/>' +
                '<circle cx="30" cy="266" r="4" fill="#66748f"/><circle cx="140" cy="266" r="4" fill="#66748f"/><circle cx="250" cy="266" r="4" fill="#66748f"/><circle cx="360" cy="266" r="4" fill="#66748f"/>';
        } },
        T: { n: 'Sternentor', z: function () {
            return '<rect width="400" height="300" fill="#2a3f95"/><ellipse class="o" cx="200" cy="190" rx="230" ry="110" fill="#3d5bc4"/>' + sterne(7, 26) +
                '<circle cx="338" cy="56" r="22" fill="#ff8a1e"/><ellipse cx="338" cy="56" rx="38" ry="8" fill="none"/>' +
                '<rect y="232" width="400" height="70" fill="#66748f"/><ellipse cx="70" cy="266" rx="28" ry="7" fill="#4d5a75"/><ellipse cx="312" cy="280" rx="36" ry="8" fill="#4d5a75"/>';
        } },
        L: { n: 'See', z: function () {
            return '<rect width="400" height="300" fill="#8fd3ff"/><circle cx="346" cy="48" r="25" fill="#ffd23c"/><path d="M-4,150 Q50,84 112,132 Q172,76 246,134 Q320,92 404,146 V180 H-4 Z" fill="#4fa860"/>' +
                '<rect x="-4" y="168" width="408" height="66" fill="#2f86dc"/><path class="o" d="M40,188 q12,-9 24,0 t24,0 M170,204 q12,-9 24,0 t24,0 M296,186 q12,-9 24,0 t24,0" fill="none" style="stroke:#fff;stroke-width:4;opacity:.8"/>' +
                '<path d="M-4,232 Q100,220 200,230 T404,226 V304 H-4 Z" fill="#f0d28a"/><path d="M16,234 V176 M26,236 V186 M8,236 V192" fill="none" style="stroke:#1f7a30;stroke-width:5"/>';
        } },
        A: { n: 'mitten auf dem See', z: function () {
            return '<rect width="400" height="300" fill="#8fd3ff"/><circle cx="346" cy="48" r="25" fill="#ffd23c"/><path d="M-4,140 Q50,92 112,126 Q172,86 246,128 Q320,98 404,136 V170 H-4 Z" fill="#4fa860"/><rect x="-4" y="156" width="408" height="148" fill="#2f86dc"/>' +
                '<path class="o" d="M30,182 q12,-9 24,0 t24,0 M176,200 q12,-9 24,0 t24,0 M306,180 q12,-9 24,0 t24,0" fill="none" style="stroke:#fff;stroke-width:4;opacity:.8"/>';
        }, vorn: function () {
            return '<path d="M-6,304 V250 q17,-16 34,0 t34,0 t34,0 t34,0 t34,0 t34,0 t34,0 t34,0 t34,0 t34,0 t34,0 t34,0 V304 Z" fill="#2f9df0"/><path class="o" d="M40,276 q12,-9 24,0 t24,0 M200,282 q12,-9 24,0 t24,0 M320,274 q12,-9 24,0 t24,0" fill="none" style="stroke:#fff;stroke-width:4;opacity:.8"/>';
        } },
        M: { n: 'Mond', z: function () {
            return '<rect width="400" height="300" fill="#24367f"/>' + sterne(3, 30) + '<circle cx="60" cy="58" r="27" fill="#2f7de8"/>' +
                '<path class="o" d="M44,48 q10,-12 22,-4 q-2,12 -14,14 Z M62,68 q12,-4 16,6 q-8,8 -16,-6 Z" fill="#35b34a"/>' +
                '<path d="M-4,228 Q200,196 404,228 V304 H-4 Z" fill="#d5dbe6"/><ellipse cx="80" cy="262" rx="30" ry="8" fill="#aab6c6"/><ellipse cx="290" cy="276" rx="40" ry="9" fill="#aab6c6"/><ellipse cx="206" cy="238" rx="20" ry="5" fill="#aab6c6"/>';
        } }
    };

    /* ---------- Bildbeschreibung lesen: "W:K^hut/rast|R/staunt" ----------
       Ort (darf fehlen, dann der Ort des Comics) : Stelle | Stelle | Stelle. Eine Stelle: Figur (R, K, P, B) oder Ding, mit .farbe und *anzahl,
       dann beliebig: +haelt  ^auf dem Kopf / obenauf  _steht auf  @steckt in  ~denkt an (bei "bild": ist darauf zu sehen)  /pose.   - = leere Stelle */
    function liesDing(s) {
        var m = /^([A-Za-z]+)(?:\.([a-z]+))?(?:\*(\d))?$/.exec(s);
        return m ? { n: m[1], f: m[2] || '', z: m[3] ? parseInt(m[3], 10) : 1 } : { n: s, f: '', z: 1, kaputt: true };
    }
    function liesStelle(s) {
        if (s === '-' || s === '') { return null; }
        var teile = s.split(/(?=[+^_@~\/])/), a = liesDing(teile[0]);
        a.mods = []; a.pose = [];
        teile.slice(1).forEach(function (t) {
            if (t.charAt(0) === '/') { a.pose.push(t.slice(1)); } else { a.mods.push({ k: t.charAt(0), d: liesDing(t.slice(1)) }); }
        });
        return a;
    }
    function lies(text, ort) {
        var m = /^([A-Z]):(.*)$/.exec(text);
        return { o: m ? m[1] : ort, st: (m ? m[2] : text).split('|').map(liesStelle) };
    }
    function gibts(d, figurErlaubt) { return !d.kaputt && (!!DINGE[d.n] || (figurErlaubt && !!FIG[d.n])); }
    /* Fehler in einer Beschreibung (fuer den Test): unbekannte Namen, Farben, Posen */
    function pruefe(text, ort) {
        var sz = lies(text, ort), f = [];
        if (!ORTE[sz.o]) { f.push('Ort ' + sz.o); }
        if (!sz.st.length || sz.st.length > 3 || !sz.st.some(function (a) { return a; })) { f.push('Stellen'); }
        sz.st.forEach(function (a) {
            if (!a) { return; }
            if (!gibts(a, true)) { f.push('Name ' + a.n); }
            if (a.f && !FARBEN[a.f] && !(a.n === 'B' && /^(ohnearme|einarm|ohnekopf)$/.test(a.f))) { f.push('Farbe ' + a.f); }
            a.pose.forEach(function (p) { if (!POSEN[p]) { f.push('Pose ' + p); } });
            a.mods.forEach(function (mo) {
                if (!gibts(mo.d, mo.k === '_' || mo.k === '~')) { f.push('Name ' + mo.k + mo.d.n); }
                if (mo.d.f && !FARBEN[mo.d.f]) { f.push('Farbe ' + mo.d.f); }
            });
        });
        return f;
    }
    function istLeb(n) { return !!FIG[n] || !!(DINGE[n] && DINGE[n].leb); }
    function istFarbe(f) { return !f || !!FARBNAME[f]; }
    /* Worin unterscheiden sich zwei Bilder? Liefert die Arten: wer, was, tut, wo, farbe, zahl, wie */
    function unterschied(t1, t2, ort) {
        var a = lies(t1, ort), b = lies(t2, ort), aus = {}, i, n = Math.max(a.st.length, b.st.length);
        function vergleich(x, y, art) {
            if (!x && !y) { return; }
            if (!x || !y || x.n !== y.n) { aus[art || (istLeb((x || y).n) || (x && y && istLeb(y.n)) ? 'wer' : 'was')] = 1; return; }
            if (x.f !== y.f) { aus[istFarbe(x.f) && istFarbe(y.f) ? 'farbe' : 'wie'] = 1; }
            if (x.z !== y.z) { aus.zahl = 1; }
        }
        if (a.o !== b.o) { aus.wo = 1; }
        for (i = 0; i < n; i++) {
            var x = a.st[i] || null, y = b.st[i] || null;
            vergleich(x, y);
            if (!x || !y) { continue; }
            ['+', '^', '_', '@', '~'].forEach(function (k) {
                var lx = x.mods.filter(function (m) { return m.k === k; }), ly = y.mods.filter(function (m) { return m.k === k; }), j;
                for (j = 0; j < Math.max(lx.length, ly.length); j++) { vergleich(lx[j] && lx[j].d, ly[j] && ly[j].d, (k === '_' || k === '@') ? 'wo' : null); }
            });
            var px = x.pose.slice().sort().join(','), py = y.pose.slice().sort().join(',');
            if (px !== py) {
                var nur = x.pose.concat(y.pose).filter(function (p) { return x.pose.indexOf(p) < 0 || y.pose.indexOf(p) < 0; });
                aus[nur.every(function (p) { return p === 'gross' || p === 'klein'; }) ? 'wie' : 'tut'] = 1;
            }
        }
        return Object.keys(aus);
    }
    /* Ein Bild in Worten (steht in der Auswertung als gewaehlte Moeglichkeit) */
    function nenne(d) {
        if (d.n === 'K' && d.f === 'gruen') { return 'Momo (kleiner grüner Krakel)'; }
        var n = FIG[d.n] ? FIG[d.n].n : (DINGE[d.n] ? DINGE[d.n].n : d.n);
        return (d.z > 1 ? d.z + ' × ' : '') + n + (d.f ? ' (' + (FARBNAME[d.f] || ({ ohnearme: 'ohne Arme', einarm: 'mit einem Arm', ohnekopf: 'ohne Kopf' })[d.f] || d.f) + ')' : '');
    }
    function beschreibe(text, ort) {
        var sz = lies(text, ort), WORT = { '+': ' mit ', '^': ', obenauf ', '_': ' auf ', '@': ' in ', '~': ', denkt an ' };
        return (ORTE[sz.o] ? ORTE[sz.o].n : sz.o) + ': ' + sz.st.filter(function (a) { return a; }).map(function (a) {
            return nenne(a) + a.mods.map(function (m) { return (a.n === 'bild' && m.k === '~' ? ' von ' : WORT[m.k]) + nenne(m.d); }).join('') +
                a.pose.map(function (p) { return ', ' + (POSEN[p] ? POSEN[p].n : p); }).join('');
        }).join(' | ');
    }

    /* ---------- Zeichnen ---------- */
    /* Ein Ding (auch mehrfach) mit der Unterkante bei yb. gr = Hoehe eines Dings mit s = 1. Liefert { s, b, h } */
    function ding(d, x, yb, gr, nurMass) {
        var D = DINGE[d.n], n = d.z || 1, w = gr * D.s * (n > 3 ? .62 : (n > 1 ? .8 : 1)), bb = w * (D.b || 100) / 100, hh = w * (D.h || 100) / 100;
        var ab = n > 1 ? bb * (D.e ? 1.1 : 1.04) : 0, x0 = x - ab * (n - 1) / 2, s = '', i, c;
        if (!nurMass) {
            for (i = 0; i < n; i++) {
                if (D.e) {
                    s += '<text class="cm-e" x="' + r(x0 + i * ab) + '" y="' + r(yb - w * .5 - (i % 2) * w * .12) + '" font-size="' + r(w) + '" text-anchor="middle" dominant-baseline="central">' + D.e + '</text>';
                } else {
                    c = FARBEN[d.f] || FARBEN[D.std] || FARBEN.grau;
                    s += '<g class="cm-d" transform="translate(' + r(x0 + i * ab) + ',' + r(yb - (i % 2) * w * .08) + ') scale(' + Math.round(w * 10) / 1000 + ')">' + D.z(c) + '</g>';
                }
            }
        }
        return { s: s, b: bb + ab * (n - 1), h: hh };
    }
    function bot(f) {
        var c = LB.robot.standard(), t = c.teile;
        c.farben = { c1: '#9aa7b8', c2: '#7dff5a', c3: '#ffd23c' };
        if (f === 'ohnearme') { t.arme = [null, null]; t.haende = [null, null]; t.schultern = [null, null]; }
        if (f === 'einarm') { t.arme = [LB.robot.seite(c, 'arme', 0), null]; t.haende = [LB.robot.seite(c, 'haende', 0), null]; t.schultern = [LB.robot.seite(c, 'schultern', 0), null]; }
        if (f === 'ohnekopf') { t.kopf = null; t.visier = null; }
        return c;
    }
    function kopfOben(cfg) {
        var k = LB.robot.teil(cfg.teile.kopf), f = (k && k.f) || [0, -60, 1];
        return klemm((170 + f[1] - 44 * (f[2] || 1)) / 530, .04, .2);
    }
    /* Eine Figur mit den Fuessen bei yb, h hoch */
    function figur(code, f, x, yb, h, kl) {
        var F = FIG[code], b = h * F.v, s, ein = ' x="' + r(x - b / 2) + '" y="' + r(yb - h + (F.fuss || 0) * h) + '" width="' + r(b) + '" height="' + r(h) + '" ';
        if (code === 'K') {
            if (!LB.figur) { return '<text x="' + r(x) + '" y="' + r(yb - h / 2) + '" font-size="' + r(h * .8) + '" text-anchor="middle" dominant-baseline="central">👾</text>'; }
            s = LB.figur.krakel(); if (FARBEN[f]) { s = s.replace('--c1:#8e24aa', '--c1:' + FARBEN[f][0]); }
        } else if (code === 'P') {
            if (!LB.figur) { return '<text x="' + r(x) + '" y="' + r(yb - h / 2) + '" font-size="' + r(h * .8) + '" text-anchor="middle" dominant-baseline="central">🤖</text>'; }
            s = LB.figur.piko();
        } else {
            s = LB.robot.svg(code === 'B' ? bot(f) : LB.stand.robot, { klasse: 'cm-rb ' + (kl || '') });
        }
        return s.replace('<svg ', '<svg' + ein);
    }
    function zeichen(z, x, y, gr) {
        return '<text class="cm-z" x="' + r(x) + '" y="' + r(y) + '" font-size="' + r(gr) + '" text-anchor="middle" dominant-baseline="central">' + z + '</text>';
    }
    function stern(x, y, ra, ri, fuell) {
        var p = [], i, w, ra2;
        for (i = 0; i < 16; i++) { w = i * Math.PI / 8; ra2 = i % 2 ? ri : ra; p.push(r(x + Math.sin(w) * ra2) + ',' + r(y - Math.cos(w) * ra2)); }
        return '<polygon points="' + p.join(' ') + '" fill="' + fuell + '"/>';
    }
    function mod(a, k) { var l = a.mods.filter(function (m) { return m.k === k; }); return l.length ? l[0].d : null; }
    function mods(a, k) { return a.mods.filter(function (m) { return m.k === k; }).map(function (m) { return m.d; }); }

    /* Eine Stelle: Figur oder Ding mit allem, was dazugehoert. x = Mitte, m = Massstab (weniger bei drei Stellen) */
    function akteur(a, x, m) {
        var F = FIG[a.n], D = DINGE[a.n], P = {}, auf = mod(a, '_'), inn = mod(a, '@'), denk = mod(a, '~');
        var g = 92 * m, h, b, yb = BODEN, cx = x, hinten = '', vorn = '', koerper = '', dran = '', extra = '', boden = true, t, DS, top, kf, hx, hy, drehen;
        a.pose.forEach(function (p) { var q = POSEN[p] || {}, k; for (k in q) { if (k === 'z') { P.z = (P.z || []).concat(q.z); } else { P[k] = q[k]; } } });
        var sp = D && D.li && (P.vh || P.duft) ? -1 : 1;      /* schaut nach links: vorn und hinten tauschen */
        if (sp < 0) { P.z = (P.z || []).map(function (z) { return [z[0], -z[1]].concat(z.slice(2)); }); if (P.w) { P.w = -P.w; } }
        var sk = (P.sk || 1) * ((auf || inn) && F ? .8 : 1);
        if (F) { h = F.h * m * sk; b = h * F.v; } else { t = ding(a, 0, 0, g * sk, true); h = t.h; b = t.b; }
        /* worauf sie steht */
        if (auf) {
            if (FIG[auf.n]) { t = FIG[auf.n].h * m * .86; hinten += figur(auf.n, auf.f, x, BODEN, t, ''); yb = BODEN - t * .74; }
            else { DS = DINGE[auf.n]; t = ding(auf, x, BODEN - (DS.dy || 0), g * 1.1); hinten += t.s; yb = BODEN - (DS.dy || 0) - t.h * (DS.auf || .84); }
            yb = Math.max(yb, h + 12); boden = false;
        } else if (!F && D.dy) { yb = BODEN - D.dy; boden = false; }
        if (F && F.schwebt && !auf) { yb -= F.schwebt * m; }
        /* worin sie steckt */
        if (inn) {
            DS = DINGE[inn.n];
            if (DS.hinten) { hinten += ding(inn, x, BODEN, g * .98).s; }
            else {
                t = ding(inn, x + (DS.seit ? b * .3 : 0), BODEN, g * (DS.e ? 1.05 : 1.3)); vorn += t.s;
                if (DS.seit) { cx = x - t.b * .46; } else { yb = Math.min(yb, BODEN - Math.max(0, t.h * (DS.hoch || 1) - h * .36)); }
            }
            boden = false;
        }
        if (P.dy) { yb += P.dy * m; boden = boden && P.dy > -20; }
        top = yb - h;
        if (P.schein) { hinten += '<circle class="o" cx="' + r(cx) + '" cy="' + r(yb - h / 2) + '" r="' + r(Math.max(b, h) * .8) + '" fill="#fff6c8" opacity=".5"/>' +
            '<circle class="o" cx="' + r(cx) + '" cy="' + r(yb - h / 2) + '" r="' + r(Math.max(b, h) * .56) + '" fill="#fff" opacity=".5"/>'; }
        if (boden || (F && F.schwebt && !auf && !inn)) { hinten += '<ellipse class="o" cx="' + r(cx) + '" cy="' + (BODEN + 3) + '" rx="' + r(b * (boden && !F ? .44 : .36)) + '" ry="5" fill="#000" opacity=".22"/>'; }
        /* Koerper */
        if (F) {
            koerper = figur(a.n, a.f, cx, yb, h, P.kl);
            kf = F.kopf != null ? F.kopf : kopfOben(a.n === 'B' ? bot(a.f) : LB.stand.robot); hx = F.hx; hy = F.hy;
        } else {
            koerper = ding(a, cx, yb, g * sk).s; kf = D.top != null ? D.top : .08; hx = .52; hy = .55;
        }
        if (a.n === 'bild' && denk) {   /* Blatt mit einem Bild darauf */
            dran += FIG[denk.n] ? figur(denk.n, denk.f, cx, yb - h * .14, h * .68, '') : ding(denk, cx, yb - h * .22, h * .56).s;
        }
        mods(a, '^').forEach(function (d) { dran += ding(d, cx, top + kf * h + 3, F ? b * F.hut : (d.z > 1 ? g * .62 : Math.min(g * .62, b * .7))).s; });
        mods(a, '+').forEach(function (d, i) { var gh = g * .72; dran += ding(d, cx + (i ? -1 : 1) * hx * b, top + hy * h + gh * D0(d) * .5, gh).s; });
        /* Gedankenblase */
        if (denk && a.n !== 'bild') {
            var bx = klemm(cx + b * .5 + 24, 50, 350), by = Math.max(42, top - 10);
            extra += '<g class="cm-blase"><circle cx="' + r(bx - 40) + '" cy="' + r(by + 44) + '" r="4"/><circle cx="' + r(bx - 31) + '" cy="' + r(by + 32) + '" r="7"/>' +
                '<ellipse cx="' + r(bx) + '" cy="' + r(by) + '" rx="45" ry="37"/></g>' +
                (FIG[denk.n] ? figur(denk.n, denk.f, bx, by + 27, 54, '') : ding(denk, bx, by + 25, 50).s);
        }
        (P.z || []).forEach(function (z) {
            var zx = klemm(cx + z[1] * b, 20, 380), zy = klemm(top + z[2] * h, 20, 284), gr = z[3] * (m < 1 ? .9 : 1);
            extra += (z[4] ? '<circle class="o" cx="' + r(zx) + '" cy="' + r(zy) + '" r="' + r(gr * .68) + '" fill="#fff" opacity=".82"/>' : '') + zeichen(z[0], zx, zy, gr);
        });
        if (P.linien) { extra += '<path class="cm-linie" d="M' + r(cx - sp * b * .62) + ',' + r(top + h * .3) + ' h' + (-30 * sp) + ' M' + r(cx - sp * b * .7) + ',' + r(top + h * .48) + ' h' + (-40 * sp) + ' M' + r(cx - sp * b * .62) + ',' + r(top + h * .66) + ' h' + (-26 * sp) + '"/>'; }
        if (P.duft) {      /* gruene Wolke hinten unten */
            var dx = klemm(cx - sp * (b * .5 + 20), 30, 370), dy = klemm(yb - h * .22, 40, 262);
            extra += '<g class="cm-duft"><path d="M' + r(dx - 26) + ',' + r(dy + 14) + ' q-14,-14 2,-24 q2,-20 22,-16 q18,-10 26,8 q18,6 8,22 q-4,14 -20,10 q-14,12 -38,0 Z"/><path d="M' + r(dx - 12) + ',' + r(dy) + ' q8,-10 16,0 t16,-2"/></g>';
        }
        if (P.sprung) { extra += '<path class="cm-linie" d="M' + r(cx - 34) + ',' + r(BODEN - 6) + ' q34,18 68,0 M' + r(cx - 22) + ',' + r(BODEN - 22) + ' q22,12 44,0"/>'; }
        if (P.laune) {
            var lx = klemm(cx - b * .5 - 8, 30, 370), ly = Math.max(30, top + 12);
            extra += '<g class="cm-blase"><circle cx="' + r(lx) + '" cy="' + r(ly) + '" r="26"/></g>' + zeichen(P.laune, lx, ly + 1, 38);
        }
        if (P.ruf) {
            var rx = klemm(cx + b * .5 + 8, 30, 370), ry = Math.max(32, top + 8);
            extra += '<g class="cm-ruf">' + stern(rx, ry, 29, 17, '#ffc531') + '<text x="' + r(rx) + '" y="' + r(ry + 1) + '" font-size="34" text-anchor="middle" dominant-baseline="central">' + P.ruf + '</text></g>';
        }
        drehen = P.w ? ' transform="rotate(' + P.w + ' ' + r(cx) + ' ' + r(yb - h / 2) + ')"' : '';
        return '<g class="cm-akt">' + hinten + '<g' + drehen + '>' + koerper + dran + '</g>' + vorn + '<g class="cm-zus">' + extra + '</g></g>';
    }
    /* Hoehe eines gehaltenen Dings im Verhaeltnis (damit es mittig in der Hand sitzt) */
    function D0(d) { var D = DINGE[d.n]; return D.s * (D.h || 100) / 100; }

    /* Ein ganzes Bild als SVG. opt.lebt = bewegt sich (im Film) */
    function bild(text, ort, opt) {
        var sz = lies(text, ort), O = ORTE[sz.o] || ORTE.W, n = sz.st.length, xs = n === 1 ? [200] : (n === 2 ? [122, 278] : [74, 200, 326]), m = n === 3 ? .8 : (n === 2 ? .93 : 1), s;
        s = '<svg class="cm-sz' + (opt && opt.lebt ? ' lebt' : '') + '" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="cm-o">' + O.z() + '</g>';
        sz.st.forEach(function (a, i) { if (a) { s += akteur(a, xs[i], m); } });
        return s + (O.vorn ? '<g class="cm-o">' + O.vorn() + '</g>' : '') + '</svg>';
    }
    function klang(text) {
        if (/\/rast|\/rennt|\/fliegt/.test(text)) { return 'turbo'; }
        if (/\/toent|\/pupst|trompete|\/tanzt/.test(text)) { return 'troete'; }
        if (/\/hin|\/faellt|\/hopst/.test(text)) { return 'bumm'; }
        if (/\/leuchtet|stern/.test(text)) { return 'stern'; }
        if (/\/hustet|\/schlaeft|\/schnarcht/.test(text)) { return 'puff'; }
        if (/schraube|werkzeug/.test(text)) { return 'schraube'; }
        return 'ziel';
    }

    /* ================= Die Comics ================= */
    /* C(id, stufe, titel, zeichen, ort, z, felder, enden, mehr)
       z = die Schriftzeichen, die der Comic braucht (alle Bildsaetze, alle Enden, der Fortsetzungssatz). Der Test rechnet die Liste nach;
           gezeigt wird ein Comic nur, wenn jedes dieser Zeichen freigegeben ist.
       P(satz, arten, passendes Bild, anderes Bild, anderes Bild): ein Feld. arten = worin sich die Bilder unterscheiden (wer was tut wo farbe zahl
           wie, dazu "nicht" bei einer Verneinung). K(…) = dasselbe, das Feld darf bei kurzen Runden entfallen.
       Die Reihenfolge der Felder nie aendern und nichts dazwischenschieben: Die Nummer steht in der Kennung (cm-<comic>-<feld>) der Auswertung.
       E(id, satz, bild) = ein Ende. Stufe 1: zwei bis vier Woerter. Stufe 2: ein einfacher ganzer Satz. Stufe 3: zwei kurze Saetze oder eine Verneinung. */
    var COMICS = [];
    function P(t, d, b1, b2, b3) { return { t: t, d: d.split(' '), b: [b1, b2, b3].filter(function (x) { return x; }) }; }
    function K(t, d, b1, b2, b3) { var p = P(t, d, b1, b2, b3); p.k = 1; return p; }
    function E(id, t, b) { return { id: id, t: t, b: b }; }
    function C(id, st, n, zeich, ort, z, p, e, mehr) {
        var c = { id: id, st: st, n: n, bild: zeich, ort: ort, z: z.split(' ').filter(function (x) { return x; }), p: p, e: e, folge: 0, weiter: '' }, k;
        p.forEach(function (f, i) { f.nr = i + 1; });
        for (k in (mehr || {})) { c[k] = mehr[k]; }
        COMICS.push(c);
    }

    /* ----- Stufe 1: zwei bis vier Woerter ----- */
    C('hut', 1, 'Der Hut', '🎩', 'W', 'a d e h i k l m n o r s t u', [
        P('Du hast den Hut.', 'wer was', 'R^hut|K', 'K^hut|R', 'R^helm|K'),
        P('Krakel holt den Hut.', 'wer was', 'K^hut/rast|R/staunt', 'dino^hut/rast|R/staunt', 'K^helm/rast|R/staunt'),
        P('Krakel malt.', 'wer tut', 'K/malt|hut', 'K/turnt|hut', 'R/malt|hut'),
        P('Der Hut ist rosa.', 'farbe', 'K/froh|hut.rosa', 'K/froh|hut.rot', 'K/froh|hut.lila')
    ], [
        E('a', 'Du holst den Hut.', 'R^hut.rosa|K/staunt'), E('b', 'Krakel hat den Hut.', 'K^hut.rosa/froh|R/staunt'), E('c', 'Der Dino hat den Hut.', 'dino^hut.rosa|K/staunt')
    ]);
    C('radio', 1, 'Das Radio', '📻', 'W', 'a d e h i k l m n o r s t u', [
        P('Das Radio ist an.', 'tut', 'radio/toent|R', 'radio/schlaeft|R', 'radio/hin|R'),
        P('Krakel turnt.', 'wer tut', 'radio/toent|K/turnt', 'radio/toent|K/schlaeft', 'radio/toent|R/turnt'),
        P('Der Dino tutet.', 'wer was', 'dino+trompete|radio/toent', 'lama+trompete|radio/toent', 'dino+trommel|radio/toent'),
        K('Du trinkst Limo.', 'wer was', 'R+limo|dino+trompete', 'K+limo|dino+trompete', 'R+tee|dino+trompete')
    ], [
        E('a', 'Oma turnt mit.', 'oma/turnt|K/turnt|radio/toent'), E('b', 'Das Lama turnt mit.', 'lama/turnt|K/turnt|radio/toent'), E('c', 'Das Radio ist hin.', 'radio/hin|K/staunt|R/staunt')
    ]);
    C('dunkel', 1, 'Im Dunkeln', '🔦', 'H', 'a d e h i k l m n o r s t u', [
        P('Es ist dunkel.', 'wo', 'D:R', 'H:R', 'W:R'),
        P('Du holst den Helm.', 'wer was', 'R^helm', 'K^helm', 'R^hut'),
        P('Da ist der Dino.', 'wer', 'R^helm|dino', 'R^helm|lama', 'R^helm|K'),
        K('Der Dino hat Durst.', 'was tut', 'R^helm|dino~limo', 'R^helm|dino~salat', 'R^helm|dino/schlaeft'),
        K('Du hast Limo.', 'wer was', 'R^helm+limo|dino~limo', 'R^helm+tomate|dino~limo', 'K+limo|dino~limo')
    ], [
        E('a', 'Der Dino trinkt Limo.', 'R^helm|dino+limo/froh'), E('b', 'Der Dino turnt.', 'R^helm|dino/turnt'), E('c', 'Krakel trinkt mit.', 'R^helm|dino+limo|K+limo')
    ]);
    C('laster', 1, 'Der Laster', '🚚', 'N', 'a d e h i k l m n o r s t u', [
        P('Da ist der Laster.', 'was', 'laster|R', 'kran|R', 'rakete|R'),
        P('Krakel lenkt den Laster.', 'wer wo', 'K@laster', 'dino@laster', 'K@kran'),
        P('Der Motor hustet.', 'tut', 'laster/hustet|K/staunt', 'laster/toent|K/staunt', 'laster/rast|K/staunt'),
        P('Der Laster ist hin.', 'tut was', 'laster/hin|K/staunt', 'laster/rast|K/staunt', 'radio/hin|K/staunt'),
        K('Du holst den Kran.', 'wer wo', 'R@kran|laster/hin', 'dino@kran|laster/hin', 'R@rakete|laster/hin')
    ], [
        E('a', 'Der Kran holt den Laster.', 'kran|laster/huepft'), E('b', 'Der Dino holt den Laster.', 'dino/zieht|laster/hin|K/froh'), E('c', 'Krakel holt Oma.', 'oma+werkzeug|K/froh|laster/hin')
    ]);
    C('mond', 1, 'Der Mond', '🌙', 'S', 'a d e h i k l m n o r s t u', [
        P('Du rast los.', 'wer tut', 'S:R/rast', 'S:K/rast', 'S:R/schlaeft'),
        P('Da ist der Mond.', 'was', 'T:R/fliegt|mond', 'T:R/fliegt|ufo', 'T:R/fliegt|tomate'),
        P('Du landest dort.', 'wer wo', 'M:R/fliegt', 'M:K/fliegt', 'S:R/fliegt'),
        P('Krakel ist da.', 'wer', 'M:R|K', 'M:R|dino', 'M:R|oma'),
        P('Krakel hat Tee.', 'wer was', 'M:R/staunt|K+tee', 'M:R/staunt|K+limo', 'M:R/staunt|dino+tee')
    ], [
        E('a', 'Du trinkst mit.', 'M:R+tee|K+tee'), E('b', 'Krakel rast los.', 'M:R/staunt|K/rast'), E('c', 'Der Dino landet.', 'M:R|K+tee|dino/fliegt')
    ]);
    C('tor', 1, 'Das Tor', '🚪', 'T', 'a d e h i k l m n o r s t u', [
        P('Das Tor ist rot.', 'farbe', 'tor.rot|R', 'tor.lila|R', 'tor.rosa|R'),
        P('Krakel malt das Tor.', 'wer was', 'tor.rot|K/malt', 'tor.rot|R/malt', 'kiste.rot|K/malt'),
        P('Das Tor ist lila.', 'farbe', 'tor.lila|K/froh', 'tor.rosa|K/froh', 'tor.rot|K/froh'),
        K('Du malst mit.', 'wer tut', 'tor.lila|K/malt|R/malt', 'tor.lila|K/malt|R/schlaeft', 'tor.lila|K/malt|dino/malt')
    ], [
        E('a', 'Das Tor ist rosa.', 'tor.rosa|K/froh|R/froh'), E('b', 'Krakel ist rosa.', 'tor.lila|K.rosa/staunt|R/malt'), E('c', 'Du malst den Hut rot.', 'hut.rot|R/malt|K/staunt')
    ]);
    C('keks', 1, 'Der Keks', '🍪', 'W', 'a b d e f g h i k l m n o p r s t u w z au ch ck dd dh ei', [
        P('Piko ruft.', 'wer tut', 'P/ruft|R', 'K/ruft|R', 'P/schlaeft|R'),
        P('Krakel lacht.', 'wer tut', 'K/lacht|P/sauer', 'K/traurig|P/sauer', 'dino/lacht|P/sauer'),
        P('Krakel hat den Keks.', 'wer was', 'K+keks|P/sauer', 'dino+keks|P/sauer', 'K+banane|P/sauer'),
        P('Du holst zwei Kekse.', 'zahl', 'R|keks*2|P', 'R|keks*3|P', 'R|keks|P'),
        P('Alle sind froh.', 'tut', 'R/froh|K/froh|P/froh', 'R/sauer|K/sauer|P/sauer', 'R/traurig|K/traurig|P/traurig')
    ], [
        E('a', 'Krakel will noch mehr.', 'K~keks|P/staunt'), E('b', 'Piko backt Kekse.', 'P/froh|keks*3|K/froh'), E('c', 'Der Dino mag auch Kekse.', 'dino+keks|K/staunt|P/lacht')
    ]);
    C('nebel', 1, 'Im Nebel', '🌫️', 'N', 'a b d e f g h i k l m n o p r s t u w au ch dd dh ei', [
        P('Da ist Nebel.', 'wo', 'N:R|P', 'W:R|P', 'S:R|P'),
        P('Wo ist Piko?', 'wer', 'R/staunt', 'R/staunt|P', 'P/staunt'),
        P('Piko ist am Baum.', 'wer wo', 'R/staunt|P@baum', 'R/staunt|P@kiste', 'R/staunt|K@baum'),
        P('Du rufst laut.', 'wer tut', 'R/ruft|P@baum', 'R/schlaeft|P@baum', 'K/ruft|P@baum'),
        P('Piko kommt.', 'wer', 'R/froh|P/rast', 'R/froh|K/rast', 'R/froh|hund/rast')
    ], [
        E('a', 'Ihr geht heim.', 'W:R/froh|P/froh'), E('b', 'Krakel ist auch da.', 'R/staunt|P|K@baum'), E('c', 'Piko mag den Nebel.', 'P/tanzt|R/staunt')
    ]);

    /* ----- Stufe 2: einfache ganze Saetze ----- */
    C('tomaten', 2, 'Tomaten', '🍅', 'W', 'a d e h i k l m n o r s t u', [
        P('Krakel hat Tomaten in der Kiste.', 'was', 'K|kiste^tomate*3', 'K|kiste^rose*3', 'K|dose^tomate*3'),
        P('Du holst den Salat und den Tee.', 'was', 'R+salat+tee|K', 'R+salat+limo|K', 'R+melone+tee|K'),
        P('Krakel rast mit der Kiste los.', 'wer was', 'K+kiste/rast|R/staunt', 'K+dose/rast|R/staunt', 'dino+kiste/rast|R/staunt'),
        P('Der Dino hat nun den Salat.', 'wer was', 'dino+salat|R/staunt', 'dino+tomate|R/staunt', 'lama+salat|R/staunt')
    ], [
        E('a', 'Du und der Dino trinken Tee.', 'R+tee|dino+tee'), E('b', 'Krakel holt dem Dino Tomaten.', 'K+tomate*2|dino/froh'), E('c', 'Der Dino rast hinter Krakel her.', 'K+kiste/rast|dino/rast')
    ]);
    C('orden', 2, 'Der Orden', '🏅', 'S', 'a d e h i k l m n o r s t u', [
        P('Der Orden ist in der Kiste.', 'was', 'kiste^orden|R', 'kiste^hut|R', 'dose^orden|R'),
        P('Krakel holt den Orden und rast los.', 'wer was', 'K+orden/rast|kiste', 'K+hut/rast|kiste', 'dino+orden/rast|kiste'),
        P('Du rast hinter Krakel her.', 'wer tut', 'K+orden/rast|R/rast', 'K+orden/rast|dino/rast', 'K+orden/rast|R/schlaeft'),
        P('Krakel ist nun im Hut.', 'wo', 'K@hut|R/staunt', 'K@kiste|R/staunt', 'K@tor|R/staunt'),
        P('Nun hat der Dino den Orden.', 'wer was', 'dino+orden|K@hut', 'lama+orden|K@hut', 'dino+rose|K@hut')
    ], [
        E('a', 'Der Dino rast mit dem Orden los.', 'dino+orden/rast|K/staunt|R/staunt'), E('b', 'Du holst dem Dino Salat.', 'R+salat|dino+orden/froh'),
        E('c', 'Der Dino hat nun den Hut und den Orden.', 'dino^hut+orden|K/staunt')
    ]);
    C('kristall', 2, 'Der Kristall', '💎', 'H', 'a b d e f g h i j k l m n o p r s t u w z ß ä ö au ch dd dh ei eu ie tz', [
        P('In der Höhle leuchtet ein Kristall.', 'was wo', 'H:kristall.blau/leuchtet|R/staunt', 'H:stern/leuchtet|R/staunt', 'W:kristall.blau/leuchtet|R/staunt'),
        P('Der Kristall ist blau und sehr groß.', 'farbe wie', 'kristall.blau/gross|R', 'kristall.rot/gross|R', 'kristall.blau/klein|R'),
        P('Krakel will den Kristall haben.', 'wer was', 'K~kristall.blau|kristall.blau/gross', 'K~keks|kristall.blau/gross', 'P~kristall.blau|kristall.blau/gross'),
        P('Er zieht fest am Kristall.', 'tut', 'K/zieht|kristall.blau/gross', 'K/schlaeft|kristall.blau/gross', 'K/tanzt|kristall.blau/gross'),
        P('Da fällt Krakel auf den Po.', 'wer tut', 'K/faellt|kristall.blau/gross|R', 'K/jubelt|kristall.blau/gross|R', 'P/faellt|kristall.blau/gross|R'),
        K('Du und Piko lachen laut.', 'tut', 'K/faellt|R/lacht|P/lacht', 'K/faellt|R/traurig|P/traurig', 'K/faellt|R/schlaeft|P/schlaeft')
    ], [
        E('a', 'Der Kristall bleibt in der Höhle.', 'kristall.blau/leuchtet|K/sauer|R/froh'), E('b', 'Ihr zieht jetzt alle zusammen.', 'K/zieht|kristall.blau/gross|R/zieht'),
        E('c', 'Krakel bekommt einen kleinen Kristall.', 'K+kristall.blau/froh|kristall.blau/gross')
    ]);
    C('antenne', 2, 'Die Antenne', '📡', 'S', 'a d e f g h i j k l m n o p r s t u w z ö ü au ch ck dd dh ei eu ie pf st tz', [
        P('Auf der Station steht eine Antenne.', 'was wo', 'S:antenne|R', 'S:baum|R', 'H:antenne|R'),
        P('Krakel dreht die Antenne auf den Kopf.', 'wer tut', 'antenne/kopf|K/frech', 'antenne|K/frech', 'antenne/kopf|P/frech'),
        P('Jetzt hört Piko nur noch Musik.', 'wer tut', 'P/toent|antenne/kopf', 'P/schlaeft|antenne/kopf', 'K/toent|antenne/kopf'),
        P('Du kletterst auf die Leiter.', 'wer wo', 'R_leiter|antenne/kopf', 'R_kiste|antenne/kopf', 'P_leiter|antenne/kopf'),
        P('Mit dem Werkzeug drehst du sie zurück.', 'was', 'R+werkzeug|antenne', 'R+banane|antenne', 'R+besen|antenne')
    ], [
        E('a', 'Piko hört wieder den Funk.', 'P/froh|antenne|R/froh'), E('b', 'Krakel will auch Musik hören.', 'K/toent|antenne|P'), E('c', 'Ihr tanzt alle zur Musik.', 'R/tanzt|P/tanzt|K/tanzt')
    ]);
    C('sterne', 2, 'Drei Sterne', '⭐', 'T', 'a b d e f g h i j k l m n o r s t u w z ä ü au ch ck dd dh ei eu ng sch st tz', [
        P('Am Sternentor leuchten drei Sterne.', 'zahl', 'stern*3|R', 'stern*2|R', 'stern*4|R'),
        P('Krakel steckt einen Stern in den Sack.', 'wer was', 'stern*2|K+sack', 'stern*2|R+sack', 'stern*2|K+kiste'),
        P('Jetzt sind nur noch zwei Sterne da.', 'zahl', 'stern*2|K+sack/frech', 'stern*3|K+sack/frech', 'stern|K+sack/frech'),
        P('Du gibst Krakel dafür fünf Schrauben.', 'zahl was', 'R|schraube*5|K+sack', 'R|schraube*2|K+sack', 'R|keks*5|K+sack'),
        P('Krakel klettert hoch und hängt ihn auf.', 'wer wo', 'K_leiter+stern|stern*2', 'R_leiter+stern|stern*2', 'K+stern|stern*2')
    ], [
        E('a', 'Krakel zählt jetzt alle Schrauben.', 'K/froh|schraube*5|stern*3'), E('b', 'Ein Stern fällt herunter.', 'stern/faellt|K/staunt|R/staunt'), E('c', 'Ihr sucht noch mehr Sterne.', 'R+lupe|K+lupe|stern*3')
    ]);
    C('socke', 2, 'Die Socke', '🧦', 'W', 'a b d e f h i j k l m n o p r s t u w z ä ü au ch ck dd ei ie ng pf sch st tz', [
        P('Piko findet eine rote Socke.', 'farbe was', 'P+socke.rot|R', 'P+socke.blau|R', 'P+hut.rot|R'),
        P('Der Dino sucht schon lange seine Socke.', 'wer was tut', 'dino+lupe|P+socke.rot', 'lama+lupe|P+socke.rot', 'dino/schlaeft|P+socke.rot'),
        P('Krakel hat die andere Socke auf dem Kopf.', 'wer was', 'K^socke.rot|dino', 'K^hut.rot|dino', 'P^socke.rot|dino'),
        P('Der Dino bekommt beide Socken zurück.', 'zahl wer', 'dino+socke.rot*2|K', 'dino+socke.rot|K', 'lama+socke.rot*2|K')
    ], [
        E('a', 'Krakel will jetzt einen Hut haben.', 'K~hut|dino+socke.rot*2'), E('b', 'Der Dino wäscht seine Socken.', 'dino+socke.rot*2+seife'), E('c', 'Piko strickt eine dritte Socke.', 'P+socke.blau|dino+socke.rot*2')
    ]);

    /* ----- Stufe 3: zwei kurze Saetze je Feld oder eine Verneinung ----- */
    C('wach', 3, 'Krakel ist wach', '😴', 'H', 'a b d e f g h i j k l m n o p r s t u v w z ä ü au ch ck dd dh ei ie ng sch tz', [
        P('Es ist Nacht. Alle schlafen, nur Krakel nicht.', 'tut nicht', 'R/schlaeft|P/schlaeft|K/wach', 'R/schlaeft|P/schlaeft|K/schlaeft', 'R/schlaeft|P/wach|K/schlaeft'),
        P('Krakel zählt Kristalle. Es sind vier.', 'zahl', 'K|kristall.blau*4', 'K|kristall.blau*3', 'K|kristall.blau*5'),
        P('Das hilft nicht. Krakel ist nicht müde.', 'tut nicht', 'K/wach|kristall.blau*4', 'K/muede|kristall.blau*4', 'K/schlaeft|kristall.blau*4'),
        P('Piko wacht auf. Er singt Krakel ein Lied vor.', 'wer tut', 'P/toent|K/wach|R/schlaeft', 'P/schlaeft|K/wach|R/schlaeft', 'R/toent|K/wach|P/schlaeft'),
        P('Jetzt schläft Krakel. Aber Piko ist nicht mehr müde!', 'tut nicht', 'K/schlaeft|P/wach', 'K/schlaeft|P/schlaeft', 'K/wach|P/schlaeft')
    ], [
        E('a', 'Piko zählt jetzt selbst Kristalle.', 'P/wach|kristall.blau*4|K/schlaeft'), E('b', 'Piko weckt dich auf.', 'P/ruft|R/schlaeft|K/schlaeft'), E('c', 'Krakel schnarcht ganz laut.', 'K/schnarcht|P/wach')
    ]);
    C('kuchen', 3, 'Der Kuchen', '🍰', 'W', 'a b d e f g h i k l m n o p r s t u w ä au ch ck dd dh ei eu ie sch', [
        P('Du hast Geburtstag. Aber der Kuchen ist nicht da!', 'wer was nicht', 'R+ballon|teller', 'R+ballon|kuchen', 'K+ballon|teller'),
        P('Piko hat ihn nicht. Der Dino hat ihn auch nicht.', 'was nicht', 'P|dino', 'P+kuchen|dino', 'P|dino+kuchen'),
        P('Krakel leckt sich den Mund. Er war es!', 'wer tut', 'K/satt|R/staunt', 'K/traurig|R/staunt', 'dino/satt|R/staunt'),
        P('Krakel schämt sich. Er backt einen neuen Kuchen.', 'wer was', 'K+kuchen|R/froh', 'K+keks|R/froh', 'P+kuchen|R/froh'),
        P('Der neue Kuchen ist nicht braun. Er ist lila!', 'farbe nicht', 'kuchen.lila|K/froh', 'kuchen.braun|K/froh', 'kuchen.rosa|K/froh')
    ], [
        E('a', 'Du teilst den Kuchen mit allen.', 'R/froh|kuchen.lila|K/froh'), E('b', 'Der Kuchen schmeckt nach Schrauben.', 'R/staunt|kuchen.lila^schraube|K/lacht'),
        E('c', 'Krakel isst ihn wieder allein auf.', 'K/satt|teller|R/staunt')
    ]);
    C('schild', 3, 'Das Schild', '🧭', 'N', 'a b d e f g h i j k l m n o p r s t u w au ch dd dh ei eu ie pf sch sp st tz', [
        P('Am Nebelpfad fehlt das Schild. Du siehst keinen Weg.', 'was wo nicht', 'N:R/staunt', 'N:R/staunt|schild', 'W:R/staunt'),
        P('Piko leuchtet. Der Nebel geht trotzdem nicht weg.', 'wo tut nicht', 'N:P/leuchtet|R', 'W:P/leuchtet|R', 'N:P|R'),
        P('Da steht Krakel. Er hat das Schild unter dem Arm.', 'wer was', 'K+schild|R', 'K+besen|R', 'dino+schild|R'),
        P('Krakel rennt nicht weg. Er will mit dir spielen.', 'was tut nicht', 'K+schild+ball|R', 'K+schild/rast|R', 'K+schild/schlaeft|R'),
        P('Ihr spielt Ball. Dann stellt Krakel das Schild auf.', 'was', 'schild|K/froh|R+ball', 'schild|K/froh|R+trompete', 'baum|K/froh|R+ball')
    ], [
        E('a', 'Jetzt findet jeder den Weg.', 'schild|R/froh|P/froh'), E('b', 'Krakel malt noch ein Schild.', 'schild|K/malt|schild'), E('c', 'Morgen spielt ihr wieder Ball.', 'R+ball|K/froh')
    ]);
    C('wolke', 3, 'Die Wolke', '☁️', 'S', 'a b d e f g h i k l m n o p r s t u v w z ö au ch ck dd dh ei ie ng sch tz', [
        P('Krakel sitzt auf einer Wolke. Er kommt nicht mehr herunter.', 'wer wo nicht', 'K_wolke|R/staunt', 'K_kiste|R/staunt', 'P_wolke|R/staunt'),
        P('Du hast keine Leiter. Aber du hast ein Seil.', 'was nicht', 'R+seil|K_wolke', 'R+leiter|K_wolke', 'R|K_wolke'),
        P('Das Seil ist nicht lang genug. Piko fliegt hoch.', 'wer tut nicht', 'P/fliegt|R+seil|K_wolke', 'P|R+seil|K_wolke', 'dino/fliegt|R+seil|K_wolke'),
        P('Piko zieht fest. Aber Krakel ist viel zu schwer.', 'wer tut', 'P/zieht|K_wolke', 'P/schlaeft|K_wolke', 'P/zieht|dino_wolke'),
        P('Da regnet die Wolke. Krakel rutscht nass herunter.', 'wer tut', 'wolke/regnet|K/nass', 'wolke|K', 'wolke/regnet|R/nass')
    ], [
        E('a', 'Krakel will sofort noch einmal rutschen.', 'K_wolke/froh|R/staunt'), E('b', 'Piko lacht, bis er Schluckauf hat.', 'P/lacht|K/nass'), E('c', 'Krakel ist nicht böse. Er lacht mit.', 'K/lacht|P/lacht|R/lacht')
    ]);
    C('ufo', 3, 'Kein Ufo', '🛸', 'T', 'a b d e f g h i k l m n o p r s t u v w z ü au ch ck dd dh ei ie ng sch st', [
        P('Am Tor blinkt etwas. Es ist kein Stern.', 'was tut nicht', 'licht/leuchtet|R/staunt', 'stern/leuchtet|R/staunt', 'licht|R/staunt'),
        P('Es ist auch kein Ufo. Es ist eine Dose!', 'was nicht', 'dose/leuchtet|R/staunt', 'ufo/leuchtet|R/staunt', 'kiste/leuchtet|R/staunt'),
        P('In der Dose ist kein Keks. Nur ein Zettel liegt darin.', 'was nicht', 'dose^zettel|R', 'dose^keks|R', 'dose|R'),
        P('Auf dem Zettel steht kein Wort. Da ist nur ein Bild von Krakel.', 'wer nicht', 'bild~K|R/staunt', 'bild~dino|R/staunt', 'bild~P|R/staunt'),
        P('Krakel hat dich reingelegt. Er steht im Tor und lacht.', 'wo tut', 'K@tor/lacht|R', 'K@kiste/lacht|R', 'K@tor/schlaeft|R')
    ], [
        E('a', 'Du malst ein Bild von dir dazu.', 'bild~R|R/malt'), E('b', 'Du schickst die Dose zurück ins All.', 'dose/fliegt|R/froh'), E('c', 'Du versteckst die Dose für Piko.', 'R+dose/frech|P/schlaeft')
    ]);
    C('farbe', 3, 'Nicht rot!', '🎨', 'W', 'a b d e f g h i j k l m n o p r s t u w z ü au ch dd dh ei eu ie ng sch tz', [
        P('Dein Helm soll neu werden. Er soll nicht rot sein.', 'farbe was nicht', 'R|helm.blau', 'R|helm.rot', 'R|hut.blau'),
        P('Krakel bringt gelbe Farbe. Aber du magst kein Gelb.', 'farbe tut nicht', 'K+farbe.gelb|R/sauer', 'K+farbe.gelb|R/froh', 'K+farbe.lila|R/sauer'),
        P('Piko mischt Blau und Gelb. Das wird Grün!', 'farbe', 'farbe.blau|farbe.gelb|P+farbe.gruen', 'farbe.blau|farbe.gelb|P+farbe.lila', 'farbe.rot|farbe.gelb|P+farbe.gruen'),
        P('Dein Helm ist jetzt grün. Krakel will keinen grünen Helm.', 'farbe was tut nicht', 'R^helm.gruen|K/sauer', 'R^helm.gruen|K^helm.gruen', 'R^helm.gelb|K/sauer'),
        P('Er will keinen Helm. Er will einen rosa Hut.', 'farbe was nicht', 'R^helm.gruen|K^hut.rosa', 'R^helm.gruen|K^hut.gruen', 'R^helm.gruen|K^helm.rosa')
    ], [
        E('a', 'Jetzt will Piko auch einen Hut.', 'P~hut|K^hut.rosa'), E('b', 'Krakel malt die ganze Werkstatt rosa.', 'K/malt|tor.rosa|kiste.rosa'), E('c', 'Ihr macht eine Modenschau.', 'R^helm.gruen/tanzt|K^hut.rosa/tanzt|P/toent')
    ]);

    /* ----- Frueh lesbar: Comics fuer wenige Buchstaben -----
       Krakel, Piko und "Roboter" brauchen Zeichen, die spaet kommen (k, p, b). Darum heisst der kleine gruene Krakel hier "Momo". Er steht bei seinem
       ersten Satz auf ALLEN Bildern des Feldes, oder die anderen Figuren daneben sind lesbare Woerter (Oma, Lama, Dino) – so ist klar, wer Momo ist. */
    /* Buchstabenheft 1: a m o i l u e s f. Noch kein "ist", noch kein "der" – darum nur kurze Zurufe */
    C('losoma', 1, 'Los, Oma!', '🛵', 'N', 'a e f i l m o s', [
        P('Oma am Mofa.', 'wer', 'oma/froh|mofa', 'K.gruen/froh|mofa', 'lama/froh|mofa'),
        P('Momo im Sofa.', 'wo', 'oma_mofa|K.gruen_sofa', 'oma_mofa|K.gruen_kiste', 'oma_mofa|K.gruen@nest'),
        P('Los, Oma, los!', 'tut', 'K.gruen/ruft|oma_mofa/rast', 'K.gruen/ruft|oma_mofa/schlaeft', 'K.gruen/ruft|oma_mofa/faellt'),
        P('Oma im See!', 'wer', 'L:oma@wellen|K.gruen/staunt', 'L:lama@wellen|K.gruen/staunt', 'L:esel@wellen|K.gruen/staunt')
    ], [
        E('a', 'Momo am Mofa.', 'K.gruen/froh|mofa'), E('b', 'Lama im See.', 'L:lama@wellen/froh|oma/staunt'), E('c', 'Oma im Sofa.', 'oma_sofa/froh|K.gruen/lacht')
    ]);
    C('amsee', 1, 'Am See', '🏖️', 'L', 'a e f i l m o s u', [
        P('Momo am See.', 'wo', 'L:K.gruen/froh', 'W:K.gruen/froh', 'H:K.gruen/froh'),
        P('Limo am See.', 'was', 'limo|K.gruen/froh', 'melone|K.gruen/froh', 'tee|K.gruen/froh'),
        P('Esel im See!', 'wer', 'esel@wellen|K.gruen/staunt', 'oma@wellen|K.gruen/staunt', 'lama@wellen|K.gruen/staunt'),
        P('Momo lila!', 'farbe', 'K.lila/staunt|esel/lacht', 'K.gelb/staunt|esel/lacht', 'K.rosa/staunt|esel/lacht')
    ], [
        E('a', 'Esel am Sofa.', 'sofa|esel/froh'), E('b', 'Oma im See.', 'oma@wellen/froh|K.lila/lacht'), E('c', 'Momo im Ufo.', 'K.lila_ufo/froh|esel/staunt')
    ]);
    C('omassofa', 1, 'Omas Sofa', '🛋️', 'W', 'a e f i l m o s u', [
        P('Lama am Sofa.', 'wer', 'lama/frech|sofa', 'oma/frech|sofa', 'K.gruen/frech|sofa'),
        P('Omas Sofa lila!', 'farbe', 'lama/malt|sofa.lila', 'lama/malt|sofa.rot', 'lama/malt|sofa.gelb'),
        P('Oma am Ufo.', 'was', 'oma/sauer|ufo', 'oma/sauer|mofa', 'oma/sauer|leiter'),
        P('Lama, los, los!', 'tut', 'lama/rennt|oma/ruft', 'lama/schlaeft|oma/ruft', 'lama/turnt|oma/ruft')
    ], [
        E('a', 'Lama im Ufo.', 'lama_ufo/froh|oma/staunt'), E('b', 'Momo am Sofa.', 'K.gruen/froh|sofa.lila'), E('c', 'Lama lila, Oma lila!', 'lama/froh|farbe.lila|oma/lacht')
    ]);
    /* Buchstabenheft 2 bis T: dazu n w r t */
    C('nurmomo', 1, 'Wo ist Momo?', '🔎', 'N', 'a e i l m n o r s t u w f', [
        P('Oma ruft: Momo!', 'tut', 'oma/ruft', 'oma/schlaeft', 'oma/malt'),
        P('Momo ist im Nest.', 'wo', 'K.gruen@nest/leise', 'K.gruen@kiste/leise', 'K.gruen@wanne/leise'),
        P('Am Nest ist nun Esel Emil.', 'wer', 'K.gruen@nest|esel/staunt', 'K.gruen@nest|ente/staunt', 'K.gruen@nest|lama/staunt'),
        P('Momo rast los.', 'tut', 'K.gruen/rast|esel', 'K.gruen/schlaeft|esel', 'K.gruen/turnt|esel')
    ], [
        E('a', 'Nun ist Oma im Nest.', 'oma@nest/froh|K.gruen/staunt'), E('b', 'Emil ruft: Oma, Oma!', 'esel/ruft|oma/froh|K.gruen/rast'), E('c', 'Momo ist nun im See.', 'L:K.gruen@wellen/froh|oma/staunt')
    ]);
    C('emil', 2, 'Emil im Ufo', '🛸', 'M', 'a e f i l m n o r s t u', [
        P('Im Ufo ist nur Momo.', 'wer', 'K.gruen_ufo/froh', 'oma_ufo/froh', 'lama_ufo/froh'),
        P('Nun ist Elefant Emil im Ufo.', 'wer', 'elefant_ufo|K.gruen/staunt', 'ente_ufo|K.gruen/staunt', 'esel_ufo|K.gruen/staunt'),
        P('Momo ruft: Emil, runter!', 'tut', 'K.gruen/ruft|elefant_ufo', 'K.gruen/schlaeft|elefant_ufo', 'K.gruen/malt|elefant_ufo'),
        P('Emil turnt nur am Ufo.', 'tut', 'ufo|elefant/turnt', 'ufo|elefant/schlaeft', 'ufo|elefant/ruft')
    ], [
        E('a', 'Momo turnt mit Emil.', 'K.gruen/turnt|elefant/turnt'), E('b', 'Oma ruft Emil. Emil rast los.', 'oma/ruft|elefant/rennt'), E('c', 'Momo malt Emil. Emil ist nun rosa.', 'K.gruen/malt|elefant+farbe.rosa')
    ]);
    C('momorot', 1, 'Momo ist rot', '🍅', 'W', 'a e f i l m n o r s t u w', [
        P('Oma ist am Salat.', 'was', 'oma/froh|salat', 'oma/froh|tee', 'oma/froh|melone'),
        P('Momo wirft Tomaten.', 'was', 'K.gruen+tomate/frech|oma/staunt', 'K.gruen+melone/frech|oma/staunt', 'K.gruen+rose/frech|oma/staunt'),
        P('Nun wirft Oma.', 'wer was', 'oma+tomate/frech|K.gruen/staunt', 'lama+tomate/frech|K.gruen/staunt', 'dino+tomate/frech|K.gruen/staunt'),
        P('Momo ist nun rot.', 'farbe', 'K.rot/staunt|oma/lacht', 'K.gelb/staunt|oma/lacht', 'K.lila/staunt|oma/lacht')
    ], [
        E('a', 'Momo ist mit Oma im See.', 'L:K.rot@wellen/froh|oma@wellen/froh'), E('b', 'Omas Lama wirft mit.', 'lama+tomate/frech|oma/lacht|K.rot/lacht'), E('c', 'Oma malt Momo lila.', 'oma/malt|K.lila/froh')
    ]);
    C('ulf', 2, 'Wurm Ulf', '🪱', 'W', 'a e f i l m n o r s t u w', [
        P('In Omas Salat ist Wurm Ulf.', 'wer', 'salat^wurm|oma/staunt', 'salat^ente|oma/staunt', 'salat^maus|oma/staunt'),
        P('Oma wirft Salat.', 'was', 'oma+salat/sauer|wurm', 'oma+tomate/sauer|wurm', 'oma+rose/sauer|wurm'),
        P('Nun ist Ulf in Omas Tee.', 'was', 'tasse^wurm/froh|oma/sauer', 'nest^wurm/froh|oma/sauer', 'kiste^wurm/froh|oma/sauer'),
        P('Ulf malt Oma.', 'tut', 'wurm/malt|bild~oma|oma/staunt', 'wurm/schlaeft|bild~oma|oma/staunt', 'wurm/ruft|bild~oma|oma/staunt')
    ], [
        E('a', 'Nun ist Ulf Omas Wurm.', 'oma+herz/froh|wurm/froh'), E('b', 'Ulf ist mit Oma im See.', 'L:wurm@wellen/froh|oma@wellen/froh'), E('c', 'Ulf turnt am Salat.', 'wurm/turnt|salat|oma/lacht')
    ]);
    C('werist', 2, 'Wer ist Erster?', '🏅', 'N', 'a e f i l m n o r s t u w', [
        P('Oma ist mit Mofa am Tor.', 'was wo', 'oma_mofa|tor', 'oma_ufo|tor', 'oma_sofa|tor'),
        P('Omas Lama rast im Ufo los.', 'wo', 'lama_ufo/rast', 'lama_mofa/rast', 'lama_sofa/rast'),
        P('Esel Emil turnt nur.', 'tut', 'esel/turnt|tor', 'esel/rennt|tor', 'esel/schlaeft|tor'),
        P('Momo rast mit Omas Sofa los.', 'wo', 'K.gruen_sofa/rast', 'K.gruen_mofa/rast', 'K.gruen_ufo/rast'),
        P('Momo ist Erster!', 'wer', 'K.gruen+orden/jubelt|oma/staunt', 'esel+orden/jubelt|oma/staunt', 'lama+orden/jubelt|oma/staunt')
    ], [
        E('a', 'Nun turnt Momo mit Emil.', 'K.gruen/turnt|esel/turnt'), E('b', 'Omas Lama rast in unseren See.', 'L:lama@wellen/staunt|oma/lacht'), E('c', 'Oma malt Momos Sofa rosa.', 'oma/malt|sofa.rosa|K.gruen/froh')
    ]);
    /* Buchstabenheft 2 bis D: dazu au p ei d */
    C('lauter', 2, 'Laut, lauter!', '🎺', 'W', 'a d e f i l m n o p r s t u w au', [
        P('Opa ist laut.', 'tut', 'opa/toent|K.gruen/staunt', 'opa/schlaeft|K.gruen/staunt', 'opa/malt|K.gruen/staunt'),
        P('Der Dino ist lauter.', 'tut', 'opa/staunt|dino/toent', 'opa/staunt|dino/schlaeft', 'opa/staunt|dino/malt'),
        P('Da pupst Omas Lama laut.', 'wer tut', 'lama/pupst|dino/staunt', 'lama/malt|dino/staunt', 'oma/pupst|dino/staunt'),
        P('Der Dino rast raus.', 'tut', 'N:dino/rennt|lama/froh', 'N:dino/schlaeft|lama/froh', 'N:dino/turnt|lama/froh')
    ], [
        E('a', 'Momo pupst nun mit.', 'K.gruen/pupst|lama/pupst'), E('b', 'Der Dino malt das Lama.', 'dino/malt|bild~lama'), E('c', 'Opa ist nun leise.', 'opa/leise|lama/schlaeft')
    ]);
    C('sofaelefant', 2, 'Der Elefant im Sofa', '🐘', 'W', 'a d e f i l m n o r s t u w ei', [
        P('Ein Elefant ist im Sofa.', 'wer', 'elefant_sofa/froh|oma/staunt', 'ente_sofa/froh|oma/staunt', 'maus_sofa/froh|oma/staunt'),
        P('Oma wirft ein Ei.', 'was', 'oma+ei/sauer|elefant/staunt', 'oma+tomate/sauer|elefant/staunt', 'oma+rose/sauer|elefant/staunt'),
        P('Der Elefant weint.', 'tut', 'elefant/traurig|oma/staunt', 'elefant/froh|oma/staunt', 'elefant/schlaeft|oma/staunt'),
        P('Da malt Oma drei Rosen.', 'zahl', 'oma/malt|rose*3', 'oma/malt|rose*2', 'oma/malt|rose*5')
    ], [
        E('a', 'Der Elefant malt mit.', 'elefant/malt|oma/malt'), E('b', 'Oma reitet los.', 'oma_elefant/froh'), E('c', 'Nun ist das Sofa rosa.', 'sofa.rosa|oma/froh|elefant/froh')
    ]);
    C('piratin', 2, 'Piratin Oma', '🏝️', 'A', 'a d e f i l m n o p r s t u w au ei', [
        P('Oma ist nun Piratin.', 'wer', 'oma^piratenhut@dose/froh', 'opa^piratenhut@dose/froh', 'lama^piratenhut@dose/froh'),
        P('Da ist eine Insel.', 'was', 'oma^piratenhut@dose|insel', 'oma^piratenhut@dose|ufo', 'oma^piratenhut@dose|mond'),
        P('Auf der Insel ist ein Esel.', 'wer', 'insel^esel', 'insel^wolf', 'insel^ente'),
        P('Er wirft mit Melonen.', 'was', 'esel+melone/frech|oma^piratenhut/staunt', 'esel+tomate/frech|oma^piratenhut/staunt', 'esel+rose/frech|oma^piratenhut/staunt')
    ], [
        E('a', 'Nun ist der Esel Pirat.', 'esel^piratenhut@dose/froh|oma/staunt'), E('b', 'Oma wirft mit Tomaten.', 'oma^piratenhut+tomate/frech|esel/staunt'), E('c', 'Der Esel reist mit Oma weiter.', 'esel@dose/froh|oma^piratenhut@dose/froh')
    ]);
    /* mit m a l o i e s n t */
    C('lila', 1, 'Lila', '🎨', 'W', 'a e i l m n o s t', [
        P('Momo malt.', 'tut', 'K.gruen/malt', 'K.gruen/turnt', 'K.gruen/schlaeft'),
        P('Omas Mantel ist lila.', 'farbe', 'oma/staunt|mantel.lila', 'oma/staunt|mantel.rot', 'oma/staunt|mantel.gelb'),
        P('Omas Tomate ist lila.', 'farbe was', 'K.gruen/frech|farbtomate.lila', 'K.gruen/frech|farbtomate.rot', 'K.gruen/frech|mantel.lila'),
        P('Momo ist lila.', 'farbe', 'K.lila/staunt|R/lacht', 'K.gelb/staunt|R/lacht', 'K.gruen/staunt|R/lacht'),
        P('Oma malt mit.', 'wer tut', 'K.lila/froh|oma/malt', 'K.lila/froh|oma/schlaeft', 'K.lila/froh|lama/malt')
    ], [
        E('a', 'Momo malt Omas Nase lila.', 'K.lila/malt|oma/staunt'), E('b', 'Omas Lama malt mit.', 'lama/malt|K.lila/froh|oma/malt'), E('c', 'Momo malt Tomaten lila.', 'K.lila/malt|farbtomate.lila*3')
    ]);
    C('tee', 1, 'Tee am See', '🍵', 'L', 'a e i l m o s t', [
        P('Momo ist am See.', 'wo', 'L:K.gruen', 'W:K.gruen', 'H:K.gruen'),
        P('Oma ist im See.', 'wer', 'oma@wellen|K.gruen/froh', 'lama@wellen|K.gruen/froh', 'dino@wellen|K.gruen/froh'),
        P('Im Tee ist Salat.', 'was', 'tasse^salat|K.gruen/frech', 'tasse^tomate|K.gruen/frech', 'tasse^melone|K.gruen/frech'),
        P('Im Tee ist Momo.', 'wer', 'K.gruen@tasse|oma/staunt|R/lacht', 'lama@tasse|oma/staunt|R/lacht', 'dino@tasse|oma/staunt|R/lacht')
    ], [
        E('a', 'Oma ist mit im Tee.', 'K.gruen@tasse|oma@tasse/froh'), E('b', 'Im Tee ist Omas Lama.', 'lama@tasse|oma/staunt'), E('c', 'Momo malt Oma im Tee.', 'K.gruen/malt|oma@tasse/froh')
    ]);
    C('lamalos', 1, 'Omas Lama', '🦙', 'L', 'a e i l m n o s t', [
        P('Omas Lama ist los!', 'wer tut', 'N:lama/rennt|oma/ruft', 'N:lama/schlaeft|oma/ruft', 'N:dino/rennt|oma/ruft'),
        P('Es ist am See.', 'wo', 'L:lama/froh', 'H:lama/froh', 'S:lama/froh'),
        P('Momo malt Salat.', 'was', 'K.gruen/malt|bild~salat', 'K.gruen/malt|bild~tomate', 'K.gruen/malt|bild~melone'),
        P('Am Salat ist Oma.', 'wer', 'oma/froh|bild~salat|K.gruen/staunt', 'lama/froh|bild~salat|K.gruen/staunt', 'dino/froh|bild~salat|K.gruen/staunt')
    ], [
        E('a', 'Omas Lama ist am Salat.', 'lama/froh|bild~salat|oma/froh'), E('b', 'Omas Lama ist im See.', 'lama@wellen/froh|oma/ruft'), E('c', 'Oma malt Melonen.', 'oma/malt|melone*2|K.gruen/staunt')
    ]);
    C('nest', 2, 'Im Nest', '🪶', 'N', 'a e i l m n o s t', [
        P('Momo ist mit Tee im Nest.', 'was wo', 'K.gruen@nest+tee', 'K.gruen@nest+limo', 'K.gruen@kiste+tee'),
        P('Am Nest ist Oma mit Salat.', 'wer was', 'K.gruen@nest|oma+salat', 'K.gruen@nest|oma+tomate', 'K.gruen@nest|lama+salat'),
        P('Mist, Oma ist im Nest!', 'wer wo', 'oma@nest|K.gruen/sauer', 'lama@nest|K.gruen/sauer', 'oma@kiste|K.gruen/sauer'),
        P('Im Nest ist Omas Lama mit Limo.', 'wer was', 'lama@nest+limo|K.gruen/sauer|oma/lacht', 'lama@nest+melone|K.gruen/sauer|oma/lacht', 'dino@nest+limo|K.gruen/sauer|oma/lacht')
    ], [
        E('a', 'Am Nest ist Ente Mona.', 'lama@nest/staunt|ente/sauer'), E('b', 'Momo malt Oma im Nest.', 'K.gruen/malt|oma@nest/froh'), E('c', 'Momo ist mit Oma im See.', 'L:K.gruen@wellen/froh|oma@wellen/froh')
    ]);
    /* dazu r u p d h ei */
    C('pups', 1, 'Der Pups', '💨', 'H', 'a d e h i l m n o p r s t u', [
        P('Der Dino pupst.', 'wer tut', 'dino/pupst|R', 'dino/schlaeft|R', 'lama/pupst|R'),
        P('Momo plumpst um.', 'tut', 'dino|K.gruen/faellt', 'dino|K.gruen/jubelt', 'dino|K.gruen/schlaeft'),
        P('Oma holt den Helm.', 'wer was', 'dino|oma^helm', 'dino|oma^hut', 'dino|lama^helm'),
        P('Nun pupst Opa.', 'wer', 'opa/pupst|R/lacht', 'oma/pupst|R/lacht', 'lama/pupst|R/lacht')
    ], [
        E('a', 'Du pupst mit.', 'R/pupst|dino/lacht'), E('b', 'Oma pupst in den Hut.', 'hut|oma/pupst|opa/staunt'), E('c', 'Nun pupst das Radio.', 'radio/pupst|K.gruen/lacht')
    ]);
    C('rothut', 1, 'Der rote Hut', '🎩', 'W', 'a d e h i l m n o r s t u ei', [
        P('Da ist ein Hut.', 'was', 'R|hut.rot', 'R|helm.rot', 'R|kiste.rot'),
        P('Der Hut rast los.', 'was tut', 'hut.rot/rast|R/staunt', 'hut.rot/schlaeft|R/staunt', 'helm.rot/rast|R/staunt'),
        P('Du rast hinterher.', 'wer tut', 'hut.rot/rast|R/rast', 'hut.rot/rast|R/schlaeft', 'hut.rot/rast|oma/rast'),
        P('Der Hut hustet.', 'was tut', 'hut.rot/hustet|R/staunt', 'hut.rot/toent|R/staunt', 'helm.rot/hustet|R/staunt'),
        P('Momo ist im Hut.', 'wer', 'K.gruen@hut.rot|R/lacht', 'dino@hut.rot|R/lacht', 'lama@hut.rot|R/lacht')
    ], [
        E('a', 'Nun hat Oma den Hut.', 'oma^hut.rot/froh|K.gruen/staunt'), E('b', 'Du rast mit Momo los.', 'R/rast|K.gruen^hut.rot/rast'), E('c', 'Nun hustet der Helm.', 'helm.gelb/hustet|K.gruen/staunt|R/staunt')
    ]);
    C('ei', 1, 'Das Ei', '🥚', 'N', 'a d e h i m n o p r s t u ei', [
        P('Da ist ein Ei.', 'was', 'R|ei.lila', 'R|ball.lila', 'R|hut.lila'),
        P('Der Dino hat es.', 'wer was', 'dino+ei.lila|R', 'lama+ei.lila|R', 'dino+ball.lila|R'),
        P('Das Ei hopst.', 'tut', 'dino/staunt|ei.lila/hopst', 'dino/staunt|ei.lila/schlaeft', 'dino/staunt|ei.lila/hin'),
        P('Im Ei ist Oma!', 'wer', 'dino/staunt|oma@schale.lila', 'dino/staunt|lama@schale.lila', 'dino/staunt|ente@schale.lila')
    ], [
        E('a', 'Oma hopst mit dem Ei.', 'oma/hopst|ei.lila/hopst'), E('b', 'Nun ist Momo im Ei.', 'K.gruen@schale.lila/froh|oma/lacht'), E('c', 'Oma hat drei Eier.', 'oma/froh|ei.lila*3')
    ]);
    C('pirat', 2, 'Pirat Momo', '🏝️', 'L', 'a d e h i l m n o p r s t u ei', [
        P('Momo ist nun ein Pirat.', 'was', 'K.gruen^piratenhut', 'K.gruen^helm', 'K.gruen^hut.rosa'),
        P('Er rudert in einer Dose los.', 'wo', 'A:K.gruen^piratenhut@dose/rast', 'A:K.gruen^piratenhut@kiste/rast', 'A:K.gruen^piratenhut@hut.rot/rast'),
        P('Da ist eine Insel mit einer Palme.', 'was', 'A:K.gruen^piratenhut@dose|insel^palme', 'A:K.gruen^piratenhut@dose|insel^antenne', 'A:K.gruen^piratenhut@dose|insel^radio'),
        P('An der Palme ist eine Truhe.', 'was', 'K.gruen^piratenhut|palme|truhe', 'K.gruen^piratenhut|palme|sack', 'K.gruen^piratenhut|palme|radio'),
        P('In der Truhe ist nur eine Hose.', 'was', 'K.gruen^piratenhut/staunt|truheauf^hose.rot', 'K.gruen^piratenhut/staunt|truheauf^rose', 'K.gruen^piratenhut/staunt|truheauf^melone')
    ], [
        E('a', 'Momo hat nun eine Hose als Hut.', 'K.gruen^hose.rot/froh|truheauf'), E('b', 'Das ist Opas rote Hose!', 'opa/ruft|K.gruen^piratenhut+hose.rot'), E('c', 'Du teilst Opas Hose mit Momo.', 'R+hose.rot/froh|K.gruen^piratenhut/froh')
    ]);
    C('rosamond', 2, 'Der rosa Mond', '🌝', 'T', 'a d e h i l m n o p r s t u ei', [
        P('Der Mond ist nun rosa.', 'farbe', 'R/staunt|vollmond.rosa', 'R/staunt|vollmond.lila', 'R/staunt|vollmond.gelb'),
        P('Da ist Momo mit dem Pinsel.', 'wer was', 'K.gruen+pinsel|vollmond.rosa', 'K.gruen+besen|vollmond.rosa', 'dino+pinsel|vollmond.rosa'),
        P('Nun hat der Mond einen Hut.', 'was', 'K.gruen/froh|vollmond.rosa^hut.rot', 'K.gruen/froh|vollmond.rosa^helm.rot', 'K.gruen/froh|vollmond.rosa^rose'),
        P('Da hustet der Mond, und Momo plumpst um.', 'wer tut', 'K.gruen/faellt|vollmond.rosa^hut.rot/hustet', 'K.gruen/faellt|vollmond.rosa^hut.rot/schlaeft', 'oma/faellt|vollmond.rosa^hut.rot/hustet')
    ], [
        E('a', 'Der Mond malt Momo rosa.', 'vollmond.rosa+pinsel/froh|K.rosa/staunt'), E('b', 'Du malst den Mond nun lila.', 'R/malt|vollmond.lila'), E('c', 'Momo holt dem Mond einen Tee.', 'K.gruen+tee|vollmond.rosa/froh')
    ]);
    C('husten', 2, 'Der Dino hustet', '🦖', 'H', 'a d e h i l m n o p r s t u ei', [
        P('Der Dino hustet und hustet.', 'wer tut', 'dino/hustet|R', 'lama/hustet|R', 'dino/schlaeft|R'),
        P('Oma holt Tee und eine Melone.', 'was', 'dino|oma+tee+melone', 'dino|oma+limo+melone', 'dino|oma+tee+tomate'),
        P('Da tutet es im Dino!', 'tut', 'dino/toent|oma/staunt', 'dino/schlaeft|oma/staunt', 'dino/froh|oma/staunt'),
        P('Nun landet eine Trompete in Omas Hut.', 'was', 'dino/froh|hut^trompete|oma/staunt', 'dino/froh|hut^radio|oma/staunt', 'dino/froh|hut^melone|oma/staunt')
    ], [
        E('a', 'Momo rast mit der Trompete los.', 'K.gruen+trompete/rast|dino/froh'), E('b', 'Der Dino tutet nun mit der Nase.', 'dino/toent|oma/lacht'), E('c', 'Nun hat Oma Husten.', 'oma/hustet|dino/staunt')
    ]);
    C('rate', 3, 'Rate mal!', '🎁', 'W', 'a d e h i l m n o p r s t u ei', [
        P('Es ist rot und rund. Momo hat es im Hut.', 'was', 'K.gruen/frech|hut.blau^tomate', 'K.gruen/frech|hut.blau^banane', 'K.gruen/frech|hut.blau^salat'),
        P('Es ist rund und lila. Der Dino hat es.', 'farbe was', 'dino+ball.lila|R/idee', 'dino+ball.rot|R/idee', 'dino+hut.lila|R/idee'),
        P('Es tutet. Oma hat es am Mund.', 'was', 'oma+trompete|R/idee', 'oma+tee|R/idee', 'oma+rose|R/idee'),
        P('Nun rate du! Es ist im Tor und pupst.', 'wo tut', 'K.gruen@tor/pupst|R/idee', 'K.gruen@tor/schlaeft|R/idee', 'K.gruen@kiste/pupst|R/idee')
    ], [
        E('a', 'Nein, da pupst nur das Radio.', 'radio/pupst|K.gruen/lacht'), E('b', 'Es ist Momo! Nun ist er rot.', 'K.rot/staunt|R/lacht'), E('c', 'Nun pupst das Tor!', 'tor/pupst|K.gruen/staunt|R/staunt')
    ]);
    C('pilot', 3, 'Pilot Lama', '🌙', 'S', 'a d e h i l m n o p r s t u ei', [
        P('Das Lama ist Pilot. Es hat einen roten Helm.', 'farbe was', 'lama^helm.rot|R', 'lama^helm.lila|R', 'lama^hut.rot|R'),
        P('Es rast los. Momo hat Tee und Salat mit.', 'was', 'lama^helm.rot/rast|K.gruen+tee+salat', 'lama^helm.rot/rast|K.gruen+limo+salat', 'lama^helm.rot/rast|K.gruen+tee+tomate'),
        P('Ist das der Mond? Nein, es ist eine Melone!', 'was', 'T:lama^helm.rot/staunt|melonenmond', 'T:lama^helm.rot/staunt|mond', 'T:lama^helm.rot/staunt|ufo'),
        P('Nun landet das Lama. Plumps, es ist in der Melone!', 'wer wo', 'T:lama^helm.rot@melone|K.gruen/lacht', 'T:lama^helm.rot@kiste|K.gruen/lacht', 'T:dino^helm.rot@melone|K.gruen/lacht')
    ], [
        E('a', 'Nun ist Momo der Pilot.', 'K.gruen^helm.rot/rast|lama/staunt'), E('b', 'Das Lama hat eine Melone als Helm.', 'lama^melone/froh|K.gruen/staunt'), E('c', 'Oma holt das Lama heim.', 'oma/froh|lama^helm.rot/traurig')
    ]);
    /* dazu f w b ie ch au und doppelte Mitlaute */
    C('ballon', 1, 'Der Ballon', '🎈', 'N', 'a b d e h i l m n o p r s t u w au ch dd ei', [
        P('Oma holt einen Ballon.', 'wer was', 'oma+ballon|R', 'oma+melone|R', 'opa+ballon|R'),
        P('Oma hebt ab!', 'wer tut', 'oma+ballon/schwebt|R/staunt', 'oma+ballon/schlaeft|R/staunt', 'lama+ballon/schwebt|R/staunt'),
        P('Da ist eine Ente.', 'wer', 'oma+ballon/schwebt|ente', 'oma+ballon/schwebt|hund', 'oma+ballon/schwebt|maus'),
        P('Der Ballon ist hin.', 'was tut', 'ballon/hin|ente/frech', 'ballon/leuchtet|ente/frech', 'radio/hin|ente/frech'),
        P('Oma landet im Salat.', 'wo', 'oma@schuessel|ente/lacht', 'oma@kiste|ente/lacht', 'oma@nest|ente/lacht')
    ], [
        E('a', 'Oma will noch mal!', 'oma~ballon/froh|R/lacht'), E('b', 'Nun hebt Opa ab.', 'opa+ballon/schwebt|oma/winkt'), E('c', 'Momo lacht laut mit.', 'K.gruen/lacht|ente/lacht')
    ]);
    C('sofa', 1, 'Das Sofa', '🛋️', 'W', 'a b d e f h i l m n o r s t u au ch dd ei ie', [
        P('Das Sofa lacht.', 'was tut', 'sofa/lacht|R/staunt', 'sofa/schlaeft|R/staunt', 'radio/lacht|R/staunt'),
        P('Nun rennt es los.', 'tut', 'sofa/rast|R/staunt', 'sofa/hin|R/staunt', 'sofa/schlaeft|R/staunt'),
        P('Alle rennen hinterher.', 'tut', 'K.gruen/rast|P/rast|R/rast', 'K.gruen/tanzt|P/tanzt|R/tanzt', 'K.gruen/schlaeft|P/schlaeft|R/schlaeft'),
        P('Eine Maus hebt es!', 'wo', 'sofa_maus|R/staunt', 'sofa_ente|R/staunt', 'sofa_hund|R/staunt')
    ], [
        E('a', 'Die Maus hebt auch dich.', 'R_maus/staunt|K.gruen/lacht'), E('b', 'Nun hebt Momo die Maus.', 'maus_K.gruen/froh|R/lacht'), E('c', 'Das Sofa rennt mit Oma.', 'oma_sofa/rast|R/staunt')
    ]);
    C('suppe', 2, 'Rote Suppe', '🍲', 'W', 'a b d e f h i l m n o p r s t u w au ch dd ei', [
        P('In der Wanne ist rote Suppe.', 'farbe was', 'wanne.rot|R/staunt', 'wanne.blau|R/staunt', 'farbe.rot|R/staunt'),
        P('Momo wirft drei Tomaten hinein.', 'zahl was', 'wanne.rot^tomate*3|K.gruen', 'wanne.rot^tomate*2|K.gruen', 'wanne.rot^banane*3|K.gruen'),
        P('Da taucht in der Suppe ein Wal auf.', 'wer', 'wal@wanne.rot|K.gruen/staunt', 'ente@wanne.rot|K.gruen/staunt', 'dino@wanne.rot|K.gruen/staunt'),
        P('Der Wal hat eine Tomate als Hut.', 'was', 'wal^tomate@wanne.rot|K.gruen/lacht', 'wal^banane@wanne.rot|K.gruen/lacht', 'wal^hut@wanne.rot|K.gruen/lacht'),
        P('Der Wal pustet, und alle werden nass.', 'tut', 'K.gruen/nass|wal@wanne.rot|R/nass', 'K.gruen/froh|wal@wanne.rot|R/froh', 'K.gruen/schlaeft|wal@wanne.rot|R/schlaeft')
    ], [
        E('a', 'Der Dino badet mit dem Wal.', 'dino@wanne.rot/froh|wal@wanne.rot/froh'), E('b', 'Momo will auf dem Wal reiten.', 'K.gruen_wal/froh|R/lacht'), E('c', 'Oma holt einen Teller und isst mit.', 'oma+teller/froh|wal@wanne.rot/staunt')
    ]);
    C('dieb', 2, 'Der Nudeldieb', '🍝', 'W', 'a b d e f h i l m n o r s t u w au ch dd ei ie', [
        P('Oma will Nudeln essen, aber der Teller ist leer.', 'was', 'oma~nudeln|teller', 'oma~nudeln|nudeln', 'oma~nudeln|salat'),
        P('Auf dem Sofa ist noch eine Nudel.', 'was', 'R+lupe|sofa^nudel', 'R+lupe|sofa^tomate', 'R+lupe|bett^nudel'),
        P('Momo war es nicht, er hat nur Salat.', 'was nicht', 'K.gruen+salat|R+lupe', 'K.gruen+nudeln|R+lupe', 'K.gruen+melone|R+lupe'),
        P('In Omas Bett isst ein Wolf die Nudeln.', 'wer was', 'wolf@bett+nudeln|R/staunt', 'affe@bett+nudeln|R/staunt', 'wolf@bett+melone|R/staunt')
    ], [
        E('a', 'Oma isst einfach mit.', 'oma+nudeln/froh|wolf@bett+nudeln'), E('b', 'Der Wolf wird rot und weint.', 'wolf/traurig|oma/staunt'), E('c', 'Du holst dem Wolf Tomaten.', 'R+tomate*2|wolf/froh')
    ]);
    C('nacht', 3, 'In der Nacht', '🔦', 'T', 'a b d e f h i l m n o p r s t u w au ch dd ei ie', [
        P('Es ist Nacht. Nur du bist wach.', 'tut', 'R/wach|P/schlaeft', 'R/schlaeft|P/wach', 'R/schlaeft|P/schlaeft'),
        P('Da brummt es laut! Du holst die Lampe.', 'was', 'R+lampe|P/schlaeft', 'R+lupe|P/schlaeft', 'R+besen|P/schlaeft'),
        P('Der Wolf brummt nicht. Er badet nur.', 'wer wo nicht', 'R+lampe|wolf@wanne', 'R+lampe|wolf@bett', 'R+lampe|affe@wanne'),
        P('Auch Momo brummt nicht. Er pennt auf dem Sofa.', 'wo tut nicht', 'R+lampe|K.gruen_sofa/schlaeft', 'R+lampe|K.gruen_sofa/wach', 'R+lampe|K.gruen_kiste/schlaeft'),
        P('Es ist dein Bauch! Er will ein Brot.', 'was', 'R~brot', 'R~ball', 'R~tee')
    ], [
        E('a', 'Du isst drei Brote auf.', 'R/satt|brot*3'), E('b', 'Der Wolf holt dir ein Brot.', 'wolf+brot|R/froh'), E('c', 'Nun brummt auch Omas Bauch.', 'oma~brot|R/lacht')
    ]);
    C('faul', 3, 'Der faule Roboter', '🛏️', 'W', 'a b d e f i l m n o p r s t u w au ch dd ei', [
        P('Der Roboter ist faul. Er pennt im Bett.', 'wer wo', 'B@bett/schlaeft', 'dino@bett/schlaeft', 'B@wanne/schlaeft'),
        P('Momo trommelt laut. Der Roboter wacht nicht auf.', 'was tut nicht', 'K.gruen+trommel|B@bett/schlaeft', 'K.gruen+trommel|B@bett/wach', 'K.gruen+trompete|B@bett/schlaeft'),
        P('Der Affe wirft eine Tomate. Er trifft nur Oma.', 'wer was', 'affe/frech|oma^tomate/sauer', 'affe/frech|opa^tomate/sauer', 'affe/frech|oma^rose/sauer'),
        P('Da duftet es nach Waffeln. Nun ist er wach!', 'was tut', 'waffel*3|B/wach', 'waffel*3|B/schlaeft', 'melone*3|B/wach')
    ], [
        E('a', 'Er isst alle Waffeln allein auf.', 'B/satt|teller|K.gruen/staunt'), E('b', 'Er pennt mit der Waffel im Arm ein.', 'B@bett+waffel/schlaeft'), E('c', 'Nun wirft Oma eine Tomate.', 'oma+tomate/frech|affe/staunt')
    ]);

    /* ----- Fortsetzungsgeschichte "Krakel und die Schrauben": jede Folge endet mit einem Satz, der neugierig macht ----- */
    var GESCHICHTE = 'Krakel und die Schrauben';
    C('f1', 2, GESCHICHTE, '🔩', 'W', 'a b d e f g h i k l m n o p r s t u w z ö ü au ch ck dd dh ei ie sch sp st', [
        P('In der Werkstatt steht eine Kiste.', 'was wo', 'W:kiste|R', 'W:dose|R', 'H:kiste|R'),
        P('In der Kiste sind alle Schrauben.', 'was', 'kiste^schraube*3|R', 'kiste^keks*3|R', 'kiste|R'),
        P('In der Nacht kommt Krakel.', 'wer', 'K|kiste^schraube*3', 'dino|kiste^schraube*3', 'P|kiste^schraube*3'),
        P('Am Morgen ist die Kiste leer.', 'was wer', 'kiste|R/staunt', 'kiste^schraube*3|R/staunt', 'kiste^dino|R/staunt')
    ], [
        E('a', 'Du suchst sofort nach Spuren.', 'R+lupe|kiste'), E('b', 'Du rufst Piko zu Hilfe.', 'R/ruft|P/rast|kiste'), E('c', 'Du weckst den Dino.', 'R/ruft|dino/schlaeft|kiste')
    ], { folge: 1, weiter: 'Da! Eine Spur führt zur Höhle.' });
    C('f2', 2, GESCHICHTE, '🔩', 'H', 'a b d e f g h i k l m n o r s t u z ä ö ü au äu ch ck dd dh ei eu ie ng sch sp tz', [
        P('Die Spur führt in die Kristallhöhle.', 'wo', 'H:R+lupe', 'N:R+lupe', 'S:R+lupe'),
        P('Am Boden liegt eine Schraube.', 'was zahl', 'schraube|R/staunt', 'keks|R/staunt', 'schraube*3|R/staunt'),
        P('Du hebst sie auf. Da liegt noch eine!', 'was zahl', 'R+schraube|schraube', 'R+schraube|-', 'R|schraube*2'),
        P('Hinter einem Kristall sitzt Krakel.', 'wer wo', 'K@kristall.blau|R', 'K@kiste|R', 'P@kristall.blau|R'),
        P('Er hält einen Sack ganz fest.', 'wer was', 'K+sack|R', 'K+hut|R', 'dino+sack|R')
    ], [
        E('a', 'Du sagst freundlich Hallo.', 'R/winkt|K+sack'), E('b', 'Du schleichst leise näher.', 'R/leise|K+sack'), E('c', 'Du machst ein lautes Geräusch.', 'R/toent|K+sack/staunt')
    ], { folge: 2, weiter: 'Aber Krakel springt auf und rennt los!' });
    C('f3', 2, GESCHICHTE, '🔩', 'N', 'a b d e f g h i k l m n o p r s t u w ä ö ü au äu ch ck dd dh ei pf sch', [
        P('Krakel rennt auf den Nebelpfad.', 'wer wo', 'N:K+sack/rast', 'H:K+sack/rast', 'N:dino+sack/rast'),
        P('Du läufst schnell hinterher.', 'wer tut', 'K+sack/rast|R/rast', 'K+sack/rast|R/schlaeft', 'K+sack/rast|P/rast'),
        P('Aus dem Sack fällt eine Schraube.', 'was', 'K+sack/rast|schraube', 'K+sack/rast|keks', 'K+sack/rast|banane'),
        P('Du sammelst drei Schrauben ein.', 'zahl', 'R|schraube*3', 'R|schraube*2', 'R|schraube*5'),
        P('Dann kommt ein Schild. Krakel ist weg.', 'was wer', 'schild|R/staunt', 'schild|R/staunt|K', 'baum|R/staunt')
    ], [
        E('a', 'Du gehst nach links.', 'links|R|schild'), E('b', 'Du gehst nach rechts.', 'schild|R|rechts'), E('c', 'Du fragst Piko nach dem Weg.', 'schild|R|P/idee')
    ], { folge: 3, weiter: 'Da hörst du ein Kichern über dir …' });
    C('f4', 2, GESCHICHTE, '🔩', 'S', 'a b d e f g h i k l m n o p r s t u v w z ä ü au ch ck dd dh ei ie sch tz', [
        P('Das Kichern kommt von der Himmelstation.', 'wo', 'S:K+sack/lacht', 'N:K+sack/lacht', 'H:K+sack/lacht'),
        P('Piko trägt dich nach oben.', 'wer tut', 'P/fliegt|R/fliegt', 'K/fliegt|R/fliegt', 'P/fliegt|R'),
        P('Krakel sitzt oben auf der Antenne.', 'wer wo', 'K_antenne|R', 'K_kiste|R', 'P_antenne|R'),
        P('Er schraubt die Antenne fest.', 'was', 'K_antenne+werkzeug|R', 'K_antenne+pinsel|R', 'K_antenne+trompete|R'),
        P('Dafür nimmt er zwei Schrauben.', 'zahl was', 'K_antenne+schraube*2|R', 'K_antenne+schraube*5|R', 'K_antenne+keks*2|R')
    ], [
        E('a', 'Du schaust erst einmal zu.', 'K_antenne+werkzeug|R/staunt'), E('b', 'Du reichst ihm eine Schraube.', 'K_antenne|R+schraube'), E('c', 'Du rufst: Was machst du da?', 'K_antenne|R/ruft')
    ], { folge: 4, weiter: 'Krakel erschrickt und der Sack fällt herunter!' });
    C('f5', 2, GESCHICHTE, '🔩', 'N', 'a b d e f g h i j k l m n o p r s t u z ä ö ü au ch ck dd dh ei eu ie sch st', [
        P('Der Sack fällt tief in den Nebel.', 'wer wo', 'N:sack/faellt', 'N:K/faellt', 'H:sack/faellt'),
        P('Die Schrauben rollen überall hin.', 'was', 'schraube*5', 'keks*5', 'tomate*5'),
        P('Krakel ist traurig.', 'wer tut', 'K/traurig|R', 'K/lacht|R', 'P/traurig|R'),
        P('Du tröstest Krakel.', 'wer was tut', 'R+herz|K/traurig', 'R/lacht|K/traurig', 'dino+herz|K/traurig'),
        P('Zusammen sucht ihr jede Schraube.', 'was tut', 'R+lupe|K+lupe|schraube', 'R+lupe|K/schlaeft|schraube', 'R+lupe|K+lupe|keks')
    ], [
        E('a', 'Du suchst unter den Steinen.', 'R+lupe|stein|stein'), E('b', 'Du nimmst den Magnet.', 'R+magnet|schraube*3'), E('c', 'Piko leuchtet euch.', 'P/leuchtet|R|K')
    ], { folge: 5, weiter: 'Aber eine Schraube fehlt noch immer.' });
    C('f6', 2, GESCHICHTE, '🔩', 'T', 'a b d e f g h i j k l m n o p r s t u w z ü au ch ck dd dh ei ie sch st tz', [
        P('Fünf Schrauben liegen im Sack.', 'zahl was', 'sack^schraube*5|K', 'sack^schraube*3|K', 'kiste^schraube*5|K'),
        P('Die letzte Schraube glitzert am Sternentor.', 'was wo', 'T:schraube/leuchtet|R|K', 'H:schraube/leuchtet|R|K', 'T:stern/leuchtet|R|K'),
        P('Sie steckt ganz oben im Tor.', 'was', 'tor^schraube|R|K', 'tor^stern|R|K', 'kiste^schraube|R|K'),
        P('Krakel steigt auf deine Schultern.', 'wer wo', 'tor^schraube|K_R', 'tor^schraube|P_R', 'tor^schraube|K_kiste|R'),
        P('Krakel streckt sich und hat sie!', 'was', 'tor|K_R+schraube', 'tor|K_R+stern', 'tor|K_R+keks')
    ], [
        E('a', 'Ihr jubelt ganz laut.', 'R/jubelt|K+schraube/jubelt'), E('b', 'Ihr purzelt beide um.', 'R/faellt|K+schraube/faellt'), E('c', 'Krakel gibt dir die Schraube.', 'R+schraube/froh|K/froh')
    ], { folge: 6, weiter: 'Doch wofür braucht Krakel all die Schrauben?' });
    C('f7', 2, GESCHICHTE, '🔩', 'H', 'a b d e f h i j k l m n o p r s t u v w z ä ö ü au ch dh ei eu ie sch st tz', [
        P('Krakel führt dich in eine kleine Höhle.', 'wer wo', 'H:K|R', 'S:K|R', 'H:dino|R'),
        P('Dort steht ein Roboter ohne Arme.', 'wie nicht', 'B.ohnearme|K', 'B|K', 'B.ohnekopf|K'),
        P('Krakel baut sich einen Freund.', 'wer was', 'B.ohnearme|K+werkzeug', 'B.ohnearme|K+pinsel', 'B.ohnearme|P+werkzeug'),
        P('Dafür braucht er die Schrauben.', 'was', 'B.ohnearme|K~schraube', 'B.ohnearme|K~keks', 'B.ohnearme|K~hut'),
        P('Jetzt verstehst du Krakel und lächelst.', 'tut', 'R/froh|K', 'R/sauer|K', 'R/traurig|K')
    ], [
        E('a', 'Du schenkst ihm zwei Schrauben.', 'R+schraube*2|K/froh|B.ohnearme'), E('b', 'Du hilfst ihm beim Bauen.', 'R+werkzeug|B.ohnearme|K+werkzeug'), E('c', 'Du holst Piko dazu.', 'R/ruft|P/rast|B.ohnearme')
    ], { folge: 7, weiter: 'Aber wird der neue Roboter auch laufen?' });
    C('f8', 2, GESCHICHTE, '🔩', 'W', 'a b d e f g h i j k l m n o p r s t u v w z ß ü au ch ck dd dh ei eu ie pf sch st tz', [
        K('In der Werkstatt baut ihr alle zusammen.', 'wo was tut', 'W:R+werkzeug|B.ohnearme|K+werkzeug', 'H:R+werkzeug|B.ohnearme|K+werkzeug', 'W:R/schlaeft|B.ohnearme|K+werkzeug'),
        P('Du schraubst einen Arm an.', 'wer wie', 'R+werkzeug|B.einarm', 'R+werkzeug|B.ohnearme', 'K+werkzeug|B.einarm'),
        P('Krakel schraubt den anderen Arm an.', 'wer wie', 'K+werkzeug|B', 'K+werkzeug|B.einarm', 'P+werkzeug|B'),
        P('Piko drückt auf den roten Knopf.', 'wer farbe', 'P|knopf.rot|B', 'P|knopf.blau|B', 'K|knopf.rot|B'),
        P('Der neue Roboter macht die Augen auf.', 'tut', 'B/wach|K/staunt', 'B/schlaeft|K/staunt', 'B/faellt|K/staunt'),
        P('Er winkt und sagt: Hallo, Krakel!', 'tut', 'B/winkt|K/froh', 'B/schlaeft|K/froh', 'B/tanzt|K/froh')
    ], [
        E('a', 'Der Roboter heißt jetzt Schraubi.', 'B/froh|K/froh|R/froh'), E('b', 'Krakel tanzt vor Freude.', 'K/tanzt|B/winkt'), E('c', 'Alle essen Kuchen mit Schrauben.', 'R/froh|kuchen^schraube|K/froh')
    ], { folge: 8, weiter: 'Und was stellen die zwei morgen wohl an?' });

    var FOLGEN = COMICS.filter(function (c) { return c.folge; }).sort(function (a, b) { return a.folge - b.folge; });

    /* ================= Auswahl, Stand, Stufe ================= */
    var ANSAGE = 'Was steht auf dem gelben Zettel? Tippe das Bild an, das dazu passt.';
    var INTRO = 'Krakel hat alle Bilder aus dem Comic gepustet! Schau, was auf dem gelben Zettel steht, und tippe das Bild an, das dazu passt.';
    var FILM = 'Dein Comic ist fertig! Schau ihn dir an.';
    var FRAGE = 'Wie geht es weiter? Tippe an, was dir am besten gefällt.';
    var SCHLUSS = 'So geht dein Comic aus! Tippe auf Weiter.';
    var PATZER = ['Hoppla, zerknüllt! Das Bild sagt etwas anderes.', 'Knüll! Schau noch mal, was da steht.', 'Huch! Das Bild hüpft davon.', 'Ratsch! Dieses Bild erzählt etwas anderes.'];
    var KNALL = ['TATA!', 'OLALA!', 'PENG!', 'ZACK!', 'BAM!', 'RUMS!', 'TADA!', 'HUI!', 'TOLL!', 'JA!'];

    function alleTexte(c) { return c.p.map(function (f) { return f.t; }).concat(c.e.map(function (e) { return e.t; }), c.weiter ? [c.weiter] : []); }
    function lesbarComic(c) { return alleTexte(c).every(function (t) { return LB.lernen.lesbar(t); }); }
    function spielbar() { return COMICS.filter(lesbarComic); }
    function stand() {
        var C0 = LB.stand.comic || (LB.stand.comic = {});
        if (!C0.stufe) { C0.stufe = 1; }
        C0.n = C0.n || 0; C0.folge = C0.folge || 0; C0.gelesen = C0.gelesen || {}; C0.enden = C0.enden || {}; C0.zuletzt = C0.zuletzt || '';
        return C0;
    }
    function zielLaenge() { return klemm(LB.stand.einstellungen.runde || 5, 3, 6); }
    /* Felder eines Comics fuer eine Runde: bei kurzen Runden entfallen von hinten die Felder, die entfallen duerfen */
    function zuschnitt(c, ziel) {
        var f = c.p.slice(), i;
        for (i = f.length - 1; i >= 0 && f.length > ziel; i--) { if (f[i].k) { f.splice(i, 1); } }
        return f;
    }
    function abstand(c, ziel) { return Math.abs(zuschnitt(c, ziel).length - ziel); }
    /* So viele Comics sollen mindestens zur Wahl stehen: Bei wenigen Buchstaben lieber eine andere Stufe oder Laenge als immer derselbe Comic */
    var AUSWAHL = 3;
    /* Welcher Comic kommt jetzt? Jeder dritte ist die naechste Folge der Geschichte – aber nur, wenn das Kind sie schon lesen kann; sonst kommt ein
       anderer Comic, und die Geschichte wartet. Sonst: Comics bis zur eigenen Stufe, die noch am seltensten gelesen wurden, davon die schwersten;
       passend zur Rundenlaenge; nicht derselbe wie zuletzt. Bleiben dabei zu wenige uebrig, zaehlen auch schwerere und andere Laengen. */
    function waehle(liste, wunsch) {
        var C0 = stand(), frei = liste.filter(function (c) { return !c.folge; }), f = FOLGEN[C0.folge % FOLGEN.length], kand, ziel = zielLaenge(), min, st, x, genug;
        if (wunsch) { x = liste.filter(function (c) { return c.id === wunsch; })[0]; if (x) { return x; } }
        if ((C0.n % 3 === 2 || !frei.length) && liste.indexOf(f) >= 0) { return f; }
        if (!frei.length) { return liste[0]; }
        for (st = C0.stufe; st <= 3; st++) { kand = frei.filter(function (c) { return c.st <= st; }); if (kand.length >= AUSWAHL) { break; } }
        genug = Math.min(AUSWAHL, kand.length);
        for (min = 1; ; min++) { x = kand.filter(function (c) { return abstand(c, ziel) <= min; }); if (x.length >= genug) { kand = x; break; } }
        if (kand.length > 1) { kand = kand.filter(function (c) { return c.id !== C0.zuletzt; }); }
        min = Math.min.apply(null, kand.map(function (c) { return C0.gelesen[c.id] || 0; }));
        kand = kand.filter(function (c) { return (C0.gelesen[c.id] || 0) === min; });
        x = kand.filter(function (c) { return c.st <= C0.stufe; });
        st = x.length ? Math.max.apply(null, x.map(function (c) { return c.st; })) : Math.min.apply(null, kand.map(function (c) { return c.st; }));
        return LB.wahl(kand.filter(function (c) { return c.st === st; }));
    }
    /* Ein Comic ist gelesen: merken, Geschichte weiterzaehlen, Stufe anpassen (hoechstens ein Fehlgriff: hoch; drei oder mehr: runter) */
    function buche(c, fehl, ende) {
        var C0 = stand(), alt = C0.stufe;
        C0.n += 1; C0.gelesen[c.id] = (C0.gelesen[c.id] || 0) + 1; C0.zuletzt = c.id;
        if (ende) { C0.enden[c.id] = ende; }
        if (c.folge) { C0.folge += 1; }
        if (fehl <= 1 && C0.stufe < 3) { C0.stufe += 1; } else if (fehl >= 3 && C0.stufe > 1) { C0.stufe -= 1; }
        return { alt: alt, neu: C0.stufe };
    }

    var lauf = null;   /* fuer die Testseite: Blick in die laufende Runde */

    LB.spiele.reg({
        id: 'comic', art: 'lesen', n: 'Robo-Comic', bild: '📖', ab: 7,
        bereit: function () { return spielbar().length >= 2; },
        test: { COMICS: COMICS, FOLGEN: FOLGEN, DINGE: DINGE, POSEN: POSEN, ORTE: ORTE, lies: lies, pruefe: pruefe, unterschied: unterschied, beschreibe: beschreibe, bild: bild,
            alleTexte: alleTexte, spielbar: spielbar, waehle: waehle, zuschnitt: zuschnitt, buche: buche, stand: stand, lauf: function () { return lauf; } },
        start: function (B, daten) {
            var liste = spielbar();
            if (liste.length < 2) {
                B.innerHTML = '<div class="hinweis"><div class="gross">🔤</div><p>Es sind noch zu wenige Buchstaben freigegeben.</p>' +
                    '<p class="klein">Eltern: Zahnrad im Hangar → Buchstaben.</p><button class="knopf"><span class="ic">↩</span><span class="wort">Zurück</span></button></div>';
                B.addEventListener('click', function (e) { if (e.target.closest('button')) { LB.app.zeige('hangar'); } });
                return null;
            }
            var comic = waehle(liste, daten && daten.id), felder = zuschnitt(comic, zielLaenge()), n = felder.length;
            var nr = -1, a = null, zu = true, fehl = 0, phase = 'bild', filmLauf = 0, dauer = 0, hilfeWar = false, ende = null;
            var R = LB.runde.neu(B, { spiel: 'comic', n: n, neu: neu, hilfe: zeigeTipp, intro: INTRO });
            R.mitte.innerHTML = '<div class="cm-heft"><span class="cm-hb">' + comic.bild + '</span>' +
                (LB.lernen.lesbar(comic.n) ? '<span class="cm-ht lesetext">' + LB.esc(comic.n) + '</span>' : '') +
                (comic.folge ? '<span class="cm-hf">' + comic.folge + '</span>' : '') + '</div>';
            R.feld.innerHTML = '<div class="cm-seite"><div class="cm-leiste" style="--n:' + n + '">' + felder.map(function (f, i) {
                return '<div class="cm-feld leer" data-i="' + i + '"><div class="cm-in"><span class="cm-nr">' + (i + 1) + '</span></div></div>';
            }).join('') + '</div><div class="cm-buehne"></div></div>';
            var seite = LB.q('.cm-seite', B), buehne = LB.q('.cm-buehne', B), leiste = LB.qa('.cm-feld', B);
            function merke() { lauf = { R: R, a: a, comic: comic, felder: felder, nr: nr, phase: phase, fehl: fehl }; }

            function neu() {
                nr += 1;
                var f = felder[nr], opt = LB.misch(f.b.map(function (s, i) { return { text: beschreibe(s, comic.ort), sz: s, ok: i === 0 }; }));
                a = LB.lernen.eigene({ spiel: 'comic', stufe: 'text', art: 'comic', item: 'cm-' + comic.id + '-' + f.nr, zielText: f.t, optionen: opt });
                phase = 'bild';
                leiste.forEach(function (el, i) { el.classList.toggle('dran', i === nr); });
                buehne.className = 'cm-buehne';
                buehne.innerHTML = '<div class="cm-text lesetext">' + LB.esc(f.t) + '</div><div class="cm-wahl cm-w' + opt.length + '">' + opt.map(function (o, i) {
                    return '<button class="cm-bild" data-i="' + i + '" aria-label="Bild ' + (i + 1) + '">' + bild(o.sz, comic.ort) + '</button>';
                }).join('') + '</div>';
                a.start = LB.jetzt(); zu = false; merke();
                R.aufgabe(a, ANSAGE);
            }
            /* Hilfe: das passende Bild leuchtet */
            function zeigeTipp() {
                if (phase !== 'bild' || !a) { return; }
                LB.qa('.cm-bild', buehne).forEach(function (el) { if (a.optionen[parseInt(el.dataset.i, 10)].ok) { el.classList.add('tipp'); } });
                LB.fx.sag('Schau mal, ein Bild leuchtet!', { dauer: 2200 });
            }
            /* Das Bild fliegt in sein Feld */
            function fliege(von, nach, dann) {
                var p = von.getBoundingClientRect(), q = nach.getBoundingClientRect(), k = LB.el('div', { class: 'cm-flug' }, von.innerHTML);
                k.style.left = p.left + 'px'; k.style.top = p.top + 'px'; k.style.width = p.width + 'px'; k.style.height = p.height + 'px';
                B.appendChild(k); void k.offsetWidth;
                k.style.transform = 'translate(' + (q.left - p.left) + 'px,' + (q.top - p.top) + 'px) scale(' + (q.width / p.width) + ',' + (q.height / p.height) + ')';
                von.classList.add('fort');
                R.spaeter(function () { k.remove(); dann(); }, 420);
            }
            function knall(el) {
                var w = KNALL.filter(function (x) { return LB.lernen.lesbar(x); }), k = LB.el('div', { class: 'cm-peng' }, '<span>' + (w.length ? LB.wahl(w) : '★') + '</span>');
                el.appendChild(k);
                R.spaeter(function () { k.remove(); }, 1300);
            }
            function tippe(el) {
                var i = parseInt(el.dataset.i, 10), meine = a, f = felder[nr], feld = leiste[nr], letztes = nr === n - 1, hilfe;
                zu = true;
                if (R.versuch(meine, i)) {
                    LB.qa('.cm-bild', buehne).forEach(function (x) { x.classList.remove('tipp'); });
                    el.classList.add('passt'); LB.ton.spiel('greifer');
                    if (letztes) { dauer = LB.jetzt() - meine.start; hilfeWar = meine.hilfe; meine.hilfe = true; }   /* bis zum Ende zaehlt Warten nicht mehr als Hilfe */
                    fliege(el, feld, function () {
                        feld.classList.remove('leer', 'dran'); feld.classList.add('voll');
                        LB.q('.cm-in', feld).innerHTML = bild(f.b[0], comic.ort);
                        knall(feld); LB.ton.spiel('einrasten'); LB.ton.spiel('bumm');
                        if (letztes) { LB.fx.funkenAn(feld, ['💥', '⭐', '✨'], 12); R.spaeter(film, 1300); }
                        else { R.geschafft(meine, feld, { zeichen: ['💥', '⭐', '✨'], pause: 1700 }); }
                    });
                    return;
                }
                fehl += 1; merke();
                el.classList.add('knuell');
                hilfe = R.fehl(meine, null, LB.wahl(PATZER));
                LB.fx.funkenAn(el, ['💨', '📄', '💨'], 7);
                R.spaeter(function () {
                    el.classList.add('weg'); el.disabled = true; zu = false;
                    if (hilfe) { zeigeTipp(); }
                }, 2000);
            }

            /* Die volle Seite laeuft einmal als Film: Feld fuer Feld gross, mit Bewegung, Ton und dem Satz zum Hoeren. Tippen = weiter. */
            function film() {
                var i = -1, rahmen, text;
                phase = 'film'; merke();
                R.aufgabe(a, FILM); LB.fx.sag(FILM, { dauer: 2200 });
                buehne.className = 'cm-buehne film';
                buehne.innerHTML = '<div class="cm-gross"><div class="cm-rahmen"></div><div class="cm-text lesetext"></div></div>';
                rahmen = LB.q('.cm-rahmen', buehne); text = LB.q('.cm-text', buehne);
                function schritt() {
                    var meins = ++filmLauf, f;
                    i += 1;
                    leiste.forEach(function (el, k) { el.classList.toggle('an', k === i); });
                    if (i >= n) { return enden(); }
                    f = felder[i];
                    R.aufgabe(a, FILM);                    /* solange der Film laeuft, zaehlt das nicht als Warten */
                    rahmen.innerHTML = bild(f.b[0], comic.ort, { lebt: true }); rahmen.classList.remove('cm-frisch'); void rahmen.offsetWidth; rahmen.classList.add('cm-frisch');
                    text.textContent = f.t;
                    LB.ton.spiel(klang(f.b[0])); LB.ton.sprich(f.t);
                    R.spaeter(function () { if (meins === filmLauf && phase === 'film') { schritt(); } }, 1500 + 70 * f.t.length);
                }
                film.weiter = schritt;
                R.spaeter(function () { if (i < 0) { schritt(); } }, 900);
            }
            /* Wie geht es weiter? Zwei oder drei geschriebene Enden zur freien Wahl */
            function enden() {
                phase = 'ende'; merke();
                buehne.className = 'cm-buehne enden';
                buehne.innerHTML = '<div class="cm-enden"><div class="cm-frage"><span>?</span></div>' + comic.e.map(function (e) {
                    return '<button class="cm-ende lesetext" data-e="' + e.id + '">' + LB.esc(e.t) + '</button>';
                }).join('') + '</div>';
                R.aufgabe(a, FRAGE); LB.fx.sag(FRAGE, { dauer: 3600 });
                LB.ton.spiel('stern'); zu = false;
            }
            function waehleEnde(id) {
                var st;
                ende = comic.e.filter(function (e) { return e.id === id; })[0];
                if (!ende) { return; }
                zu = true; phase = 'schluss';
                st = buche(comic, fehl, ende.id);
                LB.speicher.ereignis('comic', { comic: comic.id, ende: ende.id, text: ende.t, stufe: comic.st, folge: comic.folge || 0, felder: n, fehl: fehl, stufeAlt: st.alt, stufeNeu: st.neu });
                LB.speicher.sichern();
                merke();
                buehne.className = 'cm-buehne schluss';
                buehne.innerHTML = '<div class="cm-gross"><div class="cm-rahmen cm-frisch">' + bild(ende.b, comic.ort, { lebt: true }) + '</div>' +
                    '<div class="cm-unten"><div class="cm-text lesetext">' + LB.esc(ende.t) + (comic.weiter ? '<span class="cm-fort">' + LB.esc(comic.weiter) + '</span>' : '') + '</div>' +
                    '<button class="knopf los cm-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button></div></div>';
                knall(LB.q('.cm-rahmen', buehne)); LB.ton.spiel('einrasten'); LB.ton.spiel(klang(ende.b));
                LB.ton.sprich(ende.t + (comic.weiter ? ' ' + comic.weiter : ''));
                R.aufgabe(a, SCHLUSS);
                R.spaeter(function () { zu = false; }, 600);
            }
            function fertig() {
                zu = true; phase = 'fertig'; merke();
                a.hilfe = hilfeWar; a.start = LB.jetzt() - dauer;      /* das letzte Feld zaehlt so, wie es geloest wurde */
                R.geschafft(a, LB.q('.cm-rahmen', buehne), { zeichen: ['📖', '⭐', '✨'], pause: 1300 });
            }

            R.feld.addEventListener('click', function (e) {
                var k;
                if (R.tot()) { return; }
                if (phase === 'film') { if (film.weiter) { LB.ton.spiel('klick'); film.weiter(); } return; }
                if (zu) { return; }
                if (phase === 'bild') { k = e.target.closest('.cm-bild'); if (k && !k.disabled) { tippe(k); } return; }
                if (phase === 'ende') { k = e.target.closest('.cm-ende'); if (k) { LB.ton.spiel('klick'); waehleEnde(k.dataset.e); } return; }
                if (phase === 'schluss') { k = e.target.closest('.cm-weiter'); if (k) { LB.ton.spiel('klick'); fertig(); } }
            });
            R.start();
            return function () { lauf = null; R.aufraeumen(); };
        }
    });
})();
