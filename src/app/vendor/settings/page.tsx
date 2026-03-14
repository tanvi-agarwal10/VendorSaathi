'use client';

import { useEffect } from 'react';
import Layout from '../../components/Layout';
import { User, Bell, Shield } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function VendorSettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'vendor') {
      router.replace('/login?role=vendor');
    }
  }, [router, searchParams]);

  return (
    <Layout userEmail="aditi.s.s63@kalvium.community" userRole="Vendor">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Settings</h1>
          <p className="text-gray-600">Manage your account and preferences.</p>
        </div>

        <div className="grid gap-6 max-w-2xl">
          <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <User className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
              <p className="text-sm text-gray-500">Update your name, email, and contact details.</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <Bell className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
              <p className="text-sm text-gray-500">Choose how you receive license and ticket updates.</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <Shield className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Security</h2>
              <p className="text-sm text-gray-500">Change password and manage security options.</p>
            </div>
          </div>
        </div>

        <p className="text-sm text-gray-500">Detailed settings and forms can be added here.</p>
      </div>
    </Layout>
  );
}
