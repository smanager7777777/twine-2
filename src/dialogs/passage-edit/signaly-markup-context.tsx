// Конструктор-05: поле, где в тексте бывают детали (значение, действие, картинка). В Twine — обычное поле с командами;
// в «Конструкторе СИГНАЛЫ» — своё поле: слова и плашки, без знаков разметки. Здесь — только договор между ними.

import * as React from 'react';

/** Что можно вставить в текст этого поля кроме обычных деталей: «кто ввёл код», «введённый код». */
export interface MarkupInsert {
	label: string;
	raw: string;
}

export interface MarkupFieldProps {
	hint?: string;
	inserts?: MarkupInsert[];
	label: string;
	onChange: (value: string) => void;
	/** Только слова и вставки из inserts: строка событий, надписи. */
	plain?: boolean;
	value: string;
}

export const MarkupContext = React.createContext<React.ComponentType<MarkupFieldProps> | undefined>(undefined);
