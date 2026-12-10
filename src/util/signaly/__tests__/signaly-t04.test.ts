// «Twine СИГНАЛЫ 2», Терминал-04: формы Twine для новых полей приложения (П38, П39 — app/05, П-122, П-123):
// свои звуки «напоминание о непрочитанном файле» и «Прочтено» (Т58-7 а), свой код настроек персонажа и
// «Раздать 1111…8888 по порядку» (Т59-2 б), «общий код до главы N» (Т59-1 а), название кода «в Функциях»,
// иконки меню 9×9 (Т56-7 а). Пакет — test-net-pack.sgpack из последнего релиза signaly-app (Ф-13 б):
// проверки — «туда и обратно без потерь», не по содержанию. Иконки по умолчанию и проверка повторов
// сверены с SG.MENU_ICONS, SG.SEC_ICONS и SG.problems приложения build-117 вне репозитория (twine2/00, раздел 5).

import {execFileSync} from 'child_process';
import {existsSync, readFileSync} from 'fs';
import {join} from 'path';
import {TextDecoder, TextEncoder} from 'util';
import {AppGame, appBlockTag, appSettingsName, appSettingsTag, gameToStory, readSgpack, storyToGame, StoryPassage} from '../signaly-app';
import {appProblems} from '../signaly-app-check';
import {
	dealSettingsCodes,
	iconRowsOk,
	menuIconDefaults,
	menuIconOf,
	menuIconSections,
	menuIconTabs,
	packCodes,
	parseObject,
	toggleMenuIcon,
	withMenuIcon
} from '../signaly-app-model';
import {qrList} from '../signaly-app-qr';
import {codesPassageName, codesTag, CodeTable, newEntry, readCodes} from '../signaly-codes';
import {soundEvents} from '../../../dialogs/signaly-app/signaly-app-sounds';

Object.assign(globalThis, {TextEncoder, TextDecoder}); // jsdom без них

const root = join(__dirname, '../../../..');
const packFile = join(root, 'signaly/tests/.app-pack/test-net-pack.sgpack');

if (!existsSync(packFile)) {
	execFileSync('node', [join(root, 'signaly/tools/app-pack.mjs')], {stdio: 'inherit'});
}

const pack = readSgpack(new Uint8Array(readFileSync(packFile)));

function toStory(game: AppGame, files: string[]) {
	const r = gameToStory([], game, files);
	const passages: StoryPassage[] = [
		{name: appSettingsName, tags: [appSettingsTag], text: r.settingsText},
		{name: codesPassageName, tags: [codesTag], text: r.codesText},
		...r.blocks.map(b => ({name: b.name, tags: [appBlockTag], text: b.text}))
	];

	return {passages, files: r.files.map(f => f.path)};
}

const person = (id: string, data?: AppGame) => ({id, pin: '', variable: '', extra: [], phone: data ? JSON.stringify(data) : undefined});
const table = (people: ReturnType<typeof person>[], codes: string[] = []): CodeTable => ({
	people,
	codes: codes.map(code => ({...newEntry(), code})),
	texts: readCodes('').texts
});
const codesOf = (t: CodeTable) => t.people.map(p => parseObject(p.phone)?.settingsCode ?? null);

describe('свои звуки: два новых события (Т58-7 а)', () => {
	it('в списке событий — remind и read, как в SOUND_EVENTS приложения', () => {
		expect(soundEvents).toEqual(['note', 'msg', 'ok', 'err', 'scan', 'glitch', 'win', 'lose', 'remind', 'read']);
	});

	it('звуки пакета на remind и read — туда и обратно без потерь', () => {
		const own = (pack.game.soundSet as AppGame[]).filter(s => ['remind', 'read'].includes(s.ev));

		expect(own.length).toBeGreaterThan(0);

		const s = toStory(pack.game, Object.keys(pack.files));

		expect(storyToGame(s.passages, s.files).game.soundSet).toEqual(pack.game.soundSet);
	});
});

describe('«Раздать 1111…8888 по порядку» (Т59-2 б)', () => {
	it('по месту в списке персонажей; сотрудник без телефона не считается; свои коды не трогаются', () => {
		const r = dealSettingsCodes(table([person('1', {login: '101'}), person('2'), person('3', {login: '103', settingsCode: '4321'}), person('4', {login: '104'})]));

		expect(codesOf(r.table)).toEqual(['1111', null, '4321', '3333']);
		expect(r.given).toEqual(['1', '4']);
		expect(r.skipped).toEqual([]);
	});

	it('занятый код (код таблицы, вход, свой код другого, код пакета) и больше 8 персонажей — без кода', () => {
		const many = Array.from({length: 10}, (_, i) => person(String(i + 1), {login: `90${i}`}));

		many[4] = person('5', {login: '5555'}); // вход занимает 5555
		many[6] = person('7', {login: '907', settingsCode: '2222'}); // свой код другого — 2222

		const r = dealSettingsCodes(table(many, ['1111']), packCodes({masterCode: '33 33', chapters: [{code: '8888'}]}));

		expect(codesOf(r.table)).toEqual([null, null, null, '4444', null, '6666', '2222', null, null, null]);
		expect(r.skipped).toEqual(['1', '2', '3', '5', '8', '9', '10']);
	});

	it('по номеру сотрудника, а не по месту в списке: №8 перед №7 в списке — всё равно 7777 и 8888; имена — после чисел', () => {
		const r = dealSettingsCodes(table([person('8', {login: '108'}), person('Кок', {login: '109'}), person('7', {login: '107'})]));

		expect(codesOf(r.table)).toEqual(['2222', '3333', '1111']);
	});

	it('повтор раздачи ничего не меняет', () => {
		const once = dealSettingsCodes(table([person('1', {login: '101'}), person('2', {login: '102'})])).table;
		const twice = dealSettingsCodes(once);

		expect(twice.given).toEqual([]);
		expect(codesOf(twice.table)).toEqual(['1111', '2222']);
	});

	it('общие коды пакета: мастерский, настроек (по умолчанию 0000), главы, шпионаж, взлом', () => {
		expect(packCodes({masterCode: 'ab 1', chapters: [{code: '5'}, {}], spy: {checkCode: '6', breakCode: '7'}, hack: {defendCode: '8'}})).toEqual(
			['AB1', '0000', '5', '6', '7', '8']
		);
	});
});

