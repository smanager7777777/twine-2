// Конструктор СИГНАЛЫ (КН-10): чем называются вещи в списке отличий — по обеим историям сразу: у агента есть то, чего у автора ещё нет.

import type {Story} from '../../src/store/stories';
import {AppGame, storyToGame} from '../../src/util/signaly/signaly-app';
import {makeDict} from './dict';
import type {WordsContext} from './model/change-words';
import {phoneNames} from './model/phone-phrases';
import {isScreen} from './model/story-file';

export function wordsContext(mine: Story, theirs: Story): WordsContext {
	const [a, b] = [mine, theirs].map(s => storyToGame(s.passages).game);
	const game: AppGame = {...b, ...a};

	Object.keys(b).forEach(k => {
		if (Array.isArray(a[k]) && Array.isArray(b[k])) {
			game[k] = [...a[k], ...b[k]];
		}
	});

	const [own, other] = [makeDict(mine), makeDict(theirs)];
	const dict = Object.fromEntries(Object.keys(other).map(k => [k, {...other[k as 'vars'], ...own[k as 'vars']}])) as unknown as typeof own;

	return {css: `${mine.stylesheet}\n${theirs.stylesheet}`, dict, game, names: phoneNames(game, dict), texts: [...mine.passages, ...theirs.passages].filter(isScreen).map(p => p.text)};
}
