// СИГНАЛЫ, twine-2 — дешёвые проверки до любого прогона и перед пушем (Терминал-02; по образцу
// tools/preflight.mjs signaly-app; claude/14, ошибки Б4, Б17, Б19, Б21, В7).
//   node signaly/tools/preflight.mjs          — ветка (main или session-tNN от origin/main), типы (tsc --noEmit),
//                                               строки интерфейса (public/locales): разбор JSON, ключи ru = en-US,
//                                               без служебных пометок (номера решений, сессий, вопросов)
//   node signaly/tools/preflight.mjs --push   — ещё: рабочая копия чистая, голова main без [skip ci], наборы jest
//                                               для изменённых частей прошли на этом дереве (иначе — запускает их)
//   node signaly/tools/preflight.mjs --all    — пометки — по всем строкам signaly.*, не только по изменённым
//   --base <ссылка> (по умолчанию origin/main); --no-tsc — без проверки типов (только если её уже прогнали)
// Код выхода 1 — есть ОШИБКИ; ПРЕДУПРЕЖДЕНИЯ не роняют.
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const a = process.argv.slice(2);
const val = (k, d) => {
	const i = a.indexOf(k);

	return i >= 0 ? a[i + 1] : d;
};
const base = val('--base', 'origin/main');
const push = a.includes('--push');
const all = a.includes('--all');
const git = (...x) => execFileSync('git', x, {cwd: root, encoding: 'utf8'}).trim();
const errs = [];
const warns = [];
const err = m => errs.push(m);
const warn = m => warns.push(m);

/* ---------- 1. Ветка (14: клон --branch main; работа — main или session-tNN) ---------- */
const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
let hasBase = true;

try {
	git('rev-parse', '--verify', '--quiet', base);
} catch {
	hasBase = false;
}
if (!hasBase) err(`нет ${base}: клон сделан не командой из claude/14 (git clone --branch main …) — ветка по умолчанию test-ci`);
if (!/^(main|session-[tk]\d+)$/.test(branch)) err(`ветка «${branch}» — работа идёт в main, session-tNN или session-kNN (twine2/00, п. 5)`);
if (hasBase && spawnSync('git', ['merge-base', '--is-ancestor', base, 'HEAD'], {cwd: root}).status !== 0)
	err(`${branch} не продолжает ${base} — ветка от test-ci или старой ветки?`);

/* ---------- 2. Изменённые файлы: коммиты от base, индекс и рабочая копия ---------- */
const lines = s => s.split('\n').filter(Boolean);
const files = hasBase
	? [...new Set([...lines(git('diff', '--name-only', `${base}...HEAD`)), ...lines(git('diff', '--name-only', 'HEAD')), ...lines(git('ls-files', '--others', '--exclude-standard'))])]
	: [];
const exists = f => existsSync(join(root, f));

/* ---------- 3. Типы (14, Б4: vite build проверяет и типы проверок) ---------- */
const tsChanged = files.some(f => /\.(ts|tsx)$/.test(f));

if (!a.includes('--no-tsc') && (tsChanged || all)) {
	for (const cfg of ['tsconfig.json', ...(files.some(f => f.startsWith('src/electron/')) || all ? ['tsconfig.electron.json'] : [])]) {
		const r = spawnSync('npx', ['tsc', '--noEmit', '-p', cfg], {cwd: root, encoding: 'utf8'});

		if (r.status !== 0) err(`tsc -p ${cfg}: ${(r.stdout + r.stderr).trim().split('\n').slice(0, 6).join(' / ')}`);
	}
}

/* ---------- 4. Строки интерфейса (public/locales): разбор, ключи, служебные пометки (В7) ---------- */
const W = '[\\wА-Яа-яЁё]';
const B = '(?<!' + W + ')';
const E = '(?!' + W + ')';
// Номера вопросов (Т47-6), сессий (П33, (П25), Терминал-02), решений (П-108, 06, 592, twine2/5), С-ИДЕИ.
export const MARK = new RegExp(
	[B + 'Т\\d{2}-\\d+' + E, '\\(П\\d{1,2}[а-я]?\\)', B + 'П-\\d{1,3}' + E, B + 'P-\\d{1,3}' + E, B + 'П\\d{2}' + E, B + '06,\\s?\\d{3}' + E, 'С-ИДЕИ', 'Терминал-\\d', 'twine2/\\d'].join('|')
);
const flat = (o, p = '', out = {}) => {
	for (const [k, v] of Object.entries(o ?? {})) {
		if (v && typeof v === 'object') flat(v, p + k + '.', out);
		else out[p + k] = String(v);
	}
	return out;
};
const locale = f => JSON.parse(readFileSync(join(root, f), 'utf8'));
const atBase = f => {
	try {
		return JSON.parse(git('show', `${base}:${f}`));
	} catch {
		return {};
	}
};
const loc = {};

