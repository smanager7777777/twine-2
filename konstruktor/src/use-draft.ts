// Конструктор СИГНАЛЫ (КН-07): большие общие записи — «Приложение» (задания, правила…) и «Коды» — правятся целиком, а
// весят сотни килобайт. Поэтому буквы ложатся в черновик в памяти, а в историю он уходит через треть секунды тишины.

import * as React from 'react';
import {Passage, Story, updateStory, useStoriesContext} from '../../src/store/stories';
import {AppGame, appSettingsColor, appSettingsName, appSettingsTag, codesPassageOf, readSettings, settingsPassageOf, writeSettings} from '../../src/util/signaly/signaly-app';
import {newSettings} from '../../src/util/signaly/signaly-app-model';
import {CodeTable, codesHeader, codesPassageName, codesTag, readCodes, writeCodes} from '../../src/util/signaly/signaly-codes';
import {freeSpot} from '../../src/util/signaly/signaly-keys';
import {bridge} from './bridge';
import type {Service} from './model/services';
import {writeService} from './model/services';

const quiet = 350;

export interface Draft<T> {
	value: T;
	set: (next: T) => void;
	/** Записать недописанное сейчас. */
	flush: () => void;
	/** Недописанное выбросить; false — нечего. */
	cancel: () => boolean;
}

function useDraft<T>(text: string | undefined, read: (text: string | undefined) => T, write: (value: T) => string | undefined): Draft<T> {
	const [value, setValue] = React.useState<T>(() => read(text));
	const known = React.useRef(text);
	const pending = React.useRef<{value: T}>();
	const timer = React.useRef<ReturnType<typeof setTimeout>>();
	const latest = React.useRef(write);

	latest.current = write;

	const flush = React.useCallback(() => {
		clearTimeout(timer.current);
		if (pending.current) {
			const {value: next} = pending.current;

			pending.current = undefined;
			known.current = latest.current(next) ?? known.current;
		}
	}, []);

	// Историю поменяли не отсюда (отмена, другое окно) — берём новое.
	React.useEffect(() => {
		if (text !== known.current) {
			clearTimeout(timer.current);
			pending.current = undefined;
			known.current = text;
			setValue(read(text));
		}
	}, [text]); // eslint-disable-line
	React.useEffect(() => flush, [flush]);

	return {
		cancel() {
			const had = !!pending.current;

			clearTimeout(timer.current);
			pending.current = undefined;
			if (had) {
				setValue(read(known.current));
			}
			return had;
		},
		flush,
		set(next) {
			setValue(next);
			pending.current = {value: next};
			bridge().dirty(true);
			clearTimeout(timer.current);
			timer.current = setTimeout(flush, quiet);
		},
		value
	};
}

/** Общие настройки приложения: задания, правила, мини-игры… — всё, что в «Приложении», кроме файлов и кодов. */
export function useSettingsDraft(story: Story): Draft<AppGame> {
	const {dispatch} = useStoriesContext();
	const passage = settingsPassageOf(story.passages);

	return useDraft<AppGame>(
		passage?.text,
		text => (text === undefined ? newSettings(story.name) : readSettings(text).game),
		game => {
			const text = writeSettings(game);

			if (passage) {
				if (text !== passage.text) {
					dispatch({passageId: passage.id, props: {text}, storyId: story.id, type: 'updatePassage'});
				}
			} else {
				dispatch({
					props: {
						name: story.passages.some(p => p.name === appSettingsName) ? `${appSettingsName} (пакет)` : appSettingsName,
						story: story.id,
						tags: [appSettingsTag],
						text,
						...freeSpot(story.passages)
					},
					storyId: story.id,
					type: 'createPassage'
				});
				dispatch({props: {tagColors: {...story.tagColors, [appSettingsTag]: story.tagColors[appSettingsTag] ?? appSettingsColor}}, storyId: story.id, type: 'updateStory'});
			}
			return text;
		}
	);
}

/** Таблица «Коды»: QR-коды, персонажи, тексты ошибок. */
export function useCodesDraft(story: Story): Draft<CodeTable> {
	const {dispatch} = useStoriesContext();
	const passage = codesPassageOf(story.passages);

	return useDraft<CodeTable>(
		passage?.text,
		text => readCodes(text ?? ''),
		table => {
			const text = writeCodes(passage?.text ?? codesHeader, table);

			if (passage) {
				if (text !== passage.text) {
					dispatch({passageId: passage.id, props: {text}, storyId: story.id, type: 'updatePassage'});
				}
			} else {
				dispatch({
					props: {name: codesPassageName, story: story.id, tags: [codesTag], text, ...freeSpot(story.passages)},
					storyId: story.id,
					type: 'createPassage'
				});
			}
			return text;
		}
	);
}

/** Текст одного файла телефона. На каждый файл — своя форма (key), черновик между файлами не переходит. */
export function usePassageDraft(story: Story, passage: Passage): Draft<string> {
	const {dispatch} = useStoriesContext();

	return useDraft<string>(
		passage.text,
		text => text ?? '',
		text => {
			if (text !== passage.text) {
				dispatch({passageId: passage.id, props: {text}, storyId: story.id, type: 'updatePassage'});
			}
			return text;
		}
	);
}

/**
 * Общий список терминала: музыка, радио, объявления, строка событий. renamed — что ещё поменять в истории вместе с ним: по
 * прежнему и новому значению отдаёт правку для остальных экранов.
 */
export function useServiceDraft<T>(story: Story, service: Service<T>, renamed?: (was: T, now: T) => ((text: string, tags: string[]) => string) | undefined): Draft<T> {
	const {dispatch} = useStoriesContext();
	const passage = story.passages.find(p => p.tags.includes(service.tag)) ?? story.passages.find(p => p.name === service.name);

	return useDraft<T>(
		passage?.text,
		text => service.read(text ?? ''),
		value => {
			const text = writeService(service, passage?.text ?? '', value);
			const fix = passage && renamed?.(service.read(passage.text), value);

			if (!passage) {
				dispatch({
					props: {name: service.name, story: story.id, tags: [service.tag], text, ...freeSpot(story.passages)},
					storyId: story.id,
					type: 'createPassage'
				});
			} else if (text !== passage.text) {
				dispatch({passageId: passage.id, props: {text}, storyId: story.id, type: 'updatePassage'});
			}
			if (fix) {
				story.passages.forEach(p => {
					const next = p === passage ? p.text : fix(p.text, p.tags);

					if (next !== p.text) {
						dispatch({passageId: p.id, props: {text: next}, storyId: story.id, type: 'updatePassage'});
					}
				});
			}
			return text;
		}
	);
}

/** Стили истории целиком: их правит окно «Оформление». */
export function useStylesDraft(story: Story): Draft<string> {
	const {dispatch, stories} = useStoriesContext();

	return useDraft<string>(
		story.stylesheet,
		text => text ?? '',
		text => {
			if (text !== story.stylesheet) {
				dispatch(updateStory(stories, story, {stylesheet: text}));
			}
			return text;
		}
	);
}
