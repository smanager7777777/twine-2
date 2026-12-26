// Версия программы: 0.1.<номер сборки GitHub>; локально — 0.1.0. Первые два числа меняются руками.
export const version = () => `0.1.${Number(process.env.KONSTRUKTOR_BUILD) || 0}`;
