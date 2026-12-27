// Конструктор СИГНАЛЫ (КН-11; КН-В15 а): окна «Главы», «Вещества» (вещества, зависимости, шкафчик, лотки) и «Психотесты» — список,
// карточка словами, проба; формы те же, что во вкладках окна «Приложение» Twine.

import * as React from 'react';
import {usePhoneL} from '../../src/dialogs/signaly-app/signaly-app-fields';
import {BoxForm, CabinetForm, DepFadeField, DepForm, ResForm} from '../../src/dialogs/signaly-app/signaly-app-needs-tab';
import {PsyForm} from '../../src/dialogs/signaly-app/signaly-app-scenes-tab';
import {ChapterForm, usedCodes} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {newChapter, randomDigits, uid} from '../../src/util/signaly/signaly-app-model';
import {normFlow} from '../../src/util/signaly/signaly-app-flow';
import {depLines, normCabinet, normDep, normRes} from '../../src/util/signaly/signaly-app-needs';
import {normPsy} from '../../src/util/signaly/signaly-app-scenes';
import {CardPage, Fact, Group, PhoneText, Phrases, Shell, Tools, UseList} from './library';
import type {RecordsProps} from './library-view';
import {Place, RecordKind, Use, usesOf} from './model/uses';
import {listEdit, listIn} from './use-list';

type Props = RecordsProps & {onTryKind: (kind: RecordKind, id: string) => void};

