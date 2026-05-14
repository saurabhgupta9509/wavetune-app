import { create } from 'zustand';
import axios from 'axios';
import { Audio } from 'expo-av';
import { DownloadManager } from '@/utils/DownloadManager';

import Constants, { ExecutionEnvironment } from 'expo-constants';

const API_BASE_URL = 'http://192.168.1.109:5000/api';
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

interface Track {
  id: string;
  title: string;
  artist: string;
  artwork: string;
  url?: string;
  duration?: number;
}

interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  queue: Track[];
  
  initPlayer: () => Promise<void>;
  setCurrentTrack: (track: Track) => Promise<void>;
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
  position: 0,
  duration: 0,
  queue: [],

  initPlayer: async () => {
    const TrackPlayer = getTrackPlayer();
    if (!TrackPlayer) {
      console.log('TrackPlayer fallback: Initializing expo-av instead');
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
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
    } catch (e) {
      console.log('TrackPlayer init failed:', e.message);
    }
  },

  setCurrentTrack: async (track) => {
    const TrackPlayer = getTrackPlayer();
    try {
      set({ currentTrack: track, isPlaying: true, position: 0 });
      
      // Fetch real stream URL from backend
      const response = await axios.get(`${API_BASE_URL}/stream/${track.id}`);
      const streamUrl = response.data.url;

      if (!streamUrl) {
        throw new Error('Backend failed to provide a valid stream URL');
      }

      if (!TrackPlayer) {
        console.log('Playing via expo-av fallback');
        if (expoAudioInstance) {
          await expoAudioInstance.unloadAsync();
        }
        
        const { sound } = await Audio.Sound.createAsync(
          { uri: streamUrl },
          { shouldPlay: true },
          (status) => {
            if (status.isLoaded) {
              set({ 
                position: status.positionMillis, 
                duration: status.durationMillis || track.duration,
                isPlaying: status.isPlaying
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
        duration: track.duration / 1000,
      });
      await TrackPlayer.default.play();
    } catch (error) {
      console.error('Error setting track:', error);
    }
  },

  playPause: async () => {
    const TrackPlayer = getTrackPlayer();
    
    if (!TrackPlayer) {
      if (expoAudioInstance) {
        const status = await expoAudioInstance.getStatusAsync();
        if (status.isPlaying) {
          await expoAudioInstance.pauseAsync();
          set({ isPlaying: false });
        } else {
          await expoAudioInstance.playAsync();
          set({ isPlaying: true });
        }
      }
      return;
    }

    const state = await TrackPlayer.default.getState();
    if (state === TrackPlayer.State.Playing) {
      await TrackPlayer.default.pause();
      set({ isPlaying: false });
    } else {
      await TrackPlayer.default.play();
      set({ isPlaying: true });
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
    const { currentTrack } = get();
    if (!currentTrack) return;

    try {
      console.log('Fetching stream URL for download...');
      const response = await axios.get(`${API_BASE_URL}/stream/${currentTrack.id}`);
      const streamUrl = response.data.url;

      if (!streamUrl) throw new Error('No stream URL');

      await DownloadManager.init();
      const localPath = await DownloadManager.downloadTrack(currentTrack, streamUrl);
      console.log('Download complete:', localPath);
      alert('Download complete! Find it in your Music/WaveTune folder.');
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed. Please try again.');
    }
  },

  setQueue: async (tracks) => set({ queue: tracks }),
}));
