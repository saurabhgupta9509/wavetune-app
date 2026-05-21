import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions, ScrollView, ActivityIndicator, PermissionsAndroid, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, ListMusic, Heart, Languages, Download, Video, Music as MusicIcon, AlertCircle, RefreshCw, Info, CheckCircle2 } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import Slider from '@react-native-community/slider';
import Animated, { useAnimatedStyle, withSpring, withRepeat, withTiming, useSharedValue, interpolate, Extrapolate, withSequence } from 'react-native-reanimated';
import { usePlayerStore } from '@/store/usePlayerStore';
import { Colors } from '@/constants/Colors';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoPlayer } from '@/components/VideoPlayer';
import { GlassView } from '@/components/GlassView';
import axios from 'axios';
import { API_BASE_URL } from '@/constants/Config';

const { width, height } = Dimensions.get('window');

const SourceBadge = ({ source, quality, isPreview }: { source?: string, quality?: string, isPreview?: boolean }) => {
  if (!source) return null;
  
  const getSourceColor = () => {
    switch(source.toLowerCase()) {
      case 'jamendo': return '#FF3366';
      case 'archive': return '#00A8FF';
      case 'spotify': return '#1DB954';
      case 'spotify_preview': return '#1DB954';
      default: return Colors.dark.tint;
    }
  };

  return (
    <View style={styles.badgeContainer}>
      <GlassView intensity={20} borderRadius={8} style={styles.badge}>
        <Text style={[styles.badgeText, { color: getSourceColor() }]}>
          {source.toUpperCase()}
        </Text>
      </GlassView>
      <GlassView intensity={20} borderRadius={8} style={styles.badge}>
        <Text style={styles.badgeText}>
          {isPreview ? 'PREVIEW' : quality?.toUpperCase() || 'HQ'}
        </Text>
      </GlassView>
    </View>
  );
};

