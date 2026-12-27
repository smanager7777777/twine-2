// Конструктор СИГНАЛЫ (КН-07): общее у окон «Задания», «Коды» и «События» — список слева, карточка в середине,
// настройки справа; «Где используется», QR-код картинкой, строка-фраза.

import * as React from 'react';
import {qrMatrix} from '../../src/util/signaly/signaly-app-qr';
import {Place, Use} from './model/uses';

export type LibraryView = 'announce' | 'chapters' | 'codes' | 'events' | 'files' | 'games' | 'items' | 'looks' | 'music' | 'needs' | 'news' | 'notices' | 'people' | 'psy' | 'radio' | 'rooms' | 'rules' | 'tasks';

/** Дела со всей игрой: проверить, прогнать, найти и заменить, собрать, напечатать, взять новое, справка. */
export type PageKind = 'build' | 'check' | 'find' | 'help' | 'print' | 'run' | 'take';

/** Что открыто вверху: экраны, одна из библиотек или дело со всей игрой. */
export interface OpenView {
	kind: LibraryView | PageKind | 'screens';
	/** Выбранное в библиотеке. */
	id?: string;
}

/* ----- Список слева ----- */

export interface Row {
	id: string;
	title: string;
	/** Мелко под названием. */
	note?: string;
	/** Есть ошибка — её текст. */
	bad?: string;
}

export interface Group {
	key: string;
	title: string;
	rows: Row[];
	/** «+» у заголовка. */
	onAdd?: () => void;
	addLabel?: string;
	/** «✎» у заголовка: настройки самой группы (папка файлов). */
	onEdit?: () => void;
	editLabel?: string;
	/** Служебная группа: без счётчика. */
	plain?: boolean;
	/** Свёрнута, пока внутри не выбрано. */
	folded?: boolean;
}

export const GroupList: React.FC<{current?: string; empty: string; groups: Group[]; onPick: (id: string) => void; open: boolean}> = ({current, empty, groups, onPick, open}) => {
	const [closed, setClosed] = React.useState<Record<string, boolean>>({});
	const box = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		box.current?.querySelector('[aria-current="true"]')?.scrollIntoView({block: 'nearest'});
	}, [current]);

	return (
		<div className="kk-scroll" ref={box}>
			{groups.map(g => {
				const hidden = !open && (closed[g.key] ?? (!!g.folded && !g.rows.some(r => r.id === current)));

				return (
					<section key={g.key}>
						<div className="kk-chapter">
							<button aria-expanded={!hidden} className="kk-chapter-name" onClick={() => setClosed({...closed, [g.key]: !hidden})} type="button">
								{g.title} {!g.plain && <span className="kk-count">{g.rows.length}</span>}
							</button>
							{g.onEdit && (
								<button aria-label={g.editLabel} className="kk-x" onClick={g.onEdit} title={g.editLabel} type="button">
									✎
								</button>
							)}
							{g.onAdd && (
								<button aria-label={g.addLabel} className="kk-x" onClick={g.onAdd} title={g.addLabel} type="button">
									+
								</button>
							)}
						</div>
						{!hidden &&
							g.rows.map(r => (
								<button aria-current={r.id === current} className="kk-screen kk-row-item" key={r.id} onClick={() => onPick(r.id)} title={r.bad || r.title} type="button">
									<span className="kk-screen-name">
										{r.title}
										{r.note && <small>{r.note}</small>}
									</span>
									{r.bad && <span className="kk-code-dot">!</span>}
								</button>
							))}
					</section>
				);
			})}
			{!groups.some(g => g.rows.length) && <p className="kk-empty kk-pad">{empty}</p>}
		</div>
	);
};

/* ----- Окно целиком ----- */

/** Поиск, отборы и список; середина; справа — кнопки и форма. Одно на все окна КН-08. */
export const Shell: React.FC<{
	/** «Предмет»: на кнопке «+ Предмет». */
	add?: {label: string; run: () => void};
	center: React.ReactNode;
	current?: string;
	empty: string;
	filters?: React.ReactNode;
	form: React.ReactNode;
	groups: Group[];
	onPick: (id: string) => void;
	onSearch: (text: string) => void;
	open: boolean;
	/** Подпись поля поиска. */
	searchLabel: string;
	placeholder: string;
	search: string;
	tools?: React.ReactNode;
}> = p => (
	<>
		<aside className="kk-left kk-library">
			<div className="kk-column-head kk-stack">
				<div className="kk-row">
					<input aria-label={p.searchLabel} className="kk-input" onChange={e => p.onSearch(e.target.value)} placeholder={p.placeholder} value={p.search} />
					{p.add && (
						<button className="kk-button kk-main" onClick={p.add.run} type="button">
							+ {p.add.label}
						</button>
					)}
				</div>
				{p.filters && <div className="kk-row">{p.filters}</div>}
			</div>
			<GroupList current={p.current} empty={p.empty} groups={p.groups} onPick={p.onPick} open={p.open} />
		</aside>
		<main className="kk-center">{p.center}</main>
		<aside className="kk-right">
			{p.tools && <div className="kk-tools">{p.tools}</div>}
			<div className="kk-scroll">
				<div className="kk-props" data-testid="library-form">
					{p.form}
				</div>
			</div>
		</aside>
	</>
);

