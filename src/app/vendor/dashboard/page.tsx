'use client';

import { useEffect, useState, Suspense } from 'react';
import Layout from '../../components/Layout';
import SummaryCard from '../../components/SummaryCard';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Toast from '../../components/Toast';
import {
  FileText,
  Calendar,
  Clock,
  CheckCircle,
  Headphones,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function VendorDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showToast, setShowToast] = useState(true);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    stats: {
      licenseId: string;
      status: string;
      issueDate: string;
      expiryDate: string;
      daysRemaining: number;
      pendingRequests: number;
      totalApplications: number;
    };
    recentApplications: {
      id: string;
      type: string;
      date: string;
      status: string;
    }[];
  } | null>(null);

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'vendor') {
      router.replace('/login?role=vendor');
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

        const res = await fetch('/api/vendor/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (res.status === 401) {
          router.push('/login');
          return;
        }

        const dashboardData = await res.json();
        setData(dashboardData);
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [router]);

  const stats = data?.stats || {
    licenseId: 'Loading...',
    status: '...',
    issueDate: '...',
    expiryDate: '...',
    daysRemaining: 0,
    pendingRequests: 0,
    totalApplications: 0,
  };

  return (
    <Layout userEmail="aditi.s.s63@kalvium.community" userRole="Vendor">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-green-700">
              Overview
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">Vendor Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your license and track applications with a single glance.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            <span className="ml-2 text-gray-500">Loading dashboard data...</span>
          </div>
        ) : (
          <>
            {/* Top summary strip */}
            <div className="grid gap-4 md:grid-cols-4">
              <SummaryCard
                title="License Status"
                value={stats.status}
                subtitle={stats.licenseId}
                icon={FileText}
                iconColor="text-emerald-600"
                bgColor="bg-emerald-50"
              />
              <SummaryCard
                title="Days Until Expiry"
                value={stats.daysRemaining}
                subtitle={`Expires: ${stats.expiryDate}`}
                icon={Calendar}
                iconColor="text-emerald-600"
                bgColor="bg-white"
              />
              <SummaryCard
                title="Pending Requests"
                value={stats.pendingRequests}
                subtitle="Awaiting review"
                icon={Clock}
                iconColor="text-amber-600"
                bgColor="bg-white"
              />
              <SummaryCard
                title="Total Applications"
                value={stats.totalApplications}
                subtitle="All time"
                icon={CheckCircle}
                iconColor="text-emerald-600"
                bgColor="bg-white"
              />
            </div>

            {/* Middle grid: license details + quick actions */}
            <div className="grid gap-6 lg:grid-cols-5">
              {/* License Details Card */}
              <div className="lg:col-span-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">License Details</h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Your current vendor license information.
                    </p>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${stats.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>
                    {stats.status}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1 rounded-xl bg-gray-50 px-4 py-3">
                    <p className="text-xs text-gray-500">License ID</p>
                    <p className="text-sm font-semibold text-gray-900">{stats.licenseId}</p>
                  </div>
                  <div className="space-y-1 rounded-xl bg-gray-50 px-4 py-3">
                    <p className="text-xs text-gray-500">Issue Date</p>
                    <p className="text-sm font-semibold text-gray-900">{stats.issueDate}</p>
                  </div>
                  <div className="space-y-1 rounded-xl bg-gray-50 px-4 py-3">
                    <p className="text-xs text-gray-500">Expiry Date</p>
                    <p className="text-sm font-semibold text-gray-900">{stats.expiryDate}</p>
                  </div>
                  <div className="space-y-1 rounded-xl bg-gray-50 px-4 py-3">
                    <p className="text-xs text-gray-500">Status</p>
                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${stats.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-800'}`}>
                      {stats.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="lg:col-span-2 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
                    <p className="mt-1 text-xs text-gray-500">Jump directly into common tasks.</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <Link href="/vendor/support/new">
                    <div className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-100 bg-emerald-50 px-4 py-3 transition hover:border-emerald-200 hover:bg-emerald-50/80">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white">
                          <Headphones className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">Raise Support Ticket</p>
                          <p className="text-xs text-emerald-700">
                            Let the railway team know if you need help.
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-emerald-600" />
                    </div>
                  </Link>
                </div>
              </div>
            </div>

            {/* Recent Applications */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Recent Applications</h2>
                  <p className="mt-1 text-xs text-gray-500">Your license application history.</p>
                </div>
                <Link href="/vendor/applications">
                  <Button variant="outline" icon={ArrowRight} iconPosition="right">
                    View All
                  </Button>
                </Link>
              </div>
              <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-gray-50">
                 {data?.recentApplications?.length > 0 ? (
                    <div className="p-4 space-y-2">
                      {data.recentApplications.map((app) => (
                        <div key={app.id} className="flex justify-between items-center p-3 bg-white border rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">{app.type}</p>
                            <p className="text-xs text-gray-500">{app.date}</p>
                          </div>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            app.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                            app.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {app.status}
                          </span>
                        </div>
                      ))}
                    </div>
                 ) : (
                    <EmptyState
                      icon={Clock}
                      title="No applications yet"
                      description="You haven't submitted any applications yet. Start by creating a new application."
                    />
                 )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Welcome Toast */}
      {showToast && (
        <Toast
          message="Welcome back! You have successfully logged in."
          type="success"
          onClose={() => setShowToast(false)}
        />
      )}
    </Layout>
  );
}

export default function VendorDashboard() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VendorDashboardContent />
    </Suspense>
  );
}
