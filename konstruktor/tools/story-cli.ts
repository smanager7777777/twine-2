// История — без окон: тем же кодом, что и программа. node konstruktor/tools/story.mjs <команда> …
//   build <история.twee> <куда> [папка игры]        терминал .html и пакет .sgpack — то же, что «Собрать игру»
//   take <файл автора> <файл агента> <куда>         её правки главнее; новое от агента, чего она не трогала, — добавлено; список словами.
//                                                   --mine <файл.json> — дописать, какие места правила она
//   release <история.twee> <прежняя.twee> "<день, сессия>" [ещё старше …]
//                                                   номер выпуска и прежние тексты — в служебный экран: по ним «Взять новое» узнаёт, кто что менял
//   diff <прежняя.twee> <новая.twee> [--json]       отличия словами (--json — ещё и тексты «было — стало» по полям)
//   edit <история.twee> <правки.mjs>                правки агента по местам (см. ниже); не сошлось хоть одно — файл не тронут
//   list <история.twee> <слово>                     адреса мест, где есть это слово
//   prints <история.twee> <список.tsv> [--from]     QR для печати: список из истории; --from — подписи из списка в историю
//   problems <история.twee>                         ошибки и недоделки — то же, что окно «Проверка»; у каждой есть место (иначе код 1)
//   check <история.twee>                            куски складываются обратно буква в букву, у настроек есть названия, кода без движка нет
import fs from 'fs';
import path from 'path';
import {pathToFileURL} from 'url';
import vm from 'vm';
import {storyFromTwee} from '../../src/util/twee';
import {jsonText, storyToGame} from '../../src/util/signaly/signaly-app';
import {engineVersionIn, withEngine} from '../../src/util/signaly/signaly-appearance';
import {readCodes, writeEntry, writePerson} from '../../src/util/signaly/signaly-codes';
import {signalyEngineVersion} from '../../src/util/signaly/signaly-engine';
import {assemble} from '../src/model/assemble';
import {checkGame} from '../src/model/build-check';
import {areas, changeWords, watchFields} from '../src/model/change-words';
import {generalKey, generalOf, generalText, openPieces, piecesOf, savePieces, splitWhole} from '../src/model/pieces';
import {printRows, shownCodes, typed} from '../src/model/prints';
import {readTwee, isScreen, writePassage} from '../src/model/story-file';
import {allPieces, Change, compareStories, makeRelease, notesOf, takeChanges, withNotes} from '../src/model/take';
import {wordsContext} from '../src/words-context';

/* eslint-disable @typescript-eslint/no-explicit-any */

const root = process.env.KONSTRUKTOR_ROOT!;
const args = process.argv.slice(2);
const flag = (name: string) => {
	const i = args.indexOf(name);

	return i < 0 ? false : !!args.splice(i, 1);
};
const option = (name: string) => {
	const i = args.indexOf(name);

	return i < 0 ? undefined : args.splice(i, 2)[1];
};
const [command, ...rest] = args;
const read = (file: string) => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const say = (...text: unknown[]) => console.log(...text);

/** Формат SugarCube и логика приложения — те же файлы, что внутри программы. */
function parts() {
	let format: any;

	vm.runInNewContext(fs.readFileSync(path.join(root, 'public/story-formats/sugarcube-2.37.3/format.js'), 'utf8'), {window: {storyFormat: (f: any) => (format = f)}});
	vm.runInThisContext(fs.readFileSync(path.join(root, 'public/signaly-app/logic.js'), 'utf8'));
	return {format: format.source as string, logic: {normalize: (g: any) => (globalThis as any).SG.normalize(g)}};
}

function mediaOf(folder: string | undefined, inside: string): string[] {
	const out: string[] = [];
	const walk = (dir: string): unknown =>
		fs.existsSync(path.join(folder!, dir)) &&
		fs.readdirSync(path.join(folder!, dir), {withFileTypes: true}).forEach(f => (f.isDirectory() ? walk(`${dir}/${f.name}`) : out.push(`${dir}/${f.name}`)));

	folder && walk(inside);
	return out.sort((a, b) => a.localeCompare(b, 'ru'));
}

