import React, { useState, useMemo } from "react";
import { Copy, Settings, Trash2, Edit, Play } from "lucide-react";
import toast from "react-hot-toast";

import type {
  ColumnDef,
  PaginationConfig,
  TableHeader,
} from "../../../../components/ui/DynamicTable/types";
import DynamicTable from "../../../../components/ui/DynamicTable/DynamicTable";
import { useReportContext } from "../../../../context/ReportContext";

// Replace with your actual auth context
import { useAuth } from "../../../../context/AuthContext";
import {
  useDeleteSchedule,
  useGetSchedules,
  type ScheduledReport,
} from "../../../../api/savedReports";
export type ReportType = "scheduled" | "one-time";
export type ExportFormat = "csv" | "pdf" | "xlsx" | string;
export type YesNo = "yes" | "no";

export interface SavedReport {
  reportName?: string;
  exportFormat?: string;

  dateRange?: {
    startDate?: string;
    endDate?: string;
  };

  reportType?: string;

  user?: {
    email?: string;
    name?: string;
    id?: string;
  };

  matchBy?: {
    cardHolder?: { cardHolderList?: string };
    cardNumber?: { cardNumberList?: string };
    unit?: { unitList?: string };
    driverId?: { driverIdList?: string };

    odometer?: {
      odometerMin?: string;
      odometerMax?: string;
    };

    subFleet?: { subFleetList?: string };
    purchaseItems?: { purchaseItemsList?: string };
    otherInfo?: { otherInfoList?: string };

    location?: { locationId?: string };
    chain?: { chainId?: string };

    city?: {
      cityList?: string;
      cityExactMatch?: boolean;
    };

    stateProvince?: { stateProvinceList?: string };

    country?: { countrySelection?: string };

    contract?: { contract?: string };

    invoiceNumber?: {
      invoiceNumberList?: string;
      invoiceExactMatch?: boolean;
    };

    arNumber?: { arNumber?: string };

    funding?: { fundingType?: string };
  };

  schedule?: {
    enabled?: boolean;
    type?: string;
    selectedScheduleType?: string;
    includeEmail?: string;
    emailAddress?: string;

    daily?: { dailyTime?: string };
    weekly?: { weeklyDay?: string };
    biweekly?: { biweeklyDay?: string };
    monthly?: { monthly?: string };

    quarterly?: {
      quarterlyMonth?: string;
      quarterlyDay?: string;
    };

    yearly?: {
      yearlyMonth?: string;
      yearlyDay?: string;
    };

    frequency?: {
      daily?: { time?: string };
      weekly?: { dayOfWeek?: string };
      biweekly?: { dayOfWeek?: string };
      monthly?: { day?: string };
      quarterly?: { month?: string; day?: string };
      yearly?: { month?: string; day?: string };
    };
  };

  displayFeatures?: {
    showEntireCardNumber?: boolean;
    showOnlyNegativeAmounts?: boolean;
    currency?: string;
  };

  [key: string]: unknown;
}
// src/types/ScheduledReport.ts
// export interface ScheduledReport {
//   id: string;
//   userId: string;
//   reportName: string;
//   scheduleEnabled: boolean;
//   frequency: "daily" | "weekly" | "monthly" | "quarterly" | "yearly" | string;
//   cronExpression: string;
//   timezone: string;
//   weeklyDays: string[] | null;
//   monthlyDay: number | null;
//   quarterlyStartMonth: number | null;
//   quarterlyStartDay: number | null;
//   yearlyMonth: number | null;
//   yearlyDay: number | null;
//   emailAddress: string;
//   filters: Record<string, unknown>;
//   columns: string[];
//   status: "active" | "inactive" | string;
//   lastRunAt: string | null;
//   nextRunAt: string | null;
//   lastSuccessAt: string | null;
//   lastErrorMessage: string | null;
//   runCount: number;
//   lastReportS3Key: string | null;
//   lastReportS3Url: string | null;
//   createdAt: string;
//   updatedAt: string;
// }

