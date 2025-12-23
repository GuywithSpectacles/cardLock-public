import type {
  BaseFieldConfig,
  FormData,
  InputProps,
} from "../../types/FormReportTypes";
import RadioButton from "./RadioButton";

interface RadioCardOption {
  value: string;
  label: string;
  fields: BaseFieldConfig[];
}

interface RadioCardSectionProps {
  name: string;
  selectedValue: string;
  options: RadioCardOption[];
  formData: FormData;
  onChange: (name: string, value: string) => void;
  onFieldChange: (fieldName: string, value: string) => void;
  errors?: Record<string, string>;
  DynamicInput?: React.ComponentType<InputProps>;
}

const RadioCardSection: React.FC<RadioCardSectionProps> = ({
  name,
  selectedValue,
  options,
  formData,
  onChange,
  onFieldChange,
  errors = {},
  DynamicInput,
}) => {
  const InputComponent = DynamicInput ?? (() => null);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="grid grid-cols-2 gap-x-8 gap-y-6">
        {options.map((option) => {
          const isSelected = selectedValue === option.value;

          return (
            <div key={option.value} className="space-y-3">
              <RadioButton
                id={`${name}-${option.value}`}
                name={name}
                value={option.value}
                checked={isSelected}
                onChange={(value: string) => onChange(name, value)}
                label={option.label}
              />

              {option.fields.length > 0 && (
                <div className="pl-6">
                  {option.fields[0].isRange ? (
                    <div className="flex gap-3">
                      {option.fields.map((field) => (
                        <div key={field.name} className="flex-1">
                          <InputComponent
                            name={field.name}
                            label=""
                            type={field.type}
                            value={
                              typeof formData[field.name] === "string"
                                ? (formData[field.name] as string)
                                : Array.isArray(formData[field.name])
                                  ? (formData[field.name] as string[]).join(",")
                                  : ""
                            }
                            onChange={(value) =>
                              onFieldChange(field.name, value)
                            }
                            error={errors[field.name]}
                            required={field.required}
                            options={field.options}
                            placeholder={field.placeholder}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    option.fields.map((field) => (
                      <InputComponent
                        key={field.name}
                        name={field.name}
                        label=""
                        type={field.type}
                        value={
                          typeof formData[field.name] === "string"
                            ? (formData[field.name] as string)
                            : Array.isArray(formData[field.name])
                              ? (formData[field.name] as string[]).join(",")
                              : ""
                        }
                        onChange={(value) => onFieldChange(field.name, value)}
                        error={errors[field.name]}
                        required={field.required}
                        options={field.options}
                        placeholder={field.placeholder}
                      />
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RadioCardSection;
