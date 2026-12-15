import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import {
  ComplaintItem,
  EmergencyItem,
  getAllComplaints,
  getEmergencies,
  setComplaintStatus,
  setEmergencyStatus,
} from '@/services/api';

const STATUSES = ['Pending', 'Assigned', 'InProgress', 'Resolved', 'Closed'];

type Tab = 'Emergencies' | 'Complaints';

export default function ReportsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const token = user?.token ?? '';

  const [tab, setTab] = useState<Tab>('Emergencies');
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, e] = await Promise.all([getAllComplaints(token), getEmergencies(token)]);
      setComplaints(c);
      setEmergencies(e);
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Could not load reports.' });
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function changeStatus(kind: Tab, id: string, status: string) {
    setBusy(true);
    setMessage(null);
    try {
      if (kind === 'Emergencies') await setEmergencyStatus(token, id, status);
      else await setComplaintStatus(token, id, status);
      setMessage({ ok: true, text: `Status set to ${status}.` });
      await load();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Could not update status.' });
    } finally {
      setBusy(false);
    }
  }

  const openEmergencies = emergencies.filter((e) => e.status !== 'Resolved' && e.status !== 'Closed').length;

  function StatusButtons({ kind, id, current }: { kind: Tab; id: string; current: string }) {
    return (
      <View style={styles.chips}>
        {STATUSES.map((s) => (
          <Pressable
            key={s}
            disabled={busy}
            style={[styles.chip, current === s && styles.chipActive]}
            onPress={() => changeStatus(kind, id, s)}
          >
            <ThemedText type="small" style={current === s ? styles.chipTextActive : undefined}>
              {s}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <ThemedText type="title">Reports</ThemedText>
          <ThemedText type="small">Pull down to refresh. New reports do not alert you automatically yet.</ThemedText>

          {message && (
            <ThemedText style={message.ok ? styles.ok : styles.error}>{message.text}</ThemedText>
          )}

          <View style={styles.tabs}>
            {(['Emergencies', 'Complaints'] as Tab[]).map((t) => (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                style={[styles.tab, tab === t && styles.tabActive]}
              >
                <ThemedText style={tab === t ? styles.tabTextActive : undefined}>
                  {t}
                  {t === 'Emergencies' && openEmergencies > 0 ? ` (${openEmergencies} open)` : ''}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          {tab === 'Emergencies' && emergencies.length === 0 && <ThemedText>No emergency reports.</ThemedText>}
          {tab === 'Emergencies' &&
            emergencies.map((e) => (
              <View key={e.id} style={[styles.row, e.status === 'Pending' && styles.rowUrgent]}>
                <ThemedText type="smallBold">
                  {e.type} / {e.status}
                </ThemedText>
                <ThemedText type="small">
                  {e.reportedByName} ({e.reportedByRole}){e.busNumber ? ` / Bus ${e.busNumber}` : ''}
                </ThemedText>
                {e.description ? <ThemedText type="small">{e.description}</ThemedText> : null}
                {e.latitude != null && e.longitude != null && (
                  <ThemedText type="small">
                    Location: {e.latitude.toFixed(5)}, {e.longitude.toFixed(5)}
                  </ThemedText>
                )}
                <ThemedText type="small">{new Date(e.createdAt).toLocaleString()}</ThemedText>
                <StatusButtons kind="Emergencies" id={e.id} current={e.status} />
              </View>
            ))}

          {tab === 'Complaints' && complaints.length === 0 && <ThemedText>No complaints.</ThemedText>}
          {tab === 'Complaints' &&
            complaints.map((c) => (
              <View key={c.id} style={styles.row}>
                <ThemedText type="smallBold">
                  {c.type} / {c.status}
                </ThemedText>
                <ThemedText type="small">
                  {c.studentName} ({c.rollNumber})
                </ThemedText>
                <ThemedText type="small">{c.description}</ThemedText>
                <ThemedText type="small">{new Date(c.createdAt).toLocaleString()}</ThemedText>
                <StatusButtons kind="Complaints" id={c.id} current={c.status} />
              </View>
            ))}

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
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8, borderWidth: 1, borderColor: '#9ca3af' },
  tabActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  row: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 10, padding: 12, gap: 4 },
  rowUrgent: { borderColor: '#dc2626', borderWidth: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  chip: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 6, paddingVertical: 6, paddingHorizontal: 10 },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  ok: { color: '#16a34a', fontWeight: '600' },
  error: { color: '#dc2626', fontWeight: '600' },
});