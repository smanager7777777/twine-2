// «Twine СИГНАЛЫ», Терминал-06 (Т63-1 а, Т63-2 б; 06, 828): галочка «шёпот» (ползунок «Тихий») у записи блока данных,
// записи сюжетного файла и своего звука; «Образец текста» во «Общем» (game.textSample).
import {fireEvent, render, screen, within} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory} from '../../../test-util';
import {AppGame, appBlockTag} from '../../../util/signaly/signaly-app';
import {readBlockHead} from '../../../util/signaly/signaly-app-model';
import {headMore} from '../../../util/signaly/signaly-app-story';
import {SoundCheckFields, SoundSetFields} from '../../signaly-app/signaly-app-sounds';
import {AppBlockForm} from '../signaly-app-block-form';

const L = (k: string) => `signaly.phone.${k}`;

function renderForm(text: string) {
	const story = fakeStory(0);
	const passage = fakePassage({name: 'Документы/Журнал', story: story.id, tags: [appBlockTag], text});
	const onText = jest.fn();

	story.passages = [passage];
	render(
		<FakeStateProvider stories={[story]}>
			<AppBlockForm onRemove={jest.fn()} onTag={jest.fn()} onText={onText} passage={passage} story={story} tagged text={text} />
		</FakeStateProvider>
	);
	return onText;
}

describe('«шёпот» в форме «Блок приложения»', () => {
	it('запись блока: галочка пишет quiet в слово more строки <<app-audio>>, снятие — убирает', () => {
		const text = '<<app-block "b1">>\nТекст.\n<<app-audio "media/app/x.mp3" "Запись">>\n<<app-img "media/app/y.png" "Фото">>';
		const onText = renderForm(text);
		const boxes = screen.getAllByLabelText(L('block.audioQuiet'));

		expect(boxes.length).toBe(1);
		fireEvent.click(boxes[0]);
		expect(onText.mock.calls[0][0].split('\n')[2]).toBe(`<<app-audio "media/app/x.mp3" "Запись" more '{"quiet":true}'>>`);
	});

	it('запись блока с «шёпотом»: галочка отмечена, снятие — строка без more', () => {
		const onText = renderForm(`<<app-block "b1">>\nТекст.\n<<app-audio "media/app/x.mp3" "Запись" more '{"quiet":true}'>>`);
		const box = screen.getByLabelText(L('block.audioQuiet')) as HTMLInputElement;

		expect(box.checked).toBe(true);
		fireEvent.click(box);
		expect(onText.mock.calls[0][0].split('\n')[2]).toBe('<<app-audio "media/app/x.mp3" "Запись">>');
	});

	it('сюжетный файл: «Запись — шёпот» только при записи; пишет audioQuiet', () => {
		renderForm(`<<app-block "s0" more '{"story":true}'>>\nТекст.`);
		expect(screen.queryByLabelText(L('storyFile.audioQuiet'))).toBeNull();
	});

	it('сюжетный файл с записью: галочка — audioQuiet: true, снятие — поля нет', () => {
		const onText = renderForm(`<<app-block "s1" more '{"story":true,"audio":"v.mp3"}'>>\nТекст.`);

		fireEvent.click(screen.getByLabelText(L('storyFile.audioQuiet')));
		expect(headMore(readBlockHead(onText.mock.calls[0][0])!)).toMatchObject({story: true, audio: 'v.mp3', audioQuiet: true});
	});
});

describe('«Общее»: свой звук «шёпот», «Образец текста»', () => {
	it('свой звук: галочка «шёпот» — quiet: true', () => {
		const set = jest.fn();

		render(<SoundSetFields game={{soundSet: [{id: 's1', ev: 'msg', file: 'a.mp3', chapter: 1, who: []}]}} set={set} />);
		fireEvent.click(screen.getByLabelText(L('sounds.quiet')));
		expect(set.mock.calls[0][0].soundSet[0]).toEqual({id: 's1', ev: 'msg', file: 'a.mp3', chapter: 1, who: [], quiet: true});
	});

	it('«Образец текста»: запись — textSample, пусто — поле убрать', () => {
		const set = jest.fn();
		const {container} = render(<SoundCheckFields game={{textSample: 'old.mp3'} as AppGame} set={set} />);
		const input = within(container).getByLabelText(L('sounds.textSample')) as HTMLInputElement;

		expect(input.value).toBe('old.mp3');
		fireEvent.change(input, {target: {value: 'new.mp3'}});
		expect(set.mock.calls[0][0]).toEqual({textSample: 'new.mp3'});
		fireEvent.change(input, {target: {value: ''}});
		expect(set.mock.calls[1][0]).toEqual({textSample: undefined});
	});
});
