// Конструктор СИГНАЛЫ (КН-07): окно «Коды» — слева QR-коды (один напечатанный код — одна строка, внутри — что он делает
// разными приборами и в разных главах), персонажи и ответы терминала; в середине сам QR и карточка словами; справа —
// форма, та же, что в Twine.

import * as React from 'react';
import {CodeForm, codeProblems, CodeTextsForm, PersonForm, usedCodesOf, withoutPerson, withPerson} from '../../src/dialogs/signaly-codes/signaly-code-form';
import {Story} from '../../src/store/stories';
import type {AppGame} from '../../src/util/signaly/signaly-app';
import {jsonText} from '../../src/util/signaly/signaly-app';
import {AppRefs, badgeCode, normCode, parseObject, randomDigits, uid} from '../../src/util/signaly/signaly-app-model';
import {CodeTable, newPerson, TableCode} from '../../src/util/signaly/signaly-codes';
import {i18n} from '../../src/util/i18n';
import {useDict} from './dict';
import {Fact, Group, GroupList, PhoneText, Phrases, QrPicture, UseList} from './library';
import {parseCond} from './model/cond';
import {actionPhrase, condPhrase, plainText} from './model/names';
import {codeActions, codeLimits, codeTool, PhoneNames, taskChapter} from './model/phone-phrases';
import {Place, UseIndex, usesOf} from './model/uses';
import {goodName} from './model/wire';

/** Часть кода для телефона; разбор одинакового текста — один раз. */
const cache = new Map<string, AppGame | undefined>();

export function phoneOf(c: TableCode): AppGame | undefined {
	if (!c.phone) {
		return undefined;
	}
	if (!cache.has(c.phone)) {
		if (cache.size > 3000) {
			cache.clear();
		}
		cache.set(c.phone, parseObject(c.phone));
	}
	return cache.get(c.phone);
}

/** Как программа узнаёт код: по id части телефона, у «только терминал» — по номеру в таблице. */
export const codeKey = (c: TableCode, i: number) => String(phoneOf(c)?.id || `#${i}`);
export const codeTitle = (c: TableCode) => goodName(phoneOf(c)?.note) || goodName(c.label) || goodName(phoneOf(c)?.qrName) || c.code || String(phoneOf(c)?.voice || '') || 'Без названия';

export interface CodesProps {
	id?: string;
	ix: UseIndex;
	names: PhoneNames;
	onAdd: () => void;
	onOpen: (place: Place) => void;
	onPick: (id: string) => void;
	onTable: (table: CodeTable) => void;
	onTry: (id: string) => void;
	refs: AppRefs;
	story: Story;
	table: CodeTable;
}

const toolNames: Record<string, string> = {'': 'Любой прибор', look: 'Осмотреть', spec: 'Особое', use: 'Использовать', voice: 'Голосом'};

