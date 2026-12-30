import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {
  CardStyleInterpolators,
  createStackNavigator,
} from '@react-navigation/stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {MapPin, ReceiptText, User, UtensilsCrossed} from 'lucide-react-native';
import {useSelector} from 'react-redux';
import {
  DEFAULT_APP_CONFIG,
  subscribeAppConfig,
} from '../services/appConfigService';
import {creamTheme, fonts} from '../theme/colors';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import SignInScreen from '../screens/auth/SignInScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import LocationPicker from '../screens/customer/LocationPicker';
import MenuScreen from '../screens/customer/MenuScreen';
import CheckoutScreen from '../screens/customer/CheckoutScreen';
import OrderTracker from '../screens/customer/OrderTracker';
import MyOrders from '../screens/customer/MyOrders';
import Profile from '../screens/customer/Profile';
import NotificationsScreen from '../screens/customer/NotificationsScreen';
import HelpCenterScreen from '../screens/customer/HelpCenterScreen';
import PrivacyPolicyScreen from '../screens/customer/PrivacyPolicyScreen';
import TermsScreen from '../screens/customer/TermsScreen';
import EditProfileScreen from '../screens/customer/EditProfileScreen';
import FaqScreen from '../screens/customer/FaqScreen';
import SavedAddressesScreen from '../screens/customer/SavedAddressesScreen';

const RootStack = createStackNavigator();
const AuthStackNav = createStackNavigator();
const Tabs = createBottomTabNavigator();
const CheckoutStackNav = createStackNavigator();

const smoothStackOptions = {
  headerShown: false,
  gestureEnabled: true,
  cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
  transitionSpec: {
    open: {
      animation: 'timing',
      config: {duration: 280, easing: Easing.out(Easing.cubic)},
    },
    close: {
      animation: 'timing',
      config: {duration: 240, easing: Easing.inOut(Easing.cubic)},
    },
  },
};

function AuthStack() {
  const authRedirectRoute = useSelector(state => state.auth.authRedirectRoute);
  return (
    <AuthStackNav.Navigator
      initialRouteName={authRedirectRoute || 'Welcome'}
      screenOptions={smoothStackOptions}>
      <AuthStackNav.Screen name="Welcome" component={WelcomeScreen} />
      <AuthStackNav.Screen name="SignIn" component={SignInScreen} />
      <AuthStackNav.Screen name="Register" component={RegisterScreen} />
      <AuthStackNav.Screen name="Otp" component={OtpScreen} />
      <AuthStackNav.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <AuthStackNav.Screen name="Terms" component={TermsScreen} />
    </AuthStackNav.Navigator>
  );
}

function renderTabIcon(routeName, color, size) {
  switch (routeName) {
    case 'Menu':
      return <UtensilsCrossed size={size} color={color} />;
    case 'Locations':
      return <MapPin size={size} color={color} />;
    case 'Orders':
      return <ReceiptText size={size} color={color} />;
    case 'Profile':
      return <User size={size} color={color} />;
    default:
      return null;
  }
}

