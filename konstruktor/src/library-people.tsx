// Конструктор СИГНАЛЫ (КН-08): окно «Персонажи» (раньше — внутри «Кодов»): слева список, в середине — что у персонажа
// есть (бейдж, задания, файлы, предметы, коды, вещи), справа — форма сотрудника и его телефона, та же, что в Twine.

import * as React from 'react';
import {PersonForm, withoutPerson, withPerson} from '../../src/dialogs/signaly-codes/signaly-code-form';
import {AppGame, jsonText} from '../../src/util/signaly/signaly-app';
import {badgeCode, newAccount, parseObject, randomDigits, uid} from '../../src/util/signaly/signaly-app-model';
import {normBag} from '../../src/util/signaly/signaly-app-scenes';
import {BagForm} from '../../src/dialogs/signaly-app/signaly-app-scenes-tab';
import {usedCodes} from '../../src/dialogs/signaly-app/signaly-app-tabs';
import {newPerson} from '../../src/util/signaly/signaly-codes';
import {i18n} from '../../src/util/i18n';
import {codeProblems} from '../../src/dialogs/signaly-codes/signaly-code-form';
import {CardPage, Fact, Phrases, QrPicture, Shell, Tools, UseList} from './library';
import type {RecordsProps} from './library-view';
import {taskChapter} from './model/phone-phrases';
import {Use, usesOf} from './model/uses';
import {listIn} from './use-list';

const mine = (who: unknown, acc: string) => Array.isArray(who) && who.map(String).includes(acc);
const chapterWord = (n: number) => (n ? `глава ${n}` : 'до игры');

