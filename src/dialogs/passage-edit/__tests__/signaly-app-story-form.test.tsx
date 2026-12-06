// «Twine СИГНАЛЫ», Терминал-02 (блок К2): форма «Блок приложения» → «Сюжетный файл» и вкладка «Сюжетные файлы»
// окна «Приложение» — правки сразу пишут поля в первую строку блока и в общие настройки game.story.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory} from '../../../test-util';
import {AppGame, appBlockTag} from '../../../util/signaly/signaly-app';
import {readBlockHead} from '../../../util/signaly/signaly-app-model';
import {headMore} from '../../../util/signaly/signaly-app-story';
import {SoundSetFields} from '../../signaly-app/signaly-app-sounds';
import {StoryTab} from '../../signaly-app/signaly-app-story-tab';
import {AppBlockForm} from '../signaly-app-block-form';

const L = (k: string) => `signaly.phone.${k}`;
const more = (text: string) => headMore(readBlockHead(text)!);

// Терминал-03 (Т49-2 б): в списке пары — только сюжетные файлы с теми же «кому»; «Документы/План» — не сюжетный.
function renderForm(text: string, name = 'Документы/Журнал', other = {name: 'Документы/Журнал М', text: `<<app-block "bm" more '{"story":true}'>>\nМысли.`}) {
	const story = fakeStory(0);
	const passage = fakePassage({name, story: story.id, tags: [appBlockTag], text});
	const second = fakePassage({name: other.name, story: story.id, tags: [appBlockTag], text: other.text});
	const plain = fakePassage({name: 'Документы/План', story: story.id, tags: [appBlockTag], text: '<<app-block "bp">>\nПлан.'});
	const onText = jest.fn();

	story.passages = [passage, second, plain];
	render(
		<FakeStateProvider stories={[story]}>
			<AppBlockForm onRemove={jest.fn()} onTag={jest.fn()} onText={onText} passage={passage} story={story} tagged text={text} />
		</FakeStateProvider>
	);
	return onText;
}

describe('<AppBlockForm> — сюжетный файл', () => {
	it('галочка включает сюжетный файл: «Прочтено» через 120 с, действия через 15 с', () => {
		const onText = renderForm('<<app-block "b1" start>>\nТекст.');

		expect(screen.queryByText(L('storyFile.readSec'))).toBeNull();
		fireEvent.click(screen.getByLabelText(L('storyFile.on')));
		const text: string = onText.mock.calls[0][0];

		expect(more(text)).toEqual({story: true, readSec: 120, readDelay: 15});
		expect(text.split('\n')[1]).toBe('Текст.');
		expect(readBlockHead(text)!.start).toBe(true);
	});

	it('поля сюжетного файла: время, задержка, пара «М», минута главы', () => {
		const text = `<<app-block "b1" more '{"story":true,"readSec":120,"readDelay":15}'>>\nТекст.`;
		const onText = renderForm(text);
		const last = (): AppGame => more(onText.mock.calls[onText.mock.calls.length - 1][0]);

		fireEvent.change(screen.getByLabelText(L('storyFile.readSec')), {target: {value: '45'}});
		expect(last().readSec).toBe(45);
		fireEvent.change(screen.getByLabelText(L('storyFile.readDelay')), {target: {value: '20'}});
		expect(last().readDelay).toBe(20);
		expect([...(screen.getByLabelText(L('storyFile.pair')) as HTMLSelectElement).options].map(o => o.value)).toEqual(['', 'bm']);
		fireEvent.change(screen.getByLabelText(L('storyFile.pair')), {target: {value: 'bm'}});
		expect(last().mOf).toBe('bm');
		fireEvent.change(screen.getByLabelText(L('storyFile.expectMin')), {target: {value: '35'}});
		expect(last().expectMin).toBe(35);
	});

	it('«…М» без пары — подсказка, если есть файл без «М» (Т49-3 б); выключение убирает только галочку', () => {
		const text = `<<app-block "bm" more '{"story":true,"readSec":30,"readDelay":15}'>>\nМысли.`;
		const onText = renderForm(text, 'Документы/Журнал М', {name: 'Документы/Журнал', text: '<<app-block "b1">>\nТекст.'});

		expect(screen.getByText(L('storyFile.pairByName'))).toBeInTheDocument();
		fireEvent.click(screen.getByLabelText(L('storyFile.on')));
		expect(more(onText.mock.calls[0][0])).toEqual({readSec: 30, readDelay: 15});
	});

	it('«…М» без одноимённого файла — без подсказки (Т49-3 б)', () => {
		renderForm(`<<app-block "bx" more '{"story":true}'>>\nМысли.`, 'Документы/Отчёт М');
		expect(screen.queryByText(L('storyFile.pairByName'))).toBeNull();
	});

	it('включение «Сюжетный файл» снимает «Можно передать» (Т49-4 б)', () => {
		const onText = renderForm('<<app-block "b1" share>>\nТекст.');

		fireEvent.click(screen.getByLabelText(L('storyFile.on')));
		expect(readBlockHead(onText.mock.calls[0][0])!.share).toBe(false);
		expect(more(onText.mock.calls[0][0]).story).toBe(true);
	});
});

