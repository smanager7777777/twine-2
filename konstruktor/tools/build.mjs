// Сборка «Конструктора СИГНАЛЫ» (без установщика): node konstruktor/tools/build.mjs [--main]
//   окно — vite → konstruktor/build/renderer; главный процесс и мост — rolldown → konstruktor/build/app/konstruktor/electron.
// --main — только главный процесс. Запуск: npx electron konstruktor/build/app/konstruktor/electron/main.js
import fs from 'fs';
import path from 'path';
import {rolldown} from 'rolldown';
import {build} from 'vite';
import {version} from './version.mjs';
import {plainAll} from './words.mjs';

const root = path.resolve(path.dirname(process.argv[1]), '..');
const out = path.join(root, 'build/app/konstruktor/electron');

for (const name of ['main', 'preload']) {
	const bundle = await rolldown({external: ['electron'], input: path.join(root, `electron/${name}.ts`), logLevel: 'warn', platform: 'node'});

	await bundle.write({codeSplitting: false, file: path.join(out, `${name}.js`), format: 'cjs'});
}

// Шрифт цифр таймера: программа кладёт его в папку новой игры.
fs.cpSync(path.join(root, 'fonts'), path.join(out, 'fonts'), {recursive: true});

// Программа самодостаточна: node_modules в установщик не нужны.
fs.writeFileSync(
	path.join(root, 'build/package.json'),
	JSON.stringify({name: 'konstruktor-signaly', productName: 'Конструктор СИГНАЛЫ', version: version(), description: 'Конструктор игры СИГНАЛЫ', author: 'smanager7777777', license: 'GPL-3.0', main: 'app/konstruktor/electron/main.js'}, null, 2)
);
if (!process.argv.includes('--main')) {
	await build({configFile: path.join(root, 'vite.config.mts'), logLevel: 'warn'});

	// Подсказки конструктора — свои: команд и слова «SugarCube» в них нет (konstruktor/locales поверх общих).
	const file = path.join(root, 'build/renderer/locales/ru.json');
	const over = (to, from) => {
		for (const [key, value] of Object.entries(from)) {
			if (typeof to[key] === 'object') {
				over(to[key], value);
			} else if (key in to) {
				to[key] = value;
			} else {
				throw new Error(`Нет такой строки: ${key}`);
			}
		}
		return to;
	};

	fs.writeFileSync(file, JSON.stringify(over(plainAll(JSON.parse(fs.readFileSync(file, 'utf8'))), JSON.parse(fs.readFileSync(path.join(root, 'locales/ru.json'), 'utf8')))));
}
console.log(`собрано: ${path.relative(process.cwd(), path.join(root, 'build'))}`);
