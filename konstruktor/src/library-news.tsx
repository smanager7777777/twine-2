// Конструктор СИГНАЛЫ (КН-09): окно «Строка событий» — реклама и сообщения по главам, карточка словами, формы те же, что в
// Twine; вид строки, цикл и сообщения с телефонов — рядом с живым образцом. «Которая из скольких» у рекламы считает программа.

import * as React from 'react';
import {CheckField, RangeField} from '../../src/dialogs/signaly-appearance/signaly-appearance-fields';
import {SignalyAppearancePreview} from '../../src/dialogs/signaly-appearance/signaly-appearance-preview';
import {CycleForm, NewsForm, TickerLineForm, TickerPhonesForm} from '../../src/dialogs/signaly-ticker/signaly-ticker-forms';
import {defaultAppearance, readAppearance, withAppearance} from '../../src/util/signaly/signaly-appearance';
import {copyNews, News, newNews, tickerProblems, tickerTag, writeTicker} from '../../src/util/signaly/signaly-ticker';
import {folderToFileUrl} from '../../src/util/signaly/signaly-preview';
import {updateStory, useStoriesContext} from '../../src/store/stories';
import {CardPage, chapterTitle, Fact, Group, Shell, Tools} from './library';
import {Causes, lostEvents, nearIn, ServiceProps, shortWhen, swapped, useCondWords, useHandle, useSafeName} from './library-service';
import {useDict} from './dict';
import {exprChapter} from './model/event-chapter';
import {plainText} from './model/names';
import {eventsOf, retune, rowKeys, tickerService, turnGroup, turnMinutes, turnOf, withoutTurn, withTurn} from './model/services';
import {useServiceDraft} from './use-draft';

const settings: Array<['cycle' | 'line' | 'phones', string, string]> = [
	['line', 'Вид строки', 'где стоит, размер, скорость'],
	['cycle', 'Цикл', 'пять цифр и как они крутятся'],
	['phones', 'Сообщения с телефонов', '«ждём», конец дня, порицание, «Благодарность»']
];

