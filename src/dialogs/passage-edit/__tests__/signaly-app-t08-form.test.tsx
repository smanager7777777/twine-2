// «Twine СИГНАЛЫ», Терминал-08 (06, 860 — меняет 838; 836): у сюжетного файла — «Раздел» (docSec — номер 1…9; по
// умолчанию — по правилу 860) и «Имя на экранах» (showName); у искажённого файла (garble) — подсказка 836; во вкладке
// «Сюжетные файлы» — названия разделов (docSecNames).
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory} from '../../../test-util';
import {appBlockTag} from '../../../util/signaly/signaly-app';
import {readBlockHead} from '../../../util/signaly/signaly-app-model';
import {headMore} from '../../../util/signaly/signaly-app-story';
import {StoryTab} from '../../signaly-app/signaly-app-story-tab';
import {AppGame} from '../../../util/signaly/signaly-app';
import {AppBlockForm} from '../signaly-app-block-form';

const L = (k: string) => `signaly.phone.${k}`;
const more = (text: string) => headMore(readBlockHead(text)!);

function renderForm(name: string, text: string) {
	const story = fakeStory(0);
	const passage = fakePassage({name, story: story.id, tags: [appBlockTag], text});
	const onText = jest.fn();

	story.passages = [passage];
	render(
		<FakeStateProvider stories={[story]}>
			<AppBlockForm onRemove={jest.fn()} onTag={jest.fn()} onText={onText} passage={passage} story={story} tagged text={text} />
		</FakeStateProvider>
	);
	return onText;
}

describe('<AppBlockForm> — раздел и имя на экранах (06, 860)', () => {
	it('«Раздел»: по умолчанию и десять разделов по порядку 860, 901 (номер и название); выбор пишет docSec, «по умолчанию» — убирает', () => {
		const onText = renderForm('Файлы/2-2-Б009', `<<app-block "s1" who "1" more '{"story":true,"docSec":5}'>>\nТекст.`);
		const select = screen.getByLabelText(L('storyFile.sec')) as HTMLSelectElement;

		expect(select.value).toBe('5');
		expect([...select.options].map(o => o.value)).toEqual(['', '1', '2', '3', '4', '10', '5', '6', '7', '8', '9']);
		expect(select.options[6].textContent).toBe('5. Архив');
		fireEvent.change(select, {target: {value: '8'}});
		expect(more(onText.mock.calls[0][0])).toEqual({story: true, docSec: 8});
		fireEvent.change(select, {target: {value: ''}});
		expect(more(onText.mock.calls[1][0])).toEqual({story: true});
	});

	it('«Имя на экранах» пишет showName; пусто — поля нет', () => {
		const onText = renderForm('Файлы/1-1-0010', `<<app-block "s2" who "1" more '{"story":true}'>>\nТекст.`);
		const name = screen.getByLabelText(L('storyFile.showName')) as HTMLInputElement;

		expect(name.value).toBe('');
		fireEvent.change(name, {target: {value: '−1 неделя. Письмо'}});
		expect(more(onText.mock.calls[0][0])).toEqual({story: true, showName: '−1 неделя. Письмо'});
		fireEvent.change(name, {target: {value: ' '}});
		expect(more(onText.mock.calls[1][0])).toEqual({story: true});
	});

	it('искажённый файл — подсказка 836; не искажённый — нет; у не сюжетного блока полей нет', () => {
		renderForm('Файлы/4-2-3000', `<<app-block "s3" who "1" garble 2 more '{"story":true}'>>\nТекст.`);
		expect(screen.getByText(L('storyFile.garbleHint'))).toBeTruthy();
	});

	it('не сюжетный блок — ни раздела, ни имени', () => {
		renderForm('Файлы/Б', '<<app-block "b1">>\nТекст.');
		expect(screen.queryByLabelText(L('storyFile.sec'))).toBeNull();
		expect(screen.queryByLabelText(L('storyFile.showName'))).toBeNull();
	});
});

describe('<StoryTab> — названия разделов файлов (860)', () => {
	it('десять полей; своё название пишется в docSecNames, все пустые — поля нет', () => {
		const setGame = jest.fn();
		const story = fakeStory(0);
		const game: AppGame = {story: {remind1: 5}};

		render(
			<FakeStateProvider stories={[story]}>
				<StoryTab game={game} sel={{}} setGame={setGame} setSel={jest.fn()} setTable={jest.fn()} story={story} table={{codes: [], people: []} as never} />
			</FakeStateProvider>
		);
		expect(screen.getAllByLabelText(new RegExp(`^${L('storySet.sec')} \\d+$`))).toHaveLength(10);
		fireEvent.change(screen.getByLabelText(`${L('storySet.sec')} 9`), {target: {value: 'Свой'}});
		expect(setGame.mock.calls[0][0].story).toEqual({remind1: 5, docSecNames: ['', '', '', '', '', '', '', '', 'Свой', '']});
	});
});
