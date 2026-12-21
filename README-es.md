<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-freight-audit/main/docs/assets/dsh-freight-audit-tool-card-2026-12-13.png" width="100%" alt="Tarjeta real del resultado de la herramienta dsh-freight-audit: la llamada freight_recovery_summary expandida en la interfaz web de DeepSeek Harness, con sus argumentos de entrada y el resumen de recuperación de salida">

<sub>Captura real (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>): representación de la interfaz web del resultado de <code>freight_recovery_summary</code> — el transportista y la versión de la tarifa como entrada y el resumen real de recuperación de la herramienta como salida; las filas contraídas de arriba son las otras siete llamadas de esta misma ejecución real. La sesión es un fixture construido a partir de la salida real y cargado por el host, no un mockup.</sub>

# dsh-freight-audit

Versión actual `0.2.13`.

**Concilia las facturas de los transportistas línea a línea contra tu tarifa: mira qué se cobró de más y de menos, y exporta el archivo de disputa con la hoja de trabajo.**

Un plugin de auditoría de fletes puramente local para DeepSeek Harness: tarifas versionadas, coste esperado a partir de base + por kg × peso más un porcentaje de combustible, varianza al céntimo y una hoja de trabajo xlsx con un CSV de disputa — sin red, sin llamadas a un modelo, sin subidas.

