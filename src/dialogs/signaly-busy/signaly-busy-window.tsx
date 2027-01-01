// «Twine СИГНАЛЫ 2»: окно «Карта занятости» (экспресс Т24; 06, 434, 888; Т74-24 а, Т74-30 а). «Прогнать главу»: виртуальные игроки
// проходят её по минутам за секунду; ниже — что не дошло, где пусто, у кого накопилось, и таблица «персонаж × 15 минут».
// Прогон историю не меняет. Модель — util/signaly/signaly-app-run.ts, правила — логика самого приложения.
// Экспресс Т29: список «Терминал и общие сцены» (signaly-busy-plan.tsx) — единственное, что окно сохраняет; Сверка-2: и «Во сколько раз задания дольше».

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story, useStoriesContext} from '../../store/stories';
import {AppGame, hasAppData, readSettings, settingsPassageOf, storyToGame, writeSettings} from '../../util/signaly/signaly-app';
import {eventHints} from '../../util/signaly/signaly-app-late';
import {busyMap, ChapterRun, clock, planOf, PlanRow, runChapters, runDefaults, RunEvent, RunPerson, screenEvents, slowOf} from '../../util/signaly/signaly-app-run';
import {ChoiceField} from '../signaly-appearance/signaly-appearance-fields';
import {NumField} from '../signaly-app/signaly-app-fields';
import {loadAppLogic} from './signaly-app-logic';
import {SignalyBusyPlan} from './signaly-busy-plan';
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
	const [opts, setOpts] = React.useState(() => ({...runDefaults, slow: slowOf(game)}));
	const [run, setRun] = React.useState<ChapterRun>();
	const [error, setError] = React.useState('');
	const [busy, setBusy] = React.useState(false);
	const [copied, setCopied] = React.useState(false);
	const {dispatch} = useStoriesContext();
	const settings = settingsPassageOf(story.passages);
	const [plan, setPlan] = React.useState<PlanRow[]>(() => planOf(game));
	const [dirty, setDirty] = React.useState(false);
	const events = React.useMemo(() => {
		const own = [...(game.rules ?? []), ...(game.tasks ?? [])].flatMap((x: AppGame) => [x.on === 'event' ? x.event : '', x.openEvent]);

		return [...new Set([...own, ...eventHints(game).map(h => h.name)].filter(Boolean).map(String))].sort();
	}, [game]);

	// Историю поменяли в другом окне — список берётся новый, если здесь его не правили.
	React.useEffect(() => {
		if (!dirty) {
			setPlan(planOf(game));
			setOpts(o => ({...o, slow: slowOf(game)}));
		}
	}, [game]); // eslint-disable-line

	function save() {
		if (settings) {
			dispatch({type: 'updatePassage', storyId: story.id, passageId: settings.id, props: {text: writeSettings({...readSettings(settings.text).game, termPlan: plan, termSlow: opts.slow === runDefaults.slow ? undefined : opts.slow})}});
			setDirty(false);
		}
	}

	function close() {
		if (!dirty || window.confirm(t('signaly.appearance.confirmClose'))) {
			onClose();
		}
	}
	const people = new Map<string, string>((game.accounts ?? []).map((a: AppGame) => [String(a.id), String(a.name || a.profession || a.num || a.id)]));
	const name = (acc: string) => people.get(acc) ?? acc;
	const names = (list: string[]) => list.map(name).join(', ');

	async function start() {
		setBusy(true);
		setError('');
		setCopied(false);
		try {
			const logic = await loadAppLogic();

			setRun(runChapters(logic, {...game, termPlan: plan}, {...opts, chapter}).pop());
		} catch (e) {
			setRun(undefined);
			setError(String((e as Error).message ?? e));
		}
		setBusy(false);
	}

	const num = (key: keyof typeof runDefaults, min: number, hint?: string) => (
		<NumField hint={hint} label={l(key)} min={min} onChange={v => {
				setOpts({...opts, [key]: Math.max(min, v)});
				if (key === 'slow') {
					setDirty(true);
				}
			}} value={opts[key]} />
	);
	const screens = React.useMemo(() => screenEvents(story.passages), [story.passages]);
	const map = run && busyMap(run);
	const person = (acc: string) => run?.people.find(p => p.acc === acc);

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
				{(dirty || plan.length > 0) && (
					<button className="signaly-button primary" disabled={!dirty || !settings} onClick={save} type="button">
						{t('signaly.appearance.save')}
					</button>
				)}
				<button className="signaly-button" onClick={close} type="button">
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
					{num('slow', 1, l('slowHint'))}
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
					{!empty && (
						<SignalyBusyPlan
							chapter={chapter}
							events={events}
							missing={run?.chapter === chapter ? run.outer.filter(name => !plan.some(r => r.event === name)).map(name => ({name, at: run.outerAt[name]})) : []}
							onChange={next => {
								setPlan(next);
								setDirty(true);
							}}
							people={(game.accounts ?? []).map((a: AppGame) => ({id: String(a.id), name: name(String(a.id))}))}
							plan={plan}
						/>
					)}
					{!run && !error && <p className="signaly-field-hint">{l('notYet')}</p>}
					{run && map && (
						<>
							<h3>{l('reportHead', {name: run.name || l('chapterN', {n: run.chapter}), time: clock(run.length)})}</h3>
							<RunReport name={name} names={names} run={run} screens={screens} />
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
													<small>{l('minutes', {n: person(r.acc)?.busy ?? 0})}</small>
													{(person(r.acc)?.all ?? 0) > (person(r.acc)?.busy ?? 0) && (
														<>
															<br />
															<small>{l('withScenes', {n: person(r.acc)!.all})}</small>
														</>
													)}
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

const RunReport: React.FC<{name: (acc: string) => string; names: (list: string[]) => string; run: ChapterRun; screens: Set<string>}> = ({name, names, run, screens}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.busy.${key}`, options);
	const errors: string[] = [
		...run.lost.map(x => (x.who.length ? l('lost', {title: x.title, who: names(x.who)}) : l('lostAll', {title: x.title}))),
		...run.undone.map(x => l(`undone.${x.why}`, {title: x.title}))
	];
	const span = ([a, b]: [number, number]) => `${clock(a)}–${clock(b)}`;
	const warns: string[] = [
		...(run.planned ? run.outer.filter(event => !screens.has(event)).map(event => l('outerPlan', {event})) : []),
		...run.planLeft.map(row => l('planLeft', {row})),
		...run.late.filter(x => !x.only).map(x => l(`late.${x.kind}`, {title: x.title, time: clock(x.at)})),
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
		...(run.planned && run.outer.some(event => screens.has(event)) ? [l('outerScreens', {list: run.outer.filter(event => screens.has(event)).join(', ')})] : []),
		...(run.outer.length && !run.planned ? [l('outer', {list: run.outer.join(', ')})] : []),
		...(run.late.some(x => x.only) ? [l('byTime', {list: run.late.filter(x => x.only).map(x => `${clock(x.at)} ${x.title}`).join('; ')})] : []),
		...(run.optional.length ? [l('optional', {list: run.optional.join(', ')})] : []),
		...(run.codesLeft.length ? [l('codesLeft', {list: run.codesLeft.join(', ')})] : []),
		...(run.events.length ? [l('events', {list: run.events.map((e: RunEvent) => `${clock(e.at)}${e.to === undefined ? '' : `–${clock(e.to)}`} ${e.title}`).join('; ')})] : []),
		...(run.light.length ? [l('light', {list: run.light.map(x => `${clock(x.at)} ${x.flash ? l('lightFlash', {title: x.title}) : x.title}`).join('; ')})] : []),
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
