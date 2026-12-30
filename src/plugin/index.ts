import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { createTools } from './tools.js'
import { openFreight } from './storage.js'

export const name = 'dsh-freight-audit'
export const inject = ['tools', 'storageDomain']
export { auditFreightInvoicesV2 } from '../v2-domain-ops.js'
export type {
  FreightAuditFinding,
  FreightInvoiceLine,
  FreightRateSnapshot,
} from '../v2-domain-ops.js'

export async function apply(ctx: Context): Promise<void> {
  const baseDir =
    process.env.DSH_FREIGHT_HOME ??
    path.join(process.env.DSH_HOME ?? process.cwd(), 'storages', 'dsh-freight-audit')
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; uid?: number | null; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const { rates, bills } = await openFreight(ctx)
  if (fiber?.isDisposed || fiber?.signal?.aborted || fiber?.uid === null) return
  const registerTools = () => {
    const disposers = createTools({ rates, bills, baseDir }).map((t) => ctx.tools.register(t))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-freight-audit: tools')
  else registerTools()
}
