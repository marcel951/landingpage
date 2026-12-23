# web.kaiser-marcel.de

[![Deploy to GitHub Pages](https://github.com/marcel951/landingpage/actions/workflows/deploy.yml/badge.svg)](https://github.com/marcel951/landingpage/actions/workflows/deploy.yml)

Quellcode für die persönliche Website von Marcel Kaiser. Die Seite stellt mein Profil an der Schnittstelle von IT-Management, Infrastruktur und Softwareentwicklung sowie mein ehrenamtliches Engagement vor.

## Technischer Aufbau

- [Astro](https://astro.build/) als statischer Site-Generator
- TypeScript und modernes CSS ohne Frontend-Framework
- lokal eingebettete Technologie-Logos aus [Simple Icons](https://simpleicons.org/)
- automatisiertes Deployment mit GitHub Actions und GitHub Pages nach Qualitätsprüfungen
- Playwright-Browsertests, axe-Barrierefreiheitsanalysen, Linkprüfung und Lighthouse CI
- eigene Domain: [web.kaiser-marcel.de](https://web.kaiser-marcel.de)

Die Seite benötigt im Browser keine externen JavaScript- oder Logo-CDNs und wird vollständig statisch erzeugt.

## Lokal entwickeln

Voraussetzung ist Node.js ab Version 22.12. Empfohlen und im Projekt festgelegt ist Node.js 24.

```bash
nvm install
nvm use
npm ci
npm run dev
```

Astro zeigt anschließend die lokale Adresse im Terminal an, üblicherweise `http://localhost:4321`.

### Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver mit Live-Reload starten |
| `npm run check` | Astro- und TypeScript-Prüfung ausführen |
| `npm run build` | statische Produktionsdateien nach `dist/` bauen |
| `npm run verify` | Typecheck und Produktions-Build nacheinander ausführen |
| `npm run preview` | den erzeugten Build lokal anzeigen |
| `npm run test:browser` | Desktop-/Mobiltests, axe und interne Links |
| `npm run test:links` | öffentliche externe Links prüfen |
| `npm run test:lighthouse` | drei mobile Lighthouse-Messungen und Bericht |
| `npm run quality` | vollständiger Build mit allen Qualitätsprüfungen |

## Qualitätssicherung

Nach `npm ci` einmalig `npx playwright install chromium` ausführen (Linux-CI: mit `--with-deps`).
Für Lighthouse muss lokal Chrome/Chromium installiert sein; optional den Pfad über
`CHROME_PATH` setzen. Dann:

```bash
npm run quality
```

Der Workflow prüft Pull Requests und Änderungen auf `main` sowie montags automatisch.
Nur erfolgreiche Push- und manuell ausgelöste Läufe auf `main` veröffentlichen die Website.
Die wöchentlichen Läufe veröffentlichen nichts. PR-Prüfungen laufen getrennt von Produktionsdeployments.

- Playwright prüft Navigation, Theme-Wechsel, Tech-Filter, mobile Darstellung, Inhalte ohne JavaScript, 404, SEO-Dateien und interne Links.
- axe prüft automatisierbare WCAG-A/AA-Regeln in hellem und dunklem Theme; eine umfassende manuelle Barrierefreiheitsprüfung ersetzt dies nicht.
- Externe Links mit bestätigten HTTP-404-/410-Antworten lassen den Test fehlschlagen. Bot-Schutz, Rate Limits und vorübergehende Netzfehler werden als nicht eindeutig prüfbar protokolliert.
- Lighthouse bewertet die Startseite (drei mobile Läufe, Performance-Ziel 90 als Warnung, Barrierefreiheit mindestens 95, Best Practices/SEO mindestens 90 als Fehlergrenzen).
- HTML-/JSON-Berichte werden lokal erstellt und in GitHub Actions als Artefakt für 14 Tage gespeichert, nicht öffentlich bei einem Lighthouse-Dienst hochgeladen.

## Inhalte pflegen

Die Startseite kombiniert Darstellung und Daten aus `src/data/`: Profil und Werdegang,
Management-Schwerpunkte, Technologien, Projekte und Ehrenamt. Persönliche Metadaten,
Domain und Kontaktlinks befinden sich in `src/config/site.mjs`. Canonical-URL, Sitemap,
robots.txt und Webmanifest werden daraus beim Build erzeugt. Die GitHub-Pages-Domain
(`public/CNAME`) bleibt separat verwaltet und wird nicht automatisch geändert.
Das Browser-Skript liegt in `src/scripts/portfolio.ts`.

## Projektstruktur

```text
.
├── .github/workflows/deploy.yml  # GitHub-Pages-Deployment
├── public/                       # statische Assets und CNAME
├── src/config/                   # zentrale Website-Konfiguration
├── src/data/                     # redaktionelle Inhalte
├── src/scripts/                  # Browser-Interaktionen
├── src/components/               # wiederverwendbare Astro-Komponenten
├── src/pages/                    # Startseite und 404-Seite
├── src/styles/                   # globales Design und responsive Styles
├── tests/                        # Playwright, axe und Linktests
├── playwright.config.ts           # Desktop-/Mobil-Prüfprofile
├── lighthouserc.cjs               # Lighthouse-Grenzwerte
└── astro.config.mjs              # Astro-Konfiguration
```
