import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppInput } from '@/components/app-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { ComplaintItem, createComplaint, getMyComplaints, reportEmergency } from '@/services/api';

const COMPLAINT_TYPES: [string, string][] = [
  ['BusLate', 'Bus late'],
  ['Overcrowding', 'Overcrowding'],
  ['AcIssue', 'AC problem'],
  ['DriverIssue', 'Driver issue'],
  ['RouteIssue', 'Route issue'],
  ['Other', 'Other'],
];

const EMERGENCY_TYPES: [string, string][] = [
  ['Breakdown', 'Breakdown'],
  ['Accident', 'Accident'],
  ['Medical', 'Medical'],
  ['Other', 'Other'],
];

export default function HelpScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const token = user?.token ?? '';

  const [mine, setMine] = useState<ComplaintItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [ctype, setCtype] = useState('BusLate');
  const [cdesc, setCdesc] = useState('');

  const [etype, setEtype] = useState('Breakdown');
  const [edesc, setEdesc] = useState('');
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    try {
      setMine(await getMyComplaints(token));
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not load complaints.' });
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitComplaint() {
    if (!cdesc.trim()) {
      setMessage({ ok: false, text: 'Please describe the problem.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await createComplaint(token, { type: ctype, description: cdesc.trim() });
      setCdesc('');
      setMessage({ ok: true, text: 'Complaint submitted.' });
      await load();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not submit complaint.' });
    } finally {
      setBusy(false);
    }
  }

  async function sendEmergency() {
    setBusy(true);
    setMessage(null);
    try {
      // Location is optional: if permission or GPS fails, the report is still sent without it
      let coords: { latitude?: number; longitude?: number } = {};
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        }
      } catch {
        coords = {};
      }

      await reportEmergency(token, { type: etype, description: edesc.trim(), ...coords });
      setEdesc('');
      setConfirming(false);
      setMessage({
        ok: true,
        text: 'Emergency report sent to the transport office. If anyone is in danger, also call emergency services (Rescue 1122) right now.',
      });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not send the report.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <ThemedText type="title">Help</ThemedText>

          {message && (
            <ThemedText style={message.ok ? styles.ok : styles.error}>{message.text}</ThemedText>
          )}

          <ThemedText type="subtitle">File a complaint</ThemedText>
          <View style={styles.chips}>
            {COMPLAINT_TYPES.map(([value, label]) => (
              <Pressable
                key={value}
                style={[styles.chip, ctype === value && styles.chipActive]}
                onPress={() => setCtype(value)}
              >
                <ThemedText style={ctype === value ? styles.chipTextActive : undefined}>{label}</ThemedText>
              </Pressable>
            ))}
          </View>
          <AppInput
            placeholder="Describe the problem"
            multiline
            value={cdesc}
            onChangeText={setCdesc}
            style={{ minHeight: 90, textAlignVertical: 'top' }}
          />
          <Pressable style={styles.primary} onPress={submitComplaint} disabled={busy}>
            <ThemedText style={styles.primaryText}>Submit complaint</ThemedText>
          </Pressable>

          <ThemedText type="subtitle" style={{ marginTop: 16 }}>
            My complaints
          </ThemedText>
          {mine.length === 0 && <ThemedText>No complaints yet.</ThemedText>}
          {mine.map((c) => (
            <View key={c.id} style={styles.row}>
              <ThemedText type="smallBold">
                {c.type} / {c.status}
              </ThemedText>
              <ThemedText type="small">{c.description}</ThemedText>
              <ThemedText type="small">{new Date(c.createdAt).toLocaleString()}</ThemedText>
            </View>
          ))}

          <ThemedText type="subtitle" style={{ marginTop: 16 }}>
            Emergency
          </ThemedText>
          <ThemedText type="small">
            This sends a report to the transport office. It does not call anyone. In a life-threatening
            emergency, call Rescue 1122 first.
          </ThemedText>
          <View style={styles.chips}>
            {EMERGENCY_TYPES.map(([value, label]) => (
              <Pressable
                key={value}
                style={[styles.chip, etype === value && styles.chipActive]}
                onPress={() => {
                  setEtype(value);
                  setConfirming(false);
                }}
              >
                <ThemedText style={etype === value ? styles.chipTextActive : undefined}>{label}</ThemedText>
              </Pressable>
            ))}
          </View>
          <AppInput
            placeholder="What happened? (optional)"
            multiline
            value={edesc}
            onChangeText={setEdesc}
            style={{ minHeight: 70, textAlignVertical: 'top' }}
          />
          {!confirming ? (
            <Pressable style={styles.danger} onPress={() => setConfirming(true)} disabled={busy}>
              <ThemedText style={styles.primaryText}>Report emergency</ThemedText>
            </Pressable>
          ) : (
            <View style={{ gap: 8 }}>
              <ThemedText style={styles.error}>Send this {etype} report now?</ThemedText>
              <Pressable style={styles.danger} onPress={sendEmergency} disabled={busy}>
                <ThemedText style={styles.primaryText}>Yes, send</ThemedText>
              </Pressable>
              <Pressable style={styles.chip} onPress={() => setConfirming(false)} disabled={busy}>
                <ThemedText>Cancel</ThemedText>
              </Pressable>
            </View>
          )}

          <Pressable onPress={() => router.back()}>
            <ThemedText type="small" style={{ textAlign: 'center', marginTop: 24 }}>
              Back
            </ThemedText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, gap: 10, paddingBottom: 48 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center' },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  primary: { backgroundColor: '#16a34a', borderRadius: 8, padding: 12, alignItems: 'center' },
  danger: { backgroundColor: '#dc2626', borderRadius: 8, padding: 12, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600' },
  row: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 10, padding: 12, gap: 2 },
  ok: { color: '#16a34a', fontWeight: '600' },
  error: { color: '#dc2626', fontWeight: '600' },
});