import React, { useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ActivityIndicator, Alert, SafeAreaView, ScrollView,
  StatusBar, KeyboardAvoidingView, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { encryptData, decryptData } from './src/crypto';

export default function App() {
  const [screen, setScreen] = useState('HOME'); // HOME, ENCRYPT, DECRYPT
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');

  // Encrypt State
  const [selectedFile, setSelectedFile] = useState(null);
  const [password, setPassword] = useState('');
  const [expiryIndex, setExpiryIndex] = useState(1);

  // Decrypt State
  const [decryptFile, setDecryptFile] = useState(null);
  const [decPassword, setDecPassword] = useState('');

  const expiryOptions = [
    { label: '5 Menit', value: 5 * 60 * 1000 },
    { label: '1 Jam', value: 60 * 60 * 1000 },
    { label: '24 Jam', value: 24 * 60 * 60 * 1000 },
    { label: 'Permanen', value: 0 },
  ];

  // ===================== ENCRYPT FLOW =====================
  const pickFileForEncrypt = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!result.canceled && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
      }
    } catch (err) {
      Alert.alert("Error", "Gagal memilih file.");
    }
  };

  const handleEncrypt = async () => {
    if (!selectedFile || !password) {
      Alert.alert("Perhatian", "Pilih file dan masukkan password.");
      return;
    }
    
    setLoading(true);
    setLoadingMsg('Mengenkripsi file...');
    
    try {
      // 1. Read file as Base64
      const base64Data = await FileSystem.readAsStringAsync(selectedFile.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 2. Encrypt
      const selectedExpiry = expiryOptions[expiryIndex].value;
      const encryptedJson = encryptData(base64Data, password, selectedExpiry, selectedFile.name, selectedFile.mimeType);

      // 3. Save to a new .enc file
      const safeName = (selectedFile.name || 'file').replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const newUri = FileSystem.cacheDirectory + `${safeName}_locked.enc`;

      await FileSystem.writeAsStringAsync(newUri, encryptedJson, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // 4. Share the encrypted file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(newUri, {
          dialogTitle: 'Bagikan File Terenkripsi',
          mimeType: 'application/octet-stream',
        });
      } else {
        Alert.alert("Berhasil", `File disimpan di: ${newUri}`);
      }

      // Reset
      setSelectedFile(null);
      setPassword('');
      setScreen('HOME');
    } catch (err) {
      console.error(err);
      Alert.alert("Gagal", "Terjadi kesalahan saat enkripsi file.");
    } finally {
      setLoading(false);
    }
  };

  // ===================== DECRYPT FLOW =====================
  const pickFileForDecrypt = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!result.canceled && result.assets.length > 0) {
        setDecryptFile(result.assets[0]);
      }
    } catch (err) {
      Alert.alert("Error", "Gagal memilih file.");
    }
  };

  const handleDecrypt = async () => {
    if (!decryptFile || !decPassword) {
      Alert.alert("Perhatian", "Pilih file .enc dan masukkan password.");
      return;
    }
    
    setLoading(true);
    setLoadingMsg('Mendekripsi file...');
    
    // Auto-Delete function if expired
    const deleteFile = async (uri) => {
      try {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      } catch (e) { console.log(e); }
    };

    try {
      // 1. Read the JSON text
      const jsonStr = await FileSystem.readAsStringAsync(decryptFile.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // 2. Decrypt
      let decryptedData;
      try {
        decryptedData = decryptData(jsonStr, decPassword);
      } catch (decErr) {
        if (decErr.message === 'FILE_EXPIRED') {
          await deleteFile(decryptFile.uri); // Auto-Delete Triggered!
          Alert.alert("Penghancuran Otomatis", "Waktu file telah habis. File telah dihapus dari perangkat untuk keamanan.");
          setSelectedFile(null);
          setScreen('HOME');
          return;
        } else if (decErr.message === 'WRONG_PASSWORD') {
          Alert.alert("Gagal", "Password salah.");
          return;
        } else {
          Alert.alert("Gagal", "Format file tidak valid.");
          return;
        }
      }

      // 3. Save decrypted base64 back as file
      const originalExt = decryptedData.name ? decryptedData.name.split('.').pop() : 'bin';
      const outputName = decryptedData.name || `decrypted_${Date.now()}.${originalExt}`;
      const outputUri = FileSystem.cacheDirectory + 'UNSECURE_' + outputName;

      await FileSystem.writeAsStringAsync(outputUri, decryptedData.base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 4. Offer to share/view the decrypted file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(outputUri, {
          dialogTitle: 'Bagikan/Buka File',
          mimeType: decryptedData.mimeType,
        });
      } else {
        Alert.alert("Berhasil", "File didekripsi!");
      }

      // Reset
      setDecryptFile(null);
      setDecPassword('');
      setScreen('HOME');

    } catch (err) {
      console.error(err);
      Alert.alert("Gagal", "Gagal membaca atau mendekripsi file. Pastikan itu file .enc yang valid.");
    } finally {
      setLoading(false);
    }
  };


  // ===================== UI RENDERING =====================

  if (loading) {
    return (
      <LinearGradient colors={['#0F172A', '#1E1B4B', '#000000']} style={styles.container}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>{loadingMsg}</Text>
      </LinearGradient>
    );
  }

  return (
    <SafeAreaView style={styles.flexContainer}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0F172A', '#1E1B4B', '#111827']} style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flexContainerView}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            
            <View style={styles.header}>
              <Text style={styles.title}>Secure<Text style={styles.accent}>Send</Text></Text>
              <Text style={styles.subtitle}>Enkripsi File & Penghancur Otomatis</Text>
            </View>

            {screen === 'HOME' && (
              <View style={styles.cardContainer}>
                <TouchableOpacity style={styles.actionCard} onPress={() => setScreen('ENCRYPT')} activeOpacity={0.8}>
                  <LinearGradient colors={['#4F46E5', '#6366F1']} style={styles.cardGradient} start={[0,0]} end={[1,1]}>
                    <Text style={styles.cardIcon}>🔒</Text>
                    <Text style={styles.cardTitle}>Enkripsi File</Text>
                    <Text style={styles.cardDesc}>Amankan file Anda dengan AES-256 dan atur batas waktu otomatis hapus.</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionCard} onPress={() => setScreen('DECRYPT')} activeOpacity={0.8}>
                  <LinearGradient colors={['#059669', '#10B981']} style={styles.cardGradient} start={[0,0]} end={[1,1]}>
                    <Text style={styles.cardIcon}>🔓</Text>
                    <Text style={styles.cardTitle}>Dekripsi File</Text>
                    <Text style={styles.cardDesc}>Buka file yang diterima dengan password yang sesuai.</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {screen === 'ENCRYPT' && (
              <View style={styles.formContainer}>
                <TouchableOpacity onPress={() => setScreen('HOME')} style={styles.backButton}>
                  <Text style={styles.backText}>← Kembali</Text>
                </TouchableOpacity>
                
                <Text style={styles.sectionTitle}>1. Pilih File</Text>
                <TouchableOpacity style={styles.pickerBox} onPress={pickFileForEncrypt}>
                  <Text style={styles.pickerText}>{selectedFile ? selectedFile.name : 'Ketuk untuk memilih file...'}</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>2. Kata Sandi Enkripsi</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Masukkan password kuat..."
                  placeholderTextColor="#6B7280"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />

                <Text style={styles.sectionTitle}>3. Hapus Otomatis (Auto-Delete)</Text>
                <View style={styles.optionsRow}>
                  {expiryOptions.map((opt, idx) => (
                    <TouchableOpacity 
                      key={idx} 
                      style={[styles.optionPill, expiryIndex === idx && styles.optionPillActive]}
                      onPress={() => setExpiryIndex(idx)}
                    >
                      <Text style={[styles.optionPillText, expiryIndex === idx && styles.optionPillTextActive]}>{opt.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity style={styles.primaryBtn} onPress={handleEncrypt}>
                  <LinearGradient colors={['#4F46E5', '#6366F1']} style={styles.btnGradient}>
                    <Text style={styles.primaryBtnText}>Enkripsi & Bagikan</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {screen === 'DECRYPT' && (
              <View style={styles.formContainer}>
                <TouchableOpacity onPress={() => setScreen('HOME')} style={styles.backButton}>
                  <Text style={styles.backText}>← Kembali</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>1. Pilih File Terenkripsi (.enc)</Text>
                <TouchableOpacity style={styles.pickerBox} onPress={pickFileForDecrypt}>
                  <Text style={styles.pickerText}>{decryptFile ? decryptFile.name : 'Ketuk untuk memilih file .enc...'}</Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>2. Kata Sandi</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Masukkan password untuk membuka..."
                  placeholderTextColor="#6B7280"
                  secureTextEntry
                  value={decPassword}
                  onChangeText={setDecPassword}
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleDecrypt}>
                  <LinearGradient colors={['#059669', '#10B981']} style={styles.btnGradient}>
                    <Text style={styles.primaryBtnText}>Buka & Dekripsi</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flexContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  flexContainerView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 38,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -1,
  },
  accent: {
    color: '#818CF8',
  },
  subtitle: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 8,
    textAlign: 'center',
  },
  cardContainer: {
    gap: 20,
    marginTop: 20,
  },
  actionCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  cardGradient: {
    padding: 30,
    alignItems: 'flex-start',
  },
  cardIcon: {
    fontSize: 32,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  cardDesc: {
    fontSize: 14,
    color: '#E0E7FF',
    lineHeight: 20,
  },
  formContainer: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    marginBottom: 20,
  },
  backText: {
    color: '#818CF8',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 16,
  },
  pickerBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: '#334155',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  input: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 16,
    padding: 16,
    color: '#F8FAFC',
    fontSize: 16,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  optionPillActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    borderColor: '#6366F1',
  },
  optionPillText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  optionPillTextActive: {
    color: '#818CF8',
    fontWeight: 'bold',
  },
  primaryBtn: {
    marginTop: 40,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  btnGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingText: {
    color: '#F8FAFC',
    fontSize: 16,
    marginTop: 20,
    fontWeight: '500',
  }
});
