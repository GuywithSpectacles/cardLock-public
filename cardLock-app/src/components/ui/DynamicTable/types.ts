import React from "react";

export interface ButtonConfig {
  label: string;
  onClick: () => void;
  variant: "primary" | "secondary";
  iconOnly?: boolean;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface ColumnDef<T> {
  key: keyof T | string;
  header: string;
  width?: string;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
}

export interface TableHeader {
  title: string;
  actions?: ButtonConfig[];
}

export interface PaginationConfig {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

// types.ts
export interface DynamicTableProps<T extends object> {
  columns: ColumnDef<T>[];
  data: T[];
  header: TableHeader;
  pagination?: PaginationConfig;
  actions?: ColumnDef<T>;
  loading?: boolean;
  emptyMessage?: string | React.ReactNode; // <- allow JSX
  className?: string;
  headerType?: "default" | "custom" | "primary";
  loadingRows?: React.ReactNode[]; // optional prop for custom loading rows
}

export interface DynamicButtonProps {
  label: string;
  onClick: () => void;
  variant: "primary" | "secondary";
  iconOnly?: boolean;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}
