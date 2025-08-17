import React from 'react';
import MainLayout from '../layouts/MainLayout';
import { useSearch, useNavigate } from '@tanstack/react-router';
import SecuritySettings from '../components/settings/SecuritySettings';

interface NavigationItem {
  key: string;
  label: string;
  active: boolean;
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const searchParams = useSearch({ from: '/settings' });
  const { section: activeSection = 'security' } = searchParams;

  const navigationItems: NavigationItem[] = [
    { key: 'general', label: 'General', active: activeSection === 'general' },
    {
      key: 'security',
      label: 'Security',
      active: activeSection === 'security',
    },
    { key: 'billing', label: 'Billing', active: activeSection === 'billing' },
    {
      key: 'notifications',
      label: 'Notifications',
      active: activeSection === 'notifications',
    },
    { key: 'apps', label: 'Apps', active: activeSection === 'apps' },
    {
      key: 'branding',
      label: 'Branding',
      active: activeSection === 'branding',
    },
    {
      key: 'refer',
      label: 'Refer a friend',
      active: activeSection === 'refer',
    },
    { key: 'sharing', label: 'Sharing', active: activeSection === 'sharing' },
    {
      key: 'integrations',
      label: 'Integrations',
      active: activeSection === 'integrations',
    },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'security':
        return <SecuritySettings />;
      default:
        return (
          <div className="p-8">
            <div className="text-center py-12">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {
                  navigationItems.find((item) => item.key === activeSection)
                    ?.label
                }
              </h2>
              <p className="text-gray-600">This section is coming soon...</p>
            </div>
          </div>
        );
    }
  };

  return (
    <MainLayout>
      <div className="flex h-full">
        {/* Settings Sidebar */}
        <aside className="w-64 border-r border-gray-200 bg-white">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">
              Settings
            </h2>
            <nav className="space-y-1">
              {navigationItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() =>
                    navigate({ to: '/settings', search: { section: item.key } })
                  }
                  className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    item.active
                      ? 'bg-gray-100 text-gray-900 font-medium'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Settings Content */}
        <main className="flex-1 bg-white overflow-y-auto">
          {renderContent()}
        </main>
      </div>
    </MainLayout>
  );
}
