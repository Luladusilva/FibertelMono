import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Clock, Loader2 } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

export default function AttendanceCheckScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleStartShift = async () => {
    if (!user?.technicianId) {
      Alert.alert('Error', 'No se pudo identificar al técnico. Contacte soporte.');
      return;
    }

    setLoading(true);
    try {
      // Simulate GPS capture
      const mockLocation = '-34.603722, -58.381592'; 

      const { error } = await supabase
        .schema('cerlum')
        .from('attendances')
        .insert({
          technician_id: user.technicianId,
          check_in: new Date().toISOString(),
          location: mockLocation,
          zone: 'Centro' // Should ideally come from technician profile or GPS logic
        });

      if (error) throw error;

      router.replace('/(tecnico)/home');
    } catch (error: any) {
      console.error('Error marking attendance:', error);
      Alert.alert('Error', 'No se pudo registrar la entrada. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-900 justify-center items-center px-6">
       <View className="bg-white p-8 rounded-2xl w-full items-center shadow-lg">
          <View className="bg-blue-100 p-6 rounded-full mb-6">
            <Clock size={64} color="#003366" />
          </View>
          <Text className="text-2xl font-bold text-slate-900 text-center mb-2">
            Iniciar Jornada
          </Text>
          <Text className="text-slate-500 text-center mb-8">
            Debe marcar su entrada para acceder a las órdenes asignadas.
            Se registrará su ubicación y hora actual.
          </Text>

          <TouchableOpacity
            className="w-full bg-blue-700 py-4 rounded-xl items-center shadow-md active:bg-blue-800"
            onPress={handleStartShift}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="text-white animate-spin" size={24} />
            ) : (
              <Text className="text-white font-bold text-xl">🕒 MARCAR ENTRADA</Text>
            )}
          </TouchableOpacity>
       </View>
    </SafeAreaView>
  );
}
