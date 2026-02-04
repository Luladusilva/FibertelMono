import { Edit, Plus, Trash, User as UserIcon, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

type UserRole = 'admin' | 'supervisor' | 'tecnico';

type SystemUser = {
  id: string;
  role: { name: string };
  status: string;
  technician?: {
    full_name: string;
    phone: string | null;
  }[] | { full_name: string; phone: string | null } | null; // Can be array or object depending on relation
};

export default function UsersScreen() {
  const [modalVisible, setModalVisible] = useState(false);
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('tecnico');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      const [usersResponse, techsResponse] = await Promise.all([
        supabase
          .schema('cerlum')
          .from('auth_users')
          .select(`
            id,
            status,
            role:role_id (name)
          `),
        supabase
          .schema('cerlum')
          .from('technicians')
          .select('user_id, full_name, phone')
      ]);

      if (usersResponse.error) throw usersResponse.error;
      if (techsResponse.error) throw techsResponse.error;

      const usersData = usersResponse.data;
      const techsData = techsResponse.data;

      // Merge
      const mergedUsers = usersData.map((user: any) => {
        const tech = techsData?.find((t: any) => t.user_id === user.id);
        return {
          ...user,
          technician: tech ? { full_name: tech.full_name, phone: tech.phone } : null
        };
      });

      setUsers(mergedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFullName = (user: SystemUser) => {
    if (Array.isArray(user.technician) && user.technician.length > 0) {
      return user.technician[0].full_name;
    } else if (user.technician && !Array.isArray(user.technician)) {
      return (user.technician as any).full_name;
    }
    return 'Usuario del Sistema';
  };

  const handleOpenModal = (user?: SystemUser) => {
    if (user) {
      setEditingId(user.id);
      setName(getFullName(user));
      setRole((user.role?.name as UserRole) || 'tecnico');
    } else {
      setEditingId(null);
      setName('');
      setRole('tecnico');
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name) {
      Alert.alert('Error', 'El nombre es requerido');
      return;
    }

    try {
      if (editingId) {
        // 1. Get Role ID
        const { data: roleData } = await supabase.schema('cerlum').from('role').select('id').eq('name', role).single();
        if (!roleData) throw new Error('Rol no válido');

        // 2. Update auth_users role
        const { error: authError } = await supabase
          .schema('cerlum')
          .from('auth_users')
          .update({ role_id: roleData.id })
          .eq('id', editingId);
        
        if (authError) throw authError;

        // 3. Update technician profile (if it exists)
        // We can't easily upsert without user_id, but we know editingId is the user_id
        const { error: techError } = await supabase
          .schema('cerlum')
          .from('technicians')
          .update({ full_name: name })
          .eq('user_id', editingId);
        
        // If update fails (e.g. no record), we might ignore or try insert, but update is safer for now.
        if (techError) console.log('Tech update error (might not exist):', techError);

        Alert.alert('Éxito', 'Usuario actualizado');
      } else {
        Alert.alert('Aviso', 'La creación de usuarios requiere integración con backend (Admin API).');
        return; 
      }
      
      setModalVisible(false);
      fetchUsers();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Confirmar', '¿Está seguro de eliminar este usuario? (Solo se desactivará)', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Desactivar', style: 'destructive', onPress: async () => {
          const { error } = await supabase.schema('cerlum').from('auth_users').update({ status: 'inactive' }).eq('id', id);
          if (error) Alert.alert('Error', error.message);
          else fetchUsers();
      }}
    ]);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <View className="p-4 bg-white border-b border-slate-200 flex-row justify-between items-center">
        <View>
          <Text className="text-lg font-bold text-slate-900">Gestión de Usuarios</Text>
          <Text className="text-slate-500">Administrar personal y accesos</Text>
        </View>
        <TouchableOpacity 
          className="bg-blue-600 p-2 rounded-lg"
          onPress={() => handleOpenModal()}
        >
          <Plus size={24} color="white" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#003366" />
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View className="bg-white p-4 mb-3 rounded-xl shadow-sm border border-slate-100 flex-row items-center">
              <View className="w-12 h-12 bg-slate-100 rounded-full justify-center items-center mr-4">
                 <UserIcon size={24} color="#64748b" />
              </View>
              <View className="flex-1">
                 <Text className="font-bold text-slate-900 text-lg">{getFullName(item)}</Text>
                 <Text className="text-slate-500 text-xs">ID: {item.id.substring(0, 8)}...</Text>
                 <View className="flex-row mt-1">
                   <View className={`px-2 py-0.5 rounded text-xs ${
                     item.role?.name === 'admin' ? 'bg-purple-100' : 
                     item.role?.name === 'supervisor' ? 'bg-blue-100' : 'bg-green-100'
                   }`}>
                     <Text className={`text-xs font-bold uppercase ${
                       item.role?.name === 'admin' ? 'text-purple-700' : 
                       item.role?.name === 'supervisor' ? 'text-blue-700' : 'text-green-700'
                     }`}>{item.role?.name || 'Sin Rol'}</Text>
                   </View>
                   <View className={`ml-2 px-2 py-0.5 rounded text-xs ${
                     item.status === 'active' ? 'bg-emerald-100' : 'bg-red-100'
                   }`}>
                      <Text className={`text-xs font-bold uppercase ${
                        item.status === 'active' ? 'text-emerald-700' : 'text-red-700'
                      }`}>{item.status}</Text>
                   </View>
                 </View>
              </View>
              
              <View className="flex-row gap-2">
                 <TouchableOpacity className="p-2 bg-slate-50 rounded-lg" onPress={() => handleOpenModal(item)}>
                    <Edit size={18} color="#475569" />
                 </TouchableOpacity>
                 <TouchableOpacity className="p-2 bg-red-50 rounded-lg" onPress={() => handleDelete(item.id)}>
                    <Trash size={18} color="#ef4444" />
                 </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl h-3/4 p-6">
            <View className="flex-row justify-between items-center mb-6">
               <Text className="text-xl font-bold text-slate-900">
                 {editingId ? 'Editar Usuario' : 'Nuevo Usuario'}
               </Text>
               <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <X size={24} color="#64748b" />
               </TouchableOpacity>
            </View>

            <View className="gap-4">
              <View>
                <Text className="text-sm font-medium text-slate-700 mb-1">Nombre Completo</Text>
                <TextInput
                  className="border border-slate-300 rounded-lg p-3"
                  value={name}
                  onChangeText={setName}
                  placeholder="Ej: Juan Perez"
                />
              </View>

              {/* Email field removed as we can't edit it easily without Admin API */}

              <View>
                <Text className="text-sm font-medium text-slate-700 mb-2">Rol del Sistema</Text>
                <View className="flex-row gap-2">
                  {(['admin', 'supervisor', 'tecnico'] as UserRole[]).map((r) => (
                    <TouchableOpacity
                      key={r}
                      className={`flex-1 p-3 rounded-lg border items-center ${
                        role === r ? 'bg-blue-50 border-blue-500' : 'bg-white border-slate-200'
                      }`}
                      onPress={() => setRole(r)}
                    >
                      <Text className={`font-bold uppercase text-xs ${
                        role === r ? 'text-blue-700' : 'text-slate-500'
                      }`}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity 
                className="bg-blue-700 p-4 rounded-xl items-center mt-4"
                onPress={handleSave}
              >
                <Text className="text-white font-bold text-lg">Guardar Usuario</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
