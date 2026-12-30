export const CUSTOM_ORDER_PRICES_EUR = {
  'T-Shirt': 55,
  Hoodie: 85,
  Jacket: 135,
  Cap: 42,
} as const;

export type NormalizedCustomDesignDetails = {
  garmentType: keyof typeof CUSTOM_ORDER_PRICES_EUR;
  garmentColor: string;
  garmentColorHex: string;
  size: string;
  customText?: string;
  textColor?: string;
  fontStyle?: string;
  patternName?: string;
  patternSvg?: string;
  notes?: string;
  uploadedLogoUrl?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const boundedText = (value: unknown, maxLength: number, required = false) => {
  if (value === undefined || value === null) return required ? null : '';
  if (typeof value !== 'string' || value.length > maxLength) return null;
  const normalized = value.trim();
  return required && !normalized ? null : normalized;
};

export const normalizeCustomDesignDetails = (value: unknown): NormalizedCustomDesignDetails | null => {
  if (
    !isRecord(value) ||
    typeof value.garmentType !== 'string' ||
    !Object.prototype.hasOwnProperty.call(CUSTOM_ORDER_PRICES_EUR, value.garmentType)
  ) return null;
  const garmentColor = boundedText(value.garmentColor, 40, true);
  const garmentColorHex = boundedText(value.garmentColorHex, 7, true);
  const size = boundedText(value.size, 8, true);
  const customText = boundedText(value.customText, 24);
  const textColor = boundedText(value.textColor, 7);
  const fontStyle = boundedText(value.fontStyle, 40);
  const patternName = boundedText(value.patternName, 60);
  const patternSvg = boundedText(value.patternSvg, 100);
  const notes = boundedText(value.notes, 120);
  const uploadedLogoUrl = boundedText(value.uploadedLogoUrl, 2_800_000);
  if (
    garmentColor === null ||
    garmentColorHex === null ||
    !/^#[\da-f]{6}$/i.test(garmentColorHex) ||
    size === null ||
    customText === null ||
    textColor === null ||
    (textColor && !/^#[\da-f]{6}$/i.test(textColor)) ||
    fontStyle === null ||
    patternName === null ||
    patternSvg === null ||
    notes === null ||
    uploadedLogoUrl === null
  ) return null;

  return {
    garmentType: value.garmentType as NormalizedCustomDesignDetails['garmentType'],
    garmentColor,
    garmentColorHex,
    size,
    ...(customText ? { customText } : {}),
    ...(textColor ? { textColor } : {}),
    ...(fontStyle ? { fontStyle } : {}),
    ...(patternName ? { patternName } : {}),
    ...(patternSvg ? { patternSvg } : {}),
    ...(notes ? { notes } : {}),
    ...(uploadedLogoUrl ? { uploadedLogoUrl } : {}),
  };
};

export const customDesignSummary = (details: NormalizedCustomDesignDetails) =>
  [
    `${details.garmentType}, ${details.garmentColor}, size ${details.size}`,
    details.customText ? `text "${details.customText}"` : '',
    details.patternName ? `pattern ${details.patternName}` : '',
    details.fontStyle ? `font ${details.fontStyle}` : '',
    details.notes ? `notes: ${details.notes}` : '',
    details.uploadedLogoUrl ? 'uploaded artwork attached' : '',
  ].filter(Boolean).join('; ');

export const artworkFromDataUrl = (value: string) => {
  const match = value.match(/^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([a-z\d+/]+=*)$/i);
  if (!match || match[2].length > 1_400_000) return null;
  let binary: string;
  try {
    binary = atob(match[2]);
  } catch {
    return null;
  }
  if (binary.length === 0 || binary.length > 1_000_000) return null;
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const extension = match[1].toLowerCase() === 'image/svg+xml'
    ? 'svg'
    : match[1].toLowerCase().split('/')[1] === 'jpeg' ? 'jpg' : match[1].toLowerCase().split('/')[1];
  return { contentType: match[1].toLowerCase(), extension, bytes };
};
