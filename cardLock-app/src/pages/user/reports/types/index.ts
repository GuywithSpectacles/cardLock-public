import { type ComponentType } from "react";
import { type LucideIcon } from "lucide-react";

export interface TabConfig {
  key: string;
  label: string;
  component: ComponentType;
}

export interface ReportConfig {
  key: string;
  label: string;
  icon: LucideIcon;
  view: ComponentType;
  tabs?: TabConfig[];
}

export interface ReportAction {
  label: string;
  variant: "primary" | "secondary" | "danger";
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}