export const PeopleLibrary: React.FC<RecordsProps> = p => {
	const {id, ix, names, onOpen, onPick, onTable, onTry, refs, story, table} = p;
	const [search, setSearch] = React.useState('');
	const q = search.trim().toLowerCase();
	const at = table.people.findIndex(p => p.id === id);
	const man = table.people[at];
	const phone = React.useMemo(() => parseObject(man?.phone), [man?.phone]);
	const accountOf = (num: string) => refs.accounts.find(a => a.num === num);
	const acc = man && accountOf(man.id);
	const title = man && (acc?.name || String(phone?.name ?? '') || `Персонаж ${man.id}`);
	const problems = React.useMemo(() => codeProblems(table, (key, options) => i18n.t(key, options) as string), [table]);
	const add = () => {
		const person = newPerson(table.people);
		const account: AppGame = {...newAccount(usedCodes(ix.game, table)), name: `Персонаж ${person.id}`};
		// Сразу с телефоном и кодом входа. Без «прогресса»: эта величина терминала нигде не заведена.
		const made = {...person, phone: jsonText(account), variable: ''};

		setSearch('');
		onTable({...table, people: [...table.people, made]});
		onPick(made.id);
	};
	const remove = () => {
		if (window.confirm(`Удалить персонажа «${title}»? Его задания, файлы и предметы останутся ничьими. Вернуть можно кнопкой ↶.`)) {
			const next = table.people[at + 1] ?? table.people[at - 1];

			onTable(withoutPerson(table, at));
			onPick(next?.id ?? '');
		}
	};
	const swap = (d: number) => {
		const people = table.people.slice();

		[people[at], people[at + d]] = [people[at + d], people[at]];
		onTable({...table, people});
	};

	/** Вещи, которые правят сейчас: их форма — вместо формы персонажа. */
	const [bagId, setBag] = React.useState('');
	const allBags = listIn(p.game, 'bags');
	const bag = allBags.find(b => String(b.id) === bagId && b.owner === acc?.id);
	const putBags = (bags: AppGame[]) => p.onGame({...p.game, bags});
	const addBag = () => {
		const made = {ch: 1, code: randomDigits(16, usedCodes(ix.game, table)), id: uid('bg'), items: [], n: 1, name: `Вещи: ${title}`, owner: acc!.id, text: ''};

		putBags([...allBags, made]);
		setBag(made.id);
	};

	const card = () => {
		const who = acc?.id ?? '';
		const game = ix.game;
		const badge = badgeCode(phone ?? {id: `n${man.id}`});
		const own = (key: string) => listIn(game, key).filter(x => mine(x.who, who));
		const everyone = (key: string) => listIn(game, key).filter(x => !(x.who ?? []).length).length;
		const sorted = (list: AppGame[], n: (x: AppGame) => number) => list.map((x, i) => ({i, n: n(x), x})).sort((a, b) => a.n - b.n || a.i - b.i);
		const n = (x: AppGame) => (x.chapter === undefined || x.chapter === '' ? 1 : Number(x.chapter) || 0);
		const tasks = sorted(own('tasks'), taskChapter).map(({n: ch, x}): Use => ({how: x.opt ? 'необязательное' : '', place: {id: String(x.id), kind: 'task'}, title: String(x.title), what: chapterWord(ch)}));
		const files = sorted(own('blocks'), n).map(({n: ch, x}): Use => ({how: String(x.section ?? ''), place: {id: String(x.id), kind: 'file'}, title: String(x.title), what: chapterWord(ch)}));
		const items = sorted(own('apps'), n).map(({n: ch, x}): Use => ({how: x.start === false ? 'сначала нет' : '', place: {id: String(x.id), kind: 'item'}, title: String(x.name), what: chapterWord(ch)}));
		const codes = sorted(
			listIn(game, 'codes').filter(c => mine(c.who, who) || listIn(c, 'variants').some(v => mine(v.who, who))),
			n
		).map(({n: ch, x}): Use => ({how: mine(x.who, who) ? '' : 'для него — свой ответ', place: {id: String(x.id), kind: 'code'}, title: String(x.note || x.qrName || x.label || x.code), what: chapterWord(ch)}));
		const bags = listIn(p.game, 'bags').filter(b => b.owner === who);
		const later = Object.entries((phone?.names ?? {}) as Record<string, string>).filter(([, name]) => name);
		const plus = (key: string) => (everyone(key) ? ` и ${everyone(key)} на всех` : '');

		return (
			<CardPage note={[`Персонаж № ${man.id}`, phone?.profession].filter(Boolean).join(', ')} testId="person-card" title={title}>
				<div className="kk-card-cols">
					<div className="kk-qr-side">
						<QrPicture code={badge} name={`Бейдж ${title}`} />
						<p className="kk-where">Бейдж: его сканируют другие.</p>
					</div>
					<dl className="kk-facts">
						{!phone && <p className="kk-notice">Телефона у него нет: включите его справа.</p>}
						{phone && <Fact label="Вход в телефон">{phone.login || <span className="kk-notice">кода входа нет</span>}</Fact>}
						<Fact label="Личный код">{man.pin || 'нет — на терминале не спрашивается'}</Fact>
						{later.length > 0 && <Fact label="Имя меняется">{later.map(([ch, name]) => `с главы ${ch} — ${name}`).join('; ')}</Fact>}
						<Fact label="Всего">{`заданий — ${tasks.length}${plus('tasks')}, файлов — ${files.length}${plus('blocks')}, предметов — ${items.length}${plus('apps')}, QR-кодов — ${codes.length}`}</Fact>
					</dl>
				</div>
				<UseList empty="Своих заданий нет." onOpen={onOpen} title="Задания" uses={tasks} />
				<UseList empty="Своих файлов нет." onOpen={onOpen} title="Файлы" uses={files} />
				<UseList empty="Своих предметов нет." onOpen={onOpen} title="Предметы" uses={items} />
				<UseList empty="Кодов только для него нет." onOpen={onOpen} title="QR-коды" uses={codes} />
				{!bags.length && who && (
					<section className="kk-uses">
						<h3>Вещи</h3>
						<p className="kk-empty">Своих вещей нет.</p>
					</section>
				)}
				{who && (
					<button className="kk-link" onClick={addBag} type="button">
						+ Вещи (ящик с QR-кодом)
					</button>
				)}
				{bags.map(b => (
					<section className="kk-uses" key={b.id}>
						<h3>{`Вещи — глава ${b.ch || 1}`}</h3>
						<dl className="kk-facts kk-wide">
							{listIn(b, 'items').map((x, i) => (
								<Fact key={i} label={names.people(x.who, 'любой')}>
									{x.text}
									<Phrases items={listIn(x, 'actions').map(a => names.action(a, true))} />
								</Fact>
							))}
						</dl>
						<button className="kk-link" onClick={() => setBag(String(b.id))} type="button">
							Поменять вещи
						</button>
					</section>
				))}
				<UseList onOpen={onOpen} title="Где ещё упоминается" uses={who ? usesOf(ix, {id: who, kind: 'person'}).filter(u => u.what !== 'Вещи персонажа') : []} />
			</CardPage>
		);
	};

	return (
		<Shell
			add={{label: 'Персонаж', run: add}}
			center={
				<>
					{man && problems.filter(x => /код|входа|номер/i.test(x)).map(x => (
						<p className="kk-notice" key={x}>
							{x}
						</p>
					))}
					{man ? (
						card()
					) : (
						<CardPage title="Персонажи">
							<p className="kk-empty">Выберите персонажа слева: видно всё, что у него есть, — задания, файлы, предметы, коды.</p>
						</CardPage>
					)}
				</>
			}
			current={man?.id}
			empty={table.people.length ? 'Ничего не нашлось.' : 'Персонажей пока нет.'}
			form={
				man && bag ? (
					<>
						<button className="kk-button" onClick={() => setBag('')} type="button">
							← К настройкам персонажа
						</button>
						<BagForm
							bag={normBag(bag)}
							onRemove={() => {
								if (window.confirm(`Удалить вещи «${bag.name}»? Вернуть можно кнопкой ↶.`)) {
									putBags(allBags.filter(b => b !== bag));
									setBag('');
								}
							}}
							set={patch => putBags(allBags.map(b => (b === bag ? {...b, ...patch} : b)))}
							story={story}
						/>
					</>
				) : man && (
					<PersonForm
						key={at}
						onChange={patch => {
							onTable(withPerson(table, at, patch));
							if (patch.id !== undefined) {
								onPick(patch.id);
							}
						}}
						person={man}
						story={story}
						table={table}
					/>
				)
			}
			groups={[
				{
					key: 'people',
					rows: table.people
						.map(p => ({id: p.id, note: `№ ${p.id}${parseObject(p.phone)?.profession ? ` · ${parseObject(p.phone)!.profession}` : ''}`, title: accountOf(p.id)?.name || `Персонаж ${p.id}`}))
						.filter(r => !q || `${r.title} ${r.note}`.toLowerCase().includes(q)),
					title: 'Персонажи'
				}
			]}
			onPick={onPick}
			onSearch={setSearch}
			open={!!q}
			placeholder="Найти персонажа"
			search={search}
			searchLabel="Найти персонажа"
			tools={
				man && <Tools down={at < table.people.length - 1 ? () => swap(1) : undefined} onRemove={remove} onTry={() => acc && onTry(acc.id)} up={at > 0 ? () => swap(-1) : undefined} />
			}
		/>
	);
};
