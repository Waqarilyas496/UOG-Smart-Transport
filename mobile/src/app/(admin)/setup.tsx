import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppInput } from '@/components/app-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { createBus, createRoute, getRoutes, RouteItem } from '@/services/api';

export default function SetupScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const token = user?.token ?? '';

  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [routeName, setRouteName] = useState('');
  const [startPoint, setStartPoint] = useState('');
  const [endPoint, setEndPoint] = useState('');

  const [busNumber, setBusNumber] = useState('');
  const [capacity, setCapacity] = useState('');
  const [busRouteId, setBusRouteId] = useState<string | null>(null);

  const loadRoutes = useCallback(async () => {
    try {
      setRoutes(await getRoutes(token));
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not load routes.' });
    }
  }, [token]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  async function addRoute() {
    if (!routeName.trim() || !startPoint.trim() || !endPoint.trim()) {
      setMessage({ ok: false, text: 'Route name, start point and end point are required.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const r = await createRoute(token, {
        routeName: routeName.trim(),
        startPoint: startPoint.trim(),
        endPoint: endPoint.trim(),
      });
      setMessage({ ok: true, text: `Route "${r.routeName}" created.` });
      setRouteName('');
      setStartPoint('');
      setEndPoint('');
      await loadRoutes();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not create route.' });
    } finally {
      setBusy(false);
    }
  }

  async function addBus() {
    const cap = Number(capacity);
    if (!busNumber.trim() || !Number.isInteger(cap) || cap <= 0) {
      setMessage({ ok: false, text: 'Bus number and a capacity greater than 0 are required.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const b = await createBus(token, { busNumber: busNumber.trim(), capacity: cap, routeId: busRouteId });
      setMessage({ ok: true, text: `Bus ${b.busNumber} created.` });
      setBusNumber('');
      setCapacity('');
      setBusRouteId(null);
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not create bus.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <ThemedText type="title">Add Route / Bus</ThemedText>

          {message && (
            <ThemedText style={message.ok ? styles.ok : styles.error}>{message.text}</ThemedText>
          )}

          <ThemedText type="subtitle">New route</ThemedText>
          <AppInput placeholder="Route name (e.g. Route 2 - Kutchery)" value={routeName} onChangeText={setRouteName} />
          <AppInput placeholder="Start point" value={startPoint} onChangeText={setStartPoint} />
          <AppInput placeholder="End point" value={endPoint} onChangeText={setEndPoint} />
          <Pressable style={styles.primary} onPress={addRoute} disabled={busy}>
            <ThemedText style={styles.primaryText}>Create route</ThemedText>
          </Pressable>

          <ThemedText type="subtitle" style={{ marginTop: 16 }}>
            New bus
          </ThemedText>
          <AppInput placeholder="Bus number (e.g. UOG-02)" value={busNumber} onChangeText={setBusNumber} />
          <AppInput
            placeholder="Capacity (seats)"
            keyboardType="number-pad"
            value={capacity}
            onChangeText={setCapacity}
          />
          <ThemedText type="small">Route for this bus:</ThemedText>
          {routes.map((r) => (
            <Pressable
              key={r.id}
              style={[styles.chip, busRouteId === r.id && styles.chipActive]}
              onPress={() => setBusRouteId(busRouteId === r.id ? null : r.id)}
            >
              <ThemedText style={busRouteId === r.id ? styles.chipTextActive : undefined}>
                {r.routeName}
              </ThemedText>
            </Pressable>
          ))}
          <Pressable style={styles.primary} onPress={addBus} disabled={busy}>
            <ThemedText style={styles.primaryText}>Create bus</ThemedText>
          </Pressable>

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
  chip: { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 10, alignItems: 'center' },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  primary: { backgroundColor: '#16a34a', borderRadius: 8, padding: 12, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600' },
  ok: { color: '#16a34a', fontWeight: '600' },
  error: { color: '#dc2626', fontWeight: '600' },
});