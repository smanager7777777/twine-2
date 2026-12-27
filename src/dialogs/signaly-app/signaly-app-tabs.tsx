// «Twine СИГНАЛЫ»: вкладки окна «Приложение» (сессия 33, этап Т3 — claude/13 раздел 6б,
// ответы Т3-1 А, Т3-3 А): Общее, Главы и стили, Приборы, Сеть и события, Голос. Формы правят
// общие настройки пакета (пассаж «Приложение», JSON по строке на запись) и — где нужно —
// персонажей и коды телефона в таблице «Коды». Поля — как во вкладках редактора приложения.

import * as React from 'react';
import {AppGame, jsonText, tickerDefaults} from '../../util/signaly/signaly-app';
import {
	defaultChat,
	defaultPalette,
	defaultPhoto,
	badgeCode,
	baseTools,
	defaultTexts,
	defaultTheme,
	defaultVoice,
	dropOldSettingsCodes,
	glitchEffects,
	newChapter,
	newItem,
	normCode,
	oldSettingsCodes,
	parseObject,
	phoneScreens,
	phoneSensors,
	randomDigits,
	themeColors,
	uid,
	voiceHints,
	appIconKey,
	withMenuIcon,
	voiceModes
} from '../../util/signaly/signaly-app-model';
import {CodeTable, newEntry, TableCode} from '../../util/signaly/signaly-codes';
import {CensorFields, VoiceStrictField} from './signaly-app-needs-tab';
import {awayOf} from '../../util/signaly/signaly-app-flow';
import {toolsOf} from '../../util/signaly/signaly-app-rooms';
import {sirenSecOf} from '../../util/signaly/signaly-app-scenes';
import {CheckField, ChoiceField, TextField} from '../signaly-appearance/signaly-appearance-fields';
import {useVarLabel} from './signaly-phone-words';
import {ChapterFlowFields} from './signaly-app-flow-form';
import {withVoiceMode, voiceModeOf} from '../signaly-codes/signaly-phone-person-form';
import {Story} from '../../store/stories';
import {revOfOptions} from '../../util/signaly/signaly-app-story';
import {AppEventField, ProtectFields} from './signaly-app-late-fields';
import {AppMediaPick} from './signaly-app-media-pick';
import {SoundCheckFields, SoundSetFields} from './signaly-app-sounds';
import {HackSettings, SpySettings} from './signaly-app-spyhack';
import {
	accountLabel,
	AccountsField,
	AppActions,
	AppRefsContext,
	AreaInput,
	ChapterField,
	ChaptersChecks,
	ColorInput,
	ItemList,
	NumField,
	paletteOptions,
	StringsField,
	usePhoneL
} from './signaly-app-fields';

/* eslint-disable @typescript-eslint/no-explicit-any */

// Сессия 34: «Блоки» (Т3-11 А), «QR» и «SSTV» (Т3-8 А) — signaly-app-blocks.tsx, signaly-app-media-tabs.tsx.
// Сессия 36 (Т4-6 Б): «Шапка и меню» — signaly-app-header.tsx.
// Терминал-02 (К2): «Сюжетные файлы» — signaly-app-story-tab.tsx.
// Терминал-05 (Т60-4 б): своя вкладка «Меню» — иконки 9×9 (позже — вид меню и разделов).
export type AppTab = 'pack' | 'general' | 'menu' | 'header' | 'chapters' | 'blocks' | 'story' | 'apps' | 'rooms' | 'res' | 'deps' | 'scenes' | 'events' | 'voice' | 'qr' | 'sstv';
export const appTabs: AppTab[] = ['pack', 'general', 'menu', 'header', 'chapters', 'blocks', 'story', 'apps', 'rooms', 'res', 'deps', 'scenes', 'events', 'voice', 'qr', 'sstv'];
// Терминал-03 (остаток К0-б): «Шпионаж» и «Взлом» — общие настройки, без списка (как в редакторе приложения).
export type EventsSub = 'notices' | 'alarms' | 'glitches' | 'rules' | 'votes' | 'spy' | 'hack';
export const eventsSubs: EventsSub[] = ['notices', 'alarms', 'glitches', 'rules', 'votes', 'spy', 'hack'];

export interface TabProps {
	game: AppGame;
	setGame: (game: AppGame) => void;
	table: CodeTable;
	setTable: (table: CodeTable) => void;
	sel: Record<string, number>;
	setSel: (key: string, i: number) => void;
}

const list = (game: AppGame, key: string): AppGame[] => (Array.isArray(game[key]) ? game[key] : []);

/** Код телефона для таблицы «Коды» (только телефон). */
export function phoneEntry(code: string, label: string, data: AppGame): TableCode {
	return {...newEntry(), code, label, where: 'phone', phone: jsonText({id: uid('k'), ...data})};
}

export function usedCodes(game: AppGame, table: CodeTable) {
	return new Set<string>([
		normCode(game.masterCode),
		normCode(game.settingsCode),
		...list(game, 'chapters').map(c => normCode(c.code)),
		...list(game, 'rooms').map(r => normCode(r.code)),
		...list(game, 'boxes').map(b => normCode(b.code)),
		normCode(game.cabinet?.code),
		normCode(game.rest?.code),
		normCode(game.line?.code),
		...list(game.cascade ?? {}, 'rows').map(r => normCode(r.code)),
		...[...list(game, 'bags'), ...list(game, 'trips'), ...list(game, 'trips').flatMap(t => list(t, 'points')), ...list(game.rest ?? {}, 'music')].map(x => normCode(x.code)),
		// Терминал-03: коды шпионажа и взлома — тоже заняты.
		normCode(game.spy?.checkCode),
		normCode(game.spy?.breakCode),
		normCode(game.hack?.defendCode),
		...table.codes.map(c => normCode(c.code)),
		...table.people.map(p => normCode(parseObject(p.phone)?.login))
	]);
}

/* ----- Общее ----- */

