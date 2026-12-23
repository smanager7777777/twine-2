// «Twine СИГНАЛЫ 2»: окно «Карта занятости» (экспресс Т24; 06, 434, 888; Т74-24 а, Т74-30 а). «Прогнать главу»: виртуальные игроки
// проходят её по минутам за секунду; ниже — что не дошло, где пусто, у кого накопилось, и таблица «персонаж × 15 минут».
// История не меняется. Модель — util/signaly/signaly-app-run.ts, правила — логика самого приложения.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story} from '../../store/stories';
import {AppGame, hasAppData, storyToGame} from '../../util/signaly/signaly-app';
import {busyMap, ChapterRun, clock, runChapters, runDefaults, RunEvent, RunPerson} from '../../util/signaly/signaly-app-run';
import {ChoiceField} from '../signaly-appearance/signaly-appearance-fields';
import {NumField} from '../signaly-app/signaly-app-fields';
import {loadAppLogic} from './signaly-app-logic';
import '../signaly-appearance/signaly-appearance.css';
import '../signaly-kinds/signaly-kinds.css';
import '../signaly-sounds/signaly-sounds.css';
import '../signaly-check/signaly-check.css';
import './signaly-busy.css';

export interface SignalyBusyWindowProps {
	onClose: () => void;
	story: Story;
}

