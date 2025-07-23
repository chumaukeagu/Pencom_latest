import Imap from 'node-imap';
import { simpleParser, ParsedMail } from 'mailparser';

export interface EmailConfig {
  type: 'imap' | 'exchange';
  host: string;
  port: number;
  username: string;
  password: string;
  tls?: boolean;
  exchangeUrl?: string; // For Exchange Web Services
}

export interface EmailMessage {
  id: string;
  subject: string;
  from: string;
  to: string[];
  date: Date;
  body: string;
  attachments: EmailAttachment[];
  folder: string;
  flags: string[];
}

export interface EmailAttachment {
  filename: string;
  contentType: string;
  size: number;
  content: Buffer;
}

export interface EmailSyncResult {
  success: boolean;
  messagesProcessed: number;
  attachmentsExtracted: number;
  errors: string[];
  messages: EmailMessage[];
}

export class EmailIntegrationService {
  private imap?: Imap;
  private config: EmailConfig;

  constructor(config: EmailConfig) {
    this.config = config;
    if (config.type === 'imap') {
      this.initializeImap();
    }
  }

  private initializeImap() {
    this.imap = new Imap({
      user: this.config.username,
      password: this.config.password,
      host: this.config.host,
      port: this.config.port,
      tls: this.config.tls || true,
      tlsOptions: { rejectUnauthorized: false }
    });
  }

  /**
   * Connect to email server
   */
  async connect(): Promise<void> {
    if (!this.imap) throw new Error('IMAP not initialized');

    return new Promise((resolve, reject) => {
      this.imap!.once('ready', () => resolve());
      this.imap!.once('error', reject);
      this.imap!.connect();
    });
  }

  /**
   * Disconnect from email server
   */
  async disconnect(): Promise<void> {
    if (this.imap) {
      this.imap.end();
    }
  }

  /**
   * List available folders
   */
  async listFolders(): Promise<string[]> {
    if (!this.imap) throw new Error('IMAP not initialized');

    return new Promise((resolve, reject) => {
      this.imap!.getBoxes((err, boxes) => {
        if (err) return reject(err);
        
        const folders: string[] = [];
        const extractFolders = (boxList: any, prefix = '') => {
          for (const [name, box] of Object.entries(boxList)) {
            const fullName = prefix ? `${prefix}/${name}` : name;
            folders.push(fullName);
            
            if ((box as any).children) {
              extractFolders((box as any).children, fullName);
            }
          }
        };
        
        extractFolders(boxes);
        resolve(folders);
      });
    });
  }

  /**
   * Get messages from a specific folder
   */
  async getMessages(
    folderName: string = 'INBOX', 
    limit: number = 50,
    sinceDate?: Date
  ): Promise<EmailMessage[]> {
    if (!this.imap) throw new Error('IMAP not initialized');

    return new Promise((resolve, reject) => {
      this.imap!.openBox(folderName, true, (err, box) => {
        if (err) return reject(err);

        // Build search criteria
        const searchCriteria: any[] = ['UNSEEN'];
        if (sinceDate) {
          searchCriteria.push(['SINCE', sinceDate]);
        }

        this.imap!.search(searchCriteria, (err, results) => {
          if (err) return reject(err);
          
          if (!results || results.length === 0) {
            return resolve([]);
          }

          // Limit results
          const limitedResults = results.slice(-limit);
          
          const fetch = this.imap!.fetch(limitedResults, {
            bodies: '',
            markSeen: false
          });

          const messages: EmailMessage[] = [];
          
          fetch.on('message', (msg, seqno) => {
            let buffer = '';
            
            msg.on('body', (stream) => {
              stream.on('data', (chunk) => {
                buffer += chunk.toString('utf8');
              });
            });

            msg.once('end', async () => {
              try {
                const parsed = await simpleParser(buffer);
                const emailMessage = this.parsedMailToEmailMessage(parsed, folderName, seqno.toString());
                messages.push(emailMessage);
              } catch (parseError) {
                console.error('Error parsing email:', parseError);
              }
            });
          });

          fetch.once('error', reject);
          
          fetch.once('end', () => {
            resolve(messages);
          });
        });
      });
    });
  }

