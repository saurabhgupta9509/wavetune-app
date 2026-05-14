import React from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions } from 'react-native';
import Animated, { FadeIn, ScaleIn } from 'react-native-reanimated';
import { Colors } from '@/constants/Colors';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.4;

interface MusicCardProps {
  title: string;
  artist: string;
  artwork: string;
  onPress?: () => void;
}

export const MusicCard: React.FC<MusicCardProps> = ({ title, artist, artwork, onPress }) => {
  return (
    <Pressable onPress={onPress}>
      <Animated.View
        entering={FadeIn.duration(500)}
        style={styles.container}
      >
        <View style={styles.imageContainer}>
          <Image source={{ uri: artwork }} style={styles.image} />
          <View style={styles.overlay} />
        </View>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.artist} numberOfLines={1}>{artist}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    marginRight: 20,
    marginBottom: 10,
  },
  imageContainer: {
    width: CARD_WIDTH,
    height: CARD_WIDTH,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  info: {
    marginTop: 12,
    paddingHorizontal: 4,
  },
  title: {
    color: Colors.dark.text,
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.2,
  },
  artist: {
    color: Colors.dark.muted,
    fontSize: 13,
    marginTop: 4,
    opacity: 0.8,
  },
});
