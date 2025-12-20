'use client';

import { useEffect, useState } from 'react';
import { useMQTT } from '@/hooks/useMQTT';
import { getShadowData } from '@/lib/api';
import { useShadowStore } from '@/stores/shadowStore';
import Header from '@/components/Header';
import ConnectionStatus from '@/components/ConnectionStatus';
import DeviceList from '@/components/DeviceList';

export default function DashboardPage() {
  const { connected } = useMQTT();
  const [loading, setLoading] = useState(true);
  const { setShadowData } = useShadowStore();

  useEffect(() => {
    // Fetch initial shadow data from backend
    const fetchShadowData = async () => {
      try {
        const data = await getShadowData();
        setShadowData(data);
      } catch (error) {
        console.error('Failed to fetch shadow data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchShadowData();
  }, [setShadowData]);

  if (loading) {
    return (
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-8 max-w-6xl">
      <Header />
      <ConnectionStatus />
      <DeviceList />
    </main>
  );
}