const minutes = (n: number) => `${n} мин`;
const many = (n: number, one: string, few: string, more: string) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : more}`;

/* ----- Главы ----- */

export const ChaptersLibrary: React.FC<Props & {onRun: () => void}> = ({game, id, ix, onGame, onOpen, onPick, onRun, onTryKind, table}) => {
	const l = usePhoneL();
	const [q, setQ] = React.useState('');
	const list = listIn(game, 'chapters');
	const at = Math.min(Math.max(0, Number(id || 1) - 1), list.length - 1);
	const x = list[at];
	const put = (chapters: AppGame[]) => onGame({...game, chapters});
	const add = () => {
		put([...list, newChapter(list[list.length - 1], list.length + 1, usedCodes(game, table))]);
		onPick(String(list.length + 1));
	};
	const flow = x && normFlow(x, at, list.length);
	// Файлы и коды лежат не в настройках телефонов, а в своих местах — считаем по игре целиком.
	const own = (key: string) => listIn(ix.game, key).filter(y => (y.chapter === undefined || y.chapter === '' ? 1 : Number(y.chapter) || 0) === at + 1).length;
	const uses = x?.code ? usesOf(ix, {code: String(x.code), id: '', kind: 'code'}).filter(u => u.what !== 'Глава') : [];
	const title = (c: AppGame, i: number) => String(c.name || `Глава ${i + 1}`);

	return (
		<Shell
			add={{label: 'Глава', run: add}}
			center={
				x ? (
					<CardPage note={`Глава ${at + 1} из ${list.length}`} testId="chapter-card" title={title(x, at)}>
						<dl className="kk-facts kk-wide">
							<Fact label="Начинается">{at ? `${x.code ? `кодом ${x.code}` : 'только с пульта мастера: кода перехода нет'} или с пульта мастера` : 'с начала игры, когда мастер включит её на пульте'}</Fact>
							{at > 0 && x.message && (
								<Fact label="Телефон скажет">
									<PhoneText text={x.message} />
								</Fact>
							)}
							<Fact label="Длится">{flow!.limit ? `не дольше ${minutes(flow!.limit)}: дальше день кончается сам` : 'пока не закончат: предела нет'}</Fact>
							<Fact label="После конца дня">{flow!.pause ? 'пауза до следующей главы' : 'сразу дальше, без паузы'}</Fact>
							<Fact label="Интерлюдия">{flow!.inter.on ? `есть, тем для разговора — ${flow!.inter.topics.length}` : 'нет'}</Fact>
							<Fact label="Помехи на телефоне">{l(`chapters.jamN.${Number(x.jam) || 0}`)}</Fact>
							<Fact label="Внутри">
								{[many(own('tasks'), 'задание', 'задания', 'заданий'), many(own('blocks'), 'файл', 'файла', 'файлов'), many(own('codes'), 'код', 'кода', 'кодов')].join(', ')}
							</Fact>
						</dl>
						<UseList onOpen={onOpen} title="Где ещё этот код" uses={uses} />
						<p className="kk-empty">Порядок экранов терминала по главам — в «Экранах», слева. Здесь — главы самой игры: они идут по порядку, номер меняется вместе с местом.</p>
					</CardPage>
				) : (
					<CardPage title="Главы">
						<p className="kk-empty">Глав ещё нет. Добавьте первую.</p>
					</CardPage>
				)
			}
			current={x && String(at + 1)}
			empty="Глав ещё нет."
			form={x && <ChapterForm chapters={list} i={at} key={at} set={patch => put(list.map((y, k) => (k === at ? {...y, ...patch} : y)))} />}
			groups={[{key: 'chapters', rows: list.map((c, i) => ({id: String(i + 1), note: i ? (c.code ? `код ${c.code}` : 'без кода перехода') : 'начало игры', title: title(c, i)})).filter(r => r.title.toLowerCase().includes(q.trim().toLowerCase())), title: 'Главы игры'}]}
			onPick={onPick}
			onSearch={setQ}
			open
			placeholder="Найти главу"
			search={q}
			searchLabel="Найти главу"
			tools={
				x && (
					<Tools
						onRemove={
							at > 0 && at === list.length - 1
								? () => {
										if (window.confirm(`Удалить главу «${title(x, at)}»? Её задания, файлы и коды останутся с номером ${at + 1}. Вернуть можно кнопкой ↶.`)) {
											put(list.slice(0, -1));
											onPick(String(at));
										}
									}
								: undefined
						}
						onTry={() => onTryKind('chapter', String(at + 1))}
					>
						<button className="kk-button" onClick={onRun} title="Программа сама проходит главу и показывает, где остановилось" type="button">
							Прогнать…
						</button>
					</Tools>
				)
			}
		/>
	);
};

/* ----- Вещества и зависимости ----- */

type NeedKind = 'boxes' | 'deps' | 'res';
const needs: Record<NeedKind, {add: string; made: string; many: string; one: RecordKind; prefix: string; what: string; whatOf: string}> = {
	boxes: {add: 'Новый лоток', made: 'Новый лоток', many: 'Лотки с веществом', one: 'box', prefix: 'bx', what: 'Лоток с веществом', whatOf: 'лоток'},
	deps: {add: 'Новая зависимость', made: 'Новая зависимость', many: 'Зависимости', one: 'dep', prefix: 'dp', what: 'Зависимость', whatOf: 'зависимость'},
	res: {add: 'Новое вещество', made: 'Новое вещество', many: 'Вещества', one: 'res', prefix: 'rs', what: 'Вещество', whatOf: 'вещество'}
};
const needKinds: NeedKind[] = ['res', 'deps', 'boxes'];

export const NeedsLibrary: React.FC<Props> = p => {
	const {game, id, ix, names, onGame, onOpen, onPick, onTryKind, story, table} = p;
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const kind = needKinds.find(k => listIn(game, k).some(y => String(y.id) === id));
	const key: NeedKind = kind ?? 'res';
	const uses = kind && id ? usesOf(ix, {id, kind: needs[kind].one}) : [];
	const edit = (k: NeedKind) => listEdit({game, group: () => 0, id, key: k, onGame, onPick, prefix: needs[k].prefix, uses: k === kind ? uses.length : 0, what: needs[k].whatOf});
	const ed = edit(key);
	const x = kind && ed.x;
	const add = (k: NeedKind) => {
		setSearch('');
		edit(k).add({
			id: uid(needs[k].prefix),
			name: needs[k].made,
			...(k === 'res' ? {var: ''} : k === 'deps' ? {acc: listIn(game, 'accounts')[0]?.id ?? '', res: []} : {code: randomDigits(6, usedCodes(game, table)), text: ''})
		});
	};
	const cab = normCabinet(game.cabinet);
	const resName = (r: unknown) => `«${listIn(game, 'res').find(y => y.id === r)?.name ?? 'удалено'}»`;
	const note = (k: NeedKind, y: AppGame) => (k === 'deps' ? names.people(y.acc ? [y.acc] : [], 'не выбрано, чья') : k === 'res' ? (y.var ? `счётчик ${names.variable(y.var)}` : 'счётчик не выбран') : y.code ? `код ${y.code}` : 'без QR-кода');
	const bad = (k: NeedKind, y: AppGame) =>
		k === 'deps' ? (!y.acc ? 'Не выбрано, чья это зависимость' : !(y.res ?? []).length && !y.say && !y.any ? 'Нечем снять: выберите вещество или «высказаться»' : undefined) : k === 'res' ? (y.var ? undefined : 'Не выбран счётчик: сколько его у персонажа') : y.code ? undefined : 'Нет QR-кода';
	const groups: Group[] = [
		...needKinds.map(k => ({
			addLabel: needs[k].add,
			key: k,
			onAdd: () => add(k),
			rows: listIn(game, k)
				.filter(y => !q || `${y.name} ${note(k, y)}`.toLowerCase().includes(q))
				.map(y => ({bad: bad(k, y), id: String(y.id), note: note(k, y), title: String(y.name || 'Без названия')})),
			title: needs[k].many
		})),
		{
			key: 'common',
			plain: true,
			rows: [
				{id: '#cabinet', note: cab.on ? cab.name : 'нет в игре', title: 'Медицинский шкаф'},
				{id: '#fade', note: game.depFade ? names.variable(game.depFade) : 'не выбрано', title: 'Когда тяга угасает у всех'}
			],
			title: 'Общее'
		}
	];
	const d = x && key === 'deps' ? normDep(x) : undefined;
	const r = x && key === 'res' ? normRes(x) : undefined;
	const lines = (title: string, text: string) =>
		depLines(text).length > 0 && (
			<div aria-label={title} className="kk-phone-card" role="group">
				<h3>{title}</h3>
				{depLines(text).map((y, i) => (
					<p key={i}>
						{y.text}
						{y.btn && ` [ ${y.btn} ]`}
					</p>
				))}
			</div>
		);

	return (
		<Shell
			add={{label: needs[key].what.split(' ')[0], run: () => add(key)}}
			center={
				x ? (
					<CardPage note={needs[key].what} testId="need-card" title={x.name || 'Без названия'}>
						{bad(key, x) && <p className="kk-notice">{bad(key, x)}.</p>}
						{d && (
							<>
								<dl className="kk-facts kk-wide">
									<Fact label="У кого">{names.people(d.acc ? [d.acc] : [], 'не выбрано')}</Fact>
									<Fact label="Начинается">{`глава ${d.fromCh}, через ${minutes(d.fromMin)} от начала`}</Fact>
									<Fact label="Нарастает">{`новое напоминание через ${d.steps.join(', ')} мин; последнее повторяется — это пик`}</Fact>
									<Fact label="Чем снять">
										{[d.res.length ? `веществом ${d.res.map(resName).join(', ')}` : '', d.any ? 'любым веществом' : '', d.say ? `высказаться${d.sayTo ? `: ${names.people([d.sayTo], '')}` : ' кому угодно'}` : ''].filter(Boolean).join('; ') || 'нечем'}
									</Fact>
									<Fact label="Потом покой">{`по главам: ${d.gap.join(', ')} мин`}</Fact>
									{d.lateCh > 0 && <Fact label="В конце">{`с главы ${d.lateCh} — один раз, без последствий`}</Fact>}
								</dl>
								<div className="kk-card-cols">
									{lines('Слабо', d.lines1)}
									{lines('Сильнее', d.lines2)}
									{lines('Пик', d.lines3)}
								</div>
							</>
						)}
						{r && (
							<div className="kk-card-cols">
								<div aria-label="Как на телефоне" className="kk-phone-card" role="group">
									<h3>{r.name}</h3>
									<p>
										<PhoneText text={r.desc || 'Без описания'} />
									</p>
								</div>
								<dl className="kk-facts">
									<Fact label="Сколько есть">{r.var ? `считает ${names.variable(r.var)}: у каждого своё` : 'счётчик не выбран'}</Fact>
									<Fact label="Приняли">{r.takeActions.length ? <Phrases items={r.takeActions.map((a: AppGame) => names.action(a, true))} /> : r.takeText || 'только уходит одно'}</Fact>
									{r.voice && <Fact label="Голосом">«{r.voice}»</Fact>}
									{r.denyCh > 0 && <Fact label="Не действует">{`с главы ${r.denyCh}${r.denyText ? ` — «${r.denyText}»` : ''}`}</Fact>}
								</dl>
							</div>
						)}
						{key === 'boxes' && (
							<dl className="kk-facts kk-wide">
								<Fact label="QR-код">{x.code || 'нет'}</Fact>
								<Fact label="Что увидят">{x.text || 'ничего'}</Fact>
								{x.var && <Fact label="Хранилище">{`сколько отдали ${x.res ? resName(x.res) : ''} — считает ${names.variable(x.var)}`}</Fact>}
							</dl>
						)}
						<UseList empty="Больше ни с чем не связано." onOpen={onOpen} title="Где используется" uses={uses} />
					</CardPage>
				) : id === '#cabinet' ? (
					<CardPage note="общий на корабль" testId="need-card" title={cab.name || 'Медицинский шкаф'}>
						{cab.on ? (
							<dl className="kk-facts kk-wide">
								<Fact label="Внутри">{cab.res ? resName(cab.res) : 'не выбрано'}</Fact>
								<Fact label="Сколько осталось">{cab.var ? `считает ${names.variable(cab.var)}` : 'счётчик не выбран'}</Fact>
								<Fact label="Выдаёт">{names.people(cab.medic ? [cab.medic] : [], 'никто не выбран')}</Fact>
								<Fact label="Взломали">{cab.breakActions.length ? <Phrases items={cab.breakActions.map((a: AppGame) => names.action(a, true))} /> : 'ничего больше не случится'}</Fact>
							</dl>
						) : (
							<p className="kk-empty">Шкафа в игре нет. Включается справа.</p>
						)}
					</CardPage>
				) : id === '#fade' ? (
					<CardPage note="для всех зависимостей сразу" title="Когда тяга угасает у всех">
						<p>{game.depFade ? `Когда ${names.variable(game.depFade)} не пусто, а вещества больше нет, у всех появляются фразы угасания, и после четвёртой тяга уходит навсегда.` : 'Счётчик не выбран: тяга сама не угасает.'}</p>
					</CardPage>
				) : (
					<CardPage title="Вещества и зависимости">
						<p className="kk-empty">Вещество — то, что принимают. Зависимость — тяга одного персонажа: когда начинается, что он видит и чем её снять. Выберите запись слева или добавьте новую.</p>
					</CardPage>
				)
			}
			current={id}
			empty="Веществ и зависимостей ещё нет."
			form={
				x ? (
					key === 'deps' ? (
						<DepForm dep={x} key={x.id} set={ed.set} story={story} table={table} />
					) : key === 'res' ? (
						<ResForm key={x.id} res={x} set={ed.set} />
					) : (
						<BoxForm box={x} key={x.id} set={ed.set} />
					)
				) : id === '#cabinet' ? (
					<CabinetForm game={game} setGame={onGame} />
				) : id === '#fade' ? (
					<DepFadeField game={game} setGame={onGame} />
				) : undefined
			}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Название или персонаж"
			search={search}
			searchLabel="Найти вещество или зависимость"
			tools={x && <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTryKind(needs[key].one, String(x.id))} up={ed.up} />}
		/>
	);
};

/* ----- Психотесты ----- */

export const PsyLibrary: React.FC<Props> = ({game, id, ix, names, onGame, onOpen, onPick, onTryKind, story}) => {
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const uses: Use[] = id ? usesOf(ix, {id, kind: 'psy'}) : [];
	const ed = listEdit({game, group: () => 0, id, key: 'psy', onGame, onPick, prefix: 'ps', uses: uses.length, what: 'тест'});
	const {x} = ed;
	const t = x && normPsy(x);
	const add = () => {
		setSearch('');
		ed.add({by: '', id: uid('ps'), steps: [], title: 'Новый тест', who: []});
	};
	const bad = (y: AppGame) => (!y.by ? 'Не выбран ведущий' : !normPsy(y).steps.length ? 'Нет вопросов' : undefined);

	return (
		<Shell
			add={{label: 'Тест', run: add}}
			center={
				t ? (
					<CardPage note={`Психотест, глава ${t.ch}`} testId="psy-card" title={t.title || 'Без названия'}>
						{bad(x!) && <p className="kk-notice">{bad(x!)}.</p>}
						<dl className="kk-facts kk-wide">
							<Fact label="Ведёт">{names.people(t.by ? [t.by] : [], 'никто не выбран')}</Fact>
							<Fact label="Кого спрашивают">{names.people(t.who, 'любого, чей бейдж отсканируют')}</Fact>
							<Fact label="Вспышка">{`другая картинка на ${t.flashSec} с`}</Fact>
							<Fact label="После теста">{t.doneActions.length ? <Phrases items={t.doneActions.map((a: AppGame) => names.action(a, true))} /> : 'только вывод'}</Fact>
						</dl>
						<h3>Вопросы</h3>
						<ol className="kk-questions">
							{t.steps.map((s: AppGame, i: number) => (
								<li key={i}>
									<b>{s.q || 'без вопроса'}</b>
									<ul>
										{s.a.map((a: AppGame, n: number) => (
											<li key={n}>
												{a.short || '—'}
												{a.long && <span className="kk-where"> — {a.long}</span>}
												{a.stop && <em> · через 10 секунд телефон покажет «не говори»</em>}
											</li>
										))}
									</ul>
								</li>
							))}
						</ol>
						<UseList onOpen={(place: Place) => onOpen(place)} title="Где используется" uses={uses} />
					</CardPage>
				) : (
					<CardPage title="Психотесты">
						<p className="kk-empty">Ведущий сканирует бейдж и спрашивает вслух, у опрашиваемого меняются картинки. Выберите тест слева или добавьте новый.</p>
					</CardPage>
				)
			}
			current={x && id}
			empty="Тестов ещё нет."
			form={x && <PsyForm key={x.id} set={ed.set} story={story} test={x} />}
			groups={[
				{
					addLabel: 'Новый тест',
					key: 'psy',
					onAdd: add,
					rows: ed.list
						.filter(y => !q || JSON.stringify([y.title, normPsy(y).steps]).toLowerCase().includes(q))
						.map(y => ({bad: bad(y), id: String(y.id), note: `ведёт ${names.people(y.by ? [y.by] : [], '—')}, вопросов ${normPsy(y).steps.length}`, title: String(y.title || 'Без названия')})),
					title: 'Тесты'
				}
			]}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Название или слово вопроса"
			search={search}
			searchLabel="Найти тест"
			tools={x && <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTryKind('psy', String(x.id))} up={ed.up} />}
		/>
	);
};
