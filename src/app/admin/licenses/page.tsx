'use client';

import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { Search, Filter } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function LicensesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [licenses, setLicenses] = useState<{
    license_id: number;
    license_uid: string;
    vendor?: { full_name: string };
    issue_date: string;
    expiry_date: string;
    status: string;
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'admin') {
      router.replace('/login?role=admin');
    }
  }, [router, searchParams]);

  useEffect(() => {
    async function fetchLicenses() {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch('/api/admin/licenses', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setLicenses(data.licenses || []);
        }
      } catch (error) {
        console.error('Failed to fetch licenses', error);
      } finally {
        setLoading(false);
      }
    }
    fetchLicenses();
  }, []);

  return (
    <Layout userEmail="admin@vendorsaathi.com" userRole="Admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Licenses</h1>
            <p className="text-gray-500">Manage issued vendor licenses</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search licenses..." 
                className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>

          <table className="w-full">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-medium">
              <tr>
                <th className="px-6 py-3 text-left">License UID</th>
                <th className="px-6 py-3 text-left">Vendor Name</th>
                <th className="px-6 py-3 text-left">Issue Date</th>
                <th className="px-6 py-3 text-left">Expiry Date</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center text-gray-500">Loading...</td></tr>
              ) : licenses.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-gray-500">No licenses found</td></tr>
              ) : (
                licenses.map((license) => (
                  <tr key={license.license_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono text-sm text-gray-600">{license.license_uid}</td>
                    <td className="px-6 py-4 font-medium text-gray-900">{license.vendor?.full_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(license.issue_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(license.expiry_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        license.status === 'ACTIVE' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {license.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">Details</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
