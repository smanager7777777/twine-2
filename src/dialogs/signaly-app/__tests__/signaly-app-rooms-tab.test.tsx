// Экспресс Т18 (К5; app/05, П-150…П-152): вкладка «Отсеки» — новый отсек, статус по главам, таблица «точка × персонаж»; действия.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import type {AppGame} from '../../../util/signaly/signaly-app';
import {parseObject} from '../../../util/signaly/signaly-app-model';
import {readCodes} from '../../../util/signaly/signaly-codes';
import {AppActions, AppRefsContext} from '../signaly-app-fields';
import {pointAnswer, RoomsTab, withPointAnswer} from '../signaly-app-rooms-tab';
import {phoneEntry} from '../signaly-app-tabs';

const L = (k: string) => `signaly.phone.${k}`;
const refs = {
	chapters: [{n: 1, name: 'А'}, {n: 2, name: 'Б'}],
	accounts: [{id: 'a1', num: '1', name: 'Один'}],
	blocks: [], notices: [], alarms: [], glitches: [], apps: [], votes: [], palette: [], voice: {}, games: [], tasks: [],
	rooms: [{id: 'r1', name: 'Первый'}, {id: 'r2', name: 'Второй'}],
	res: [], deps: [],
	spy: {}, shared: []
};
const show = (game: AppGame, codes: AppGame[] = []) => {
	const setGame = jest.fn();
	const setTable = jest.fn();
	const table = {...readCodes(''), codes: codes.map(d => phoneEntry('5', 'Точка', d))};

	render(
		<AppRefsContext.Provider value={refs}>
			<RoomsTab game={game} sel={{}} setGame={setGame} setSel={jest.fn()} setTable={setTable} table={table} />
		</AppRefsContext.Provider>
	);
	return {setGame, setTable};
};

it('новый отсек — заблокирован, со своим QR', () => {
	const {setGame} = show({});

	fireEvent.click(screen.getByText(L('rooms.add')));
	expect(setGame.mock.calls[0][0].rooms[0]).toMatchObject({status: 'locked', byCh: {}, code: expect.stringMatching(/^\d{6}$/)});
});

it('статус с главы пишется и убирается; проникновение — только у каюты', () => {
	const {setGame} = show({rooms: [{id: 'r1', name: 'Первый', byCh: {2: 'open'}}]});

	fireEvent.change(screen.getByLabelText(L('rooms.byCh')), {target: {value: 'truth'}});
	expect(setGame.mock.calls[0][0].rooms[0].byCh).toEqual({2: 'truth'});
	fireEvent.change(screen.getByLabelText(L('rooms.byCh')), {target: {value: ''}});
	expect(setGame.mock.calls[1][0].rooms[0].byCh).toEqual({});
	expect(screen.queryByText(L('rooms.break'))).toBeNull();
});

it('таблица: ответ персонажу — особый ответ кода; точка добавляется в этот отсек', () => {
	const {setTable} = show({rooms: [{id: 'r1', name: 'Первый'}]}, [{id: 'k', room: 'r1', answer: 'Всем'}, {id: 'n', room: 'r2'}]);

	expect(screen.getAllByLabelText(L('rooms.cell'))).toHaveLength(1);
	fireEvent.change(screen.getByLabelText(L('rooms.cell')), {target: {value: 'Ему'}});
	expect(parseObject(setTable.mock.calls[0][0].codes[0].phone)).toMatchObject({answer: 'Всем', variants: [{who: ['a1'], chapter: 1, answer: 'Ему'}]});
	fireEvent.click(screen.getByText(L('rooms.addPoint')));
	expect(parseObject(setTable.mock.calls[1][0].codes[2].phone)).toMatchObject({room: 'r1'});
});

it('ответ персонажу: пустой — убран, но не вместе с открываемыми блоками; другая глава — своя', () => {
	const a = withPointAnswer({}, 'a1', 1, 'х');

	expect(pointAnswer(a, 'a1', 1)).toBe('х');
	expect(pointAnswer(a, 'a1', 2)).toBe('');
	expect(withPointAnswer(a, 'a1', 1, '').variants).toEqual([]);
	expect(withPointAnswer({variants: [{who: ['a1'], chapter: 1, answer: 'х', opens: ['b']}]}, 'a1', 1, '').variants).toHaveLength(1);
	expect(withPointAnswer({variants: [{who: ['a1', 'a2'], chapter: 1, answer: 'х'}]}, 'a1', 1, 'у').variants).toHaveLength(2);
});

it('действия: отсек — открыть, «без уведомления» только у открытия; запрос — события ответа', () => {
	const onChange = jest.fn();

	render(
		<AppRefsContext.Provider value={refs}>
			<AppActions actions={[{type: 'room', room: 'r1', st: 'locked'}, {type: 'ask', to: 'self'}]} onChange={onChange} self />
		</AppRefsContext.Provider>
	);
	expect(screen.queryByLabelText(L('act.roomQuiet'))).toBeNull();
	fireEvent.change(screen.getByLabelText(L('act.roomSt')), {target: {value: 'open'}});
	expect(onChange.mock.calls[0][0][0]).toEqual({type: 'room', room: 'r1', st: 'open'});
	fireEvent.change(screen.getByLabelText(L('act.askEvYes')), {target: {value: 'да'}});
	expect(onChange.mock.calls[1][0][1]).toMatchObject({type: 'ask', evYes: 'да'});
});
