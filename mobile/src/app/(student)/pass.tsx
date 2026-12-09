import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { getMyPass, PassInfo } from '@/services/api';

export default function PassScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [pass, setPass] = useState<PassInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setPass(await getMyPass(user?.token ?? ''));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load your pass.');
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.token]);

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title">My Transport Pass</ThemedText>

        {loading && <ActivityIndicator />}
        {error && <ThemedText style={styles.error}>{error}</ThemedText>}

        {pass && (
          <>
            <View style={styles.qrBox}>
              <QRCode value={pass.passNumber} size={220} />
            </View>
            <ThemedText type="smallBold">{pass.studentName}</ThemedText>
            <ThemedText>Roll no: {pass.rollNumber}</ThemedText>
            <ThemedText>Route: {pass.routeName}</ThemedText>
            <ThemedText type="small">Pass no: {pass.passNumber}</ThemedText>
            <ThemedText type="small">
              Valid until {new Date(pass.validUntil).toLocaleDateString()} / {pass.status}
            </ThemedText>
          </>
        )}

        <Pressable onPress={() => router.back()}>
          <ThemedText type="small" style={{ textAlign: 'center', marginTop: 16 }}>
            Back
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 10 },
  qrBox: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginVertical: 12 },
  error: { color: '#dc2626', textAlign: 'center' },
});