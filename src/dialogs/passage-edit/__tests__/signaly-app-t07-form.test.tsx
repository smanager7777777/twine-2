// «Twine СИГНАЛЫ», Терминал-07: формы для полей П45 (app/05, П-131) и 06, 833 — отметка публикации сюжетного файла
// («ОпубМож» по умолчанию, «ОпубСраз», снята; «М» — всегда «ОпубМож»), «объявление цикла» и «редакция того же» у блока,
// «Раскрытие» во вкладке «Сюжетные файлы» (revealMin, revealTitle, revealHint), блок экрана «Раскрытие» (<<sg-published>>).
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import * as React from 'react';
import {FakeStateProvider, fakePassage, fakeStory} from '../../../test-util';
import {AppGame, appBlockTag} from '../../../util/signaly/signaly-app';
import {readBlockHead} from '../../../util/signaly/signaly-app-model';
import {headMore} from '../../../util/signaly/signaly-app-story';
import {StoryTab} from '../../signaly-app/signaly-app-story-tab';
import {AppBlockForm} from '../signaly-app-block-form';
import {SignalyBlockPanel} from '../signaly-block-panel';

const L = (k: string) => `signaly.phone.${k}`;
const more = (text: string) => headMore(readBlockHead(text)!);

function renderForm(text: string) {
	const story = fakeStory(0);
	const passage = fakePassage({name: 'Новости/Вторая', story: story.id, tags: [appBlockTag], text});
	const first = fakePassage({name: 'Новости/Первая', story: story.id, tags: [appBlockTag], text: '<<app-block "n1">>\nПервая.'});
	const onText = jest.fn();

	story.passages = [passage, first];
	render(
		<FakeStateProvider stories={[story]}>
			<AppBlockForm onRemove={jest.fn()} onTag={jest.fn()} onText={onText} passage={passage} story={story} tagged text={text} />
		</FakeStateProvider>
	);
	return onText;
}

describe('<AppBlockForm> — публикация сюжетного файла (06, 833)', () => {
	it('по умолчанию — «ОпубМож»; «ОпубСраз» — pub: now; снова «ОпубМож» — поля нет', () => {
		const onText = renderForm(`<<app-block "s1" who "1" more '{"story":true,"pub":"no"}'>>\nТекст.`);
		const select = screen.getByLabelText(L('storyFile.pub')) as HTMLSelectElement;

		expect(select.value).toBe('no');
		expect([...select.options].map(o => o.value)).toEqual(['', 'now', 'no']);
		expect(screen.getByText(L('storyFile.pubHint.no'))).toBeTruthy();
		fireEvent.change(select, {target: {value: 'now'}});
		expect(more(onText.mock.calls[0][0])).toEqual({story: true, pub: 'now'});
		fireEvent.change(select, {target: {value: ''}});
		expect(more(onText.mock.calls[1][0])).toEqual({story: true});
	});

	it('файл «М» (есть пара) — выбора нет, подсказка «всегда «ОпубМож»»', () => {
		renderForm(`<<app-block "s2" more '{"story":true,"mOf":"n1"}'>>\nМысли.`);
		expect(screen.queryByLabelText(L('storyFile.pub'))).toBeNull();
		expect(screen.getByText(L('storyFile.pubM'))).toBeTruthy();
	});

	it('не сюжетный блок — отметки нет', () => {
		renderForm('<<app-block "b1">>\nТекст.');
		expect(screen.queryByLabelText(L('storyFile.pub'))).toBeNull();
	});
});