export const NewsLibrary: React.FC<ServiceProps> = p => {
	const {folder, game, handle, id, ix, names, onOpen, onPick, onTry, story} = p;
	const {dispatch, stories} = useStoriesContext();
	const dict = useDict();
	const start = story.passages.find(x => x.id === story.startPassage)?.name ?? '';
	const service = React.useMemo(() => tickerService(start), [start]);
	const draft = useServiceDraft(story, service);
	const data = draft.value;
	const {news} = data;
	const words = useCondWords();
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const keys = rowKeys(news.map(n => n.name));
	const at = id?.startsWith('#') ? -1 : keys.indexOf(id ?? '');
	const row = news[at];
	const own = settings.find(([key]) => `#${key}` === id)?.[0];
	const turn = row && turnOf(row.expr);
	const put = (next: News[]) => draft.set({...data, news: retune(next)});
	const set = (patch: Partial<News>) => put(news.map((x, i) => (i === at ? {...x, ...patch} : x)));
	const name = useSafeName(news.map(x => x.name), at, text => {
		const next = news.map((x, i) => (i === at ? {...x, name: text} : x));

		put(next);
		onPick(rowKeys(next.map(x => x.name))[at]);
	});

	useHandle(handle, [draft]);

	const appearance = readAppearance(story.stylesheet) ?? defaultAppearance;
	/** Значение игры внутри текста — его названием в скобках. */
	const text = (n: News) => plainText(n.text.replace(/<<=\s*\$(\w+)\s*>>/g, (_, v) => `[${dict.vars[v] || v}]`));
	const chapters = React.useMemo(() => new Map(news.map(x => [x, exprChapter(ix, x.expr)])), [ix, news]);
	const chapterOf = (x: News) => chapters.get(x) ?? 0;
	/** Реклама стоит с той, с кем чередуется; остальные — по главам. */
	const groupOf = (x: News) => turnGroup(x.expr) ?? `глава ${chapterOf(x)}`;
	const shown = (x: News) => !q || `${x.name} ${text(x)} ${x.expr}`.toLowerCase().includes(q);
	const tuned = retune(news);
	const bad = (x: News, i: number) =>
		!x.text.trim() ? 'Текста нет — показывать нечего' : tuned[i] !== x ? 'Очередь рекламы сбита: показывается не вся' : lostEvents(ix, x.expr).length ? 'Событие, которого она ждёт, никто не присылает' : undefined;
	const titles = (Array.isArray(game.chapters) ? game.chapters : []).map((c: {name?: string}, i: number) => ({n: i + 1, name: c.name}));
	const place = (n: number) => (n ? chapterTitle(titles, n) : 'в любой главе');
	const insert = (made: News, after: number) => {
		put([...news.slice(0, after), made, ...news.slice(after)]);
		setSearch('');
		onPick(made.name);
	};
	/** Новая реклама — в конец своей очереди. */
	const addAd = (like: News) => {
		const last = news.reduce((k, x, i) => (groupOf(x) === groupOf(like) ? i : k), at);
		let n = 1;

		while (news.some(x => x.name === `Реклама: новая${n > 1 ? ` ${n}` : ''}`)) {
			n++;
		}
		insert({...newNews(news), expr: like.expr, general: true, name: `Реклама: новая${n > 1 ? ` ${n}` : ''}`, text: 'Новая реклама'}, last + 1);
	};
	const addNews = (chapter: number) => insert({...newNews(news), expr: chapter ? `setup.ch() is ${chapter}` : '', minutes: 8, priority: 3, text: 'НОВОЕ СООБЩЕНИЕ'}, news.length);
	const rows = news.map((x, i) => ({group: groupOf(x), i, x}));
	const note = (x: News) => {
		const t = turnOf(x.expr);

		return t ? `${t.n}-я из ${t.of}` : shortWhen(x.expr, names) || 'всегда';
	};
	const rowOf = ({i, x}: {i: number; x: News}) => ({bad: bad(x, i), id: keys[i], note: note(x), title: x.name.replace(/^Реклама: /, '')});
	const ads = [...new Set(rows.filter(r => turnOf(r.x.expr)).map(r => r.group))].map(key => rows.filter(r => r.group === key));
	const numbers = [...new Set([...titles.map((c: {n: number}) => c.n), ...rows.filter(r => !turnOf(r.x.expr)).map(r => chapterOf(r.x))])].filter(Boolean).sort((a, b) => a - b);
	const groups: Group[] = [
		{key: 'all', plain: true, rows: settings.map(([key, title, about]) => ({id: `#${key}`, note: about, title})), title: 'Настройки'},
		...ads.map(
			(list): Group => ({
				addLabel: `Новая реклама: ${place(chapterOf(list[0].x))}`,
				key: list[0].group,
				onAdd: () => addAd(list[0].x),
				rows: list.filter(r => shown(r.x)).map(rowOf),
				title: `Реклама — ${place(chapterOf(list[0].x))}`
			})
		),
		...[...numbers, 0].map(
			(n): Group => ({
				addLabel: n ? `Новое сообщение в главе ${n}` : 'Новое сообщение для любой главы',
				key: `глава ${n}`,
				onAdd: () => addNews(n),
				rows: rows.filter(r => !turnOf(r.x.expr) && chapterOf(r.x) === n && shown(r.x)).map(rowOf),
				title: `Сообщения — ${place(n)}`
			})
		)
	];
	const near = (d: -1 | 1) => nearIn(news, at, groupOf, d);
	const move = (d: -1 | 1) => (near(d) < 0 ? undefined : () => put(swapped(news, at, near(d))));
	const remove = () => {
		const next = near(1) >= 0 ? near(1) : near(-1);

		if (window.confirm(`Удалить «${row.name}»? Вернуть можно кнопкой ↶.`)) {
			const rest = news.filter((_, i) => i !== at);

			put(rest);
			onPick(next < 0 ? '' : rowKeys(rest.map(x => x.name))[next > at ? next - 1 : next]);
		}
	};
	const saveColor = (color: string) => {
		if (!appearance.savedColors.includes(color)) {
			dispatch(updateStory(stories, story, {stylesheet: withAppearance(story.stylesheet, {...appearance, savedColors: [...appearance.savedColors, color]})}));
		}
	};
	/** Стать рекламой — встать в очередь этой же главы; перестать — уйти из неё. */
	const setTurn = (on: boolean) => {
		const rest = withoutTurn(row.expr);

		if (!on) {
			return set({expr: rest});
		}

		const mine = chapterOf(row);
		const like = news.find(x => x !== row && turnOf(x.expr) && chapterOf(x) === mine);

		set({expr: like ? like.expr : withTurn(rest, {minutes: turnMinutes, n: 1, of: 1}), general: true});
	};
	const setMinutes = (minutes: number) => {
		const key = groupOf(row);

		put(news.map(x => (groupOf(x) === key ? {...x, expr: withTurn(withoutTurn(x.expr), {...turnOf(x.expr)!, minutes})} : x)));
	};

	const problems = tickerProblems(data);
	const card = row && (
		<CardPage note={turn ? `Реклама, ${place(chapterOf(row))}` : `Сообщение, ${place(chapterOf(row))}`} testId="news-card" title={row.name}>
			{tuned[at] !== row && (
				<p className="kk-notice">
					Очередь рекламы сбита: часть не показывается или показывается дважды.{' '}
					<button className="kk-button" onClick={() => put(news)} type="button">
						Пересчитать очередь
					</button>
				</p>
			)}
			<div className="kk-terminal-card kk-ticker">
				<span className={row.effect === 'blink' ? 'kk-blink' : ''} style={{color: row.color || undefined, fontStyle: row.italic ? 'italic' : undefined, fontWeight: row.bold ? 'bold' : undefined}}>
					{text(row) || '(пусто)'}
				</span>
			</div>
			<dl className="kk-facts kk-wide">
				{turn && <Fact label="Очередь">{`${turn.n}-я из ${turn.of}, меняются раз в ${turn.minutes} мин — номер программа считает сама`}</Fact>}
				<Fact label="Когда">{words(withoutTurn(row.expr))}</Fact>
				<Fact label="Сколько видно">
					{[row.minutes ? `${row.minutes} мин после появления` : turn ? 'пока её очередь' : 'пока верно условие', row.times ? `не больше ${row.times} раз` : ''].filter(Boolean).join(', ')}
				</Fact>
				<Fact label="Важность">{row.priority ? `${row.priority} — чем больше, тем раньше других` : 'обычная'}</Fact>
				{row.general && !turn && <Fact label="Общее">новое общее сменяет прежнее</Fact>}
				{row.effect && <Fact label="Эффект">{row.effect === 'blink' ? 'мигает' : 'сбой'}</Fact>}
			</dl>
			<Causes events={eventsOf(row.expr)} ix={ix} names={names} onOpen={onOpen} skip={{id: row.name, kind: 'news'}} />
		</CardPage>
	);

	return (
		<Shell
			add={{label: 'Сообщение', run: () => (turn ? addAd(row) : addNews(row ? chapterOf(row) : 0))}}
			center={
				card || (
					<CardPage testId="news-card" title={settings.find(([key]) => key === own)?.[1] ?? 'Строка событий'}>
						{own ? (
							<TickerSample cycle={own === 'cycle'} folder={folder} key={own} phones={own === 'phones'} screen={data.line.screen} story={story} text={writeTicker('', data)} />
						) : (
							<p className="kk-empty">Бегущая строка вверху терминала: новости, реклама, сбои. Выберите сообщение слева или добавьте новое кнопкой «+» у главы.</p>
						)}
					</CardPage>
				)
			}
			current={row ? keys[at] : own && `#${own}`}
			empty={news.length ? 'Ничего не нашлось.' : 'Сообщений пока нет.'}
			form={
				row ? (
					<>
						{name.note && <p className="kk-notice">{name.note}</p>}
						<NewsForm
							onSaveColor={saveColor}
							row={{...row, expr: withoutTurn(row.expr), name: name.shown}}
							savedColors={appearance.savedColors}
							set={patch => {
								if (patch.name !== undefined) {
									return name.set(patch.name);
								}
								set(patch.expr !== undefined && turn ? {...patch, expr: withTurn(patch.expr, turn)} : patch);
							}}
							story={story}
						>
							<CheckField hint="Реклама одной главы показывается по одной и меняется сама. Включите — условие станет как у остальной рекламы этой главы, а место в очереди программа посчитает сама." label="По очереди с другой рекламой" onChange={setTurn} value={!!turn} />
							{turn && <RangeField label="Менять рекламу раз в" max={60} min={1} onChange={setMinutes} unit="мин" value={turn.minutes} />}
						</NewsForm>
					</>
				) : own === 'line' ? (
					<TickerLineForm line={data.line} set={patch => draft.set({...data, line: {...data.line, ...patch}})} story={story} />
				) : own === 'cycle' ? (
					<>
						{problems.badCycle && <p className="kk-notice">У цикла бывают только цифры, до пяти.</p>}
						{problems.duplicateProgress.length > 0 && <p className="kk-notice">Один и тот же шаг записан дважды: {problems.duplicateProgress.join(', ')}.</p>}
						<CycleForm cycle={data.cycle} set={patch => draft.set({...data, cycle: {...data.cycle, ...patch}})} story={story} />
					</>
				) : own === 'phones' ? (
					<TickerPhonesForm phones={data.phones} set={patch => draft.set({...data, phones: {...data.phones, ...patch}})} story={story} />
				) : null
			}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Найти сообщение, слова, событие…"
			search={search}
			searchLabel="Найти сообщение"
			tools={row && <Tools down={move(1)} onCopy={() => insert(copyNews(news, row), at + 1)} onRemove={remove} onTry={() => onTry(row.name)} up={move(-1)} />}
		/>
	);
};

