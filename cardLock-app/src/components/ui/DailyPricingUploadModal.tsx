// src/components/ui/DailyPricingUploadModal.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { X, Upload, FileText, AlertCircle } from 'lucide-react';
import DynamicButton from './DynamicTable/DynamicButton';

interface DailyPricingUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (file: File) => void;
  title: string;
  isSaving: boolean;
  mode: 'create' | 'update';
  currentFilename?: string;
}

const DailyPricingUploadModal: React.FC<DailyPricingUploadModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  isSaving,
  mode,
  currentFilename,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string>('');

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedFile(null);
      setError('');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Validate file
  const validateFile = (file: File): string | null => {
    // Check file type
    if (file.type !== 'application/pdf') {
      return 'Only PDF files are allowed';
    }

    // Check file size (10MB max)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return 'File size must not exceed 10MB';
    }

    return null;
  };

  // Handle file selection
  const handleFileSelect = (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }

    setError('');
    setSelectedFile(file);
  };

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Handle drag events
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  // Handle drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }, []);

  // Handle submit
  const handleSubmit = () => {
    if (!selectedFile) {
      setError('Please select a PDF file');
      return;
    }

    onSubmit(selectedFile);
  };

  // Handle close
  const handleClose = () => {
    if (!isSaving) {
      onClose();
    }
  };

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSaving) {
        handleClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, isSaving]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-lg w-full max-w-2xl relative flex flex-col shadow-2xl transform transition-all duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Loading Indicator */}
        {isSaving && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200 rounded-t-lg overflow-hidden">
            <div className="h-full bg-blue-600 animate-[progress_2s_ease-in-out_infinite]" />
            <style>{`
              @keyframes progress {
                0% { width: 0%; }
                50% { width: 75%; }
                100% { width: 0%; }
              }
            `}</style>
          </div>
        )}

        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200 rounded-t-lg">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors duration-200 p-1 rounded-full hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
          <h2 className="text-xl font-semibold text-gray-800 pr-8">{title}</h2>
        </div>

        {/* Content */}
        <div className="flex-1 p-6">
          {/* Current File Info (Update mode) */}
          {mode === 'update' && currentFilename && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center text-sm text-blue-800">
                <FileText className="w-4 h-4 mr-2" />
                <span>Current file: <strong>{currentFilename}</strong></span>
              </div>
            </div>
          )}

          {/* File Upload Area */}
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors duration-200 ${
              dragActive
                ? 'border-primary-500 bg-primary-50'
                : error
                ? 'border-red-300 bg-red-50'
                : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
            } ${isSaving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => !isSaving && document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileInputChange}
              disabled={isSaving}
              className="hidden"
            />

            {selectedFile ? (
              <div className="space-y-3">
                <div className="flex justify-center">
                  <FileText className="w-12 h-12 text-green-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  disabled={isSaving}
                  className="text-sm text-red-600 hover:text-red-800 font-medium disabled:opacity-50"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-center">
                  <Upload className="w-12 h-12 text-gray-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700">
                    Drop your PDF file here, or click to browse
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Maximum file size: 10MB
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-xs text-gray-600">
              <strong>Note:</strong> Only PDF files are accepted. The filename will be used as the "Fuel Name" in the pricing list.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
          <div className="flex justify-end gap-4">
            <DynamicButton
              label="Cancel"
              variant="secondary"
              onClick={handleClose}
              disabled={isSaving}
            />
            <DynamicButton
              label={isSaving ? 'Uploading...' : mode === 'update' ? 'Update' : 'Upload'}
              variant="primary"
              onClick={handleSubmit}
              disabled={!selectedFile || isSaving}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DailyPricingUploadModal;