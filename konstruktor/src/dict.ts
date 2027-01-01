// Конструктор СИГНАЛЫ: словарь игры — названия переменных, событий, кодов и людей для фраз.

import * as React from 'react';
import {Story} from '../../src/store/stories';
import {appSettingsName, readSettings, storyToGame} from '../../src/util/signaly/signaly-app';
import {eventHints} from '../../src/util/signaly/signaly-app-late';
import {lightKeys} from '../../src/util/signaly/signaly-app-light';
import {storySheets} from '../../src/util/signaly/signaly-app-rooms';
import {codesTag, readCodes} from '../../src/util/signaly/signaly-codes';
import {readVariables} from '../../src/util/signaly/signaly-variables';
import {i18n} from '../../src/util/i18n';
import {Dict, emptyDict} from './model/names';

export const DictContext = React.createContext<Dict>(emptyDict);
export const useDict = () => React.useContext(DictContext);

export function makeDict(story: Story): Dict {
	const dict: Dict = {codes: {}, events: {}, files: {}, people: {}, lights: {}, sheets: {}, trips: {}, vars: {}};

	readVariables(story.passages.find(p => p.name === 'StoryInit')?.text ?? '').variables.forEach(v => {
		if (v.label) {
			dict.vars[v.name] = v.label;
		}
	});
	storySheets(story.passages).forEach(s => (dict.sheets[s.id] = s.name));
	story.passages
		.filter(p => p.tags.includes(codesTag))
		.map(p => readCodes(p.text))
		.forEach(table => {
			table.codes.forEach(c => c.label && (dict.codes[c.code.trim()] = c.label));
			table.people.forEach(p => {
				try {
					const name = JSON.parse(p.phone || '{}').name;

					if (typeof name === 'string' && name) {
						dict.people[p.id.trim()] = name;
					}
				} catch {
					// Карточка телефона не читается — останется номер.
				}
			});
		});
	try {
		if (story.passages.some(p => p.name === appSettingsName)) {
			const game = storyToGame(story.passages).game;

			(game.blocks ?? []).forEach((b: {id?: string; title?: string}) => b.id && (dict.files[b.id] = b.title || b.id));
			(game.trips ?? []).forEach((x: {id?: string; name?: string}) => x.id && (dict.trips[x.id] = x.name || x.id));
			lightKeys(game).forEach(x => (dict.lights![x.id] = x.name));
			eventHints(game).forEach(h => {
				// Своё пояснение события короче общего («действие «Событие»: …»).
				const text = h.text || (h.key ? i18n.t(`signaly.phone.eventHints.${h.key.replace(/-/g, '_')}`, {name: ''}) : '');

				dict.events[h.name] = text && !text.startsWith('signaly.') ? text.trim() : h.name;
			});
		}
	} catch (e) {
		console.warn('Словарь событий не собран', e);
	}
	return dict;
}

export {readSettings};
