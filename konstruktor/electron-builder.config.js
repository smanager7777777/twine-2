// «Конструктор СИГНАЛЫ»: установщик для Windows. Свой id — ставится рядом с «Twine СИГНАЛЫ 2», новая версия — поверх старой.
//   node konstruktor/tools/build.mjs && npx electron-builder --config konstruktor/electron-builder.config.js --windows --x64 --publish=never
module.exports = {
	appId: 'ru.signaly.konstruktor',
	asar: true,
	directories: {app: 'konstruktor/build', output: 'konstruktor/release'},
	electronVersion: require('electron/package.json').version,
	files: ['app/**/*', 'renderer/**/*', 'package.json', '!node_modules/**/*'],
	linux: {icon: 'konstruktor/icons/icon.png', target: 'dir'},
	nsis: {
		allowToChangeInstallationDirectory: true,
		artifactName: 'Konstruktor-SIGNALY-${version}-Setup.${ext}',
		createDesktopShortcut: 'always',
		installerLanguages: ['ru_RU'],
		language: '1049',
		oneClick: false,
		perMachine: false,
		shortcutName: 'Конструктор СИГНАЛЫ'
	},
	npmRebuild: false,
	publish: null,
	productName: 'Конструктор СИГНАЛЫ',
	win: {icon: 'konstruktor/icons/icon.ico', target: [{arch: ['x64'], target: 'nsis'}]}
};
