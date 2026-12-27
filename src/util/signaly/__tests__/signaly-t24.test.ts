// Экспресс Т24 (06, 434, 888; Т74-24 а, Т74-30 а): «Карта занятости» и «Прогнать главу» — на логике самого приложения
// (public/signaly-app/logic.js); «начать с нуля». Весь путь автора в программе — electron-path.
import {readFileSync} from 'fs';
import {join} from 'path';
import * as vm from 'vm';
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {accountsOf, badgeCode, newSettings, parseObject} from '../signaly-app-model';
import {AppLogic, busyMap, clock, readMinutes, runChapters} from '../signaly-app-run';
import {startPack, startSteps} from '../signaly-app-start';
import {normTask} from '../signaly-app-tasks';

const file = (name: string) => readFileSync(join(__dirname, '../../../../public/signaly-app', name), 'utf8');
let SG: AppLogic;

beforeAll(() => {
	const box: Record<string, unknown> = {console, setTimeout, Date, Math, JSON};

	box.window = box;
	vm.runInNewContext(file('logic.js'), box);
	SG = box.SG as AppLogic;
});

const people = ['a', 'b', 'c'].map((id, i) => ({id, name: id.toUpperCase(), num: String(i + 1), login: `10${i}`}));
const pack = (x: AppGame): AppGame => ({version: 1, title: 'П', masterCode: '99999999', accounts: people, chapters: [{id: 'c1', name: 'Первая', limit: 60}, {id: 'c2', name: 'Вторая', limit: 60}], ...x});
const story = (id: string, x: AppGame = {}) => ({id, title: id, text: 'т'.repeat(6800), story: true, chapter: 1, who: ['a'], readSec: 60, ...x});
const run = (x: AppGame, chapter = 1, o = {}) => runChapters(SG, pack(x), {chapter, findEvery: 0, ...o}).pop()!;

it('logic.js — тот же код, что в плеере предпросмотра', () => {
	expect(file('player.html')).toContain(file('logic.js').trim());
});

it('файл → задание → награда-файл: по порядку, с минутами; карта по 15 минут', () => {
	const r = run({
		blocks: [story('Ф1', {start: true}), story('Ф2')],
		tasks: [{id: 't1', title: 'З1', chapter: 1, who: ['a'], takes: 12, actions: [{type: 'open', blocks: ['Ф2'], to: 'self'}]}]
	});

	expect(r.steps.map(s => [s.acc, s.kind, s.title, s.from, s.to])).toEqual([
		['a', 'file', 'Ф1', 0, 10],
		['a', 'task', 'З1', 10, 22],
		['a', 'file', 'Ф2', 22, 32]
	]);
	expect(r.people[0]).toMatchObject({busy: 32, files: 2, tasks: 1, freeAt: 32, left: [], empty: []});
	expect([r.lost, r.undone, r.late]).toEqual([[], [], []]);

	const map = busyMap(r);

	expect(map.times).toEqual(['0:00', '0:15', '0:30', '0:45']);
	expect(map.rows[0].cells.map(c => c.busy)).toEqual([15, 15, 2, 0]);
	expect(map.rows[0].cells[0].items.map(x => x.title)).toEqual(['Ф1', 'З1']);
});

it('не дошло: файл без кода, задание без события; срок «не позже» — открыл, пустое окно видно', () => {
	const r = run({
		blocks: [story('Потерян', {who: ['b', 'c']}), story('По сроку', {openMin: 45})],
		tasks: [
			{id: 't1', title: 'Ждёт мастера', chapter: 1, who: ['b'], open: 'manual'},
			{id: 't2', title: 'По сроку', chapter: 1, who: ['a'], open: 'manual', openMin: 40}
		]
	});

	expect(r.lost).toEqual([{id: 'Потерян', title: 'Потерян', who: ['b', 'c']}]);
	expect(r.undone).toEqual([{id: 't1', title: 'Ждёт мастера', why: 'closed'}]);
	expect(r.late).toEqual([
		{title: 'По сроку', at: 40, kind: 'task', only: true},
		{title: 'По сроку', at: 45, kind: 'file', only: true}
	]);
	expect(r.people[0].empty).toEqual([[0, 40]]);
	expect(r.people[1]).toMatchObject({freeAt: -1, left: ['Потерян', 'Ждёт мастера']});
});