export const GeneralTab: React.FC<TabProps & {story?: Story}> = ({game, setGame, setTable, story, table}) => {
	const l = usePhoneL();
	const set = (patch: AppGame) => {
		const next: AppGame = {...game, ...patch};

		// undefined — поле убрать.
		Object.keys(patch).forEach(k => patch[k] === undefined && delete next[k]);
		setGame(next);
	};
	const oldCodes = oldSettingsCodes(game, table);
	const sub = (key: string, defaults: AppGame) => ({...defaults, ...(game[key] ?? {})});
	const setSub = (key: string, patch: AppGame) => set({[key]: {...(game[key] ?? {}), ...patch}});
	const chat = sub('chat', defaultChat);
	const photo = sub('photo', defaultPhoto);
	const texts = sub('texts', defaultTexts);
	const palette: AppGame[] = list(game, 'palette').length ? list(game, 'palette') : defaultPalette;
	const chatColors = [
		{label: l('general.colorReader'), value: ''},
		{label: l('general.colorWhite'), value: '#ffffff'},
		{label: l('general.colorBlack'), value: '#000000'},
		...palette.map(p => ({label: String(p.name), value: String(p.id)}))
	];

	return (
		<>
			<h3>{l('general.pack')}</h3>
			<TextField label={l('general.title')} onChange={title => set({title})} value={String(game.title ?? '')} />
			<NumField hint={l('general.versionHint')} label={l('general.version')} min={1} onChange={version => set({version: Math.round(version)})} value={Number(game.version) || 1} />
			<TextField hint={l('general.masterCodeHint')} label={l('general.masterCode')} onChange={masterCode => set({masterCode})} value={String(game.masterCode ?? '')} />
			<button className="signaly-button" onClick={() => set({masterCode: randomDigits(8, usedCodes(game, table))})} type="button">
				{l('person.random')}
			</button>
			<TextField label={l('general.masterComment')} onChange={masterComment => set({masterComment})} value={String(game.masterComment ?? '')} />
			<h3>{l('general.sounds')}</h3>
			<CheckField label={l('general.soundsOn')} onChange={sounds => set({sounds})} value={game.sounds !== false} />
			{/* Терминал-02 (К0-б, Т46-1): свои звуки и порог «в руках». */}
			<SoundSetFields game={game} set={set} story={story} />
			{/* Терминал-05 (Т61-3 в): у своих звуков — «громко, из динамика» (signaly-app-sounds.tsx). Голос проверки звука — 9 записей. */}
			<SoundCheckFields game={game} set={set} story={story} />
			<TextField hint={l('general.settingsCodeHint')} label={l('general.settingsCode')} onChange={settingsCode => set({settingsCode})} value={String(game.settingsCode ?? '0000')} />
			{/* Терминал-05 (06, 791; twine2/20): свои коды настроек и «до главы N» не действуют — формы сняты, остатки в пакете — убрать. */}
			{(oldCodes.to > 0 || oldCodes.people.length > 0) && (
				<div className="signaly-notice signaly-app-old-codes">
					{l('general.oldCodes', {
						what: [
							oldCodes.to > 0 ? l('general.oldCodesTo', {n: oldCodes.to}) : '',
							oldCodes.people.length ? l('general.oldCodesPeople', {nums: oldCodes.people.map(id => `№${id}`).join(', ')}) : ''
						]
							.filter(Boolean)
							.join('; ')
					})}{' '}
					<button
						className="signaly-small-button"
						onClick={() => {
							const r = dropOldSettingsCodes(game, table);

							setGame(r.game);
							if (oldCodes.people.length) {
								setTable(r.table);
							}
						}}
						type="button"
					>
						{l('general.oldCodesDrop')}
					</button>
				</div>
			)}
			{/* Терминал-05 (06, 544; Т61-5 б): «Общие правила» — в настройках игрока и кнопкой «ПРАВИЛА» на экране ожидания. */}
			<h3>{l('general.rules')}</h3>
			<AreaInput rich hint={l('general.rulesHint')} label={l('general.rulesText')} onChange={rulesText => set({rulesText: rulesText || undefined})} rows={8} value={game.rulesText ?? ''} />
			<h3>{l('general.chat')}</h3>
			<TextField hint={l('general.masterHint')} label={l('general.master')} onChange={master => setSub('chat', {master})} value={String(chat.master)} />
			<TextField label={l('general.masterProf')} onChange={masterProf => setSub('chat', {masterProf})} value={String(chat.masterProf)} />
			<CheckField label={l('general.masterContact')} onChange={masterContact => setSub('chat', {masterContact})} value={!!chat.masterContact} />
			<TextField hint={l('general.anonHint')} label={l('general.anon')} onChange={anon => setSub('chat', {anon})} value={String(chat.anon)} />
			<NumField hint={l('general.awayHint')} label={l('general.awayAsk')} max={240} onChange={ask => setGame({...game, away: {...awayOf(game), ask: Math.max(0, ask)}})} value={awayOf(game).ask} />
			<NumField label={l('general.awaySelf')} max={240} onChange={self => setGame({...game, away: {...awayOf(game), self: Math.max(0, self)}})} value={awayOf(game).self} />
			<NumField label={l('general.delayMax')} max={240} min={1} onChange={delayMax => setSub('chat', {delayMax: Math.round(delayMax)})} value={Number(chat.delayMax) || 60} />
			<CheckField label={l('general.noPaste')} onChange={noPaste => setSub('chat', {noPaste})} value={chat.noPaste !== false} />
			<CheckField hint={l('general.autoNetHint')} label={l('general.autoNet')} onChange={auto => setSub('chat', {auto})} value={chat.auto !== false} />
			<ChoiceField label={l('general.bossColor')} onChange={bossColor => setSub('chat', {bossColor})} options={chatColors} value={String(chat.bossColor ?? '')} />
			<ChoiceField hint={l('general.anonColorHint')} label={l('general.anonColor')} onChange={anonColor => setSub('chat', {anonColor})} options={chatColors} value={String(chat.anonColor ?? '')} />
			<h3>{l('general.palette')}</h3>
			<div className="signaly-field-hint">{l('general.paletteHint')}</div>
			{palette.map((p, i) => (
				<ColorInput
					extra={
						<>
							<input
								aria-label={l('general.colorName', {n: i + 1})}
								className="signaly-text"
								onChange={e => set({palette: palette.map((x, k) => (k === i ? {...x, name: e.target.value} : x))})}
								value={String(p.name ?? '')}
							/>
							<button
								className="signaly-button"
								disabled={palette.length < 2}
								onClick={() => set({palette: palette.filter((_, k) => k !== i)})}
								type="button"
							>
								{l('general.colorRemove')}
							</button>
						</>
					}
					key={String(p.id) + i}
					label=""
					onChange={color => set({palette: palette.map((x, k) => (k === i ? {...x, color} : x))})}
					value={String(p.color)}
				/>
			))}
			<div className="signaly-sound-actions">
				<button className="signaly-button" onClick={() => set({palette: [...palette, {id: uid('k'), name: l('general.newColor'), color: '#ffffff'}]})} type="button">
					{l('general.colorAdd')}
				</button>
				<button className="signaly-button" onClick={() => set({palette: defaultPalette.map(p => ({...p}))})} type="button">
					{l('general.paletteDefault')}
				</button>
			</div>
			<h3>{l('general.keyboardTitle')}</h3>
			<ChoiceField
				hint={l('general.keyboardHint')}
				label={l('general.keyboard')}
				onChange={keyboard => set({keyboard})}
				options={[
					{label: l('general.keyboardOwn'), value: 'own'},
					{label: l('general.keyboardSys'), value: 'sys'}
				]}
				value={game.keyboard === 'sys' ? 'sys' : 'own'}
			/>
			<CheckField hint={l('general.firstRunHint')} label={l('general.firstRun')} onChange={firstRun => set({firstRun})} value={game.firstRun !== false} />
			<h3>{l('general.photo')}</h3>
			<ColorInput label={l('general.photoTint')} onChange={tint => setSub('photo', {tint})} value={String(photo.tint)} />
			<ChoiceField
				label={l('general.photoPixel')}
				onChange={v => setSub('photo', {pixel: Number(v)})}
				options={['1', '2', '3', '5', '8'].map(v => ({label: l(`general.pixel.${v}`), value: v}))}
				value={String(photo.pixel ?? 3)}
			/>
			<TextField label={l('general.photoStamp')} onChange={stampText => setSub('photo', {stampText})} value={String(photo.stampText ?? '')} />
			{(['mono', 'grain', 'scan', 'stamp'] as const).map(k => (
				<CheckField key={k} label={l(`general.photoFlag.${k}`)} onChange={v => setSub('photo', {[k]: v})} value={photo[k] !== false} />
			))}
			<ProtectFields game={game} setGame={setGame} />
			<h3>{l('general.texts')}</h3>
			{Object.keys(defaultTexts).map(k => (
				<TextField key={k} label={l(`general.text.${k}`)} onChange={v => setSub('texts', {[k]: v})} value={String(texts[k] ?? '')} />
			))}
		</>
	);
};

/* ----- Главы и стили ----- */

