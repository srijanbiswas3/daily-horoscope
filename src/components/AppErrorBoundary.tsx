import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { reportAppError } from '../services/analyticsService';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Root React Error Boundary — catches uncaught UI crashes on Web, Android & iOS,
 * reports message + component stack straight to Supabase `public.app_crashes`,
 * and shows a calm recovery screen instead of freezing.
 */
export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message ? String(error.message).slice(0, 180) : 'Unexpected error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    reportAppError(error, {
      source: 'react_boundary',
      fatal: true,
      extraStack: info?.componentStack ?? undefined,
    });
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.emoji}>✨</Text>
          <Text style={styles.title}>Oops — a quick cosmic hiccup</Text>
          <Text style={styles.body}>
            We’ve logged this issue automatically so we can fix it fast. Tap below to get back in.
          </Text>
          {__DEV__ && this.state.errorMessage ? (
            <Text style={styles.devText}>{this.state.errorMessage}</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reload app"
            onPress={this.handleReload}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Reload AstroDrop</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0A21',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#1A1438',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.35)',
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emoji: { fontSize: 32 },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  body: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  devText: {
    fontSize: 11.5,
    color: '#FCA5A5',
    textAlign: 'center',
    marginTop: 4,
  },
  button: {
    marginTop: 10,
    backgroundColor: '#A78BFA',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0E0A21',
  },
});
