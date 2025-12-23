// src/pages/admin/AdminCardRejectTransaction.tsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useGetCardRejectTrans } from '../../api/getCardRejectTrans';
import DynamicTable from '../../components/ui/DynamicTable/DynamicTable';
import RejectTransactionLookupModal from '../../components/ui/RejectTransactionLookupModal';
import type { ColumnDef } from '../../components/ui/DynamicTable/types';
import type { EnrichedRejectTransaction } from '../../api/getCardRejectTrans';
import toast from 'react-hot-toast';

const AdminCardRejectTransaction: React.FC = () => {
  const { cardNumber } = useParams<{ cardNumber: string }>();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [limit, setLimit] = useState<number | null>(null);
  const [shouldFetch, setShouldFetch] = useState(false);

  // Fetch reject transactions
  const { data, isLoading, error } = useGetCardRejectTrans(
    {
      cardNumber: cardNumber || '',
      limit: limit || 1,
    },
    shouldFetch
  );

  // Handle errors
  useEffect(() => {
    if (error) {
      toast.error('Failed to fetch rejection transactions');
    }
  }, [error]);

  const handleBack = () => {
    navigate(`/admin/edit-card/${cardNumber}`);
  };

  const handleLookup = (selectedLimit: number) => {
    setLimit(selectedLimit);
    setShouldFetch(true);
    setIsModalOpen(false);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    // If no lookup was performed, go back
    if (!shouldFetch) {
      handleBack();
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Table columns
  const columns: ColumnDef<EnrichedRejectTransaction>[] = [
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      render: (row) => formatDate(row.date),
    },
    {
      key: 'invoice',
      header: 'Invoice',
      sortable: true,
    },
    {
      key: 'locationId',
      header: 'Location ID',
      sortable: true,
    },
    {
      key: 'locationName',
      header: 'Location Name',
      sortable: true,
    },
    {
      key: 'city',
      header: 'City',
      sortable: true,
    },
    {
      key: 'stateProvince',
      header: 'State/Province',
      sortable: true,
    },
    {
      key: 'errorCode',
      header: 'Error Code',
      sortable: true,
    },
    {
      key: 'errorDescription',
      header: 'Error Description',
      sortable: false,
    },
    {
      key: 'unit',
      header: 'Unit',
      sortable: true,
    },
    {
      key: 'driverId',
      header: 'Driver ID',
      sortable: true,
    },
    {
      key: 'driverName',
      header: 'Driver Name',
      sortable: true,
    },
  ];

  const rejections = data?.data?.rejections || [];
  const hasNoData = !isLoading && rejections.length === 0 && shouldFetch;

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
        <h1 className="text-xl font-semibold text-white">Reject Transactions</h1>
      </div>

      {/* No data message */}
      {hasNoData && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <p className="text-gray-700">
            There is no Reject Transaction associated with the card number ({cardNumber})
          </p>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mr-2" />
          <span className="text-gray-600">Loading rejection transactions...</span>
        </div>
      )}

      {/* Table */}
      {!isLoading && rejections.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <DynamicTable
            columns={columns}
            data={rejections}
            header={{
              title: `Rejection Transactions (${rejections.length})`,
            }}
            headerType="primary"
            loading={isLoading}
            emptyMessage="No rejection transactions found"
          />
        </div>
      )}

      {/* Lookup Modal */}
      <RejectTransactionLookupModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onConfirm={handleLookup}
        cardNumber={cardNumber || ''}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AdminCardRejectTransaction;