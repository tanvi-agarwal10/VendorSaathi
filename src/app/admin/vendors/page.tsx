'use client';

import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { Search, Filter } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function VendorsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [vendors, setVendors] = useState<{
    vendor_id: number;
    full_name: string;
    phone_number: string;
    created_at: string;
    user?: { email: string };
    licenses?: { status: string }[];
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const role = searchParams.get('role');
    if (role !== 'admin') {
      router.replace('/login?role=admin');
    }
  }, [router, searchParams]);

  useEffect(() => {
    async function fetchVendors() {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const res = await fetch('/api/admin/vendors', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setVendors(data.vendors || []);
        }
      } catch (error) {
        console.error('Failed to fetch vendors', error);
      } finally {
        setLoading(false);
      }
    }
    fetchVendors();
  }, []);

  return (
    <Layout userEmail="admin@vendorsaathi.com" userRole="Admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Vendors</h1>
            <p className="text-gray-500">Manage all registered vendors</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search vendors..." 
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
                <th className="px-6 py-3 text-left">Vendor Name</th>
                <th className="px-6 py-3 text-left">Contact</th>
                <th className="px-6 py-3 text-left">License Status</th>
                <th className="px-6 py-3 text-left">Joined Date</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">Loading...</td></tr>
              ) : vendors.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">No vendors found</td></tr>
              ) : (
                vendors.map((vendor) => (
                  <tr key={vendor.vendor_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{vendor.full_name}</div>
                      <div className="text-xs text-gray-500">{vendor.user?.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{vendor.phone_number}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        vendor.licenses?.[0]?.status === 'ACTIVE' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {vendor.licenses?.[0]?.status || 'No License'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(vendor.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-green-600 hover:text-green-700 text-sm font-medium">View</button>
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