export default function PlayerScreen() {
  const router = useRouter();
  const { 
    currentTrack, 
    isPlaying, 
    playbackStatus, 
    sourceMetadata, 
    playPause, 
    nextTrack, 
    previousTrack, 
    position, 
    duration, 
    seek, 
    setCurrentTrack,
    downloadCurrentTrack,
    error 
  } = usePlayerStore();
  
  const [showLyrics, setShowLyrics] = useState(false);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [lyrics, setLyrics] = useState(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);

  const isLoading = playbackStatus === 'loading' || playbackStatus === 'retrying';
  const isUnavailable = playbackStatus === 'unavailable';
  const isError = playbackStatus === 'error';

  useEffect(() => {
    if (isVideoMode && isPlaying) {
      playPause();
    }
  }, [isVideoMode]);

  const albumArtScale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (isPlaying && playbackStatus === 'playing') {
      albumArtScale.value = withRepeat(withTiming(1.05, { duration: 1000 }), -1, true);
    } else {
      albumArtScale.value = withSpring(1);
    }
  }, [isPlaying, playbackStatus]);

  useEffect(() => {
    if (isLoading) {
      opacity.value = withRepeat(withTiming(0.6, { duration: 800 }), -1, true);
    } else {
      opacity.value = withTiming(1);
    }
  }, [isLoading]);

  const animatedArtStyle = useAnimatedStyle(() => ({
    transform: [{ scale: albumArtScale.value }],
    opacity: opacity.value,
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

  const onRetry = () => {
    if (currentTrack) {
      setCurrentTrack(currentTrack, true);
    }
  };

  if (!currentTrack) return null;

  const formatTime = (millis: number) => {
    if (!millis) return '0:00';
    const totalSeconds = millis / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      {/* BACKGROUND BLUR EFFECT */}
      <Image 
        source={{ uri: currentTrack?.artwork || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80' }} 
        style={StyleSheet.absoluteFill}
        blurRadius={Platform.OS === 'ios' ? 40 : 20}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.4)', 'rgba(0,0,0,0.8)', '#000000']}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.headerButton}>
            <ChevronDown size={28} color="#FFF" />
          </Pressable>
          <Text style={styles.headerTitle}>Now Playing</Text>
          <Pressable style={styles.headerButton}>
            <ListMusic size={24} color="#FFF" />
          </Pressable>
        </View>

        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          style={{ flex: 1 }}
        >
          {/* SOURCE BADGE */}
          <SourceBadge 
            source={sourceMetadata?.source || currentTrack?.sourceMetadata?.source} 
            quality={sourceMetadata?.quality || currentTrack?.sourceMetadata?.quality} 
            isPreview={sourceMetadata?.isPreview || currentTrack?.sourceMetadata?.isPreview} 
          />

          <View style={styles.modeToggleContainer}>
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
                <VideoPlayer videoId={currentTrack?.id} />
              </View>
            ) : !showLyrics ? (
              <Animated.View style={[styles.artworkContainer, animatedArtStyle]}>
                <Image 
                  source={{ uri: currentTrack?.artwork || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80' }} 
                  style={styles.artwork} 
                />
                {isLoading && (
                  <View style={styles.loaderOverlay}>
                    <ActivityIndicator size="large" color="#fff" />
                  </View>
                )}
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
        </ScrollView>

        <View style={styles.trackInfo}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>{currentTrack?.title || 'Unknown Track'}</Text>
              <Text style={styles.artist} numberOfLines={1}>{currentTrack?.artist || 'Unknown Artist'}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={downloadCurrentTrack} style={styles.actionButton} disabled={isUnavailable}>
                <Download size={26} color={isUnavailable ? Colors.dark.muted : Colors.dark.text} />
              </Pressable>
              <Pressable style={styles.actionButton}>
                <Heart size={28} color={Colors.dark.text} />
              </Pressable>
            </View>
          </View>

          {isUnavailable && (
            <GlassView intensity={20} style={styles.unavailableBox}>
              <AlertCircle size={20} color="#FF3366" />
              <Text style={styles.unavailableText}>{error || 'Unavailable on legal sources'}</Text>
              <Pressable onPress={() => setCurrentTrack(currentTrack, true)} style={styles.retryButton}>
                <RefreshCw size={16} color="#fff" />
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </GlassView>
          )}
        </View>

        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration || 100}
            value={position}
            onSlidingComplete={seek}
            disabled={isUnavailable || isLoading}
            minimumTrackTintColor={isUnavailable ? Colors.dark.muted : Colors.dark.tint}
            maximumTrackTintColor="rgba(255,255,255,0.2)"
            thumbTintColor={isUnavailable ? 'transparent' : '#fff'}
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <Text style={styles.timeText}>{formatTime(duration || 0)}</Text>
          </View>
        </View>

        <View style={styles.controls}>
          <Pressable disabled={isUnavailable}>
            <Shuffle size={24} color={isUnavailable ? Colors.dark.muted : Colors.dark.muted} />
          </Pressable>
          <Pressable onPress={previousTrack} disabled={isLoading}>
            <SkipBack size={36} color={Colors.dark.text} fill={Colors.dark.text} />
          </Pressable>
          <Pressable 
            onPress={playPause} 
            style={[styles.playButton, isUnavailable && styles.disabledPlayButton]}
            disabled={isUnavailable || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : isPlaying ? (
              <Pause size={42} color="white" fill="white" />
            ) : (
              <Play size={42} color="white" fill="white" style={{ marginLeft: 4 }} />
            )}
          </Pressable>
          <Pressable onPress={nextTrack} disabled={isLoading}>
            <SkipForward size={36} color={Colors.dark.text} fill={Colors.dark.text} />
          </Pressable>
          <Pressable disabled={isUnavailable}>
            <Repeat size={24} color={isUnavailable ? Colors.dark.muted : Colors.dark.muted} />
          </Pressable>
        </View>

        {sourceMetadata?.message && (
          <View style={styles.footerInfo}>
            <Info size={14} color={Colors.dark.muted} />
            <Text style={styles.footerText}>{sourceMetadata.message}</Text>
          </View>
        )}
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
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 60,
  },
  modeToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
    marginVertical: 15,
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
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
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
    marginTop: 20,
  },
  badgeContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#fff',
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
  unavailableBox: {
    marginTop: 20,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 15,
  },
  unavailableText: {
    color: '#fff',
    fontSize: 13,
    flex: 1,
    fontWeight: '500',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.tint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  retryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sliderContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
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
    marginTop: 20,
    marginBottom: 20,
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
  disabledPlayButton: {
    backgroundColor: '#333',
    shadowOpacity: 0,
    elevation: 0,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 20,
  },
  footerText: {
    color: Colors.dark.muted,
    fontSize: 12,
    fontWeight: '500',
  },
});
