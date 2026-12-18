import { describe, expect, it } from 'vitest';
import { extractTextFromPdfBuffer } from '../services/pdfService.js';
import { AppError } from '../utils/jsonParser.js';

describe('pdfService', () => {
  it('rejects empty buffers', async () => {
    await expect(extractTextFromPdfBuffer(Buffer.alloc(0))).rejects.toMatchObject({
      statusCode: 400,
      code: 'EMPTY_PDF'
    });
  });

  it('rejects files missing the %PDF- magic header', async () => {
    await expect(
      extractTextFromPdfBuffer(Buffer.from('Hello plain text resume'))
    ).rejects.toBeInstanceOf(AppError);
    await expect(
      extractTextFromPdfBuffer(Buffer.from('Hello plain text resume'))
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_PDF_SIGNATURE'
    });
  });
});
