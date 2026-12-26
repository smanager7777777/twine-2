// Конструктор СИГНАЛЫ: главы — в каком порядке показывать экраны слева.
// Хранятся в самой истории, пассаж «Главы» с тегом sg-chapters: строка «# Глава», под ней — экраны.
// Twine и движок его не читают; потеряется — экраны просто встанут по месту на карте.

import {isEvent, isScreen} from './story-file';

export const chaptersTag = 'sg-chapters';
export const chaptersName = 'Главы';
const head = '/* Главы и порядок экранов — меняются в программе «Конструктор СИГНАЛЫ» */';

export interface Chapter {
	name: string;
	/** Имена экранов и событий по порядку. */
	items: string[];
}

interface P {
	name: string;
	tags: string[];
	text: string;
	left: number;
	top: number;
}

export function readChapters(text: string): Chapter[] {
	const out: Chapter[] = [];

	text.split('\n').forEach(line => {
		if (line.startsWith('/*')) {
			return;
		}
		if (line.startsWith('# ')) {
			out.push({name: line.slice(2).trim(), items: []});
		} else if (line.trim() && out.length) {
			out[out.length - 1].items.push(line.trim());
		}
	});
	return out;
}

export function writeChapters(chapters: Chapter[]) {
	return [head, ...chapters.flatMap(c => [`# ${c.name}`, ...c.items])].join('\n');
}

export const restName = 'Без главы';

/** Главы истории: записанные, а чего в них нет — в конце, по месту на карте. */
export function chaptersOf(passages: P[]): Chapter[] {
	const screens = passages.filter(isScreen);
	const names = new Set(screens.map(p => p.name));
	const saved = readChapters(passages.find(p => p.tags.includes(chaptersTag))?.text ?? '').map(c => ({...c, items: c.items.filter(n => names.has(n))}));
	const used = new Set(saved.flatMap(c => c.items));
	const rest = screens
		.filter(p => !used.has(p.name))
		.sort((a, b) => a.top - b.top || a.left - b.left)
		.map(p => p.name);

	if (!rest.length) {
		return saved;
	}

	const old = saved.find(c => c.name === restName);

	if (old) {
		old.items.push(...rest);
		return saved;
	}
	return [...saved, {name: saved.length ? restName : 'Экраны', items: rest}];
}

export {isEvent};