export const Pick: React.FC<{all: string; label: string; onChange: (value: string) => void; options: Array<[string, string]>; value: string}> = ({all, label, onChange, options, value}) => (
	<select aria-label={label} className="kk-input" onChange={e => onChange(e.target.value)} value={value}>
		<option value="">{all}</option>
		{options.map(([v, name]) => (
			<option key={v} value={v}>
				{name}
			</option>
		))}
	</select>
);

/** Кнопки записи: попробовать, выше, ниже, копия, удалить. */
export const Tools: React.FC<{down?: () => void; onCopy?: () => void; onRemove?: () => void; onTry: () => void; up?: () => void}> = ({children, down, onCopy, onRemove, onTry, up}) => (
	<>
		<button className="kk-button kk-main" onClick={onTry} type="button">
			▶ Попробовать
		</button>
		{(up || down) && (
			<>
				<button aria-label="Выше" className="kk-button" disabled={!up} onClick={up} title="Выше в списке" type="button">
					↑
				</button>
				<button aria-label="Ниже" className="kk-button" disabled={!down} onClick={down} title="Ниже в списке" type="button">
					↓
				</button>
			</>
		)}
		{onCopy && (
			<button className="kk-button" onClick={onCopy} type="button">
				Копия
			</button>
		)}
		{onRemove && (
			<button className="kk-button" onClick={onRemove} type="button">
				Удалить
			</button>
		)}
		{children}
	</>
);

/** Середина: название и что это. */
export const CardPage: React.FC<{note?: React.ReactNode; testId?: string; title: string}> = ({children, note, testId, title}) => (
	<div className="kk-card-page" data-testid={testId}>
		<div className="kk-title">
			<h1>{title}</h1>
			{note && <span className="kk-where">{note}</span>}
		</div>
		{children}
	</div>
);

/** «Глава 2 — Название» для заголовка группы. */
export const chapterTitle = (chapters: Array<{n: number; name?: string}>, n: number) => {
	const own = chapters.find(c => c.n === n)?.name ?? '';

	return /^глава/i.test(own) ? own : own ? `Глава ${n} — ${own}` : `Глава ${n}`;
};

/* ----- Середина: фразы ----- */

/** Строка карточки: «Кому — Первый, Второй». */
export const Fact: React.FC<{label: string}> = ({children, label}) => (
	<div className="kk-fact">
		<dt>{label}</dt>
		<dd>{children}</dd>
	</div>
);

/** Действия — списком фраз «что → кому». */
export const Phrases: React.FC<{items: Array<{what: string; whom: string}>}> = ({items}) => (
	<ul className="kk-does">
		{items.map((p, i) => (
			<li key={i}>
				{p.what}
				{p.whom && <span> → {p.whom}</span>}
			</li>
		))}
	</ul>
);

/** Текст телефона: «**так**» — жирно, строки — строками. */
export const PhoneText: React.FC<{text: unknown}> = ({text}) => (
	<>
		{String(text ?? '')
			.split(/(\*\*[^*]+\*\*)/)
			.map((x, i) => (/^\*\*.+\*\*$/.test(x) ? <b key={i}>{x.slice(2, -2)}</b> : <React.Fragment key={i}>{x}</React.Fragment>))}
	</>
);

export const UseList: React.FC<{empty?: string; onOpen: (place: Place) => void; title: string; uses: Use[]}> = ({empty, onOpen, title, uses}) => {
	const [all, setAll] = React.useState(false);
	const shown = all ? uses : uses.slice(0, 12);

	if (!uses.length && !empty) {
		return null;
	}
	return (
		<section aria-label={title} className="kk-uses">
			<h3>
				{title} {uses.length > 0 && <span className="kk-count">{uses.length}</span>}
			</h3>
			{!uses.length && <p className="kk-empty">{empty}</p>}
			{shown.map((u, i) => (
				<button className="kk-use" key={i} onClick={() => onOpen(u.place)} title="Открыть это место" type="button">
					<b>{u.what}</b> <span className="kk-use-title">{u.title || 'без названия'}</span> <span className="kk-where">{u.how}</span>
				</button>
			))}
			{shown.length < uses.length && (
				<button className="kk-link" onClick={() => setAll(true)} type="button">
					ещё {uses.length - shown.length}
				</button>
			)}
		</section>
	);
};

/* ----- QR-код ----- */

export const QrPicture: React.FC<{code: string; name: string}> = ({code, name}) => {
	const cells = React.useMemo(() => qrMatrix(code), [code]);
	const size = cells.length + 8;
	const save = () => {
		const cell = Math.ceil(1024 / size);
		const canvas = document.createElement('canvas');
		const g = canvas.getContext('2d')!;

		canvas.width = canvas.height = size * cell;
		g.fillStyle = '#fff';
		g.fillRect(0, 0, canvas.width, canvas.height);
		g.fillStyle = '#000';
		cells.forEach((row, y) => row.forEach((on, x) => on && g.fillRect((x + 4) * cell, (y + 4) * cell, cell, cell)));
		canvas.toBlob(async blob => blob && (await import('file-saver')).saveAs(blob, `QR ${name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || code}.png`));
	};

	return (
		<figure className="kk-qr">
			<svg aria-label={`QR-код ${code}`} role="img" shapeRendering="crispEdges" viewBox={`0 0 ${size} ${size}`}>
				<rect fill="#fff" height={size} width={size} />
				<path d={cells.map((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')).join('')} fill="#000" />
			</svg>
			<figcaption>{code}</figcaption>
			<button className="kk-link" onClick={save} type="button">
				Сохранить картинкой
			</button>
		</figure>
	);
};
