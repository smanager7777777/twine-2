// «Twine СИГНАЛЫ»: общие настройки оформления терминала по разделам — цвета, шрифт, окно, мерцание, окна-сообщения, поля ввода,
// подсказки (шаг 1.1). Конструктор-09: вынесены из окна «Оформление терминала»; конструктор показывает их по одному разделу (only).

import * as React from 'react';
import {useTranslation} from 'react-i18next';
import {useGameFolder} from '../../store/use-game-folder';
import {dialogFromAuthor, inputFromAuthor, SignalyAppearance, systemFonts} from '../../util/signaly/signaly-appearance';
import {readKinds} from '../../util/signaly/signaly-kinds';
import {CheckField, ChoiceField, ColorField, RangeField, TextField} from './signaly-appearance-fields';

export const appearanceSections = ['colors', 'screen', 'window', 'flicker', 'crt', 'protect', 'start', 'dialogs', 'inputs', 'tips', 'articles', 'text'] as const;
export type AppearanceSection = (typeof appearanceSections)[number];

export const AppearanceForm: React.FC<{
	appearance: SignalyAppearance;
	fonts: string[];
	onSampleDialog: () => void;
	onSampleTip: () => void;
	/** Какие разделы показать; нет — все. */
	only?: AppearanceSection[];
	set: (patch: Partial<SignalyAppearance>) => void;
	sounds: string[];
	/** Стили истории: из них — прежний вид окон-сообщений и полей, когда их включают. */
	stylesheet: string;
}> = ({appearance, fonts, onSampleDialog, onSampleTip, only, set, sounds, stylesheet}) => {
	const {t} = useTranslation();
	const {available} = useGameFolder();
	const shown = (name: AppearanceSection) => !only || only.includes(name);

	function saveColor(color: string) {
		if (!appearance.savedColors.includes(color)) {
			set({savedColors: [...appearance.savedColors, color]});
		}
	}

	// Включая окна-сообщения, берём значения из правил автора .ui-dialog.
	function turnDialogs(on: boolean) {
		set({...(on ? dialogFromAuthor(stylesheet) : {}), dialogOn: on});
	}

	// Включая поля ввода, берём значения из правила автора input, textarea.
	function turnInputs(on: boolean) {
		set({...(on ? inputFromAuthor(stylesheet) : {}), inputOn: on});
	}

	const label = (key: string) => t(`signaly.appearance.fields.${key}`);
	const hint = (key: string) => {
		const text = t(`signaly.appearance.hints.${key}`, {defaultValue: ''});

		return text === '' ? undefined : text;
	};
	const color = (key: keyof SignalyAppearance) => (
		<ColorField
			hint={hint(key)}
			label={label(key)}
			onChange={value => set({[key]: value})}
			onSaveColor={saveColor}
			savedColors={appearance.savedColors}
			value={appearance[key] as string}
		/>
	);
	const range = (
		key: keyof SignalyAppearance,
		min: number,
		max: number,
		unit: string,
		step = 1
	) => (
		<RangeField
			hint={hint(key)}
			label={label(key)}
			max={max}
			min={min}
			onChange={value => set({[key]: value})}
			step={step}
			unit={unit}
			value={appearance[key] as number}
		/>
	);
	const check = (key: keyof SignalyAppearance) => (
		<CheckField
			hint={hint(key)}
			label={label(key)}
			onChange={value => set({[key]: value})}
			value={appearance[key] as boolean}
		/>
	);
	const px = t('signaly.appearance.units.px');
	const percent = '%';
	const seconds = t('signaly.appearance.units.seconds');

	return (
		<>
			{shown('colors') && (
				<section>
					<h3>{t('signaly.appearance.sections.colors')}</h3>
					<p className="signaly-field-hint">
						{t('signaly.appearance.hints.savedColors')}
					</p>
					<div className="signaly-swatches large">
						{appearance.savedColors.map(c => (
							<span className="signaly-saved-color" key={c}>
								<span
									className="signaly-swatch"
									style={{background: c}}
									title={c}
								/>
								<button
									aria-label={t('signaly.appearance.removeColor', {color: c})}
									className="signaly-remove-color"
									onClick={() => set({savedColors: appearance.savedColors.filter(x => x !== c)})}
									title={t('signaly.appearance.removeColor', {color: c})}
									type="button"
								>
									×
								</button>
							</span>
						))}
					</div>
				</section>
			)}
			{shown('screen') && (
				<section>
					<h3>{t('signaly.appearance.sections.screen')}</h3>
					{color('pageBg')}
					{color('textColor')}
					<ChoiceField
						hint={
							available ? hint('font') : t('signaly.appearance.hints.fontWeb')
						}
						label={label('font')}
						onChange={value =>
							value.startsWith('media/')
								? set({fontFile: value})
								: set({font: value, fontFile: ''})
						}
						options={[
							...systemFonts.map(f => ({label: f, value: f})),
							...fonts.map(f => ({
								label: t('signaly.appearance.fontFile', {
									name: f.replace(/^media\/fonts\//, '')
								}),
								value: f
							}))
						]}
						value={appearance.fontFile || appearance.font}
					/>
					{range('fontSize', 10, 80, px)}
				</section>
			)}
			{shown('window') && (
				<section>
					<h3>{t('signaly.appearance.sections.window')}</h3>
					{range('winWidth', 200, 1920, px)}
					{range('winHeight', 200, 1080, px)}
					{range('winPadding', 0, 200, px)}
					{range('winOffsetX', -900, 900, px)}
					{range('winOffsetY', -500, 500, px)}
					{color('winBg')}
					{range('borderWidth', 0, 20, px)}
					{color('borderColor')}
					{range('glowSize', 0, 60, px)}
					{color('glowColor')}
					{check('lineScroll')}
				</section>
			)}
			{shown('flicker') && (
				<section>
					<h3>{t('signaly.appearance.sections.flicker')}</h3>
					{check('flicker')}
					{range('flickerPeriod', 0.05, 2, seconds, 0.05)}
					{range('flickerDepth', 0, 50, percent)}
				</section>
			)}
			{shown('crt') && (
				<section>
					<h3>{t('signaly.appearance.sections.crt')}</h3>
					{range('vignette', 0, 100, percent)}
					{range('noise', 0, 100, percent)}
				</section>
			)}
			{shown('protect') && (
				<section>
					<h3>{t('signaly.appearance.sections.protect')}</h3>
					{check('noSelect')}
					{check('noContextMenu')}
					{check('noZoom')}
					{range('hideCursor', 0, 60, seconds)}
				</section>
			)}
			{shown('start') && (
				<section>
					<h3>{t('signaly.appearance.sections.start')}</h3>
					<TextField
						hint={hint('startText')}
						label={label('startText')}
						onChange={value => set({startText: value})}
						value={appearance.startText}
					/>
					<ChoiceField
						hint={
							available
								? hint('startSound')
								: t('signaly.appearance.hints.soundWeb')
						}
						label={label('startSound')}
						onChange={value => set({startSound: value})}
						options={[
							{label: t('signaly.appearance.noSound'), value: ''},
							...sounds.map(s => ({
								label: s.replace(/^media\/audio\//, ''),
								value: s
							}))
						]}
						value={appearance.startSound}
					/>
					{range('startVolume', 0, 100, percent)}
				</section>
			)}
			{shown('dialogs') && (
				<section>
					<h3>{t('signaly.appearance.sections.dialogs')}</h3>
					<CheckField
						hint={hint('dialogOn')}
						label={label('dialogOn')}
						onChange={turnDialogs}
						value={appearance.dialogOn}
					/>
					{appearance.dialogOn && (
						<>
							{color('dialogBg')}
							{color('dialogColor')}
							{range('dialogSize', 10, 80, px)}
							{color('dialogBorderColor')}
							{range('dialogBorderWidth', 0, 20, px)}
							{range('dialogGlow', 0, 60, px)}
							{color('dialogTitleBg')}
							{color('dialogTitleColor')}
							{range('dialogTitleSize', 10, 80, px)}
							{range('dialogTitleLine', 0, 10, px)}
						</>
					)}
					<button
						className="signaly-button"
						onClick={() => onSampleDialog()}
						type="button"
					>
						{t('signaly.appearance.sampleDialog')}
					</button>
				</section>
			)}
			{shown('inputs') && (
				<section>
					<h3>{t('signaly.appearance.sections.inputs')}</h3>
					<CheckField
						hint={hint('inputOn')}
						label={label('inputOn')}
						onChange={turnInputs}
						value={appearance.inputOn}
					/>
					{appearance.inputOn && (
						<>
							{color('inputBg')}
							{color('inputColor')}
							{color('inputBorderColor')}
							{color('inputHoverBg')}
							{color('inputHoverBorderColor')}
							{range('inputBorderWidth', 0, 20, px)}
							{range('inputGlow', 0, 60, px)}
							<ChoiceField
								label={label('inputFont')}
								onChange={value => set({inputFont: value})}
								options={[
									{label: t('signaly.appearance.inputFontSame'), value: ''},
									...systemFonts.map(f => ({label: f, value: f})),
									...fonts.map(f => ({label: f.replace(/^media\/fonts\//, ''), value: f}))
								]}
								value={appearance.inputFont}
							/>
							{range('inputSize', 10, 80, px)}
							{range('inputWidth', 0, 1500, px)}
						</>
					)}
				</section>
			)}
			{shown('tips') && (
				<section>
					<h3>{t('signaly.appearance.sections.tips')}</h3>
					<p className="signaly-field-hint">{t('signaly.appearance.tipHint')}</p>
					{color('tipBg')}
					{color('tipColor')}
					{color('tipBorderColor')}
					{range('tipBorderWidth', 0, 20, px)}
					{range('tipRadius', 0, 40, px)}
					{range('tipWidth', 80, 1500, px)}
					<ChoiceField
						label={label('tipFont')}
						onChange={value => set({tipFont: value})}
						options={[
							{label: t('signaly.appearance.inputFontSame'), value: ''},
							...systemFonts.map(f => ({label: f, value: f})),
							...fonts.map(f => ({label: f.replace(/^media\/fonts\//, ''), value: f}))
						]}
						value={appearance.tipFont}
					/>
					{range('tipSize', 0, 80, px)}
					{color('tipLineColor')}
					{range('tipLineWidth', 0, 10, px)}
					<button
						className="signaly-button"
						onClick={() => onSampleTip()}
						type="button"
					>
						{t('signaly.appearance.sampleTip')}
					</button>
				</section>
			)}
			{shown('articles') && (
				<section>
					<h3>{t('signaly.appearance.sections.articles')}</h3>
					<TextField
						hint={hint('articleBack')}
						label={label('articleBack')}
						onChange={value => set({articleBack: value})}
						value={appearance.articleBack}
					/>
					<ChoiceField
						label={label('articleBackKind')}
						onChange={value => set({articleBackKind: value})}
						options={(readKinds(stylesheet)?.kinds ?? [{cls: '', name: t('signaly.blocks.onscreen.plain')}]).map(k => ({
							label: k.name,
							value: k.cls
						}))}
						value={appearance.articleBackKind}
					/>
					{check('articleBackButton')}
				</section>
			)}
			{shown('text') && (
				<section>
					<h3>{t('signaly.appearance.sections.text')}</h3>
					{check('typeClick')}
					{check('typeSeen')}
					<h4 className="signaly-block-subtitle">{t('signaly.appearance.glitch')}</h4>
					<p className="signaly-field-hint">{t('signaly.appearance.glitchHint')}</p>
					{color('glitchColor')}
					{color('glitchBg')}
					{color('glitchShadow1')}
					{color('glitchShadow2')}
					{range('glitchShift', 0, 30, px, 0.5)}
					{range('glitchSpeed', 0.2, 10, seconds, 0.1)}
				</section>
			)}
		</>
	);
};
