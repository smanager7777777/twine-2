// «Twine СИГНАЛЫ», Терминал-08 (06, 860 — меняет 838; 836): у сюжетного файла — «Раздел» (docSec; по умолчанию — по
// правилу 860) и «Имя на экранах» (showName); у искажённого файла (garble) — подсказка 836.
import {fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory} from '../../../test-util';
import {appBlockTag} from '../../../util/signaly/signaly-app';
import {readBlockHead} from '../../../util/signaly/signaly-app-model';
import {headMore} from '../../../util/signaly/signaly-app-story';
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
	it('«Раздел»: по умолчанию и девять разделов по порядку 860; выбор пишет docSec, «по умолчанию» — убирает', () => {
		const onText = renderForm('Файлы/2-2-Б009', `<<app-block "s1" who "1" more '{"story":true,"docSec":"Архив"}'>>\nТекст.`);
		const select = screen.getByLabelText(L('storyFile.sec')) as HTMLSelectElement;

		expect(select.value).toBe('Архив');
		expect([...select.options].map(o => o.value)).toEqual(['', 'Земуслуги', 'Новости', 'Плакаты', 'Видео', 'Архив', 'Записи экипажа', 'Световолновая связь', 'Найденное', 'Мусоросжигатель']);
		fireEvent.change(select, {target: {value: 'Найденное'}});
		expect(more(onText.mock.calls[0][0])).toEqual({story: true, docSec: 'Найденное'});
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
