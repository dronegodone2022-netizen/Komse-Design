const allowedOrigins = new Set([
  'https://komsedesign.com',
  'https://www.komsedesign.com',
  'https://dronegodone2022-netizen.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
]);

export const isAllowedCorsOrigin = (origin: string | null) =>
  origin === null || allowedOrigins.has(origin);

export const corsHeadersFor = (request: Request, allowedMethods: string) => {
  const origin = request.headers.get('Origin');
  return {
    ...(origin && allowedOrigins.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': allowedMethods,
    Vary: 'Origin',
  };
};