// ---------------------------------------------------------------------
//  Skeleton Row Component
// ---------------------------------------------------------------------
const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-4 py-3">
      <div className="h-4 bg-gray-200 rounded w-48"></div>
    </td>
    <td className="px-4 py-3">
      <div className="h-4 bg-gray-200 rounded w-32"></div>
    </td>
    <td className="px-4 py-3">
      <div className="h-4 bg-gray-200 rounded w-16"></div>
    </td>
    <td className="px-4 py-3">
      <div className="h-4 bg-gray-200 rounded w-24"></div>
    </td>
    <td className="px-4 py-3">
      <div className="flex gap-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="w-8 h-8 bg-gray-200 rounded-full"></div>
        ))}
      </div>
    </td>
  </tr>
);

// ---------------------------------------------------------------------
//  Table Row Type
// ---------------------------------------------------------------------
interface TableRow {
  id: string;
  reportName: string;
  submitter: string;
  scheduleEnabled: boolean;
  frequency: string;
}

// ---------------------------------------------------------------------
//  Main Component
// ---------------------------------------------------------------------
const SavedReportsTab: React.FC<{ onTabChange?: (tabKey: string) => void }> = ({
  onTabChange,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { setEditingReport, setRunReport } = useReportContext();
  const { user } = useAuth?.() ?? {};

  // -----------------------------------------------------------------
  //  Delete Schedule Report
  // -----------------------------------------------------------------
  const deleteScheduleMutation = useDeleteSchedule();

  // -----------------------------------------------------------------
  //  1. FETCH SCHEDULED REPORTS
  // -----------------------------------------------------------------
  const { data: apiData, isLoading, error, refetch } = useGetSchedules();

  // -----------------------------------------------------------------
  //  2. TRANSFORM API DATA → TableRow[]
  // -----------------------------------------------------------------
  const tableRows: TableRow[] = useMemo(() => {
    if (!apiData?.data) return [];

    return apiData.data.map((r) => ({
      id: r.id,
      reportName: r.reportName ?? "Untitled Report",
      submitter: user?.email ?? "Me",
      scheduleEnabled: Boolean(r.scheduleEnabled),
      frequency: r.frequency
        ? r.frequency.charAt(0).toUpperCase() + r.frequency.slice(1)
        : "N/A", // fallback value
    }));
  }, [apiData?.data, user?.email]);
  const totalItems = tableRows.length;
  const paginatedData = tableRows.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // -----------------------------------------------------------------
  //  3. ACTION HANDLERS
  // -----------------------------------------------------------------
  const handleRun = (row: TableRow) => {
    const fullReport = apiData?.data.find((r) => r.id === row.id);
    if (!fullReport) return;
    setRunReport(fullReport);

    toast.success(`Running: ${row.reportName}`);
    onTabChange?.("transaction-report");
  };

  const handleEdit = (row: TableRow) => {
    const fullReport = apiData?.data.find((r) => r.id === row.id);
    if (!fullReport) return;

    setEditingReport(fullReport as ScheduledReport);

    toast.success(`Editing: ${row.reportName}`);
    onTabChange?.("transaction-report");
  };

  const handleCopy = (row: TableRow) =>
    toast.success(`Copied: ${row.reportName}`);
  const handleUpdateDefault = (row: TableRow) =>
    toast.success(`Updated default: ${row.reportName}`);
  const handleDelete = (row: TableRow) => {
    if (
      window.confirm(`Are you sure you want to delete "${row.reportName}"?`)
    ) {
      deleteScheduleMutation.mutate(row.id, {
        onSuccess: () => {
          toast.success(`Deleted: ${row.reportName}`);
        },
        onError: (error: unknown) => {
          // Safely extract message
          const message =
            error instanceof Error
              ? error.message
              : "Failed to delete schedule";
          toast.error(message);
        },
      });
    }
  };

  // -----------------------------------------------------------------
  //  4. TABLE COLUMNS
  // -----------------------------------------------------------------
  const columns: ColumnDef<TableRow>[] = [
    {
      key: "reportName",
      header: "Report Name",
      sortable: true,
      width: "w-1/5",
      render: (row: TableRow) => row.reportName,
    },
    {
      key: "submitter",
      header: "Submitted by",
      sortable: true,
      width: "w-1/6",
      render: (row: TableRow) => row.submitter,
    },
    {
      key: "scheduleEnabled",
      header: "Schedule Report",
      sortable: true,
      width: "w-1/6",
      render: (row: TableRow) => (
        <span
          className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
            row.scheduleEnabled
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {row.scheduleEnabled ? "Yes" : "No"}
        </span>
      ),
    },
    {
      key: "frequency",
      header: "Frequency",
      sortable: true,
      width: "w-1/6",
      render: (row: TableRow) => (
        <span className="capitalize">{row.frequency}</span>
      ),
    },
  ];

  const actionsColumn: ColumnDef<TableRow> = {
    key: "actions",
    header: "Actions",
    width: "w-1/4",
    render: (row: TableRow) => (
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => handleRun(row)}
          className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
          title="Run"
        >
          <Play className="h-4 w-4" />
        </button>
        {/* <button
          onClick={() => handleRun(row)}
          className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
          title="Run"
        >
          <Play className="h-4 w-4" />
        </button> */}
        <button
          onClick={() => handleEdit(row)}
          className="p-2 text-gray-600 hover:bg-gray-50 rounded-full transition-colors"
          title="Edit"
        >
          <Edit className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleCopy(row)}
          className="p-2 text-gray-600 hover:bg-gray-50 rounded-full transition-colors"
          title="Copy"
        >
          <Copy className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleUpdateDefault(row)}
          className="p-2 text-gray-600 hover:bg-gray-50 rounded-full transition-colors"
          title="Update Default"
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          onClick={() => handleDelete(row)}
          className="p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors"
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    ),
  };

  const tableHeader: TableHeader = {
    title: "Scheduled Transaction Reports",
  };

  const paginationConfig: PaginationConfig = {
    currentPage,
    totalItems,
    itemsPerPage,
    onPageChange: setCurrentPage,
  };

  // -----------------------------------------------------------------
  //  5. RENDER STATES
  // -----------------------------------------------------------------

  // LOADING STATE
  if (isLoading) {
    return (
      <div className="p-6">
        <DynamicTable
          columns={columns}
          data={[]}
          header={tableHeader}
          actions={actionsColumn}
          pagination={paginationConfig}
          loading={true}
          emptyMessage=""
          headerType="default"
          // Custom loading override
          loadingRows={Array(itemsPerPage)
            .fill(null)
            .map((_, i) => (
              <SkeletonRow key={i} />
            ))}
        />
      </div>
    );
  }

  // ERROR STATE
  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
          <p className="font-medium">Failed to load scheduled reports</p>
          <p className="text-sm mt-1">{(error as Error).message}</p>
        </div>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
        >
          Retry
        </button>
      </div>
    );
  }

  // EMPTY STATE
  if (totalItems === 0) {
    return (
      <div className="p-6">
        <DynamicTable
          columns={columns}
          data={[]}
          header={tableHeader}
          actions={actionsColumn}
          pagination={paginationConfig}
          loading={false}
          emptyMessage={
            <div className="text-center py-12">
              <div className="bg-gray-200 border-2 border-dashed rounded-xl w-16 h-16 mx-auto mb-4" />
              <p className="text-gray-600 font-medium">
                No scheduled reports found
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Create your first scheduled report to get started.
              </p>
            </div>
          }
          headerType="default"
        />
      </div>
    );
  }

  // SUCCESS STATE
  return (
    <div className="p-6">
      <DynamicTable
        columns={columns}
        data={paginatedData}
        header={tableHeader}
        actions={actionsColumn}
        pagination={paginationConfig}
        loading={false}
        emptyMessage="No scheduled reports found"
        headerType="default"
      />
    </div>
  );
};

export default SavedReportsTab;
