import React, { useEffect, useState } from 'react';
import { StyleSheet, ScrollView, View, Text, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Gradients } from '@/constants/Colors';
import { MusicCard } from '@/components/MusicCard';
import { GlassView } from '@/components/GlassView';
import { usePlayerStore } from '@/store/usePlayerStore';
import axios from 'axios';
import { API_BASE_URL } from '@/constants/Config';

export default function HomeScreen() {
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const { setCurrentTrack, setQueue } = usePlayerStore();

  useEffect(() => {
    fetchTrending();
  }, []);

  const fetchTrending = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/trending`);
      setTrending(response.data);
    } catch (error) {
      console.error('Error fetching trending:', error);
    } finally {
      setLoading(false);
    }
  };

  const onPlaySong = (song, list) => {
    setCurrentTrack(song);
    setQueue(list);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Good Evening</Text>
          <Text style={styles.subtitle}>Ready for some music?</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trending Now</Text>
          {loading ? (
            <ActivityIndicator size="large" color={Colors.dark.tint} style={{ marginTop: 20 }} />
          ) : (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              contentContainerStyle={styles.listContent}
            >
              {trending.map((item, index) => (
                <MusicCard
                  key={item.id || `trending-${index}`}
                  title={item.title}
                  artist={item.artist}
                  artwork={item.artwork}
                  onPress={() => onPlaySong(item, trending)}
                />
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Discover New</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.listContent}
          >
            {trending.slice().reverse().map((item, index) => (
              <MusicCard
                key={item.id || `discover-${index}`}
                title={item.title}
                artist={item.artist}
                artwork={item.artwork}
                onPress={() => onPlaySong(item, trending)}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Moods & Genres</Text>
          <View style={styles.genreGrid}>
            {[
              { label: 'Energy', color: '#FF4D4D' },
              { label: 'Chill', color: '#4D94FF' },
              { label: 'Focus', color: '#4DFF88' },
              { label: 'Romance', color: '#FF4DFF' },
            ].map((item, index) => (
              <GlassView key={index} style={[styles.genreCard, { backgroundColor: item.color + '20' }]} borderRadius={12}>
                <Text style={[styles.genreText, { color: item.color }]}>{item.label}</Text>
              </GlassView>
            ))}
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    padding: 20,
    marginTop: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.dark.text,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.dark.muted,
    marginTop: 4,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.dark.text,
    marginLeft: 20,
    marginBottom: 16,
  },
  listContent: {
    paddingLeft: 20,
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  genreCard: {
    width: '48%',
    height: 80,
    marginBottom: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  genreText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