/** Глава: своя форма у вкладки и у окна конструктора (КН-11). */
export const ChapterForm: React.FC<{chapters: AppGame[]; i: number; set: (patch: AppGame) => void}> = ({chapters, i, set}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const c = chapters[i];
	const theme = {...defaultTheme, ...(c.theme ?? {})};
	const setTheme = (patch: AppGame) => set({theme: {...theme, ...patch}});
	const colors: string[] = Array.isArray(c.colors) ? c.colors : [];

	return (
		<div className="signaly-phone-form">
			<TextField label={l('chapters.name')} onChange={name => set({name})} value={String(c.name ?? '')} />
			{i === 0 ? (
				<div className="signaly-field-hint">{l('chapters.firstHint')}</div>
			) : (
				<>
					<TextField hint={l('chapters.codeHint')} label={l('chapters.code')} onChange={code => set({code})} value={String(c.code ?? '')} />
					<AreaInput label={l('chapters.message')} onChange={message => set({message})} value={c.message} />
				</>
			)}
			<ChoiceField
				hint={l('chapters.jamHint')}
				label={l('chapters.jam')}
				onChange={v => set({jam: Number(v)})}
				options={['0', '1', '2', '3'].map(v => ({label: l(`chapters.jamN.${v}`), value: v}))}
				value={String(Number(c.jam) || 0)}
			/>
			<ChapterFlowFields chapter={c} count={chapters.length} i={i} set={set} />
			<h3>{l('chapters.colorsTitle')}</h3>
			<div className="signaly-field-hint">{l('chapters.colorsHint')}</div>
			<div className="signaly-codes-people" role="group" aria-label={l('chapters.colorsTitle')}>
				{refs.palette.map(p => (
					<CheckField
						key={String(p.id)}
						label={String(p.name)}
						onChange={on => set({colors: on ? [...colors, p.id] : colors.filter(x => x !== p.id)})}
						value={colors.includes(p.id)}
					/>
				))}
			</div>
			<ChoiceField hint={l('chapters.forceHint')} label={l('chapters.force')} onChange={force => set({force})} options={paletteOptions(refs.palette, l('chapters.forceNone'))} value={String(c.force ?? '')} />
			<CheckField label={l('chapters.senderColor')} onChange={senderColor => set({senderColor})} value={!!c.senderColor} />
			<CheckField label={l('chapters.colorReset')} onChange={colorReset => set({colorReset})} value={!!c.colorReset} />
			<NumField hint={l('chapters.decodeHint')} label={l('chapters.decode')} max={120} onChange={decode => set({decode: Math.round(decode)})} value={Number(c.decode) || 0} />
			<h3>{l('chapters.style')}</h3>
			<div className="signaly-phone-sample" style={{background: theme.bg, border: `1px solid ${theme.dim}`, color: theme.text}}>
				<div style={{background: theme.panel, color: theme.accent}}>{l('chapters.sampleName')}</div>
				<div style={{color: theme.dim}}>{l('chapters.sampleSection')}</div>
				<div>{l('chapters.sampleText')}</div>
				<div style={{color: theme.accent}}>{l('chapters.sampleAccent')}</div>
				<div style={{color: theme.warn}}>{l('chapters.sampleWarn')}</div>
			</div>
			{themeColors.map(k => (
				<ColorInput key={k} label={l(`chapters.theme.${k}`)} onChange={v => setTheme({[k]: v})} value={String(theme[k])} />
			))}
			{(['scanlines', 'glow', 'flicker'] as const).map(k => (
				<CheckField key={k} label={l(`chapters.theme.${k}`)} onChange={v => setTheme({[k]: v})} value={!!theme[k]} />
			))}
			<ChoiceField
				label={l('chapters.font')}
				onChange={font => setTheme({font})}
				options={['mono', 'courier', 'sans'].map(v => ({label: l(`chapters.fonts.${v}`), value: v}))}
				value={String(theme.font ?? 'mono')}
			/>
			<div className="signaly-sound-actions">
				<button className="signaly-button" disabled={i === 0} onClick={() => set({theme: {...defaultTheme, ...(chapters[0].theme ?? {})}})} type="button">
					{l('chapters.likeFirst')}
				</button>
				<button className="signaly-button" onClick={() => set({theme: {...defaultTheme}})} type="button">
					{l('chapters.themeDefault')}
				</button>
			</div>
		</div>
	);
};

export const ChaptersTab: React.FC<TabProps> = ({game, sel, setGame, setSel, table}) => {
	const l = usePhoneL();
	const chapters = list(game, 'chapters');
	const i = Math.min(sel.chapters ?? 0, chapters.length - 1);
	const c = chapters[i];
	const set = (patch: AppGame) => setGame({...game, chapters: chapters.map((x, k) => (k === i ? {...x, ...patch} : x))});

	return (
		<div className="signaly-phone-split">
			<div className="signaly-phone-list">
				<ItemList
					addLabel={l('chapters.add')}
					canDelete={() => chapters.length > 1}
					confirmDelete={x => l('confirmDelete', {name: x.name})}
					items={chapters}
					label={(x, k) => (
						<>
							<span className="signaly-keys-item-combo">{k === 0 ? l('chapters.first') : x.code || '—'}</span>
							{`${k + 1}. ${x.name ?? ''}`}
						</>
					)}
					onAdd={() => {
						setGame({...game, chapters: [...chapters, newChapter(chapters[chapters.length - 1], chapters.length + 1, usedCodes(game, table))]});
						setSel('chapters', chapters.length);
					}}
					onChange={next => setGame({...game, chapters: next})}
					onSelect={k => setSel('chapters', k)}
					selected={i}
				/>
				<div className="signaly-field-hint">{l('chapters.orderHint')}</div>
			</div>
			{c && <ChapterForm chapters={chapters} i={i} set={set} />}
		</div>
	);
};

/* ----- Приборы ----- */

const phoneOf = (e: TableCode) => (e.where === 'phone' || e.where === 'both' ? parseObject(e.phone) : undefined);

/** Главный предмет («Осмотреть», «Использовать», «Особое»): описание и голосовая команда. */
export const BaseToolForm: React.FC<{game: AppGame; id: string; setGame: (game: AppGame) => void; title?: boolean}> = ({game, id, setGame, title}) => {
	const l = usePhoneL();
	const set = (patch: AppGame) => setGame({...game, tools: {...toolsOf(game), [id]: {...toolsOf(game)[id], ...patch}}});

	return (
		<>
			{title && <h5 className="signaly-block-subtitle">{l(`code.appTool.${id}`)}</h5>}
			<AreaInput label={l('apps.desc')} onChange={desc => set({desc})} rich value={toolsOf(game)[id].desc} />
			<TextField label={l('apps.voice')} onChange={voice => set({voice})} value={toolsOf(game)[id].voice} />
		</>
	);
};

