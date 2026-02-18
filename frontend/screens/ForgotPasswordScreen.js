import React, { useState } from 'react';
import { View, Text, TextInput, Alert, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import client from '../api/client';
import Button from '../components/Button';

const ForgotPasswordScreen = ({ navigation }) => {
    const [email, setEmail] = useState('');

    const handleReset = async () => {
        try {
            await client.post('/auth/forgot-password', { email });
            Alert.alert("Check Email", "Reset token sent (check backend logs for mock token)");
            navigation.navigate('ResetPassword');
        } catch (error) {
            Alert.alert("Error", error.response?.data?.detail || "Request failed");
        }
    };

    return (
        <LinearGradient colors={['#200122', '#6f0000']} style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.title}>Reset Password</Text>
                <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Enter your email"
                    placeholderTextColor="#aaa"
                />
                <Button title="Send Reset Link" onPress={handleReset} />
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    card: { width: '85%', padding: 25, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 20, textAlign: 'center' },
    input: { backgroundColor: 'rgba(0,0,0,0.3)', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 20 }
});

export default ForgotPasswordScreen;
