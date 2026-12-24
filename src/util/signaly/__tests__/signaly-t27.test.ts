// Экспресс Т27 (app/05, П-170, П-171): письмо, финал, «вопрос и четыре варианта», «камеры вместе», {роль}; блоки «Письма» и «Цвета»,
// «ожидание решения» у «Решения». Умолчания и «Проверка» сверены с логикой самого приложения.
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {NetAction, parseAction, writeNetAction} from '../signaly-actions';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {appProblems, storyAppProblems} from '../signaly-app-check';
import {gameKinds, normGame} from '../signaly-app-games';
import {eventHints, finalText, normFinal} from '../signaly-app-late';
import {actionTypes, defaultTexts} from '../signaly-app-model';
import {normPerf, taskPerfs} from '../signaly-app-needs';
import type {AppLogic} from '../signaly-app-run';
import {renameScreen} from '../signaly-rename';
import {blockTypes, findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const same = (x: unknown) => JSON.parse(JSON.stringify(x));
const people = ['a', 'b', 'c'].map((id, i) => ({id, name: id.toUpperCase(), num: String(i + 1), login: `10${i}`}));
const pack = (x: AppGame): AppGame => ({version: 1, title: 'П', masterCode: '99999999', accounts: people, chapters: [{id: 'c1', name: 'Первая'}], apps: [], codes: [], blocks: [], ...x});
const passagesOf = (x: AppGame, screens: Array<[string, string]> = []) => {
	const story = gameToStory([], x, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		...story.blocks.map(b => ({name: b.name, tags: ['app-block'], text: b.text})),
		...screens.map(([name, text]) => ({name, tags: [], text}))
	] as unknown as StoryPassage[];
};
const full = () =>
	pack({
		tasks: [{id: 't1', title: 'Письмо', mode: 'each', perf: 'letter', perfText: 'Кому?', letterMin: 7, letterMax: 0}],
		games: [
			{id: 'g1', kind: 'quiz', name: 'Книга', stages: 1, pairs: [{q: 'В', ok: '1', no: '2', no2: '3', no3: '4'}]},
			{id: 'g2', kind: 'qrall', name: 'Строй', partners: ['a', 'b'], qrBy: {a: 'Q1', b: 'Q2'}, crewColor: '#112233'}
		],
		glitches: [{id: 's1', name: 'Имя', kind: 'visual', fx: ['noise'], seconds: 0, fix: 'say', say: '{роль}', fixActions: [{type: 'event', name: 'named'}]}],
		final: {after: {a: {any: 'Всем', e2: 'Второй'}, b: {any: 'Б'}, c: {any: 'В'}}, close: false},
		rules: [{id: 'q', name: 'Конец', on: 'event', event: 'x', actions: [{type: 'final', st: 'after', end: 2}, {type: 'letterback'}]}]
	});

it('умолчания и пределы — как у приложения', () => {
	['', null, undefined, 'x', -5, 0, 0.4, 7, '12', 1e6].forEach(v => {
		const task = {id: 't', title: 'Т', perf: 'letter', letterMin: v, letterMax: v};
		const theirs = same(SG.normalize(pack({tasks: [same(task)]}))).tasks[0];

		expect(normPerf(same(task))).toMatchObject({perf: 'letter', letterMin: theirs.letterMin, letterMax: theirs.letterMax});
		expect(same(normFinal({after: {a: {any: v, e1: v}, b: v}, close: v}))).toEqual(same(SG.normFinal({after: {a: {any: v, e1: v}, b: v}, close: v})));
		['quiz', 'qrall'].forEach(kind => {
			const game = {id: 'g', kind, name: 'И', crewColor: v, holdSec: v, pairs: [{q: v, no2: v}]};
			const mine = same(normGame(same(game)));
			const app = same(SG.normGame(same(game)));

			if (kind === 'quiz') {
				delete app.crewColor;
			} else {
				app.pairs = app.pairs.map(({no2, no3, ...p}: AppGame) => (no2 || no3 ? {...p, no2, no3} : p));
			}
			// зона круга — только у «круга»
			['zone', 'zoneCut', 'zoneUp', 'turnSec', 'ease'].forEach(k => delete app[k]);
			expect(mine).toEqual(app);
		});
	});
	[null, 'x', {after: []}].forEach(x => expect(same(normFinal(x))).toEqual(same(SG.normFinal(x))));
	Object.entries(same(SG.normalize(pack({}))).texts as Record<string, string>).forEach(([k, v]) => expect([k, defaultTexts[k]]).toEqual([k, v]));
});

it('виды мини-игр, особых заданий и действий — все, что знает приложение', () => {
	expect([...gameKinds].sort()).toEqual(SG.GAME_KINDS.map((x: string[]) => x[0]).sort());
	expect([...taskPerfs].sort()).toEqual(SG.TASK_PERF.map((x: string[]) => x[0]).sort());
	expect(Object.keys(SG.ACTIONS).filter(k => !actionTypes.includes(k))).toEqual([]);
});

it('пакет через историю и обратно — без потерь; умолчания — не отличие', () => {
	const back = storyToGame(passagesOf(full())).game;

	expect(diffGames(full(), back, {}, {})).toEqual([]);
	expect(back.games).toEqual([expect.objectContaining({kind: 'quiz'}), expect.objectContaining({kind: 'qrall', crewColor: '#112233'})]);
	expect(back.games[0].pairs).toEqual([{q: 'В', ok: '1', no: '2', no2: '3', no3: '4'}]);
	expect(back.tasks[0]).toMatchObject({perf: 'letter', letterMin: 7, letterMax: 0});
	expect(back.glitches[0]).toMatchObject({say: '{роль}', fixActions: [{type: 'event', name: 'named'}]});
	expect([finalText(back, 'a', 2), finalText(back, 'a', 1), finalText(back, 'c', 3), finalText(back, 'нет', 0)]).toEqual(['Второй', 'Всем', 'В', '']);

	const app = full();
	const changed = diffGames(app, same(SG.normalize(same(app))), {}, {}).flatMap(d => d.changed);

	expect(changed.filter(k => /final|fixActions|letter|crew|pairs/.test(String(k)))).toEqual([]);
	expect(eventHints(full()).find(h => h.name === 'named')?.key).toBe('own');
});

it('«Проверка» — те же строки, что у приложения', () => {
	const bad = full();

	bad.tasks.push({id: 't2', title: 'Один', perf: 'letter', mode: 'any', who: ['a', 'b']}, {id: 't3', title: 'Свой', perf: 'letter', who: ['a']});
	bad.games.push(
		{id: 'g3', kind: 'quiz', name: 'Пусто', pairs: []},
		{id: 'g4', kind: 'quiz', name: 'Мало', stages: 5, pairs: [{q: 'В', ok: '1', no: '1'}, {q: 'Г', ok: '1', no: '2'}]},
		{id: 'g5', kind: 'qrall', name: 'Никого', forks: [{by: 'each', branches: [{name: '1'}, {name: '2'}]}]},
		{id: 'g6', kind: 'qrall', name: 'Не все', partners: ['a', 'b'], qrBy: {a: 'Q'}}
	);
	bad.final = {after: {zz: {any: 'x'}, a: {e1: '1'}, b: {e1: '1', e2: '2', e3: '3'}}};

	const about = /Финал|исьм|Мини-игра/;
	const mine = (g: AppGame) => appProblems(same(g), new Set()).filter(p => about.test(p.text)).map(p => p.text).sort();
	const theirs = (g: AppGame) => (SG.problems(SG.normalize(same(g)), {}) as AppGame[]).map(p => String(p.text ?? p)).filter(t => about.test(t)).sort();

	expect(theirs(bad).length).toBeGreaterThan(8);
	expect(mine(bad)).toEqual(theirs(bad));
	expect(mine(full())).toEqual(theirs(full()));
	bad.tasks = [];
	expect(mine(bad)).toEqual(theirs(bad));
	expect(mine(bad)).toContain('«Письма вернулись»: в игре нет задания «письмо».');
});

it('экраны терминала рядом с пакетом', () => {
	const said = (g: AppGame, screens: Array<[string, string]>) => storyAppProblems(passagesOf(g, screens)).filter(p => /Письма|Цвета|Финал|Решение/.test(p.text));
	const quiet = {...full(), rules: []};
	const none = {...quiet, tasks: [], final: undefined};
	const decision = (words: string) => `<<sg-decision title "wait after 5" o1 "А"${words}>>\n<<sg-decision-row "К" text "В" a "1">>\n<</sg-decision>>`;

	expect(said(quiet, [['Р', decision(' wait after 0')], ['П', '<<sg-letters back end>>']])).toEqual([]);
	expect(said(none, [['П', '<<sg-letters title "x">>']])).toMatchObject([{passage: 'П', level: 'warn'}]);
	expect(said(none, [['П', '<<link "в">><<sg-net letterback>><</link>>']])).toMatchObject([{passage: 'П'}]);
	expect(said(none, [['Р', decision(' after 0')]])).toHaveLength(3);
	// слова внутри заголовка — не слова команды
	expect(said(none, [['Р', decision('')]])).toEqual([]);
	expect(said(none, [['Р', decision(' wait')]])).toMatchObject([{passage: 'Р', text: expect.stringContaining('убрать этот экран нечему')}]);
	expect(said(none, [['Р', decision(' wait')], ['И', '<<sg-net final off>>']])).toEqual([]);
	expect(said(quiet, [])).toMatchObject([{text: expect.stringContaining('показать их некому')}]);
	expect(said(none, [['Ц', '<<sg-ink>>\n<<sg-ink-row "Жёлтый" ok "Зелёный" color "#22cc44">>\n<<sg-ink-row "Синий" color "#22cc44">>\n<</sg-ink>>']])).toMatchObject([{passage: 'Ц', text: expect.stringContaining('Синий')}]);
});

it('действия «Телефонам» — туда и обратно; лишнее — код', () => {
	['<<sg-net final wait>>', '<<sg-net final after>>', '<<sg-net final after 2>>', '<<sg-net final off>>', '<<sg-net letterback>>'].forEach(x => {
		const a = parseAction(x) as NetAction;

		expect(a.type).toBe('net');
		expect(writeNetAction(a)).toBe(x);
	});
	['<<sg-net final>>', '<<sg-net final after 4>>', '<<sg-net final wait 1>>', '<<sg-net letterback now>>', '<<sg-net final after $final>>'].forEach(x => expect(parseAction(x).type).toBe('code'));
});

it('блоки: запись, чтение, переименование экрана', () => {
	(['letters', 'ink', 'decision'] as const).forEach(type => {
		expect(blockTypes).toContain(type);

		const text = writeBlock(newBlock(type));
		const found = findBlocks(`до\n${text}\nпосле`);

		expect(found).toHaveLength(1);
		expect(found[0].type).toBe(type);
		expect(writeBlock(found[0])).toBe(text);
	});
	expect(writeBlock(newBlock('decision'))).toMatch(/^<<sg-decision[^\n]* after 0[^\n]* wait>>/);
	expect(findBlocks('<<sg-ink>>\n<<sg-ink-row "А" ok "Б" color "#112233">>\n<</sg-ink>>')[0].options).toEqual([{values: {label: 'А', ok: 'Б', color: '#112233'}, extra: []}]);
	expect(renameScreen('<<sg-letters goto "Был">> <<sg-ink goto "Был">><</sg-ink>>', 'Был', 'Стал')).toBe('<<sg-letters goto "Стал">> <<sg-ink goto "Стал">><</sg-ink>>');
});

it('надписи форм есть в обоих языках', () => {
	['ru', 'en-US'].forEach(lang => {
		const s = JSON.parse(readFileSync(join(__dirname, `../../../../public/locales/${lang}.json`), 'utf8')).signaly;

		gameKinds.forEach(k => expect(typeof s.phone.games.kinds[k]).toBe('string'));
		taskPerfs.filter(Boolean).forEach(k => expect([typeof s.phone.tasks.perfs[k], typeof s.phone.tasks.perfHint[k]]).toEqual(['string', 'string']));
		actionTypes.forEach(k => expect([k, typeof s.phone.act.types[k]]).toEqual([k, 'string']));
		blockTypes.forEach(k => expect([k, typeof s.blocks.add[k]]).toEqual([k, 'string']));
		Object.keys(defaultTexts).forEach(k => expect([k, typeof s.phone.general.text[k]]).toEqual([k, 'string']));
	});
});
