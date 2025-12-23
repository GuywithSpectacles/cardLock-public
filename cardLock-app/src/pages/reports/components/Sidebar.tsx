import React from "react";
import { Link, useParams } from "react-router-dom";
import {
  Archive,
  CreditCard,
  ExternalLink,
  FileText,
  Fuel,
  MapPin,
  Receipt,
  Users,
  X,
} from "lucide-react";

const reportTypes = [
  { key: "custom-transaction", label: "Custom Transaction", icon: FileText },
  { key: "card-status", label: "Card Status", icon: CreditCard },
  { key: "dealer-transaction", label: "Dealer Transaction", icon: Users },
  // {
  //   key: "enhanced-transaction",
  //   label: "Enhanced Transaction",
  //   icon: TrendingUp,
  // },
  { key: "external-reports", label: "External Reports", icon: ExternalLink },
  { key: "fixed-card-export", label: "Fixed Card Export", icon: Archive },
  // { key: "fuel-summary", label: "Fuel Summary", icon: BarChart3 },
  { key: "fuel-tax", label: "Fuel Tax", icon: Receipt },
  {
    key: "inclusive-canadian-fuel",
    label: "Inclusive Canadian Fuel",
    icon: Fuel,
  },
  { key: "reject-transaction", label: "Reject Transaction", icon: X },
  // {
  //   key: "transaction-report",
  //   label: "Transaction Report",
  //   icon: FileSpreadsheet,
  // },
  { key: "volume-by-state", label: "Volume by State/Province", icon: MapPin },
];

const Sidebar: React.FC = () => {
  const { reportType } = useParams<{ reportType: string }>();

  return (
    <div className="w-64 bg-white shadow-2xl flex flex-col py-8">
      <div className="p-4">
        <h2 className="text-lg font-medium text-gray-700 uppercase tracking-wide">
          Reporting Types
        </h2>
      </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">
          {reportTypes.map((r) => {
            const Icon = r.icon;
            const isActive = reportType === r.key;

            return (
              <li key={r.key}>
                <Link
                  to={`/user/reports/${r.key}`} // <-- correct base path
                  className={`flex items-center px-3 py-3 text-sm rounded-full transition-colors ${
                    isActive
                      ? "bg-[#00529E] text-white font-medium"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <Icon className="w-4 h-4 mr-3" />
                  {r.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default Sidebar;
