import { router } from 'expo-router';
import { AlertCircle, ArrowRight, Calendar, Loader2, MapPin } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { Database } from '../../../types/database';

type Ticket = Database['cerlum']['Tables']['tickets']['Row'] & {
  customer: Database['cerlum']['Tables']['customers']['Row'] | null;
  service: (Database['cerlum']['Tables']['services']['Row'] & {
    invoices: Database['cerlum']['Tables']['invoices']['Row'][];
  }) | null;
};

export default function OrdersScreen() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTickets = async () => {
    if (!user?.technicianId) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .schema('cerlum')
        .from('tickets')
        .select(`
          *,
          customer:customers(*),
          service:services(
            *,
            invoices(*)
          )
        `)
        .eq('technician_id', user.technicianId)
        .in('status', ['open', 'in_progress'])
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Supabase returns null for missing relations if not careful, but inner join vs left join matters.
      // Default is left join.
      setTickets(data as Ticket[]);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [user?.technicianId]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets();
  };

  const hasDebt = (item: Ticket) => {
    if (!item.service?.invoices) return false;
    return item.service.invoices.some(inv => inv.status === 'pending' || inv.status === 'invoiced');
  };

  const renderItem = ({ item }: { item: Ticket }) => (
    <TouchableOpacity
      className={`bg-white rounded-xl p-4 mb-4 shadow-sm border ${hasDebt(item) ? 'border-red-500' : 'border-slate-100'}`}
      onPress={() => router.push({ pathname: '/(tecnico)/orden/execution', params: { orderId: item.id } })}
    >
      <View className="flex-row justify-between items-start mb-2">
         <View className="flex-1 mr-2">
            <Text className="text-xs font-bold text-slate-500 uppercase">
              {item.type === 'ticket' ? 'Reparación' : 'Instalación'}
            </Text>
            <Text className="text-lg font-bold text-slate-900" numberOfLines={1}>
              {item.customer?.full_name || 'Cliente Desconocido'}
            </Text>
         </View>
         {hasDebt(item) && (
            <View className="bg-red-100 px-2 py-1 rounded-md flex-row items-center">
               <AlertCircle size={12} color="#ef4444" />
               <Text className="text-red-700 text-xs font-bold ml-1">DEUDA</Text>
            </View>
         )}
      </View>

      <View className="flex-row items-center mb-1">
        <MapPin size={14} color="#64748b" />
        <Text className="text-slate-600 ml-1 text-sm flex-1" numberOfLines={1}>
          {item.service?.address_text || item.customer?.email || 'Sin dirección'}
        </Text>
      </View>

      <View className="flex-row items-center justify-between mt-2">
         <View className="flex-row items-center">
            <Calendar size={14} color="#64748b" />
            <Text className="text-slate-600 ml-1 text-sm">
               {item.created_at ? new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
            </Text>
         </View>
         <View className="bg-blue-50 p-2 rounded-full">
            <ArrowRight size={16} color="#003366" />
         </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-50 px-4 pt-4">
      <Text className="text-2xl font-bold text-slate-900 mb-4">Mis Órdenes</Text>
      
      {loading && !refreshing ? (
        <View className="flex-1 justify-center items-center">
          <Loader2 className="text-blue-600 animate-spin" size={32} />
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View className="mt-10 items-center">
              <Text className="text-slate-400">No tienes órdenes asignadas</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
