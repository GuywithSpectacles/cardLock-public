// ============== TYPES (externalReportTypes.ts) ==============

export interface ExternalReportRecord {
  id: string;
  userId: string;
  reportName: string;
  scheduleEnabled: boolean;
  frequency: string | null;
  cronExpression: string;
  timezone: string;
  weeklyDays: string[] | null;
  monthlyDay: number | null;
  quarterlyStartMonth: number | null;
  quarterlyStartDay: number | null;
  yearlyMonth: number | null;
  yearlyDay: number | null;
  emailAddress: string | null;
  filters: Record<string, unknown>;
  columns: string[];
  sortBy: string | null;
  reportType: string;
  viewFormat: "CSV" | "PDF";
  status: "completed" | "pending" | "failed";
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastSuccessAt: string | null;
  lastErrorMessage: string | null;
  runCount: number;
  lastReportS3Key: string | null;
  lastReportS3Url: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalReportHistoryResponse {
  success: boolean;
  data: ExternalReportRecord[];
  count: number;
}

export interface ExternalReportImmediateParams {
  startDate: string;
  endDate: string;
  viewFormat: "CSV" | "PDF";
}

// ============== UPDATED COMPONENT (ExternalReportForm.tsx) ==============

import React, { useState } from "react";
import { Play, Download, RefreshCw } from "lucide-react";
import { type FormErrors } from "../../../constants/fixCardReport";

import DynamicButton from "../../../components/ui/DynamicTable/DynamicButton";
import toast from "react-hot-toast";

import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../../../api/api";
import { type FixedCardImmediateResponse } from "../utils/generateFixedCardCsv";
import {
  FORM_SECTIONS,
  type ExternalReport,
} from "../../../constants/externalReports";
import DynamicInput from "../../../components/ui/DynamicInput";
import { VIEW_FORMAT_OPTIONS } from "../../../constants/provinceStatusFields";

const ExternalReportForm: React.FC = () => {
  const [formData, setFormData] = useState<ExternalReport>({
    startDate: "",
    endDate: "",
    viewFormat: VIEW_FORMAT_OPTIONS[0].value as "CSV" | "PDF",
  });

  const [errors, setErrors] = useState<FormErrors>({});

  // Fetch external reports history using useQuery (auto-fetches on mount)
  const {
    data: reportsHistory,
    isLoading: isLoadingHistory,
    refetch: refetchHistory,
  } = useQuery<ExternalReportHistoryResponse>({
    queryKey: ["external-reports-history"],
    queryFn: async () => {
      const { data } = await api.get<ExternalReportHistoryResponse>(
        "/reports/external-report/history"
      );
      return data;
    },
  });

  // Immediate report mutation
  const immediateMutation = useMutation<
    FixedCardImmediateResponse,
    Error,
    ExternalReportImmediateParams
  >({
    mutationFn: async (params) => {
      const { data } = await api.get<FixedCardImmediateResponse>(
        "/reports/external-report",
        { params }
      );
      return data;
    },
    onSuccess: () => {
      toast.success("External report generated successfully!");
      setFormData({
        startDate: "",
        endDate: "",
        viewFormat: VIEW_FORMAT_OPTIONS[0].value as "CSV" | "PDF",
      });
      // Refetch history after successful report generation
      refetchHistory();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diffMs = end.getTime() - start.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      if (diffDays > 30) {
        newErrors.endDate = "The date range cannot exceed 29 days.";
      } else if (diffDays < 0) {
        newErrors.endDate = "End Date cannot be before Start Date.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const params: ExternalReportImmediateParams = {
      startDate: formData.startDate,
      endDate: formData.endDate,
      viewFormat: formData.viewFormat,
    };

    immediateMutation.mutate(params);
  };

  const handleDownload = (url: string | null, reportName: string) => {
    if (!url) {
      toast.error("Download URL not available");
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = reportName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className=" mx-auto">
        <div className="bg-blue-100 text-center py-4 rounded-t-lg">
          <h1 className="text-lg font-semibold text-gray-700">
            External Reports
          </h1>
        </div>
        <div className="bg-white rounded-b-lg shadow-md">
          <div className="p-6 space-y-6">
            {FORM_SECTIONS.map((section, sectionIndex) => (
              <div
                key={sectionIndex}
                className="border border-gray-300 rounded-lg p-6"
              >
                {section.title && (
                  <h2 className="text-sm font-medium text-gray-700 mb-4">
                    {section.title}
                  </h2>
                )}

                <div className="space-y-4">
                  {section.fields.map((field, fieldIndex) => (
                    <div key={fieldIndex}>
                      <DynamicInput
                        label={field.label}
                        type={field.type}
                        name={field.name}
                        value={
                          formData[field.name as keyof ExternalReport] || ""
                        }
                        onChange={(e) => {
                          const value =
                            typeof e === "object" && e !== null && "target" in e
                              ? (
                                  e as React.ChangeEvent<
                                    | HTMLInputElement
                                    | HTMLSelectElement
                                    | HTMLTextAreaElement
                                  >
                                ).target.value
                              : (e as string | number | Date);
                          setFormData({ ...formData, [field.name]: value });
                        }}
                        error={errors[field.name]}
                        options={field.options}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center pt-4">
          <DynamicButton
            label={immediateMutation.isPending ? "Generating..." : "Submit"}
            onClick={handleSubmit}
            variant="primary"
            icon={<Play size={14} />}
            size="md"
            className="!text-white rounded-full"
            disabled={immediateMutation.isPending}
          />
        </div>

        {/* Report History Section */}
        <div className="mt-8 bg-white rounded-lg shadow-md">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold text-gray-700">
              Report History
            </h2>
            <button
              onClick={() => refetchHistory()}
              disabled={isLoadingHistory}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
            >
              <RefreshCw
                size={16}
                className={isLoadingHistory ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="p-4">
            {isLoadingHistory ? (
              <div className="text-center py-8 text-gray-500">
                Loading report history...
              </div>
            ) : reportsHistory?.data && reportsHistory.data.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left p-3 font-medium">Report Name</th>
                      <th className="text-left p-3 font-medium">Status</th>
                      <th className="text-left p-3 font-medium">Last Run</th>
                      <th className="text-left p-3 font-medium">Format</th>
                      <th className="text-left p-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportsHistory.data.map((report) => (
                      <tr key={report.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">{report.reportName}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              report.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : report.status === "pending"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {report.status}
                          </span>
                        </td>
                        <td className="p-3">{formatDate(report.lastRunAt)}</td>
                        <td className="p-3">{report.viewFormat}</td>
                        <td className="p-3">
                          {report.lastReportS3Url && (
                            <button
                              onClick={() =>
                                handleDownload(
                                  report.lastReportS3Url,
                                  report.reportName
                                )
                              }
                              className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
                            >
                              <Download size={14} />
                              Download
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No report history found
              </div>
            )}
          </div>

          {reportsHistory?.count !== undefined && (
            <div className="px-4 pb-4 text-sm text-gray-500">
              Total Reports: {reportsHistory.count}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExternalReportForm;
