const SIGNATURES = [
  { mimeType: 'application/pdf', bytes: Buffer.from('%PDF-') },
  {
    mimeType: 'image/png',
    bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  { mimeType: 'image/jpeg', bytes: Buffer.from([0xff, 0xd8, 0xff]) },
];

/**
 * Détermine le type d'après le contenu : le nom et le type annoncés par le
 * client sont falsifiables. Retourne `null` si le format n'est pas accepté.
 */
export function detectMimeType(content: Buffer): string | null {
  const match = SIGNATURES.find(({ bytes }) =>
    content.subarray(0, bytes.length).equals(bytes),
  );
  return match?.mimeType ?? null;
}
