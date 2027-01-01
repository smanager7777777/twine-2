// Конструктор СИГНАЛЫ (КН-11): окно «Прогнать главу» — программа сама проходит главу на терминале и телефоне рядом и показывает, где
// остановилось; щелчок — к месту. Как она это делает — run-driver.ts. В файл истории и в сеть игры ничего не попадает.

import * as React from 'react';
import {publishStoryWithFormat} from '../../src/util/publish';
import {Story} from '../../src/store/stories';
import {formatWithNameAndVersion, loadFormatProperties, useStoryFormatsContext} from '../../src/store/story-formats';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {ChapterRun, clock as clockWords, RunAct, runChapters, RunLight, RunStart, slowOf} from '../../src/util/signaly/signaly-app-run';
import {bridge} from './bridge';
import {useDict} from './dict';
import {screenHeight, screenWidth} from './live-screen';
import {normName} from './model/phone-side';
import {homeOf} from './model/home';
import {emptySetup} from './model/satisfy';
import {isEvent, isScreen} from './model/story-file';
import {tryStory} from './model/try-story';
import {isLost} from './model/unfinished';
import type {Place, UseIndex} from './model/uses';
import {wireNames} from './model/wire';
import {RunClock} from './run-clock';
import {ChapterDriver, runFindings, RunLine, RunStop} from './run-driver';
import {closePhone, headScript, preparePhone, TryCamera, TryNet, tryUrl} from './try-net';
import {load, phoneHeight, phoneWidth, terminalCode} from './try-panel';

/* eslint-disable @typescript-eslint/no-explicit-any */

type Phase = 'done' | 'idle' | 'play' | 'stop' | 'wait';

/** Итог прошлого прогона: сходили к месту и вернулись — он на экране. */
let memory: {acc?: string; chapter?: number; done?: string; findings: RunStop[]; lights?: RunLight[]; speed: number; stay: boolean; stops: RunStop[]} = {findings: [], speed: 60, stay: true, stops: []};
let slots = 0;

const speeds = [
	{label: 'спокойно: час игры — 2 минуты', value: 30},
	{label: 'быстро: час игры — минута', value: 60},
	{label: 'очень быстро: час игры — полминуты', value: 120}
];
const sides: Record<RunLine['who'], string> = {others: 'Игроки', phone: 'Телефон', program: 'Прогон', terminal: 'Терминал'};

const Stops: React.FC<{label: string; onOpen: (place: Place) => void; stops: RunStop[]}> = ({label, onOpen, stops}) => (
	<ul aria-label={label} className="kk-notes">
		{stops.map((s, i) => (
			<li key={i}>
				<button className="kk-note" disabled={!s.place} onClick={() => s.place && onOpen(s.place)} title={s.place && 'Открыть это место'} type="button">
					<b>
						{clockWords(s.at)} · {s.title}
					</b>
					<span>{s.text}</span>
				</button>
			</li>
		))}
	</ul>
);

