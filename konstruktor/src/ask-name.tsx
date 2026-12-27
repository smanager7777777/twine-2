// Конструктор СИГНАЛЫ: окошко с одним вопросом — имя экрана, главы, своей детали.

import * as React from 'react';

/** Окошко с одним вопросом: имя экрана или главы. */
export const AskName: React.FC<{label: string; onClose: () => void; onDone: (name: string) => void; start: string; taken: string[]}> = ({label, onClose, onDone, start, taken}) => {
	const [name, setName] = React.useState(start);
	const clean = name.trim();
	const bad = clean !== start && taken.includes(clean) ? 'Такое название уже есть.' : /[[\]|<>]|->|<-/.test(clean) ? 'Без знаков [ ] | < >.' : '';

	return (
		<div className="kk-shade" onMouseDown={e => e.target === e.currentTarget && onClose()}>
			<form
				className="kk-ask"
				onKeyDown={e => e.key === 'Escape' && onClose()}
				onSubmit={e => {
					e.preventDefault();
					if (clean && !bad) {
						onDone(clean);
					}
				}}
			>
				<label>
					{label}
					<input autoFocus className="kk-input" onChange={e => setName(e.target.value)} onFocus={e => e.target.select()} value={name} />
				</label>
				{bad && <p className="kk-notice">{bad}</p>}
				<div className="kk-row">
					<button className="kk-button kk-main" disabled={!clean || !!bad} type="submit">
						Готово
					</button>
					<button className="kk-button" onClick={onClose} type="button">
						Отмена
					</button>
				</div>
			</form>
		</div>
	);
};
