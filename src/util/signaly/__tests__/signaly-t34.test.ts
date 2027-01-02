// Экспресс С3-4 (app/05, П-181): свет на игре — поля пакета, действие телефона, команда терминала, «Проверка», «Прогнать главу».
// Умолчания, моменты и ошибки сверены с логикой самого приложения.
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {parseAction, writeNetAction} from '../signaly-actions';
import {AppGame, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {lightKeys, lightProblems, lightSources, normAssist, normLight} from '../signaly-app-light';
import {actionTypes, appRefs} from '../signaly-app-model';
import {AppLogic, runChapters} from '../signaly-app-run';
import {readCodes} from '../signaly-codes';
import {signalyEngineBlock} from '../signaly-engine';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const same = (x: unknown) => JSON.parse(JSON.stringify(x));
const noId = (x: unknown) => JSON.parse(JSON.stringify(x, (k, v) => (k === 'id' ? undefined : v)));
const people = ['a', 'b'].map((id, i) => ({id, name: id.toUpperCase(), num: String(i + 1), login: `10${i}`}));
const pack = (x: AppGame = {}): AppGame => ({version: 1, title: 'П', masterCode: '99999999', accounts: people, chapters: [{id: 'c1', name: 'Первая', limit: 30}], apps: [], codes: [], blocks: [], ...x});
const full = {
	moments: [{id: 'm1', key: 'failure', name: 'Сбой', when: [{var: 'crash', op: '>=', value: '5'}], chapters: [1]}, {id: 'm2', key: 'spark', name: 'Искра'}],
	systems: [{id: 's1', key: 'sys1', name: 'Насос', v: 'pump', row: 'НАСОС', tasks: ['t1'], urgent: [{var: 'crash', op: '>', value: 0}]}],
	total: {by: 'systems'}
};
const shared = [{name: 'pump', label: 'Насос', value: 1}, {name: 'crash', label: 'Сбой', value: 0}];
const game = () =>
	pack({
		shared,
		light: full,
		cascade: {rows: [{id: 'r1', name: 'НАСОС', code: '71'}]},
		tasks: [{id: 't1', title: 'Починить', chapter: 1, mode: 'one', who: ['a'], doneEvent: 'fixed'}],
		alarms: [{id: 'x', name: 'Дым', light: 'smoke'}],
		chapters: [{id: 'c1', name: 'Первая', light: 'first', limit: 30}, {id: 'c2', name: 'Вторая'}]
	});
const passagesOf = (x: AppGame, screens: Array<[string, string]> = []) => {
	const story = gameToStory([], x, []);

	return [
		{name: 'StoryInit', tags: [], text: story.initText || ''},
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		...screens.map(([name, text]) => ({name, tags: [], text}))
	] as unknown as StoryPassage[];
};

it('умолчания — как у приложения, на испорченных значениях тоже', () => {
	[undefined, null, 'x', [], {}, {on: false}, {on: 0, pro: '', alarm: ' beda ', trip: 5}, {moments: [null, {}, {key: 7, when: 'x'}], systems: [3, {}, {key: '', tasks: 'x', urgent: [{}]}], total: {by: 'так', max: -1}}, full].forEach(v =>
		expect(noId(normLight(same(v ?? null)))).toEqual(noId(SG.normLight(same(v ?? null))))
	);
	expect(lightSources.map(([k, d]) => [k, d])).toEqual(same(SG.LIGHT_SRC).map((x: string[]) => [x[0], x[2]]));
	expect(actionTypes).toContain('light');
});

it('туда и обратно без потерь; моменты для списков — те же, что у приложения', () => {
	const g = same(SG.normalize(same(game())));
	const back = same(SG.normalize(same(storyToGame(passagesOf(g)).game)));

	expect(back.light).toEqual(g.light);
	expect(back.chapters.map((c: AppGame) => c.light)).toEqual(['first', '']);
	expect(back.alarms[0].light).toBe('smoke');
	expect(lightKeys(g).map(x => [x.id, x.name])).toEqual(same(SG.lightKeys(g)));
	expect(appRefs(passagesOf(g), readCodes(passagesOf(g)[2].text)).lights).toEqual(lightKeys(g));
	expect(same(SG.lightRule(back))).toEqual(same(SG.lightRule(g)));
});

it('ошибки — теми же словами, что редактор приложения', () => {
	const bad = same(
		SG.normalize(
			pack({
				shared: [...shared, {name: 'own', value: 0, personal: true}],
				light: {
					pro: 'не то',
					moments: [{name: 'Без ключа'}, {key: 'a b', when: [{var: 'own', op: '=', value: 1}, {var: 'нет', op: '=', value: 1}]}],
					systems: [{key: 'sys1', v: 'нет'}, {key: 'sys1', v: 'own', row: 'НЕТ', tasks: ['zz']}, {key: 'total'}],
					total: {by: 'var', v: ''}
				},
				codes: [{id: 'k', code: '5', actions: [{type: 'light', op: 'flash'}, {type: 'light', op: 'on', key: 'zzz'}, {type: 'light', op: 'auto'}]}]
			})
		)
	);
	const ours: string[] = [];

	lightProblems(bad, t => ours.push(t), t => ours.push(t));
	expect(ours.sort()).toEqual(same(SG.problems(bad)).map((x: {text: string}) => x.text).filter((t: string) => /Свет/.test(t)).sort());
	expect(ours.length).toBeGreaterThan(11);
	const none: string[] = [];

	lightProblems(same(SG.normalize(same(game()))), t => none.push(t), t => none.push(t));
	expect(none).toEqual([]);
});

it('команда терминала: разбор и запись, чужое — вставкой кода', () => {
	['<<sg-net light "spark" flash>>', '<<sg-net light "spark" flash 5>>', '<<sg-net light "spark" on>>', '<<sg-net light "spark" off>>', '<<sg-net light "ch1" scene>>', '<<sg-net light auto>>'].forEach(x => {
		const a = parseAction(x);

		expect(a).toMatchObject({type: 'net', op: 'light'});
		expect(writeNetAction(a as never)).toBe(x);
	});
	['<<sg-net light>>', '<<sg-net light "a">>', '<<sg-net light "a" on 5>>', '<<sg-net light "a" flash $n>>', '<<sg-net light auto on>>'].forEach(x => expect(parseAction(x).type).toBe('code'));
	expect(signalyEngineBlock()).toContain("case 'light':");
	const said = storyAppProblems(passagesOf(same(SG.normalize(same(game()))), [['Экран', '<<sg-net light "spark" on>><<sg-net light "нет" on>><<sg-net light auto>>']])).filter(p => p.passage === 'Экран');

	expect(said.map(p => p.text)).toEqual(['«Свет»: момента «нет» нет на вкладке «Свет» окна «Приложение».']);
});

it('«Прогнать главу»: какой свет когда', () => {
	const g = game();

	g.rules = [
		{id: 'q1', name: 'сбой', on: 'chapter', chapter: 1, minutes: 5, actions: [{type: 'term', name: 'crash', value: 7}]},
		{id: 'q2', name: 'прошёл', on: 'chapter', chapter: 1, minutes: 9, actions: [{type: 'term', name: 'crash', value: 0}, {type: 'light', op: 'flash', key: 'spark'}]},
		{id: 'q3', name: 'дым', on: 'chapter', chapter: 1, minutes: 12, actions: [{type: 'alarm', alarm: 'x', on: true}]},
		{id: 'q4', name: 'рукой', on: 'chapter', chapter: 1, minutes: 20, actions: [{type: 'light', op: 'on', key: 'spark'}]}
	];
	const [one] = runChapters(SG, same(g), {chapter: 1, findEvery: 0});

	expect(one.light.map(x => `${x.at} ${x.flash ? '*' : ''}${x.title}`)).toEqual(['0 Первая', '5 Первая + Сбой', '9 *Искра', '9 Первая', '12 Первая + smoke', '16 Первая', '20 Первая + Искра', '30 Первая + Вечер, Искра']);
	expect(runChapters(SG, same({...g, light: {on: false}}), {chapter: 1})[0].light.filter(x => !x.flash)).toEqual([]);
});

describe('вопросы ассистенту (П-183)', () => {
	const on = {on: true, name: 'ГОЛОС', hint: 'Коротко.', from: 1, max: 90, pause: 0, hush: ['first', 'spark'], text: false, turn: false, duck: 0};

	it('умолчания и испорченные значения — как у приложения', () => {
		[undefined, null, 'x', [], {}, {on: 1}, {on: true, max: 5, pause: '', from: -2, hush: 'x'}, {on: true, max: 'так', pause: 99999, hush: ['a', 'a', '', 'плохой ключ', null], duck: 'так', turn: 0}, {on: true, duck: 250}, {on: true, duck: ''}, {on: true, know: false, said: 99, pctWork: 'х', pctRepair: 50.6, pctBroken: -4, pctDrop: 2.5, pctMin: '', room: 'say', roomSay: '', roomSec: 400}, {on: true, room: 'нет', roomSay: null, roomSec: 0}, on].forEach(v => expect(normAssist(same(v ?? null))).toEqual(same(SG.normAssist(same(v ?? null)))));
	});

	it('туда и обратно без потерь; «Проверка» говорит то же, что приложение', () => {
		const g = same(SG.normalize(same({...game(), assist: on})));

		expect(same(SG.normalize(same(storyToGame(passagesOf(g)).game))).assist).toEqual(g.assist);

		const said = (x: AppGame) => {
			const list: string[] = [];

			lightProblems(x, t => list.push(`error ${t}`), t => list.push(`warn ${t}`));
			return list.filter(t => /Ассистент/.test(t)).sort();
		};
		const theirs = (x: AppGame) =>
			(same(SG.problems(x, {})) as Array<{level: string; text: string}>)
				.map(y => `${y.level} ${y.text}`)
				.filter(t => /Ассистент/.test(t))
				.sort();
		const bad = {...g, light: {...g.light, on: false}, assist: {...on, name: ' ', from: 9, hush: ['нет-такого']}};

		expect(theirs(g)).toEqual([]);
		expect(said(g)).toEqual([]);
		expect(theirs(bad).length).toBe(5);
		expect(said(bad)).toEqual(theirs(bad));
		// С4-2 (П-185): код в «Как чинить», отметка, которая не сработает, пустая фраза
		const t = (id: string, x: AppGame) => ({id, title: id, chapter: 1, mode: 'team', orc: 'all', ...x});
		const worse = same(SG.normalize(same({...g, codes: [{id: 'k', code: 'XYZ 777', actions: []}], assist: {...on, room: 'say', roomSay: ''}, light: {...g.light, systems: [{key: 'sys9', name: 'Насос', v: g.light.systems[0]?.v || '', fix: 'Введите xyz-777'}]}, tasks: [t('общее', {}), t('особое', {ideo: true}), t('тёмное', {perf: 'dark', perfText: 'а'}), t('закрытое', {view: 'closed'}), t('личное', {who: [g.accounts[0].id]})]})));

		expect(theirs(worse).filter(x => /^error/.test(x)).length).toBe(6);
		expect(said(worse)).toEqual(theirs(worse));
		expect(same(storyToGame(passagesOf(worse)).game.tasks).map((x: AppGame) => x.orc)).toEqual(['all', 'all', 'all', 'all', 'all']);
	});
});
