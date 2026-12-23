// Экспресс Т19 (К9, К8; app/05, П-153…П-155): вкладки «Вещества», «Зависимости», «Голос» → «Фильтр», осмотр и особые задания.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import type {Story} from '../../../store/stories';
import type {AppGame} from '../../../util/signaly/signaly-app';
import {normTask} from '../../../util/signaly/signaly-app-tasks';
import {readCodes} from '../../../util/signaly/signaly-codes';
import {TaskForm} from '../../signaly-tasks/signaly-task-form';
import {AppActions, AppRefsContext} from '../signaly-app-fields';
import {CensorFields, DepsTab, ResTab} from '../signaly-app-needs-tab';

const L = (k: string) => `signaly.phone.${k}`;
const refs = {
	chapters: [{n: 1, name: 'А'}],
	accounts: [{id: 'a1', num: '1', name: 'Один'}],
	blocks: [], notices: [], alarms: [], glitches: [], apps: [{id: 'p1', name: 'Прибор'}], votes: [], palette: [], voice: {}, games: [], tasks: [], rooms: [],
	res: [{id: 'r1', name: 'В'}],
	deps: [{id: 'd1', name: 'Т'}],
	spy: {},
	shared: [{name: 'x', label: '', value: 0, personal: true}, {name: 'y', label: '', value: 0}]
};
const wrap = (el: React.ReactElement) => render(<AppRefsContext.Provider value={refs}>{el}</AppRefsContext.Provider>);
const tab = () => ({sel: {}, setGame: jest.fn(), setSel: jest.fn(), setTable: jest.fn(), table: readCodes('')});

it('вещества: переменная — только личная, у шкафчика — только общая; ящик — со своим QR', () => {
	const p = tab();

	wrap(<ResTab {...p} game={{res: [{id: 'r1', name: 'В'}], cabinet: {on: true}}} />);

	const options = (k: string) => [...(screen.getByLabelText(L(k)) as HTMLSelectElement).options].map(o => o.value);

	expect([options('res.var'), options('res.cabVar')]).toEqual([['', 'x'], ['', 'y']]);
	fireEvent.change(screen.getByLabelText(L('res.var')), {target: {value: 'x'}});
	expect(p.setGame.mock.calls[0][0].res).toEqual([{id: 'r1', name: 'В', var: 'x'}]);
	fireEvent.click(screen.getByText(L('res.boxAdd')));
	expect(p.setGame.mock.calls[1][0].boxes[0].code).toMatch(/^\d{6}$/);
});

it('зависимости: пишется только тронутое; список чисел; без галочки «высказаться» её полей нет', () => {
	const p = tab();

	wrap(<DepsTab {...p} game={{deps: [{id: 'd1', name: 'Т'}]}} story={{passages: []} as unknown as Story} />);
	expect(screen.queryByLabelText(L('deps.says'))).toBeNull();
	fireEvent.change(screen.getByLabelText(L('deps.gap')), {target: {value: '45, 30'}});
	expect(p.setGame.mock.calls[0][0].deps[0]).toEqual({id: 'd1', name: 'Т', gap: [45, 30]});
	fireEvent.change(screen.getByLabelText(L('deps.acc')), {target: {value: 'a1'}});
	expect(p.setGame.mock.calls[1][0].deps[0]).toEqual({id: 'd1', name: 'Т', acc: 'a1'});
});

it('фильтр: проверка фразы', () => {
	const setGame = jest.fn();

	wrap(<CensorFields game={{censor: {pairs: 'раз два | нет'}}} setGame={setGame} />);
	fireEvent.change(screen.getByLabelText(L('censor.said')), {target: {value: 'раз два три'}});
	expect(screen.getByRole('status').textContent).toBe(L('censor.hit'));
	fireEvent.change(screen.getByLabelText(L('censor.said')), {target: {value: 'три'}});
	expect(screen.getByRole('status').textContent).toBe(L('censor.miss'));
	fireEvent.click(screen.getByLabelText(L('censor.on')));
	expect(setGame).toHaveBeenCalledWith({censor: {pairs: 'раз два | нет', on: true}});
});

it('задание: осмотр прибором; поля — по виду особого задания', () => {
	const set = jest.fn();
	const {rerender} = wrap(<TaskForm set={set} tasks={[]} x={normTask({id: 't'})} />);
	const show = (x: AppGame) =>
		rerender(
			<AppRefsContext.Provider value={refs}>
				<TaskForm set={set} tasks={[]} x={normTask({id: 't', ...x})} />
			</AppRefsContext.Provider>
		);

	expect(screen.queryByLabelText(L('tasks.perfText'))).toBeNull();
	fireEvent.change(screen.getByLabelText(L('tasks.examApp')), {target: {value: 'p1'}});
	expect(set).toHaveBeenCalledWith({examApp: 'p1'});
	show({perf: 'debate'});
	['perfText', 'perfText2', 'perfMin'].forEach(k => expect(screen.getByLabelText(L(`tasks.${k}`))).toBeTruthy());
	expect(screen.queryByLabelText(L('tasks.perfSys'))).toBeNull();
	show({perf: 'route'});
	expect(screen.getByLabelText(L('tasks.perfSys'))).toBeTruthy();
});

it('действия: зависимость и фильтр', () => {
	const onChange = jest.fn();

	wrap(<AppActions actions={[{type: 'dep', dep: 'd1', op: 'calm'}, {type: 'censor', op: 'hold', sec: 60}]} onChange={onChange} self />);
	fireEvent.change(screen.getByLabelText(L('act.dep')), {target: {value: ''}});
	expect(onChange.mock.calls[0][0][0]).toEqual({type: 'dep', dep: '', op: 'calm'});
	fireEvent.change(screen.getByLabelText(L('act.seconds')), {target: {value: '30'}});
	expect(onChange.mock.calls[1][0][1]).toEqual({type: 'censor', op: 'hold', sec: 30});
});