describe('коды настроек, «до главы N», «в Функциях» — в пакете и «Проверке»', () => {
	it('туда и обратно: свой код персонажа, settingsCodeTo, funcTitle, иконки', () => {
		const game: AppGame = JSON.parse(JSON.stringify(pack.game));

		game.settingsCodeTo = 1;
		game.accounts.forEach((a: AppGame, i: number) => (a.settingsCode = String(i + 1).repeat(4)));
		game.codes[0].funcTitle = 'Открыть шлюз';
		game.menuIcons = {data: menuIconOf({}, 'notes'), dok: menuIconOf({}, 'kod')};

		const s = toStory(game, Object.keys(pack.files));
		const built = storyToGame(s.passages, s.files).game;

		expect(built.settingsCodeTo).toBe(1);
		expect(built.accounts.map((a: AppGame) => a.settingsCode)).toEqual(game.accounts.map((a: AppGame) => a.settingsCode));
		expect(built.codes.find((c: AppGame) => c.funcTitle)?.funcTitle).toBe('Открыть шлюз');
		expect(built.menuIcons).toEqual(game.menuIcons);
	});

	it('свой код настроек, совпавший с любым кодом пакета, — ошибка «Проверки»', () => {
		const lines = (g: AppGame) => appProblems(g).filter(p => p.level === 'error').map(p => p.text);
		const base: AppGame = {masterCode: '12345678', chapters: [{name: 'Глава 1'}], accounts: [{id: 'a1', name: 'А', login: '111'}, {id: 'a2', name: 'Б', login: '222'}], codes: [{code: '7777'}]};

		expect(lines({...base, accounts: [{...base.accounts[0], settingsCode: '1111'}, {...base.accounts[1], settingsCode: '2222'}]})).toEqual([]);
		expect(lines({...base, accounts: [{...base.accounts[0], settingsCode: '7777'}, base.accounts[1]]})).toEqual(
			expect.arrayContaining([expect.stringContaining('Код «7777» повторяется')])
		);
		expect(lines({...base, accounts: [{...base.accounts[0], settingsCode: '0000'}, base.accounts[1]]})).toEqual(
			expect.arrayContaining([expect.stringContaining('код настроек игрока и код настроек «А»')])
		);
	});

	it('QR: общий код «до главы N» и свои коды персонажей — в группе мастера', () => {
		const t = table([person('1', {name: 'А', login: '111', settingsCode: '1111'}), person('2', {name: 'Б', login: '222'})]);
		const rows = qrList({settingsCode: '0000', settingsCodeTo: 1}, t).filter(r => r.group === 'master');

		expect(rows.map(r => [r.code, r.label])).toEqual([
			['0000', 'код настроек (общий, до главы 1)'],
			['1111', 'код настроек №1 А']
		]);
	});
});

describe('иконки меню 9×9 (Т56-7 а)', () => {
	it('ключи — вкладки и разделы; по умолчанию — квадраты 9×9', () => {
		expect([...menuIconTabs, ...menuIconSections].sort()).toEqual(Object.keys(menuIconDefaults).sort());
		Object.values(menuIconDefaults).forEach(rows => expect([rows.length, iconRowsOk(rows)?.length]).toEqual([9, 9]));
	});

	it('нажатие переключает пиксель; вернули как было — поля нет', () => {
		const one = toggleMenuIcon({}, 'spy', 0, 1);

		expect(one.menuIcons.spy[0]).toBe('110000001');
		expect(menuIconOf(one, 'spy')[0]).toBe('110000001');
		expect(toggleMenuIcon(one, 'spy', 0, 1).menuIcons).toBeUndefined();
	});

	it('«По умолчанию» убирает только свою иконку; чужие строки (не квадрат) — как по умолчанию', () => {
		const two = toggleMenuIcon(toggleMenuIcon({}, 'data', 2, 2), 'dok', 4, 4);

		expect(Object.keys(withMenuIcon(two, 'data', undefined).menuIcons)).toEqual(['dok']);
		expect(menuIconOf({menuIcons: {data: ['101', '010']}}, 'data')).toEqual(menuIconDefaults.data);
		expect(iconRowsOk(['10', '01'])).toBeUndefined();
		expect(iconRowsOk(Array(16).fill('0'.repeat(16)))?.length).toBe(16);
	});
});
