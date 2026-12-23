// Терминал-12: поля П52 (app/05, П-146), срок «не позже» по умолчанию для главы (Т85-24 в), «чьё» (25 б),
// «Проверка» — как в приложении build-129, «Благодарность» — сигнал, фраза (Т85-18 б, 21 в).
import {AppGame, diffGames, gameToStory, readSettings, StoryPassage, storyToGame, writeSettings} from '../signaly-app';
import {storyAppProblems} from '../signaly-app-check';
import {defaultTexts} from '../signaly-app-model';
import {dayProblems, normIdeo, normTask, normTaskMins, oldIdeoRewards, taskLast, taskNeedsMin, taskOfPerson, withoutTaskMins, withTaskMins} from '../signaly-app-tasks';
import {signalyEngineBlock} from '../signaly-engine';
import {defaultPhones, readTicker, writePhones, writeTicker} from '../signaly-ticker';

const accounts = [{id: 'a1', name: 'Один', num: '1'}, {id: 'a2', name: 'Два', num: '2'}];
const run = (game: AppGame) => {
	const out: string[] = [];

	dayProblems(game, (t, r) => out.push(`E ${r?.task ?? ''} ${t}`), (t, r) => out.push(`W ${r?.task ?? ''} ${t}`));
	return out;
};

describe('поля П52', () => {
	it('till, thanks.task, надписи; прежние награды — только если есть', () => {
		expect(normTask({}).till).toBe(0);
		expect(normTask({till: '2'}).till).toBe(2);
		expect(normTask({till: -3}).till).toBe(0);
		expect(taskLast({chapter: 2, till: 1})).toBe(2);
		expect(taskLast({chapter: 1, till: 2})).toBe(2);
		expect(normIdeo({thanks: {task: 't'}}).thanks.task).toBe('t');
		expect(oldIdeoRewards(undefined)).toBe(false);
		expect(oldIdeoRewards({thanks: {on: true}})).toBe(false);
		expect(oldIdeoRewards({restText: 'x'})).toBe(true);
		['dayRest', 'taskOrder', 'taskAgain'].forEach(k => expect(defaultTexts[k]).toBeTruthy());
	});

	it('«Проверка»: награда, прежние награды, «действует до», «Благодарность» за задание', () => {
		const g = (x: AppGame) => run({accounts, chapters: [{}, {}], ...x}).join('\n');

		expect(g({tasks: [{id: 't', title: 'Т', ideo: true}]})).toContain('W t Особое задание «Т»: награды нет');
		expect(g({tasks: [{id: 't', ideo: true, actions: [{type: 'x'}]}]})).toBe('');
		// «Благодарность» и есть награда
		expect(g({tasks: [{id: 't', ideo: true}], ideo: {thanks: {on: true, task: 't', text: 'x'}}})).toBe('');
		expect(g({tasks: [{id: 't'}], ideo: {restText: 'x'}})).toContain('прежние награды');
		expect(g({tasks: [{id: 't', till: 3}]})).toContain('действует до главы 3, а её нет');
		expect(g({tasks: [{id: 't', till: 2}]})).toBe('');
		expect(g({tasks: [{id: 't'}], ideo: {thanks: {on: true, task: 'нет', text: 'x'}}})).toContain('E  «Благодарность»: выбрано удалённое');
		expect(g({tasks: [{id: 't', chapter: 2, ideo: true, actions: [{}]}], ideo: {thanks: {on: true, chapter: 1, text: 'x'}}})).toContain('не выбрано задание');
		expect(g({tasks: [{id: 't', chapter: 1, ideo: true, actions: [{}]}], ideo: {thanks: {on: true, chapter: 2, text: 'x'}}})).toContain('с главы 2 нет особых заданий');
	});
});

