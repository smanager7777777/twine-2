// Конструктор СИГНАЛЫ (КН-11): окно «Проверка» — все ошибки и недоделки игры словами; щелчок открывает ту самую деталь. Список —
// один и тот же здесь и в «Собрать игру» (model/build-check.ts).

import * as React from 'react';
import type {MediaKind, TwineElectronWindow} from '../../src/electron/shared';
import {Story} from '../../src/store/stories';
import {CardPage} from './library';
import {BuildCheck, BuildNote, checkGame, filesWords, MissingFile, noteKey} from './model/build-check';
import {notesOf} from './model/take';
import type {Place, UseIndex} from './model/uses';
import type {Project} from './project';

const mediaKinds: MediaKind[] = ['img', 'audio', 'video', 'fonts'];
const twine = () => (window as TwineElectronWindow).twineElectron!;

/** Проверка — сама, как только история перестала меняться. ix — «где используется» этой же истории. */
export function useGameCheck(story: Story, home: string | undefined, ix: UseIndex): {again: () => void; check?: BuildCheck} {
	const [check, setCheck] = React.useState<BuildCheck>();
	const [n, setN] = React.useState(0);

	React.useEffect(() => {
		let cancelled = false;
		const timer = setTimeout(async () => {
			const [media, appFiles] = home ? await Promise.all([Promise.all(mediaKinds.map(k => twine().signalyListMedia(home, k))).then(x => x.flat()), twine().signalyListAppFiles(home)]) : [[], []];

			if (!cancelled) {
				const passages = story.passages.map(p => ({name: p.name, tags: p.tags, text: p.text}));
				const start = story.passages.find(p => p.id === story.startPassage)?.name;

				setCheck(checkGame({passages, script: story.script, start, stylesheet: story.stylesheet}, ix.game, media, appFiles, ix, notesOf(story.passages).fine));
			}
		}, 300);

		return () => {
			cancelled = true;
			clearTimeout(timer);
		};
	}, [home, ix, n, story]);
	return {again: () => setN(n + 1), check};
}

const Row: React.FC<{extra?: React.ReactNode; onOpen: (place: Place) => void; place?: Place; title: string}> = ({children, extra, onOpen, place, title}) => (
	<li className={extra ? 'kk-note-row' : undefined}>
		{place ? (
			<button className="kk-note" onClick={() => onOpen(place)} title="Открыть это место" type="button">
				<b>{title}</b>
				<span>{children}</span>
			</button>
		) : (
			<div className="kk-note">
				<b>{title}</b>
				<span>{children}</span>
			</div>
		)}
		{extra}
	</li>
);

/** Список строк; длинный — с «ещё». */
export const Notes: React.FC<{mark?: {label: string; run: (note: BuildNote) => void}; notes: BuildNote[]; onOpen: (place: Place) => void; step?: number}> = ({mark, notes, onOpen, step = 8}) => {
	const [shown, setShown] = React.useState(step);

	return (
		<ul className="kk-notes">
			{notes.slice(0, shown).map((n, i) => (
				<Row
					extra={
						mark && (
							<button aria-label={`${mark.label}: ${n.title}`} className="kk-link" onClick={() => mark.run(n)} type="button">
								{mark.label}
							</button>
						)
					}
					key={i}
					onOpen={onOpen}
					place={n.place}
					title={n.title}
				>
					{n.text}
				</Row>
			))}
			{shown < notes.length && (
				<li>
					<button className="kk-link" onClick={() => setShown(step < 50 ? notes.length : shown + step)} type="button">
						ещё {notes.length - shown}
					</button>
				</li>
			)}
		</ul>
	);
};

