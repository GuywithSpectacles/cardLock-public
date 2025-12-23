import type { ReportAction } from "../../user/reports/types";

export const useInclusiveCanadianFuelActions = (): ReportAction[] => {
  // const [isDownloading, setIsDownloading] = useState(false);

  // const handleDownload = async () => {
  //   setIsDownloading(true);
  //   // Mock API call
  //   setTimeout(() => {
  //     console.log("Downloading report...");
  //     setIsDownloading(false);
  //   }, 2000);
  // };

  return [
    // {
    //   label: "Download",
    //   variant: "danger" as const,
    //   onClick: handleDownload,
    //   loading: isDownloading,
    //   className:
    //     "border-2 border-[#00529E] bg-transparent text-[#00529E] hover:bg-[#00529E] hover:text-white",
    // },
  ];
};
