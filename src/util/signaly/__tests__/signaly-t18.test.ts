// Экспресс Т18 (К4-б…К5; app/05, П-150…П-152): отсеки, предметы, ловушки, запрос — пакет туда и обратно, «Проверка», команды терминала
// и блоки. Проверка в игре — rooms-play.
import {AppGame, diffGames, gameToStory, StoryPassage, storyToGame} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {defaultTexts} from '../signaly-app-model';
import {qrList} from '../signaly-app-qr';
import {codeRoomDefaults, normItem, normRoom, roomStart, storySheets} from '../signaly-app-rooms';
import {parseAction, writeAction} from '../signaly-actions';
import {readCodes} from '../signaly-codes';
import {signalyEngineBlock} from '../signaly-engine';
import {renameScreen} from '../signaly-rename';
import {findBlocks, newBlock, writeBlock} from '../signaly-screen-blocks';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const passagesOf = (pack: AppGame) => {
	const story = gameToStory([], pack, []);

	return [
		{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
		{name: 'Коды', tags: ['sg-codes'], text: story.codesText},
		{name: 'StoryInit', tags: [], text: story.initText ?? ''}
	] as unknown as StoryPassage[];
};
const pack = (x: AppGame): AppGame => ({
	version: 1,
	masterCode: '99999999',
	accounts: [{id: 'a1', name: 'Один', num: '1', login: '1'}],
	chapters: [{id: 'c1', name: 'Первая'}, {id: 'c2', name: 'Вторая', code: '22222'}],
	apps: [],
	codes: [],
	blocks: [],
	...x
});
const full = pack({
	accounts: [{id: 'a1', name: 'Один', num: '1', login: '1', call: 'Раз', breakText: 'Отмычка'}],
	apps: [{id: 'p1', name: 'Доза', desc: 'о', voice: 'доза', give: true, price: {var: 'x', n: 2}, uses: 1, gone: true}],
	shared: [{name: 'x', personal: true}],
	tools: {look: {desc: 'д', voice: 'смотри'}},
	rooms: [{id: 'r1', name: 'Первый', code: 'QR1', status: 'locked', byCh: {2: 'open'}, owner: 'a1', breakActions: [{type: 'event', name: 'e'}]}],
	codes: [
		{id: 'k1', code: '111', room: 'r1', roomSt: 'locked', qrName: 'Дверь', earlyText: 'рано', actions: [{type: 'room', room: 'r1', st: 'open', quiet: true}, {type: 'ask', title: 'Т', text: '?', evYes: 'да', to: 'self'}]},
		{id: 'k2', code: '222', sheet: 2, trap: true, trapText: 'Ой', trapWho: ['a1'], note: 'Лист'}
	]
});

it('умолчания отсека и предмета; статус по главам', () => {
	expect(normRoom({id: 'r', status: 'x', byCh: []})).toEqual({
		id: 'r', name: 'Отсек', code: '', status: 'open', byCh: {}, unknownText: '', lockedText: '', text: '', owner: '', note: '', breakActions: []
	});
	expect(normItem({key: true, give: true, price: {n: 0}})).toEqual({desc: '', voice: '', gone: false, key: true, give: false, price: {var: '', n: 1}});
	expect([1, 2, 3].map(ch => roomStart({status: 'unknown', byCh: {2: 'locked', 3: 'truth'}}, ch))).toEqual(['unknown', 'locked', 'truth']);
	['roomOpen', 'cabinAsk', 'sheetBad', 'askYes', 'itemOffer', 'lookNone'].forEach(k => expect(defaultTexts[k]).toBeTruthy());
});

it('пакет туда и обратно; умолчания приложения — не отличие; QR отсека — в списке', () => {
	const passages = passagesOf(full);
	const back = storyToGame(passages).game;

	expect(diffGames(full, back, {}, {})).toEqual([]);
	expect(back.rooms).toEqual(full.rooms);
	expect(back.codes[0]).toMatchObject({room: 'r1', roomSt: 'locked', qrName: 'Дверь', earlyText: 'рано', actions: full.codes[0].actions});
	expect(back.codes[1]).toMatchObject({sheet: 2, trap: true, trapWho: ['a1']});
	expect(passages[0].text).toContain('<<app-room>>');
	expect(
		diffGames(pack({codes: [{id: 'k', code: '1'}], apps: [{id: 'p', name: 'П'}]}), pack({rooms: [], codes: [{id: 'k', code: '1', ...codeRoomDefaults}], apps: [normItem({id: 'p', name: 'П'})]}), {}, {})
	).toEqual([]);
	expect(qrList(back, readCodes(passages[1].text)).filter(x => x.group === 'rooms')).toEqual([{key: 'rooms:QR1', code: 'QR1', label: 'Первый', group: 'rooms'}]);
	expect(storySheets(passages)).toEqual([expect.objectContaining({id: 'k2'})]);
});

it('«Проверка» — как у приложения', () => {
	const say = (x: AppGame) => storyAppProblems(passagesOf(pack(x))).map(p => p.text).join('\n');

	expect(say(full)).not.toMatch(/Отсек «|Предмет «|ловушка|отсек удалён/);
	expect(say({rooms: [{id: 'r', name: 'А', status: 'locked'}]})).toMatch(/нет QR[\s\S]*закрыт с начала, а открыть его нечем/);
	expect(say({rooms: [{id: 'r', name: 'А', code: '1'}, {id: 'q', name: 'Б', code: '1', owner: 'нет'}]})).toMatch(/тот же QR, что у отсека «А»[\s\S]*удалённый персонаж/);
	expect(say({rooms: [{id: 'r', name: 'А', code: '1'}], codes: [{id: 'k', code: '1'}]})).toContain('сработает при любом статусе');
	expect(say({codes: [{id: 'k', code: '1', room: 'нет', trap: true}]})).toMatch(/отсек удалён[\s\S]*ловушка без текста/);
	expect(say({apps: [{id: 'p', name: 'П', give: true, price: {var: 'y'}, gone: true, voice: '!!'}]})).toMatch(/не личная переменная[\s\S]*не пропадёт[\s\S]*нельзя сказать/);
	expect(say({tools: {look: {voice: 'дай'}}, apps: [{id: 'p', name: 'П', voice: 'Дай'}]})).toContain('одна голосовая команда');
	// тот же QR при разных статусах отсека — не повтор
	const twice = (st: string) => say({rooms: [{id: 'r', name: 'А', code: '9'}], codes: [{id: 'k', code: '5', room: 'r'}, {id: 'l', code: '5', room: 'r', roomSt: st}]});

	expect(twice('truth')).not.toContain('повторяется');
	expect(twice('')).toContain('повторяется');
});

it('терминал: команды «отсек» и «запрос» туда и обратно', () => {
	const back = (text: string) => writeAction({...parseAction(text), raw: undefined} as ReturnType<typeof parseAction>);

	['<<sg-net room "r1" open>>', '<<sg-net ask "Т" "Вопрос?" yes "да" no "нет" to "1">>', '<<sg-net ask "Т" "В">>'].forEach(text => {
		expect(parseAction(text).type).toBe('net');
		expect(back(text)).toBe(text);
	});
	expect(parseAction('<<sg-net room "r1" настежь>>').type).toBe('code');
	expect(parseAction('<<sg-net ask "Т" "В" maybe "x">>').type).toBe('code');
});

it('блоки «Отсеки», «Кнопка QR отсека», красный лист у находки — туда и обратно; экран переименовывается', () => {
	const rooms = '<<sg-rooms title "О" columns 3 locksound "a.mp3" volume 50>>\n<<sg-room "r1" goto "Экран" noqr>>\n<<sg-room "r2" img "a.png" text "т" qr>>\n<<sg-room "r3" hide>>\n<</sg-rooms>>';
	const code = '<<sg-roomcode "r1" button "КОД" seconds 20>>';
	const heaps = '<<sg-heaps>>\n<<sg-heap "К" after "Н" sheet "k2">>\n<</sg-heaps>>';

	[rooms, code, heaps].forEach(text => expect(writeBlock(findBlocks(text)[0])).toBe(text));
	expect(findBlocks(rooms)[0].options!.map(o => o.values.room)).toEqual(['r1', 'r2', 'r3']);
	expect(findBlocks(writeBlock(newBlock('rooms')))[0].type).toBe('rooms');
	expect(renameScreen(rooms, 'Экран', 'Другой')).toContain('goto "Другой"');
	['sg-rooms', 'sg-roomcode'].forEach(m => expect(signalyEngineBlock().split(`Macro.add('${m}'`)).toHaveLength(2));
});

it('строка событий: «открылся отсек» — включена, выключается словом', () => {
	const phones = {...defaultPhones, roomsOn: false};

	expect(writePhones(defaultPhones)).toBe('');
	expect(writePhones(phones)).toContain('norooms');
	expect(readTicker(writeTicker('/* */\n<<sg-ticker "Start">>', {...readTicker('/* */\n<<sg-ticker "Start">>', 'Start'), phones}), 'Start').phones.roomsOn).toBe(false);
	expect(signalyEngineBlock()).toContain("'norooms'");
});