  /**
   * Search messages by criteria
   */
  async searchMessages(
    query: string,
    folderName: string = 'INBOX',
    searchType: 'subject' | 'body' | 'from' | 'all' = 'all'
  ): Promise<EmailMessage[]> {
    if (!this.imap) throw new Error('IMAP not initialized');

    return new Promise((resolve, reject) => {
      this.imap!.openBox(folderName, true, (err, box) => {
        if (err) return reject(err);

        let searchCriteria: any[];
        switch (searchType) {
          case 'subject':
            searchCriteria = [['SUBJECT', query]];
            break;
          case 'body':
            searchCriteria = [['BODY', query]];
            break;
          case 'from':
            searchCriteria = [['FROM', query]];
            break;
          default:
            searchCriteria = [['OR', ['SUBJECT', query], ['BODY', query]]];
        }

        this.imap!.search(searchCriteria, (err, results) => {
          if (err) return reject(err);
          
          if (!results || results.length === 0) {
            return resolve([]);
          }

          const fetch = this.imap!.fetch(results, {
            bodies: '',
            markSeen: false
          });

          const messages: EmailMessage[] = [];
          
          fetch.on('message', (msg, seqno) => {
            let buffer = '';
            
            msg.on('body', (stream) => {
              stream.on('data', (chunk) => {
                buffer += chunk.toString('utf8');
              });
            });

            msg.once('end', async () => {
              try {
                const parsed = await simpleParser(buffer);
                const emailMessage = this.parsedMailToEmailMessage(parsed, folderName, seqno.toString());
                messages.push(emailMessage);
              } catch (parseError) {
                console.error('Error parsing email:', parseError);
              }
            });
          });

          fetch.once('error', reject);
          fetch.once('end', () => resolve(messages));
        });
      });
    });
  }

  /**
   * Extract attachments from messages
   */
  async extractAttachments(messages: EmailMessage[]): Promise<EmailAttachment[]> {
    const allAttachments: EmailAttachment[] = [];
    
    for (const message of messages) {
      allAttachments.push(...message.attachments);
    }
    
    return allAttachments;
  }

  /**
   * Sync emails and extract documents
   */
  async syncEmails(
    folders: string[] = ['INBOX'],
    sinceDate?: Date,
    extractAttachments: boolean = true
  ): Promise<EmailSyncResult> {
    const result: EmailSyncResult = {
      success: false,
      messagesProcessed: 0,
      attachmentsExtracted: 0,
      errors: [],
      messages: []
    };

    try {
      await this.connect();

      for (const folder of folders) {
        try {
          const messages = await this.getMessages(folder, 100, sinceDate);
          result.messages.push(...messages);
          result.messagesProcessed += messages.length;

          if (extractAttachments) {
            const attachments = await this.extractAttachments(messages);
            result.attachmentsExtracted += attachments.length;
          }
        } catch (error) {
          result.errors.push(`Error processing folder ${folder}: ${error.message}`);
        }
      }

      await this.disconnect();
      result.success = result.errors.length === 0;
      
      return result;
    } catch (error) {
      result.errors.push(`Email sync failed: ${error.message}`);
      return result;
    }
  }

  /**
   * Monitor folder for new messages
   */
  async monitorFolder(
    folderName: string = 'INBOX',
    onNewMessage: (message: EmailMessage) => void
  ): Promise<void> {
    if (!this.imap) throw new Error('IMAP not initialized');

    await this.connect();

    this.imap.openBox(folderName, false, (err, box) => {
      if (err) throw err;

      this.imap!.on('mail', (numNewMsgs) => {
        const fetch = this.imap!.seq.fetch(`${box.messages.total - numNewMsgs + 1}:*`, {
          bodies: '',
          markSeen: false
        });

        fetch.on('message', (msg, seqno) => {
          let buffer = '';
          
          msg.on('body', (stream) => {
            stream.on('data', (chunk) => {
              buffer += chunk.toString('utf8');
            });
          });

          msg.once('end', async () => {
            try {
              const parsed = await simpleParser(buffer);
              const emailMessage = this.parsedMailToEmailMessage(parsed, folderName, seqno.toString());
              onNewMessage(emailMessage);
            } catch (parseError) {
              console.error('Error parsing new email:', parseError);
            }
          });
        });
      });
    });
  }

  /**
   * Convert ParsedMail to EmailMessage
   */
  private parsedMailToEmailMessage(parsed: ParsedMail, folder: string, id: string): EmailMessage {
    const attachments: EmailAttachment[] = [];
    
    if (parsed.attachments) {
      for (const attachment of parsed.attachments) {
        attachments.push({
          filename: attachment.filename || 'unknown',
          contentType: attachment.contentType,
          size: attachment.size,
          content: attachment.content
        });
      }
    }

    return {
      id,
      subject: parsed.subject || '',
      from: parsed.from?.text || '',
      to: parsed.to?.text ? [parsed.to.text] : [],
      date: parsed.date || new Date(),
      body: parsed.text || parsed.html || '',
      attachments,
      folder,
      flags: []
    };
  }

  /**
   * Process email content for document extraction
   */
  static extractDocumentContent(message: EmailMessage): string {
    let content = `Subject: ${message.subject}\n`;
    content += `From: ${message.from}\n`;
    content += `Date: ${message.date.toISOString()}\n\n`;
    content += `Body:\n${message.body}\n\n`;
    
    if (message.attachments.length > 0) {
      content += `Attachments (${message.attachments.length}):\n`;
      message.attachments.forEach(att => {
        content += `- ${att.filename} (${att.contentType}, ${att.size} bytes)\n`;
      });
    }
    
    return content;
  }
}