import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, Alert, StatusBar, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import client from '../api/client';
import ApplianceCard from '../components/ApplianceCard';
import Button from '../components/Button';
import { useFocusEffect } from '@react-navigation/native';


const DashboardScreen = ({ navigation }) => {
    const [appliances, setAppliances] = useState([]);
    const [metrics, setMetrics] = useState({ total_power: 0, avg_voltage: 0, total_current: 0 });
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [criticalAppliances, setCriticalAppliances] = useState([]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [appResponse, metricResponse] = await Promise.all([
                client.get('/appliances/'),
                client.get('/appliances/dashboard/metrics')
            ]);
            setAppliances(appResponse.data);
            setMetrics(metricResponse.data);

            // Filter for notifications
            const critical = appResponse.data.filter(a => a.status === 'Critical' || a.status === 'Warning');
            setCriticalAppliances(critical);

        } catch (error) {
            console.log(error);
            // fail silently or show small toast
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchData();
        }, [])
    );

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#0f0c29', '#302b63', '#24243e']} style={styles.background} />
            <StatusBar barStyle="light-content" />

            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Welcome Home</Text>
                    <Text style={styles.subtitle}>Smart Energy Monitor</Text>
                </View>
                <View style={styles.headerRight}>
                    <TouchableOpacity style={styles.notificationBtn} onPress={() => setModalVisible(true)}>
                        <Ionicons name="notifications-outline" size={28} color="#fff" />
                        {criticalAppliances.length > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{criticalAppliances.length}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate('Profile')}>
                        <Ionicons name="person-circle-outline" size={32} color="#fff" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Overall Metrics */}
            <View style={styles.metricsContainer}>
                <LinearGradient colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']} style={styles.metricCard}>
                    <Ionicons name="flash" size={24} color="#FFD700" />
                    <Text style={styles.metricValue}>{metrics.total_power} W</Text>
                    <Text style={styles.metricLabel}>Input Power</Text>
                </LinearGradient>
                <LinearGradient colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']} style={styles.metricCard}>
                    <Ionicons name="speedometer" size={24} color="#00E5FF" />
                    <Text style={styles.metricValue}>{metrics.avg_voltage} V</Text>
                    <Text style={styles.metricLabel}>Voltage</Text>
                </LinearGradient>
                <LinearGradient colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']} style={styles.metricCard}>
                    <Ionicons name="pulse" size={24} color="#FF4081" />
                    <Text style={styles.metricValue}>{metrics.total_current} A</Text>
                    <Text style={styles.metricLabel}>Input Current</Text>
                </LinearGradient>
            </View>

            <Text style={styles.sectionTitle}>My Appliances</Text>

            <FlatList
                data={appliances}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <ApplianceCard appliance={item} onPress={() => navigation.navigate('Detail', { id: item.id })} />
                )}
                contentContainerStyle={styles.list}
                refreshing={loading}
                onRefresh={fetchData}
            />

            <View style={styles.fabContainer}>
                <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddAppliance')}>
                    <LinearGradient colors={['#4facfe', '#00f2fe']} style={styles.fabGradient}>
                        <Ionicons name="add" size={30} color="#fff" />
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            {/* Notifications Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>System Alerts</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#fff" />
                            </TouchableOpacity>
                        </View>
                        {criticalAppliances.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="checkmark-circle" size={50} color="#4CD964" />
                                <Text style={styles.emptyText}>All systems healthy</Text>
                            </View>
                        ) : (
                            <ScrollView>
                                {criticalAppliances.map((app, index) => (
                                    <TouchableOpacity
                                        key={app.id || index}
                                        style={styles.alertItem}
                                        onPress={() => {
                                            setModalVisible(false);
                                            navigation.navigate('Detail', { id: app.id });
                                        }}
                                    >
                                        <View style={[styles.alertIcon, { backgroundColor: app.status === 'Critical' ? 'rgba(255, 59, 48, 0.2)' : 'rgba(255, 149, 0, 0.2)' }]}>
                                            <Ionicons name={app.status === 'Critical' ? "alert-circle" : "warning"} size={24} color={app.status === 'Critical' ? '#FF3B30' : '#FF9500'} />
                                        </View>
                                        <View style={styles.alertText}>
                                            <Text style={styles.alertAppliance}>{app.name}</Text>
                                            <Text style={[styles.alertStatus, { color: app.status === 'Critical' ? '#FF3B30' : '#FF9500' }]}>
                                                {app.status} • Health: {app.health_score}%
                                            </Text>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color="#666" />
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f0c29',
    },
    background: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: '100%',
    },
    header: {
        paddingTop: 60,
        paddingHorizontal: 20,
        marginBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileBtn: {
        marginLeft: 15,
        padding: 5,
    },
    greeting: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
    },
    subtitle: {
        fontSize: 14,
        color: '#aab6c2',
    },
    notificationBtn: {
        padding: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 12,
    },
    badge: {
        position: 'absolute',
        top: -5,
        right: -5,
        backgroundColor: '#FF3B30',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#0f0c29',
    },
    badgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
    metricsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 30,
    },
    metricCard: {
        width: '31%',
        padding: 15,
        borderRadius: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    metricValue: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 10,
    },
    metricLabel: {
        color: '#aaa',
        fontSize: 12,
        marginTop: 5,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        paddingHorizontal: 20,
        marginBottom: 15,
    },
    list: {
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    fabContainer: {
        position: 'absolute',
        bottom: 30,
        right: 30,
    },
    fab: {
        width: 60,
        height: 60,
        borderRadius: 30,
        elevation: 8,
        shadowColor: '#4facfe',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
    },
    fabGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 30,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#1E1E2E',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '60%',
        width: '100%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
        paddingBottom: 15,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    emptyState: {
        alignItems: 'center',
        padding: 30,
    },
    emptyText: {
        marginTop: 10,
        color: '#666',
        fontSize: 16,
    },
    alertItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        marginBottom: 8,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 12,
        paddingHorizontal: 10,
    },
    alertIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    alertText: {
        flex: 1,
    },
    alertAppliance: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    alertStatus: {
        fontSize: 12,
        fontWeight: '600',
    },
});

export default DashboardScreen;
