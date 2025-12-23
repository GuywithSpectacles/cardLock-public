// src/pages/admin/AdminCardStatusHistory.tsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useGetCardStatusHistory } from '../../api/cardStatusHistory';
import DynamicTable from '../../components/ui/DynamicTable/DynamicTable';
import CardStatusHistoryModal from '../../components/ui/CardStatusHistoryModal';
import type { ColumnDef } from '../../components/ui/DynamicTable/types';
import type { CardStatusHistoryRecord } from '../../api/cardStatusHistory';
import toast from 'react-hot-toast';

const AdminCardStatusHistory: React.FC = () => {
  const { cardNumber } = useParams<{ cardNumber: string }>();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [dateRange, setDateRange] = useState<{ startDate: string; endDate: string } | null>(null);
  const [shouldFetch, setShouldFetch] = useState(false);

  // Fetch status history
  const { data, isLoading, error } = useGetCardStatusHistory(
    {
      cardNumber: cardNumber || '',
      startDate: dateRange?.startDate,
      endDate: dateRange?.endDate,
    },
    shouldFetch
  );

  // Handle errors
  useEffect(() => {
    if (error) {
      toast.error('Failed to fetch status history');
    }
  }, [error]);

  const handleBack = () => {
    navigate(`/admin/edit-card/${cardNumber}`);
  };

  const handleSearch = (startDate: string, endDate: string) => {
    setDateRange({ startDate, endDate });
    setShouldFetch(true);
    setIsModalOpen(false);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    // If no search was performed, go back
    if (!shouldFetch) {
      handleBack();
    }
  };

  // Format date for display
  const formatDateTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      return dateString;
    }
  };

  // Table columns
  const columns: ColumnDef<CardStatusHistoryRecord>[] = [
    {
      key: 'cardNumber',
      header: 'Card Number',
      sortable: true,
    },
    {
      key: 'previousStatus',
      header: 'Previous Status',
      sortable: true,
      render: (row) => (
        <span className="capitalize">{row.previousStatus.toLowerCase()}</span>
      ),
    },
    {
      key: 'currentStatus',
      header: 'Current Status',
      sortable: true,
      render: (row) => (
        <span className="capitalize">{row.currentStatus.toLowerCase()}</span>
      ),
    },
    {
      key: 'updatedOn',
      header: 'Updated On',
      sortable: true,
      render: (row) => formatDateTime(row.updatedOn),
    },
    {
      key: 'userName',
      header: 'User',
      sortable: true,
    },
  ];

  const history = data?.data?.history || [];
  const hasNoData = !isLoading && history.length === 0 && shouldFetch;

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
        <h1 className="text-xl font-semibold text-white">Show Status History</h1>
      </div>

      {/* No data message */}
      {hasNoData && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <p className="text-gray-700">
            There are no status history records associated with card number ({cardNumber}) and
            that date range. Please try again.
          </p>
        </div>
      )}

      {/* Date Range Display */}
      {dateRange && !isModalOpen && (
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold">Show Status History</h3>
            <p className="text-sm text-gray-600">
              Card Number: <span className="font-semibold">{cardNumber}</span>
            </p>
            <div className="flex justify-center gap-8 text-sm text-gray-600">
              <div>
                <span className="font-medium">Start Date:</span> {dateRange.startDate}
              </div>
              <div>
                <span className="font-medium">End Date:</span> {dateRange.endDate}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-2" />
          <span className="text-gray-600">Loading status history...</span>
        </div>
      )}

      {/* Table */}
      {!isLoading && history.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <p className="text-sm text-gray-600">
              {history.length} result{history.length !== 1 ? 's' : ''} found, displaying all results.
            </p>
          </div>
          <DynamicTable
            columns={columns}
            data={history}
            header={{
              title: 'Transaction Information',
            }}
            headerType="default"
            loading={isLoading}
            emptyMessage="No status history found"
          />
        </div>
      )}

      {/* Search Modal */}
      <CardStatusHistoryModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onConfirm={handleSearch}
        cardNumber={cardNumber || ''}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AdminCardStatusHistory;