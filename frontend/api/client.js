import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// CHANGE THIS TO YOUR COMPUTER/RPI IP ADDRESS
// For Android Emulator use 'http://10.0.2.2:8000'
// For iOS Simulator use 'http://localhost:8000'
// For Physical Device via Expo Go, use your PC's LAN IP e.g. 'http://192.168.1.5:8000'
const API_URL = 'http://192.168.33.223:8000';

const client = axios.create({
    baseURL: API_URL,
});

client.interceptors.request.use(async (config) => {
    console.log(`[API] Requesting: ${config.baseURL}${config.url}`);
    const token = await SecureStore.getItemAsync('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

export default client;
export { API_URL };
