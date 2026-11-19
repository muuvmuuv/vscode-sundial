import {
	type ConfigurationChangeEvent,
	commands,
	type ExtensionContext,
	window,
	workspace,
} from 'vscode'

import { getConfig, invalidateConfigCache, isManualTheme, TimeName } from './editor'
import { log } from './logger'
import { Sundial } from './sundial'

const sundial = new Sundial() // Hi!

function check() {
	void sundial.check()
}

function configChanged(event: ConfigurationChangeEvent) {
	if (
		event.affectsConfiguration('sundial') ||
		event.affectsConfiguration('workbench.preferredDarkColorTheme') ||
		event.affectsConfiguration('workbench.preferredLightColorTheme')
	) {
		invalidateConfigCache()
		sundial.enableExtension()
	} else if (
		event.affectsConfiguration('workbench.colorTheme') &&
		sundial.enabled &&
		isManualTheme(getConfig(true).workbench)
	) {
		// keep the picked theme instead of switching back at the next check
		log.info('Theme picked by hand, pausing automation')
		sundial.disableExtension()
	}
}

export function activate(context: ExtensionContext): void {
	Sundial.extensionContext = context

	log.clear()

	sundial.createStatusBarIcon()

	if (sundial.enabled) {
		sundial.enableExtension()
	}

	context.subscriptions.push(
		window.onDidChangeWindowState((e) => {
			if (e.focused) {
				check()
			}
		}),
		workspace.onDidChangeConfiguration(configChanged),
		commands.registerCommand('sundial.switchToNightTheme', () =>
			sundial.toggleTheme(TimeName.Night),
		),
		commands.registerCommand('sundial.switchToDayTheme', () => sundial.toggleTheme(TimeName.Day)),
		commands.registerCommand('sundial.toggleDayNightTheme', () => sundial.toggleTheme()),
		commands.registerCommand('sundial.enableExtension', () => sundial.enableExtension()),
		commands.registerCommand('sundial.disableExtension', () => sundial.disableExtension()),
	)
}

export function deactivate(): void {
	// stop only: disableExtension() would persist "disabled" across updates and reloads
	sundial.stopAutomation()
	log.dispose()
}
