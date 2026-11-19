import {
	type ConfigurationChangeEvent,
	commands,
	type ExtensionContext,
	window,
	workspace,
} from 'vscode'

import { invalidateConfigCache, TimeName } from './editor'
import { outputChannel } from './logger'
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
	}
}

export function activate(context: ExtensionContext): void {
	Sundial.extensionContext = context

	outputChannel.clear()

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
	outputChannel.dispose()
}
