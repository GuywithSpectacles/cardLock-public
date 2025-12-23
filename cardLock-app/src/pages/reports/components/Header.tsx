import React from "react";
import type { ReportAction } from "../../user/reports/types";

interface HeaderProps {
  title: string;
  actions: ReportAction[];
  DynamicButton: React.ComponentType<any>;
}

const Header: React.FC<HeaderProps> = ({ title, actions, DynamicButton }) => {
  return (
    <div className=" w-full flex items-center justify-between px-6 py-3  bg-secondary text-muted rounded-tl-2xl border-l-[40px] border-r-9 rounded-tr-2xl border-r-[40px] border-primary-500">
      <div className="flex w-full items-center justify-between">
        <div>
          <h1 className="text-base font-inter  font-medium text-gray-900">
            {title}
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          {actions.map((action, index) => (
            <DynamicButton
              key={index}
              label={action.label}
              variant={action.variant}
              onClick={action.onClick}
              disabled={action.disabled}
              loading={action.loading}
              className={action.className}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Header;
