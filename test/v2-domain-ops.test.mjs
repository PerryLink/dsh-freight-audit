import test from 'node:test';
import assert from 'node:assert/strict';
import { auditFreightInvoicesV2 } from '../lib/v2-domain-ops.js';

test('auditFreightInvoicesV2 detects fuel surcharge overbilling with BigInt precision', () => {
  const res = auditFreightInvoicesV2(
    [
      {
        shipmentId: 'SHP-1',
        contractedBaseText: '2,000.00',
        billedBaseText: '2,000.00',
        billedFuelText: '300.00',
      },
    ],
    {
      snapshotId: 'frt-2026-q2',
      effectiveFrom: '2026-04-01',
      effectiveTo: '2026-06-30',
      fuelSurchargeBps: 1200,
      toleranceCents: 100n,
    },
    '2026-05-10',
  );
  assert.equal(res.schemaVersion, 'DomainResult/v1');
  assert.equal(res.data[0]?.expectedTotalFormatted, '2240.00');
  assert.equal(res.data[0]?.varianceFormatted, '60.00');
  assert.equal(res.data[0]?.status, 'overbilled');
});
