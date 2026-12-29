export interface KeywordRule {
  id: string;
  strongKeywords: string[];
  weakKeywords: string[];
}

// Un titre pèse plus que la même expression citée dans le corps du texte.
const TITLE_SCORE = 10;
const STRONG_SCORE = 3;
const WEAK_SCORE = 1;
const MIN_WEAK_MATCHES = 2;
const TITLE_LINES = 10;

/** Minuscules, sans accents ni ponctuation : tolère les variations de l'OCR. */
function normalize(text: string): string {
  const words = text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return ` ${words} `;
}

function found(content: string, keywords: string[]): string[] {
  return keywords.filter((keyword) => {
    const wanted = normalize(keyword);
    return wanted.trim() !== '' && content.includes(wanted);
  });
}

// Sans mot-clé fort, la position vaut Infinity.
const compare = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

/**
 * Cherche la catégorie correspondant au texte. Une catégorie est retenue avec
 * un mot-clé fort ou deux faibles. À score égal, celle dont un mot-clé fort
 * apparaît en premier gagne (le titre précède les citations) ; sinon retourne
 * null plutôt que de deviner.
 */
export function classify(
  text: string,
  rules: KeywordRule[],
): { categoryId: string | null; keywords: string[] } {
  const content = normalize(text);
  const title = normalize(
    text
      .split('\n')
      .filter((line) => line.trim())
      .slice(0, TITLE_LINES)
      .join('\n'),
  );

  const [best, second] = rules
    .map((rule) => {
      const strong = found(content, rule.strongKeywords);
      const weak = found(content, rule.weakKeywords);
      const inTitle = found(title, strong).length;
      const score =
        inTitle * TITLE_SCORE +
        (strong.length - inTitle) * STRONG_SCORE +
        weak.length * WEAK_SCORE;
      const eligible = strong.length > 0 || weak.length >= MIN_WEAK_MATCHES;
      return {
        categoryId: rule.id,
        keywords: [...strong, ...weak],
        score: eligible ? score : 0,
        position: Math.min(
          ...strong.map((keyword) => content.indexOf(normalize(keyword))),
        ),
      };
    })
    .sort((a, b) => b.score - a.score || compare(a.position, b.position));

  const tie =
    second &&
    best.score === second.score &&
    compare(best.position, second.position) === 0;
  if (!best || best.score === 0 || tie) {
    return { categoryId: null, keywords: [] };
  }
  return { categoryId: best.categoryId, keywords: best.keywords };
}
