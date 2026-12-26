// Конструктор СИГНАЛЫ: левый столбец — главы и экраны, под ними — детали открытого экрана.

import * as React from 'react';
import {Passage} from '../../src/store/stories';
import {useDict} from './dict';
import {Chapter} from './model/chapters';
import {isEvent} from './model/story-file';
import {Part, partsIn} from './model/parts';
import {partHint, partName} from './model/names';

/* ----- Главы и экраны ----- */

export const ScreenList: React.FC<{
	chapters: Chapter[];
	/** Экран → сколько мест в нём правится только кодом. */
	code: Record<string, number>;
	current?: string;
	onAdd: (chapter: string, event: boolean) => void;
	onAddChapter: () => void;
	onMove: (name: string, chapter: string, before?: string) => void;
	onOpen: (name: string) => void;
	onRenameChapter: (name: string) => void;
	passages: Passage[];
}> = ({chapters, code, current, onAdd, onAddChapter, onMove, onOpen, onRenameChapter, passages}) => {
	const [search, setSearch] = React.useState('');
	const [closed, setClosed] = React.useState<Record<string, boolean>>({});
	const [over, setOver] = React.useState('');
	const byName = React.useMemo(() => new Map(passages.map(p => [p.name, p])), [passages]);
	const list = React.useRef<HTMLDivElement>(null);
	const q = search.trim().toLowerCase();
	const home = chapters.find(c => c.items.includes(current ?? ''))?.name;
	const hidden = (key: string) => (key in closed ? closed[key] : key.startsWith('event:') || (home !== undefined && key !== home));
	const event = (name: string) => isEvent(byName.get(name) ?? {tags: []});

	React.useEffect(() => {
		list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({block: 'nearest'});
	}, [current]);

	const row = (name: string, chapter: string) => (
		<button
			aria-current={name === current}
			className={`kk-screen${event(name) ? ' kk-event' : ''}${over === name ? ' kk-over' : ''}`}
			draggable={!q}
			key={name}
			onClick={() => onOpen(name)}
			onDragEnd={() => setOver('')}
			onDragOver={e => {
				e.preventDefault();
				e.stopPropagation();
				setOver(name);
			}}
			onDragStart={e => e.dataTransfer.setData('text/kk-screen', name)}
			onDrop={e => {
				const moved = e.dataTransfer.getData('text/kk-screen');

				e.stopPropagation();
				setOver('');
				if (moved && moved !== name) {
					onMove(moved, chapter, name);
				}
			}}
			title={code[name] ? `${name}: мест, которые правятся только кодом, — ${code[name]}` : name}
			type="button"
		>
			<span className="kk-screen-name">{name}</span>
			{code[name] > 0 && <span className="kk-code-dot">{code[name]}</span>}
		</button>
	);

	return (
		<div className="kk-screens">
			<div className="kk-column-head">
				<input aria-label="Найти экран" className="kk-input" onChange={e => setSearch(e.target.value)} placeholder="Найти экран или слово на нём" value={search} />
			</div>
			<div className="kk-scroll" ref={list}>
				{q
					? chapters.map(c => {
							const found = c.items.filter(n => n.toLowerCase().includes(q) || byName.get(n)?.text.toLowerCase().includes(q));

							return found.length ? (
								<div key={c.name}>
									<div className="kk-chapter-name">{c.name}</div>
									{found.map(n => row(n, c.name))}
								</div>
							) : null;
					  })
					: chapters.map(c => {
							const screens = c.items.filter(n => !event(n));
							const events = c.items.filter(event);
							const eventKey = `event:${c.name}`;
							const eventsHidden = eventKey in closed ? closed[eventKey] : !(current && events.includes(current));

							return (
								<section
									className={over === `#${c.name}` ? 'kk-over' : ''}
									key={c.name}
									onDragOver={e => {
										e.preventDefault();
										setOver(`#${c.name}`);
									}}
									onDrop={e => {
										const moved = e.dataTransfer.getData('text/kk-screen');

										setOver('');
										if (moved) {
											onMove(moved, c.name);
										}
									}}
								>
									<div className="kk-chapter">
										<button aria-expanded={!hidden(c.name)} className="kk-chapter-name" onClick={() => setClosed({...closed, [c.name]: !hidden(c.name)})} type="button">
											{c.name} <span className="kk-count">{screens.length}</span>
										</button>
										<button aria-label={`Переименовать главу «${c.name}»`} className="kk-x" onClick={() => onRenameChapter(c.name)} title="Переименовать главу" type="button">
											✎
										</button>
										<button aria-label={`Новый экран в «${c.name}»`} className="kk-x" onClick={() => onAdd(c.name, false)} title="Новый экран в этой главе" type="button">
											+
										</button>
									</div>
									{!hidden(c.name) && (
										<>
											{screens.map(n => row(n, c.name))}
											<div className="kk-chapter kk-events">
												<button aria-expanded={!eventsHidden} className="kk-chapter-name" onClick={() => setClosed({...closed, [eventKey]: !eventsHidden})} type="button">
													События <span className="kk-count">{events.length}</span>
												</button>
												<button aria-label={`Новое событие в «${c.name}»`} className="kk-x" onClick={() => onAdd(c.name, true)} title="Новое событие: когда → что сделать" type="button">
													+
												</button>
											</div>
											{!eventsHidden && events.map(n => row(n, c.name))}
										</>
									)}
								</section>
							);
					  })}
				{!q && (
					<button className="kk-link" onClick={onAddChapter} type="button">
						+ новая глава
					</button>
				)}
			</div>
		</div>
	);
};

