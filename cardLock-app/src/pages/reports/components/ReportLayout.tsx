import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getReportConfig } from "../configs";
import Sidebar from "./Sidebar";
import Header from "./Header";
import Tabs from "./Tabs";
import { useReportActions } from "../hooks/useReportActions";
import type { DynamicButtonProps } from "../../../components/ui/DynamicTable/types";
import type { DynamicInputProps } from "../../../components/ui/DynamicInput";

interface ReportLayoutProps {
  DynamicButton: React.ComponentType<DynamicButtonProps>;
  DynamicInput?: React.ComponentType<DynamicInputProps>;
}

const ReportLayout: React.FC<ReportLayoutProps> = ({
  DynamicButton,
  DynamicInput,
}) => {
  const { reportType } = useParams<{ reportType: string }>();
  const config = getReportConfig(reportType ?? "");
  const actions = useReportActions(reportType ?? "");
  const [activeTab, setActiveTab] = useState<string>("");

  // -------------------------------------------------
  // 1. Config not found → 404 UI
  // -------------------------------------------------
  if (!config) {
    return (
      <div className="bg-gray-50 flex h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Report Not Found
          </h2>
          <p className="text-gray-600">The requested report does not exist.</p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------
  // 2. Set first tab automatically
  // -------------------------------------------------
  useEffect(() => {
    if (config.tabs?.length && !activeTab) {
      setActiveTab(config.tabs[0].key);
    }
  }, [config.tabs, activeTab]);

  // -------------------------------------------------
  // 3. Tab change handler
  // -------------------------------------------------
  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
  };

  // -------------------------------------------------
  // 4. Resolve components
  // -------------------------------------------------
  type Comp = React.ComponentType<{
    DynamicInput?: React.ComponentType<DynamicInputProps>;
    onTabChange?: (tab: string) => void;
  }>;

  const ViewComponent = config.view as Comp;

  const ActiveTabComponent = config.tabs?.find((t) => t.key === activeTab)
    ?.component as Comp | undefined;

  // -------------------------------------------------
  // 5. Render
  // -------------------------------------------------
  return (
    <div className="flex gap-10 h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        {/* Tabs (only when they exist) */}
        {config.tabs?.length ? (
          <Tabs
            tabs={config.tabs}
            activeTab={activeTab}
            onTabChange={handleTabChange}
          />
        ) : null}

        {/* Header + Main content */}
        <div className="flex-1 mt-5 rounded-2xl border bg-white overflow-hidden flex flex-col">
          <Header
            title={config.label}
            actions={actions}
            DynamicButton={DynamicButton}
          />
          <main className="flex-1 overflow-y-auto p-4">
            {ActiveTabComponent ? (
              <ActiveTabComponent
                DynamicInput={DynamicInput}
                onTabChange={handleTabChange}
              />
            ) : (
              <ViewComponent DynamicInput={DynamicInput} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default ReportLayout;
