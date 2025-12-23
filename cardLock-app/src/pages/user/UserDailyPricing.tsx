// src/pages/user/UserDailyPricing.tsx
import React, { useState } from 'react';
import { Download, Eye } from 'lucide-react';
import {
  useListDailyPricing,
  downloadDailyPricingPDF,
  viewDailyPricingPDF,
  type DailyPricing,
} from '../../api/dailyPricing';
import DynamicTable from '../../components/ui/DynamicTable/DynamicTable';
import DynamicButton from '../../components/ui/DynamicTable/DynamicButton';
import type { ColumnDef, TableHeader, PaginationConfig } from '../../components/ui/DynamicTable/types';
import toast from 'react-hot-toast';

const UserDailyPricing: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const itemsPerPage = 10;

  // Fetch data with filters
  const { data, isLoading } = useListDailyPricing({
    page: currentPage,
    limit: itemsPerPage,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    sortOrder: 'desc',
  });

  const pricingData = data?.data || [];
  const totalItems = data?.pagination?.total || 0;

  // Handle download
  const handleDownload = (item: DailyPricing) => {
    try {
      downloadDailyPricingPDF(item.s3Url, item.filename);
      toast.success('Download started');
    } catch (error) {
      toast.error('Failed to download file');
    }
  };

  // Handle view
  const handleView = (item: DailyPricing) => {
    try {
      viewDailyPricingPDF(item.s3Url);
    } catch (error) {
      toast.error('Failed to open file');
    }
  };

  // Table columns
  const columns: ColumnDef<DailyPricing>[] = [
    {
      key: 'filename',
      header: 'Fuel Name',
      sortable: true,
      width: 'w-1/3',
      render: (row: DailyPricing) => (
        <div className="flex items-center">
          <span className="font-medium text-gray-900">{row.filename}</span>
        </div>
      ),
    },
    {
      key: 'dayOfUpload',
      header: 'Day',
      sortable: true,
      width: 'w-1/6',
    },
    {
      key: 'dateOfUpload',
      header: 'Date',
      sortable: true,
      width: 'w-1/6',
      render: (row: DailyPricing) =>
        new Date(row.dateOfUpload).toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: 'numeric',
        }),
    },
  ];

  // Actions column
  const actionsColumn: ColumnDef<DailyPricing> = {
    key: 'actions' as keyof DailyPricing,
    header: 'Actions',
    width: 'w-1/3',
    render: (row: DailyPricing) => (
      <div className="flex items-center gap-2">
        <DynamicButton
          label="View"
          onClick={() => handleView(row)}
          variant="secondary"
          size="sm"
          icon={<Eye className="h-4 w-4" />}
        />
        <DynamicButton
          label="Download"
          onClick={() => handleDownload(row)}
          variant="primary"
          size="sm"
          icon={<Download className="h-4 w-4" />}
        />
      </div>
    ),
  };

  // Table header
  const tableHeader: TableHeader = {
    title: 'Daily Pricing',
    actions: [],
  };

  // Pagination config
  const paginationConfig: PaginationConfig = {
    currentPage,
    totalItems,
    itemsPerPage,
    onPageChange: setCurrentPage,
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1); // Reset to first page
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1); // Reset to first page
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="pt-6">
            <DynamicButton
              label="Clear Filters"
              variant="secondary"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setCurrentPage(1);
              }}
              disabled={!startDate && !endDate}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <DynamicTable
        columns={columns}
        data={pricingData}
        header={tableHeader}
        actions={actionsColumn}
        pagination={paginationConfig}
        loading={isLoading}
        emptyMessage="No daily pricing records found"
        headerType="primary"
      />
    </div>
  );
};

export default UserDailyPricing;