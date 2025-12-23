// src/pages/admin/EditCard.tsx

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useGetCardDetails } from '../../api/getCardDetails';
import { useResetCardPin } from '../../api/resetCardPin';
import type { CardStatus } from '../../api/cardStatus';
import { useUpdateCardStatus } from '../../api/cardStatus';
import DynamicButton from '../../components/ui/DynamicTable/DynamicButton';
import ResetPinModal from '../../components/ui/ResetPinModal';

const EditCard: React.FC = () => {
  const { cardNumber } = useParams<{ cardNumber: string }>();
  const navigate = useNavigate();
  const [isResetPinModalOpen, setIsResetPinModalOpen] = useState(false);

  // Fetch card details
  const { data, isLoading, error, refetch } = useGetCardDetails(cardNumber || null);
  
  // Reset PIN mutation
  const resetPinMutation = useResetCardPin();

  // Update status mutation
  const updateCardStatusMutation = useUpdateCardStatus();

  const [selectedStatus, setSelectedStatus] = useState<CardStatus | null>(null);

  const cardDetails = data?.data;

  // Handle navigation back
  const handleBack = () => {
    navigate('/admin/manage-cards');
  };

  // Handle navigation to rejections page
  const handleNavigateToRejections = () => {
    if (cardNumber) {
      navigate(`/admin/card-rejections/${cardNumber}`);
    }
  };

  // Handle navigation to status history page
  const handleNavigateToStatusHistory = () => {
    if (cardNumber) {
      navigate(`/admin/card-status-history/${cardNumber}`);
    }
  };

  // Handle reset PIN
  const handleResetPin = async (email: string) => {
    if (!cardNumber) return;

    try {
      await resetPinMutation.mutateAsync({
        cardNumber,
        email,
      });
      setIsResetPinModalOpen(false);
    } catch (error) {
      // Error handled by mutation
    }
  };

  // Handle status change
  const handleStatusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStatus = e.target.value as CardStatus;
    setSelectedStatus(newStatus);
    if (cardNumber && cardDetails && newStatus !== cardDetails.header.status) {
      updateCardStatusMutation.mutate(
        { cardNumber, status: newStatus },
        {
          onSuccess: () => {
            refetch(); // Refresh card details after update
          },
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading card details...</p>
        </div>
      </div>
    );
  }

  if (error || !cardDetails) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">Failed to load card details</p>
          <DynamicButton
            label="Go Back"
            onClick={handleBack}
            variant="secondary"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-primary-500 rounded-t-lg p-4 flex items-center">
        <button
          onClick={handleBack}
          className="p-2 hover:bg-primary-600 rounded-lg transition-colors mr-4"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </button>
        <h1 className="text-xl font-semibold text-white">Edit Card</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 px-4">
        <button 
          onClick={handleBack}
          className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Card Lookup 
        </button>
        <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Card Management
        </button>
        <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Limits
        </button>
        <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Prompts
        </button>
        <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Locations
        </button>
        <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Time Restrictions
        </button>
      </div>

      {/* Card Information */}
      <div className="bg-blue-50 rounded-lg p-6 space-y-4">
        {/* Card Info Header */}
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Card #:</span>{' '}
            <span className="font-semibold">{cardDetails.cardNumber}</span>
          </div>
          <div>
            <span className="text-gray-600">Expiry Date:</span>{' '}
            <span className="font-semibold">-</span>
          </div>
          <div>
            <span className="text-gray-600">Last Used:</span>{' '}
            <span className="font-semibold">
              {cardDetails.header.lastUsedDate || 'N/A'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">Last Transaction#:</span>
          <span className="font-semibold">
            {cardDetails.header.lastTransaction || 'N/A'}
          </span>
          <DynamicButton
            label="More Transactions"
            onClick={() => console.log('More transactions')}
            variant="secondary"
            size="sm"
          />
          <DynamicButton
            label="Show Status History"
            onClick={handleNavigateToStatusHistory}
            variant="secondary"
            size="sm"
          />
          <DynamicButton
            label="Rejections"
            onClick={handleNavigateToRejections}
            variant="secondary"
            size="sm"
          />
        </div>

        {/* Card Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Card Status:
          </label>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="status"
                value="ACTIVE"
                checked={(selectedStatus ?? cardDetails?.header.status) === 'ACTIVE'}
                onChange={handleStatusChange}
                disabled={updateCardStatusMutation.isPending}
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Active</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="status"
                value="INACTIVE"
                checked={(selectedStatus ?? cardDetails?.header.status) === 'INACTIVE'}
                onChange={handleStatusChange}
                disabled={updateCardStatusMutation.isPending}
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Inactive</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="status"
                value="HOLD"
                checked={(selectedStatus ?? cardDetails?.header.status) === 'HOLD'}
                onChange={handleStatusChange}
                disabled={updateCardStatusMutation.isPending}
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Hold</span>
            </label>
          </div>
        </div>

        {/* Information Source */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Information:
          </label>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="infoSource"
                value="CARD"
                checked={cardDetails.header.infoSource === 'CARD'}
                disabled
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Card</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="infoSource"
                value="BOTH"
                checked={cardDetails.header.infoSource === 'BOTH'}
                disabled
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Both</span>
            </label>
          </div>
        </div>

        {/* Mobile Transactions */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Mobile Transactions:
          </label>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="handEnter"
                value="ALLOW"
                checked={cardDetails.header.handEnter === 'ALLOW'}
                disabled
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Allow</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="handEnter"
                value="DISALLOW"
                checked={cardDetails.header.handEnter === 'DISALLOW'}
                disabled
                className="w-4 h-4 text-primary-500"
              />
              <span className="text-sm">Disallow</span>
            </label>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <DynamicButton
            label="Save"
            onClick={() => console.log('Save')}
            variant="primary"
          />
          <DynamicButton
            label="Reset"
            onClick={() => console.log('Reset')}
            variant="secondary"
          />
          <DynamicButton
            label="Delete This card"
            onClick={() => console.log('Delete')}
            variant="secondary"
          />
          <DynamicButton
            label="Reset Pin"
            onClick={() => setIsResetPinModalOpen(true)}
            variant="secondary"
            disabled={resetPinMutation.isPending}
          />
        </div>

        {/* Embossing Info */}
        <div className="text-sm text-gray-600 pt-4 border-t">
          <p>
            <span className="font-medium">Second Line Embossing:</span> -
          </p>
          <p>
            <span className="font-medium">Third Line Embossing:</span> -
          </p>
        </div>
      </div>

      {/* Prompt Information */}
      <div className="bg-white rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">
          Prompt Information ({cardDetails.header.infoSource}):{' '}
          {cardDetails.infos.length} Results found
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Source
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Prompt
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Validation
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {cardDetails.infos.map((info, index) => (
                <tr key={index}>
                  <td className="px-4 py-3 text-sm">Card</td>
                  <td className="px-4 py-3 text-sm">{info.infoId}</td>
                  <td className="px-4 py-3 text-sm">{info.validationType}</td>
                  <td className="px-4 py-3 text-sm">
                    {info.matchValue || info.reportValue || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset PIN Modal */}
      {cardNumber && (
        <ResetPinModal
          isOpen={isResetPinModalOpen}
          onClose={() => setIsResetPinModalOpen(false)}
          onConfirm={handleResetPin}
          cardNumber={cardNumber}
          isLoading={resetPinMutation.isPending}
        />
      )}
    </div>
  );
};

export default EditCard;