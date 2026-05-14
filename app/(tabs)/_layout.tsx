import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Home, Search, Library, User } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { MiniPlayer } from '@/components/MiniPlayer';

export default function TabLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: Colors.dark.background }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors.dark.tint,
          tabBarInactiveTintColor: Colors.dark.muted,
          tabBarStyle: {
            backgroundColor: 'rgba(0,0,0,0.9)',
            borderTopWidth: 0,
            elevation: 0,
            height: 60,
            paddingBottom: 10,
          },
          headerShown: false,
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color }) => <Home size={24} color={color} />,
          }}
        />
        <Tabs.Screen
          name="two"
          options={{
            title: 'Search',
            tabBarIcon: ({ color }) => <Search size={24} color={color} />,
          }}
        />
      </Tabs>
      <MiniPlayer />
    </View>
  );
}
