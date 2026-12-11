/**
 * Apertura de extractos Nu en PDF protegidos con contraseña (##118). Funciones puras: la
 * rasterización real (`pdftoppm`) se inyecta como `attempt`, así el orden de reintentos y el
 * manejo de errores se testean sin procesos.
 *
 * Las contraseñas viven solo en la variable de entorno `NU_PDF_PASSWORDS` (lista separada por
 * comas, una por persona) — el repo es público, nunca van en código, BD ni mensajes de error.
 */

export const PDF_PASSWORD_ERROR_MESSAGE =
  'El PDF está protegido con contraseña y ninguna de las configuradas lo abre';

/** El PDF pide contraseña y ninguna candidata sirvió (o no hay ninguna configurada). */
export class PdfPasswordError extends Error {
  constructor() {
    super(PDF_PASSWORD_ERROR_MESSAGE);
    this.name = 'PdfPasswordError';
  }
}

/** `NU_PDF_PASSWORDS` → lista de contraseñas candidatas, sin vacíos ni espacios alrededor. */
export function parsePdfPasswords(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/**
 * ¿El fallo de `pdftoppm` es por contraseña? poppler escribe "Incorrect password" en stderr
 * tanto si falta como si es incorrecta.
 */
export function isPdfPasswordError(error: unknown): boolean {
  const stderr =
    typeof error === 'object' && error !== null && 'stderr' in error ? String((error as { stderr: unknown }).stderr) : '';
  return /incorrect password/i.test(stderr);
}

/**
 * Intenta `attempt` sin contraseña y, si falla por contraseña, con cada candidata en orden.
 * Un error que no es de contraseña se propaga tal cual, sin más reintentos. Si todas fallan por
 * contraseña → `PdfPasswordError`.
 */
export async function withPdfPasswords<T>(
  candidates: readonly string[],
  attempt: (password: string | undefined) => Promise<T>,
): Promise<T> {
  for (const password of [undefined, ...candidates]) {
    try {
      return await attempt(password);
    } catch (error) {
      if (!isPdfPasswordError(error)) throw error;
    }
  }
  throw new PdfPasswordError();
}
