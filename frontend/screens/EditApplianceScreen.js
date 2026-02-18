import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, StatusBar, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import client from '../api/client';
import Button from '../components/Button';

const EditApplianceScreen = ({ route, navigation }) => {
    const { appliance } = route.params;
    const [name, setName] = useState(appliance.name);
    const [category, setCategory] = useState(appliance.category);
    const [powerRating, setPowerRating] = useState(appliance.power_rating?.toString());
    const [healthScore, setHealthScore] = useState(appliance.health_score?.toString() || '100');
    const [currentMode, setCurrentMode] = useState(appliance.current_mode);

    // Power Mode State (Load existing modes)
    // Extract existing modes to array of objects {name, value}
    const existingModes = Object.entries(appliance.modes || {}).map(([key, val]) => ({ name: key, value: val }));
    const [configuredModes, setConfiguredModes] = useState(existingModes.filter(m => m.name !== 'Standby'));
    const [standbyPower, setStandbyPower] = useState(appliance.modes?.Standby?.toString() || '0');

    // Dropdown state
    const allPossibleModes = ['Normal', 'Eco', 'Ultra Eco', 'Boost', 'Ultra Boost'];
    // Determine initially available modes
    const initialUsed = existingModes.map(m => m.name);
    const [availableModes, setAvailableModes] = useState(allPossibleModes.filter(m => !initialUsed.includes(m)));

    const [selectedModeName, setSelectedModeName] = useState(availableModes.length > 0 ? availableModes[0] : '');
    const [selectedModeValue, setSelectedModeValue] = useState('');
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
        else setSelectedModeName('');

        setSelectedModeValue('');
        setIsDropdownOpen(false);
    };

    const handleRemoveMode = (modeName) => {
        const mode = configuredModes.find(m => m.name === modeName);
        if (!mode) return;

        // Remove from configured
        setConfiguredModes(configuredModes.filter(m => m.name !== modeName));

        // Add back to available if it's one of the standard ones
        if (allPossibleModes.includes(modeName)) {
            const newAvailable = [...availableModes, modeName].sort((a, b) => {
                return allPossibleModes.indexOf(a) - allPossibleModes.indexOf(b);
            });
            setAvailableModes(newAvailable);
            if (!selectedModeName) setSelectedModeName(newAvailable[0]);
        }
    };

    const handleUpdate = async () => {
        if (!name || !category || !powerRating) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }

        try {
            // Reconstruct modes map
            const modesMap = {
                "Standby": parseFloat(standbyPower) || 0.0,
                // Ensure Active exists as max rating backup
                "Active": parseFloat(powerRating)
            };

            configuredModes.forEach(m => {
                modesMap[m.name] = m.value;
            });

            // Check if current mode is valid in new configuration
            let newCurrentMode = currentMode;
            if (!modesMap[newCurrentMode]) {
                // Fallback to Standby or first available
                newCurrentMode = "Standby";
            }

            await client.put(`/appliances/${appliance.id}`, {
                name,
                category,
                power_rating: parseFloat(powerRating),
                current_mode: newCurrentMode,
                health_score: parseFloat(healthScore),
                modes: modesMap
            });
            Alert.alert('Success', 'Appliance Updated!');
            navigation.navigate('Dashboard', { refresh: true });
        } catch (error) {
            const errorMessage = typeof error.response?.data?.detail === 'object'
                ? JSON.stringify(error.response.data.detail)
                : (error.response?.data?.detail || error.message || 'Failed to update appliance');
            Alert.alert('Error', errorMessage);
        }
    };

    return (
        <LinearGradient colors={['#1a2a6c', '#b21f1f', '#fdbb2d']} style={styles.container}>
            <StatusBar barStyle="light-content" />
            <View style={styles.formContainer}>
                <Text style={styles.title}>Edit Appliance</Text>

                <TextInput
                    placeholder="Appliance Name"
                    placeholderTextColor="#aaa"
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                />
                <TextInput
                    placeholder="Category"
                    placeholderTextColor="#aaa"
                    style={styles.input}
                    value={category}
                    onChangeText={setCategory}
                />
                <TextInput
                    placeholder="Power Rating (W)"
                    placeholderTextColor="#aaa"
                    style={styles.input}
                    value={powerRating}
                    onChangeText={setPowerRating}
                    keyboardType="numeric"
                />

                <Text style={styles.label}>Health Score (%):</Text>
                <TextInput
                    placeholder="Health Score (0-100)"
                    placeholderTextColor="#aaa"
                    style={styles.input}
                    value={healthScore}
                    onChangeText={setHealthScore}
                    keyboardType="numeric"
                />

                <TextInput
                    placeholder="Standby Power (W)"
                    placeholderTextColor="#aaa"
                    style={styles.input}
                    value={standbyPower}
                    onChangeText={setStandbyPower}
                    keyboardType="numeric"
                />

                {/* Dynamic Power Modes Section */}
                <Text style={styles.sectionHeader}>Power Modes Configuration</Text>

                {availableModes.length > 0 ? (
                    <View style={styles.modeInputContainer}>
                        <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setIsDropdownOpen(!isDropdownOpen)}>
                            <Text style={styles.dropdownText}>{selectedModeName || "Select Mode"}</Text>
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
                    <Text style={styles.infoText}>All standard modes configured (or custom only).</Text>
                )}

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

                {/* Mode Selector for Current State */}
                <Text style={styles.label}>Current Operating Mode:</Text>
                <View style={styles.modeContainer}>
                    {["Active", "Standby", "Off"].map((mode) => (
                        <TouchableOpacity
                            key={mode}
                            style={[styles.modeButton, currentMode === mode && styles.activeMode]}
                            onPress={() => setCurrentMode(mode)}
                        >
                            <Text style={styles.modeText}>{mode}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <Button title="Update Appliance" onPress={handleUpdate} />
                <Button title="Cancel" onPress={() => navigation.goBack()} style={{ backgroundColor: '#555', marginTop: 10 }} />
            </View>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center' },
    formContainer: { padding: 20, backgroundColor: 'rgba(0,0,0,0.5)', margin: 20, borderRadius: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 20, textAlign: 'center' },
    input: { backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 15 },
    label: { color: '#fff', marginBottom: 10 },
    modeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    modeButton: { padding: 10, backgroundColor: '#333', borderRadius: 5, width: '30%', alignItems: 'center' },
    activeMode: { backgroundColor: '#f0932b' },
    modeText: { color: '#fff', fontSize: 12 },
    // New styles
    sectionHeader: { fontSize: 16, fontWeight: 'bold', color: '#00E5FF', marginVertical: 10 },
    modeInputContainer: { flexDirection: 'row', zIndex: 1000, marginBottom: 15, alignItems: 'center' },
    dropdownTrigger: { flex: 2, backgroundColor: 'rgba(0,0,0,0.5)', padding: 15, borderRadius: 8, marginRight: 10, flexDirection: 'row', justifyContent: 'space-between' },
    dropdownText: { color: '#fff' },
    dropdownArrow: { color: '#aaa' },
    dropdownList: { position: 'absolute', top: 55, left: 0, width: '60%', backgroundColor: '#2e2e2e', borderRadius: 8, zIndex: 2000, elevation: 5 },
    dropdownItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#444' },
    dropdownItemText: { color: '#fff' },
    halfInput: { flex: 1, marginBottom: 0, marginRight: 10 },
    addBtn: { width: 50, height: 50, justifyContent: 'center', alignItems: 'center', paddingVertical: 0 },
    modesList: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 },
    modeTag: { flexDirection: 'row', backgroundColor: '#00E5FF', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20, marginRight: 10, marginBottom: 10, alignItems: 'center' },
    modeTagText: { color: '#000', fontWeight: 'bold', marginRight: 10 },
    removeX: { color: '#000', fontWeight: 'bold', fontSize: 16 },
    infoText: { color: '#4CD964', marginBottom: 15, fontStyle: 'italic' }
});

export default EditApplianceScreen;
