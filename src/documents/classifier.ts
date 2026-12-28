import { DocumentType } from '../generated/prisma/enums.js';

// Poids 3 ou plus : indice suffisant à lui seul. Poids 1 ou 2 : à cumuler.
const RULES: Record<Exclude<DocumentType, 'other'>, Record<string, number>> = {
  invoice: {
    facture: 3,
    invoice: 3,
    'total ttc': 2,
    'total ht': 2,
    'net a payer': 2,
    tva: 1,
    echeance: 1,
    client: 1,
  },
  receipt: {
    recu: 3,
    receipt: 3,
    ticket: 2,
    caisse: 2,
    'merci de votre visite': 2,
    'rendu monnaie': 2,
    especes: 1,
  },
  id_card: {
    'carte nationale d identite': 4,
    'carte d identite': 4,
    'identity card': 4,
    'date de naissance': 2,
    'lieu de naissance': 2,
    nationalite: 1,
    sexe: 1,
  },
};
const THRESHOLD = 3;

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

/**
 * Propose une catégorie à partir de mots-clés. En cas d'indices insuffisants ou
 * d'égalité, retourne « other » plutôt que de deviner.
 */
export function classify(text: string): {
  type: DocumentType;
  keywords: string[];
} {
  const content = normalize(text);
  const [best, second] = Object.entries(RULES)
    .map(([type, rules]) => {
      const keywords = Object.keys(rules).filter((word) =>
        content.includes(` ${word} `),
      );
      const score = keywords.reduce((sum, word) => sum + rules[word], 0);
      return { type: type as DocumentType, keywords, score };
    })
    .sort((a, b) => b.score - a.score);

  if (best.score < THRESHOLD || best.score === second.score) {
    return { type: DocumentType.other, keywords: [] };
  }
  return { type: best.type, keywords: best.keywords };
}
