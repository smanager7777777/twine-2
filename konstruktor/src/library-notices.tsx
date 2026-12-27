// Конструктор СИГНАЛЫ (КН-09; КН-В12 а): окно «Уведомления» — уведомления, аварии и сбои телефонов: список, карточка словами
// (что увидит игрок, кто присылает, чем снять), форма та же, что в Twine.

import * as React from 'react';
import {usePhoneL} from '../../src/dialogs/signaly-app/signaly-app-fields';
import {AppEventForm, TickerSettings} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {newItem} from '../../src/util/signaly/signaly-app-model';
import {CardPage, Fact, Group, PhoneText, Phrases, Pick, Shell, Tools, UseList} from './library';
import type {RecordsProps} from './library-view';
import {Listen} from './listen';
import {usesOf} from './model/uses';
import {listEdit, listIn} from './use-list';
import {settingsKey} from './library-service';

type Kind = 'alarms' | 'glitches' | 'notices';
const kinds: Kind[] = ['notices', 'alarms', 'glitches'];
const about: Record<Kind, {add: string; made: string; many: string; one: 'alarm' | 'glitch' | 'notice'; prefix: string; what: string; whatOf: string}> = {
	alarms: {add: 'Новая авария', made: 'Новая авария', many: 'Аварии', one: 'alarm', prefix: 'al', what: 'Авария', whatOf: 'аварию'},
	glitches: {add: 'Новый сбой', made: 'Новый сбой', many: 'Сбои', one: 'glitch', prefix: 'g', what: 'Сбой', whatOf: 'сбой'},
	notices: {add: 'Новое уведомление', made: 'Новое уведомление', many: 'Уведомления', one: 'notice', prefix: 'n', what: 'Уведомление', whatOf: 'уведомление'}
};
const fixes: Record<string, string> = {code: 'QR-кодом', line: 'проверкой линии', say: 'фразой вслух', shake: 'встряхнуть телефон', time: 'сам, когда выйдет время'};
/** В какой раздел «Приложения» попадает запись. */
export const noticeKind = (game: AppGame, id?: string): Kind | undefined => kinds.find(k => listIn(game, k).some(x => String(x.id) === id));

