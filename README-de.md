# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Offline-Plugin für DeepSeek Harness (DSH) zur Versionierung von Frachttarifen, Prüfung von Speditionsrechnungen, Rückforderungs-Zusammenfassung und zum Export von `.xlsx`-Arbeitspapieren sowie Streitfall-CSVs in ganzen Cent.

![dsh-freight-audit Tool-Karte](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Überblick

`dsh-freight-audit` registriert 8 Offline-Tools für versionierte Frachttarife mit Überlappungsschutz, sendungsgenaue CSV-Rechnungsprüfung (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), Über-/Unterzahlungs- und Netto-Rückforderungsübersichten, formelsichere Streitfall-CSVs, `.xlsx`-Prüfungsarbeitspapiere sowie schreibgeschützte Zonenpreis-Abfragen, Tarifvalidierung und Prüfung von 12 Nebenkostenarten.

## Schnellstart

1. Plugin im DSH-Profil installieren:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### Erster Beispiel-Prompt

> Ich habe einen Stapel Speditionsrechnungen; prüfe sie sendungsweise gegen die Tarifkarte und berechne Überzahlungen, Unterzahlungen sowie den Rückforderungsbetrag.

*(Mitgeliefertes Beispiel: `samples/quickstart/input/bills.csv`)*

2. Mitgelieferten synthetischen Schnelltest ausführen (erwartet `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Tarifkarte mit `freight_ratecard` anlegen, Rechnungen mit `freight_audit` prüfen und anschließend `freight_recovery_summary`, `freight_dispute` sowie `freight_export` aufrufen.

![dsh-freight-audit Schnellstart-Ausgabe](docs/assets/quickstart.png)

## Kernfunktionen

- **Versionierte Tarifkarten mit Konfliktschutz**: `freight_ratecard` blockiert überlappende Gültigkeitszeiträume (`E_FREIGHT_RATE_OVERLAP`) und doppelte `carrier+version`-Einträge (`E_FREIGHT_RATE_DUPLICATE` ohne `replace: true`).
- **Cent-genaue Prüfung & Rückforderungsübersicht**: `freight_audit` speichert Sollbeträge und Abweichungen in `bills`; `freight_recovery_summary` fasst Über-, Unterzahlungen und Netto-Rückforderung zusammen.
- **Streitfall-CSV & `.xlsx`-Arbeitspapier**: `freight_dispute` exportiert Abweichungen mit Formel-Neutralisierung; `freight_export` erzeugt eine `.xlsx`-Datei mit `billed/expected/variance`.
- **Schreibgeschützte Prüf-Tools**: `freight_zone_lookup`, `freight_ratecard_validate` und `freight_accessorial_check` (12 Nebenkostenarten).

## Funktionsweise

![dsh-freight-audit Ablaufdiagramm](docs/assets/dsh-freight-audit-flow-v5-light.svg)

Die lokale Engine berechnet Sollbeträge je Sendung und speichert `billed - expected` in `$DSH_HOME/storages/dsh-freight-audit` (`rates` und `bills`); beide R1-Exporttools schreiben ausschließlich unter `realpath`-Schutz in `exports/`.

## Befehle, Tools & Oberfläche

Registriert 8 DSH-Tools (R0 nur lesend, R1 lokal schreibend):

| Tool | Risikostufe | Zweck |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Versionierte Tarifkarten anlegen und auflisten |
| `freight_audit` | R1 (lokal schreibend) | Rechnungs-CSV gegen Tarifkarte prüfen und Abweichungen speichern |
| `freight_zone_lookup` | R0 (nur lesend) | Öffentliche Zonenpreise aus CSV nachschlagen |
| `freight_recovery_summary` | R0 (nur lesend) | Über-, Unterzahlungen und Netto-Rückforderung summieren |
| `freight_dispute` | R1 (lokal schreibend) | Formelsichere Streitfall-CSV für Abweichungen exportieren |
| `freight_export` | R1 (lokal schreibend) | `.xlsx`-Arbeitspapier `billed/expected/variance` exportieren |
| `freight_ratecard_validate` | R0 (nur lesend) | Tarifbeträge, Treibstoffzuschlag, Zeiträume und Überlappungen prüfen |
| `freight_accessorial_check` | R0 (nur lesend) | 12 Nebenkostenarten, Duplikate und Obergrenzen prüfen |

Details zu Schemata und Fehlercodes siehe [docs/configuration.md](docs/configuration.md).

## Konfiguration

Keine Schemastery-`Config`-Schlüssel; der lokale Speicherpfad lässt sich per Umgebungsvariable überschreiben:

| Umgebungsvariable | Standard | Beschreibung |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Lokales Speicherverzeichnis (`rates`, `bills`, `exports/`) |

Siehe [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Rein offline**: keinerlei HTTP-/DNS-/WebSocket-Aufrufe; keine Verbindung zu TMS oder Carrier-Portalen; Original-CSVs bleiben unverändert.
- **Pfad- & CSV-Formelschutz**: Dateinamen müssen `[A-Za-z0-9._-]{1,120}` entsprechen und bleiben via `realpath` in `exports/`; Zellen mit führendem `=`, `+`, `-` oder `@` erhalten ein `'`.
- **`alpha`-Grenzen**: an synthetischen Daten validiert; ersetzt keine förmlichen Reklamationen oder Rechtsverfahren. Empfohlene Batchgröße ≤ 5 MB CSV.

## Kompatibilität

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (angepasst an den Standard-PTC-Modus von `0.4.1-alpha.1`) · License: Apache-2.0
<!-- /automd:compat -->

Laufzeitabhängigkeiten: `fflate`, `xlsx`, `zod`.

## Erweiterung & Fortgeschrittenes

- **Logistik-Kreditoren-Pipeline**: Verträge vorab mit `freight_ratecard_validate` und `freight_accessorial_check` prüfen und `.xlsx`-Dateien an `dsh-excel-reconcile` oder `dsh-ap-three-way` übergeben.
- **Mandantentrennung**: `DSH_FREIGHT_HOME` je Geschäftsbereich oder Prüfungszeitraum setzen.

## FAQ

**Werden meine originalen Speditionsrechnungs-CSVs verändert?**
Nein. Alle Zustände und Exporte landen ausschließlich unter `DSH_FREIGHT_HOME` und `exports/`.

**Warum werden Zonenpreise und Nebenkosten nicht automatisch in `freight_audit` eingerechnet?**
`freight_audit` berechnet deterministisch Gewicht + Treibstoff; Zonenabfrage und Nebenkostenprüfung sind bewusst getrennte R0-Tools.

**Wie behebe ich `E_FREIGHT_RATE_OVERLAP` oder `E_FREIGHT_RATE_DUPLICATE`?**
Prüfen Sie, ob eine frühere Version `effective_to` weggelassen hat (gilt als `9999-12-31`), oder übergeben Sie `replace: true` für gezielte Updates.

## Ökosystem & Interoperabilität

Teil der PerryLink-DSH-Plugin-Familie zusammen mit `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` und `dsh-deliverables`. Katalog siehe [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```bash
pnpm install
pnpm run check
```

Veröffentlicht unter der [Apache-2.0](LICENSE)-Lizenz.
