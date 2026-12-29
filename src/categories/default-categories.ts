const category = (
  code: string,
  name: string,
  strong: string[],
  weak: string[],
) => ({ code, name, strongKeywords: strong, weakKeywords: weak });

/** Créées au premier démarrage seulement ; modifiables ensuite par l'API. */
export const DEFAULT_CATEGORIES = [
  category(
    'invoice',
    'Facture',
    ['facture', 'invoice'],
    ['total ttc', 'total ht', 'net à payer', 'tva', 'échéance'],
  ),
  category(
    'receipt',
    'Reçu',
    ['reçu de paiement', 'reçu de caisse', 'quittance', 'receipt'],
    [
      'reçu',
      'ticket',
      'caisse',
      'espèces',
      'rendu monnaie',
      'merci de votre visite',
    ],
  ),
  category(
    'id_card',
    "Carte d'identité",
    ["carte nationale d'identité", "carte d'identité", 'identity card'],
    ['nationalité', 'sexe', 'taille', 'date de naissance', "date d'expiration"],
  ),
  category(
    'passport',
    'Passeport',
    ['passeport', 'passport'],
    ['nationalité', 'date de délivrance', "date d'expiration"],
  ),
  category(
    'driving_licence',
    'Permis de conduire',
    ['permis de conduire', 'driving licence'],
    ['catégorie', 'véhicules', 'date de délivrance'],
  ),
  category(
    'birth_certificate',
    'Acte de naissance',
    ['acte de naissance', 'extrait de naissance', 'déclaration de naissance'],
    [
      'né le',
      'née le',
      'mairie',
      "officier d'état civil",
      'fils de',
      'fille de',
    ],
  ),
  category(
    'nationality_certificate',
    'Certificat de nationalité',
    ['certificat de nationalité'],
    ['tribunal', 'nationalité togolaise', 'greffier'],
  ),
  category(
    'school_report',
    'Bulletin de notes',
    ['bulletin de notes', 'relevé de notes', 'bulletin scolaire'],
    ['moyenne', 'trimestre', 'semestre', 'coefficient', 'rang'],
  ),
  category(
    'payslip',
    'Bulletin de paie',
    ['bulletin de paie', 'bulletin de salaire', 'fiche de paie'],
    ['salaire de base', 'net à payer', 'cotisations', 'employeur', 'matricule'],
  ),
  category(
    'diploma',
    'Diplôme',
    ['le présent diplôme', 'confère le diplôme', 'diplôme est décerné'],
    ['diplôme', 'jury', 'mention', 'session'],
  ),
  category(
    'attestation',
    'Attestation',
    ["j'atteste", 'atteste que', 'en foi de quoi'],
    ['attestation', 'je soussigné', 'certifie'],
  ),
  category(
    'medical_certificate',
    'Certificat médical',
    ['certificat médical'],
    ['docteur', 'patient', 'arrêt de travail', 'repos'],
  ),
  category(
    'cv',
    'CV',
    ['curriculum vitae'],
    [
      'expérience professionnelle',
      'expériences professionnelles',
      'compétences',
      'langues',
      'formation',
      "centres d'intérêt",
    ],
  ),
];
