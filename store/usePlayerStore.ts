import { create } from 'zustand';
import axios from 'axios';
import { Audio } from 'expo-av';
import { DownloadManager } from '@/utils/DownloadManager';

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { API_BASE_URL } from '@/constants/Config';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Global expo-av instance
let expoAudioInstance = null;

// Use eval('require') instead of require to prevent Metro from statically analyzing 
// and bundling this in Expo Go, which causes crashes even if not executed.
const getTrackPlayer = () => {
  if (isExpoGo) return null;
  try {
    return eval('require')('react-native-track-player');
  } catch (e) {
    return null;
  }
};

type PlaybackStatus = 'idle' | 'loading' | 'buffering' | 'playing' | 'paused' | 'unavailable' | 'retrying' | 'error';

interface SourceMetadata {
  source: string;
  quality: string;
  isPreview: boolean;
  message?: string;
}

interface Track {
  id: string;
  title: string;
  artist: string;
  artwork: string;
  url?: string;
  duration?: number;
  sourceMetadata?: SourceMetadata;
}

interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  playbackStatus: PlaybackStatus;
  position: number;
  duration: number;
  queue: Track[];
  sourceMetadata: SourceMetadata | null;
  error: string | null;
  
  initPlayer: () => Promise<void>;
  setCurrentTrack: (track: Track, isRetry?: boolean) => Promise<void>;
  playPause: () => Promise<void>;
  nextTrack: () => Promise<void>;
  previousTrack: () => Promise<void>;
  seek: (position: number) => Promise<void>;
  setQueue: (tracks: Track[]) => Promise<void>;
  downloadCurrentTrack: () => Promise<void>;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  playbackStatus: 'idle',
  position: 0,
  duration: 0,
  queue: [],
  sourceMetadata: null,
  error: null,

  isInitialized: false,
  
  initPlayer: async () => {
    if (get().isInitialized) return;
    
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      set({ isInitialized: true });
      return;
    }

    try {
      await TrackPlayer.default.setupPlayer();
      await TrackPlayer.default.updateOptions({
        android: {
          appKilledPlaybackBehavior: TrackPlayer.AppKilledPlaybackBehavior?.StopPlaybackAndRemoveNotification || 0,
        },
        capabilities: [
          TrackPlayer.Capability?.Play || 0,
          TrackPlayer.Capability?.Pause || 1,
          TrackPlayer.Capability?.SkipToNext || 2,
          TrackPlayer.Capability?.SkipToPrevious || 3,
          TrackPlayer.Capability?.SeekTo || 4,
        ],
        compactCapabilities: [
          TrackPlayer.Capability?.Play || 0, 
          TrackPlayer.Capability?.Pause || 1, 
          TrackPlayer.Capability?.SkipToNext || 2
        ],
      });
      set({ isInitialized: true });
    } catch (e) {
      console.log('TrackPlayer init failed:', e.message);
    }
  },

  setCurrentTrack: async (track, isRetry = false) => {
    const TrackPlayer = getTrackPlayer();
    try {
      // FRONTEND SAFETY: Validate metadata
      if (!track.title || !track.artist || track.title === 'undefined' || track.artist === 'undefined') {
        set({ 
          playbackStatus: 'error', 
          error: 'Invalid track metadata. Cannot play.' 
        });
        return;
      }

      set({ 
        currentTrack: track, 
        playbackStatus: isRetry ? 'retrying' : 'loading', 
        isPlaying: false, 
        position: 0,
        error: null,
        sourceMetadata: null
      });
      
      // SAFE QUERY CONSTRUCTION
      const streamQuery = [track.title, track.artist]
        .filter(Boolean)
        .map(s => String(s).trim())
        .filter(s => s !== 'undefined' && s !== 'null')
        .join(' ');

      const query = encodeURIComponent(streamQuery);
      const response = await axios.get(`${API_BASE_URL}/stream/${track.id}?query=${query}`);
      const data = response.data;

      if (!data.playable) {
        set({ 
          playbackStatus: 'unavailable', 
          error: data.message || 'Track unavailable',
          sourceMetadata: null
        });
        return;
      }

      const streamUrl = data.url;
      const metadata = {
        source: data.source,
        quality: data.quality,
        isPreview: data.isPreview,
        message: data.message
      };

      set({ sourceMetadata: metadata });

      if (!TrackPlayer) {
        if (expoAudioInstance) await expoAudioInstance.unloadAsync();
        
        const { sound } = await Audio.Sound.createAsync(
          { uri: streamUrl },
          { shouldPlay: true },
          (status) => {
            if (status.isLoaded) {
              set({ 
                position: status.positionMillis, 
                duration: status.durationMillis || track.duration,
                isPlaying: status.isPlaying,
                playbackStatus: status.isBuffering ? 'buffering' : (status.isPlaying ? 'playing' : 'paused')
              });
            }
          }
        );
        expoAudioInstance = sound;
        return;
      }

      await TrackPlayer.default.reset();
      await TrackPlayer.default.add({
        id: track.id,
        url: streamUrl,
        title: track.title,
        artist: track.artist,
        artwork: track.artwork,
        duration: track.duration ? track.duration / 1000 : undefined,
      });
      await TrackPlayer.default.play();
      set({ playbackStatus: 'playing', isPlaying: true });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const msg = error.response?.data?.message || 'Playback temporarily unavailable';
        set({ playbackStatus: 'error', error: msg });
      } else {
        set({ playbackStatus: 'error', error: 'Failed to load stream. Please try again.' });
      }
    }
  },

  playPause: async () => {
    const { playbackStatus } = get();
    if (playbackStatus === 'unavailable' || playbackStatus === 'loading') return;

    const TrackPlayer = getTrackPlayer();
    
    if (!TrackPlayer) {
      if (expoAudioInstance) {
        const status = await expoAudioInstance.getStatusAsync();
        if (status.isPlaying) {
          await expoAudioInstance.pauseAsync();
          set({ isPlaying: false, playbackStatus: 'paused' });
        } else {
          await expoAudioInstance.playAsync();
          set({ isPlaying: true, playbackStatus: 'playing' });
        }
      }
      return;
    }

    const state = await TrackPlayer.default.getState();
    if (state === TrackPlayer.State.Playing) {
      await TrackPlayer.default.pause();
      set({ isPlaying: false, playbackStatus: 'paused' });
    } else {
      await TrackPlayer.default.play();
      set({ isPlaying: true, playbackStatus: 'playing' });
    }
  },

  seek: async (position) => {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      if (expoAudioInstance) {
        await expoAudioInstance.setPositionAsync(position);
      }
      return;
    }
    await TrackPlayer.default.seekTo(position / 1000);
  },

  nextTrack: async () => {
    const { queue, currentTrack } = get();
    const currentIndex = queue.findIndex((t) => t.id === currentTrack?.id);
    if (currentIndex !== -1 && currentIndex < queue.length - 1) {
      await get().setCurrentTrack(queue[currentIndex + 1]);
    }
  },

  previousTrack: async () => {
    const { queue, currentTrack } = get();
    const currentIndex = queue.findIndex((t) => t.id === currentTrack?.id);
    if (currentIndex > 0) {
      await get().setCurrentTrack(queue[currentIndex - 1]);
    }
  },

  downloadCurrentTrack: async () => {
    const { currentTrack, playbackStatus } = get();
    if (!currentTrack || playbackStatus === 'unavailable') return;

    try {
      const streamQuery = [currentTrack.title, currentTrack.artist]
        .filter(Boolean)
        .map(s => String(s).trim())
        .filter(s => s !== 'undefined' && s !== 'null')
        .join(' ');

      const query = encodeURIComponent(streamQuery);
      const response = await axios.get(`${API_BASE_URL}/stream/${currentTrack.id}?query=${query}`);
      const streamUrl = response.data.url;

      if (!streamUrl) throw new Error('No stream URL');

      await DownloadManager.init();
      const localPath = await DownloadManager.downloadTrack(currentTrack, streamUrl);
      alert('Download complete! Find it in your Music/WaveTune folder.');
    } catch (error) {
      if (axios.isAxiosError(error)) {
        alert(error.response?.data?.message || 'Download temporarily unavailable');
      } else {
        alert('Download failed. Please try again.');
      }
    }
  },

  setQueue: async (tracks) => set({ queue: tracks }),
}));
