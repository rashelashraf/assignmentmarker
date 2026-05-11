/**
 * Extract text from uploaded files (PDF, DOCX, TXT)
 */
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");
const path = require("path");

async function extractText(fileBuffer, originalName) {
  const ext = path.extname(originalName).toLowerCase();

  switch (ext) {
    case ".pdf":
      return extractFromPDF(fileBuffer);
    case ".docx":
      return extractFromDOCX(fileBuffer);
    case ".doc":
      return extractFromDOCX(fileBuffer); // mammoth handles some .doc
    case ".txt":
    case ".md":
      return fileBuffer.toString("utf-8");
    default:
      throw new Error(`Unsupported file type: ${ext}. Use .pdf, .docx, or .txt`);
  }
}

async function extractFromPDF(buffer) {
  try {
    const data = await pdfParse(buffer);
    if (!data.text || data.text.trim().length < 10) {
      throw new Error("PDF appears empty or is a scanned image (OCR not supported).");
    }
    return data.text;
  } catch (err) {
    if (err.message.includes("empty")) throw err;
    throw new Error(`PDF extraction failed: ${err.message}`);
  }
}

async function extractFromDOCX(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    if (!result.value || result.value.trim().length < 10) {
      throw new Error("DOCX appears empty or could not be read.");
    }
    return result.value;
  } catch (err) {
    if (err.message.includes("empty")) throw err;
    throw new Error(`DOCX extraction failed: ${err.message}`);
  }
}

module.exports = { extractText };
