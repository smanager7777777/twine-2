// Конструктор СИГНАЛЫ (КН-10): «Взять новое из файла агента» — слева список отличий, в середине «было — стало» словами, у
// экранов — ещё и картинками. Новое отмечено, моё остаётся; спорное — рядом мой вариант и вариант агента.

import * as React from 'react';
import type {Story} from '../../src/store/stories';
import {storyFromTwee} from '../../src/util/twee';
import {bridge} from './bridge';
import {CardPage} from './library';
import {LiveScreen} from './live-screen';
import {areas, ChangeWords, changeWords, Line, WordsContext} from './model/change-words';
import {parseParts} from './model/parts';
import {splitWhole} from './model/pieces';
import {Change, Compared, compareStories, Picks, takeChanges} from './model/take';
import type {Project} from './project';
import {wordsContext} from './words-context';

interface Item {
	change: Change;
	words: ChangeWords;
}

interface Loaded {
	path: string;
	text: string;
	mine: string;
	theirs: Story;
	compared: Compared;
	items: Item[];
	words: WordsContext;
}

type Choice = '' | 'merged' | 'theirs';

/** Что выбрано, пока автор не решила сама: новое — взять, спорное — сложить, а если не складывается — моё. */
const start = (c: Change): Choice => (c.state === 'new' ? 'theirs' : c.merged ? 'merged' : '');

