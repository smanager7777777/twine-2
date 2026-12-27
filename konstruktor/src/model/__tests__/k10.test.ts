// Конструктор-10: история кусками, «Взять новое», сборка, печать QR. История — нейтральная.
import {readCodes} from '../../../../src/util/signaly/signaly-codes';
import {storyToGame} from '../../../../src/util/signaly/signaly-app';
import {storyFromTwee} from '../../../../src/util/twee';
import {wordsContext} from '../../words-context';
import {assemble, nextVersion} from '../assemble';
import {buildCheck, filesWords} from '../build-check';
import {changeWords} from '../change-words';
import {openPieces, piecesOf, savePieces} from '../pieces';
import {oldPrints, printRows, printSheet, shownCodes} from '../prints';
import {readTwee} from '../story-file';
import {makeUses} from '../uses';
import {Change, compareStories, makeRelease, mergeLines, notesOf, Picks, takeChanges, withNotes} from '../take';

const base = `:: StoryTitle
Проба


:: StoryData
{"ifid": "11111111-1111-4111-8111-111111111111", "format": "SugarCube", "format-version": "2.37.3", "start": "Главный"}


:: StoryScript [script]



:: StoryStylesheet [stylesheet]
.a { color: red; }   /* к первому */
/* ко второму */
.b { color: blue; }


:: StoryInit {"position":"0,0","size":"100,100"}
<<set $pump to 0>> /* Насос */
<<set $gate to 1>> /* Шлюз */


:: Приложение [app-settings] {"position":"0,100","size":"100,100"}
/* заметка */
<<app-general>>{"title":"Проба","version":3,"masterCode":"1234567","texts":{"denied":"Нельзя","opened":"Открыто"}}<</app-general>>
<<app-task>>{"id":"t1","title":"Починить насос","text":"Возьмите ключ.\\nНайдите насос.","reward":"Чай","who":["a1"]}<</app-task>>
<<app-task>>{"id":"t2","title":"Проверить шлюз","text":"Шлюз скрипит."}<</app-task>>


:: Коды [sg-codes] {"position":"0,200","size":"100,100"}
<<sg-person "1" pin "" phone '{"id":"a1","name":"Первый","login":"555111","badge":"ID-AAAAA","items":[]}'>>
<<sg-entry "1234567890123456" "Черновик агента" where phone>>
<<sg-phone>>{"id":"k1","app":"look","answer":"Насос гудит.","qrName":"Насос"}
<</sg-entry>>
<<sg-entry "6543210987654321" "Почта" where phone>>
<<sg-phone>>{"id":"k2","answer":"Письмо."}
<</sg-entry>>


:: Главы [sg-chapters] {"position":"0,300","size":"100,100"}
/* Главы */
# Начало
Главный
Насосная
# Дальше
Шлюз


:: Главный {"position":"200,0","size":"100,100"}
Главный экран.

[[Насос|Насосная]]


:: Насосная [t-blue] {"position":"300,0","size":"100,100"}
Гудит.
<<link "Пуск">><<set $pump to 1>><</link>>
Конец.


:: Шлюз {"position":"400,0","size":"100,100"}
<<sg-messages head "ПОЧТА">><<sg-message "1-А" to "2" code "6543210987654321" on "a" off "b">><</sg-messages>>


:: Записка [app-block] {"position":"200,900","size":"100,100"}
<<app-block "f1" who "1" chapter 1>>
Старая записка.
`;
const agentOf = (text: string) => makeRelease(base, text, 'проба');
const must = (s: string, a: string, b: string) => {
	expect(s).toContain(a);
	return s.replace(a, b);
};
const all = (list: Change[]) => Object.fromEntries(list.map(c => [c.key, c.merged ? 'merged' : 'theirs'])) as Picks;

test('куски складываются обратно буква в букву', () => {
	expect(savePieces(openPieces(base))).toBe(base);

	const keys = [...piecesOf(openPieces(base)).keys()];

	expect(keys).toEqual(expect.arrayContaining(['screen|Главный', 'file|f1', '=app-settings/app-task|t1', '=app-settings/app-general|texts', '=sg-codes/sg-entry|k1', '=init/var|pump', '=style/css|.a', '=style/css|.b']));
	// Номер пакета и служебный экран — не отличия.
	expect(keys.some(k => /version|=notes|StoryData/.test(k))).toBe(false);
});