/** Предмет целиком (Конструктор-08: та же форма — в окне «Предметы»). */
export const DeviceForm: React.FC<{
	game: AppGame;
	index: number;
	setGame: (game: AppGame) => void;
	setTable: (table: CodeTable) => void;
	table: CodeTable;
}> = ({game, index: i, setGame, setTable, table}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const apps = list(game, 'apps');
	const a = apps[i];
	const set = (patch: AppGame) => setGame({...game, apps: apps.map((x, k) => (k === i ? {...x, ...patch} : x))});
	const codes = table.codes.filter(e => phoneOf(e)?.app === a.id);
	const openers = table.codes.filter(e => (phoneOf(e)?.actions ?? []).some((x: AppGame) => x?.type === 'app' && x.app === a.id));
	const add = (entries: TableCode[]) => setTable({...table, codes: [...table.codes, ...entries]});

	return (
		<>
			<TextField label={l('apps.name')} onChange={name => set({name})} value={String(a.name ?? '')} />
			<TextField label={l('apps.title')} onChange={title => set({title})} value={String(a.title ?? '')} />
			<TextField label={l('apps.hint')} onChange={hint => set({hint})} value={String(a.hint ?? '')} />
			{/* Экспресс Т18 (П-150; 06, 177, 415, 864): описание по «?», голосовая команда. */}
			<AreaInput hint={l('apps.descHint')} label={l('apps.desc')} onChange={desc => set({desc})} rich value={a.desc} />
			<TextField hint={l('apps.voiceHint')} label={l('apps.voice')} onChange={voice => set({voice})} value={String(a.voice ?? '')} />
			<TextField hint={l('apps.unknownHint')} label={l('apps.unknown')} onChange={unknown => set({unknown})} value={String(a.unknown ?? '')} />
			<ColorInput
				extra={
					<button className="signaly-button" onClick={() => set({color: ''})} type="button">
						{l('apps.colorChapter')}
					</button>
				}
				label={a.color ? l('apps.color') : l('apps.colorNone')}
				onChange={color => set({color})}
				value={String(a.color || '#33ff66')}
			/>
			<h3>{l('apps.whoTitle')}</h3>
			<AccountsField label={l('apps.who')} onChange={who => set({who})} value={a.who} />
			<ChapterField label={l('apps.chapter')} onChange={chapter => set({chapter})} value={a.chapter} />
			<ChoiceField
				label={l('apps.till')}
				onChange={v => set({till: Number(v)})}
				options={[{label: l('apps.tillNone'), value: '0'}, ...refs.chapters.map(c => ({label: `${c.n}. ${c.name}`, value: String(c.n)}))]}
				value={String(Number(a.till) || 0)}
			/>
			<CheckField label={l('apps.start')} onChange={start => set({start})} value={a.start !== false} />
			{a.start === false && (
				<div className="signaly-field">
					<div className="signaly-field-label">{l('apps.openers')}</div>
					<div className="signaly-field-hint">{openers.length ? openers.map(e => e.code || '—').join(', ') : l('apps.openersNone')}</div>
					<button
						className="signaly-button"
						onClick={() =>
							add([
								phoneEntry(randomDigits(4, usedCodes(game, table)), l('apps.openNote', {name: a.name}), {
									who: Array.isArray(a.who) ? [...a.who] : [],
									deniedAsWrong: true,
									chapter: Number(a.chapter) || 1,
									actions: [{type: 'app', app: a.id, to: 'self'}]
								})
							])
						}
						type="button"
					>
						{l('apps.addOpener')}
					</button>
				</div>
			)}
			<h3>{l('apps.usesTitle')}</h3>
			<NumField hint={l('apps.usesHint')} label={l('apps.uses')} onChange={uses => set({uses: Math.round(uses)})} value={Number(a.uses) || 0} />
			<CheckField label={l('apps.showUses')} onChange={showUses => set({showUses})} value={!!a.showUses} />
			{/* Сессия 39 (П17, Т8-5 А): скрытый прибор — только кодом, сразу на экране. */}
			<CheckField label={l('apps.hidden')} onChange={hidden => set({hidden})} value={!!a.hidden} />
			<TextField label={l('apps.emptyText')} onChange={emptyText => set({emptyText})} value={String(a.emptyText ?? '')} />
			<CheckField label={l('apps.gone')} onChange={gone => set({gone})} value={!!a.gone} />
			{/* Сверка-2 (П25; 06, 149): «держи ровно» — было только в редакторе приложения. */}
			<NumField hint={l('apps.steadyHint')} label={l('apps.steady')} onChange={v => set({steady: Math.min(60, v)})} value={Number(a.steady) || 0} />
			{Number(a.steady) > 0 && (
				<ChoiceField
					label={l('apps.steadyLevel')}
					onChange={v => set({steadyLevel: Number(v)})}
					options={['1', '2', '3'].map(value => ({label: l(`apps.steadyLevels.${value}`), value}))}
					value={String(Number(a.steadyLevel) || 2)}
				/>
			)}
			<h3>{l('apps.giveTitle')}</h3>
			<CheckField hint={l('apps.keyHint')} label={l('apps.key')} onChange={key => set(key ? {key, give: false} : {key})} value={!!a.key} />
			{!a.key && <CheckField hint={l('apps.giveHint')} label={l('apps.give')} onChange={give => set({give})} value={!!a.give} />}
			{!a.key && !!a.give && (
				<>
					<ChoiceField
						hint={l('apps.priceHint')}
						label={l('apps.price')}
						onChange={v => set({price: {n: 1, ...(a.price ?? {}), var: v}})}
						options={[
							{label: l('apps.priceNone'), value: ''},
							...(a.price?.var && !refs.shared.some(x => x.personal && x.name === a.price.var) ? [{label: l('apps.priceGone', {name: a.price.var}), value: String(a.price.var)}] : []),
							...refs.shared.filter(x => x.personal).map(x => ({label: x.label || `$${x.name}`, value: x.name}))
						]}
						value={String(a.price?.var ?? '')}
					/>
					{!!a.price?.var && <NumField label={l('apps.priceN')} min={1} onChange={n => set({price: {...a.price, n: Math.max(1, Math.round(n))}})} value={Number(a.price?.n) || 1} />}
				</>
			)}
			<h3>{l('apps.codesTitle', {n: codes.length})}</h3>
			<div className="signaly-field-hint">{l('apps.codesHint')}</div>
			<table className="signaly-phone-table">
				<tbody>
					{codes.map((e, k) => (
						<tr key={k}>
							<td>
								<b>{e.code || '—'}</b>
							</td>
							<td>{e.label}</td>
							<td>{String(phoneOf(e)?.answer ?? '').slice(0, 40)}</td>
						</tr>
					))}
				</tbody>
			</table>
			<div className="signaly-sound-actions">
				<button className="signaly-button" onClick={() => add([phoneEntry(randomDigits(4, usedCodes(game, table)), String(a.name ?? ''), {app: a.id})])} type="button">
					{l('apps.addCode')}
				</button>
				<button
					className="signaly-button"
					onClick={() => {
						const made = table.people
							.map(p => {
								const acc = parseObject(p.phone);

								return acc && {...acc, id: acc.id || `n${p.id}`};
							})
							.filter((acc): acc is AppGame & {id: string} => !!acc)
							// Терминал-11 (П-142; 06, 925): на груди — код бейджа, а не код входа.
							.filter(acc => !codes.some(e => normCode(e.code) === normCode(badgeCode(acc))))
							.map(acc => phoneEntry(badgeCode(acc), `${a.name}: ${acc.name ?? ''}`, {app: a.id}));

						add(made);
						window.alert(made.length ? l('apps.badgesMade', {n: made.length}) : l('apps.badgesNone'));
					}}
					type="button"
				>
					{l('apps.addBadges')}
				</button>
			</div>
			<div className="signaly-field-hint">{l('apps.codesWhere')}</div>
		</>
	);
};

export const DevicesTab: React.FC<TabProps> = ({game, sel, setGame, setSel, setTable, table}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const apps = list(game, 'apps');
	const i = Math.min(sel.apps ?? 0, Math.max(0, apps.length - 1));
	const a = apps[i];

	return (
		<div className="signaly-phone-split">
			<div className="signaly-phone-list">
				<div className="signaly-field-hint">{l('apps.intro')}</div>
				{/* Экспресс Т18 (П-150): три основных предмета — описание и голосовая команда. */}
				<details>
					<summary>{l('apps.baseTitle')}</summary>
					{baseTools.map(t => (
						<BaseToolForm game={game} id={t.id} key={t.id} setGame={setGame} title />
					))}
				</details>
				<ItemList
					addLabel={l('apps.add')}
					confirmDelete={x => l('confirmDelete', {name: x.name})}
					items={apps}
					label={x => (
						<>
							{String(x.name ?? '')}
							<span className="signaly-sound-file">{l('apps.codesN', {n: table.codes.filter(e => phoneOf(e)?.app === x.id).length})}</span>
						</>
					)}
					onAdd={() => {
						setGame({...game, apps: [...apps, newItem.apps()]});
						setSel('apps', apps.length);
					}}
					onChange={next =>
						// Терминал-13: удалили прибор — его иконка в ИНВ тоже не нужна
						setGame(
							apps
								.filter(x => !next.some((n: AppGame) => n.id === x.id))
								.reduce((g: AppGame, x: AppGame) => withMenuIcon(g, appIconKey(x.id), undefined), {...game, apps: next})
						)
					}
					onSelect={k => setSel('apps', k)}
					selected={i}
				/>
			</div>
			{a && (
				<div className="signaly-phone-form">
					<DeviceForm game={game} index={i} setGame={setGame} setTable={setTable} table={table} />
				</div>
			)}
			{!a && <div className="signaly-field-hint">{l('apps.none')}</div>}
			{refs.accounts.length === 0 && <div className="signaly-field-hint">{l('noAccounts')}</div>}
		</div>
	);
};

/* ----- Сеть и события ----- */

const eventLabel = (sub: EventsSub, x: AppGame, l: (k: string, o?: Record<string, unknown>) => string) => {
	if (sub === 'rules') {
		return `${x.name || x.event || '—'} · ${
			x.on === 'chapter'
				? l('rules.shortChapter', {n: x.chapter, m: x.minutes})
				: x.on === 'every'
				? l('rules.shortEvery', {m: x.minutes})
				: x.on === 'var'
				? l('rules.shortVar', {name: x.var, op: l(`rules.ops.${x.op || '='}`), value: x.value})
				: x.on === 'limit'
				? l('rules.shortLimit', {name: x.var})
				: x.on === 'skew'
				? l(`rules.shortSkew.${x.side || 'any'}`)
				: x.on === 'dayend'
				? l('rules.shortDayend')
				: x.on === 'interend'
				? l('rules.shortInterend')
				: x.on === 'phone'
				? l('rules.shortPhone', {what: l(`rules.sensors.${x.sensor || 'shake'}`).replace(/ \(.*$/, '')})
				: l('rules.shortEvent')
		}`;
	}
	if (sub === 'glitches') {
		return `${x.state ? '◆' : '⚠'} ${x.name ?? ''}`;
	}
	return String(x.name || x.title || x.id);
};