const words = (changes: Change[], a: string, b: string) => {
	const context = wordsContext(storyFromTwee(a), storyFromTwee(b));

	return changes
		.map(change => ({change, words: changeWords(change, context)}))
		.sort((x, y) => areas.indexOf(x.words.area) - areas.indexOf(y.words.area) || x.words.title.localeCompare(y.words.title, 'ru', {numeric: true}));
};
const short = (t: string) => (t.replace(/\n/g, ' ⏎ ').length > 160 ? `${t.replace(/\n/g, ' ⏎ ').slice(0, 157)}…` : t.replace(/\n/g, ' ⏎ ')) || '—';

function print(list: ReturnType<typeof words>, note = (_: Change) => '') {
	let area = '';

	list.forEach(({change, words: w}) => {
		if (w.area !== area) {
			area = w.area;
			say(`${area}:`);
		}
		say(`  ${w.title} — ${w.what}${note(change)}`);
		change.kind === 'changed' && w.lines.slice(0, 6).forEach(l => say(`      ${l.label}: ${short(l.was)} → ${short(l.now)}`));
	});
}

/** Все отличия b от a: без «кто менял». */
const plainDiff = (a: string, b: string): Change[] => {
	const [m, g] = [allPieces(a), allPieces(b)];

	return [...new Set([...m.keys(), ...g.keys()])]
		.filter(k => m.get(k) !== g.get(k) && !/\/line\||^=script$/.test(k))
		.map(key => ({key, kind: m.has(key) ? (g.has(key) ? 'changed' : 'removed') : 'added', mine: m.get(key), state: 'new', theirs: g.get(key)}));
};

/** Записи — данными, чтобы сравнить поле с полем. */
const dataOf = (key: string, text: string | undefined): any => {
	if (text === undefined) {
		return undefined;
	}
	try {
		if (key.includes(`/${generalKey}|`)) {
			return JSON.parse(text);
		}
		if (key.startsWith('=app-settings/')) {
			return JSON.parse(/^<<(app-[\w-]+)>>(.*)<<\/\1>>/s.exec(text)![2]);
		}
		if (key.startsWith('=sg-codes/')) {
			const t = readCodes(text);
			const x: any = t.people[0] ?? t.codes[0] ?? {texts: t.texts};

			return {...x, phone: JSON.parse(x.phone || '{}'), raw: undefined};
		}
	} catch {
		// Не читается — целиком текстом.
	}
	return /^(screen|file)\|/.test(key) ? splitWhole(text).text : text;
};

/** Тексты «было — стало» по полям: по ним правится таблица и описания файлов. */
function textPairs(was: any, now: any, out: Array<[string, string]> = []): Array<[string, string]> {
	if (typeof was === 'string' && typeof now === 'string') {
		was !== now && was.trim() && out.push([was, now]);
	} else if (Array.isArray(was) && Array.isArray(now)) {
		const ids = was.every(x => x?.id !== undefined);

		was.forEach((x, i) => textPairs(x, ids ? now.find(y => y?.id === x.id) : now[i], out));
	} else if (was && now && typeof was === 'object' && typeof now === 'object') {
		Object.keys(was).forEach(k => textPairs(was[k], now[k], out));
	}
	return out;
}

/** Файлы, которые появились в этом месте: пути папки игры. */
const mediaIn = (c: Change): string[] => {
	const find = (text = '') => [
		...[...text.matchAll(/media\/(?:app|audio|img|video)\/[\w./-]+\.(?:mp3|mp4|jpg|png)/g)].map(m => m[0]),
		...(/^(?:=app-settings|=sg-codes|file\|)/.test(c.key) ? [...text.matchAll(/["|]((?:[\w-]+\/)+[\w.-]+\.(?:mp3|mp4|jpg|png))(?=["|\\])/g)].map(m => m[1]).filter(p => !p.startsWith('media/')).map(p => `media/app/${p}`) : [])
	];
	const old = find(c.mine);

	return [...new Set(find(c.theirs).filter(p => !old.includes(p)))];
};

/* ----- Правки агента: модуль с export default [ … ] -----
   {at: 'задание t1-02', set: {title: 'Новое'}}             поля записи (у кода — и поля телефона; undefined — убрать поле)
   {at: 'экран Мостик', from: 'было', to: 'стало'}          замена в тексте места: должно найтись ровно один раз (all: true — все)
   {at: 'экран Старт', text: '…', tags: ['t-blue']}         весь текст
   {at: 'правило r-new', after: 'правило r-old', add: {…}}  новая запись, у экрана — text, tags, chapter («Глава 1», после after)
   {at: 'файл f-1', remove: true}
   Адреса печатает list. */
