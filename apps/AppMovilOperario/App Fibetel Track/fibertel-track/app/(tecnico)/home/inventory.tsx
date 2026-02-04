import { Plus, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { Database } from '../../../types/database';

type ToolLoan = Database['cerlum']['Tables']['tool_loans']['Row'] & {
  tool: Database['cerlum']['Tables']['tools']['Row'] | null;
};

type Tool = Database['cerlum']['Tables']['tools']['Row'];
type Material = Database['cerlum']['Tables']['materials']['Row'];

export default function InventoryScreen() {
  const { user } = useAuth();
  const [loans, setLoans] = useState<ToolLoan[]>([]);
  const [availableTools, setAvailableTools] = useState<Tool[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);

  useEffect(() => {
    fetchLoans();
    fetchTools();
    fetchMaterials();
  }, [user?.technicianId]);

  const fetchMaterials = async () => {
    try {
      const { data, error } = await supabase
        .schema('cerlum')
        .from('materials')
        .select('*')
        .order('name');
      
      if (error) throw error;
      setMaterials(data || []);
    } catch (error) {
      console.error('Error fetching materials:', error);
    }
  };

  const fetchLoans = async () => {
    if (!user?.technicianId) return;
    try {
      const { data, error } = await supabase
        .schema('cerlum')
        .from('tool_loans')
        .select('*, tool:tools(*)')
        .eq('technician_id', user.technicianId)
        .eq('returned', false);

      if (error) throw error;
      setLoans(data as ToolLoan[]);
    } catch (error) {
      console.error('Error fetching loans:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTools = async () => {
    try {
      const { data, error } = await supabase
        .schema('cerlum')
        .from('tools')
        .select('*')
        .eq('status', 'available'); // Assuming 'available' is a valid status
      
      if (error) throw error;
      setAvailableTools(data || []);
      if (data && data.length > 0) setSelectedToolId(data[0].id);
    } catch (error) {
      console.error('Error fetching tools:', error);
    }
  };

  const handleWithdraw = async () => {
    if (!selectedToolId || !user?.technicianId) return;

    try {
      const { error } = await supabase
        .schema('cerlum')
        .from('tool_loans')
        .insert({
          tool_id: selectedToolId,
          technician_id: user.technicianId,
          returned: false
        });

      if (error) throw error;

      Alert.alert('Éxito', 'Herramienta asignada correctamente.');
      setModalVisible(false);
      fetchLoans();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleReturn = async (loanId: string) => {
    try {
      const { error } = await supabase
        .schema('cerlum')
        .from('tool_loans')
        .update({ returned: true })
        .eq('id', loanId);

      if (error) throw error;
      fetchLoans();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50 px-4 pt-4">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="flex-row justify-between items-center mb-6">
          <Text className="text-2xl font-bold text-slate-900">Inventario</Text>
          <TouchableOpacity 
            className="bg-blue-600 px-4 py-2 rounded-lg flex-row items-center"
            onPress={() => setModalVisible(true)}
          >
            <Plus size={16} color="white" />
            <Text className="text-white font-bold ml-1">Retirar Herramienta</Text>
          </TouchableOpacity>
        </View>

        {/* Tools Section */}
        <View className="mb-8">
          <Text className="text-lg font-bold text-slate-700 mb-4">Mis Herramientas (En Préstamo)</Text>
          {loading ? (
            <ActivityIndicator size="small" color="#003366" />
          ) : loans.length === 0 ? (
            <View className="bg-white p-6 rounded-xl border border-slate-100 items-center">
              <Text className="text-slate-400">No tienes herramientas asignadas</Text>
            </View>
          ) : (
            loans.map((item) => (
              <View key={item.id} className="bg-white p-4 mb-3 rounded-xl shadow-sm border border-slate-100 flex-row justify-between items-center">
                <View>
                  <Text className="text-lg font-semibold text-slate-800">{item.tool?.name || 'Herramienta'}</Text>
                  <Text className="text-slate-500 text-sm">Código: {item.tool?.code}</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => handleReturn(item.id)}
                  className="bg-red-50 p-2 rounded-full"
                >
                  <Trash2 size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Materials Section */}
        <View className="mb-8">
          <Text className="text-lg font-bold text-slate-700 mb-4">Materiales en Almacén</Text>
          {loading ? (
            <ActivityIndicator size="small" color="#003366" />
          ) : materials.length === 0 ? (
            <View className="bg-white p-6 rounded-xl border border-slate-100 items-center">
              <Text className="text-slate-400">No hay materiales registrados</Text>
            </View>
          ) : (
            materials.map((item) => (
              <View key={item.id} className="bg-white p-4 mb-3 rounded-xl shadow-sm border border-slate-100 flex-row items-center">
                <View className="bg-blue-50 p-3 rounded-lg mr-4">
                  <Package size={24} color="#003366" />
                </View>
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-slate-800">{item.name}</Text>
                  <View className="flex-row justify-between mt-1">
                    <Text className="text-slate-500 text-xs">Código: {item.code}</Text>
                    <Text className="text-blue-600 text-xs font-bold">{item.unit}</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-center items-center px-6">
          <View className="bg-white w-full rounded-2xl p-6">
            <Text className="text-xl font-bold text-slate-900 mb-4">Retirar Herramienta</Text>
            
            <Text className="text-sm font-medium text-slate-700 mb-2">Seleccionar Herramienta</Text>
            <View className="h-40">
              <FlatList 
                data={availableTools}
                keyExtractor={item => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    className={`p-3 mb-2 rounded-lg border ${selectedToolId === item.id ? 'bg-blue-50 border-blue-500' : 'bg-slate-50 border-slate-200'}`}
                    onPress={() => setSelectedToolId(item.id)}
                  >
                    <Text className={`font-medium ${selectedToolId === item.id ? 'text-blue-700' : 'text-slate-700'}`}>{item.name} ({item.code})</Text>
                  </TouchableOpacity>
                )}
              />
            </View>

            <View className="flex-row gap-3 mt-4">
              <TouchableOpacity 
                className="flex-1 bg-slate-200 py-3 rounded-lg items-center"
                onPress={() => setModalVisible(false)}
              >
                <Text className="text-slate-700 font-bold">Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                className="flex-1 bg-blue-700 py-3 rounded-lg items-center"
                onPress={handleWithdraw}
              >
                <Text className="text-white font-bold">Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
