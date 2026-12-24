# dsh-freight-audit

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | Español | [Português](README-pt.md) | [हिन्दी](README-hi.md)

Complemento sin conexión de versionado de tarifas de flete, auditoría de facturas de transportistas, resumen de recuperación y exportación de variaciones/disputas para DeepSeek Harness (DSH). Calcula cargos esperados en centavos enteros localmente con cero llamadas de red o a modelos.

![dsh-freight-audit tool card](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Descripción general

`dsh-freight-audit` registra 8 herramientas sin conexión que cubren tarifarios versionados de transportistas con protección contra solapamientos, auditoría envío por envío de facturas CSV (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), seguimiento de variaciones en centavos enteros, resúmenes de sobrecargo/subcargo/recuperación neta, exportaciones CSV de disputas protegidas contra inyección de fórmulas, papeles de trabajo `.xlsx`, además de consultas de solo lectura de tarifas por zona, validación de tarifarios y comprobaciones de 12 tipos de cargos accesorios. Actualmente en `alpha` con datos sintéticos públicos.

## Inicio rápido

1. Instala el complemento en tu perfil DSH:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

2. Ejecuta la comprobación sintética de inicio rápido incluida (espera `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Registra un tarifario con `freight_ratecard`, audita facturas de transportistas con `freight_audit` y genera resúmenes y exportaciones mediante `freight_recovery_summary`, `freight_dispute` y `freight_export`.

![dsh-freight-audit quickstart output](docs/assets/quickstart.png)

## Capacidades principales

- **Tarifarios versionados con protección contra solapamientos**: `freight_ratecard` almacena y lista tarifarios de transportistas, rechazando vigencias solapadas (`E_FREIGHT_RATE_OVERLAP`) y entradas duplicadas `carrier+version` (`E_FREIGHT_RATE_DUPLICATE` salvo `replace: true`).
- **Auditoría en centavos enteros y resumen de recuperación**: `freight_audit` calcula cargos esperados y variaciones en centavos en la tabla local `bills`; `freight_recovery_summary` resume sobrecargos, subcargos y recuperación neta en modo solo lectura.
- **Exportación CSV de disputas y papel de trabajo `.xlsx`**: `freight_dispute` exporta envíos con variación distinta de cero a un CSV neutralizado contra inyección de fórmulas; `freight_export` genera un libro `.xlsx` por envío con `billed/expected/variance`.
- **Herramientas auxiliares de solo lectura**: `freight_zone_lookup` consulta tarifas públicas por zona, `freight_ratecard_validate` valida campos y vigencias de tarifarios, y `freight_accessorial_check` valida 12 tipos de cargos accesorios, montos enteros, duplicados y topes.

## Cómo funciona

![dsh-freight-audit workflow diagram](docs/assets/dsh-freight-audit-flow-v5-light.svg)

Los CSV de facturas y JSON de tarifarios ingresan al motor local, que calcula `round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))` por envío y registra las variaciones en centavos enteros (`billed - expected`) en `$DSH_HOME/storages/dsh-freight-audit` (tablas `rates` y `bills`). Ambas herramientas de exportación R1 escriben CSV de disputas y libros `.xlsx` en `exports/` bajo confinamiento estricto por `realpath`.

## Comandos, herramientas e interfaz

Este complemento registra 8 herramientas DSH (R0 solo lectura, R1 escritura local) y no añade interfaz Web personalizada ni comandos barra:

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Registra o lista tarifarios versionados con controles de solapamiento/duplicado |
| `freight_audit` | R1 (escritura local) | Audita CSV de facturas contra un tarifario y guarda cargos esperados y variaciones en centavos |
| `freight_zone_lookup` | R0 (solo lectura) | Consulta tarifas públicas por zona desde CSV (independiente del cálculo de auditoría) |
| `freight_recovery_summary` | R0 (solo lectura) | Resume sobrecargos, subcargos y recuperación neta por transportista/versión |
| `freight_dispute` | R1 (escritura local) | Exporta envíos con variación distinta de cero a un CSV seguro contra fórmulas |
| `freight_export` | R1 (escritura local) | Exporta papel de trabajo `.xlsx` por envío (`billed/expected/variance`) |
| `freight_ratecard_validate` | R0 (solo lectura) | Valida importes de tarifario, porcentaje de combustible, vigencias y solapamientos |
| `freight_accessorial_check` | R0 (solo lectura) | Valida 12 tipos de accesorios, centavos enteros, duplicados y topes totales |

Consulta [docs/configuration.md](docs/configuration.md) para ver los esquemas de campos, encabezados CSV y códigos de error.

## Configuración

No se exponen claves Schemastery `Config`; sobrescribe la raíz de almacenamiento local mediante variable de entorno:

| Variable de entorno | Predeterminado | Descripción |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Raíz de almacenamiento local (`rates`, `bills` y `exports/`) |

Consulta [docs/configuration.md](docs/configuration.md) para esquemas de tarifario, encabezados CSV y tipos de cargos accesorios.

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo sin conexión**: Cero llamadas HTTP, DNS o WebSocket; nunca se conecta a portales TMS/transportistas, nunca envía disputas automáticamente y nunca modifica los CSV de entrada originales.
- **Protección contra traversal de rutas y fórmulas CSV**: Los nombres de exportación deben cumplir `[A-Za-z0-9._-]{1,120}` y permanecer dentro de `exports/` tras `realpath` (`E_FREIGHT_PATH_INVALID` / `E_FREIGHT_PATH_NOT_ALLOWED`); las celdas de texto que empiezan por `=`, `+`, `-` o `@` llevan prefijo `'` en CSV de disputas.
- **Límites de alcance y estado alpha**: Validado únicamente con datos públicos/sintéticos y no sustituye reclamaciones formales ni procesos legales; `freight_audit` calcula únicamente peso + combustible (tarifas por zona y accesorios son herramientas separadas de solo lectura); tamaño de lote recomendado ≤ 5 MB por CSV.

