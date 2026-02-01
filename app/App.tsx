import { View, StyleSheet } from 'react-native';
import { HomeScreen } from '@app/screens/HomeScreen';

export default function App(): JSX.Element {
  return (
    <View style={styles.container}>
      <HomeScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
