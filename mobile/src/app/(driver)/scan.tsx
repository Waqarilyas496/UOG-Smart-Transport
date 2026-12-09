import { useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { scanPass } from '@/services/api';

type Mode = 'Boarding' | 'Alighting';

export default function ScanScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  const [mode, setMode] = useState<Mode>('Boarding');
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const locked = useRef(false);

  async function handleScan({ data }: { data: string }) {
    if (locked.current || !tripId) return;
    locked.current = true;
    try {
      const r = await scanPass(user?.token ?? '', tripId, data, mode);
      setResult({
        ok: true,
        text: `${r.type}: ${r.studentName} (${r.rollNumber})\nOn board: ${r.onBoard} / ${r.capacity}`,
      });
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : 'Scan failed.' });
    } finally {
      // short pause so the same QR is not scanned several times in a row
      setTimeout(() => {
        locked.current = false;
      }, 2500);
    }
  }

  if (!permission) {
    return <ThemedView style={{ flex: 1 }} />;
  }

  if (!permission.granted) {
    return (
      <ThemedView style={{ flex: 1 }}>
        <SafeAreaView style={styles.center}>
          <ThemedText style={{ textAlign: 'center' }}>Camera permission is needed to scan student passes.</ThemedText>
          <Pressable style={styles.button} onPress={requestPermission}>
            <ThemedText style={styles.buttonText}>Allow camera</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.back()}>
            <ThemedText type="small">Back</ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title">Scan Pass</ThemedText>

        <View style={styles.modes}>
          {(['Boarding', 'Alighting'] as Mode[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[styles.mode, mode === m && styles.modeActive]}
            >
              <ThemedText style={mode === m ? styles.modeTextActive : undefined}>
                {m === 'Boarding' ? 'Getting on' : 'Getting off'}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        <View style={styles.cameraBox}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleScan}
          />
        </View>

        {result && (
          <ThemedText style={result.ok ? styles.ok : styles.error}>{result.text}</ThemedText>
        )}

        <Pressable onPress={() => router.back()}>
          <ThemedText type="small" style={{ textAlign: 'center' }}>
            Done
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, padding: 16, gap: 10 },
  center: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 16 },
  modes: { flexDirection: 'row', gap: 8 },
  mode: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9ca3af',
  },
  modeActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  modeTextActive: { color: '#fff', fontWeight: '600' },
  cameraBox: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  button: { backgroundColor: '#2563eb', borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  ok: { color: '#16a34a', fontWeight: '600' },
  error: { color: '#dc2626', fontWeight: '600' },
});