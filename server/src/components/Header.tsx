import Image from 'next/image';

export default function Header() {
  return (
    <header className="mb-8 text-center">
      <div className="flex items-center justify-center gap-4 mb-4">
        <Image
          src="/res/logo.png"
          alt="Playmat Logo"
          width={80}
          height={80}
          className="rounded-lg"
        />
        <h1 className="text-4xl font-bold text-gray-800">
          Playmat Control Panel
        </h1>
      </div>
      <p className="text-gray-600">
        Manage and control your IoT sound playback devices
      </p>
    </header>
  );
}
