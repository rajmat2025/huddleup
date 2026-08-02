import { StyleSheet, Text, View } from 'react-native';

import { loadMobileConfig } from '@/lib/config';

export default function BootScreen() {
  const config = loadMobileConfig();

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          HuddleUp
        </Text>
        <Text style={styles.subtitle}>Private family operating system</Text>

        {config.ok ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Configuration loaded</Text>
            <Text style={styles.detail}>Environment: {config.value.environment}</Text>
            <Text style={styles.detail}>Supabase: {config.value.supabaseUrl}</Text>
          </View>
        ) : (
          <View style={[styles.panel, styles.panelError]}>
            <Text style={styles.panelTitle}>Configuration incomplete</Text>
            {config.error.map((issue) => (
              <Text key={issue} style={styles.detail}>
                {issue}
              </Text>
            ))}
            <Text style={styles.hint}>
              Copy .env.example to .env.local and fill in the values, then restart the bundler.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0B1220',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
  },
  subtitle: {
    color: '#93A4C0',
    fontSize: 16,
    marginBottom: 12,
  },
  panel: {
    backgroundColor: '#16233A',
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  panelError: {
    backgroundColor: '#3A1B1B',
  },
  panelTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  detail: {
    color: '#C7D3E8',
    fontSize: 14,
  },
  hint: {
    color: '#93A4C0',
    fontSize: 13,
    marginTop: 8,
  },
});
