// «Twine СИГНАЛЫ 2», экспресс Т24 (06, 434 (3): «любой мог скачать приложение и с помощью Twine делать для него пакеты»): пакет с нуля —
// персонажи и главы одной кнопкой, дальше список шагов: что уже есть и где делается остальное.

import {appBlockTag, AppGame, jsonText, settingsPassageOf, StoryPassage} from './signaly-app';
import {accountsOf, badgeCode, newAccount, newChapter, parseObject} from './signaly-app-model';
import {CodeTable, newPerson} from './signaly-codes';

const list = (x: unknown): AppGame[] => (Array.isArray(x) ? x : []);

/** Персонажи «Персонаж 1…n» (у каждого — свой код входа) и главы; что уже есть — остаётся. */
export function startPack(game: AppGame, table: CodeTable, people: number, chapters: number): {game: AppGame; table: CodeTable} {
	const used = new Set<string>([
		...table.people.flatMap(p => {
			const a = parseObject(p.phone);

			return [p.pin, ...(a ? [String(a.login ?? ''), badgeCode(a)] : [])];
		}),
		...table.codes.map(c => c.code),
		...list(game.chapters).map(c => String(c.code ?? '')),
		String(game.masterCode ?? '')
	]);
	const nextPeople = [...table.people];
	const nextChapters = [...list(game.chapters)];

	for (let n = accountsOf(table).length; n < Math.min(30, people); n++) {
		const person = newPerson(nextPeople);
		const account: AppGame = {...newAccount(used), name: `Персонаж ${person.id}`};

		used.add(String(account.login)).add(badgeCode(account));
		nextPeople.push({...person, phone: jsonText(account)});
	}
	while (nextChapters.length < Math.min(20, chapters)) {
		const chapter = newChapter(nextChapters[nextChapters.length - 1], nextChapters.length + 1, used);

		used.add(String(chapter.code ?? ''));
		nextChapters.push(chapter);
	}
	return {game: {...game, chapters: nextChapters}, table: {...table, people: nextPeople}};
}

/** Шаг: tab — вкладка окна «Приложение», window — другое окно вкладки «История». */
export interface StartStep {
	id: 'people' | 'chapters' | 'folder' | 'files' | 'tasks' | 'codes' | 'terminal' | 'run';
	done: boolean;
	count: number;
	tab?: 'general' | 'chapters' | 'blocks';
}

/** Что уже есть в истории и что сделать дальше — по порядку. */
export function startSteps(passages: StoryPassage[], game: AppGame, table: CodeTable, folder: boolean, tasks: number): StartStep[] {
	const files = passages.filter(p => p.tags.includes(appBlockTag)).length;
	const codes = table.codes.filter(c => c.where === 'phone' || c.where === 'both').length;
	const people = accountsOf(table).length;
	const chapters = list(game.chapters).length;
	const screens = passages.filter(p => /<<sg-net[\s>]/.test(p.text)).length;
	const step = (id: StartStep['id'], count: number, tab?: StartStep['tab']): StartStep => ({id, count, done: count > 0, ...(tab ? {tab} : {})});

	return [
		step('people', people),
		step('chapters', settingsPassageOf(passages) ? chapters : 0, 'chapters'),
		step('folder', folder ? 1 : 0),
		step('files', files, 'blocks'),
		step('tasks', tasks),
		step('codes', codes),
		step('terminal', screens),
		step('run', 0)
	];
}
