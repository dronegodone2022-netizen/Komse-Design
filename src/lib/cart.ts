import { CartItem, CustomDesignDetails, Product } from '../types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isProduct = (value: unknown): value is Product => {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price > 0 &&
    typeof value.rating === 'number' &&
    typeof value.reviewCount === 'number' &&
    typeof value.image === 'string' &&
    isStringArray(value.gallery) &&
    typeof value.description === 'string' &&
    isStringArray(value.features) &&
    isStringArray(value.sizes) &&
    Array.isArray(value.colors) &&
    value.colors.every((color) =>
      isRecord(color) && typeof color.name === 'string' && typeof color.hex === 'string'
    ) &&
    typeof value.inStock === 'boolean'
  );
};

const isCustomDesignDetails = (value: unknown): value is CustomDesignDetails => {
  if (!isRecord(value)) return false;
  const textFields: Record<string, number> = {
    garmentColor: 40,
    garmentColorHex: 7,
    size: 8,
  };
  const optionalTextFields: Record<string, number> = {
    customText: 24,
    textColor: 7,
    fontStyle: 40,
    patternName: 60,
    patternSvg: 100,
    notes: 120,
    uploadedLogoUrl: 1_400_100,
  };
  return (
    ['T-Shirt', 'Hoodie', 'Jacket', 'Cap', 'Shirt', 'Overalls'].includes(String(value.garmentType)) &&
    Object.entries(textFields).every(([field, maxLength]) =>
      typeof value[field] === 'string' && value[field].length <= maxLength
    ) &&
    Object.entries(optionalTextFields).every(([field, maxLength]) =>
      value[field] === undefined || (typeof value[field] === 'string' && value[field].length <= maxLength)
    )
  );
};

export const isCartItem = (value: unknown): value is CartItem => {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    isProduct(value.product) &&
    typeof value.selectedSize === 'string' &&
    typeof value.selectedColor === 'string' &&
    Number.isSafeInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    (value.customDesignDetails === undefined || isCustomDesignDetails(value.customDesignDetails))
  );
};

export const parseCartItems = (value: unknown): CartItem[] => {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      console.warn('Saved cart data is not valid JSON:', error);
      return [];
    }
  }
  if (parsed == null) return [];
  if (!Array.isArray(parsed)) {
    console.warn('Saved cart data is not an item list.');
    return [];
  }
  const validItems = parsed.filter(isCartItem);
  if (validItems.length !== parsed.length) {
    console.warn(`Discarded ${parsed.length - validItems.length} invalid saved cart item(s).`);
  }
  return validItems;
};

export const mergeCartItems = (...carts: CartItem[][]): CartItem[] => {
  const merged = new Map<string, CartItem>();
  for (const cart of carts) {
    for (const item of cart) {
      const existing = merged.get(item.id);
      merged.set(item.id, existing ? { ...existing, quantity: existing.quantity + item.quantity } : item);
    }
  }
  return [...merged.values()];
};
