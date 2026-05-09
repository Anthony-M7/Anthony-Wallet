import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Tabs } from 'expo-router';
import { Pressable } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';

// You can explore the built-in icon families and icons on the web at https://icons.expo.fyi/
function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
   <Tabs
    screenOptions={{
      tabBarActiveTintColor: '#2f95dc', // Cambia esto al color de tu marca luego
    }}>
    <Tabs.Screen
      name="index"
      options={{
        title: 'Resumen',
        tabBarIcon: ({ color }) => <TabBarIcon name="pie-chart" color={color} />,
      }}
    />
    <Tabs.Screen
      name="history"
      options={{
        title: 'Movimientos',
        tabBarIcon: ({ color }) => <TabBarIcon name="list" color={color} />,
      }}
    />
    <Tabs.Screen
      name="ahorros"
      options={{
        title: 'Ahorrar',
        tabBarIcon: ({ color }) => <TabBarIcon name="bank" color={color} />,
      }}
    />
    <Tabs.Screen
      name="settings"
      options={{
        title: 'Configuración',
        tabBarIcon: ({ color }) => <TabBarIcon name="cog" color={color} />,
      }}
    />
  </Tabs>
  );
}
