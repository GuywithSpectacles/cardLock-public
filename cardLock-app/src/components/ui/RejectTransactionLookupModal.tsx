// src/components/ui/RejectTransactionLookupModal.tsx

import React, { useState } from 'react';
import { X } from 'lucide-react';

interface RejectTransactionLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (limit: number) => void;
  cardNumber: string;
  isLoading?: boolean;
}

const RejectTransactionLookupModal: React.FC<RejectTransactionLookupModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  cardNumber,
  isLoading = false,
}) => {
  const [limit, setLimit] = useState<string>('1');
  const [error, setError] = useState<string>('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    const numLimit = parseInt(limit, 10);

    // Validation
    if (isNaN(numLimit) || numLimit < 1) {
      setError('Please enter a valid number (minimum 1)');
      return;
    }

    if (numLimit > 100) {
      setError('Maximum limit is 100');
      return;
    }

    setError('');
    onConfirm(numLimit);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLimit(value);
    setError('');
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      handleConfirm();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">Reject Transaction</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isLoading}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-8">
          <div className="text-center space-y-6">
            {/* Title */}
            <h3 className="text-lg font-medium text-red-500">
              Display Last Reject Transaction By Default
            </h3>

            {/* Card Number */}
            <p className="text-sm text-gray-600">
              Card Number: <span className="font-semibold">{cardNumber}</span>
            </p>

            {/* Input */}
            <div className="space-y-2">
              <label htmlFor="limit" className="block text-sm font-medium text-gray-700 text-left">
                Enter Number
              </label>
              <input
                id="limit"
                type="number"
                min="1"
                max="100"
                value={limit}
                onChange={handleInputChange}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                className="w-full px-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                placeholder="Enter number of rejections (1-100)"
              />
              {error && (
                <p className="text-sm text-red-500 text-left">{error}</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-center">
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className="px-8 py-3 bg-primary-500 text-white rounded-full hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? 'Loading...' : 'Lookup Reject Transaction'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RejectTransactionLookupModal;