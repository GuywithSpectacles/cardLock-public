// src/components/ui/CardStatusModal.tsx
import React, { useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import DynamicButton from './DynamicTable/DynamicButton';
import type { CardStatus } from '../../api/cardStatus';

interface CardStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  cardNumber: string;
  currentStatus: string;
  newStatus: CardStatus;
  isLoading: boolean;
}

const CardStatusModal: React.FC<CardStatusModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  cardNumber,
  currentStatus,
  newStatus,
  isLoading,
}) => {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isLoading) {
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'text-green-600';
      case 'HOLD':
        return 'text-yellow-600';
      case 'INACTIVE':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg w-full max-w-md relative shadow-2xl transform transition-all duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Loading Indicator */}
        {isLoading && (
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
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            Update Card Status
          </h2>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Warning Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-yellow-600" />
            </div>
          </div>

          {/* Message */}
          <div className="text-center mb-6">
            <p className="text-gray-700 mb-4">
              Are you sure you want to change the status of this card?
            </p>
            
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="text-sm text-gray-600">
                <span className="font-medium">Card Number:</span>{' '}
                <span className="font-mono">{cardNumber}</span>
              </div>
              <div className="text-sm flex items-center justify-center gap-2">
                <span className="font-medium text-gray-600">Status:</span>
                <span className={`font-semibold ${getStatusColor(currentStatus)}`}>
                  {currentStatus}
                </span>
                <span className="text-gray-400">→</span>
                <span className={`font-semibold ${getStatusColor(newStatus)}`}>
                  {newStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Warning Note */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <p className="text-xs text-yellow-800">
              <strong>Note:</strong> This action will immediately update the card status in the WEX system.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg flex justify-end gap-3">
          <DynamicButton
            label="Cancel"
            onClick={onClose}
            variant="secondary"
            disabled={isLoading}
          />
          <DynamicButton
            label={isLoading ? 'Updating...' : 'Confirm'}
            onClick={onConfirm}
            variant="primary"
            disabled={isLoading}
          />
        </div>
      </div>
    </div>
  );
};

export default CardStatusModal;