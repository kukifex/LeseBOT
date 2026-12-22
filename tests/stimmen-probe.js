/* Nur fuer ein Bild der Stimmen-Auswahl: tut so, als haette das Geraet vier deutsche Stimmen (der Entwicklungsrechner hat keine).
   dev.html?demo=1&mit=tests/stimmen-probe.js,tests/lang.css&schirm=eltern&id=einstellungen */
(function () {
    'use strict';
    var falsch = [
        { name: 'Anna', lang: 'de-DE', voiceURI: 'com.apple.voice.compact.de-DE.Anna', localService: true },
        { name: 'Anna (Erweitert)', lang: 'de-DE', voiceURI: 'com.apple.voice.enhanced.de-DE.Anna', localService: true },
        { name: 'Petra (Premium)', lang: 'de-DE', voiceURI: 'com.apple.voice.premium.de-DE.Petra', localService: true },
        { name: 'Markus', lang: 'de-DE', voiceURI: 'com.apple.voice.compact.de-DE.Markus', localService: true },
        { name: 'Samantha', lang: 'en-US', voiceURI: 'x', localService: true }
    ];
    try { Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: function () { return falsch; }, cancel: function () { }, speak: function () { }, addEventListener: function () { } } }); } catch (e) { /* dann eben ohne */ }
    window.SpeechSynthesisUtterance = window.SpeechSynthesisUtterance || function (t) { this.text = t; };
})();
