import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ReportLayout from "../../reports/components/ReportLayout";

import DynamicButton from "../../../components/ui/DynamicTable/DynamicButton";
import DynamicInput from "../../../components/ui/DynamicInput";
import { getDefaultReportKey } from "../../reports/configs";

const ReportsRouter: React.FC = () => {
  const defaultKey = getDefaultReportKey();

  return (
    <Routes>
      {/* 1. Redirect /user/reports  →  first report */}
      <Route path="/" element={<Navigate to={defaultKey} replace />} />

      {/* 2. All reports go through ReportLayout */}
      <Route
        path="/:reportType"
        element={
          <ReportLayout
            DynamicButton={DynamicButton}
            DynamicInput={DynamicInput}
          />
        }
      />
    </Routes>
  );
};

export default ReportsRouter;