describe('<StoryTab> — общие настройки сюжетных файлов', () => {
	function renderTab(game: AppGame) {
		const story = fakeStory(0);
		const setGame = jest.fn();

		render(
			<FakeStateProvider stories={[story]}>
				<StoryTab game={game} sel={{}} setGame={setGame} setSel={jest.fn()} setTable={jest.fn()} story={story} table={{codes: [], people: []} as never} />
			</FakeStateProvider>
		);
		return setGame;
	}

	it('тишина, повтор окна, подпись кнопки — в game.story; значения по умолчанию видны', () => {
		const setGame = renderTab({title: 'Т'});

		expect((screen.getByLabelText(L('storySet.quiet')) as HTMLInputElement).value).toBe('10');
		expect((screen.getByLabelText(L('storySet.every')) as HTMLInputElement).value).toBe('15');
		expect((screen.getByLabelText(L('storySet.readLabel')) as HTMLInputElement).value).toBe('ПРОЧТЕНО');
		fireEvent.change(screen.getByLabelText(L('storySet.quiet')), {target: {value: '7'}});
		expect(setGame).toHaveBeenLastCalledWith({title: 'Т', story: {quietMin: 7}});
		fireEvent.change(screen.getByLabelText(L('storySet.every')), {target: {value: '0'}});
		expect(setGame).toHaveBeenLastCalledWith({title: 'Т', story: {remindEvery: 0}});
	});

	// Терминал-03 (поля П35, Т51-5): записи — у каждой главы свои; порядок главы — «как у игры» / по очереди / случайно.
	it('записи главы: выбор порядка, первая — remind2Mp3', () => {
		const ch = {name: 'Глава 1', remind2Mp3: 'a.mp3', remind2More: ['b.mp3']};
		const setGame = renderTab({chapters: [ch, {name: 'Глава 2'}]});

		expect(screen.getAllByText(L('storySet.voiceN'))).toHaveLength(2);
		fireEvent.change(screen.getByLabelText(L('storySet.pick')), {target: {value: 'random'}});
		expect(setGame).toHaveBeenLastCalledWith({chapters: [{...ch, remind2Pick: 'random'}, {name: 'Глава 2'}]});
		fireEvent.click(screen.getAllByText(L('storySet.voiceRemove'))[0]);
		expect(setGame).toHaveBeenLastCalledWith({chapters: [{...ch, remind2Mp3: 'b.mp3', remind2More: []}, {name: 'Глава 2'}]});
	});

	it('текст повтора — remindEveryText; общие записи — «Раздать главам»', () => {
		const setGame = renderTab({story: {remind2Mp3: 'a.mp3'}, chapters: [{name: 'Глава 1'}, {name: 'Глава 2', remind2Mp3: 'own.mp3'}]});

		fireEvent.change(screen.getByLabelText(L('storySet.everyText')), {target: {value: 'Ждёт'}});
		expect(setGame).toHaveBeenLastCalledWith({story: {remind2Mp3: 'a.mp3', remindEveryText: 'Ждёт'}, chapters: [{name: 'Глава 1'}, {name: 'Глава 2', remind2Mp3: 'own.mp3'}]});
		fireEvent.click(screen.getByText(L('storySet.spread')));
		expect(setGame).toHaveBeenLastCalledWith({
			story: {remind2Mp3: '', remind2More: []},
			chapters: [
				{name: 'Глава 1', remind2Mp3: 'a.mp3', remind2More: []},
				{name: 'Глава 2', remind2Mp3: 'own.mp3'}
			]
		});
	});
});

describe('<SoundSetFields> — свои звуки и порог «в руках» (К0-б)', () => {
	it('«+ Свой звук» — строка как у SG.normalize; порог — handsThr', () => {
		const set = jest.fn();

		render(
			<FakeStateProvider stories={[fakeStory(0)]}>
				<SoundSetFields game={{}} set={set} />
			</FakeStateProvider>
		);
		expect((screen.getByLabelText(L('sounds.hands')) as HTMLInputElement).value).toBe('0.08');
		fireEvent.click(screen.getByText(L('sounds.add')));
		expect(set.mock.calls[0][0].soundSet).toEqual([{id: expect.stringMatching(/^snd/), ev: 'note', file: '', chapter: 1, who: []}]);
		fireEvent.change(screen.getByLabelText(L('sounds.hands')), {target: {value: '0.2'}});
		expect(set).toHaveBeenLastCalledWith({handsThr: 0.2});
	});

	it('строка звука: событие и файл', () => {
		const set = jest.fn();

		render(
			<FakeStateProvider stories={[fakeStory(0)]}>
				<SoundSetFields game={{soundSet: [{id: 's1', ev: 'note', file: '', chapter: 1, who: []}]}} set={set} />
			</FakeStateProvider>
		);
		fireEvent.change(screen.getByLabelText(L('sounds.event')), {target: {value: 'win'}});
		expect(set.mock.calls[0][0].soundSet[0].ev).toBe('win');
		fireEvent.change(screen.getByLabelText(L('sounds.file')), {target: {value: 'w.mp3'}});
		expect(set.mock.calls[1][0].soundSet[0].file).toBe('w.mp3');
	});
});
