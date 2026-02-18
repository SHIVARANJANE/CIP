import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LineChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import client from '../api/client';
import Button from '../components/Button';

const screenWidth = Dimensions.get('window').width;

const ApplianceDetailScreen = ({ route, navigation }) => {
    const { id } = route.params;
    const [appliance, setAppliance] = useState(null);
    const [graphData, setGraphData] = useState({ voltage: [], current: [], power: [] });
    const [nlpAnalysis, setNlpAnalysis] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [appRes, voltRes, currRes, powRes, nlpRes] = await Promise.all([
                client.get(`/appliances/${id}`),
                client.get(`/appliances/${id}/graph?metric=voltage`),
                client.get(`/appliances/${id}/graph?metric=current`),
                client.get(`/appliances/${id}/graph?metric=power`),
                client.get(`/appliances/${id}/nlp_analysis`)
            ]);

            setAppliance(appRes.data);
            setGraphData({
                voltage: voltRes.data,
                current: currRes.data,
                power: powRes.data
            });
            setNlpAnalysis(nlpRes.data);

        } catch (error) {
            Alert.alert("Error", "Failed to load details");
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadReport = async () => {
        setDownloading(true);
        try {
            const response = await client.get(`/reports/generate/${id}`);
            const { filename, pdf_base64 } = response.data;
            const fileUri = FileSystem.documentDirectory + filename;
            await FileSystem.writeAsStringAsync(fileUri, pdf_base64, { encoding: 'base64' });
            await Sharing.shareAsync(fileUri);
        } catch (error) {
            Alert.alert("Error", "Failed to download report");
        } finally {
            setDownloading(false);
        }
    };

    const handleDelete = () => {
        Alert.alert(
            "Delete Appliance",
            "Are you sure?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await client.delete(`/appliances/${id}`);
                            navigation.popToTop();
                        } catch (error) {
                            Alert.alert('Error', "Failed to delete");
                        }
                    }
                }
            ]
        );
    };

    const renderChart = (title, data, unit, color, yLabel) => {
        if (!data || data.length === 0) return null;

        // Downsample labels to avoid clutter (show every 10th label)
        const labels = data.map((d, i) => i % 10 === 0 ? d.time : '');
        const values = data.map(d => d.value);

        return (
            <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>{title}</Text>
                <View style={styles.chartWrapper}>
                    <Text style={[styles.axisLabel, { transform: [{ rotate: '-90deg' }] }]}>{yLabel} ({unit})</Text>
                    <LineChart
                        data={{
                            labels: labels,
                            datasets: [{ data: values }]
                        }}
                        width={screenWidth - 60}
                        height={220}
                        yAxisSuffix=""
                        yAxisInterval={1}
                        chartConfig={{
                            backgroundColor: "transparent",
                            backgroundGradientFrom: "#1E2923",
                            backgroundGradientFromOpacity: 0,
                            backgroundGradientTo: "#08130D",
                            backgroundGradientToOpacity: 0,
                            decimalPlaces: 1,
                            color: (opacity = 1) => color,
                            labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                            style: { borderRadius: 16 },
                            propsForDots: { r: "3", strokeWidth: "1", stroke: color }
                        }}
                        bezier
                        style={styles.chart}
                    />
                </View>
                <Text style={styles.xAxisLabel}>Time (minutes)</Text>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4facfe" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#0f0c29', '#302b63', '#24243e']} style={styles.background} />
            <ScrollView contentContainerStyle={styles.scroll}>

                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.title}>{appliance.name}</Text>
                        <Text style={styles.subtitle}>{appliance.category}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: appliance.status === 'Healthy' ? '#4CD964' : (appliance.status === 'Warning' ? '#FF9500' : '#FF3B30') }]}>
                        <Text style={styles.statusText}>{appliance.status}</Text>
                    </View>
                </View>

                {/* AI Diagnosis Card */}
                {nlpAnalysis && (
                    <LinearGradient colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']} style={styles.aiCard}>
                        <View style={styles.aiHeader}>
                            <Ionicons name="analytics" size={24} color="#00E5FF" />
                            <Text style={styles.aiTitle}>AI Diagnostics</Text>
                        </View>
                        <Text style={styles.aiText}>{nlpAnalysis.analysis}</Text>

                        <View style={styles.aiSection}>
                            <Text style={styles.aiLabel}>Suggestion:</Text>
                            <Text style={styles.aiValue}>{nlpAnalysis.suggestion}</Text>
                        </View>

                        <View style={styles.aiSection}>
                            <Text style={styles.aiLabel}>Estimated Repair Cost:</Text>
                            <Text style={styles.aiCost}>{nlpAnalysis.estimated_cost}</Text>
                        </View>
                    </LinearGradient>
                )}

                {/* Stats Row */}
                <View style={styles.statsContainer}>
                    <View style={styles.statBox}>
                        <Ionicons name="heart-outline" size={20} color="#FFD700" />
                        <Text style={styles.statValue}>{appliance.health_score}%</Text>
                        <Text style={styles.statLabel}>Health</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Ionicons name="flash-outline" size={20} color="#4facfe" />
                        <Text style={styles.statValue}>{appliance.power_rating}W</Text>
                        <Text style={styles.statLabel}>Rating</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Ionicons name="toggle-outline" size={20} color="#FF4081" />
                        <Text style={styles.statValue}>{appliance.current_mode}</Text>
                        <Text style={styles.statLabel}>Mode</Text>
                    </View>
                </View>

                {/* Charts */}
                {renderChart("Input Voltage", graphData.voltage, "V", "rgba(0, 229, 255, 1)", "Voltage")}
                {renderChart("Input Current", graphData.current, "A", "rgba(255, 64, 129, 1)", "Current")}
                {renderChart("Power Consumption", graphData.power, "W", "rgba(255, 215, 0, 1)", "Power")}

                {/* Actions */}
                <View style={styles.actionContainer}>
                    <Button
                        title="Edit Details"
                        onPress={() => navigation.navigate('EditAppliance', { appliance })}
                        style={{ backgroundColor: '#4facfe', marginBottom: 10 }}
                    />
                    <Button
                        title={downloading ? "Generating..." : "Download Report"}
                        onPress={handleDownloadReport}
                        style={{ backgroundColor: '#00b09b', marginBottom: 10 }}
                    />
                    <Button
                        title="Delete System"
                        onPress={handleDelete}
                        style={{ backgroundColor: '#FF3B30' }}
                    />
                </View>

            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0f0c29' },
    background: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f0c29' },
    scroll: { padding: 20 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30, marginTop: 40 },
    backBtn: { padding: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 10 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
    subtitle: { fontSize: 14, color: '#aaa' },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    statusText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },

    aiCard: { padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(0, 229, 255, 0.3)', marginBottom: 30 },
    aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    aiTitle: { fontSize: 18, fontWeight: 'bold', color: '#00E5FF', marginLeft: 10 },
    aiText: { color: '#ddd', fontSize: 14, lineHeight: 22, marginBottom: 15 },
    aiSection: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 10 },
    aiLabel: { color: '#aaa', fontSize: 14 },
    aiValue: { color: '#fff', fontSize: 14, fontWeight: 'bold', flex: 1, textAlign: 'right', marginLeft: 10 },
    aiCost: { color: '#FFD700', fontSize: 16, fontWeight: 'bold', flex: 1, textAlign: 'right', marginLeft: 10 },

    statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
    statBox: { width: '30%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 15, padding: 15, alignItems: 'center' },
    statValue: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginVertical: 5 },
    statLabel: { fontSize: 12, color: '#aaa' },

    chartContainer: { marginBottom: 30, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 16, padding: 10 },
    chartTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 10, textAlign: 'center' },
    chartWrapper: { flexDirection: 'row', alignItems: 'center' },
    axisLabel: { color: '#aaa', fontSize: 10, width: 20, textAlign: 'center', marginRight: -10 },
    xAxisLabel: { color: '#aaa', fontSize: 10, textAlign: 'center', marginTop: 5 },
    chart: { borderRadius: 16 },

    actionContainer: { marginBottom: 50 },
});

export default ApplianceDetailScreen;
