// mobile/src/navigation/AppNavigator.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Map, MessageSquare, PlusCircle, User } from 'lucide-react-native';
import RutasScreen from '../screens/Rutas/RutasScreen';
import ForoScreen from '../screens/Foro/ForoScreen';
import ReportarScreen from '../screens/Reportar/ReportarScreen';
import PerfilScreen from '../screens/Perfil/PerfilScreen';

const Tab = createBottomTabNavigator();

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
          component={PerfilScreen}
          options={{
            tabBarLabel: 'Perfil',
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
