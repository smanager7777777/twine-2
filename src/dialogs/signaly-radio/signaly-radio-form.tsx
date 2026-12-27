// «Twine СИГНАЛЫ»: настройки одного вида радио — тип, цвета, шумы, помехи (шаг 7.2).
// Конструктор-09: вынесены из окна «Радио» — та же форма стоит в окне конструктора.

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {Story} from '../../store/stories';
import {radioFrames, RadioPartColor, radioPartColors, radioPartFor, radioReady, radioTypes, RadioView} from '../../util/signaly/signaly-radio';
import {useLists} from '../passage-edit/signaly-block-panel';
import {ButtonsField, ChoiceField, ColorField, RangeField, TextField} from '../signaly-appearance/signaly-appearance-fields';

export const RadioForm: React.FC<{
	/** Сколько помех в его папке окна «Музыка». */
	jamCount: number;
	savedColors: string[];
	set: (patch: Partial<RadioView>) => void;
	story: Story;
	/** На скольких экранах стоит. */
	used: number;
	view: RadioView;
}> = ({jamCount, savedColors, set, story, used, view: v}) => {
	const {t} = useTranslation();
	const l = (key: string, options?: Record<string, unknown>) => t(`signaly.radio.${key}`, options);
	const {media} = useLists(story);
	const s = t('signaly.appearance.units.seconds');
	const audioOptions = (value: string) => [
		{label: l('noSound'), value: ''},
		...[...new Set([value, ...media.audio])].filter(Boolean).map(f => ({label: f, value: f}))
	];

	// Свой цвет части (сессия 29): пусто — как у элементов (внутренний каркас — как у каркаса).
	function partColor(v: RadioView, key: RadioPartColor) {
		if (!radioPartFor(key, v.type)) {
			return null;
		}

		// Лампочка по умолчанию — как шкала (сессия 30, ответ 6Б).
		const base = key === 'inner' ? v.frame : key === 'lamp' ? v.scale || v.elements : v.elements;

		return (
			<div className="signaly-radio-part" key={key}>
				<ColorField
					hint={v[key] ? undefined : l(key === 'inner' ? 'asFrame' : key === 'lamp' ? 'asScale' : 'asElements')}
					label={l(`parts.${key}`)}
					onChange={value => set({[key]: value} as Partial<RadioView>)}
					onSaveColor={() => {}}
					savedColors={savedColors}
					value={v[key] || base}
				/>
				{v[key] && (
					<button className="signaly-small-button" onClick={() => set({[key]: ''} as Partial<RadioView>)} type="button">
						{l(key === 'inner' ? 'resetFrame' : key === 'lamp' ? 'resetScale' : 'resetElements')}
					</button>
				)}
			</div>
		);
	}

	return (
		<>
			<TextField hint={l('nameHint')} label={l('name')} onChange={name => set({name})} value={v.name} />
			<ButtonsField
				hint={l('typeHint')}
				label={l('type')}
				onChange={type => radioReady.includes(type as RadioView['type']) && set({type: type as RadioView['type']})}
				options={radioTypes.map(type => ({
					label: l(`types.${type}`, {frame: radioFrames[type]}) + (radioReady.includes(type) ? '' : ` — ${l('later')}`),
					value: type
				}))}
				value={v.type}
			/>
			<h3>{l('colors')}</h3>
			<ColorField label={l('frame')} onChange={frame => set({frame})} onSaveColor={() => {}} savedColors={savedColors} value={v.frame} />
			<ColorField
				hint={l('elementsHint')}
				label={l('elements')}
				onChange={elements => set({elements})}
				onSaveColor={() => {}}
				savedColors={savedColors}
				value={v.elements}
			/>
			{radioPartColors.map(key => partColor(v, key))}
			<TextField hint={l('labelHint')} label={l('label')} onChange={label => set({label})} value={v.label} />
			{(v.type === 'reverse' || v.type === 'decoder') && (
				<>
					<h3>{l('reverseTitle')}</h3>
					<p className="signaly-field-hint">{l('reverseHint')}</p>
				</>
			)}
			{v.type === 'decoder' && (
				<>
					<h3>{l('decoderTitle')}</h3>
					<p className="signaly-field-hint">{l('decoderHint')}</p>
				</>
			)}
			{v.type !== 'broken' && (
				<>
					<h3>{l('airTitle')}</h3>
					<p className="signaly-field-hint">{l('airHint')}</p>
					<TextField hint={l('incomingHint')} label={l('incoming')} onChange={incoming => set({incoming})} value={v.incoming} />
					<RangeField
						hint={l('catchHint')}
						label={l('catch')}
						max={60}
						min={1}
						onChange={catchTime => set({catchTime})}
						unit={s}
						value={v.catchTime}
					/>
					<h3>{l('noiseTitle')}</h3>
					<ChoiceField
						hint={media.audio.length === 0 ? t('signaly.blocks.noFiles') : l('noiseHint')}
						label={l('noise')}
						onChange={noise => set({noise})}
						options={audioOptions(v.noise)}
						value={v.noise}
					/>
					{v.noise !== '' && (
						<>
							<RangeField label={l('noiseVolume')} max={100} min={0} onChange={noiseVolume => set({noiseVolume})} unit="%" value={v.noiseVolume} />
							<TextField hint={l('noiseRangesHint')} label={l('noiseRanges')} onChange={noiseRanges => set({noiseRanges})} value={v.noiseRanges} />
						</>
					)}
					<h3>{l('jamsTitle')}</h3>
					<p className="signaly-field-hint">{l('jamsMoved', {name: v.name, count: jamCount})}</p>
					<RangeField label={l('jamsMin')} max={50} min={0} onChange={jamsMin => set({jamsMin})} unit="" value={v.jamsMin} />
					<RangeField hint={l('jamsMaxHint', {files: jamCount})} label={l('jamsMax')} max={50} min={0} onChange={jamsMax => set({jamsMax})} unit="" value={v.jamsMax} />
				</>
			)}
			{v.type === 'broken' && (
				<>
					<h3>{l('sparksTitle')}</h3>
					<RangeField hint={l('sparksHint')} label={l('sparks')} max={100} min={0} onChange={sparks => set({sparks})} unit="" value={v.sparks} />
					<ChoiceField
						hint={media.audio.length === 0 ? t('signaly.blocks.noFiles') : undefined}
						label={l('sparkSound')}
						onChange={sparkSound => set({sparkSound})}
						options={audioOptions(v.sparkSound)}
						value={v.sparkSound}
					/>
					{v.sparkSound !== '' && (
						<RangeField
							label={l('sparkVolume')}
							max={100}
							min={0}
							onChange={sparkVolume => set({sparkVolume})}
							unit="%"
							value={v.sparkVolume}
						/>
					)}
				</>
			)}
			<p className="signaly-field-hint">{l('used', {count: used})}</p>
		</>
	);
};
