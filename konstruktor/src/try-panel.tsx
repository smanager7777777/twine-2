// Конструктор СИГНАЛЫ: «Попробовать» — настоящая игра с этого экрана, без центра сети.
// Слева терминал: всё нажимается, звучит, действия выполняются. Справа — что ушло телефонам, «прислать
// событие с телефона» и сам телефон игрока. Ничего из пробы в файл истории не попадает.

import * as React from 'react';
import {AppPreview} from '../../src/dialogs/signaly-app/signaly-app-preview';
import {Story} from '../../src/store/stories';
import {formatWithNameAndVersion, loadFormatProperties, useStoryFormatsContext} from '../../src/store/story-formats';
import {publishStoryWithFormat} from '../../src/util/publish';
import {appSettingsName, readSettings} from '../../src/util/signaly/signaly-app';
import {codesTag, readCodes} from '../../src/util/signaly/signaly-codes';
import {parseAction} from '../../src/util/signaly/signaly-actions';
import {useDict} from './dict';
import {screenHeight, screenWidth} from './live-screen';
import {actionPhrase} from './model/names';
import {Setup} from './model/satisfy';

const startName = 'Проба конструктора';

/** Своя память вместо общей: проба не трогает автокопию игры и настройки программы. */
const headScript = (sound: boolean) => `<script>(function () {
	['localStorage', 'sessionStorage'].forEach(function (name) {
		var data = {};
		var store = {
			getItem: function (k) { return k in data ? data[k] : null; },
			setItem: function (k, v) { data[k] = String(v); },
			removeItem: function (k) { delete data[k]; },
			clear: function () { data = {}; },
			key: function (i) { return Object.keys(data)[i] || null; }
		};
		Object.defineProperty(store, 'length', {get: function () { return Object.keys(data).length; }});
		Object.defineProperty(window, name, {configurable: true, value: store});
	});
	// Игра просит полный экран — в пробе он не нужен.
	Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
	${sound ? '' : `var play = HTMLMediaElement.prototype.play;
	HTMLMediaElement.prototype.play = function () { this.muted = true; return play.apply(this, arguments); };`}
})();</script>`;

/** История для пробы: первый экран ставит нужные значения и открывает выбранный. */
export function tryStory(story: Story, screen: string, setup: Setup): Story {
	const script = `
setup.kkTry = function () {
	var s = ${JSON.stringify(setup)};
	var v = SugarCube.State.variables;
	var N = window.SgTermNet;
	Object.assign(v, s.vars);
	v.sgNet = v.sgNet || {};
	v.sgNet.got = Object.assign(v.sgNet.got || {}, s.got);
	v.sgVisits = Object.assign(v.sgVisits || {}, s.visits);
	Object.keys(s.marks).forEach(function (list) {
		var key = list.toLowerCase().replace(/ё/g, 'е').replace(/\\s+/g, ' ').trim();
		v.sgMarks = v.sgMarks || {};
		v.sgMarks[key] = {};
		s.marks[list].forEach(function (item) {
			v.sgMarks[key][item.toLowerCase().replace(/ё/g, 'е')] = 1;
		});
	});
	if (s.chapter && N) {
		N.state = N.state || {};
		N.state.chapter = {n: s.chapter};
	}
	if (s.trip && N) {
		N.state = N.state || {};
		N.state.trip = s.trip;
	}
	if (s.chance) {
		setup.signaly.chanceFirst = s.chance;
	}
	if (s.messages) {
		// пришли все сообщения истории, и ни одно ещё не прочли
		setup.signaly.messageRows().forEach(function (r) {
			if (r.on) {
				v.sgNet.got['event|' + String(r.on).toLowerCase().replace(/ё/g, 'е').replace(/\\s+/g, ' ').trim() + '|'] = 1;
			}
		});
	}
};`;
	const first = {...story.passages[0], id: 'kk-try', name: startName, tags: ['nobr'], text: `<<run setup.kkTry()>><<goto ${JSON.stringify(screen)}>>`};

	return {...story, passages: [first, ...story.passages], script: story.script + script, startPassage: 'kk-try'};
}

interface LogRow {
	at: string;
	text: string;
	whom: string;
}

