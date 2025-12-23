import { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, Loader2 } from "lucide-react";
import { type DynamicTableProps } from "./types";
import DynamicButton from "./DynamicButton";
import Pagination from "./Pagination";

function DynamicTable<T extends object>({
  columns,
  data,
  header,
  pagination,
  actions,
  loading = false,
  emptyMessage = "No data available",
  className = "",
  headerType = "default",
}: DynamicTableProps<T>) {
  const [sortConfig, setSortConfig] = useState<{
    key: keyof T | null;
    direction: "asc" | "desc";
  }>({ key: null, direction: "asc" });

  // Combine columns with actions if provided
  const allColumns = useMemo(() => {
    const cols = [...columns];
    if (actions) {
      cols.push(actions);
    }
    return cols;
  }, [columns, actions]);

  // Sort data with improved type handling
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;

    return [...data].sort((a, b) => {
      const aValue = a[sortConfig.key!];
      const bValue = b[sortConfig.key!];

      // Handle different data types safely
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      // Convert to string for consistent comparison (can be customized)
      const aStr = typeof aValue === "string" ? aValue : String(aValue);
      const bStr = typeof bValue === "string" ? bValue : String(bValue);

      if (aStr < bStr) {
        return sortConfig.direction === "asc" ? -1 : 1;
      }
      if (aStr > bStr) {
        return sortConfig.direction === "asc" ? 1 : -1;
      }
      return 0;
    });
  }, [data, sortConfig]);

  const handleSort = (key: string | keyof T) => {
    // Only allow sorting by real data keys
    if (typeof key === "string") return;

    setSortConfig((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const getSortIcon = (key: string | keyof T) => {
    if (sortConfig.key !== key) {
      return <div className="w-4 h-4" />; // Placeholder for alignment
    }
    return sortConfig.direction === "asc" ? (
      <ChevronUp className="w-4 h-4" />
    ) : (
      <ChevronDown className="w-4 h-4" />
    );
  };

  return (
    <div className={`rounded-2xl ${className}`}>
      {/* Header */}
      {headerType === "default" ? (
        <div className="w-full flex justify-center items-center mb-4">
          <h2 className="text-xl font-bold">{header.title}</h2>
        </div>
      ) : (
        <div className="flex items-center justify-between px-6 py-3  bg-secondary text-muted rounded-tl-2xl border-l-[40px] border-r-9 rounded-tr-2xl border-r-[40px] border-primary-500">
          <h2 className="text-lg font-semibold">{header.title}</h2>
          {header.actions && (
            <div className="flex items-center space-x-2">
              {header.actions.map((action, index) => (
                <DynamicButton
                  key={index}
                  label={action.label}
                  onClick={action.onClick}
                  variant={action.variant}
                  icon={action.icon}
                  iconOnly={action.iconOnly}
                  disabled={action.disabled}
                  size="md"
                  className="shadow-sm"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full" role="table">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {allColumns.map((column) => (
                <th
                  key={String(column.key)}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    column.sortable ? "cursor-pointer hover:bg-gray-100" : ""
                  } ${column.width ? column.width : ""}`}
                  onClick={
                    column.sortable ? () => handleSort(column.key) : undefined
                  }
                  role="columnheader"
                  aria-sort={
                    sortConfig.key === column.key
                      ? sortConfig.direction === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <div className="flex items-center justify-between">
                    <span>{column.header}</span>
                    {column.sortable && getSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td
                  colSpan={allColumns.length}
                  className="px-6 py-12 text-center"
                >
                  <div className="flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-500 mr-2" />
                    <span className="text-gray-500">Loading...</span>
                  </div>
                </td>
              </tr>
            ) : sortedData.length === 0 ? (
              <tr>
                <td
                  colSpan={allColumns.length}
                  className="px-6 py-12 text-center text-gray-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedData.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="hover:bg-gray-50 transition-colors duration-150"
                  role="row"
                >
                  {allColumns.map((column) => (
                    <td
                      key={String(column.key)}
                      className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                      role="cell"
                    >
                      {column.render
                        ? column.render(row)
                        : String(row[column.key as keyof T] ?? "")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && <Pagination {...pagination} />}
    </div>
  );
}

export default DynamicTable;