describe('<AppBlockForm> — «объявление цикла» и «редакция того же» (Т67-3 а, Т67-4 б)', () => {
	it('галочка — cycle: true; снятие — поля нет', () => {
		const onText = renderForm('<<app-block "n2">>\nВторая.');

		fireEvent.click(screen.getByLabelText(L('news.cycle')));
		expect(more(onText.mock.calls[0][0])).toEqual({cycle: true});
	});

	it('«редакция того же» — другие блоки (без себя); выбор пишет revOf, «нет» — убирает', () => {
		const onText = renderForm(`<<app-block "n2" more '{"revOf":"n1"}'>>\nВторая.`);
		const select = screen.getByLabelText(L('news.revOf')) as HTMLSelectElement;

		expect(select.value).toBe('n1');
		expect([...select.options].map(o => o.value)).toEqual(['', 'n1']);
		fireEvent.change(select, {target: {value: ''}});
		expect(more(onText.mock.calls[0][0])).toEqual({});
	});

	it('ссылка на блок, которого нет, — видна как «? нет блока или события»', () => {
		renderForm(`<<app-block "n2" more '{"revOf":"zz"}'>>\nВторая.`);
		const select = screen.getByLabelText(L('news.revOf')) as HTMLSelectElement;

		expect(select.value).toBe('zz');
		expect([...select.options].map(o => o.textContent)).toContain(L('news.revOfMissing'));
	});
});

describe('<StoryTab> — «Раскрытие» (П45)', () => {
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

	it('значения по умолчанию видны; правка — в game.story', () => {
		const setGame = renderTab({title: 'Т', story: {remind1: 5}});
		const min = screen.getByLabelText(L('storySet.revealMin')) as HTMLInputElement;
		const title = screen.getByLabelText(L('storySet.revealTitle')) as HTMLInputElement;
		const hint = screen.getByLabelText(L('storySet.revealHint')) as HTMLTextAreaElement;

		expect(min.value).toBe('15');
		expect(title.value).toBe('СИСТЕМА');
		expect(hint.value).toBe('Файлы можно опубликовать: Настройки → Раскрытие.');
		fireEvent.change(min, {target: {value: '30'}});
		expect(setGame.mock.calls[0][0].story).toEqual({remind1: 5, revealMin: 30});
		fireEvent.change(title, {target: {value: 'ИКС'}});
		expect(setGame.mock.calls[1][0].story).toEqual({remind1: 5, revealTitle: 'ИКС'});
		fireEvent.change(hint, {target: {value: ''}});
		expect(setGame.mock.calls[2][0].story).toEqual({remind1: 5, revealHint: ''});
	});
});