export const TryPanel: React.FC<{
	baseUrl?: string;
	folder?: string;
	onClose: () => void;
	/** Чья это проба: «Замок по порядку» или пусто — весь экран. */
	part: string;
	screen: string;
	setup: Setup;
	story: Story;
}> = ({baseUrl, folder, onClose, part, screen, setup, story}) => {
	const dict = useDict();
	const {dispatch, formats} = useStoryFormatsContext();
	const frame = React.useRef<HTMLIFrameElement>(null);
	const holder = React.useRef<HTMLDivElement>(null);
	const [scale, setScale] = React.useState(0.5);
	const [html, setHtml] = React.useState('');
	const [error, setError] = React.useState('');
	const [log, setLog] = React.useState<LogRow[]>([]);
	const [event, setEvent] = React.useState('');
	const [phone, setPhone] = React.useState(false);
	const [sound, setSound] = React.useState(true);
	const [run, setRun] = React.useState(0);
	const [now, setNow] = React.useState('');
	const game = React.useMemo(() => readSettings(story.passages.find(p => p.name === appSettingsName)?.text ?? '').game, [story]);
	const table = React.useMemo(() => readCodes(story.passages.find(p => p.tags.includes(codesTag))?.text ?? ''), [story]);

	React.useEffect(() => {
		let cancelled = false;

		(async () => {
			try {
				const properties = await loadFormatProperties(formatWithNameAndVersion(formats, story.storyFormat, story.storyFormatVersion))(dispatch);
				const made = tryStory(story, screen, setup);
				const page = publishStoryWithFormat(made, properties!.source, {name: 'Конструктор СИГНАЛЫ', version: ''}, {startId: 'kk-try'});

				if (!cancelled) {
					setLog([]);
					setHtml(page.replace(/<head[^>]*>/i, m => `${m}${baseUrl ? `<base href="${baseUrl.replace(/"/g, '&quot;')}">` : ''}${headScript(sound)}<!-- ${run} -->`));
				}
			} catch (e) {
				setError((e as Error).message);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [baseUrl, run, screen, setup, sound, story]); // eslint-disable-line

	const add = React.useCallback((text: string, whom: string) => setLog(rows => [{at: new Date().toLocaleTimeString('ru'), text, whom}, ...rows].slice(0, 60)), []);

	const attach = () => {
		const win = frame.current?.contentWindow as any;
		const doc = frame.current?.contentDocument;
		const wait = () => {
			if (!win || win !== frame.current?.contentWindow) {
				return;
			}

			// Команда телефонам видна справа; центра нет, поэтому дальше она никуда не идёт.
			for (const name of ['sg-net', 'sg-record', 'sg-got', 'sg-mark', 'sg-sheet', 'sg-say']) {
				const macro = win.SugarCube?.Macro?.get?.(name);

				if (!macro || macro.kkLog) {
					continue;
				}

				const handler = macro.handler;

				macro.kkLog = true;
				macro.handler = function (...args: unknown[]) {
					const phrase = actionPhrase(parseAction(`<<${name} ${this.args.raw}>>`), dict);

					add(phrase.what, phrase.whom);
					try {
						return handler.apply(this, args);
					} catch (e) {
						console.warn('Проба: команда телефонам без сети', e);
					}
				};
			}

			const start = doc?.getElementById('sg-start');

			if (start) {
				start.click();
			}

			const title = win.SugarCube?.State?.passage;

			if (title && title !== startName) {
				setNow(title);
			}
			setTimeout(wait, title ? 300 : 50);
		};

		wait();
	};

	React.useEffect(() => {
		const el = holder.current;

		if (!el) {
			return;
		}

		const observer = new ResizeObserver(() => setScale(Math.max(0.1, Math.min(el.clientWidth / screenWidth, el.clientHeight / screenHeight))));

		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	React.useEffect(() => {
		const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();

		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [onClose]);

	/** Событие «с телефона»: движок видит его так же, как настоящее. */
	const send = () => {
		const vars = (frame.current?.contentWindow as any)?.SugarCube?.State?.variables;
		const name = event.trim();

		if (!vars || !name) {
			return;
		}
		vars.sgNet = vars.sgNet || {};
		vars.sgNet.got = vars.sgNet.got || {};

		const key = `event|${name.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ')}|`;

		vars.sgNet.got[key] = (Number(vars.sgNet.got[key]) || 0) + 1;
		add(`с телефона пришло событие «${dict.events[name] ?? name}»`, 'терминал');
	};

	return (
		<div aria-label="Попробовать" aria-modal="true" className="kk-try" role="dialog">
			<div className="kk-dialog-head">
				<h2>Проба: {part ? `${part} — «${screen}»` : `«${screen}»`}</h2>
				{now && now !== screen && <span className="kk-where">сейчас открыт «{now}»</span>}
				<button className="kk-button" onClick={() => setRun(run + 1)} type="button">
					Сначала
				</button>
				<label className="kk-check">
					<input checked={sound} onChange={e => setSound(e.target.checked)} type="checkbox" /> со звуком
				</label>
				<label className="kk-check">
					<input checked={phone} onChange={e => setPhone(e.target.checked)} type="checkbox" /> показать телефон
				</label>
				<button className="kk-button kk-main" onClick={onClose} type="button">
					Вернуться к правке
				</button>
			</div>
			<div className="kk-try-body">
				<div className="kk-live" ref={holder}>
					<div className="kk-live-screen" style={{height: screenHeight * scale, width: screenWidth * scale}}>
						{html && (
							<iframe
								allow="autoplay; camera; microphone; display-capture"
								onLoad={attach}
								ref={frame}
								srcDoc={html}
								style={{height: screenHeight, transform: `scale(${scale})`, width: screenWidth}}
								title="Проба терминала"
							/>
						)}
						{error && <div className="kk-live-wait">{error}</div>}
					</div>
				</div>
				{phone && (
					<div className="kk-try-phone">
						<AppPreview folder={folder} game={game} story={story} table={table} version={run} />
					</div>
				)}
				<div className="kk-try-side">
					<h3>Прислать с телефона</h3>
					<div className="kk-row">
						<input aria-label="Событие с телефона" className="kk-input" list="kk-try-events" onChange={e => setEvent(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="событие" value={event} />
						<datalist id="kk-try-events">
							{Object.entries(dict.events).map(([v, name]) => (
								<option key={v} label={name} value={v} />
							))}
						</datalist>
						<button className="kk-button" onClick={send} type="button">
							Прислать
						</button>
					</div>
					<h3>Что произошло</h3>
					{log.length === 0 && <p className="kk-empty">Пока ничего. Нажимайте на терминале — здесь появится то, что он отправит телефонам.</p>}
					<ol className="kk-log">
						{log.map((row, i) => (
							<li key={log.length - i}>
								<time>{row.at}</time> {row.text} <span>→ {row.whom}</span>
							</li>
						))}
					</ol>
					{setup.unknown.length > 0 && <p className="kk-notice">Не удалось подготовить: {setup.unknown.join('; ')}. Деталь может быть не видна.</p>}
				</div>
			</div>
		</div>
	);
};

