import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions, ScrollView, ActivityIndicator, PermissionsAndroid, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, ListMusic, Heart, Languages, Download, Video, Music as MusicIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import Slider from '@react-native-community/slider';
import Animated, { useAnimatedStyle, withSpring, withRepeat, withTiming, useSharedValue, interpolate, Extrapolate } from 'react-native-reanimated';
import { usePlayerStore } from '@/store/usePlayerStore';
import { Colors } from '@/constants/Colors';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoPlayer } from '@/components/VideoPlayer';
import axios from 'axios';

const { width, height } = Dimensions.get('window');
const API_BASE_URL = 'http://192.168.1.109:5000/api';

export default function PlayerScreen() {
  const router = useRouter();
  const { currentTrack, isPlaying, playPause, nextTrack, previousTrack, position, duration, seek, downloadCurrentTrack } = usePlayerStore();
  const [showLyrics, setShowLyrics] = useState(false);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [lyrics, setLyrics] = useState(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  useEffect(() => {
    // Pause audio player if we switch to video mode
    if (isVideoMode && isPlaying) {
      playPause();
    }
  }, [isVideoMode]);

  const albumArtScale = useSharedValue(1);

  useEffect(() => {
    if (isPlaying) {
      albumArtScale.value = withRepeat(withTiming(1.05, { duration: 1000 }), -1, true);
    } else {
      albumArtScale.value = withSpring(1);
    }
  }, [isPlaying]);

  const animatedArtStyle = useAnimatedStyle(() => ({
    transform: [{ scale: albumArtScale.value }],
  }));

  useEffect(() => {
    if (currentTrack && showLyrics) {
      fetchLyrics();
    }
  }, [currentTrack, showLyrics]);

  const fetchLyrics = async () => {
    setLoadingLyrics(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/lyrics`, {
        params: { title: currentTrack.title, artist: currentTrack.artist }
      });
      setLyrics(response.data);
    } catch (error) {
      setLyrics({ lyrics: { lines: [{ words: 'Lyrics not available for this track' }] } });
    } finally {
      setLoadingLyrics(false);
    }
  };

  const requestStoragePermission = async () => {
    if (Platform.OS !== 'android') return true;
    
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        {
          title: 'Storage Permission',
          message: 'WaveTune needs access to your storage to download songs.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  const onDownload = async () => {
    const hasPermission = await requestStoragePermission();
    if (hasPermission) {
      downloadCurrentTrack();
    } else {
      alert('Storage permission denied. Cannot download.');
    }
  };

  if (!currentTrack) return null;

  const formatTime = (millis: number) => {
    const totalSeconds = millis / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <Image 
        source={{ uri: currentTrack.artwork }} 
        style={[StyleSheet.absoluteFill, { opacity: 0.4 }]} 
        blurRadius={50} 
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.3)', '#000000']}
        style={StyleSheet.absoluteFill}
      />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <ChevronDown size={28} color={Colors.dark.text} />
          </Pressable>
          <View style={styles.modeToggle}>
            <Pressable 
              onPress={() => setIsVideoMode(false)}
              style={[styles.modeButton, !isVideoMode && styles.activeModeButton]}
            >
              <MusicIcon size={18} color={!isVideoMode ? '#fff' : Colors.dark.muted} />
              <Text style={[styles.modeText, !isVideoMode && styles.activeModeText]}>Song</Text>
            </Pressable>
            <Pressable 
              onPress={() => setIsVideoMode(true)}
              style={[styles.modeButton, isVideoMode && styles.activeModeButton]}
            >
              <Video size={18} color={isVideoMode ? '#fff' : Colors.dark.muted} />
              <Text style={[styles.modeText, isVideoMode && styles.activeModeText]}>Video</Text>
            </Pressable>
          </View>
          <Pressable onPress={() => setShowLyrics(!showLyrics)} style={[styles.iconButton, showLyrics && styles.activeIconButton]}>
            <Languages size={24} color={showLyrics ? Colors.dark.tint : Colors.dark.text} />
          </Pressable>
        </View>

        <View style={styles.contentContainer}>
          {isVideoMode ? (
            <View style={styles.videoContainer}>
              <VideoPlayer videoId={currentTrack.id} />
            </View>
          ) : !showLyrics ? (
            <Animated.View style={[styles.artworkContainer, animatedArtStyle]}>
              <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} />
            </Animated.View>
          ) : (
            <View style={styles.lyricsContainer}>
              {loadingLyrics ? (
                <ActivityIndicator size="large" color={Colors.dark.tint} />
              ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.lyricsScrollContent}>
                  {lyrics?.lyrics?.lines?.map((line: any, index: number) => (
                    <Text key={index} style={styles.lyricsLine}>{line.words}</Text>
                  )) || <Text style={styles.lyricsLine}>No lyrics found</Text>}
                </ScrollView>
              )}
            </View>
          )}
        </View>

        <View style={styles.trackInfo}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
              <Text style={styles.artist} numberOfLines={1}>{currentTrack.artist}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={onDownload} style={styles.actionButton}>
                <Download size={26} color={Colors.dark.text} />
              </Pressable>
              <Pressable style={styles.actionButton}>
                <Heart size={28} color={Colors.dark.text} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration || 100}
            value={position}
            onSlidingComplete={seek}
            minimumTrackTintColor={Colors.dark.tint}
            maximumTrackTintColor="rgba(255,255,255,0.2)"
            thumbTintColor="#fff"
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <Text style={styles.timeText}>{formatTime(duration || 0)}</Text>
          </View>
        </View>

        <View style={styles.controls}>
          <Pressable>
            <Shuffle size={24} color={Colors.dark.muted} />
          </Pressable>
          <Pressable onPress={previousTrack}>
            <SkipBack size={36} color={Colors.dark.text} fill={Colors.dark.text} />
          </Pressable>
          <Pressable onPress={playPause} style={styles.playButton}>
            {isPlaying ? (
              <Pause size={42} color="white" fill="white" />
            ) : (
              <Play size={42} color="white" fill="white" style={{ marginLeft: 4 }} />
            )}
          </Pressable>
          <Pressable onPress={nextTrack}>
            <SkipForward size={36} color={Colors.dark.text} fill={Colors.dark.text} />
          </Pressable>
          <Pressable>
            <Repeat size={24} color={Colors.dark.muted} />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 60,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    padding: 4,
  },
  modeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  activeModeButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  modeText: {
    color: Colors.dark.muted,
    fontSize: 12,
    fontWeight: 'bold',
  },
  activeModeText: {
    color: '#fff',
  },
  iconButton: {
    padding: 8,
  },
  activeIconButton: {
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    borderRadius: 12,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artworkContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.8,
    shadowRadius: 40,
    elevation: 25,
  },
  artwork: {
    width: width * 0.82,
    height: width * 0.82,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 16/9,
    justifyContent: 'center',
  },
  lyricsContainer: {
    width: width * 0.9,
    height: height * 0.5,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 30,
    padding: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  lyricsScrollContent: {
    paddingBottom: 40,
  },
  lyricsLine: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 24,
    lineHeight: 32,
    textAlign: 'center',
    opacity: 0.8,
  },
  trackInfo: {
    paddingHorizontal: 30,
    marginTop: 30,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  artist: {
    color: Colors.dark.muted,
    fontSize: 18,
    marginTop: 6,
    opacity: 0.8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  actionButton: {
    padding: 4,
  },
  sliderContainer: {
    paddingHorizontal: 20,
    marginTop: 30,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: -8,
  },
  timeText: {
    color: Colors.dark.muted,
    fontSize: 12,
    fontWeight: '500',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 35,
    marginTop: 30,
    marginBottom: 40,
  },
  playButton: {
    width: 85,
    height: 85,
    borderRadius: 42.5,
    backgroundColor: Colors.dark.tint,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.dark.tint,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
});
