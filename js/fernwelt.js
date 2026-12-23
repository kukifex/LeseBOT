/* Die Reise geht weiter: Kapitel 2 und 3 (zehn Gebiete hinter dem Sternentor). Nur Daten und Zeichnungen, laedt VOR kampagne.js.
   Kapitel 1 (Neo-Luma, Gauner Krakel) steht in kampagne.js. Jedes Kapitel hat fuenf Gebiete, eine Kartenseite und einen Gauner,
   der am Ende des Kapitels ins Team kommt: Krakel → Kritzel (seine kleine Schwester) → Knurps (sein Onkel).
   Je Gebiet eine einzige Zeichnung (BILD, 600 x 400, Boden ab 285): Stationsbild der Karte, Kulisse der Lese-Runden (abgedunkelt,
   css/s-fern.css), Hintergrund im Hangar als Belohnung. Je Gebiet ein eigenes Musikstueck (mod/musik.js, gleiche id).
   Ein neues Gebiet: hier Eintrag in GEBIETE, WELT, BILD, CREW; dazu Musikstueck und zwei Farben in css/s-fern.css. */
(function () {
    'use strict';
    var LB = window.LB;

    /* ---------- Kapitel ---------- */
    var KAPITEL = [
        { n: 'Neo-Luma', gauner: 'Krakel', ende: 'Neo-Luma leuchtet wieder!' },
        {
            n: 'Hinter dem Sternentor', gauner: 'Kritzel', ende: 'Alle Planeten leuchten wieder!',
            bilder: [
                { t: 'Das Sternentor ist offen! Dahinter warten neue Planeten auf dich.', b: 'Krakel' },
                { t: 'Oh nein! Das ist Kritzel, die kleine Schwester von Krakel. Kritzel macht noch mehr Unsinn!', b: 'Kritzel' },
                { t: 'Krakel hilft uns jetzt. Zusammen holen wir Kritzel ein!', b: 'Piko' }
            ]
        },
        {
            n: 'Die Zeitmaschine', gauner: 'Knurps', ende: 'Die ganze Welt leuchtet wieder!',
            bilder: [
                { t: 'Schau mal! Kritzel hat eine Zeitmaschine gefunden. Steig ein!', b: 'Kritzel' },
                { t: 'Wer brummt denn da? Das ist Onkel Knurps! Er will die Zeitmaschine ganz für sich allein.', b: 'Knurps' },
                { t: 'Knurps rast durch die Zeit und stellt alles auf den Kopf. Hinterher!', b: 'Piko' }
            ]
        }
    ];

    /* ---------- Gebiete (gleiche Felder wie in kampagne.js; fund = nach so vielen Einsaetzen liegt eine Kapsel am Weg) ---------- */
    var GEBIETE = [
        { id: 'eis', n: 'Eis-Planet', bild: '❄️', missionen: 10, fund: 5, tor: 'Kritzel hat das Eis-Tor zugefroren!', crew: ['Flocke', '#4fc3f7'], ort: 'auf dem Eis-Planeten' },
        { id: 'dschungel', n: 'Dino-Dschungel', bild: '🦖', missionen: 10, fund: 5, tor: 'Kritzel hat das Tor mit Ranken zugewickelt!', crew: ['Rexo', '#7cb342'], ort: 'im Dino-Dschungel' },
        { id: 'tiefsee', n: 'Tiefsee-Stadt', bild: '🐙', missionen: 11, fund: 6, tor: 'Kritzel hat die große Muschel zugeklappt!', crew: ['Perla', '#ec407a'], ort: 'in der Tiefsee' },
        { id: 'wueste', n: 'Wüsten-Planet', bild: '🏜️', missionen: 11, fund: 6, tor: 'Kritzel hat die Pyramide verschlossen!', crew: ['Sando', '#e0a52e'], ort: 'auf dem Wüsten-Planeten' },
        { id: 'vulkan', n: 'Feuer-Vulkan', bild: '🌋', missionen: 12, fund: 6, tor: 'Kritzel steht vor dem Feuer-Tor!', crew: ['Kritzel', '#00a99d'], ort: 'am Feuer-Vulkan' },
        { id: 'burg', n: 'Ritterburg', bild: '🏰', missionen: 12, fund: 6, tor: 'Knurps hat die Zugbrücke hochgezogen!', crew: ['Ferro', '#90a4ae'], ort: 'in der Ritterburg' },
        { id: 'pirat', n: 'Pirateninsel', bild: '🏴‍☠️', missionen: 12, fund: 6, tor: 'Knurps hat die Schatzhöhle verriegelt!', crew: ['Rosti', '#c0592b'], ort: 'auf der Pirateninsel' },
        { id: 'spuk', n: 'Spukschloss', bild: '👻', missionen: 12, fund: 6, tor: 'Knurps hat das Spuktor zugesperrt!', crew: ['Buhu', '#b39ddb'], ort: 'im Spukschloss' },
        { id: 'pokal', n: 'Super-Arena', bild: '🏆', missionen: 12, fund: 6, tor: 'Knurps hat das Arena-Tor abgeschlossen!', crew: ['Zack', '#ffd600'], ort: 'in der Super-Arena' },
        { id: 'drache', n: 'Drachenberg', bild: '🐲', missionen: 12, fund: 6, tor: 'Knurps steht vor dem Drachentor!', crew: ['Knurps', '#ef6c00'], ort: 'auf dem Drachenberg' }
    ];
    GEBIETE.forEach(function (g, i) { g.kapitel = i < 5 ? 1 : 2; });

    /* gang = welche Bewegung der Gauner beim Auftritt macht (css/s-welt.css, .kw-<id> aus Kapitel 1) */
    var WELT = {
        eis: {
            ding: '⛄', gang: 'himmel', stoerTor: 'Ups! Kritzel hat beim Helfen das Eis-Tor zugefroren!',
            pannen: [
                { z: ['❄️', '❄️'], ton: 'puff', t: 'Hatschi! Schnee in der Nase!' }, { z: ['⛄'], ton: 'panne', t: 'Der Schneemann wackelt!' }, { z: ['🐧', '🐧'], ton: 'troete', t: 'Pinguine auf der Rutsche!' },
                { z: ['🧊'], ton: 'schraube', t: 'Rutsch! Das Eis ist glatt!' }, { z: ['🧣'], ton: 'puff', t: 'Der Schal fliegt weg!' }
            ],
            sprueche: ['Kritzel hat alle Türen zugefroren!', 'Brrr! Kritzel hat die Heizung ausgeknipst.', 'Kritzel rutscht auf dem Popo den Eisberg runter!', 'Die Pinguine tragen Mützen. Das war Kritzel!', 'Kritzel hat eine Schneeballmaschine gebaut. Duck dich!', 'Kritzel hat dem Schneemann die Nase geklaut!'],
            hilft: ['Störung auf dem Eis-Planeten! Kritzel streut schon Sand.', 'Kritzel wollte Eis machen. Jetzt ist alles gefroren!', 'Kritzel fährt mit den Pinguinen Schlitten.', 'Kritzel gibt dem Schneemann seine Nase zurück.']
        },
        dschungel: {
            ding: '🥚', gang: 'werkstatt', stoerTor: 'Ups! Kritzel hat beim Helfen das Dschungel-Tor zugewickelt!',
            pannen: [
                { z: ['🦖'], ton: 'bumm', t: 'Roooar! War das ein Dino?' }, { z: ['🍌', '🍌'], ton: 'puff', t: 'Eine Bananenschale!' }, { z: ['🐒'], ton: 'troete', t: 'Ein Affe klaut den Hut!' },
                { z: ['🥚', '💥'], ton: 'panne', t: 'Knack! Ein Dino-Ei!' }, { z: ['🌿', '🌿'], ton: 'puff', t: 'Eine Ranke kitzelt!' }
            ],
            sprueche: ['Kritzel hat die Dino-Eier vertauscht!', 'Stampf, stampf! Kritzel hat den großen Dino geweckt.', 'Kritzel schaukelt an der Liane. Huiii!', 'Kritzel hat Bananen auf den Weg gelegt. Vorsicht!', 'Die Dinos haben Schleifen am Schwanz. Das war Kritzel!', 'Kritzel hat sich im Wasserfall versteckt. Pitschnass!'],
            hilft: ['Störung im Dschungel! Kritzel füttert schon die Dinos.', 'Kritzel wollte die Eier sortieren. Alle sind durcheinander!', 'Kritzel reitet auf dem kleinen Dino.', 'Kritzel sammelt die Bananenschalen wieder ein.']
        },
        tiefsee: {
            ding: '🐚', gang: 'stern', stoerTor: 'Ups! Kritzel hat beim Helfen die Muschel zugeklappt!',
            pannen: [
                { z: ['🫧', '🫧', '🫧'], ton: 'puff', t: 'Blubb! Lauter Blasen!' }, { z: ['🐙'], ton: 'troete', t: 'Ein Tintenfisch winkt!' }, { z: ['🦀'], ton: 'schraube', t: 'Zwick! Eine Krabbe!' },
                { z: ['🐟', '🐟'], ton: 'panne', t: 'Ein Fisch schaut zu!' }, { z: ['🐚'], ton: 'stern', t: 'Eine Muschel klappt auf!' }
            ],
            sprueche: ['Kritzel hat Blubberblasen in alle Rohre gefüllt!', 'Kritzel hat den Tintenfisch gekitzelt. Alles voller Tinte!', 'Die U-Boote fahren im Kreis. Kritzel hat am Rad gedreht!', 'Kritzel hat die Perlen vertauscht!', 'Pst! Kritzel versteckt sich hinter den Algen.', 'Kritzel hat dem Wal einen Hut aufgesetzt!'],
            hilft: ['Störung in der Tiefsee! Kritzel taucht schon los.', 'Kritzel wollte die Fische zählen. Sie schwimmen immer weg!', 'Kritzel putzt das U-Boot. Von innen und von außen!', 'Kritzel spielt mit dem Tintenfisch Fangen.']
        },
        wueste: {
            ding: '🌵', gang: 'hoehle', stoerTor: 'Ups! Kritzel hat beim Helfen die Pyramide verschlossen!',
            pannen: [
                { z: ['🌪️'], ton: 'puff', t: 'Huiii! Ein Sandsturm!' }, { z: ['🌵'], ton: 'panne', t: 'Autsch! Ein Kaktus!' }, { z: ['🐪'], ton: 'troete', t: 'Ein Kamel schmatzt!' },
                { z: ['🦂'], ton: 'schraube', t: 'Ein Roboter-Käfer krabbelt!' }, { z: ['☀️', '💦'], ton: 'puff', t: 'Puh, ist das heiß!' }
            ],
            sprueche: ['Kritzel hat die Wegweiser im Sand vergraben!', 'Kritzel baut riesige Sandburgen. Mitten im Weg!', 'Kritzel hat die Kamele bunt angemalt!', 'Kritzel spielt Verstecken in der Pyramide.', 'Kritzel hat den Brunnen leer getrunken. Rülps!', 'Kritzel surft auf der großen Düne. Juhu!'],
            hilft: ['Störung in der Wüste! Kritzel schaufelt schon Sand.', 'Kritzel wollte den Sand wegfegen. Den ganzen!', 'Kritzel bringt den Kamelen Wasser.', 'Kritzel gräbt die Wegweiser wieder aus.']
        },
        vulkan: {
            ding: '🔥', gang: 'werkstatt', stoerTor: 'Ups! Kritzel hat beim Helfen das Feuer-Tor zugeklappt!',
            pannen: [
                { z: ['🌋'], ton: 'bumm', t: 'Rumms! Der Vulkan rülpst!' }, { z: ['🔥'], ton: 'puff', t: 'Heiß, heiß, heiß!' }, { z: ['🪨', '🪨'], ton: 'schraube', t: 'Die Steine kullern!' },
                { z: ['💨'], ton: 'puff', t: 'Pfffft! Lauter Dampf!' }, { z: ['🌶️'], ton: 'troete', t: 'Hui, ist das scharf!' }
            ],
            sprueche: ['Kritzel grillt Würstchen am Vulkan!', 'Der Berg grummelt. Kritzel hat ihn gekitzelt!', 'Kritzel hat die Brücke aus Stein verschoben!', 'Kritzel hat alle Feuerlöscher versteckt!', 'Kritzel wird langsam müde. Gleich haben wir sie!', 'Kritzel hüpft von Stein zu Stein. Achtung, heiß!'],
            hilft: ['Störung am Vulkan! Kritzel pustet schon.', 'Kritzel hat den Vulkan gestreichelt. Jetzt schnurrt er!', 'Kritzel verteilt Eis an alle. Gute Idee!', 'Kritzel schiebt die Brücke wieder gerade.']
        },
        burg: {
            ding: '🛡️', gang: 'werkstatt', stoerTor: 'Ups! Knurps hat beim Helfen die Zugbrücke hochgezogen!',
            pannen: [
                { z: ['🛡️'], ton: 'bumm', t: 'Schepper! Die Rüstung fällt um!' }, { z: ['🐴'], ton: 'troete', t: 'Das Pferd hat Schluckauf!' }, { z: ['🎺'], ton: 'troete', t: 'Törööö! Zu früh!' },
                { z: ['👑'], ton: 'schraube', t: 'Die Krone kullert weg!' }, { z: ['🐸'], ton: 'panne', t: 'Quak! Ein Frosch im Helm!' }
            ],
            sprueche: ['Knurps hat alle Ritterhelme vertauscht!', 'Knurps schnarcht im Bett vom König!', 'Knurps hat den Burggraben mit Pudding gefüllt!', 'Knurps hat die Fahnen auf den Kopf gestellt!', 'Es scheppert im Turm. Knurps probiert Rüstungen an!', 'Knurps hat die Krone versteckt. Hilf dem König!'],
            hilft: ['Störung in der Burg! Knurps kurbelt schon an der Brücke.', 'Knurps wollte die Rüstungen putzen. Jetzt quietschen sie!', 'Knurps trägt den König huckepack.', 'Knurps löffelt den Burggraben leer. Mjam!']
        },
        pirat: {
            ding: '🪙', gang: 'nebel', stoerTor: 'Ups! Knurps hat beim Helfen die Schatzhöhle verriegelt!',
            pannen: [
                { z: ['🦜'], ton: 'troete', t: 'Krah! Der Papagei lacht!' }, { z: ['🌊', '🌊'], ton: 'puff', t: 'Platsch! Eine große Welle!' }, { z: ['🥥'], ton: 'bumm', t: 'Plong! Eine Kokosnuss!' },
                { z: ['🪙', '🪙'], ton: 'schraube', t: 'Die Goldtaler kullern!' }, { z: ['⚓'], ton: 'bumm', t: 'Rumms! Der Anker!' }
            ],
            sprueche: ['Knurps hat die Schatzkarte zerknittert!', 'Knurps hat Löcher ins Segel geknabbert!', 'Knurps gräbt die ganze Insel um!', 'Knurps hat dem Papagei Quatsch beigebracht!', 'Ahoi! Knurps dreht am Steuerrad. Alles wackelt!', 'Knurps sitzt auf der Schatzkiste. Er steht nicht auf!'],
            hilft: ['Störung auf der Insel! Knurps schaufelt schon.', 'Knurps wollte das Segel flicken. Mit Kaugummi!', 'Knurps und der Papagei singen ein Lied.', 'Knurps schrubbt das Deck. Es ist spiegelglatt!']
        },
        spuk: {
            ding: '🎃', gang: 'stern', stoerTor: 'Ups! Knurps hat beim Helfen das Spuktor zugesperrt!',
            pannen: [
                { z: ['👻'], ton: 'puff', t: 'Buhuuu! Nur ein kleiner Geist!' }, { z: ['🦇', '🦇'], ton: 'puff', t: 'Flatter, flatter!' }, { z: ['🎃'], ton: 'troete', t: 'Der Kürbis kichert!' },
                { z: ['🕷️'], ton: 'panne', t: 'Eine Spinne sagt Hallo!' }, { z: ['🚪'], ton: 'bumm', t: 'Knaaarz! Die Tür geht auf!' }
            ],
            sprueche: ['Knurps hat den Geistern die Laken geklaut!', 'Knurps hat Angst im Dunkeln. Psst, nicht verraten!', 'Die Bilder schneiden Grimassen. Knurps hat sie bemalt!', 'Knurps hat alle Kerzen ausgepustet!', 'Knurps spielt Klavier um Mitternacht. Plim, plam!', 'Ein Geist hat Schnupfen. Knurps hat ihn erschreckt!'],
            hilft: ['Störung im Spukschloss! Knurps hält die Laterne.', 'Knurps wollte die Geister waschen. Jetzt sind sie rosa!', 'Knurps erzählt den Geistern einen Witz.', 'Knurps hat keine Angst mehr. Fast keine!']
        },
        pokal: {
            ding: '🏁', gang: 'himmel', stoerTor: 'Ups! Knurps hat beim Helfen das Arena-Tor abgeschlossen!',
            pannen: [
                { z: ['🛞'], ton: 'schraube', t: 'Ein Reifen rollt davon!' }, { z: ['📣'], ton: 'troete', t: 'Alle jubeln! Zu früh!' }, { z: ['🍿', '🍿'], ton: 'puff', t: 'Popcorn-Regen!' },
                { z: ['🏁'], ton: 'puff', t: 'Die Fahne weht weg!' }, { z: ['⚽'], ton: 'bumm', t: 'Boing! Ein Ball!' }
            ],
            sprueche: ['Knurps will den Pokal ganz für sich allein!', 'Knurps hat Seife auf die Rennbahn gekippt!', 'Knurps hat die Startnummern vertauscht!', 'Knurps isst das ganze Popcorn auf!', 'Knurps hat die Reifen eckig gemacht. Rumpel, rumpel!', 'Knurps fährt heimlich Extra-Runden!'],
            hilft: ['Störung in der Arena! Knurps schrubbt die Rennbahn.', 'Knurps wollte Popcorn machen. Es hört nicht mehr auf!', 'Knurps schwenkt die Fahne. Das macht Wind!', 'Knurps poliert den Pokal. Er glänzt!']
        },
        drache: {
            ding: '🐉', gang: 'stern', stoerTor: 'Ups! Knurps hat beim Helfen das Drachentor zugeklappt!',
            pannen: [
                { z: ['🐲'], ton: 'bumm', t: 'Der Drache muss niesen!' }, { z: ['🔥'], ton: 'puff', t: 'Huch! Ein Feuerbällchen!' }, { z: ['🔔'], ton: 'bumm', t: 'Gooong!' },
                { z: ['🪁'], ton: 'puff', t: 'Der Papierdrache fliegt!' }, { z: ['🥚'], ton: 'stern', t: 'Ein Drachen-Ei wackelt!' }
            ],
            sprueche: ['Knurps hat den Drachen geweckt!', 'Knurps ist auf den höchsten Gipfel geklettert!', 'Knurps hat die goldenen Glocken vertauscht!', 'Der Drache hat Schluckauf. Knurps hat ihn gekitzelt!', 'Knurps ist ganz außer Puste. Gleich haben wir ihn!', 'Knurps hat die Drachen-Eier bunt angemalt!'],
            hilft: ['Störung am Drachenberg! Knurps krault den Drachen.', 'Knurps wollte auf dem Drachen reiten. Autsch!', 'Knurps passt auf die Eier auf. Ganz leise!', 'Knurps und der Drache spielen Fangen.']
        }
    };

    /* ---------- Zeichnungen ---------- */
    function n(anz, fn) { var s = '', i; for (i = 0; i < anz; i++) { s += fn(i); } return s; }
    function z(i, k) { var v = Math.sin((i + 1) * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); }       /* fester "Zufall" */
    function r(x, y, b, h, f, m) { return '<rect x="' + x + '" y="' + y + '" width="' + b + '" height="' + h + '" fill="' + f + '"' + (m || '') + '/>'; }
    function c(x, y, ra, f, m) { return '<circle cx="' + x + '" cy="' + y + '" r="' + ra + '" fill="' + f + '"' + (m || '') + '/>'; }
    function e(x, y, a, b, f, m) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"' + (m || '') + '/>'; }
    function p(d, f, m) { return '<path d="' + d + '" fill="' + f + '"' + (m || '') + '/>'; }
    function l(d, f, w, m) { return '<path d="' + d + '" fill="none" stroke="' + f + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (m || '') + '/>'; }
    function an(x, y, g, inhalt) { return '<g transform="translate(' + x + ',' + y + ') scale(' + g + ')">' + inhalt + '</g>'; }
    function himmel(id, a, b, d) { return '<defs><linearGradient id="fw-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + d + '"/></linearGradient></defs><rect width="600" height="400" fill="url(#fw-' + id + ')"/>'; }
    function sterne(anz, h) { return n(anz, function (i) { return c((z(i, 21) * 600).toFixed(0), (z(i, 22) * h).toFixed(0), (0.8 + z(i, 23) * 1.8).toFixed(1), '#fff', ' opacity="' + (0.45 + z(i, 24) * 0.55).toFixed(2) + '"'); }); }

    var PINGUIN = e(0, -26, 17, 26, '#1f2a44') + e(0, -20, 11, 19, '#fff') + c(-5, -42, 2.6, '#fff') + c(5, -42, 2.6, '#fff') + c(-5, -42, 1.3, '#111') + c(5, -42, 1.3, '#111') + p('M-5,-37 L5,-37 L0,-31Z', '#ff9a1e') + e(-7, 0, 7, 3, '#ff9a1e') + e(7, 0, 7, 3, '#ff9a1e');
    var PALME = l('M0,0 Q14,-60 -4,-120', '#8a5a34', 13) + n(6, function (k) { return p('M0,0 Q34,-34 72,-6 Q34,-14 0,0Z', k % 2 ? '#2f9a4a' : '#43b85c', ' transform="translate(-4,-120) rotate(' + (k * 60 - 20) + ')"'); }) + c(-10, -112, 7, '#6b4024') + c(4, -108, 7, '#7d4c2c');
    var GEIST = p('M-24,30 V-10 Q-24,-38 0,-38 Q24,-38 24,-10 V30 L16,20 L8,30 L0,20 L-8,30 L-16,20Z', '#f4f1ff') + e(-8, -12, 4, 6, '#2a2050') + e(9, -12, 4, 6, '#2a2050') + l('M-7,3 Q0,11 8,3', '#2a2050', 3) + c(-16, 0, 4, '#ff9ac0', ' opacity=".7"') + c(17, 0, 4, '#ff9ac0', ' opacity=".7"');
    function turm(x, y, b, h, f, dach) { return r(x, y, b, h, f) + (dach ? p('M' + (x - 8) + ',' + y + ' L' + (x + b / 2) + ',' + (y - b * 1.35) + ' L' + (x + b + 8) + ',' + y + 'Z', dach) : n(3, function (i) { return r((x - 4 + i * (b + 8) / 3 + 2).toFixed(0), y - 14, ((b + 8) / 3 - 5).toFixed(0), 16, f); })); }

    var BILD = {
        eis: function () {
            return himmel('eis', '#0f2a5c', '#4a86cf', '#d5efff') + sterne(40, 150) + p('M0,70 Q120,20 260,74 T600,50 L600,96 Q440,140 280,112 T0,128Z', '#5dffc0', ' opacity=".34"') + p('M0,110 Q160,70 320,118 T600,96 L600,124 Q440,164 300,142 T0,152Z', '#b58bff', ' opacity=".3"') +
                p('M-10,296 L90,130 L150,210 L210,110 L320,296Z', '#8fc4ee') + p('M210,110 L172,176 L200,190 L216,172 L240,196 L252,178Z', '#fff') + p('M90,130 L58,184 L84,196 L104,176 L122,190Z', '#fff') + p('M330,296 L450,120 L610,296Z', '#7bb3e4') + p('M450,120 L412,176 L440,190 L458,172 L484,194 L500,176Z', '#fff') +
                p('M0,300 Q150,276 300,294 Q450,312 600,284 L600,400 L0,400Z', '#f2faff') + e(300, 352, 190, 24, '#bfe2f7') + l('M200,350 h70 M310,360 h80', '#fff', 4) +
                p('M432,300 Q432,216 512,216 Q592,216 592,300Z', '#dff2ff') + l('M436,270 H588 M448,242 H576 M480,300 V270 M544,300 V270 M512,270 V242 M480,242 V222 M544,242 V222', '#9cc8e6', 4) + p('M484,304 V276 Q512,240 540,276 V304Z', '#3f6fa8') +
                an(96, 318, 1.15, PINGUIN) + an(144, 332, 0.8, PINGUIN) + n(18, function (i) { return c((z(i, 31) * 600).toFixed(0), (z(i, 32) * 280).toFixed(0), 3, '#fff', ' opacity=".85"'); });
        },
        dschungel: function () {
            return himmel('dsc', '#1b5e4a', '#58b368', '#d8f09a') + c(470, 78, 40, '#fff6b0', ' opacity=".9"') + p('M0,290 L0,170 Q60,110 120,170 Q180,120 250,180 Q330,120 400,176 Q470,130 600,180 L600,290Z', '#2f8a55') +
                p('M262,296 V150 Q300,128 338,150 V296Z', '#7a8f8a') + p('M276,296 V156 Q300,144 324,156 V296Z', '#bdf0ff') + l('M286,170 V288 M300,164 V290 M314,170 V286', '#fff', 5, ' opacity=".8"') +
                p('M396,300 Q392,240 420,226 Q470,206 500,226 Q520,150 508,112 Q500,82 532,76 Q566,74 566,98 Q564,112 540,112 Q548,180 540,232 Q576,262 590,300 L560,300 L548,278 L540,302 L514,302 L512,276 L452,276 L450,302 L424,302 L424,272Z', '#4f9ad0') + c(540, 90, 4.5, '#fff') + c(541, 90, 2.4, '#111') + l('M552,104 q8,2 12,-4', '#1e4a70', 3) +
                n(4, function (i) { return c([440, 470, 498, 524][i], [244, 236, 246, 200][i], 8, '#3b7cae'); }) +
                p('M0,296 Q150,274 300,296 Q460,312 600,286 L600,400 L0,400Z', '#3a8a3c') + p('M230,300 Q300,290 370,300 L440,400 L160,400Z', '#8fd8ea', ' opacity=".8"') +
                an(86, 330, 1, e(0, -20, 20, 26, '#fff3d0') + c(-6, -28, 4, '#e07a5f') + c(7, -14, 5, '#e07a5f') + c(4, -34, 3, '#e07a5f')) + an(130, 338, 0.8, e(0, -20, 20, 26, '#d7f0ff') + c(-6, -26, 4, '#5a9bd5') + c(6, -12, 4, '#5a9bd5')) +
                n(7, function (i) { return p('M0,0 Q50,-70 150,-60 Q90,-30 0,0Z', i % 2 ? '#1f6b3a' : '#2c8a4a', ' transform="translate(' + (i < 4 ? -10 : 610) + ',' + (i < 4 ? 20 + i * 26 : 10 + (i - 4) * 30) + ')' + (i < 4 ? '' : ' scale(-1,1)') + ' rotate(' + (20 + i % 4 * 18) + ')"'); }) + l('M190,0 Q200,70 176,120 M420,0 Q408,60 430,104', '#1f6b3a', 6);
        },
        tiefsee: function () {
            return himmel('tie', '#0a5c8a', '#063a66', '#04173a') + n(3, function (i) { return p('M' + (110 + i * 170) + ',0 l60,0 l-60,290 l-90,0Z', '#9fe8ff', ' opacity=".08"'); }) + n(3, function (i) { var x = [36, 250, 330][i], h = [150, 110, 140][i]; return p('M' + x + ',296 V' + (296 - h) + ' Q' + (x + 32) + ',' + (250 - h) + ' ' + (x + 64) + ',' + (296 - h) + ' V296Z', '#0d4a78') + n(6, function (k) { return c(x + 18 + k % 2 * 28, 296 - h + 24 + Math.floor(k / 2) * 34, 8, k % 3 ? '#ffe07a' : '#7dffd8'); }); }) +
                an(150, 120, 1, e(0, 0, 66, 34, '#ffc531') + r(-16, -52, 34, 22, '#ffc531', ' rx="6"') + l('M4,-52 V-70 H20', '#c98a10', 6) + c(-30, 0, 13, '#bff3ff', ' stroke="#8a5a00" stroke-width="5"') + c(4, 0, 13, '#bff3ff', ' stroke="#8a5a00" stroke-width="5"') + p('M62,-6 L86,-22 V22 L62,8Z', '#c98a10')) +
                an(486, 214, 1.25, n(4, function (k) { return l('M' + (-30 + k * 20) + ',34 q' + (k % 2 ? 22 : -22) + ',22 0,44 q' + (k % 2 ? -14 : 14) + ',10 ' + (k < 2 ? -8 : 8) + ',14', '#d65bd0', 13); }) + p('M-46,30 Q-62,-60 0,-62 Q62,-60 46,30 Q0,48 -46,30Z', '#e874e0') + c(-16, -10, 12, '#fff') + c(18, -10, 12, '#fff') + c(-13, -8, 5.5, '#201040') + c(16, -8, 5.5, '#201040') + l('M-10,16 Q2,27 14,16', '#7a2a80', 4)) +
                p('M0,302 Q150,282 300,302 Q450,320 600,294 L600,400 L0,400Z', '#1d5a7a') + n(6, function (i) { var x = [16, 58, 208, 392, 566, 590][i]; return l('M' + x + ',312 q-16,-26 0,-50 q16,-24 0,-50', i % 2 ? '#ff7a8a' : '#36c98a', 9); }) +
                n(14, function (i) { return c((z(i, 51) * 600).toFixed(0), (z(i, 52) * 280).toFixed(0), (3 + z(i, 53) * 6).toFixed(0), 'none', ' stroke="#bff3ff" stroke-width="2" opacity=".7"'); }) + p('M96,330 q22,-30 44,0Z M96,332 q22,20 44,0Z', '#ffb3d1') + c(118, 330, 6, '#fff');
        },
        wueste: function () {
            return himmel('wue', '#f2803c', '#ffc27a', '#ffe9b8') + c(140, 84, 44, '#fff3b0') + c(226, 56, 20, '#ffdf8a') + p('M150,296 L300,96 L450,296Z', '#e0a04a') + p('M300,96 L450,296 L330,296Z', '#b97a30') + l('M262,148 H338 M224,198 H376 M188,248 H412', '#a86c28', 3, ' opacity=".6"') + p('M276,296 V246 Q300,222 324,246 V296Z', '#4a2a14') + p('M284,296 V250 Q300,234 316,250 V296Z', '#29e6ff', ' opacity=".75"') +
                p('M420,296 L510,176 L600,296Z', '#d2903e') + p('M510,176 L600,296 L530,296Z', '#a86c28') + p('M0,300 Q120,250 260,300 Q420,330 600,280 L600,400 L0,400Z', '#f0c06a') + p('M0,346 Q160,310 330,350 Q470,376 600,340 L600,400 L0,400Z', '#dca34c') +
                an(66, 322, 1, r(-13, -112, 26, 114, '#3f9a55', ' rx="13"') + l('M-12,-46 H-36 V-76 M12,-62 H36 V-94', '#3f9a55', 18) + l('M0,-100 V-6', '#2b7a40', 3) + c(0, -114, 8, '#ff6b9a')) + an(560, 330, 0.7, r(-13, -92, 26, 94, '#3f9a55', ' rx="13"') + l('M12,-42 H34 V-70', '#3f9a55', 18)) +
                an(478, 318, 1, l('M-34,0 V-40 M-18,0 V-40 M22,0 V-40 M36,0 V-40', '#9a6630', 8) + p('M-42,-34 Q-40,-64 -22,-62 Q-14,-88 0,-62 Q12,-88 24,-62 Q44,-60 42,-34Z', '#b87c3c') + l('M40,-46 Q60,-50 58,-84', '#b87c3c', 13) + e(66, -88, 15, 9, '#b87c3c') + c(66, -91, 2.4, '#111'));
        },
        vulkan: function () {
            return himmel('vul', '#1c0b24', '#7a1a34', '#ff7a30') + sterne(20, 100) + c(300, 40, 70, '#5a2a3c', ' opacity=".9"') + c(236, 62, 44, '#6b3346', ' opacity=".9"') + c(370, 58, 50, '#6b3346', ' opacity=".9"') + p('M270,110 Q250,40 290,20 Q286,60 306,34 Q330,70 326,110Z', '#ffc531') + p('M280,110 Q276,70 298,54 Q300,80 316,110Z', '#fff3a0') +
                p('M60,300 Q210,220 254,104 L346,104 Q390,220 540,300Z', '#3b1d2c') + p('M254,104 L346,104 Q352,120 360,136 Q340,124 326,148 Q312,122 300,150 Q286,122 268,146 Q262,124 242,136Z', '#ff8a1e') + p('M288,120 Q300,190 270,240 Q252,280 280,302 L330,302 Q350,262 318,236 Q300,196 312,120Z', '#ff6a1e') + p('M296,130 Q304,196 288,240 Q276,276 296,302 L312,302 Q324,268 302,238 Q296,196 304,130Z', '#ffd23c') +
                n(7, function (i) { return c([150, 196, 430, 470, 120, 500, 400][i], [90, 50, 60, 120, 150, 180, 20][i], [9, 6, 8, 11, 6, 7, 5][i], '#ff9a3c') + c([150, 196, 430, 470, 120, 500, 400][i] - 2, [90, 50, 60, 120, 150, 180, 20][i] - 2, 3, '#ffe98a'); }) +
                r(0, 296, 600, 104, '#ff5a1e') + p('M0,296 Q75,284 150,296 T300,296 T450,296 T600,296 V312 H0Z', '#ffd23c') + p('M90,400 L150,312 Q300,292 450,312 L510,400Z', '#43222f') + p('M150,312 Q300,292 450,312 Q300,328 150,312Z', '#6b3a48') + e(40, 350, 34, 10, '#43222f') + e(560, 356, 34, 10, '#43222f');
        },
        burg: function () {
            return himmel('bur', '#3b7fd8', '#9fd2ff', '#eaf8ff') + c(80, 70, 34, '#fff0a0') + an(500, 70, 0.9, e(0, 0, 60, 20, '#fff') + c(-20, -14, 22, '#fff') + c(16, -18, 26, '#fff')) + p('M0,300 Q120,220 300,250 Q480,214 600,300Z', '#7cc36a') +
                turm(118, 120, 56, 180, '#8d99ad', '#d23c3c') + turm(426, 120, 56, 180, '#8d99ad', '#d23c3c') + r(170, 176, 260, 124, '#aab5c6') + n(8, function (i) { return r(172 + i * 33, 160, 21, 20, '#aab5c6'); }) + turm(262, 96, 76, 120, '#9aa6ba', '#3a6fd8') + l('M146,46 V20 M454,46 V20 M300,-4 V-14', '#5a4632', 4) + p('M146,20 l30,9 l-30,9Z M454,20 l30,9 l-30,9Z', '#ffc531') +
                p('M258,300 V230 Q300,186 342,230 V300Z', '#4a3420') + l('M272,300 V222 M300,300 V210 M328,300 V222 M260,250 H340 M260,276 H340', '#2c1e12', 4) + r(136, 160, 18, 28, '#2f3d57', ' rx="9"') + r(446, 160, 18, 28, '#2f3d57', ' rx="9"') + r(288, 124, 24, 32, '#ffe07a', ' rx="12"') + r(196, 212, 18, 28, '#2f3d57', ' rx="9"') + r(386, 212, 18, 28, '#2f3d57', ' rx="9"') +
                r(0, 298, 600, 102, '#5fae4e') + p('M0,316 Q300,296 600,316 V350 Q300,330 0,350Z', '#4aa3df') + p('M250,298 H350 L384,400 H216Z', '#a8713e') + l('M244,318 H356 M238,340 H362 M230,364 H370', '#7a4e28', 4) + n(5, function (i) { return c([40, 90, 500, 545, 580][i], [372, 386, 380, 366, 388][i], 6, ['#ff6b9a', '#ffe23c', '#fff'][i % 3]); });
        },
        pirat: function () {
            return himmel('pir', '#1590cc', '#7fdcff', '#fff0c2') + c(500, 74, 40, '#fff6b8') + r(0, 220, 600, 90, '#1f7fc0') + l('M20,244 q20,-10 40,0 t40,0 M420,250 q20,-10 40,0 t40,0 M500,232 q14,-8 28,0', '#bfeaff', 4) +
                an(292, 236, 1.15, l('M0,0 V-168', '#6b4024', 9) + p('M-70,-140 Q0,-166 70,-140 Q80,-94 66,-52 Q0,-74 -66,-52 Q-80,-94 -70,-140Z', '#f6f1e2') + e(0, -104, 20, 18, '#33291f') + r(-11, -92, 22, 12, '#33291f', ' rx="3"') + c(-8, -106, 5, '#f6f1e2') + c(8, -106, 5, '#f6f1e2') + l('M-30,-76 L30,-124 M30,-76 L-30,-124', '#33291f', 5, ' opacity=".35"') + p('M0,-168 L42,-178 L0,-190Z', '#e53935') + p('M-104,-34 H-60 V-18 H64 V-40 H112 Q104,16 72,30 H-68 Q-96,18 -104,-34Z', '#8a5230') + l('M-96,-6 H102', '#ffc531', 6) + c(-40, 10, 7, '#2c1a10') + c(0, 10, 7, '#2c1a10') + c(40, 10, 7, '#2c1a10')) +
                p('M0,300 Q90,262 210,290 Q300,312 420,292 Q520,270 600,296 L600,400 L0,400Z', '#f4d58a') + p('M0,366 Q200,340 600,372 L600,400 L0,400Z', '#e2ba66') + an(70, 316, 1.25, PALME) + an(548, 306, 0.95, PALME) +
                an(446, 344, 1, r(-40, -34, 80, 36, '#8a5230') + p('M-40,-34 Q-38,-66 0,-66 Q38,-66 40,-34Z', '#a5673c') + p('M-34,-34 Q0,-54 34,-34Z', '#ffd23c') + r(-40, -38, 80, 7, '#ffc531') + r(-7, -40, 14, 18, '#ffc531') + c(-52, 0, 7, '#ffd23c') + c(54, -2, 7, '#ffd23c')) + l('M160,350 l22,22 M182,350 l-22,22', '#e53935', 8);
        },
        spuk: function () {
            return himmel('spu', '#120d30', '#3d2a72', '#8a5ab0') + sterne(45, 200) + c(450, 84, 52, '#fff2c0') + c(432, 72, 8, '#e8d79a') + c(468, 100, 11, '#e8d79a') + p('M0,300 Q140,230 300,244 Q470,226 600,300Z', '#241a4a') +
                turm(150, 130, 54, 170, '#2d2156', '#1a1238') + turm(396, 150, 54, 150, '#2d2156', '#1a1238') + r(200, 180, 200, 120, '#352766') + turm(262, 100, 76, 150, '#3b2c70', '#1a1238') + n(5, function (i) { return p('M' + [168, 414, 288, 222, 354][i] + ',' + [186, 200, 156, 232, 232][i] + ' v-18 q12,-16 24,0 v18Z', i % 2 ? '#ffb03c' : '#ffe07a'); }) +
                p('M266,300 V246 Q300,214 334,246 V300Z', '#140e2c') + p('M276,300 V250 Q300,228 324,250 V300Z', '#7dffb0', ' opacity=".55"') + n(4, function (i) { return l('M' + [70, 530, 340, 210][i] + ',' + [90, 150, 40, 60][i] + ' q10,-14 20,0 q10,-14 20,0', '#0d0922', 7); }) +
                p('M0,300 Q300,282 600,300 L600,400 L0,400Z', '#2a3d3a') + p('M270,298 H330 L392,400 H208Z', '#6a5a8a') + an(92, 236, 1.2, GEIST) + an(530, 250, 0.95, GEIST) +
                n(3, function (i) { return an([56, 500, 560][i], [346, 356, 338][i], [1, 1.1, 0.8][i], e(0, 0, 32, 25, '#ff8a1e') + e(0, 0, 14, 25, '#ffa23c') + r(-4, -34, 8, 12, '#3f8a3c') + p('M-18,-6 l8,-10 l6,10Z M6,-6 l6,-10 l8,10Z', '#3a1a08') + p('M-18,5 Q0,22 18,5 L10,8 L4,5 L-4,8 L-10,5Z', '#3a1a08')); });
        },
        pokal: function () {
            return himmel('pok', '#0f1850', '#40309a', '#ff7ec2') + sterne(20, 90) + n(3, function (k) { return p('M0,' + (150 + k * 40) + ' Q300,' + (110 + k * 40) + ' 600,' + (150 + k * 40) + ' V' + (194 + k * 40) + ' Q300,' + (154 + k * 40) + ' 0,' + (194 + k * 40) + 'Z', ['#26227a', '#302a90', '#3b34a8'][k]) + n(24, function (i) { var x = i * 26 + (k % 2 ? 13 : 0); return c(x, (172 + k * 40 - 40 * Math.sin(x / 600 * Math.PI) * 0.5).toFixed(0), 9, ['#ff4d4d', '#ffe23c', '#4fdc5a', '#38b6ff', '#ff86d0', '#fff'][(i * 5 + k) % 6]); }); }) +
                p('M60,0 L-60,290 H120Z M540,0 L480,290 H660Z', '#fff', ' opacity=".13"') + p('M200,0 L260,300 H380 L250,0Z', '#fff', ' opacity=".1"') +
                r(0, 284, 600, 116, '#3b3f55') + n(20, function (i) { return r(i * 30, 284, 30, 9, i % 2 ? '#fff' : '#e53935'); }) + n(5, function (i) { return p('M' + (30 + i * 124) + ',346 h62 l-6,11 h-62Z', '#fff'); }) +
                an(300, 262, 1.35, p('M-46,-112 H46 Q46,-46 14,-36 V-14 H30 V0 H-30 V-14 H-14 V-36 Q-46,-46 -46,-112Z', '#ffc531') + l('M-46,-98 Q-78,-98 -70,-70 Q-62,-52 -36,-56 M46,-98 Q78,-98 70,-70 Q62,-52 36,-56', '#ffb300', 9) + p('M-34,-104 H-20 Q-20,-64 -8,-50 Q-32,-60 -34,-104Z', '#fff3b0') + p('M0,-98 l6,13 l14,2 l-10,10 l2,14 l-12,-7 l-12,7 l2,-14 l-10,-10 l14,-2Z', '#ff7a1e') + r(-42, 0, 84, 20, '#8a4a1a', ' rx="4"')) +
                [[70, 1], [530, -1]].map(function (f) { return an(f[0], 292, 1, l('M0,0 V-120', '#d8dee8', 7) + '<g transform="scale(' + f[1] + ',1)">' + n(12, function (i) { return r(4 + i % 4 * 18, -120 + Math.floor(i / 4) * 18, 18, 18, (i % 4 + Math.floor(i / 4)) % 2 ? '#111' : '#fff'); }) + '</g>'); }).join('');
        },
        drache: function () {
            return himmel('dra', '#3a0f3a', '#c0405a', '#ffc070') + c(300, 128, 86, '#ffe7a0') + p('M-10,300 L90,150 L170,250 L230,300Z', '#5a2246') + p('M610,300 L520,140 L430,250 L370,300Z', '#5a2246') + p('M130,300 L270,96 L330,96 L470,300Z', '#6f2d4e') + p('M270,96 L330,96 L348,122 L320,136 L300,116 L276,138 L252,122Z', '#fff0e0') +
                r(262, 66, 76, 32, '#c62828') + p('M244,68 Q300,40 356,68 L344,52 Q300,28 256,52Z', '#2a1a30') + r(290, 76, 20, 22, '#ffe07a') +
                l('M470,286 Q560,250 480,210 Q380,190 250,214 Q130,232 170,170 Q190,140 150,124', '#1f7a4a', 40) + l('M470,286 Q560,250 480,210 Q380,190 250,214 Q130,232 170,170 Q190,140 150,124', '#36b06a', 30) + l('M470,290 Q548,250 474,218 Q380,200 254,224', '#ffe07a', 7, ' stroke-dasharray="12 12"') +
                an(126, 112, 1.3, p('M-52,8 Q-60,-16 -30,-20 Q-20,-46 12,-42 Q46,-40 44,-8 Q44,20 14,24 L-34,26 Q-52,24 -52,8Z', '#36b06a') + p('M10,-40 L22,-72 L30,-36Z M-10,-38 L-6,-66 L8,-40Z', '#ffc531') + c(0, -14, 10, '#fff') + c(-2, -13, 5, '#111') + c(-42, -2, 3, '#14502f') + l('M-46,14 Q-26,20 -6,10', '#14502f', 4) + l('M-46,4 Q-72,-4 -78,14 M-44,10 Q-64,18 -66,34', '#ffc531', 4)) +
                p('M0,302 Q150,284 300,300 Q450,316 600,292 L600,400 L0,400Z', '#4a1c3c') + p('M240,300 H360 L430,400 H170Z', '#a8604a') + [[70, 0], [530, 0]].map(function (t) { return an(t[0], 318, 1, r(-9, -92, 18, 94, '#c62828') + p('M-34,-92 Q0,-108 34,-92 L26,-106 Q0,-120 -26,-106Z', '#2a1a30') + e(0, -60, 15, 18, '#ffcf4a') + r(-8, -80, 16, 5, '#2a1a30') + r(-8, -44, 16, 5, '#2a1a30')); }).join('') +
                n(12, function (i) { return c((z(i, 61) * 600).toFixed(0), (z(i, 62) * 260).toFixed(0), 2.5, '#ffe9a0', ' opacity=".8"'); });
        }
    };
    var gemalt = {};
    function svg(id, klasse) {          /* das ganze Bild; xmlns, damit es auch als Datei-Adresse taugt */
        if (!BILD[id]) { return ''; }
        gemalt[id] = gemalt[id] || BILD[id]();
        return '<svg xmlns="http://www.w3.org/2000/svg" ' + (klasse ? 'class="' + klasse + '" ' : '') + 'viewBox="0 0 600 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + gemalt[id] + '</svg>';
    }
    function adresse(id) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg(id)).replace(/'/g, '%27') + '")'; }

    /* ---------- Neue im Team (Form wie LISTE in mod/crew.js) ---------- */
    function bot(name, farbe, c2, c3, eigenart, hallo, sprueche, t) {
        return {
            name: name, farbe: farbe, eigenart: eigenart, hallo: hallo, sprueche: sprueche,
            cfg: {
                teile: {
                    kopf: 'kopf-' + t[0], visier: 'visier-' + t[1], torso: 'torso-' + t[2], kern: 'kern-' + t[3], arme: ['arme-' + t[4], 'arme-' + t[4]], haende: ['haende-' + t[5], 'haende-' + t[5]],
                    schultern: ['schultern-' + t[6], 'schultern-' + t[6]], beine: 'beine-' + t[7], fuesse: 'fuesse-' + t[8], ruecken: 'ruecken-' + t[9]
                }, farben: { c1: farbe, c2: c2, c3: c3 }
            }
        };
    }
    var CREW = [
        bot('Flocke', '#4fc3f7', '#ffffff', '#b388ff', 'hat nie kalte Füße', 'Ich bin Flocke. Ich habe nie kalte Füße!', ['Eis? Ja bitte, zehn Kugeln!', 'Ich rutsche schon mal vor.', 'Brrr! Herrlich frisch hier!', 'Meine Nase ist ein Eiszapfen.'],
            ['tier-a', 'weltraum-a', 'weltraum-b', 'elementar-b', 'tier-a', 'weltraum-a', 'weltraum-a', 'tier-b', 'weltraum-b', 'weltraum-a']),
        bot('Rexo', '#7cb342', '#5d4037', '#ffe23c', 'stampft am lautesten', 'Ich bin Rexo. Ich stampfe am lautesten!', ['Roooar! Das heißt Hallo.', 'Stampf, stampf! Ich komme!', 'Ich habe Hunger auf Schrauben.', 'Wer kitzelt mich am Schwanz?'],
            ['dino-b', 'dino-a', 'dino-b', 'dino-a', 'dino-a', 'dino-b', 'gigant-b', 'dino-b', 'gigant-a', 'dino-a']),
        bot('Perla', '#ec407a', '#e0f7fa', '#29e6ff', 'taucht am tiefsten', 'Ich bin Perla. Ich tauche am tiefsten!', ['Blubb, blubb! Schön hier!', 'Ich kann die Luft anhalten. Immer!', 'Die Fische kennen mich alle.', 'Wer schwimmt mit mir um die Wette?'],
            ['weltraum-b', 'flieger-a', 'rettung-b', 'weltraum-a', 'flieger-a', 'rettung-a', 'flieger-b', 'weltraum-a', 'flieger-a', 'flieger-b']),
        bot('Sando', '#e0a52e', '#6d4c2f', '#ff7a1e', 'verläuft sich nie', 'Ich bin Sando. Ich verlaufe mich nie!', ['Sand im Getriebe? Kenne ich!', 'Immer der Nase nach.', 'Heiß? Das ist doch lauwarm!', 'Ich finde jeden Weg.'],
            ['tier-b', 'baustelle-a', 'tier-a', 'gigant-a', 'baustelle-a', 'tier-b', 'tier-a', 'baustelle-a', 'tier-a', 'baustelle-a']),
        { name: 'Kritzel', farbe: '#00a99d', krakel: true, eigenart: 'malt alles bunt an', hallo: 'Ich bin Kritzel. Ich male jetzt nur noch schöne Sachen!', sprueche: ['Hihi! Krakel ist mein großer Bruder!', 'Ich habe nur ein bisschen gekritzelt.', 'Darf ich deinen Roboter anmalen?', 'Ich kann schneller rennen als Krakel!'] },
        bot('Ferro', '#90a4ae', '#37474f', '#ff5252', 'beschützt alle', 'Ich bin Ferro. Ich beschütze euch alle!', ['Schild hoch, Team!', 'Ein Ritter hat immer frisches Öl.', 'Wer da? Ach, du bist es!', 'Meine Rüstung quietscht ein bisschen.'],
            ['gigant-b', 'rettung-a', 'gigant-b', 'rettung-b', 'gigant-b', 'gigant-a', 'rettung-b', 'gigant-b', 'rettung-b', 'rettung-a']),
        bot('Rosti', '#c0592b', '#4e342e', '#ffd23c', 'findet jeden Schatz', 'Ich bin Rosti. Ich finde jeden Schatz!', ['Ahoi, du alter Schraubendreher!', 'Rost ist nur roter Glitzer.', 'Wo ein Kreuz ist, da ist Gold!', 'Land in Sicht!'],
            ['baustelle-b', 'flieger-b', 'flieger-a', 'baustelle-b', 'flieger-b', 'baustelle-a', 'baustelle-b', 'flieger-b', 'baustelle-b', 'flieger-a']),
        bot('Buhu', '#b39ddb', '#311b92', '#7dff5a', 'erschreckt sich selbst', 'Ich bin Buhu. Manchmal erschrecke ich mich selbst!', ['Buh! Huch, das war ja ich.', 'Im Dunkeln leuchte ich am schönsten.', 'Ich kann durch Wände. Fast immer.', 'Geister mögen Kekse. Ich auch!'],
            ['elementar-b', 'ninja-b', 'elementar-a', 'weltraum-b', 'elementar-a', 'elementar-a', 'elementar-b', 'elementar-a', 'elementar-a', 'elementar-a']),
        bot('Zack', '#ffd600', '#212121', '#ff1744', 'ist schneller als der Wind', 'Ich bin Zack. Ich bin schneller als der Wind!', ['Zack! Schon wieder da!', 'Auf die Plätze, fertig, los!', 'Ich parke nie. Ich rase!', 'Den Pokal teilen wir uns.'],
            ['flieger-a', 'hightech-b', 'hightech-b', 'flieger-a', 'hightech-a', 'flieger-a', 'hightech-b', 'hightech-b', 'hightech-a', 'hightech-b']),
        { name: 'Knurps', farbe: '#ef6c00', krakel: true, eigenart: 'brummt nur noch vor Freude', hallo: 'Ich bin Onkel Knurps. Teilen macht ja viel mehr Spaß!', sprueche: ['Brumm! Das heißt: Ich habe euch lieb.', 'Mein Bart ist aus echtem Draht.', 'Früher war alles aus Holz. Sogar ich!', 'Wer will auf meinen Schultern reiten?'] }
    ];

    LB.fernwelt = { KAPITEL: KAPITEL, GEBIETE: GEBIETE, WELT: WELT, CREW: CREW, svg: svg, adresse: adresse };
})();
