import React, { useState } from "react";
import DynamicTable from "../../../components/ui/DynamicTable/DynamicTable";
import {
  useGetScheduledReports,
  type ScheduledReport,
} from "../../../api/savedReports";
import { Download } from "lucide-react";
import type {
  PaginationConfig,
} from "../../../components/ui/DynamicTable/types";

const ScheduleReport: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { data: schedules, isLoading } = useGetScheduledReports(currentPage, itemsPerPage);

  const columns = [
    {
      key: "reportName",
      header: "Name",
      sortable: true,
      width: "w-1/6",
    },
    {
      key: "scheduleEnabled",
      header: "Description",
      sortable: true,
      width: "w-1/4",
      render: (row: ScheduledReport) =>
        row?.scheduleEnabled ? "Scheduled" : "Unscheduled",
    },
    {
      key: "lastRunAt",
      header: "Start Date",
      sortable: true,
      width: "w-1/6",
      render: (row: ScheduledReport) =>
        row.lastRunAt
          ? new Date(row.lastRunAt).toLocaleDateString("en-US", {
              month: "2-digit",
              day: "2-digit",
              year: "2-digit",
            })
          : null,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      width: "w-1/6",
    },
    {
      key: "businessName",
      header: "Submitter",
      sortable: true,
      width: "w-1/6",
    },
    {
      key: "lastReportS3Url",
      header: "Download",
      sortable: true,
      width: "w-1/6",
      render: (row: ScheduledReport) =>
        row.lastReportS3Url ? (
          <a
            href={row.lastReportS3Url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
          >
            <Download size={14} />
            Download
          </a>
        ) : (
          "N/A"
        ),
    },
  ];
  console.log("Scheduled Reports:", schedules);

  const paginationConfig: PaginationConfig = {
    currentPage,
    totalItems: schedules?.totalCount || 0,
    itemsPerPage,
    onPageChange: (page: number) => setCurrentPage(page),
  };

  const tableHeader = {
    title: "Scheduled Reports",
  };

  return (
    <DynamicTable
      columns={columns}
      data={schedules?.data || []}
      header={tableHeader}
      pagination={paginationConfig}
      loading={isLoading}
      emptyMessage="No Clients found"
      headerType="primary"
    />
  );
};

export default ScheduleReport;
