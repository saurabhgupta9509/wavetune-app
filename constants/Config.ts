import Constants from 'expo-constants';

// Dynamically extract the Metro packager host IP address so that WaveTune
// automatically connects to the correct backend server regardless of what
// Wi-Fi/network you are connected to.
const getApiBaseUrl = () => {
  const hostUri = Constants.expoConfig?.hostUri; // e.g., "192.168.1.107:8081"
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    // Check if it's a valid IP (not localhost/127.0.0.1) to ensure physical device compatibility
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:5000/api`;
    }
  }
  // Fallback to the current Wi-Fi IPv4 address on this network
  return 'http://192.168.1.107:5000/api';
};

export const API_BASE_URL = getApiBaseUrl();
console.log('[WaveTune] API_BASE_URL dynamically resolved to:', API_BASE_URL);
