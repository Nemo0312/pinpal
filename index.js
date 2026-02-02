import { registerRootComponent } from 'expo';
import App from './app/App';

// registerRootComponent calls AppRegistry.registerComponent internally.
// It also ensures that whether you load the app in the Expo Go app or in a native build,
// the environment is set up appropriately.
registerRootComponent(App);