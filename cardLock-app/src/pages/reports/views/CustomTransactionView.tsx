import React from "react";
import type { InputProps } from "../../../types/FormReportTypes";

interface CustomTransactionViewProps {
  DynamicInput?: React.ComponentType<InputProps>;
}

const CustomTransactionView: React.FC<CustomTransactionViewProps> = () => {
  // This is just a wrapper - the actual content is in tabs
  return (
    <div className="p-6">
      <div className="text-center text-gray-500">
        <p>Content is displayed in tabs above</p>
      </div>
    </div>
  );
};

export default CustomTransactionView;
