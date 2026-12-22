// Kota Bandı ile ortak klasör: ofis oradan yalnız bandın yazdığı limit tahminini (`kota-tahmin.json`) okur, hiçbir şey
// yazmaz ve silmez. Klasörün adı bandın eski sürümlerinden kalmadır; içindeki sohbet ayarları bandındır, ofis bakmaz.
import type { EngineInterface } from 'claude-code'

const FOLDER = 'claude-auto-compact'

let base: string | undefined

async function folder($: EngineInterface): Promise<string | undefined> {
  if (base) return base
  try {
    base = await locate($)
  } catch {
    base = undefined
  }

  return base
}

async function locate($: EngineInterface): Promise<string | undefined> {
  const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
  const config = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? (home ? `${home}/.claude` : undefined)
  base = config ? `${config.replace(/\\/g, '/')}/plugins/data/${FOLDER}` : undefined

  return base
}

/**
 * What Claude's own context bar reads: the tokens over ITS window (`breakdown.rawMaxTokens`: 597K or
 * 400K, say), not the model's. Undefined when the two windows agree (within 5 %) or either is unknown,
 * so the office shows a second figure only where it differs from its own.
 */
export function claudePctOf(tokens: number | undefined, modelWindow: number, claudeWindow: number | undefined): number | undefined {
  if (tokens === undefined || !(modelWindow > 0) || claudeWindow === undefined || !(claudeWindow > 0) || claudeWindow >= modelWindow * 0.95) return undefined

  return Math.min(999, Math.max(0, Math.round((100 * tokens) / claudeWindow)))
}

// The limits' forecast, account wide (`kota-tahmin.json`): kota-bandi writes what it forecast, piksel-ofis reads it,
// so the two mods never tell two stories for one window. One small file, last writer wins (every chat sees one account).
export const FORECAST_FILE = 'kota-tahmin.json'

/** A file of the shared folder by name (`FORECAST_FILE`), or undefined. */
export async function readSharedFile($: EngineInterface, name: string): Promise<string | undefined> {
  const dir = await folder($)
  if (!dir) return undefined
  const text = await $.fs.read(`${dir}/${name}`).catch(() => undefined)

  return typeof text === 'string' ? text : undefined
}
