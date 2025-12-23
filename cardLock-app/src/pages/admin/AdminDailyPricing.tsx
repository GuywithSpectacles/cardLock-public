// src/pages/admin/AdminDailyPricing.tsx
import React, { useState } from 'react';
import { Plus, Download, Eye, Pencil, Trash2 } from 'lucide-react';
import {
  useListDailyPricing,
  useCreateDailyPricing,
  useUpdateDailyPricing,
  useDeleteDailyPricing,
  downloadDailyPricingPDF,
  viewDailyPricingPDF,
  type DailyPricing,
} from '../../api/dailyPricing';
import DynamicTable from '../../components/ui/DynamicTable/DynamicTable';
import DynamicButton from '../../components/ui/DynamicTable/DynamicButton';
import DailyPricingUploadModal from '../../components/ui/DailyPricingUploadModal';
import type { ColumnDef, TableHeader, PaginationConfig } from '../../components/ui/DynamicTable/types';
import toast from 'react-hot-toast';

const AdminDailyPricing: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'update'>('create');
  const [editingItem, setEditingItem] = useState<DailyPricing | null>(null);

  const itemsPerPage = 10;

  // Fetch data with filters
  const { data, isLoading } = useListDailyPricing({
    page: currentPage,
    limit: itemsPerPage,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    sortOrder: 'desc',
  });

  const createMutation = useCreateDailyPricing();
  const updateMutation = useUpdateDailyPricing();
  const deleteMutation = useDeleteDailyPricing();

  const pricingData = data?.data || [];
  const totalItems = data?.pagination?.total || 0;

  // Handle create/update submission
  const handleSubmit = async (file: File) => {
    try {
      if (modalMode === 'create') {
        await createMutation.mutateAsync({ file });
      } else if (editingItem) {
        await updateMutation.mutateAsync({
          id: editingItem.id,
          file,
        });
      }
      setIsModalOpen(false);
      setEditingItem(null);
    } catch (error) {
      // Error handled by mutation
      console.error('Submit error:', error);
    }
  };

  // Handle delete with confirmation
  const handleDelete = async (item: DailyPricing) => {
    if (window.confirm(`Are you sure you want to delete "${item.filename}"?`)) {
      try {
        await deleteMutation.mutateAsync(item.id);
      } catch (error) {
        console.error('Delete error:', error);
      }
    }
  };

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

  // Handle edit
  const handleEdit = (item: DailyPricing) => {
    setEditingItem(item);
    setModalMode('update');
    setIsModalOpen(true);
  };

  // Table columns
  const columns: ColumnDef<DailyPricing>[] = [
    {
      key: 'filename',
      header: 'Fuel Name',
      sortable: true,
      width: 'w-1/4',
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
    {
      key: 'createdByUser',
      header: 'Uploaded By',
      sortable: false,
      width: 'w-1/6',
      render: (row: DailyPricing) => (
        <span className="text-sm text-gray-600">
          {row.createdByUser?.businessName || row.createdByUser?.email || 'N/A'}
        </span>
      ),
    },
  ];

  // Actions column
  const actionsColumn: ColumnDef<DailyPricing> = {
    key: 'actions' as keyof DailyPricing,
    header: 'Actions',
    width: 'w-1/4',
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
          variant="secondary"
          size="sm"
          icon={<Download className="h-4 w-4" />}
        />
        <DynamicButton
          label="Edit"
          onClick={() => handleEdit(row)}
          variant="secondary"
          size="sm"
          icon={<Pencil className="h-4 w-4" />}
        />
        <DynamicButton
          label="Delete"
          onClick={() => handleDelete(row)}
          variant="secondary"
          size="sm"
          icon={<Trash2 className="h-4 w-4 text-red-500" />}
        />
      </div>
    ),
  };

  // Table header
  const tableHeader: TableHeader = {
    title: 'Daily Pricing Management',
    actions: [
      {
        label: 'Add Daily Pricing',
        onClick: () => {
          setModalMode('create');
          setEditingItem(null);
          setIsModalOpen(true);
        },
        variant: 'primary',
        icon: <Plus className="h-5 w-5" />,
      },
    ],
  };

  // Pagination config
  const paginationConfig: PaginationConfig = {
    currentPage,
    totalItems,
    itemsPerPage,
    onPageChange: setCurrentPage,
  };

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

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
        loading={isLoading || isSaving}
        emptyMessage="No daily pricing records found"
        headerType="primary"
      />

      {/* Upload Modal */}
      <DailyPricingUploadModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleSubmit}
        title={modalMode === 'create' ? 'Add Daily Pricing' : 'Update Daily Pricing'}
        isSaving={isSaving}
        mode={modalMode}
        currentFilename={editingItem?.filename}
      />
    </div>
  );
};

export default AdminDailyPricing;