/** Сессия 35 (Т4-4 А): правило центра (условие на телефонах) — форма для окна «События». */
export const PhoneRuleForm: React.FC<{rule: AppGame; set: (patch: AppGame) => void}> = ({rule: x, set}) => {
	const varLabel = useVarLabel();
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const str = (key: string) => String(x?.[key] ?? '');
	const on = str('on') || 'event';
	// Сессия 40 (П-79): правило по личной переменной — у каждого персонажа своё (или у одного), «за N мин».
	const personal = (on === 'var' || on === 'limit') && refs.shared.some(v => v.name === str('var') && v.personal);
	const winAcc = (
		<>
			{on === 'var' && (
				<NumField hint={l('rules.winHint')} label={l('rules.win')} max={720} onChange={win => set({win: Math.round(win)})} value={Number(x.win) || 0} />
			)}
			{personal && (
				<ChoiceField
					hint={l('rules.accHint')}
					label={l('rules.acc')}
					onChange={acc => set({acc})}
					options={[{label: l('rules.accAny'), value: ''}, ...refs.accounts.map(a => ({label: accountLabel(a), value: a.id}))]}
					value={str('acc')}
				/>
			)}
		</>
	);

	return (
		<>
			<TextField label={l('events.name')} onChange={name => set({name})} value={str('name')} />
			<ChoiceField
				label={l('rules.on')}
				onChange={v => set({on: v, ...(v === 'skew' ? {side: '', acc: ''} : v === 'limit' ? {side: 'max'} : {})})}
				options={['event', 'chapter', 'every', 'var', 'limit', 'skew', 'dayend', 'interend', 'phone'].map(v => ({label: l(`rules.onN.${v}`), value: v}))}
				value={on}
			/>
			{on === 'limit' && (
				<>
					{/* Сессия 37 (П15): «общая переменная упёрлась в предел» — предел во вкладке «Шапка и меню». */}
					<ChoiceField
						hint={l('rules.limitHint')}
						label={l('rules.var')}
						onChange={v => set({var: v})}
						options={[
							{label: '—', value: ''},
							...refs.shared.map(v => ({label: varLabel(v), value: v.name})),
							...(str('var') && !refs.shared.some(v => v.name === str('var')) ? [{label: `$${str('var')} ?`, value: str('var')}] : [])
						]}
						value={str('var')}
					/>
					<ChoiceField
						label={l('rules.side')}
						onChange={side => set({side})}
						options={['max', 'min', 'any'].map(v => ({label: l(`rules.sides.${v}`), value: v}))}
						value={str('side') || 'max'}
					/>
					{winAcc}
				</>
			)}
			{/* Терминал-11 (П-142, П-143): перекос влияния; все завершили день. */}
			{on === 'skew' && (
				<>
					<ChoiceField
						hint={l('rules.skewHint')}
						label={l('rules.skewWhat')}
						onChange={side => set({side, ...(side ? {} : {acc: ''})})}
						options={['', 'low', 'top'].map(v => ({label: l(`rules.skewSides.${v || 'any'}`), value: v}))}
						value={str('side')}
					/>
					{str('side') !== '' && (
						<ChoiceField
							hint={l('rules.skewAccHint')}
							label={l('rules.acc')}
							onChange={acc => set({acc})}
							options={[{label: l('rules.accAny'), value: ''}, ...refs.accounts.map(a => ({label: accountLabel(a), value: a.id}))]}
							value={str('acc')}
						/>
					)}
				</>
			)}
			{on === 'dayend' && <div className="signaly-field-hint">{l('rules.dayendHint')}</div>}
			{on === 'interend' && <div className="signaly-field-hint">{l('rules.interendHint')}</div>}
			{on === 'phone' && (
				<>
					{/* Сессия 38 (П16, основа 2): событие самого телефона — выполняет телефон. */}
					<ChoiceField
						label={l('rules.sensor')}
						onChange={sensor => set({sensor})}
						options={phoneSensors.map(v => ({label: l(`rules.sensors.${v}`), value: v}))}
						value={str('sensor') || 'shake'}
					/>
					<NumField hint={l('rules.longerHint')} label={l('rules.longer')} onChange={seconds => set({seconds: Math.max(0, Math.round(seconds))})} value={Number(x.seconds) || 0} />
					<NumField hint={l('rules.everyHint')} label={l('rules.every')} onChange={every => set({every: Math.max(0, Math.round(every))})} value={Number(x.every) || 0} />
					<AccountsField label={l('rules.phoneWho')} onChange={who => set({who})} value={x.who} />
					{/* Сессия 39 (П17, Т8-6 Б): следит служба Android — и в фоне; когда работает. */}
					<ChoiceField
						hint={l('rules.screenHint')}
						label={l('rules.screen')}
						onChange={screen => set({screen})}
						options={phoneScreens.map(v => ({label: l(`rules.screens.${v || 'any'}`), value: v}))}
						value={str('screen')}
					/>
					<div className="signaly-field-hint">{l('rules.phoneHint')}</div>
				</>
			)}
			{on === 'event' && (
				<AppEventField hint={l('rules.eventHint')} label={l('rules.event')} onChange={event => set({event})} value={str('event')} />
			)}
			{on === 'chapter' && <ChapterField label={l('rules.chapter')} onChange={chapter => set({chapter})} value={x.chapter} />}
			{(on === 'chapter' || on === 'every' || on === 'interend') && (
				<NumField label={l('rules.minutes')} onChange={minutes => set({minutes})} value={Number(x.minutes) || 0} />
			)}
			{on === 'var' && (
				<>
					<ChoiceField
						hint={refs.shared.length ? undefined : l('rules.noShared')}
						label={l('rules.var')}
						onChange={v => set({var: v})}
						options={[
							{label: '—', value: ''},
							...refs.shared.map(v => ({label: varLabel(v), value: v.name})),
							...(str('var') && !refs.shared.some(v => v.name === str('var')) ? [{label: `$${str('var')} ?`, value: str('var')}] : [])
						]}
						value={str('var')}
					/>
					<ChoiceField
						label={l('rules.op')}
						onChange={op => set({op})}
						options={['=', '!=', '>', '>=', '<', '<='].map(v => ({label: l(`rules.ops.${v}`), value: v}))}
						value={str('op') || '='}
					/>
					<TextField hint={l('rules.valueHint')} label={l('rules.value')} onChange={value => set({value})} value={str('value')} />
					{winAcc}
				</>
			)}
			{on !== 'chapter' && <ChaptersChecks label={l('rules.chapters')} onChange={chapters => set({chapters})} value={x.chapters} />}
			<h3>{l('code.actions')}</h3>
			<AppActions actions={x.actions} hit={personal || (on === 'skew' && str('side') !== '')} onChange={actions => set({actions})} self={on === 'phone'} />
		</>
	);
};

/** Подпись правила центра в списке. */
export function ruleLabel(x: AppGame, l: (k: string, o?: Record<string, unknown>) => string) {
	return eventLabel('rules', x, l);
}

