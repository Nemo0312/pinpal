import { StyleSheet, View, Platform } from 'react-native';
import { RootStack } from '@app/navigation';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@app/theme';

export default function App(): JSX.Element {
  const isWeb = Platform.OS === 'web';

  return (
    <SafeAreaProvider>
      {/* Outer Container: On web, this is the dark "desk" background */}
      <View style={[styles.container, isWeb && styles.webBackground]}>

        {/* Phone Frame: On web, this mimics the device */}
        <View style={[styles.appContent, isWeb && styles.webPhoneFrame]}>
          <RootStack />
        </View>

      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    backgroundColor: colors.background,

    // Clean Material frame
    borderRadius: 32,
    borderWidth: 1,
    borderColor: '#dadce0',

    // Subtle Material shadow
    ...Platform.select({
      web: {
        boxShadow: '0px 8px 28px rgba(0,0,0,0.12), 0px 2px 8px rgba(0,0,0,0.08)',
      }
    })
  },
});