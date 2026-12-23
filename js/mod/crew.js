/* Team, Verwandlung, Kombi-Mech (Plan 4.3, 4.5, 4.6). Laedt nach kampagne.js und ersetzt deren Bildschirm 'sieg'.

   1. Crew mit Gesicht: Kora, Volt, Nox, Terra sind feste Roboter aus den 300 Teilen (eigene Umrisse, feste Farben), dazu Krakel.
      Wer im Team ist, steht in LB.stand.kampagne.crew (schreibt kampagne.js). Im Hangar stehen sie klein im Hintergrund,
      der Knopf "Team" zeigt die Aufstellung; Tippen = winken und ein Spruch.
   2. Verwandlung: tragen alle zehn Plaetze Teile DESSELBEN Stils (Serie egal), ist das ein Modus ("NINJA-MODUS").
      Das erste Mal je Stil kommt der Bildschirm 'verwandlung' und es gibt eine Kapsel. Gemerkt in LB.stand.crew.modi.
      Ausgeloest wird nur nach dem Bauen (Werkstatt, "Neues Teil" oder Anbauen auf dem Abschluss-Bildschirm), nie beim Start
      der App und nie, solange LB.app.ohneZwischen gesetzt ist (Tests anderer Module).
   3. Kombi-Mech: die Gebietsfeier. Sein Roboter in der Mitte, die Crew dockt als Bein-, Arm- und Rueckenmodule an.

   Alle Bewegungen sind CSS-Animationen, deren ENDE der normale Zustand ist (animation-fill-mode: backwards). Ohne Bewegung
   (Einstellung "Funken, Konfetti" aus oder das Geraet wuenscht wenig Bewegung) steht deshalb sofort das Endbild da.

   Fuer andere Dateien:
     LB.crew.liste                  [{ name, farbe, eigenart, hallo, sprueche: [4–5], cfg (Roboter) | krakel: true }]
     LB.crew.svg(name, klasse)      ganze Figur als SVG-Text ('cw-still' steht, 'rb-idle', 'rb-wink', 'rb-jubel')
     LB.crew.kopfSvg(name)          Brustbild
     LB.crew.dabei()                Namen derer, die im Team sind (aus LB.stand.kampagne.crew)
     LB.crew.sagt(name, opt?)       ein Spruch in Pikos Sprechblase, Name davor; opt { text, oben }
     LB.crew.stilVon(cfg)           Stil, wenn alle zehn Plaetze denselben tragen, sonst null
     LB.crew.modi()                 gefundene Modi (Stile);  LB.crew.modusJetzt() = gefundener Modus, den er gerade traegt
   Bildschirme: 'crew' (Team), 'verwandlung' ({ stil, nochmal?, zurueck? }), 'sieg' (Feier, Vertrag siehe Abschnitt 5). */
