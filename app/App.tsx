import { StyleSheet, View, Platform } from 'react-native'; // 1. Import Platform
import { RootStack } from '@app/navigation';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function App(): JSX.Element {
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, height: '100vh' as any, backgroundColor: 'blue' }}>
        <RootStack />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23',
  },
});