/** Одно уведомление, авария, сбой или голосование. Конструктор-09: вынесено из вкладки — та же форма стоит в окне конструктора. */
export const AppEventForm: React.FC<{
	/** Новый QR-код с этими действиями: подпись и данные. */
	addCode: (label: string, data: AppGame) => void;
	game: AppGame;
	set: (patch: AppGame) => void;
	story?: Story;
	sub: EventsSub;
	x: AppGame;
}> = ({addCode, game, set, story, sub, x}) => {
	const l = usePhoneL();
	const str = (key: string) => String(x[key] ?? '');
	// Терминал-07 (Т67-4 б): «редакция того же» — блоки и другие события.
	const refs = React.useContext(AppRefsContext);
	const revOpts = revOfOptions(refs.blocks, list(game, 'notices'), String(x.id ?? ''));

	switch (sub) {
		case 'notices':
			return (
				<>
					<TextField label={l('events.name')} onChange={name => set({name})} value={str('name')} />
					<TextField label={l('notices.title')} onChange={title => set({title})} value={str('title')} />
					<AreaInput rich label={l('notices.text')} onChange={text => set({text})} value={x.text} />
					<AccountsField label={l('notices.to')} onChange={to => set({to})} value={x.to} />
					<ChapterField label={l('notices.chapter')} onChange={chapter => set({chapter})} value={x.chapter} zero={l('notices.manual')} />
					<NumField label={l('notices.minutes')} onChange={minutes => set({minutes})} value={Number(x.minutes) || 0} />
					<div className="signaly-field-hint">{l('notices.hint')}</div>
					{/* Сессия 40 (П-79, основа 4): событие — картинка, mp3, бегущая строка, когда уходит, архив. */}
					<h3>{l('notices.event')}</h3>
					{/* Сессия 41 (Т32-4 А): выбор из файлов media/app/ с предпросмотром, как у блока. */}
					{story ? (
						<>
							<AppMediaPick hint={l('notices.imgHint')} label={l('notices.img')} onChange={img => set({img})} story={story} type="image" value={str('img')} />
							<AppMediaPick hint={l('notices.mp3Hint')} label={l('notices.mp3')} onChange={mp3 => set({mp3})} story={story} type="audio" value={str('mp3')} />
							{/* Терминал-02 (К0-б): видео в окне события. */}
							<AppMediaPick hint={l('notices.videoHint')} label={l('notices.video')} onChange={video => set({video})} story={story} type="video" value={str('video')} />
						</>
					) : (
						<>
							<TextField hint={l('notices.imgHint')} label={l('notices.img')} onChange={img => set({img: img.trim()})} value={str('img')} />
							<TextField hint={l('notices.mp3Hint')} label={l('notices.mp3')} onChange={mp3 => set({mp3: mp3.trim()})} value={str('mp3')} />
						</>
					)}
					{str('mp3') !== '' && <CheckField hint={l('notices.playNowHint')} label={l('notices.playNow')} onChange={playNow => set({playNow})} value={!!x.playNow} />}
					<CheckField hint={l('notices.tickerHint')} label={l('notices.ticker')} onChange={ticker => set({ticker})} value={!!x.ticker} />
					{!!x.ticker && (
						<>
							<CheckField label={l('notices.open')} onChange={open => set({open})} value={x.open !== false} />
							<NumField hint={l('notices.repeatHint')} label={l('notices.repeat')} max={99} onChange={repeat => set({repeat: Math.round(repeat)})} value={Number(x.repeat) || 0} />
							<div className="signaly-field-label">{l('notices.leave')}</div>
							<NumField hint={l('notices.leaveMinHint')} label={l('notices.leaveMin')} onChange={leaveMin => set({leaveMin})} value={Number(x.leaveMin) || 0} />
							<CheckField label={l('notices.leaveOpen')} onChange={leaveOpen => set({leaveOpen})} value={!!x.leaveOpen} />
							<CheckField label={l('notices.leaveChapter')} onChange={leaveChapter => set({leaveChapter})} value={!!x.leaveChapter} />
							<div className="signaly-field-hint">{l('notices.leaveHint')}</div>
						</>
					)}
					<CheckField hint={l('notices.saveHint')} label={l('notices.save')} onChange={save => set({save})} value={x.save !== false} />
					{x.save !== false && <TextField hint={l('notices.folderHint')} label={l('notices.folder')} onChange={folder => set({folder})} value={str('folder')} />}
					{/* Терминал-07 (Т67-3 а, Т67-4 б; app/05, П-131): «объявление цикла», «редакция того же». */}
					<h3>{l('news.title')}</h3>
					<CheckField hint={l('news.cycleHint')} label={l('news.cycle')} onChange={cycle => set({cycle: cycle || undefined})} value={!!x.cycle} />
					<ChoiceField
						hint={l('news.revOfHint')}
						label={l('news.revOf')}
						onChange={revOf => set({revOf: revOf || undefined})}
						options={[
							{label: l('news.revOfNone'), value: ''},
							...revOpts.map(o => ({label: l(o.kind === 'block' ? 'news.revOfBlock' : 'news.revOfEvent', {name: o.label}), value: o.id})),
							...(str('revOf') && !revOpts.some(o => o.id === str('revOf')) ? [{label: l('news.revOfMissing', {id: str('revOf')}), value: str('revOf')}] : [])
						]}
						value={str('revOf')}
					/>
				</>
			);
		case 'alarms':
			return (
				<>
					<TextField label={l('events.name')} onChange={name => set({name})} value={str('name')} />
					<TextField label={l('alarms.title')} onChange={title => set({title})} value={str('title')} />
					<AreaInput label={l('alarms.text')} onChange={text => set({text})} value={x.text} />
					{(['red', 'full', 'siren', 'vibrate', 'torch', 'jam'] as const).map(k => (
						<CheckField key={k} label={l(`alarms.flag.${k}`)} onChange={v => set({[k]: v})} value={x[k] !== false} />
					))}
					{/* Экспресс Т23 (П-161; 06, 192). */}
					{x.siren !== false && <NumField hint={l('alarms.sirenSecHint')} label={l('alarms.sirenSec')} onChange={sirenSec => set({sirenSec: Math.max(0, sirenSec)})} value={sirenSecOf(x)} />}
					<div className="signaly-sound-actions">
						<button className="signaly-button" onClick={() => addCode(l('alarms.codeOnNote', {name: x.name}), {actions: [{type: 'alarm', alarm: x.id, on: true}]})} type="button">
							{l('alarms.addOn')}
						</button>
						<button className="signaly-button" onClick={() => addCode(l('alarms.codeOffNote'), {actions: [{type: 'alarm', on: false}]})} type="button">
							{l('alarms.addOff')}
						</button>
					</div>
				</>
			);
		case 'glitches': {
			const fx: string[] = Array.isArray(x.fx) ? x.fx : [];
			const kind = str('kind') || 'visual';

			return (
				<>
					<TextField label={l('glitches.name')} onChange={name => set({name})} value={str('name')} />
					<ChoiceField
						label={l('glitches.state')}
						onChange={v => set({state: v === 'true'})}
						options={[
							{label: l('glitches.isGlitch'), value: 'false'},
							{label: l('glitches.isState'), value: 'true'}
						]}
						value={x.state ? 'true' : 'false'}
					/>
					<ChoiceField
						label={l('glitches.kind')}
						onChange={v => set({kind: v})}
						options={['visual', 'scanner', 'fake'].map(v => ({label: l(`glitches.kinds.${v}`), value: v}))}
						value={kind}
					/>
					{kind === 'visual' && (
						<div className="signaly-codes-people" role="group" aria-label={l('glitches.fx')}>
							{glitchEffects.map(f => (
								<CheckField key={f} label={l(`glitches.fxN.${f}`)} onChange={on => set({fx: on ? [...fx, f] : fx.filter(y => y !== f)})} value={fx.includes(f)} />
							))}
						</div>
					)}
					<AreaInput label={l(kind === 'fake' ? 'glitches.fakeText' : 'glitches.text')} onChange={text => set({text})} rows={2} value={x.text} />
					{kind !== 'fake' && (
						<>
							<NumField hint={l('glitches.secondsHint')} label={l('glitches.seconds')} onChange={seconds => set({seconds: Math.round(seconds)})} value={x.seconds == null ? 20 : Number(x.seconds) || 0} />
							<ChoiceField
								label={l('glitches.fix')}
								onChange={fix => set({fix})}
								options={['time', 'shake', 'code', 'line', 'say'].map(v => ({label: l(`glitches.fixN.${v}`), value: v}))}
								value={str('fix') || 'time'}
							/>
							{/* Сверка-3 (06, 864): ловушка — пока сбой идёт, уведомления ждут. */}
							<CheckField label={l('glitches.hush')} onChange={hush => set({hush})} value={!!x.hush} />
							{/* Экспресс Т19 (П-154, П-155): «от проверки линии», «от фразы». */}
							{str('fix') === 'say' && <TextField hint={l('glitches.sayHint')} label={l('glitches.say')} onChange={say => set({say})} value={str('say')} />}
							{/* Экспресс Т27 (П-171; 06, 541): встряхнул или произнёс сам. */}
							{(str('fix') === 'shake' || str('fix') === 'say') && (
								<>
									<div className="signaly-field-label">{l('glitches.fixActions')}</div>
									<AppActions actions={x.fixActions} onChange={fixActions => set({fixActions})} self />
								</>
							)}
						</>
					)}
					<h3>{l('glitches.random')}</h3>
					<NumField hint={l('glitches.everyHint')} label={l('glitches.every')} onChange={every => set({every: Math.round(every)})} value={Number(x.every) || 0} />
					<ChaptersChecks label={l('glitches.chapters')} onChange={chapters => set({chapters})} value={x.chapters} />
					<AccountsField label={l('glitches.who')} onChange={who => set({who})} value={x.who} />
					<div className="signaly-sound-actions">
						<button className="signaly-button" onClick={() => addCode(String(x.name ?? ''), {actions: [{type: 'glitch', glitch: x.id, to: 'self'}]})} type="button">
							{l('glitches.addCode')}
						</button>
						<button className="signaly-button" onClick={() => addCode(l('glitches.fixNote', {name: x.name}), {actions: [{type: 'fix', glitch: x.id}]})} type="button">
							{l('glitches.addFix')}
						</button>
					</div>
				</>
			);
		}
		case 'rules':
			// Сессия 35 (Т4-4 А): правила правятся в окне «События» — здесь только список.
			return <div className="signaly-field-hint">{l('rules.inEvents')}</div>;
		case 'votes':
			return (
				<>
					<TextField label={l('events.name')} onChange={name => set({name})} value={str('name')} />
					<TextField label={l('votes.title')} onChange={title => set({title})} value={str('title')} />
					<StringsField
						addLabel={l('votes.addOption')}
						itemLabel={k => l('votes.option', {n: k + 1})}
						label={l('votes.options')}
						onChange={options => set({options})}
						value={x.options}
					/>
					<NumField label={l('votes.seconds')} min={15} onChange={seconds => set({seconds: Math.round(seconds)})} value={Number(x.seconds) || 120} />
					<NumField hint={l('votes.everyHint')} label={l('votes.every')} onChange={every => set({every: Math.round(every)})} value={Number(x.every) || 0} />
					{Number(x.every) > 0 && <ChaptersChecks label={l('votes.chapters')} onChange={chapters => set({chapters})} value={x.chapters} />}
					<TextField hint={l('votes.termHint')} label={l('votes.term')} onChange={term => set({term})} value={str('term')} />
					{/* Экспресс Т23 (П-161; 06, 885): окно выбора сразу; итог — только на терминале. */}
					<CheckField label={l('votes.win')} onChange={win => set({win})} value={!!x.win} />
					<CheckField label={l('votes.quiet')} onChange={quiet => set({quiet})} value={!!x.quiet} />
					<AccountsField label={l('votes.to')} onChange={to => set({to})} value={x.to} />
				</>
			);
	}
	return null;
};

