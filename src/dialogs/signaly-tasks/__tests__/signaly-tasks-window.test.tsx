// «Twine СИГНАЛЫ 2», Терминал-09 (блок К6-а; Т74-22 а): окно «Задания» — список, форма по «Полям для Twine»
// (app/05, П-138), «Сохранить» — строки <<app-task>> в пассаже «Приложение»; удаление чистит «после».
import {fireEvent, render, screen, within} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory, StoryInspector} from '../../../test-util';
import {useStoriesContext} from '../../../store/stories';
import {appSettingsName, appSettingsTag, readSettings, writeSettings} from '../../../util/signaly/signaly-app';
import {withEngine} from '../../../util/signaly/signaly-appearance';
import {normTask} from '../../../util/signaly/signaly-app-tasks';
import {SignalyTasksWindow} from '../signaly-tasks-window';

const L = (k: string) => `signaly.phone.tasks.${k}`;
const W = (k: string) => `signaly.tasksWindow.${k}`;

const Window: React.FC = () => {
	const {stories} = useStoriesContext();

	return <SignalyTasksWindow onClose={jest.fn()} story={stories[0]} />;
};

function setup(tasks: unknown[]) {
	const story = fakeStory(0);
	const settings = fakePassage({
		name: appSettingsName,
		story: story.id,
		tags: [appSettingsTag],
		text: writeSettings({version: 1, chapters: [{name: 'Первая'}, {name: 'Вторая'}], tasks})
	});

	story.script = withEngine('');
	story.passages = [settings];
	render(
		<FakeStateProvider stories={[story]}>
			<Window />
			<StoryInspector />
		</FakeStateProvider>
	);
	return () => readSettings(screen.getByTestId(`passage-${settings.id}`).textContent ?? '').game.tasks;
}

describe('<SignalyTasksWindow>', () => {
	it('пустая история: «+ Добавить» — задание с умолчаниями; правка названия и «Кому»; «Сохранить» пишет <<app-task>>', () => {
		const saved = setup([]);

		expect(screen.getByText(W('none'))).toBeTruthy();
		fireEvent.click(screen.getByText(W('add')));
		fireEvent.change(screen.getByLabelText(L('title')), {target: {value: 'Починить шлюз'}});
		fireEvent.change(screen.getByLabelText(L('mode')), {target: {value: 'team'}});
		fireEvent.change(screen.getByLabelText(L('view')), {target: {value: 'closed'}});
		expect(saved()).toEqual([]);
		fireEvent.click(screen.getByText('signaly.appearance.save'));

		const list = saved();

		expect(list).toHaveLength(1);
		expect(list[0]).toEqual({...normTask({}), id: list[0].id, title: 'Починить шлюз', mode: 'team', view: 'closed'});
	});

	it('«Когда открывается» — по событию: поле «Событие»; «не позже» — число', () => {
		const saved = setup([normTask({id: 't1', title: 'А'})]);

		expect(screen.queryByLabelText(L('openEvent'))).toBeNull();
		fireEvent.change(screen.getByLabelText(L('open')), {target: {value: 'event'}});
		fireEvent.change(screen.getByLabelText(L('openEvent')), {target: {value: 'шлюз открыт'}});
		fireEvent.change(screen.getByLabelText(L('openMin')), {target: {value: '25'}});
		fireEvent.click(screen.getByText('signaly.appearance.save'));
		expect(saved()[0]).toMatchObject({open: 'event', openEvent: 'шлюз открыт', openMin: 25});
	});

	it('«после заданий» — задания не позже своей главы; смена главы на более раннюю убирает лишние', () => {
		const saved = setup([normTask({id: 't1', title: 'Первое', chapter: 1}), normTask({id: 't2', title: 'Второе', chapter: 2}), normTask({id: 't3', title: 'Третье', chapter: 2, after: ['t2']})]);

		fireEvent.click(screen.getByText(/гл\.2 · Третье/));

		const group = screen.getByRole('group', {name: L('after')});

		expect(within(group).getAllByRole('checkbox').map(c => c.parentElement?.textContent)).toEqual(['гл.1 · Первое', 'гл.2 · Второе']);
		fireEvent.click(within(group).getByLabelText('гл.1 · Первое'));
		fireEvent.change(screen.getByLabelText(L('chapter')), {target: {value: '1'}});
		fireEvent.click(screen.getByText('signaly.appearance.save'));
		expect(saved()[2]).toMatchObject({chapter: 1, after: ['t1']});
	});

	it('удаление: задание пропадает и из «после» других', () => {
		const saved = setup([normTask({id: 't1', title: 'Первое'}), normTask({id: 't2', title: 'Второе', after: ['t1']})]);

		jest.spyOn(window, 'confirm').mockReturnValue(true);
		fireEvent.click(screen.getByText('signaly.codes.delete'));
		fireEvent.click(screen.getByText('signaly.appearance.save'));
		expect(saved().map((t: {id: string; after: string[]}) => [t.id, t.after])).toEqual([['t2', []]]);
	});

	it('награда — действия телефона; «Задание» есть в списке действий', () => {
		setup([normTask({id: 't1', title: 'Первое'})]);

		const add = screen.getAllByLabelText('signaly.phone.act.add').pop() as HTMLSelectElement;

		expect([...add.options].map(o => o.value)).toContain('task');
		fireEvent.change(add, {target: {value: 'task'}});
		expect((screen.getByLabelText('signaly.phone.act.task') as HTMLSelectElement).value).toBe('t1');
	});
});
