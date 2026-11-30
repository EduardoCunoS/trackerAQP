// mobile/src/navigation/AppNavigator.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Map, MessageSquare, PlusCircle, User } from 'lucide-react-native';
import RutasScreen from '../screens/Rutas/RutasScreen';
import ForoScreen from '../screens/Foro/ForoScreen';
import ReportarScreen from '../screens/Reportar/ReportarScreen';
import { View, Text, StyleSheet } from 'react-native';

const Tab = createBottomTabNavigator();

// Placeholder temporal para apartados siguientes (Reportar y Perfil)
const PlaceholderScreen = ({ title }: { title: string }) => (
  <View style={styles.placeholderContainer}>
    <Text style={styles.placeholderText}>{title}</Text>
    <Text style={styles.placeholderSub}>En construcción para el siguiente apartado</Text>
  </View>
);

export const AppNavigator: React.FC = () => {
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
            height: 60,
            paddingBottom: 8,
            paddingTop: 6,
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
            tabBarIcon: ({ color, size }) => <Map size={size} color={color} />,
          }}
        />

        <Tab.Screen
          name="ForoTab"
          component={ForoScreen}
          options={{
            tabBarLabel: 'Foro',
            tabBarIcon: ({ color, size }) => <MessageSquare size={size} color={color} />,
          }}
        />

        <Tab.Screen
          name="ReportarTab"
          component={ReportarScreen}
          options={{
            tabBarLabel: 'Reportar',
            tabBarIcon: ({ color, size }) => <PlusCircle size={size} color={color} />,
          }}
        />

        <Tab.Screen
          name="PerfilTab"
          children={() => <PlaceholderScreen title="Módulo Perfil (Apartado D)" />}
          options={{
            tabBarLabel: 'Perfil',
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 20,
  },
  placeholderText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  placeholderSub: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
  },
});

export default AppNavigator;
