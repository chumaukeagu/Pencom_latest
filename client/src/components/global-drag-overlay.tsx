import { useState, useEffect } from "react";
import { CloudUpload, FileText } from "lucide-react";
import { useRoleAccess } from "@/hooks/use-role-access";
import { useToast } from "@/hooks/use-toast";

interface GlobalDragOverlayProps {
  onFileSelect: (file: File) => void;
}

export default function GlobalDragOverlay({ onFileSelect }: GlobalDragOverlayProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const { canUploadDocuments } = useRoleAccess();
  const { toast } = useToast();

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      
      // Only show overlay if user has upload permissions and files are being dragged
      if (canUploadDocuments && e.dataTransfer?.types.includes('Files')) {
        setDragCounter(prev => prev + 1);
        setIsDragActive(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      setDragCounter(prev => prev - 1);
      if (dragCounter <= 1) {
        setIsDragActive(false);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (canUploadDocuments) {
        setIsDragActive(true);
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      setIsDragActive(false);
      setDragCounter(0);

      if (!canUploadDocuments) {
        toast({
          title: "Upload not allowed",
          description: "You don't have permission to upload documents",
          variant: "destructive",
        });
        return;
      }

      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length > 0) {
        toast({
          title: "File dropped",
          description: `Processing "${files[0].name}" for upload...`,
        });
        onFileSelect(files[0]);
      }
    };

    // Add event listeners to the document
    document.addEventListener('dragenter', handleDragEnter);
    document.addEventListener('dragleave', handleDragLeave);
    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);

    return () => {
      document.removeEventListener('dragenter', handleDragEnter);
      document.removeEventListener('dragleave', handleDragLeave);
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('drop', handleDrop);
    };
  }, [canUploadDocuments, dragCounter, onFileSelect]);

  if (!isDragActive || !canUploadDocuments) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center">
      <div className="bg-background/95 backdrop-blur-sm border-2 border-dashed border-primary rounded-2xl p-12 text-center max-w-md mx-4 shadow-2xl animate-in fade-in zoom-in duration-300">
        <div className="space-y-6">
          <div className="relative">
            <CloudUpload className="h-20 w-20 text-primary mx-auto animate-bounce" />
            <div className="absolute -top-2 -right-2 h-6 w-6 bg-primary rounded-full flex items-center justify-center">
              <FileText className="h-3 w-3 text-primary-foreground" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-foreground">Drop to Upload</h2>
            <p className="text-muted-foreground">
              Release your file anywhere to start uploading
            </p>
          </div>
          <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
            <p><strong>Supported:</strong> PDF, DOC, DOCX, TXT</p>
            <p><strong>Max size:</strong> 10MB</p>
          </div>
        </div>
      </div>
    </div>
  );
}