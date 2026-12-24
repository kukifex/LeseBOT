/* Extras: Fundstuecke-Album, Ueberraschungs-Extras (Huete, Aufkleber, Hupen, Jubel), Designs merken, Vorfuehren mit Namensschild.
   Daten: LB.stand.extras (Album, Besitz, Getragenes, drei Designs); der Name des Roboters steht in LB.stand.robot.name.
   Nichts hiervon sperrt etwas: alles ist Sammelfreude und Quatsch. Konzept: Abschnitte 3.3, 5.4, 5.5, 5.6. */
(function () {
    'use strict';
    var LB = window.LB;

    /* ====================================================================================================
       1. Vorrat
       ==================================================================================================== */

    /* Huete: gezeichnet um den Punkt "oberste Mitte der Kopfkuppel" (0,0); y nach oben negativ. Der Rand sitzt bei y = 2 … 12,
       gedacht fuer einen Kopf, der 12 unter der Kuppel 40 halb breit ist (wird je Kopf skaliert). Nur Farbklassen des Teile-Vertrags. */
    var HUETE = [
        ['topf', 'Topf', '<rect class="d" x="-68" y="-28" width="26" height="11" rx="5"/><rect class="d" x="42" y="-28" width="26" height="11" rx="5"/>' +
            '<path class="m" d="M-44,10 L-44,-36 Q-44,-44 -36,-44 L36,-44 Q44,-44 44,-36 L44,10Z"/><path class="h" d="M-37,-36 L-29,-36 L-29,-2 L-37,-2Z"/>' +
            '<path class="s" d="M28,-44 L36,-44 Q44,-44 44,-36 L44,2 L28,2Z"/><rect class="m" x="-50" y="1" width="100" height="12" rx="5"/>' +
            '<rect class="d" x="-9" y="-54" width="18" height="11" rx="4"/>'],
        ['banane', 'Banane', '<path class="y" d="M-58,-34 Q-50,10 0,12 Q50,10 58,-34 L48,-38 Q36,-8 0,-8 Q-36,-8 -48,-38Z"/>' +
            '<path class="e" d="M-60,-33 L-46,-39 L-49,-47 L-62,-42Z"/><path class="e" d="M60,-33 L46,-39 L49,-47 L62,-42Z"/>' +
            '<path class="k" d="M-45,-20 Q-30,3 0,3 Q30,3 45,-20"/><path class="h" d="M-40,-8 Q-26,5 -4,7 L-4,3 Q-22,1 -35,-11Z"/>'],
        ['krone', 'Krone', '<path class="y" d="M-44,10 L-50,-30 L-36,-10 L-24,-38 L-12,-10 L0,-44 L12,-10 L24,-38 L36,-10 L50,-30 L44,10Z"/>' +
            '<path class="h" d="M-40,6 L-44,-18 L-37,-6 L-36,6Z"/><rect class="y" x="-46" y="-1" width="92" height="14" rx="3"/>' +
            '<circle class="r" cx="0" cy="6" r="5"/><circle class="g" cx="-26" cy="6" r="4"/><circle class="g" cx="26" cy="6" r="4"/>' +
            '<circle class="w" cx="0" cy="-46" r="5"/><circle class="w" cx="-24" cy="-40" r="4"/><circle class="w" cx="24" cy="-40" r="4"/>'],
        ['propeller', 'Propeller', '<path class="y" d="M-40,4 L-72,12 Q-74,0 -42,-6Z"/><path class="a" d="M-44,10 Q-44,-30 0,-30 Q44,-30 44,10Z"/>' +
            '<path class="b" d="M-15,10 Q-17,-30 0,-30 Q17,-30 15,10Z"/><path class="h" d="M-36,2 Q-34,-18 -20,-24 L-18,-19 Q-28,-14 -30,2Z"/>' +
            '<rect class="m" x="-3" y="-46" width="6" height="18" rx="2"/><ellipse class="g" cx="-23" cy="-47" rx="23" ry="7"/>' +
            '<ellipse class="g" cx="23" cy="-47" rx="23" ry="7"/><circle class="r" cx="0" cy="-47" r="6"/>'],
        ['pirat', 'Pirat', '<path class="d" d="M-64,8 Q-68,-8 -50,-14 Q-30,-54 0,-56 Q30,-54 50,-14 Q68,-8 64,8 Q30,-2 0,-2 Q-30,-2 -64,8Z"/>' +
            '<path class="y" d="M-64,8 Q-30,-2 0,-2 Q30,-2 64,8 L61,15 Q30,6 0,6 Q-30,6 -61,15Z"/><circle class="w" cx="0" cy="-31" r="11"/>' +
            '<rect class="w" x="-6" y="-23" width="12" height="8" rx="2"/><circle class="d n" cx="-4" cy="-32" r="2.6"/><circle class="d n" cx="4" cy="-32" r="2.6"/>' +
            '<path class="k" d="M-2,-19 L-2,-15 M2,-19 L2,-15"/>'],
        ['stirnband', 'Stirnband', '<path class="r" d="M46,14 L80,0 L74,14 L60,20Z"/><path class="r" d="M46,20 L82,28 L72,36 L54,27Z"/>' +
            '<rect class="r" x="-45" y="9" width="90" height="15" rx="3"/><path class="s" d="M-45,18 L45,18 L45,21 Q45,24 42,24 L-42,24 Q-45,24 -45,21Z"/>' +
            '<circle class="r" cx="46" cy="17" r="7"/><rect class="m" x="-15" y="6" width="30" height="21" rx="3"/><path class="g" d="M0,9 L7,16.5 L0,24 L-7,16.5Z"/>'],
        ['party', 'Party', '<path class="y" d="M-30,8 L0,-64 L30,8Z"/><path class="r" d="M-24,-6 L-16,-26 L22,-11 L27,1Z"/><path class="r" d="M-9,-42 L-4,-54 L9,-42 L14,-30Z"/>' +
            '<path class="h" d="M-22,4 L-2,-46 L-2,-34 L-14,4Z"/><rect class="w" x="-35" y="2" width="70" height="11" rx="5.5"/><circle class="w" cx="0" cy="-66" r="9"/>'],
        ['cowboy', 'Cowboy', '<path class="e" d="M-76,2 Q-72,-12 -44,2 Q0,14 44,2 Q72,-12 76,2 Q62,20 0,18 Q-62,20 -76,2Z"/>' +
            '<path class="e" d="M-34,6 L-30,-36 Q-16,-46 0,-36 Q16,-46 30,-36 L34,6 Q0,12 -34,6Z"/><path class="h" d="M-26,-30 Q-18,-36 -10,-33 L-12,-4 L-28,-4Z"/>' +
            '<path class="d" d="M-33,-6 Q0,2 33,-6 L34,6 Q0,13 -34,6Z"/><circle class="y" cx="0" cy="4" r="5"/><path class="s" d="M-70,6 Q0,24 70,6 Q62,20 0,18 Q-62,20 -70,6Z"/>'],
        ['koch', 'Koch', '<path class="w" d="M-36,-12 Q-58,-20 -48,-40 Q-52,-62 -26,-58 Q-14,-74 4,-62 Q24,-74 36,-56 Q58,-56 50,-34 Q58,-18 36,-12Z"/>' +
            '<path class="k" d="M-16,-14 Q-20,-30 -14,-42 M12,-14 Q16,-32 10,-46"/><rect class="w" x="-35" y="-14" width="70" height="26" rx="3"/>' +
            '<path class="s" d="M-35,4 L35,4 L35,9 Q35,12 32,12 L-32,12 Q-35,12 -35,9Z"/>'],
        ['geweih', 'Geweih', '<path class="e" d="M-30,4 L-38,-30 L-58,-40 L-54,-49 L-38,-42 L-41,-64 L-31,-64 L-29,-40 L-18,-53 L-11,-47 L-26,-29 L-21,2Z"/>' +
            '<g transform="scale(-1,1)"><path class="e" d="M-30,4 L-38,-30 L-58,-40 L-54,-49 L-38,-42 L-41,-64 L-31,-64 L-29,-40 L-18,-53 L-11,-47 L-26,-29 L-21,2Z"/></g>' +
            '<path class="d" d="M-42,12 Q0,-8 42,12 L42,19 Q0,0 -42,19Z"/><circle class="y" cx="0" cy="6" r="5"/>'],
        ['zylinder', 'Zylinder', '<rect class="d" x="-32" y="-60" width="64" height="66" rx="3"/><path class="h" d="M-26,-54 L-19,-54 L-19,-18 L-26,-18Z"/>' +
            '<rect class="r" x="-32" y="-14" width="64" height="13"/><rect class="y" x="-7" y="-15" width="14" height="15" rx="2"/><rect class="d" x="-54" y="2" width="108" height="11" rx="5.5"/>'],
        ['blume', 'Blume', '<path class="k" d="M0,-24 Q-7,-42 0,-56"/><path class="g" d="M-3,-38 Q-22,-48 -24,-33 Q-12,-28 -3,-38Z"/>' +
            '<circle class="w" cx="0" cy="-80" r="8"/><circle class="w" cx="13" cy="-70" r="8"/><circle class="w" cx="8" cy="-55" r="8"/><circle class="w" cx="-8" cy="-55" r="8"/>' +
            '<circle class="w" cx="-13" cy="-70" r="8"/><circle class="y" cx="0" cy="-67" r="8"/><path class="r" d="M-26,12 L-31,-16 L31,-16 L26,12Z"/>' +
            '<path class="s" d="M14,-16 L31,-16 L26,12 L12,12Z"/><rect class="r" x="-36" y="-26" width="72" height="12" rx="3"/>'],
        ['eis', 'Eis', '<path class="e" d="M-22,-18 L8,-78 L28,-20Z"/><path class="k" d="M-9,-30 L18,-46 M0,-50 L13,-60 M14,-28 L-3,-44"/>' +
            '<path class="w" d="M-46,6 Q-52,-10 -34,-12 Q-36,-28 -16,-26 Q-8,-36 6,-28 Q26,-34 30,-16 Q52,-14 46,6 Q40,18 32,7 Q26,22 16,7 Q6,20 -4,7 Q-14,20 -24,7 Q-36,20 -46,6Z"/>' +
            '<circle class="r" cx="-22" cy="-10" r="5"/><path class="h" d="M-12,-20 Q-4,-28 6,-22 L4,-18 Q-4,-22 -9,-17Z"/>'],
        ['flosse', 'Flosse', '<path class="m" d="M-30,10 Q-8,-22 24,-64 Q32,-30 36,10Z"/><path class="s" d="M14,-50 L24,-64 Q32,-30 36,10 L22,10Z"/>' +
            '<path class="h" d="M-18,4 Q-4,-18 12,-40 L12,-30 Q0,-12 -8,4Z"/><rect class="m" x="-40" y="3" width="80" height="10" rx="4"/>'],
        ['ente', 'Ente', '<path class="y" d="M-38,-12 L-54,-26 L-34,-22Z"/><ellipse class="y" cx="-4" cy="-6" rx="37" ry="18"/><circle class="y" cx="22" cy="-32" r="17"/>' +
            '<path class="r" d="M36,-36 L56,-31 L37,-24Z"/><circle class="d n" cx="26" cy="-37" r="3"/><circle class="w n" cx="25" cy="-38" r="1"/>' +
            '<path class="k" d="M-20,-8 Q-8,6 8,-6"/><path class="h" d="M-30,-10 Q-22,-20 -8,-20 L-8,-16 Q-20,-16 -26,-8Z"/>'],
        ['hornhelm', 'Hornhelm', '<path class="w" d="M-40,-6 Q-70,-10 -68,-50 Q-52,-28 -34,-24Z"/><path class="w" d="M40,-6 Q70,-10 68,-50 Q52,-28 34,-24Z"/>' +
            '<path class="m" d="M-44,12 Q-44,-34 0,-34 Q44,-34 44,12Z"/><path class="h" d="M-36,2 Q-34,-20 -18,-27 L-16,-22 Q-28,-16 -30,2Z"/>' +
            '<rect class="y" x="-5" y="-34" width="10" height="38"/><rect class="y" x="-47" y="1" width="94" height="12" rx="3"/>' +
            '<circle class="d n" cx="-30" cy="7" r="2.5"/><circle class="d n" cx="30" cy="7" r="2.5"/><circle class="d n" cx="0" cy="7" r="2.5"/>'],
        ['muetze', 'Mütze', '<path class="r" d="M-42,8 Q-42,-40 0,-42 Q42,-40 42,8Z"/><path class="w" d="M-39,-16 Q0,-30 39,-16 L41,-7 Q0,-21 -41,-7Z"/>' +
            '<path class="h" d="M-34,-4 Q-32,-24 -16,-32 L-14,-27 Q-26,-20 -28,-4Z"/><rect class="w" x="-47" y="-3" width="94" height="17" rx="7"/>' +
            '<path class="k" d="M-28,-3 L-28,14 M-10,-3 L-10,14 M10,-3 L10,14 M28,-3 L28,14"/><circle class="w" cx="0" cy="-49" r="11"/>'],
        ['spiegelei', 'Spiegelei', '<path class="w" d="M-50,6 Q-60,-12 -38,-14 Q-34,-28 -14,-22 Q0,-34 16,-22 Q38,-28 42,-10 Q62,-4 48,10 Q30,16 0,12 Q-30,18 -50,6Z"/>' +
            '<ellipse class="y" cx="2" cy="-11" rx="16" ry="11"/><path class="h" d="M-7,-14 Q0,-21 9,-17 L7,-13 Q0,-17 -4,-11Z"/>'],
        ['ufo', 'Ufo', '<path class="t n" d="M-16,-26 L-32,10 L32,10 L16,-26Z"/><path class="t" d="M-22,-36 Q-22,-62 0,-62 Q22,-62 22,-36Z"/>' +
            '<ellipse class="m" cx="0" cy="-32" rx="50" ry="12"/><path class="s" d="M-50,-32 Q-48,-20 0,-20 Q48,-20 50,-32 Q30,-25 0,-25 Q-30,-25 -50,-32Z"/>' +
            '<circle class="g" cx="-30" cy="-33" r="4"/><circle class="g" cx="0" cy="-30" r="4"/><circle class="g" cx="30" cy="-33" r="4"/>' +
            '<path class="h" d="M-14,-42 Q-12,-54 -2,-56 L-2,-52 Q-8,-50 -9,-42Z"/>']
    ];

    /* Aufkleber fuer den Bauch: gezeichnet um (0,0), Motiv bis etwa r = 15; die weisse Scheibe (r = 20) kommt dazu, wenn rund !== false */
    var STICKER = [
        ['flamme', 'Flamme', '<path class="r" d="M0,-16 Q13,-4 11,6 Q9,15 0,15 Q-9,15 -11,6 Q-12,-2 -5,-7 Q-4,-1 -1,-3 Q3,-9 0,-16Z"/><path class="y n" d="M0,1 Q6,6 5,10 Q4,14 0,14 Q-5,14 -5,9 Q-4,5 0,1Z"/>'],
        ['blitz', 'Blitz', '<path class="y" d="M5,-17 L-11,2 L-2,2 L-6,17 L11,-4 L2,-4Z"/>'],
        ['stern', 'Stern', '<path class="y" d="M0,-16 L4,-5.5 L15.2,-5 L6.5,2.1 L9.4,13 L0,6.8 L-9.4,13 L-6.5,2.1 L-15.2,-5 L-4,-5.5Z"/>'],
        ['eins', 'Eins', '<path class="a" d="M-8,-6 L2,-15 L8,-15 L8,15 L-1,15 L-1,-4 L-4,-1Z"/>'],
        ['pfote', 'Pfote', '<path class="d" d="M0,-1 Q10,1 10,9 Q10,15 0,13 Q-10,15 -10,9 Q-10,1 0,-1Z"/><circle class="d" cx="-11" cy="-4" r="4"/><circle class="d" cx="-4" cy="-11" r="4"/>' +
            '<circle class="d" cx="4" cy="-11" r="4"/><circle class="d" cx="11" cy="-4" r="4"/>'],
        ['zahnrad', 'Zahnrad', '<rect class="m" x="-3.5" y="-16" width="7" height="32" rx="1"/><rect class="m" x="-16" y="-3.5" width="32" height="7" rx="1"/>' +
            '<g transform="rotate(45)"><rect class="m" x="-3.5" y="-16" width="7" height="32" rx="1"/><rect class="m" x="-16" y="-3.5" width="32" height="7" rx="1"/></g>' +
            '<circle class="m" cx="0" cy="0" r="11"/><circle class="d" cx="0" cy="0" r="4.5"/>'],
        ['rakete', 'Rakete', '<path class="y" d="M-4,7 L0,17 L4,7Z"/><path class="r" d="M-7,-1 L-14,10 L-7,8Z"/><path class="r" d="M7,-1 L14,10 L7,8Z"/>' +
            '<path class="m" d="M0,-17 Q9,-8 7,8 L-7,8 Q-9,-8 0,-17Z"/><circle class="g" cx="0" cy="-4" r="3.5"/>'],
        ['grinsen', 'Grinsen', '<circle class="y" cx="0" cy="0" r="19"/><circle class="d n" cx="-7" cy="-5" r="3"/><circle class="d n" cx="7" cy="-5" r="3"/>' +
            '<path class="d" d="M-11,3 Q0,17 11,3Z"/><path class="r n" d="M-5,9 Q0,6 5,9 Q0,14 -5,9Z"/>', false],
        ['auge', 'Auge', '<circle class="w" cx="0" cy="0" r="19"/><circle class="g" cx="2" cy="2" r="10"/><circle class="d n" cx="3" cy="2" r="5"/>' +
            '<circle class="w n" cx="0" cy="-2" r="2"/><path class="a" d="M-19,-2 Q0,-28 19,-2 Q0,-13 -19,-2Z"/>', false],
        ['pflaster', 'Pflaster', '<g transform="rotate(-28)"><rect class="e" x="-21" y="-8" width="42" height="16" rx="8"/><rect class="w" x="-7" y="-8" width="14" height="16"/>' +
            '<circle class="d n" cx="-14" cy="-2" r="1.3"/><circle class="d n" cx="-14" cy="3" r="1.3"/><circle class="d n" cx="14" cy="-2" r="1.3"/><circle class="d n" cx="14" cy="3" r="1.3"/></g>', false],
        ['kratzer', 'Kratzer', '<path class="d" d="M-11,-15 Q-6,0 -13,15 L-8,15 Q-1,0 -6,-15Z"/><path class="d" d="M-1,-16 Q4,0 -3,16 L2,16 Q9,0 4,-16Z"/><path class="d" d="M9,-15 Q14,0 7,15 L12,15 Q19,0 14,-15Z"/>'],
        ['tropfen', 'Tropfen', '<path class="g" d="M0,-16 Q12,0 10,7 Q8,15 0,15 Q-8,15 -10,7 Q-12,0 0,-16Z"/><path class="h" d="M-5,4 Q-6,10 -1,11 L-1,8 Q-3,8 -2,4Z"/>'],
        ['dinofuss', 'Dinofuß', '<path class="d" d="M0,15 Q-9,13 -7,4 L-14,-8 L-9,-11 L-3,-2 L0,-16 L3,-2 L9,-11 L14,-8 L7,4 Q9,13 0,15Z"/>'],
        ['ziel', 'Ziel', '<circle class="r" cx="0" cy="0" r="19"/><circle class="w" cx="0" cy="0" r="13"/><circle class="r" cx="0" cy="0" r="7"/><circle class="w n" cx="0" cy="0" r="2"/>', false]
    ];

    /* Hupen: aus dem Tongenerator. o = { f: [[Zeit, Frequenz] …], d: Dauer, form, laut, lfo: [Rate, Hub], ab: Beginn } */
    function osz(c, t0, o) {
        var os = c.createOscillator(), g = c.createGain(), t = t0 + (o.ab || 0), laut = o.laut || 0.16, l, lg;
        os.type = o.form || 'sine';
        os.frequency.setValueAtTime(o.f[0][1], t);
        o.f.slice(1).forEach(function (p) { os.frequency.exponentialRampToValueAtTime(p[1], t + p[0]); });
        if (o.lfo) {
            l = c.createOscillator(); lg = c.createGain(); l.frequency.value = o.lfo[0]; lg.gain.value = o.lfo[1];
            l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + o.d + 0.05);
        }
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(laut, t + 0.02);
        g.gain.setValueAtTime(laut, t + o.d * 0.7);
        g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
        os.connect(g); g.connect(LB.ton.kanal('ton', c)); os.start(t); os.stop(t + o.d + 0.05);
    }
    function klang(liste) {
        if (LB.stand && LB.stand.einstellungen.ton === false) { return; }
        var c = LB.ton.audio(); if (!c) { return; }
        try { liste.forEach(function (o) { osz(c, c.currentTime, o); }); } catch (e) { /* Ton ist nie ein Grund fuer einen Absturz */ }
    }
    var HUPEN = [
        ['troete', 'Tröte', '🎺', [{ f: [[0, 233], [0.55, 196]], d: 0.6, form: 'sawtooth', laut: 0.15, lfo: [27, 10] }, { f: [[0, 466], [0.55, 392]], d: 0.6, form: 'square', laut: 0.04 }]],
        ['hupe', 'Hupe', '🚗', [{ f: [[0, 392]], d: 0.16, form: 'square', laut: 0.09 }, { f: [[0, 494]], d: 0.16, form: 'square', laut: 0.09 },
            { f: [[0, 392]], d: 0.34, form: 'square', laut: 0.09, ab: 0.22 }, { f: [[0, 494]], d: 0.34, form: 'square', laut: 0.09, ab: 0.22 }]],
        ['laser', 'Laser', '☄️', [{ f: [[0, 2000], [0.24, 160]], d: 0.26, form: 'sawtooth', laut: 0.11 }, { f: [[0, 2200], [0.24, 180]], d: 0.26, form: 'sawtooth', laut: 0.11, ab: 0.17 },
            { f: [[0, 2400], [0.3, 120]], d: 0.34, form: 'square', laut: 0.07, ab: 0.34 }]],
        ['ruelpser', 'Rülpser', '🐸', [{ f: [[0, 120], [0.2, 72], [0.4, 98], [0.75, 50]], d: 0.8, form: 'sawtooth', laut: 0.2, lfo: [37, 24] },
            { f: [[0, 60], [0.75, 38]], d: 0.8, form: 'square', laut: 0.07, lfo: [31, 9] }]],
        ['boing', 'Boing', '🌀', [{ f: [[0, 130], [0.07, 620], [0.7, 190]], d: 0.75, form: 'sine', laut: 0.2, lfo: [12, 55] }]],
        ['sirene', 'Sirene', '🚨', [{ f: [[0, 620], [0.3, 940], [0.6, 620], [0.9, 940], [1.2, 620]], d: 1.25, form: 'triangle', laut: 0.14 }]],
        ['quak', 'Quak', '🦆', [{ f: [[0, 540], [0.13, 370]], d: 0.15, form: 'sawtooth', laut: 0.12 }, { f: [[0, 560], [0.15, 350]], d: 0.17, form: 'sawtooth', laut: 0.12, ab: 0.2 },
            { f: [[0, 270], [0.13, 185]], d: 0.15, form: 'square', laut: 0.05 }, { f: [[0, 280], [0.15, 175]], d: 0.17, form: 'square', laut: 0.05, ab: 0.2 }]],
        ['funk', 'Ufo-Funk', '🛸', [{ f: [[0, 420], [0.5, 900], [1, 500]], d: 1.05, form: 'sine', laut: 0.15, lfo: [9, 130] }]]
    ];

    /* Jubel: Konfetti-Farben und Funkenformen (gelten ueberall, wo es Konfetti und Funken gibt) */
    var JUBEL = [
        ['feuer', 'Feuer', '🔥', ['#ff3b1f', '#ff8a1e', '#ffc531', '#fff0b0', '#b3260f'], ['🔥', '💥', '✨']],
        ['eis', 'Eis', '❄️', ['#29e6ff', '#bfe9ff', '#ffffff', '#1e88e5', '#7fd4ff'], ['❄️', '💎', '✨']],
        ['gold', 'Gold', '🏆', ['#ffc531', '#fff0b0', '#c0a040', '#ffffff', '#ff9a1e'], ['⭐', '🌟', '🏆']],
        ['blitz', 'Blitz', '⚡', ['#fdd835', '#29e6ff', '#ffffff', '#1e88e5', '#ffef7a'], ['⚡', '💥', '✨']],
        ['dschungel', 'Dschungel', '🦖', ['#43a047', '#7dff5a', '#1b5e20', '#fdd835', '#8a5a3c'], ['🦖', '🍃', '🌴']],
        ['schrauben', 'Schrauben', '🔩', ['#9aa7b8', '#eceff4', '#4a566b', '#29e6ff', '#ffc531'], ['🔩', '⚙️', '🔧']],
        ['weltraum', 'Weltraum', '🚀', ['#8e24aa', '#ff6bf0', '#29e6ff', '#ffffff', '#3949ab'], ['🚀', '⭐', '🛸']],
        ['regenbogen', 'Regenbogen', '🌈', ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#ec407a'], ['🌈', '⭐', '🎈']]
    ];

    var ARTEN = [
        { art: 'hut', n: 'Hüte', bild: '🎩', an: 'Aufsetzen' }, { art: 'sticker', n: 'Aufkleber', bild: '⭐', an: 'Aufkleben' },
        { art: 'hupe', n: 'Hupen', bild: '📣', an: 'Meine Hupe' }, { art: 'jubel', n: 'Jubel', bild: '🎉', an: 'Nehmen' }
    ];
    var VORRAT = [], EXTRA = {};
    var AUS = {
        hut: function (h) { return { n: h[1], svg: h[2] }; },
        sticker: function (s) { return { n: s[1], svg: (s[3] === false ? '' : '<circle class="w" cx="0" cy="0" r="20"/>') + s[2] }; },
        hupe: function (h) { return { n: h[1], bild: h[2], ton: h[3] }; },
        jubel: function (j) { return { n: j[1], bild: j[2], farben: j[3], zeichen: j[4] }; }
    };
    /* Liste im Format von oben in den Vorrat; weitere Listen: js/mod/mehr-*.js */
    function mehr(art, liste) {
        liste.forEach(function (e) {
            var x = AUS[art](e); x.id = art + '-' + e[0]; x.art = art;
            if (EXTRA[x.id]) { throw new Error('Extra doppelt ' + x.id); }
            VORRAT.push(x); EXTRA[x.id] = x;
        });
    }
    mehr('hut', HUETE); mehr('sticker', STICKER); mehr('hupe', HUPEN); mehr('jubel', JUBEL);
    /* Weitere Sorten von anderen Dateien (js/mod/show.js: Effekte, Hintergruende, Kunststuecke).
       A = { art, n, bild, an, gruppe } – gruppe = Reiter in der Werkstatt (ohne: 'extras'); jedes Extra darf ein ziel haben (Erfolg). */
    function dazu(A, liste) {
        ARTEN.push(A);
        liste.forEach(function (x) { x.art = A.art; VORRAT.push(x); EXTRA[x.id] = x; });
    }
    function artVon(art) { return ARTEN.filter(function (a) { return a.art === art; })[0]; }

    /* Album-Seiten: jedes Wort aus LB.inhalt.WOERTER steht auf genau einer Seite (13 Seiten).
       Die Kennungen der ersten zehn Seiten sind die alten (Spielstaende merken sich volle Seiten unter der Kennung). */
    var SEITEN = [
        { id: 'hof', n: 'Hof und Wald', kurz: 'Hof', bild: '🐮', w: 'Hase Maus Igel Kuh Reh Hund Katze Pferd Schaf Schwein Wolf Bär Ziege Hamster Ratte Huhn Hahn Küken Pute Pfau Esel Pudel Salamander' },
        { id: 'wild', n: 'Wilde Tiere', kurz: 'Wild', bild: '🦁', w: 'Lama Löwe Tiger Dino Affe Elefant Giraffe Zebra Kamel Krokodil Schlange Drache Koala Panda Nashorn Gorilla Känguru Nilpferd Skorpion Pinguin Mammut Leopard Faultier' },
        { id: 'wasser', n: 'Am Wasser', kurz: 'Wasser', bild: '🐙', w: 'Fisch Hai Wal Delfin Krake Robbe Krabbe Hummer Muschel Frosch Ente Schwan Biber Otter Welle Tropfen Boot Schiff Kanu Anker Angel See Auster Pirat' },
        { id: 'luft', n: 'Luft und Wiese', kurz: 'Luft', bild: '🦋', w: 'Vogel Eule Adler Papagei Taube Fledermaus Biene Käfer Raupe Schnecke Spinne Ameise Mücke Fliege Wurm Grille Falter Feder Ballon Wind Flamingo' },
        { id: 'obst', n: 'Obst und Gemüse', kurz: 'Obst', bild: '🍎', w: 'Apfel Birne Banane Melone Zitrone Kirsche Kiwi Mango Traube Ananas Erdbeere Mandarine Tomate Möhre Mais Kürbis Gurke Zwiebel Kartoffel Paprika Salat Nuss Pilz' },
        { id: 'essen', n: 'Essen und Trinken', kurz: 'Essen', bild: '🍕', w: 'Ei Brot Käse Pizza Butter Reis Suppe Nudel Wurst Salz Brezel Limo Milch Saft Tee Eis Kuchen Keks Lolli Honig Torte Schokolade Waffel Muffin Pommes' },
        { id: 'fahren', n: 'Fahren und Fliegen', kurz: 'Fahren', bild: '🚀', w: 'Auto Bus Rad Rakete Ufo Zug Laster Traktor Kran Ampel Mofa Roller Taxi Bahn Reifen Flugzeug Polizei Feuerwehr Schlitten Satellit Roboter Sirene Lift Astronaut' },
        { id: 'werkzeug', n: 'Werkzeug', kurz: 'Werkzeug', bild: '🔨', w: 'Hammer Schere Pinsel Säge Axt Nadel Faden Schraube Magnet Lupe Lineal Stift Mikroskop Fernrohr Kompass Karte Batterie Stecker Antenne Pflaster Pille Besen Eimer Schloss Schlüssel Kette Leiter Monitor Tastatur Seil' },
        { id: 'natur', n: 'Natur und Wetter', kurz: 'Natur', bild: '🌳', w: 'Rose Tulpe Blume Blatt Baum Kaktus Palme Tanne Mond Sonne Stern Welt Planet Komet Wolke Regen Feuer Blitz Berg Insel Vulkan Wüste Schnee Nebel Regenbogen Nest Erde Stein Holz Tornado' },
        { id: 'kleidung', n: 'Kleidung', kurz: 'Kleidung', bild: '🧥', w: 'Hose Hut Krone Ring Brille Schuh Socke Jacke Tasche Koffer Maske Hemd Kleid Mütze Schal Stiefel Rucksack Schirm Handschuh Krawatte Unterhose Sandale Wolle' },
        { id: 'leute', n: 'Leute und Körper', kurz: 'Leute', bild: '🥷', w: 'Oma Opa Mama Papa Junge Koch Ninja König Geist Fee Elf Engel Monster Vampir Teufel Zauberer Nase Hand Fuß Auge Ohr Zahn Herz Mund Zunge Bein Arm Knochen Gehirn Pilot Maler Held Turner' },
        { id: 'rest', n: 'Zuhause', kurz: 'Zuhause', bild: '🏠', w: 'Haus Tür Fenster Tor Burg Turm Brücke Hütte Zelt Sofa Stuhl Bett Lampe Kerze Uhr Spiegel Vase Dusche Wanne Klo Seife Schwamm Tasse Teller Löffel Messer Kanne Dose Tüte Hotel Laterne Mauer' },
        { id: 'spiel', n: 'Musik und Spiel', kurz: 'Spiel', bild: '🎸', w: 'Ball Würfel Puppe Geschenk Pokal Fahne Münze Diamant Schild Bogen Trommel Gitarre Geige Trompete Klavier Glocke Radio Film Kino Kamera Buch Heft Zeitung Brief Paket Telefon Note Orden Los' }
    ];
    var WORT = {}, SEITE_VON = {};
    /* Was an der Zuordnung nicht stimmt (der Test verlangt drei leere Listen): Wort, das es nicht gibt · doppelt genannt · ohne Seite */
    var SEITEN_FEHLER = { unbekannt: [], doppelt: [], ohne: [] };
    LB.inhalt.WOERTER.forEach(function (w) { WORT[w.id] = w; });
    SEITEN.forEach(function (s) {
        s.w = s.w.split(' ').map(function (t) { return 'w-' + t.toLowerCase(); }).filter(function (id) {
            if (!WORT[id]) { SEITEN_FEHLER.unbekannt.push(id); return false; }
            if (SEITE_VON[id]) { SEITEN_FEHLER.doppelt.push(id); return false; }
            SEITE_VON[id] = s;
            return true;
        });
    });
    /* Woerter, die spaeter dazukommen und noch keiner Seite zugeordnet sind, landen auf der letzten Seite */
    LB.inhalt.WOERTER.forEach(function (w) {
        if (!SEITE_VON[w.id]) { SEITEN_FEHLER.ohne.push(w.id); SEITEN[SEITEN.length - 1].w.push(w.id); SEITE_VON[w.id] = SEITEN[SEITEN.length - 1]; }
    });
    function seite(id) { return SEITEN.filter(function (s) { return s.id === id; })[0] || null; }

    /* ====================================================================================================
       2. Daten
       ==================================================================================================== */
    function E() {
        var S = LB.stand, x = S.extras || (S.extras = {});
        if (!x.album || typeof x.album !== 'object') { x.album = {}; }      /* id -> { n, erst } */
        if (!x.neu || typeof x.neu !== 'object') { x.neu = {}; }            /* Funde seit dem letzten Blick ins Album */
        if (!x.voll || typeof x.voll !== 'object') { x.voll = {}; }         /* Seite -> Zeit, zu der sie voll wurde */
        if (!Array.isArray(x.feier)) { x.feier = []; }                      /* volle Seiten, die noch gefeiert werden */
        if (!Array.isArray(x.besitz)) { x.besitz = []; }
        if (!Array.isArray(x.zeig)) { x.zeig = []; }                        /* neue Extras, die noch vorgestellt werden */
        if (!x.frisch || typeof x.frisch !== 'object') { x.frisch = {}; }   /* in der Werkstatt noch nicht gesehen */
        if (!Array.isArray(x.designs)) { x.designs = []; }
        while (x.designs.length < 3) { x.designs.push(null); }
        x.besitz = x.besitz.filter(function (id) { return !!EXTRA[id]; });
        ARTEN.forEach(function (a) { if (!x[a.art] || !EXTRA[x[a.art]] || x.besitz.indexOf(x[a.art]) < 0) { x[a.art] = null; } });
        return x;
    }
    function hat(id) { return E().besitz.indexOf(id) >= 0; }
    function kopie(o) { return JSON.parse(JSON.stringify(o)); }

    /* ====================================================================================================
       3. Hut und Aufkleber am Roboter
       ==================================================================================================== */

    /* Wo sitzt ein Hut? Je Kopf: [y der Kuppel in der Mitte, halbe Breite 12 darunter, Laenge des SVG-Textes].
       Gemessen mit messen() (Pruefseite t-mass). Passt die Laenge nicht mehr (Kopf neu gezeichnet), wird neu gemessen. */
    var KOPF = {
        'kopf-hightech-s': [-118, 42, 834], 'kopf-ninja-s': [-112, 56, 667], 'kopf-dino-s': [-118, 56, 1004], 'kopf-weltraum-s': [-129, 40, 676],
        'kopf-gigant-s': [-116, 66, 753], 'kopf-flieger-s': [-111, 34, 664], 'kopf-tier-s': [-108, 62, 723], 'kopf-baustelle-s': [-126, 46, 779],
        'kopf-rettung-s': [-112, 42, 740], 'kopf-elementar-s': [-92, 48, 732], 'kopf-hightech-a': [-102, 24, 654], 'kopf-ninja-a': [-103, 50, 604],
        'kopf-dino-a': [-133, 54, 832], 'kopf-weltraum-a': [-113, 36, 870], 'kopf-gigant-a': [-116, 44, 804], 'kopf-flieger-a': [-108, 38, 745],
        'kopf-tier-a': [-105, 60, 759], 'kopf-baustelle-a': [-133, 26, 986], 'kopf-rettung-a': [-111, 40, 848], 'kopf-elementar-a': [-120, 40, 814],
        'kopf-hightech-b': [-119, 58, 842], 'kopf-ninja-b': [-113, 42, 788], 'kopf-dino-b': [-120, 52, 838], 'kopf-weltraum-b': [-131, 20, 891],
        'kopf-gigant-b': [-128, 34, 777], 'kopf-flieger-b': [-113, 68, 959], 'kopf-tier-b': [-106, 52, 885], 'kopf-baustelle-b': [-123, 28, 915],
        'kopf-rettung-b': [-130, 18, 1024], 'kopf-elementar-b': [-102, 58, 794],
        'kopf-ritter-s': [-124, 56, 1132], 'kopf-pirat-s': [-128, 46, 1037], 'kopf-samurai-s': [-130, 30, 1109], 'kopf-polizei-s': [-133, 60, 1287],
        'kopf-rennwagen-s': [-122, 40, 885], 'kopf-tiefsee-s': [-133, 24, 1234], 'kopf-kaefer-s': [-123, 50, 1133], 'kopf-monster-s': [-120, 62, 996],
        'kopf-musik-s': [-132, 48, 1010], 'kopf-dampf-s': [-128, 40, 1432], 'kopf-ritter-a': [-115, 42, 1003], 'kopf-pirat-a': [-130, 48, 1171],
        'kopf-samurai-a': [-120, 50, 1098], 'kopf-polizei-a': [-133, 66, 1322], 'kopf-rennwagen-a': [-134, 74, 1367], 'kopf-tiefsee-a': [-116, 72, 1152],
        'kopf-kaefer-a': [-112, 66, 1145], 'kopf-monster-a': [-113, 52, 1558], 'kopf-musik-a': [-134, 52, 1275], 'kopf-dampf-a': [-118, 42, 1352],
        'kopf-ritter-b': [-130, 62, 1339], 'kopf-pirat-b': [-133, 54, 1160], 'kopf-samurai-b': [-121, 20, 1971], 'kopf-polizei-b': [-115, 50, 1580],
        'kopf-rennwagen-b': [-125, 40, 1781], 'kopf-tiefsee-b': [-132, 48, 1577], 'kopf-kaefer-b': [-113, 62, 1532], 'kopf-monster-b': [-110, 56, 1561],
        'kopf-musik-b': [-117, 50, 1161], 'kopf-dampf-b': [-134, 20, 1316]
    };
    var gemessen = {};
    function messen(svgText) {
        var NS = 'http://www.w3.org/2000/svg', svg, wurzel, els, inv, pt, y, top = null, b, bl, br, basis;
        if (!document.body) { return null; }
        svg = document.createElementNS(NS, 'svg');
        try {
            svg.setAttribute('viewBox', '-100 -150 200 170'); svg.setAttribute('width', '200'); svg.setAttribute('height', '170');
            svg.style.cssText = 'position:absolute;left:-999px;top:0;visibility:hidden;pointer-events:none';
            svg.innerHTML = '<g>' + svgText + '</g>';
            document.body.appendChild(svg);
            wurzel = svg.firstChild; pt = svg.createSVGPoint(); basis = wurzel.getCTM().inverse();
            els = Array.prototype.slice.call(svg.querySelectorAll('path,rect,circle,ellipse,polygon')).filter(function (el) {
                return !/(^|\s)[lksh](\s|$)/.test(el.getAttribute('class') || '') && typeof el.isPointInFill === 'function';
            });
            if (!els.length) { return null; }
            inv = els.map(function (el) { return basis.multiply(el.getCTM()).inverse(); });
            var drin = function (x, yy) {
                var i, p;
                for (i = 0; i < els.length; i++) {
                    pt.x = x; pt.y = yy; p = pt.matrixTransform(inv[i]);
                    if (els[i].isPointInFill(p)) { return true; }
                }
                return false;
            };
            for (y = -140; y <= -30; y++) { if (drin(0, y) && drin(-18, y) && drin(18, y)) { top = y; break; } }
            if (top === null) { return null; }
            for (bl = 18; bl < 90 && drin(-bl - 2, top + 12); bl += 2) { /* weiter nach links */ }
            for (br = 18; br < 90 && drin(br + 2, top + 12); br += 2) { /* weiter nach rechts */ }
            b = Math.min(bl, br);
            return [top, b];
        } catch (e) { return null; } finally { if (svg.parentNode) { svg.parentNode.removeChild(svg); } }
    }
    function kopfMass(id) {
        var t = LB.robot.teil(id), k = KOPF[id], m;
        if (!t) { return [-116, 40]; }
        if (gemessen[id]) { return gemessen[id]; }
        if (k && k[2] === t.svg.length) { m = [k[0], k[1]]; }
        else {
            m = messen(t.svg);
            if (!m && !document.body) { return k ? [k[0], k[1]] : [-116, 40]; }   /* zu frueh zum Messen: nicht merken */
            m = m || (k ? [k[0], k[1]] : [-116, 40]);
        }
        gemessen[id] = m;
        return m;
    }
    function skala(b) { return Math.round(LB.klemm(b / 40, 0.85, 1.25) * 100) / 100; }
    function hutSvg(id, kopfId) {
        var h = EXTRA[id], m;
        if (!h || h.art !== 'hut') { return ''; }
        m = kopfMass(kopfId);
        return '<g class="ex-hut ex-' + id + '" transform="translate(0,' + m[0] + ') scale(' + skala(m[1]) + ')">' + h.svg + '</g>';
    }
    function stickerSvg(id) {
        var s = EXTRA[id];
        if (!s || s.art !== 'sticker') { return ''; }
        return '<g class="ex-sticker ex-' + id + '" transform="translate(0,57) rotate(-7)">' + s.svg + '</g>';
    }
    /* Der eigene Roboter traegt, was in LB.stand.extras steht; andere Baupläne (gemerkte Designs, Vorschau) bringen cfg.extras mit */
    LB.robot.ueber(function (cfg) {
        var hut = null, st = null, x;
        if (!cfg || !cfg.teile) { return null; }
        if (LB.stand && cfg === LB.stand.robot) { x = E(); hut = x.hut; st = x.sticker; }
        else if (cfg.extras) { hut = cfg.extras.hut; st = cfg.extras.sticker; }
        if (!hut && !st) { return null; }
        return { kopf: hutSvg(hut, cfg.teile.kopf), torso: stickerSvg(st) };
    });
    function mitExtras(hut, sticker) {
        var S = LB.stand;
        return { teile: S.robot.teile, farben: S.robot.farben, extras: { hut: hut, sticker: sticker } };
    }

    /* Kleines Bild eines Extras (Karte in der Werkstatt, Extra-Bildschirm) */
    function bild(x) {
        var f = LB.stand && LB.stand.robot ? LB.stand.robot.farben : null, stil;
        stil = '--c1:' + ((f && f.c1) || '#e53935') + ';--c2:' + ((f && f.c2) || '#eceff4') + ';--c3:' + ((f && f.c3) || '#29e6ff');
        if (x.art === 'hut') {
            return '<svg class="rb ex-bild" viewBox="-86 -92 172 132" style="' + stil + '" aria-hidden="true">' +
                '<path class="d" d="M-40,40 L-40,16 Q-40,0 0,0 Q40,0 40,16 L40,40Z"/>' + x.svg + '</svg>';
        }
        if (x.art === 'hintergrund') { return '<span class="ex-hi">' + LB.show.szene(x.id) + '</span>'; }
        if (x.art === 'effekt') {        /* der Effekt um einen einfachen Umriss */
            return '<span class="ex-effekt"><svg class="rb" viewBox="-200 -260 400 530" style="' + stil + '" aria-hidden="true"><g class="ef">' + x.hinten + '</g>' +
                '<rect class="d" x="-46" y="-196" width="92" height="84" rx="26"/><rect class="g" x="-30" y="-168" width="60" height="18" rx="9"/><rect class="d" x="-66" y="-100" width="132" height="150" rx="30"/>' +
                '<rect class="d" x="-108" y="-92" width="34" height="140" rx="17"/><rect class="d" x="74" y="-92" width="34" height="140" rx="17"/><rect class="d" x="-56" y="58" width="44" height="170" rx="16"/><rect class="d" x="12" y="58" width="44" height="170" rx="16"/>' +
                '<g class="ef">' + (x.vorn || '') + '</g></svg></span>';
        }
        if (x.art === 'sticker') { return '<svg class="rb ex-bild" viewBox="-27 -27 54 54" style="' + stil + '" aria-hidden="true">' + x.svg + '</svg>'; }
        return '<span class="ex-emoji">' + x.bild + '</span>';
    }

    /* ====================================================================================================
       4. Extras bekommen, tragen, hupen, jubeln
       ==================================================================================================== */
    function gib(id, woher) {
        var X = E(), x = EXTRA[id];
        if (!x || X.besitz.indexOf(id) >= 0) { return false; }
        X.besitz.push(id); X.frisch[id] = 1;
        if (x.art === 'hupe' && !X.hupe) { X.hupe = id; }          /* die erste Hupe ist gleich "meine Hupe" */
        LB.speicher.ereignis('extra', { was: 'bekommen', id: id, art: x.art, woher: woher || '', besitz: X.besitz.length });
        LB.speicher.sichern();
        return true;
    }
    /* Erfolge einloesen: jedes Extra, dessen Ziel erreicht ist, gehoert ihm SOFORT – alle auf einmal, nicht eins je Runde (sonst steht ein
       voller Balken noch grau da). Laeuft am Ende jeder Runde und immer, wenn Hangar oder Werkstatt nach Neuem fragen (neuIn, malExtras). */
    function einloesen(woher) {
        var X = E();
        return VORRAT.filter(function (x) { return x.ziel && X.besitz.indexOf(x.id) < 0 && LB.show.erreicht(x) && gib(x.id, woher || 'ziel'); }).map(function (x) { return x.id; });
    }
    /* Welche Ueberraschung kommt als naechstes? Von jeder Sorte eines, dann bunt gemischt. Was ein Ziel hat, kommt nie per Zufall. Fester Vorrat, keine Stufen. */
    var FOLGE = ['hut', 'bewegung', 'effekt', 'hintergrund', 'hupe', 'sticker', 'jubel'];
    function naechstes() {
        var X = E(), frei = VORRAT.filter(function (x) { return !x.ziel && X.besitz.indexOf(x.id) < 0; }), art, arten;
        if (!frei.length) { return null; }
        arten = FOLGE.filter(function (a) { return frei.some(function (x) { return x.art === a; }); });
        art = arten.filter(function (a) { return !X.besitz.some(function (id) { return EXTRA[id].art === a; }); })[0] || LB.wahl(arten);
        return LB.wahl(frei.filter(function (x) { return x.art === art; })).id;
    }
    /* Anziehen / ablegen / auswaehlen. id = null legt ab. */
    function trage(art, id, wo) {
        var X = E(), alt = X[art];
        if (id && (!EXTRA[id] || EXTRA[id].art !== art || X.besitz.indexOf(id) < 0)) { return false; }
        if (!id && !alt) { return true; }                          /* nichts an, nichts abzulegen */
        X[art] = id || null;
        if (id) { delete X.frisch[id]; }
        LB.speicher.ereignis('extra', { was: id ? 'angezogen' : 'abgelegt', id: id || alt, art: art, wo: wo || '' });
        LB.speicher.sichern();
        return true;
    }
    var hupZahl = 0, hupTimer = null;
    function hupen(wo, id) {
        var X = E(), h = EXTRA[id] || EXTRA[X.hupe];
        if (h && h.art === 'hupe') { klang(h.ton); } else { h = null; LB.ton.spiel('troete'); }
        hupZahl += 1;
        clearTimeout(hupTimer);      /* viele Hupen hintereinander = ein Eintrag in der Auswertung */
        hupTimer = setTimeout(function () { LB.speicher.ereignis('extra', { was: 'hupe', id: h ? h.id : null, n: hupZahl, wo: wo || '' }); hupZahl = 0; }, 2500);
        return h;
    }
    function jubel() { var X = LB.stand ? E() : null; return X && X.jubel ? EXTRA[X.jubel] : null; }
    function konfettiIn(farben) {
        if (LB.stand && LB.stand.einstellungen.effekte === false) { return; }
        var s = document.getElementById('fx'), i, e;
        if (!s) { s = LB.el('div', { id: 'fx' }); document.body.appendChild(s); }
        for (i = 0; i < 80; i++) {
            e = LB.el('span', { class: 'fx-konfetti' });
            e.style.left = (Math.random() * 100) + 'vw';
            e.style.background = LB.wahl(farben);
            e.style.animationDelay = (Math.random() * 0.6) + 's';
            e.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
            e.style.setProperty('--dreh', (Math.random() * 720 - 360) + 'deg');
            s.appendChild(e);
            (function (el) { setTimeout(function () { el.remove(); }, 3600); })(e);
        }
    }
    /* Der gewaehlte Jubel gilt fuer jedes Konfetti und fuer alle Funken ohne eigene Zeichen (ton.js bleibt unveraendert) */
    var altKonfetti = LB.fx.konfetti, altFunken = LB.fx.funken, altFunkenAn = LB.fx.funkenAn;
    LB.fx.konfetti = function () { var j = jubel(); return j ? konfettiIn(j.farben) : altKonfetti(); };
    LB.fx.funken = function (x, y, zeichen, n) { var j = jubel(); return altFunken(x, y, zeichen || (j ? j.zeichen : null), n); };
    LB.fx.funkenAn = function (el, zeichen, n) { var j = jubel(); return altFunkenAn(el, zeichen || (j ? j.zeichen : null), n); };

    /* Nach jeder fertigen Lese-Runde: alle erreichten Erfolge; gab es weder die noch ein neues Teil, dann eine Ueberraschung, die noch fehlt */
    LB.an('runde', function (d) {
        var wo = d && d.spiel ? d.spiel : 'runde', neu = einloesen(wo), id = neu.length || LB.belohnung.teilDran() ? null : naechstes();
        if (id && gib(id, wo)) { neu.push(id); }
        if (neu.length) { E().zeig = E().zeig.concat(neu); LB.speicher.sichern(); }
    });
    /* Das neue Extra steht als Karte auf dem Abschluss-Bildschirm der Runde (spiele.js): Tippen setzt es gleich auf,
       klebt es an oder waehlt es; noch ein Tipp legt Hut, Aufkleber oder Jubel wieder ab. Kein eigener Bildschirm mehr dazwischen. */
    /* Sind es mehrere (Erfolge), zeigt die Karte das letzte und dazu die Zahl der uebrigen */
    LB.app.abschlussKarte(function () {
        var X = E(), id, x, mehr;
        X.zeig = X.zeig.filter(function (y) { return !!EXTRA[y]; });
        if (!X.zeig.length) { return null; }
        id = X.zeig[X.zeig.length - 1]; x = EXTRA[id]; mehr = X.zeig.length - 1;
        X.zeig = []; LB.speicher.sichern();        /* hiermit vorgestellt; aeltere stehen mit "Neu" im Werkstatt-Reiter Extras */
        return {
            rang: 50,
            html: '<span class="eg-bild ex-eg-' + x.art + '">' + bild(x) + '</span><span class="wort">' + LB.esc(x.n) + '</span><span class="neu">' + (x.ziel ? '🏆 Erfolg' : 'Extra') + '</span>' + (mehr ? '<span class="ex-mehr">und ' + mehr + ' mehr</span>' : ''),
            klick: function (el) {
                var an = el.classList.contains('an');
                /* der Rahmen zeichnet den Roboter nach dem Tippen neu: erst danach vormachen */
                if (x.art === 'bewegung') { delete X.frisch[id]; el.classList.add('an'); setTimeout(function () { LB.show.bewege(LB.q('.eg-rob svg'), x); }, 30); return; }
                if (x.art === 'hupe') { trage('hupe', id, 'neu'); klang(x.ton); el.classList.add('an'); altFunkenAn(el, ['🎵', '🎶', '💨'], 10); return; }
                if (x.art === 'jubel') {
                    trage('jubel', an ? null : id, 'neu');
                    if (!an) { konfettiIn(x.farben); altFunkenAn(el, x.zeichen, 14); LB.ton.spiel('stern'); } else { LB.ton.spiel('klick'); }
                } else { trage(x.art, an ? null : id, 'neu'); LB.ton.spiel(an ? 'klick' : 'einrasten'); }
                el.classList.toggle('an', !an);
            }
        };
    });

    /* ---------- Bildschirm: Ein Extra! (nur noch auf Zuruf: LB.app.zeige('extra', { id })) ---------- */
    LB.app.registriere('extra', function (B, daten) {
        var X = E(), id = (daten && EXTRA[daten.id]) ? daten.id : X.zeig[0], x = EXTRA[id], A, vor, timer = [];
        function ab() { X.zeig = X.zeig.filter(function (y) { return y !== id; }); LB.speicher.sichern(); }
        if (!x) { X.zeig = []; return LB.app.weiter(); }
        A = artVon(x.art);
        if (x.art === 'hut') { vor = '<div class="ex-vor">' + LB.robot.svg(mitExtras(id, X.sticker), { klasse: 'rb-jubel' }) + '</div>'; }
        else if (x.art === 'sticker') { vor = '<div class="ex-vor">' + LB.robot.svg(mitExtras(X.hut, id), { klasse: 'rb-jubel' }) + '</div>'; }
        else if (x.art === 'effekt') { vor = '<div class="ex-vor">' + LB.robot.svg({ teile: LB.stand.robot.teile, farben: LB.stand.robot.farben, extras: { hut: X.hut, sticker: X.sticker, effekt: id } }, { klasse: 'rb-jubel' }) + '</div>'; }
        else { vor = '<button class="ex-gross" aria-label="' + LB.esc(x.n) + '">' + bild(x) + '</button>'; }
        B.innerHTML = '<div class="extraneu ex-neu-' + x.art + '"><div class="strahlen"></div><h2>Ein Extra!</h2>' + vor +
            '<div class="ex-name">' + (x.art === 'hut' || x.art === 'sticker' ? '<span class="ex-mini">' + bild(x) + '</span>' : '<span class="ex-mini leer">' + A.bild + '</span>') +
            '<b>' + LB.esc(x.n) + '</b></div><div class="reihe"><button class="knopf los ex-an"><span class="ic">' + A.bild + '</span><span class="wort">' + A.an + '</span></button>' +
            '<button class="knopf ex-weiter"><span class="ic">▶</span><span class="wort">Weiter</span></button></div></div>';
        function zeigWas() {
            if (x.art === 'hupe') { klang(x.ton); LB.fx.funkenAn(LB.q('.ex-gross', B), ['🎵', '🎶', '💨'], 10); }
            if (x.art === 'jubel') { konfettiIn(x.farben); altFunkenAn(LB.q('.ex-gross', B), x.zeichen, 14); }
        }
        LB.ton.spiel('kapsel'); altKonfetti();
        timer.push(setTimeout(function () { LB.ton.sprich('Ein Extra!'); }, 500));
        timer.push(setTimeout(zeigWas, 1100));
        if (LB.q('.ex-gross', B)) { LB.q('.ex-gross', B).addEventListener('click', zeigWas); }
        LB.q('.ex-an', B).addEventListener('click', function () {
            ab(); trage(x.art, id, 'neu'); LB.ton.spiel('einrasten'); LB.app.weiter();
        });
        LB.q('.ex-weiter', B).addEventListener('click', function () { ab(); LB.ton.spiel('klick'); LB.app.weiter(); });
        return function () { timer.forEach(clearTimeout); };
    });

    /* ---------- Werkstatt: Reiter "Extras" ---------- */
    function malExtras(el, neuMalen) {
        var X = E(), gruppe = this.id;
        einloesen('werkstatt');
        el.innerHTML = '';
        if (gruppe === 'extras' && !inGruppe(gruppe).some(function (x) { return X.besitz.indexOf(x.id) >= 0; })) {
            el.appendChild(LB.el('div', { class: 'ex-leer' }, '<span class="riesig">🎁</span><b>Extras findest du bei den Einsätzen!</b>'));
            return;
        }
        /* oben waehlt man die Sorte, darunter steht nur sie (je 60 Stueck). Zuerst die mit etwas Neuem, sonst die vom letzten Mal */
        var sorten = ARTEN.filter(function (a) { return (a.gruppe || 'extras') === gruppe; }), leiste;
        function frischIn(a) { return VORRAT.filter(function (x) { return x.art === a.art && X.frisch[x.id] && X.besitz.indexOf(x.id) >= 0; }).length; }
        if (!sorte[gruppe]) { sorte[gruppe] = (sorten.filter(frischIn)[0] || sorten.filter(function (a) { return a.art === zuletztSorte[gruppe]; })[0] || sorten[0]).art; }
        leiste = LB.el('div', { class: 'ex-sorten', style: '--n:' + sorten.length });
        sorten.forEach(function (a) {
            var b = LB.el('button', { class: 'knopf' + (a.art === sorte[gruppe] ? ' an' : ''), 'data-sorte': a.art }, '<span class="ic">' + a.bild + '</span><span class="wort">' + a.n + '</span>' + (frischIn(a) ? '<span class="zahl">' + frischIn(a) + '</span>' : ''));
            b.addEventListener('click', function () { sorte[gruppe] = zuletztSorte[gruppe] = a.art; LB.ton.spiel('klick'); el.scrollTop = 0; neuMalen(); });
            leiste.appendChild(b);
        });
        el.appendChild(leiste);
        ARTEN.forEach(function (A) {
            if (A.art !== sorte[gruppe]) { return; }
            var alle = VORRAT.filter(function (x) { return x.art === A.art; }), zufall;
            var meine = alle.filter(function (x) { return X.besitz.indexOf(x.id) >= 0; });
            meine.sort(function (a, b) { return (X.frisch[b.id] ? 1 : 0) - (X.frisch[a.id] ? 1 : 0); });         /* Neues zuerst */
            meine.forEach(function (x) { if (X.frisch[x.id] && !blick[x.id]) { blick[x.id] = 1; X.frisch[x.id] += 1; } });
            el.appendChild(LB.el('div', { class: 'ex-titel' }, '<span>' + A.bild + '</span><b>' + A.n + '</b><i>' + meine.length + ' von ' + alle.length + '</i>'));
            meine.forEach(function (x) {
                var an = X[A.art] === x.id;
                var k = LB.el('button', { class: 'karte ex-karte ex-k-' + A.art + (an ? ' an' : '') + (X.frisch[x.id] ? ' frisch' : ''), 'data-extra': x.id, 'aria-label': x.n },
                    bild(x) + '<span class="wort">' + LB.esc(x.n) + '</span>' + (X.frisch[x.id] ? '<span class="neu">Neu</span>' : ''));
                k.addEventListener('click', function () {
                    var oben = el.scrollTop, werk = el.closest('.werk'), ziel;
                    delete X.frisch[x.id];
                    if (A.art === 'bewegung') { neuMalen(); el.scrollTop = oben; LB.speicher.sichern(); return LB.show.bewege(LB.q('.wk-fig svg', werk), x); }
                    if (A.art === 'hupe') { trage('hupe', x.id, 'werkstatt'); klang(x.ton); }
                    else if (A.art === 'jubel') { trage('jubel', an ? null : x.id, 'werkstatt'); if (!an) { konfettiIn(x.farben); LB.ton.spiel('stern'); } else { LB.ton.spiel('klick'); } }
                    else { trage(A.art, an ? null : x.id, 'werkstatt'); LB.ton.spiel(an ? 'klick' : 'einrasten'); }
                    neuMalen(); el.scrollTop = oben;
                    ziel = werk ? LB.q(A.art === 'hut' ? '.wk-fig .rb-kopfanker' : (A.art === 'sticker' ? '.wk-fig .rb-torso' : '.wk-fig'), werk) : null;
                    if (ziel && !(an && A.art !== 'hupe')) { altFunkenAn(ziel, A.art === 'jubel' ? x.zeichen : (A.art === 'hupe' ? ['🎵', '🎶'] : ['✨', '⭐']), 8); }
                });
                el.appendChild(k);
            });
            zufall = alle.filter(function (x) { return !x.ziel && X.besitz.indexOf(x.id) < 0; }).length;
            if (zufall) {
                el.appendChild(LB.el('div', { class: 'karte ex-karte ex-offen' }, '<span class="ex-emoji">🎁</span><span class="wort">noch ' + zufall + '</span>'));
            }
            /* Erfolge: was es wofuer gibt und wie weit es ist; was am naechsten dran ist, steht vorn */
            alle.filter(function (x) { return x.ziel && X.besitz.indexOf(x.id) < 0; }).map(function (x, i) { var f = LB.show.fort(x); return { x: x, i: i, w: f.ist / f.soll, r: f.soll - f.ist }; })
                .sort(function (a, b) { return b.w - a.w || a.r - b.r || a.i - b.i; }).forEach(function (o) {
                var x = o.x;
                var f = LB.show.fort(x), k = LB.el('button', { class: 'karte ex-karte ex-ziel ex-k-' + A.art, 'aria-label': x.n, 'data-ziel': x.id },
                    bild(x) + '<span class="ex-stand">' + f.bild + ' ' + f.ist + ' / ' + f.soll + '</span><span class="ex-balken"><i style="width:' + Math.round(100 * f.ist / f.soll) + '%"></i></span>');
                k.addEventListener('click', function () { LB.ton.spiel('ziel'); LB.fx.ruettel(k); if (LB.show.erreicht(x)) { return neuMalen(); } LB.fx.sag(LB.show.hinweis(x), { dauer: 2600, sprich: false }); LB.ton.sprich(LB.show.gesprochen(x)); });
                el.appendChild(k);
            });
        });
        LB.speicher.sichern();
    }
    /* "Neu" bleibt an einem Extra, bis es angetippt wird – oder bis man es bei drei Besuchen in der Werkstatt gesehen hat.
       X.frisch[id] = 1 + Besuche; blick = in diesem Besuch schon gezaehlt */
    var blick = {}, sorte = {}, zuletztSorte = {};
    function inGruppe(g) { return VORRAT.filter(function (x) { return (artVon(x.art).gruppe || 'extras') === g; }); }
    function neuIn(g) { var X = E(); einloesen('hangar'); return inGruppe(g).filter(function (x) { return X.frisch[x.id] && X.besitz.indexOf(x.id) >= 0; }).length; }
    LB.an('schirm', function (d) {
        var X;
        if (d.name === 'werkstatt' || !LB.stand) { return; }
        X = E(); blick = {}; sorte = {};
        Object.keys(X.frisch).forEach(function (id) { if (X.frisch[id] > 3 || !EXTRA[id]) { delete X.frisch[id]; } });
    });

    /* ---------- Werkstatt: Reiter "Merken" (drei Designs) ---------- */
    function designCfg(d) { return { teile: d.teile, farben: d.farben, extras: { hut: d.hut, sticker: d.sticker, effekt: d.effekt } }; }
    function merke(i) {
        var X = E(), S = LB.stand;
        X.designs[i] = { teile: kopie(S.robot.teile), farben: kopie(S.robot.farben), hut: X.hut, sticker: X.sticker, effekt: X.effekt || null, hintergrund: X.hintergrund || null, t: LB.jetzt() };
        LB.speicher.ereignis('design', { was: 'gemerkt', platz: i + 1, hut: X.hut, sticker: X.sticker });
        LB.speicher.sichern();
    }
    function hole(i) {
        var X = E(), S = LB.stand, d = X.designs[i], R = LB.robot, fehlt = 0;
        if (!d) { return false; }
        function geht(id) { var ok = !!R.teil(id) && LB.belohnung.hat(id); if (!ok) { fehlt += 1; } return ok; }
        R.REIHE.forEach(function (p) {
            var v = d.teile[p], jetzt = S.robot.teile[p];
            if (R.PLATZ[p].seiten) {
                v = Array.isArray(v) ? v : [v, v];
                S.robot.teile[p] = [geht(v[0]) ? v[0] : jetzt[0], geht(v[1]) ? v[1] : jetzt[1]];
            } else if (geht(v)) { S.robot.teile[p] = v; }
        });
        ['c1', 'c2', 'c3'].forEach(function (k) { if (d.farben && d.farben[k]) { S.robot.farben[k] = d.farben[k]; } });
        X.hut = d.hut && X.besitz.indexOf(d.hut) >= 0 ? d.hut : null;
        X.sticker = d.sticker && X.besitz.indexOf(d.sticker) >= 0 ? d.sticker : null;
        ['effekt', 'hintergrund'].forEach(function (a) { if (a in d) { X[a] = d[a] && X.besitz.indexOf(d[a]) >= 0 ? d[a] : null; } });
        LB.speicher.ereignis('design', { was: 'geholt', platz: i + 1, fehlt: fehlt });
        LB.speicher.sichern();
        return true;
    }
    function vergiss(i) {
        var X = E();
        X.designs[i] = null;
        LB.speicher.ereignis('design', { was: 'geloescht', platz: i + 1 });
        LB.speicher.sichern();
    }
    function malMerken(el, neuMalen) {
        var X = E(), box = LB.el('div', { class: 'ex-slots' }), scharf = -1, timer = null;
        el.innerHTML = '';
        X.designs.forEach(function (d, i) {
            var slot = LB.el('div', { class: 'ex-slot' + (d ? ' voll' : '') }), b, w;
            b = LB.el('button', { class: 'ex-slot-bild', 'aria-label': d ? 'Holen' : 'Merken' },
                d ? LB.robot.svg(designCfg(d), { klasse: 'ex-still' }) + '<span class="wort">Holen</span>' : '<span class="ex-plus">＋</span><span class="wort">Merken</span>');
            b.addEventListener('click', function () {
                clearTimeout(timer);
                if (d) { hole(i); LB.ton.spiel('einrasten'); neuMalen(); altFunkenAn(LB.q('.wk-fig', el.closest('.werk') || document), ['✨', '⚡', '🔩'], 12); LB.fx.sag('Da ist er wieder!', { dauer: 1600 }); }
                else { merke(i); LB.ton.spiel('zelle'); neuMalen(); LB.fx.sag('Gemerkt!', { dauer: 1400 }); }
            });
            slot.appendChild(b);
            if (d) {
                w = LB.el('button', { class: 'rund ex-slot-weg', 'aria-label': 'Leeren' }, '✕');
                w.addEventListener('click', function () {
                    clearTimeout(timer);
                    if (scharf === i) { vergiss(i); LB.ton.spiel('puff'); return neuMalen(); }
                    LB.qa('.ex-slot-weg', box).forEach(function (o) { o.classList.remove('scharf'); o.textContent = '✕'; });
                    scharf = i; w.classList.add('scharf'); w.textContent = '🗑️'; LB.ton.spiel('ziel');
                    timer = setTimeout(function () { scharf = -1; w.classList.remove('scharf'); w.textContent = '✕'; }, 3500);
                });
                slot.appendChild(w);
            }
            slot.appendChild(LB.el('span', { class: 'ex-slot-nr', text: String(i + 1) }));
            box.appendChild(slot);
        });
        el.appendChild(box);
    }
    LB.werkstatt.reiter({ id: 'extras', bild: '🎩', wort: 'Extras', mal: malExtras, neu: function () { return neuIn('extras'); } });
    LB.werkstatt.reiter({ id: 'show', bild: '🤸', wort: 'Show', mal: malExtras, neu: function () { return neuIn('show'); } });
    LB.werkstatt.reiter({ id: 'merken', bild: '💾', wort: 'Merken', mal: malMerken });

    /* ====================================================================================================
       5. Fundstuecke-Album
       ==================================================================================================== */
    function fund(id) {
        var X, s, w = WORT[id];
        if (!w) { return false; }
        X = E();
        if (X.album[id]) { X.album[id].n += 1; return false; }
        X.album[id] = { n: 1, erst: LB.jetzt() };
        X.neu[id] = 1;
        s = SEITE_VON[id];
        LB.speicher.ereignis('album', { was: 'fund', item: id, seite: s.id, anzahl: Object.keys(X.album).length });
        if (!X.voll[s.id] && s.w.every(function (y) { return !!X.album[y]; })) {
            X.voll[s.id] = LB.jetzt(); X.feier.push(s.id);
            LB.speicher.ereignis('album', { was: 'seite', seite: s.id, voll: Object.keys(X.voll).length });
        }
        LB.speicher.sichern();
        return true;
    }
    /* Jeder geloeste Lesemoment mit einem Wort aus der Wortliste (item 'w-…', egal aus welchem Spiel) ist ein Fund.
       Spiele mit eigenen Eintraegen koennen Woerter melden: aufgabe.funde = ['w-lupe', …] oder LB.extras.fund('w-lupe'). */
    LB.an('lesemoment', function (d) {
        var a = d && d.aufgabe;
        if (!a) { return; }
        [a.item].concat(Array.isArray(a.funde) ? a.funde : []).forEach(function (id) { if (typeof id === 'string') { fund(id); } });
    });
    function anzahl() { var X = E(); return Object.keys(X.album).filter(function (id) { return !!WORT[id]; }).length; }
    function albumMarke() {
        var X = E(), n = Object.keys(X.neu).length;
        return X.feier.length ? '🎁' : (n ? String(n) : '');
    }
    function silbenHtml(w) {
        return w.silben.map(function (s, i) { return '<span class="si' + (i % 2) + '">' + LB.esc(s) + '</span>'; }).join('');
    }
    function namensschild() {
        var n = LB.stand.robot && LB.stand.robot.name;
        return n ? '<div class="ex-schild lesetext">' + LB.esc(n) + '</div>' : '';
    }
    var TRICKS = [['huepf', 'boing'], ['dreh', 'turbo'], ['wackel', 'quak'], ['pop', 'stern'], ['kipp', 'troete'], ['flitz', 'laser'], ['wachs', 'funk'], ['zitter', 'schraube']];
    function trickVon(id) { var h = 0, i; for (i = 0; i < id.length; i++) { h = (h * 31 + id.charCodeAt(i)) % 9973; } return TRICKS[h % TRICKS.length]; }
    function trickTon(name) { var h = EXTRA['hupe-' + name]; if (h) { klang(h.ton); } else { LB.ton.spiel(name); } }

    /* ---------- Das Album liest zurueck (Plan 3.6): ein kleiner Satz aus ZWEI gefundenen Woertern ----------
       "Das Lama hat eine Limo." · "Der Hund mag den Ball." · "Die Oma will einen Keks." · "Hier ist ein Affe mit einer Banane." ·
       "Hier ist ein Hut. Da ist die Sonne." – hoechstens so lang wie eingestellt (satzMax, Vorgabe 5 Woerter) und nur, wenn jedes Wort des Satzes mit den freigegebenen Zeichen lesbar ist.
       Die Woerter tragen ihren Begleiter (art: der / die / das); gebeugt wird hier:
         wer (1. Fall)  der  die  das   ·  ein   eine  ein
         wen (4. Fall)  den  die  das   ·  einen eine  ein
         mit wem (3.)                   ·  einem einer einem
       Namenwoerter, die im 3. und 4. Fall selbst eine Endung bekommen (den Affen, den Planeten), stehen nie an zweiter Stelle. */
    function menge(texte) { var m = {}; texte.split(' ').forEach(function (t) { m['w-' + t.toLowerCase()] = 1; }); return m; }
    function seitenMenge(ids) { var m = {}; ids.forEach(function (id) { var s = seite(id); if (s) { s.w.forEach(function (w) { m[w] = 1; }); } }); return m; }
    /* wer etwas haben, moegen, wollen kann: Tiere und Leute */
    var WER = seitenMenge(['hof', 'wild']);
    Object.keys(menge('Fisch Hai Wal Delfin Krake Robbe Krabbe Hummer Frosch Ente Schwan Biber Otter Vogel Eule Adler Papagei Taube Fledermaus Biene Käfer Raupe Schnecke ' +
        'Spinne Ameise Mücke Fliege Wurm Grille Falter Oma Opa Mama Papa Junge Koch Ninja König Geist Fee Engel Monster Vampir Teufel Zauberer Roboter Pilot Maler Held Turner Astronaut Pirat Elf Flamingo')).forEach(function (id) { WER[id] = 1; });
    /* was man haben kann: Sachen zum Essen, Anziehen, Spielen, Benutzen, Fahren, dazu Blumen und was am Wasser liegt */
    var HABBAR = seitenMenge(['obst', 'essen', 'kleidung', 'spiel', 'werkzeug', 'fahren', 'rest']);
    Object.keys(menge('Boot Schiff Kanu Anker Angel Feder Ballon Rose Tulpe Blume Blatt Kaktus Muschel Stern')).forEach(function (id) { HABBAR[id] = 1; });
    Object.keys(WER).forEach(function (id) { delete HABBAR[id]; });
    var KOERPER = menge('Nase Hand Fuß Auge Ohr Zahn Herz Mund Zunge Bein Arm Knochen Gehirn');       /* hat jeder – aber niemand "will" oder "mag" sie */
    /* nie mit ein / eine: was es nur einmal gibt oder was man nicht zaehlt – und die eigene Familie ("Hier ist die Oma …") */
    var OHNE_EIN = menge('Milch Regen Schnee Salz Butter Reis Honig Nebel Wind Feuer Polizei Feuerwehr Welt Mond Sonne Käse Mais Oma Opa Mama Papa Erde Holz Pommes Wolle');
    var SCHWACH = menge('Affe Löwe Hase Junge Bär Elefant Drache Planet Komet Satellit Diamant Magnet Papagei Pfau Held Pilot Astronaut Pirat Elf Leopard');   /* den Affen, den Planeten */
    function wen(art) { return art === 'der' ? 'den' : art; }                                    /* 4. Fall: der → den */
    function einWer(art) { return art === 'die' ? 'eine' : 'ein'; }
    function einWen(art) { return art === 'der' ? 'einen' : einWer(art); }                       /* 4. Fall: ein → einen */
    function einWem(art) { return art === 'die' ? 'einer' : 'einem'; }                           /* 3. Fall nach "mit" */
    function grossAnfang(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    function einOderDer(w) { return (OHNE_EIN[w.id] ? w.art : einWer(w.art)) + ' ' + w.text; }
    /* Alle Saetze, die mit diesen beiden Woertern gehen: [form, text] */
    function satzFormen(a, b) {
        var aus = [];
        function wer(x, y) {              /* x tut etwas mit y */
            var kannHaben = (HABBAR[y.id] || KOERPER[y.id]) && !OHNE_EIN[y.id];
            if (!WER[x.id] || SCHWACH[y.id]) { return; }
            if (kannHaben) { aus.push(['hat', grossAnfang(x.art) + ' ' + x.text + ' hat ' + einWen(y.art) + ' ' + y.text + '.']); }
            if (!KOERPER[y.id]) { aus.push(['mag', grossAnfang(x.art) + ' ' + x.text + ' mag ' + wen(y.art) + ' ' + y.text + '.']); }
            if (kannHaben && HABBAR[y.id]) {
                aus.push(['will', grossAnfang(x.art) + ' ' + x.text + ' will ' + einWen(y.art) + ' ' + y.text + '.']);
                aus.push(['mit', 'Hier ist ' + einOderDer(x) + ' mit ' + einWem(y.art) + ' ' + y.text + '.']);
            }
        }
        wer(a, b); wer(b, a);
        if (!aus.length) { aus.push(['da', 'Hier ist ' + einOderDer(a) + '. Da ist ' + einOderDer(b) + '.']); }
        return aus;
    }
    function satzLesbar(text) { return text.replace(/[.!?,]/g, '').split(' ').every(function (t) { return LB.lernen.lesbar(t); }); }
    /* Ein Satz zum Wort id aus ihm und einem zweiten gefundenen Wort. opt = { gefunden: [ids] (sonst das Album), rnd }.
       Liefert { text, mit: zweites Wort, form } oder null (zu wenig gefunden oder nichts davon lesbar). */
    function satz(id, opt) {
        opt = opt || {};
        var a = WORT[id], rnd = opt.rnd || LB.rnd, liste, i, j, f, b, notfalls = null;
        if (!a) { return null; }
        liste = LB.misch((opt.gefunden || Object.keys(E().album)).filter(function (x) { return x !== id && !!WORT[x]; }), rnd);
        if (!opt.gefunden && !E().album[id]) { return null; }
        /* lieber ein Satz, in dem jemand etwas tut; "Hier ist … Da ist …" nur, wenn sich sonst nichts Lesbares findet */
        for (i = 0; i < liste.length && i < 60; i++) {
            b = WORT[liste[i]];
            f = LB.misch(satzFormen(a, b), rnd);
            for (j = 0; j < f.length; j++) {
                if (!satzLesbar(f[j][1]) || !LB.satz.kurz(f[j][1])) { continue; }
                if (f[j][0] !== 'da') { return { text: f[j][1], mit: b.id, form: f[j][0] }; }
                if (!notfalls) { notfalls = { text: f[j][1], mit: b.id, form: 'da' }; }
            }
        }
        return notfalls;
    }

    LB.app.registriere('album', function (B) {
        var X = E(), S = LB.stand, neuIds = Object.keys(X.neu), aktiv, timer = [], kapsel = false, getippt = 0;
        aktiv = X.feier.length ? seite(X.feier[0]) : (neuIds.length && SEITE_VON[neuIds[0]] ? SEITE_VON[neuIds[0]] : (seite(X.seite) || SEITEN[0]));
        B.innerHTML = '<div class="album"><div class="al-oben"><button class="rund al-raus" aria-label="Zurück">✕</button>' +
            '<div class="al-ich"><div class="al-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div>' + namensschild() + '</div>' +
            '<h2>Album</h2><div class="al-zahl"><b>' + anzahl() + '</b> von ' + LB.inhalt.WOERTER.length + '</div></div>' +
            '<div class="al-reiter"></div><div class="al-buch"><div class="al-ringe"></div><div class="al-seite"></div></div></div>';
        var reiter = LB.q('.al-reiter', B), blatt = LB.q('.al-seite', B), wurzel = LB.q('.album', B);

        function hatNeu(s) { return s.w.some(function (id) { return X.neu[id]; }); }
        function da(s) { return s.w.filter(function (id) { return !!X.album[id]; }).length; }
        reiter.style.setProperty('--al-n', SEITEN.length); reiter.style.setProperty('--al-n2', Math.ceil(SEITEN.length / 2));
        function malReiter() {
            reiter.innerHTML = '';
            SEITEN.forEach(function (s) {
                var n = da(s), b = LB.el('button', { class: 'al-tab' + (s === aktiv ? ' an' : '') + (n === s.w.length ? ' voll' : ''), 'aria-label': s.n },
                    '<span class="ic">' + s.bild + '</span><span class="wort">' + LB.esc(s.kurz) + '</span><span class="al-fort"><i style="width:' + Math.round(n / s.w.length * 100) + '%"></i></span>' +
                    (n === s.w.length ? '<span class="al-stern">⭐</span>' : '') + (hatNeu(s) && s !== aktiv ? '<span class="punkt"></span>' : ''));
                b.addEventListener('click', function () { aktiv = s; X.seite = s.id; LB.ton.spiel('klick'); malReiter(); malSeite(); });
                reiter.appendChild(b);
            });
        }
        function malSeite() {
            var n = da(aktiv), gitter = LB.el('div', { class: 'al-gitter' });
            blatt.innerHTML = '<div class="al-kopf"><span class="al-kbild">' + aktiv.bild + '</span><b>' + LB.esc(aktiv.n) + '</b><i>' + n + ' von ' + aktiv.w.length +
                (n === aktiv.w.length ? ' ⭐' : '') + '</i></div>';
            aktiv.w.forEach(function (id, i) {
                var w = WORT[id], e = X.album[id], z;
                if (!e) {
                    gitter.appendChild(LB.el('div', { class: 'al-bild fehlt' }, '<span class="al-emoji">' + w.bild + '</span><span class="al-frage">?</span>'));
                    return;
                }
                z = LB.el('button', { class: 'al-bild da k' + (i % 4) + (e.n >= 5 ? ' gold' : ''), 'aria-label': w.text },
                    '<span class="al-emoji">' + w.bild + '</span><span class="lesetext al-wort">' + LB.esc(w.text) + '</span>' + (X.neu[id] ? '<span class="neu">Neu</span>' : ''));
                z.addEventListener('click', function () { zeigGross(w, z); });
                gitter.appendChild(z);
            });
            blatt.appendChild(gitter);
            blatt.scrollTop = 0;
        }
        /* Antippen: das Bild macht Quatsch, das Wort steht gross da (Silben in zwei Farben), danach spricht Piko es */
        function zeigGross(w, z) {
            var alt = LB.q('.al-gross', B), t = trickVon(w.id), o, s = null;
            if (alt) { alt.remove(); }
            LB.qa('.fx-blase').forEach(function (b) { b.remove(); });      /* Pikos Sprechblase soll das Wort nicht verdecken */
            getippt += 1;
            z.classList.remove('ex-t-huepf'); void z.offsetWidth; z.classList.add('ex-t-huepf');
            try { s = satz(w.id); } catch (e) { s = null; }                 /* das Album liest zurueck: ein kleiner Satz zum Selberlesen */
            o = LB.el('button', { class: 'al-gross' + (s ? ' mit-satz' : ''), 'aria-label': 'Zu' }, '<span class="al-gbild ex-t-' + t[0] + '">' + w.bild + '</span>' +
                '<span class="lesetext al-gwort">' + silbenHtml(w) + '</span>' + (s ? '<span class="lesetext al-gsatz">' + LB.esc(s.text) + '</span>' : ''));
            if (s) { LB.speicher.ereignis('album', { was: 'satz', item: w.id, mit: s.mit, form: s.form }); }
            o.addEventListener('click', function () { o.remove(); LB.ton.spiel('klick'); });
            wurzel.appendChild(o);
            trickTon(t[1]); altFunkenAn(LB.q('.al-gbild', o), ['✨', '⭐'], 8);
            timer.push(setTimeout(function () { if (o.parentNode) { LB.ton.sprich(w.text); } }, 1500));
            LB.speicher.ereignis('album', { was: 'tipp', item: w.id, n: (X.album[w.id] || {}).n || 0 });
        }
        /* Eine Seite ist zum ersten Mal voll: Fest und eine Kapsel */
        function feier() {
            var s = seite(X.feier[0]), teil, t, o;
            if (!s) { X.feier.shift(); return; }
            X.feier.shift();
            teil = LB.belohnung.kapsel('album'); t = teil ? LB.robot.teil(teil) : null;
            if (teil) { kapsel = true; }
            LB.speicher.sichern();
            o = LB.el('div', { class: 'al-feier' }, '<div class="strahlen"></div><div class="al-fbild">' + s.bild + '</div><h2>Seite voll!</h2>' +
                (t ? '<div class="al-fteil">' + LB.robot.bild(teil, S.robot.farben) + '</div><p>Eine Kapsel für dich!</p>' : '<div class="al-fbild klein">⭐</div>') +
                '<button class="knopf los"><span class="ic">▶</span><span class="wort">Weiter</span></button>');
            LB.q('button', o).addEventListener('click', function () {
                o.remove(); LB.ton.spiel('klick');
                if (X.feier.length) { aktiv = seite(X.feier[0]) || aktiv; malReiter(); malSeite(); feier(); }
            });
            wurzel.appendChild(o);
            LB.ton.spiel('kapsel'); LB.fx.konfetti();
            timer.push(setTimeout(function () { if (o.parentNode) { LB.ton.sprich('Seite voll!'); LB.ton.spiel('jubel'); } }, 700));
        }
        LB.q('.al-raus', B).addEventListener('click', function () { LB.ton.spiel('klick'); if (kapsel) { LB.app.weiter(); } else { LB.app.zeige('hangar'); } });
        LB.speicher.ereignis('album', { was: 'auf', neu: neuIds.length, anzahl: anzahl(), voll: Object.keys(X.voll).length });
        malReiter(); malSeite();
        if (X.feier.length) { feier(); }
        else if (!S.gesehen.album) { S.gesehen.album = 1; timer.push(setTimeout(function () { LB.fx.sag('Hier klebt alles, was du gefunden hast. Tipp es an!', { dauer: 4200 }); }, 600)); }
        return function () {
            timer.forEach(clearTimeout);
            X.neu = {};
            if (getippt) { LB.speicher.ereignis('album', { was: 'zu', getippt: getippt }); }
            LB.speicher.sichern();
        };
    });

    /* ====================================================================================================
       6. Vorfuehren (Buehne) mit Namensschild
       ==================================================================================================== */
    var POSEN = [
        { id: 'jubel', n: 'Jubeln', bild: '🙌', rb: 'rb-jubel', ton: 'jubel' }, { id: 'wink', n: 'Winken', bild: '👋', rb: 'rb-wink', ton: 'stern' }, { id: 'stark', n: 'Stark', bild: '💪', rb: 'zg-p-stark', ton: 'einrasten' },
        { id: 'dreh', n: 'Drehen', bild: '💃', rb: 'zg-p-dreh', huelle: 'zg-h-dreh', ton: 'turbo' }, { id: 'verbeug', n: 'Verbeugen', bild: '🙇', rb: 'zg-p-verbeug', ton: 'greifer' },
        { id: 'flug', n: 'Fliegen', bild: '🦸', rb: 'rb-flug', huelle: 'zg-h-flug', ton: 'turbo' }, { id: 'ruhe', n: 'Stehen', bild: '🧍', rb: 'rb-idle', ton: 'klick' }
    ];
    var NAME_MAX = 12;
    function tasten() {
        var alle = LB.inhalt.alleZeichen(), b = LB.lernen.bekannt().filter(function (g) { return g !== 'dd' && g !== 'dh'; });
        return b.slice().sort(function (x, y) { return alle.indexOf(x) - alle.indexOf(y); });
    }
    function setzeName(text) {
        var S = LB.stand, n = String(text || '').replace(/[^a-zäöüß]/gi, '').slice(0, NAME_MAX);
        n = n ? LB.lernen.gross(n.toLowerCase()) : '';
        S.robot.name = n;
        LB.speicher.ereignis('name', { laenge: n.length });        /* der Name selbst steht nicht in der Auswertung */
        LB.speicher.sichern();
        return n;
    }

    LB.app.registriere('zeigen', function (B) {
        var S = LB.stand, nr = -1, zahl = { posen: 0, konfetti: 0, hupe: 0, name: 0 }, start = LB.jetzt(), timer = [];
        B.innerHTML = '<div class="zeig"><div class="zg-hinter"></div><div class="zg-strahl zg-s1"></div><div class="zg-strahl zg-s2"></div><div class="zg-strahl zg-s3"></div><div class="zg-boden"></div>' +
            '<button class="rund zg-raus" aria-label="Zurück">✕</button><button class="zg-fig" aria-label="Pose"></button><button class="zg-schild" aria-label="Name"></button>' +
            '<div class="zg-knoepfe zg-links">' + [['pose', '🤸', 'Pose'], ['effekt', '✨', 'Effekt'], ['hintergrund', '🌄', 'Hintergrund']].map(function (k) {
                return '<button class="knopf klein" data-wahl="' + k[0] + '"><span class="ic">' + k[1] + '</span><span class="wort">' + k[2] + '</span></button>';
            }).join('') + '</div>' +
            '<div class="zg-knoepfe zg-rechts"><button class="knopf klein los zg-foto"><span class="ic">📷</span><span class="wort">Foto</span></button><button class="knopf klein zg-konfetti"><span class="ic">🎉</span><span class="wort">Konfetti</span></button>' +
            '<button class="knopf klein zg-hupe"><span class="ic">📣</span><span class="wort">Hupe</span></button>' +
            '<button class="knopf klein zg-name"><span class="ic">✏️</span><span class="wort">Name</span></button></div></div>';
        var wurzel = LB.q('.zeig', B), fig = LB.q('.zg-fig', B), schild = LB.q('.zg-schild', B), kannTippen = tasten().length > 0, X = E(), offen = '', pose = POSEN[6].id, reihe = null, lauf = 0, bildUrl = null;

        function malFig(p) {
            fig.className = 'zg-fig';
            fig.innerHTML = LB.robot.svg(S.robot, { klasse: p ? p.rb : 'rb-idle' });
            if (p && p.huelle) { void fig.offsetWidth; fig.classList.add(p.huelle); }
        }
        function malSchild() {
            var n = S.robot.name;
            schild.innerHTML = n ? '<span class="lesetext">' + LB.esc(n) + '</span>' : '<span class="zg-ohne">✏️</span>';
            schild.classList.toggle('leer', !n);
            schild.hidden = !n && !kannTippen;
        }
        fig.addEventListener('click', function () {
            if (LB.q('.zg-tast', B)) { return; }
            var kann = LB.show.kann(), p;
            nr = (nr + 1) % (POSEN.length + kann.length); p = POSEN[nr] || kann[nr - POSEN.length];        /* nach den Posen kommen seine Kunststuecke */
            stelle(p, true);
            if (offen === 'pose') { malWahl(); }
        });

        /* ---------- Pose, Effekt, Hintergrund fuers Foto: Leiste unten, jeder Tipp gilt sofort ---------- */
        /* p = Eintrag aus POSEN oder ein Kunststueck; ein gewaehltes Kunststueck laeuft weiter, damit man es fotografieren kann */
        function stelle(p, einmal) {
            var meins = ++lauf;
            zahl.posen += 1; pose = p.id;
            malFig(p.rb ? p : null);
            LB.fx.funkenAn(fig, null, 10);
            if (p.rb) { return LB.ton.spiel(p.ton); }
            (function los(leise) {
                if (meins !== lauf || !fig.isConnected) { return; }
                LB.show.bewege(LB.q('svg', fig), p, leise);
                if (!einmal) { timer.push(setTimeout(function () { los(true); }, p.ms + 500)); }
            })(false);
        }
        function malHinter() {
            var h = LB.show.hinterHtml();
            LB.q('.zg-hinter', B).innerHTML = h; wurzel.classList.toggle('szene', !!h);
        }
        function eintraege() {
            if (offen === 'pose') { return POSEN.concat(LB.show.kann()); }
            return [{ id: '', n: 'Ohne', bild: '🚫' }].concat(X.besitz.map(function (id) { return EXTRA[id]; }).filter(function (x) { return x.art === offen; }));
        }
        function malWahl(neu) {
            var weg = reihe ? LB.q('.zg-wreihe', reihe).scrollLeft : 0, an = offen === 'pose' ? pose : (X[offen] || ''), k;
            if (reihe) { reihe.remove(); reihe = null; }
            LB.qa('[data-wahl]', B).forEach(function (b) { b.classList.toggle('an', b.dataset.wahl === offen); });
            wurzel.classList.toggle('waehlt', !!offen);
            if (!offen) { return; }
            reihe = LB.el('div', { class: 'zg-wahl' }, '<div class="zg-wreihe">' + eintraege().map(function (x) {
                return '<button class="karte zg-karte' + (x.id === an ? ' an' : '') + '" data-id="' + x.id + '" aria-label="' + LB.esc(x.n) + '">' + (x.art ? bild(x) : '<span class="ex-emoji">' + x.bild + '</span>') + '<span class="wort">' + LB.esc(x.n) + '</span></button>';
            }).join('') + '</div><button class="rund zg-wzu" aria-label="Zu">✔</button>');
            wurzel.appendChild(reihe);
            LB.q('.zg-wreihe', reihe).scrollLeft = weg;
            k = neu && LB.q('.karte.an', reihe); if (k) { LB.q('.zg-wreihe', reihe).scrollLeft = k.offsetLeft - 200; }
        }
        LB.q('.zg-links', B).addEventListener('click', function (e) {
            var k = e.target.closest('[data-wahl]'); if (!k) { return; }
            LB.ton.spiel('klick'); offen = offen === k.dataset.wahl ? '' : k.dataset.wahl; malWahl(true);
        });
        wurzel.addEventListener('click', function (e) {
            var k = e.target.closest('.zg-karte'), x;
            if (e.target.closest('.zg-wzu')) { LB.ton.spiel('klick'); offen = ''; return malWahl(); }
            if (!k) { return; }
            if (offen === 'pose') { x = eintraege().filter(function (y) { return y.id === k.dataset.id; })[0]; stelle(x); return malWahl(); }
            trage(offen, k.dataset.id || null, 'buehne'); LB.ton.spiel(k.dataset.id ? 'einrasten' : 'klick');
            if (offen === 'hintergrund') { malHinter(); } else { malWieder(); }
            malWahl();
        });
        /* Roboter neu zeichnen (Effekt gewechselt) und in seiner Haltung weitermachen */
        function malWieder() {
            var p = POSEN.concat(LB.show.kann()).filter(function (y) { return y.id === pose; })[0];
            if (p && !p.rb) { stelle(p); } else { malFig(p || null); }
        }

        /* ---------- Foto: 3, 2, 1, Blitz – dann ansehen, sichern, drucken ---------- */
        LB.q('.zg-foto', B).addEventListener('click', function () {
            var n = 3, z;
            if (wurzel.classList.contains('knipst')) { return; }
            offen = ''; malWahl(); wurzel.classList.add('knipst');
            z = LB.el('div', { class: 'zg-zahl' }); wurzel.appendChild(z);
            (function zaehle() {
                if (!wurzel.isConnected) { return; }
                if (n) { z.textContent = n; z.classList.remove('neu'); void z.offsetWidth; z.classList.add('neu'); LB.ton.spiel('ziel'); n -= 1; timer.push(setTimeout(zaehle, 750)); return; }
                z.remove();
                /* ein Kunststueck: noch einmal von vorn und mitten in der Bewegung ausloesen */
                var t = LB.show.kann().filter(function (y) { return y.id === pose; })[0], s;
                if (t) { lauf += 1; malFig(null); s = LB.q('svg', fig); LB.show.bewege(s, t, true); void s.getBoundingClientRect();
                    s.getAnimations({ subtree: true }).forEach(function (a) { if (/^r[mtb]-/.test(a.animationName || '')) { a.pause(); a.currentTime = t.ms * 0.42; } });
                }
                knips();
            })();
            function knips() {
                if (!wurzel.isConnected) { return; }
                LB.ton.spiel('klick');
                LB.foto.mache({ svg: LB.q('svg', fig), name: S.robot.name }).then(function (b) { zeigeFoto(b); }, function (e) {
                    wurzel.classList.remove('knipst'); LB.speicher.ereignis('zeigen', { was: 'foto', fehler: String(e && e.message) });
                });
                z = LB.el('div', { class: 'zg-blitz' }); wurzel.appendChild(z); timer.push(setTimeout(function () { z.remove(); }, 500));
            }
        });
        function zeigeFoto(b) {
            var o, name = 'LeseBOT-' + LB.tag() + '.png';
            if (!wurzel.isConnected) { return; }
            if (bildUrl) { URL.revokeObjectURL(bildUrl); } bildUrl = URL.createObjectURL(b);
            LB.speicher.ereignis('zeigen', { was: 'foto', effekt: X.effekt || null, hintergrund: X.hintergrund || null, pose: pose });
            o = LB.el('div', { class: 'zg-album' }, '<div class="zg-rahmen"><img alt="Foto" src="' + bildUrl + '"></div><div class="reihe">' +
                '<button class="knopf zg-fneu"><span class="ic">📷</span><span class="wort">Noch eins</span></button>' +
                '<button class="knopf los zg-fsichern"><span class="ic">💾</span><span class="wort">Sichern</span></button>' +
                '<button class="knopf zg-fdruck"><span class="ic">🖨️</span><span class="wort">Drucken</span></button></div>');
            wurzel.appendChild(o); LB.ton.spiel('stern');
            LB.q('.zg-fneu', o).addEventListener('click', function () { LB.ton.spiel('klick'); o.remove(); wurzel.classList.remove('knipst'); });
            LB.q('.zg-fsichern', o).addEventListener('click', function () { LB.ton.spiel('klick'); LB.speicher.gibDatei(name, b); });
            LB.q('.zg-fdruck', o).addEventListener('click', function () { LB.ton.spiel('klick'); LB.drucken.foto(bildUrl); });
        }
        LB.q('.zg-konfetti', B).addEventListener('click', function () {
            zahl.konfetti += 1; LB.fx.konfetti(); LB.ton.spiel('jubel');
            nr = 0; lauf += 1; pose = 'jubel'; malFig(POSEN[0]);
        });
        LB.q('.zg-hupe', B).addEventListener('click', function () { zahl.hupe += 1; hupen('buehne'); LB.fx.funkenAn(fig, ['🎵', '🎶', '💨'], 8); LB.fx.ruettel(fig); });

        /* Namensschild: Tastatur nur aus den freigegebenen Zeichen */
        function tastAuf() {
            var text = (S.robot.name || '').toLowerCase(), o, feld, reihe;
            if (LB.q('.zg-tast', B) || !kannTippen) { return; }
            offen = ''; malWahl();
            o = LB.el('div', { class: 'zg-tast' }, '<div class="zg-tfeld lesetext"></div><div class="zg-treihe"></div>' +
                '<div class="zg-tunten"><button class="knopf klein zg-tweg" aria-label="Weg"><span class="ic">⌫</span><span class="wort">Weg</span></button>' +
                '<button class="knopf klein los zg-tok"><span class="ic">✔</span><span class="wort">Fertig</span></button></div>');
            feld = LB.q('.zg-tfeld', o); reihe = LB.q('.zg-treihe', o);
            function mal() {
                feld.innerHTML = text ? LB.esc(LB.lernen.gross(text)) + '<i class="zg-strich"></i>' : '<i class="zg-strich"></i>';
                /* wie eine echte Tastatur: der erste Buchstabe ist gross (ein ß gibt es am Anfang nicht) */
                LB.qa('.zg-taste', reihe).forEach(function (t) { t.textContent = text || t.dataset.z === 'ß' ? t.dataset.z : LB.lernen.gross(t.dataset.z); });
            }
            tasten().forEach(function (z) {
                var t = LB.el('button', { class: 'zg-taste lesetext', 'data-z': z, text: z });
                t.addEventListener('click', function () {
                    if (text.length + z.length > NAME_MAX || (!text && z === 'ß')) { LB.fx.ruettel(feld); return LB.ton.spiel('ziel'); }
                    text += z; LB.ton.spiel('schraube'); mal();
                });
                reihe.appendChild(t);
            });
            LB.q('.zg-tweg', o).addEventListener('click', function () { text = text.slice(0, -1); LB.ton.spiel('klick'); mal(); });
            LB.q('.zg-tok', o).addEventListener('click', function () {
                var n = setzeName(text);
                zahl.name += 1; o.remove(); wurzel.classList.remove('tippt'); malSchild();
                LB.ton.spiel('einrasten'); LB.fx.funkenAn(schild, null, 12);
                if (n) { nr = 1; lauf += 1; pose = 'wink'; malFig(POSEN[1]); LB.fx.sag('Hallo, ' + n + '!', { dauer: 2200, sprich: false }); LB.ton.sprich('Hallo!');       /* der Name steht da; Pikos Stimme kennt ihn nicht */ }
            });
            wurzel.appendChild(o); wurzel.classList.add('tippt'); mal();
        }
        schild.addEventListener('click', function () { LB.ton.spiel('klick'); tastAuf(); });
        LB.q('.zg-name', B).addEventListener('click', function () { LB.ton.spiel('klick'); tastAuf(); });
        LB.q('.zg-name', B).hidden = !kannTippen;
        LB.q('.zg-raus', B).addEventListener('click', function () { LB.ton.spiel('klick'); LB.app.zeige('hangar'); });

        malFig(null); malSchild(); malHinter();
        LB.speicher.ereignis('zeigen', { was: 'auf', name: !!S.robot.name });
        if (!S.gesehen.zeigen) { S.gesehen.zeigen = 1; timer.push(setTimeout(function () { LB.fx.sag('Vorhang auf! Tipp deinen Roboter an.', { dauer: 3600 }); }, 600)); }
        return function () {
            timer.forEach(clearTimeout);
            LB.speicher.ereignis('zeigen', { was: 'zu', ms: LB.jetzt() - start, posen: zahl.posen, konfetti: zahl.konfetti, hupe: zahl.hupe, name: zahl.name });
        };
    });

    /* ====================================================================================================
       7. Hangar
       ==================================================================================================== */
    LB.hangar.knopf({ bild: '📒', wort: 'Album', klick: function () { LB.app.zeige('album'); }, marke: albumMarke });
    LB.hangar.knopf({ bild: '🌟', wort: 'Zeigen', klick: function () { LB.app.zeige('zeigen'); } });
    LB.hangar.knopf({
        bild: '📣', wort: 'Hupe',
        sichtbar: function () { return E().besitz.some(function (id) { return EXTRA[id].art === 'hupe'; }); },
        klick: function () {
            var r = LB.q('.hg-robot');
            hupen('hangar');
            if (r) { LB.fx.funkenAn(LB.q('.rb-kopfanker', r) || r, ['🎵', '🎶', '💨'], 8); LB.fx.ruettel(r); }
        }
    });

    LB.extras = {
        GRAMMATIK: { WER: WER, HABBAR: HABBAR, KOERPER: KOERPER, OHNE_EIN: OHNE_EIN, SCHWACH: SCHWACH },
        mehr: mehr, dazu: dazu, nach: function (id) { return EXTRA[id] || null; }, neuIn: neuIn,
        VORRAT: VORRAT, ARTEN: ARTEN, SEITEN: SEITEN, POSEN: POSEN, KOPF: KOPF,
        stand: E, hat: hat, gib: gib, naechstes: naechstes, trage: trage, hupen: hupen, bild: bild,
        fund: fund, seiteVon: function (id) { return SEITE_VON[id] || null; }, anzahl: anzahl, marke: albumMarke,
        SEITEN_FEHLER: SEITEN_FEHLER, satz: satz, satzFormen: function (a, b) { return WORT[a] && WORT[b] ? satzFormen(WORT[a], WORT[b]) : []; },
        merke: merke, hole: hole, vergiss: vergiss, setzeName: setzeName, tasten: tasten,
        hutSvg: hutSvg, stickerSvg: stickerSvg, kopfMass: kopfMass, messen: messen, osz: osz
    };
})();
