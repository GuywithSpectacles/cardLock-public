// SortSubtotalTab.tsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  useReportContext,
  type Column,
  type SortColumn,
  type SubtotalColumn,
} from "../../../../context/ReportContext";
import {
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DynamicButton from "../../../../components/ui/DynamicTable/DynamicButton";
import { initialReportData } from "../../data/reportColumnsData";

const SortSubtotalTab: React.FC = () => {
  const {
    selectedColumns,
    setSelectedColumns,
    setSortColumns,
    setSubtotalColumns,
  } = useReportContext();

  const [displayColumns, setDisplayColumns] = useState<Column[]>([]);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [isInitialized, setIsInitialized] = useState(false);

  // Track if we've done the initial load
  const hasInitializedRef = useRef(false);

  // Initial load: Get from selectedColumns context or initialReportData
  useEffect(() => {
    if (hasInitializedRef.current) return;

    let columnsToUse: Column[] = [];

    // Check if selectedColumns has any selected columns
    const hasSelectedColumns = selectedColumns.some((col) => col.selected);

    if (hasSelectedColumns) {
      // Use from context
      columnsToUse = selectedColumns.filter((col) => col.selected);
    } else {
      // Use from initialReportData
      columnsToUse = initialReportData.columns.filter((col) => col.selected);
    }

    setDisplayColumns(columnsToUse);

    // Initialize sort and subtotal columns
    const initialSortColumns: SortColumn[] = columnsToUse
      .filter((col) => col.sort)
      .map((col) => ({
        name: col.name,
        order: col.sortOrder || "asc",
      }));

    const initialSubtotalColumns: SubtotalColumn[] = columnsToUse
      .filter((col) => col.subtotal)
      .map((col) => ({
        name: col.name,
      }));

    setSortColumns(initialSortColumns);
    setSubtotalColumns(initialSubtotalColumns);

    hasInitializedRef.current = true;
    setIsInitialized(true);
  }, []); // Run only once on mount

  // After initialization, sync with selectedColumns from context
  useEffect(() => {
    if (!isInitialized) return;

    const selectedColumnsData = selectedColumns.filter((col) => col.selected);

    // Only update if there are selected columns in context
    if (selectedColumnsData.length > 0) {
      setDisplayColumns(selectedColumnsData);
    }
  }, [selectedColumns, isInitialized]);

  // Sync sortColumns and subtotalColumns whenever displayColumns changes
  useEffect(() => {
    if (!isInitialized) return;

    // Update sortColumns
    const newSortColumns: SortColumn[] = displayColumns
      .filter((col) => col.sort)
      .map((col) => ({
        name: col.name,
        order: col.sortOrder || "asc",
      }));
    setSortColumns(newSortColumns);

    // Update subtotalColumns
    const newSubtotalColumns: SubtotalColumn[] = displayColumns
      .filter((col) => col.subtotal)
      .map((col) => ({
        name: col.name,
      }));
    setSubtotalColumns(newSubtotalColumns);
  }, [displayColumns, isInitialized, setSortColumns, setSubtotalColumns]);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalPages = Math.ceil(displayColumns.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = displayColumns.slice(startIndex, endIndex);

  // Count checked sort checkboxes
  const sortCheckedCount = useMemo(() => {
    return displayColumns.filter((col) => col.sort).length;
  }, [displayColumns]);

  // Count checked subtotal checkboxes
  const subtotalCheckedCount = useMemo(() => {
    return displayColumns.filter((col) => col.subtotal).length;
  }, [displayColumns]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage, "...", totalPages);
      }
    }
    return pages;
  };

  const toggleRowSelection = (id: string) => {
    if (selectedRows.has(id)) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set([id]));
    }
  };

  const moveRow = (direction: "up" | "down" | "top" | "bottom") => {
    if (selectedRows.size === 0) return;

    const lastSelectedId = Array.from(selectedRows).slice(-1)[0];
    const index = displayColumns.findIndex((c) => c.id === lastSelectedId);
    if (index === -1) return;

    const updatedDisplay = [...displayColumns];
    const [row] = updatedDisplay.splice(index, 1);

    switch (direction) {
      case "up":
        if (index === 0) return;
        updatedDisplay.splice(index - 1, 0, row);
        break;
      case "down":
        if (index === updatedDisplay.length) return;
        updatedDisplay.splice(index + 1, 0, row);
        break;
      case "top":
        updatedDisplay.unshift(row);
        break;
      case "bottom":
        updatedDisplay.push(row);
        break;
    }

    setDisplayColumns(updatedDisplay);

    const unselectedColumns = selectedColumns.filter((col) => !col.selected);
    const fullUpdatedColumns = [...updatedDisplay, ...unselectedColumns];

    setSelectedColumns(fullUpdatedColumns);
  };

  const updateColumnProperty = (
    colId: string,
    property: "sort" | "subtotal",
    value: boolean
  ) => {
    // Check limit for sort checkboxes (max 5)
    if (property === "sort" && value && sortCheckedCount >= 5) {
      alert("Maximum 5 columns can be selected for sorting");
      return;
    }

    // Update display columns
    const updatedDisplay = displayColumns.map((c) =>
      c.id === colId
        ? {
            ...c,
            [property]: value,
            // Set default sortOrder to 'asc' when sort is enabled
            ...(property === "sort" &&
              value && { sortOrder: c.sortOrder || "asc" }),
          }
        : c
    );
    setDisplayColumns(updatedDisplay);

    // Update ALL columns in context
    const updatedAll = selectedColumns.map((c) =>
      c.id === colId
        ? {
            ...c,
            [property]: value,
            ...(property === "sort" &&
              value && { sortOrder: c.sortOrder || "asc" }),
          }
        : c
    );
    setSelectedColumns(updatedAll);
  };

  const toggleSortOrder = (colId: string) => {
    const updatedDisplay = displayColumns.map((c) =>
      c.id === colId && c.sort
        ? {
            ...c,
            sortOrder:
              c.sortOrder === "asc" ? "desc" : ("asc" as "asc" | "desc"),
          }
        : c
    );
    setDisplayColumns(updatedDisplay);

    const updatedAll = selectedColumns.map((c) =>
      c.id === colId && c.sort
        ? {
            ...c,
            sortOrder:
              c.sortOrder === "asc" ? "desc" : ("asc" as "asc" | "desc"),
          }
        : c
    );
    setSelectedColumns(updatedAll);
  };

  // Debug logs

  // Show loading state while initializing
  if (!isInitialized) {
    return (
      <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-center">
            <p className="text-gray-500">Loading columns...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
      <div className="bg-white rounded-lg shadow-md p-6">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center justify-center flex-col">
            <h2 className="text-2xl font-semibold font-inter text-gray-900">
              Modify Sort/Subtotal
            </h2>
            <p className="text-inter text-lg mt-1">
              <span className="text-red-500">Notes: </span>Subtotal must be
              first columns
            </p>
            <div className="flex gap-4 mt-2 text-sm">
              <span className="text-blue-600">Sort: {sortCheckedCount}/5</span>
              <span className="text-green-600">
                Subtotal: {subtotalCheckedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Table with controls */}
        <div className="flex gap-4">
          {/* Table */}
          <div className="flex-1 overflow-hidden">
            <table className="min-w-full border-collapse">
              <thead className="bg-[#DEEDFC]">
                <tr>
                  <th className="py-2 px-4 text-left text-sm font-semibold text-gray-700 border border-[#00529E]">
                    Column
                  </th>
                  <th className="py-2 px-4 text-left text-sm font-semibold text-gray-700 border border-[#00529E]">
                    Sort
                  </th>
                  <th className="py-2 px-4 text-left text-sm font-semibold text-gray-700 border border-[#00529E]">
                    Sort Order
                  </th>
                  <th className="py-2 px-4 text-left text-sm font-semibold text-gray-700 border border-[#00529E]">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((col: Column) => {
                  const isSelected = selectedRows.has(col.id);
                  return (
                    <tr
                      key={col.id}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-blue-100 border-l-4 border-blue-500"
                          : "hover:bg-gray-50"
                      }`}
                      onClick={() => toggleRowSelection(col.id)}
                    >
                      <td className="py-2 px-4 text-sm text-gray-900">
                        {col.name}
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="checkbox"
                          className="accent-blue-600 cursor-pointer"
                          checked={col.sort ?? false}
                          disabled={!col.sort && sortCheckedCount >= 5}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateColumnProperty(
                              col.id,
                              "sort",
                              e.target.checked
                            );
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td className="py-2 px-4">
                        {col.sort && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSortOrder(col.id);
                            }}
                            className="px-3 py-1 text-xs font-medium rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                          >
                            {col.sortOrder === "asc" ? "↑ ASC" : "↓ DESC"}
                          </button>
                        )}
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="checkbox"
                          className="accent-green-600 cursor-pointer"
                          checked={col.subtotal ?? false}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateColumnProperty(
                              col.id,
                              "subtotal",
                              e.target.checked
                            );
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-center gap-2 mt-4">
              <div className="flex justify-end w-full">
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className="p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={20} />
                </button>
                {getPageNumbers().map((page, index) => (
                  <button
                    key={index}
                    onClick={() =>
                      typeof page === "number" && setCurrentPage(page)
                    }
                    disabled={page === "..."}
                    className={`min-w-[32px] h-8 rounded ${
                      page === currentPage
                        ? "text-[#00529E]"
                        : page === "..."
                          ? "cursor-default text-gray-400"
                          : "hover:bg-gray-100"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={currentPage === totalPages}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex flex-col gap-3">
            <DynamicButton
              label="Move to Top"
              onClick={() => moveRow("top")}
              variant="secondary"
              icon={<ChevronsUp size={18} />}
              className="hover:!bg-blue-50"
            />
            <DynamicButton
              label="Move Up"
              onClick={() => moveRow("up")}
              variant="secondary"
              icon={<ArrowUp size={18} />}
              className="hover:!bg-blue-50"
            />
            <DynamicButton
              label="Move Down"
              onClick={() => moveRow("down")}
              variant="secondary"
              icon={<ArrowDown size={18} />}
              className="hover:!bg-blue-50"
            />
            <DynamicButton
              label="Move to Bottom"
              onClick={() => moveRow("bottom")}
              variant="secondary"
              icon={<ChevronsDown size={18} />}
              className="hover:!bg-blue-50"
            />
          </div>
        </div>

        {/* Debug Display */}
      </div>
    </div>
  );
};

export default SortSubtotalTab;
