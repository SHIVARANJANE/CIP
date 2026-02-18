import React, { useState } from 'react';
import { View, Text, TextInput, Alert, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import client from '../api/client';
import Button from '../components/Button';

const AddApplianceScreen = ({ navigation }) => {
    const [name, setName] = useState('');
    const [category, setCategory] = useState('');
    const [powerRating, setPowerRating] = useState('');
    const [standbyPower, setStandbyPower] = useState('');
    const [priority, setPriority] = useState('Medium'); // Default Medium

    // New Power Mode State
    const [availableModes, setAvailableModes] = useState(['Normal', 'Eco', 'Ultra Eco', 'Boost', 'Ultra Boost']);
    const [selectedModeName, setSelectedModeName] = useState(availableModes[0]);
    const [selectedModeValue, setSelectedModeValue] = useState('');
    const [configuredModes, setConfiguredModes] = useState([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const handleAddMode = () => {
        if (!selectedModeValue) {
            Alert.alert("Error", "Please enter a power value for this mode");
            return;
        }

        const newMode = { name: selectedModeName, value: parseFloat(selectedModeValue) };
        setConfiguredModes([...configuredModes, newMode]);

        // Remove from available
        const remaining = availableModes.filter(m => m !== selectedModeName);
        setAvailableModes(remaining);

        // Reset inputs
        if (remaining.length > 0) setSelectedModeName(remaining[0]);
        setSelectedModeValue('');
        setIsDropdownOpen(false);
    };

    const handleRemoveMode = (modeName) => {
        const mode = configuredModes.find(m => m.name === modeName);
        if (!mode) return;

        // Remove from configured
        setConfiguredModes(configuredModes.filter(m => m.name !== modeName));

        // Add back to available and sort standard order
        const standardOrder = ['Normal', 'Eco', 'Ultra Eco', 'Boost', 'Ultra Boost'];
        const newAvailable = [...availableModes, modeName].sort((a, b) => {
            return standardOrder.indexOf(a) - standardOrder.indexOf(b);
        });
        setAvailableModes(newAvailable);
        setSelectedModeName(newAvailable[0]);
    };

    const handleSubmit = async () => {
        try {
            // Construct modes object
            const modesMap = {
                "Standby": parseFloat(standbyPower) || 0.0,
                // "Active" isn't strictly needed if we have custom modes, 
                // but let's keep it as the max rated power usually.
                "Active": parseFloat(powerRating)
            };

            // Override/Extend with configured modes
            if (configuredModes.length > 0) {
                configuredModes.forEach(m => {
                    modesMap[m.name] = m.value;
                });
            } else {
                // If no modes configured, fallback to just one 'Normal' mode = powerRating
                // But user requirement says min 1 selection.
                Alert.alert("Requirement", "Please select at least 1 Power Mode (e.g. Normal)");
                return;
            }

            const payload = {
                name,
                category,
                power_rating: parseFloat(powerRating),
                priority: priority,
                modes: modesMap,
                current_mode: "Standby"
            };

            await client.post('/appliances/', payload);
            Alert.alert("Success", "Appliance Added!");
            navigation.goBack();
        } catch (error) {
            Alert.alert("Error", error.response?.data?.detail || "Failed to add appliance");
        }
    };

    return (
        <LinearGradient colors={['#200122', '#6f0000']} style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.header}>Add New Appliance</Text>
                </View>

                <View style={styles.form}>
                    <Text style={styles.label}>Appliance Name</Text>
                    <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Living Room AC" placeholderTextColor="#aaa" />

                    <Text style={styles.label}>Category</Text>
                    <TextInput style={styles.input} value={category} onChangeText={setCategory} placeholder="e.g. HVAC" placeholderTextColor="#aaa" />

                    <Text style={styles.label}>Max Power (Watts)</Text>
                    <TextInput style={styles.input} value={powerRating} onChangeText={setPowerRating} keyboardType="numeric" placeholder="e.g. 1500" placeholderTextColor="#aaa" />

                    <Text style={styles.label}>Standby Power (Watts)</Text>
                    <TextInput style={styles.input} value={standbyPower} onChangeText={setStandbyPower} keyboardType="numeric" placeholder="e.g. 5" placeholderTextColor="#aaa" />

                    <Text style={styles.label}>Priority (Low/Medium/High)</Text>
                    <TextInput style={styles.input} value={priority} onChangeText={setPriority} placeholder="e.g. High" placeholderTextColor="#aaa" />

                    {/* Dynamic Power Modes Section */}
                    <Text style={styles.sectionHeader}>Power Modes Configuration</Text>
                    <Text style={styles.subLabel}>Select a mode and define its power consumption.</Text>

                    {availableModes.length > 0 ? (
                        <View style={styles.modeInputContainer}>
                            {/* Fake Dropdown Trigger */}
                            <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsDropdownOpen(!isDropdownOpen)}>
                                <Text style={styles.dropdownText}>{selectedModeName}</Text>
                                <Text style={styles.dropdownArrow}>▼</Text>
                            </TouchableOpacity>

                            {isDropdownOpen && (
                                <View style={styles.dropdownList}>
                                    {availableModes.map(m => (
                                        <TouchableOpacity key={m} style={styles.dropdownItem} onPress={() => {
                                            setSelectedModeName(m);
                                            setIsDropdownOpen(false);
                                        }}>
                                            <Text style={styles.dropdownItemText}>{m}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            <TextInput
                                style={[styles.input, styles.halfInput]}
                                value={selectedModeValue}
                                onChangeText={setSelectedModeValue}
                                keyboardType="numeric"
                                placeholder="Watts"
                                placeholderTextColor="#aaa"
                            />

                            <Button title="+" onPress={handleAddMode} style={styles.addBtn} textStyle={{ fontSize: 20 }} />
                        </View>
                    ) : (
                        <Text style={styles.infoText}>All modes configured!</Text>
                    )}

                    {/* Configured Modes List (Chips) */}
                    <View style={styles.modesList}>
                        {configuredModes.map((mode, index) => (
                            <View key={index} style={styles.modeTag}>
                                <Text style={styles.modeTagText}>{mode.name}: {mode.value}W</Text>
                                <TouchableOpacity onPress={() => handleRemoveMode(mode.name)}>
                                    <Text style={styles.removeX}>✕</Text>
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>

                    <Button title="Save Appliance" onPress={handleSubmit} style={{ marginTop: 20 }} />
                </View>
            </ScrollView>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: { padding: 20 },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 40,
        marginBottom: 30
    },
    backButton: {
        marginRight: 20,
        padding: 5
    },
    header: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
    form: { backgroundColor: 'rgba(255,255,255,0.1)', padding: 20, borderRadius: 15 },
    label: { color: '#ccc', marginBottom: 5, fontSize: 16 },
    input: {
        backgroundColor: 'rgba(0,0,0,0.3)',
        color: '#fff',
        padding: 15,
        borderRadius: 8,
        marginBottom: 20,
        fontSize: 16
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#00E5FF',
        marginTop: 10,
        marginBottom: 5
    },
    subLabel: {
        color: '#aaa',
        fontSize: 12,
        marginBottom: 15
    },
    modeInputContainer: {
        flexDirection: 'row',
        zIndex: 1000,
        marginBottom: 15,
        alignItems: 'center'
    },
    dropdownTrigger: {
        flex: 2,
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: 15,
        borderRadius: 8,
        marginRight: 10,
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    dropdownText: { color: '#fff' },
    dropdownArrow: { color: '#aaa' },
    dropdownList: {
        position: 'absolute',
        top: 55,
        left: 0,
        width: '65%',
        backgroundColor: '#2e2e2e',
        borderRadius: 8,
        zIndex: 2000,
        elevation: 5
    },
    dropdownItem: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#444'
    },
    dropdownItemText: { color: '#fff' },
    halfInput: {
        flex: 1,
        marginBottom: 0,
        marginRight: 10
    },
    addBtn: {
        width: 50,
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 0
    },
    modesList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 20
    },
    modeTag: {
        flexDirection: 'row',
        backgroundColor: '#00E5FF',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 20,
        marginRight: 10,
        marginBottom: 10,
        alignItems: 'center'
    },
    modeTagText: {
        color: '#000',
        fontWeight: 'bold',
        marginRight: 10
    },
    removeX: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 16
    },
    infoText: {
        color: '#4CD964',
        marginBottom: 15,
        fontStyle: 'italic'
    }
});

export default AddApplianceScreen;
