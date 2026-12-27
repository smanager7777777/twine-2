// Конструктор СИГНАЛЫ (КН-12): где в этой игре главный экран и какие экраны — пульт мастера. По тому, что на них стоит, а не
// по названиям: у другой игры они свои.

import type {Story} from '../../../src/store/stories';
import {isEvent, isScreen} from './story-file';

interface P {
	id?: string;
	name: string;
	tags: string[];
	text: string;
}

/** Главный экран: где и плитки мест, и файлы для всех; нет такого — где плитки, где файлы, с чего начинается игра. */
export function homeOf(story: Pick<Story, 'startPassage'> & {passages: P[]}): string {
	const screens = story.passages.filter(p => isScreen(p) && !isEvent(p));

	const files = screens.filter(p => /<<sg-bridge\b/.test(p.text));
	const places = screens.filter(p => /<<sg-systems\b/.test(p.text));

	return (files.find(p => places.includes(p)) ?? places[0] ?? files[0] ?? screens.find(p => p.id === story.startPassage) ?? screens[0])?.name ?? '';
}

/** Пульты: на них мастер «делает вид, что событие пришло», и терминал с них сам не уходит. Игрокам их не открывают, в пробе с них не начинают. */
export const deskScreens = (passages: P[]): string[] => passages.filter(p => isScreen(p) && !isEvent(p) && p.tags.includes('sg-stay') && /<<sg-got\b/.test(p.text)).map(p => p.name);