test('новое от агента берётся, моё остаётся, спорное складывается', () => {
	let agent = must(base, 'Гудит.', 'Гудит громко.');

	agent = must(agent, 'Возьмите ключ.', 'Возьмите большой ключ.');
	agent = must(agent, '"title":"Проверить шлюз"', '"title":"Проверить шлюз ещё раз"');
	agent = must(agent, ':: Шлюз ', ':: Склад {"position":"500,0","size":"100,100"}\nПусто.\n\n\n:: Шлюз ');
	agent = must(agent, 'Насосная\n# Дальше', 'Насосная\nСклад\n# Дальше');
	agent = agentOf(agent);

	let mine = must(base, 'Конец.', 'Мой конец.');

	mine = must(mine, '"reward":"Чай"', '"reward":"Кофе"');
	mine = must(mine, 'Главный экран.', 'Мой главный экран.');

	const c = compareStories(mine, agent);
	const by = Object.fromEntries(c.changes.map(x => [x.key, x]));

	expect(c.changes.map(x => `${x.state} ${x.kind} ${x.key}`).sort()).toEqual([
		'both changed =app-settings/app-task|t1',
		'both changed screen|Насосная',
		'new added screen|Склад',
		'new changed =app-settings/app-task|t2'
	]);
	expect(c.own).toEqual(['screen|Главный']);
	expect(by['screen|Насосная'].merged?.clean).toBe(true);

	const out = takeChanges(mine, agent, c, all(c.changes));

	['Гудит громко.', 'Мой конец.', 'Возьмите большой ключ.', '"reward":"Кофе"', 'ещё раз', ':: Склад ', 'Мой главный экран.', 'Насосная\nСклад\n# Дальше'].forEach(t => expect(out).toContain(t));
	// Второй раз брать нечего; служебный экран помнит выпуск.
	expect(compareStories(out, agent).changes).toEqual([]);
	expect(notesOf(readTwee(out).passages).release).toBe(2);
	// Ничего не взято — кроме номера выпуска, всё моё.
	expect(piecesOf(openPieces(takeChanges(mine, agent, c, {})))).toEqual(piecesOf(openPieces(mine)));
});

test('одно и то же место: рядом два варианта, сложить нельзя', () => {
	const agent = agentOf(must(base, 'Гудит.', 'Гудит у агента.'));
	const c = compareStories(must(base, 'Гудит.', 'Гудит у меня.'), agent);

	expect(c.changes).toHaveLength(1);
	expect(c.changes[0].state).toBe('both');
	expect(c.changes[0].merged).toBeUndefined();
	// Поле одно: сложенное — моё.
	const same = compareStories(must(base, '"reward":"Чай"', '"reward":"Моё"'), agentOf(must(base, '"reward":"Чай"', '"reward":"Агента"')));

	expect(same.changes[0].merged).toEqual({clean: false, text: expect.stringContaining('"reward":"Моё"')});
});

test('старый выпуск узнаётся без номера, удалённое агентом — тоже новое', () => {
	const first = base;
	const second = must(base, 'Шлюз скрипит.', 'Шлюз молчит.');
	const third = must(makeRelease(second, second, 'два', [piecesOf(openPieces(first))]), ':: Записка [app-block] {"position":"200,900","size":"100,100"}\n<<app-block "f1" who "1" chapter 1>>\nСтарая записка.', '');
	const agent = makeRelease(makeRelease(second, second, 'два', [piecesOf(openPieces(first))]), third, 'три');

	const c = compareStories(first, agent);

	expect(c.from).toBe(1);
	expect(c.changes.map(x => `${x.state} ${x.kind} ${x.key}`).sort()).toEqual(['new changed =app-settings/app-task|t2', 'new removed file|f1']);
	expect(takeChanges(first, agent, c, all(c.changes))).not.toContain('Старая записка');
});

test('строки складываются по местам', () => {
	expect(mergeLines('а\nб\nв', 'а\nб\nв\nг', 'А\nб\nв')).toBe('А\nб\nв\nг');
	expect(mergeLines('а\nб', 'а\nБ', 'а\nбб')).toBeUndefined();
});

