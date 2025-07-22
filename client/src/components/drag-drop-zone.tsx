import { useState, useRef, ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CloudUpload, Upload, FileText, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DragDropZoneProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
}

export default function DragDropZone({
  onFileSelect,
  accept = ".pdf,.doc,.docx,.txt",
  maxSize = 10 * 1024 * 1024, // 10MB
  children,
  className = "",
  compact = false,
}: DragDropZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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
      handleFileSelection(droppedFiles[0]);
    }
  };

  const handleFileSelection = (selectedFile: File) => {
    const allowedTypes = accept.split(',').map(type => {
      if (type === '.pdf') return 'application/pdf';
      if (type === '.doc') return 'application/msword';
      if (type === '.docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if (type === '.txt') return 'text/plain';
      return type;
    });
    
    if (!allowedTypes.includes(selectedFile.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a PDF, DOC, DOCX, or TXT file",
        variant: "destructive",
      });
      return;
    }

    if (selectedFile.size > maxSize) {
      toast({
        title: "File too large",
        description: `Please select a file smaller than ${(maxSize / 1024 / 1024).toFixed(0)}MB`,
        variant: "destructive",
      });
      return;
    }

    // Show successful file selection toast
    toast({
      title: "File ready for upload",
      description: `"${selectedFile.name}" (${(selectedFile.size / 1024 / 1024).toFixed(1)}MB) is ready to be uploaded`,
    });

    onFileSelect(selectedFile);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelection(selectedFile);
    }
  };

  if (compact) {
    return (
      <div
        className={`relative border-2 border-dashed rounded-lg p-4 transition-all duration-200 ${
          dragActive 
            ? 'border-primary bg-primary/5 scale-102' 
            : 'border-muted-foreground/25 hover:border-muted-foreground/50'
        } ${className}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className="flex items-center justify-center space-x-2 text-sm">
          <CloudUpload className="h-5 w-5 text-muted-foreground" />
          <span className="text-muted-foreground">Drop files here or</span>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            browse
          </Button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileInput}
          accept={accept}
          className="hidden"
        />
        {dragActive && (
          <div className="absolute inset-0 bg-primary/10 rounded-lg flex items-center justify-center">
            <CloudUpload className="h-8 w-8 text-primary animate-pulse" />
          </div>
        )}
      </div>
    );
  }

  return (
    <Card
      className={`relative border-2 border-dashed transition-all duration-300 ${
        dragActive 
          ? 'border-primary bg-primary/5 shadow-lg' 
          : 'border-muted-foreground/25 hover:border-muted-foreground/50'
      } ${className}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <div className="p-8 text-center">
        {dragActive && (
          <div className="absolute inset-0 bg-primary/5 rounded-lg flex items-center justify-center z-10">
            <div className="text-center space-y-2">
              <CloudUpload className="h-16 w-16 text-primary mx-auto animate-pulse" />
              <p className="text-lg font-medium text-primary">Drop to upload</p>
            </div>
          </div>
        )}
        
        {children || (
          <div className="space-y-4">
            <div className="animate-bounce">
              <CloudUpload className="h-16 w-16 text-muted-foreground mx-auto" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-medium">Upload Documents</h3>
              <p className="text-muted-foreground">
                Drag and drop your files here, or click to browse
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
            <div className="pt-2 text-xs text-muted-foreground space-y-1">
              <p><strong>Supported:</strong> PDF, DOC, DOCX, TXT</p>
              <p><strong>Max size:</strong> {(maxSize / 1024 / 1024).toFixed(0)}MB</p>
            </div>
          </div>
        )}
        
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileInput}
          accept={accept}
          className="hidden"
        />
      </div>
    </Card>
  );
}