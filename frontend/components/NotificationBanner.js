import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';

const NotificationBanner = ({ message, visible, onHide }) => {
    const slideAnim = useRef(new Animated.Value(-100)).current;

    useEffect(() => {
        if (visible) {
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 500,
                useNativeDriver: true,
            }).start(() => {
                setTimeout(() => {
                    hide();
                }, 5000); // Hide after 5 seconds
            });
        }
    }, [visible]);

    const hide = () => {
        Animated.timing(slideAnim, {
            toValue: -100,
            duration: 500,
            useNativeDriver: true,
        }).start(() => {
            if (onHide) onHide();
        });
    };

    if (!visible) return null;

    return (
        <Animated.View style={[styles.banner, { transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.title}>⚠️ Appliance Alert</Text>
            <Text style={styles.details}>{message}</Text>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    banner: {
        position: 'absolute',
        top: 40,
        left: 20,
        right: 20,
        backgroundColor: '#dc3545', // Red for alert
        padding: 15,
        borderRadius: 10,
        zIndex: 1000,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 5,
    },
    title: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
        marginBottom: 5,
    },
    details: {
        color: '#fff',
        fontSize: 14,
    }
});

export default NotificationBanner;
