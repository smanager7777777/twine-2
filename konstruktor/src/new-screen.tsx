// Конструктор СИГНАЛЫ (КН-12): «+ экран» — выбрать образец по картинке и дать название. Образцы — model/samples.ts.

import * as React from 'react';
import {Sample, sampleGroups, samples} from './model/samples';

const pictures = import.meta.glob('./samples/*.webp', {eager: true, import: 'default', query: '?url'}) as Record<string, string>;

export const NewScreen: React.FC<{chapter: string; onClose: () => void; onDone: (sample: Sample, name: string) => void; taken: string[]}> = ({chapter, onClose, onDone, taken}) => {
	const free = (base: string) => {
		let n = 2;

		if (!taken.includes(base)) {
			return base;
		}
		while (taken.includes(`${base} ${n}`)) {
			n++;
		}
		return `${base} ${n}`;
	};
	const [sample, setSample] = React.useState(samples[0]);
	/** Название меняется вместе с образцом, пока его не поправили руками. */
	const [typed, setTyped] = React.useState<string>();
	const suggested = free(sample.id === 'empty' ? 'Новый экран' : sample.name.replace(/:/g, ''));
	const name = typed ?? suggested;
	const clean = name.trim();
	const bad = taken.includes(clean) ? 'Такое название уже есть.' : /[[\]|<>]|->|<-/.test(clean) ? 'Без знаков [ ] | < >.' : '';
	const field = React.useRef<HTMLInputElement>(null);
	const done = (s = sample, n = clean) => n && !bad && onDone(s, n);

	return (
		<div className="kk-shade" onMouseDown={e => e.target === e.currentTarget && onClose()}>
			<form
				aria-label="Новый экран"
				aria-modal="true"
				className="kk-catalog kk-new-screen"
				onKeyDown={e => e.key === 'Escape' && onClose()}
				onSubmit={e => {
					e.preventDefault();
					done();
				}}
				role="dialog"
			>
				<div className="kk-dialog-head">
					<h2>Новый экран</h2>
					<span className="kk-where">Встанет: в «{chapter}»</span>
					<span className="kk-grow" />
					<button aria-label="Закрыть" className="kk-x" onClick={onClose} type="button">
						×
					</button>
				</div>
				<p className="kk-empty">Выберите, с чего начать: всё, что на образце, потом меняется.</p>
				<div className="kk-scroll">
					{sampleGroups.map(group => (
						<section key={group}>
							<h3>{group}</h3>
							<div className="kk-cards">
								{samples
									.filter(s => s.group === group)
									.map(s => (
										<button aria-pressed={s.id === sample.id} className="kk-card" key={s.id} onClick={() => setSample(s)} onDoubleClick={() => done(s, typed === undefined ? free(s.id === 'empty' ? 'Новый экран' : s.name.replace(/:/g, '')) : clean)} type="button">
											{pictures[`./samples/${s.id}.webp`] && <img alt="" className="kk-art kk-photo" src={pictures[`./samples/${s.id}.webp`]} />}
											<b>{s.name}</b>
											<span>{s.about}</span>
										</button>
									))}
							</div>
						</section>
					))}
				</div>
				<div className="kk-new-foot">
					<label>
						Как назвать экран?
						<input autoFocus className="kk-input" onChange={e => setTyped(e.target.value)} onFocus={e => e.target.select()} ref={field} value={name} />
					</label>
					<button className="kk-button kk-main" disabled={!clean || !!bad} type="submit">
						Готово
					</button>
					<button className="kk-button" onClick={onClose} type="button">
						Отмена
					</button>
					{bad && <p className="kk-notice">{bad}</p>}
				</div>
			</form>
		</div>
	);
};
