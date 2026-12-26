// Конструктор СИГНАЛЫ: живой экран — настоящая игра SugarCube с движком терминала, уменьшенная под окно.
// Щелчок выбирает деталь, двойной щелчок по тексту или надписи кнопки — правка на месте, ручка ⠿ — перетаскивание.
// Игра здесь стоит на месте: переходы, звуки и события телефонам не выполняются (это делает «Попробовать»).

import * as React from 'react';
import {Passage, Story} from '../../src/store/stories';
import {formatWithNameAndVersion, loadFormatProperties, useStoryFormatsContext} from '../../src/store/story-formats';
import {publishStoryWithFormat} from '../../src/util/publish';
import {previewHtml} from '../../src/util/signaly/signaly-preview';
import {annotate} from './model/annotate';
import {partName} from './model/names';
import {Part, partAt} from './model/parts';
import {domToMarkup, kkOf, rectOf} from './live-dom';

export const screenWidth = 1920;
export const screenHeight = 1080;

interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface LiveScreenProps {
	baseUrl?: string;
	/** Какие ветки условий показать. */
	choice: Record<string, string>;
	onDrop: (from: string, to: string, side: 'before' | 'after') => void;
	/** Текст детали поменяли на экране. */
	onEdit: (path: string, raw: string) => void;
	/** Надпись кнопки поменяли на экране. */
	onLabel: (path: string, label: string) => void;
	onPick: (path: string | undefined) => void;
	/** Двойной щелчок по тому, что на экране не правится, — поле справа. */
	onProperties: () => void;
	parts: Part[];
	passage: Passage;
	selected?: string;
	story: Story;
	/** Показать весь экран 1920×1080, а не только окно терминала. */
	whole: boolean;
}

const frameCss = `
.kk { display: contents; }
.kk-in { display: inline; }
.kk-missing { box-sizing: border-box; color: #b0b0b0; font: 16px sans-serif; min-height: 150px; min-width: 260px; outline: 2px dashed #6a6a6a; outline-offset: -4px; padding: 14px; }
.kk-alarm { border: 4px dashed #cc0000; padding: 0.5em; }
[data-kk] { cursor: default; }
[data-kk] a, [data-kk] button { cursor: default; }
.kk-edit { background: rgba(255, 176, 0, 0.18); display: inline; outline: 2px solid #ffb000; outline-offset: 4px; cursor: text !important; white-space: pre-wrap; }
`;

