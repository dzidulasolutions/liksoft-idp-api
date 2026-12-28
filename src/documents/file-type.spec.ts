import { detectMimeType } from './file-type.js';

describe('detectMimeType', () => {
  it('reconnaît un PDF', () => {
    expect(detectMimeType(Buffer.from('%PDF-1.7'))).toBe('application/pdf');
  });

  it('refuse un contenu inconnu ou vide', () => {
    expect(detectMimeType(Buffer.from('MZ executable'))).toBeNull();
    expect(detectMimeType(Buffer.alloc(0))).toBeNull();
  });
});
