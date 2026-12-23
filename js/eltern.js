/* Elternbereich: Buchstaben freigeben, Einstellungen, Auswertung, Kinder (Profile, Besuch), Sicherung. Alles wird im Spielstand gespeichert.
   LB.app.zeige('eltern', { reiter: 'kinder' }) oeffnet nach der Rechenfrage gleich diesen Reiter.
   Die Rechenfrage ist nur eine Bedienhuerde fuer das Kind, kein Schutz. */
(function () {
    'use strict';
    var LB = window.LB;

    /* Weitere Reiter melden andere Dateien an: LB.eltern.reiter({ id, n, mal(inhaltElement, neuMalen) }) */
    var zusatz = [];
    LB.eltern = { reiter: function (r) { zusatz.push(r); } };

    LB.app.registriere('eltern', function (B, daten) {
        var S = LB.stand, reiter = daten.erst ? 'buchstaben' : (daten.reiter || 'auswertung'), fokusModus = false, zeitraum = 365;

        function tor() {
            var a = 6 + LB.ganz(4), b = 6 + LB.ganz(4);
            B.innerHTML = '<div class="el-tor"><h2>Für Eltern</h2><p>Was ist ' + a + ' × ' + b + '?</p>' +
                '<input type="number" inputmode="numeric" class="el-zahl" autocomplete="off"><div class="reihe">' +
                '<button class="el-knopf" data-ab="1">Zurück</button><button class="el-knopf haupt" data-ok="1">Weiter</button></div></div>';
            var ein = LB.q('.el-zahl', B);
            function pruef() { if (parseInt(ein.value, 10) === a * b) { rahmen(); } else { ein.value = ''; LB.fx.ruettel(ein); } }
            B.onclick = function (e) {
                if (e.target.closest('[data-ok]')) { pruef(); }
                if (e.target.closest('[data-ab]')) { LB.app.zeige('hangar'); }
            };
            ein.onkeydown = function (e) { if (e.key === 'Enter') { pruef(); } };
        }

        function rahmen() {
            B.onclick = null;
            B.innerHTML = '<div class="eltern"><div class="el-kopf"><b>Elternbereich</b><div class="el-reiter">' +
                [['buchstaben', 'Buchstaben'], ['einstellungen', 'Einstellungen'], ['auswertung', 'Auswertung']].concat(zusatz.map(function (z) { return [z.id, z.n]; })).concat([['kinder', 'Kinder'], ['sicherung', 'Sicherung']]).map(function (r) {
                    return '<button data-reiter="' + r[0] + '">' + r[1] + '</button>';
                }).join('') + '</div><button class="el-knopf haupt" data-fertig="1">' + (daten.erst ? 'Fertig – zum Spiel' : 'Zurück zum Spiel') + '</button></div>' +
                '<div class="el-leiste"></div><div class="el-inhalt"></div></div>';
            B.addEventListener('click', klick);
            B.addEventListener('change', aenderung);
            B.addEventListener('input', function (e) { if (e.target.dataset.laut) { lautSetzen(e.target, false); } });
            mal();
        }
        function inhalt() { return LB.q('.el-inhalt', B); }
        /* Zeile unter dem Kopf: was Eltern gerade wissen muessen (Besuch spielt, Roboter schlaeft, neue Fassung) */
        function malLeiste() {
            var s = '', h = LB.heute.stand();
            if (LB.speicher.gast()) { s += '<div class="el-hinweis besuch"><b>Besuch spielt.</b> Nichts wird gespeichert, die Auswertung des Kindes bleibt unberührt. <button class="el-knopf" data-gastende="1">Besuch beenden</button></div>'; }
            if (LB.heute.muede()) { s += '<div class="el-hinweis"><b>Feierabend:</b> ' + h.runden + ' Lese-Runden heute, der Roboter schläft bis morgen. <button class="el-knopf" data-wecken="1">Heute weiterspielen</button></div>'; }
            if (LB.app.neueFassung()) { s += '<div class="el-hinweis fassung"><b>Neue Fassung geladen</b> – beim nächsten Start dabei.</div>'; }
            LB.q('.el-leiste', B).innerHTML = s;
        }
        function mal() {
            LB.qa('.el-reiter button', B).forEach(function (b) { b.classList.toggle('an', b.dataset.reiter === reiter); });
            malLeiste();
            var eigen = zusatz.filter(function (z) { return z.id === reiter; })[0];
            if (eigen) { inhalt().innerHTML = ''; return eigen.mal(inhalt(), mal); }
            ({ buchstaben: malBuchstaben, einstellungen: malEinstellungen, auswertung: malAuswertung, kinder: malKinder, sicherung: malSicherung })[reiter]();
        }
        function zeichenName(z) { var lang = LB.inhalt.NAME[z]; return lang ? lang : (z.length === 1 && z !== 'ß' ? z.toUpperCase() + ' ' + z : z); }
        /* Vorschlag aus lernen.js (falls vorhanden): welche noch nicht freigegebenen Zeichen die meisten neuen Wörter bringen */
        function vorschlagHtml() {
            var v = [];
            if (!LB.lernen.vorschlag) { return ''; }
            try { v = LB.lernen.vorschlag() || []; } catch (e) { v = []; }
            v = v.filter(function (x) { return x && x.zeichen && S.grapheme.bekannt.indexOf(x.zeichen) < 0; }).slice(0, 6);
            return '<div class="el-kasten el-vorschlag"><b>Welche Buchstaben bringen am meisten?</b> ' +
                (v.length ? '<span class="el-klein">Antippen gibt das Zeichen frei.</span><div class="reihe">' + v.map(function (x) {
                    return '<button class="el-knopf" data-vorschlag="' + LB.esc(x.zeichen) + '"><b>' + LB.esc(zeichenName(x.zeichen)) + '</b> · ' +
                        (x.neueWoerter > 0 ? '+' : '') + (x.neueWoerter || 0) + ' ' + (x.neueWoerter === 1 ? 'Wort' : 'Wörter') +
                        (Array.isArray(x.beispiele) && x.beispiele.length ? ' <span class="el-klein">(' + LB.esc(x.beispiele.slice(0, 3).join(', ')) + ')</span>' : '') + '</button>';
                }).join('') + '</div>' : 'Im Moment kein Vorschlag.') +
                '<span class="el-klein">Maßgeblich bleibt die Fibel: nur freigeben, was in der Schule schon dran war.</span></div>';
        }

        /* ---------- Buchstaben ---------- */
        function malBuchstaben() {
            var bek = {}, w, sil, m;
            S.grapheme.bekannt.forEach(function (g) { bek[g] = 1; });
            w = LB.inhalt.woerter(S.grapheme.bekannt); sil = LB.inhalt.silben(S.grapheme.bekannt); m = LB.lernen.moeglich('kran');
            inhalt().innerHTML =
                (daten.erst ? '<p class="el-info"><b>Einmal einrichten:</b> Welche Buchstaben sind sicher bekannt? Maßgeblich ist die Fibel. Das lässt sich jederzeit hier ändern und wird im Spielstand gespeichert.</p>' : '') +
                '<p>Das Spiel zeigt nur Texte, die sich aus den markierten Zeichen bilden lassen. Groß- und Kleinbuchstabe gelten zusammen.</p>' +
                (LB.check && !daten.erst ? LB.check.elternHtml() : '') +
                '<div class="reihe"><button class="el-knopf" data-alle="1">Alle</button><button class="el-knopf" data-keine="1">Keine</button>' +
                '<button class="el-knopf' + (fokusModus ? ' haupt' : '') + '" data-fokus="1">' + (fokusModus ? 'Fokus wählen: an' : 'Fokus wählen') + '</button></div>' +
                '<p class="el-klein">Fokus = Zeichen, die besonders oft drankommen sollen (mit ★). „Fokus wählen“ einschalten und bekannte Zeichen antippen. Schwache Zeichen stehen in der Auswertung unter „Lernstand“.</p>' +
                '<label class="el-zeile"><span><b>Zuletzt in der Schule dran</b><br><span class="el-klein">Gibt alles bis zu diesem Zeichen frei (Reihenfolge wie in „Flex und Flora 1“). Weggenommen wird nichts.</span></span>' +
                '<select data-bis="1"><option value="">bitte wählen …</option>' + LB.inhalt.HEFTE.map(function (h) {
                    return '<optgroup label="' + h.n + '">' + h.z.map(function (z) { return '<option value="' + z + '">bis ' + LB.esc(zeichenName(z)) + '</option>'; }).join('') + '</optgroup>';
                }).join('') + '</select></label>' +
                LB.inhalt.HEFTE.map(function (g) {
                    return '<h3>' + g.n + '</h3><div class="el-zeichen">' + g.z.map(function (z) {
                        var lang = LB.inhalt.NAME[z];
                        return '<button class="zeichen' + (bek[z] ? ' an' : '') + (lang ? ' lang' : '') + (S.grapheme.fokus.indexOf(z) >= 0 ? ' fokus' : '') + '" data-z="' + z + '">' +
                            (lang ? LB.esc(lang) : (z.length === 1 && z !== 'ß' ? z.toUpperCase() + ' ' + z : z)) + (S.grapheme.fokus.indexOf(z) >= 0 ? ' ★' : '') + '</button>';
                    }).join('') + '</div>';
                }).join('') +
                vorschlagHtml() +
                '<div class="el-kasten"><b>Damit lesbar:</b> ' + w.length + ' von ' + LB.inhalt.WOERTER.length + ' Wörtern, ' + sil.length + ' Silben.<br><b>Stufen im Spiel:</b> ' +
                (m.length ? m.map(function (x) { return LB.lernen.STUFENNAME[x]; }).join(', ') : 'noch keine – mindestens drei Buchstaben wählen') +
                '<br><b>Beispiele:</b> ' + (w.slice(0, 24).map(function (x) { return LB.esc(x.text); }).join(', ') || '–') + '</div>';
        }

        /* ---------- Einstellungen ---------- */
        function wahl(key, werte, zahl) {
            if (zahl && !werte.some(function (w) { return w[0] === S.einstellungen[key]; })) { werte = werte.concat([[S.einstellungen[key], String(S.einstellungen[key])]]); }      /* aelterer Wert: bleibt sichtbar */
            return '<select data-set="' + key + '"' + (zahl ? ' data-zahl="1"' : '') + '>' + werte.map(function (w) {
                return '<option value="' + w[0] + '"' + (String(S.einstellungen[key]) === String(w[0]) ? ' selected' : '') + '>' + w[1] + '</option>';
            }).join('') + '</select>';
        }
        function schalter(key, text) {
            return '<label class="el-zeile"><span>' + text + '</span><input type="checkbox" data-set="' + key + '"' + (S.einstellungen[key] ? ' checked' : '') + '></label>';
        }
        /* Lautstaerke: drei Regler, 0 = aus. Beim Loslassen klingt eine Probe. */
        function regler(was, text) {
            var v = LB.ton.laut(was);
            return '<label class="el-zeile el-regler"><span>' + text + '</span><input type="range" min="0" max="100" step="5" value="' + v + '" data-laut="' + was + '" aria-label="Lautstärke ' + text + '"><output>' + lautText(v) + '</output></label>';
        }
        function lautText(v) { return Number(v) ? v + ' %' : 'aus'; }
        var musikProbe = null;
        function lautSetzen(t, fertig) {
            var was = t.dataset.laut, v = parseInt(t.value, 10), E = S.einstellungen;
            E[LB.ton.REGLER[was][0]] = v; E[was] = v > 0;
            t.parentNode.querySelector('output').textContent = lautText(v);
            LB.ton.regle();
            if (was === 'musik') {          /* im Elternbereich ist es sonst still: beim Schieben laeuft ein Stueck zur Probe */
                if (musikProbe) { clearTimeout(musikProbe); } else { LB.musik.spiele('hangar'); }
                musikProbe = setTimeout(function () { musikProbe = null; if (LB.app.aktuell() === 'eltern') { LB.musik.stopp(); } }, 6000);
            }
            if (!fertig) { return; }
            if (was === 'ton') { LB.ton.spiel('gut'); }
            if (was === 'sprache') { LB.ton.sprich('Super!'); }
            LB.speicher.ereignis('einstellung', { was: LB.ton.REGLER[was][0], wert: v }); LB.speicher.sichern();
        }
        /* Stimme: alle deutschen Stimmen, die das Geraet anbietet (beste zuerst), mit Hoerprobe */
        function stimmeHtml() {
            var alle = LB.ton.stimmen(), jetzt = LB.ton.stimmeJetzt(), E = S.einstellungen;
            function auswahl(key, werte) {
                return '<select data-set="' + key + '" data-komma="1">' + werte.map(function (w) {
                    return '<option value="' + w[0] + '"' + (Number(E[key] || w[2]) === w[0] ? ' selected' : '') + '>' + w[1] + '</option>';
                }).join('') + '</select>';
            }
            return '<h3>Pikos Stimme</h3>' +
                '<label class="el-zeile"><span>Stimme</span><select data-set="stimme"><option value="">Piko, eingebaut (empfohlen)</option>' +
                (alle.length ? '<option value="geraet"' + (E.stimme === 'geraet' ? ' selected' : '') + '>Gerät, automatisch: ' + LB.esc(alle[0].name) + '</option>' : '') + alle.map(function (v) {
                    return '<option value="' + LB.esc(v.voiceURI) + '"' + (E.stimme === v.voiceURI ? ' selected' : '') + '>Gerät: ' + LB.esc(v.name) + (v.localService ? '' : ' (braucht Internet)') + '</option>';
                }).join('') + '</select></label>' +
                '<label class="el-zeile"><span>Sprechtempo</span>' + auswahl('stimmTempo', [[0.8, 'langsam', 0.95], [0.95, 'normal', 0.95], [1.1, 'flott', 0.95]]) + '</label>' +
                (E.stimme ? '<label class="el-zeile"><span>Stimmlage</span>' + auswahl('stimmHoehe', [[0.85, 'tief', 1], [1, 'natürlich', 1], [1.25, 'hell (Roboter)', 1]]) + '</label>' : '') +
                '<div class="reihe"><button class="el-knopf" data-probe="1">Probe hören</button></div>' +
                '<p class="el-klein">Pikos eingebaute Stimme ist computererzeugt (Supertonic 3, Lizenz OpenRAIL-M) und funktioniert ohne Internet. Nur frei erfundene Namen spricht das Gerät' + (jetzt ? ' (' + LB.esc(jetzt.name) + ')' : '') + '. Kein Ton? Dann ist am iPad oft der Stummmodus im Kontrollzentrum an. ' +
                'Am natürlichsten klingt echtes Lob: Reiter „Stimmen“.</p>';
        }
        function malEinstellungen() {
            inhalt().innerHTML =
                '<label class="el-zeile"><span>Name des Kindes (bleibt auf diesem Gerät, wird nie übertragen)</span><input type="text" data-name="1" maxlength="20" value="' + LB.esc(S.name) + '"></label>' +
                '<h3>Lesen</h3>' +
                '<label class="el-zeile"><span>Stufe</span>' + wahl('lesestufe', [['auto', 'automatisch (empfohlen)'], ['buchstabe', 'nur Buchstaben'], ['silbe', 'nur Silben'], ['wort', 'nur Wörter'], ['satz', 'kleine Sätze, wo es geht']]) + '</label>' +
                '<label class="el-zeile"><span>Längster Satz</span>' + wahl('satzMax', [[5, '5 Wörter'], [7, '7 Wörter'], [0, 'beliebig (auch lange Witze)']], true) + '</label>' +
                '<label class="el-zeile"><span>Lesemomente je Runde</span>' + wahl('runde', [[3, '3'], [4, '4'], [5, '5'], [6, '6'], [8, '8']], true) + '</label>' +
                '<label class="el-zeile"><span>Schriftgröße</span>' + wahl('schrift', [[0, 'kleiner'], [1, 'normal'], [2, 'größer']], true) + '</label>' +
                '<h3>Wenn lange nichts passiert</h3>' +
                '<label class="el-zeile"><span>Piko wiederholt die Anleitung nach</span>' + wahl('wiederholNach', [[0, 'nie'], [12, '12 Sekunden'], [24, '24 Sekunden'], [40, '40 Sekunden'], [60, '60 Sekunden']], true) + '</label>' +
                '<label class="el-zeile"><span>Piko zeigt die Lösung nach (wird in der Auswertung als Hilfe gezählt)</span>' + wahl('hilfeNach', [[0, 'nie'], [30, '30 Sekunden'], [60, '60 Sekunden'], [90, '90 Sekunden'], [120, '2 Minuten'], [180, '3 Minuten']], true) + '</label>' +
                '<h3>Feierabend</h3>' +
                '<label class="el-zeile"><span>Feierabend nach … Lese-Runden am Tag (dann bringt Piko den Roboter in die Ladestation; Bauen, Album und Spaß-Spiele bleiben)</span>' +
                wahl('feierabend', [[0, 'aus'], [2, '2'], [3, '3'], [4, '4'], [6, '6']], true) + '</label>' +
                '<p class="el-klein">Heute: ' + LB.heute.stand().runden + ' Lese-Runden.' + (LB.heute.muede() ? ' Der Roboter schläft. <button class="el-knopf" data-wecken="1">Heute weiterspielen</button>' : (LB.heute.stand().wach ? ' Heute wird weitergespielt (kein Feierabend bis morgen).' : '')) + '</p>' +
                '<h3>Spaß-Spiele</h3>' +
                '<label class="el-zeile"><span>Akkus je Lese-Runde (ein Akku = eine Runde Spaß-Spiel)</span>' + wahl('akkuJeRunde', [[1, '1'], [2, '2']], true) + '</label>' +
                '<label class="el-zeile"><span>Höchstens gespeicherte Akkus</span>' + wahl('akkuMax', [[1, '1'], [2, '2'], [3, '3'], [5, '5']], true) + '</label>' +
                '<h3>Lautstärke</h3>' + regler('ton', 'Effekte') + regler('sprache', 'Sprache') + regler('musik', 'Musik') +
                '<p class="el-klein">Ganz links ist aus. Beim Loslassen hören Sie eine Probe.</p>' +
                '<h3>Bild</h3>' + schalter('effekte', 'Funken, Konfetti, Rütteln') +
                stimmeHtml();
        }

        /* ---------- Auswertung ---------- */
        /* Zahlen des Familien-Moduls (Funk, Gutscheine, Schatzsuche, Stimmen), falls es geladen ist */
        function familie(ev) {
            try { return LB.familie && LB.familie.auswertungHtml ? '<h2>Familie</h2>' + LB.familie.auswertungHtml(LB.familie.auswertung(ev)) : ''; } catch (e) { return ''; }
        }
        function malAuswertung() {
            inhalt().innerHTML = '<p>Rechne …</p>';
            LB.speicher.ereignisse().then(function (ev) {
                if (reiter !== 'auswertung') { return; }
                var r = LB.statistik.rechne(ev, S, zeitraum);
                inhalt().innerHTML =
                    '<p class="el-klein">Gemessen wird, was getippt wurde – nicht, ob laut gelesen wurde. „Erster Griff“ = ohne Fehlgriff und ohne Hilfe gelöst. Die Daten bleiben unbegrenzt auf dem Gerät.</p>' +
                    '<div class="reihe"><b>Zeitraum:</b>' + [[7, '7 Tage'], [30, '30 Tage'], [90, '3 Monate'], [365, '1 Jahr'], [0, 'alles']].map(function (z) {
                        return '<button class="el-knopf' + (zeitraum === z[0] ? ' haupt' : '') + '" data-zeit="' + z[0] + '">' + z[1] + '</button>';
                    }).join('') + '</div>' +
                    '<div class="reihe"><button class="el-knopf haupt" data-bericht="1">Bericht für die Weiterentwicklung (Datei, ohne Namen)</button>' +
                    '<button class="el-knopf" data-kopie="1">Kurzbericht kopieren</button></div><div class="el-meldung"></div>' + (LB.vorlesen ? LB.vorlesen.html(zeitraum) : '') + (LB.naht ? LB.naht.html() : '') + LB.statistik.html(r) + familie(ev);
            });
        }

        /* ---------- Sicherung ---------- */
        /* ---------- Kinder (Profile) und Besuch ---------- */
        function malKinder() {
            var el = inhalt();
            if (LB.speicher.gast()) {
                el.innerHTML = '<h3>Besuch</h3><p>Gerade spielt Besuch: ein frischer Roboter mit den Buchstaben des Kindes. Nichts davon wird gespeichert.</p>' +
                    '<div class="reihe"><button class="el-knopf haupt" data-gastende="1">Besuch beenden</button></div><div class="el-meldung"></div>';
                return;
            }
            el.innerHTML = '<p>Lade …</p>';
            LB.speicher.profile().then(function (liste) {
                if (reiter !== 'kinder') { return; }
                el.innerHTML = '<p>Jedes Kind hat seinen eigenen Spielstand, seine eigenen Buchstaben und seine eigene Auswertung. Höchstens drei Kinder. Sichern, Laden und „Alles löschen“ (Reiter „Sicherung“) gelten für das Kind, das gerade spielt.</p>' +
                    liste.map(function (p) {
                        return '<div class="el-zeile el-kind' + (p.aktiv ? ' aktiv' : '') + '"><input type="text" data-kindname="' + p.id + '" maxlength="20" placeholder="Name" value="' + LB.esc(p.name) + '">' +
                            '<span class="el-klein">' + p.runden + ' Lese-Runden' + (p.eingerichtet ? '' : ' · Buchstaben noch nicht eingerichtet') + '</span>' +
                            (p.aktiv ? '<b class="el-spielt">spielt gerade</b>' : '<button class="el-knopf haupt" data-kindwechsel="' + p.id + '">Wechseln</button>') + '</div>';
                    }).join('') +
                    (liste.length < LB.speicher.PROFILE.length ? '<div class="reihe"><input type="text" class="el-kindneu" maxlength="20" placeholder="Name des Kindes"><button class="el-knopf" data-kindneu="1">Kind hinzufügen</button></div>' : '') +
                    '<div class="el-meldung"></div>' +
                    '<h3>Besuch spielt</h3><p>Für Freunde und Geschwister ohne eigenes Profil: ein frischer Roboter mit denselben Buchstaben. Nichts wird gespeichert, es entstehen keine Einträge in der Auswertung. ' +
                    'Endet über „Besuch beenden“ (hier oder über das Schild „Besuch“ im Hangar) oder beim nächsten Start der App.</p>' +
                    '<div class="reihe"><button class="el-knopf" data-gast="1">Besuch spielt</button></div>' +
                    '<h3>Kind löschen</h3><p>Löscht Spielstand und Auswertung dieses Kindes endgültig. Vorher sichern. Zum Bestätigen LÖSCHEN eintippen.</p>' +
                    '<div class="reihe"><select class="el-kindweg">' + liste.map(function (p, i) { return '<option value="' + p.id + '">' + LB.esc(p.name || ('Kind ' + (i + 1))) + (p.aktiv ? ' (spielt gerade)' : '') + '</option>'; }).join('') + '</select>' +
                    '<input type="text" class="el-loesch el-kindloesch" autocomplete="off"><button class="el-knopf rot" data-kindloesch="1">Kind löschen</button></div>';
            });
        }

        function malSicherung() {
            var sw = ('serviceWorker' in navigator) && navigator.serviceWorker.controller;
            var alsApp = !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
            if (LB.speicher.gast()) {
                inhalt().innerHTML = '<p>Gerade spielt Besuch – es gibt nichts zu sichern. Erst den Besuch beenden (Reiter „Kinder“).</p>' +
                    '<div class="el-kasten"><b>Fassung:</b> ' + LB.VERSION + (LB.app.neueFassung() ? ' · <b>Neue Fassung geladen – beim nächsten Start dabei</b>' : '') + '</div><div class="el-meldung"></div>';
                return;
            }
            inhalt().innerHTML =
                '<p>Der Spielstand liegt nur auf diesem Gerät, im Speicher dieser App. Updates ändern daran nichts. Weg ist er nur, wenn das Symbol vom Home-Bildschirm oder die Websitedaten gelöscht werden – deshalb vorher und ab und zu sichern.' +
                (S.name ? ' Gesichert, geladen und gelöscht wird hier der Stand von <b>' + LB.esc(S.name) + '</b> (weitere Kinder: Reiter „Kinder“).' : ' Bei mehreren Kindern gilt das für das Kind, das gerade spielt.') + '</p>' +
                '<div class="reihe"><button class="el-knopf haupt" data-export="1">Spielstand sichern (Datei)</button>' +
                '<label class="el-knopf">Spielstand laden<input type="file" accept="application/json,.json" data-import="1" hidden></label></div>' +
                '<div class="el-meldung"></div>' +
                '<div class="el-kasten"><b>Letzte Sicherung:</b> ' + (S.sicherung.zuletzt ? new Date(S.sicherung.zuletzt).toLocaleString('de-DE') : 'noch nie') +
                '<br><b>Als App vom Home-Bildschirm geöffnet:</b> ' + (alsApp ? 'ja' : 'nein – bitte über „Zum Home-Bildschirm“ installieren, sonst kann Safari die Daten nach einiger Zeit löschen') +
                '<br><b>Offline bereit:</b> ' + (sw ? 'ja' : (location.protocol === 'file:' ? 'nicht möglich (als Datei geöffnet)' : 'noch nicht – einmal mit Internet öffnen und neu starten')) +
                '<br><b>Speicher:</b> ' + (LB.speicher.ohneDb() ? 'NICHT verfügbar – nichts wird gespeichert!' : 'in Ordnung') +
                '<br><b>Fassung:</b> ' + LB.VERSION + (LB.app.neueFassung() ? ' · <b>Neue Fassung geladen – beim nächsten Start dabei</b>' : '') + ' · Teile im Baukasten: ' + Object.keys(LB.robot.alle).length +
                (LB.fehler.length ? '<br><b>Programmfehler in dieser Sitzung:</b> ' + LB.esc(LB.fehler.slice(-5).join(' | ')) : '') + '</div>' +
                '<h3>Alles löschen</h3><p>Löscht Spielstand und Auswertung des Kindes, das gerade spielt (andere Kinder bleiben). Vorher sichern. Zum Bestätigen LÖSCHEN eintippen.</p>' +
                '<div class="reihe"><input type="text" class="el-loesch" autocomplete="off"><button class="el-knopf rot" data-loesch="1">Alles löschen</button></div>';
        }
        function meldung(t) { var m = LB.q('.el-meldung', B); if (m) { m.textContent = t; } }

        function hand() { if (LB.check) { LB.check.vonHand(); } }          /* die Eltern fuehren die Tafel jetzt selbst */
        function klick(e) {
            var k = e.target.closest('button'); if (!k) { return; }
            if (k.dataset.reiter) { reiter = k.dataset.reiter; return mal(); }
            if (k.dataset.fertig) {
                if (!S.grapheme.eingerichtet) { S.grapheme.eingerichtet = true; }
                LB.speicher.ereignis('grapheme', { bekannt: S.grapheme.bekannt.slice(), woerter: LB.inhalt.woerter(S.grapheme.bekannt).length });
                LB.speicher.sichern(true); LB.app.schriftSetzen();
                return daten.erst ? LB.app.weiter() : LB.app.zeige('hangar');      /* beim ersten Mal ueber weiter(): dort wartet die Eroeffnung */
            }
            if (k.dataset.vorschlag) {
                hand();
                if (S.grapheme.bekannt.indexOf(k.dataset.vorschlag) < 0) { S.grapheme.bekannt.push(k.dataset.vorschlag); }
                LB.speicher.ereignis('grapheme', { bekannt: S.grapheme.bekannt.slice(), woerter: LB.inhalt.woerter(S.grapheme.bekannt).length, woher: 'vorschlag', zeichen: k.dataset.vorschlag });
                LB.speicher.sichern(); return malBuchstaben();
            }
            if (k.dataset.wecken) { LB.heute.wecken(); return mal(); }
            /* Kinder und Besuch: danach ist LB.stand ein anderer Stand – die App stellt sich neu darauf ein */
            if (k.dataset.kindwechsel) { return LB.speicher.wechsle(k.dataset.kindwechsel).then(function () { LB.app.neuStart(); }, function (err) { meldung(err.message); }); }
            if (k.dataset.kindneu) {
                return LB.speicher.profilNeu(LB.q('.el-kindneu', B).value).then(function () {
                    malKinder(); setTimeout(function () { meldung('Angelegt. Mit „Wechseln“ ist dieses Kind dran; beim ersten Mal werden seine Buchstaben eingerichtet.'); }, 300);
                }, function (err) { meldung(err.message); });
            }
            if (k.dataset.kindloesch) {
                var weg = LB.q('.el-kindweg', B).value, war = LB.speicher.profil();
                if (LB.q('.el-kindloesch', B).value.trim() !== 'LÖSCHEN') { return LB.fx.ruettel(LB.q('.el-kindloesch', B)); }
                return LB.speicher.profilLoeschen(weg).then(function () { if (weg === war) { LB.app.neuStart(); } else { malKinder(); } }, function (err) { meldung(err.message); });
            }
            if (k.dataset.gast) { return LB.speicher.gastStart().then(function () { LB.app.neuStart(); }); }
            if (k.dataset.gastende) { LB.speicher.gastEnde(); return LB.app.neuStart(); }
            if (k.dataset.z) {
                var z = k.dataset.z, i = S.grapheme.bekannt.indexOf(z), fi = S.grapheme.fokus.indexOf(z);
                if (fokusModus) {
                    if (i < 0) { return LB.fx.ruettel(k); }                  /* Fokus nur auf bekannte Zeichen */
                    if (fi >= 0) { S.grapheme.fokus.splice(fi, 1); } else { S.grapheme.fokus.push(z); }
                    LB.speicher.ereignis('fokus', { zeichen: S.grapheme.fokus.slice() });
                } else {
                    hand();
                    if (i >= 0) { S.grapheme.bekannt.splice(i, 1); if (fi >= 0) { S.grapheme.fokus.splice(fi, 1); } } else { S.grapheme.bekannt.push(z); }
                }
                LB.speicher.sichern(); return malBuchstaben();
            }
            if (k.dataset.vorlesen) { return LB.app.zeige('vorlesen'); }
            if (k.dataset.check) { return LB.app.zeige('check'); }
            if (k.dataset.fokus) { fokusModus = !fokusModus; return malBuchstaben(); }
            if (k.dataset.alle) { hand(); S.grapheme.bekannt = LB.inhalt.alleZeichen(); LB.speicher.sichern(); return malBuchstaben(); }
            if (k.dataset.keine) { hand(); S.grapheme.bekannt = []; LB.speicher.sichern(); return malBuchstaben(); }
            if (k.dataset.probe) { return LB.ton.sprich('Hallo! Ich bin Piko. Dein Roboter wartet auf dich!'); }
            if (k.dataset.zeit) { zeitraum = parseInt(k.dataset.zeit, 10); return malAuswertung(); }
            if (k.dataset.fokusvorschlag) {
                S.grapheme.fokus = k.dataset.fokusvorschlag.split(',').filter(function (g) { return S.grapheme.bekannt.indexOf(g) >= 0; });
                LB.speicher.ereignis('fokus', { zeichen: S.grapheme.fokus.slice(), woher: 'vorschlag' }); LB.speicher.sichern();
                return malAuswertung();
            }
            if (k.dataset.bericht) {
                return LB.speicher.exportiere(false).then(function (x) {
                    x.art = 'lesebot-bericht'; x.auswertung = LB.statistik.rechne(x.ereignisse, S, 0); x.auswertung90 = LB.statistik.rechne(x.ereignisse, S, 90);
                    return LB.speicher.gibDatei('lesebot-bericht-' + LB.tag() + '.json', JSON.stringify(x));
                }).then(function () { meldung('Bericht erstellt. Die Datei in den Ordner „privat“ des Projekts legen.'); });
            }
            if (k.dataset.kopie) {
                return LB.speicher.ereignisse().then(function (ev) {
                    var t = LB.statistik.text(LB.statistik.rechne(ev, S));
                    if (navigator.clipboard && navigator.clipboard.writeText) { return navigator.clipboard.writeText(t).then(function () { meldung('Kopiert.'); }, function () { meldung(t); }); }
                    meldung(t);
                });
            }
            if (k.dataset.export) {
                return LB.speicher.exportiere(true).then(function (x) {
                    S.sicherung.zuletzt = LB.jetzt(); LB.speicher.sichern();
                    return LB.speicher.gibDatei('lesebot-spielstand-' + LB.tag() + '.json', JSON.stringify(x));
                }).then(function () { malSicherung(); meldung('Sicherung erstellt. Diese Datei enthält den Namen – nicht veröffentlichen.'); });
            }
            if (k.dataset.loesch) {
                if (LB.q('.el-loesch', B).value.trim() !== 'LÖSCHEN') { return LB.fx.ruettel(LB.q('.el-loesch', B)); }
                return LB.speicher.allesLoeschen().then(function () { location.reload(); });
            }
        }
        function aenderung(e) {
            var t = e.target;
            if (t.dataset.laut) { return lautSetzen(t, true); }
            if (t.dataset.checkauto) { return LB.check.elternAuto(t.checked); }
            if (t.dataset.bis) {
                hand();
                var neu = LB.inhalt.bisZeichen(t.value).filter(function (z) { return S.grapheme.bekannt.indexOf(z) < 0; });
                S.grapheme.bekannt = S.grapheme.bekannt.concat(neu);
                LB.speicher.ereignis('grapheme', { bekannt: S.grapheme.bekannt.slice(), woerter: LB.inhalt.woerter(S.grapheme.bekannt).length, woher: 'bis', zeichen: t.value });
                LB.speicher.sichern(); return malBuchstaben();
            }
            if (t.dataset.set) {
                var v = t.type === 'checkbox' ? t.checked : (t.dataset.komma ? parseFloat(t.value) : (t.dataset.zahl ? parseInt(t.value, 10) : t.value));
                S.einstellungen[t.dataset.set] = v;
                if (S.akku > S.einstellungen.akkuMax) { S.akku = S.einstellungen.akkuMax; }
                LB.speicher.ereignis('einstellung', { was: t.dataset.set, wert: v });
                LB.app.schriftSetzen();
                malLeiste();
                return;
            }
            if (t.dataset.name) { S.name = t.value.trim().slice(0, 20); LB.speicher.sichern(); return; }
            if (t.dataset.kindname) { LB.speicher.profilName(t.dataset.kindname, t.value).then(function () { meldung('Name gespeichert.'); }, function (err) { meldung(err.message); }); return; }
            if (t.dataset.import) {
                LB.speicher.ausDatei(t.files && t.files[0], meldung);
            }
        }

        if (daten.test && daten.id) { reiter = daten.id; }
        if (daten.erst || daten.test) { rahmen(); } else { tor(); }
        return null;
    });
})();
