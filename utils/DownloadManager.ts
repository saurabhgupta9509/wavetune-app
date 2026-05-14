import * as SQLite from 'expo-sqlite';
import Constants, { ExecutionEnvironment } from 'expo-constants';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

const getRNFS = () => {
  if (isExpoGo) return null;
  try {
    return eval('require')('react-native-fs');
  } catch (e) {
    return null;
  }
};

const RNFS = getRNFS();

const db = SQLite.openDatabaseSync('wavetune.db');

export interface DownloadedTrack {
  id: string;
  title: string;
  artist: string;
  artwork: string;
  localPath: string;
  duration: number;
  type: 'audio' | 'video';
}

export class DownloadManager {
  static async init() {
    if (!RNFS) {
      console.log('RNFS not available (Expo Go). Skipping file system initialization.');
      return;
    }

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS downloads (
        id TEXT PRIMARY KEY,
        title TEXT,
        artist TEXT,
        artwork TEXT,
        localPath TEXT,
        duration INTEGER,
        type TEXT
      )
    `);
    
    // Create directory if it doesn't exist
    const dir = `${RNFS.ExternalStorageDirectoryPath}/Music/WaveTune`;
    const exists = await RNFS.exists(dir);
    if (!exists) {
      await RNFS.mkdir(dir);
    }
  }

  static async downloadTrack(track: any, streamUrl: string, type: 'audio' | 'video' = 'audio') {
    if (!RNFS) {
      throw new Error('Downloads are not supported in Expo Go. Please use a native build.');
    }

    const extension = type === 'audio' ? 'mp3' : 'mp4';
    const fileName = `${track.title.replace(/[^a-z0-9]/gi, '_')}_${track.id}.${extension}`;
    const localPath = `${RNFS.ExternalStorageDirectoryPath}/Music/WaveTune/${fileName}`;

    try {
      const download = RNFS.downloadFile({
        fromUrl: streamUrl,
        toFile: localPath,
        progress: (res) => {
          const progress = (res.bytesWritten / res.contentLength) * 100;
          console.log(`Download Progress: ${progress.toFixed(2)}%`);
        },
      });

      const result = await download.promise;
      if (result.statusCode === 200) {
        await this.saveMetadata({
          ...track,
          localPath,
          type
        });
        return localPath;
      }
    } catch (error) {
      console.error('Download Error:', error);
      throw error;
    }
  }

  private static async saveMetadata(track: DownloadedTrack) {
    await db.runAsync(
      'INSERT OR REPLACE INTO downloads (id, title, artist, artwork, localPath, duration, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [track.id, track.title, track.artist, track.artwork, track.localPath, track.duration, track.type]
    );
  }

  static async getDownloads(): Promise<DownloadedTrack[]> {
    const rows = await db.getAllAsync('SELECT * FROM downloads');
    return rows as DownloadedTrack[];
  }

  static async deleteDownload(id: string, localPath: string) {
    await db.runAsync('DELETE FROM downloads WHERE id = ?', [id]);
    if (!RNFS) return;
    
    const exists = await RNFS.exists(localPath);
    if (exists) {
      await RNFS.unlink(localPath);
    }
  }
}