function GlassTabBar({state, descriptors, navigation}) {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const [appConfig, setAppConfig] = useState(DEFAULT_APP_CONFIG);
  const pillX = useRef(new Animated.Value(0)).current;
  const tabCount = state.routes.length || 4;
  const innerWidth = Math.max(0, barWidth - 10);
  const tabWidth = innerWidth / tabCount;

  useEffect(() => subscribeAppConfig(setAppConfig), []);

  const footerNav = appConfig.footerNav || {};
  const dynamicTabLabel = routeName => {
    switch (routeName) {
      case 'Menu':
        return footerNav.tabMenu || 'Menu';
      case 'Locations':
        return footerNav.tabBranch || 'Branch';
      case 'Orders':
        return footerNav.tabOrders || 'Orders';
      case 'Profile':
        return footerNav.tabProfile || 'Profile';
      default:
        return routeName;
    }
  };

  useEffect(() => {
    if (tabWidth <= 0) {
      return;
    }
    Animated.spring(pillX, {
      toValue: state.index * tabWidth,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();
  }, [pillX, state.index, tabWidth]);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.tabBarOuter,
        {bottom: Math.max(insets.bottom, 10)},
      ]}>
      <View
        style={styles.tabBarGlass}
        onLayout={e => setBarWidth(e.nativeEvent.layout.width)}>
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingPill,
              {
                width: tabWidth,
                transform: [{translateX: pillX}],
              },
            ]}
          />
        ) : null}

        {state.routes.map((route, index) => {
          const {options} = descriptors[route.key];
          const label =
            dynamicTabLabel(route.name) ||
            (options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
                ? options.title
                : route.name);
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const color = isFocused ? creamTheme.goldDark : '#64748B';
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? {selected: true} : {}}
              onPress={onPress}
              activeOpacity={0.85}
              style={styles.tabItem}>
              {renderTabIcon(route.name, color, isFocused ? 21 : 19)}
              <Text
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
                numberOfLines={1}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const renderGlassTabBar = props => <GlassTabBar {...props} />;

function CustomerTabs() {
  return (
    <Tabs.Navigator
      tabBar={renderGlassTabBar}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
      }}>
      <Tabs.Screen name="Menu" component={MenuScreen} />
      <Tabs.Screen
        name="Locations"
        component={LocationPicker}
        options={{tabBarLabel: 'Branch'}}
      />
      <Tabs.Screen name="Orders" component={MyOrders} />
      <Tabs.Screen name="Profile" component={Profile} />
    </Tabs.Navigator>
  );
}

function CheckoutStack() {
  return (
    <CheckoutStackNav.Navigator screenOptions={smoothStackOptions}>
      <CheckoutStackNav.Screen name="Checkout" component={CheckoutScreen} />
      <CheckoutStackNav.Screen name="OrderTracker" component={OrderTracker} />
    </CheckoutStackNav.Navigator>
  );
}

export default function AppNavigator() {
  const {isAuthenticated, isGuest} = useSelector(state => state.auth);
  const hasSelectedLocation = useSelector(
    state => state.cart.hasSelectedLocation,
  );
  const canBrowse = isAuthenticated || isGuest;

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={smoothStackOptions}>
        {!hasSelectedLocation ? (
          <RootStack.Screen name="ChooseLocation" component={LocationPicker} />
        ) : !canBrowse ? (
          <RootStack.Screen name="Auth" component={AuthStack} />
        ) : (
          <>
            <RootStack.Screen name="CustomerTabs" component={CustomerTabs} />
            <RootStack.Screen name="CheckoutFlow" component={CheckoutStack} />
            <RootStack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
            <RootStack.Screen name="HelpCenter" component={HelpCenterScreen} />
            <RootStack.Screen
              name="PrivacyPolicy"
              component={PrivacyPolicyScreen}
            />
            <RootStack.Screen name="Terms" component={TermsScreen} />
            <RootStack.Screen
              name="EditProfile"
              component={EditProfileScreen}
            />
            <RootStack.Screen name="Faq" component={FaqScreen} />
            <RootStack.Screen
              name="SavedAddresses"
              component={SavedAddressesScreen}
            />
          </>
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: 'absolute',
    left: 14,
    right: 14,
  },
  tabBarGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 34,
    borderWidth: 1.2,
    borderColor: 'rgba(212, 178, 117, 0.38)',
    padding: 5,
    height: 64,
    ...Platform.select({
      ios: {
        shadowColor: '#120E08',
        shadowOffset: {width: 0, height: 10},
        shadowOpacity: 0.16,
        shadowRadius: 20,
      },
      android: {
        elevation: 14,
      },
    }),
  },
  slidingPill: {
    position: 'absolute',
    left: 5,
    top: 5,
    bottom: 5,
    borderRadius: 28,
    backgroundColor: 'rgba(212, 178, 117, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(212, 178, 117, 0.35)',
  },
  tabItem: {
    flex: 1,
    height: '100%',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontFamily: fonts.semiBold,
    color: '#64748B',
  },
  tabLabelActive: {
    color: creamTheme.goldDark,
    fontFamily: fonts.bold,
  },
});
