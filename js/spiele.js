/* Spiele-Rahmen: Verzeichnis aller Spiele, gemeinsamer Ablauf einer Lese-Runde (LB.runde) und eines Spass-Spiels (LB.spass),
   Auswahl-Bildschirme. Ein Spiel kuemmert sich nur um seine Spielidee – Belohnung, Auswertung, Ende und Abbruch macht der Rahmen.
   Vertrag fuer Spiele: README.md im Projektordner, Abschnitt "Game contract". */
(function () {
    'use strict';
    var LB = window.LB;
    var liste = [];

    /* ---------- Verzeichnis ---------- */
    /* s = { id, art: 'lesen' | 'schreiben' | 'spass', n, bild, start(B, daten),
             bereit(): genug lesbarer Stoff?, ab: ab so vielen Lese-Runden, braucht: Teil-ID, abGebiet: ab so vielen geschafften Gebieten,
             boss: nur ueber die Karte, frei: kostet keinen Akku (Spass) } */
    function reg(s) {
        if (liste.some(function (x) { return x.id === s.id; })) { throw new Error('Spiel doppelt: ' + s.id); }
        liste.push(s);
        LB.app.registriere(s.id, s.start);
    }
    function hol(id) { return liste.filter(function (s) { return s.id === id; })[0] || null; }
    function offen(s) {
        var S = LB.stand;
        if (s.braucht && !LB.belohnung.hat(s.braucht)) { return false; }
        if (s.abGebiet && ((S.kampagne && S.kampagne.gebiet) || 0) < s.abGebiet) { return false; }
        if (s.ab && S.zaehler.leseRunden < s.ab) { return false; }
        return true;
    }
    function bereit(s) { try { return !s.bereit || !!s.bereit(); } catch (e) { return false; } }
    function lesespiele() {
        return liste.filter(function (s) { return (s.art === 'lesen' || s.art === 'schreiben') && !s.boss && offen(s) && bereit(s); });
    }
    function spassspiele() { return liste.filter(function (s) { return s.art === 'spass'; }); }
    function merkeStart(id) {
        var S = LB.stand;
        S.spielZuletzt = S.spielZuletzt || {}; S.spielZuletzt[id] = LB.jetzt();
        S.spielOft = S.spielOft || {}; S.spielOft[id] = (S.spielOft[id] || 0) + 1;
    }

    /* ---------- Lese-Runde ---------- */
    var PANNEN = [
        { z: ['🧦', '🧦', '🧦'], ton: 'puff', t: 'Nur alte Socken!' }, { z: ['💨', '💨', '💨'], ton: 'puff', t: 'Nur heiße Luft!' },
        { z: ['🐸', '🐸'], ton: 'troete', t: 'Ein Frosch!' }, { z: ['🎺'], ton: 'troete', t: 'Tröööt!' },
        { z: ['🕸️', '🕷️'], ton: 'puff', t: 'Nur Spinnweben!' }, { z: ['🍌', '🍌'], ton: 'panne', t: 'Bananenschalen!' },
        { z: ['🫧', '🫧', '🫧'], ton: 'puff', t: 'Seifenblasen!' }, { z: ['🧀'], ton: 'panne', t: 'Stinkekäse!' }
    ];

    /* opt = { spiel, neu(): naechsten Lesemoment aufbauen, intro: Satz von Piko beim ersten Mal, n: Lesemomente (sonst Einstellung) } */
    function rundeNeu(B, opt) {
        var S = LB.stand, R = { n: opt.n || S.einstellungen.runde, nr: 0, selbst: 0, teile: [] };
        var tot = false, timer = [], start = LB.jetzt(), sp = hol(opt.spiel);
        merkeStart(opt.spiel);
        B.innerHTML = '<div class="rd rd-' + opt.spiel + '"><div class="rd-oben"><button class="rund rd-raus" aria-label="Zurück">✕</button>' +
            '<div class="rd-rob">' + LB.robot.svg(S.robot, { klasse: 'rb-idle' }) + '</div><div class="rd-mitte"></div>' +
            '<button class="rund rd-ohr" aria-label="Noch einmal hören">👂</button><div class="rd-fort"></div></div>' +
            '<div class="rd-feld"></div></div>';
        R.feld = LB.q('.rd-feld', B); R.mitte = LB.q('.rd-mitte', B); R.rob = LB.q('.rd-rob', B);
        var fort = LB.q('.rd-fort', B);

        /* Anleitung und Warten: Das Spiel meldet je Lesemoment die Aufgabe und den Satz, der sagt, was zu tun ist (nie die Loesung).
           Ohr-Knopf = noch einmal hoeren. Passiert lange nichts, wiederholt Piko den Satz von selbst; passiert sehr lange nichts,
           kommt die Hilfe des Spiels (opt.hilfe). Beides steht in der Auswertung. Zeiten im Elternbereich einstellbar. */
        var aktuell = null, anleitung = opt.anleitung || '', ruhe = LB.jetzt(), wiederholt = 0, geholfen = false;
        R.aufgabe = function (a, text) { aktuell = a; if (text) { anleitung = text; } ruhe = LB.jetzt(); wiederholt = 0; geholfen = false; };
        R.sage = function (auto) {
            if (!anleitung) { return; }
            LB.fx.sag(anleitung, { dauer: 3600 });
            LB.speicher.ereignis('anleitung', { spiel: opt.spiel, auto: !!auto, stufe: aktuell ? aktuell.stufe : null, item: aktuell ? aktuell.item : null });
        };
        var beruehrt = false;
        B.addEventListener('pointerdown', function () { ruhe = LB.jetzt(); beruehrt = true; }, true);
        LB.q('.rd-ohr', B).addEventListener('click', function () { if (!tot) { LB.ton.spiel('klick'); R.sage(false); } });
        var wache = setInterval(function () {
            if (tot || document.hidden) { ruhe = LB.jetzt(); return; }
            var E = S.einstellungen, still = (LB.jetzt() - ruhe) / 1000;
            if (!aktuell) { ruhe = LB.jetzt(); return; }
            if (E.hilfeNach && still >= E.hilfeNach && !geholfen && aktuell && !aktuell.hilfe && opt.hilfe) {
                geholfen = true; aktuell.hilfe = true;
                LB.speicher.ereignis('hilfe', { spiel: opt.spiel, item: aktuell.item, stufe: aktuell.stufe, grund: 'wartezeit', sek: Math.round(still) });
                opt.hilfe(aktuell, R);
            } else if (E.wiederholNach && still >= E.wiederholNach * (wiederholt + 1) && wiederholt < 2 && !geholfen) {
                wiederholt += 1; R.sage(true);
            }
        }, 1000);
        function malFort() { var s = '', i; for (i = 0; i < R.n; i++) { s += '<i class="' + (i < R.nr ? 'voll' : '') + '"></i>'; } fort.innerHTML = s; }
        R.tot = function () { return tot; };
        R.spaeter = function (fn, ms) { timer.push(setTimeout(function () { if (!tot) { fn(); } }, ms)); };
        R.pose = function (klasse) { if (R.rob.firstChild) { R.rob.firstChild.setAttribute('class', 'rb ' + klasse); } };
        /* Ein Griff / eine Eingabe: schreibt den Versuch mit, liefert true bei richtig */
        R.versuch = function (a, index) { return LB.lernen.versuch(a, index); };
        /* Falsch: harmlose Panne (kostet Zeit). Liefert true, wenn jetzt Hilfe faellig ist (ab dem zweiten Fehlgriff, einmal je Lesemoment). */
        /* zeichen: eigene Funken-Zeichen (Liste) oder false = keine; ohne Angabe die Zeichen der Zufallspanne */
        R.fehl = function (a, el, text, zeichen) {
            var p = LB.wahl(PANNEN);
            LB.ton.spiel(p.ton); if (el) { if (zeichen !== false) { LB.fx.funkenAn(el, zeichen || p.z, 9); } LB.fx.ruettel(el); }
            LB.fx.sag(text || p.t, { dauer: 2200 });
            if (a.versuche >= 2 && !a.hilfe) {
                a.hilfe = true; geholfen = true;
                LB.speicher.ereignis('hilfe', { spiel: a.spiel, item: a.item, stufe: a.stufe, grund: 'fehlgriffe' });
                return true;
            }
            return false;
        };
        /* Lesemoment geloest: Lob, Zelle fuer den Bauplan, weiter zum naechsten oder zum Ende. opt2.zeichen = eigene Funken */
        R.geschafft = function (a, el, opt2) {
            var war = LB.lernen.geschafft(a), teil;
            aktuell = null;                       /* geloest: bis zum naechsten Lesemoment keine Wiederholung, keine Hilfe */
            if (war) { R.selbst += 1; }
            LB.ton.spiel('gut');
            if (el) { LB.fx.funkenAn(el, (opt2 && opt2.zeichen) || null, 12); }
            R.pose('rb-jubel');
            LB.fx.sag((opt2 && opt2.lob) || LB.ton.lob(war ? 'selbst' : 'hilfe'), { dauer: 1300, sprich: !LB.ton.eigenesLob || !LB.ton.eigenesLob(war ? 'selbst' : 'hilfe') });
            teil = LB.belohnung.schritt(); LB.ton.spiel('zelle');
            if (teil) { R.teile.push(teil); }
            R.nr += 1; malFort();
            R.spaeter(function () { R.pose('rb-idle'); if (R.nr >= R.n) { R.ende(); } else { opt.neu(R); } }, (opt2 && opt2.pause) || 1500);
            return war;
        };
        var nachEnde = null;
        R.ende = function () {
            if (tot) { return; }
            tot = true; timer.forEach(clearTimeout); clearInterval(wache); kopfAus();
            var neuStufe = LB.lernen.rundeEnde(opt.spiel);
            LB.belohnung.leseRundeFertig();
            LB.heute.rundeFertig();                 /* zaehlt fuer den Feierabend */
            LB.speicher.ereignis('runde', { spiel: opt.spiel, art: sp ? sp.art : 'lesen', n: R.nr, selbst: R.selbst, ms: LB.jetzt() - start, abbruch: false, teile: R.teile.length, stufeNeu: neuStufe });
            if (LB.kampagne) { LB.kampagne.rundeFertig(opt.spiel); }
            LB.melde('runde', { spiel: opt.spiel, n: R.nr, selbst: R.selbst });
            LB.speicher.sichern(true);
            nachEnde = abschluss(B, { spiel: opt.spiel, n: R.nr, selbst: R.selbst, teile: R.teile.slice() });
        };
        R.aufraeumen = function () { tot = true; timer.forEach(clearTimeout); clearInterval(wache); kopfAus(); if (nachEnde) { nachEnde(); nachEnde = null; } };
        LB.q('.rd-raus', B).addEventListener('click', function () {
            if (tot) { return; }
            clearInterval(wache);
            LB.speicher.ereignis('runde', { spiel: opt.spiel, art: sp ? sp.art : 'lesen', n: R.nr, selbst: R.selbst, ms: LB.jetzt() - start, abbruch: true, teile: R.teile.length });
            tot = true; timer.forEach(clearTimeout); LB.app.weiter();
        });
        /* Kopfzeile ausmessen: Pikos Blase sitzt in jedem Lese-Spiel direkt unter ihr (app.css liest --rd-unten) */
        var kopf = LB.q('.rd-oben', B), kopfWacht = null;
        function kopfMass() {
            var r = kopf.getBoundingClientRect();
            if (r.height) { document.documentElement.style.setProperty('--rd-unten', Math.round(r.bottom) + 'px'); }
        }
        function kopfAus() { window.removeEventListener('resize', kopfMass); if (kopfWacht) { kopfWacht.disconnect(); kopfWacht = null; } }
        window.addEventListener('resize', kopfMass);
        if (window.ResizeObserver) { kopfWacht = new ResizeObserver(kopfMass); kopfWacht.observe(kopf); }
        kopfMass();
        malFort();
        /* Beginn der Runde. Hat die Geschichte einen Satz fuer diese Runde (LB.kampagne.spruch(), etwa jede zweite), sagt Piko erst
           den und danach – nach 3,5 s – was zu tun ist; die Kampagne schweigt dann von selbst. Beim allerersten Mal in einem Spiel
           geht dessen eigene Einleitung vor. Hat das Kind in der Zwischenzeit schon getippt, kommt die spaete Ansage nicht mehr dazwischen
           (das Ohr sagt sie jederzeit). Die Uhren fuer Wiederholen und Hilfe laufen erst, wenn die Ansage vorbei ist (ab): Denkzeit ist
           die Zeit, in der niemand redet. */
        R.start = function () {
            var satz = '', intro = opt.intro || '', schon = !!S.gesehen[opt.spiel], neu = intro, wer;
            function ab() { ruhe = LB.jetzt() + 3000; }
            opt.neu(R);
            try { satz = (LB.kampagne && LB.kampagne.spruch && LB.kampagne.spruch()) || ''; } catch (e) { satz = ''; }
            /* Treibt inzwischen ein anderer Gauner sein Unwesen (Kapitel 2, 3), gilt die Einleitung ihm; wer das Spiel schon kennt, hoert davon nur den ersten Satz */
            if (intro && !opt.fest && LB.figur && LB.figur.text) { neu = LB.figur.text(intro); }
            if (neu !== intro) {
                wer = opt.spiel + '-' + LB.kampagne.gauner();
                if (schon && !S.gesehen[wer]) { satz = /^[^.!?]*[.!?]/.exec(neu)[0]; }
                S.gesehen[wer] = 1;
            }
            if (intro && !schon) { S.gesehen[opt.spiel] = 1; R.spaeter(function () { LB.fx.sag(neu, { dauer: 4200 }); ab(); }, 500); }
            else if (satz && anleitung) {
                beruehrt = false;
                R.spaeter(function () { LB.fx.sag(satz, { dauer: 3200 }); }, 500);
                R.spaeter(function () { if (!beruehrt && R.nr === 0) { LB.fx.sag(anleitung, { dauer: 3200 }); ab(); } }, 4000);
            }
            else if (satz) { R.spaeter(function () { LB.fx.sag(satz, { dauer: 3200 }); }, 500); }
            else if (anleitung) { R.spaeter(function () { LB.fx.sag(anleitung, { dauer: 3200 }); ab(); }, 500); }   /* jede Runde beginnt mit der Ansage */
        };
        return R;
    }

    /* ---------- Spass-Spiel ---------- */
    /* opt = { spiel, dauer: Sekunden (0 = ohne Ende, mit Fertig-Knopf), ziel: Punkte fuer die Kapsel (0 = keine Kapsel), tipp: Text vor dem Start,
               sofort: laeuft ohne ersten Tipp los } */
    function spassNeu(B, opt) {
        var F = { punkte: 0, rempler: 0, zeit: 0, extra: {} }, tot = false, raf = 0, letzte = 0, laeuft = !!opt.sofort, fn = null, weg = [];
        merkeStart(opt.spiel);
        B.innerHTML = '<div class="sp sp-' + opt.spiel + '"><div class="sp-feld"></div><div class="sp-hud"><button class="rund sp-raus" aria-label="Zurück">✕</button>' +
            '<div class="sp-punkte">' + (opt.zeichen || '🔩') + ' <b>0</b></div>' +
            (opt.ziel ? '<div class="sp-kapsel"><i></i><span>📦</span></div>' : '<div class="sp-luecke"></div>') +
            (opt.dauer ? '<div class="sp-zeit"><i></i></div>' : '<button class="knopf klein sp-fertig"><span class="ic">✔</span><span class="wort">Fertig</span></button>') + '</div>' +
            (opt.tipp ? '<div class="sp-tipp">' + LB.esc(opt.tipp) + '</div>' : '') + '</div>';
        var wurzel = LB.q('.sp', B), punkteEl = LB.q('.sp-punkte b', B), kap = LB.q('.sp-kapsel i', B), zeitEl = LB.q('.sp-zeit i', B), tipp = LB.q('.sp-tipp', B);
        F.feld = LB.q('.sp-feld', B); F.wurzel = wurzel;
        F.tot = function () { return tot; };
        F.laeuft = function () { return laeuft && !tot; };
        F.punkt = function (n) { F.punkte += (n == null ? 1 : n); punkteEl.textContent = F.punkte; if (kap) { kap.style.width = Math.min(100, F.punkte / opt.ziel * 100) + '%'; } };
        F.bumm = function () { F.rempler += 1; LB.ton.spiel('bumm'); LB.fx.ruettel(wurzel); };
        /* Horcher, die beim Verlassen wieder entfernt werden: F.horche(window, 'keydown', fn) */
        F.horche = function (ziel, typ, h, o) { ziel.addEventListener(typ, h, o); weg.push(function () { ziel.removeEventListener(typ, h, o); }); };
        F.los = function () { if (!laeuft) { laeuft = true; LB.ton.audio(); if (tipp) { tipp.remove(); tipp = null; } } };
        /* Spielschleife: schritt(dt in Sekunden) laeuft, sobald das Kind das erste Mal tippt; mal() immer */
        F.schleife = function (schritt, mal) {
            fn = function (jetzt) {
                if (tot) { return; }
                var dt = Math.min(0.05, (jetzt - (letzte || jetzt)) / 1000); letzte = jetzt;
                if (laeuft) { F.zeit += dt; schritt(dt); }
                if (mal) { mal(); }
                if (zeitEl) { zeitEl.style.width = Math.max(0, 100 - F.zeit / opt.dauer * 100) + '%'; }
                if (opt.dauer && F.zeit >= opt.dauer) { return F.ende(false); }
                raf = requestAnimationFrame(fn);
            };
            raf = requestAnimationFrame(fn);
        };
        F.ende = function (abbruch) {
            if (tot) { return; }
            tot = true; cancelAnimationFrame(raf);
            var geschafft = !abbruch && opt.ziel && F.punkte >= opt.ziel, teil = geschafft ? LB.belohnung.kapsel(opt.spiel) : null, d = {
                spiel: opt.spiel, ms: Math.round(F.zeit * 1000), punkte: F.punkte, rempler: F.rempler, kapsel: !!teil, abbruch: !!abbruch, ziel: opt.ziel || 0
            }, k;
            for (k in F.extra) { d[k] = F.extra[k]; }
            LB.stand.schrauben += F.punkte;
            LB.speicher.ereignis('spass', d); LB.speicher.sichern(true);
            if (abbruch || !opt.dauer) { return LB.app.weiter(); }
            LB.ton.spiel(geschafft ? 'jubel' : 'akku'); if (geschafft) { LB.fx.konfetti(); }
            var o = LB.el('div', { class: 'sp-ende' }, '<h2>' + (opt.zeichen || '🔩') + ' ' + F.punkte + '</h2><p>' +
                (opt.ziel ? (geschafft ? (teil ? 'Kapsel verdient!' : (LB.belohnung.kapselWartet() ? 'Kapsel verdient! Sie geht nach einem Einsatz auf.' : 'Ziel geschafft!')) : 'Noch ' + (opt.ziel - F.punkte) + ' bis zur Kapsel.') : 'Geschafft!') +
                '</p><button class="knopf los"><span class="ic">▶</span><span class="wort">Weiter</span></button>');
            wurzel.appendChild(o);
            o.querySelector('button').addEventListener('click', function () { LB.ton.spiel('klick'); LB.app.weiter(); });
        };
        F.aufraeumen = function () { tot = true; cancelAnimationFrame(raf); weg.forEach(function (w) { w(); }); };
        LB.q('.sp-raus', B).addEventListener('click', function () { F.ende(true); });
        var fertig = LB.q('.sp-fertig', B); if (fertig) { fertig.addEventListener('click', function () { F.ende(false); }); }
        F.feld.addEventListener('pointerdown', function () { F.los(); });
        return F;
    }

    /* ---------- Abschluss nach einer Lese-Runde: EIN Bildschirm ---------- */
    /* Zeigt alles auf einmal: jubelnder Roboter, Akku, neue Teile als Karten (Tippen = sofort anbauen), die Karten der
       Zusatzmodule (LB.app.abschlussKarte) und – nur wenn gerade kein Bauplan laeuft – die drei Bauplaene zur Wahl.
       Ein Knopf "Weiter" ([data-w]) fuehrt immer sofort weiter zum Hangar; 'teil' und 'wahl' erscheinen danach nicht mehr.
       info = { spiel, n, selbst, teile: [in dieser Runde fertig gebaute Teile] }. Liefert eine Aufraeum-Funktion.
       Karte eines Moduls: fn(info) → { html, klick(element)?, rang? }. html kommt in eine helle Karte (etwa 150 × 160 px,
       dunkle Schrift; ueblich: <span class="eg-bild">Bild</span><span class="wort">Name</span>). Mit klick ist die Karte ein
       Knopf; klick(element) laeuft beim Tippen, danach zeichnet der Rahmen den Roboter neu. Hoeherer rang steht weiter vorn. */
    function abschluss(B, info) {
        var S = LB.stand, Rb = LB.robot, uhren = [], gezeigt = [], vorher = {}, akku = '', i, eigene = [], wurzel;
        function spaeter(fn, ms) { uhren.push(setTimeout(fn, ms)); }
        /* erst die Module fragen: eine Karte darf eine Zelle schenken, und die kann ein Teil fertig machen */
        LB.app.abschlussKarten().forEach(function (fn) {
            var k = null;
            try { k = fn(info || {}); } catch (e) { LB.fehler.push('Abschluss-Karte: ' + (e && e.message)); }
            if (k && k.html) { eigene.push(k); }
        });
        eigene.sort(function (a, b) { return (b.rang || 0) - (a.rang || 0); });
        for (i = 0; i < S.einstellungen.akkuMax; i++) { akku += '<i class="' + (i < S.akku ? 'voll' : '') + '"></i>'; }
        B.innerHTML = '<div class="ergebnis"><div class="strahlen"></div><h2>' + LB.esc(LB.ton.lob('ende')) + '</h2>' +
            '<div class="eg-haupt"><div class="eg-links"><div class="eg-rob"></div>' +
            '<div class="eg-zeile"><div class="akku gross">' + akku + '</div><span class="plus">Akku geladen</span></div></div>' +
            '<div class="eg-seite"><div class="eg-karten"></div><div class="eg-plan"></div></div></div>' +
            '<button class="knopf los" data-w="1"><span class="ic">▶</span><span class="wort">Weiter</span></button></div>';
        var rob = LB.q('.eg-rob', B), kartenBox = LB.q('.eg-karten', B), planBox = LB.q('.eg-plan', B);
        wurzel = LB.q('.ergebnis', B);
        function malRobot() { rob.innerHTML = Rb.svg(S.robot, { klasse: 'rb-jubel' }); }
        function teilKarte(id) {
            var t = Rb.teil(id), frei = LB.belohnung.schaltetFrei(id), k;
            if (!t || gezeigt.indexOf(id) >= 0) { return; }
            gezeigt.push(id);
            k = LB.el('button', { class: 'eg-karte eg-teil rb-einbau', 'data-teil': id, 'aria-label': t.n },
                '<span class="eg-bild">' + Rb.bild(id, S.robot.farben) + '</span><span class="wort">' + LB.esc(t.n) + '</span>' +
                (frei ? '<span class="frei">' + frei.bild + ' ' + LB.esc(frei.n) + '</span>' : '') + '<span class="neu">Neu</span>');
            kartenBox.insertBefore(k, kartenBox.firstChild);
        }
        function malPlan() {
            var b = S.bauplan, t, z = '', j, ang;
            wurzel.classList.remove('offen');
            if (b && Rb.teil(b.id)) {       /* der laufende Bauplan mit seinen Zellen */
                t = Rb.teil(b.id);
                for (j = 0; j < b.bedarf; j++) { z += '<i class="' + (j < b.fort ? 'voll' : '') + '"></i>'; }
                planBox.innerHTML = '<div class="eg-bau"><div class="plan-bild">' + Rb.bild(b.id, S.robot.farben) + '</div><div class="plan-text"><b>' +
                    LB.esc(t.n) + '</b><div class="zellen">' + z + '</div></div></div>';
                return;
            }
            ang = LB.belohnung.fehlend().length ? LB.belohnung.angebot() : [];
            if (!ang.length) { planBox.innerHTML = ''; return; }
            wurzel.classList.add('offen');      /* Wahl steht aus: die Bauplaene leuchten, "Weiter" tritt zurueck (geht aber) */
            planBox.innerHTML = '<h3>Was bauen wir?</h3><div class="eg-wahl">' + ang.map(function (id) {
                var x = Rb.teil(id), frei = LB.belohnung.schaltetFrei(id);
                return '<button class="wahlkarte" data-plan="' + id + '">' + Rb.bild(id, S.robot.farben) + '<span class="wort">' + LB.esc(x.n) + '</span>' +
                    '<span class="ort">' + Rb.PLATZ[x.platz].n + '</span>' + (frei ? '<span class="frei">' + frei.bild + ' ' + LB.esc(frei.n) + '</span>' : '') + '</button>';
            }).join('') + '</div>';
        }
        eigene.forEach(function (k) {
            var el = LB.el(k.klick ? 'button' : 'div', { class: 'eg-karte eg-eigen' }, k.html);
            if (k.klick) { el.addEventListener('click', function () { try { k.klick(el); } catch (e) { LB.fehler.push('Abschluss-Karte: ' + (e && e.message)); } malRobot(); LB.speicher.sichern(); }); }
            kartenBox.appendChild(el);
        });
        (S.zeigen || []).slice().reverse().forEach(teilKarte);
        malRobot(); malPlan();

        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'), id, t, P;
            if (!k || !B.contains(k)) { return; }
            if (k.dataset.teil) {           /* neues Teil: Tippen baut es an, noch ein Tipp nimmt es wieder ab */
                id = k.dataset.teil; t = Rb.teil(id); P = Rb.PLATZ[t.platz];
                if (k.classList.contains('an')) {
                    S.robot.teile[t.platz] = vorher[id]; k.classList.remove('an'); LB.ton.spiel('klick');
                } else {
                    vorher[id] = JSON.parse(JSON.stringify(S.robot.teile[t.platz]));
                    S.robot.teile[t.platz] = P.seiten ? [id, id] : id;
                    S.neu = (S.neu || []).filter(function (x) { return x !== id; });
                    LB.speicher.ereignis('umbau', { platz: t.platz, teil: id, stil: t.st, serie: t.se, sofort: true });
                    k.classList.add('an'); LB.ton.spiel('einrasten'); LB.fx.funkenAn(rob, ['✨', '⚡', '🔩'], 10);
                }
                malRobot(); LB.speicher.sichern();
                return;
            }
            if (k.dataset.plan) {           /* Bauplan gewaehlt: angesparte Zellen fliessen gleich hinein (das kann ein Teil fertig machen) */
                LB.ton.spiel('einrasten'); LB.fx.funkenAn(k);
                LB.belohnung.waehle(k.dataset.plan);
                (S.zeigen || []).forEach(teilKarte);
                malPlan();
                return;
            }
            if (k.dataset.w) {
                LB.ton.spiel('klick');
                /* "Weiter" fuehrt immer weiter (darauf verlassen sich die Spiele). Wer keinen Bauplan gewaehlt hat, findet im Hangar "Neues Teil". */
                S.zeigen = (S.zeigen || []).filter(function (x) { return gezeigt.indexOf(x) < 0; });      /* hier schon vorgestellt */
                LB.speicher.sichern();
                LB.app.weiter({ ohneWahl: true });
            }
        });

        LB.ton.spiel('jubel'); LB.fx.konfetti();
        LB.ton.sprich('Mission geschafft!'); LB.ton.spiel('akku');
        if (gezeigt.length) { spaeter(function () { LB.ton.spiel('kapsel'); LB.ton.sprich('Neues Teil! Tipp es an.'); }, 1500); }
        else if (LB.q('[data-plan]', planBox)) { spaeter(function () { LB.ton.sprich('Was bauen wir? Such dir ein Teil aus!'); }, 1800); }
        return function () { uhren.forEach(clearTimeout); };
    }
    /* Der Abschluss-Bildschirm allein (fuer Bilder und Tests): schirm=ergebnis, id=teil | wahl | beides */
    LB.app.registriere('ergebnis', function (B, d) {
        var S = LB.stand, frei;
        if (d && d.test && /teil|beides/.test(d.id || '')) {
            frei = S.bauplan ? S.bauplan.id : LB.belohnung.fehlend()[0];
            if (frei && !LB.belohnung.hat(frei)) { S.besitz.push(frei); S.zeigen = (S.zeigen || []).concat([frei]); S.bauplan = null; }
        }
        if (d && d.test && /wahl|beides/.test(d.id || '')) { S.bauplan = null; }
        return abschluss(B, { spiel: (d && d.spiel) || '', n: 0, selbst: 0, teile: (S.zeigen || []).slice(), probe: true });
    });

    /* ---------- Auswahl: welche Mission? ---------- */
    LB.app.registriere('mission', function (B) {
        var S = LB.stand, alle = lesespiele(), zuletzt = S.spielZuletzt || {}, wahl;
        if (LB.heute.muede()) { return LB.app.zeige('hangar'); }        /* Feierabend: der Roboter schlaeft bis morgen */
        if (LB.kampagne && LB.kampagne.torOffen()) { return LB.app.zeige('karte'); }
        if (!alle.length) { return LB.app.zeige('kran'); }           /* zeigt dort den Hinweis fuer die Eltern */
        if (alle.length === 1) { return LB.app.zeige(alle[0].id); }
        /* drei Vorschlaege: neue zuerst, dann am laengsten nicht gespielt */
        alle.sort(function (a, b) { return (zuletzt[a.id] || 0) - (zuletzt[b.id] || 0); });
        wahl = alle.slice(0, 3);
        B.innerHTML = '<div class="wahl"><h2>Welcher Einsatz?</h2><div class="wahl-reihe">' + wahl.map(function (s) {
            return '<button class="wahlkarte spielkarte" data-id="' + s.id + '"><span class="riesig">' + s.bild + '</span><span class="wort">' + LB.esc(s.n) + '</span>' +
                (!zuletzt[s.id] ? '<span class="neu">Neu</span>' : '') + '</button>';
        }).join('') + '</div><button class="rund wahl-raus" aria-label="Zurück">✕</button></div>';
        B.addEventListener('click', function (e) {
            if (e.target.closest('.wahl-raus')) { return LB.app.zeige('hangar'); }
            var k = e.target.closest('.spielkarte'); if (!k) { return; }
            LB.ton.spiel('klick'); LB.app.zeige(k.dataset.id);
        });
    });

    /* ---------- Auswahl: Spass-Spiele ---------- */
    LB.app.registriere('spielhalle', function (B) {
        var S = LB.stand, alle = spassspiele(), akku = '', i;
        for (i = 0; i < S.einstellungen.akkuMax; i++) { akku += '<i class="' + (i < S.akku ? 'voll' : '') + '"></i>'; }
        B.innerHTML = '<div class="halle"><div class="halle-oben"><button class="rund halle-raus" aria-label="Zurück">✕</button><h2>Spielhalle</h2><div class="akku">' + akku + '</div></div>' +
            '<div class="halle-gitter">' + alle.map(function (s) {
                var auf = offen(s), t = s.braucht ? LB.robot.teil(s.braucht) : null;
                if (!auf) {
                    return '<button class="hallenkarte zu" data-zu="' + s.id + '"><span class="riesig">🔒</span><span class="wort">' + LB.esc(s.n) + '</span>' +
                        (t ? '<span class="braucht">' + LB.robot.bild(s.braucht, S.robot.farben) + '</span>' : '') + '</button>';
                }
                return '<button class="hallenkarte' + (s.frei || S.akku > 0 ? '' : ' leer') + '" data-id="' + s.id + '"><span class="riesig">' + s.bild + '</span><span class="wort">' +
                    LB.esc(s.n) + '</span>' + (s.frei ? '' : '<span class="preis">🔋</span>') + '</button>';
            }).join('') + '</div></div>';
        B.addEventListener('click', function (e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.classList.contains('halle-raus')) { LB.ton.spiel('klick'); return LB.app.zeige('hangar'); }
            if (k.dataset.zu) {
                var s = hol(k.dataset.zu), t = s.braucht ? LB.robot.teil(s.braucht) : null;
                LB.fx.ruettel(k); LB.ton.spiel('ziel');
                return LB.fx.sag(t ? 'Dafür brauchst du: | ' + t.n : 'Das kommt später!');
            }
            if (k.dataset.id) {
                var sp = hol(k.dataset.id);
                if (!sp.frei && !LB.belohnung.akkuNehmen()) { LB.fx.ruettel(k); LB.ton.spiel('panne'); return LB.fx.sag('Der Akku ist leer. Erst ein Einsatz!'); }
                LB.ton.spiel('klick'); return LB.app.zeige(sp.id);
            }
        });
    });

    LB.spiele = { reg: reg, hol: hol, alle: function () { return liste; }, offen: offen, bereit: bereit, lesespiele: lesespiele, spassspiele: spassspiele };
    LB.runde = { neu: rundeNeu, PANNEN: PANNEN, abschluss: abschluss };
    LB.spass = { neu: spassNeu };
})();
