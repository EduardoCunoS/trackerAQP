// mobile/src/navigation/AppNavigator.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Map, MessageSquare, Plus, User } from 'lucide-react-native';
import RutasScreen from '../screens/Rutas/RutasScreen';
import ForoScreen from '../screens/Foro/ForoScreen';
import ReportarScreen from '../screens/Reportar/ReportarScreen';
import PerfilScreen from '../screens/Perfil/PerfilScreen';

const Tab = createBottomTabNavigator();

// Botón Central Elevado para "Reportar"
const CustomReportarTabBarButton = ({ onPress }: any) => {
  return (
    <TouchableOpacity
      style={styles.customReportarBtnContainer}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.customReportarBtnCircle}>
        <Plus size={26} color="#FFFFFF" strokeWidth={3} />
      </View>
      <Text style={styles.customReportarLabel}>Reportar</Text>
    </TouchableOpacity>
  );
};

export const AppNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#EA580C',
          tabBarInactiveTintColor: '#6B7280',
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopColor: '#E5E7EB',
            borderTopWidth: 1,
            height: 58 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 6),
            paddingTop: 6,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.05,
            shadowRadius: 4,
            elevation: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="RutasTab"
          component={RutasScreen}
          options={{
            tabBarLabel: 'Rutas',
            tabBarIcon: ({ color, size }) => <Map size={size - 1} color={color} />,
          }}
        />

        <Tab.Screen
          name="ForoTab"
          component={ForoScreen}
          options={{
            tabBarLabel: 'Foro',
            tabBarIcon: ({ color, size }) => <MessageSquare size={size - 1} color={color} />,
          }}
        />

        <Tab.Screen
          name="ReportarTab"
          component={ReportarScreen}
          options={{
            tabBarLabel: () => null,
            tabBarButton: (props) => <CustomReportarTabBarButton {...props} />,
          }}
        />

        <Tab.Screen
          name="PerfilTab"
          component={PerfilScreen}
          options={{
            tabBarLabel: 'Perfil',
            tabBarIcon: ({ color, size }) => <User size={size - 1} color={color} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  customReportarBtnContainer: {
    top: Platform.OS === 'ios' ? -14 : -16,
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
  customReportarBtnCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 6,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  customReportarLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#EA580C',
    marginTop: 2,
  },
});

export default AppNavigator;