export const FileNotes: React.FC<{files: MissingFile[]; onOpen: (place: Place) => void}> = ({files, onOpen}) => (
	<Notes notes={files.map(f => ({place: f.place, text: f.path.replace(/^media\//, ''), title: f.where || 'Файл'}))} onOpen={onOpen} step={100} />
);

export const fileLine = (files: MissingFile[], home?: string) =>
	`${home ? `Ещё не лежит в папке игры: ${files.length} (${filesWords(files.map(f => f.path))})` : `Папка игры не выбрана — файлов без неё: ${files.length}`}. Собирать это не мешает: на их месте будет тишина или пустая рамка.`;

/** Всё, что нашла проверка. brief — в «Собрать игру»: открыты только ошибки. onFine — отметить «так и задумано» или вернуть. */
export const CheckLists: React.FC<{brief?: boolean; check: BuildCheck; home?: string; onFine?: (note: BuildNote, on: boolean) => void; onOpen: (place: Place) => void}> = ({brief, check, home, onFine, onOpen}) => {
	const {bad, files, fine, look, todo} = check;
	const mark = onFine && {label: 'так и задумано', run: (n: BuildNote) => onFine(n, true)};

	return (
		<>
			<p className={bad.length ? 'kk-notice' : 'kk-good'}>
				{bad.length ? `Мешает: ${bad.length}. Собрать можно и так, но в этих местах игра сработает неправильно.` : '✓ Ошибок нет, можно собирать.'}
			</p>
			{bad.length > 0 && <Notes notes={bad} onOpen={onOpen} step={brief ? 8 : 100} />}
			{todo.length > 0 && (
				<details data-kind="todo" open={!brief}>
					<summary>Не доделано: {todo.length}. Игра не сломается, но задуманное здесь не случится.</summary>
					<Notes mark={mark} notes={todo} onOpen={onOpen} step={brief ? 8 : 100} />
				</details>
			)}
			{look.length > 0 && (
				<details data-kind="look" open={!brief}>
					<summary>Посмотрите: {look.length}. Может быть, так и задумано.</summary>
					<Notes mark={mark} notes={look} onOpen={onOpen} step={brief ? 8 : 100} />
				</details>
			)}
			{files.length > 0 && (
				<details data-kind="files">
					<summary>{fileLine(files, home)}</summary>
					<FileNotes files={files} onOpen={onOpen} />
				</details>
			)}
			{onFine && fine.length > 0 && (
				<details data-kind="fine">
					<summary>Так и задумано: {fine.length}. Вы это видели и оставили.</summary>
					<Notes mark={{label: 'вернуть', run: n => onFine(n, false)}} notes={fine} onOpen={onOpen} step={100} />
				</details>
			)}
		</>
	);
};

export const CheckView: React.FC<{home?: string; ix: UseIndex; onBuild: () => void; onOpen: (place: Place) => void; onRun: () => void; project: Project; story: Story}> = ({home, ix, onBuild, onOpen, onRun, project, story}) => {
	const {again, check} = useGameCheck(story, home, ix);
	const clean = check && !check.bad.length && !check.todo.length && !check.look.length;
	const setFine = (note: BuildNote, on: boolean) => {
		const key = noteKey(note);
		const rest = project.notes.fine.filter(k => k !== key);

		project.setNotes({...project.notes, fine: on ? [...rest, key] : rest});
	};

	return (
		<main className="kk-page" data-testid="check">
			<CardPage note="щелчок по строке открывает это место; поправили — строка пропадёт сама" title="Проверка">
				<section data-testid="check-lists">{check ? <CheckLists check={check} home={home} onFine={setFine} onOpen={onOpen} /> : <p>Проверяю…</p>}</section>
				{clean && <p>{check!.fine.length ? 'Остальное на месте.' : 'Всё на месте: каждый экран, код, файл и событие связаны.'}</p>}
				<p className="kk-empty">Проверка смотрит, всё ли связано. Дойдёт ли игра до конца главы, покажет «Прогнать главу».</p>
				<div className="kk-row">
					<button className="kk-button kk-main" onClick={onRun} type="button">
						Прогнать главу…
					</button>
					<button className="kk-button" onClick={onBuild} type="button">
						Собрать игру…
					</button>
					<button className="kk-button" onClick={again} title="Положили новые файлы в папку игры — проверить ещё раз" type="button">
						Проверить ещё раз
					</button>
				</div>
			</CardPage>
		</main>
	);
};
