import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import DynamicInput from "./DynamicInput";
import type { CreateClientData, UpdateClientData } from "../../types/users";
import type { FieldConfig } from "../../constants/clientFields";
import DynamicButton from "./DynamicTable/DynamicButton";
import { X } from "lucide-react";

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateClientData | UpdateClientData) => void;
  title: string;
  fields: FieldConfig[];
  initialData?: UpdateClientData;
  isSaving: boolean;
  isLoading?: boolean; // Added for fetching state
}

const ClientModal: React.FC<ClientModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  fields: initialFields,
  initialData,
  isSaving,
  isLoading = false,
}) => {
  const {
    control,
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateClientData | UpdateClientData>({
    defaultValues: initialData || {},
  });

  const [fields, setFields] = useState<FieldConfig[]>(initialFields);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState<{
    name: string;
    type: "text" | "email" | "number" | "date" | "textarea";
    required: boolean;
  }>({
    name: "",
    type: "text",
    required: false,
  });

  useEffect(() => {
    if (isOpen) {
      reset(initialData || {});
      setFields(initialFields.map((field) => ({ ...field, isDynamic: false })));
      setShowAddField(false);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, reset, initialFields]);

  useEffect(() => {
    if (isOpen) {
      const newFields = initialFields.map((field) => ({
        ...field,
        isDynamic: false,
      }));
      if (
        initialData &&
        typeof initialData.metadata === "object" &&
        initialData.metadata !== null
      ) {
        Object.entries(initialData.metadata).forEach(([key, value]) => {
          let type: FieldConfig["type"] = "text";
          if (typeof value === "number") type = "number";
          else if (
            typeof value === "string" &&
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/.test(value)
          )
            type = "date";

          if (!newFields.some((f) => f.name === key)) {
            newFields.push({
              name: key,
              label: key
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase()),
              type,
              required: false,
              isDynamic: true,
            });
          }
        });
      }
      setFields(newFields);
      setShowAddField(false);
      reset({
        ...initialData,
        ...(initialData?.metadata || {}),
      });
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, initialData, reset, initialFields]);

  const addCustomField = () => {
    setShowAddField(true);
  };

  const handleAddField = () => {
    if (newField.name.trim()) {
      const fieldName = `custom_${newField.name.trim().toLowerCase().replace(/\s+/g, "_")}`;
      setFields([
        ...fields,
        {
          name: fieldName,
          label: newField.name.trim(),
          type: newField.type,
          required: newField.required,
          isDynamic: true,
        },
      ]);
      setNewField({ name: "", type: "text", required: false });
      setShowAddField(false);
      setTimeout(() => {
        const newFieldElement = document.querySelector(
          `[name="${fieldName}"]`
        ) as HTMLElement;
        if (newFieldElement) {
          newFieldElement.focus();
          newFieldElement.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }, 100);
    }
  };

  const removeField = (index: number) => {
    if (!fields[index].isDynamic) return;
    const fieldName = fields[index].name;
    const newFields = fields.filter((_, i) => i !== index);
    setFields(newFields);
    setValue(fieldName, undefined);
    setTimeout(() => {
      const formContainer = document.querySelector(".modal-form-content");
      if (formContainer) {
        formContainer.scrollTop = Math.max(0, formContainer.scrollTop - 50);
      }
    }, 100);
  };

  const validateField = (
    value: string | number | undefined,
    required: boolean
  ) => {
    if (required && !value && value !== 0) return "This field is required";
    return undefined;
  };

  const onFormSubmit = (data: CreateClientData | UpdateClientData) => {
    const processedData = { ...data };
    const metadata: Record<string, unknown> = {};
    fields.forEach((field) => {
      if (
        field.isDynamic &&
        data[field.name] !== undefined &&
        data[field.name] !== ""
      ) {
        const key = field.name.startsWith("custom_")
          ? field.name.replace("custom_", "")
          : field.name;
        metadata[key] = data[field.name];
        delete processedData[field.name];
      }
    });
    if (Object.keys(metadata).length > 0) {
      processedData.metadata = metadata;
    } else {
      delete processedData.metadata;
    }
    if (data.margin) {
      processedData.marginCentsPerLiter = parseFloat(data.margin) || undefined;
    }
    onSubmit(processedData);
  };

  const handleClose = () => {
    const modal = document.querySelector(".modal-container");
    if (modal) {
      modal.classList.add("animate-out");
      setTimeout(() => {
        onClose();
      }, 150);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 modal-container animate-in"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-lg w-full max-w-5xl relative flex flex-col max-h-[90vh] shadow-2xl transform transition-all duration-200 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Loading Indicator */}
        {(isLoading || isSaving) && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200">
            <div className="h-full bg-blue-600 animate-[progress_2s_ease-in-out_infinite]" />
            <style>{`
              @keyframes progress {
                0% {
                  width: 0%;
                }
                50% {
                  width: 75%;
                }
                100% {
                  width: 0%;
                }
              }
            `}</style>
          </div>
        )}

        {/* Fixed Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200 rounded-t-lg">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors duration-200 p-1 rounded-full hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
          <h2 className="text-xl font-semibold text-gray-800 pr-8">{title}</h2>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1 overflow-y-auto modal-form-content"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: "#CBD5E0 transparent",
          }}
        >
          <form onSubmit={handleSubmit(onFormSubmit)} className="p-6 space-y-6">
            <div className="space-y-6">
              {fields
                .reduce((rows, field, index) => {
                  const rowIndex = Math.floor(index / 2);
                  if (!rows[rowIndex]) rows[rowIndex] = [];
                  rows[rowIndex].push(field);
                  return rows;
                }, [] as FieldConfig[][])
                .map((row, rowIndex) => (
                  <div key={rowIndex} className="flex gap-6">
                    {row.map((field, colIndex) => (
                      <div key={field.name} className="flex-1 relative group">
                        {field.isDynamic && (
                          <button
                            type="button"
                            onClick={() => removeField(rowIndex * 2 + colIndex)}
                            className="absolute -top-2 -right-2 z-10 text-red-400 hover:text-red-600 bg-white rounded-full p-1 shadow-sm border border-red-200 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:shadow-md"
                            aria-label="Remove field"
                          >
                            <X size={14} />
                          </button>
                        )}
                        <Controller
                          name={field.name}
                          control={control}
                          rules={{
                            validate: (value) =>
                              validateField(value, field.required),
                          }}
                          render={({ field: { onChange, value } }) => (
                            <DynamicInput
                              name={field.name}
                              label={field.label}
                              type={field.type}
                              value={value ?? ""}
                              onChange={(newValue) => onChange(newValue ?? "")}
                              error={errors[field.name]?.message?.toString()}
                              required={field.required}
                              options={field.options}
                              disabled={isLoading || isSaving} // Disable inputs during loading/saving
                            />
                          )}
                        />
                      </div>
                    ))}
                    {row.length < 2 && <div className="flex-1" />}
                  </div>
                ))}
            </div>

            {showAddField && (
              <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 space-y-4 transform transition-all duration-300 ease-out animate-in">
                <h3 className="text-lg font-medium text-gray-800 mb-4">
                  Add Custom Field
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DynamicInput
                    name="newFieldName"
                    label="Field Name"
                    type="text"
                    value={newField.name}
                    onChange={(e) => {
                      let value = "";
                      if (typeof e === "string" || typeof e === "number") {
                        value = e.toString();
                      } else if (e && "target" in e) {
                        value = (e.target as HTMLInputElement).value;
                      }
                      setNewField({ ...newField, name: value });
                    }}
                    required
                    disabled={isLoading || isSaving}
                  />
                  <DynamicInput
                    name="newFieldType"
                    label="Field Type"
                    type="select"
                    value={newField.type}
                    onChange={(value) =>
                      setNewField({
                        ...newField,
                        type: value as
                          | "text"
                          | "email"
                          | "number"
                          | "date"
                          | "textarea",
                      })
                    }
                    options={[
                      { value: "text", label: "Text" },
                      { value: "number", label: "Number" },
                      { value: "date", label: "Date" },
                    ]}
                    disabled={isLoading || isSaving}
                  />
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="checkbox"
                    id="fieldRequired"
                    checked={newField.required}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setNewField({ ...newField, required: e.target.checked })
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded transition-colors duration-200"
                    disabled={isLoading || isSaving}
                  />
                  <label
                    htmlFor="fieldRequired"
                    className="text-sm font-medium text-gray-700 cursor-pointer"
                  >
                    Required field
                  </label>
                </div>
                <div className="flex gap-3 pt-4">
                  <DynamicButton
                    label="Add Field"
                    variant="primary"
                    onClick={handleAddField}
                    disabled={!newField.name.trim() || isLoading || isSaving}
                  />
                  <DynamicButton
                    label="Cancel"
                    variant="secondary"
                    onClick={() => setShowAddField(false)}
                    disabled={isLoading || isSaving}
                  />
                </div>
              </div>
            )}

            {!showAddField && (
              <div className="pt-4 border-t border-gray-100">
                <DynamicButton
                  label="+ Add Custom Field"
                  variant="secondary"
                  onClick={addCustomField}
                  disabled={isLoading || isSaving}
                />
              </div>
            )}
          </form>
        </div>

        {/* Fixed Footer */}
        <div className="flex-shrink-0 px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
          <div className="flex justify-end gap-4">
            <DynamicButton
              label="Cancel"
              variant="secondary"
              onClick={handleClose}
              disabled={isLoading || isSaving}
            />
            <DynamicButton
              label={isSaving ? "Saving..." : "Save"}
              variant="primary"
              onClick={handleSubmit(onFormSubmit)}
              disabled={isLoading || isSaving}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientModal;
