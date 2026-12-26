import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { PlayerPanel } from './components/PlayerPanel';
import { LibraryPage } from './pages/LibraryPage';
import { SettingsPage } from './pages/SettingsPage';
import type { AppInfo, DriveVideo, MountState, NavPage } from './types/ipc';

const INITIAL_MOUNT: MountState = {
  status: 'unmounted',
  driveLetter: null,
  winfspInstalled: true,
  cacheLimitGb: 20,
};

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlayer, setShowPlayer] = useState(false);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [playlist, setPlaylist] = useState<DriveVideo[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<DriveVideo | null>(null);
  const [mountState, setMountState] = useState<MountState>(INITIAL_MOUNT);

  useEffect(() => {
    window.drivecut?.getAppInfo().then(setAppInfo).catch(() => {});
    if (!window.drivecut?.mount) return;
    window.drivecut.mount.getState().then(setMountState).catch(() => {});
    return window.drivecut.mount.onStateChange(setMountState);
  }, []);

  async function handleToggleMount() {
    if (!window.drivecut?.mount) return;
    if (mountState.status === 'mounted') {
      const next = await window.drivecut.mount.stop();
      setMountState(next);
    } else {
      const next = await window.drivecut.mount.start();
      setMountState(next);
    }
  }

  const currentIndex = selectedVideo
    ? playlist.findIndex((v) => v.id === selectedVideo.id)
    : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < playlist.length - 1;

  function handleSelectVideo(video: DriveVideo, list: DriveVideo[]) {
    setPlaylist(list);
    setSelectedVideo(video);
    setShowPlayer(true);
  }

  function handleClosePlayer() {
    setShowPlayer(false);
    setSelectedVideo(null);
  }

  return (
    <div className="h-screen w-screen flex ambient-bg text-text overflow-hidden">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          mountState={mountState}
          onToggleMount={handleToggleMount}
          showPlayer={showPlayer}
          onTogglePlayer={() => setShowPlayer((v) => !v)}
        />

        <main className="flex-1 flex min-h-0 p-3">
          <div className="flex-1 min-w-0 overflow-y-auto">
            {activePage === 'library' ? (
              <LibraryPage
                searchQuery={searchQuery}
                selectedVideo={selectedVideo}
                canDrag={mountState.status === 'mounted'}
                onSelectVideo={handleSelectVideo}
              />
            ) : (
              <SettingsPage
                appInfo={appInfo}
                mountState={mountState}
                onMountStateChange={setMountState}
              />
            )}
          </div>

          <PlayerPanel
            visible={showPlayer}
            video={selectedVideo}
            isMounted={mountState.status === 'mounted'}
            cacheLimitGb={mountState.cacheLimitGb}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={() => hasPrev && setSelectedVideo(playlist[currentIndex - 1])}
            onNext={() => hasNext && setSelectedVideo(playlist[currentIndex + 1])}
            onClose={handleClosePlayer}
          />
        </main>
      </div>
    </div>
  );
}
