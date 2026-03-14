'use client';

import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import Button from '../../components/Button';
import Image from 'next/image';
import Link from 'next/link';
import { Shield, Calendar, Clock, FileText, RefreshCw, Plus, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function MyLicensePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    stats: {
      licenseId: string;
      status: string;
      issueDate: string;
      expiryDate: string;
      daysRemaining: number;
    };
  } | null>(null);

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'vendor') {
      router.replace('/login?role=vendor');
    }
  }, [router, searchParams]);

  useEffect(() => {
    async function fetchLicenseData() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        const res = await fetch('/api/vendor/dashboard', { // Reusing dashboard endpoint for now as it has license data
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.ok) {
          const dashboardData = await res.json();
          setData(dashboardData);
        }
      } catch (error) {
        console.error('Failed to fetch license data', error);
      } finally {
        setLoading(false);
      }
    }
    fetchLicenseData();
  }, [router]);

  const stats = data?.stats || {};

  return (
    <Layout userEmail="aditi.s.s63@kalvium.community" userRole="Vendor">
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My License</h1>
          <p className="text-gray-600">View and manage your vendor license.</p>
        </div>

        {loading ? (
           <div className="flex justify-center items-center h-64">
             <Loader2 className="w-8 h-8 animate-spin text-green-600" />
             <span className="ml-2 text-gray-500">Loading license details...</span>
           </div>
        ) : (
          <>
            {/* License Summary Card */}
            <div className="bg-[#047857] text-white rounded-lg shadow-lg p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                    <Shield className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-green-200 text-sm mb-1">License ID</p>
                    <h2 className="text-3xl font-bold">{stats.licenseId || 'N/A'}</h2>
                    <p className="text-green-200 mt-2">Vendor License</p>
                  </div>
                </div>
                <span className={`px-4 py-2 text-sm font-medium rounded-full ${
                  stats.status === 'ACTIVE' ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-200'
                }`}>
                  {stats.status || 'No License'}
                </span>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-green-200" />
                  <div>
                    <p className="text-green-200 text-xs">Issue Date</p>
                    <p className="font-semibold">{stats.issueDate || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-green-200" />
                  <div>
                    <p className="text-green-200 text-xs">Expiry Date</p>
                    <p className="font-semibold">{stats.expiryDate || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-green-200" />
                  <div>
                    <p className="text-green-200 text-xs">Days Remaining</p>
                    <p className="font-semibold">{stats.daysRemaining || 0} days</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4">
              <Link href="/vendor/license/new">
                <Button variant="primary" icon={Plus} iconPosition="left">
                  New Application
                </Button>
              </Link>
              {stats.status === 'ACTIVE' && (
                <Link href="/vendor/license/renew">
                  <Button variant="secondary" icon={RefreshCw} iconPosition="left">
                    Renew License
                  </Button>
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
