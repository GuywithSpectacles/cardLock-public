// ReportContext.tsx - Fixed Version
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";

import type { FormData } from "../types/FormReportTypes";
import type { ScheduledReport } from "../api/savedReports";

export interface Column {
  id: string;
  name: string;
  category: string;
  selected: boolean;
  sort?: boolean;
  subtotal?: boolean;
  sortOrder?: "asc" | "desc";
}
export interface SortColumn {
  name: string;
  order: "asc" | "desc";
}
export interface SubtotalColumn {
  name: string;
}
interface ReportContextType {
  editingReport: ScheduledReport | null;
  setEditingReport: Dispatch<SetStateAction<ScheduledReport | null>>;
  clearEditingReport: () => void;
  runReport: ScheduledReport | null;
  setRunReport: Dispatch<SetStateAction<ScheduledReport | null>>;
  isRunMode: boolean;
  setIsRunMode: Dispatch<SetStateAction<boolean>>;
  getSortByString: () => string;
  registerRunHandler: (handler: (() => void) | null) => void;
  runReportHandler: (() => void) | null;
  reportSaveHandler: (handler: (() => void) | null) => void;
  saveReportHandler: (() => void) | null;
  getSubtotalColumnNames: () => string[];
  sharedFormData: FormData | null;
  setSharedFormData: Dispatch<SetStateAction<FormData | null>>;
  subtotalColumns: SubtotalColumn[];
  setSubtotalColumns: Dispatch<SetStateAction<SubtotalColumn[]>>;
  selectedColumns: Column[];
  setSelectedColumns: Dispatch<SetStateAction<Column[]>>;
  sortColumns: SortColumn[];
  setSortColumns: Dispatch<SetStateAction<SortColumn[]>>;
  getSelectedColumnNames: () => string[];
}

const ReportContext = createContext<ReportContextType | undefined>(undefined);

export const ReportProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [editingReport, setEditingReport] = useState<ScheduledReport | null>(
    null
  );

  const [runReport, setRunReport] = useState<ScheduledReport | null>(null);
  const [isRunMode, setIsRunMode] = useState<boolean>(false);
  const [runReportHandler, setRunReportHandler] = useState<(() => void) | null>(
    null
  );
  const [saveReportHandler, setSaveReportHandler] = useState<
    (() => void) | null
  >(null);

  const [sharedFormData, setSharedFormData] = useState<FormData | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<Column[]>([]);

  // Use ref to always have the latest selectedColumns value
  const selectedColumnsRef = useRef<Column[]>([]);
  // New: Separate states for sort and subtotal
  const [sortColumns, setSortColumns] = useState<SortColumn[]>([]);
  const [subtotalColumns, setSubtotalColumns] = useState<SubtotalColumn[]>([]);

  // Use refs

  const sortColumnsRef = useRef<SortColumn[]>([]);
  const subtotalColumnsRef = useRef<SubtotalColumn[]>([]);
  // Update ref whenever selectedColumns changes
  useEffect(() => {
    selectedColumnsRef.current = selectedColumns;
  }, [selectedColumns]);

  useEffect(() => {
    sortColumnsRef.current = sortColumns;
  }, [sortColumns]);

  useEffect(() => {
    subtotalColumnsRef.current = subtotalColumns;
  }, [subtotalColumns]);
  const clearEditingReport = () => {
    setEditingReport(null);
    setIsRunMode(false);
  };

  const registerRunHandler = (handler: (() => void) | null) => {
    setRunReportHandler(() => handler);
  };

  const reportSaveHandler = (handler: (() => void) | null) => {
    setSaveReportHandler(() => handler);
  };

  // Use useCallback and ref to always get the latest selected columns
  const getSelectedColumnNames = useCallback((): string[] => {
    const currentColumns = selectedColumnsRef.current;
    const selectedNames = currentColumns
      .filter((col) => col.selected)
      .map((col) => col.name);

    return selectedNames;
  }, []);
  const getSortByString = useCallback((): string => {
    const currentSortColumns = sortColumnsRef.current;
    const sortByString = currentSortColumns
      .map((col) => `${col.name}:${col.order}`)
      .join(",");
    return sortByString;
  }, []);

  // Get subtotal column names
  const getSubtotalColumnNames = useCallback((): string[] => {
    const currentSubtotalColumns = subtotalColumnsRef.current;
    return currentSubtotalColumns.map((col) => col.name);
  }, []);
  return (
    <ReportContext.Provider
      value={{
        editingReport,
        setEditingReport,
        clearEditingReport,
        isRunMode,
        setIsRunMode,
        registerRunHandler,
        runReportHandler,
        reportSaveHandler,
        saveReportHandler,
        sharedFormData,
        setSharedFormData,
        selectedColumns,
        setSelectedColumns,
        getSelectedColumnNames,
        runReport,
        getSortByString,
        sortColumns,
        setSortColumns,
        setSubtotalColumns,
        subtotalColumns,
        setRunReport,
        getSubtotalColumnNames,
      }}
    >
      {children}
    </ReportContext.Provider>
  );
};

export const useReportContext = (): ReportContextType => {
  const context = useContext(ReportContext);
  if (!context) {
    throw new Error("useReportContext must be used within a ReportProvider");
  }
  return context;
};
