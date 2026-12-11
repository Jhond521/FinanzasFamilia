import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { parsePdfPasswords, withPdfPasswords } from './nuPdfPassword';

const execFileAsync = promisify(execFile);

/**
 * `pdftoppm` con la contraseña de usuario (`-upw`) si hay. El mensaje de error de `execFile`
 * trae la línea de comando completa — con la contraseña — y la ruta llega al usuario como
 * `invalid_file`, así que se reemplaza por uno propio con solo el stderr de poppler (que no la
 * incluye). Se conserva `stderr` para que `withPdfPasswords` distinga errores de contraseña.
 */
async function rasterize(pdfPath: string, outPrefix: string, password: string | undefined): Promise<void> {
  const args = ['-png', '-r', '300', ...(password ? ['-upw', password] : []), pdfPath, outPrefix];
  try {
    await execFileAsync('pdftoppm', args);
  } catch (error) {
    const stderr =
      typeof error === 'object' && error !== null && 'stderr' in error ? String((error as { stderr: unknown }).stderr) : '';
    // la última línea es el error de poppler; las anteriores suelen ser warnings
    const detail = stderr.trim().split('\n').pop() || 'error desconocido';
    throw Object.assign(new Error(`No se pudo abrir el PDF: ${detail}`), { stderr });
  }
}

/**
 * Rasteriza un PDF a PNG (poppler `pdftoppm`, 300dpi — resolución mínima con la que el spike de
 * ##59 midió lectura casi perfecta) y corre OCR por página (Tesseract, `spa+eng`, `--psm 6` para
 * texto en tabla). No es una función pura: hace I/O real (procesos + archivos temporales) — por
 * eso el parseo del texto resultante vive aparte en `nuPdfParsing.ts`, que sí es puro y testeable.
 *
 * Usa `execFile` (argumentos como array, nunca una cadena de shell) para no armar un comando desde
 * datos del archivo subido — el nombre del PDF nunca participa en la llamada, siempre se escribe a
 * una ruta fija que controlamos nosotros.
 */
export async function ocrPdfPages(
  pdfBuffer: Buffer,
  passwords: readonly string[] = parsePdfPasswords(process.env.NU_PDF_PASSWORDS),
): Promise<string[]> {
  const dir = await mkdtemp(path.join(tmpdir(), 'nu-pdf-'));
  try {
    const pdfPath = path.join(dir, 'statement.pdf');
    await writeFile(pdfPath, pdfBuffer);
    // Extractos protegidos con contraseña (##118): primero sin contraseña, luego cada una de
    // NU_PDF_PASSWORDS.
    await withPdfPasswords(passwords, (password) => rasterize(pdfPath, path.join(dir, 'page'), password));

    const pageFiles = (await readdir(dir))
      .filter((f) => f.startsWith('page') && f.endsWith('.png'))
      .sort();
    if (pageFiles.length === 0) {
      throw new Error('El PDF no produjo ninguna página al rasterizar');
    }

    const texts: string[] = [];
    for (const file of pageFiles) {
      const imagePath = path.join(dir, file);
      const outBase = path.join(dir, `ocr-${file}`);
      await execFileAsync('tesseract', [imagePath, outBase, '-l', 'spa+eng', '--psm', '6']);
      texts.push(await readFile(`${outBase}.txt`, 'utf-8'));
    }
    return texts;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
