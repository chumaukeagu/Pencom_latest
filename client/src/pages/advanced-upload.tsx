import { useState, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Upload, 
  Cloud, 
  Mail, 
  Eye, 
  FileImage, 
  FileText, 
  Database,
  Zap,
  CheckCircle,
  AlertCircle,
  Loader2,
  Globe,
  Scan,
  Layers
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface ProcessingResult {
  fileName: string;
  policyId?: number;
  fileType?: string;
  success: boolean;
  error?: string;
}

interface CloudConfig {
  provider: 'google' | 'onedrive' | 'dropbox' | 'aws';
  credentials: any;
  bucketName?: string;
  region?: string;
}

interface EmailConfig {
  type: 'imap' | 'exchange';
  host: string;
  port: number;
  username: string;
  password: string;
  tls: boolean;
}

export default function AdvancedUpload() {
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [enableOCR, setEnableOCR] = useState(false);
  const [ocrLanguage, setOcrLanguage] = useState('eng');
  const [extractStructuredData, setExtractStructuredData] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingResults, setProcessingResults] = useState<ProcessingResult[]>([]);
  
  // Cloud storage configuration
  const [cloudConfig, setCloudConfig] = useState<Partial<CloudConfig>>({
    provider: 'google'
  });
  
  // Email configuration
  const [emailConfig, setEmailConfig] = useState<Partial<EmailConfig>>({
    type: 'imap',
    port: 993,
    tls: true
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const advancedUploadMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      files.forEach(file => formData.append('files', file));
      formData.append('title', title);
      formData.append('category', category);
      formData.append('enableOCR', enableOCR.toString());
      formData.append('ocrLanguage', ocrLanguage);
      formData.append('extractStructuredData', extractStructuredData.toString());

      const response = await fetch('/api/advanced-upload/upload-advanced', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      setProcessingResults(data.results);
      toast({
        title: "Upload completed",
        description: `${data.summary.successful}/${data.summary.total} files processed successfully`,
      });
      setFiles([]);
      setTitle('');
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const cloudSyncMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/advanced-upload/cloud-sync', cloudConfig);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Cloud sync completed",
        description: `Found ${data.totalFiles} files in cloud storage`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Cloud sync failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const emailSyncMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/advanced-upload/email-sync', {
        ...emailConfig,
        folders: ['INBOX'],
        extractAttachments: true
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Email sync completed",
        description: `Processed ${data.summary.totalMessages} messages with ${data.summary.totalAttachments} attachments`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Email sync failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (selectedFiles) {
      const fileArray = Array.from(selectedFiles);
      setFiles(prev => [...prev, ...fileArray]);
      
      if (!title && fileArray.length === 1) {
        setTitle(fileArray[0].name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = () => {
    if (files.length === 0 || !title || !category) {
      toast({
        title: "Missing information",
        description: "Please select files and provide title and category",
        variant: "destructive",
      });
      return;
    }

    advancedUploadMutation.mutate();
  };

  const supportedFormats = [
    { type: 'Documents', formats: ['PDF', 'DOCX', 'RTF', 'TXT', 'HTML'] },
    { type: 'Spreadsheets', formats: ['XLSX', 'XLS', 'CSV'] },
    { type: 'Data', formats: ['JSON', 'XML', 'CSV'] },
    { type: 'Images', formats: ['JPEG', 'PNG', 'TIFF', 'BMP', 'GIF'] },
    { type: 'Other', formats: ['Various text formats'] }
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center space-x-3">
        <div className="glass-morphism rounded-xl p-3">
          <Layers className="h-6 w-6 text-blue-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            Advanced File Processing
          </h1>
          <p className="text-muted-foreground">
            Enhanced document upload with OCR, cloud integration, and multiple format support
          </p>
        </div>
      </div>

      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="glass-morphism border-white/20">
          <TabsTrigger value="upload" className="flex items-center space-x-2">
            <Upload className="h-4 w-4" />
            <span>Advanced Upload</span>
          </TabsTrigger>
          <TabsTrigger value="cloud" className="flex items-center space-x-2">
            <Cloud className="h-4 w-4" />
            <span>Cloud Storage</span>
          </TabsTrigger>
          <TabsTrigger value="email" className="flex items-center space-x-2">
            <Mail className="h-4 w-4" />
            <span>Email Integration</span>
          </TabsTrigger>
          <TabsTrigger value="ocr" className="flex items-center space-x-2">
            <Scan className="h-4 w-4" />
            <span>OCR Processing</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* File Upload Section */}
            <Card className="glass-morphism border-white/20">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>Multiple File Upload</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Document Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter document title"
                    className="glass-morphism border-white/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="glass-morphism border-white/20">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Finance & Accounting">Finance & Accounting</SelectItem>
                      <SelectItem value="Information Technology">Information Technology</SelectItem>
                      <SelectItem value="Operations & Procedures">Operations & Procedures</SelectItem>
                      <SelectItem value="Legal & Compliance">Legal & Compliance</SelectItem>
                      <SelectItem value="Advanced Processing">Advanced Processing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="ocr-toggle">Enable OCR for Images</Label>
                    <Switch
                      id="ocr-toggle"
                      checked={enableOCR}
                      onCheckedChange={setEnableOCR}
                    />
                  </div>

                  {enableOCR && (
                    <div className="space-y-2">
                      <Label htmlFor="ocr-language">OCR Language</Label>
                      <Select value={ocrLanguage} onValueChange={setOcrLanguage}>
                        <SelectTrigger className="glass-morphism border-white/20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="eng">English</SelectItem>
                          <SelectItem value="fra">French</SelectItem>
                          <SelectItem value="deu">German</SelectItem>
                          <SelectItem value="spa">Spanish</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <Label htmlFor="structured-data">Extract Structured Data</Label>
                    <Switch
                      id="structured-data"
                      checked={extractStructuredData}
                      onCheckedChange={setExtractStructuredData}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Files ({files.length})</Label>
                  <div
                    className="border-2 border-dashed border-white/20 rounded-lg p-6 text-center glass-morphism hover:bg-white/5 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Click to select files or drag and drop
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Supports multiple file formats including images for OCR
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                    accept=".pdf,.docx,.rtf,.txt,.html,.xlsx,.xls,.csv,.json,.xml,.jpg,.jpeg,.png,.tiff,.bmp,.gif"
                  />
                </div>

                {files.length > 0 && (
                  <div className="space-y-2">
                    <Label>Selected Files:</Label>
                    <div className="space-y-2">
                      {files.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-white/5 rounded glass-morphism">
                          <div className="flex items-center space-x-2">
                            <FileText className="h-4 w-4" />
                            <span className="text-sm">{file.name}</span>
                            <Badge variant="outline" className="text-xs">
                              {(file.size / 1024 / 1024).toFixed(1)}MB
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                          >
                            ×
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleUpload}
                  disabled={advancedUploadMutation.isPending || files.length === 0 || !title || !category}
                  className="w-full gradient-primary text-white hover-lift"
                >
                  {advancedUploadMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing Files...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 mr-2" />
                      Process Files
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Supported Formats */}
            <Card className="glass-morphism border-white/20">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Database className="h-5 w-5" />
                  <span>Supported Formats</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {supportedFormats.map((category, index) => (
                  <div key={index} className="space-y-2">
                    <Label className="text-sm font-medium">{category.type}</Label>
                    <div className="flex flex-wrap gap-2">
                      {category.formats.map((format, formatIndex) => (
                        <Badge key={formatIndex} variant="outline" className="glass-morphism border-white/30">
                          {format}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}

                <Separator className="my-4" />

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Advanced Features</Label>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center space-x-2">
                      <Eye className="h-4 w-4" />
                      <span>OCR text extraction from images</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Database className="h-4 w-4" />
                      <span>Structured data parsing</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Layers className="h-4 w-4" />
                      <span>Batch processing support</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Cloud className="h-4 w-4" />
                      <span>Cloud storage integration</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Processing Results */}
          {processingResults.length > 0 && (
            <Card className="glass-morphism border-white/20">
              <CardHeader>
                <CardTitle>Processing Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {processingResults.map((result, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white/5 rounded glass-morphism">
                      <div className="flex items-center space-x-3">
                        {result.success ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <AlertCircle className="h-5 w-5 text-red-500" />
                        )}
                        <div>
                          <p className="font-medium">{result.fileName}</p>
                          {result.fileType && (
                            <p className="text-sm text-muted-foreground">
                              Type: {result.fileType}
                            </p>
                          )}
                          {result.error && (
                            <p className="text-sm text-red-500">{result.error}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        {result.success && (
                          <Badge variant="outline" className="glass-morphism">
                            ID: {result.policyId}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="cloud" className="space-y-6">
          <Card className="glass-morphism border-white/20">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Cloud className="h-5 w-5" />
                <span>Cloud Storage Integration</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Provider</Label>
                  <Select 
                    value={cloudConfig.provider} 
                    onValueChange={(value) => setCloudConfig(prev => ({ ...prev, provider: value as any }))}
                  >
                    <SelectTrigger className="glass-morphism border-white/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="google">Google Drive</SelectItem>
                      <SelectItem value="onedrive">OneDrive</SelectItem>
                      <SelectItem value="dropbox">Dropbox</SelectItem>
                      <SelectItem value="aws">AWS S3</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Bucket/Container Name</Label>
                  <Input
                    value={cloudConfig.bucketName || ''}
                    onChange={(e) => setCloudConfig(prev => ({ ...prev, bucketName: e.target.value }))}
                    placeholder="Enter bucket name"
                    className="glass-morphism border-white/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Credentials (JSON)</Label>
                <Textarea
                  placeholder="Paste your cloud service credentials here..."
                  className="glass-morphism border-white/20 min-h-[100px]"
                  onChange={(e) => {
                    try {
                      const credentials = JSON.parse(e.target.value);
                      setCloudConfig(prev => ({ ...prev, credentials }));
                    } catch (error) {
                      // Invalid JSON - ignore
                    }
                  }}
                />
              </div>

              <Button
                onClick={() => cloudSyncMutation.mutate()}
                disabled={cloudSyncMutation.isPending || !cloudConfig.credentials}
                className="w-full gradient-primary text-white hover-lift"
              >
                {cloudSyncMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <Globe className="h-4 w-4 mr-2" />
                    Sync from Cloud
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email" className="space-y-6">
          <Card className="glass-morphism border-white/20">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Mail className="h-5 w-5" />
                <span>Email System Integration</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email Type</Label>
                  <Select 
                    value={emailConfig.type} 
                    onValueChange={(value) => setEmailConfig(prev => ({ ...prev, type: value as any }))}
                  >
                    <SelectTrigger className="glass-morphism border-white/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="imap">IMAP</SelectItem>
                      <SelectItem value="exchange">Exchange</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Host</Label>
                  <Input
                    value={emailConfig.host || ''}
                    onChange={(e) => setEmailConfig(prev => ({ ...prev, host: e.target.value }))}
                    placeholder="mail.example.com"
                    className="glass-morphism border-white/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Port</Label>
                  <Input
                    type="number"
                    value={emailConfig.port || 993}
                    onChange={(e) => setEmailConfig(prev => ({ ...prev, port: parseInt(e.target.value) }))}
                    className="glass-morphism border-white/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    value={emailConfig.username || ''}
                    onChange={(e) => setEmailConfig(prev => ({ ...prev, username: e.target.value }))}
                    placeholder="user@example.com"
                    className="glass-morphism border-white/20"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={emailConfig.password || ''}
                    onChange={(e) => setEmailConfig(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Password"
                    className="glass-morphism border-white/20"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    checked={emailConfig.tls || false}
                    onCheckedChange={(checked) => setEmailConfig(prev => ({ ...prev, tls: checked }))}
                  />
                  <Label>Use TLS</Label>
                </div>
              </div>

              <Button
                onClick={() => emailSyncMutation.mutate()}
                disabled={emailSyncMutation.isPending || !emailConfig.host || !emailConfig.username}
                className="w-full gradient-primary text-white hover-lift"
              >
                {emailSyncMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Syncing Emails...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    Sync Email Attachments
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ocr" className="space-y-6">
          <Card className="glass-morphism border-white/20">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileImage className="h-5 w-5" />
                <span>OCR Image Processing</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center p-8 border-2 border-dashed border-white/20 rounded-lg glass-morphism">
                <Scan className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">OCR Document Processing</h3>
                <p className="text-muted-foreground mb-4">
                  Upload scanned documents or images to extract text using advanced OCR technology
                </p>
                <div className="flex flex-wrap justify-center gap-2 mb-4">
                  <Badge variant="outline" className="glass-morphism">JPEG</Badge>
                  <Badge variant="outline" className="glass-morphism">PNG</Badge>
                  <Badge variant="outline" className="glass-morphism">TIFF</Badge>
                  <Badge variant="outline" className="glass-morphism">BMP</Badge>
                  <Badge variant="outline" className="glass-morphism">GIF</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Use the Advanced Upload tab with OCR enabled to process image documents
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}