export const EventsTab: React.FC<TabProps & {sub: EventsSub; setSub: (s: EventsSub) => void; story?: Story}> = props => {
	const {game, sel, setGame, setSel, setSub, setTable, story, sub, table} = props;
	const l = usePhoneL();
	const items = list(game, sub);
	const i = Math.min(sel[sub] ?? 0, Math.max(0, items.length - 1));
	const x = items[i];
	const set = (patch: AppGame) => setGame({...game, [sub]: items.map((y, k) => (k === i ? {...y, ...patch} : y))});
	const addCode = (label: string, data: AppGame) =>
		setTable({...table, codes: [...table.codes, phoneEntry(randomDigits(4, usedCodes(game, table)), label, data)]});

	const subTabs = (
		<div className="signaly-tabs" role="tablist">
			{eventsSubs.map(name => (
				<button aria-selected={sub === name} className="signaly-tab" key={name} onClick={() => setSub(name)} role="tab" type="button">
					{l(`events.subs.${name}`, {n: list(game, name).length})}
				</button>
			))}
		</div>
	);

	if (sub === 'spy' || sub === 'hack') {
		return (
			<>
				{subTabs}
				<div className="signaly-field-hint">{l(`events.intro.${sub}`)}</div>
				{sub === 'spy' ? <SpySettings game={game} setGame={setGame} /> : <HackSettings game={game} setGame={setGame} story={story} />}
			</>
		);
	}

	return (
		<>
			{subTabs}
			<div className="signaly-field-hint">{l(`events.intro.${sub}`)}</div>
			<div className="signaly-phone-split">
				<div className="signaly-phone-list">
					<ItemList
						readOnly={sub === 'rules'}
						addLabel={l('events.add')}
						confirmDelete={y => l('confirmDelete', {name: y.name || y.id})}
						items={items}
						label={y => eventLabel(sub, y, l)}
						onAdd={() => {
							setGame({...game, [sub]: [...items, newItem[sub]()]});
							setSel(sub, items.length);
						}}
						onChange={next => setGame({...game, [sub]: next})}
						onSelect={k => setSel(sub, k)}
						selected={i}
					/>
				</div>
				<div className="signaly-phone-form">
					{x ? <AppEventForm addCode={addCode} game={game} set={set} story={story} sub={sub} x={x} /> : <div className="signaly-field-hint">{l('events.none')}</div>}
				</div>
			</div>
			{sub === 'notices' && <TickerSettings game={game} setGame={setGame} />}
		</>
	);
};

/** Сессия 40 (П-79, основа 4): бегущая строка — под шапкой; лента последних K событий по кругу; реклама по расписанию. */
export const TickerSettings: React.FC<{game: AppGame; setGame: (g: AppGame) => void}> = ({game, setGame}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const tk: AppGame = {...tickerDefaults, ...(game.ticker && typeof game.ticker === 'object' ? game.ticker : {})};
	const set = (patch: AppGame) => {
		const next: AppGame = {...(game.ticker && typeof game.ticker === 'object' ? game.ticker : {}), ...patch};

		// Пишется только изменённое (как у остального пакета).
		Object.keys(next).forEach(k => {
			if (JSON.stringify(next[k]) === JSON.stringify((tickerDefaults as AppGame)[k])) {
				delete next[k];
			}
		});

		const g: AppGame = {...game, ticker: next};

		if (!Object.keys(next).length) {
			delete g.ticker;
		}
		setGame(g);
	};
	const ads: string[] = Array.isArray(tk.ads) ? tk.ads : [];

	return (
		<fieldset className="signaly-block-row signaly-ticker-settings">
			<legend>{l('ticker.title')}</legend>
			<div className="signaly-field-hint">{l('ticker.intro')}</div>
			<NumField hint={l('ticker.speedHint')} label={l('ticker.speed')} max={400} min={10} onChange={speed => set({speed: Math.round(speed)})} value={Number(tk.speed) || 60} />
			<ColorInput
				extra={
					<button className="signaly-button" disabled={!tk.color} onClick={() => set({color: ''})} type="button">
						{l('ticker.colorChapter')}
					</button>
				}
				label={tk.color ? l('ticker.color') : l('ticker.colorNone')}
				onChange={color => set({color})}
				value={String(tk.color || '')}
			/>
			<NumField hint={l('ticker.kHint')} label={l('ticker.k')} max={20} min={1} onChange={k => set({k: Math.round(k)})} value={Number(tk.k) || 5} />
			<ChapterField label={l('ticker.chapter')} onChange={chapter => set({chapter})} value={tk.chapter} />
			<AccountsField label={l('ticker.who')} onChange={who => set({who})} value={tk.who} />
			<h4>{l('ticker.ads')}</h4>
			<NumField hint={l('ticker.adsEveryHint')} label={l('ticker.adsEvery')} onChange={adsEvery => set({adsEvery})} value={Number(tk.adsEvery) || 0} />
			<ChoiceField
				label={l('ticker.adsOrder')}
				onChange={adsOrder => set({adsOrder})}
				options={[
					{label: l('ticker.adsSeq'), value: 'seq'},
					{label: l('ticker.adsRandom'), value: 'random'}
				]}
				value={tk.adsOrder === 'random' ? 'random' : 'seq'}
			/>
			<div className="signaly-codes-people signaly-phone-checks" role="group" aria-label={l('ticker.adsList')}>
				{refs.notices.length === 0 && <div className="signaly-field-hint">{l('ticker.noNotices')}</div>}
				{refs.notices.map(n => (
					<CheckField
						key={String(n.id)}
						label={String(n.name || n.title || n.id)}
						onChange={on => set({ads: on ? [...ads, String(n.id)] : ads.filter(id => id !== n.id)})}
						value={ads.includes(String(n.id))}
					/>
				))}
			</div>
			<div className="signaly-field-hint">{l('ticker.adsHint')}</div>
		</fieldset>
	);
};