export const RunView: React.FC<{baseUrl?: string; folder?: string; ix: UseIndex; onOpen: (place: Place) => void; story: Story}> = ({baseUrl, folder, ix, onOpen, story}) => {
	const dict = useDict();
	const {dispatch, formats} = useStoryFormatsContext();
	const {game} = ix;
	const chapters: AppGame[] = Array.isArray(game.chapters) ? game.chapters : [];
	const people: AppGame[] = (Array.isArray(game.accounts) ? game.accounts : []).filter((a: AppGame) => a.id && !a.tester);
	const [chapter, setChapter] = React.useState(Math.min(memory.chapter ?? 1, Math.max(1, chapters.length)));
	const [acc, setAcc] = React.useState(() => (people.some(a => a.id === memory.acc) ? memory.acc! : String(people[0]?.id ?? '')));
	const [speed, setSpeed] = React.useState(memory.speed);
	const [stay, setStay] = React.useState(memory.stay);
	const [phase, setPhase] = React.useState<Phase>('idle');
	const [error, setError] = React.useState('');
	const [findings, setFindings] = React.useState(memory.findings);
	const [lights, setLights] = React.useState(memory.lights ?? []);
	const [stops, setStops] = React.useState(memory.stops);
	const [done, setDone] = React.useState(memory.done ?? '');
	const [log, setLog] = React.useState<RunLine[]>([]);
	const [at, setAt] = React.useState(0);
	const [length, setLength] = React.useState(0);
	const [pages, setPages] = React.useState<{n: number; phone: string; terminal: string}>();
	const [scale, setScale] = React.useState(0.4);
	const [phoneScale, setPhoneScale] = React.useState(0.7);
	const terminal = React.useRef<HTMLIFrameElement>(null);
	const phone = React.useRef<HTMLIFrameElement>(null);
	const holder = React.useRef<HTMLDivElement>(null);
	const side = React.useRef<HTMLDivElement>(null);
	/** Что идёт: остановить всё — и страницы, и сеть, и часы. */
	const live = React.useRef<{driver?: ChapterDriver; end: () => void}>();
	const next = React.useRef<() => void>();
	const options = React.useRef({stay});

	options.current = {stay};
	React.useEffect(() => {
		memory = {acc, chapter, done, findings, lights, speed, stay, stops};
	}, [acc, chapter, done, findings, lights, speed, stay, stops]);

	const finish = () => {
		live.current?.end();
		live.current = undefined;
		next.current = undefined;
		setPages(undefined);
	};

	React.useEffect(() => {
		bridge().mute(true);
		return () => {
			finish();
			bridge().mute(false);
		};
	}, []); // eslint-disable-line
	React.useEffect(() => {
		const el = holder.current!;
		const el2 = side.current!;
		const observer = new ResizeObserver(() => {
			setScale(Math.max(0.1, Math.min(el.clientWidth / screenWidth, el.clientHeight / screenHeight)));
			setPhoneScale(Math.max(0.2, Math.min(el2.clientWidth / phoneWidth, el2.clientHeight / phoneHeight, 1.1)));
		});

		observer.observe(el);
		observer.observe(el2);
		return () => observer.disconnect();
	}, []);

	const person = (id: string) => String(people.find(a => a.id === id)?.name ?? id);

	async function start() {
		finish();
		setPhase('wait');
		setError('');
		setDone('');
		setStops([]);
		setFindings([]);
		setLog([]);
		setAt(0);
		try {
			const loaded = await load(story, folder);
			const properties = await loadFormatProperties(formatWithNameAndVersion(formats, story.storyFormat, story.storyFormatVersion))(dispatch);
			const acts: RunAct[] = [];
			let before: RunStart | undefined;
			let now = 0;
			// Расчёт: восемь виртуальных игроков проходят главу по минутам.
			const run: ChapterRun = runChapters(loaded.logic, loaded.game, {
				chapter,
				onAct: act => now === chapter && acts.push(act),
				onStart: (n, state) => {
					now = n;
					before = state;
				},
				slow: slowOf(loaded.game)
			}).pop()!;

			setFindings(runFindings(run, ix, person, name => isLost(ix, name)));
			setLights(run.light);
			// Предела у главы нет — четыре часа по умолчанию. Ждать их ни к чему: всё случилось — ещё четверть часа, и конец.
			const own = Number(loaded.game.chapters?.[chapter - 1]?.limit) > 0;
			const end = own ? run.length : Math.min(run.length, Math.ceil(Math.max(0, ...acts.map(a => a.at))) + 15);

			setLength(end);

			const clock = new RunClock(speed);
			const heard = new Set<string>();
			const names = wireNames(loaded.game, dict);
			const from = before!.now;
			/** Времена расчёта → времена прогона. */
			const shift = (v: any): any =>
				Array.isArray(v) ? v.map(shift) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, (k === 'at' || k === 'until') && typeof x === 'number' ? clock.now() - 90000 + x - from : shift(x)])) : v;
			const state = Object.fromEntries(
				Object.entries(before!.st)
					.filter(([k, v]) => v !== undefined && !/^(alarm|chapter|countdown|vote|duelreq|speech)$/.test(k))
					.map(([k, v]) => [k, shift(v)])
			);
			const past = {files: Object.fromEntries(before!.phones.map(p => [p.id, p])), state};
			let driver: ChapterDriver | undefined; // eslint-disable-line prefer-const
			const net = new TryNet(
				loaded.game,
				loaded.logic,
				{chapter: chapter - 1, done: 0, past, setup: emptySetup()},
				names,
				() => undefined,
				() => undefined,
				clock,
				(_, way, m) => m.t === 'msg' && m.kind === 'event' && (way === 'from' || driver) && heard.add(normName(String(m.body?.name ?? '')))
			);
			const camera = new TryCamera(() => terminalCode(terminal.current));
			const home = homeOf(story);
			const first = chapter > 1 ? home : (story.passages.find(p => p.id === story.startPassage)?.name ?? home);
			const got = Object.fromEntries(Object.entries(before!.heard).map(([name, n]) => [`event|${name}|`, n]));
			const copy = tryStory(story, {net: {state: net.center.state(), url: tryUrl}, screen: first, setup: {...emptySetup(), chapter: chapter - 1, got}});
			const html = publishStoryWithFormat(copy, properties!.source, {name: 'Конструктор СИГНАЛЫ', version: ''}, {startId: 'kk-try'});
			const base = baseUrl ? `<base href="${baseUrl.replace(/"/g, '&quot;')}">` : '';
			const slot = `kkr${++slots}`;
			const trouble = (who: string) => (text: string) => {
				const screen = String((terminal.current?.contentWindow as any)?.SugarCube?.State?.passage ?? '');

				who === 'terminal' && driver?.error(screen, text);
			};

			await preparePhone(slot, loaded.data, acc, net);
			live.current = {
				end: () => {
					driver?.stop();
					net.stop();
					camera.close();
					closePhone(slot);
				}
			};
			setPages({
				n: slots,
				phone: loaded.player.replace('<head>', m => `${m}${headScript(net.page('phone', camera.open), slot)}`),
				terminal: html.replace(/<head[^>]*>/i, m => `${m}${base}${headScript(net.page('terminal', undefined, trouble('terminal')))}`)
			});

			const mine = live.current;
			// Обе страницы на связи: терминал включён, телефон вошёл.
			for (let i = 0; i < 400 && live.current === mine && !(net.terminalOn && net.phoneOn); i++) {
				(terminal.current?.contentDocument?.getElementById('sg-start') as HTMLElement | null)?.click();
				await new Promise(r => setTimeout(r, 100));
			}
			if (live.current !== mine) {
				return;
			}
			if (!net.terminalOn || !net.phoneOn) {
				throw new Error(net.terminalOn ? 'телефон не вышел на связь' : 'терминал не вышел на связь');
			}
			await new Promise(r => setTimeout(r, 700));
			heard.clear();
			driver = new ChapterDriver({
				acc,
				acts,
				clock,
				dict,
				heard,
				home,
				ix,
				length: end,
				net,
				onLine: line => setLog(old => [line, ...old].slice(0, 300)),
				onMinute: m => setAt(Math.min(end, Math.floor(m))),
				onStop: stop => {
					setStops(old => [...old, stop]);
					if (!options.current.stay) {
						return Promise.resolve();
					}
					setPhase('stop');
					return new Promise(resolve => {
						next.current = () => {
							next.current = undefined;
							setPhase('play');
							resolve();
						};
					});
				},
				passages: story.passages,
				person,
				phone: () => phone.current?.contentWindow,
				terminal: () => terminal.current?.contentWindow
			});
			mine.driver = driver;
			setPhase('play');
			await driver.play();
			if (live.current === mine) {
				setDone(`Глава пройдена: ${clockWords(end)} игры.`);
				setPhase('done');
			}
		} catch (e) {
			finish();
			setPhase('idle');
			setError(`Прогон не начался: ${(e as Error).message}`);
		}
	}

	const running = phase === 'play' || phase === 'stop' || phase === 'wait';
	const [paused, setPaused] = React.useState(false);
	const last = stops[stops.length - 1];

	return (
		<main className="kk-run" data-phase={phase} data-testid="run">
			<div className="kk-run-head">
				<h1>Прогнать главу</h1>
				<select aria-label="Глава прогона" className="kk-input" disabled={running} onChange={e => setChapter(Number(e.target.value))} value={chapter}>
					{chapters.map((c, i) => (
						<option key={i} value={i + 1}>
							{/^глава/i.test(c.name ?? '') ? c.name : `${i + 1}. ${c.name ?? ''}`}
						</option>
					))}
				</select>
				<label>
					Телефон{' '}
					<select aria-label="Чей телефон" className="kk-input" disabled={running} onChange={e => setAcc(e.target.value)} value={acc}>
						{people.map(a => (
							<option key={a.id} value={a.id}>
								{[a.num, a.name].filter(Boolean).join(' · ')}
							</option>
						))}
					</select>
				</label>
				<select aria-label="Скорость" className="kk-input" disabled={running} onChange={e => setSpeed(Number(e.target.value))} value={speed}>
					{speeds.map(s => (
						<option key={s.value} value={s.value}>
							{s.label}
						</option>
					))}
				</select>
				<label className="kk-check" title="Снять — прогон дойдёт до конца, а все остановки будут списком">
					<input checked={stay} onChange={e => setStay(e.target.checked)} type="checkbox" /> останавливаться, где не так
				</label>
				{running ? (
					<>
						<button
							className="kk-button"
							disabled={phase !== 'play'}
							onClick={() => {
								live.current?.driver?.pause(!paused);
								setPaused(!paused);
							}}
							type="button"
						>
							{paused ? 'Продолжить' : 'Пауза'}
						</button>
						<button
							className="kk-button"
							onClick={() => {
								finish();
								setPaused(false);
								setPhase('idle');
							}}
							type="button"
						>
							Закончить
						</button>
					</>
				) : (
					<button className="kk-button kk-main" disabled={!people.length || !chapters.length} onClick={start} type="button">
						▶ Прогнать
					</button>
				)}
				{length > 0 && (running || phase === 'done') && (
					<span className="kk-run-clock" data-testid="run-clock">
						<progress max={length} value={at} /> {clockWords(at)} из {clockWords(length)}
					</span>
				)}
			</div>
			{phase === 'stop' && last && (
				<div className="kk-banner kk-warn" data-testid="run-stop">
					<b>
						Остановилось на {clockWords(last.at)}: {last.title}
					</b>{' '}
					— {last.text}{' '}
					{last.place && (
						<button className="kk-button kk-main" onClick={() => onOpen(last.place!)} type="button">
							Открыть это место
						</button>
					)}{' '}
					<button className="kk-button" onClick={() => next.current?.()} title="Сделать это за игроков и идти дальше" type="button">
						Дальше
					</button>
				</div>
			)}
			{error && <p className="kk-notice">{error}</p>}
			<div className="kk-run-pages">
				<div className="kk-live" ref={holder}>
					<div className="kk-live-screen" style={{height: screenHeight * scale, width: screenWidth * scale}}>
						{pages ? (
							<iframe
								allow="autoplay *"
								key={`t${pages.n}`}
								ref={terminal}
								srcDoc={pages.terminal}
								style={{height: screenHeight, transform: `scale(${scale})`, width: screenWidth}}
								title="Терминал прогона"
							/>
						) : (
							<div className="kk-live-wait">{phase === 'wait' ? 'Считаю главу и включаю терминал с телефоном…' : 'Здесь будет терминал: программа сама откроет его экраны и сделает на них то, что делают игроки.'}</div>
						)}
					</div>
				</div>
				<div className="kk-phone" ref={side}>
					<div className="kk-phone-screen" style={{height: phoneHeight * phoneScale, width: phoneWidth * phoneScale}}>
						{pages ? (
							<iframe
								allow="autoplay *; camera *; microphone *"
								key={`p${pages.n}`}
								ref={phone}
								srcDoc={pages.phone}
								style={{height: phoneHeight, transform: `scale(${phoneScale})`, width: phoneWidth}}
								title="Телефон прогона"
							/>
						) : (
							<p className="kk-empty kk-pad">Здесь — телефон: читает файлы и делает задания сам.</p>
						)}
					</div>
				</div>
			</div>
			<div className="kk-run-below">
				<section aria-label="Где остановилось">
					<h3>Где остановилось {stops.length > 0 && <span className="kk-count">{stops.length}</span>}</h3>
					{done && !stops.length && !findings.length && <p className="kk-good">✓ {done} Остановок нет: всё пришло, открылось и сработало.</p>}
					{done && (stops.length > 0 || findings.length > 0) && <p>{done}</p>}
					{!done && !stops.length && !findings.length && (
						<p className="kk-empty">{running ? 'Пока нигде.' : 'Телефон и терминал — настоящие, часы идут быстрее. Остальных игроков программа изображает сама; мини-игры и вопросы проходит без ошибок.'}</p>
					)}
					<Stops label="Остановки" onOpen={onOpen} stops={stops} />
					{findings.length > 0 && (
						<>
							<h3>По расчёту до конца главы не случится</h3>
							<Stops label="По расчёту" onOpen={onOpen} stops={findings} />
						</>
					)}
					{lights.length > 0 && (
						<>
							<h3>Свет по ходу главы</h3>
							<ol aria-label="Свет по ходу главы" className="kk-log">
								{lights.map((x, i) => (
									<li key={i}>
										<time>{clockWords(x.at)}</time> {x.flash ? `короткое событие «${x.title}»` : x.title}
									</li>
								))}
							</ol>
							<p className="kk-empty">Это центр игры сообщит программе «Свет»; чем светить, настроено в ней.</p>
						</>
					)}
				</section>
				<section aria-label="Что происходит" className="kk-try-log">
					<h3>Что происходит</h3>
					<ol className="kk-log">
						{log.map(l => (
							<li key={l.id}>
								<time>{clockWords(l.at)}</time> <b>{sides[l.who]}</b> {l.text}
							</li>
						))}
					</ol>
				</section>
			</div>
		</main>
	);
};
