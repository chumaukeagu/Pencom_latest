import { Readable } from 'stream';
import csv from 'csv-parser';
import xml2js from 'xml2js';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import sharp from 'sharp';
import Tesseract from 'tesseract.js';
import { fileTypeFromBuffer } from 'file-type';
import * as mimeTypes from 'mime-types';

export interface ProcessedFileResult {
  content: string;
  metadata: {
    fileType: string;
    originalName: string;
    size: number;
    processedAt: Date;
    extractionMethod: string;
    additionalInfo?: any;
  };
  structuredData?: any;
  extractedText?: string;
  ocrText?: string;
}

export interface FileProcessingOptions {
  enableOCR?: boolean;
  extractStructuredData?: boolean;
  ocrLanguage?: string;
  customExtractors?: string[];
}

export class FileProcessingService {
  
  /**
   * Process various file formats and extract content
   */
  static async processFile(
    buffer: Buffer, 
    originalName: string, 
    options: FileProcessingOptions = {}
  ): Promise<ProcessedFileResult> {
    
    const fileTypeResult = await fileTypeFromBuffer(buffer);
    const detectedMimeType = fileTypeResult?.mime || mimeTypes.lookup(originalName) || 'application/octet-stream';
    
    const result: ProcessedFileResult = {
      content: '',
      metadata: {
        fileType: detectedMimeType,
        originalName,
        size: buffer.length,
        processedAt: new Date(),
        extractionMethod: 'unknown'
      }
    };

    try {
      // Process based on file type
      switch (detectedMimeType) {
        case 'text/csv':
          return await this.processCSV(buffer, result, options);
        
        case 'application/json':
          return await this.processJSON(buffer, result, options);
        
        case 'application/xml':
        case 'text/xml':
          return await this.processXML(buffer, result, options);
        
        case 'application/rtf':
          return await this.processRTF(buffer, result, options);
        
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
          return await this.processDOCX(buffer, result, options);
        
        case 'application/vnd.ms-excel':
        case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
          return await this.processExcel(buffer, result, options);
        
        case 'image/jpeg':
        case 'image/png':
        case 'image/gif':
        case 'image/bmp':
        case 'image/tiff':
          return await this.processImage(buffer, result, options);
        
        case 'text/plain':
          return await this.processPlainText(buffer, result, options);
        
        case 'text/html':
          return await this.processHTML(buffer, result, options);
        
        default:
          // Try OCR if enabled and it's an image-like file
          if (options.enableOCR && this.isImageFile(detectedMimeType)) {
            return await this.processImage(buffer, result, options);
          }
          
          // Fallback to plain text extraction
          result.content = buffer.toString('utf-8');
          result.metadata.extractionMethod = 'utf8-fallback';
          return result;
      }
    } catch (error) {
      console.error('File processing error:', error);
      result.content = `Error processing file: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.metadata.extractionMethod = 'error';
      return result;
    }
  }

  /**
   * Process CSV files
   */
  private static async processCSV(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    return new Promise((resolve, reject) => {
      const rows: any[] = [];
      const stream = Readable.from(buffer.toString());
      
      stream
        .pipe(csv())
        .on('data', (row) => rows.push(row))
        .on('end', () => {
          result.content = JSON.stringify(rows, null, 2);
          result.structuredData = {
            type: 'csv',
            rows: rows,
            rowCount: rows.length,
            columns: rows.length > 0 ? Object.keys(rows[0]) : []
          };
          result.metadata.extractionMethod = 'csv-parser';
          result.metadata.additionalInfo = {
            rowCount: rows.length,
            columnCount: rows.length > 0 ? Object.keys(rows[0]).length : 0
          };
          resolve(result);
        })
        .on('error', reject);
    });
  }

  /**
   * Process JSON files
   */
  private static async processJSON(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    try {
      const jsonData = JSON.parse(buffer.toString());
      result.content = JSON.stringify(jsonData, null, 2);
      result.structuredData = {
        type: 'json',
        data: jsonData,
        keys: Object.keys(jsonData),
        depth: this.getObjectDepth(jsonData)
      };
      result.metadata.extractionMethod = 'json-parse';
      result.metadata.additionalInfo = {
        objectKeys: Array.isArray(jsonData) ? 'array' : Object.keys(jsonData),
        dataType: Array.isArray(jsonData) ? 'array' : typeof jsonData
      };
      return result;
    } catch (error) {
      throw new Error(`Invalid JSON: ${error.message}`);
    }
  }

  /**
   * Process XML files
   */
  private static async processXML(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    const parser = new xml2js.Parser();
    
    try {
      const xmlData = await parser.parseStringPromise(buffer.toString());
      result.content = JSON.stringify(xmlData, null, 2);
      result.structuredData = {
        type: 'xml',
        data: xmlData,
        rootElement: Object.keys(xmlData)[0]
      };
      result.metadata.extractionMethod = 'xml2js';
      result.metadata.additionalInfo = {
        rootElement: Object.keys(xmlData)[0],
        elementCount: this.countXMLElements(xmlData)
      };
      return result;
    } catch (error) {
      throw new Error(`Invalid XML: ${error.message}`);
    }
  }

  /**
   * Process RTF files
   */
  private static async processRTF(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    // For now, extract plain text from RTF
    const rtfContent = buffer.toString();
    const plainText = rtfContent.replace(/\\[a-z]+\d*\s?/g, '').replace(/[{}]/g, '');
    
    result.content = plainText;
    result.metadata.extractionMethod = 'rtf-text-extraction';
    return result;
  }

  /**
   * Process DOCX files
   */
  private static async processDOCX(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    try {
      const docxResult = await mammoth.extractRawText({ buffer });
      result.content = docxResult.value;
      result.metadata.extractionMethod = 'mammoth-docx';
      result.metadata.additionalInfo = {
        warnings: docxResult.messages,
        wordCount: docxResult.value.split(/\s+/).length
      };
      return result;
    } catch (error) {
      throw new Error(`DOCX processing error: ${error.message}`);
    }
  }

  /**
   * Process Excel files
   */
  private static async processExcel(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    try {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheets: any = {};
      
      workbook.SheetNames.forEach((sheetName: string) => {
        const worksheet = workbook.Sheets[sheetName];
        sheets[sheetName] = XLSX.utils.sheet_to_json(worksheet);
      });
      
      result.content = JSON.stringify(sheets, null, 2);
      result.structuredData = {
        type: 'excel',
        sheets: sheets,
        sheetNames: workbook.SheetNames,
        sheetCount: workbook.SheetNames.length
      };
      result.metadata.extractionMethod = 'xlsx';
      result.metadata.additionalInfo = {
        sheetCount: workbook.SheetNames.length,
        sheetNames: workbook.SheetNames
      };
      return result;
    } catch (error) {
      throw new Error(`Excel processing error: ${error.message}`);
    }
  }

  /**
   * Process image files with OCR
   */
  private static async processImage(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    if (!options.enableOCR) {
      result.content = 'Image file - OCR not enabled';
      result.metadata.extractionMethod = 'image-no-ocr';
      return result;
    }

    try {
      // Optimize image for OCR
      const optimizedBuffer = await sharp(buffer)
        .greyscale()
        .normalize()
        .png()
        .toBuffer();

      // Perform OCR
      const ocrResult = await Tesseract.recognize(
        optimizedBuffer,
        options.ocrLanguage || 'eng',
        {
          logger: m => console.log(m)
        }
      );

      result.content = ocrResult.data.text;
      result.ocrText = ocrResult.data.text;
      result.metadata.extractionMethod = 'tesseract-ocr';
      result.metadata.additionalInfo = {
        confidence: ocrResult.data.confidence,
        language: options.ocrLanguage || 'eng',
        wordCount: (ocrResult.data as any).words?.length || 0
      };
      return result;
    } catch (error) {
      throw new Error(`OCR processing error: ${error.message}`);
    }
  }

  /**
   * Process plain text files
   */
  private static async processPlainText(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    result.content = buffer.toString('utf-8');
    result.metadata.extractionMethod = 'utf8-text';
    result.metadata.additionalInfo = {
      wordCount: result.content.split(/\s+/).length,
      lineCount: result.content.split('\n').length
    };
    return result;
  }

  /**
   * Process HTML files
   */
  private static async processHTML(
    buffer: Buffer, 
    result: ProcessedFileResult, 
    options: FileProcessingOptions
  ): Promise<ProcessedFileResult> {
    
    const htmlContent = buffer.toString('utf-8');
    
    // Extract plain text from HTML (basic implementation)
    const textContent = htmlContent
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    
    result.content = textContent;
    result.metadata.extractionMethod = 'html-text-extraction';
    result.metadata.additionalInfo = {
      originalSize: htmlContent.length,
      extractedSize: textContent.length
    };
    return result;
  }

  /**
   * Helper methods
   */
  private static isImageFile(mimeType: string): boolean {
    return mimeType.startsWith('image/');
  }

  private static getObjectDepth(obj: any, depth = 0): number {
    if (typeof obj !== 'object' || obj === null) return depth;
    return Math.max(...Object.values(obj).map(val => this.getObjectDepth(val, depth + 1)));
  }

  private static countXMLElements(obj: any): number {
    if (typeof obj !== 'object' || obj === null) return 0;
    let count = 1;
    for (const value of Object.values(obj)) {
      if (Array.isArray(value)) {
        count += value.reduce((sum, item) => sum + this.countXMLElements(item), 0);
      } else if (typeof value === 'object') {
        count += this.countXMLElements(value);
      }
    }
    return count;
  }
}