describe('срок «не позже» по умолчанию для главы (Т85-24 в)', () => {
	const tasks = [
		{id: 'own', who: ['a1'], open: 'event', openMin: 10},
		{id: 'late', who: ['a1'], open: 'event'},
		{id: 'after', mode: 'each', after: ['late']},
		{id: 'start', who: ['a1']},
		{id: 'opt', who: ['a1'], open: 'event', opt: true},
		{id: 'shared', open: 'event'},
		{id: 'two', who: ['a1'], open: 'event', chapter: 2}
	].map(t => normTask(t));
	const game = {accounts, chapters: [{id: 'c1'}, {id: 'c2'}], tasks, taskMins: {1: 45}, fileMins: {}};

	it('сроки: только главы и числа больше нуля', () => {
		expect(normTaskMins({1: '45', 2: 0, x: 5, 3: 'нет', 0: 4})).toEqual({1: 45});
		expect(normTaskMins(undefined)).toEqual({});
	});

	it('берут те, кто может держать «конец дня»: личные, не сразу, без своего срока и не «необязательные»', () => {
		const mins = withTaskMins(game).tasks.map((t: AppGame) => [t.id, t.openMin]);

		expect(mins).toEqual([['own', 10], ['late', 45], ['after', 60], ['start', 0], ['opt', 0], ['shared', 0], ['two', 0]]);
		expect(taskNeedsMin(['a1', 'a2'], tasks[6])).toBe(true);
		// ошибка остаётся только у задания главы без срока
		expect(run(withTaskMins(game)).filter(s => s.startsWith('E')).map(s => s.split(' ')[1])).toEqual(['two']);
		expect(withTaskMins({...game, taskMins: {}}).tasks).toBe(tasks);
	});

	it('пакет → история: подставленный срок снят, изменённый в редакторе приложения — остался своим', () => {
		const pack = withTaskMins(game);

		expect(withoutTaskMins(pack).tasks).toEqual(tasks);

		const edited = {...pack, tasks: pack.tasks.map((t: AppGame) => (t.id === 'late' ? {...t, openMin: 30} : t))};
		const late = withoutTaskMins(edited).tasks[1];

		expect(late.openMin).toBe(30);
		expect(late).not.toHaveProperty('openDef');
	});

	it('история → пакет → история: срок — у главы, задание чистое; повторная загрузка — без отличий', () => {
		const story = gameToStory([], {version: 1, codes: [], blocks: [], ...game}, []);
		const passages = [
			{name: 'Приложение', tags: ['app-settings'], text: story.settingsText},
			{name: 'Коды', tags: ['sg-codes'], text: story.codesText}
		] as unknown as StoryPassage[];
		const built = storyToGame(passages).game;

		expect(built.tasks[1]).toMatchObject({openMin: 45, openDef: 45});

		const back = readSettings(gameToStory(passages, built, []).settingsText).game;

		expect(back.tasks[1].openMin).toBe(0);
		expect(back.tasks[1]).not.toHaveProperty('openDef');
		expect(back.taskMins).toEqual({1: 45});
		expect(diffGames(built, storyToGame([{...passages[0], text: writeSettings(back)}, passages[1]]).game, {}, {})).toEqual([]);
	});
});

it('Т85-25 б: «чьё» — задания персонажа и общие', () => {
	expect([{who: ['a1']}, {who: ['a2']}, {who: []}, {}].map(t => taskOfPerson(t, 'a1'))).toEqual([true, false, true, true]);
	expect(taskOfPerson({who: ['a2']}, '')).toBe(true);
});

describe('«Благодарность» на терминале: сигнал и фраза', () => {
	const text = '/* */\n<<sg-ticker "Start">>';

	it('пишутся и читаются; по умолчанию команды нет', () => {
		const phones = {...defaultPhones, signal: 'media/audio/s.mp3', signalVolume: 60, phrase: 'Фраза "в кавычках"'};
		const cmd = writePhones(phones);

		expect(writePhones(defaultPhones)).toBe('');
		expect(cmd).toContain('signalvolume 60');
		expect(readTicker(writeTicker(text, {...readTicker(text, 'Start'), phones}), 'Start').phones).toEqual(phones);
	});

	it('движок знает новые слова команды', () => {
		const args = /Macro\.add\('sg-phones'[\s\S]*?\);/.exec(signalyEngineBlock())![0];

		['signal', 'signalvolume', 'phrase'].forEach(w => expect(args).toContain(`'${w}'`));
	});

	it('«Проверка»: включена, а сигнала нет — предупреждение; выбран — нет', () => {
		const at = (phones: string) =>
			storyAppProblems([
				{name: 'Приложение', tags: ['app-settings'], text: writeSettings({version: 1, chapters: [{}], ideo: {thanks: {on: true, text: 'x'}}})},
				{name: 'Строка событий', tags: ['sg-ticker'], text: `<<sg-ticker "Start">>\n${phones}`}
			] as unknown as StoryPassage[]).filter(p => p.text.includes('звук-сигнал'));

		expect(at('')).toHaveLength(1);
		expect(at('<<sg-phones signal "media/audio/s.mp3" signalvolume 100>>')).toEqual([]);
		expect(at('<<sg-phones nothanks>>')).toEqual([]);
	});
});
