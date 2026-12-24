// Экспресс Т29: «Проверка» — тем же обходом пакета, что приложение (П75); «Прогнать главу»: задание даёт всё, что даёт его выполнение,
// события терминала — по списку автора, общие сцены — занятое время.
import {readFileSync} from 'fs';
import {join} from 'path';
import {strFromU8, unzipSync} from 'fflate';
import * as vm from 'vm';
import {AppGame, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {appProblems, storyAppProblems} from '../signaly-app-check';
import {AppLogic, busyMap, busyMinutes, planOf, runChapters} from '../signaly-app-run';
import {packWays} from '../signaly-app-ways';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const people = ['a', 'b', 'c'].map((id, i) => ({id, name: id.toUpperCase(), num: String(i + 1), login: `10${i}`}));
const pack = (x: AppGame): AppGame => ({version: 1, title: 'П', masterCode: '99999999', accounts: people, chapters: [{id: 'c1', name: 'Первая', limit: 120}, {id: 'c2', name: 'Вторая', limit: 60}], ...x});
const file = (id: string, x: AppGame = {}) => ({id, title: id, text: 'т'.repeat(1360), story: true, chapter: 1, who: ['a'], ...x});
const task = (id: string, x: AppGame = {}) => ({id, title: id, chapter: 1, who: ['a'], takes: 10, ...x});
const done = (id: string) => ({type: 'task', task: id, op: 'done'});
const event = (name: string) => ({type: 'event', name});
const open = (...blocks: string[]) => ({type: 'open', blocks, to: 'self'});
const run = (x: AppGame, o = {}, chapter = 1) => runChapters(SG, pack(x), {chapter, findEvery: 0, ...o}).pop()!;
const steps = (r: ReturnType<typeof run>) => r.steps.filter(s => s.kind !== 'find').map(s => `${s.acc} ${s.title} ${s.from}`);

describe('«Проверка»: чем открыть файл, выдать предмет, выполнить задание', () => {
	const rich: AppGame = {
		apps: ['код', 'задание', 'правило', 'файл', 'игра', 'сам', 'ловушка', 'никак'].map(id => ({id, name: id, start: false})),
		blocks: [
			file('из-награды'),
			file('из-правила'),
			file('из-игры'),
			file('сам-себя', {readActions: [open('сам-себя')]}),
			file('срок', {openMin: 20}),
			file('читатель', {start: true, readActions: [{type: 'app', app: 'файл'}]}),
			file('никак')
		],
		codes: [
			{id: 'k1', code: 'K-1', actions: [{type: 'app', app: 'код'}, done('код')]},
			{id: 'k2', code: 'K-2', app: 'сам', actions: [{type: 'app', app: 'сам'}]},
			{id: 'k3', code: 'K-3', app: 'ловушка', trap: true, trapAny: true, answer: 'щёлк'}
		],
		games: [{id: 'g', name: 'g', okActions: [open('из-игры'), {type: 'app', app: 'игра'}, done('игра')]}],
		rules: [{id: 'r', on: 'event', event: 'x', actions: [open('из-правила'), {type: 'app', app: 'правило'}, done('правило')]}],
		tasks: [
			task('код', {actions: [open('из-награды'), {type: 'app', app: 'задание'}]}),
			task('игра'),
			task('правило'),
			task('особое', {perf: 'speech', perfText: 'слова'}),
			task('событие', {doneEvent: 'y'}),
			task('никак', {actions: [done('никак')]}),
			task('снять', {actions: [{type: 'task', task: 'никак', op: 'open'}, {type: 'task', task: 'никак', op: 'drop'}]})
		]
	};
	const plain = (w: Record<string, Record<string, 1>>) => ['app', 'block', 'task'].map(k => Object.keys(w[k]).sort());
	const mine = (g: AppGame) => {
		const w = packWays(g);

		return [w.app, w.block, w.task].map(x => [...x].sort());
	};
	const doubt = /ни один код его не открывает|нечем выполнить/;

	it('то же, что SG.packWays приложения: большой пример и пакеты из релизов', () => {
		const packs = ['app-test-pack', 'app-test-net-pack', 'app-test-net-pack-p20', 'app-test-net-pack-p31', 'app-test-net-pack-p33'].map(name =>
			JSON.parse(strFromU8(unzipSync(readFileSync(join(__dirname, 'fixtures', `${name}.sgpack`)))['game.json']))
		);

		[pack(rich), ...packs].forEach(g => {
			const norm = SG.normalize(JSON.parse(JSON.stringify(g)));

			expect(mine(norm)).toEqual(plain(SG.packWays(norm)));
		});
	});

	it('строки «Проверки» — те же и слово в слово; остались только настоящие', () => {
		const g = SG.normalize(JSON.parse(JSON.stringify(pack(rich))));
		const own = appProblems(g).map(p => p.text).filter(t => doubt.test(t)).sort();

		expect(own).toEqual(SG.problems(g).map((p: {text: string}) => p.text).filter((t: string) => doubt.test(t)).sort());
		expect(own.map(t => t.replace(/»(?:,|:| закрыт).*/, '»'))).toEqual([
			'Блок «никак»',
			'Блок «сам-себя»',
			'Задание «никак»',
			'Задание «снять»',
			'Прибор «никак»',
			'Прибор «сам»'
		]);
	});

	it('убрать единственную выдачу — строка появляется', () => {
		const texts = (x: AppGame) => appProblems(pack({...rich, ...x})).map(p => p.text).filter(t => doubt.test(t));
		const before = texts({}).length;

		expect(texts({rules: []}).length).toBe(before + 3);
		expect(texts({games: []}).length).toBe(before + 3);
	});

	it('файл, который открывает экран терминала, — не ошибка (по названию и по id)', () => {
		const s = gameToStory([], pack({blocks: [file('Х1'), file('Х2'), file('Х3')], codes: [], tasks: [], apps: []}), []);
		const passages = [
			{name: 'Приложение', tags: ['app-settings'], text: s.settingsText},
			{name: 'Коды', tags: ['sg-codes'], text: s.codesText},
			...s.blocks.map(b => ({name: b.name, tags: ['app-block'], text: b.text})),
			{name: 'Экран', tags: [], text: '<<sg-net open "Х1, х2" "Пришло">>'}
		] as unknown as StoryPassage[];
		const lines = storyAppProblems(passages).filter(p => doubt.test(p.text));

		expect(lines.map(p => /«(.+?)»/.exec(p.text)![1])).toEqual(['Х3']);
	});

	it('«незаметно от других телефонов»: запретная фраза — не ошибка', () => {
		const say = (perf: string) =>
			appProblems(pack({censor: {on: true, pairs: 'тихий бунт | нет'}, tasks: [task('т', {perf, perfText: 'тихий бунт'})]})).filter(p => p.text.includes('срабатывает фильтр')).length;

		expect([say('dark'), say('speech')]).toEqual([0, 1]);
	});
});

describe('«Прогнать главу»: что даёт сделанное задание', () => {
	it('код открывает файл, шлёт событие, запускает мини-игру; её приз и правило — тоже', () => {
		const r = run({
			blocks: [file('Из кода'), file('Из игры'), file('По событию')],
			games: [{id: 'g', name: 'g', okActions: [open('Из игры'), done('Т')]}],
			codes: [{id: 'k', code: 'K-1', chapter: 1, opens: ['Из кода'], actions: [event('пуск'), {type: 'game', game: 'g'}]}],
			rules: [{id: 'r', on: 'event', event: 'пуск', actions: [{...open('По событию'), to: ['a']}]}],
			tasks: [task('Т')]
		});

		expect(steps(r)).toEqual(['a Т 0', 'a Из кода 10', 'a Из игры 12', 'a По событию 14']);
		expect([r.lost, r.undone]).toEqual([[], []]);
	});

	it('мини-игра без кода, событие «выполнено», правило по переменной и по событию', () => {
		const r = run({
			blocks: [file('Ф-игра'), file('Ф-событие'), file('Ф-число'), file('Ф-правило')],
			shared: [{name: 'сч', value: 0}, {name: 'n', value: 0}],
			games: [{id: 'g', name: 'g', okActions: [open('Ф-игра'), done('Игра')]}],
			rules: [
				{id: 'r1', on: 'event', event: 'готово', actions: [{...open('Ф-событие'), to: ['a']}]},
				{id: 'r2', on: 'var', var: 'n', op: '>=', value: '3', actions: [{...open('Ф-число'), to: ['a']}, done('Число')]},
				{id: 'r3', on: 'event', event: 'сигнал', actions: [{...open('Ф-правило'), to: ['a']}, done('Правило')]}
			],
			tasks: [task('Игра'), task('Событие', {doneEvent: 'готово'}), task('Число'), task('Правило')]
		});

		expect(r.steps.filter(s => s.kind === 'file').map(s => s.title)).toEqual(['Ф-игра', 'Ф-событие', 'Ф-число', 'Ф-правило']);
		expect([r.lost, r.undone]).toEqual([[], []]);
	});

	it('закрыло правило — награда задания приходит исполнителю', () => {
		const r = run({
			blocks: [file('Награда')],
			rules: [{id: 'r', on: 'chapter', chapter: 1, minutes: 5, actions: [done('Т')]}],
			tasks: [task('Т', {takes: 30, actions: [open('Награда')]})]
		});

		expect(steps(r)).toEqual(['a Т 0', 'a Награда 5']);
	});

	it('код задания не находят случайно раньше срока; «Осмотреть» есть у всех', () => {
		const r = run(
			{
				blocks: [file('Ф'), file('Осмотр', {who: ['b']})],
				codes: [
					{id: 'k1', code: 'K-1', chapter: 1, opens: ['Ф'], actions: [done('Т')]},
					{id: 'k2', code: 'K-2', app: 'look', who: ['b'], chapter: 1, opens: ['Осмотр']}
				],
				tasks: [task('Т', {open: 'manual', openMin: 40})]
			},
			{findEvery: 5}
		);

		expect(steps(r)).toEqual(['b Осмотр 6', 'a Т 40', 'a Ф 50']);
		expect(r.late).toEqual([{title: 'Т', at: 40, kind: 'task', only: true}]);
	});

	it('«вместе»: файл с кода — всем участникам, событие — один раз', () => {
		const r = run({
			shared: [{name: 'n', value: 0}],
			blocks: [file('Ф', {who: []}), file('Раз', {who: ['c']})],
			codes: [{id: 'k', code: 'K-1', chapter: 1, opens: ['Ф'], actions: [{type: 'term', name: 'n', op: 'add', value: 1}, done('Т')]}],
			rules: [
				{id: 'r1', on: 'var', var: 'n', op: '>=', value: '2', actions: [event('дважды')]},
				{id: 'r2', on: 'var', var: 'n', op: '>=', value: '1', actions: [{...open('Раз'), to: ['c']}]}
			],
			tasks: [task('Т', {mode: 'team', who: ['a', 'b']})]
		});

		expect(steps(r).sort()).toEqual(['a Т 0', 'a Ф 11', 'b Т 0', 'b Ф 10', 'c Раз 10']);
	});

	it('необязательное неоткрытое задание — не ошибка; «дольше в N раз»', () => {
		const r = run({tasks: [task('Проба', {open: 'manual', opt: true, endMode: 'drop'}), task('Т')]}, {slow: 1.5});

		expect([r.undone, r.optional]).toEqual([[], ['Проба']]);
		expect(r.steps[0]).toMatchObject({title: 'Т', from: 0, to: 15});
	});
});

describe('«Терминал и общие сцены» — список автора', () => {
	const x = {
		blocks: [file('Ф1'), file('Ф2', {who: ['b']})],
		rules: [
			{id: 'r1', on: 'event', event: 'гудок', actions: [{...open('Ф1'), to: ['a']}]},
			{id: 'r2', on: 'event', event: 'ответ', actions: [{...open('Ф2'), to: ['b']}]},
			{id: 'r3', on: 'event', event: 'забыт', actions: [{type: 'notify', notice: 'n', to: []}]}
		],
		notices: [{id: 'n', title: 'Н'}]
	};
	const termPlan = [
		{ch: 1, after: '', min: 20, event: 'гудок'},
		{ch: 1, after: 'гудок', min: 7, event: 'ответ', title: 'Сцена', takes: 40, who: []},
		{ch: 1, after: 'нет такого', min: 1, event: 'никогда'},
		{ch: 1, after: '', min: 60, event: '', title: 'Опрос', takes: 5, who: ['c']}
	];

	it('события — по списку и в свои минуты; чего не хватает и что не случилось — видно', () => {
		const r = run({...x, termPlan}, {findEvery: 10});

		expect(steps(r)).toEqual(['a Ф1 20', 'b Ф2 27']);
		expect(r.planned).toBe(true);
		expect(r.outer).toEqual(['забыт']);
		expect(r.planLeft).toEqual(['нет такого → никогда']);
	});

	it('без списка — как раньше: раз в 10 минут; когда прислал, видно', () => {
		const r = run(x, {findEvery: 10});

		expect(r.planned).toBe(false);
		expect(r.outer).toEqual(['гудок', 'ответ', 'забыт']);
		expect(Object.keys(r.outerAt).sort()).toEqual(['гудок', 'забыт', 'ответ']);
	});

	it('сцена — занятое время: всем или только «кому»; свои минуты считаются отдельно', () => {
		const r = run({...x, termPlan});
		const [a, b, c] = r.people;

		// сцена 27–67: a — 40 мин и файл 2 мин до неё; b — файл внутри сцены; c — ещё «Опрос» 60–65 внутри сцены
		expect([a.busy, a.all, b.busy, b.all, c.busy, c.all]).toEqual([2, 42, 2, 40, 0, 40]);
		expect(busyMinutes(r, 'c').slice(26, 28)).toEqual([false, true]);
		expect(busyMap(r).rows[2].cells.map(y => y.busy)).toEqual([0, 3, 15, 15, 7, 0, 0, 0]);
	});

	it('строка главы 1 во второй главе не случается; список переживает пакет и обратно', () => {
		const r = run({...x, termPlan: [{ch: 1, after: '', min: 500, event: 'гудок'}, {ch: 2, after: '', min: 5, event: 'ответ'}]}, {}, 2);

		expect(steps(r)).toEqual(['b Ф2 5']);

		const s = gameToStory([], pack({apps: [], codes: [], blocks: [], tasks: [], termPlan}), []);
		const back = storyToGame([
			{name: 'Приложение', tags: ['app-settings'], text: s.settingsText},
			{name: 'Коды', tags: ['sg-codes'], text: s.codesText}
		] as unknown as StoryPassage[]).game;

		expect(planOf(back)).toEqual(planOf({termPlan}));
		expect(planOf(SG.normalize(JSON.parse(JSON.stringify(back))))).toEqual(planOf({termPlan}));
	});
});
