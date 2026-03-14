'use client';

import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { Search, Plus } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Button from '../../components/Button';

export default function InspectionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [inspections, setInspections] = useState<{
    inspection_id: number;
    vendor?: { full_name: string };
    license?: { license_uid: string };
    inspection_date: string;
    status: string;
    remarks?: string;
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'admin') {
      router.replace('/login?role=admin');
    }
  }, [router, searchParams]);

  useEffect(() => {
    async function fetchInspections() {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch('/api/admin/inspection', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setInspections(data.inspections || []);
        }
      } catch (error) {
        console.error('Failed to fetch inspections', error);
      } finally {
        setLoading(false);
      }
    }
    fetchInspections();
  }, []);

  return (
    <Layout userEmail="admin@vendorsaathi.com" userRole="Admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Inspections</h1>
            <p className="text-gray-500">Track vendor compliance inspections</p>
          </div>
          <Button icon={Plus} variant="primary">New Inspection</Button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search inspections..." 
                className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>
          </div>

          <table className="w-full">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-medium">
              <tr>
                <th className="px-6 py-3 text-left">Vendor</th>
                <th className="px-6 py-3 text-left">License UID</th>
                <th className="px-6 py-3 text-left">Date</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-left">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">Loading...</td></tr>
              ) : inspections.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">No inspections found</td></tr>
              ) : (
                inspections.map((insp) => (
                  <tr key={insp.inspection_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{insp.vendor?.full_name}</td>
                    <td className="px-6 py-4 font-mono text-sm text-gray-600">{insp.license?.license_uid}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(insp.inspection_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        insp.status === 'PASSED' 
                          ? 'bg-green-100 text-green-800' 
                          : insp.status === 'FAILED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {insp.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {insp.remarks || '-'}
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
