import { extractText, getDocumentProxy } from 'unpdf';
import { AppError } from '../utils/jsonParser.js';

const MAX_EXTRACTED_CHARS = 24_000;

/**
 * Extracts text securely from an in-memory PDF buffer without writing files
 * to disk and without logging sensitive personal resume content.
 */
export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<{
  text: string;
  pageCount: number;
}> {
  if (!buffer || buffer.length < 5) {
    throw new AppError('Uploaded PDF file is empty or corrupted.', 400, 'EMPTY_PDF');
  }

  const magicHeader = buffer.subarray(0, 5).toString('ascii');
  if (magicHeader !== '%PDF-') {
    throw new AppError(
      'File signature does not match a valid PDF document.',
      400,
      'INVALID_PDF_SIGNATURE'
    );
  }

  const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let pdfProxy: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;

  try {
    pdfProxy = await getDocumentProxy(uint8);
    const { totalPages, text } = await extractText(pdfProxy, { mergePages: true });

    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length < 30) {
      throw new AppError(
        'Could not extract readable text from this PDF. If it is a scanned image PDF, please upload a text-based PDF resume.',
        422,
        'UNREADABLE_PDF_TEXT'
      );
    }

    return {
      text: normalized.slice(0, MAX_EXTRACTED_CHARS),
      pageCount: totalPages
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      'Failed to parse the uploaded PDF file. Please ensure it is a valid, unencrypted PDF.',
      422,
      'PDF_PARSE_FAILED'
    );
  } finally {
    if (pdfProxy) {
      await pdfProxy.loadingTask.destroy().catch(() => undefined);
    }
  }
}
