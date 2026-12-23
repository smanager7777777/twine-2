// «Twine СИГНАЛЫ 2», Терминал-10 (блок К6, часть К6-б — терминальная; «Поля для Twine» — app/05, П-140; ответы Т79 —
// twine2/05, 34): назначение и влияние — у задания asgBy, picks, infKind, у пакета taskBoss и influence (infCfg как
// SG.infCfg), co у награды; «Проверка» — Т79-2 а, Т79-6 а, «назначить больше, чем кандидатов», «назначающий удалён»;
// копия задания (Т79-7 а); пакет из релиза — туда и обратно без отличий.

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appSettingsName, appSettingsTag, diffGames, gameToStory, readSgpack, storyToGame, StoryPassage} from '../signaly-app';
import {copyTask, infCfg, influenceDefaults, normTask, taskHasCo, taskProblems} from '../signaly-app-tasks';
import {codesPassageName, codesTag} from '../signaly-codes';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));

const lines = (game: AppGame) => {
	const out: string[] = [];

	taskProblems(
		game,
		t => out.push(`error: ${t}`),
		t => out.push(`warn: ${t}`)
	);
	return out;
};

describe('поля задания — как SG.normTask (П-140)', () => {
	it('умолчания: запрос назначающему, назначить одного, влияние «задание»', () => {
		expect(normTask({})).toMatchObject({asgBy: '', picks: 1, infKind: 'task'});
	});

	it('неверные значения — к умолчаниям; «Сколько назначить» — 1…8', () => {
		expect(normTask({asgBy: 'boss', picks: 0, infKind: 'зз'})).toMatchObject({asgBy: '', picks: 1, infKind: 'task'});
		expect(normTask({asgBy: 'master', picks: '12', infKind: 'dispute'})).toMatchObject({asgBy: 'master', picks: 8, infKind: 'dispute'});
		expect(normTask({picks: 2.7}).picks).toBe(2);
	});

	it('галочка «всем участникам» — у «вместе» и у «одному» нескольким', () => {
		expect([taskHasCo({mode: 'team'}), taskHasCo({mode: 'one', picks: 2}), taskHasCo({mode: 'one', picks: 1}), taskHasCo({mode: 'each', picks: 2})]).toEqual([
			true,
			true,
			false,
			false
		]);
	});
});

describe('числа влияния — как SG.infCfg', () => {
	it('нет — умолчания (Т72-33 а: 1, 1, 2, 2; порог 60, верхних 3, с 4, ждать 3)', () => {
		expect(infCfg({})).toEqual({task: 1, res: 1, dispute: 2, thanks: 2, share: 60, top: 3, min: 4, wait: 3, read: 5, idle: 3, hold: 5, rest: 10});
		expect(infCfg(undefined)).toEqual(influenceDefaults);
	});

	it('отрицательное, пустое, не число — умолчание; «верхних» ≥ 1 целое; порог ≤ 100', () => {
		expect(infCfg({influence: {task: -1, res: '', dispute: 'x', top: 0.4, share: 150, wait: '5', min: 0}})).toEqual({
			...influenceDefaults,
			top: 1,
			share: 100,
			wait: 5,
			min: 0
		});
	});
});

describe('«Проверка» — как taskProblems приложения П48', () => {
	it('Т79-2 а: «не позже» раньше, чем у задания из «после» той же главы — предупреждение', () => {
		const out = lines({
			tasks: [
				{id: 't1', title: 'А', openMin: 20, doneEvent: 'e'},
				{id: 't2', title: 'Б', openMin: 10, after: ['t1'], doneEvent: 'e'},
				{id: 't3', title: 'В', chapter: 2, openMin: 5, after: ['t1'], doneEvent: 'e'}
			]
		});

		expect(out).toEqual(['warn: Задание «Б»: «не позже» (10 мин) раньше, чем у задания из «после» «А» (20 мин) — то закроется раньше своего срока.']);
	});

	it('назначить больше, чем кандидатов; назначающий — удалённый персонаж', () => {
		const out = lines({
			accounts: [{id: 'a1'}, {id: 'a2'}],
			taskBoss: 'gone',
			tasks: [{id: 't1', title: 'А', mode: 'one', picks: 3, doneEvent: 'e'}]
		});

		expect(out).toEqual(['warn: Задание «А»: назначить 3, а кандидатов 2.', 'error: Задания: назначающий — удалённый персонаж.']);
	});

	it('Т79-6 а: действие «Задание» на удалённое — у кода, правила, мини-игры, прибора, награды задания (каждое — один раз)', () => {
		const act = {type: 'task', task: 'gone', op: 'done'};
		const out = lines({
			codes: [{code: '77', actions: [act, act]}],
			rules: [{name: 'Правило', actions: [act]}],
			games: [{name: 'Игра', forks: [{actions: [act]}]}],
			apps: [{name: 'Прибор', actions: [act]}],
			tasks: [{id: 't1', title: 'А', doneEvent: 'e', actions: [act]}]
		});

		expect(out).toEqual([
			'error: Действие «Задание» ведёт на удалённое задание: код «77».',
			'error: Действие «Задание» ведёт на удалённое задание: правило «Правило».',
			'error: Действие «Задание» ведёт на удалённое задание: мини-игра «Игра».',
			'error: Действие «Задание» ведёт на удалённое задание: прибор «Прибор».',
			'error: Действие «Задание» ведёт на удалённое задание: награда задания «А».'
		]);
	});
});

describe('копия задания (Т79-7 а)', () => {
	it('новый id, «Кто», «после» и награда — как у исходного; исходное не меняется', () => {
		const src = normTask({id: 't1', title: 'Клапан', who: ['a1'], after: ['t0'], actions: [{type: 'say', text: 'x'}], picks: 2});
		const c = copyTask(src);

		expect(c.id).not.toBe('t1');
		expect({...c, id: 't1'}).toEqual({...src, title: 'Клапан (копия)'});
		c.who.push('a2');
		expect(src.who).toEqual(['a1']);
	});
});

describe('пакет приложения из последнего релиза (назначающий — тестировщик)', () => {
	function passagesOf(game: AppGame): StoryPassage[] {
		const r = gameToStory([], game, Object.keys(pack.files));

		return [
			{name: appSettingsName, tags: [appSettingsTag], text: r.settingsText},
			{name: codesPassageName, tags: [codesTag], text: r.codesText}
		];
	}

	it('туда и обратно: назначающий, числа влияния и поля заданий — как в пакете; отличий в «Общих настройках» и «Заданиях» нет', () => {
		const built = storyToGame(passagesOf(pack.game), Object.keys(pack.files)).game;

		expect(built.taskBoss).toBe(pack.game.taskBoss);
		expect(built.influence).toEqual(pack.game.influence);
		expect(built.tasks.map((t: AppGame) => [t.asgBy, t.picks, t.infKind])).toEqual(pack.game.tasks.map((t: AppGame) => [t.asgBy, t.picks, t.infKind]));
		expect(diffGames(built, pack.game).filter(d => d.section === 'Задания' || d.section === 'Общие настройки')).toEqual([]);
	});

	it('без назначающего и чисел влияния — не отличие от пакета с умолчаниями', () => {
		const bare = {...pack.game};

		delete bare.taskBoss;
		delete bare.influence;
		expect(diffGames(bare, {...pack.game, taskBoss: '', influence: {...influenceDefaults}}).filter(d => d.section === 'Общие настройки')).toEqual([]);
	});
});
