import { Tabs } from 'expo-router';
import { LayoutDashboard, Truck, User, Wallet } from 'lucide-react-native';
import { RYTHU_THEME } from '@rythumarket/shared';

export default function DeliveryTabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: RYTHU_THEME.colors.primary,
        headerStyle: { backgroundColor: RYTHU_THEME.colors.primary },
        headerTintColor: '#FFFFFF',
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="deliveries"
        options={{
          title: 'Deliveries',
          tabBarIcon: ({ color, size }) => <Truck color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarIcon: ({ color, size }) => <Wallet color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
