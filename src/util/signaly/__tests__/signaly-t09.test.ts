// «Twine СИГНАЛЫ 2», Терминал-09 (блок К6, часть К6-а — терминальная; Т74-22 а): задания ЗДН — game.tasks по «Полям
// для Twine» (app/05, П-138): normTask как SG.normTask, хранение строками <<app-task>> в «Приложении», действие
// «Задание», «Проверка» (как taskProblems приложения), пакет из релиза — туда и обратно.

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {
	AppGame,
	appBlockTag,
	appSettingsName,
	appSettingsTag,
	diffGames,
	gameToStory,
	readSettings,
	readSgpack,
	storyToGame,
	StoryPassage,
	writeSettings
} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {actionTypes, appRefs} from '../signaly-app-model';
import {afterChoices, newTask, normTask, taskLabel, taskProblems, withoutTask} from '../signaly-app-tasks';
import {codesPassageName, codesTag, readCodes} from '../signaly-codes';
import {newAction} from '../../../dialogs/signaly-app/signaly-app-fields';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));

function passagesOf(game: AppGame): StoryPassage[] {
	const r = gameToStory([], game, Object.keys(pack.files));

	return [
		{name: appSettingsName, tags: [appSettingsTag], text: r.settingsText},
		{name: codesPassageName, tags: [codesTag], text: r.codesText},
		...r.blocks.map(b => ({name: b.name, tags: [appBlockTag], text: b.text}))
	];
}

/** Умолчания SG.normTask приложения (logic.js, П47) — сверены с кодом приложения в Терминал-09. */
const defaults = {
	title: 'Задание',
	text: '',
	reward: '',
	note: '',
	chapter: 1,
	who: [],
	mode: 'one',
	view: 'open',
	after: [],
	open: '',
	openEvent: '',
	openMin: 0,
	doneEvent: '',
	actions: [],
	// Терминал-10 (П-140): назначение и влияние.
	asgBy: '',
	picks: 1,
	infKind: 'task',
	// Терминал-11 (П-142…П-144).
	low: false,
	getActions: [],
	endMode: 'self',
	opt: false,
	orc: '',
	till: 0,
	ideo: false,
	// Экспресс Т19 (П-154, П-155)
	examApp: '',
	examWho: [],
	perf: '',
	perfText: '',
	perfText2: '',
	perfSys: '',
	perfTail: 5,
	perfMin: 2,
	perfStrict: 0,
	// Экспресс Т27 (П-170)
	letterMin: 5,
	letterMax: 600
};

describe('normTask — как SG.normTask', () => {
	it('новое задание — все поля с умолчаниями, id с «t»', () => {
		const t = newTask(2);

		expect(t.id).toMatch(/^t[a-z0-9]{1,6}$/);
		expect({...t, id: undefined}).toEqual({...defaults, chapter: 2, id: undefined});
	});

	it('неверные значения — к умолчаниям; «min» (старое) — «manual»; «после» — только непустые строки', () => {
		const t = normTask({id: 'x', chapter: '0', mode: 'all', view: 'gray', open: 'min', openMin: -5, after: ['a', '', 3, 'b'], title: ''});

		expect(t).toMatchObject({chapter: 1, mode: 'one', view: 'open', open: 'manual', openMin: 0, after: ['a', 'b'], title: 'Задание'});
		expect(normTask({id: 'y', open: 'event', openMin: '7', chapter: '3'})).toMatchObject({open: 'event', openMin: 7, chapter: 3});
	});

	it('исходный объект не меняется, лишние поля остаются', () => {
		const raw = {id: 'z', extra: 1};

		expect(normTask(raw)).toMatchObject({id: 'z', extra: 1, mode: 'one'});
		expect(raw).toEqual({id: 'z', extra: 1});
	});
});

describe('хранение — строки <<app-task>> пассажа «Приложение»', () => {
	it('пишется по строке на задание, читается обратно', () => {
		const tasks = [normTask({id: 't1', title: 'Один'}), normTask({id: 't2', title: 'Два', after: ['t1']})];
		const text = writeSettings({version: 1, tasks});

		expect(text.match(/<<app-task>>/g)).toHaveLength(2);
		expect(text).not.toMatch(/"tasks"/);
		expect(readSettings(text).game.tasks).toEqual(tasks);
	});

	it('старая история: задания внутри <<app-general>> — читаются и при записи уходят в строки', () => {
		const old = `<<app-general>>{"version":1,"tasks":[{"id":"t9","title":"Старое"}]}<</app-general>>`;
		const game = readSettings(old).game;

		expect(game.tasks).toEqual([{id: 't9', title: 'Старое'}]);
		expect(writeSettings(game)).toContain('<<app-task>>{"id":"t9","title":"Старое"}<</app-task>>');
	});

	it('без заданий — пустой список', () => {
		expect(readSettings(writeSettings({version: 1})).game.tasks).toEqual([]);
	});
});