export const CodesLibrary: React.FC<CodesProps> = props => {
	const {id, ix, names, onAdd, onOpen, onPick, onTable, onTry, refs, story, table} = props;
	const dict = useDict();
	const [search, setSearch] = React.useState('');
	const [person, setPerson] = React.useState('');
	const [tool, setTool] = React.useState('');
	const keys = table.codes.map(codeKey);
	const at = keys.indexOf(id ?? '');
	const entry = table.codes[at];
	const phone = entry && phoneOf(entry);
	const manAt = id?.startsWith('@') ? table.people.findIndex(p => `@${p.id}` === id) : -1;
	const man = table.people[manAt];
	const problems = React.useMemo(() => codeProblems(table, (key, options) => i18n.t(key, options) as string), [table]);
	const q = search.trim().toLowerCase();
	const accountOf = (num: string) => refs.accounts.find(a => a.num === num);

	/* ----- Список: по напечатанному коду ----- */

	const mine = (c: TableCode) => {
		const p = phoneOf(c);
		const who = [...(Array.isArray(p?.who) ? p!.who : []), ...(Array.isArray(p?.variants) ? p!.variants.flatMap((v: AppGame) => v.who ?? []) : [])].map(String);
		const num = refs.accounts.find(a => a.id === person)?.num ?? '';

		return (
			(!person || who.includes(person) || c.who.includes(num)) &&
			(!tool || (tool === 'voice' ? !!p?.voice : p?.app === tool)) &&
			(!q || [c.code, c.label, c.phone, c.answer].some(x => String(x ?? '').toLowerCase().includes(q)))
		);
	};
	const note = (c: TableCode) => {
		const p = phoneOf(c);

		return [p ? (p.voice && !c.code ? 'голосом' : codeTool(p, ix.game)) : 'терминал', Number(p?.chapter) > 1 ? `с главы ${p!.chapter}` : '', p?.who?.length ? names.people(p.who) : ''].filter(Boolean).join(' · ');
	};
	const byCode = new Map<string, number[]>();

	table.codes.forEach((c, i) => {
		const key = normCode(c.code) || `voice-${i}`;

		byCode.set(key, [...(byCode.get(key) ?? []), i]);
	});

	const single: Group = {key: 'single', rows: [], title: 'Остальные коды'};
	const places: Group[] = [];

	byCode.forEach((list, key) => {
		const shown = list.filter(i => mine(table.codes[i]));
		const rows = shown.map(i => ({id: keys[i], note: note(table.codes[i]), title: codeTitle(table.codes[i])}));

		if (list.length > 1 && rows.length) {
			const title = list.map(i => goodName(phoneOf(table.codes[i])?.qrName)).find(Boolean) || codeTitle(table.codes[list[0]]);

			places.push({folded: true, key, rows, title});
		} else {
			single.rows.push(...rows);
		}
	});

	const groups: Group[] = [
		...places,
		...(single.rows.length ? [{...single, title: places.length ? single.title : 'QR-коды'}] : []),
		...(q || person || tool
			? []
			: [
					{
						addLabel: 'Новый персонаж',
						folded: true,
						key: 'people',
						onAdd: () => {
							const made = newPerson(table.people);

							onTable({...table, people: [...table.people, made]});
							onPick(`@${made.id}`);
						},
						rows: table.people.map(p => ({id: `@${p.id}`, note: `№ ${p.id}`, title: accountOf(p.id)?.name || p.id})),
						title: 'Персонажи'
					},
					{folded: true, key: 'texts', plain: true, rows: [{id: '#texts', title: 'Что отвечает терминал'}], title: 'Ответы на неверный код'}
			  ])
	];

	/* ----- Правки ----- */

	const setEntry = (patch: Partial<TableCode>) => {
		onTable({...table, codes: table.codes.map((c, i) => (i === at ? {...c, ...patch, raw: undefined} : c))});
		// «Только терминал» ↔ «телефон»: меняется то, по чему код узнаётся.
		if ('phone' in patch) {
			onPick(codeKey({...entry, ...patch}, at));
		}
	};
	const copy = () => {
		const made: TableCode = {...entry, label: entry.label ? `${entry.label} — копия` : '', raw: undefined, ...(phone ? {phone: jsonText({...phone, id: uid('k')})} : {})};

		onTable({...table, codes: [...table.codes.slice(0, at + 1), made, ...table.codes.slice(at + 1)]});
		onPick(codeKey(made, at + 1));
	};
	const remove = () => {
		if (entry && window.confirm(`Удалить код «${codeTitle(entry)}»? Вернуть можно кнопкой ↶.`)) {
			const next = at + 1 < keys.length ? keys[at + 1] : keys[at - 1];

			onTable({...table, codes: table.codes.filter((_, i) => i !== at)});
			onPick(next ?? '');
		} else if (man && window.confirm(`Удалить персонажа «${accountOf(man.id)?.name || man.id}»? Вернуть можно кнопкой ↶.`)) {
			onTable(withoutPerson(table, manAt));
			onPick('');
		}
	};

	/* ----- Середина ----- */

	const card = () => {
		if (!entry) {
			return null;
		}

		const uses = usesOf(ix, {code: entry.code, id: phone ? String(phone.id) : '', kind: 'code'});
		const limits = phone ? codeLimits(phone, names, ix.game) : [];
		const does = phone ? codeActions(phone).map(a => names.action(a, true)) : [];
		const variants: AppGame[] = Array.isArray(phone?.variants) ? phone!.variants : [];
		const answers: string[] = Array.isArray(phone?.answers) ? phone!.answers.filter(Boolean) : [];
		const events = codeActionsEvents(phone);

		return (
			<div className="kk-card-page" data-testid="code-card">
				<div className="kk-title">
					<h1>{codeTitle(entry)}</h1>
					<span className="kk-where">{phone ? (entry.where === 'both' ? 'Код для телефона и терминала' : 'QR-код для телефона') : 'Код для терминала'}</span>
				</div>
				<div className="kk-card-cols">
					<div className="kk-qr-side">
						{entry.code ? <QrPicture code={entry.code} name={goodName(phone?.qrName) || codeTitle(entry)} /> : <p className="kk-notice">{phone?.voice ? 'Без QR-кода: срабатывает от слов.' : 'Кода пока нет — впишите справа или придумайте.'}</p>}
						{!entry.code && !phone?.voice && (
							<button className="kk-button" onClick={() => setEntry({code: freeCode(table)})} type="button">
								Придумать код
							</button>
						)}
					</div>
					<dl className="kk-facts">
						{phone && (
							<>
								<Fact label="Кому">{names.people(phone.who, 'любому')}</Fact>
								<Fact label="Чем">
									{phone.voice ? `сказать вслух «${phone.voice}»${entry.code ? ` или ${codeTool(phone, ix.game)}` : ''}` : codeTool(phone, ix.game)}
									{phone.qrName ? `; на телефоне подписан «${phone.qrName}»` : ''}
								</Fact>
								{limits.length > 0 && <Fact label="Когда работает">{limits.join('; ')}</Fact>}
								<Fact label="Что на экране">{phone.answer ? <PhoneText text={phone.answer} /> : 'без ответа'}</Fact>
								{answers.map((text, i) => (
									<Fact key={i} label={`Скан № ${i + 2}`}>
										<PhoneText text={text} />
									</Fact>
								))}
								{variants.map((v, i) => (
									<Fact key={i} label={`${names.people(v.who, 'Всем')}${Number(v.chapter) > 1 ? `, глава ${v.chapter}` : ''}`}>
										<PhoneText text={v.answer} />
										{names.files(v.opens) && <p>открывает {names.files(v.opens)}</p>}
									</Fact>
								))}
								{names.files(phone.opens) && <Fact label="Открывает">{names.files(phone.opens)}</Fact>}
								<Fact label="Что делает">{does.length ? <Phrases items={does} /> : 'только показывает ответ'}</Fact>
								{phone.trap && (
									<Fact label="Ловушка">
										{phone.trapWho?.length ? `${names.people(phone.trapWho)}: ` : ''}
										<PhoneText text={phone.trapText || 'сработает, если использовать, не осмотрев'} />
										<Phrases items={(Array.isArray(phone.trapActions) ? phone.trapActions : []).map((a: AppGame) => names.action(a, true))} />
									</Fact>
								)}
								{phone.denied && (
									<Fact label="Остальным">
										<PhoneText text={phone.denied} />
									</Fact>
								)}
							</>
						)}
						{entry.where !== 'phone' && (
							<>
								<Fact label="На терминале">{entry.who.length ? `вводят ${entry.who.map(w => accountOf(w)?.name || w).join(', ')}` : 'вводит любой'}</Fact>
								{entry.when && <Fact label="Когда">{condPhrase(parseCond(entry.when), dict)}</Fact>}
								{entry.answer && <Fact label="Ответ терминала">{plainText(entry.answer)}</Fact>}
								<Fact label="Терминал делает">
									{entry.actions.length || entry.goto ? (
										<Phrases items={[...entry.actions.map(a => actionPhrase(a, dict)), ...(entry.goto ? [{what: `перейти на экран «${entry.goto}»`, whom: 'терминал'}] : [])]} />
									) : (
										'только показывает ответ'
									)}
								</Fact>
							</>
						)}
					</dl>
				</div>
				<UseList empty="Больше нигде." onOpen={onOpen} title="Где используется" uses={uses} />
				{events.map(name => (
					<UseList
						key={name}
						onOpen={onOpen}
						title={`Что следует за событием ${names.event(name)}`}
						uses={usesOf(ix, {kind: 'event', name}).filter(u => !(u.place.kind === 'code' && u.place.id === id))}
					/>
				))}
			</div>
		);
	};
	const personCard = () => {
		const a = accountOf(man.id);
		const badge = badgeCode(parseObject(man.phone) ?? {});
		const tasks: AppGame[] = (Array.isArray(ix.game.tasks) ? ix.game.tasks : []).filter((t: AppGame) => a && Array.isArray(t.who) && t.who.includes(a.id));

		return (
			<div className="kk-card-page">
				<div className="kk-title">
					<h1>{a?.name || man.id}</h1>
					<span className="kk-where">Персонаж № {man.id}</span>
				</div>
				<div className="kk-card-cols">
					<div className="kk-qr-side">{badge && <QrPicture code={badge} name={`Бейдж ${a?.name || man.id}`} />}</div>
					<dl className="kk-facts">
						<Fact label="Личный код">{man.pin || 'нет — на терминале не спрашивается'}</Fact>
						<Fact label="Задания">
							{tasks.map(t => (
								<button className="kk-use" key={t.id} onClick={() => onOpen({id: String(t.id), kind: 'task'})} type="button">
									<b>глава {taskChapter(t)}</b> <span className="kk-use-title">{t.title}</span>
								</button>
							))}
							{!tasks.length && 'своих нет'}
						</Fact>
					</dl>
				</div>
			</div>
		);
	};

	return (
		<>
			<aside className="kk-left kk-library">
				<div className="kk-column-head kk-stack">
					<div className="kk-row">
						<input aria-label="Найти код" className="kk-input" onChange={e => setSearch(e.target.value)} placeholder="Найти код, название или слово" value={search} />
						<button className="kk-button kk-main" onClick={onAdd} type="button">
							+ Код
						</button>
					</div>
					<div className="kk-row">
						<select aria-label="Чьи коды" className="kk-input" onChange={e => setPerson(e.target.value)} value={person}>
							<option value="">Все персонажи</option>
							{refs.accounts.map(a => (
								<option key={a.id} value={a.id}>
									{a.name || a.num}
								</option>
							))}
						</select>
						<select aria-label="Чем сканируют" className="kk-input" onChange={e => setTool(e.target.value)} value={tool}>
							{Object.entries(toolNames).map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
							{refs.apps.map(a => (
								<option key={a.id} value={String(a.id)}>
									{String(a.name || a.id)}
								</option>
							))}
						</select>
					</div>
				</div>
				<GroupList current={id} empty={table.codes.length ? 'Ничего не нашлось.' : 'Кодов пока нет.'} groups={groups} onPick={onPick} open={!!q || !!person || !!tool} />
			</aside>
			<main className="kk-center">
				{problems.map(p => (
					<p className="kk-notice" key={p}>
						{p}
					</p>
				))}
				{entry ? (
					card()
				) : man ? (
					personCard()
				) : (
					<div className="kk-card-page">
						<div className="kk-title">
							<h1>{id === '#texts' ? 'Что отвечает терминал' : 'Коды'}</h1>
						</div>
						<p className="kk-empty">{id === '#texts' ? 'Общие ответы на неверный, чужой или уже использованный код — справа.' : 'Выберите код слева или добавьте новый.'}</p>
					</div>
				)}
			</main>
			<aside className="kk-right">
				{(entry || man) && (
					<div className="kk-tools">
						{entry && (
							<button className="kk-button kk-main" disabled={!phone} onClick={() => onTry(keys[at])} title={phone ? undefined : 'Код терминала пробуют на экране, где его вводят'} type="button">
								▶ Попробовать
							</button>
						)}
						{entry && (
							<button className="kk-button" onClick={copy} title="Тот же QR — для другого прибора, главы или персонажа" type="button">
								Копия
							</button>
						)}
						<button className="kk-button" onClick={remove} type="button">
							Удалить
						</button>
					</div>
				)}
				<div className="kk-scroll">
					<div className="kk-props" data-testid="library-form">
						{entry && <CodeForm entry={entry} index={at} key={keys[at]} onChange={setEntry} story={story} table={table} />}
						{man && (
							<PersonForm
								onChange={patch => {
									onTable(withPerson(table, manAt, patch));
									if (patch.id !== undefined) {
										onPick(`@${patch.id}`);
									}
								}}
								person={man}
								story={story}
								table={table}
							/>
						)}
						{id === '#texts' && <CodeTextsForm onChange={patch => onTable({...table, texts: {...table.texts, ...patch}})} texts={table.texts} />}
					</div>
				</div>
			</aside>
		</>
	);
};

/** События, которые присылает код. */
function codeActionsEvents(phone: AppGame | undefined): string[] {
	return phone ? [...new Set(codeActions(phone).filter(a => a.type === 'event' && a.name).map(a => String(a.name)))] : [];
}

/** Код, которого в игре ещё нет: 16 цифр, как у остальных. */
export function freeCode(table: CodeTable): string {
	return randomDigits(16, usedCodesOf(table));
}
