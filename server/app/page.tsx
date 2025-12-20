'use client';

import { useEffect, useState } from 'react';
import { useMQTT } from '@/hooks/useMQTT';
import { getShadowData } from '@/lib/api';
import { useShadowStore } from '@/stores/shadowStore';
import Header from '@/components/Header';
import DeviceGrid from '@/components/DeviceGrid';
import SettingsPanel from '@/components/SettingsPanel';

export default function DashboardPage() {
  const { connected } = useMQTT();
  const [loading, setLoading] = useState(true);
  const { setShadowData } = useShadowStore();

  useEffect(() => {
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
      <main className="min-h-screen p-4 sm:p-8">
        <div className="max-w-6xl mx-auto">
          {/* Loading state with fun animation */}
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            {/* Animated puzzle loading */}
            <div className="relative w-32 h-32">
              {/* Rotating puzzle pieces */}
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="absolute w-12 h-12 text-4xl animate-bounce"
                  style={{
                    top: i < 2 ? '0' : '50%',
                    left: i % 2 === 0 ? '0' : '50%',
                    animationDelay: `${i * 0.15}s`,
                  }}
                >
                  🧩
                </div>
              ))}
            </div>

            <h2 className="mt-8 text-2xl font-bold text-gray-700">
              Loading Playmat...
            </h2>
            <p className="mt-2 text-gray-500">
              Getting your puzzle boards ready!
            </p>

            {/* Animated dots */}
            <div className="mt-6 flex gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-3 h-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <Header />
        <DeviceGrid />
        <SettingsPanel />

        {/* Footer */}
        <footer className="mt-12 text-center pb-8">
          <p className="text-gray-500 text-sm">
            🧩 Playmat Control Panel • Interactive Sound Puzzle Boards
          </p>
        </footer>
      </div>
    </main>
  );
}
