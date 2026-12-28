import { classify } from './classifier.js';

describe('classify', () => {
  it.each([
    ['FACTURE N° 12\nTotal TTC 125000', 'invoice'],
    ['Reçu de paiement, espèces', 'receipt'],
    ["CARTE NATIONALE D'IDENTITÉ\nDate de naissance", 'id_card'],
    ['Bonjour, voici un courrier', 'other'],
    ['facture reçu', 'other'],
  ])('%s', (text, expected) => {
    expect(classify(text).type).toBe(expected);
  });
});
