import { describe, expect, it } from 'vitest';
import {
  PDF_PASSWORD_ERROR_MESSAGE,
  PdfPasswordError,
  isPdfPasswordError,
  parsePdfPasswords,
  withPdfPasswords,
} from './nuPdfPassword';

// Simula el error de `pdftoppm` tal como lo deja `rasterize` (mensaje propio + stderr de poppler).
function popplerError(stderr: string): Error {
  return Object.assign(new Error(`No se pudo abrir el PDF: ${stderr}`), { stderr });
}
const WRONG_PASSWORD = () => popplerError('Command Line Error: Incorrect password');

/** PDF falso que solo abre con `correct` (undefined = sin contraseña). Registra los intentos. */
function fakePdf(correct: string | undefined) {
  const tried: (string | undefined)[] = [];
  const attempt = async (password: string | undefined) => {
    tried.push(password);
    if (password !== correct) throw WRONG_PASSWORD();
    return ['texto de la pagina'];
  };
  return { tried, attempt };
}

describe('parsePdfPasswords', () => {
  it('separa por comas e ignora espacios y entradas vacías', () => {
    expect(parsePdfPasswords(' clave-john , ,clave-lina,')).toEqual(['clave-john', 'clave-lina']);
  });

  it('sin variable o vacía → sin candidatas', () => {
    expect(parsePdfPasswords(undefined)).toEqual([]);
    expect(parsePdfPasswords('')).toEqual([]);
    expect(parsePdfPasswords(' , ')).toEqual([]);
  });
});

describe('isPdfPasswordError', () => {
  it('reconoce el stderr de poppler por contraseña', () => {
    expect(isPdfPasswordError(WRONG_PASSWORD())).toBe(true);
  });

  it('otros errores no son de contraseña', () => {
    expect(isPdfPasswordError(popplerError('Syntax Error: Couldn\'t find trailer dictionary'))).toBe(false);
    expect(isPdfPasswordError(new Error('Incorrect password'))).toBe(false); // sin stderr: no viene de poppler
    expect(isPdfPasswordError('boom')).toBe(false);
  });
});

describe('withPdfPasswords', () => {
  it('PDF sin contraseña: abre al primer intento y no prueba candidatas', async () => {
    const pdf = fakePdf(undefined);
    await expect(withPdfPasswords(['clave-john', 'clave-lina'], pdf.attempt)).resolves.toEqual(['texto de la pagina']);
    expect(pdf.tried).toEqual([undefined]);
  });

  it('PDF de Lina: falla sin contraseña y con la de John, abre con la de Lina', async () => {
    const pdf = fakePdf('clave-lina');
    await expect(withPdfPasswords(['clave-john', 'clave-lina'], pdf.attempt)).resolves.toEqual(['texto de la pagina']);
    expect(pdf.tried).toEqual([undefined, 'clave-john', 'clave-lina']);
  });

  it('protegido y ninguna candidata sirve → PdfPasswordError sin revelar contraseñas', async () => {
    const pdf = fakePdf('otra-clave');
    const error = await withPdfPasswords(['clave-john', 'clave-lina'], pdf.attempt).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PdfPasswordError);
    expect((error as Error).message).toBe(PDF_PASSWORD_ERROR_MESSAGE);
    expect((error as Error).message).not.toMatch(/clave-john|clave-lina/);
    expect(pdf.tried).toEqual([undefined, 'clave-john', 'clave-lina']);
  });

  it('protegido sin contraseñas configuradas → PdfPasswordError tras un solo intento', async () => {
    const pdf = fakePdf('clave-john');
    await expect(withPdfPasswords([], pdf.attempt)).rejects.toBeInstanceOf(PdfPasswordError);
    expect(pdf.tried).toEqual([undefined]);
  });

  it('un error que no es de contraseña (PDF corrupto) se propaga sin reintentar', async () => {
    const tried: (string | undefined)[] = [];
    const corrupt = popplerError('Syntax Error: Couldn\'t find trailer dictionary');
    const attempt = async (password: string | undefined) => {
      tried.push(password);
      throw corrupt;
    };
    await expect(withPdfPasswords(['clave-john'], attempt)).rejects.toBe(corrupt);
    expect(tried).toEqual([undefined]);
  });
});
