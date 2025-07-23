import { Router } from 'express';
import multer from 'multer';
import { FileProcessingService, type FileProcessingOptions } from '../services/file-processing';
import { CloudStorageService, type CloudStorageConfig } from '../services/cloud-storage';
import { EmailIntegrationService, type EmailConfig } from '../services/email-integration';
import { storage } from '../storage';
import { insertPolicySchema } from '@shared/schema';
import { managerOrAdminMiddleware, type AuthenticatedRequest } from '../middleware/admin-only';

const router = Router();

// Enhanced upload with larger file size limits
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB limit for advanced files
    files: 10 // Allow multiple files
  }
});

/**
 * Advanced file upload with comprehensive format support
 */
router.post('/upload-advanced', managerOrAdminMiddleware, upload.array('files', 10), async (req: AuthenticatedRequest, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    const { 
      title, 
      category, 
      enableOCR = false, 
      extractStructuredData = true,
      ocrLanguage = 'eng'
    } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files provided' });
    }

    if (!title || !category) {
      return res.status(400).json({ message: 'Title and category are required' });
    }

    const processingOptions: FileProcessingOptions = {
      enableOCR: enableOCR === 'true',
      extractStructuredData: extractStructuredData === 'true',
      ocrLanguage
    };

    const results = [];

    for (const file of files) {
      try {
        // Process the file with advanced capabilities
        const processedResult = await FileProcessingService.processFile(
          file.buffer, 
          file.originalname, 
          processingOptions
        );

        // Create policy entry with enhanced metadata
        const policyData = {
          title: files.length > 1 ? `${title} - ${file.originalname}` : title,
          content: processedResult.content,
          category,
          metadata: {
            ...processedResult.metadata,
            structuredData: processedResult.structuredData,
            ocrText: processedResult.ocrText,
            originalFileName: file.originalname,
            processingOptions
          }
        };

        const validatedData = insertPolicySchema.parse(policyData);
        const policy = await storage.createPolicy(validatedData);

        results.push({
          policy,
          processingResult: processedResult,
          success: true
        });

      } catch (error) {
        results.push({
          fileName: file.originalname,
          error: error instanceof Error ? error.message : 'Processing failed',
          success: false
        });
      }
    }

    res.json({
      message: `Processed ${results.length} files`,
      results,
      summary: {
        total: files.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length
      }
    });

  } catch (error) {
    console.error('Advanced upload error:', error);
    res.status(500).json({ 
      message: 'Advanced upload failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Cloud storage integration endpoint
 */
router.post('/cloud-sync', managerOrAdminMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { 
      provider, 
      credentials, 
      bucketName, 
      region, 
      syncPath = '',
      maxFiles = 50 
    } = req.body;

    if (!provider || !credentials) {
      return res.status(400).json({ message: 'Provider and credentials are required' });
    }

    const config: CloudStorageConfig = {
      provider,
      credentials,
      bucketName,
      region
    };

    const cloudService = new CloudStorageService(config);
    
    // List files from cloud storage
    const cloudFiles = await cloudService.listFiles(syncPath, maxFiles);
    
    // Sync and process files
    const syncResult = await cloudService.syncFiles(syncPath, syncPath);
    
    res.json({
      message: 'Cloud sync completed',
      cloudFiles: cloudFiles.slice(0, 10), // Return first 10 for preview
      syncResult,
      totalFiles: cloudFiles.length
    });

  } catch (error) {
    console.error('Cloud sync error:', error);
    res.status(500).json({ 
      message: 'Cloud sync failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Email integration endpoint
 */
router.post('/email-sync', managerOrAdminMiddleware, async (req: AuthenticatedRequest, res) => {
  try {
    const { 
      type, 
      host, 
      port, 
      username, 
      password, 
      tls = true,
      folders = ['INBOX'],
      extractAttachments = true,
      sinceDate
    } = req.body;

    if (!type || !host || !port || !username || !password) {
      return res.status(400).json({ message: 'Email configuration incomplete' });
    }

    const emailConfig: EmailConfig = {
      type,
      host,
      port: parseInt(port),
      username,
      password,
      tls
    };

    const emailService = new EmailIntegrationService(emailConfig);
    
    // Sync emails and extract documents
    const syncDate = sinceDate ? new Date(sinceDate) : undefined;
    const syncResult = await emailService.syncEmails(folders, syncDate, extractAttachments);
    
    // Process email attachments and content as documents
    const processedEmails = [];
    
    for (const message of syncResult.messages.slice(0, 20)) { // Limit to 20 for demo
      try {
        // Extract document content from email
        const emailContent = EmailIntegrationService.extractDocumentContent(message);
        
        // Create policy from email content
        const policyData = {
          title: `Email: ${message.subject}`,
          content: emailContent,
          category: 'Email Communication',
          metadata: {
            emailId: message.id,
            from: message.from,
            date: message.date,
            folder: message.folder,
            attachmentCount: message.attachments.length
          }
        };

        const validatedData = insertPolicySchema.parse(policyData);
        const policy = await storage.createPolicy(validatedData);
        
        processedEmails.push({
          policy,
          message: {
            subject: message.subject,
            from: message.from,
            date: message.date,
            attachments: message.attachments.length
          }
        });

      } catch (error) {
        console.error('Email processing error:', error);
      }
    }

    res.json({
      message: 'Email sync completed',
      syncResult,
      processedEmails,
      summary: {
        totalMessages: syncResult.messages.length,
        processedEmails: processedEmails.length,
        totalAttachments: syncResult.attachmentsExtracted
      }
    });

  } catch (error) {
    console.error('Email sync error:', error);
    res.status(500).json({ 
      message: 'Email sync failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * OCR processing endpoint for images/scanned documents
 */
router.post('/ocr-process', managerOrAdminMiddleware, upload.single('image'), async (req: AuthenticatedRequest, res) => {
  try {
    const file = req.file;
    const { title, category, language = 'eng' } = req.body;

    if (!file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    if (!title || !category) {
      return res.status(400).json({ message: 'Title and category are required' });
    }

    const processingOptions: FileProcessingOptions = {
      enableOCR: true,
      ocrLanguage: language,
      extractStructuredData: false
    };

    // Process image with OCR
    const processedResult = await FileProcessingService.processFile(
      file.buffer, 
      file.originalname, 
      processingOptions
    );

    // Create policy from OCR text
    const policyData = {
      title,
      content: processedResult.ocrText || processedResult.content,
      category,
      metadata: {
        ...processedResult.metadata,
        originalFileName: file.originalname,
        ocrLanguage: language,
        isOCRDocument: true
      }
    };

    const validatedData = insertPolicySchema.parse(policyData);
    const policy = await storage.createPolicy(validatedData);

    res.json({
      message: 'OCR processing completed',
      policy,
      ocrResult: {
        extractedText: processedResult.ocrText,
        confidence: processedResult.metadata.additionalInfo?.confidence,
        wordCount: processedResult.metadata.additionalInfo?.wordCount
      }
    });

  } catch (error) {
    console.error('OCR processing error:', error);
    res.status(500).json({ 
      message: 'OCR processing failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * File format analysis endpoint
 */
router.post('/analyze-format', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    // Analyze file without full processing
    const processingOptions: FileProcessingOptions = {
      enableOCR: false,
      extractStructuredData: true
    };

    const analysisResult = await FileProcessingService.processFile(
      file.buffer, 
      file.originalname, 
      processingOptions
    );

    res.json({
      fileName: file.originalname,
      fileSize: file.size,
      detectedType: analysisResult.metadata.fileType,
      extractionMethod: analysisResult.metadata.extractionMethod,
      structuredData: analysisResult.structuredData,
      additionalInfo: analysisResult.metadata.additionalInfo,
      contentPreview: analysisResult.content.substring(0, 500) + '...'
    });

  } catch (error) {
    console.error('File analysis error:', error);
    res.status(500).json({ 
      message: 'File analysis failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

/**
 * Batch processing endpoint
 */
router.post('/batch-process', managerOrAdminMiddleware, upload.array('files', 50), async (req: AuthenticatedRequest, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    const { 
      categoryPrefix = 'Batch Upload',
      enableOCR = false,
      ocrLanguage = 'eng',
      extractStructuredData = true
    } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files provided for batch processing' });
    }

    const processingOptions: FileProcessingOptions = {
      enableOCR: enableOCR === 'true',
      extractStructuredData: extractStructuredData === 'true',
      ocrLanguage
    };

    const batchResults = [];
    let processedCount = 0;

    for (const file of files) {
      try {
        const processedResult = await FileProcessingService.processFile(
          file.buffer, 
          file.originalname, 
          processingOptions
        );

        const policyData = {
          title: file.originalname.replace(/\.[^/.]+$/, ""), // Remove extension
          content: processedResult.content,
          category: `${categoryPrefix} - ${processedResult.metadata.fileType}`,
          metadata: {
            ...processedResult.metadata,
            batchProcessed: true,
            batchTimestamp: new Date().toISOString()
          }
        };

        const validatedData = insertPolicySchema.parse(policyData);
        const policy = await storage.createPolicy(validatedData);

        batchResults.push({
          fileName: file.originalname,
          policyId: policy.id,
          fileType: processedResult.metadata.fileType,
          success: true
        });

        processedCount++;

      } catch (error) {
        batchResults.push({
          fileName: file.originalname,
          error: error instanceof Error ? error.message : 'Processing failed',
          success: false
        });
      }
    }

    res.json({
      message: `Batch processing completed: ${processedCount}/${files.length} files processed successfully`,
      results: batchResults,
      summary: {
        totalFiles: files.length,
        successful: processedCount,
        failed: files.length - processedCount,
        processingTime: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Batch processing error:', error);
    res.status(500).json({ 
      message: 'Batch processing failed', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

export default router;