describe('<SignalyBlockPanel> — блок «Раскрытие» (<<sg-published>>)', () => {
	function renderPanel(text: string) {
		const story = fakeStory(0);
		const passage = fakePassage({name: 'Раздел', story: story.id, text});
		const codes = fakePassage({
			name: 'Коды',
			story: story.id,
			tags: ['sg-codes'],
			text:
				`<<sg-person "2" phone '{"id":"a2","name":"Второй","code":"222222"}'>>\n` +
				`<<sg-person "5" phone '{"id":"a5","name":"Пятый","code":"555555"}'>>`
		});
		const onText = jest.fn();

		story.passages = [passage, codes];
		render(
			<FakeStateProvider stories={[story]}>
				<SignalyBlockPanel
					onAccessTag={jest.fn()}
					onAppBlockTag={jest.fn()}
					onArticleTag={jest.fn()}
					onClose={jest.fn()}
					onCreatePassages={jest.fn()}
					onEventTag={jest.fn()}
					onKr2Tag={jest.fn()}
					onSharedLock={jest.fn()}
					onText={onText}
					passage={passage}
					story={story}
					target={{kind: 'block', index: 0}}
					text={text}
				/>
			</FakeStateProvider>
		);
		return onText;
	}

	// Терминал-08 (06, 860 — меняет 838): вместо персонажей — разделы файлов; старое слово who уходит при правке разделов.
	it('«Все разделы» снята — раздел 5 («Архив»); разделы галочками, по порядку 860', () => {
		const onText = renderPanel('<<sg-published columns 1 headings>>');

		expect(screen.getByText('signaly.blocks.published.title')).toBeTruthy();
		fireEvent.click(screen.getByLabelText('signaly.blocks.published.all'));
		expect(onText.mock.calls[0][0]).toBe('<<sg-published sec "5" columns 1 headings>>');
	});

	it('разделы — галочками (порядок 860, не порядок щелчков); условие записей и надписи пишутся, пусто — слова нет', () => {
		const onText = renderPanel('<<sg-published sec "5" headings>>');

		fireEvent.click(screen.getByLabelText('2. Новости'));
		expect(onText.mock.calls[0][0]).toBe('<<sg-published sec "2, 5" headings>>');
		fireEvent.change(screen.getByLabelText('signaly.blocks.published.audio'), {target: {value: '$x is true'}});
		expect(onText.mock.calls[1][0]).toBe('<<sg-published sec "5" audio "$x is true" headings>>');
		fireEvent.change(screen.getByLabelText('signaly.blocks.published.lock'), {target: {value: ' '}});
		expect(onText.mock.calls[2][0]).toBe('<<sg-published sec "5" headings>>');
	});

	it('старый выбор персонажей (who) — предупреждение; правка разделов его убирает', () => {
		const onText = renderPanel('<<sg-published who "2" headings>>');

		expect(screen.getByText('signaly.blocks.published.whoGone')).toBeTruthy();
		fireEvent.click(screen.getByLabelText('signaly.blocks.published.all'));
		expect(onText.mock.calls[0][0]).toBe('<<sg-published sec "5" headings>>');
	});

	it('Экспресс Т14: блок «Мостик» — заголовок, условие раздела, эффекты', () => {
		const onText = renderPanel('<<sg-bridge title "ФАЙЛЫ" columns 2>>');

		expect(screen.getByText('signaly.blocks.bridge.title')).toBeTruthy();
		fireEvent.change(screen.getByLabelText('Световолновая связь'), {target: {value: '$comm is 1'}});
		expect(onText.mock.calls[0][0]).toBe('<<sg-bridge title "ФАЙЛЫ" columns 2 when7 "$comm is 1">>');
		fireEvent.click(screen.getByLabelText('signaly.blocks.bridge.still'));
		expect(onText.mock.calls[1][0]).toBe('<<sg-bridge title "ФАЙЛЫ" columns 2 still>>');
	});

	it('Экспресс Т15: «Системы» — строка, экран, срочно; «Кучи» — код и глава', () => {
		const S = (k: string) => `signaly.blocks.systems.${k}`;
		const H = (k: string) => `signaly.blocks.heaps.${k}`;
		const onText = renderPanel('<<sg-systems title "С">>\n<<sg-system "А">>\n<</sg-systems>>');

		fireEvent.change(screen.getByLabelText(S('var')), {target: {value: '$a'}});
		expect(onText.mock.calls[0][0]).toBe('<<sg-systems title "С">>\n<<sg-system "А" var "$a">>\n<</sg-systems>>');
		fireEvent.change(screen.getByLabelText(S('goto')), {target: {value: 'Раздел'}});
		expect(onText.mock.calls[1][0]).toContain('<<sg-system "А" goto "Раздел">>');
		fireEvent.click(screen.getByText(S('add')));
		expect(onText.mock.calls[2][0].match(/<<sg-system /g)).toHaveLength(2);

		const onHeap = renderPanel('<<sg-heaps>>\n<<sg-heap "К">>\n<</sg-heaps>>');

		fireEvent.change(screen.getByLabelText(H('code')), {target: {value: 'Q1'}});
		expect(onHeap.mock.calls[0][0]).toBe('<<sg-heaps>>\n<<sg-heap "К" code "Q1">>\n<</sg-heaps>>');
		fireEvent.change(screen.getByLabelText(H('from')), {target: {value: '3'}});
		expect(onHeap.mock.calls[1][0]).toContain('<<sg-heap "К" from 3>>');
	});

	it('Экспресс Т17: каскад — исход, событие строки, новая система', () => {
		const C = (k: string) => `signaly.blocks.cascade.${k}`;
		const onText = renderPanel('<<sg-cascade>>\n<<sg-cascade-row "А" event "fix-1">>\n<</sg-cascade>>');

		fireEvent.change(screen.getByLabelText(C('win')), {target: {value: 'Раздел'}});
		expect(onText.mock.calls[0][0]).toContain('<<sg-cascade win "Раздел">>');
		fireEvent.click(screen.getByLabelText(C('inline')));
		expect(onText.mock.calls[1][0]).toContain('<<sg-cascade inline>>');
		fireEvent.click(screen.getByText(C('add')));
		expect(onText.mock.calls[2][0]).toContain('event "fix-2"');
	});

	it('Т20: финальное меню и решение — поля и строки', () => {
		const F = (key: string) => `signaly.blocks.finale.${key}`;
		const D = (key: string) => `signaly.blocks.decision.${key}`;
		const finale = renderPanel('<<sg-finale>>\n<<sg-finale-row "В">>\n<</sg-finale>>');

		fireEvent.change(screen.getByLabelText(F('code')), {target: {value: '123'}});
		expect(finale.mock.calls[0][0]).toContain('<<sg-finale code "123">>');
		fireEvent.change(screen.getByLabelText(F('row.who')), {target: {value: 'К'}});
		expect(finale.mock.calls[1][0]).toContain('<<sg-finale-row "В" who "К">>');
		cleanup();

		const decision = renderPanel('<<sg-decision o1 "А">>\n<<sg-decision-row "П">>\n<</sg-decision>>');

		fireEvent.change(screen.getByLabelText(D('name')), {target: {value: 'Т'}});
		expect(decision.mock.calls[0][0]).toContain('title "Т"');
		fireEvent.change(screen.getByLabelText(D('row.b')), {target: {value: 'О'}});
		expect(decision.mock.calls[1][0]).toContain('<<sg-decision-row "П" b "О">>');
	});

	it('Т27: «ожидание решения» и личное «после»; письма; «цвета»', () => {
		const D = (key: string) => `signaly.blocks.decision.${key}`;
		const decision = renderPanel('<<sg-decision o1 "А">>\n<<sg-decision-row "П">>\n<</sg-decision>>');

		fireEvent.click(screen.getByLabelText(D('wait')));
		expect(decision.mock.calls[0][0]).toContain('<<sg-decision o1 "А" wait>>');
		fireEvent.click(screen.getByLabelText(D('afterOn')));
		expect(decision.mock.calls[1][0]).toMatch(/<<sg-decision (o1 "А" after 0|after 0 o1 "А")>>/);
		cleanup();

		const letters = renderPanel('<<sg-letters title "В" back end>>');
		const W = (key: string) => `signaly.blocks.letters.${key}`;

		expect(screen.getByText(W('head'))).toBeTruthy();
		expect((screen.getByLabelText(W('back')) as HTMLSelectElement).value).toBe('end');
		fireEvent.change(screen.getByLabelText(W('back')), {target: {value: ''}});
		expect(letters.mock.calls[0][0]).toBe('<<sg-letters title "В">>');
		fireEvent.change(screen.getByLabelText(W('date')), {target: {value: 'Д'}});
		expect(letters.mock.calls[1][0]).toContain('date "Д"');
		cleanup();

		const ink = renderPanel('<<sg-ink>>\n<<sg-ink-row "А" ok "Б" color "#112233">>\n<</sg-ink>>');
		const I = (key: string) => `signaly.blocks.ink.${key}`;

		fireEvent.change(screen.getByLabelText(I('ok')), {target: {value: 'В'}});
		expect(ink.mock.calls[0][0]).toContain('<<sg-ink-row "А" ok "В" color "#112233">>');
		fireEvent.click(screen.getByText(I('add')));
		expect(ink.mock.calls[1][0].match(/<<sg-ink-row /g)).toHaveLength(2);
	});
});
