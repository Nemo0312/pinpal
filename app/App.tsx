import { StyleSheet, View, Platform, StatusBar } from 'react-native';
import { RootStack } from '@app/navigation';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@app/theme';

// Inner component that uses theme context
function AppContent(): JSX.Element {
  const { colors, isDark } = useTheme();
  const isWeb = Platform.OS === 'web';

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {/* Outer Container: On web, this is the dark "desk" background */}
      <View style={[styles.container, { backgroundColor: colors.background }, isWeb && styles.webBackground]}>

        {/* Phone Frame: On web, this mimics the device */}
        <View style={[
          styles.appContent, 
          { backgroundColor: colors.background },
          isWeb && [styles.webPhoneFrame, { 
            backgroundColor: colors.background,
            borderColor: colors.border,
          }]
        ]}>
          <RootStack />
        </View>

      </View>
    </>
  );
}

export default function App(): JSX.Element {
  return (
    <ThemeProvider initialMode="system">
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  appContent: {
    flex: 1,
    overflow: 'hidden',
  },

  // Web-Specific Styles
  webBackground: {
    backgroundColor: '#999797ff', // Light grey Google-style background
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { height: '100vh' as any },
      default: { height: '100%' },
    }),
  },
  webPhoneFrame: {
    width: '100%',
    maxWidth: 390,
    height: '100%',
    maxHeight: 844,

    // Clean Material frame
    borderRadius: 32,
    borderWidth: 1,

    // Subtle Material shadow
    ...Platform.select({
      web: {
        boxShadow: '0px 8px 28px rgba(0,0,0,0.12), 0px 2px 8px rgba(0,0,0,0.08)',
      }
    })
  },
});