/* Musik: leise Hintergrundmusik im Kreis, ganz aus dem Tongenerator des Browsers (keine Dateien, kein Netz).
   Ein kleiner Taktgeber auf der Uhr des Tongenerators plant immer nur die naechste Viertelsekunde ein: Bass, weiche Flaeche,
   einfache Melodie, leichtes Schlagwerk. Alles laeuft durch EINEN Regler mit sanftem Tiefpass, damit nichts gegen Pikos
   Stimme oder das Lesen anspielt.
   - Welches Stueck: nach dem Bildschirm (LB.an('schirm')). Hangar-Bildschirme = hangar, Lese-Runde = Stueck des Gebiets,
     Spass-Spiel = spass, Tor = tor, Sieg = Fanfare und danach hangar, feierabend / intro = nacht, Disco und Eltern = still.
   - Abwechslung (0.6.0, erste Rueckmeldung: "zu laut und langweilig"): TOEPFE = mehrere Stuecke je Stimmung, der zweite Durchlauf klingt anders
     (andere Klangfarbe, ein Ton hoeher), nach etwa einer Minute kommt das naechste Stueck.
   - Lesen geht vor: in Lese-Runden (und auf den Bildschirmen tandem, funk-lesen) halbe Lautstaerke, dumpfer, und die Melodie spielt nur
     leise und jeden zweiten Zweitakter (ganz ohne war es langweilig).
     Spricht Piko (LB.fx.sag, LB.ton.sprich), wird es fuer mindestens 2,5 Sekunden noch leiser.
   - Von aussen: LB.musik.spiele(name), .stopp(), .leise(), .jetzt(), .stuecke(); zum Nachsehen .zustand() und .plan(name).
   - Lautstaerke: Regler im Elternbereich (LB.ton.kanal('musik')); LB.stand.einstellungen.musik = false heisst aus und wird laufend nachgesehen.
   - Start erst nach der ersten Beruehrung; Seite im Hintergrund = still.
   Aufbau: ST = die Stuecke als Text, bau() uebersetzt sie, maschine(ac) spielt auf einem beliebigen Tongenerator
   (der Test nimmt einen OfflineAudioContext), der Rest unten ist die Steuerung fuer die App. */
