// Терминал-11: поля заданий П49–П51, особые задания, «до игры», бейдж, эфир без записей файлов главы 0, сообщения с телефонов.
import {AppGame, diffGames, StoryPassage, storyToGame} from '../signaly-app';
import {appProblems, storyAppProblems} from '../signaly-app-check';
import {badgeOf, blockHeadLine, defaultTexts, readBlockHead} from '../signaly-app-model';
import {normStoryBlock, preFileOf, preFiles} from '../signaly-app-story';
import {dayProblems, ideoFirst, infCfg, moveToChapterEnd, newTask, normIdeo, normTask, taskFound, taskProblems, withoutTask} from '../signaly-app-tasks';
import {signalyEngineBlock, signalyEngineVersion} from '../signaly-engine';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const run = (game: AppGame) => {
	const out: string[] = [];

	dayProblems(game, (t, r) => out.push(`E ${r?.task ?? r?.block ?? ''} ${t}`), (t, r) => out.push(`W ${r?.task ?? ''} ${t}`));
	return out;
};

describe('задание — поля П49–П51 (как SG.normTask)', () => {
	it('low, getActions, endMode, opt, ideo — к умолчаниям', () => {
		expect(newTask()).toMatchObject({low: false, getActions: [], endMode: 'self', opt: false, ideo: false});
		expect(normTask({low: 1, getActions: 'x', endMode: 'нет', opt: 'да', ideo: 0})).toMatchObject({low: true, getActions: [], endMode: 'self', opt: true, ideo: false});
		expect(normTask({endMode: 'drop'}).endMode).toBe('drop');
	});

	it('infCfg: read ≥ 0,5; hold 1–30', () => {
		expect(infCfg({influence: {read: 0, hold: 0, idle: 0}})).toMatchObject({read: 0.5, hold: 1, idle: 0});
		expect(infCfg({influence: {hold: 99}}).hold).toBe(30);
	});

	it('normIdeo — со всеми полями; за первое — своя строка, иначе общая', () => {
		expect(normIdeo(undefined)).toEqual({first: [], restText: '', rest: [], thanks: {on: false, chapter: 1, title: '', text: ''}});

		const ideo = normIdeo({first: [{id: 'x', text: 'всем'}, {id: 'y', who: ['a2'], text: 'свой'}], thanks: {on: 1, chapter: '2'}});

		expect(ideoFirst(ideo, 'a2')?.text).toBe('свой');
		expect(ideoFirst(ideo, 'a1')?.text).toBe('всем');
		expect(ideo.thanks).toMatchObject({on: true, chapter: 2});
	});

	it('Т81-2 б: сменило главу — в конец новой; Т81-3 а: «Найти» без регистра и «ё»', () => {
		const T = [{id: 'a', chapter: 1}, {id: 'b', chapter: 2}, {id: 'c', chapter: 1}, {id: 'd', chapter: 2}];

		expect(moveToChapterEnd(T, 0, 2)).toMatchObject({index: 3, tasks: [{id: 'b'}, {id: 'c'}, {id: 'd'}, {id: 'a', chapter: 2}]});
		expect(moveToChapterEnd(T, 3, 1).tasks.map(t => t.id)).toEqual(['a', 'b', 'c', 'd']);
		expect(moveToChapterEnd(T, 1, 3)).toMatchObject({index: 1, tasks: [{id: 'a'}, {id: 'b', chapter: 3}, {id: 'c'}, {id: 'd'}]});
		expect(taskFound({title: 'Учёт', text: ''}, 'учет')).toBe(true);
		expect(taskFound({title: 'А', text: 'Б'}, 'в')).toBe(false);
	});

	it('удалённое задание пропадает и из действий «при получении»', () => {
		const list = withoutTask([{id: 'a'}, {id: 'b', getActions: [{type: 'task', task: 'a', op: 'open'}]}], 'a');

		expect(list).toEqual([{id: 'b', after: [], actions: [], getActions: [{type: 'task', task: '', op: 'open'}]}]);
	});
});