it('находки: код главы открывает файл, событие терминала — задание и правило с аварией для всех', () => {
	const r = run(
		{
			blocks: [story('Ф')],
			codes: [{id: 'k', code: 'K-1', who: ['a'], opens: ['Ф'], chapter: 1}],
			alarms: [{id: 'al', name: 'А', title: 'ТРЕВОГА'}],
			tasks: [{id: 't', title: 'Ремонт', chapter: 1, who: ['b'], open: 'event', openEvent: 'сбой'}],
			rules: [{id: 'r', on: 'event', event: 'сбой', actions: [{type: 'alarm', alarm: 'al'}]}]
		},
		1,
		{findEvery: 5}
	);

	expect(r.outer).toEqual(['сбой']);
	expect(r.events).toEqual([{at: 5, title: 'ТРЕВОГА'}]);
	expect(r.lost).toEqual([]);
	expect(r.undone).toEqual([]);
	expect(r.codesLeft).toEqual([]);
	expect(r.steps.filter(s => s.kind === 'task').map(s => s.acc)).toEqual(['b']);
});

it('«вместе» — когда своё сделали все; общее — одному; «каждому» — у каждого своё', () => {
	const r = run({
		tasks: [
			{id: 'x', title: 'Вместе', chapter: 1, mode: 'team', who: ['a', 'b'], takes: 5},
			{id: 'y', title: 'Общее', chapter: 1, takes: 5},
			{id: 'z', title: 'Каждому', chapter: 1, mode: 'each', takes: 5}
		]
	});
	const who = (title: string) => r.steps.filter(s => s.title === title).map(s => s.acc).sort();

	expect(who('Вместе')).toEqual(['a', 'b']);
	expect(who('Общее')).toHaveLength(1);
	expect(who('Каждому')).toEqual(['a', 'b', 'c']);
	expect(r.undone).toEqual([]);
});

it('вторая глава — после первой: невыполненное закрыто концом главы, файлы первой не приходят снова; правила — по минутам', () => {
	const r = run(
		{
			blocks: [story('Ф1', {start: true}), story('Ф2', {chapter: 2, start: true})],
			tasks: [{id: 't', title: 'Т', chapter: 1, who: ['b'], open: 'manual'}],
			notices: [{id: 'n', title: 'НОВОСТИ'}],
			rules: [{id: 'r', on: 'chapter', chapter: 2, minutes: 20, actions: [{type: 'notify', notice: 'n', to: []}]}]
		},
		2
	);

	expect(r.chapter).toBe(2);
	expect(r.steps.map(s => s.title)).toEqual(['Ф2']);
	expect(r.events).toEqual([{at: 20, title: 'НОВОСТИ'}]);
	expect(r.undone).toEqual([]);
});

it('одинаковый пакет — одинаковый прогон; исходный пакет не меняется', () => {
	const x = {blocks: [story('Ф', {start: true})], tasks: [{id: 't', title: 'Т', chapter: 1}]};
	const before = JSON.stringify(x);

	expect(run(x)).toEqual(run(x));
	expect(JSON.stringify(x)).toBe(before);
});

it('минуты и время', () => {
	expect(readMinutes({text: 'а'.repeat(1360)}, 680)).toBe(2);
	expect(readMinutes({text: '', readSec: 180}, 680)).toBe(3);
	expect([clock(0), clock(95)]).toEqual(['0:00', '1:35']);
});

it('«занимает, минут» — в пакете и обратно; не задано — в пакете нет', () => {
	expect('takes' in normTask({id: 't'})).toBe(false);

	const game = pack({apps: [], codes: [], blocks: [], tasks: [normTask({id: 't', title: 'Т', takes: 25})]});
	const s = gameToStory([], game, []);
	const back = storyToGame([
		{name: 'Приложение', tags: ['app-settings'], text: s.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: s.codesText}
	] as unknown as StoryPassage[]).game;

	expect(back.tasks[0].takes).toBe(25);
	expect(diffGames(game, back, {}, {}).filter(d => d.section === 'Задания')).toEqual([]);
});

it('с нуля: персонажи с разными кодами входа, главы; имеющееся остаётся; приложение ошибок не видит; шаги', () => {
	const first = startPack(newSettings('Новая'), {people: [], codes: [], texts: {} as never}, 8, 3);
	const logins = first.table.people.map(p => parseObject(p.phone)!.login);

	expect(accountsOf(first.table).map(a => a.name)).toEqual(Array.from({length: 8}, (_, i) => `Персонаж ${i + 1}`));
	expect(new Set(logins).size).toBe(8);
	expect(first.game.chapters).toHaveLength(3);
	// бейджи по умолчанию у новых персонажей не совпадают
	for (let i = 0; i < 100; i++) {
		const next = startPack(newSettings('Новая'), {people: [], codes: [], texts: {} as never}, 8, 1);

		expect(new Set(next.table.people.map(p => badgeCode(parseObject(p.phone)!))).size).toBe(8);
	}
	expect(startPack(first.game, first.table, 2, 1)).toEqual(first);

	const steps = startSteps([], first.game, first.table, false, 0);

	expect(steps.map(s => s.id)).toEqual(['people', 'chapters', 'folder', 'files', 'tasks', 'codes', 'terminal', 'run']);
	expect(steps.filter(s => s.done).map(s => s.id)).toEqual(['people']);
});
