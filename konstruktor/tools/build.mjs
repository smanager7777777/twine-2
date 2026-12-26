// Сборка «Конструктора СИГНАЛЫ» (без установщика): node konstruktor/tools/build.mjs [--main]
//   окно — vite → konstruktor/build/renderer; главный процесс и мост — rolldown → konstruktor/build/app/konstruktor/electron.
// --main — только главный процесс. Запуск: npx electron konstruktor/build/app/konstruktor/electron/main.js
import fs from 'fs';
import path from 'path';
import {rolldown} from 'rolldown';
import {build} from 'vite';

const root = path.resolve(path.dirname(process.argv[1]), '..');
const out = path.join(root, 'build/app/konstruktor/electron');

for (const name of ['main', 'preload']) {
	const bundle = await rolldown({external: ['electron'], input: path.join(root, `electron/${name}.ts`), logLevel: 'warn', platform: 'node'});

	await bundle.write({codeSplitting: false, file: path.join(out, `${name}.js`), format: 'cjs'});
}

const {version} = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));

// Программа самодостаточна: node_modules в установщик не нужны.
fs.writeFileSync(
	path.join(root, 'build/package.json'),
	JSON.stringify({name: 'konstruktor-signaly', productName: 'Конструктор СИГНАЛЫ', version, description: 'Конструктор игры СИГНАЛЫ', author: 'smanager7777777', license: 'GPL-3.0', main: 'app/konstruktor/electron/main.js'}, null, 2)
);
if (!process.argv.includes('--main')) {
	await build({configFile: path.join(root, 'vite.config.mts'), logLevel: 'warn'});
}
console.log(`собрано: ${path.relative(process.cwd(), path.join(root, 'build'))}`);
