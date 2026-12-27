const LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z",
  и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", ө: "u", п: "p",
  р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "h", ц: "ts", ч: "ch",
  ш: "sh", щ: "sh", ъ: "", ы: "ii", ь: "", э: "e", ю: "yu", я: "ya", "×": "x",
};

/** "Плитаны цавуу A" → "plitanii-tsavuu-a" */
export const latinHandle = (text: string) =>
  text
    .toLowerCase()
    .replace(/[а-яёөү×]/g, (letter) => LATIN[letter] ?? "")
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Adds "-2", "-3"… until the value isn't taken. */
export const makeUnique = (value: string, taken: Set<string>) => {
  let unique = value;

  for (let i = 2; taken.has(unique); i++) {
    unique = `${value}-${i}`;
  }

  return unique;
};
