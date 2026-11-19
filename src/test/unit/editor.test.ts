import * as assert from 'node:assert'
import type { WorkspaceConfiguration } from 'vscode'

import { isManualTheme } from '../../editor'

function workbench(colorTheme: string): WorkspaceConfiguration {
	const values: Record<string, string> = {
		colorTheme,
		preferredLightColorTheme: 'Light+',
		preferredDarkColorTheme: 'Dark+',
	}
	return { get: (key: string) => values[key] } as WorkspaceConfiguration
}

suite('Editor Test Suite', () => {
	suite('isManualTheme', () => {
		test('should treat the preferred themes as set by Sundial', () => {
			assert.strictEqual(isManualTheme(workbench('Light+')), false)
			assert.strictEqual(isManualTheme(workbench('Dark+')), false)
		})

		test('should treat any other theme as picked by hand', () => {
			assert.strictEqual(isManualTheme(workbench('Monokai')), true)
		})
	})
})
