# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Офлайн-плагин для DeepSeek Harness (DSH) для версионирования тарифных карт перевозчиков, аудита транспортных счетов, сводки сумм к возмещению и экспорта рабочих книг `.xlsx` и спорных CSV в целых центах.

![Карточка инструмента dsh-freight-audit](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Обзор

`dsh-freight-audit` регистрирует 8 офлайн-инструментов: версионированные тарифные карты с защитой от пересечений, поштучный аудит CSV-счетов (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), сводку переплат, недоплат и чистого возмещения, безопасный экспорт спорных CSV, рабочие книги `.xlsx`, поиск зонных тарифов, проверку тарифных карт и контроль 12 типов дополнительных сборов.

## Быстрый старт

1. Установите плагин в профиль DSH:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### Первый запрос после установки

> У меня есть пакет счетов перевозчика; сверь каждую отправку по тарифной карте и рассчитай переплаты, недоплаты и сумму к возврату.

*(Встроенный пример: `samples/quickstart/input/bills.csv`)*

2. Запустите встроенную синтетическую самопроверку (ожидается `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Зарегистрируйте тарифную карту через `freight_ratecard`, проверьте счета через `freight_audit`, затем вызовите `freight_recovery_summary`, `freight_dispute` и `freight_export`.

![Вывод быстрого старта dsh-freight-audit](docs/assets/quickstart.png)

## Ключевые возможности

- **Версионированные тарифы с защитой от конфликтов**: `freight_ratecard` блокирует пересечения сроков действия (`E_FREIGHT_RATE_OVERLAP`) и дубликаты `carrier+version` (`E_FREIGHT_RATE_DUPLICATE` без `replace: true`).
- **Аудит в целых центах и сводка возмещения**: `freight_audit` сохраняет ожидаемые суммы и расхождения в локальной таблице `bills`; `freight_recovery_summary` подводит итоги переплат, недоплат и чистого возмещения.
- **Спорный CSV и рабочая книга `.xlsx`**: `freight_dispute` экспортирует ненулевые расхождения с защитой от инъекции формул; `freight_export` формирует `.xlsx` с `billed/expected/variance`.
- **Независимые инструменты только для чтения**: `freight_zone_lookup`, `freight_ratecard_validate` и `freight_accessorial_check` (12 типов сборов).

## Принцип работы

![Схема работы dsh-freight-audit](docs/assets/dsh-freight-audit-flow-v5-light.svg)

Локальный движок рассчитывает ожидаемый тариф по каждой отправке и сохраняет разницу `billed - expected` в `$DSH_HOME/storages/dsh-freight-audit` (`rates` и `bills`); оба инструмента R1 записывают файлы только в `exports/` под контролем `realpath`.

## Команды, инструменты и интерфейс

Регистрирует 8 инструментов DSH (R0 только чтение, R1 локальная запись):

| Инструмент | Уровень риска | Назначение |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Регистрация и просмотр версионированных тарифных карт |
| `freight_audit` | R1 (локальная запись) | Аудит CSV-счетов по тарифу и запись расхождений |
| `freight_zone_lookup` | R0 (только чтение) | Поиск публичных зонных тарифов в CSV |
| `freight_recovery_summary` | R0 (только чтение) | Сводка переплат, недоплат и чистого возмещения |
| `freight_dispute` | R1 (локальная запись) | Экспорт безопасного спорного CSV по расхождениям |
| `freight_export` | R1 (локальная запись) | Экспорт рабочей книги `.xlsx` `billed/expected/variance` |
| `freight_ratecard_validate` | R0 (только чтение) | Проверка сумм, топливного сбора, дат и пересечений |
| `freight_accessorial_check` | R0 (только чтение) | Проверка 12 типов допсборов, дубликатов и лимитов |

Подробности см. в [docs/configuration.md](docs/configuration.md).

## Конфигурация

Ключи `Config` Schemastery не используются; корневой каталог хранения переопределяется переменной окружения:

| Переменная окружения | По умолчанию | Описание |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Локальный каталог хранения (`rates`, `bills`, `exports/`) |

Подробнее см. в [docs/configuration.md](docs/configuration.md).

## Границы безопасности, права и известные ограничения

- **Полностью офлайн**: без HTTP/DNS/WebSocket-запросов; не подключается к TMS и порталам перевозчиков и не изменяет исходные CSV.
- **Защита путей и формул CSV**: имена файлов ограничены `[A-Za-z0-9._-]{1,120}` и привязаны к `exports/` через `realpath`; ячейки, начинающиеся с `=`, `+`, `-`, `@`, экранируются `'`.
- **Границы `alpha`**: проверено на синтетических данных; не заменяет официальные претензии или судебные процедуры. Рекомендуемый размер CSV ≤ 5 МБ.

## Совместимость

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (адаптировано к режиму PTC по умолчанию в `0.4.1-alpha.1`) · License: Apache-2.0
<!-- /automd:compat -->

Зависимости выполнения: `fflate`, `xlsx`, `zod`.

## Расширение и продвинутое использование

- **Конвейер логистической кредиторки**: предварительно проверяйте договоры через `freight_ratecard_validate` и `freight_accessorial_check`, а книги `.xlsx` передавайте в `dsh-excel-reconcile` или `dsh-ap-three-way`.
- **Изоляция по клиентам**: задавайте отдельный `DSH_FREIGHT_HOME` для каждого подразделения или периода.

## FAQ

**Изменяется ли исходный CSV со счетами перевозчика?**
Нет. Все данные и экспорты записываются только в `DSH_FREIGHT_HOME` и подкаталог `exports/`.

**Почему зонные тарифы и допсборы не добавляются автоматически в `freight_audit`?**
`freight_audit` детерминированно считает только вес + топливо; зонные тарифы и допсборы вынесены в отдельные инструменты R0.

**Как устранить `E_FREIGHT_RATE_OVERLAP` или `E_FREIGHT_RATE_DUPLICATE`?**
Проверьте, не пропущено ли поле `effective_to` в прежней версии (считается бессрочной `9999-12-31`), либо передайте `replace: true` для обновления.

## Экосистема и совместимость с другими плагинами

Входит в семейство плагинов DSH PerryLink вместе с `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` и `dsh-deliverables`. Полный каталог в [docs/family.md](docs/family.md).

## Разработка и лицензия

```bash
pnpm install
pnpm run check
```

Распространяется по лицензии [Apache-2.0](LICENSE).