test('отличия — словами, без команд', () => {
	const agent = must(must(base, '<<set $pump to 1>>', '<<set $pump to 2>>'), 'Найдите насос.', 'Найдите большой насос.');
	const words = wordsContext(storyFromTwee(base), storyFromTwee(agent));
	const c = compareStories(base, agentOf(agent));
	const lines = c.changes.map(x => changeWords(x, words)).map(w => [w.area, w.title, ...w.lines.map(l => `${l.label}: ${l.was} → ${l.now}`)].join(' | '));

	expect(lines.sort()).toEqual([
		'Задания | Починить насос | Текст: Найдите насос. → Найдите большой насос.',
		'Экраны | Насосная | Кнопка: «Пуск»; «Насос» = 1 → «Пуск»; «Насос» = 2'
	]);
});

// Как у приложения: записи без номера получают случайный.
const logic = {normalize: (g: Record<string, unknown>) => ({...g, made: Math.random().toString(36)})};
const format = '<title>{{STORY_NAME}}</title>{{STORY_DATA}}';

test('сборка: одна история — одни и те же файлы; служебного экрана и .txt в игре нет', async () => {
	const story = withNotes(base, {about: '', fine: [], past: {}, printed: {}, prints: {}, release: 4});
	const files: Record<string, string> = {'media/app/doc/a.mp3': 'звук', 'media/app/doc/a.txt': 'описание'};
	const make = () => assemble({appFiles: Object.keys(files), format, logic, read: async p => (files[p] ? Uint8Array.from(Buffer.from(files[p])) : undefined), story: storyFromTwee(story)});
	const [a, b] = [await make(), await make()];

	expect(a.htmlName).toBe('Проба.html');
	expect(a.packName).toBe('Проба-v3.sgpack');
	expect(a.html).toContain('Главный экран.');
	expect(a.html).not.toContain('Для конструктора');
	expect(a.put).toBe(1);
	expect(Buffer.from(a.pack).equals(Buffer.from(b.pack))).toBe(true);
	expect(a.html).toBe(b.html);

	const next = nextVersion(readTwee(base).passages.find(p => p.name === 'Приложение')!.text);

	expect(next).toContain('"version":4');
	expect(nextVersion(next)).toContain('"version":5');
});

test('проверка перед сборкой: ошибки отдельно, незаписанные файлы — числом', () => {
	const check = buildCheck(
		[
			{detail: 'Нигде', kind: 'screen', passage: 'Главный'},
			{detail: 'media/video/a.mp4', kind: 'media', passage: 'Главный'},
			{detail: 'Файл «Записка», запись: нет файла doc/a.mp3', kind: 'app', level: 'error', passage: 'Записка'},
			{detail: '$x', kind: 'variable', passage: 'Шлюз'}
		],
		readTwee(base).passages,
		makeUses({}, readTwee(base).passages)
	);

	expect(check.bad).toEqual([{place: {at: 0, kind: 'screen', name: 'Главный'}, text: 'ведёт на экран «Нигде», которого нет', title: 'Экран «Главный»'}]);
	expect(check.look).toHaveLength(1);
	expect(check.files.map(f => f.path)).toEqual(['media/app/doc/a.mp3', 'media/video/a.mp4']);
	expect(check.files[0]).toMatchObject({place: {kind: 'file'}, where: 'Файл «Записка», запись'});
	expect(filesWords(check.files.map(f => f.path))).toBe('видео — 1, звуки и голоса — 1');
});

test('QR для печати: что на бумагу, что показывает терминал, что уже напечатано', () => {
	const passages = readTwee(base).passages;
	const rows = (printed: Record<string, string> = {}) => printRows(storyToGame(passages).game, readCodes(passages.find(p => p.name === 'Коды')!.text), {'1234567890123456': {mark: 'Ф-1'}}, printed, shownCodes(passages.map(p => p.text)));
	const row = (code: string) => rows().find(r => r.code === code)!;

	expect(row('1234567890123456')).toMatchObject({mark: 'Ф-1', printed: '', skip: false, title: 'Насос'});
	expect(row('6543210987654321').skip).toBe(true);
	expect(row('555111').skip).toBe(true);
	expect(row('1234567').skip).toBe(true);
	expect(oldPrints(rows(), {'1234567890123456': '1', '999': '1'})).toEqual(['999']);
	expect(printSheet(rows().filter(r => !r.skip), {bg: '#fff', caption: true, fg: '#000', size: 5}, 'Лист')).toMatch(/<svg.*<b>Ф-1<\/b> Насос/s);
});