const kinds: Array<[string, string]> = [
	['экран', 'screen|'], ['файл', 'file|'], ['общее', `=app-settings/${generalKey}|`], ['задание', '=app-settings/app-task|'], ['правило', '=app-settings/app-rule|'], ['предмет', '=app-settings/app-device|'],
	['отсек', '=app-settings/app-room|'], ['игра', '=app-settings/app-game|'], ['уведомление', '=app-settings/app-notice|'], ['авария', '=app-settings/app-alarm|'], ['сбой', '=app-settings/app-glitch|'],
	['персонаж', '=sg-codes/sg-person|'], ['код', '=sg-codes/sg-entry|'], ['объявление', '=sg-announce/sg-announce|'], ['новость', '=sg-ticker/sg-news|'], ['запись', '=sg-music/sg-track|'], ['радио', '=sg-radio/sg-radio-view|'],
	['величина', '=init/var|'], ['вид', '=style/css|']
];
const keyOf = (at: string) => {
	const k = kinds.find(([name]) => at.startsWith(`${name} `));

	return k ? k[1] + at.slice(k[0].length + 1) : at;
};
const addressOf = (key: string) => {
	const k = kinds.find(([, start]) => key.startsWith(start));

	return k ? `${k[0]} ${key.slice(k[1].length)}` : key;
};

function edit(source: string, list: any[]): string {
	const homes = openPieces(source);
	const rowsOf = (key: string) => homes.find(h => h.key === key.slice(0, key.indexOf('/')))?.rows;
	const fail = (e: any, why: string): never => {
		throw new Error(`${e.at}: ${why}`);
	};
	const replace = (e: any, text: string) => {
		const n = text.split(e.from).length - 1;

		return n === 1 || (e.all && n) ? text.split(e.from).join(e.to) : fail(e, `«${String(e.from).slice(0, 60)}» найдено ${n} раз`);
	};
	const patch = (x: any, set: any) => {
		Object.entries(set).forEach(([k, v]) => (v === undefined ? delete x[k] : (x[k] = v)));
		return x;
	};

	list.forEach(e => {
		const key = keyOf(e.at);

		if (/^(screen|file)\|/.test(key)) {
			const i = homes.findIndex(h => h.key === key);

			if (e.remove) {
				return void (i < 0 ? fail(e, 'нет такого') : homes.splice(i, 1));
			}
			if (i < 0) {
				const near = homes.findIndex(h => h.key === keyOf(e.after ?? ''));
				const p = {height: 100, left: 200, name: key.startsWith('screen|') ? key.slice(7) : e.name ?? fail(e, 'нужно name — папка и название файла'), raw: '', tags: e.tags ?? [], text: e.text ?? fail(e, 'нет такого, а text не дан'), top: 0, width: 100};

				homes.splice(near < 0 ? homes.length : near + 1, 0, {key, p});
				if (e.chapter && key.startsWith('screen|')) {
					const c = homes.find(h => h.key === '=chapters')!.p;
					const lines = c.text.split('\n');
					const head = lines.indexOf(`# ${e.chapter}`);
					const after = lines.indexOf(String(e.after ?? '').replace('экран ', ''));

					head < 0 && fail(e, `нет главы «${e.chapter}»`);
					lines.splice((after > head ? after : head) + 1, 0, p.name);
					c.text = lines.join('\n');
				}
				return undefined;
			}

			const p = homes[i].p;
			const next = {...p, name: e.name ?? p.name, tags: e.tags ?? p.tags, text: e.text ?? (e.from === undefined ? p.text : replace(e, p.text))};

			homes[i] = {key, p: {...next, raw: writePassage(next)}};
			return undefined;
		}

		const rows = rowsOf(key) ?? fail(e, 'нет такого списка');
		const rowKey = key.slice(key.indexOf('/') + 1);

		if (rowKey.startsWith(`${generalKey}|`)) {
			const row = rows.find(r => r.key === generalKey)!;
			const all: any = generalOf(row.text);
			const k = rowKey.slice(generalKey.length + 1);

			all[k] = e.value !== undefined ? e.value : e.set ? patch(all[k] ?? {}, e.set) : JSON.parse(replace(e, JSON.stringify(all[k])));
			row.text = generalText(all);
			return undefined;
		}

		const i = rows.findIndex(r => r.key === rowKey);

		if (e.remove) {
			return void (i < 0 ? fail(e, 'нет такого') : rows.splice(i, 1));
		}

		const app = /^=app-settings\/(app-[\w-]+)\|/.exec(key)?.[1];

		if (i < 0) {
			const near = rows.findIndex(r => r.key === keyOf(e.after ?? '').slice(keyOf(e.after ?? '').indexOf('/') + 1));
			const text = e.text ?? (app && e.add ? `<<${app}>>${jsonText({id: rowKey.slice(app.length + 1), ...e.add})}<</${app}>>` : fail(e, 'нет такого; новой записи нужно add или text'));

			near < 0 && fail(e, 'нужно after — соседняя запись');
			rows[near].gap.includes('\n') || (rows[near].gap += '\n');
			rows.splice(near + 1, 0, {gap: '\n', key: rowKey, text});
			return undefined;
		}

		const row = rows[i];

		if (e.text !== undefined) {
			row.text = e.text;
		} else if (e.from !== undefined) {
			row.text = replace(e, row.text);
		} else if (app) {
			row.text = `<<${app}>>${jsonText(patch(JSON.parse(/^<<app-[\w-]+>>(.*)<<\//s.exec(row.text)![1]), e.set))}<</${app}>>`;
		} else if (key.startsWith('=sg-codes/')) {
			const t = readCodes(row.text);
			const x: any = t.people[0] ?? t.codes[0];
			const phone = JSON.parse(x.phone || '{}');

			// Одноимённое (ответ, «кому») у кода только для телефона — телефонное.
			Object.entries(e.set).forEach(([k, v]) => patch(k in x && !(k in phone && (!t.codes[0] || x.where === 'phone')) ? x : phone, {[k]: v}));
			row.text = (t.people[0] ? writePerson : writeEntry)({...x, phone: x.phone ? jsonText(phone) : x.phone, raw: undefined});
		} else {
			fail(e, 'этой записи нужно from/to или text');
		}
		return undefined;
	});
	return savePieces(homes);
}

