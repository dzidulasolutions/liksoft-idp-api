import { classify } from './classifier.js';
import { DEFAULT_CATEGORIES } from './default-categories.js';

const rules = DEFAULT_CATEGORIES.map((c) => ({ ...c, id: c.code }));

describe('classify', () => {
  it.each([
    [
      "EXTRAIT D'ACTE DE NAISSANCE\nNé le 2 mai\nReçu à la mairie",
      'birth_certificate',
    ],
    ['FACTURE N° 12\nTotal TTC 125000', 'invoice'],
    ["CARTE NATIONALE D'IDENTITÉ\nNé le 1 mars", 'id_card'],
    [
      'CERTIFICAT DE NATIONALITÉ\nvu l’acte de naissance',
      'nationality_certificate',
    ],
    [
      'Jean Test\nExpérience professionnelle\nCompétences\nLangues\nAttestation de stage',
      'cv',
    ],
    ['Bonjour, voici un courrier reçu', null],
    ['REÇU DE PAIEMENT\nfacture n° 12', 'receipt'],
    ['caisse, mention', null],
    ['ticket caisse, jury mention', null],
  ])('%s', (text, expected) => {
    expect(classify(text, rules).categoryId).toBe(expected);
  });
});
