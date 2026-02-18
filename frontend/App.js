import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { API_URL } from './api/client';
import { View, Text } from 'react-native';
import NotificationBanner from './components/NotificationBanner';

import * as Notifications from 'expo-notifications';
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import ResetPasswordScreen from './screens/ResetPasswordScreen';
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import DashboardScreen from './screens/DashboardScreen';
import AddApplianceScreen from './screens/AddApplianceScreen';
import EditApplianceScreen from './screens/EditApplianceScreen';
import ApplianceDetailScreen from './screens/ApplianceDetailScreen';
import ProfileScreen from './screens/ProfileScreen';

const Stack = createStackNavigator();

export default function App() {
  const [notification, setNotification] = useState({ visible: false, message: '' });

  useEffect(() => {
    // Setup Notification Handler
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    // Request Permissions
    (async () => {
      try {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
          console.log('Notification permissions not granted');
        }
      } catch (error) {
        console.log("Notification permission check failed (Expo Go limitation):", error);
      }
    })();

    // WebSocket Connection for Real-time Alerts
    const wsUrl = API_URL.replace('http', 'ws') + '/ws';
    let ws;

    // Simple retry mechanism
    const connect = () => {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('Connected to Notification Server');
      };

      ws.onmessage = async (e) => {
        console.log('Notification Received:', e.data);
        if (e.data.startsWith('ALERT:')) {
          const msg = e.data.replace('ALERT: ', '');

          // 1. Show In-App Banner
          setNotification({
            visible: true,
            message: msg
          });
          setTimeout(() => setNotification(prev => ({ ...prev, visible: false })), 6000);

          // 2. Trigger System Notification (Try-Catch for Expo Go safety)
          try {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: "Appliance Alert ⚠️",
                body: msg,
                sound: true,
                priority: Notifications.AndroidNotificationPriority.HIGH,
              },
              trigger: null, // Send immediately
            });
          } catch (err) {
            console.log("System notification skipped:", err);
          }
        }
      };

      ws.onerror = (e) => {
        // Silent error
      };

      ws.onclose = () => {
        // Reconnect after 5s? Maybe too complex for now.
      };
    };

    connect();

    return () => {
      if (ws) ws.close();
    };
  }, []);

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      {notification.visible && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9999 }}>
          <NotificationBanner
            visible={notification.visible}
            message={notification.message}
          />
        </View>
      )}
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: '#000' }
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="AddAppliance" component={AddApplianceScreen} />
        <Stack.Screen name="EditAppliance" component={EditApplianceScreen} />
        <Stack.Screen name="Detail" component={ApplianceDetailScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
