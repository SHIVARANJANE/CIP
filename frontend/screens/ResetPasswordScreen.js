import React, { useState } from 'react';
import { View, Text, TextInput, Alert, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import client from '../api/client';
import Button from '../components/Button';

const ResetPasswordScreen = ({ navigation }) => {
    const [token, setToken] = useState('');
    const [newPassword, setNewPassword] = useState('');

    const handleSubmit = async () => {
        try {
            await client.post('/auth/reset-password', { token, new_password: newPassword });
            Alert.alert("Success", "Password Updated! Please login.");
            navigation.popToTop(); // Go to Login
        } catch (error) {
            Alert.alert("Error", error.response?.data?.detail || "Failed to update password");
        }
    };

    return (
        <LinearGradient colors={['#200122', '#6f0000']} style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.title}>New Password</Text>

                <Text style={styles.label}>Reset Token (Check Server Logs/Email)</Text>
                <TextInput style={styles.input} value={token} onChangeText={setToken} placeholder="Paste Token Here" placeholderTextColor="#aaa" />

                <Text style={styles.label}>New Password</Text>
                <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="New Connection Password" placeholderTextColor="#aaa" />

                <Button title="Update Password" onPress={handleSubmit} style={{ marginTop: 20 }} />
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: { width: '85%', padding: 25, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 20, textAlign: 'center' },
    label: { color: '#bbb', marginBottom: 5, fontSize: 14 },
    input: { backgroundColor: 'rgba(0,0,0,0.3)', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 20 }
});

export default ResetPasswordScreen;