export const NoticesLibrary: React.FC<RecordsProps & {folder?: string; onCode: (label: string, data: AppGame) => void; onTryKind: (kind: 'alarm' | 'glitch' | 'notice', id: string) => void}> = p => {
	const {folder, game, id, ix, names, onCode, onGame, onOpen, onPick, onTryKind, story} = p;
	const l = usePhoneL();
	const [search, setSearch] = React.useState('');
	const [only, setOnly] = React.useState('');
	const q = search.trim().toLowerCase();
	const kind = noticeKind(game, id);
	const key: Kind = kind ?? ((only as Kind) || 'notices');
	const uses = kind && id ? usesOf(ix, {id, kind: about[kind].one}) : [];
	const edit = (k: Kind) => listEdit({game, group: () => 0, id, key: k, onGame, onPick, prefix: about[k].prefix, uses: k === kind ? uses.length : 0, what: about[k].whatOf});
	const ed = edit(key);
	const x = kind && ed.x;
	const add = (k: Kind) => {
		setSearch('');
		setOnly('');
		edit(k).add({...newItem[k](), name: about[k].made});
	};
	const usesFor = (k: Kind, item: AppGame) => usesOf(ix, {id: String(item.id), kind: about[k].one});
	/** Сам телефон или мастер: глава и минуты у уведомления, «случайно раз в…» у сбоя. */
	const itself = (k: Kind, item: AppGame) => (k === 'notices' ? Number(item.chapter) > 0 : k === 'glitches' ? Number(item.every) > 0 : false);
	const bad = (k: Kind, item: AppGame) =>
		k !== 'alarms' && k !== 'glitches' && ![item.title, item.text, item.img, item.mp3, item.video].some(v => String(v ?? '').trim())
			? 'Пустое: показывать нечего'
			: !itself(k, item) && !usesFor(k, item).some(u => !/^(убирает|снимает|новая)/.test(u.how))
			? 'Никто не вызывает: ни код, ни правило, ни задание'
			: undefined;
	const effects = (item: AppGame) =>
		(item.kind || 'visual') === 'visual' ? (Array.isArray(item.fx) ? item.fx : []).map((f: string) => l(`glitches.fxN.${f}`)).join(', ') || 'эффекты не выбраны' : l(`glitches.kinds.${item.kind}`);
	const flags = (item: AppGame) =>
		(['red', 'full', 'siren', 'vibrate', 'torch', 'jam'] as const)
			.filter(f => item[f] !== false)
			.map(f => l(`alarms.flag.${f}`))
			.join(', ');
	const note = (k: Kind, item: AppGame) => (k === 'notices' ? (Number(item.chapter) ? `глава ${item.chapter}${Number(item.minutes) ? `, через ${item.minutes} мин` : ''}` : 'по команде') : k === 'glitches' ? effects(item) : flags(item));
	const titleOf = (item: AppGame) => String(item.name || item.title || 'Без названия');
	const groups: Group[] = [
		...kinds
			.filter(k => !only || only === k)
			.map(k => ({
				addLabel: about[k].add,
				key: k,
				onAdd: () => add(k),
				rows: listIn(game, k)
					.filter(y => !q || `${titleOf(y)} ${y.title} ${y.text}`.toLowerCase().includes(q))
					.map(y => ({bad: bad(k, y), id: String(y.id), note: note(k, y), title: titleOf(y)})),
				title: about[k].many
			})),
		{key: 'ticker', plain: true, rows: [{id: settingsKey, note: 'скорость, лента, реклама', title: 'Бегущая строка телефона'}], title: 'Настройки'}
	];
	const whom = (item: AppGame) => names.people(item.to ?? item.who, 'всем');

	return (
		<Shell
			add={{label: about[key].what, run: () => add(key)}}
			center={
				x ? (
					<CardPage note={about[key].what} testId="notice-card" title={titleOf(x)}>
						{bad(key, x) && <p className="kk-notice">{bad(key, x)}.</p>}
						<div className="kk-card-cols">
							<div className={`kk-phone-card ${key === 'alarms' && x.red !== false ? 'kk-red' : ''}`}>
								{key !== 'glitches' && <h3>{x.title || 'Без заголовка'}</h3>}
								<p>
									<PhoneText text={x.text || (key === 'glitches' ? 'Без текста: видно только сам сбой' : '')} />
								</p>
							</div>
							<dl className="kk-facts">
								{key === 'notices' && (
									<>
										<Fact label="Кому">{whom(x)}</Fact>
										<Fact label="Когда">{Number(x.chapter) ? `сам телефон: глава ${x.chapter}, через ${Number(x.minutes) || 0} мин` : 'когда его пришлют'}</Fact>
										{x.mp3 && (
											<Fact label="Звук">
												<Listen file={`media/app/${x.mp3}`} folder={folder} />
											</Fact>
										)}
										{x.img && <Fact label="Картинка">{x.img}</Fact>}
										{x.video && <Fact label="Видео">{x.video}</Fact>}
										<Fact label="Потом">{x.save === false ? 'не сохраняется' : `остаётся в файлах${x.folder ? `, папка «${x.folder}»` : ''}`}</Fact>
										{x.ticker && <Fact label="Бегущая строка">да</Fact>}
									</>
								)}
								{key === 'alarms' && <Fact label="Как выглядит">{flags(x) || 'только текст'}</Fact>}
								{key === 'glitches' && (
									<>
										<Fact label="Что видно">{effects(x)}</Fact>
										<Fact label="Сколько">{Number(x.seconds) ? `${x.seconds} с` : 'пока не уберут'}</Fact>
										<Fact label="Проходит">{`${fixes[x.fix || 'time'] ?? x.fix}${x.fix === 'say' && x.say ? ` — «${x.say}»` : ''}`}</Fact>
										{Number(x.every) > 0 && <Fact label="Случайно">{`примерно раз в ${x.every} мин — ${names.people(x.who, 'у любого')}`}</Fact>}
										{listIn(x, 'fixActions').length > 0 && (
											<Fact label="Когда убрали">
												<Phrases items={listIn(x, 'fixActions').map(a => names.action(a, true))} />
											</Fact>
										)}
									</>
								)}
							</dl>
						</div>
						<UseList empty={itself(key, x) ? 'Никто: приходит само.' : 'Никто. Добавьте действие коду, правилу или заданию.'} onOpen={onOpen} title="Где используется" uses={uses} />
					</CardPage>
				) : (
					<CardPage testId="notice-card" title={id === settingsKey ? 'Бегущая строка телефона' : 'Уведомления, аварии, сбои'}>
						<p className="kk-empty">Всё, что само появляется на телефоне: окно с текстом, красная авария, искажение экрана. Выберите слева или добавьте новое кнопкой «+».</p>
					</CardPage>
				)
			}
			current={x ? id : id === settingsKey ? settingsKey : undefined}
			empty="Ничего не нашлось."
			filters={<Pick all="Все" label="Что показать" onChange={setOnly} options={kinds.map((k): [string, string] => [k, about[k].many])} value={only} />}
			form={x ? <AppEventForm addCode={onCode} game={game} key={id} set={ed.set} story={story} sub={key} x={x} /> : id === settingsKey ? <TickerSettings game={game} setGame={onGame} /> : null}
			groups={groups}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q || !!only}
			placeholder="Найти уведомление, аварию, сбой…"
			search={search}
			searchLabel="Найти уведомление"
			tools={x && <Tools down={ed.down} onCopy={ed.copy} onRemove={ed.remove} onTry={() => onTryKind(about[key].one, id!)} up={ed.up} />}
		/>
	);
};
