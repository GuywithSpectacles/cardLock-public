import React from 'react';
import type { TabConfig } from '../../user/reports/types';

interface TabsProps {
    tabs: TabConfig[];
    activeTab: string;
    onTabChange: (tabKey: string) => void;
}

const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onTabChange }) => {
    return (
        <div className="bg-gray-50 border-b border-gray-200">
            <div className="px-6">
                <nav className="flex space-x-6">
                    {tabs.map((tab, index) => (
                        <button
                            key={tab.key}
                            onClick={() => onTabChange(tab.key)}
                            className={`py-3 px-1 text-sm font-medium transition-colors relative ${activeTab === tab.key
                                ? 'text-blue-600'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {index === 0 && (
                                <div className="w-2 h-2 rounded-full  absolute -left-3 top-1/2 transform -translate-y-1/2"></div>
                            )}
                            {tab.label}
                            {activeTab === tab.key && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
                            )}
                        </button>
                    ))}
                </nav>
            </div>
        </div>
    );
};

export default Tabs;