const many = (n: number, one: string, few: string, lot: string) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : lot}`;

const Side: React.FC<{lines: Line[]; side: 'now' | 'was'}> = ({lines, side}) => (
	<dl className="kk-diff">
		{lines.map((l, i) => (
			<div key={i}>
				<dt>{l.label}</dt>
				<dd>{l[side] || <span className="kk-where">—</span>}</dd>
			</div>
		))}
	</dl>
);

const Lines: React.FC<{lines: Line[]; now: string; was: string}> = ({lines, now, was}) => {
	const [all, setAll] = React.useState(false);
	const shown = all ? lines : lines.slice(0, 14);

	return (
		<>
			<table className="kk-was">
				<thead>
					<tr>
						<th scope="col">Что</th>
						<th scope="col">{was}</th>
						<th scope="col">{now}</th>
					</tr>
				</thead>
				<tbody>
					{shown.map((l, i) => (
						<tr key={i}>
							<th scope="row">{l.label}</th>
							<td>{l.was || <span className="kk-where">—</span>}</td>
							<td>{l.now || <span className="kk-where">—</span>}</td>
						</tr>
					))}
				</tbody>
			</table>
			{shown.length < lines.length && (
				<button className="kk-link" onClick={() => setAll(true)} type="button">
					Показать ещё {lines.length - shown.length}
				</button>
			)}
		</>
	);
};

/** Экран картинкой: как он выглядит с этим текстом. */
const Picture: React.FC<{folder?: string; name: string; story: Story; whole: string}> = ({folder, name, story, whole}) => {
	const {tags, text} = splitWhole(whole);
	const old = story.passages.find(p => p.name === name);
	const made = React.useMemo(() => {
		const passage = {...(old ?? {...story.passages[0], id: `take-${name}`, name}), tags, text};

		return {passage, story: {...story, passages: old ? story.passages.map(p => (p === old ? passage : p)) : [...story.passages, passage]}};
	}, [name, old, story, text]); // eslint-disable-line
	const parts = React.useMemo(() => parseParts(text), [text]);
	const nothing = () => {};

	return <LiveScreen baseUrl={folder} choice={{}} onDrop={nothing} onEdit={nothing} onLabel={nothing} onPick={nothing} onProperties={nothing} parts={parts} passage={made.passage} readOnly selected={undefined} story={made.story} whole={false} />;
};

export const TakeView: React.FC<{baseUrl?: string; onDone: (note: string) => void; project: Project}> = ({baseUrl, onDone, project}) => {
	const story = project.story!;
	const [loaded, setLoaded] = React.useState<Loaded>();
	const [error, setError] = React.useState('');
	const [busy, setBusy] = React.useState(false);
	const [choices, setChoices] = React.useState<Record<string, Choice>>({});
	const [current, setCurrent] = React.useState('');
	const [only, setOnly] = React.useState(false);
	/** Что меняли обе стороны, — ещё не просмотрено автором. */
	const [seen, setSeen] = React.useState<Record<string, boolean>>({});

	async function pick() {
		setError('');
		try {
			const file = await bridge().pick();

			if (!file) {
				return;
			}
			setBusy(true);
			// Окно успевает сказать «сравниваю»: на большой истории это секунда.
			await new Promise(done => setTimeout(done, 30));

			const mine = project.text();
			const theirs = storyFromTwee(file.text);

			if (!theirs.passages.length) {
				throw new Error('В этом файле нет ни одного экрана.');
			}

			const compared = compareStories(mine, file.text);
			const words = wordsContext(story, theirs);
			const items = compared.changes
				.map(change => ({change, words: changeWords(change, words)}))
				.sort((a, b) => areas.indexOf(a.words.area) - areas.indexOf(b.words.area) || a.words.title.localeCompare(b.words.title, 'ru', {numeric: true}));

			setChoices(Object.fromEntries(items.map(i => [i.change.key, start(i.change)])));
			setSeen({});
			setLoaded({compared, items, mine, path: file.path, text: file.text, theirs, words});
			setCurrent((items.find(i => i.change.state === 'both') ?? items[0])?.change.key ?? '');
		} catch (e) {
			setError(`Файл не прочитался: ${(e as Error).message}`);
		} finally {
			setBusy(false);
		}
	}

	const {compared, items} = loaded ?? {compared: undefined, items: [] as Item[]};
	const both = items.filter(i => i.change.state === 'both');
	const taken = items.filter(i => choices[i.change.key]);
	const item = items.find(i => i.change.key === current);
	const shown = only ? both : items;
	const set = (keys: string[], to: (i: Item) => Choice) => setChoices(old => ({...old, ...Object.fromEntries(items.filter(i => keys.includes(i.change.key)).map(i => [i.change.key, to(i)]))}));
	const open = (key: string) => {
		setCurrent(key);
		setSeen(old => ({...old, [key]: true}));
	};

	async function take() {
		if (!loaded || project.text() !== loaded.mine) {
			setError('Пока окно было открыто, история поменялась. Выберите файл ещё раз — список пересчитается.');
			return;
		}

		const picks = Object.fromEntries(Object.entries(choices).filter(([, c]) => c)) as Picks;

		await project.replace(takeChanges(loaded.mine, loaded.text, loaded.compared, picks));
		setLoaded(undefined);
		onDone(`Взято: ${taken.length}, осталось моим: ${items.length - taken.length}. Прежний вид истории — в папке копий; вернуть сразу — кнопка ↶.`);
	}

	if (!loaded) {
		return (
			<main className="kk-page" data-testid="take">
				<CardPage note="то, что агент сделал в сессии, — в мою историю" title="Взять новое из файла агента">
					<p>Выберите файл истории (.twee), который прислал агент. Программа сравнит его с вашей историей и покажет список: что поменял агент, где и как было раньше. Ваши правки остаются; ничего не меняется, пока вы не нажмёте «Взять отмеченное».</p>
					<div className="kk-row">
						<button className="kk-button kk-main" disabled={busy} onClick={pick} type="button">
							{busy ? 'Сравниваю…' : 'Выбрать файл агента…'}
						</button>
					</div>
					{error && <p className="kk-notice">{error}</p>}
				</CardPage>
			</main>
		);
	}

	const own = compared!.own.length;
	const variants = item && item.change.state === 'both';
	const {mine, theirs} = item?.change ?? {};
	const mix = item && item.change.merged ? changeWords({...item.change, state: 'new', theirs: item.change.merged.text}, loaded.words) : undefined;

	return (
		<>
			<aside className="kk-left kk-library" data-testid="take-list">
				<div className="kk-column-head kk-stack">
					<div className="kk-row">
						<button className="kk-button kk-main" disabled={!taken.length} onClick={take} type="button">
							Взять отмеченное ({taken.length})
						</button>
						<button className="kk-button" onClick={() => setLoaded(undefined)} type="button">
							Не брать
						</button>
					</div>
					{both.length > 0 && (
						<label className="kk-check">
							<input checked={only} onChange={e => setOnly(e.target.checked)} type="checkbox" /> только спорное ({both.length})
						</label>
					)}
				</div>
				<div className="kk-scroll">
					{areas
						.filter(a => shown.some(i => i.words.area === a))
						.map(a => {
							const list = shown.filter(i => i.words.area === a);
							const all = list.every(i => choices[i.change.key]);

							return (
								<section key={a}>
									<div className="kk-chapter">
										<label className="kk-chapter-name kk-check">
											<input
												aria-label={`Взять всё: ${a}`}
												checked={all}
												onChange={e => set(list.map(i => i.change.key), i => (e.target.checked ? start(i.change) || 'theirs' : ''))}
												type="checkbox"
											/>{' '}
											{a} <span className="kk-count">{list.length}</span>
										</label>
									</div>
									{list.map(i => (
										<div className="kk-take" key={i.change.key}>
											<input
												aria-label={`Взять: ${i.words.title}`}
												checked={!!choices[i.change.key]}
												onChange={e => set([i.change.key], x => (e.target.checked ? start(x.change) || 'theirs' : ''))}
												type="checkbox"
											/>
											<button aria-current={i.change.key === current} className="kk-screen kk-row-item" onClick={() => open(i.change.key)} title={i.words.title} type="button">
												<span className="kk-screen-name">
													{i.words.title}
													<small>{i.words.what}</small>
												</span>
												{i.change.state === 'both' && (
													<span className={`kk-both${seen[i.change.key] ? ' kk-seen' : ''}`} title="Меняли и вы, и агент">
														спорное
													</span>
												)}
											</button>
										</div>
									))}
								</section>
							);
						})}
				</div>
			</aside>
			<main className="kk-page" data-testid="take">
				{error && <p className="kk-notice">{error}</p>}
				{!items.length ? (
					<CardPage note={loaded.path.split(/[\\/]/).pop()} title="Нового нет">
						<p>{own ? `В файле агента нет ничего, чего нет у вас. Ваших правок, которых нет у агента: ${own}.` : 'Файлы одинаковые.'}</p>
						<div className="kk-row">
							<button className="kk-button" onClick={() => setLoaded(undefined)} type="button">
								Другой файл…
							</button>
						</div>
					</CardPage>
				) : (
					<>
						<p className="kk-banner" data-testid="take-sum">
							{compared!.foreign ? <b>Похоже, это другая игра: общего почти нет. </b> : null}
							{compared!.older ? <b>Этот файл старше того, что вы уже взяли. </b> : null}
							{many(items.length, 'отличие', 'отличия', 'отличий')}
							{compared!.about && ` — ${compared!.about}`}. {both.length ? `Спорных: ${both.length} — их меняли и вы, и агент. ` : 'Спорных нет. '}
							{own ? `Ваших правок, которых нет у агента: ${own} — они остаются.` : ''}
						</p>
						{item && (
							<CardPage note={item.words.area} title={item.words.title}>
								{variants ? (
									<>
										<fieldset className="kk-variants">
											<legend>{item.change.was === undefined ? 'Отличается, а кто менял последним — неизвестно. Что оставить?' : 'Меняли и вы, и агент. Что оставить?'}</legend>
											{item.change.merged && (
												<label>
													<input checked={choices[current] === 'merged'} name="variant" onChange={() => set([current], () => 'merged')} type="radio" /> {item.change.merged.clean ? 'Обе правки — они в разных местах' : 'Сложить: где правили одно и то же — моё'}
												</label>
											)}
											<label>
												<input checked={!choices[current]} name="variant" onChange={() => set([current], () => '')} type="radio" /> {mine === undefined ? 'Моё — без этого (у меня удалено)' : 'Моё'}
											</label>
											<label>
												<input checked={choices[current] === 'theirs'} name="variant" onChange={() => set([current], () => 'theirs')} type="radio" /> {theirs === undefined ? 'Агента — без этого (он удалил)' : 'Агента'}
											</label>
										</fieldset>
										<div className="kk-two">
											<section>
												<h3>Моё</h3>
												<Side lines={item.words.lines} side="was" />
											</section>
											<section>
												<h3>Агента</h3>
												<Side lines={item.words.lines} side="now" />
											</section>
										</div>
										{mix && choices[current] === 'merged' && (
											<>
												<h3>Что поменяется у меня, если сложить</h3>
												<Lines lines={mix.lines} now="Станет" was="Сейчас у меня" />
											</>
										)}
									</>
								) : (
									<Lines lines={item.words.lines} now={theirs === undefined ? 'Станет: удалено' : 'Стало у агента'} was={mine === undefined ? 'У меня нет' : 'Было'} />
								)}
								{item.words.screen && (
									<div className="kk-two kk-pictures">
										<section>
											<h3>{variants ? 'Моё' : 'Было'}</h3>
											{mine === undefined ? <p className="kk-empty">Экрана нет.</p> : <Picture folder={baseUrl} name={item.words.screen} story={story} whole={mine} />}
										</section>
										<section>
											<h3>{variants && choices[current] === 'merged' ? 'Сложенное' : variants ? 'Агента' : 'Стало'}</h3>
											{theirs === undefined ? (
												<p className="kk-empty">Экрана нет.</p>
											) : (
												<Picture folder={baseUrl} name={item.words.screen} story={story} whole={choices[current] === 'merged' ? item.change.merged!.text : theirs} />
											)}
										</section>
									</div>
								)}
							</CardPage>
						)}
					</>
				)}
			</main>
		</>
	);
};
