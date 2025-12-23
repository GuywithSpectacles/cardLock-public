// src/pages/admin/AdminCardLookup.tsx
import React, { useState } from 'react';
import { Search, Plus, Pencil, Ban, PauseCircle } from 'lucide-react';
import { useCardLookup, type CardLookupResult } from '../../api/cardLookup';
import { useUpdateCardStatus, type CardStatus } from '../../api/cardStatus';
import DynamicTable from '../../components/ui/DynamicTable/DynamicTable';
import DynamicButton from '../../components/ui/DynamicTable/DynamicButton';
import CardStatusModal from '../../components/ui/CardStatusModal';
import type {
  ColumnDef,
  TableHeader,
  PaginationConfig,
} from '../../components/ui/DynamicTable/types';
import { useNavigate } from 'react-router-dom';

type SearchType = 'NUMBER' | 'UNIT' | 'DRIVERID' | 'DRIVERNAME';

const AdminCardLookup: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchType, setSearchType] = useState<SearchType>('NUMBER');
  const [searchValue, setSearchValue] = useState('');
  const [activeSearch, setActiveSearch] = useState<{
    type: SearchType;
    value: string;
  } | null>(null);
const navigate = useNavigate();
  // Status modal state
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<{
    cardNumber: string;
    currentStatus: string;
    newStatus: CardStatus;
  } | null>(null);

  const itemsPerPage = 10;

  // Fetch data only when there's an active search
  const { data, isLoading } = useCardLookup(
    activeSearch
      ? {
          page: currentPage,
          limit: itemsPerPage,
          searchType: activeSearch.type,
          searchParam: activeSearch.value,
        }
      : undefined
  );

  // Status update mutation
  const updateStatusMutation = useUpdateCardStatus();

  const cards = data?.data || [];
  const totalItems = data?.pagination?.total || 0;

  // Handle search
  const handleSearch = () => {
    if (searchValue.trim()) {
      setActiveSearch({
        type: searchType,
        value: searchValue.trim(),
      });
      setCurrentPage(1);
    }
  };

  // Handle reset
  const handleReset = () => {
    setSearchValue('');
    setActiveSearch(null);
    setCurrentPage(1);
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Handle status change request
  const handleStatusChange = (card: CardLookupResult, newStatus: CardStatus) => {
    setSelectedCard({
      cardNumber: card.cardNumber,
      currentStatus: card.status,
      newStatus,
    });
    setIsStatusModalOpen(true);
  };

  // Confirm status change
  const handleConfirmStatusChange = async () => {
    if (!selectedCard) return;

    try {
      await updateStatusMutation.mutateAsync({
        cardNumber: selectedCard.cardNumber,
        status: selectedCard.newStatus,
      });
      setIsStatusModalOpen(false);
      setSelectedCard(null);
    } catch (error) {
      // Error handled by mutation
    }
  };

  // Table columns
  const columns: ColumnDef<CardLookupResult>[] = [
    {
      key: 'cardNumber',
      header: 'Card#',
      sortable: true,
      width: 'w-[180px]',
    },
    {
      key: 'policyNumber',
      header: 'Policy#',
      sortable: true,
      width: 'w-[80px]',
    },
    {
      key: 'unit',
      header: 'Unit',
      sortable: true,
      width: 'w-[100px]',
    },
    {
      key: 'driverId',
      header: 'ID',
      sortable: true,
      width: 'w-[100px]',
    },
    {
      key: 'driverName',
      header: 'Name',
      sortable: true,
      width: 'w-[150px]',
    },
    {
      key: 'xRef',
      header: 'X-Ref',
      sortable: true,
      width: 'w-[100px]',
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      width: 'w-[100px]',
      render: (row: CardLookupResult) => (
        <span
          className={`inline-block ${
            row.status === 'ACTIVE'
              ? 'text-green-600'
              : row.status === 'HOLD'
              ? 'text-yellow-600'
              : row.status === 'INACTIVE'
              ? 'text-red-600'
              : 'text-gray-600'
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'smartFunds',
      header: 'SmartFunds',
      sortable: true,
      width: 'w-[120px]',
    },
    {
      key: 'actions' as keyof CardLookupResult,
      header: 'One Time Cash',
      width: 'w-[100px]',
      render: () => (
        <div className="flex items-center justify-center">
          <Ban className="h-5 w-5 text-gray-400" />
        </div>
      ),
    },
  ];

  // Actions column
  const actionsColumn: ColumnDef<CardLookupResult> = {
    key: 'edit' as keyof CardLookupResult,
    header: 'Status',
    width: 'w-[150px]',
    render: (row: CardLookupResult) => (
      <div className="flex items-center gap-2">
        <button
          className="p-2 rounded-full border border-gray-300 hover:bg-yellow-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => handleStatusChange(row, 'HOLD')}
          disabled={row.status === 'HOLD' || updateStatusMutation.isPending}
          title="Put on Hold"
        >
          <PauseCircle className="h-5 w-5 text-yellow-600" />
        </button>
        <button
          className="p-2 rounded-full border border-gray-300 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => handleStatusChange(row, row.status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE')}
          disabled={updateStatusMutation.isPending}
          title={row.status === 'INACTIVE' ? 'Set Active' : 'Set Inactive'}
        >
          <Ban className={`h-5 w-5 ${row.status === 'INACTIVE' ? 'text-green-600' : 'text-red-600'}`} />
        </button>
        <button
          className="p-2 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors"
          onClick={() => {navigate(`/admin/edit-card/${row.cardNumber}`);}}
          title="Edit Card"
        >
          <Pencil className="h-5 w-5 text-gray-600" />
        </button>
      </div>
    ),
  };

  // Table header
  const tableHeader: TableHeader = {
    title: 'Manage Cards',
    actions: [
      {
        label: 'Add New Card',
        onClick: () => console.log('Add new card'),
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

  return (
    <div className="space-y-4">
      {/* Search Section */}
      <div className="bg-blue-50 rounded-lg p-6 shadow-sm border border-blue-100">
        {/* Radio Buttons */}
        <div className="flex items-center gap-6 mb-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="searchType"
              value="NUMBER"
              checked={searchType === 'NUMBER'}
              onChange={(e) => setSearchType(e.target.value as SearchType)}
              className="w-4 h-4 text-primary-500 focus:ring-primary-500"
            />
            <span className="text-sm font-medium text-gray-700">Card</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="searchType"
              value="UNIT"
              checked={searchType === 'UNIT'}
              onChange={(e) => setSearchType(e.target.value as SearchType)}
              className="w-4 h-4 text-primary-500 focus:ring-primary-500"
            />
            <span className="text-sm font-medium text-gray-700">Unit</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="searchType"
              value="DRIVERID"
              checked={searchType === 'DRIVERID'}
              onChange={(e) => setSearchType(e.target.value as SearchType)}
              className="w-4 h-4 text-primary-500 focus:ring-primary-500"
            />
            <span className="text-sm font-medium text-gray-700">
              Driver ID
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="searchType"
              value="DRIVERNAME"
              checked={searchType === 'DRIVERNAME'}
              onChange={(e) => setSearchType(e.target.value as SearchType)}
              className="w-4 h-4 text-primary-500 focus:ring-primary-500"
            />
            <span className="text-sm font-medium text-gray-700">
              Driver Name
            </span>
          </label>
        </div>

        {/* Search Input */}
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
            Look Up Info:
          </span>
          <span className="text-red-500">*</span>
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type here"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <DynamicButton
            label="Search"
            onClick={handleSearch}
            variant="primary"
            icon={<Search className="h-5 w-5" />}
            disabled={!searchValue.trim()}
          />
          <DynamicButton
            label="Reset"
            onClick={handleReset}
            variant="secondary"
            disabled={!activeSearch}
          />
        </div>
      </div>

      {/* Results Table */}
      <DynamicTable
        columns={columns}
        data={cards}
        header={tableHeader}
        actions={actionsColumn}
        pagination={activeSearch ? paginationConfig : undefined}
        loading={isLoading || updateStatusMutation.isPending}
        emptyMessage={
          <div className="text-center py-12">
            {!activeSearch ? (
              <div>
                <p className="text-gray-500 text-lg mb-2">
                  Search for cards to get started
                </p>
                <p className="text-sm text-gray-400">
                  Select a search type and enter a value above
                </p>
              </div>
            ) : (
              <div>
                <p className="text-gray-500 text-lg mb-2">No cards found</p>
                <p className="text-sm text-gray-400">
                  Try adjusting your search criteria
                </p>
              </div>
            )}
          </div>
        }
        headerType="primary"
      />

      {/* Export Options */}
      {totalItems > 0 && (
        <div className="flex items-center justify-between px-6 py-4 bg-white rounded-lg border border-gray-200">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-700">
              Export Options:
            </span>
            <DynamicButton
              label="CSV"
              onClick={() => console.log('Export CSV')}
              variant="secondary"
              size="sm"
            />
            <DynamicButton
              label="Excel"
              onClick={() => console.log('Export Excel')}
              variant="secondary"
              size="sm"
            />
            <DynamicButton
              label="PDF"
              onClick={() => console.log('Export PDF')}
              variant="secondary"
              size="sm"
            />
          </div>
          <span className="text-sm text-gray-600">
            {totalItems} Results found, Displaying all results
          </span>
        </div>
      )}

      {/* Status Update Modal */}
      {selectedCard && (
        <CardStatusModal
          isOpen={isStatusModalOpen}
          onClose={() => {
            setIsStatusModalOpen(false);
            setSelectedCard(null);
          }}
          onConfirm={handleConfirmStatusChange}
          cardNumber={selectedCard.cardNumber}
          currentStatus={selectedCard.currentStatus}
          newStatus={selectedCard.newStatus}
          isLoading={updateStatusMutation.isPending}
        />
      )}
    </div>
  );
};

export default AdminCardLookup;