/* ----- Голос ----- */

export const VoiceTab: React.FC<TabProps> = ({game, setGame, setTable, table}) => {
	const l = usePhoneL();
	const refs = React.useContext(AppRefsContext);
	const [sub, setSub] = React.useState<'speech' | 'censor'>('speech');
	const voice = {...defaultVoice, ...(game.voice ?? {})};
	const setVoice = (patch: AppGame) => setGame({...game, voice: {...(game.voice ?? {}), ...patch}});
	const phrases = table.codes
		.map((e, index) => ({e, index, d: e.where === 'phone' || e.where === 'both' ? parseObject(e.phone) : undefined}))
		.filter(x => x.d && String(x.d.voice ?? '').trim() !== '');
	const setPhone = (index: number, patch: AppGame) =>
		setTable({
			...table,
			codes: table.codes.map((e, k) => (k === index ? {...e, phone: jsonText({...parseObject(e.phone), ...patch}), raw: undefined} : e))
		});
	const setPerson = (index: number, data: AppGame) =>
		setTable({...table, people: table.people.map((p, k) => (k === index ? {...p, phone: jsonText(data), raw: undefined} : p))});
	const whoShort = (who: unknown) =>
		Array.isArray(who) && who.length
			? who.map(id => refs.accounts.find(a => a.id === id)?.name || `?${id}`).join(', ')
			: l('voice.whoAll');

	const speech = (
		<>
			<div className="signaly-field-hint">{l('voice.intro')}</div>
			<h3>{l('voice.general')}</h3>
			<ChoiceField
				hint={l('voice.minConfHint')}
				label={l('voice.minConf')}
				onChange={v => setVoice({minConf: Number(v)})}
				options={['0.4', '0.5', '0.6', '0.7', '0.8'].map(v => ({label: l(`voice.conf.${v.replace('.', '_')}`), value: v}))}
				value={String(Math.round(Number(voice.minConf) * 10) / 10)}
			/>
			<ChoiceField
				hint={l('voice.sensHint')}
				label={l('voice.sens')}
				onChange={v => setVoice({sens: Number(v)})}
				options={['0', '1', '2'].map(v => ({label: l(`voice.sensN.${v}`), value: v}))}
				value={String(voice.sens ?? 1)}
			/>
			<VoiceStrictField game={game} setGame={setGame} />
			<CheckField label={l('voice.digits')} onChange={digits => setVoice({digits})} value={voice.digits !== false} />
			<TextField label={l('voice.comment')} onChange={comment => setVoice({comment})} value={String(voice.comment ?? '')} />
			<h3>{l('voice.who')}</h3>
			<table className="signaly-phone-table">
				<tbody>
					{table.people.map((p, index) => {
						const d = parseObject(p.phone);

						if (!d) {
							return null;
						}

						const mode = voiceModeOf(d);
						const n = phrases.filter(x => x.d!.term || !Array.isArray(x.d!.who) || !x.d!.who.length || x.d!.who.includes(String(d.id || `n${p.id}`))).length;

						return (
							<tr key={p.id}>
								<td>
									<b>{accountLabel({num: p.id, name: String(d.name ?? '')})}</b>
								</td>
								<td>
									<ChoiceField
										label={l('voice.modeOf', {name: d.name || p.id})}
										onChange={v => setPerson(index, withVoiceMode(d, v))}
										options={voiceModes.map(v => ({label: l(`voiceModes.${v}`), value: v}))}
										value={mode}
									/>
								</td>
								<td>
									{mode !== 'off' && (
										<ChoiceField
											label={l('voice.chapterOf', {name: d.name || p.id})}
											onChange={v => setPerson(index, {...d, modChapter: {...(d.modChapter ?? {}), voice: Number(v)}})}
											options={refs.chapters.map(c => ({label: l('person.fromChapter', {n: c.n}), value: String(c.n)}))}
											value={String(d.modChapter?.voice || 1)}
										/>
									)}
								</td>
								<td>{l('voice.phrasesN', {n})}</td>
							</tr>
						);
					})}
				</tbody>
			</table>
			<div className="signaly-field-hint">{l('voice.whoHint')}</div>
			<h3>{l('voice.phrases', {n: phrases.length})}</h3>
			{phrases.length === 0 && <div className="signaly-field-hint">{l('voice.noPhrases')}</div>}
			{phrases.map(({d, e, index}) => {
				const hints = voiceHints(voice.unknown, String(d!.voice));

				return (
					<fieldset className="signaly-block-row" key={index}>
						<legend>
							{`🎙 ${d!.voice}`}
							{e.code ? ` · ${e.code}` : ''}
						</legend>
						<TextField label={l('code.voice')} onChange={v => setPhone(index, {voice: v})} value={String(d!.voice ?? '')} />
						{hints.length > 0 && <div className="signaly-notice">{hints.map(h => l(`voiceWhy.${h.why}`, {word: h.word})).join(' ')}</div>}
						<div className="signaly-field-hint">
							{l('voice.phraseInfo', {who: whoShort(d!.who), chapter: d!.chapter || 1, code: e.code || l('voice.onlyVoice'), label: e.label || '—'})}
							{d!.term ? ` ${l('voice.forTerminal')}` : ''}
						</div>
						<NumField label={l('code.voiceMax')} onChange={voiceMax => setPhone(index, {voiceMax: Math.round(voiceMax)})} value={Number(d!.voiceMax) || 0} />
						<NumField label={l('code.voiceEvery')} onChange={voiceEvery => setPhone(index, {voiceEvery: Math.round(voiceEvery)})} value={Number(d!.voiceEvery) || 0} />
						<CheckField label={l('code.voiceScreen')} onChange={voiceScreen => setPhone(index, {voiceScreen})} value={!!d!.voiceScreen} />
					</fieldset>
				);
			})}
			<button
				className="signaly-button"
				onClick={() => setTable({...table, codes: [...table.codes, phoneEntry('', l('voice.newPhraseNote'), {voice: l('voice.newPhrase')})]})}
				type="button"
			>
				{l('voice.addPhrase')}
			</button>
			<div className="signaly-field-hint">{l('voice.phrasesHint')}</div>
			<h3>{l('voice.unknownTitle')}</h3>
			<AreaInput hint={l('voice.unknownHint')} label={l('voice.unknown')} onChange={unknown => setVoice({unknown})} rows={2} value={voice.unknown} />
			<h3>{l('voice.battery')}</h3>
			<div className="signaly-field-hint signaly-pre">{l('voice.batteryText')}</div>
		</>
	);

	return (
		<>
			{/* Экспресс Т19 (06, 888): «Голос» → «Фильтр». */}
			<div className="signaly-tabs" role="tablist">
				{(['speech', 'censor'] as const).map(name => (
					<button aria-selected={sub === name} className="signaly-tab" key={name} onClick={() => setSub(name)} role="tab" type="button">
						{l(`voice.subs.${name}`)}
					</button>
				))}
			</div>
			{sub === 'censor' ? <CensorFields game={game} setGame={setGame} /> : speech}
		</>
	);
};
