import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  CloudUpload, 
  X, 
  FileText, 
  CheckCircle, 
  AlertCircle,
  Upload
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

interface DocumentUploadProps {
  onClose: () => void;
  onUpload: () => void;
  initialFile?: File;
}

export default function DocumentUpload({ onClose, onUpload, initialFile }: DocumentUploadProps) {
  const [title, setTitle] = useState(initialFile ? initialFile.name.replace(/\.[^/.]+$/, "") : "");
  const [category, setCategory] = useState("");
  const [files, setFiles] = useState<File[]>(initialFile ? [initialFile] : []);
  const [dragActive, setDragActive] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // For backward compatibility, keep file as the first file in the array
  const file = files[0] || null;

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file || !title || !category) {
        throw new Error("Please fill in all required fields");
      }

      // Show initial upload starting toast
      toast({
        title: "Upload started",
        description: `Preparing to upload "${file.name}"...`,
      });

      // Add a slight delay to show the preparation toast
      await new Promise(resolve => setTimeout(resolve, 500));

      // Show processing toast
      toast({
        title: "Processing file",
        description: `Uploading ${(file.size / 1024 / 1024).toFixed(1)}MB file...`,
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('category', category);

      const response = await fetch('/api/policies/upload', {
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
      toast({
        title: "Upload successful!",
        description: `"${data.title}" has been uploaded to ${data.category}`,
      });
      // Invalidate and refetch policies
      queryClient.invalidateQueries({ queryKey: ["/api/policies"] });
      onUpload();
    },
    onError: (error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.type === "dragenter") {
      setDragCounter(prev => prev + 1);
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragCounter(prev => prev - 1);
      if (dragCounter <= 1) {
        setDragActive(false);
      }
    } else if (e.type === "dragover") {
      setDragActive(true);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setDragCounter(0);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      // For now, still handle single file upload
      handleFileSelection(droppedFiles[0]);
    }
  };

  const handleFileSelection = (selectedFile: File) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    if (!allowedTypes.includes(selectedFile.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a PDF, DOC, DOCX, or TXT file",
        variant: "destructive",
      });
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) { // 10MB
      toast({
        title: "File too large",
        description: "Please select a file smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    // Show file selected notification
    toast({
      title: "File selected",
      description: `Selected "${selectedFile.name}" (${(selectedFile.size / 1024 / 1024).toFixed(1)}MB)`,
    });

    setFiles([selectedFile]);
    if (!title) {
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelection(selectedFile);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    uploadMutation.mutate();
  };

  const categories = [
    "Human Resources",
    "Finance & Accounting",
    "Information Technology",
    "Operations & Procedures",
    "Legal & Compliance",
    "Governance & Risk",
    "Regulatory Affairs",
    "Pension Administration",
    "Training & Development",
    "Safety & Security",
    "Audit & Quality",
    "Strategic Planning",
    "General Policy"
  ];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Upload Policy Document</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={uploadMutation.isPending}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Enhanced File Upload Area */}
            <div
              className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300 ease-in-out ${
                dragActive 
                  ? 'border-primary bg-primary/10 scale-105 shadow-lg' 
                  : 'border-muted-foreground/25 hover:border-muted-foreground/50 hover:bg-muted/20'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {dragActive && (
                <div className="absolute inset-0 bg-primary/5 rounded-lg flex items-center justify-center">
                  <div className="animate-pulse">
                    <CloudUpload className="h-16 w-16 text-primary" />
                  </div>
                </div>
              )}
              {file ? (
                <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center justify-center space-x-2">
                    <CheckCircle className="h-12 w-12 text-green-500" />
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="font-medium text-foreground">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB • {file.type || 'Unknown type'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFiles([])}
                    className="hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="animate-bounce">
                    <CloudUpload className="h-16 w-16 text-muted-foreground mx-auto" />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="text-lg font-medium text-foreground mb-1">
                        Drop your document here
                      </p>
                      <p className="text-muted-foreground">
                        or click to browse your files
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => fileInputRef.current?.click()}
                      className="hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      <Upload className="h-5 w-5 mr-2" />
                      Browse Files
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileInput}
                      accept=".pdf,.doc,.docx,.txt"
                      className="hidden"
                    />
                  </div>
                  <div className="pt-2 border-t border-muted">
                    <p className="text-xs text-muted-foreground">
                      <strong>Supported formats:</strong> PDF, DOC, DOCX, TXT
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <strong>Maximum size:</strong> 10MB
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Title Input */}
            <div className="space-y-2">
              <Label htmlFor="title">Document Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Remote Work Policy"
                required
              />
            </div>

            {/* Category Select */}
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Upload Progress */}
            {uploadMutation.isPending && (
              <div className="space-y-2">
                <Label>Upload Progress</Label>
                <Progress value={75} className="w-full" />
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary" />
                  <span>Processing and uploading file...</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={uploadMutation.isPending}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!file || !title || !category || uploadMutation.isPending}
                className="flex-1"
              >
                {uploadMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