Última verificación: DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Instalar](#instalación-en-tres-pasos) · [Configuración](#configuración) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibilidad)
[![npm](https://img.shields.io/npm/v/dsh-freight-audit?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-freight-audit)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-freight-audit/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-freight-audit/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#compatibilidad)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-freight-audit?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-freight-audit/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-freight-audit?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-freight-audit)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-freight-audit?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-freight-audit?ref=badge)
[![DSH Market](https://img.shields.io/badge/DSH_Market-listed-4B67B4?style=flat-square&labelColor=2B3245)](https://dsh.market/)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-freight-audit)

```sh
dsh plugin --profile <profile> add dsh-freight-audit
```

</div>

<sub>Plugin de la comunidad, no afiliado a DeepSeek. Repositorio canónico: <https://github.com/PerryLink/dsh-freight-audit> (Gitee es un espejo). Estado: alpha · verificado solo con datos públicos/sintéticos · no GA — sin datos ni evidencia de clientes, sin promesa de producción.</sub>

## Qué es

Una canalización local para la conciliación de fletes: `freight_ratecard` guarda una tarifa de transportista/versión en el dominio de almacenamiento local (precio base, precio por kg, porcentaje de combustible, ventana de vigencia), `freight_audit` lee un lote CSV de facturas y calcula el coste esperado por envío como `base_cents + per_kg_cents × weight_kg` más `fuel_pct`, registra la varianza en céntimos en cada factura, `freight_recovery_summary` agrega cobro excesivo/cobro insuficiente/neto, y `freight_dispute` y `freight_export` escriben el CSV de disputa y la hoja xlsx. Todo se ejecuta en tu máquina — sin red, sin llamadas a un modelo, sin subidas; las entradas las lee la sesión y se pasan a las herramientas como argumentos, y los archivos originales no se tocan.

- **Adecuado para**: facturas mensuales de fletes de decenas a miles de envíos (CSV); revisar primero la varianza y luego decidir cuánto reclamar al transportista.
- **No adecuado para**: registros manuales sin peso ni importe; integración directa con TMS / portales de transportistas (este paquete no se conecta a ningún sistema externo); sustituir una reclamación formal o un proceso legal.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-freight-audit/main/docs/assets/dsh-freight-audit-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-freight-audit/main/docs/assets/dsh-freight-audit-flow-v5-light.svg" width="100%" alt="Estructura de dsh-freight-audit: el CSV de facturas y el JSON de tarifa entran en un libro por envío — cada fila calcula el esperado como round((base + per_kg × kg) × (1 + fuel%)), registra la varianza en céntimos y se divide en torno a un eje cero, cobro insuficiente a la izquierda y cobro excesivo a la derecha; 12 filas se guardan en la tabla local bills y suman +100 / −827 / neto −727 céntimos; dos puertas de escritura R1 exportan el CSV de disputa (10 filas) y la hoja xlsx (12 filas), y el carril de solo lectura mantiene zone_lookup, ratecard_validate y accessorial_check">
</picture>

## Instalación en tres pasos

1. **Instalar** (elige un canal):

   ```sh
   # canal npm (recomendado; versiones publicadas)
   dsh plugin --profile <profile> add dsh-freight-audit
   # canal git (último main; equivalente a git+https://github.com/PerryLink/dsh-freight-audit.git)
   dsh plugin --profile <profile> add github:PerryLink/dsh-freight-audit
   # canal tarball: pnpm pack en este repo, luego
   dsh plugin --profile <profile> add ./dsh-freight-audit-<version>.tgz
   ```

2. **Configuración mínima** (el comando de instalación ya aplica el bundle patch; los perfiles escritos a mano pegan esta única fila):

   ```yaml
   - insert:
       - id: dsh-freight-audit
         name: dsh-freight-audit
   ```

   El plugin no tiene claves de configuración propias; los campos de la tarifa, las cabeceras de factura y la tabla de zonas se pasan como argumentos de la herramienta — ver «Configuración».

3. **Verificar que se monta**:

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-freight-audit
   ```

   El repo incluye una muestra sintética: ejecútala una vez (debe terminar con `quickstart ok`):

   ```sh
   node samples/quickstart/run.mjs --check
   ```

Dentro de una sesión también basta con pedirlo (prompt citado de `dsh.demo` en `package.json`):

```text
我有一车承运商账单，帮我按费率卡逐票核对，把多收少收的差额和要追回的金额算出来。
```

**Desinstalar**: `dsh plugin --profile <profile> remove dsh-freight-audit` (o quita la fila del patch del perfil).

<details>
<summary>Instalar desde el mercado de DSH Desktop</summary>

Todos los plugins de PerryLink están en el mercado integrado de DSH Desktop: **Market → Sources → Add source → pega** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ selecciona**. La instalación sigue requiriendo la verificación de identidad npm del mercado y tu confirmación.

</details>

## Capacidades clave

- **Tarifas versionadas** — `freight_ratecard` con `set` guarda una tarifa y `list` las lee todas; dos versiones del mismo transportista con ventanas de vigencia solapadas se rechazan en voz alta (`E_FREIGHT_RATE_OVERLAP`), y un `effective_to` ausente significa que la versión queda abierta; volver a definir el mismo `carrier+version` se rechaza (`E_FREIGHT_RATE_DUPLICATE`) salvo que se pase `replace: true`.
- **Auditoría y varianza por envío** — `freight_audit` analiza el CSV de facturas, calcula el coste esperado y la varianza por envío (en céntimos), escribe el resultado por envío en el dominio de almacenamiento local y devuelve la lista de envíos atípicos.
- **Resumen de recuperación** — `freight_recovery_summary` agrega cobro excesivo, cobro insuficiente y neto para un transportista/versión; solo lectura, nunca sobrescribe las facturas guardadas.
- **Exportación de disputa** — `freight_dispute` selecciona solo varianzas distintas de cero y exporta un CSV de revisión de disputa; los campos de texto se neutralizan contra inyección de fórmulas, la ruta pasa por la guardia safe-path y no se envía nada al transportista.
- **Exportación de hoja de trabajo** — `freight_export` escribe `billed/expected/variance` por envío en una sola hoja xlsx y devuelve la ruta y el número de filas.
- **Consulta de tarifa de zona** — `freight_zone_lookup` lee un CSV público de zona/tarifa y devuelve la tarifa publicada para una zona; solo lectura, nunca se suma al cálculo de auditoría.
- **Higiene de tarifas y recargos** — `freight_ratecard_validate` comprueba campos monetarios, porcentaje de combustible, ventana de vigencia y solape de versiones; `freight_accessorial_check` comprueba tipo de recargo, importe entero, duplicados, pertenencia a la lista acordada y tope total.
- **Puramente local** — sin llamadas HTTP / DNS / WebSocket en el código; sin conexiones a TMS ni a sistemas de transportistas, nada se sube.

### Superficie de herramientas

Los nombres de las herramientas son una API estable. Las herramientas que escriben archivos locales se marcan **R1 (escritura local)** y las de solo lectura **R0**. `freight_audit` escribe los resultados por envío en el dominio de almacenamiento local, así que también se marca R1.

| Herramienta | Propósito | Riesgo |
|---|---|---|
| `freight_ratecard` | Registrar/versionar una tarifa de flete; `set` escribe, `list` es de solo lectura | R1 escritura local (`set`) |
| `freight_audit` | Auditar facturas del transportista contra la tarifa; escribir esperado/varianza por envío | R1 escritura local |
| `freight_zone_lookup` | Consultar una tabla pública de zona/tarifa | R0 solo lectura |
| `freight_recovery_summary` | Resumir cobro excesivo/insuficiente/neto | R0 solo lectura |
| `freight_dispute` | Exportar un CSV de varianzas para revisión de disputa | R1 escritura local |
| `freight_export` | Exportar la hoja xlsx de auditoría | R1 escritura local |
| `freight_ratecard_validate` | Higiene de tarifas: campos monetarios, combustible, vigencia, solape | R0 solo lectura |
| `freight_accessorial_check` | Validación de recargos: tipo, importe, duplicados, lista acordada, tope | R0 solo lectura |

### Entrada y salida

Entrada:

- CSV de facturas: UTF-8, cabecera `shipment_id,weight_kg,billed`; `billed` lleva el importe (p. ej. `23.00`) y `weight_kg` es un número positivo.
- JSON de tarifa: `carrier`, `version`, `base_cents`, `per_kg_cents`, `fuel_pct`, `effective_from`, `effective_to` opcional.
- CSV de zonas: cabecera `zone,list_rate`; `list_rate` va en unidades monetarias y la herramienta lo convierte a céntimos.
- Tamaño: mantén cada lote ≤5 MB (unos 20.000 envíos); la muestra incluida tiene 12 envíos, unos 0,3 KB.
- Origen: exporta del TMS o del estado mensual del transportista y guarda como CSV; el archivo original nunca se modifica.

Salida:

- Resumen en terminal: número de facturas, facturas atípicas, varianza total, cobro excesivo/insuficiente/neto, tarifa de zona e incidencias de tarifa/recargos.
- Archivos: la hoja `xlsx` (`billed/expected/variance` por envío) y el `CSV` de disputa, bajo `$DSH_HOME/storages/dsh-freight-audit/exports/`; la factura original no se toca.
- Archivo de oro de la muestra: `samples/quickstart/expected/result.json` (producido por una mockup ilustrativo (salida real renderizada)).

### Ejemplos

Muestra sintética incluida (se publica con el paquete, no son datos reales de transportistas):

```sh
node samples/quickstart/run.mjs          # resumen legible
node samples/quickstart/run.mjs --json   # resultado canónico (origen del archivo de oro)
node samples/quickstart/run.mjs --check  # compara con el oro; termina con quickstart ok
```

![Salida real de la ejecución del quickstart de dsh-freight-audit](https://raw.githubusercontent.com/PerryLink/dsh-freight-audit/main/docs/assets/quickstart.png)

*La captura es la salida real de terminal de `node samples/quickstart/run.mjs --check`; el comando y los hashes de salida están en `screenshots.json` (mockup ilustrativo (salida real renderizada) del 2026-11-02), y el archivo de oro es `samples/quickstart/expected/result.json`.*

![Salida real de la ejecución del quickstart de dsh-freight-audit](https://raw.githubusercontent.com/PerryLink/dsh-freight-audit/main/docs/assets/dsh-freight-audit-demo.gif)

*La versión animada de la misma ejecución.*

Aceptación con fixture pública: repite `node scripts/acceptance.mjs`; detalle en `ACCEPTANCE.csv`:

| req_id | metric | threshold | actual | pass | source | counted |
|---|---|---|---|---|---|---|
| SKU-12-A01 | Análisis de facturas (30) | 30/30 | 30 | true | public/synthetic | false |
| SKU-12-A02 | Facturas atípicas | 5 | 5 | true | public/synthetic | false |
| SKU-12-A03 | Varianza total (céntimos) | 500 | 500 | true | public/synthetic | false |
| SKU-12-A04 | Hoja del libro de trabajo | 1 | 1 | true | public/synthetic | false |
| SKU-12-A05 | Tarifa pública de zona | 2327 | 2327 | true | public/synthetic | false |
| SKU-12-A06 | Neto de recuperación | 100 | 100 | true | public/synthetic | false |
| SKU-12-A07 | Detección de solape de tarifas | 1 | 1 | true | public/synthetic | false |
| SKU-12-A08 | Validación de recargos | 1 | 1 | true | public/synthetic | false |
| PS1-QS01 | La muestra quickstart coincide con el oro | 1/1 | 1 | true | synthetic/quickstart | true |

*Las filas SKU son comprobaciones de fixture pública/sintética (`counted=false`); PS1-QS01 es una reproducción local de la muestra incluida (`counted=true`). Ninguna es una ejecución de cliente y no se inventa salida.*

## Configuración

Este plugin no tiene claves `Config` de Schemastery — `cordis.patch.yml` solo `insert` una fila (ver «Instalación en tres pasos»), así que no hay ninguna clave de plugin que sobrescribir. Los campos de la tarifa se pasan al llamar a `freight_ratecard`:

| Campo | Tipo | Significado |
|---|---|---|
| `carrier` | string, obligatorio | Id del transportista, p. ej. `SYN-LTL` |
| `version` | string, obligatorio | Versión de la tarifa, p. ej. `v2026` |
| `base_cents` | entero no negativo (céntimos) | Precio base por envío |
| `per_kg_cents` | entero no negativo (céntimos/kg) | Precio por kilogramo |
| `fuel_pct` | número 0–100 | Porcentaje de recargo de combustible; esperado = (base + per_kg × peso) × (1 + fuel_pct/100) |
| `effective_from` | `YYYY-MM-DD` | Fecha de inicio de vigencia |
| `effective_to` | `YYYY-MM-DD`, opcional | Fecha de fin de vigencia; omitida = `9999-12-31` |

Entradas de factura y zona:

| Entrada | Cabecera | Regla |
|---|---|---|
| CSV de facturas | `shipment_id,weight_kg,billed` | Importe con dos decimales como máximo; peso positivo; una columna ausente eleva `E_FREIGHT_CSV_INVALID` |
| CSV de zonas | `zone,list_rate` | `zone` es un entero; `list_rate` va en unidades monetarias |

La ubicación de almacenamiento se puede sobrescribir con la variable de entorno `DSH_FREIGHT_HOME`; por defecto es `$DSH_HOME/storages/dsh-freight-audit`.

<details>
<summary>Valores completos: tipos de recargo y códigos de error</summary>

`freight_accessorial_check` entiende 12 tipos de recargo: `fuel`, `detention`, `liftgate`, `residential`, `inside_delivery`, `appointment`, `oversize`, `hazmat`, `waiting_time`, `reweigh`, `redelivery`, `storage`.

Los errores siguen un formato único — mensaje llano, código `E_XXX` y siguiente paso. Los códigos incluyen: `E_FREIGHT_CSV_INVALID`, `E_FREIGHT_RATE_MISSING`, `E_FREIGHT_RATE_OVERLAP`, `E_FREIGHT_RATE_DUPLICATE`, `E_FREIGHT_EXPORT_FAILED`, `E_FREIGHT_PATH_INVALID`, `E_FREIGHT_PATH_NOT_ALLOWED`. Las herramientas de validación y recargos también devuelven `E_FREIGHT_RATE_INVALID` y códigos de incidencia `E_FREIGHT_ACCESSORIAL_*`. Síntoma/causa/acción por código: [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

</details>

## FAQ

<details>
<summary>¿Dónde viven los datos? ¿Se modifican mis facturas?</summary>

Las tarifas y los resultados por envío se escriben solo en el dominio de almacenamiento local `$DSH_HOME/storages/dsh-freight-audit` (las tablas `rates` / `bills`); la hoja xlsx y el CSV de disputa van a su subdirectorio `exports/`. El CSV de entrada lo lee la sesión y se pasa a las herramientas como argumentos — la factura original nunca se modifica y no se sube nada.

</details>

<details>
<summary>No se instala, ¿qué hago?</summary>

Confirma DSH `>=0.2.1-rc.3 <0.4.0 || >=0.2.3-0 <0.3.0-0` y Node `>=24.9.0 <25`, y reintenta con un `DSH_HOME` nuevo; los pasos completos están en [TROUBLESHOOTING.md](TROUBLESHOOTING.md), punto 1.

</details>

<details>
<summary>Los números no cuadran, ¿qué reviso?</summary>

Primero ejecuta `node samples/quickstart/run.mjs --check`; luego comprueba que la cabecera de la factura sea exactamente `shipment_id,weight_kg,billed` y que los importes lleven dos decimales. La varianza = importe facturado − importe esperado de la tarifa, en céntimos; el esperado usa solo peso y combustible, mientras que la tarifa de zona y los recargos son herramientas de solo lectura separadas y nunca se suman al importe esperado.

</details>

<details>
<summary>¿Puede procesar mis facturas reales?</summary>

Se ejecuta en local, pero el paquete es alpha y solo está verificado con datos públicos/sintéticos — no constituye una conclusión de auditoría ni de reclamación. Anonimiza los datos reales antes de usarlos y no pegues facturas reales de transportistas en un issue.

</details>

<details>
<summary>¿Hace llamadas de red o sube datos?</summary>

No. Las herramientas, la muestra y las exportaciones se ejecutan en tu máquina; el código no contiene llamadas HTTP / DNS / WebSocket.

</details>

## Límites de seguridad

- **Sin red, sin llamadas a un modelo.** Salvo que una herramienta lo indique, no hay llamadas a modelo ni de red; la entrada y la salida permanecen locales.
- **Las facturas originales nunca se modifican.** Las escrituras solo caen en `$DSH_HOME/storages/dsh-freight-audit` (estado de tarifas/facturas y `exports/*.xlsx`, `exports/*.csv`).
- **Guardia contra path traversal en la exportación.** El nombre de archivo exportado debe coincidir con `[A-Za-z0-9._-]{1,120}`, la ruta resuelta debe quedar dentro del directorio de exportación y se re-ancla tras `realpath`; una salida fuera eleva `E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED`.
- **Guardia contra inyección de fórmulas en el CSV de disputa.** Los campos de texto que empiezan por `=`, `+`, `-` o `@` reciben un `'` delante antes de citarse/escaparse; el dinero usa campos numéricos para que una varianza negativa no se confunda con una fórmula.
- **Errores uniformes, fallos en voz alta.** Los errores siguen un formato único — mensaje llano, código `E_XXX` y siguiente paso; el detalle técnico (`detail`) se reserva para el log y nunca se incorpora al mensaje visible.
- **Solo datos públicos/sintéticos.** El repositorio no contiene datos ni evidencia de clientes; cada fila de aceptación declara su origen y su estado `counted`.

## Permisos y datos

- **Lee**: los CSV de facturas de flete, el JSON de tarifa y la tabla de tarifas de zona que indiques; ningún otro directorio.
- **Escribe**: `$DSH_HOME/storages/dsh-freight-audit` (estado de tarifas y facturas por envío, `exports/*.xlsx`, `exports/*.csv`); la factura original intacta.
- **Red**: no (sin llamadas HTTP / DNS / WebSocket en el código).
- **Sistemas externos**: ninguno (sin conexiones a TMS ni a sistemas de transportistas, sin subidas).
- **Frontera de datos**: verificado solo con muestras públicas/sintéticas; sin datos ni evidencia de clientes.
- **Mantenimiento activo**: las nuevas funciones y el endurecimiento llegan en versiones alpha.

## Limitaciones conocidas

- **Verificado solo con datos públicos/sintéticos.** `EVIDENCE.md` registra 0 transportistas reales, 30 facturas sintéticas y 4 filas aprobadas; las filas SKU de `ACCEPTANCE.csv` son `counted=false`, y PS1-QS01 es una reproducción local de la muestra con `counted=true`.
- **Alpha / parcial / no contabilizado / no GA.** Sin promesa de producción; no constituye una conclusión de auditoría, reclamación ni pago.
- **Solo conciliación local, sin envío de reclamaciones.** No se conecta a portales de transportistas, no envía el archivo de disputa y no sustituye una reclamación formal ni un proceso legal.
- **Restricciones de formato de entrada.** La cabecera de la factura debe coincidir literalmente (una columna ausente eleva `E_FREIGHT_CSV_INVALID`); los importes llevan como máximo dos decimales; el peso debe ser positivo; cada lote ≤5 MB.
- **`replace: true` sobrescribe la tarjeta de tarifas en el mismo sitio.** La tarjeta anterior para el mismo `carrier+version` no se conserva como historial; sube la versión o guarda una copia si necesitas la tarjeta antigua.
- **La fórmula de auditoría usa solo peso y combustible.** Esperado = (base + per_kg × peso) × (1 + fuel_pct/100); la tarifa de zona y los recargos son herramientas de solo lectura separadas y no se suman al importe esperado.
- **Los límites exactos por herramienta** son la tabla de herramientas de arriba más `ACCEPTANCE.csv`.

## Compatibilidad

| Superficie | Estado |
|---|---|
| Harness | DeepSeek Harness `>=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` (`engines.dsh` en `package.json`) |
| Node | `>=24.9.0 <25` (`.nvmrc`: 24) |
| Plataformas | Dondequiera que DSH se ejecute; solo archivos locales |
| Datos | Sin red, sin llamadas a un modelo, sin subidas |

## Ecosistema y calidad

- [Espejo en Gitee](https://gitee.com/perrylink/dsh-freight-audit) (espejo sincronizado; GitHub es el canónico)
- [Página del plugin en dshfind](https://dshfind.com/plugins/PerryLink/dsh-freight-audit) (instalaciones y ranking)
- [DSH Market](https://dsh.market/) (listado)
- **Canal de la tienda 1024**: `npm i -g dsh1024` una vez, luego `dsh1024 plugin --profile <profile> add dsh-freight-audit` (cuenta en el ranking de instalaciones de [deepseek1024.com](https://deepseek1024.com))
- [Índice de dominio](https://perrylink.github.io/dsh-plugins/) · [Familia de checkers](https://perrylink.github.io/zh/checkers/)

### Trabajo relacionado y checkers

Paquetes hermanos e índices de la familia: [dsh-hs-candidate](https://github.com/PerryLink/dsh-hs-candidate) · [dsh-pim-lint](https://github.com/PerryLink/dsh-pim-lint)

Cada checker es un paquete independiente con su propio paquete de reglas y versión; instala solo los que necesites:

| Paquete | Por qué es relevante |
|---|---|
| [`dsh-demurrage-ledger`](https://github.com/PerryLink/dsh-demurrage-ledger) | Integridad y aritmética del libro de demoras/detenciones |
| [`dsh-lc-doc-check`](https://github.com/PerryLink/dsh-lc-doc-check) | Lista de presentación y fechas de la carta de crédito |
| [`dsh-customs-doc-check`](https://github.com/PerryLink/dsh-customs-doc-check) | Consistencia de los documentos de declaración aduanera |

## Desarrollo

```sh
pnpm install --frozen-lockfile                            # node >=24.9.0 <25
pnpm build && pnpm lint && pnpm typecheck && pnpm test    # build tsc + lint + 29 casos node --test
pnpm gate:sku12                                           # puerta de aceptación (ACCEPTANCE.csv)
node scripts/acceptance.mjs                               # repetir la aceptación pública/sintética
node samples/quickstart/run.mjs --check                   # muestra sintética; debe imprimir quickstart ok
```

Versión actual `0.2.13` (coincide con `package.json`). Pruebas: `node --test test/*.test.mjs` (10 archivos de prueba, 29 casos; `pnpm test` compila primero). El diagrama de estructura y los banners hero programáticos se siguen generando con [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python/Pillow para el hero bilingüe 1440×576 claro/oscuro y SVG escrito a mano para el par de estructura 1100×660 claro/oscuro compartido por los cinco idiomas; se pueden repetir: `python scripts/gen-readme-assets.py`); el **hero del README es ahora una captura real**, `docs/assets/dsh-freight-audit-tool-card-2026-12-13.png`, tomada con Playwright después de que la interfaz web de DSH v0.3.0-rc.1 renderizara una sesión fixture con la salida real de la herramienta creada por la tubería de `00-live/fleet-2026-12-13/assets/toolview-capture/` en un `DSH_HOME` aislado (2026-12-13). Los banners hero antiguos generados y el diagrama de flujo permanecen en `docs/assets/` para enlaces externos.

Topics: `deepseek-harness`, `dsh`, `dsh-plugin`, `freight`, `audit`, `logistics`, `perrylink`, `ratecard`

## Familia y agradecimientos

Este proyecto forma parte de la familia de plugins de DeepSeek Harness de [PerryLink](https://github.com/PerryLink) (todos Apache-2.0). Si te resulta útil, **una estrella ayuda a que la siguiente persona lo encuentre** — no hay nada bloqueado tras ella.

- [@PerryLink](https://github.com/PerryLink) — creador y mantenedor: el motor de versionado de tarifas y auditoría por envío, las ocho herramientas `freight_*`, la muestra quickstart y la suite de aceptación, y la documentación en cinco idiomas.

<details>
<summary>Desplegar todos los plugins</summary>

| Plugin | Estado |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## Licencia

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-freight-audit contributors; ver también `NOTICE` y `THIRD-PARTY-NOTICES`.

<p align="center"><sub>Apache-2.0 · Plugin de la comunidad, no afiliado a DeepSeek.</sub></p>