/* ----- Детали экрана ----- */

export const PartTree: React.FC<{
	onAdd: (slot: string) => void;
	onDrop: (from: string, to: string, side: 'before' | 'after') => void;
	onSelect: (path: string | undefined) => void;
	parts: Part[];
	selected?: string;
	/** Какие ветки условий видны на экране. */
	shown: Record<string, string>;
	text: string;
}> = ({onAdd, onDrop, onSelect, parts, selected, shown, text}) => {
	const dict = useDict();
	const [over, setOver] = React.useState<{path: string; side: 'before' | 'after'}>();
	const box = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		box.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block: 'nearest'});
	}, [selected]);

	const add = (slot: string) => (
		<button className="kk-tree-add" onClick={() => onAdd(slot)} title="Добавить деталь сюда" type="button">
			+ деталь
		</button>
	);
	const render = (list: Part[], base: string, dim: boolean): React.ReactNode =>
		list.map((part, i) => {
			const path = base ? `${base}.${i}` : String(i);

			if (part.type === 'gap') {
				return null;
			}

			const hint = partHint(text, part, dict);

			return (
				<div className={dim ? 'kk-dim' : ''} key={path} role="none">
					<div
						aria-selected={path === selected}
						className={`kk-tree-row kk-t-${part.type}${over?.path === path ? ` kk-drop-${over.side}` : ''}`}
						draggable
						onClick={() => onSelect(path)}
						onDragEnd={() => setOver(undefined)}
						onDragLeave={() => setOver(undefined)}
						onDragOver={e => {
							const r = e.currentTarget.getBoundingClientRect();

							e.preventDefault();
							setOver({path, side: e.clientY < r.top + r.height / 2 ? 'before' : 'after'});
						}}
						onDragStart={e => e.dataTransfer.setData('text/kk-part', path)}
						onDrop={e => {
							const from = e.dataTransfer.getData('text/kk-part');

							setOver(undefined);
							if (from && over && from !== path) {
								onDrop(from, path, over.side);
							}
						}}
						role="treeitem"
						title={hint}
					>
						<b>{partName(part)}</b> <span>{hint}</span>
					</div>
					{part.slots && part.type !== 'link' && (
						<div className="kk-tree-in">
							{part.slots.map(slot => {
								const key = slot.key || '_';

								if (part.type === 'block' && slot.actions) {
									return null;
								}

								const named = part.type === 'variants' || part.block === 'code';
								const off = part.type === 'variants' && shown[path] !== undefined && shown[path] !== key;

								return (
									<div key={key}>
										{named && (
											<div className={`kk-tree-slot${off ? '' : ' kk-on'}`}>
												{part.type === 'variants' ? (slot.expr === undefined ? 'иначе' : `вариант ${part.slots!.indexOf(slot) + 1}`) : key.startsWith('wrong') ? 'неверный код' : 'верный код'}
											</div>
										)}
										{render(slot.parts, `${path}.${key}`, off)}
										{part.type !== 'block' && !off && add(`${path}.${key}`)}
									</div>
								);
							})}
						</div>
					)}
				</div>
			);
		});

	return (
		<div className="kk-tree">
			<div className="kk-column-head">
				<h2>Детали экрана</h2>
				<button className="kk-button kk-main" onClick={() => onAdd(selected === undefined ? '' : slotOf(parts, selected))} type="button">
					Добавить деталь
				</button>
			</div>
			<div className="kk-scroll" ref={box} role="tree">
				{render(parts, '', false)}
				{add('')}
			</div>
		</div>
	);
};

/** Куда добавлять, если выбрана деталь: рамка и условие — внутрь, остальное — рядом. */
export function slotOf(parts: Part[], path: string) {
	return partsIn(parts, `${path}._`) ? `${path}._` : path.split('.').slice(0, -1).join('.');
}
