import type {
  BaseFieldConfig,
  FormData,
  InputProps,
} from "../../types/FormReportTypes";

interface FieldRendererProps {
  fields: BaseFieldConfig[];
  formData: FormData;
  onChange: (name: string, value: string) => void;
  errors?: Record<string, string>;
  columnsPerRow?: number;
  DynamicInput?: React.ComponentType<InputProps>;
}

const FieldRenderer: React.FC<FieldRendererProps> = ({
  fields,
  formData,
  onChange,
  errors = {},
  columnsPerRow = 2,
  DynamicInput,
}) => {
  const InputComponent = DynamicInput ?? (() => null);

  const rows = fields.reduce<BaseFieldConfig[][]>((acc, field, idx) => {
    const rowIdx = Math.floor(idx / columnsPerRow);
    if (!acc[rowIdx]) acc[rowIdx] = [];
    acc[rowIdx].push(field);
    return acc;
  }, []);

  return (
    <div className="space-y-6">
      {rows.map((row, rowIdx) => (
        <div key={rowIdx} className="flex gap-6">
          {row.map((field) => (
            <div key={field.name} className="flex-1">
              <InputComponent
                name={field.name}
                label={field.label}
                type={field.type}
                value={
                  typeof formData[field.name] === "string"
                    ? (formData[field.name] as string)
                    : Array.isArray(formData[field.name])
                      ? (formData[field.name] as string[]).join(",")
                      : ""
                }
                onChange={(value: string) => onChange(field.name, value)}
                error={errors[field.name]}
                required={field.required}
                options={field.options}
                placeholder={field.placeholder}
              />
            </div>
          ))}
          {row.length < columnsPerRow &&
            Array.from({ length: columnsPerRow - row.length }).map((_, idx) => (
              <div key={`spacer-${idx}`} className="flex-1" />
            ))}
        </div>
      ))}
    </div>
  );
};

export default FieldRenderer;
