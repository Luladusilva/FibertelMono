import { router } from 'expo-router';
import { AlertTriangle, ClipboardList, TrendingUp, UserPlus, Users } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [stats, setStats] = useState({
    activeTechs: 0,
    pendingTickets: 0,
    completedToday: 0,
    debtAlerts: 0,
    totalUsers: 0
  });

  const fetchStats = async () => {
    try {
      setLoading(true);
      
      const { count: activeTechs } = await supabase
        .schema('cerlum')
        .from('attendances')
        .select('*', { count: 'exact', head: true })
        .is('check_out', null);

      const { count: pendingTickets } = await supabase
        .schema('cerlum')
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open');

      const today = new Date().toISOString().split('T')[0];
      const { count: completedToday } = await supabase
        .schema('cerlum')
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'completed')
        .gte('updated_at', `${today}T00:00:00`);

      const { count: debtAlerts } = await supabase
        .schema('cerlum')
        .from('invoices')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      const { count: totalUsers } = await supabase
        .schema('cerlum')
        .from('auth_users')
        .select('*', { count: 'exact', head: true });

      setStats({
        activeTechs: activeTechs || 0,
        pendingTickets: pendingTickets || 0,
        completedToday: completedToday || 0,
        debtAlerts: debtAlerts || 0,
        totalUsers: totalUsers || 0
      });

    } catch (error) {
      console.error('Error fetching admin dashboard stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const StatCard = ({ title, value, icon: Icon, color, bg, onPress }: any) => (
    <TouchableOpacity 
      className="bg-white p-4 rounded-xl shadow-sm flex-1 mx-1 mb-3 border border-slate-100"
      onPress={onPress}
    >
      <View className={`${bg} w-10 h-10 rounded-full justify-center items-center mb-3`}>
        <Icon size={20} color={color} />
      </View>
      <Text className="text-3xl font-bold text-slate-900">{value}</Text>
      <Text className="text-xs text-slate-500 font-medium uppercase mt-1">{title}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="p-6 bg-white border-b border-slate-200 flex-row justify-between items-center">
        <View>
          <Text className="text-2xl font-bold text-slate-900">Admin Panel</Text>
          <Text className="text-slate-500">Bienvenido, {user?.name}</Text>
        </View>
        <Image 
          source={require('../../../assets/images/logo-main.png')} 
          style={{ width: 60, height: 60, resizeMode: 'contain' }} 
        />
      </View>

      <ScrollView 
        className="flex-1 p-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View className="flex-row flex-wrap -mx-1">
          <StatCard 
            title="Técnicos Activos" 
            value={stats.activeTechs} 
            icon={Users} 
            color="#2563eb" 
            bg="bg-blue-100" 
            onPress={() => router.push('/(admin)/map')}
          />
          <StatCard 
            title="Tickets Pendientes" 
            value={stats.pendingTickets} 
            icon={ClipboardList} 
            color="#d97706" 
            bg="bg-amber-100" 
            onPress={() => router.push('/(admin)/dispatch')}
          />
          <StatCard 
            title="Usuarios Totales" 
            value={stats.totalUsers} 
            icon={UserPlus} 
            color="#7c3aed" 
            bg="bg-purple-100" 
            onPress={() => router.push('/(admin)/users')}
          />
          <StatCard 
            title="Alertas de Deuda" 
            value={stats.debtAlerts} 
            icon={AlertTriangle} 
            color="#dc2626" 
            bg="bg-red-100" 
          />
        </View>

        <View className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 mt-2">
          <View className="flex-row items-center mb-4">
            <TrendingUp size={20} color="#003366" />
            <Text className="text-lg font-bold text-slate-900 ml-2">Métricas de Rendimiento</Text>
          </View>
          <View className="h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
            <View className="h-full bg-green-500 w-[85%]" />
          </View>
          <Text className="text-xs text-slate-500 mb-4">SLA Cumplimiento: 85%</Text>
          
          <View className="h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
            <View className="h-full bg-blue-500 w-[60%]" />
          </View>
          <Text className="text-xs text-slate-500">Capacidad de Flota: 60%</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
