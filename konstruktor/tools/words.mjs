// Слова общих подсказок (public/locales/ru.json — одни на Twine и конструктор) → слова конструктора: без номеров решений автора
// и без слов одной игры. Свои строки целиком — в konstruktor/locales/ru.json, они важнее.
const forms = [
	['сотрудниками', 'персонажами'],
	['сотрудниках', 'персонажах'],
	['сотрудникам', 'персонажам'],
	['сотрудников', 'персонажей'],
	['сотрудником', 'персонажем'],
	['сотруднике', 'персонаже'],
	['сотруднику', 'персонажу'],
	['сотрудника', 'персонажа'],
	['сотрудники', 'персонажи'],
	['сотрудник', 'персонаж']
];
const big = s => s[0].toUpperCase() + s.slice(1);

export function plainWords(text) {
	const words = text
		// «(890, 892, 916)» — номера решений; «(как в телефоне, 860)» — остаётся «(как в телефоне)».
		.replace(/ ?\(\d{3}(?:, \d{3})*\)/g, '')
		.replace(/\((\d{3}(?:, \d{3})*): /g, '(')
		.replace(/, \d{3}\)/g, ')');

	return forms.reduce((s, [a, b]) => s.replaceAll(a, b).replaceAll(big(a), big(b)), words);
}

/** Все строки словаря — на месте. */
export function plainAll(to) {
	for (const [key, value] of Object.entries(to)) {
		if (typeof value === 'string') {
			to[key] = plainWords(value);
		} else if (value && typeof value === 'object') {
			plainAll(value);
		}
	}
	return to;
}
