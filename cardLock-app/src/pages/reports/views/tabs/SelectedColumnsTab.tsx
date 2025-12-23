import React, { useState, useMemo, useEffect } from "react";
import { Plus, Trash2, Save } from "lucide-react";
import DynamicButton from "../../../../components/ui/DynamicTable/DynamicButton";
import { Checkbox } from "../../../../components/ui/CheckBox";
import { initialReportData } from "../../data/reportColumnsData";
import {
  useReportContext,
  type Column,
} from "../../../../context/ReportContext";

interface ReportData {
  reportId: string;
  reportName: string;
  columns: Column[];
}

const SelectedColumnsTab: React.FC = () => {
  const {
    selectedColumns,
    setSelectedColumns,
    sharedFormData,
    editingReport,
    setEditingReport,
  } = useReportContext();

  // Initialize columns from context or from initial data
  const [reportData, setReportData] = useState<ReportData>(() => {
    if (selectedColumns.length > 0) {
      return {
        ...initialReportData,
        columns: selectedColumns,
      };
    }
    return initialReportData;
  });

  const [tempSelections, setTempSelections] = useState<Set<string>>(new Set());

  // Sync columns with context whenever they change
  useEffect(() => {
    if (editingReport) return;
    setSelectedColumns(reportData.columns);
  }, [reportData.columns, setSelectedColumns]);

  // Load columns from context when component mounts
  useEffect(() => {
    if (editingReport) return;
    if (selectedColumns.length > 0) {
      setReportData((prev) => ({
        ...prev,
        columns: selectedColumns,
      }));
    }
  }, []);
  useEffect(() => {
    if (!editingReport) return;
    const selected = reportData.columns.filter((col) => col.selected);
    setSelectedColumns(selected);

    // Update editingReport if it exists
    if (editingReport) {
      setEditingReport({
        ...editingReport,
        columns: selected.map((col) => col.name),
      });
    }
  }, [reportData.columns, setSelectedColumns]);
  // Get unique categories
  const categories = useMemo(() => {
    return Array.from(new Set(reportData.columns.map((col) => col.category)));
  }, [reportData.columns]);

  // Group columns by category
  const columnsByCategory = useMemo(() => {
    return categories.reduce(
      (acc, category) => {
        acc[category] = reportData.columns.filter(
          (col) => col.category === category
        );
        return acc;
      },
      {} as Record<string, Column[]>
    );
  }, [categories, reportData.columns]);

  // Get all selected columns
  const selectedColumnsData = useMemo(() => {
    return reportData.columns.filter((col) => col.selected);
  }, [reportData.columns]);

  // Toggle temporary selection for a column
  const toggleTempSelection = (columnId: string) => {
    const newSelections = new Set(tempSelections);
    if (newSelections.has(columnId)) {
      newSelections.delete(columnId);
    } else {
      newSelections.add(columnId);
    }
    setTempSelections(newSelections);
  };

  // Add selected columns from temp selections
  const addColumns = (category: string) => {
    const updatedColumns = reportData.columns.map((col) => {
      if (col.category === category && tempSelections.has(col.id)) {
        return { ...col, selected: true };
      }
      return col;
    });

    setReportData({ ...reportData, columns: updatedColumns });

    // Clear temp selections for this category
    const newTempSelections = new Set(tempSelections);
    columnsByCategory[category].forEach((col) => {
      if (tempSelections.has(col.id)) {
        newTempSelections.delete(col.id);
      }
    });
    setTempSelections(newTempSelections);
  };

  // Add all unselected columns from a category
  const addAllColumns = (category: string) => {
    const updatedColumns = reportData.columns.map((col) => {
      if (col.category === category && !col.selected) {
        return { ...col, selected: true };
      }
      return col;
    });

    setReportData({ ...reportData, columns: updatedColumns });

    // Clear temp selections for this category
    const newTempSelections = new Set(tempSelections);
    columnsByCategory[category].forEach((col) => {
      newTempSelections.delete(col.id);
    });
    setTempSelections(newTempSelections);
  };

  // Remove a column from selected
  const removeColumn = (columnId: string) => {
    const updatedColumns = reportData.columns.map((col) => {
      if (col.id === columnId) {
        return { ...col, selected: false };
      }
      return col;
    });

    setReportData({ ...reportData, columns: updatedColumns });
  };

  // Remove all selected columns
  const removeAllColumns = () => {
    const updatedColumns = reportData.columns.map((col) => ({
      ...col,
      selected: false,
    }));

    setReportData({ ...reportData, columns: updatedColumns });
  };

  // Save report configuration
  const handleSave = () => {
    // Clear any temporary selections
    setTempSelections(new Set());

    alert("Column configuration saved successfully!");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                {sharedFormData?.reportName || reportData.reportName}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Report ID: {reportData.reportId}
              </p>
              <p className="text-sm text-blue-600 mt-1">
                {selectedColumnsData.length} columns selected for report
                execution
              </p>
            </div>
            <DynamicButton
              label="Save Columns"
              onClick={handleSave}
              variant="primary"
              icon={<Save size={18} />}
              size="lg"
            />
          </div>
        </div>

        {/* Category Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {categories.map((category) => {
            const columns = columnsByCategory[category];
            const unselectedColumns = columns.filter((col) => !col.selected);
            const hasUnselected = unselectedColumns.length > 0;
            const hasTempSelections = unselectedColumns.some((col) =>
              tempSelections.has(col.id)
            );

            return (
              <div key={category} className="bg-white rounded-lg shadow-sm">
                <div className="border-b border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {category}
                    </h2>
                    <div className="flex gap-2">
                      <DynamicButton
                        label="Add"
                        onClick={() => addColumns(category)}
                        variant="secondary"
                        icon={<Plus size={16} />}
                        disabled={!hasTempSelections}
                        size="md"
                        className="!text-[#00529E] !border-[#00529E] hover:!bg-[#004d96] hover:!text-white rounded-full"
                      />
                      <DynamicButton
                        label="Add All"
                        onClick={() => addAllColumns(category)}
                        variant="secondary"
                        icon={<Plus size={16} />}
                        disabled={!hasUnselected}
                        size="md"
                        className="!text-[#00529E] !border-[#00529E] hover:!bg-[#004d96] hover:!text-white rounded-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-2 max-h-64 overflow-y-auto">
                  {columns.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">
                      No columns available
                    </p>
                  ) : (
                    columns.map((column) => (
                      <div
                        key={column.id}
                        className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                          column.selected
                            ? "bg-green-50 border border-green-200"
                            : tempSelections.has(column.id)
                              ? "bg-blue-50 border border-blue-200 cursor-pointer"
                              : "bg-gray-50 border border-gray-200 cursor-pointer hover:bg-gray-100"
                        }`}
                        onClick={() =>
                          !column.selected && toggleTempSelection(column.id)
                        }
                      >
                        <Checkbox
                          checked={
                            column.selected || tempSelections.has(column.id)
                          }
                          disabled={column.selected}
                          variant={column.selected ? "success" : "default"}
                        />
                        <span
                          className={`text-sm flex-1 ${
                            column.selected
                              ? "text-green-900 font-medium"
                              : "text-gray-700"
                          }`}
                        >
                          {column.name}
                        </span>
                        {column.selected && (
                          <span className="text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                            Selected
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Columns Section */}
        <div className="bg-white rounded-lg shadow-sm h-[40vh] overflow-y-auto">
          <div className="border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Selected Columns
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  {selectedColumnsData.length} column
                  {selectedColumnsData.length !== 1 ? "s" : ""} selected
                </p>
              </div>
              {selectedColumnsData.length > 0 && (
                <DynamicButton
                  label="Remove All"
                  onClick={removeAllColumns}
                  variant="secondary"
                  size="md"
                  className="!text-red-600 !border-red-600 hover:!bg-red-50 rounded-full"
                />
              )}
            </div>
          </div>

          <div className="p-4">
            {selectedColumnsData.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus size={32} className="text-gray-400" />
                </div>
                <p className="text-gray-600 font-medium mb-2">
                  No columns selected
                </p>
                <p className="text-sm text-gray-500">
                  Select columns from the categories above to include them in
                  your report
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                        Column Name
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">
                        Category
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedColumnsData.map((column) => (
                      <tr
                        key={column.id}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                      >
                        <td className="py-3 px-4 text-sm text-gray-900">
                          {column.name}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                            {column.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <DynamicButton
                            label="Remove"
                            onClick={() => removeColumn(column.id)}
                            variant="secondary"
                            icon={<Trash2 size={14} />}
                            size="md"
                            className="!text-red-600 !border-red-600 hover:!bg-red-50 rounded-full"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectedColumnsTab;
