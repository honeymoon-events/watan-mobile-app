/**
 * @format
 */

import {AppRegistry} from 'react-native';
import {applyGlobalPoppins} from './src/theme/applyGlobalFont';
import App from './App';
import {name as appName} from './app.json';

applyGlobalPoppins();

AppRegistry.registerComponent(appName, () => App);
