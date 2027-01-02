# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin hors ligne pour DeepSeek Harness (DSH) dédié au versionnement des grilles tarifaires de fret, à l'audit des factures transporteurs, à la synthèse des sommes à recouvrer et à l'export `.xlsx` et CSV de litiges en centimes entiers.

![Carte d'outil dsh-freight-audit](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Présentation

`dsh-freight-audit` enregistre 8 outils hors ligne couvrant les grilles tarifaires versionnées avec détection de chevauchement, l'audit expédition par expédition de factures CSV (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), la synthèse des surfacturations/sous-facturations et du recouvrement net, l'export CSV de litiges protégé contre l'injection de formules, les feuilles de travail `.xlsx`, la recherche de tarifs par zone, la validation de grilles et le contrôle de 12 frais accessoires.

## Démarrage rapide

1. Installer le plugin dans votre profil DSH :

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### Première requête à essayer

> J'ai un lot de factures transporteurs ; vérifie chaque expédition selon la grille tarifaire et calcule les surfacturations, sous-facturations et le montant à recouvrer.

*(Échantillon inclus : `samples/quickstart/input/bills.csv`)*

2. Lancer l'auto-contrôle synthétique inclus (attend `quickstart ok`) :

```bash
node samples/quickstart/run.mjs --check
```

3. Enregistrer une grille avec `freight_ratecard`, auditer les factures avec `freight_audit`, puis utiliser `freight_recovery_summary`, `freight_dispute` et `freight_export`.

![Sortie rapide dsh-freight-audit](docs/assets/quickstart.png)

## Fonctionnalités clés

- **Grilles tarifaires versionnées avec garde-fous** : `freight_ratecard` rejette les périodes qui se chevauchent (`E_FREIGHT_RATE_OVERLAP`) et les doublons `carrier+version` (`E_FREIGHT_RATE_DUPLICATE` sauf `replace: true`).
- **Audit en centimes entiers et synthèse de recouvrement** : `freight_audit` enregistre montants attendus et écarts dans `bills` ; `freight_recovery_summary` synthétise surfacturations, sous-facturations et recouvrement net.
- **CSV de litiges et classeur `.xlsx`** : `freight_dispute` exporte les écarts non nuls avec neutralisation des formules ; `freight_export` génère le fichier `.xlsx` `billed/expected/variance`.
- **Outils auxiliaires en lecture seule** : `freight_zone_lookup`, `freight_ratecard_validate` et `freight_accessorial_check` (12 types de frais accessoires).

## Fonctionnement

![Diagramme de flux dsh-freight-audit](docs/assets/dsh-freight-audit-flow-v5-light.svg)

Le moteur local calcule le montant attendu par expédition et stocke `billed - expected` dans `$DSH_HOME/storages/dsh-freight-audit` (`rates` et `bills`) ; les deux outils R1 écrivent exclusivement dans `exports/` sous confinement `realpath`.

## Commandes, outils et interface

Enregistre 8 outils DSH (R0 lecture seule, R1 écriture locale) :

| Outil | Niveau de risque | Rôle |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Enregistrer et lister des grilles tarifaires versionnées |
| `freight_audit` | R1 (écriture locale) | Auditer un CSV de factures contre une grille et stocker les écarts |
| `freight_zone_lookup` | R0 (lecture seule) | Consulter des tarifs publics par zone en CSV |
| `freight_recovery_summary` | R0 (lecture seule) | Synthétiser surfacturations, sous-facturations et recouvrement net |
| `freight_dispute` | R1 (écriture locale) | Exporter un CSV sécurisé de litiges pour les écarts |
| `freight_export` | R1 (écriture locale) | Exporter un classeur `.xlsx` `billed/expected/variance` |
| `freight_ratecard_validate` | R0 (lecture seule) | Valider montants, surcharge carburant, dates et chevauchements |
| `freight_accessorial_check` | R0 (lecture seule) | Valider 12 frais accessoires, doublons et plafonds |

Voir [docs/configuration.md](docs/configuration.md) pour les schémas et codes d'erreur.

## Configuration

Aucune clé `Config` Schemastery n'est exposée ; surchargez le répertoire local via variable d'environnement :

| Variable d'environnement | Défaut | Description |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Racine de stockage locale (`rates`, `bills`, `exports/`) |

Voir [docs/configuration.md](docs/configuration.md).

## Sécurité, permissions et limites connues

- **100 % hors ligne** : aucun appel HTTP/DNS/WebSocket ; ne se connecte jamais aux TMS ni portails transporteurs et ne modifie pas les CSV source.
- **Protection des chemins et des formules CSV** : noms conformes à `[A-Za-z0-9._-]{1,120}` confinés par `realpath` dans `exports/` ; cellules commençant par `=`, `+`, `-` ou `@` préfixées par `'`.
- **Portée `alpha`** : validé sur données synthétiques ; ne remplace pas une réclamation formelle ou procédure juridique. Taille conseillée ≤ 5 Mo par CSV.

## Compatibilité

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC par défaut de `0.4.1-alpha.1`) · License: Apache-2.0
<!-- /automd:compat -->

Dépendances d'exécution : `fflate`, `xlsx`, `zod`.

## Extensions et usage avancé

- **Chaîne comptabilité fournisseurs logistique** : pré-vérifiez les contrats avec `freight_ratecard_validate` et `freight_accessorial_check`, puis combinez les `.xlsx` avec `dsh-excel-reconcile` ou `dsh-ap-three-way`.
- **Isolation par client** : définissez un `DSH_FREIGHT_HOME` dédié par entité ou période.

## FAQ

**Le plugin modifie-t-il mon CSV original de factures ?**
Non. Tout état et export est écrit dans `DSH_FREIGHT_HOME` et son sous-dossier `exports/`.

**Pourquoi les tarifs par zone et frais accessoires ne s'ajoutent-ils pas automatiquement à `freight_audit` ?**
`freight_audit` calcule de façon déterministe poids + carburant ; la recherche par zone et le contrôle des accessoires sont des outils R0 distincts.

**Comment résoudre `E_FREIGHT_RATE_OVERLAP` ou `E_FREIGHT_RATE_DUPLICATE` ?**
Vérifiez si une version précédente a omis `effective_to` (traitée comme `9999-12-31`), ou passez `replace: true` pour mettre à jour une version existante.

## Écosystème et interopérabilité

Fait partie de la famille DSH PerryLink aux côtés de `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` et `dsh-deliverables`. Catalogue dans [docs/family.md](docs/family.md).

## Développement et licence

```bash
pnpm install
pnpm run check
```

Publié sous licence [Apache-2.0](LICENSE).
