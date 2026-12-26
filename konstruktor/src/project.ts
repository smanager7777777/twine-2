// Конструктор СИГНАЛЫ: открытая история — чтение, автосохранение, отмена правок.
// Одна история — один файл .twee: правка через секунду уже в файле. Перед открытием и раз в 20 минут
// прежний вид файла ложится в папку «Копии».

import * as React from 'react';
import {Story, StoriesDispatch} from '../../src/store/stories';
import {storyFromTwee} from '../../src/util/twee';
import {engineVersionIn, withEngine} from '../../src/util/signaly/signaly-appearance';
import {signalyEngineVersion} from '../../src/util/signaly/signaly-engine';
import {bridge, StoryOnDisk} from './bridge';
import {OutPassage, readTwee, writeTwee} from './model/story-file';

export type SaveState = 'saved' | 'waiting' | 'conflict' | 'error';

interface OpenFile extends StoryOnDisk {
	/** Пассаж → как он назывался в файле: переименованный остаётся на своём месте. */
	names: Map<string, string>;
}

/** Текст файла из истории: нетронутые экраны — буква в букву. */
export function storyText(file: Pick<OpenFile, 'names' | 'text'>, story: Story) {
	const tagged = (tag: string) => readTwee(file.text).passages.filter(p => p.tags.includes(tag) && !p.tags.includes(tag === 'script' ? 'stylesheet' : 'script'));
	const extra: Record<string, string> = {};

	// Скрипт и стили могут лежать в нескольких пассажах — программа держит их одним куском.
	([['script', story.script], ['stylesheet', story.stylesheet]] as const).forEach(([tag, text]) => {
		const list = tagged(tag);

		if (list.map(p => p.text).join('\n').trim() !== text.trim()) {
			list.forEach((p, i) => (extra[p.name] = i ? '' : text));
		}
	});

	const start = story.passages.find(p => p.id === story.startPassage);
	const data = readTwee(file.text).passages.find(p => p.name === 'StoryData');

	if (data && start) {
		try {
			const json = JSON.parse(data.text);

			if (json.start !== start.name) {
				extra.StoryData = JSON.stringify({...json, start: start.name}, null, 2);
			}
		} catch {
			// Данные истории не читаются — оставляем как есть.
		}
	}

	const out: Array<OutPassage & {was?: string}> = story.passages.map(p => ({...p, was: file.names.get(p.id)}));

	return writeTwee(file.text, out, extra);
}

export interface Project {
	path: string;
	story: Story | undefined;
	state: SaveState;
	savedAt: Date | undefined;
	error: string;
	/** Что сделано при открытии: движок обновлён и т. п. */
	note: string;
	open: (path?: string) => Promise<void>;
	saveNow: () => void;
	saveAs: () => Promise<void>;
	/** Файл поменяла другая программа: записать моё или открыть заново. */
	resolve: (mine: boolean) => void;
	undo: (() => void) | undefined;
	redo: (() => void) | undefined;
}

type Snapshot = Pick<Story, 'passages' | 'script' | 'stylesheet' | 'startPassage'>;
const snap = ({passages, script, startPassage, stylesheet}: Story): Snapshot => ({passages, script, startPassage, stylesheet});

/** Поменялся один экран на пару букв — человек печатает. */
function isTyping(before: Snapshot, after: Snapshot) {
	if (before.passages.length !== after.passages.length || before.script !== after.script || before.stylesheet !== after.stylesheet) {
		return false;
	}

	const changed = after.passages.filter((p, i) => p !== before.passages[i]);
	const old = changed.length === 1 && before.passages.find(p => p.id === changed[0].id);

	return !!old && old.name === changed[0].name && Math.abs(old.text.length - changed[0].text.length) <= 3;
}