/* ----- Команды ----- */

async function main() {
	switch (command) {
		case 'build': {
			const [file, out, folder] = rest;
			const story = storyFromTwee(read(file));
			const {format, logic} = parts();

			fs.mkdirSync(out, {recursive: true});

			const made = await assemble({
				appFiles: mediaOf(folder, 'media/app'),
				audio: folder ? mediaOf(folder, 'media/audio') : undefined,
				format,
				logic,
				read: async p => (folder && fs.existsSync(path.join(folder, p)) ? new Uint8Array(fs.readFileSync(path.join(folder, p))) : undefined),
				story
			});

			fs.writeFileSync(path.join(out, made.htmlName), made.html);
			fs.writeFileSync(path.join(out, made.packName), made.pack);
			fs.writeFileSync(path.join(out, 'game.json'), JSON.stringify(made.game, null, 1));
			made.problems.forEach(p => say(`ОШИБКА  ${p}`));
			say(`собрано: ${made.htmlName} ${made.html.length} знаков, ${made.packName} ${made.pack.length} байт, файлов в пакете ${made.put}`);
			return made.problems.length ? 1 : 0;
		}
		case 'take': {
			const list = option('--mine');
			const [her, agent, out] = rest;
			const [mine, theirs] = [read(her), read(agent)];
			const c = compareStories(mine, theirs);
			const picks = Object.fromEntries(c.changes.map(x => [x.key, x.state === 'new' ? 'theirs' : x.merged ? 'merged' : ''] as const).filter(x => x[1])) as any;
			const both = c.changes.filter(x => x.state === 'both');
			// Что меняла она: против общего вида, а не против нынешнего агента.
			const own = [
				...plainDiff(theirs, mine).filter(x => c.own.includes(x.key)),
				...both.map((x): Change => ({...x, kind: x.mine === undefined ? 'removed' : x.was === '' ? 'added' : 'changed', mine: x.was === '' ? undefined : x.was ?? x.theirs, theirs: x.mine}))
			];
			let text = takeChanges(mine, theirs, c, picks, true);

			c.foreign && say('ПОХОЖЕ, ДРУГАЯ ИГРА: общего почти нет');
			say(`её файл вырос из выпуска ${c.from}, у агента ${c.to}; её правок ${own.length}, новое от агента, чего у неё нет, ${c.changes.length - both.length}, спорных ${both.length}, движок ${engineVersionIn(text)}`);
			say('\n== ЧТО ПОМЕНЯЛА АВТОР ==');
			print(words(own, theirs, mine), x => (both.some(b => b.key === x.key) ? ' [СПОРНОЕ]' : ''));
			if (both.length) {
				say('\n== СПОРНОЕ: меняли и она, и агент ==');
				both.forEach(x => say(`  ${addressOf(x.key)}: ${x.merged ? (x.merged.clean ? 'сложено, правки в разных местах' : 'сложено, где одно и то же — её') : 'взято её целиком'}`));
			}
			text = text.endsWith('\n') ? text : `${text}\n`;
			fs.writeFileSync(out, text);
			if (list) {
				const old = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : {};
				const day = new Date().toISOString().slice(0, 10);

				fs.writeFileSync(list, JSON.stringify({...old, ...Object.fromEntries(own.map(x => [x.key, day]))}, null, 1));
			}
			return 0;
		}
		case 'release': {
			const [file, prev, about, ...older] = rest;
			const now = read(file);
			const text = makeRelease(read(prev), now, about, older.map(f => allPieces(read(f))));
			const n = notesOf(readTwee(text).passages);

			text === now || fs.writeFileSync(file, text);
			say(`выпуск ${n.release} — ${n.about}${text === now ? ' (ничего не поменялось)' : ''}`);
			return 0;
		}
		case 'diff': {
			const json = flag('--json') || args.includes('--json');
			const [a, b] = rest.filter(x => x !== '--json');
			const [was, now] = [read(a), read(b)];
			const list = words(plainDiff(was, now), was, now);

			if (json) {
				say(JSON.stringify(list.map(({change: c, words: w}) => ({area: w.area, key: c.key, kind: c.kind, lines: w.lines, media: mediaIn(c), pairs: textPairs(dataOf(c.key, c.mine), dataOf(c.key, c.theirs)), title: w.title}))));
			} else {
				say(`отличий: ${list.length}`);
				print(list);
			}
			return 0;
		}
		case 'edit': {
			const [file, module] = rest;
			const list = (await import(pathToFileURL(path.resolve(module)).href)).default;
			const was = read(file);
			const now = edit(was, list);

			fs.writeFileSync(file, now);
			print(words(plainDiff(was, now), was, now));
			return 0;
		}
		case 'list': {
			const [file, word] = rest;

			allPieces(read(file)).forEach((text, key) => {
				const at = text.toLowerCase().indexOf(word.toLowerCase());

				(at >= 0 || key.toLowerCase().includes(word.toLowerCase())) && say(`${addressOf(key)}\t${at < 0 ? '' : text.slice(Math.max(0, at - 40), at + 80).replace(/[\n\u0001]/g, ' ')}`);
			});
			return 0;
		}
		case 'prints': {
			const from = rest.includes('--from');
			const [file, list] = rest;
			const source = read(file);
			const passages = readTwee(source).passages;
			const notes = notesOf(passages);

			if (from) {
				const prints = {...notes.prints};

				read(list)
					.split('\n')
					.slice(1)
					.filter(Boolean)
					.forEach(l => {
						const [mark, title, code, no] = l.split('\t');
						const skip = !!no || /не печатать/.test(title);

						prints[code] = {mark, title: title.replace(/\s*\([^()]*не печатать\)/, ''), ...(skip ? {skip: true} : {})};
					});
				fs.writeFileSync(file, withNotes(source, {...notes, prints}));
				say(`подписи QR — в историю: ${Object.keys(prints).length}`);
				return 0;
			}

			const rows = printRows(storyToGame(passages).game, readCodes(passages.find(p => p.tags.includes('sg-codes'))?.text ?? ''), notes.prints, notes.printed, shownCodes(passages.filter(isScreen).map(p => p.text)));
			const own = rows.filter(r => !['chapters', 'logins', 'master'].includes(r.group) || notes.prints[r.code]).filter(r => notes.prints[r.code] || !typed(r.code));
			const order = Object.keys(notes.prints);
			const place = (code: string) => (order.indexOf(code) < 0 ? order.length : order.indexOf(code));

			own.sort((a, b) => place(a.code) - place(b.code));
			fs.writeFileSync(list, ['# отметка\tчто и где\tкод QR\tпечатать (список — из истории: konstruktor/tools/story.mjs prints)', ...own.map(r => [r.mark || 'новый', r.title, r.code, r.skip ? 'не печатать' : ''].join('\t'))].join('\n') + '\n');
			say(`QR для печати: ${own.length}, из них показывает терминал ${own.filter(r => r.skip).length}, новых без отметки ${own.filter(r => !notes.prints[r.code]).length}, напечатано ${Object.keys(notes.printed).length}`);
			return 0;
		}
		case 'check': {
			const source = read(rest[0]);
			const homes = openPieces(source);
			const unknown: Record<string, number> = {};
			const context = wordsContext(storyFromTwee(source), storyFromTwee(source));
			const bad: string[] = [];

			savePieces(homes) === source || bad.push('куски не складываются обратно буква в букву');
			watchFields(unknown);
			piecesOf(homes).forEach((theirs, key) => {
				const w = changeWords({key, kind: 'added', state: 'new', theirs}, context);

				[w.title, ...w.lines.flatMap(l => [l.label, l.now])].forEach(t => /<<|>>|setup\.|\$[a-z]|\{"|passage\(|\[object|undefined/.test(t) && bad.push(`${addressOf(key)}: команда вместо слов — ${t.slice(0, 120)}`));
			});
			watchFields(undefined);

			// Экран зовёт код, которого в игре нет (прежний код, вернувшийся с правкой автора).
			const script = withEngine('');

			homes.forEach(h => {
				if (h.key === '=script') {
					return;
				}
				new Set([...h.p.text.matchAll(/\bsetup\.([A-Za-z_]\w*)\s*\(/g)].map(m => m[1])).forEach(f => new RegExp(`\\bsetup\\.${f}\\s*=`).test(script) || bad.push(`«${h.p.name}» зовёт код, которого в игре нет: setup.${f}`));
			});
			bad.forEach(b => say(`НЕТ  ${b}`));
			say(`кусков ${piecesOf(homes).size}; выпуск ${notesOf(homes.map(h => h.p)).release}; настроек без названия ${Object.keys(unknown).filter(k => !['id', 'extra', 'raw', 'multiline', 'textsRaw'].includes(k)).length}`);
			return bad.length ? 1 : 0;
		}
		case 'problems': {
			const made = storyFromTwee(read(rest[0]));
			const passages = made.passages.map(p => ({name: p.name, tags: p.tags, text: p.text}));
			const check = checkGame({passages, script: made.script, start: made.passages.find(p => p.id === made.startPassage)?.name, stylesheet: made.stylesheet}, storyToGame(passages).game, [], [], undefined, notesOf(passages).fine);
			const lines = (title: string, list: typeof check.bad) => list.forEach(n => say(`${title}: ${n.title} — ${n.text}${n.place ? '' : ' (без места)'}`));

			lines('мешает', check.bad);
			lines('не доделано', check.todo);
			lines('посмотреть', check.look);
			lines('так и задумано', check.fine);
			say(`ошибок: ${check.bad.length}, не доделано: ${check.todo.length}, посмотреть: ${check.look.length}${check.fine.length ? `, так и задумано: ${check.fine.length}` : ''}`);
			process.exitCode = [...check.bad, ...check.todo, ...check.look].some(n => !n.place) ? 1 : 0;
			break;
		}
		case 'engine': {
			const homes = openPieces(read(rest[0]));
			const script = homes.find(h => h.key === '=script')!;
			const was = engineVersionIn(script.p.text);

			if (was < signalyEngineVersion) {
				script.p.text = withEngine(script.p.text);
				fs.writeFileSync(rest[0], savePieces(homes));
			}
			say(`движок истории: ${was}${was < signalyEngineVersion ? ` → ${signalyEngineVersion}` : ''}${was > signalyEngineVersion ? ` — НОВЕЕ, чем в twine-2 (${signalyEngineVersion})` : ''}`);
			return was > signalyEngineVersion ? 1 : 0;
		}
		default:
			say('команды: build, take, release, diff, edit, list, prints, problems, check, engine — описание в начале konstruktor/tools/story-cli.ts');
			return 2;
	}
}

main().then(
	code => (process.exitCode = code),
	e => {
		console.error(`НЕ ВЫШЛО: ${e.message}`);
		process.exitCode = 1;
	}
);
