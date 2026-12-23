// «Twine СИГНАЛЫ 2», Терминал-09 (блок К6-а; Т74-22 а): окно «Задания» — список, форма по «Полям для Twine»
// (app/05, П-138), «Сохранить» — строки <<app-task>> в пассаже «Приложение»; удаление чистит «после».
import {fireEvent, render, screen, within} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory, StoryInspector} from '../../../test-util';
import {useStoriesContext} from '../../../store/stories';
import {appSettingsName, appSettingsTag, gameToStory, readSettings, writeSettings} from '../../../util/signaly/signaly-app';
import {codesPassageName, codesTag} from '../../../util/signaly/signaly-codes';
import {withEngine} from '../../../util/signaly/signaly-appearance';
import {normTask} from '../../../util/signaly/signaly-app-tasks';
import {SignalyTasksWindow} from '../signaly-tasks-window';

const L = (k: string) => `signaly.phone.tasks.${k}`;
const W = (k: string) => `signaly.tasksWindow.${k}`;

const Window: React.FC = () => {
	const {stories} = useStoriesContext();

	return <SignalyTasksWindow onClose={jest.fn()} story={stories[0]} />;
};

function setup(tasks: unknown[], more: Record<string, unknown> = {}) {
	const story = fakeStory(0);
	const settings = fakePassage({
		name: appSettingsName,
		story: story.id,
		tags: [appSettingsTag],
		text: writeSettings({version: 1, chapters: [{name: 'Первая'}, {name: 'Вторая'}], tasks, taskMins: {}, fileMins: {}, ...more})
	});

	story.script = withEngine('');
	story.passages = [settings];
	// Персонажи — в таблице «Коды» (как у истории из пакета).
	if (Array.isArray(more.accounts)) {
		story.passages.push(
			fakePassage({name: codesPassageName, story: story.id, tags: [codesTag], text: gameToStory([], {version: 1, accounts: more.accounts, codes: []}, []).codesText})
		);
	}
	render(
		<FakeStateProvider stories={[story]}>
			<Window />
			<StoryInspector />
		</FakeStateProvider>
	);
	const read = () => readSettings(screen.getByTestId(`passage-${settings.id}`).textContent ?? '').game;

	return Object.assign(() => read().tasks, {game: read});
}

