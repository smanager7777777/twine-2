// «Twine СИГНАЛЫ»: настройки одного сообщения строки событий, самой строки, цикла и сообщений с телефонов (шаг 4.1).
// Конструктор-09: вынесены из окна «Строка событий» — те же формы стоят в окне конструктора.

import {IconArrowDown, IconArrowUp, IconTrash} from '@tabler/icons';
import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from '../../components/control/icon-button';
import {Story} from '../../store/stories';
import {systemFonts} from '../../util/signaly/signaly-appearance';
import {writeExpr} from '../../util/signaly/signaly-logic';
import {cycleDigits, News, newsConds, NewsRank, TickerCycle, TickerLine, TickerPhones} from '../../util/signaly/signaly-ticker';
import {knownVariables} from '../../util/signaly/signaly-variables';
import {useLists} from '../passage-edit/signaly-block-panel';
import {CondField, CondListsContext, CondRows, useCondLists} from '../passage-edit/signaly-logic-form';
import {MarkupContext} from '../passage-edit/signaly-markup-context';
import {CheckField, ChoiceField, ColorField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';

interface FormProps<T> {
	set: (patch: Partial<T>) => void;
	story: Story;
}

function numberOf(input: string) {
	const n = Number(input.replace(',', '.'));

	return input.trim() !== '' && isFinite(n) ? n : undefined;
}

function move<T>(list: T[], from: number, to: number) {
	const next = list.slice();

	next.splice(to, 0, next.splice(from, 1)[0]);
	return next;
}

/** Одно сообщение. children — что показать перед «Когда показывать» (конструктор: реклама по очереди). */
export const NewsForm: React.FC<FormProps<News> & {onSaveColor: (color: string) => void; row: News; savedColors: string[]}> = ({children, onSaveColor, row, savedColors, set, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.ticker.${key}`, options);
	const condLists = useCondLists(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	// Конструктор-05: в конструкторе значение вставляется из списка, а не командой.
	const Markup = React.useContext(MarkupContext);
	const values = React.useMemo(() => variables.map(v => ({label: v.label || v.name, raw: `<<= $${v.name}>>`})), [variables]);
	const parsed = newsConds(row.expr);
	const always = row.expr.trim() === '';
	const count = (label: string, hint: string, value: number, onChange: (n: number) => void) => (
		<TextField
			hint={hint}
			label={label}
			onChange={input => {
				const n = numberOf(input);

				if (n !== undefined && n >= 0) {
					onChange(n);
				}
			}}
			value={String(value)}
		/>
	);

	return (
		<>
			<TextField hint={l('news.nameHint')} label={l('news.name')} onChange={name => set({name})} value={row.name} />
			{Markup ? (
				<Markup hint={l('news.textHint')} inserts={values} label={l('news.text')} onChange={text => set({text})} plain value={row.text} />
			) : (
				<TextField hint={l('news.textHint')} label={l('news.text')} onChange={text => set({text})} value={row.text} />
			)}
			<CheckField hint={l('news.generalHint')} label={l('news.general')} onChange={general => set({general})} value={row.general} />
			{children}
			<h3>{l('news.when')}</h3>
			<ChoiceField
				label={l('news.whenChoice')}
				onChange={value => set({expr: value === 'always' ? '' : `$${variables[0]?.name ?? 'x'}`})}
				options={[
					{label: l('news.always'), value: 'always'},
					{label: l('news.byCond'), value: 'cond'}
				]}
				value={always ? 'always' : 'cond'}
			/>
			{!always && (
				<CondField expr={row.expr} label="" lists={condLists} onChange={expr => set({expr})} variables={variables}>
					{parsed && parsed.conds.length > 0 ? (
						<CondListsContext.Provider value={condLists}>
							<CondRows
								conds={parsed.conds}
								join={parsed.join}
								onChange={(conds, join) => set({expr: writeExpr(conds, join)})}
								variables={variables}
							/>
						</CondListsContext.Provider>
					) : (
						<>
							<div className="signaly-field-hint">{t('signaly.logic.cond.code')}</div>
							<TextField label={t('signaly.logic.cond.expr')} onChange={expr => set({expr})} value={row.expr} />
						</>
					)}
				</CondField>
			)}
			<h3>{l('news.how')}</h3>
			{count(l('news.minutes'), l('news.minutesHint'), row.minutes, minutes => set({minutes}))}
			{count(l('news.times'), l('news.timesHint'), row.times, times => set({times}))}
			<TextField
				hint={l('news.priorityHint')}
				label={l('news.priority')}
				onChange={input => {
					const n = numberOf(input);

					if (n !== undefined) {
						set({priority: n});
					}
				}}
				value={String(row.priority)}
			/>
			<h3>{l('news.look')}</h3>
			<CheckField label={l('news.ownColor')} onChange={own => set({color: own ? '#ff0000' : ''})} value={row.color !== ''} />
			{row.color !== '' && (
				<ColorField
					label={l('news.color')}
					onChange={color => set({color})}
					onSaveColor={onSaveColor}
					savedColors={savedColors}
					value={row.color}
				/>
			)}
			<CheckField label={l('news.bold')} onChange={bold => set({bold})} value={row.bold} />
			<CheckField label={l('news.italic')} onChange={italic => set({italic})} value={row.italic} />
			<ChoiceField
				label={l('news.effect')}
				onChange={value => set({effect: value as News['effect']})}
				options={[
					{label: l('news.effects.none'), value: ''},
					{label: l('news.effects.blink'), value: 'blink'},
					{label: l('news.effects.glitch'), value: 'glitch'}
				]}
				value={row.effect}
			/>
		</>
	);
};

/** Строка: где стоит, размер, прокрутка, порядок. */
export const TickerLineForm: React.FC<FormProps<TickerLine> & {line: TickerLine}> = ({line, set, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.ticker.${key}`, options);
	const {media, passages} = useLists(story);
	const seconds = t('signaly.appearance.units.seconds');
	const px = t('signaly.appearance.units.px');
	const order = line.order;

	return (
		<>
			<ChoiceField
				hint={l('line.screenHint')}
				label={l('line.screen')}
				onChange={screen => set({screen})}
				options={passages.map(p => ({label: p, value: p}))}
				value={line.screen}
			/>
			<RangeField hint={l('line.homeHint')} label={l('line.home')} max={600} min={0} onChange={home => set({home})} step={10} unit={seconds} value={line.home} />
			<CheckField label={l('line.articles')} onChange={articles => set({articles})} value={line.articles} />
			<ChoiceField
				hint={l('line.alsoHint')}
				label={l('line.also')}
				onChange={name => name && set({also: [...line.also, name]})}
				options={[{label: l('line.alsoAdd'), value: ''}, ...passages.filter(p => p !== line.screen && !line.also.includes(p)).map(p => ({label: p, value: p}))]}
				value=""
			/>
			{line.also.map(name => (
				<div className="signaly-ticker-order" key={name}>
					<span>{passages.includes(name) ? name : l('line.alsoLost', {name})}</span>
					<IconButton icon={<IconTrash />} iconOnly label={l('line.alsoRemove', {name})} onClick={() => set({also: line.also.filter(x => x !== name)})} />
				</div>
			))}
			<RangeField label={l('line.height')} max={120} min={24} onChange={height => set({height})} unit={px} value={line.height} />
			<RangeField label={l('line.size')} max={60} min={10} onChange={size => set({size})} unit={px} value={line.size} />
			<ChoiceField
				label={l('line.font')}
				onChange={font => set({font})}
				options={[
					{label: l('line.fontTerminal'), value: ''},
					...systemFonts.map(f => ({label: f, value: f})),
					...media.fonts.map(f => ({label: f, value: f}))
				]}
				value={line.font}
			/>
			<h3>{l('line.scroll')}</h3>
			<RangeField hint={l('line.speedHint')} label={l('line.speed')} max={300} min={10} onChange={speed => set({speed})} unit={l('line.speedUnit')} value={line.speed} />
			<RangeField hint={l('line.pauseHint')} label={l('line.pause')} max={30} min={0} onChange={pause => set({pause})} step={0.5} unit={seconds} value={line.pause} />
			<h3>{l('line.changeTitle')}</h3>
			<RangeField hint={l('line.holdHint')} label={l('line.hold')} max={60} min={1} onChange={hold => set({hold})} unit={seconds} value={line.hold} />
			<ChoiceField
				label={l('line.mode')}
				onChange={mode => set({mode: mode as 'fade' | 'scroll'})}
				options={[
					{label: l('line.modes.fade'), value: 'fade'},
					{label: l('line.modes.scroll'), value: 'scroll'}
				]}
				value={line.mode}
			/>
			<RangeField label={l('line.change')} max={10} min={0} onChange={changeTime => set({change: changeTime})} step={0.5} unit={seconds} value={line.change} />
			<h3>{l('line.order')}</h3>
			<p className="signaly-field-hint">{l('line.orderHint')}</p>
			{order.map((rank: NewsRank, i) => (
				<div className="signaly-ticker-order" key={rank}>
					<span>
						{i + 1}. {l(`line.ranks.${rank}`)}
					</span>
					<IconButton disabled={i === 0} icon={<IconArrowUp />} iconOnly label={l('up')} onClick={() => set({order: move(order, i, i - 1)})} />
					<IconButton disabled={i === order.length - 1} icon={<IconArrowDown />} iconOnly label={l('down')} onClick={() => set({order: move(order, i, i + 1)})} />
				</div>
			))}
		</>
	);
};

/** Цикл: пять цифр и как они крутятся. */
export const CycleForm: React.FC<FormProps<TickerCycle> & {cycle: TickerCycle}> = ({cycle, set, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.ticker.${key}`, options);
	const {media} = useLists(story);
	const variables = React.useMemo(() => knownVariables(story.passages), [story.passages]);
	// В конструкторе имена переменных — словами, без «$».
	const words = !!React.useContext(MarkupContext);
	const seconds = t('signaly.appearance.units.seconds');
	const setCell = (index: number, patch: Partial<TickerCycle['rows'][0]>) =>
		set({rows: cycle.rows.map((r, i) => (i === index ? {...r, ...patch} : r))});
	const setRate = (key: 'from' | 'to', index: number, input: string) => {
		const n = numberOf(input);

		if (n !== undefined && n > 0) {
			set({[key]: cycle[key].map((rate, i) => (i === index ? n : rate))});
		}
	};
	const addRow = () => {
		const last = cycle.rows[cycle.rows.length - 1];

		set({rows: [...cycle.rows, {progress: last ? last.progress + 1 : 0, value: last ? last.value : '00001'}]});
	};

	return (
		<>
			<ChoiceField
				hint={l('cycle.variableHint')}
				label={l('cycle.variable')}
				onChange={variable => set({variable})}
				options={[{label: l('cycle.none'), value: ''}, ...variables.map(v => ({label: words ? v.label || v.name : v.label ? `${v.label} ($${v.name})` : `$${v.name}`, value: v.name}))]}
				value={cycle.variable}
			/>
			{cycle.variable && (
				<>
					<h3>{l('cycle.rows')}</h3>
					<p className="signaly-field-hint">{l('cycle.rowsHint')}</p>
					<div className="signaly-ticker-row">
						<strong>{l('cycle.progress')}</strong>
						<strong>{l('cycle.value')}</strong>
						<span />
					</div>
					{cycle.rows.map((r, i) => (
						<div className="signaly-ticker-row" key={i}>
							<input
								aria-label={l('cycle.progress')}
								onChange={e => setCell(i, {progress: numberOf(e.target.value) ?? 0})}
								type="number"
								value={r.progress}
							/>
							<input
								aria-label={l('cycle.value')}
								onChange={e => setCell(i, {value: e.target.value.replace(/\D/g, '').slice(0, 5)})}
								value={r.value}
							/>
							<IconButton
								icon={<IconTrash />}
								iconOnly
								label={l('cycle.deleteRow')}
								onClick={() => set({rows: cycle.rows.filter((_, x) => x !== i)})}
							/>
						</div>
					))}
					<div className="signaly-sound-actions">
						<button className="signaly-button" onClick={addRow} type="button">
							{l('cycle.addRow')}
						</button>
					</div>
					<h3>{l('cycle.spinTitle')}</h3>
					<RangeField hint={l('cycle.spinHint')} label={l('cycle.spin')} max={60} min={0} onChange={spin => set({spin})} step={0.5} unit={seconds} value={cycle.spin} />
					<RangeField hint={l('cycle.gapHint')} label={l('cycle.gap')} max={10} min={0} onChange={gap => set({gap})} step={0.1} unit={seconds} value={cycle.gap} />
					<h3>{l('cycle.ratesTitle')}</h3>
					<p className="signaly-field-hint">{l('cycle.ratesHint')}</p>
					<div className="signaly-ticker-row signaly-ticker-rates">
						<strong>{l('cycle.digit')}</strong>
						<strong>{l('cycle.rateFrom')}</strong>
						<strong>{l('cycle.rateTo')}</strong>
					</div>
					{Array.from({length: cycleDigits}, (_, i) => (
						<div className="signaly-ticker-row signaly-ticker-rates" key={i}>
							<span>{l('cycle.digitName', {n: i + 1})}</span>
							<input
								aria-label={l('cycle.rateFromOf', {n: i + 1})}
								min={0.1}
								onChange={e => setRate('from', i, e.target.value)}
								step={1}
								type="number"
								value={cycle.from[i]}
							/>
							<input
								aria-label={l('cycle.rateToOf', {n: i + 1})}
								min={0.1}
								onChange={e => setRate('to', i, e.target.value)}
								step={1}
								type="number"
								value={cycle.to[i]}
							/>
						</div>
					))}
					<ChoiceField
						hint={l('cycle.fontHint')}
						label={l('cycle.font')}
						onChange={font => set({font})}
						options={[
							{label: l('cycle.fontLine'), value: 'none'},
							...[...new Set([cycle.font, ...media.fonts])]
								.filter(f => f && f !== 'none')
								.map(f => ({label: f, value: f}))
						]}
						value={cycle.font || 'none'}
					/>
					<h3>{l('cycle.soundTitle')}</h3>
					<ChoiceField
						hint={media.audio.length === 0 ? t('signaly.blocks.noFiles') : l('cycle.soundHint')}
						label={l('cycle.sound')}
						onChange={sound => set({sound})}
						options={[{label: l('cycle.noSound'), value: ''}, ...media.audio.map(f => ({label: f, value: f}))]}
						value={cycle.sound}
					/>
					{cycle.sound && (
						<RangeField label={l('cycle.volume')} max={100} min={0} onChange={volume => set({volume})} unit="%" value={cycle.volume} />
					)}
				</>
			)}
		</>
	);
};

/** Терминал-11: сообщения с телефонов — «кого ждём», конец дня, порицание, «Благодарность». onDemo — показать образец. */
export const TickerPhonesForm: React.FC<FormProps<TickerPhones> & {onDemo?: () => void; phones: TickerPhones}> = ({onDemo, phones: p, set, story}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.ticker.${key}`, options);
	const {media} = useLists(story);
	const audio = (label: string, value: string, volume: number, onFile: (f: string) => void, onVolume: (v: number) => void) => (
		<>
			<ChoiceField
				hint={media.audio.length === 0 ? t('signaly.blocks.noFiles') : undefined}
				label={label}
				onChange={onFile}
				options={[{label: l('cycle.noSound'), value: ''}, ...[...new Set([...(value ? [value] : []), ...media.audio])].map(f => ({label: f, value: f}))]}
				value={value}
			/>
			{value && <RangeField label={l('phones.volume', {name: label})} max={100} min={0} onChange={onVolume} unit="%" value={volume} />}
		</>
	);

	return (
		<>
			<h3>{l('phones.waitTitle')}</h3>
			<CheckField hint={l('phones.waitHint')} label={l('phones.waitOn')} onChange={waitOn => set({waitOn})} value={p.waitOn} />
			{p.waitOn && <TextField label={l('phones.wait')} onChange={wait => set({wait})} value={p.wait} />}
			<h3>{l('phones.dayHead')}</h3>
			<CheckField hint={l('phones.dayHint')} label={l('phones.dayOn')} onChange={dayOn => set({dayOn})} value={p.dayOn} />
			{p.dayOn && (
				<>
					<RangeField label={l('phones.chapSec')} max={60} min={1} onChange={chapSec => set({chapSec})} unit={l('phones.lateUnit')} value={p.chapSec} />
					{audio(l('phones.chapSound'), p.chapSound, p.chapVolume, chapSound => set({chapSound}), chapVolume => set({chapVolume}))}
					<ChoiceField
						hint={l('phones.interImgHint')}
						label={l('phones.interImg')}
						onChange={interImg => set({interImg})}
						options={[{label: l('phones.interNone'), value: ''}, ...[...new Set([...(p.interImg ? [p.interImg] : []), ...media.img])].map(f => ({label: f, value: f}))]}
						value={p.interImg}
					/>
					{audio(l('phones.dayMusic'), p.dayMusic, p.dayVolume, dayMusic => set({dayMusic}), dayVolume => set({dayVolume}))}
					{(['after1', 'after2'] as const).map((key, i) => (
						<ChoiceField
							key={key}
							label={l('phones.after', {n: i + 1})}
							onChange={v => set({[key]: v})}
							options={[{label: l('phones.afterNone'), value: ''}, ...story.passages.map(x => x.name).sort((x, y) => x.localeCompare(y)).map(x => ({label: x, value: x}))]}
							value={p[key]}
						/>
					))}
				</>
			)}
			<CheckField hint={l('phones.roomsHint')} label={l('phones.roomsOn')} onChange={roomsOn => set({roomsOn})} value={p.roomsOn} />
			<CheckField hint={l('phones.issueHint')} label={l('phones.issueOn')} onChange={issueOn => set({issueOn})} value={p.issueOn} />
			{p.issueOn && <TextField label={l('phones.issue')} onChange={issue => set({issue})} value={p.issue} />}
			{/* Экспресс Т22 (06, 418, 591): порицание на весь экран, музыка сцены. */}
			<h3>{l('phones.busyHead')}</h3>
			<div className="signaly-field-hint">{l('phones.busyHint')}</div>
			<RangeField label={l('phones.busyMin')} max={60} min={1} onChange={busyMin => set({busyMin})} unit={l('phones.busyUnit')} value={p.busyMin} />
			<CheckField hint={l('phones.busyAskHint')} label={l('phones.busyAsk')} onChange={busyAsk => set({busyAsk})} value={p.busyAsk} />
			<h3>{l('phones.sceneHead')}</h3>
			<CheckField hint={l('phones.shameHint')} label={l('phones.shameOn')} onChange={shameOn => set({shameOn})} value={p.shameOn} />
			{p.shameOn && (
				<>
					<TextField label={l('phones.shame')} onChange={shame => set({shame})} value={p.shame} />
					<RangeField label={l('phones.shameSec')} max={180} min={5} onChange={shameSec => set({shameSec})} unit={l('phones.lateUnit')} value={p.shameSec} />
					{audio(l('phones.shameSound'), p.shameSound, p.shameVolume, shameSound => set({shameSound}), shameVolume => set({shameVolume}))}
				</>
			)}
			{audio(l('phones.sceneMusic'), p.sceneMusic, p.sceneVolume, sceneMusic => set({sceneMusic}), sceneVolume => set({sceneVolume}))}
			<div className="signaly-field-hint">{l('phones.sceneMusicHint')}</div>
			<h3>{l('phones.dutyHead')}</h3>
			<CheckField hint={l('phones.dutyHint')} label={l('phones.dutyOn')} onChange={dutyOn => set({dutyOn})} value={p.dutyOn} />
			{p.dutyOn && (
				<>
					<TextField label={l('phones.duty')} onChange={duty => set({duty})} value={p.duty} />
					<ChoiceField
						label={l('phones.dutyNames')}
						onChange={x => set({dutyNames: x === 'name' ? 'name' : 'prof'})}
						options={[
							{label: l('phones.dutyProf'), value: 'prof'},
							{label: l('phones.dutyName'), value: 'name'}
						]}
						value={p.dutyNames}
					/>
				</>
			)}
			<h3>{l('phones.thanksHead')}</h3>
			<CheckField hint={l('phones.thanksHint')} label={l('phones.thanksOn')} onChange={thanksOn => set({thanksOn})} value={p.thanksOn} />
			{p.thanksOn && (
				<>
					<TextField label={l('phones.thanks')} onChange={thanks => set({thanks})} value={p.thanks} />
					{audio(l('phones.signal'), p.signal, p.signalVolume, signal => set({signal}), signalVolume => set({signalVolume}))}
					<TextField label={l('phones.title')} onChange={title => set({title})} value={p.title} />
					<TextField hint={l('phones.phraseHint')} label={l('phones.phrase')} onChange={phrase => set({phrase})} value={p.phrase} />
					<ChoiceField
						label={l('phones.photo')}
						onChange={photo => set({photo: photo === 'color' ? 'color' : 'mono'})}
						options={[
							{label: l('phones.photoMono'), value: 'mono'},
							{label: l('phones.photoColor'), value: 'color'}
						]}
						value={p.photo}
					/>
					<TextField label={l('phones.close')} onChange={closeText => set({close: closeText})} value={p.close} />
					<ChoiceField
						label={l('phones.font')}
						onChange={font => set({font})}
						options={[
							{label: l('phones.fontDefault'), value: ''},
							...systemFonts.map(f => ({label: f, value: f})),
							...media.fonts.map(f => ({label: f, value: f}))
						]}
						value={p.font}
					/>
					{audio(l('phones.music'), p.music, p.musicVolume, music => set({music}), musicVolume => set({musicVolume}))}
					{audio(l('phones.voice'), p.voice, p.voiceVolume, voice => set({voice}), voiceVolume => set({voiceVolume}))}
					<RangeField hint={l('phones.lateHint')} label={l('phones.late')} max={300} min={0} onChange={late => set({late})} unit={l('phones.lateUnit')} value={p.late} />
					{onDemo && (
						<button className="signaly-button" onClick={onDemo} type="button">
							{l('phones.demo')}
						</button>
					)}
				</>
			)}
		</>
	);
};