(function () {
    'use strict';
    var LB = window.LB;
    function R() { return LB.robot; }
    function K() { return LB.kampagne.stand(); }
    function C() {
        var S = LB.stand, c = S.crew;
        if (!c || typeof c !== 'object') { c = S.crew = {}; }
        if (!Array.isArray(c.modi)) { c.modi = []; }
        return c;
    }
    function ruhig() {
        var E = (LB.stand && LB.stand.einstellungen) || {};
        return E.effekte === false || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    /* ====================================================================================================
       1. Die Crew
       ==================================================================================================== */
    var LISTE = [
        {
            name: 'Kora', farbe: '#1e88e5', eigenart: 'bleibt immer ruhig',
            hallo: 'Ich bin Kora. Ich bleibe immer ruhig.',
            sprueche: ['Ganz ruhig. Das kriegen wir hin.', 'Alle Systeme laufen. Los geht es!', 'Ich habe die Schrauben schon gezählt.', 'Dein Roboter klingt heute gut.', 'Funk steht. Ich höre dich.'],
            cfg: {
                teile: {
                    kopf: 'kopf-rettung-b', visier: 'visier-hightech-a', torso: 'torso-rettung-a', kern: 'kern-hightech-a',
                    arme: ['arme-hightech-b', 'arme-hightech-b'], haende: ['haende-hightech-a', 'haende-hightech-b'],
                    schultern: ['schultern-hightech-a', 'schultern-hightech-a'], beine: 'beine-hightech-a', fuesse: 'fuesse-rettung-a', ruecken: 'ruecken-hightech-a'
                },
                farben: { c1: '#1e88e5', c2: '#eceff4', c3: '#29e6ff' }
            }
        },
        {
            name: 'Volt', farbe: '#fb8c00', eigenart: 'ist immer voll geladen',
            hallo: 'Ich bin Volt. Ich bin immer voll geladen!',
            sprueche: ['Volle Ladung! Ich platze gleich!', 'Zack! Schon bin ich da.', 'Ich habe Strom für zehn!', 'Stillstehen? Kann ich nicht.', 'Gib Gas, Partner!'],
            cfg: {
                teile: {
                    kopf: 'kopf-elementar-a', visier: 'visier-elementar-s', torso: 'torso-gigant-a', kern: 'kern-elementar-a',
                    arme: ['arme-gigant-a', 'arme-gigant-a'], haende: ['haende-gigant-s', 'haende-gigant-s'],
                    schultern: ['schultern-gigant-a', 'schultern-gigant-a'], beine: 'beine-gigant-s', fuesse: 'fuesse-gigant-s', ruecken: 'ruecken-gigant-a'
                },
                farben: { c1: '#fb8c00', c2: '#212936', c3: '#ffd23c' }
            }
        },
        {
            name: 'Nox', farbe: '#8e24aa', eigenart: 'ist leise wie ein Schatten',
            hallo: 'Ich bin Nox. Mich hört keiner kommen.',
            sprueche: ['Pst. Ich war schon da.', 'Leise Füße, wache Augen.', 'Krakel hat mich nicht bemerkt.', 'Ich sehe alles. Auch im Nebel.', 'Schatten an. Los!'],
            cfg: {
                teile: {
                    kopf: 'kopf-ninja-b', visier: 'visier-ninja-a', torso: 'torso-ninja-b', kern: 'kern-ninja-s',
                    arme: ['arme-ninja-b', 'arme-ninja-b'], haende: ['haende-ninja-b', 'haende-ninja-b'],
                    schultern: ['schultern-ninja-b', 'schultern-ninja-b'], beine: 'beine-ninja-b', fuesse: 'fuesse-ninja-a', ruecken: 'ruecken-ninja-b'
                },
                farben: { c1: '#8e24aa', c2: '#212936', c3: '#29e6ff' }
            }
        },
        {
            name: 'Terra', farbe: '#43a047', eigenart: 'baut jede Brücke',
            hallo: 'Ich bin Terra. Ich baue jede Brücke.',
            sprueche: ['Ich bau dir eine Brücke.', 'Stein auf Stein. Das hält.', 'Immer mit der Ruhe. Und mit Kraft.', 'Wo ein Loch ist, bau ich was drüber.', 'Helm auf, Team!'],
            cfg: {
                teile: {
                    kopf: 'kopf-dino-a', visier: 'visier-baustelle-s', torso: 'torso-baustelle-a', kern: 'kern-baustelle-a',
                    arme: ['arme-baustelle-s', 'arme-baustelle-s'], haende: ['haende-baustelle-s', 'haende-baustelle-b'],
                    schultern: ['schultern-baustelle-a', 'schultern-baustelle-a'], beine: 'beine-dino-a', fuesse: 'fuesse-dino-b', ruecken: 'ruecken-baustelle-s'
                },
                farben: { c1: '#43a047', c2: '#8d99a8', c3: '#ffd23c' }
            }
        },
        {
            name: 'Krakel', farbe: '#8e24aa', krakel: true, eigenart: 'macht nur noch guten Quatsch',
            hallo: 'Ich bin Krakel. Ich mache nur noch guten Quatsch!',
            sprueche: ['Hihi! Ich bin jetzt im Team!', 'Ich habe nichts geklaut. Heute.', 'Krakel macht Quatsch. Aber guten!', 'Zeigst du mir das Schild noch mal?', 'Schrauben? Welche Schrauben? Hihi!']
        }
    ];
    LISTE = LISTE.concat(LB.fernwelt.CREW);          /* Kapitel 2 und 3 */
    var geheilt = false, letzterSpruch = {};

    function hol(name) { return LISTE.filter(function (m) { return m.name === name; })[0] || null; }
    /* Faellt ein Teil einmal aus dem Katalog, traegt die Figur dort das Standardteil – nie ein Loch */
    function heile() {
        var std;
        if (geheilt) { return; }
        geheilt = true; std = R().standard();
        LISTE.forEach(function (m) {
            if (!m.cfg) { return; }
            R().REIHE.forEach(function (p) {
                var v = m.cfg.teile[p];
                if (Array.isArray(v)) { v.forEach(function (id, i) { if (!R().teil(id)) { v[i] = std.teile[p][i]; } }); }
                else if (!R().teil(v)) { m.cfg.teile[p] = std.teile[p]; }
            });
        });
    }
    /* Ganze Figur. klasse: 'cw-still' (steht, nichts bewegt sich), 'rb-idle', 'rb-wink', 'rb-jubel' */
    function svg(name, klasse) {
        var m = hol(name);
        if (!m) { return ''; }
        if (m.krakel) { return LB.figur.krakel(((klasse || '') + ' kr-freund').trim(), name); }     /* im Team schaut er freundlich (Miene aus kampagne.js) */
        heile();
        return R().svg(m.cfg, { klasse: klasse || 'cw-still' });
    }
    /* Brustbild fuer Sprechblase und Vorstellung */
    function kopfSvg(name) {
        var m = hol(name);
        if (!m) { return ''; }
        return m.krakel ? svg(name, '') : svg(name, 'cw-still').replace('viewBox="-200 -260 400 530"', 'viewBox="-100 -246 200 200"');
    }
    function dabei() {
        var k = (LB.stand && LB.stand.kampagne) || {}, aus = [];
        (k.crew || []).forEach(function (n) { if (hol(n) && aus.indexOf(n) < 0) { aus.push(n); } });
        return aus;
    }
    /* Im Hangar und beim Kombi-Mech ist Platz fuer vier Roboter und einen Gauner: die Neuesten, oder mit runde = 1, 2 … reihum andere */
    function auswahl(d, runde) {
        var ro = d.filter(function (n) { return !hol(n).krakel; }), kr = d.filter(function (n) { return hol(n).krakel; }), i, aus = [], ab = ro.length > 4 && runde ? runde * 3 : Math.max(0, ro.length - 4);
        for (i = 0; i < Math.min(4, ro.length); i++) { aus.push(ro[(ab + i) % ro.length]); }
        if (kr.length) { aus.push(runde ? kr[runde % kr.length] : kr[kr.length - 1]); }
        return aus;
    }
    /* Ein Spruch in Pikos Sprechblase, mit Namen davor und dem Gesicht der Figur; nie zweimal derselbe hintereinander */
    function sagt(name, opt) {
        var m = hol(name), t = opt && opt.text, b, p;
        if (!m) { return null; }
        if (!t) { do { t = LB.wahl(m.sprueche); } while (m.sprueche.length > 1 && t === letzterSpruch[name]); }
        letzterSpruch[name] = t;
        b = LB.fx.sag(name + ': ' + t, { dauer: 3400, sprich: false }); LB.ton.sprich(t);         /* die Figur sagt nur ihren Satz, der Name steht da */
        p = b && b.querySelector('.piko');
        if (p) { b.classList.add('cw-blase'); p.innerHTML = kopfSvg(name); }
        if (b && opt && opt.oben) { b.classList.add('cw-oben'); }       /* Bildschirm "Team": oben, damit die Namen frei bleiben */
        return t;
    }

    /* ====================================================================================================
       2. Modus: zehn Teile eines Stils
       ==================================================================================================== */
    function stilVon(cfg) {
        var st = null, ok = !!(cfg && cfg.teile);
        if (!ok) { return null; }
        R().REIHE.forEach(function (p) {
            var v = cfg.teile[p];
            (Array.isArray(v) ? v : [v]).forEach(function (id) {
                var t = R().teil(id);
                if (!t) { ok = false; } else if (st === null) { st = t.st; } else if (t.st !== st) { ok = false; }
            });
        });
        return ok ? st : null;
    }
    function modusName(st) { return String(R().STILE[st] || st).toUpperCase() + '-MODUS'; }
    function gefunden() { return C().modi.filter(function (s) { return !!R().STILE[s]; }); }
    /* Stil, den er gerade komplett traegt und der noch nie gefeiert wurde */
    function offenerModus() {
        var st = LB.stand && LB.stand.robot ? stilVon(LB.stand.robot) : null;
        return st && C().modi.indexOf(st) < 0 ? st : null;
    }
    /* Modus, den er gerade traegt (schon gefunden) – fuer das Abzeichen im Hangar */
    function modusJetzt() {
        var st = LB.stand && LB.stand.robot ? stilVon(LB.stand.robot) : null;
        return st && C().modi.indexOf(st) >= 0 ? st : null;
    }
    /* Sein Roboter ganz in einem Stil (zum Noch-einmal-Ansehen): getragene Teile bleiben, der Rest kommt aus seinem Besitz */
    function cfgFuer(stil) {
        var S = LB.stand, c;
        if (stilVon(S.robot) === stil) { return S.robot; }          /* derselbe Gegenstand: Hut, Aufkleber und Lack bleiben */
        c = { teile: {}, farben: S.robot.farben };
        R().REIHE.forEach(function (p) {
            function eins(id) {
                var t = R().teil(id), alle;
                if (t && t.st === stil) { return id; }
                alle = (R().jePlatz[p] || []).filter(function (x) { return x.st === stil; });
                return (alle.filter(function (x) { return LB.belohnung.hat(x.id); })[0] || alle[0] || { id: id }).id;
            }
            var v = S.robot.teile[p];
            c.teile[p] = Array.isArray(v) ? [eins(v[0]), eins(v[1])] : eins(v);
        });
        return c;
    }

    /* Wann die Verwandlung kommt: nach dem Bauen – er war in der Werkstatt oder bei "Neues Teil", oder sein Roboter traegt
       andere Teile als beim letzten Blick in den Hangar (Anbauen auf dem Abschluss-Bildschirm einer Runde). Nie beim Start der App.
       hangar.js geht aus der Werkstatt direkt in den Hangar (nicht ueber LB.app.weiter), deshalb wird zusaetzlich bei jedem
       Bildschirmwechsel geschaut. */
    var gebaut = false, teileZuletzt = null, hgZahl = 0;
    function teileJetzt() { return LB.stand && LB.stand.robot ? JSON.stringify(LB.stand.robot.teile) : null; }
    function hatGebaut() { return gebaut || (teileZuletzt !== null && teileZuletzt !== teileJetzt()); }
    LB.app.vorHangar(function () {
        var st = hatGebaut() ? offenerModus() : null;
        return st ? { schirm: 'verwandlung', daten: { stil: st } } : null;
    });
    LB.an('stand', function () { gebaut = false; teileZuletzt = null; hgZahl = 0; });
    LB.an('schirm', function (d) {
        var st;
        if (!d || d.name !== LB.app.aktuell()) { return; }      /* nur echte Wechsel (ein Test darf 'schirm' auch von Hand melden) */
        if (d.name === 'werkstatt' || d.name === 'teil') { gebaut = true; return; }
        if (d.name !== 'hangar') { return; }
        st = hatGebaut() && !LB.app.ohneZwischen ? offenerModus() : null;
        gebaut = false; teileZuletzt = teileJetzt();
        if (st) {
            /* erst wenn alle anderen Horcher den Hangar gesehen haben (Musik, Kulisse), aber noch vor dem naechsten Bild */
            Promise.resolve().then(function () {
                if (LB.app.aktuell() === 'hangar' && offenerModus() === st) { LB.app.zeige('verwandlung', { stil: st }); }
            });
            return;
        }
        /* ab und zu meldet sich jemand aus dem Team: beim 2., 5., 8. … Oeffnen des Hangars */
        hgZahl += 1;
        if (hgZahl % 3 === 2 && dabei().length && !(LB.heute && LB.heute.muede && LB.heute.muede())) {
            setTimeout(function () {
                var n, el, da = LB.qa('.cw-hg [data-name]').map(function (x) { return x.dataset.name; });
                if (LB.app.aktuell() !== 'hangar' || document.querySelector('.fx-blase')) { return; }
                n = LB.wahl(da.length ? da : dabei()); el = document.querySelector('.cw-hg [data-name="' + n + '"]');
                if (el && !ruhig()) { el.classList.add('cw-ruft'); }
                sagt(n);
            }, 1100);
        }
    });

    /* ====================================================================================================
       3. Hangar: Crew im Hintergrund, Abzeichen, Knopf "Team"
       ==================================================================================================== */
    if (LB.hangar && LB.hangar.deko) {
        LB.hangar.deko(function () {
            var d = auswahl(dabei(), hgZahl), links = [], rechts = [], kr = '', st = modusJetzt(), s;
            d.forEach(function (n) {
                if (hol(n).krakel) { kr = n; return; }
                (links.length <= rechts.length ? links : rechts).push(n);
            });
            if (!d.length && !st) { return ''; }
            function fig(n, fern) {
                return '<div class="cw-klein' + (fern ? ' cw-fern' : '') + (hol(n).krakel ? ' cw-kr' : '') + '" data-name="' + LB.esc(n) + '">' + svg(n, 'cw-still') + '</div>';
            }
            /* links steht der Naechste am Roboter zuletzt in der Reihe, rechts zuerst */
            s = '<div class="cw-hg"><div class="cw-seite cw-li">' + links.slice().reverse().map(function (n, i, l) { return fig(n, i < l.length - 1); }).join('') +
                (kr ? fig(kr) : '') + '</div><div class="cw-platz"></div><div class="cw-seite cw-re">' +
                rechts.map(function (n, i) { return fig(n, i > 0); }).join('') + '</div>' +
                (st ? '<div class="cw-modus" style="--c3:' + LB.esc(LB.stand.robot.farben.c3 || '#29e6ff') + '"><i>⚡</i><span>' + LB.esc(modusName(st)) + '</span></div>' : '') + '</div>';
            return s;
        });
    }
    LB.hangar.knopf({ bild: '🤝', wort: 'Team', klick: function () { LB.app.zeige('crew'); }, sichtbar: function () { return dabei().length > 0; } });

    /* ---------- Bildschirm "Team": Aufstellung und gefundene Modi ---------- */
    LB.app.registriere('crew', function (B) {
        var S = LB.stand, d = dabei(), modi = gefunden(), halb = Math.ceil(d.length / 2), still = ruhig(), timer = [];
        function mit(n) {
            var m = hol(n);
            return '<button class="cw-mit' + (m.krakel ? ' cw-kr' : '') + '" data-name="' + LB.esc(n) + '" style="--cf:' + m.farbe + '"><span class="cw-fig">' + svg(n, 'cw-still') +
                '</span><span class="cw-name lesetext">' + LB.esc(n) + '</span></button>';
        }
        B.innerHTML = '<div class="cw-s' + (still ? ' cw-ruhig' : '') + (d.length > 10 ? ' cw-viele cw-voll' : (d.length > 5 ? ' cw-viele' : '')) + '"><div class="cw-oben"><button class="rund cw-raus" aria-label="Zurück">✕</button><h2>Team</h2></div>' +
            '<div class="cw-reihe">' + d.slice(0, halb).map(mit).join('') +
            '<button class="cw-mit cw-ich" data-ich="1" style="--cf:' + LB.esc(S.robot.farben.c1 || '#e53935') + '"><span class="cw-fig">' + R().svg(S.robot, { klasse: 'rb-idle' }) +
            '</span><span class="cw-name lesetext">' + LB.esc(S.robot.name || 'Ich') + '</span></button>' + d.slice(halb).map(mit).join('') + '</div>' +
            '<div class="cw-modi" style="--c3:' + LB.esc(S.robot.farben.c3 || '#29e6ff') + '"><div class="cw-mzahl lesetext lesetafel"><span class="ic">⚡</span> ' + modi.length + ' von ' + Object.keys(R().STILE).length + '</div>' +
            '<div class="cw-mliste">' + Object.keys(R().STILE).map(function (st) {
                return modi.indexOf(st) >= 0 ? '<button class="cw-chip an" data-stil="' + st + '">' + LB.esc(R().STILE[st]) + '</button>' : '<span class="cw-chip">?</span>';
            }).join('') + '</div></div></div>';
        if (S.gesehen && !S.gesehen.crew) {
            S.gesehen.crew = 1;
            timer.push(setTimeout(function () { if (LB.app.aktuell() === 'crew') { LB.fx.sag('Das ist dein Team. Tipp jemanden an!', { dauer: 3200 }); } }, 500));
        }
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'), n, m, bild;
            if (!k) { return; }
            if (k.classList.contains('cw-raus')) { LB.ton.spiel('klick'); return LB.app.zeige('hangar'); }
            if (k.dataset.stil) { LB.ton.spiel('klick'); return LB.app.zeige('verwandlung', { stil: k.dataset.stil, nochmal: true, zurueck: 'crew' }); }
            bild = LB.q('svg', k);
            if (k.dataset.ich) {
                LB.ton.spiel('jubel'); bild.classList.remove('rb-idle'); bild.classList.add('rb-jubel'); LB.fx.funkenAn(k, null, 10);
                timer.push(setTimeout(function () { bild.classList.remove('rb-jubel'); bild.classList.add('rb-idle'); }, 1800));
                return;
            }
            n = k.dataset.name; m = hol(n);
            if (!m) { return; }
            LB.ton.spiel(m.krakel ? 'troete' : 'ziel');
            LB.qa('.cw-dran', B).forEach(function (x) { x.classList.remove('cw-dran'); });
            k.classList.add('cw-dran');
            if (m.krakel) { bild.classList.remove('cw-wackel'); void k.offsetWidth; bild.classList.add('cw-wackel'); }
            else { bild.classList.remove('cw-still'); bild.classList.add('rb-wink'); }
            timer.push(setTimeout(function () {
                k.classList.remove('cw-dran'); bild.classList.remove('rb-wink'); bild.classList.remove('cw-wackel');
                if (!m.krakel) { bild.classList.add('cw-still'); }
            }, 2600));
            sagt(n, { oben: true });
            LB.speicher.ereignis('team', { name: n });
        });
        return function () { timer.forEach(clearTimeout); };
    });

    /* ====================================================================================================
       4. Verwandlung
       ==================================================================================================== */
    /* Ablauf in Millisekunden – dieselben Zahlen stehen in css/s-crew.css (Verzoegerungen der Animationen) */
    var VW = { licht: 400, schritt: 190, blitz: 2800, ende: 4100 };

    LB.app.registriere('verwandlung', function (B, daten) {
        var S = LB.stand, st = daten.stil || daten.id || stilVon(S.robot), neu, cfg, wurzel, timer = [], fertig = false, still = ruhig(), kopf, visier, i;
        if (!R().STILE[st]) { st = stilVon(S.robot) || 'hightech'; }
        neu = !daten.nochmal && !daten.test && C().modi.indexOf(st) < 0 && stilVon(S.robot) === st;
        gebaut = false; teileZuletzt = teileJetzt();
        if (neu) {
            /* gleich merken: wer mitten in der Verwandlung die App schliesst, bekommt sie nicht doppelt – und die Kapsel sicher */
            C().modi.push(st);
            LB.belohnung.kapsel('modus');
            LB.speicher.ereignis('modus', { stil: st, n: C().modi.length });
            LB.speicher.sichern(true);
        }
        cfg = cfgFuer(st);
        B.innerHTML = '<div class="vw vw-' + st + '" style="--c3:' + LB.esc(cfg.farben.c3 || '#29e6ff') + '"><div class="strahlen"></div><div class="vw-dunkel"></div>' +
            '<h2 class="vw-titel">' + LB.esc(modusName(st)) + '</h2>' +
            '<div class="vw-buehne"><div class="vw-halo"></div><div class="vw-ring vw-r1"></div><div class="vw-ring vw-r2"></div><div class="vw-ring vw-r3"></div><div class="vw-knall"></div>' +
            '<div class="vw-pose">' + R().svg(cfg, { klasse: 'vw-rob' }) + '</div></div>' +
            '<p class="vw-text">Alle zehn Teile passen zusammen!</p>' +
            '<div class="reihe vw-unten"><button class="knopf los" data-w="1"><span class="ic">▶</span><span class="wort">Weiter</span></button></div><div class="vw-blitz"></div></div>';
        wurzel = B.firstChild;
        /* die Augen leuchten als Letztes: ihre Gruppe hat keine eigene Klasse, sie ist am Ort im Kopf zu erkennen */
        kopf = R().teil(cfg.teile.kopf);
        visier = kopf && LB.qa('.rb-kopf > g', wurzel).filter(function (g) {
            var f = kopf.f || [0, -60, 1];
            return !g.getAttribute('class') && g.getAttribute('transform') === 'translate(' + f[0] + ',' + f[1] + ') scale(' + (f[2] || 1) + ')';
        })[0];
        if (visier) { visier.setAttribute('class', 'vw-visier'); }

        function spaeter(fn, ms) { timer.push(setTimeout(function () { if (LB.app.aktuell() === 'verwandlung') { fn(); } }, ms)); }
        function ansage() { LB.ton.sprich(R().STILE[st] + '-Modus! | Alle zehn Teile passen zusammen!'); }
        function ende(vonHand) {
            if (fertig) { return; }
            fertig = true; timer.forEach(clearTimeout); timer = [];
            wurzel.classList.add('vw-ende');
            if (vonHand || still) { LB.ton.spiel('jubel'); ansage(); }
        }
        if (still) { ende(); }
        else {
            LB.ton.spiel('greifer');
            for (i = 0; i < 10; i++) {
                (function (nr) { spaeter(function () { LB.ton.spiel(nr % 3 === 2 ? 'zelle' : 'schraube'); if (nr === 9) { LB.ton.spiel('einrasten'); } }, VW.licht + nr * VW.schritt); })(i);
            }
            spaeter(function () { LB.ton.spiel('turbo'); }, VW.blitz - 480);
            spaeter(function () { LB.ton.spiel('bumm'); }, VW.blitz - 60);
            spaeter(function () { LB.ton.spiel('jubel'); LB.fx.konfetti(); }, VW.blitz + 150);
            spaeter(function () { LB.ton.spiel('stern'); ansage(); }, VW.blitz + 800);
            spaeter(function () { ende(); }, VW.ende);
        }
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button');
            if (!fertig) { return ende(true); }                 /* der erste Tipp ueberspringt nur */
            if (!k || !k.dataset.w) { return; }
            LB.ton.spiel('klick');
            if (daten.zurueck === 'crew') { return LB.app.zeige('crew'); }
            LB.app.weiter();
        });
        return function () { timer.forEach(clearTimeout); };
    });

    /* ====================================================================================================
       5. Kombi-Mech: die Gebietsfeier (ersetzt den Bildschirm 'sieg' aus kampagne.js)
       Vertrag wie dort: liest LB.stand.kampagne.feier (Gebiets-id) und feierArt ('stoerung' = kurze Feier ohne Urkunde);
       "Urkunde" nur mit Druck-Modul; "Weiter" setzt feier = null und feierArt = null, sichert und ruft LB.app.weiter();
       ohne wartende Feier geht es sofort weiter.
       ==================================================================================================== */
    /* Andockplaetze in den Einheiten seines Roboters (Ursprung = Mitte seines Koerpers; sein Bild reicht von -200,-260 bis 200,270).
       x, y = Mitte des Moduls, s = Groesse, r = Drehung in Grad, z = Ebene, vx / vy = woher es angeflogen kommt (in % der eigenen Groesse) */
    var DOCK = {
        ruecken: { x: 0, y: -70, s: 1.5, r: 0, z: 1, vx: 0, vy: -120 },
        beinL: { x: -150, y: 330, s: 1, r: 0, z: 2, vx: -160, vy: 25 },       /* seine Fuesse (x = -40 / 40) stehen auf den inneren Schultern der beiden */
        beinR: { x: 150, y: 330, s: 1, r: 0, z: 2, vx: 160, vy: 25 },
        armL: { x: -212, y: -145, s: 0.78, r: -58, z: 3, vx: 0, vy: -150 },
        armR: { x: 212, y: -145, s: 0.78, r: 58, z: 3, vx: 0, vy: -150 }
    };
    /* Wer welches Modul wird, je nach Zahl der Roboter im Team (Krakel sitzt am Ende oben auf dem Kopf) */
    var PLAN = [[], ['ruecken'], ['beinL', 'beinR'], ['ruecken', 'beinL', 'beinR'], ['armL', 'beinL', 'armR', 'beinR']];
    var KR_KOPF = { b: 176, h: 191, fuss: -196 };       /* Krakel als Kopf-Modul: Breite, Hoehe, wo seine Fuesse stehen */

    /* Kurze Feier nach einer behobenen Stoerung (Wartungs-Einsaetze nach dem fuenften Gebiet). kampagne.js schreibt dafuer
       feier = Gebiets-id und feierArt = 'stoerung'. Vorsichtshalber gilt auch: feier ist ein Gegenstand oder ein Text,
       der kein Gebiet ist und nach Stoerung / Wartung klingt. */
    function stoerMarke(k) {
        var f = k.feier;
        if (!f) { return false; }
        return k.feierArt === 'stoerung' || typeof f === 'object' || (typeof f === 'string' && /st(ö|oe)r|wartung/i.test(f));
    }
    function feierZu(k) { k.feier = null; k.feierArt = null; }
    function krakelBild(freund, wer) { return LB.figur.krakel(freund ? 'kr-freund' : 'kr-frech', wer); }     /* Mienen aus kampagne.js; unbekannte Klassen schaden nicht */

    LB.app.registriere('sieg', function (B) {
        var k = K(), S = LB.stand, G = LB.kampagne.GEBIETE, kurz = stoerMarke(k), g = null;
        var wer, namen, neuer, robos, plan, teile = [], krKopf, box, s = '', T, still = ruhig(), timer = [], fertig = false, wurzel, buehne, figur, ich, beob = null, text, m, ortHtml, titelHtml;
        if (typeof k.feier === 'string') { g = G.filter(function (x) { return x.id === k.feier; })[0] || null; }
        if (!g && !kurz) { feierZu(k); return LB.app.weiter(); }

        neuer = !kurz && g ? g.crew[0] : null;
        namen = dabei();
        if (neuer && hol(neuer) && namen.indexOf(neuer) < 0) { namen.push(neuer); }       /* die Feier zeigt den Neuen auf jeden Fall */
        wer = LB.kampagne.gaunerVon(g);                                                      /* wer in diesem Kapitel Unsinn macht */
        if (neuer && hol(neuer)) { namen = namen.filter(function (n) { return n !== neuer; }).concat([neuer]); }
        robos = auswahl(namen).filter(function (n) { return !hol(n).krakel; });
        plan = PLAN[robos.length];
        robos.forEach(function (n, i) { teile.push({ name: n, rolle: plan[i], dock: DOCK[plan[i]] }); });
        krKopf = kurz && namen.indexOf(wer) >= 0 ? wer : (namen.filter(function (n) { return hol(n).krakel; }).pop() || '');       /* einer sitzt oben auf dem Kopf */

        /* Rahmen um die ganze Figur (in den Einheiten seines Roboters) */
        box = { l: -204, r: 204, o: -262, u: 268 };
        function nimm(x, y, hb, hh) { box.l = Math.min(box.l, x - hb); box.r = Math.max(box.r, x + hb); box.o = Math.min(box.o, y - hh); box.u = Math.max(box.u, y + hh); }
        teile.forEach(function (t) {
            var d = t.dock, b = 340 * d.s, h = 524 * d.s, a = Math.abs(d.r) * Math.PI / 180;
            nimm(d.x, d.y + 4 * d.s, (b * Math.cos(a) + h * Math.sin(a)) / 2, (b * Math.sin(a) + h * Math.cos(a)) / 2);
        });
        if (krKopf) { nimm(0, KR_KOPF.fuss - KR_KOPF.h / 2, KR_KOPF.b / 2, KR_KOPF.h / 2); }
        box.l -= 8; box.r += 8; box.o -= 8; box.u += 8; box.b = box.r - box.l; box.h = box.u - box.o;
        function ort(x, y, breit) {
            return 'left:' + ((x - box.l) / box.b * 100).toFixed(2) + '%;top:' + ((y - box.o) / box.h * 100).toFixed(2) + '%;width:' + (breit / box.b * 100).toFixed(2) + '%;';
        }

        /* Reihenfolge des Andockens: der Neue zuletzt */
        teile.slice().sort(function (a, b) { return (a.name === neuer ? 1 : 0) - (b.name === neuer ? 1 : 0); }).forEach(function (t, i) { t.ab = kurz ? 0 : 500 + i * 550; });
        T = kurz ? 250 : 500 + (teile.length + (krKopf ? 1 : 0)) * 550 + 250;
        teile.forEach(function (t) {
            var d = t.dock;
            s += '<div class="km-teil sg-crew km-' + t.rolle + (t.name === neuer ? ' km-neuer' : '') + '" data-name="' + LB.esc(t.name) + '" style="' + ort(d.x - 200 * d.s, d.y - 260 * d.s, 400 * d.s) +
                'z-index:' + d.z + ';--r:' + d.r + 'deg;--d:' + t.ab + 'ms;--vx:' + d.vx + '%;--vy:' + d.vy + '%"><div class="km-flug">' + svg(t.name, 'cw-still') + '</div></div>';
        });
        s += '<div class="km-teil km-ich" style="' + ort(-200, -260, 400) + 'z-index:4"><div class="km-flug">' + R().svg(S.robot, { klasse: 'rb-idle' }) + '</div></div>';
        if (krKopf) {
            s += '<div class="km-teil sg-crew km-kr km-kopf' + (neuer === krKopf ? ' km-neuer' : '') + '" data-name="' + krKopf + '" style="' + ort(-KR_KOPF.b / 2, KR_KOPF.fuss - KR_KOPF.h, KR_KOPF.b) +
                'z-index:5;--d:' + (kurz ? 0 : 500 + teile.length * 550) + 'ms;--vx:0%;--vy:-260%"><div class="km-flug">' + krakelBild(true, krKopf) + '</div></div>';
        }

        m = neuer ? hol(neuer) : null;
        text = kurz ? 'Alles läuft wieder. ' + (krKopf ? krKopf + ' hat mitgeholfen!' : 'Das Team hat mitgeholfen!')
            : (neuer === wer ? neuer + ' ist jetzt nett. ' + LB.figur.GAUNER[neuer].er + ' gehört zum Team!' : neuer + ' kommt ins Team! ' + wer + ' flitzt davon.');
        /* Die Namen aus kampagne.js bleiben, damit alles, was sich an die alte Feier haengt, weiter passt: Wurzel .sieg (.sg-stoer bei
           der kurzen Feier), die erste Ueberschrift <h2> sagt, was gefeiert wird ("… geschafft!" / "Störung behoben!"), jedes
           Team-Mitglied ist ein .sg-crew, Knoepfe [data-urkunde] und [data-w]. Die Reihenfolge im Bild macht das Raster (s-crew.css). */
        ortHtml = kurz ? '<div class="km-ort"><span class="ic">🔧</span>' + (g ? ' ' + LB.esc(g.n) : '') + '</div>'
            : '<h2 class="km-ort">' + (neuer === wer ? LB.kampagne.KAPITEL[g.kapitel].ende : '<span class="ic">' + g.bild + '</span> ' + LB.esc(g.n) + ' geschafft!') + '</h2>';
        titelHtml = kurz ? '<h2 class="km-titel">Störung behoben!</h2>' : '<div class="km-titel">KOMBI-MECH!</div>';
        B.innerHTML = '<div class="sieg km' + (kurz ? ' sg-stoer km-kurz km-lang' : '') + '" style="--T:' + T + 'ms;--c3:' + LB.esc(S.robot.farben.c3 || '#29e6ff') + '"><div class="strahlen"></div>' +
            (kurz ? titelHtml + ortHtml : ortHtml + titelHtml) +
            '<div class="km-buehne"><div class="km-figur">' + s + '</div>' + (!kurz && neuer !== wer ? '<div class="km-flitz">' + krakelBild(false, wer) + '</div>' : '') + '</div>' +
            (m ? '<div class="km-neu" style="--cf:' + m.farbe + '"><div class="km-portrait">' + kopfSvg(neuer) + '</div><div class="km-nt"><b class="km-name lesetext">' + LB.esc(neuer) +
                '</b><span class="km-spruch">' + LB.esc(m.hallo) + '</span></div></div>' : '<div class="km-neu km-leer"></div>') +
            '<p class="km-text">' + LB.esc(text) + '</p>' +
            '<div class="reihe km-unten">' + (!kurz && g && LB.drucken && LB.drucken.urkunde ? '<button class="knopf" data-urkunde="1"><span class="ic">📜</span><span class="wort">Urkunde</span></button>' : '') +
            '<button class="knopf los" data-w="1"><span class="ic">▶</span><span class="wort">Weiter</span></button></div><div class="km-blitz"></div></div>';
        wurzel = B.firstChild; buehne = LB.q('.km-buehne', B); figur = LB.q('.km-figur', B); ich = LB.q('.km-ich svg', B);

        /* Die Figur fuellt die Buehne, so gross es geht (folgt dem Drehen des Tablets) */
        function passe() {
            var W = buehne.clientWidth, H = buehne.clientHeight, f;
            if (!W || !H) { return; }
            f = Math.min(W / box.b, H / box.h);
            figur.style.width = Math.floor(box.b * f) + 'px'; figur.style.height = Math.floor(box.h * f) + 'px';
        }
        passe();
        window.addEventListener('resize', passe);
        if (window.ResizeObserver) { beob = new ResizeObserver(passe); beob.observe(buehne); }

        function spaeter(fn, ms) { timer.push(setTimeout(function () { if (LB.app.aktuell() === 'sieg') { fn(); } }, ms)); }
        function jubelPose() { ich.classList.remove('rb-idle'); ich.classList.add('rb-jubel'); }
        function ansage() { if (m) { LB.ton.sprich(text + ' ' + m.hallo); } else { LB.ton.sprich(kurz ? 'Störung behoben! ' + text : text); } }
        function ende(vonHand) {
            if (fertig) { return; }
            fertig = true; timer.forEach(clearTimeout); timer = [];
            wurzel.classList.add('km-ende'); jubelPose();
            if (vonHand || still) { LB.ton.spiel('jubel'); LB.fx.konfetti(); ansage(); }
        }
        if (still) { ende(); }
        else {
            LB.qa('.km-teil[data-name]', B).forEach(function (el) {
                var ab = parseInt(el.style.getPropertyValue('--d'), 10) || 0, kr = el.classList.contains('km-kr');
                if (kurz) { return; }
                spaeter(function () { LB.ton.spiel('turbo'); }, ab);
                spaeter(function () { LB.ton.spiel(kr ? 'troete' : 'einrasten'); LB.fx.funkenAn(el, ['✨', '⚡', '🔩'], 8); }, ab + 460);
            });
            spaeter(function () { LB.ton.spiel('bumm'); }, Math.max(0, T - 60));
            spaeter(function () { jubelPose(); LB.ton.spiel('jubel'); LB.fx.konfetti(); }, T + 200);
            if (!kurz && neuer !== wer) { spaeter(function () { LB.ton.spiel('puff'); }, T + 520); }
            spaeter(ansage, T + 1000);
            if (!kurz) { spaeter(function () { LB.ton.spiel('kapsel'); LB.fx.konfetti(); }, T + 1500); }
            spaeter(function () { ende(); }, T + 2400);
        }
        LB.speicher.ereignis('feier', { gebiet: g ? g.id : null, team: namen.length, stoerung: kurz || undefined });

        B.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b) { if (!fertig) { ende(true); } return; }         /* Tipp auf das Bild: Andocken ueberspringen */
            if (b.dataset.urkunde) { return LB.drucken.urkunde(g); }
            if (!b.dataset.w) { return; }
            feierZu(k); LB.speicher.sichern(); LB.ton.spiel('klick'); LB.app.weiter();
        });
        return function () {
            timer.forEach(clearTimeout);
            window.removeEventListener('resize', passe);
            if (beob) { beob.disconnect(); }
        };
    });

    LB.crew = {
        liste: LISTE, auswahl: auswahl, svg: svg, kopfSvg: kopfSvg, dabei: dabei, sagt: sagt, hol: hol,
        stilVon: stilVon, modusName: modusName, modi: gefunden, offenerModus: offenerModus, modusJetzt: modusJetzt, cfgFuer: cfgFuer,
        DOCK: DOCK, PLAN: PLAN, ZEIT: VW
    };
})();
