import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, FlatList, Pressable, Image, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search as SearchIcon, Mic, X } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { usePlayerStore } from '@/store/usePlayerStore';
import axios from 'axios';
import { API_BASE_URL } from '@/constants/Config';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState('song');
  const { setCurrentTrack, setQueue } = usePlayerStore();

  const categories = [
    { id: 'song', label: 'Songs' },
    { id: 'video', label: 'Videos' },
    { id: 'artist', label: 'Artists' },
    { id: 'album', label: 'Albums' },
    { id: 'playlist', label: 'Playlists' },
  ];

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (query.length > 2) {
        handleSearch();
      } else {
        setResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query, activeCategory]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/search?query=${query}&type=${activeCategory}`);
      setResults(response.data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onPlaySong = (song) => {
    if (song.type === 'artist' || song.type === 'album' || song.type === 'playlist') {
      // Future: Navigate to Artist/Album detail page
      alert(`Opening ${song.type}: ${song.title}`);
      return;
    }
    setCurrentTrack(song);
    setQueue(results.filter(r => r.type === 'song' || r.type === 'video'));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchHeader}>
        <View style={styles.searchBar}>
          <SearchIcon size={20} color={Colors.dark.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search songs, artists, albums..."
            placeholderTextColor={Colors.dark.muted}
            value={query}
            onChangeText={setQuery}
          />
          {loading ? (
            <ActivityIndicator size="small" color={Colors.dark.tint} />
          ) : query.length > 0 ? (
            <Pressable onPress={() => setQuery('')}>
              <X size={20} color={Colors.dark.muted} />
            </Pressable>
          ) : (
            <Mic size={20} color={Colors.dark.muted} />
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categories}>
          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              style={[
                styles.categoryChip,
                activeCategory === cat.id && styles.activeCategoryChip
              ]}
              onPress={() => setActiveCategory(cat.id)}
            >
              <Text style={[
                styles.categoryLabel,
                activeCategory === cat.id && styles.activeCategoryLabel
              ]}>
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={results}
        keyExtractor={(item, index) => item.id || `result-${index}`}
        renderItem={({ item }) => (
          <Pressable style={styles.resultItem} onPress={() => onPlaySong(item)}>
            <Image 
              source={{ uri: item.artwork || item.image || 'https://via.placeholder.com/150' }} 
              style={styles.resultArtwork} 
            />
            <View style={styles.resultInfo}>
              <Text style={styles.resultTitle} numberOfLines={1}>{item.title || item.name}</Text>
              <Text style={styles.resultArtist} numberOfLines={1}>{item.artist}</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {query.length > 0 ? 'No songs found' : 'Discover something new'}
              </Text>
            </View>
          )
        }
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  searchHeader: {
    padding: 20,
    backgroundColor: Colors.dark.background,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    marginBottom: 15,
  },
  categories: {
    flexDirection: 'row',
  },
  categoryChip: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.dark.surface,
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  activeCategoryChip: {
    backgroundColor: Colors.dark.tint,
    borderColor: Colors.dark.tint,
  },
  categoryLabel: {
    color: Colors.dark.muted,
    fontWeight: '600',
    fontSize: 14,
  },
  activeCategoryLabel: {
    color: '#000',
  },
  searchInput: {
    flex: 1,
    color: Colors.dark.text,
    fontSize: 16,
    marginLeft: 10,
  },
  listContent: {
    padding: 20,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultArtwork: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  resultInfo: {
    marginLeft: 15,
  },
  resultTitle: {
    color: Colors.dark.text,
    fontSize: 16,
    fontWeight: '600',
  },
  resultArtist: {
    color: Colors.dark.muted,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyText: {
    color: Colors.dark.muted,
    fontSize: 16,
  },
});
