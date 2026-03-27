export const formatLongDate = (value: string) =>
  new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(value),
  );

export const todayIso = () => new Date().toISOString().slice(0, 10);

export const classNames = (...values: Array<string | false | null | undefined>) =>
  values.filter(Boolean).join(' ');

export const getLevelLabel = (level: number | null | undefined) => {
  if (!level) return 'Public';
  return `Kriya L${level}`;
};

export const stubTranslate = (content: string, language: string) =>
  `[${language.toUpperCase()} translation stub] ${content}`;