for (const f of ['public/locales/ru.json', 'public/locales/en-US.json']) {
	try {
		loc[f] = flat(locale(f).signaly, 'signaly.');
	} catch (e) {
		err(`${f}: JSON не читается — ${e.message}`);
	}
}

const ru = loc['public/locales/ru.json'] ?? {};
const en = loc['public/locales/en-US.json'] ?? {};
const ruBase = hasBase ? flat(atBase('public/locales/ru.json').signaly, 'signaly.') : {};
const enBase = hasBase ? flat(atBase('public/locales/en-US.json').signaly, 'signaly.') : {};
const fresh = (now, was) => Object.keys(now).filter(k => all || was[k] !== now[k]);

// Формы множественного числа у языков разные (ru: _0/_1/_2, en: _one/_other) — сравниваются по основе ключа.
const stem = k => k.replace(/_(\d|zero|one|two|few|many|other)$/, '');
const stems = o => new Set(Object.keys(o).map(stem));
const ruStems = stems(ru);
const enStems = stems(en);

// Старые строки без перевода (--all) — предупреждение: в en-US есть запасной язык.
for (const k of fresh(ru, ruBase)) if (!enStems.has(stem(k))) (ruBase[k] !== ru[k] ? err : warn)(`строка ${k} есть в ru.json, нет в en-US.json`);
for (const k of fresh(en, enBase)) if (!ruStems.has(stem(k))) warn(`строка ${k} есть в en-US.json, нет в ru.json`);

// Конструктор-06: центр пробы переведён с Java приложения — рядом лежит клон новее, значит отстал.
if (existsSync(join(root, '../signaly-app/android')) && spawnSync('node', ['konstruktor/tools/center.mjs', '../signaly-app', '--check'], {cwd: root}).status !== 0)
	warn('центр пробы отстал от signaly-app: node konstruktor/tools/center.mjs ../signaly-app');
for (const [name, now, was] of [['ru.json', ru, ruBase], ['en-US.json', en, enBase]]) {
	for (const k of fresh(now, was)) {
		const m = MARK.exec(now[k]);

		if (m) err(`${name}, ${k}: служебная пометка «${m[0]}» в строке интерфейса — игроку и автору она ни о чём не говорит`);
	}
}

/* ---------- 5. Перед пушем: чистая копия, голова main без [skip ci], наборы jest прошли (Б17, Б21) ---------- */
// Часть кода → наборы jest (как check.yml). Пройденные наборы помнятся по дереву (.git/sg-preflight.json).
const SETS = [
	[/^src\/util\/signaly\//, 'src/util/signaly'],
	[/^src\/dialogs\/signaly-/, 'src/dialogs/signaly'],
	[/^src\/dialogs\/passage-edit\//, 'src/dialogs/passage-edit'],
	[/^src\/electron\//, 'src/electron'],
	[/^src\/store\//, 'src/store'],
	[/^public\/locales\//, 'src/dialogs/signaly'],
	[/^konstruktor\//, 'konstruktor']
];

if (push) {
	if (git('status', '--porcelain')) err('рабочая копия не чистая — закоммитить или убрать лишнее до пуша');
	if (branch === 'main' && /\[skip ci\]/.test(git('log', '-1', '--format=%B')))
		err('голова main — с [skip ci]: сборки не будет (Б21) — commit --amend или пустой коммит без пометки');

	const sets = [...new Set(files.flatMap(f => SETS.filter(([re]) => re.test(f)).map(([, s]) => s)))];
	const tree = git('rev-parse', 'HEAD^{tree}');
	const memo = join(root, '.git', 'sg-preflight.json');
	const done = existsSync(memo) ? JSON.parse(readFileSync(memo, 'utf8')) : {};
	const need = sets.filter(s => done[s] !== tree);

	if (need.length) {
		console.log(`jest: ${need.join(' ')} …`);
		const r = spawnSync('npx', ['jest', '--maxWorkers=4', ...need], {cwd: root, encoding: 'utf8'});
		const tail = (r.stdout + r.stderr).split('\n').filter(l => /^(FAIL|Tests:|Test Suites:)/.test(l));

		if (r.status !== 0) err(`jest ${need.join(' ')}: ${tail.join(' / ')}`);
		else {
			need.forEach(s => (done[s] = tree));
			writeFileSync(memo, JSON.stringify(done, null, 1));
			console.log('  ' + tail.join(' / '));
		}
	}
}

for (const m of warns) console.log('ПРЕДУПРЕЖДЕНИЕ: ' + m);
for (const m of errs) console.log('ОШИБКА: ' + m);
console.log(`preflight: ветка ${branch}, файлов изменено ${files.length}; ошибок ${errs.length}, предупреждений ${warns.length}`);
process.exit(errs.length ? 1 : 0);