/** Живой образец: главный экран терминала с этой строкой. */
const TickerSample: React.FC<{cycle: boolean; folder?: string; phones: boolean; screen: string; story: ServiceProps['story']; text: string}> = ({cycle, folder, phones, screen, story, text}) => {
	const [refresh, setRefresh] = React.useState(0);
	const [demo, setDemo] = React.useState(0);
	const [thanks, setThanks] = React.useState(0);
	const first = React.useRef(true);
	const sample = React.useMemo(() => ({...story, passages: story.passages.map(p => (p.tags.includes(tickerTag) ? {...p, text} : p))}), [story, text]);

	React.useEffect(() => {
		if (first.current) {
			first.current = false;
			return undefined;
		}

		const timer = setTimeout(() => setRefresh(n => n + 1), 500);

		return () => clearTimeout(timer);
	}, [text]);

	return (
		<div className="kk-sample">
			<div className="kk-row">
				{cycle && (
					<button className="kk-button" onClick={() => setDemo(demo + 1)} type="button">
						Показать смену цикла
					</button>
				)}
				{phones && (
					<button className="kk-button" onClick={() => setThanks(thanks + 1)} type="button">
						Показать «Благодарность»
					</button>
				)}
				<span className="kk-where">Экран «{screen}»</span>
			</div>
			<SignalyAppearancePreview
				baseUrl={folder ? folderToFileUrl(folder) : undefined}
				cycleDemo={demo}
				mode="passage"
				passageId={story.passages.find(p => p.name === screen)?.id}
				refresh={refresh}
				story={sample}
				thanksDemo={thanks}
			/>
		</div>
	);
};