describe('пакет приложения из последнего релиза (три задания тестировщика)', () => {
	it('в пакете есть задания и действия «Задание»', () => {
		expect(pack.game.tasks.length).toBeGreaterThanOrEqual(3);
		expect(JSON.stringify(pack.game.codes)).toContain('"type":"task"');
	});

	it('туда и обратно: задания — как в пакете (сырые: умолчания дописывает SG.normalize), действия «Задание» у кодов — как были, раздел «Задания» без отличий', () => {
		const built = storyToGame(passagesOf(pack.game), Object.keys(pack.files)).game;

		expect(built.tasks).toEqual(pack.game.tasks);
		expect(built.tasks.map(normTask)).toEqual(pack.game.tasks.map(normTask));
		const taskActs = (codes: AppGame[]) =>
			codes.flatMap(c => (c.actions ?? []).filter((a: AppGame) => a.type === 'task').map((a: AppGame) => `${c.code}:${a.task}:${a.op}`)).sort();

		expect(taskActs(built.codes)).toEqual(taskActs(pack.game.codes));
		expect(diffGames(built, pack.game).filter(d => d.section === 'Задания')).toEqual([]);
	});

	it('«Проверка»: у заданий пакета ошибок нет', () => {
		const built = storyToGame(passagesOf(pack.game), Object.keys(pack.files)).game;

		expect(appProblems(built).filter(p => p.text.startsWith('Задание') && p.level === 'error')).toEqual([]);
	});

	it('списки форм: задания — для действия «Задание»', () => {
		const passages = passagesOf(pack.game);
		const refs = appRefs(passages, readCodes(passages[1].text));

		expect(refs.tasks.map(t => t.id)).toEqual(pack.game.tasks.map((t: AppGame) => t.id));
		expect(refs.tasks[0]).toEqual({id: pack.game.tasks[0].id, title: pack.game.tasks[0].title, chapter: 1});
	});
});

describe('«Проверка» — как taskProblems приложения', () => {
	const lines = (game: AppGame) => {
		const out: string[] = [];

		taskProblems(
			game,
			t => out.push(`error: ${t}`),
			t => out.push(`warn: ${t}`)
		);
		return out;
	};

	it('удалённое в «после», событие без названия, «Кто» без персонажей, нечем выполнить', () => {
		expect(
			lines({
				accounts: [{id: 'a1'}],
				tasks: [{id: 't1', title: 'А', after: ['gone'], open: 'event', who: ['zz']}]
			})
		).toEqual([
			'error: Задание «А»: в «после заданий» — удалённое задание.',
			'error: Задание «А»: открывается по событию, но событие не указано.',
			'error: Задание «А»: в «Кто» нет ни одного персонажа пакета.',
			'warn: Задание «А»: его нечем выполнить (нет действия «Задание → выполнено» у кода, правила, мини-игры, нет события и «Как выполняется») — только с пульта.'
		]);
	});

	it('круг в «после»; выполнение действием кода или событием — без предупреждения', () => {
		const out = lines({
			codes: [{code: '1', actions: [{type: 'task', task: 't1', op: 'done'}]}],
			tasks: [
				{id: 't1', title: 'А', after: ['t2']},
				{id: 't2', title: 'Б', after: ['t1'], doneEvent: 'ev'}
			]
		});

		expect(out).toEqual(['error: Задание «А»: круг в «после заданий» — оно ждёт само себя.', 'error: Задание «Б»: круг в «после заданий» — оно ждёт само себя.']);
	});

	it('в общей «Проверке истории» — у пассажа «Приложение»', () => {
		const list = appProblems({masterCode: '123456', tasks: [{id: 't1', title: 'А', open: 'event', opt: true}]});

		expect(list.filter(p => p.text.startsWith('Задание'))).toEqual([
			{level: 'error', ref: {id: 't1', index: 0, kind: 'tasks'}, text: 'Задание «А»: открывается по событию, но событие не указано.', where: 'settings'},
			{level: 'warn', ref: {id: 't1', index: 0, kind: 'tasks'}, text: expect.stringContaining('нечем выполнить'), where: 'settings'}
		]);
	});
});

describe('связки и удаление', () => {
	const tasks = [normTask({id: 't1', chapter: 1}), normTask({id: 't2', chapter: 2, after: ['t1']}), normTask({id: 't3', chapter: 3, after: ['t1', 't2'], actions: [{type: 'task', task: 't2', op: 'open'}]})];

	it('«после заданий» — только другие задания не позже своей главы', () => {
		expect(afterChoices(tasks, tasks[1]).map(t => t.id)).toEqual(['t1']);
		expect(afterChoices(tasks, tasks[2]).map(t => t.id)).toEqual(['t1', 't2']);
		expect(taskLabel(tasks[1])).toBe('гл.2 · Задание');
	});

	it('удалённое задание пропадает из «после» и из действий наград', () => {
		const next = withoutTask(tasks, 't2');

		expect(next.map(t => t.id)).toEqual(['t1', 't3']);
		expect(next[1].after).toEqual(['t1']);
		expect(next[1].actions).toEqual([{type: 'task', task: '', op: 'open'}]);
	});
});

describe('действие «Задание»', () => {
	it('есть в списке действий; новое — первое задание, «выполнено», без «кому»', () => {
		expect(actionTypes).toContain('task');
		const refs = {tasks: [{id: 'tA', title: 'А', chapter: 1}]} as never;

		expect(newAction('task', true, refs)).toEqual({type: 'task', op: 'done', task: 'tA'});
		expect(newAction('task', false, {tasks: []} as never)).toEqual({type: 'task', op: 'done'});
	});
});
