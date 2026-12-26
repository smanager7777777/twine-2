// Конструктор-02 (движок 66): детали вместо кода — запись на терминале, «как будто пришло», «каждый раз заново»,
// «один раз за игру», «после видео», списки отметок, «играет музыка». Поведение в игре — details-play.
import {readFileSync} from 'fs';
import {join} from 'path';
import {actionTypes} from '../../../dialogs/passage-edit/signaly-action-list';
import {ActionType, markLists, newAction, parseAction, writeAction} from '../signaly-actions';
import {signalyEngineBlock} from '../signaly-engine';
import {findEvent, setEventHead} from '../signaly-events';
import {findValues, parseExpr, writeExpr, writeValue} from '../signaly-logic';
import {renameScreen, screenMentions} from '../signaly-rename';

describe('действия', () => {
	it.each([
		['<<sg-record "f-1" from "КОРАБЛЬ">>', {from: 'КОРАБЛЬ', id: 'f-1', type: 'record'}],
		['<<sg-record "f-1" off>>', {from: '', id: 'f-1', off: true, type: 'record'}],
		['<<sg-got "door" who "3" send>>', {event: 'door', send: true, type: 'got', who: '3'}],
		['<<sg-got "door">>', {event: 'door', send: false, type: 'got', who: ''}],
		['<<sg-mark "Нашли своё" "Первый">>', {item: 'Первый', list: 'Нашли своё', type: 'mark'}],
		['<<sg-mark "Нашли своё" "Первый" off>>', {item: 'Первый', list: 'Нашли своё', off: true, type: 'mark'}],
		['<<sg-after-video "Экран и ещё" event "film-end">>', {event: 'film-end', passage: 'Экран и ещё', type: 'aftervideo'}],
		['<<sg-after-video "Дом">>', {event: '', passage: 'Дом', type: 'aftervideo'}],
		['<<sg-net event "door" once>>', {a: 'door', once: true, op: 'event', type: 'net'}]
	])('%s', (text, expected) => {
		const action = parseAction(text);

		expect(action).toMatchObject(expected);
		expect(writeAction(action)).toBe(text);
		expect(writeAction({...action, raw: undefined})).toBe(text);
	});

	it('обычное событие осталось прежним', () => {
		const action = parseAction('<<sg-net event "door">>');

		expect(action).toMatchObject({a: 'door', op: 'event', type: 'net'});
		expect(action).not.toHaveProperty('once');
	});

	it('чего форма не умеет — остаётся кодом', () => {
		['<<sg-record $id>>', '<<sg-record "a" лишнее>>', '<<sg-got "a" who>>', '<<sg-mark "только список">>', '<<sg-after-video "a" event "b" event "c">>', '<<sg-net event "a" дважды>>'].forEach(t => expect([t, parseAction(t).type]).toEqual([t, 'code']));
	});

	it('новое действие читается обратно, есть в списке и подписано на обоих языках', () => {
		const types: ActionType[] = ['record', 'got', 'mark', 'aftervideo'];

		types.forEach(type => {
			expect(parseAction(writeAction(newAction(type))).type).toBe(type);
			expect(actionTypes).toContain(type);
			['ru', 'en-US'].forEach(lang => expect(typeof JSON.parse(readFileSync(join(__dirname, `../../../../public/locales/${lang}.json`), 'utf8')).signaly.actions.types[type]).toBe('string'));
		});
	});

	it('списки отметок истории — из действий и условий', () => {
		expect(markLists(['<<sg-mark "Своё" "1">> <<sg-mark "Своё" "2">>', '<<if setup.marked("Другое") gte 1>>', '<<sg-mark "Своё" "1" off>>'])).toEqual([{items: ['1', '2'], list: 'Своё'}, {items: [], list: 'Другое'}]);
	});
});

describe('условия и значения', () => {
	it.each([
		['setup.phoneNew("event", "door")', {code: 'door', kind: 'phone', op: 'new', person: '', phone: 'event'}],
		['setup.phoneNew("event", "door", "3")', {code: 'door', kind: 'phone', op: 'new', person: '3', phone: 'event'}],
		['setup.marked("Своё") gte 3', {item: '', kind: 'marks', list: 'Своё', op: 'ge', value: 3}],
		['setup.marked("Своё", "1") gt 0', {item: '1', kind: 'marks', list: 'Своё', op: 'on'}],
		['setup.marked("Своё", "1") is 0', {item: '1', kind: 'marks', list: 'Своё', op: 'off'}],
		['setup.musicOn()', {kind: 'music', op: 'on'}],
		['not setup.musicOn()', {kind: 'music', op: 'off'}]
	])('%s', (text, expected) => {
		const parsed = parseExpr(text)!;

		expect(parsed.conds).toHaveLength(1);
		expect(parsed.conds[0]).toMatchObject(expected);
		expect(writeExpr(parsed.conds, 'and')).toBe(text);
	});

	it('вместе с переменной', () => {
		expect(parseExpr('setup.musicOn() and $cyc gt 0')!.conds.map(c => c.kind)).toEqual(['music', undefined]);
	});

	it('«каждый раз заново» — само по себе повтор', () => {
		const text = '<<sg-event stay setup.phoneNew("event", "door")>>';
		const head = findEvent(text)!;

		expect(head.repeat).toBe(true);
		expect(setEventHead(text, head)).toBe('<<sg-event repeat stay setup.phoneNew("event", "door")>>');
		expect(findEvent('<<sg-event setup.phone("event", "door") gt 0>>')!.repeat).toBe(false);
	});

	it('сколько отмечено — значением', () => {
		const text = '<span class="sg-value"><<= setup.marked("Своё")>></span>';
		const [value] = findValues(text);

		expect(value).toMatchObject({from: 0, label: '', marks: 'Своё', name: '', to: text.length});
		expect(writeValue(value)).toBe(text);
		expect(findValues('<span class="sg-value">Дом: <<= setup.visits("Дом")>></span>')[0]).toMatchObject({label: 'Дом', screen: 'Дом'});
		expect(findValues('<span class="sg-value"><<= $a ? "да" : "нет">></span>')[0]).toMatchObject({name: 'a', no: 'нет', yes: 'да'});
		expect(findValues('<span class="sg-value"><<= $a>> из 8</span>')[0]).toMatchObject({name: 'a', of: 8});
	});
});

it('переименовали экран — «После видео» ведёт на новый', () => {
	const text = '<<sg-after-video "Старый" event "Старый">>';

	expect(screenMentions(text)).toEqual(['Старый']);
	expect(renameScreen(text, 'Старый', 'Новый')).toBe('<<sg-after-video "Новый" event "Старый">>');
});

it('команды — в движке по одному разу', () => {
	const engine = signalyEngineBlock();

	['sg-record', 'sg-got', 'sg-mark', 'sg-after-video'].forEach(name => expect([name, engine.split(`Macro.add('${name}'`).length]).toEqual([name, 2]));
	['setup.phoneNew', 'setup.marked', 'setup.musicOn', 'setup.signaly.eventOnce'].forEach(name => expect([name, engine.split(`${name} = `).length]).toEqual([name, 2]));
});