export function useProject(stories: Story[], dispatch: StoriesDispatch): Project {
	const story = stories[0];
	const file = React.useRef<OpenFile>();
	const [path, setPath] = React.useState('');
	const [state, setState] = React.useState<SaveState>('saved');
	const [savedAt, setSavedAt] = React.useState<Date>();
	const [error, setError] = React.useState('');
	const [note, setNote] = React.useState('');
	const latest = React.useRef(story);
	const busy = React.useRef(false);
	/** Пока писали, попросили записать ещё раз. */
	const again = React.useRef(false);
	const writeRef = React.useRef<() => Promise<void>>();

	latest.current = story;

	/* ----- Запись ----- */

	const write = React.useCallback(async (force = false) => {
		const now = latest.current;
		const f = file.current;

		if (!now || !f) {
			return;
		}
		if (busy.current) {
			again.current = true;
			return;
		}
		busy.current = true;
		try {
			const text = storyText(f, now);

			if (text !== f.text || force) {
				const result = await bridge().save(f.path, text, f.hash, force);

				if (result.changed) {
					setState('conflict');
					return;
				}
				// Имена — уже новые: следующий раз сравниваем с тем, что в файле.
				file.current = {...f, hash: result.hash!, names: new Map(now.passages.map(p => [p.id, p.name])), text};
				setSavedAt(new Date());
			}
			setError('');
			if (latest.current === now) {
				setState('saved');
				bridge().dirty(false);
			} else {
				// Пока писали, история поменялась — следующая запись придёт по своему таймеру.
				setState('waiting');
			}
		} catch (e) {
			setError(`Не записалось: ${(e as Error).message}. Пробую снова; можно «Файл → Сохранить как…».`);
			setState('error');
		} finally {
			busy.current = false;
			if (again.current) {
				again.current = false;
				writeRef.current?.();
			}
		}
	}, []);

	writeRef.current = write;
	React.useEffect(() => {
		if (!story || !file.current || state === 'conflict') {
			return;
		}
		bridge().dirty(true);
		setState(s => (s === 'conflict' ? s : 'waiting'));

		const timer = setTimeout(() => write(), 900);

		return () => clearTimeout(timer);
	}, [story, write]); // eslint-disable-line

	// Не записалось (файл занят, диск отключён) — пробуем снова сами.
	React.useEffect(() => {
		if (state !== 'error') {
			return;
		}

		const timer = setInterval(() => write(), 4000);

		return () => clearInterval(timer);
	}, [state, write]);

	React.useEffect(() => {
		const timer = setInterval(() => file.current && bridge().copy(file.current.path, file.current.text), 20 * 60 * 1000);

		return () => clearInterval(timer);
	}, []);

	/* ----- Отмена: снимок всей истории до каждой правки ----- */

	const past = React.useRef<Snapshot[]>([]);
	const future = React.useRef<Snapshot[]>([]);
	const last = React.useRef<{at: number; snapshot?: Snapshot; skip: boolean}>({at: 0, skip: true});
	const [, redraw] = React.useState(0);

	React.useEffect(() => {
		if (!story) {
			return;
		}

		const l = last.current;
		const now = Date.now();

		if (l.skip || !l.snapshot) {
			l.skip = false;
		} else if (l.snapshot.passages !== story.passages || l.snapshot.script !== story.script || l.snapshot.stylesheet !== story.stylesheet) {
			// Набор текста подряд — одна правка; остальное — каждое отдельно.
			if (now - l.at > 900 || !isTyping(l.snapshot, story)) {
				past.current = [...past.current.slice(-99), l.snapshot];
			}
			future.current = [];
			l.at = now;
			redraw(n => n + 1);
		}
		l.snapshot = snap(story);
	}, [story]);

	const travel = (from: React.MutableRefObject<Snapshot[]>, to: React.MutableRefObject<Snapshot[]>) => () => {
		const target = from.current[from.current.length - 1];

		if (!target || !story) {
			return;
		}
		from.current = from.current.slice(0, -1);
		to.current = [...to.current, snap(story)];
		last.current = {at: 0, skip: true, snapshot: target};
		dispatch({props: target, storyId: story.id, type: 'updateStory'});
		redraw(n => n + 1);
	};

	/* ----- Открыть ----- */

	const load = React.useCallback(
		(disk: StoryOnDisk) => {
			const made = storyFromTwee(disk.text);
			const version = engineVersionIn(made.script);

			file.current = {...disk, names: new Map(made.passages.map(p => [p.id, p.name]))};
			past.current = [];
			future.current = [];
			last.current = {at: 0, skip: true};
			setPath(disk.path);
			setError('');
			setState('saved');
			setSavedAt(undefined);
			setNote('');
			if (version < signalyEngineVersion) {
				made.script = withEngine(made.script);
				setNote(`Движок истории обновлён: ${version || 'не было'} → ${signalyEngineVersion}.`);
			} else if (version > signalyEngineVersion) {
				setNote(`История сделана в более новой программе (движок ${version}, здесь ${signalyEngineVersion}). Скачайте свежий конструктор.`);
			}
			dispatch({state: [made], type: 'init'});
		},
		[dispatch]
	);
	const open = React.useCallback(
		async (which?: string) => {
			if (file.current && latest.current) {
				await write();
			}
			try {
				const disk = await bridge().open(which);

				if (disk) {
					load(disk);
				}
			} catch (e) {
				setError(`Не открылось: ${(e as Error).message}`);
			}
		},
		[load, write]
	);

	return {
		error,
		note,
		open,
		path,
		redo: future.current.length ? travel(future, past) : undefined,
		async resolve(mine) {
			if (mine) {
				setState('waiting');
				await write(true);
			} else if (file.current) {
				await bridge().copy(file.current.path, storyText(file.current, latest.current!));

				const disk = await bridge().open(file.current.path);

				if (disk) {
					load(disk);
				}
			}
		},
		async saveAs() {
			if (file.current && latest.current) {
				const text = storyText(file.current, latest.current);
				const result = await bridge().saveAs(file.current.path, text);

				if (result) {
					file.current = {...file.current, ...result, names: new Map(latest.current.passages.map(p => [p.id, p.name])), text};
					setPath(result.path);
					setSavedAt(new Date());
					setState('saved');
					bridge().dirty(false);
				}
			}
		},
		saveNow: () => void write(),
		savedAt,
		state,
		story,
		undo: past.current.length ? travel(past, future) : undefined
	};
}