## Compatibilidad

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **5,592** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-freight-audit); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

Dependencias de ejecución: `fflate`, `xlsx`, `zod`.

## Extensiones y uso avanzado

- **Canalización AP de logística**: Preverifica contratos con `freight_ratecard_validate` y `freight_accessorial_check`, y luego pasa los libros de `freight_export` a `dsh-excel-reconcile` o `dsh-ap-three-way`.
- **Aislamiento por cliente**: Define `DSH_FREIGHT_HOME` por unidad de negocio o periodo de auditoría para mantener aislados tarifarios y exportaciones.

## Preguntas frecuentes

**¿El complemento modifica mi CSV original de facturas del transportista?**
No. Las facturas se pasan desde la sesión y todo el estado persistido y las exportaciones se escriben bajo `DSH_FREIGHT_HOME` y su carpeta `exports/`.

**¿Por qué las tarifas por zona o cargos accesorios no se suman automáticamente en `freight_audit`?**
`freight_audit` calcula cargos deterministas de peso + combustible a partir del tarifario; `freight_zone_lookup` y `freight_accessorial_check` son intencionalmente comprobaciones R0 de solo lectura separadas.

**¿Cómo resuelvo `E_FREIGHT_RATE_OVERLAP` o `E_FREIGHT_RATE_DUPLICATE`?**
Comprueba si un tarifario anterior omitió `effective_to` (tratado como abierto hasta `9999-12-31`), o pasa `replace: true` cuando actualices intencionalmente un `carrier+version` existente.

## Ecosistema e interoperabilidad

`dsh-freight-audit` es el componente de auditoría de facturación de fletes de la suite de cadena de suministro y finanzas DSH de PerryLink, combinándose con `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` y `dsh-deliverables`. Explora el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Publicado bajo la licencia [Apache-2.0](LICENSE). Complemento comunitario, no afiliado a DeepSeek.

<!-- automd:footer -->
