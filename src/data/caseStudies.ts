export const modalStudy = {
  problem: 'Transformationen symbolischer Ausdrücke lassen sich als Regeln formulieren, statt für jede Operation eine eigene Auswertungslogik zu schreiben. Die Herausforderung liegt in der Darstellung von Termen, der Variablenbindung beim Pattern Matching und der nachvollziehbaren Anwendung rekursiver Regeln.',
  architecture: [
    { name: 'Parser', detail: 'TermParser · Eingabe in eine Baumstruktur übersetzen' },
    { name: 'Terme', detail: 'Term · Atome, Listen und Cons-Zellen darstellen' },
    { name: 'Regeln', detail: 'RuleSet / RuleMatcher · Muster und Variablenbindungen bestimmen' },
    { name: 'Auswertung', detail: 'RuleRewriter / Evaluator · Terme umschreiben und Ergebnis ausgeben' },
  ],
  decisions: [
    { title: 'Regeln organisieren', description: 'Namensräume strukturieren Regeln und ihre Ausgabe. Sie sind keine automatische Isolation von Funktionssymbolen; diese können explizit qualifiziert werden.' },
    { title: 'Auswertung begrenzen', description: 'Parser und Evaluator begrenzen tiefe oder nicht terminierende Ausdrücke. Der Debugger macht die Regelanwendung nachvollziehbar.' },
    { title: 'Verhalten absichern', description: 'JUnit-Regressionstests prüfen Parser, Pattern Matching, Listenoperationen, dynamische Regeln und Fehlerfälle. Gradle und GitHub Actions automatisieren Build und Tests.' },
  ],
};

export const leanStudy = {
  problem: 'Kommandozeilen-Oberflächen sollen lesbar bleiben, ohne Formatierung, Farben und Ausrichtung in jedem Lean-Programm erneut implementieren zu müssen.',
  approach: 'Leansi bündelt die Darstellung in wiederverwendbaren Bausteinen: strukturierte Dokumente, ANSI-Farben, Ausrichtung, Tabellen und Terminalerkennung. Die Bibliothek trennt den Inhalt einer Ausgabe von ihrer visuellen Formatierung.',
  result: 'Die Bausteine können in Lean-4-Anwendungen für konsistente Terminalausgaben und Fortschrittsanzeigen wiederverwendet werden. Der Quellcode steht auf GitHub zur Verfügung.',
};

export const fireStudy = {
  problem: 'Eine gemeinsame Website muss Informationen zahlreicher Orts- und Fachgruppen bündeln, ohne die ehrenamtliche Redaktion mit ständigem Aktualisieren zu belasten.',
  approach: [
    { title: 'Strukturierte Inhalte', description: 'Eigene WordPress-Erweiterungen und ein Child-Theme bilden Standorte, Fahrzeuge und Ansprechpartner in wiederverwendbaren Darstellungen ab.' },
    { title: 'Barrierearm konzipiert', description: 'Responsive Layouts, klare Navigationswege, Textalternativen und bedienbare Elemente erleichtern den Zugang. Dies ist ein Entwicklungsziel, keine formale WCAG-Zertifizierung.' },
    { title: 'Wartungsarm bleiben', description: 'Dauerhaft gültige Inhalte statt täglicher Einsatzmeldungen, eine zentrale Datenpflege sowie eine datensparsame Karten-Vorschau mit optionalem Nachladen.' },
  ],
  images: [
    { src: '/projects/feuerwehr-hero.jpg', width: 1332, height: 665, alt: 'Startseite mit Feuerwehrfahrzeugen und dem Titel Eine Feuerwehr. Viele Standorte.', caption: 'Startseite · klare Einstiege für Mitmachen und Standortsuche' },
    { src: '/projects/feuerwehr-standorte.jpg', width: 1332, height: 721, alt: 'Standortübersicht mit Ortsauswahl und schematischer Karte, die erst nach Einwilligung nachgeladen wird.', caption: 'Standortübersicht · Ortsfilter und datensparsame Karten-Vorschau' },
  ],
};
