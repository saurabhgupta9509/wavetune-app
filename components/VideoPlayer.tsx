import React from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

const { width } = Dimensions.get('window');
const VIDEO_HEIGHT = width * 0.5625; // 16:9 aspect ratio

interface VideoPlayerProps {
  videoId: string;
  onReady?: () => void;
  onChangeState?: (state: string) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ videoId, onReady, onChangeState }) => {
  return (
    <View style={styles.container}>
      <YoutubePlayer
        height={VIDEO_HEIGHT}
        play={true}
        videoId={videoId}
        onReady={onReady}
        onChangeState={onChangeState}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000',
  },
});