const save = () => fireEvent.click(screen.getByText('signaly.appearance.save'));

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
		// Т81-2 б: в конец новой главы.
		expect(saved().map((t: {id: string}) => t.id)).toEqual(['t1', 't3', 't2']);
		expect(saved()[1]).toMatchObject({chapter: 1, after: ['t1']});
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

	// Терминал-10 (К6-б, П-140; Т79-5 б, Т79-7 а)
	it('Т79-5 б: группы по главам с заголовками, внутри — порядок пакета; «вверх / вниз» — внутри своей главы', () => {
		const saved = setup([
			normTask({id: 't1', title: 'Б', chapter: 2}),
			normTask({id: 't2', title: 'А', chapter: 1}),
			normTask({id: 't3', title: 'В', chapter: 2})
		]);
		const items = () => [...document.querySelectorAll('.signaly-tasks-list > *')].map(e => (e.getAttribute('role') === 'heading' ? '#' : '') + e.textContent);

		expect(items()).toEqual([
			'#signaly.tasksWindow.chapterHead — Первая',
			expect.stringContaining('гл.1 · А'),
			'#signaly.tasksWindow.chapterHead — Вторая',
			expect.stringContaining('гл.2 · Б'),
			expect.stringContaining('гл.2 · В')
		]);
		fireEvent.click(screen.getAllByText(/гл\.2 · В/)[0]);
		fireEvent.click(screen.getByLabelText('signaly.logic.up'));
		expect((screen.getByLabelText('signaly.logic.up') as HTMLButtonElement).disabled).toBe(true);
		save();
		expect(saved().map((t: {id: string}) => t.id)).toEqual(['t3', 't2', 't1']);
	});

	it('Т79-7 а: «Копировать» — копия следом, новый id, «Кто» и «после» — как у исходного', () => {
		const saved = setup([normTask({id: 't1', title: 'Первое'}), normTask({id: 't2', title: 'Клапан', who: ['a1'], after: ['t1']}), normTask({id: 't3', title: 'Третье'})]);

		fireEvent.click(screen.getAllByText(/гл\.1 · Клапан/)[0]);
		fireEvent.click(screen.getByText(W('copy')));
		expect((screen.getByLabelText(L('title')) as HTMLInputElement).value).toBe('Клапан (копия)');
		save();

		const list = saved();

		expect(list.map((t: {title: string}) => t.title)).toEqual(['Первое', 'Клапан', 'Клапан (копия)', 'Третье']);
		expect(list[2].id).not.toBe('t2');
		expect(list[2]).toMatchObject({who: ['a1'], after: ['t1']});
	});

	it('«Назначение и влияние»: назначающий и числа — в пакет; не трогали — не пишутся', () => {
		const saved = setup([normTask({id: 't1', title: 'А'})], {accounts: [{id: 'a1', name: 'Первый', code: '111'}, {id: 'a2', name: 'Второй', code: '222'}]});

		fireEvent.change(screen.getByLabelText(L('title')), {target: {value: 'Б'}});
		save();
		expect(saved.game()).not.toHaveProperty('taskBoss');
		expect(saved.game()).not.toHaveProperty('influence');
		// Т81-1 а: карточка свёрнута — открыть.
		expect(screen.queryByLabelText(W('taskBoss'))).toBeNull();
		fireEvent.click(screen.getByText(/bossLine/));
		fireEvent.change(screen.getByLabelText(W('taskBoss')), {target: {value: 'a2'}});
		fireEvent.change(screen.getByLabelText(W('inf.share')), {target: {value: '150'}});
		fireEvent.change(screen.getByLabelText(W('inf.wait')), {target: {value: '1'}});
		save();
		expect(saved.game().taskBoss).toBe('a2');
		expect(saved.game().influence).toEqual({task: 1, res: 1, dispute: 2, thanks: 2, share: 100, top: 3, min: 4, wait: 1, read: 5, idle: 3, hold: 5, rest: 10});
	});

	it('задание «одному»: «Назначает», «Сколько назначить», «Влияние»; у награды «двоим» — галочка «всем участникам»', () => {
		const saved = setup([normTask({id: 't1', title: 'Дебаты', actions: [{type: 'say', text: 'x'}]})]);

		expect(screen.queryByLabelText(L('co'))).toBeNull();
		fireEvent.change(screen.getByLabelText(L('asgBy')), {target: {value: 'master'}});
		fireEvent.change(screen.getByLabelText(L('picks')), {target: {value: '2'}});
		fireEvent.change(screen.getByLabelText(L('infKind')), {target: {value: 'dispute'}});
		fireEvent.click(screen.getByLabelText(L('co')));
		save();
		expect(saved()[0]).toMatchObject({asgBy: 'master', picks: 2, infKind: 'dispute', actions: [{type: 'say', text: 'x', co: true}]});
		fireEvent.change(screen.getByLabelText(L('mode')), {target: {value: 'each'}});
		expect(screen.queryByLabelText(L('picks'))).toBeNull();
		expect(screen.queryByLabelText(L('co'))).toBeNull();
	});

	// Терминал-11 (Т81-3 а, 4 а, 5 а; П-142…П-144)
	it('«Найти» — по названию и тексту; «×2», «мастер»; «!» у задания с ошибкой и текст над формой', () => {
		setup([
			normTask({id: 't1', title: 'Клапан', text: 'Проверить шлюз', open: 'event', openEvent: 'e', doneEvent: 'd', who: ['a1']}),
			normTask({id: 't2', title: 'Насос', picks: 2, asgBy: 'master', doneEvent: 'd'})
		], {accounts: [{id: 'a1', name: 'Первый', code: '111'}, {id: 'a2', name: 'Второй', code: '222'}, {id: 'a3', name: 'Третий', code: '333'}]});

		const items = () => [...document.querySelectorAll('.signaly-tasks-list button')].map(e => e.textContent);

		expect(items()[0]).toMatch(/^! гл\.1 · Клапан/);
		expect(items()[1]).toContain('×2');
		expect(items()[1]).toContain('signaly.tasksWindow.masterShort');
		expect(screen.getByRole('alert').textContent).toContain('«не позже» не задано');
		fireEvent.click(screen.getByLabelText(L('opt')));
		expect(screen.queryByRole('alert')).toBeNull();
		fireEvent.change(screen.getByLabelText(W('find')), {target: {value: 'ШЛЮЗ'}});
		expect(items()).toHaveLength(1);
		fireEvent.change(screen.getByLabelText(W('find')), {target: {value: 'нет такого'}});
		expect(items()).toHaveLength(0);
		expect(screen.getByText(W('notFound'))).toBeTruthy();
	});

	it('новые поля задания и карточка «Особые задания» — в пакет; не трогали — ideo не пишется', () => {
		const saved = setup([normTask({id: 't1', title: 'А'})], {accounts: [{id: 'a1', name: 'Первый', code: '111'}]});

		fireEvent.click(screen.getByLabelText(L('lowOne')));
		fireEvent.click(screen.getByLabelText(L('ideo')));
		fireEvent.change(screen.getByLabelText(L('endMode')), {target: {value: 'drop'}});
		save();
		expect(saved()[0]).toMatchObject({low: true, ideo: true, endMode: 'drop', opt: false, getActions: []});
		expect(saved.game()).not.toHaveProperty('ideo');
		fireEvent.click(screen.getByText(/ideoLine/));
		// П-146: прежних наград в пакете нет — и в карточке нет
		expect(screen.queryByText(W('ideo.old'))).toBeNull();
		fireEvent.click(screen.getByLabelText(W('ideo.thanksOn')));
		fireEvent.change(screen.getByLabelText(W('ideo.thanksText')), {target: {value: 'Спасибо'}});
		// задание не выбрано — есть глава; выбрано — главы нет
		expect(screen.getByLabelText(W('ideo.thanksChapter'))).toBeTruthy();
		fireEvent.change(screen.getByLabelText(W('ideo.thanksTask')), {target: {value: 't1'}});
		expect(screen.queryByLabelText(W('ideo.thanksChapter'))).toBeNull();
		save();
		expect(saved.game().ideo).toEqual({first: [], restText: '', rest: [], thanks: {on: true, task: 't1', chapter: 1, title: '', text: 'Спасибо'}});
	});

	// Терминал-12 (app/05, П-146; Т85-24 в, 25 б)
	it('прежние награды по счёту — видны, только если есть; «Удалить прежние награды»', () => {
		const saved = setup([normTask({id: 't1', title: 'А'})], {ideo: {first: [{id: 'x', text: 'Паёк'}], restText: 'ещё', thanks: {on: false}}});

		fireEvent.click(screen.getByText(/ideoLine.*ideoOldShort/));
		expect((screen.getByLabelText(W('ideo.text')) as HTMLTextAreaElement).value).toBe('Паёк');
		fireEvent.click(screen.getByText(W('ideo.oldRemove')));
		expect(screen.queryByText(W('ideo.old'))).toBeNull();
		save();
		expect(saved.game().ideo).toMatchObject({first: [], rest: [], restText: ''});
	});

	it('«Действует до главы» и «Случайное» у награды', () => {
		const saved = setup([normTask({id: 't1', title: 'А', actions: [{type: 'task', task: 't1', op: 'open'}]})]);

		fireEvent.change(screen.getByLabelText(L('till')), {target: {value: '2'}});
		fireEvent.click(screen.getByLabelText('signaly.phone.act.rnd'));
		save();
		expect(saved()[0]).toMatchObject({till: 2, actions: [{type: 'task', rnd: true}]});
		fireEvent.click(screen.getByLabelText('signaly.phone.act.rnd'));
		save();
		expect(saved()[0].actions[0]).not.toHaveProperty('rnd');
	});

	it('Т85-24 в: срок главы — у кого своего нет; ошибка пропадает, в задание не пишется', () => {
		const saved = setup([normTask({id: 't1', title: 'А', who: ['a1'], open: 'event', openEvent: 'e'})], {accounts: [{id: 'a1', name: 'Первый', code: '111', num: '1'}]});

		expect(screen.getByText(/может не открыться/)).toBeTruthy();
		fireEvent.click(screen.getByText(/minsLine/));
		fireEvent.change(screen.getAllByLabelText(W('minsChapter'))[0], {target: {value: '45'}});
		expect(screen.queryByText(/может не открыться/)).toBeNull();
		expect(screen.getByText(/openMinChapter/)).toBeTruthy();
		save();
		expect(saved.game().taskMins).toEqual({1: 45});
		expect(saved()[0].openMin).toBe(0);
	});

	it('Терминал-13 (Т87-1 б, 2 а, 3 б): сроков не меняли — по умолчанию; цепочка — на 15 минут позже; файлы — своим числом', () => {
		const saved = setup(
			[
				normTask({id: 't1', title: 'А', who: ['a1'], open: 'event', openEvent: 'e'}),
				normTask({id: 't2', title: 'Б', who: ['a1'], after: ['t1']})
			],
			{accounts: [{id: 'a1', name: 'Первый', code: '111', num: '1'}], fileMins: undefined, taskMins: undefined}
		);

		expect(screen.queryByText(/может не открыться/)).toBeNull();
		fireEvent.click(screen.getByText(/minsLine/));
		const value = (k: string, i: number) => (screen.getAllByLabelText(W(k))[i] as HTMLInputElement).value;

		expect([value('minsChapter', 0), value('minsChapter', 1), value('fileMinsChapter', 0)]).toEqual(['150', '105', '120']);
		fireEvent.change(screen.getAllByLabelText(W('fileMinsChapter'))[0], {target: {value: '0'}});
		save();
		expect(saved.game()).toMatchObject({fileMins: {2: 75, 3: 60}});
		expect(saved.game()).not.toHaveProperty('taskMins');
		fireEvent.click(screen.getByText(W('minsDefault')));
		save();
		expect(saved.game()).toMatchObject({fileMins: {1: 120, 2: 75, 3: 60}, taskMins: {1: 150, 2: 105, 3: 90}});
	});

	it('Т85-25 б: «Чьё» — задания персонажа и общие; добавили — снова все', () => {
		setup([normTask({id: 't1', title: 'А', who: ['a1']}), normTask({id: 't2', title: 'Б', who: ['a2']}), normTask({id: 't3', title: 'В'})], {
			accounts: [{id: 'a1', name: 'Первый', code: '111'}, {id: 'a2', name: 'Второй', code: '222'}]
		});
		const items = () => [...document.querySelectorAll('.signaly-tasks-list button')].map(e => /· (.) ·/.exec(e.textContent ?? '')?.[1]);

		fireEvent.change(screen.getByLabelText(W('whose')), {target: {value: 'a2'}});
		expect(items()).toEqual(['Б', 'В']);
		fireEvent.click(screen.getByText(W('add')));
		expect(items()).toHaveLength(4);
	});
});
