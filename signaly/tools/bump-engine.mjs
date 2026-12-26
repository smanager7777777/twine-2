// «Twine СИГНАЛЫ» (Ф-33 а, Терминал-08): подъём версии движка одной командой — вместо sed по сорока файлам.
//   node signaly/tools/bump-engine.mjs [--to N] [--session "Терминал-NN"] [--dry] [--no-build]
// Что делает (из корня репозитория):
//   1. signalyEngineVersion в src/util/signaly/signaly-engine.ts: N → N+1 (или --to N);
//   2. проверки — signaly/tests/*.mjs и src/**/__tests__/*.ts(x): «Версия движка: N», «signaly.engine === N»,
//      «expect(signalyEngineVersion).toBe(N)» и подпись «движок N» в строках check(…) — на новую версию
//      (комментарии с историей — «Терминал-07 (движок 38)» — не трогает);
//   3. собирает инструменты (npx tsc -p signaly/tools/tsconfig.json), пакет телефонов (app-pack.mjs), ставит движок в шаблон
//      signaly/template/27_03_2025.twee (migrate-twee) и пересобирает «Тест терминала» (make-test-terminal);
//      --session — подпись сборки «Тест терминала» (BUILD в make-test-terminal.mjs);
//   4. показывает, где старая версия осталась (кроме комментариев и runall.sh) — их проверить глазами.
// --rebuild — версия та же, движок правили после подъёма: только шаг 3 (Конструктор-04).
// --dry — только показать, что изменится; --no-build — без шага 3 (шаблон и «Тест терминала» — потом сами).
// Код выхода 1 — версия в движке не найдена или остались непроверенные места.
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '../..');
const args = process.argv.slice(2);
const opt = name => {
	const i = args.indexOf(name);

	return i === -1 ? undefined : args[i + 1];
};
const dry = args.includes('--dry');
const noBuild = args.includes('--no-build');
const enginePath = path.join(root, 'src/util/signaly/signaly-engine.ts');
const engineText = fs.readFileSync(enginePath, 'utf8');
const m = /export const signalyEngineVersion = (\d+);/.exec(engineText);

if (!m) {
	console.error('bump-engine: в signaly-engine.ts нет «export const signalyEngineVersion = N;»');
	process.exit(1);
}

const from = Number(m[1]);
const rebuild = args.includes('--rebuild');
const to = rebuild ? from : opt('--to') !== undefined ? Number(opt('--to')) : from + 1;

if (!Number.isInteger(to) || to <= 0 || (to === from && !rebuild)) {
	console.error(`bump-engine: новая версия ${opt('--to')} — не число или та же (${from})`);
	process.exit(1);
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Замены: [что ищем, на что меняем]; \b — чтобы 38 не задело 380.
const rules = [
	[new RegExp(`Версия движка: ${from}\\b`, 'g'), `Версия движка: ${to}`],
	[new RegExp(`(signaly\\.engine\\s*===\\s*)${from}\\b`, 'g'), `$1${to}`],
	[new RegExp(`(expect\\(signalyEngineVersion\\)\\.toBe\\()${from}\\)`, 'g'), `$1${to})`]
];
// Подпись «движок N» — только в строках проверок (check(…)), не в комментариях.
const labelRe = new RegExp(`движок ${from}\\b`, 'g');

function walk(dir, ok, out = []) {
	for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
		const p = path.join(dir, e.name);

		if (e.isDirectory()) {
			if (e.name !== 'node_modules' && !e.name.startsWith('.')) {
				walk(p, ok, out);
			}
		} else if (ok(p)) {
			out.push(p);
		}
	}
	return out;
}

const testFiles = [
	...walk(path.join(root, 'signaly/tests'), p => p.endsWith('.mjs')),
	...walk(path.join(root, 'src'), p => /__tests__[\\/][^\\/]+\.tsx?$/.test(p))
];
const changed = [];

function edit(file, fn) {
	const before = fs.readFileSync(file, 'utf8');
	const after = fn(before);

	if (after !== before) {
		const n = before.split('\n').filter((l, i) => l !== after.split('\n')[i]).length;

		changed.push(`${path.relative(root, file)} (${n})`);
		if (!dry) {
			fs.writeFileSync(file, after);
		}
	}
}

edit(enginePath, t => t.replace(`export const signalyEngineVersion = ${from};`, `export const signalyEngineVersion = ${to};`));
testFiles.forEach(file =>
	edit(file, t =>
		t
			.split('\n')
			.map(line => {
				let l = rules.reduce((x, [re, rep]) => x.replace(re, rep), line);

				if (/\bcheck\(/.test(l) && !/^\s*\/\//.test(l)) {
					l = l.replace(labelRe, `движок ${to}`);
				}
				return l;
			})
			.join('\n')
	)
);

const session = opt('--session');
const makeTest = path.join(root, 'signaly/tests/test-terminal/make-test-terminal.mjs');

if (session) {
	edit(makeTest, t => t.replace(/const BUILD = '[^']*'/, `const BUILD = '${session.replace(/'/g, '')} (движок '`));
}

console.log(`bump-engine: движок ${from} → ${to}${dry ? ' (--dry: ничего не записано)' : ''}`);
console.log(`  изменено файлов: ${changed.length}`);
changed.forEach(f => console.log('   ', f));

if (!dry && !noBuild) {
	const run = (cmd, a) => execFileSync(cmd, a, {cwd: root, stdio: 'inherit'});
	const tpl = path.join(root, 'signaly/template/27_03_2025.twee');
	const tmp = tpl + '.bump';

	console.log('  сборка инструментов, шаблон, «Тест терминала»…');
	run('npx', ['tsc', '-p', 'signaly/tools/tsconfig.json']);
	// «Тест терминала» берёт сюжетные файлы из пакета последнего релиза signaly-app (Т12): без него они пропали бы
	run('node', ['signaly/tools/app-pack.mjs']);
	run('node', ['.signaly-tools/signaly/tools/migrate-twee.js', tpl, tmp]);
	fs.renameSync(tmp, tpl);
	run('node', [makeTest]);
	[tpl, path.join(root, 'signaly/tests/test-terminal/test-terminal.twee')].forEach(f => {
		const ok = fs.readFileSync(f, 'utf8').includes(`Версия движка: ${to}.`);

		console.log(`   ${path.relative(root, f)}: ${ok ? `движок ${to}` : 'ДВИЖОК НЕ ПОСТАВЛЕН'}`);
		if (!ok) {
			process.exitCode = 1;
		}
	});
}

// Что осталось со старой версией: не комментарий, не runall.sh (там история) — проверить глазами.
const left = [];
const oldRe = new RegExp(
	`Версия движка: ${from}\\b|signaly\\.engine\\s*===\\s*${from}\\b|toBe\\(${from}\\)|${esc('signalyEngineVersion = ')}${from}\\b`
);

[enginePath, ...testFiles].forEach(file => {
	fs.readFileSync(file, 'utf8')
		.split('\n')
		.forEach((l, i) => {
			if (!dry && oldRe.test(l) && !/^\s*(\/\/|\*)/.test(l)) {
				left.push(`${path.relative(root, file)}:${i + 1}: ${l.trim().slice(0, 120)}`);
			}
		});
});
if (left.length) {
	console.log('  ОСТАЛАСЬ СТАРАЯ ВЕРСИЯ (проверить):');
	left.forEach(x => console.log('   ', x));
	process.exitCode = 1;
} else if (!dry) {
	console.log('  старой версии в проверках нет');
}
