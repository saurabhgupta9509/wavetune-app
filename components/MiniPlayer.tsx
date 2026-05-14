import React from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions } from 'react-native';
import { Play, Pause, SkipForward, SkipBack } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { usePlayerStore } from '@/store/usePlayerStore';
import { GlassView } from './GlassView';
import { Colors } from '@/constants/Colors';

const { width } = Dimensions.get('window');

export const MiniPlayer = () => {
  const { currentTrack, isPlaying, playPause, nextTrack } = usePlayerStore();
  const router = useRouter();

  if (!currentTrack) return null;

  return (
    <View style={styles.outerContainer}>
      <Pressable onPress={() => router.push('/player')}>
        <GlassView intensity={40} borderRadius={16} style={styles.container}>
          <Image source={{ uri: currentTrack.artwork }} style={styles.artwork} />
        
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{currentTrack.artist}</Text>
        </View>

        <View style={styles.controls}>
          <Pressable onPress={playPause} style={styles.controlButton}>
            {isPlaying ? (
              <Pause size={24} color={Colors.dark.text} fill={Colors.dark.text} />
            ) : (
              <Play size={24} color={Colors.dark.text} fill={Colors.dark.text} />
            )}
          </Pressable>
          <Pressable onPress={nextTrack} style={styles.controlButton}>
            <SkipForward size={24} color={Colors.dark.text} fill={Colors.dark.text} />
          </Pressable>
        </View>
        </GlassView>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    bottom: 90, // Above tab bar
    left: 10,
    right: 10,
    zIndex: 100,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    height: 64,
  },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: 8,
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '600',
  },
  artist: {
    color: Colors.dark.muted,
    fontSize: 12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  controlButton: {
    padding: 8,
  },
});