export const LiveScreen: React.FC<LiveScreenProps> = props => {
	const {baseUrl, choice, parts, passage, selected, story, whole} = props;
	const {dispatch, formats} = useStoryFormatsContext();
	const frame = React.useRef<HTMLIFrameElement>(null);
	const holder = React.useRef<HTMLDivElement>(null);
	const [html, setHtml] = React.useState<string>();
	const [error, setError] = React.useState('');
	const [ready, setReady] = React.useState(false);
	const [size, setSize] = React.useState({height: 540, width: 960});
	/** Окно терминала на экране 1920×1080 — по нему и увеличиваем. */
	const [win, setWin] = React.useState<Rect>();
	const view: Rect = !whole && win ? win : {height: screenHeight, width: screenWidth, x: 0, y: 0};
	const scale = Math.max(0.1, Math.min(size.width / view.width, size.height / view.height));
	const [rects, setRects] = React.useState<{hover?: Rect; selected?: Rect}>({});
	const [hover, setHover] = React.useState<string>();
	const [drop, setDrop] = React.useState<{path: string; side: 'before' | 'after'; rect: Rect; row: boolean}>();
	const latest = React.useRef(props);
	const editing = React.useRef(false);
	/** Тексты, которые сейчас во фрейме. */
	const shown = React.useRef(new Map<string, string>());
	const annotated = React.useMemo(() => annotate(passage.text, choice), [choice, passage.text]);
	const insideRef = React.useRef(annotated.inside);

	insideRef.current = annotated.inside;

	latest.current = props;

	/* ----- Игра во фрейме: заново — только при смене движка, папки или списка экранов ----- */

	const names = story.passages.map(p => `${p.name}\u0001${p.tags.join(' ')}`).join('\u0000');

	React.useEffect(() => {
		let cancelled = false;

		(async () => {
			try {
				const now = latest.current;
				const format = formatWithNameAndVersion(formats, now.story.storyFormat, now.story.storyFormatVersion);
				const properties = await loadFormatProperties(format)(dispatch);

				if (!properties) {
					throw new Error('Формат истории не загрузился.');
				}

				const first = {...now.story, passages: now.story.passages.map(p => (p.id === now.passage.id ? {...p, text: annotate(p.text, now.choice).text} : p))};
				const published = publishStoryWithFormat(first, properties.source, {name: 'Конструктор СИГНАЛЫ', version: ''}, {startId: now.passage.id});

				if (!cancelled) {
					shown.current = new Map(first.passages.map(p => [p.name, p.text]));
					setError('');
					setReady(false);
					setHtml(previewHtml(published, {baseUrl, mode: 'passage'}));
				}
			} catch (e) {
				if (!cancelled) {
					setError((e as Error).message);
				}
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [baseUrl, names, story.id, story.script, story.storyFormat, story.storyFormatVersion]); // eslint-disable-line

	/* ----- Показать экран: меняем текст пассажа внутри игры и просим нарисовать заново ----- */

	const measure = React.useCallback(() => {
		const doc = frame.current?.contentDocument;

		if (!doc?.body) {
			return;
		}

		// Блоки внутри соседа движок перерисовывает сам — метка ставится заново.
		insideRef.current.forEach(x => {
			const el = doc.querySelector(`[data-kk="${x.owner}"] ${x.selector}`);

			if (el && el.getAttribute('data-kk') !== x.path) {
				el.setAttribute('data-kk', x.path);
			}
		});

		const area = doc.getElementById('passages')?.getBoundingClientRect();

		if (area && area.width > 100) {
			// С запасом на рамку и свечение вокруг окна.
			const next = {height: Math.min(screenHeight, area.height + 48), width: Math.min(screenWidth, area.width + 48), x: Math.max(0, area.left - 24), y: Math.max(0, area.top - 24)};

			setWin(old => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next));
		}

		const find = (path?: string) => (path === undefined ? undefined : rectOf(doc, path));
		const next = {hover: find(hoverRef.current), selected: find(latest.current.selected)};

		setRects(old => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
	}, []);
	const hoverRef = React.useRef<string>();

	hoverRef.current = hover;
	React.useEffect(measure, [hover, measure, ready, scale, selected]);

	React.useEffect(() => {
		const win = frame.current?.contentWindow as any;
		const sugar = win?.SugarCube;

		if (!ready || !sugar || editing.current) {
			return;
		}

		const texts = new Map(story.passages.map(p => [p.name, p.id === passage.id ? annotated.text : p.text]));
		const moved = sugar.State.passage !== passage.name;
		let same = !moved;

		texts.forEach((text, name) => {
			if (shown.current.get(name) !== text) {
				const el = sugar.Story.get(name)?.element;

				if (el) {
					el.textContent = text;
				}
				shown.current.set(name, text);
				same = same && name !== passage.name;
			}
		});
		if (!same) {
			win.kkScreen = passage.name;
			// Другой экран — настоящий переход (часть блоков помнит, где стоит); тот же — просто заново.
			if (moved) {
				sugar.Engine.play(passage.name);
			} else {
				sugar.Engine.show();
			}
			win.scrollTo(0, 0);
		}
		measure();

		const timers = [60, 300, 1200].map(ms => setTimeout(measure, ms));

		return () => timers.forEach(clearTimeout);
	}, [annotated, measure, passage.id, passage.name, ready, story.passages]);

	React.useEffect(() => {
		const style = frame.current?.contentDocument?.getElementById('style-story');

		if (ready && style && style.textContent !== story.stylesheet) {
			style.textContent = story.stylesheet;
			setTimeout(measure, 60);
		}
	}, [measure, ready, story.stylesheet]);

	/* ----- Мышь внутри экрана ----- */

	const attach = React.useCallback(() => {
		const win = frame.current?.contentWindow as any;
		const doc = frame.current?.contentDocument;

		if (!win || !doc) {
			return;
		}

		const style = doc.createElement('style');

		style.textContent = frameCss;
		doc.head.appendChild(style);

		// Нет файла (папка игры не выбрана или в ней пусто) — рамка с его именем, чтобы место было видно.
		doc.addEventListener(
			'error',
			ev => {
				const target = ev.target as HTMLImageElement;
				const img = (target?.tagName === 'SOURCE' ? target.parentElement : target) as HTMLImageElement;

				if ((img?.tagName === 'IMG' || img?.tagName === 'VIDEO') && img.closest('.passage')) {
					img.alt = `Нет файла: ${decodeURI(target.getAttribute('src') ?? '')}`;
					img.title = img.alt;
					img.classList.add('kk-missing');
					measure();
				}
			},
			true
		);

		const stop = (ev: Event) => {
			if (!editing.current || !(ev.target as Element).closest?.('.kk-edit')) {
				ev.preventDefault();
				ev.stopImmediatePropagation();
			} else {
				ev.stopImmediatePropagation();
			}
		};

		doc.addEventListener(
			'click',
			ev => {
				if (!editing.current) {
					latest.current.onPick(kkOf(ev.target as Element));
				}
				stop(ev);
			},
			true
		);
		['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu', 'keyup', 'keypress'].forEach(name => doc.addEventListener(name, stop, true));
		doc.addEventListener('mousemove', ev => setHover(editing.current ? undefined : kkOf(ev.target as Element)), true);
		doc.addEventListener('mouseleave', () => setHover(undefined));
		doc.addEventListener('scroll', measure, true);
		win.addEventListener('scroll', measure);
		doc.addEventListener('dblclick', ev => {
			ev.preventDefault();
			ev.stopImmediatePropagation();
			startEdit(kkOf(ev.target as Element));
		}, true);
		// Клавиши — программе (Ctrl+Z и прочее), а не игре.
		doc.addEventListener(
			'keydown',
			ev => {
				if (editing.current) {
					ev.stopImmediatePropagation();
					if (ev.key === 'Escape' || (ev.key === 'Enter' && (ev.ctrlKey || (ev.target as Element).closest?.('a, button')))) {
						ev.preventDefault();
						(doc.activeElement as HTMLElement)?.blur();
					}
					return;
				}
				ev.preventDefault();
				ev.stopImmediatePropagation();
				window.dispatchEvent(new KeyboardEvent('keydown', {code: ev.code, ctrlKey: ev.ctrlKey, key: ev.key, metaKey: ev.metaKey, shiftKey: ev.shiftKey}));
			},
			true
		);

		const wait = () => {
			const sugar = win.SugarCube;

			if (win !== frame.current?.contentWindow) {
				return;
			}
			if (!sugar?.State?.passage || !doc.querySelector('.passage')) {
				setTimeout(wait, 40);
				return;
			}

			// Уйти с экрана нельзя: переход из эффекта или блока остаётся на месте.
			// Функция — из самого фрейма: чужую SugarCube не принимает.
			win.kkScreen = sugar.State.passage;
			sugar.Config.navigation.override = new win.Function('return window.kkScreen;');
			setReady(true);
		};

		wait();
	}, [measure]); // eslint-disable-line

	/* ----- Правка на месте ----- */

	function startEdit(path: string | undefined) {
		const doc = frame.current?.contentDocument;
		const {onEdit, onLabel, onProperties, parts: list, passage: now} = latest.current;
		const part = path === undefined ? undefined : partAt(list, path);
		const holderEl = path === undefined ? undefined : (doc?.querySelector(`[data-kk="${path}"]`) as HTMLElement | null);

		if (!part || !holderEl || !doc || path === undefined) {
			return;
		}

		const link = part.type === 'link' ? (holderEl.querySelector('a, button') as HTMLElement | null) : undefined;
		const el = link ?? (part.type === 'text' ? holderEl : undefined);
		const before = el && domToMarkup(el);
		const raw = now.text.slice(part.from, part.to);

		latest.current.onPick(path);
		// На экране правится то, что рисуется один в один: иначе потерялась бы разметка.
		if (!el || before === undefined || (part.type === 'text' && before !== raw)) {
			onProperties();
			return;
		}
		editing.current = true;
		setHover(undefined);
		el.classList.add('kk-edit');
		el.setAttribute('contenteditable', 'plaintext-only');
		el.focus();

		const range = doc.createRange();

		range.selectNodeContents(el);
		doc.getSelection()?.removeAllRanges();
		doc.getSelection()?.addRange(range);
		el.addEventListener('input', measure);
		el.addEventListener(
			'blur',
			() => {
				const after = domToMarkup(el);

				editing.current = false;
				el.classList.remove('kk-edit');
				el.removeAttribute('contenteditable');
				if (after === undefined || after === before) {
					return;
				}
				if (link) {
					onLabel(path, after.replace(/\s+/g, ' ').trim());
				} else {
					onEdit(path, after);
				}
			},
			{once: true}
		);
	}

	/* ----- Размер ----- */

	React.useEffect(() => {
		const el = holder.current;

		if (!el) {
			return;
		}

		const update = () => setSize({height: el.clientHeight, width: el.clientWidth});
		const observer = new ResizeObserver(update);

		update();
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	React.useEffect(() => {
		// Картинки и печать текста меняют размеры и после показа.
		const timer = setInterval(measure, 700);

		return () => clearInterval(timer);
	}, [measure]);

	/* ----- Перетаскивание ручкой ----- */

	function dragStart(ev: React.PointerEvent) {
		const from = selected;
		const doc = frame.current?.contentDocument;
		const box = frame.current?.getBoundingClientRect();

		if (from === undefined || !doc || !box) {
			return;
		}
		ev.preventDefault();

		const handle = ev.currentTarget as HTMLElement;
		let target: typeof drop;

		handle.setPointerCapture(ev.pointerId);

		const move = (e: PointerEvent) => {
			const x = (e.clientX - box.left) / scale;
			const y = (e.clientY - box.top) / scale;
			let el = doc.elementFromPoint(x, y)?.closest('[data-kk]') ?? undefined;

			// Сама деталь и то, что в ней, — не место; берём то, в чём она лежит.
			while (el && (el.getAttribute('data-kk') === from || el.getAttribute('data-kk')!.startsWith(`${from}.`))) {
				el = el.parentElement?.closest('[data-kk]') ?? undefined;
			}

			const path = el?.getAttribute('data-kk') ?? undefined;
			const rect = path === undefined ? undefined : rectOf(doc, path);

			if (path === undefined || !rect || from.startsWith(`${path}.`)) {
				target = undefined;
			} else {
				const row = rect.height < 90 && partAt(latest.current.parts, path)?.type === 'link' && rect.width < screenWidth / 3;

				target = {path, rect, row, side: (row ? x < rect.x + rect.width / 2 : y < rect.y + rect.height / 2) ? 'before' : 'after'};
			}
			setDrop(target);
		};
		const up = () => {
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', up);
			handle.removeEventListener('pointercancel', up);
			setDrop(undefined);
			if (target) {
				latest.current.onDrop(from, target.path, target.side);
			}
		};

		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', up);
		handle.addEventListener('pointercancel', up);
	}

	const place = (r: Rect, pad = 0): React.CSSProperties => ({
		height: r.height * scale + pad * 2,
		left: (r.x - view.x) * scale - pad,
		top: (r.y - view.y) * scale - pad,
		width: r.width * scale + pad * 2
	});
	const part = selected === undefined ? undefined : partAt(parts, selected);

	return (
		<div className="kk-live" ref={holder}>
			<div className="kk-live-screen" onMouseLeave={() => setHover(undefined)} style={{height: view.height * scale, width: view.width * scale}}>
				{html && (
					<iframe
						onLoad={attach}
						ref={frame}
						srcDoc={html}
						style={{height: screenHeight, transform: `translate(${-view.x * scale}px, ${-view.y * scale}px) scale(${scale})`, width: screenWidth}}
						title="Экран терминала"
					/>
				)}
				{!ready && !error && <div className="kk-live-wait">Запускаю терминал…</div>}
				{error && <div className="kk-live-wait">{error}</div>}
				{rects.hover && hover !== selected && <div className="kk-hover" style={place(rects.hover, 2)} />}
				{rects.selected && part && (
					<div className="kk-selected" style={place(rects.selected, 3)}>
						<button aria-label="Перетащить деталь" className="kk-handle" onPointerDown={dragStart} title={`${partName(part)}: перетащить на другое место`} type="button">
							⠿
						</button>
					</div>
				)}
				{drop && (
					<div
						className="kk-drop"
						style={
							drop.row
								? {height: drop.rect.height * scale, left: (drop.rect.x - view.x + (drop.side === 'after' ? drop.rect.width : 0)) * scale - 2, top: (drop.rect.y - view.y) * scale, width: 4}
								: {height: 4, left: (drop.rect.x - view.x) * scale, top: (drop.rect.y - view.y + (drop.side === 'after' ? drop.rect.height : 0)) * scale - 2, width: drop.rect.width * scale}
						}
					/>
				)}
			</div>
		</div>
	);
};
