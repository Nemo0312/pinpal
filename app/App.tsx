import React from 'react';   // ← ADD THIS
import { StyleSheet, View } from 'react-native';
import { RootStack } from '@app/navigation';

export default function App(): JSX.Element {
  return (
    <View style={styles.container}>
      <RootStack />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23',
  },
});
