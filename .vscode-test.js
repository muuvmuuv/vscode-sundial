import { defineConfig } from '@vscode/test-cli'

export default defineConfig({
	files: 'dist/test/**/*.test.js',
	workspaceFolder: './testProject',
	mocha: {
		ui: 'tdd',
		timeout: 20000,
	},
	launchArgs: [
		'--hidden-window',
		'--disable-extensions',
		'--disable-gpu',
		'--disable-telemetry',
		'--disable-workspace-trust',
		'--sync=off',
	],
	env: {
		// --disable-extensions leaves built-in extensions running, and it overrides any
		// --disable-extension list; this skips them at scan time instead
		VSCODE_SKIP_BUILTIN_EXTENSIONS: [
			'GitHub.copilot-chat',
			'TypeScriptTeam.jsts-chat-features',
			'vscode.git',
			'vscode.git-base',
			'vscode.github',
			'vscode.github-authentication',
			'vscode.microsoft-authentication',
		].join(','),
	},
})
