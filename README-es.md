# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

Plugin local y sin conexión para DeepSeek Harness (DSH) orientado al versionado de tarifas de transporte, auditoría de facturas de transportistas, resumen de recuperación y exportación de hojas `.xlsx` y CSV de disputas en centavos enteros.

![Tarjeta de herramienta dsh-freight-audit](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## Descripción general

`dsh-freight-audit` registra 8 herramientas sin conexión que cubren tarifas versionadas con protección frente a solapamientos, auditoría envío por envío de facturas CSV (`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`), resúmenes de sobrecargos/subcargos/recuperación neta, exportación de CSV de disputas protegidos contra inyección de fórmulas, papeles de trabajo `.xlsx`, consulta de tarifas por zona, validación de tarifarios y verificación de 12 cargos accesorios.

## Inicio rápido

1. Instala el plugin en tu perfil DSH:

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### Primer prompt recomendado

> Tengo un lote de facturas de transportista; compáralas envío por envío contra la tarifa y calcula sobrecargos, subcargos y monto a recuperar.

*(Muestra incluida: `samples/quickstart/input/bills.csv`)*

2. Ejecuta la verificación sintética incluida (espera `quickstart ok`):

```bash
node samples/quickstart/run.mjs --check
```

3. Registra la tarifa con `freight_ratecard`, audita las facturas con `freight_audit` y genera resúmenes y exportaciones con `freight_recovery_summary`, `freight_dispute` y `freight_export`.

![Salida rápida dsh-freight-audit](docs/assets/quickstart.png)

## Capacidades principales

- **Tarifarios versionados con control de conflictos**: `freight_ratecard` rechaza solapamientos de vigencia (`E_FREIGHT_RATE_OVERLAP`) y versiones duplicadas (`E_FREIGHT_RATE_DUPLICATE` salvo `replace: true`).
- **Auditoría en centavos enteros y resumen de recuperación**: `freight_audit` persiste cargos esperados y diferencias en `bills`; `freight_recovery_summary` consolida sobrecargos, subcargos y recuperación neta.
- **CSV de disputas y papeles de trabajo `.xlsx`**: `freight_dispute` exporta diferencias no nulas con neutralización de fórmulas; `freight_export` genera el libro `.xlsx` con `billed/expected/variance`.
- **Herramientas auxiliares de solo lectura**: `freight_zone_lookup`, `freight_ratecard_validate` y `freight_accessorial_check` (12 tipos accesorios).

## Cómo funciona

![Diagrama de flujo dsh-freight-audit](docs/assets/dsh-freight-audit-flow-v5-light.svg)

El motor local calcula el cargo esperado por envío y guarda las diferencias `billed - expected` en `$DSH_HOME/storages/dsh-freight-audit` (`rates` y `bills`); ambas herramientas R1 escriben únicamente en `exports/` bajo confinamiento `realpath`.

## Comandos, herramientas e interfaz

Registra 8 herramientas DSH (R0 solo lectura, R1 escritura local):

| Herramienta | Nivel de riesgo | Propósito |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | Registrar y listar tarifarios versionados con control de conflictos |
| `freight_audit` | R1 (escritura local) | Auditar CSV de facturas contra un tarifario y guardar diferencias |
| `freight_zone_lookup` | R0 (solo lectura) | Consultar tarifas públicas por zona en CSV |
| `freight_recovery_summary` | R0 (solo lectura) | Resumir sobrecargos, subcargos y recuperación neta |
| `freight_dispute` | R1 (escritura local) | Exportar CSV seguro de disputas para envíos con diferencia |
| `freight_export` | R1 (escritura local) | Exportar libro `.xlsx` `billed/expected/variance` |
| `freight_ratecard_validate` | R0 (solo lectura) | Validar importes, recargo de combustible, fechas y solapamientos |
| `freight_accessorial_check` | R0 (solo lectura) | Validar 12 cargos accesorios, duplicados y límites |

Consulta [docs/configuration.md](docs/configuration.md) para esquemas y códigos de error.

## Configuración

No expone claves `Config` de Schemastery; puedes sobrescribir el directorio local mediante variable de entorno:

| Variable de entorno | Valor predeterminado | Descripción |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | Raíz de almacenamiento local (`rates`, `bills`, `exports/`) |

Más detalles en [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo local y sin red**: cero llamadas HTTP/DNS/WebSocket; nunca se conecta a TMS o portales de transportistas ni modifica los CSV originales.
- **Protección de rutas y fórmulas CSV**: nombres limitados a `[A-Za-z0-9._-]{1,120}` confinados con `realpath` dentro de `exports/`; las celdas iniciadas en `=`, `+`, `-` o `@` se neutralizan con `'`.
- **Alcance `alpha`**: validado con datos sintéticos; no sustituye reclamaciones formales ni acciones legales. Tamaño recomendado ≤ 5 MB por CSV.

## Compatibilidad

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (adaptado al modo PTC predeterminado de `0.4.1-alpha.1`) · License: Apache-2.0
<!-- /automd:compat -->

Dependencias en tiempo de ejecución: `fflate`, `xlsx`, `zod`.

## Extensiones y uso avanzado

- **Flujo de cuentas por pagar logísticas**: valida contratos con `freight_ratecard_validate` y `freight_accessorial_check`, y enlaza los `.xlsx` con `dsh-excel-reconcile` o `dsh-ap-three-way`.
- **Aislamiento por cliente**: define `DSH_FREIGHT_HOME` distinto por unidad de negocio o periodo.

## FAQ

**¿Modifica mi CSV original de facturas?**
No. Todo el estado y las exportaciones se guardan bajo `DSH_FREIGHT_HOME` y su carpeta `exports/`.

**¿Por qué las tarifas de zona y accesorios no se suman automáticamente en `freight_audit`?**
`freight_audit` calcula de forma determinista peso + combustible; las consultas de zona y cargos accesorios son herramientas R0 independientes.

**¿Cómo resuelvo `E_FREIGHT_RATE_OVERLAP` o `E_FREIGHT_RATE_DUPLICATE`?**
Verifica si una versión previa omitió `effective_to` (se trata como `9999-12-31`), o pasa `replace: true` para actualizar una versión existente.

## Ecosistema e interoperabilidad

Forma parte de la familia de plugins DSH de PerryLink junto con `dsh-excel-reconcile`, `dsh-ap-three-way`, `dsh-demurrage-ledger` y `dsh-deliverables`. Catálogo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run check
```

Publicado bajo licencia [Apache-2.0](LICENSE).
