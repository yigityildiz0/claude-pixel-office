// Modun girişi: olaylar algilama.ts'te, panelin çizimi panel.tsx'te.
import type { Register } from 'claude-code'
import { algilama } from './algilama'
import { PANE } from './durum'
import { panelCiz } from './panel'

export const register: Register = (on, options) => {
  algilama(on, options)

  on('ui.render', { component: 'Pane', requestId: PANE }, ($, e) => panelCiz($, e))
}
