export interface FreightRateSnapshot {
  readonly snapshotId: string;
  readonly effectiveFrom: string;
  readonly effectiveTo: string;
  readonly fuelSurchargeBps: number;
  readonly toleranceCents: bigint;
}

export interface FreightInvoiceLine {
  readonly shipmentId: string;
  readonly contractedBaseText: string;
  readonly billedBaseText: string;
  readonly billedFuelText: string;
  readonly accessorialText?: string;
}

export interface FreightAuditFinding {
  readonly shipmentId: string;
  readonly expectedTotalFormatted: string;
  readonly billedTotalFormatted: string;
  readonly varianceFormatted: string;
  readonly status: 'pass' | 'overbilled' | 'underbilled';
}

export interface DomainResultV1<T> {
  readonly schemaVersion: 'DomainResult/v1';
  readonly domain: 'freight-audit';
  readonly pinnedSnapshotId: string;
  readonly data: T;
  readonly warnings: readonly string[];
}

function parseCents(raw: string): bigint {
  const s = raw.trim();
  const paren = s.startsWith('(') && s.endsWith(')');
  const clean = (paren ? s.slice(1, -1) : s).replace(/[,_\s¥$]/g, '');
  const neg = paren || clean.startsWith('-');
  const [w, f = ''] = clean.replace(/^[+-]/, '').split('.');
  const v = BigInt(w ?? '0') * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
  return neg ? -v : v;
}

function formatCents(v: bigint): string {
  const neg = v < 0n;
  const abs = neg ? -v : v;
  return `${neg ? '-' : ''}${(abs / 100n).toString()}.${(abs % 100n).toString().padStart(2, '0')}`;
}

export function auditFreightInvoicesV2(
  lines: readonly FreightInvoiceLine[],
  snapshot: FreightRateSnapshot,
  asOfDate: string,
): DomainResultV1<readonly FreightAuditFinding[]> {
  const warnings: string[] = [];
  if (asOfDate < snapshot.effectiveFrom || asOfDate > snapshot.effectiveTo) {
    warnings.push(`Rate card snapshot ${snapshot.snapshotId} is outside effective period.`);
  }
  const findings: FreightAuditFinding[] = lines.map((line) => {
    const base = parseCents(line.contractedBaseText);
    const expectedFuel = (base * BigInt(snapshot.fuelSurchargeBps) + 5000n) / 10000n;
    const accessorial = line.accessorialText ? parseCents(line.accessorialText) : 0n;
    const expectedTotal = base + expectedFuel + accessorial;
    const billedTotal = parseCents(line.billedBaseText) + parseCents(line.billedFuelText) + accessorial;
    const variance = billedTotal - expectedTotal;
    const absVar = variance < 0n ? -variance : variance;
    const status = absVar <= snapshot.toleranceCents ? 'pass' : variance > 0n ? 'overbilled' : 'underbilled';
    return {
      shipmentId: line.shipmentId,
      expectedTotalFormatted: formatCents(expectedTotal),
      billedTotalFormatted: formatCents(billedTotal),
      varianceFormatted: formatCents(variance),
      status,
    };
  });
  return {
    schemaVersion: 'DomainResult/v1',
    domain: 'freight-audit',
    pinnedSnapshotId: snapshot.snapshotId,
    data: findings,
    warnings,
  };
}
