import { Check } from "lucide-react";

interface CheckboxProps {
  checked: boolean;
  onChange?: () => void;
  disabled?: boolean;
  variant?: "default" | "success";
  size?: "sm" | "md" | "lg";
}

// Reusable Checkbox Component
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  disabled = false,
  variant = "default",
  size = "md",
}) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  const variantClasses = {
    default: checked
      ? "bg-blue-500 border-blue-500"
      : "border-gray-300 bg-white",
    success: "bg-green-500 border-green-500",
  };

  return (
    <div
      onClick={!disabled ? onChange : undefined}
      className={`
        ${sizeClasses[size]} 
        rounded 
        border-2 
        transition-all 
        flex 
        items-center 
        justify-center
        flex-shrink-0
        ${variantClasses[variant]}
        ${!disabled && variant === "default" ? "cursor-pointer" : ""}
        ${disabled ? "opacity-50 cursor-not-allowed" : ""}
      `}
    >
      {checked && <Check size={iconSizes[size]} className="text-white" />}
    </div>
  );
};