/** Таблица для Excel: строки через табуляцию. */
export function mapText(run: ChapterRun, name: (acc: string) => string, eventsTitle: string): string {
	const map = busyMap(run);
	const cell = (x: string[]) => x.join('; ').replace(/[\t\n"]/g, ' ');

	return [
		['', ...map.times],
		...map.rows.map(r => [name(r.acc), ...r.cells.map(c => cell([...(c.busy ? [String(c.busy)] : []), ...c.items.map(i => i.title)]))]),
		[eventsTitle, ...map.events.map(cell)]
	]
		.map(line => line.join('\t'))
		.join('\n');
}

export const SignalyBusyWindow: React.FC<SignalyBusyWindowProps> = ({onClose, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.busy.${key}`, options);
	const game = React.useMemo<AppGame>(() => storyToGame(story.passages).game, [story.passages]);
	const empty = !hasAppData(story.passages) || !(game.accounts ?? []).length;
	const chapters: AppGame[] = Array.isArray(game.chapters) && game.chapters.length ? game.chapters : [{name: ''}];
	const [chapter, setChapter] = React.useState(1);
	const [opts, setOpts] = React.useState(runDefaults);
	const [run, setRun] = React.useState<ChapterRun>();
	const [error, setError] = React.useState('');
	const [busy, setBusy] = React.useState(false);
	const [copied, setCopied] = React.useState(false);
	const people = new Map<string, string>((game.accounts ?? []).map((a: AppGame) => [String(a.id), String(a.name || a.profession || a.num || a.id)]));
	const name = (acc: string) => people.get(acc) ?? acc;
	const names = (list: string[]) => list.map(name).join(', ');

	async function start() {
		setBusy(true);
		setError('');
		setCopied(false);
		try {
			const logic = await loadAppLogic();

			setRun(runChapters(logic, game, {...opts, chapter}).pop());
		} catch (e) {
			setRun(undefined);
			setError(String((e as Error).message ?? e));
		}
		setBusy(false);
	}

	const num = (key: keyof typeof runDefaults, min: number, hint?: string) => (
		<NumField hint={hint} label={l(key)} min={min} onChange={v => setOpts({...opts, [key]: Math.max(min, v)})} value={opts[key]} />
	);
	const map = run && busyMap(run);

	return (
		<div aria-label={l('title')} aria-modal="true" className="signaly-appearance-window signaly-busy-window" role="dialog">
			<header className="signaly-appearance-header">
				<h2>
					{l('title')} — {story.name}
				</h2>
				{run && (
					<button
						className="signaly-button"
						onClick={() => navigator.clipboard.writeText(mapText(run, name, l('eventsRow'))).then(() => setCopied(true), e => setError(String(e)))}
						type="button"
					>
						{copied ? l('copied') : l('copy')}
					</button>
				)}
				<button className="signaly-button" onClick={onClose} type="button">
					{t('common.close')}
				</button>
			</header>
			<div className="signaly-busy-body">
				<div className="signaly-busy-side">
					<p className="signaly-field-hint">{l('intro')}</p>
					<ChoiceField
						label={l('chapter')}
						onChange={v => setChapter(Number(v))}
						options={chapters.map((c, i) => ({label: `${i + 1}. ${c.name || l('chapterN', {n: i + 1})}`, value: String(i + 1)}))}
						value={String(chapter)}
					/>
					{num('taskMin', 1, l('taskMinHint'))}
					{num('readSpeed', 100, l('readSpeedHint'))}
					{num('findEvery', 0, l('findEveryHint'))}
					{num('length', 15, l('lengthHint'))}
					<button className="signaly-button primary" disabled={empty || busy} onClick={start} type="button">
						{l('run', {n: chapter})}
					</button>
					{empty && <div className="signaly-notice">{l('empty')}</div>}
					{error && <div className="signaly-notice">{l('error', {error})}</div>}
				</div>
				<div className="signaly-busy-main">
					{!run && !error && <p className="signaly-field-hint">{l('notYet')}</p>}
					{run && map && (
						<>
							<h3>{l('reportHead', {name: run.name || l('chapterN', {n: run.chapter}), time: clock(run.length)})}</h3>
							<RunReport name={name} names={names} run={run} />
							<h3>{l('mapHead')}</h3>
							<p className="signaly-field-hint">{l('mapHint')}</p>
							<div className="signaly-busy-map">
								<table>
									<thead>
										<tr>
											<th />
											{map.times.map(x => (
												<th key={x}>{x}</th>
											))}
										</tr>
									</thead>
									<tbody>
										{map.rows.map(r => (
											<tr key={r.acc}>
												<th>
													{name(r.acc)}
													<br />
													<small>{l('minutes', {n: run.people.find(p => p.acc === r.acc)?.busy ?? 0})}</small>
												</th>
												{r.cells.map((c, i) => (
													<td className={c.busy >= 12 ? 'full' : c.busy > 0 ? 'part' : ''} key={i} title={c.items.map(x => x.title).join('\n')}>
														{c.busy > 0 && <small>{l('minutes', {n: c.busy})}</small>}
														{c.items.map((x, k) => (
															<div className={x.kind} key={k}>
																{l(`kinds.${x.kind}`)} {x.title}
															</div>
														))}
													</td>
												))}
											</tr>
										))}
										<tr>
											<th>{l('eventsRow')}</th>
											{map.events.map((list, i) => (
												<td key={i} title={list.join('\n')}>
													{list.map((x, k) => (
														<div key={k}>{x}</div>
													))}
												</td>
											))}
										</tr>
									</tbody>
								</table>
							</div>
						</>
					)}
				</div>
			</div>
		</div>
	);
};

const RunReport: React.FC<{name: (acc: string) => string; names: (list: string[]) => string; run: ChapterRun}> = ({name, names, run}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.busy.${key}`, options);
	const errors: string[] = [
		...run.lost.map(x => (x.who.length ? l('lost', {title: x.title, who: names(x.who)}) : l('lostAll', {title: x.title}))),
		...run.undone.map(x => l(`undone.${x.why}`, {title: x.title}))
	];
	const span = ([a, b]: [number, number]) => `${clock(a)}–${clock(b)}`;
	const warns: string[] = [
		...run.late.map(x => l(`late.${x.kind}`, {title: x.title, time: clock(x.at)})),
		...run.stubs.map(title => l('stub', {title})),
		...run.people.filter((p: RunPerson) => p.empty.length).map((p: RunPerson) => l('emptyWindows', {who: name(p.acc), list: p.empty.map(span).join(', ')})),
		...run.people.filter((p: RunPerson) => p.queue.min > 30).map((p: RunPerson) => l('queue', {who: name(p.acc), min: p.queue.min, time: clock(p.queue.at)})),
		...run.people.filter((p: RunPerson) => p.left.length).map((p: RunPerson) => l('left', {who: name(p.acc), list: p.left.join(', ')}))
	];
	const minutes = run.people.map(p => p.busy);
	const free = run.people.filter(p => p.busy > 0 && p.freeAt >= 0);
	const idle = run.people.filter(p => !p.busy && p.freeAt >= 0);
	const notes: string[] = [
		l('even', {min: Math.min(...minutes), max: Math.max(...minutes)}),
		...(free.length ? [l('free', {list: free.map(p => `${name(p.acc)} — ${clock(p.freeAt)}`).join(', ')})] : []),
		...(idle.length ? [l('nothing', {list: names(idle.map(p => p.acc))})] : []),
		...(run.outer.length ? [l('outer', {list: run.outer.join(', ')})] : []),
		...(run.codesLeft.length ? [l('codesLeft', {list: run.codesLeft.join(', ')})] : []),
		...(run.events.length ? [l('events', {list: run.events.map((e: RunEvent) => `${clock(e.at)} ${e.title}`).join('; ')})] : []),
		...(run.skipped.length ? [l('skipped', {list: run.skipped.join(', ')})] : [])
	];
	const part = (list: string[], className: string) => list.map((x, i) => <li className={className} key={`${className}${i}`}>{x}</li>);

	return (
		<ul className="signaly-busy-report">
			{!errors.length && <li className="signaly-check-ok">{l('allDone')}</li>}
			{part(errors, 'signaly-check-error')}
			{part(warns, 'signaly-check-warn')}
			{part(notes, '')}
		</ul>
	);
};