describe('«Проверка» — как dayProblems приложения', () => {
	const accounts = [{id: 'a1', name: 'Один', num: '1'}, {id: 'a2', name: 'Два', num: '2'}];

	it('личное, что открывается не сразу, — «не позже» или «необязательно»; общее не держит', () => {
		const t = (x: AppGame) => run({accounts, tasks: [{id: 't', title: 'Т', ...x}]}).filter(s => s.startsWith('E t'));

		expect(t({who: ['a1'], open: 'event'})).toHaveLength(1);
		expect(t({mode: 'each', after: ['z']})).toHaveLength(1);
		expect(t({who: ['a1'], open: 'event', openMin: 5})).toEqual([]);
		expect(t({who: ['a1'], open: 'manual', opt: true})).toEqual([]);
		expect(t({open: 'event'})).toEqual([]);
		expect(t({who: ['a1']})).toEqual([]);
	});

	it('сюжетный файл — то же; глава 0, «сразу», пара «М» — нет', () => {
		const f = (b: AppGame) => run({accounts, tasks: [{id: 't'}], blocks: [{id: 'b', title: 'Ф', story: true, chapter: 1, ...b}, {id: 'p', title: 'П', chapter: 1}]}).filter(s => s.startsWith('E b'));

		expect(f({})).toHaveLength(1);
		[{start: true}, {opt: true}, {openMin: 3}, {chapter: 0}, {mOf: 'p'}, {story: false}].forEach(x => expect(f(x)).toEqual([]));
	});

	it('номера, награда за первое, «Благодарность»', () => {
		const out = run({accounts: [{id: 'a1', name: 'Один'}], chapters: [{}], tasks: [{id: 't', ideo: true}], ideo: {thanks: {on: true, chapter: 1}}});

		expect(out.some(s => s.includes('без номера'))).toBe(true);
		expect(out.some(s => s.includes('нет награды за первое — Один'))).toBe(true);
		expect(out.some(s => s.includes('нет текста'))).toBe(true);
		expect(run({accounts, chapters: [{}], tasks: [{id: 't'}], ideo: {thanks: {on: true, chapter: 1, text: 'x'}}}).join()).toContain('нет особых заданий');
		expect(run({accounts, chapters: [{}], tasks: [], ideo: {thanks: {on: true, chapter: 3, text: 'x'}}}).join()).toContain('главы 3 нет');
	});

	it('taskProblems называет задание (Т81-5 а)', () => {
		const ids: Array<string | undefined> = [];

		taskProblems({tasks: [{id: 'q', open: 'event'}]}, (_, id) => ids.push(id), (_, id) => ids.push(id));
		expect(ids).toEqual(['q', 'q']);
	});

	it('правило «перекос» без назначающего и повтор кода с бейджем', () => {
		const list = appProblems({masterCode: '1234567', accounts: [{...accounts[0], login: badgeOf('a2')}, {...accounts[1], login: '22'}], rules: [{on: 'skew', name: 'П', acc: 'нет'}]}).map(p => p.text);

		expect(list.some(t => t.includes('не выбран назначающий'))).toBe(true);
		expect(list.some(t => t.includes('персонажа нет'))).toBe(true);
		expect(list.some(t => t.includes('повторяется') && t.includes('бейдж «Два»'))).toBe(true);
	});
});

describe('бейдж, глава 0, надписи', () => {
	it('badgeOf — как SG.badgeOf приложения (сверено с logic.js build-128)', () => {
		expect([badgeOf('aT'), badgeOf('n1'), badgeOf('')]).toEqual(['ID-887SH', 'ID-X7JPM', 'ID-LLJQR']);
	});

	it('первая строка блока: chapter 0 остаётся нулём, 1 — не пишется', () => {
		const head = readBlockHead('<<app-block "b1" chapter 0 start>>\nтекст')!;

		expect(head.chapter).toBe(0);
		expect(blockHeadLine(head)).toContain('chapter 0');
		expect(blockHeadLine({...head, chapter: 1})).not.toContain('chapter');
		expect(readBlockHead('<<app-block "b1" chapter x>>')!.chapter).toBe(1);
	});

	it('openMin и opt сюжетного файла; без надписей и бейджа — не отличие от приложения', () => {
		expect(normStoryBlock({story: true, openMin: '7', opt: 1})).toMatchObject({openMin: 7, opt: true});

		const a = {accounts: [{id: 'a1'}], blocks: [{id: 'b', title: 'Б'}]};
		const b = {accounts: [{id: 'a1', badge: badgeOf('a1')}], blocks: [{id: 'b', title: 'Б', openMin: 0, opt: false}], texts: {...defaultTexts}, ideo: normIdeo({})};

		expect(diffGames(a, b)).toEqual([]);
	});
});

