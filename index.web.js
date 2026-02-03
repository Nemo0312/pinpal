import { AppRegistry, Platform } from 'react-native';
import { enableScreens } from 'react-native-screens';
import App from './app/App';
import appConfig from './app.json';

enableScreens(false); // Disable native screens for web compatibility

// 1. Correctly extract the name from the Expo config structure
const appName = appConfig.expo.name;

// 2. Ensure the root element exists in the DOM
if (Platform.OS === 'web') {
    const rootId = 'app-root';
    let root = document.getElementById(rootId);

    if (!root) {
        root = document.createElement('div');
        root.id = rootId;
        document.body.appendChild(root);
    }

    // 3. Inject global styles to ensure the root fills the screen
    const style = document.createElement('style');
    style.textContent = `
    html, body, #app-root {
      height: 100%;
      width: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: #f1f3f4; /* Light grey Google background */
    }
  `;
    document.head.appendChild(style);

    AppRegistry.registerComponent(appName, () => App);
    AppRegistry.runApplication(appName, {
        initialProps: {},
        rootTag: root,
    });
}