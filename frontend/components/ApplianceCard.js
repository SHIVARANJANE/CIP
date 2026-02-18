import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const ApplianceCard = ({ appliance, onPress }) => {
    // Determine status color
    let statusColor = '#4CD964'; // Healthy
    let iconName = 'checkmark-circle';

    if (appliance.status === 'Warning') {
        statusColor = '#FF9500';
        iconName = 'alert-circle';
    } else if (appliance.status === 'Critical') {
        statusColor = '#FF3B30';
        iconName = 'warning';
    }

    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
            <LinearGradient
                colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                start={[0, 0]}
                end={[1, 1]}
                style={[styles.card, { borderColor: statusColor + '40' }]}
            >
                <View style={styles.header}>
                    <View style={styles.titleContainer}>
                        <View style={[styles.iconBox, { backgroundColor: statusColor + '20' }]}>
                            <Ionicons name="hardware-chip-outline" size={20} color={statusColor} />
                        </View>
                        <View>
                            <Text style={styles.name}>{appliance.name}</Text>
                            <Text style={styles.category}>{appliance.category}</Text>
                        </View>
                    </View>
                    <View style={[styles.badge, { backgroundColor: statusColor + '20', borderColor: statusColor }]}>
                        <Ionicons name={iconName} size={12} color={statusColor} style={{ marginRight: 4 }} />
                        <Text style={[styles.status, { color: statusColor }]}>{appliance.status}</Text>
                    </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.statsRow}>
                    <View style={styles.stat}>
                        <Text style={styles.label}>Power</Text>
                        <Text style={styles.value}>{appliance.power_rating} W</Text>
                    </View>
                    <View style={styles.statVerticalDivider} />
                    <View style={styles.stat}>
                        <Text style={styles.label}>Mode</Text>
                        <Text style={styles.value}>{appliance.current_mode}</Text>
                    </View>
                    <View style={styles.statVerticalDivider} />
                    <View style={styles.stat}>
                        <Text style={styles.label}>Health</Text>
                        <Text style={[styles.value, { color: appliance.health_score > 80 ? '#4CD964' : (appliance.health_score > 50 ? '#FF9500' : '#FF3B30') }]}>
                            {appliance.health_score}%
                        </Text>
                    </View>
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        borderRadius: 20,
        marginBottom: 15,
        borderWidth: 1,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
    },
    titleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    name: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    category: {
        color: '#aaa',
        fontSize: 12,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
    },
    status: {
        fontSize: 10,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        marginHorizontal: 15,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 15,
    },
    stat: {
        alignItems: 'center',
        flex: 1,
    },
    statVerticalDivider: {
        width: 1,
        backgroundColor: 'rgba(255,255,255,0.1)',
        height: '80%',
        alignSelf: 'center',
    },
    label: {
        color: '#888',
        fontSize: 10,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    value: {
        color: '#ddd',
        fontSize: 14,
        fontWeight: '600',
    },
});

export default ApplianceCard;

