import { DeviceStatus } from '@/types/device';
import { getStatusColorClass } from '@/lib/utils';

interface StatusBadgeProps {
  status: DeviceStatus;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const colorClass = getStatusColorClass(status);

  return (
    <span
      className={`px-3 py-1 rounded-full text-sm font-semibold ${colorClass}`}
    >
      {status}
    </span>
  );
}
