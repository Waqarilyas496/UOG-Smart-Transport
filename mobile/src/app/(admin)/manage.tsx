import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import {
  BusItem,
  DriverItem,
  getBuses,
  getDrivers,
  getRoutes,
  getStudents,
  issuePass,
  RouteItem,
  StudentItem,
  updateDriver,
  updateStudent,
} from '@/services/api';

const DAY_MS = 24 * 60 * 60 * 1000;

export default function ManageScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const token = user?.token ?? '';

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [drivers, setDrivers] = useState<DriverItem[]>([]);
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [buses, setBuses] = useState<BusItem[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, d, r, b] = await Promise.all([
        getStudents(token),
        getDrivers(token),
        getRoutes(token),
        getBuses(token),
      ]);
      setStudents(s);
      setDrivers(d);
      setRoutes(r);
      setBuses(b);
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not load data.' });
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      setMessage({ ok: true, text });
      await load();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Action failed.' });
    } finally {
      setBusy(false);
    }
  }

  function assignRoute(s: StudentItem, routeId: string | null) {
    return run(async () => {
      await updateStudent(token, s.id, {
        rollNumber: s.rollNumber,
        batch: s.batch,
        department: s.department,
        semester: s.semester,
        routeId,
      });
      return routeId ? `Route assigned to ${s.fullName}.` : `Route removed from ${s.fullName}.`;
    });
  }

  function makePass(s: StudentItem) {
    return run(async () => {
      const now = Date.now();
      const p = await issuePass(
        token,
        s.id,
        new Date(now).toISOString(),
        new Date(now + 90 * DAY_MS).toISOString()
      );
      return `Pass ${p.passNumber} issued to ${s.fullName} (90 days).`;
    });
  }

  function assignBus(d: DriverItem, busId: string | null) {
    return run(async () => {
      await updateDriver(token, d.id, { licenseNumber: d.licenseNumber, assignedBusId: busId });
      return busId ? `Bus assigned to ${d.fullName}.` : `Bus removed from ${d.fullName}.`;
    });
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <ThemedText type="title">Manage</ThemedText>

          {message && (
            <ThemedText style={message.ok ? styles.ok : styles.error}>{message.text}</ThemedText>
          )}

          <ThemedText type="subtitle">Students</ThemedText>
          {students.length === 0 && <ThemedText>No students yet.</ThemedText>}
          {students.map((s) => (
            <View key={s.id} style={styles.row}>
              <Pressable onPress={() => setOpenId(openId === s.id ? null : s.id)}>
                <ThemedText type="smallBold">{s.fullName}</ThemedText>
                <ThemedText type="small">
                  {s.rollNumber} / Route: {s.routeName ?? 'Not assigned'}
                </ThemedText>
              </Pressable>

              {openId === s.id && (
                <View style={styles.actions}>
                  <ThemedText type="small">Assign route:</ThemedText>
                  {routes.map((r) => (
                    <Pressable
                      key={r.id}
                      style={[styles.chip, s.routeId === r.id && styles.chipActive]}
                      disabled={busy}
                      onPress={() => assignRoute(s, r.id)}
                    >
                      <ThemedText style={s.routeId === r.id ? styles.chipTextActive : undefined}>
                        {r.routeName}
                      </ThemedText>
                    </Pressable>
                  ))}
                  {s.routeId && (
                    <Pressable style={styles.chip} disabled={busy} onPress={() => assignRoute(s, null)}>
                      <ThemedText>Remove route</ThemedText>
                    </Pressable>
                  )}
                  <Pressable style={styles.primary} disabled={busy} onPress={() => makePass(s)}>
                    <ThemedText style={styles.primaryText}>Issue 90-day pass</ThemedText>
                  </Pressable>
                </View>
              )}
            </View>
          ))}

          <ThemedText type="subtitle" style={{ marginTop: 16 }}>
            Drivers
          </ThemedText>
          {drivers.length === 0 && <ThemedText>No drivers yet.</ThemedText>}
          {drivers.map((d) => (
            <View key={d.id} style={styles.row}>
              <Pressable onPress={() => setOpenId(openId === d.id ? null : d.id)}>
                <ThemedText type="smallBold">{d.fullName}</ThemedText>
                <ThemedText type="small">Bus: {d.assignedBusNumber ?? 'Not assigned'}</ThemedText>
              </Pressable>

              {openId === d.id && (
                <View style={styles.actions}>
                  <ThemedText type="small">Assign bus:</ThemedText>
                  {buses.map((b) => (
                    <Pressable
                      key={b.id}
                      style={[styles.chip, d.assignedBusNumber === b.busNumber && styles.chipActive]}
                      disabled={busy}
                      onPress={() => assignBus(d, b.id)}
                    >
                      <ThemedText
                        style={d.assignedBusNumber === b.busNumber ? styles.chipTextActive : undefined}
                      >
                        {b.busNumber}
                      </ThemedText>
                    </Pressable>
                  ))}
                  {d.assignedBusNumber && (
                    <Pressable style={styles.chip} disabled={busy} onPress={() => assignBus(d, null)}>
                      <ThemedText>Remove bus</ThemedText>
                    </Pressable>
                  )}
                </View>
              )}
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
  row: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 10, padding: 12, gap: 8 },
  actions: { gap: 8, marginTop: 4 },
  chip: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 10, alignItems: 'center' },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  primary: { backgroundColor: '#16a34a', borderRadius: 8, padding: 12, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600' },
  ok: { color: '#16a34a', fontWeight: '600' },
  error: { color: '#dc2626', fontWeight: '600' },
});