describe('эфир без записей файлов, выданных до игры (06, 931)', () => {
	const block = (id: string, head: string, more: AppGame): StoryPassage => ({name: `Файлы/${id}`, tags: ['app-block'], text: `<<app-block "${id}" ${head} more '${JSON.stringify(more)}'>>\nтекст`});
	const passages: StoryPassage[] = [
		{name: 'Приложение', tags: ['app-settings'], text: '<<app-general>>{}<</app-general>>'},
		block('b0', 'chapter 0', {story: true, audio: 'zero.mp3'}),
		block('b1', 'chapter 1', {story: true, audio: 'one.mp3'}),
		{name: 'Радио', tags: ['sg-radio'], text: '<<sg-radio-view "Р" type fixed>>'},
		{
			name: 'Музыка',
			tags: ['sg-music'],
			text:
				'<<sg-folder "Эфир" section air>>\n<<sg-track "Старое" "media/audio/ZERO.flac">><</sg-track>>\n<<sg-track "Новое" "media/audio/one.mp3">><</sg-track>>\n' +
				'<<sg-folder "Р" section jam>>\n<<sg-track "Шум" "media/app/zero.mp3">><</sg-track>>\n<<sg-track "Шум 2" "media/audio/n.mp3">><</sg-track>>'
		}
	];

	it('имя файла — без папок, расширения и регистра', () => {
		const pre = preFiles([{id: 'b', title: 'Ф', story: true, chapter: 0, audio: 'app/A.mp3', items: [{type: 'image', file: 'i.png'}]}, {id: 'm', title: 'ФМ', story: true, chapter: 1, mOf: 'b', audio: 'am.mp3'}, {id: 'n', story: true, chapter: 1, audio: 'n.mp3'}]);

		expect(preFileOf(pre, 'media/audio/a.flac')).toBe('Ф');
		expect(preFileOf(pre, 'am.mp3')).toBe('ФМ');
		expect([preFileOf(pre, 'n.mp3'), preFileOf(pre, 'i.png'), preFileOf(pre, ''), preFileOf(pre, 'constructor')]).toEqual(['', '', '', '']);
	});

	it('в пакет телефонов такие записи не идут, «Проверка» называет их у пассажа «Музыка»', () => {
		const built = storyToGame(passages);

		expect(built.game.radio.tx.map((x: AppGame) => x.name)).toEqual(['Новое']);
		expect(built.game.radio.jams.map((x: AppGame) => x.name)).toEqual(['Шум 2']);

		const air = storyAppProblems(passages).filter(p => p.text.startsWith('Радио: '));

		expect(air).toHaveLength(2);
		expect(air.every(p => p.level === 'error' && p.passage === 'Музыка')).toBe(true);
	});
});

describe('строка событий: сообщения с телефонов', () => {
	it('всё по умолчанию — команды нет; своё — туда и обратно', () => {
		expect(writePhones(defaultPhones)).toBe('');

		const phones = {...defaultPhones, thanksOn: false, wait: 'ОСТАЛИСЬ >> "2"', voice: 'media/audio/v.mp3', voiceVolume: 40};
		const text = writeTicker('', {...readTicker('', 'Start'), phones});

		expect(readTicker(text, 'Start').phones).toEqual(phones);
		expect(writeTicker(text, {...readTicker(text, 'Start'), phones: defaultPhones})).not.toContain('sg-phones');
	});

	it('движок: команда одна, версия', () => {
		expect(signalyEngineBlock().split("Macro.add('sg-phones'")).toHaveLength(2);
		expect(signalyEngineVersion).toBe(40);
	});
});
