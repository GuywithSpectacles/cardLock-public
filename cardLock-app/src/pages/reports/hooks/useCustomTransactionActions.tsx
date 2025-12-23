import { useState } from "react";
import type { ReportAction } from "../../user/reports/types";
import { useReportContext } from "../../../context/ReportContext";
import toast from "react-hot-toast";

export const useCustomTransactionActions = (): ReportAction[] => {
  const [isDownloading, setIsDownloading] = useState(false);

  const { runReportHandler, setIsRunMode, saveReportHandler } =
    useReportContext();
  const handleDownload = async () => {
    setIsDownloading(true);
    // Mock API call
    setTimeout(() => {
      console.log("Downloading report...");
      setIsDownloading(false);
    }, 2000);
  };

  const handleRunReport = async () => {
    setIsRunMode(true);
    if (runReportHandler) {
      runReportHandler(); // triggers TransactionReportTab’s onSubmit
    } else {
      toast.error("No runReportHandler registered.");
    }
  };
  const handleSave = async () => {
    if (saveReportHandler) {
      saveReportHandler();
    } else {
      toast.error("No saveReportHandler registered.");
    }
  };

  return [
    {
      label: "Download",
      variant: "danger" as const,
      onClick: handleDownload,
      loading: isDownloading,
      className:
        "border-2 border-[#00529E] bg-transparent text-[#00529E] hover:bg-[#00529E] hover:text-white",
    },
    {
      label: "Run Report",
      variant: "danger" as const,
      onClick: handleRunReport,
      loading: false,
      className:
        "border-2 border-[#00529E] bg-transparent text-[#00529E] hover:bg-[#00529E] hover:text-white",
    },
    {
      label: "Save",
      variant: "danger" as const,
      onClick: handleSave,
      loading: false,
      className:
        "border-2 border-[#00529E] bg-transparent text-[#00529E] hover:bg-[#00529E] hover:text-white",
    },
  ];
};