(function () {
    'use strict';
    var LB = window.LB;

    /* ---------- Noten und Akkorde ---------- */
    var TON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
    function vorz(z) { return z === '#' ? 1 : (z === 'b' ? -1 : 0); }
    function midi(name) {                                   /* 'F#4', 'Bb3' (B = englisches B, also deutsches H) */
        var m = /^([A-H])([#b]?)(\d)$/.exec(name);
        if (!m) { throw new Error('Musik: Note "' + name + '" verstehe ich nicht'); }
        return TON[m[1]] + vorz(m[2]) + 12 * (parseInt(m[3], 10) + 1);
    }
    function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    /* Toene der Flaeche je Akkordart (Halbtoene ueber dem Grundton); bei Septakkorden spielt den Grundton nur der Bass */
    var AKKORD = { '': [0, 4, 7], m: [0, 3, 7], sus2: [0, 2, 7], sus4: [0, 5, 7], '5': [0, 7], maj7: [4, 7, 11], m7: [3, 7, 10], '7': [4, 7, 10] };
    var STUFE = { '1': 0, '2': 2, '4': 5, '5': 7, '6': 9, '7': 10, '8': 12 };
    function akkord(name, padTief, bassTief) {
        var m = /^([A-H])([#b]?)(.*)$/.exec(name), pc, iv, toene;
        if (!m || !AKKORD[m[3]]) { throw new Error('Musik: Akkord "' + name + '" verstehe ich nicht'); }
        pc = (TON[m[1]] + vorz(m[2]) + 12) % 12; iv = AKKORD[m[3]];
        toene = iv.map(function (x) { return padTief + (((pc + x - padTief) % 12) + 12) % 12; }).sort(function (a, b) { return a - b; });
        if (toene.length < 3) { toene.push(toene[0] + 12); }
        return { n: name, pc: pc, toene: toene, grund: bassTief + (((pc - bassTief) % 12) + 12) % 12, terz: iv.indexOf(3) >= 0 ? 3 : (iv.indexOf(4) >= 0 ? 4 : 7) };
    }

    /* ---------- Die Stuecke ----------
       bpm = Schlaege je Minute, takt = Schritte je Takt, teiler = Schritte je Schlag (16 / 4 = Vierviertel in Sechzehnteln,
       12 / 3 = Zwoelfachtel, 12 / 4 = Dreiviertel). Alle Zeilen: Takte mit | getrennt; "x*3" = dreimal; zu wenige Takte = im Kreis.
       akk   Akkord je Takt ("F G" = zwei halbe Takte)
       bass  je Schritt ein Zeichen: 1 Grundton, 3 Terz, 5 Quinte, 8 Oktave, - halten, . Pause
       arp   je Schritt: 0 1 2 = Ton des Akkords von unten, 3 = der unterste eine Oktave hoeher
       lead  Noten mit Leerzeichen, gleich lang ueber den Takt verteilt; - halten, . Pause
       perc  je Klang ein Muster: x laut, o leise. k Trommel, b grosse Trommel, s Schnarre, h Becken kurz, r Rassel, z Becken lang,
             t Tick, u Tack, w Holz, d Tropfen, c Klirren
       echo  Nachhall fuer Melodie, Arpeggio und die hellen Schlaege: zeit in Schritten
       leiter  die Toene der Tonart: plan() meldet jeden Ton, der nicht dazugehoert (Tippfehler hoert hier niemand) */
    var ST = {
        /* Hangar: ruhig und ein bisschen stolz. D-Dur, 84 */
        hangar: {
            tonart: 'D-Dur', leiter: 'D E F# G A B C#', bpm: 84, takt: 16, teiler: 4, laut: 1.0,
            akk: 'D|A|Bm|G|D|G|Em|A|G|D|Em|A|G|D|A|A',
            pad: { form: 'triangle', laut: 0.05, an: 0.3, tief: 57 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.9, tief: 43, m: '1-----..5--.1--.|1-----..1--.5--.' },
            lead: { form: 'triangle', laut: 0.1, kurz: 0.92, an: 0.02,
                m: 'F#4 - A4 - D5 - - -|E5 - C#5 - A4 - - -|D5 - B4 - F#4 - B4 -|D5 - - B4 G4 - - .|' +
                   'F#4 - A4 - D5 - F#5 -|G5 - - F#5 D5 - B4 -|E5 - - G5 E5 - B4 -|C#5 - E5 - A4 - - .|' +
                   'B4 - D5 - G5 - - -|F#5 - - D5 A4 - - -|G4 - B4 - E5 - - -|E5 - C#5 - A4 - - .|' +
                   'B4 - D5 - G5 - B5 -|A5 - - F#5 D5 - - -|E5 - - C#5 E5 - A5 -|A5 - - - . . A4 -' },
            perc: { k: 'x.......o.......', h: '....o.......o.o.' }
        },
        /* Robo-Werkstatt: tickend, mechanisch. G-Dur, 108 */
        werkstatt: {
            tonart: 'G-Dur', leiter: 'G A B C D E F#', bpm: 108, takt: 16, teiler: 4, laut: 1.4,
            akk: 'G|G|C|G|Em|C|D|D',
            pad: { form: 'triangle', laut: 0.04, an: 0.08, tief: 55 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.55, tief: 43, m: '1.1.5.1.1.1.5.8.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.6, an: 0.005,
                m: 'G4 . B4 . D5 . B4 .|G4 . B4 . D5 E5 D5 .|C5 . E5 . G5 . E5 .|D5 . B4 . G4 . . .|' +
                   'E5 . G5 . B4 . E5 .|C5 . E5 . G5 E5 C5 .|D5 . F#5 . A5 . F#5 .|D5 E5 F#5 A5 . . D5 .' },
            perc: { t: 'x...x...x...x...', u: '..x...x...x...x.', c: '............o...|......o.....x...', k: 'x.......o.......' }
        },
        /* Kristallhoehle: hallend, glaesern. f-Moll, 72 */
        hoehle: {
            tonart: 'f-Moll', leiter: 'F G Ab Bb C Db Eb', bpm: 72, takt: 16, teiler: 4, laut: 1.0,
            akk: 'Fm|Db|Ab|Eb|Fm|Db|Bbm|Cm',
            echo: { zeit: 3, rueck: 0.42, nass: 0.5 },
            pad: { form: 'sine', laut: 0.055, an: 0.7, ab: 0.5, tief: 53 },
            bass: { form: 'warm', laut: 0.12, kurz: 0.95, tief: 41, m: '1-------------..' },
            arp: { form: 'sine', laut: 0.035, okt: 2, kurz: 1, glocke: true, nach: 0.5, m: '....2.......0...|..........1.....' },
            lead: { form: 'sine', laut: 0.085, kurz: 1, an: 0.004, glocke: true, nach: 0.6,
                m: 'C6 . . Ab5 . . F5 .|Ab5 . . F5 . . Db5 .|Eb6 . . C6 . . Ab5 .|Bb5 . . G5 . Eb5 . .|' +
                   'F5 . Ab5 . C6 . F6 .|F6 . . Db6 . . Ab5 .|Bb5 . . Db6 . F5 . .|G5 . . C6 . . Eb6 .' },
            perc: { d: '..........x.....|......o.........', b: 'o...............|................' }
        },
        /* Nebelpfad: geheimnisvoller Ninja-Pfad. a-Moll-Pentatonik (A C D E G), 92 */
        nebel: {
            tonart: 'a-Moll pentatonisch', leiter: 'A C D E G', bpm: 92, takt: 16, teiler: 4, laut: 1.0,
            akk: 'A5|A5|G5|A5|D5|C5|G5|A5',
            echo: { zeit: 2, rueck: 0.25, nass: 0.28 },
            pad: { form: 'triangle', laut: 0.05, an: 0.45, tief: 55 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.8, tief: 43, m: '1.....1...5...1.|1.....1...5.8...' },
            lead: { form: 'triangle', laut: 0.11, kurz: 0.95, an: 0.04, bieg: 2,
                m: 'E5 - - D5 E5 - A4 -|C5 - D5 - E5 - - .|G5 - - E5 D5 - G4 -|A4 - C5 - A4 - - .|' +
                   'D5 - - E5 G5 - A5 -|G5 - E5 - C5 - D5 -|E5 - D5 - C5 D5 G4 -|A4 - - - . . E4 -' },
            perc: { b: 'x.........o.....|x.......o.o.....', w: '......x.........|......x.....o.x.', r: '..o...o...o...o.' }
        },
        /* Himmelstation: schwebend, hell. A-Dur im Zwoelfachtel, 69 */
        himmel: {
            tonart: 'A-Dur', leiter: 'A B C# D E F# G#', bpm: 69, takt: 12, teiler: 3, laut: 1.0,
            akk: 'Dmaj7|E|F#m7|C#m7|Dmaj7|E|A|A',
            echo: { zeit: 3, rueck: 0.3, nass: 0.3 },
            pad: { form: 'sine', laut: 0.06, an: 0.6, ab: 0.4, tief: 57 },
            bass: { form: 'warm', laut: 0.12, kurz: 0.95, tief: 45, m: '1----.5----.' },
            arp: { form: 'triangle', laut: 0.03, okt: 1, kurz: 0.9, m: '012.12012.12' },
            lead: { form: 'sine', laut: 0.1, kurz: 0.95, an: 0.03,
                m: 'F#5 - - A5 - - C#6 - - A5 - -|B5 - - G#5 - - E5 - - G#5 - B5|C#6 - - - - A5 F#5 - - A5 - -|G#5 - - E5 - - B5 - - - - -|' +
                   'A5 - - F#5 - - D6 - - C#6 - -|B5 - - - - G#5 E5 - - B5 - -|C#6 - - - - - A5 - - E5 - -|A5 - - - - - . . . E5 - -' },
            perc: { r: 'o..o..o..o..', k: 'o...........' }
        },
        /* Sternentor: weit, heldenhaft. B-Dur, 100 */
        stern: {
            tonart: 'B-Dur', leiter: 'Bb C D Eb F G A', bpm: 100, takt: 16, teiler: 4, laut: 1.4,
            akk: 'Bb|F|Gm|Eb|Bb|F|Eb|F|Gm|Eb|Bb|F|Gm|Eb|F|F',
            pad: { form: 'warm', laut: 0.04, an: 0.2, tief: 58 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.85, tief: 41, m: '1.....1.5...8.5.|1.....1.5...1...' },
            lead: { form: 'sawtooth', laut: 0.05, kurz: 0.92, an: 0.03,
                m: 'Bb4 - - Bb4 F5 - - -|F5 - Eb5 D5 C5 - - -|D5 - - D5 G5 - - -|G5 - F5 Eb5 F5 - - .|' +
                   'Bb4 - - Bb4 F5 - - -|F5 - G5 A5 C6 - - -|Bb5 - - G5 Eb5 - G5 -|F5 - - - . . F5 -|' +
                   'G5 - - Bb5 D6 - - -|Eb6 - D6 Bb5 G5 - - -|F5 - - Bb5 D6 - - -|C6 - Bb5 A5 F5 - - .|' +
                   'G5 - - Bb5 D6 - - -|Eb6 - - D6 Bb5 - G5 -|A5 - - C6 F5 - A5 -|C6 - - - - - . .' },
            perc: { k: 'x.....o.x.......', s: '....x.......x...*15|....x.....o.xxxx', h: 'o.o.o.o.o.o.o.o.', z: 'o...............|................*7' }
        },
        /* Spass-Spiele: schnell und huepfend. F-Dur, 138 */
        spass: {
            tonart: 'F-Dur', leiter: 'F G A Bb C D E', bpm: 138, takt: 16, teiler: 4, laut: 1.2,
            akk: 'F|F|Bb|F|Dm|Bb|C|C|Bb|F|Gm|C|Bb|F|C|C',
            pad: { form: 'triangle', laut: 0.035, an: 0.03, tief: 57 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.55, tief: 41, m: '1.8.1.8.1.8.1.8.' },
            lead: { form: 'square', laut: 0.05, kurz: 0.62, an: 0.005,
                m: 'A4 C5 F5 . A5 . F5 .|C5 . A4 C5 F5 - . .|D5 F5 Bb5 . D6 . Bb5 .|A5 . F5 . C5 - . .|' +
                   'D5 F5 A5 . D5 F5 A5 .|Bb5 . G5 . F5 . D5 .|E5 G5 C6 . Bb5 . G5 .|E5 . G5 . C6 . C5 C5|' +
                   'D5 . F5 . Bb5 . F5 D5|C5 . F5 . A5 . F5 .|Bb4 D5 G5 . Bb5 . G5 .|E5 . G5 . C6 - . .|' +
                   'D6 . Bb5 . F5 . D5 F5|A5 . F5 . C5 . A4 C5|E5 G5 Bb5 . G5 . E5 .|C5 E5 G5 C6 . C6 . .' },
            perc: { k: 'x...x...x...x...', s: '....x.......x...*7|....x.......x.xx', h: '..x...x...x...x.' }
        },
        /* Tor: Spannung. d-Moll, 112 */
        tor: {
            tonart: 'd-Moll', leiter: 'D E F G A Bb C C#', bpm: 112, takt: 16, teiler: 4, laut: 1.0,
            akk: 'Dm|Dm|Bb|A|Dm|Dm|Gm|A',
            pad: { form: 'warm', laut: 0.04, an: 0.15, tief: 50 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.5, tief: 38, m: '1.1.1.1.1.1.1.1.*3|1.1.1.1.1.5.1.5.' },
            arp: { form: 'triangle', laut: 0.035, okt: 1, kurz: 0.7, m: '0.1.2.1.0.1.2.1.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.9, an: 0.01,
                m: 'D5 - . D5 F5 - E5 -|D5 - . A4 D5 - - .|D5 - . D5 F5 - G5 -|E5 - . C#5 A4 - - .|' +
                   'A5 - . A5 G5 - F5 -|E5 - F5 - D5 - - .|G5 - . Bb5 A5 - G5 -|A5 - - - C#5 - E5 -' },
            perc: { b: 'x.......x..o....', t: '..o...o...o...o.', s: '............o...' }
        },
        /* Sieg: kurze Fanfare, einmal. C-Dur, 132 */
        sieg: {
            tonart: 'C-Dur', leiter: 'C D E F G A B', bpm: 132, takt: 16, teiler: 4, laut: 1.3, einmal: true,
            akk: 'C|C|F G|C',
            pad: { form: 'warm', laut: 0.05, an: 0.04, tief: 55 },
            bass: { form: 'warm', laut: 0.16, kurz: 0.85, tief: 43, m: '1...1...1.5.1...|1...1...5...1...|1...1...1...1...|1-----------....' },
            arp: { form: 'triangle', laut: 0.05, okt: 1, kurz: 0.9, m: '................*3|0.1.2.3.2.3.....' },
            lead: { form: 'sawtooth', laut: 0.06, kurz: 0.9, an: 0.01,
                m: 'G4 G4 G4 C5 - - E5 -|G5 - - E5 G5 - - -|A5 - A5 A5 B5 - B5 B5|C6 - - - - - - .' },
            perc: { s: 'x.xxx...x.x.x...|x...x...x.x.xxxx|x.x.x.x.x.x.xxxx|x...............', k: 'x.......x.......*3|x...............', z: '................*3|x...............' }
        },
        /* Feierabend und Vorspann: Wiegenlied im Dreivierteltakt. Es-Dur, 60 */
        nacht: {
            tonart: 'Es-Dur', leiter: 'Eb F G Ab Bb C D', bpm: 60, takt: 12, teiler: 4, laut: 1.0,
            akk: 'Eb|Eb|Ab|Eb|Cm|Ab|Bb|Bb|Eb|Eb|Ab|Eb|Cm|Bb|Eb|Eb',
            echo: { zeit: 2, rueck: 0.2, nass: 0.22 },
            pad: { form: 'sine', laut: 0.05, an: 0.7, ab: 0.5, tief: 55 },
            bass: { form: 'warm', laut: 0.1, kurz: 0.95, tief: 39, m: '1----------.' },
            arp: { form: 'sine', laut: 0.04, okt: 0, kurz: 1, glocke: true, nach: 0.3, m: '....1...2...' },
            lead: { form: 'sine', laut: 0.1, kurz: 1, an: 0.006, glocke: true, nach: 0.5,
                m: 'G4 - Bb4 - Eb5 -|Bb4 - - - G4 -|Ab4 - C5 - Eb5 -|Bb4 - - - - -|C5 - Eb5 - G5 -|Eb5 - C5 - Ab4 -|Bb4 - D5 - F5 -|D5 - - - Bb4 -|' +
                   'G4 - Bb4 - Eb5 -|G5 - - - Eb5 -|Ab5 - Eb5 - C5 -|Bb4 - - - G4 -|C5 - Eb5 - C5 -|Bb4 - D5 - Bb4 -|Eb5 - - - - -|. . . . Bb4 -' },
            perc: {}
        },

        /* ===== Seit 0.6.0: Abwechslung. Eigene Stuecke, keine Vorlagen. Hangar, Spass, Tor und Lese-Runden haben je einen Topf (TOEPFE). ===== */
        /* Hangar 2: Funk mit springendem Bass. e-Moll, 104 */
        'hangar-funk': {
            tonart: 'e-Moll', leiter: 'E F# G A B C D', bpm: 104, takt: 16, teiler: 4, laut: 1.2,
            akk: 'Em|C|G|D|Em|Am|C|D',
            pad: { form: 'warm', laut: 0.03, an: 0.05, tief: 55 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.6, tief: 40, m: '1..1..8.1.5.1.8.|1..1..8.1.5.3.1.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.6, an: 0.005,
                m: 'E5 . G5 A5 . B5 A5 G5|E5 . G5 . E5 D5 E5 .|D5 . G5 B5 . A5 G5 D5|F#5 . A5 . F#5 E5 D5 .|' +
                   'B5 . B5 A5 G5 . E5 .|C6 . B5 A5 . G5 A5 .|G5 . E5 G5 C6 . B5 G5|A5 - F#5 . D5 . . .' },
            perc: { k: 'x.....x...x.....', s: '....x.......x..o', h: 'x.o.x.o.x.o.x.o.' }
        },
        /* Hangar 3: schaukelnd wie am Strand, Bass mit Luft. C-Dur, 78 */
        'hangar-strand': {
            tonart: 'C-Dur', leiter: 'C D E F G A B', bpm: 78, takt: 16, teiler: 4, laut: 1.2,
            akk: 'C|F|C|G|Am|F|G|C',
            echo: { zeit: 3, rueck: 0.3, nass: 0.3 },
            pad: { form: 'sine', laut: 0.03, an: 0.2, tief: 55 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.8, tief: 36, m: '..1...1.5...3...|1.....5.1.3.5...' },
            arp: { form: 'triangle', laut: 0.04, okt: 1, kurz: 0.5, m: '....0..1....2..1' },
            lead: { form: 'sine', laut: 0.09, kurz: 0.8, an: 0.01,
                m: 'G5 - . E5 G5 . A5 .|C6 - . A5 F5 . A5 .|G5 - . E5 C5 . E5 .|D5 . G5 . B4 . D5 .|' +
                   'C5 . E5 . A5 - G5 .|F5 . A5 . C6 - A5 .|B5 . A5 . G5 . D5 .|E5 - C5 - . . G4 .' },
            perc: { w: '....x.......x...', r: 'o.o.o.o.o.o.o.o.', k: 'x.......x.......' }
        },
        /* Hangar 4: wie ein altes Videospiel, aber gemuetlich. A-Dur, 116 */
        'hangar-pixel': {
            tonart: 'A-Dur', leiter: 'A B C# D E F# G#', bpm: 116, takt: 16, teiler: 4, laut: 1.2,
            akk: 'A|F#m|D|E|A|F#m|Bm|E',
            pad: { form: 'triangle', laut: 0.03, an: 0.05, tief: 57 },
            bass: { form: 'warm', laut: 0.13, kurz: 0.5, tief: 40, m: '1...1...5...8...|1...1...8...5...' },
            arp: { form: 'square', laut: 0.014, okt: 1, kurz: 0.6, m: '0.1.2.3.2.1.0.1.' },
            lead: { form: 'square', laut: 0.04, kurz: 0.7, an: 0.005,
                m: 'E5 - C#5 E5 A5 - G#5 A5|F#5 - C#5 F#5 A5 - F#5 .|F#5 - D5 F#5 B5 - A5 F#5|G#5 - E5 G#5 B5 - - .|' +
                   'C#6 - A5 C#6 B5 - A5 E5|A5 - F#5 C#5 F#5 - - .|D6 - C#6 B5 F#5 - B5 .|G#5 B5 E5 G#5 E5 - - .' },
            perc: { k: 'x.......x..o....', h: '..x...x...x...x.', s: '............x...' }
        },
        /* Spass 2: Rock mit treibendem Bass, fuer Helden. h-Moll, 150 */
        'spass-rock': {
            tonart: 'h-Moll', leiter: 'B C# D E F# G A', bpm: 150, takt: 16, teiler: 4, laut: 1.1,
            akk: 'B5|B5|G5|A5|B5|D5|G5|A5',
            pad: { form: 'sawtooth', laut: 0.02, an: 0.01, tief: 47 },
            bass: { form: 'warm', laut: 0.16, kurz: 0.8, tief: 35, m: '1.1.1.1.1.1.1.1.|1.1.1.1.1.1.5.8.' },
            lead: { form: 'sawtooth', laut: 0.05, kurz: 0.8, an: 0.008,
                m: 'B4 . B4 D5 . E5 F#5 .|F#5 E5 D5 . E5 D5 B4 .|G5 . F#5 D5 . E5 D5 .|E5 . C#5 . A4 . A4 C#5|' +
                   'B4 . D5 F#5 . B5 A5 F#5|A5 . F#5 D5 . F#5 A5 .|B5 . A5 G5 . F#5 D5 .|E5 F#5 E5 C#5 A5 - - .' },
            perc: { k: 'x..x..x.x..x....', s: '....x.......x...*7|....x.......xxxx', h: 'x.x.x.x.x.x.x.x.', z: 'x...............|................*3' }
        },
        /* Spass 3: Pixel-Rennen. C-Dur, 144 */
        'spass-pixel': {
            tonart: 'C-Dur', leiter: 'C D E F G A B', bpm: 144, takt: 16, teiler: 4, laut: 1.2,
            akk: 'C|G|Am|F|C|G|F G|C',
            pad: { form: 'triangle', laut: 0.02, an: 0.02, tief: 55 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.5, tief: 36, m: '1.8.5.8.1.8.5.8.' },
            arp: { form: 'square', laut: 0.013, okt: 1, kurz: 0.5, m: '012.012.012.012.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.6, an: 0.005,
                m: 'E5 . G5 . C6 . G5 E5|D5 . G5 . B5 . G5 .|C6 . B5 . A5 . E5 .|F5 A5 C6 . A5 . F5 .|' +
                   'G5 G5 E5 . G5 . C6 .|B5 B5 G5 . D5 . G5 .|A5 . F5 A5 B5 . G5 B5|C6 - - . G5 . E5 .' },
            perc: { k: 'x...x...x...x...', s: '....x.......x..x', h: '..o...o...o...o.' }
        },
        /* Spass 4: huepfend, mit Schlaegen zwischen den Zaehlzeiten. G-Dur, 160 */
        'spass-huepf': {
            tonart: 'G-Dur', leiter: 'G A B C D E F#', bpm: 160, takt: 16, teiler: 4, laut: 1.2,
            akk: 'G|Em|C|D|G|Em|C D|G',
            pad: { form: 'triangle', laut: 0.018, an: 0.02, tief: 55 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.7, tief: 38, m: '1...3...5...3...' },
            arp: { form: 'square', laut: 0.02, okt: 1, kurz: 0.4, m: '..1...2...1...2.' },
            lead: { form: 'triangle', laut: 0.1, kurz: 0.8, an: 0.008,
                m: 'D5 . B4 D5 G5 . F#5 G5|E5 . B4 E5 G5 . E5 .|E5 . C5 E5 G5 . A5 G5|F#5 . D5 F#5 A5 - - .|' +
                   'B5 . A5 G5 D5 . G5 .|B5 . G5 E5 B4 . E5 .|C6 . A5 G5 F#5 . A5 F#5|G5 . D5 . G5 - - .' },
            perc: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' }
        },
        /* Spass 5: Trommeln und schnelle Schritte ueber die Daecher. d-Moll-Pentatonik, 126 */
        'spass-dach': {
            tonart: 'd-Moll pentatonisch', leiter: 'D F G A C', bpm: 126, takt: 16, teiler: 4, laut: 0.9,
            akk: 'D5|D5|C5|D5|F5|G5|C5|D5',
            echo: { zeit: 3, rueck: 0.2, nass: 0.2 },
            pad: { form: 'warm', laut: 0.032, an: 0.02, tief: 50 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.6, tief: 38, m: '1..1..1.1..1..8.' },
            lead: { form: 'triangle', laut: 0.11, kurz: 0.8, an: 0.01, bieg: 2,
                m: 'D5 F5 G5 . A5 . G5 F5|D5 . C5 D5 . . A4 .|C5 D5 F5 . G5 . F5 D5|C5 . A4 C5 D5 - - .|' +
                   'A5 . C6 A5 G5 . F5 .|G5 . A5 G5 F5 . D5 .|G5 F5 D5 . C5 . D5 F5|D5 . A4 . D5 - - .' },
            perc: { b: 'x.....x...x.....', w: '..x..x..x..x..x.', s: '....x.......x...', c: '............x...' }
        },
        /* Lesen 1: entspannter Takt. F-Dur, 76 */
        'lese-sofa': {
            tonart: 'F-Dur', leiter: 'F G A Bb C D E', bpm: 76, takt: 16, teiler: 4, laut: 1.2,
            akk: 'Fmaj7|Dm7|Gm7|C7|Am7|Dm7|Gm7|C7',
            pad: { form: 'triangle', laut: 0.04, an: 0.1, tief: 53 },
            bass: { form: 'warm', laut: 0.13, kurz: 0.9, tief: 41, m: '1-----..5-..1-..|1-----..5-..3-..' },
            lead: { form: 'sine', laut: 0.08, kurz: 0.95, an: 0.02, nach: 0.2,
                m: 'A5 - . C6 . A5 G5 -|F5 - - . A5 - . .|Bb5 - . A5 G5 - D5 -|E5 - - . G5 - . .|' +
                   'C6 - . A5 G5 . E5 .|F5 - A5 - D5 - . .|G5 - . Bb5 A5 - G5 -|C5 - E5 - G5 - . .' },
            perc: { k: 'x.......o.x.....', s: '....o.......o...', h: 'o.o.o.oxo.o.o.o.' }
        },
        /* Lesen 2: Karawane. g-Moll, 88 */
        'lese-wueste': {
            tonart: 'g-Moll', leiter: 'G A Bb C D Eb F F#', bpm: 88, takt: 16, teiler: 4, laut: 1.1,
            akk: 'Gm|Gm|Eb|D|Gm|Cm|Eb|D',
            pad: { form: 'warm', laut: 0.03, an: 0.3, tief: 55 },
            bass: { form: 'warm', laut: 0.13, kurz: 0.7, tief: 38, m: '1.....1.5...1...' },
            lead: { form: 'triangle', laut: 0.09, kurz: 0.9, an: 0.03, bieg: 1,
                m: 'D5 - Eb5 D5 C5 - Bb4 -|A4 - Bb4 - G4 - . .|G5 - - F5 Eb5 - D5 -|D5 - F#5 - A5 - . .|' +
                   'Bb5 - A5 G5 D5 - G5 -|Eb5 - D5 - C5 - . .|Bb4 - Eb5 - G5 - F5 -|F#5 - - - D5 - . .' },
            perc: { b: 'x.......o.o.....', r: '..o.o.o...o.o.o.', w: '......o.......o.' }
        },
        /* Lesen 3: Wellen. E-Dur im Zwoelfachtel, 66 */
        'lese-wellen': {
            tonart: 'E-Dur', leiter: 'E F# G# A B C# D#', bpm: 66, takt: 12, teiler: 3, laut: 1.2,
            akk: 'E|C#m7|A|B|E|G#m|Amaj7|B',
            echo: { zeit: 3, rueck: 0.3, nass: 0.3 },
            pad: { form: 'sine', laut: 0.045, an: 0.5, ab: 0.4, tief: 52 },
            bass: { form: 'warm', laut: 0.11, kurz: 0.95, tief: 40, m: '1-----5-----' },
            arp: { form: 'sine', laut: 0.04, okt: 1, kurz: 1, glocke: true, nach: 0.3, m: '0..1..2..1..' },
            lead: { form: 'sine', laut: 0.08, kurz: 1, an: 0.005, glocke: true, nach: 0.5,
                m: 'B5 - G#5 - E5 -|G#5 - - E5 C#5 -|C#5 - E5 - A5 -|F#5 - - - D#5 -|' +
                   'G#5 - B5 - E6 -|D#6 - - B5 G#5 -|C#6 - A5 - E5 -|F#5 - - - . .' },
            perc: { d: '......o.....|...o........', r: 'o.....o.....' }
        },
        /* Lesen 4: Uhrwerk. D-Dur, 96 */
        'lese-uhrwerk': {
            tonart: 'D-Dur', leiter: 'D E F# G A B C#', bpm: 96, takt: 16, teiler: 4, laut: 1.2,
            akk: 'D|G|D|A|Bm|G|Em|A',
            pad: { form: 'triangle', laut: 0.03, an: 0.1, tief: 57 },
            bass: { form: 'warm', laut: 0.12, kurz: 0.6, tief: 38, m: '1...5...1...5...' },
            arp: { form: 'triangle', laut: 0.035, okt: 1, kurz: 0.6, m: '0.1.2.1.0.1.2.1.' },
            lead: { form: 'triangle', laut: 0.085, kurz: 0.8, an: 0.008,
                m: 'F#5 - A5 . D5 . . .|B5 - A5 G5 D5 . . .|F#5 - D5 . A4 . D5 .|E5 - C#5 . E5 . . .|' +
                   'D5 - F#5 . B5 . A5 .|G5 - B5 . D5 . . .|E5 - G5 . B5 - A5 G5|A5 - E5 . C#5 . . .' },
            perc: { t: 'x...o...x...o...', u: '..o...o...o...o.', k: 'x.......o.......' }
        },
        /* Tor 2: Jagd. a-Moll, 120 */
        'tor-jagd': {
            tonart: 'a-Moll', leiter: 'A B C D E F G G#', bpm: 120, takt: 16, teiler: 4, laut: 1.1,
            akk: 'Am|Am|F|E|Am|Dm|F|E',
            pad: { form: 'warm', laut: 0.035, an: 0.1, tief: 52 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.5, tief: 40, m: '1.11..1.1.11..5.' },
            arp: { form: 'triangle', laut: 0.03, okt: 1, kurz: 0.6, m: '0.2.1.2.0.2.1.2.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.85, an: 0.01,
                m: 'A4 . C5 E5 . D5 C5 .|A5 - E5 . C5 . E5 .|F5 . A5 F5 . E5 C5 .|E5 - G#5 . B5 - - .|' +
                   'C6 . B5 A5 . E5 A5 .|F5 . A5 D6 . C6 A5 .|A5 . G5 F5 . C5 F5 .|E5 - B4 - G#4 - E5 .' },
            perc: { b: 'x.......x.x.....', t: '..o.o.o...o.o.o.', s: '............x.xo' }
        },
        /* ===== Kapitel 2 und 3 (fernwelt.js): je Gebiet ein Stueck, gleiche id ===== */
        /* Eis-Planet: Eiskristalle, klingelnd. D-Dur, 84 */
        eis: {
            tonart: 'D-Dur', leiter: 'D E F# G A B C#', bpm: 82, takt: 16, teiler: 4, laut: 1.1,
            akk: 'D|A|Bm|G|D|A|G|D', echo: { zeit: 3, rueck: 0.36, nass: 0.4 },
            pad: { form: 'sine', laut: 0.045, an: 0.5, tief: 54 },
            bass: { form: 'warm', laut: 0.12, kurz: 0.8, tief: 38, m: '1.....5...1.....' },
            arp: { form: 'sine', laut: 0.03, okt: 2, kurz: 0.8, glocke: true, nach: 0.4, m: '0.1.2...1.2.0...' },
            lead: { form: 'sine', laut: 0.085, kurz: 1, an: 0.004, glocke: true, nach: 0.5,
                m: 'F#5 . A5 . D6 . A5 .|E5 . A5 . C#6 . . .|D6 . B5 . F#5 . B5 .|G5 . B5 . D6 . . .|' +
                   'A5 . F#5 . D5 . F#5 .|E5 . C#5 . A4 . E5 .|G5 . B5 A5 G5 . D5 .|F#5 . D5 . . . A4 .' },
            perc: { r: '....o.......o...', h: 'o...o...o...o...' }
        },
        /* Dino-Dschungel: Trommeln, tapsig. G-Dur, 102 */
        dschungel: {
            tonart: 'G-Dur', leiter: 'G A B C D E F#', bpm: 102, takt: 16, teiler: 4, laut: 1.1,
            akk: 'G|G|C|G|Em|C|D|G',
            pad: { form: 'triangle', laut: 0.03, an: 0.1, tief: 55 },
            bass: { form: 'warm', laut: 0.16, kurz: 0.6, tief: 43, m: '1..1..5.1..1..3.' },
            lead: { form: 'triangle', laut: 0.1, kurz: 0.7, an: 0.01, bieg: 1,
                m: 'D5 . B4 D5 G5 . D5 .|B4 . D5 . G4 . . .|E5 . C5 E5 G5 . E5 .|D5 . B4 . D5 . . .|' +
                   'G5 . E5 G5 B5 . G5 .|E5 . G5 E5 C5 . E5 .|F#5 . A5 F#5 D5 . F#5 .|G5 . D5 B4 G4 . . .' },
            perc: { b: 'x..x..x...x.....', t: '......o.x.o.x.oo', w: '..o...o...o...o.' }
        },
        /* Tiefsee-Stadt: schwebend, wie unter Wasser. e-Moll im Zwoelfachtel, 60 */
        tiefsee: {
            tonart: 'e-Moll', leiter: 'E F# G A B C D', bpm: 63, takt: 12, teiler: 3, laut: 1.1,
            akk: 'Em|C|G|D|Em|C|Am|B5', echo: { zeit: 3, rueck: 0.4, nass: 0.4 },
            pad: { form: 'sine', laut: 0.06, an: 0.8, ab: 0.6, tief: 52 },
            bass: { form: 'warm', laut: 0.12, kurz: 0.95, tief: 40, m: '1-----5-----' },
            arp: { form: 'sine', laut: 0.035, okt: 1, kurz: 0.9, m: '0.1.2.2.1.0.' },
            lead: { form: 'sine', laut: 0.09, kurz: 0.95, an: 0.04, bieg: 1,
                m: 'B5 - - G5 - - E5 - - - - -|G5 - - E5 - - C5 - - E5 - -|D5 - - G5 - - B5 - - - - -|A5 - - F#5 - - D5 - - - - -|' +
                   'E5 - - G5 - - B5 - - G5 - -|C6 - - B5 - - G5 - - E5 - -|A5 - - C6 - - A5 - - E5 - -|F#5 - - - - - B4 - - - - -' },
            perc: { b: 'o...........' }
        },
        /* Wuesten-Planet: Karawane mit Schellen. d-Moll harmonisch, 96 */
        wueste: {
            tonart: 'd-Moll', leiter: 'D E F G A Bb C#', bpm: 94, takt: 16, teiler: 4, laut: 1.1,
            akk: 'D5|D5|Gm|D5|Bb|Gm|A|D5',
            pad: { form: 'triangle', laut: 0.035, an: 0.3, tief: 50 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.7, tief: 38, m: '1..1..1.5..5..1.' },
            lead: { form: 'triangle', laut: 0.1, kurz: 0.85, an: 0.02, bieg: 1,
                m: 'D5 . E5 F5 E5 D5 C#5 D5|A5 - . F5 A5 - . .|Bb5 . A5 G5 . F5 G5 .|A5 - F5 . D5 - . .|' +
                   'F5 . D5 F5 Bb5 . A5 G5|G5 . Bb5 A5 G5 F5 E5 .|E5 . C#5 E5 A5 . G5 E5|F5 E5 D5 . D5 - . .' },
            perc: { b: 'x.....x.x.......', w: '....o..o....o..o', r: 'o.o.o.o.o.o.o.o.' }
        },
        /* Feuer-Vulkan: brodelnd, mutig. c-Moll, 118 */
        vulkan: {
            tonart: 'c-Moll', leiter: 'C D Eb F G Ab Bb', bpm: 118, takt: 16, teiler: 4, laut: 1.1,
            akk: 'Cm|Cm|Ab|Bb|Cm|Fm|Ab|G5',
            pad: { form: 'warm', laut: 0.03, an: 0.05, tief: 48 },
            bass: { form: 'warm', laut: 0.16, kurz: 0.6, tief: 36, m: '1.1...1.1.1.5.8.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.75, an: 0.008,
                m: 'G5 . Eb5 . C5 . Eb5 F5|G5 - . Bb5 G5 - . .|Ab5 . G5 Eb5 C5 . Eb5 .|F5 . D5 F5 Bb5 - . .|' +
                   'C6 . Bb5 G5 Eb5 . G5 .|F5 . Ab5 G5 F5 . C5 .|Eb5 . Ab5 . C6 . Bb5 Ab5|G5 - D5 . G4 - . .' },
            perc: { k: 'x.....x.x.......', t: '............x.oo', h: '..o...o...o...o.' }
        },
        /* Ritterburg: Hoftanz mit Floete. F-Dur, 112 */
        burg: {
            tonart: 'F-Dur', leiter: 'F G A Bb C D E', bpm: 110, takt: 12, teiler: 4, laut: 1.1,
            akk: 'F|C|Dm|Bb|F|C|Bb|F',
            pad: { form: 'triangle', laut: 0.03, an: 0.05, tief: 53 },
            bass: { form: 'warm', laut: 0.14, kurz: 0.7, tief: 41, m: '1...5...5...' },
            lead: { form: 'triangle', laut: 0.1, kurz: 0.8, an: 0.015,
                m: 'A5 . F5 G5 A5 .|G5 . E5 . C5 .|F5 G5 A5 . D5 .|D5 . F5 . Bb4 .|' +
                   'C5 . F5 G5 A5 .|G5 A5 Bb5 . G5 .|D5 F5 Bb5 . D5 .|F5 - . . C5 .' },
            perc: { t: 'x.......o...', r: '....o...o.o.' }
        },
        /* Pirateninsel: schunkelndes Seemannslied. G-Dur im Zwoelfachtel, 96 */
        pirat: {
            tonart: 'G-Dur', leiter: 'G A B C D E F#', bpm: 98, takt: 12, teiler: 3, laut: 1.1,
            akk: 'G|G|C|G|Em|C|D|G',
            pad: { form: 'triangle', laut: 0.03, an: 0.08, tief: 55 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.7, tief: 43, m: '1..5..1..5..' },
            lead: { form: 'square', laut: 0.045, kurz: 0.75, an: 0.01,
                m: 'D5 . . G5 . A5 B5 . G5 D5 . .|B5 . A5 G5 . D5 G5 - - . . .|C5 . . E5 . G5 E5 . C5 E5 . .|D5 . B4 D5 . G5 D5 - - . . .|' +
                   'E5 . . G5 . B5 G5 . E5 B4 . .|C5 . E5 G5 . E5 C5 - - . . .|D5 . . F#5 . A5 F#5 . D5 A5 . .|G5 . D5 B4 . D5 G4 - - . . .' },
            perc: { b: 'x.....x.....', w: '...o.....o..', h: '..o..o..o..o' }
        },
        /* Spukschloss: schleichend, eher lustig als gruselig. a-Moll, 100 */
        spuk: {
            tonart: 'a-Moll', leiter: 'A B C D E F G#', bpm: 90, takt: 16, teiler: 4, laut: 1.1,
            akk: 'Am|E|Am|E|Dm|Am|E|Am', echo: { zeit: 2, rueck: 0.25, nass: 0.25 },
            pad: { form: 'sine', laut: 0.035, an: 0.3, tief: 52 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.4, tief: 40, m: '1...5...1...5...' },
            lead: { form: 'triangle', laut: 0.1, kurz: 0.5, an: 0.01, bieg: 1,
                m: 'A4 . C5 . E5 . C5 .|G#4 . B4 . E5 - . .|A5 . E5 . C5 . E5 .|E5 . D5 B4 G#4 - . .|' +
                   'D5 . F5 . A5 . F5 .|E5 . C5 . A4 . C5 .|B4 . D5 . G#5 . E5 .|A5 . E5 C5 A4 - . .' },
            perc: { w: '....x.......x..x', c: '..............o.', t: 'x.......x.......' }
        },
        /* Super-Arena: federnder Einmarsch. Bb-Dur, 120 */
        pokal: {
            tonart: 'Bb-Dur', leiter: 'Bb C D Eb F G A', bpm: 122, takt: 16, teiler: 4, laut: 1.1,
            akk: 'Bb|F|Gm|Eb|Bb|F|Eb F|Bb',
            pad: { form: 'triangle', laut: 0.03, an: 0.04, tief: 53 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.6, tief: 41, m: '1.1.5.1.1.1.5.8.' },
            lead: { form: 'square', laut: 0.045, kurz: 0.7, an: 0.006,
                m: 'F5 . F5 Bb5 . D6 . Bb5|A5 . F5 . C5 . F5 .|G5 . Bb5 . D6 . Bb5 .|G5 . Eb5 G5 Bb5 - . .|' +
                   'D5 . F5 . Bb5 . A5 Bb5|C6 . A5 . F5 . A5 .|G5 . Bb5 . A5 . C6 .|Bb5 - F5 . Bb4 - . .' },
            perc: { k: 'x...x...x...x...', s: '....x.......x.xx', h: '..o...o...o...o.' }
        },
        /* Drachenberg: feierlich mit Gong und tiefen Trommeln. e-Moll-Pentatonik, 88 */
        drache: {
            tonart: 'e-Moll pentatonisch', leiter: 'E G A B D', bpm: 86, takt: 16, teiler: 4, laut: 1.1,
            akk: 'E5|E5|G5|A5|E5|G5|D5|E5', echo: { zeit: 2, rueck: 0.28, nass: 0.3 },
            pad: { form: 'triangle', laut: 0.045, an: 0.4, tief: 52 },
            bass: { form: 'warm', laut: 0.15, kurz: 0.8, tief: 40, m: '1.....1.5...1...' },
            lead: { form: 'triangle', laut: 0.11, kurz: 0.95, an: 0.03, bieg: 2,
                m: 'E5 - G5 - B5 - - A5|G5 - E5 - B4 - - .|D5 - G5 - B5 - D6 -|A5 - - G5 E5 - - .|' +
                   'B5 - D6 - B5 - G5 -|D5 - G5 A5 B5 - - .|A5 - G5 - D5 - A4 -|E5 - - - . . B4 -' },
            perc: { b: 'x.....x.....x...|x.....x...x.x.o.', w: '..........x.....', d: '................*3|............o...' }
        }
    };
    var GEBIETE = ['werkstatt', 'hoehle', 'nebel', 'himmel', 'stern'].concat(LB.fernwelt.GEBIETE.map(function (g) { return g.id; }));
    /* Je Stimmung ein Topf. Bei jedem neuen Betreten und nach etwa einer Minute kommt das naechste Stueck daraus.
       lesen: abwechselnd das Stueck des Gebiets und eines aus diesem Topf */
    var TOEPFE = {
        hangar: ['hangar', 'hangar-funk', 'hangar-strand', 'hangar-pixel'],
        spass: ['spass', 'spass-rock', 'spass-pixel', 'spass-huepf', 'spass-dach'],
        lesen: ['lese-uhrwerk', 'lese-sofa', 'lese-wueste', 'lese-wellen'],
        tor: ['tor', 'tor-jagd']
    };
    var LANGE = 50;             /* so viele Sekunden laeuft ein Stueck mindestens, dann wechselt es am Ende seines Durchlaufs */

    /* ---------- Uebersetzen: aus dem Text wird je Takt und Schritt, was zu spielen ist ---------- */
    function takte(text, n, was) {
        var roh = [], aus = [], i;
        String(text).split('|').forEach(function (x) {
            var m = /^(.*)\*(\d+)$/.exec(x), mal = m ? parseInt(m[2], 10) : 1, k;
            for (k = 0; k < mal; k++) { roh.push(m ? m[1] : x); }
        });
        if (roh.length > n || n % roh.length) { throw new Error('Musik: ' + was + ' hat ' + roh.length + ' Takte, das Stueck ' + n); }
        for (i = 0; i < n; i++) { aus.push(roh[i % roh.length]); }
        return aus;
    }
    function muster(text, S, was) {                         /* ein Zeichen je Schritt: { len, z } am Anfang jedes Tons */
        var aus = [], i, c, letzt = null;
        if (text.length !== S) { throw new Error('Musik: ' + was + ' "' + text + '" hat ' + text.length + ' statt ' + S + ' Schritte'); }
        for (i = 0; i < S; i++) {
            c = text.charAt(i); aus.push(null);
            if (c === '-') { if (letzt) { letzt.len += 1; } }
            else if (c === '.') { letzt = null; }
            else { letzt = { len: 1, z: c }; aus[i] = letzt; }
        }
        return aus;
    }
    function melodie(text, S, was) {
        var tok = text.replace(/^\s+|\s+$/g, '').split(/\s+/), w = S / tok.length, aus = [], i, letzt = null;
        if (w !== Math.floor(w)) { throw new Error('Musik: ' + was + ' "' + text + '" passt nicht in ' + S + ' Schritte'); }
        for (i = 0; i < S; i++) { aus.push(null); }
        tok.forEach(function (x, k) {
            if (x === '-') { if (letzt) { letzt.len += w; } }
            else if (x === '.') { letzt = null; }
            else { letzt = { len: w, m: midi(x) }; aus[k * w] = letzt; }
        });
        return aus;
    }
    var fertig = {};
    function bau(name) {
        var R = ST[name], P, n, leer;
        if (!R) { return null; }
        if (fertig[name]) { return fertig[name]; }
        P = { name: name, roh: R, S: R.takt, sd: 60 / R.bpm / R.teiler };
        P.akk = String(R.akk).split('|').map(function (t) {
            return t.split(' ').map(function (a) { return akkord(a, (R.pad && R.pad.tief) || 55, (R.bass && R.bass.tief) || 43); });
        });
        n = P.takte = P.akk.length; P.dauer = n * P.S * P.sd;
        leer = takte(new Array(P.S + 1).join('.'), n, 'leer').map(function (t) { return muster(t, P.S, 'leer'); });
        P.akk.forEach(function (a) { if (P.S % a.length) { throw new Error('Musik: ' + name + ' Akkorde passen nicht in den Takt'); } });
        P.bass = R.bass ? takte(R.bass.m, n, name + ' Bass').map(function (t) { return muster(t, P.S, name + ' Bass'); }) : leer;
        P.arp = R.arp ? takte(R.arp.m, n, name + ' Arpeggio').map(function (t) { return muster(t, P.S, name + ' Arpeggio'); }) : leer;
        P.lead = R.lead ? takte(R.lead.m, n, name + ' Melodie').map(function (t) { return melodie(t, P.S, name + ' Melodie'); }) : leer;
        P.perc = Object.keys(R.perc || {}).map(function (z) {
            return { z: z, m: takte(R.perc[z], n, name + ' Schlagwerk ' + z).map(function (t) { return muster(t, P.S, name + ' Schlagwerk ' + z); }) };
        });
        P.bass.forEach(function (t) { t.forEach(function (e) { if (e && e.z !== '3' && STUFE[e.z] == null) { throw new Error('Musik: ' + name + ' Bass-Zeichen "' + e.z + '"'); } }); });
        P.arp.forEach(function (t) { t.forEach(function (e) { if (e && !/[0-3]/.test(e.z)) { throw new Error('Musik: ' + name + ' Arpeggio-Zeichen "' + e.z + '"'); } }); });
        fertig[name] = P;
        return P;
    }

    /* ---------- Die Maschine: spielt Stuecke auf einem Tongenerator (echt oder offline) ---------- */
    var HELL = 3600, DUMPF = 2300;
    function maschine(ac, ziel) {
        var M = { leadLeise: false, merk: null, weit: 0 }, master = ac.createGain(), filter = ac.createBiquadFilter();
        var decks = [], aktiv = [], rausch = null, warm = null;
        master.gain.value = 0;
        filter.type = 'lowpass'; filter.frequency.value = HELL; filter.Q.value = 0.6;
        master.connect(filter); filter.connect(ziel || ac.destination);
        /* "warm": Grundton mit ein paar Obertoenen – ein Bass, den auch kleine Tablet-Lautsprecher noch zeigen */
        try { warm = ac.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.45, 0.22, 0.1, 0.05])); } catch (e) { warm = null; }

        function rauschen() {
            var d, i, rnd;
            if (!rausch) {
                rausch = ac.createBuffer(1, Math.floor(ac.sampleRate), ac.sampleRate); d = rausch.getChannelData(0); rnd = LB.zufall(7);
                for (i = 0; i < d.length; i++) { d[i] = rnd() * 2 - 1; }
            }
            return rausch;
        }
        function frei(v) {
            var i;
            if (v.weg) { return; }
            v.weg = true; v.q.onended = null;
            try { v.q.disconnect(); } catch (e) { /* egal */ }
            v.k.forEach(function (x) { try { x.disconnect(); } catch (e) { /* egal */ } });
            i = aktiv.indexOf(v); if (i >= 0) { aktiv.splice(i, 1); }
        }
        function halte(d, q, knoten, osz, sp, m, t, bis) {
            var v = { d: d, q: q, k: knoten, osz: osz, weg: false };
            aktiv.push(v); q.onended = function () { frei(v); };
            if (M.merk) { M.merk.push({ deck: d.p.name, sp: sp, m: m, t: t, bis: bis, osz: osz }); }
        }
        /* Ein Ton: Welle, Frequenz (von – nach), Beginn, Dauer, Lautstaerke. o: an / ab (Ein- und Ausschwingen), glocke, gleit */
        function osz(d, sp, wohin, form, f1, f2, t, dauer, laut, o) {
            var q = ac.createOscillator(), g = ac.createGain(), ende = t + dauer, an, ab;
            if (form === 'warm') { if (warm) { q.setPeriodicWave(warm); } else { q.type = 'triangle'; } } else { q.type = form; }
            q.frequency.setValueAtTime(f1, t);
            if (f2 && f2 !== f1) { q.frequency.exponentialRampToValueAtTime(f2, t + (o.gleit || dauer)); }
            an = Math.min(o.an == null ? 0.01 : o.an, dauer * 0.4); ab = Math.min(o.ab == null ? 0.08 : o.ab, dauer * 0.45);
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(laut, t + an);
            if (o.glocke) { g.gain.exponentialRampToValueAtTime(laut * 0.03, ende - 0.02); }
            else { g.gain.linearRampToValueAtTime(laut * 0.8, ende - ab); }
            g.gain.linearRampToValueAtTime(0, ende);
            q.connect(g); g.connect(wohin);
            q.start(t); q.stop(ende + 0.02);
            halte(d, q, [g], true, sp, o.m, t, ende + 0.02);
        }
        function zisch(d, z, wohin, t, dauer, laut, art, freq) {
            var q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
            q.buffer = rauschen(); f.type = art; f.frequency.value = freq;
            g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dauer); g.gain.linearRampToValueAtTime(0, t + dauer + 0.01);
            q.connect(f); f.connect(g); g.connect(wohin);
            q.start(t, (d.i * 0.137) % 0.6, dauer + 0.03);
            halte(d, q, [f, g], false, 'perc', z, t, t + dauer + 0.03);
        }
        function schlag(d, z, t, p) {
            var a = d.aus, h = d.hall;
            if (z === 'k') { osz(d, 'perc', a, 'sine', 150, 52, t, 0.16, 0.34 * p, { an: 0.004, glocke: true, m: z }); }
            else if (z === 'b') { osz(d, 'perc', a, 'sine', 105, 48, t, 0.34, 0.42 * p, { an: 0.005, glocke: true, m: z }); }
            else if (z === 's') { zisch(d, z, a, t, 0.13, 0.15 * p, 'highpass', 1900); }
            else if (z === 'h') { zisch(d, z, a, t, 0.04, 0.09 * p, 'highpass', 6000); }
            else if (z === 'r') { zisch(d, z, a, t, 0.07, 0.07 * p, 'bandpass', 4200); }
            else if (z === 'z') { zisch(d, z, a, t, 0.9, 0.13 * p, 'highpass', 3600); }
            else if (z === 't') { osz(d, 'perc', h, 'square', 1900, 1900, t, 0.03, 0.07 * p, { an: 0.002, glocke: true, m: z }); }
            else if (z === 'u') { osz(d, 'perc', h, 'square', 1250, 1250, t, 0.035, 0.07 * p, { an: 0.002, glocke: true, m: z }); }
            else if (z === 'w') { osz(d, 'perc', h, 'triangle', 880, 820, t, 0.07, 0.2 * p, { an: 0.002, glocke: true, m: z }); }
            else if (z === 'd') { osz(d, 'perc', h, 'sine', 1700, 800, t, 0.1, 0.12 * p, { an: 0.003, glocke: true, m: z }); }
            else if (z === 'c') { osz(d, 'perc', h, 'square', 1040, 1040, t, 0.09, 0.05 * p, { an: 0.002, glocke: true, m: z }); }
        }
        /* alles, was in Takt b auf Schritt s beginnt */
        function schritt(d, b, s, t) {
            var P = d.p, R = P.roh, sd = P.sd, ak = P.akk[b], halb = P.S / ak.length, a = ak[Math.floor(s / halb)], e, i, m, k, form, laut;
            var lauf = Math.floor(d.i / P.S / P.takte), hoch = Math.floor(lauf / 2) % 2 * 2, anders = lauf % 2 === 1;      /* jeder zweite Durchlauf andere Klangfarbe, dritter und vierter einen Ton hoeher */
            if (R.pad && s % halb === 0) {
                for (i = 0; i < a.toene.length; i++) {
                    osz(d, 'pad', d.aus, R.pad.form, hz(a.toene[i] + hoch), 0, t, halb * sd * 0.98, R.pad.laut, { an: R.pad.an, ab: R.pad.ab || 0.25, m: a.toene[i] });
                }
            }
            e = P.bass[b][s];
            if (e) {
                m = a.grund + (e.z === '3' ? a.terz : STUFE[e.z]);
                osz(d, 'bass', d.aus, R.bass.form, hz(m + hoch), 0, t, e.len * sd * (R.bass.kurz || 0.9), R.bass.laut, { an: 0.012, ab: 0.06, m: m });
            }
            e = P.arp[b][s];
            if (e) {
                k = parseInt(e.z, 10); m = a.toene[k % a.toene.length] + 12 * Math.floor(k / a.toene.length) + 12 * (R.arp.okt || 0);
                osz(d, 'arp', d.hall, R.arp.form, hz(m + hoch), 0, t, e.len * sd * (R.arp.kurz || 0.9) + (R.arp.nach || 0), R.arp.laut, { an: 0.006, glocke: R.arp.glocke, m: m });
            }
            e = P.lead[b][s];
            if (e && (!M.leadLeise || b % 4 < 2)) {
                m = e.m + hoch; form = R.lead.form; laut = R.lead.laut * (M.leadLeise ? 0.55 : 1);
                if (anders) {           /* gleiche Lautheit, andere Farbe */
                    if (form === 'square' || form === 'sawtooth') { form = 'triangle'; laut *= 2; } else { form = 'warm'; laut *= 0.8; }
                }
                osz(d, 'lead', d.hall, form, R.lead.bieg ? hz(m - R.lead.bieg) : hz(m), R.lead.bieg ? hz(m) : 0, t,
                    e.len * sd * (R.lead.kurz || 0.9) + (R.lead.nach || 0), laut, { an: R.lead.an, glocke: R.lead.glocke, gleit: 0.07, m: m });
            }
            for (i = 0; i < P.perc.length; i++) {
                e = P.perc[i].m[b][s];
                if (e) { schlag(d, P.perc[i].z, t, e.z === 'o' ? 0.5 : 1); }
            }
        }
        function lebend() { var d = decks[decks.length - 1]; return d && !d.tot ? d : null; }
        function deckAus(d, t, sek) {
            if (d.tot) { return; }
            d.tot = true; d.endet = t + sek + 0.1; d.wand = Date.now() + (sek + 0.5) * 1000;
            d.aus.gain.cancelScheduledValues(t);
            d.aus.gain.setTargetAtTime(0, t, sek / 4);
            d.aus.gain.setValueAtTime(0, t + sek);
            aktiv.forEach(function (v) { if (v.d === d) { try { v.q.stop(t + sek + 0.03); } catch (e) { /* schon aus */ } } });
        }
        function deckFrei(d) {
            var i;
            aktiv.slice().forEach(function (v) { if (v.d === d) { try { v.q.stop(); } catch (e) { /* egal */ } frei(v); } });
            d.knoten.forEach(function (x) { try { x.disconnect(); } catch (e) { /* egal */ } });
            i = decks.indexOf(d); if (i >= 0) { decks.splice(i, 1); }
        }

        /* Stueck ab t beginnen; was bisher lief, klingt in ausSek aus (Ueberblenden) */
        M.start = function (name, t, einSek, ausSek) {
            var P = bau(name), R, d, e;
            if (!P) { return null; }
            R = P.roh;
            decks.forEach(function (x) { deckAus(x, t, ausSek == null ? 1 : ausSek); });
            d = { p: P, t0: t, i: 0, tot: false, fertig: false, aus: ac.createGain(), knoten: [] };
            d.aus.gain.value = 0;
            if (einSek > 0.04) { d.aus.gain.setValueAtTime(0.0001, t); d.aus.gain.setTargetAtTime(R.laut, t, einSek / 3.5); }
            else { d.aus.gain.setValueAtTime(R.laut, t); }
            d.aus.connect(master); d.knoten.push(d.aus); d.hall = d.aus;
            if (R.echo) {
                d.hall = ac.createGain();
                e = { delay: ac.createDelay(2), rueck: ac.createGain(), nass: ac.createGain() };
                e.delay.delayTime.value = R.echo.zeit * P.sd; e.rueck.gain.value = R.echo.rueck; e.nass.gain.value = R.echo.nass;
                d.hall.connect(d.aus); d.hall.connect(e.delay); e.delay.connect(e.rueck); e.rueck.connect(e.delay); e.delay.connect(e.nass); e.nass.connect(d.aus);
                d.knoten.push(d.hall, e.delay, e.rueck, e.nass);
            }
            decks.push(d);
            return d;
        };
        /* alle Schritte einplanen, die vor "bis" beginnen. jetzt (nur echt): ist die Seite haengen geblieben, geht es von hier weiter */
        M.plane = function (bis, jetzt) {
            var d = lebend(), P, zeit, takt;
            if (!d || d.fertig) { return; }
            P = d.p;
            for (;;) {
                zeit = d.t0 + d.i * P.sd;
                if (jetzt != null && zeit < jetzt - 0.03) { d.t0 += jetzt + 0.02 - zeit; zeit = d.t0 + d.i * P.sd; }
                if (zeit >= bis) { break; }
                if (jetzt != null && zeit - jetzt > M.weit) { M.weit = zeit - jetzt; }
                takt = Math.floor(d.i / P.S);
                if (P.roh.einmal && takt >= P.takte) { d.fertig = true; break; }
                schritt(d, takt % P.takte, d.i % P.S, zeit);
                d.i += 1;
            }
        };
        M.still = function (t, sek) { decks.forEach(function (d) { deckAus(d, t, sek == null ? 1 : sek); }); };
        M.pegel = function (v, t, tau) {
            master.gain.cancelScheduledValues(t);
            if (tau > 0) { master.gain.setTargetAtTime(v, t, tau); } else { master.gain.setValueAtTime(v, t); }
        };
        M.dumpf = function (an, t) { filter.frequency.cancelScheduledValues(t); filter.frequency.setTargetAtTime(an ? DUMPF : HELL, t, 0.2); };
        /* ausgeklungene Decks loesen: nach der Uhr des Tongenerators oder – steht die – nach der Wanduhr */
        M.raeume = function (jetzt, wand) { decks.slice().forEach(function (d) { if (d.tot && (jetzt > d.endet || wand > d.wand)) { deckFrei(d); } }); };
        M.fegen = function () { decks.slice().forEach(function (d) { if (d.tot) { deckFrei(d); } }); };
        M.zu = function () { decks.slice().forEach(deckFrei); try { master.disconnect(); filter.disconnect(); } catch (e) { /* egal */ } };
        M.spielt = function () { var d = lebend(); return d ? d.p.name : ''; };
        /* wie lange laeuft das Stueck, und ist gerade das Ende eines Durchlaufs? */
        M.reif = function (jetzt, mindestens) {
            var d = lebend(), l = d ? jetzt - d.t0 : 0;
            return !!d && !d.p.roh.einmal && l >= mindestens && l % d.p.dauer > d.p.dauer - 0.4;
        };
        M.stimmen = function () { return aktiv.length; };
        M.oszis = function () { return aktiv.filter(function (v) { return v.osz; }).length; };
        M.decks = function () { return decks.length; };
        return M;
    }

    /* ---------- Steuerung fuer die App ---------- */
    var BASIS = 0.5;            /* Lautstaerke des einen Reglers, wenn nichts zu lesen ist */
    var LESEN = 0.5;            /* in Lese-Runden: die Haelfte davon */
    var DUCK = 0.3;             /* Piko spricht: davon noch knapp ein Drittel */
    var VORAUS = 0.28;          /* so weit wird hoechstens vorausgeplant (Sekunden) */
    var BLENDE = 1.0;           /* Ueberblenden zwischen zwei Stuecken (Sekunden) */
    /* Bildschirme, auf denen gelesen wird, ohne dass sie ein Lese-Spiel sind (Lesen zu zweit, Funk aus der Familie):
       Musik des Hangars, aber leise und ohne Melodie wie in einer Lese-Runde. Andere koennen LB.musik.leise() rufen. */
    var LESEND = { tandem: 1, 'funk-lesen': 1 };
    var ac = null, M = null, timer = null, entsperrt = false;
    var schirm = null, leise = false, leseStueck = '', dreh = -1, stelle = {}, stimmungAlt = '', fest = false, hand = '', halt = false, siegVorbei = false, einmalTimer = null;
    var betreten = {};
    Object.keys(TOEPFE).forEach(function (s) { stelle[s] = Math.floor(Math.random() * TOEPFE[s].length); });       /* nicht jeder Start mit demselben Stueck */
    var laeuft = '', gebietAlt = '', leseZahl = 0, starts = 0, geduckt = false, duckTimer = null, pegelSoll = -1, fehler = '';

    function an() { var e = LB.stand && LB.stand.einstellungen; return !!e && e.musik !== false; }
    function sicher(fn) { try { fn(); } catch (e) { fehler = String(e && e.message || e); if (window.console) { console.error(e); } } }   /* Musik ist nie ein Grund fuer einen Absturz */

    /* Das Stueck aus dem Topf einer Stimmung; naechstes() rueckt weiter */
    function ausTopf(s) { var T = TOEPFE[s]; return fest ? T[0] : T[(stelle[s] || 0) % T.length]; }
    function naechstes(s) { stelle[s] = ((stelle[s] || 0) + 1) % TOEPFE[s].length; }
    /* Stimmung des Bildschirms, soweit sie einen Topf hat */
    function stimmung() {
        var n = schirm && schirm.name, a = schirm && schirm.art;
        if (!schirm || n === 'eltern' || a === 'eltern' || n === 'disco' || n === 'feierabend' || n === 'intro') { return ''; }
        if (n === 'tor') { return 'tor'; }
        return a === 'lesen' ? 'lesen' : (a === 'spass' ? 'spass' : 'hangar');
    }
    /* Welches Stueck soll jetzt laufen? '' = still */
    function wunsch() {
        var n, a;
        if (!an() || document.hidden || halt) { return ''; }
        if (hand) { return hand; }
        if (!schirm) { return ''; }
        n = schirm.name; a = schirm.art;
        if (n === 'eltern' || a === 'eltern' || n === 'disco') { return ''; }      /* die Disco spielt ihre eigene Musik */
        if (n === 'tor') { return ausTopf('tor'); }
        if (n === 'sieg') { return siegVorbei ? ausTopf('hangar') : 'sieg'; }
        if (n === 'feierabend' || n === 'intro') { return 'nacht'; }
        if (a === 'lesen') { return leseStueck || 'werkstatt'; }
        if (a === 'spass') { return ausTopf('spass'); }
        return ausTopf('hangar');        /* hangar, werkstatt, mission, spielhalle, karte, album, zeigen und alles andere dazwischen */
    }
    /* Lese-Runde: das Stueck des Gebiets, in dem die Geschichte gerade spielt; nach dem fuenften Gebiet reihum */
    function gebietStueck(vor) {
        var g = null, S = LB.stand;
        try { g = LB.kampagne && LB.kampagne.aktuell(); } catch (e) { g = null; }
        if (g && GEBIETE.indexOf(g.id) >= 0) { return g.id; }
        if (vor && vor.art === 'lesen' && vor.name !== 'tor' && leseStueck) { return leseStueck; }
        dreh = dreh < 0 ? ((S && S.zaehler && S.zaehler.leseRunden) || 0) : dreh + 1;
        return GEBIETE[dreh % GEBIETE.length];
    }
    /* das naechste Stueck derselben Stimmung */
    function weiter() {
        var s = stimmung(), g;
        if (!s) { return; }
        if (s !== 'lesen') { return naechstes(s); }
        g = GEBIETE.indexOf(leseStueck) >= 0;
        if (g) { gebietAlt = leseStueck; leseStueck = ausTopf('lesen'); naechstes('lesen'); } else { leseStueck = gebietAlt || GEBIETE[0]; }
    }
    function pegelZiel() { return BASIS * (leise ? LESEN : 1) * (geduckt ? DUCK : 1); }
    function abgleich() {
        var w, t, soll, P;
        if (!M || !ac) { return; }
        t = ac.currentTime;
        if (laeuft && !hand && !fest && stimmung() && laeuft === wunsch() && M.reif(t, LANGE)) { weiter(); }
        w = wunsch();
        if (w !== laeuft) {
            if (einmalTimer) { clearTimeout(einmalTimer); einmalTimer = null; }
            if (!w) { M.still(t, document.hidden || halt ? 0.12 : 0.6); }
            else {
                P = bau(w);
                if (P.roh.einmal) {         /* Fanfare: sofort da, danach geht es von selbst weiter */
                    M.start(w, t + 0.04, 0, 0.25);
                    einmalTimer = setTimeout(function () {
                        einmalTimer = null;
                        if (laeuft !== w) { return; }
                        if (hand === w) { hand = ''; }
                        if (w === 'sieg') { siegVorbei = true; }
                        sicher(abgleich);
                    }, Math.max(500, P.dauer * 1000 - 400));
                } else { M.start(w, t + 0.04, BLENDE, BLENDE); }
                starts += 1;
            }
            laeuft = w;
        }
        M.leadLeise = leise;
        soll = pegelZiel();
        if (soll !== pegelSoll) {
            M.pegel(soll, t, pegelSoll < 0 ? 0 : (soll < pegelSoll ? 0.06 : 0.35));
            M.dumpf(leise, t);
            pegelSoll = soll;
        }
    }
    function tick() {
        timer = null;
        if (document.hidden) { return; }
        sicher(function () {
            var t;
            abgleich();
            if (M && ac) { t = ac.currentTime; M.plane(t + VORAUS, t); M.raeume(t, Date.now()); }
        });
        timer = setTimeout(tick, laeuft ? 70 : 400);
    }
    /* Jede Beruehrung: beim ersten Mal den Tongenerator holen (das darf nur aus einer Beruehrung heraus geschehen),
       spaeter einen angehaltenen wieder wecken (Tablet war gesperrt, Anruf …). */
    function geste() {
        var c, A, p;
        entsperrt = true;
        if (M && ac && ac.state === 'running' && timer) { return; }
        if (document.hidden || !an()) { return; }
        sicher(function () {
            if (LB.ton && LB.ton.audio) { c = LB.ton.audio(); }
            else if (!ac) { A = window.AudioContext || window.webkitAudioContext; c = A ? new A() : null; }
            else { c = ac; }
            if (!c) { return; }
            if (c.state !== 'running' && c.resume) { p = c.resume(); if (p && p.catch) { p.catch(function () { /* naechste Beruehrung */ }); } }
            if (c !== ac) { if (M) { M.zu(); } ac = c; M = maschine(ac, LB.ton && LB.ton.kanal ? LB.ton.kanal('musik') : ac.destination); pegelSoll = -1; laeuft = ''; }
            if (!timer) { tick(); } else { abgleich(); }
        });
    }
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (typ) {
        document.addEventListener(typ, geste, { capture: true, passive: true });
    });
    function sichtbar() {
        sicher(abgleich);
        if (document.hidden) {
            if (timer) { clearTimeout(timer); timer = null; }
            setTimeout(function () { if (M && document.hidden) { sicher(M.fegen); } }, 300);
        } else if (entsperrt && M && !timer) { tick(); }
    }
    document.addEventListener('visibilitychange', sichtbar);
    window.addEventListener('pagehide', sichtbar);
    window.addEventListener('pageshow', sichtbar);

    LB.an('schirm', function (d) {
        var vor = schirm, name = d && d.name, art = d && d.art, g;
        hand = ''; halt = false;
        if (art === 'lesen' && name !== 'tor' && !(vor && vor.art === 'lesen' && vor.name !== 'tor' && leseStueck && !fest)) {
            leseStueck = gebietAlt = gebietStueck(vor);
            if (!fest && leseZahl++ % 2) { leseStueck = ausTopf('lesen'); naechstes('lesen'); }          /* jede zweite Runde ein Stueck aus dem Topf */
        }
        if (name === 'sieg' && (!vor || vor.name !== 'sieg')) { siegVorbei = false; }
        schirm = { name: name, art: art };
        g = stimmung();                     /* neu im Hangar, im Spass-Spiel, am Tor: das naechste Stueck. Innerhalb einer Stimmung laeuft es weiter */
        if (g && g !== 'lesen' && g !== stimmungAlt && !fest) { if (betreten[g]) { naechstes(g); } betreten[g] = 1; }
        stimmungAlt = g;
        leise = art === 'lesen' || LESEND[name] === 1;
        sicher(abgleich);
    });

    /* Piko spricht: leiser, solange er vermutlich redet (mindestens 2,5 s, bei langen Saetzen bis 6,5 s) */
    function ducke(text) {
        var ms = Math.min(6500, Math.max(2500, 1000 + String(text || '').length * 65));
        geduckt = true;
        if (duckTimer) { clearTimeout(duckTimer); }
        duckTimer = setTimeout(function () { duckTimer = null; geduckt = false; sicher(abgleich); }, ms);
        sicher(abgleich);
    }
    function huelle(obj, name) {
        var alt = obj && obj[name];
        if (typeof alt !== 'function') { return; }
        obj[name] = function (text) {
            if (text) { ducke(text); }
            return alt.apply(this, arguments);
        };
    }
    huelle(LB.fx, 'sag');           /* Sprechblase mit Stimme */
    huelle(LB.ton, 'sprich');       /* Spiele, die ein Wort direkt vorlesen lassen */

    LB.musik = {
        /* Stueck von Hand waehlen; gilt bis zum naechsten Bildschirmwechsel. false = das Stueck gibt es nicht */
        spiele: function (name) {
            if (!ST[name]) { return false; }
            hand = name; halt = false;
            sicher(abgleich);
            return true;
        },
        /* still bis zum naechsten Bildschirmwechsel oder spiele() */
        stopp: function () {
            halt = true; hand = '';
            sicher(abgleich);
            setTimeout(function () { if (M && halt) { sicher(M.fegen); } }, 300);
        },
        /* hier wird gerade gelesen: halbe Lautstaerke, ohne Melodie – bis zum naechsten Bildschirmwechsel (leise(false) = wieder normal) */
        leise: function (ein) { leise = ein !== false; sicher(abgleich); },
        jetzt: function () { return laeuft; },                      /* Name des Stuecks, das laeuft; '' = still */
        stuecke: function () { return Object.keys(ST); },
        toepfe: TOEPFE,
        weiter: function () { hand = ''; weiter(); sicher(abgleich); return laeuft; },      /* naechstes Stueck derselben Stimmung */
        fest: function (ein) { fest = ein !== false; sicher(abgleich); },                  /* Tests: immer das erste Stueck, kein Wechsel */
        /* fuer Elternbereich und Tests */
        zustand: function () {
            return { entsperrt: entsperrt, an: an(), wunsch: wunsch(), stueck: laeuft, lesen: leise, melodie: !leise, pegel: M ? pegelSoll : 0, geduckt: geduckt,
                stimmen: M ? M.stimmen() : 0, oszis: M ? M.oszis() : 0, decks: M ? M.decks() : 0, starts: starts, voraus: M ? M.weit : 0, audio: ac ? ac.state : '', fehler: fehler };
        },
        /* Eckdaten eines Stuecks: toene = alle Tonstufen (0 = C … 11 = H), die wirklich erklingen; fremd = die davon nicht zur Tonleiter gehoeren */
        plan: function (name) {
            var P = bau(name), R, pcs = {}, leiter = {}, fremd = [], b, s, a, e, k;
            if (!P) { return null; }
            R = P.roh;
            String(R.leiter || '').split(' ').forEach(function (n) { if (n) { leiter[(TON[n.charAt(0)] + vorz(n.charAt(1)) + 12) % 12] = 1; } });
            function ton(spur, m) { pcs[m % 12] = 1; if (!leiter[m % 12]) { fremd.push(spur + ' Takt ' + (b + 1) + ' Schritt ' + (s + 1) + ': Tonstufe ' + (m % 12)); } }
            for (b = 0; b < P.takte; b++) {
                for (s = 0; s < P.S; s++) {
                    a = P.akk[b][Math.floor(s / (P.S / P.akk[b].length))];
                    if (R.pad && s % (P.S / P.akk[b].length) === 0) { a.toene.forEach(function (m) { ton('Flaeche', m); }); }
                    e = P.bass[b][s]; if (e) { ton('Bass', a.grund + (e.z === '3' ? a.terz : STUFE[e.z])); }
                    e = P.arp[b][s]; if (e) { k = parseInt(e.z, 10); ton('Arpeggio', a.toene[k % a.toene.length]); }
                    e = P.lead[b][s]; if (e) { ton('Melodie', e.m); }
                }
            }
            return { name: name, tonart: R.tonart, bpm: R.bpm, takte: P.takte, schritte: P.S, teiler: R.teiler, schritt: P.sd, dauer: P.dauer, einmal: !!R.einmal,
                toene: Object.keys(pcs).map(Number).sort(function (x, y) { return x - y; }), fremd: fremd };
        },
        maschine: maschine,
        WERTE: { basis: BASIS, lesen: LESEN, duck: DUCK, voraus: VORAUS, blende: BLENDE }
    };
})();
