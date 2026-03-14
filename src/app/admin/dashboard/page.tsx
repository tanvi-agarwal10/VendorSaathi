'use client';

import { useEffect, useState, Suspense } from 'react';
import Layout from '../../components/Layout';
import SummaryCard from '../../components/SummaryCard';
import { Shield, Users, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    totalVendors: number;
    issuedLicenses: number;
    pendingLicenses: number;
    expiredLicenses: number;
    recentVendors: {
      id: string;
      name: string;
      licenseId: string;
      issueDate: string;
      expiryDate: string;
    }[];
  } | null>(null);

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'admin') {
      router.replace('/login?role=admin');
    }
  }, [router, searchParams]);

  useEffect(() => {
    async function fetchData() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        const res = await fetch('/api/admin/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (res.status === 403 || res.status === 401) {
          router.push('/login');
          return;
        }

        const stats = await res.json();
        setData(stats);
      } catch (error) {
        console.error("Failed to fetch admin dashboard stats", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [router]);

  const stats = data || {
    totalVendors: 0,
    issuedLicenses: 0,
    pendingLicenses: 0,
    expiredLicenses: 0,
    recentVendors: []
  };

  return (
    <Layout userEmail="admin@vendorsaathi.com" userRole="Admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">
            Overview of system performance and license status.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            <span className="ml-2 text-gray-500">Loading dashboard data...</span>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                title="Total Vendors"
                value={stats.totalVendors}
                subtitle="Registered vendors"
                icon={Users}
                iconColor="text-blue-600"
                bgColor="bg-blue-50"
              />
              <SummaryCard
                title="Issued Licenses"
                value={stats.issuedLicenses}
                subtitle="Active licenses"
                icon={Shield}
                iconColor="text-green-600"
                bgColor="bg-green-50"
              />
              <SummaryCard
                title="Pending Licenses"
                value={stats.pendingLicenses}
                subtitle="Awaiting approval"
                icon={Clock}
                iconColor="text-amber-600"
                bgColor="bg-amber-50"
              />
              <SummaryCard
                title="Expired Licenses"
                value={stats.expiredLicenses}
                subtitle="Require attention"
                icon={AlertTriangle}
                iconColor="text-red-600"
                bgColor="bg-red-50"
              />
            </div>

            {/* Recent Vendors Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Recent Vendors</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">License ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Issue Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {stats.recentVendors.length > 0 ? (
                      stats.recentVendors.map((vendor) => (
                        <tr
                          key={vendor.id}
                          onClick={() => router.push(`/admin/vendors/${vendor.id}`)}
                          className="cursor-pointer hover:bg-gray-50"
                        >
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{vendor.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vendor.licenseId}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vendor.issueDate}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{vendor.expiryDate}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">
                          No recent vendors found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AdminDashboardContent />
    </Suspense>
  );
}
