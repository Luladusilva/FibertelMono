import { MapPin, Navigation } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Platform, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';

type MapPoint = {
  id: string;
  customer?: {
    full_name: string;
  };
  service?: {
    address_text: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
  name?: string; // For NAPs
  latitude?: number; // For NAPs
  longitude?: number; // For NAPs
  type: 'ticket' | 'nap';
};

export default function MapScreen() {
  const { user } = useAuth();
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRoutePoints();
  }, []);

  const fetchRoutePoints = async () => {
    try {
      if (!user?.technicianId) return;

      // 1. Fetch pending tickets
      const { data: ticketsData, error: ticketsError } = await supabase
        .schema('cerlum')
        .from('tickets')
        .select(`
          id,
          customer:customers(full_name),
          service:services(address_text, latitude, longitude)
        `)
        .eq('technician_id', user.technicianId)
        .in('status', ['pending', 'open', 'in_progress']);

      if (ticketsError) throw ticketsError;

      // 2. Fetch NAPs
      const { data: napsData, error: napsError } = await supabase
        .schema('cerlum')
        .from('naps')
        .select('id, name, latitude, longitude');

      if (napsError) throw napsError;

      const formattedTickets = (ticketsData || []).map(t => ({ ...t, type: 'ticket' as const }));
      const formattedNaps = (napsData || []).map(n => ({ ...n, type: 'nap' as const }));

      setPoints([...formattedTickets, ...formattedNaps] as MapPoint[]);
    } catch (error) {
      console.error('Error fetching map points:', error);
    } finally {
      setLoading(false);
    }
  };

  const openMaps = (lat: number | null, lng: number | null, label: string) => {
    if (!lat || !lng) return;
    
    const scheme = Platform.select({ ios: 'maps:0,0?q=', android: 'geo:0,0?q=' });
    const latLng = `${lat},${lng}`;
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`
    });

    if (url) {
      Linking.openURL(url);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="p-4 bg-white border-b border-slate-200">
        <Text className="text-lg font-bold text-slate-900">Mapa de Trabajo</Text>
        <Text className="text-slate-500">Órdenes de hoy e Infraestructura</Text>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#003366" />
        </View>
      ) : points.length === 0 ? (
        <View className="flex-1 justify-center items-center p-8">
          <MapPin size={48} color="#cbd5e1" />
          <Text className="text-slate-500 text-center mt-4">No hay datos para mostrar.</Text>
        </View>
      ) : (
        <FlatList
          data={points}
          keyExtractor={(item, index) => item.id + index}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => {
            const isNap = item.type === 'nap';
            const lat = isNap ? item.latitude : item.service?.latitude;
            const lng = isNap ? item.longitude : item.service?.longitude;
            const hasCoords = !!(lat && lng);
            const title = isNap ? item.name : item.customer?.full_name;
            const subtitle = isNap ? 'Infraestructura NAP' : item.service?.address_text || 'Sin dirección';

            return (
              <View className={`p-4 mb-3 rounded-xl shadow-sm border flex-row items-center justify-between ${isNap ? 'bg-blue-50 border-blue-100' : 'bg-white border-slate-100'}`}>
                <View className="flex-row items-center flex-1 mr-4">
                  <View className={`p-2 rounded-full mr-3 ${isNap ? 'bg-blue-100' : 'bg-slate-100'}`}>
                    {isNap ? <Server size={20} color="#003366" /> : <MapPin size={20} color="#64748b" />}
                  </View>
                  <View className="flex-1">
                    <Text className={`font-bold ${isNap ? 'text-blue-900' : 'text-slate-900'}`}>{title}</Text>
                    <Text className="text-slate-500 text-xs mt-1">{subtitle}</Text>
                    {hasCoords && (
                      <Text className="text-blue-600 text-[10px] mt-1 font-mono">{lat}, {lng}</Text>
                    )}
                  </View>
                </View>
                
                {hasCoords && (
                  <TouchableOpacity 
                    className="bg-white p-3 rounded-full shadow-sm border border-slate-100"
                    onPress={() => openMaps(lat!, lng!, title!)}
                  >
                    <Navigation size={20} color="#003366" />
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
