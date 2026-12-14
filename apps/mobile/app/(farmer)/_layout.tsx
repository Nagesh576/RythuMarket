import { Tabs } from 'expo-router';
import { LayoutDashboard, Package, PlusCircle, ShoppingBag, User } from 'lucide-react-native';
import { RYTHU_THEME } from '@rythumarket/shared';
import { useMobileApp } from '@/context/MobileAppContext';

export default function FarmerTabLayout() {
  const { t } = useMobileApp();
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
          title: t.nav.dashboard,
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: t.nav.products,
          tabBarIcon: ({ color, size }) => <Package color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="add-product"
        options={{
          title: t.actions.addProduct,
          tabBarIcon: ({ color, size }) => <PlusCircle color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t.nav.orders,
          tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.nav.profile,
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
