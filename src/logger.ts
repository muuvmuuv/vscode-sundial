import { window } from 'vscode'

/** Sundial's log in the Output panel; per-check details show at log level Debug. */
export const log = window.createOutputChannel('Sundial', { log: true })
