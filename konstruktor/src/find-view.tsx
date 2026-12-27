// Конструктор СИГНАЛЫ (КН-11): «Найти и заменить» — по всей игре сразу: экраны, файлы, задания, коды, правила, объявления. Щелчок по
// строке открывает место; замена — только отмеченного и одной отменой (↶). Что ищется и что меняется — model/search.ts.

import * as React from 'react';
import {Story, useStoriesContext} from '../../src/store/stories';
import {CardPage} from './library';
import {badReplacement, Found, replaceFound, searchGame} from './model/search';
import type {Place, UseIndex} from './model/uses';
import {wordsContext} from './words-context';

/** Что искали в прошлый раз: сходили к месту и вернулись — список на том же месте. */
let memory = {area: '', exact: false, now: '', off: [] as string[], query: '', top: 0, whole: false};

const many = (n: number, one: string, few: string, more: string) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : more);

export const FindView: React.FC<{ix: UseIndex; onOpen: (place: Place) => void; story: Story}> = ({ix, onOpen, story}) => {
	const {dispatch} = useStoriesContext();
	const [query, setQuery] = React.useState(memory.query);
	const [now, setNow] = React.useState(memory.now);
	const [exact, setExact] = React.useState(memory.exact);
	const [whole, setWhole] = React.useState(memory.whole);
	const [area, setArea] = React.useState(memory.area);
	const [off, setOff] = React.useState<Set<string>>(() => new Set(memory.off));
	const [found, setFound] = React.useState<Found[]>();
	const [shown, setShown] = React.useState(200);
	const [done, setDone] = React.useState('');
	const page = React.useRef<HTMLElement>(null);
	const input = React.useRef<HTMLInputElement>(null);
	const words = React.useMemo(() => wordsContext(story, story), [story]);

	React.useEffect(() => {
		memory = {...memory, area, exact, now, off: [...off], query, whole};
	}, [area, exact, now, off, query, whole]);
	React.useEffect(() => void input.current?.select(), []);

	React.useEffect(() => {
		const timer = setTimeout(() => {
			setFound(query.trim().length > 1 ? searchGame(story.passages, query, {exact, whole}, ix, words) : undefined);
			setShown(200);
		}, 250);

		return () => clearTimeout(timer);
	}, [exact, ix, query, story, whole, words]);
	// Вернулись от найденного места — список там же, где был.
	React.useEffect(() => {
		if (found && memory.top && page.current) {
			page.current.scrollTop = memory.top;
			memory.top = 0;
		}
	}, [found]);

	const names = [...new Set((found ?? []).map(f => f.area))];
	const own = area && names.includes(area) ? area : '';
	const rows = (found ?? []).filter(f => !own || f.area === own);
	const picked = rows.filter(f => !f.locked && !off.has(f.id));
	const free = rows.filter(f => !f.locked);
	const bad = badReplacement(now);
	const toggle = (list: Found[], on: boolean) => {
		const next = new Set(off);

		list.forEach(f => (on ? next.delete(f.id) : next.add(f.id)));
		setOff(next);
	};
	const replace = () => {
		const changes = replaceFound(story.passages, picked, now, query, {exact});

		if (!changes.length) {
			return;
		}

		const by = new Map(changes.map(c => [c.passage.id, c]));

		// Одной записью — и отменяется одной отменой.
		dispatch({
			props: {passages: story.passages.map(p => (by.has(p.id) ? {...p, name: by.get(p.id)!.name ?? p.name, text: by.get(p.id)!.text ?? p.text} : p))},
			storyId: story.id,
			type: 'updateStory'
		});
		setDone(`Заменено мест: ${picked.length} — «${query}» на «${now}». Вернуть всё сразу — ↶ вверху.`);
		setOff(new Set());
	};
	const groups: Array<{area: string; items: Array<{list: Found[]; title: string}>}> = [];

	rows.slice(0, shown).forEach(f => {
		let g = groups[groups.length - 1];

		if (g?.area !== f.area) {
			groups.push((g = {area: f.area, items: []}));
		}

		const last = g.items[g.items.length - 1];

		if (last && last.title === f.title && last.list[0].passage === f.passage && JSON.stringify({...last.list[0].place, at: 0}) === JSON.stringify({...f.place, at: 0})) {
			last.list.push(f);
		} else {
			g.items.push({list: [f], title: f.title});
		}
	});

	return (
		<main className="kk-page" data-testid="find" ref={page}>
			<CardPage note="во всей игре сразу: экраны, файлы, задания, коды, правила, объявления" title="Найти и заменить">
				<section className="kk-find">
					<label>
						Найти
						<input
							className="kk-input"
							onChange={e => {
								setQuery(e.target.value);
								setOff(new Set());
								setDone('');
							}}
							placeholder="слово или часть фразы, от двух букв"
							ref={input}
							value={query}
						/>
					</label>
					<label>
						Заменить на
						<input className="kk-input" onChange={e => setNow(e.target.value)} placeholder="пусто — убрать" value={now} />
					</label>
					<button className="kk-button kk-main" disabled={!picked.length || !!bad} onClick={replace} type="button">
						Заменить отмеченное{picked.length ? `: ${picked.length}` : ''}
					</button>
					<label className="kk-check">
						<input checked={exact} onChange={e => setExact(e.target.checked)} type="checkbox" /> большие и маленькие буквы — разные
					</label>
					<label className="kk-check">
						<input checked={whole} onChange={e => setWhole(e.target.checked)} type="checkbox" /> только слово целиком
					</label>
					{!exact && now && <span className="kk-where">Большие буквы останутся большими: «РЕАКТОР» → «КОТЁЛ», «Реактор» → «Котёл».</span>}
				</section>
				{bad && <p className="kk-notice">{bad}</p>}
				{done && (
					<p className="kk-good" data-testid="replaced">
						✓ {done}
					</p>
				)}
				{!found && <p className="kk-empty">Ищутся слова, которые видят игроки, и ваши заметки. Имена экранов и событий видны в списке, но здесь не меняются: на них ссылаются другие места.</p>}
				{found && !found.length && <p className="kk-empty">Нигде в игре этого нет.</p>}
				{!!found?.length && (
					<div className="kk-row">
						<span data-testid="found-count">
							Найдено: <b>{rows.length}</b>
							{rows.length > free.length && `, из них нельзя заменить здесь — ${rows.length - free.length}`}
						</span>
						<select aria-label="Где искать" className="kk-input" onChange={e => setArea(e.target.value)} value={own}>
							<option value="">Во всей игре — {found.length}</option>
							{names.map(n => (
								<option key={n} value={n}>
									{n} — {found.filter(f => f.area === n).length}
								</option>
							))}
						</select>
						<button className="kk-link" onClick={() => toggle(free, true)} type="button">
							Отметить все
						</button>
						<button className="kk-link" onClick={() => toggle(free, false)} type="button">
							Снять все
						</button>
					</div>
				)}
				{groups.map(g => (
					<section aria-label={g.area} className="kk-found" key={g.area}>
						<h3>{g.area}</h3>
						{g.items.map((it, i) => (
							<div className="kk-found-item" key={i}>
								<b>{it.title}</b>
								{it.list.map(f => (
									<div className="kk-found-row" key={f.id}>
										<input
											aria-label={`Заменить в «${it.title}»`}
											checked={!f.locked && !off.has(f.id)}
											disabled={!!f.locked}
											onChange={e => toggle([f], e.target.checked)}
											title={f.locked ? `Здесь не заменить — ${f.locked}` : undefined}
											type="checkbox"
										/>
										<button
											className="kk-note"
											onClick={() => {
												memory.top = page.current?.scrollTop ?? 0;
												f.place && onOpen(f.place);
											}}
											title="Открыть это место"
											type="button"
										>
											<small>{f.label}</small>
											<span>
												{f.before.length >= 50 && '…'}
												{f.before}
												<mark>{f.hit}</mark>
												{f.after}
												{f.after.length >= 50 && '…'}
												{f.locked && <em> — {f.locked}</em>}
											</span>
										</button>
									</div>
								))}
							</div>
						))}
					</section>
				))}
				{rows.length > shown && (
					<button className="kk-link" onClick={() => setShown(shown + 300)} type="button">
						Показать ещё {Math.min(300, rows.length - shown)} {many(Math.min(300, rows.length - shown), 'место', 'места', 'мест')}
					</button>
				)}
			</CardPage>
		</main>
	);
};
