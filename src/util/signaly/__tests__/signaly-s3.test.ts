// Сверка-3: «уведомления ждут» у сбоя, уведомление мастеру, один код с разными условиями — как у приложения.
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {appProblems} from '../signaly-app-check';
import {AppGame} from '../signaly-app';
import {AppLogic} from '../signaly-app-run';

let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(readFileSync(join(__dirname, '../../../../public/signaly-app/logic.js'), 'utf8'), box);
	SG = box.SG as AppLogic;
});

const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
const code = (id: string, value: string, more: AppGame = {}) => ({id, code: value, answer: 'ответ ' + id, actions: [], ...more});
const cond = (value: string, more: AppGame = {}) => ({when: [{var: 'ход', op: '=', value}], whenMode: 'wrong', ...more});
const game = (codes: AppGame[]) =>
	plain(SG.normalize({accounts: [{id: 'a1', login: '111', name: 'Первый'}], codes, masterCode: '98765432', shared: [{name: 'ход', value: '0'}], title: 'Проба'})) as AppGame;

it('повтор кода: с условиями и «как неверный» — не повтор; остальное — как SG.problems', () => {
	const sets: AppGame[][] = [
		[code('c0', '77', cond('0')), code('c1', '77', cond('1')), code('c2', '77', cond('2'))],
		[code('c0', '77', cond('0')), code('c1', '77')],
		[code('c0', '77'), code('c1', '77', cond('1'))],
		[code('c0', '77', cond('0', {whenMode: ''})), code('c1', '77', cond('1', {whenMode: ''}))],
		[code('c0', '77'), code('c1', '78')]
	];
	const about = /повторяется/;
	const count = (list: {text?: unknown}[]) => list.map(p => String(p.text)).filter(t => about.test(t));

	sets.forEach(codes => {
		const g = game(codes);

		expect(count(appProblems(g))).toEqual(count(plain(SG.problems(g, {}))));
	});
	expect(sets.map(codes => count(appProblems(game(codes))).length)).toEqual([0, 0, 1, 1, 0]);
});

it('отвечает код, чьё условие выполнено', () => {
	const g = game([code('c0', '77', cond('0')), code('c1', '77', cond('1'))]);
	const ask = (value: string) => {
		const r = plain((SG as unknown as {resolveCode: (g: AppGame, c: AppGame, v: string) => unknown}).resolveCode(g, {account: 'a1', chapter: 1, vars: {ход: value}}, '77'));

		return r.code ? r.code.id : r.kind;
	};

	expect([ask('0'), ask('1'), ask('5')]).toEqual(['c0', 'c1', 'wrong']);
});

it('уведомление мастеру и «уведомления ждут» доходят до телефонов как есть', () => {
	const g = plain(
		SG.normalize({
			accounts: [{id: 'a1', login: '111', name: 'Первый'}],
			codes: [code('c0', '77', {actions: [{type: 'notify', to: 'master', title: 'Знак', text: 'сработало'}]})],
			glitches: [{hush: true, id: 'g1', kind: 'full', name: 'Стоп'}, {id: 'g2', kind: 'full', name: 'Прочее'}]
		})
	);

	expect(g.codes[0].actions[0]).toMatchObject({text: 'сработало', to: 'master', type: 'notify'});
	expect(g.glitches.map((x: AppGame) => x.hush)).toEqual([true, false]);
});
