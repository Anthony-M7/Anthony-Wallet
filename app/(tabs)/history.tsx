import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { deleteTransaction, getTransactionHistory } from '@/services/database';
import { Text, Searchbar, Chip, Surface, Avatar, useTheme, IconButton, Modal, Portal, Button } from 'react-native-paper';
import { useFocusEffect, useRouter } from 'expo-router';

export default function HistoryScreen() {
  const theme = useTheme();
  const router = useRouter();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'income', 'expense'
  const [transactions, setTransactions] = useState<any[]>([]);

  const [selectedTx, setSelectedTx] = useState<any>(null); // Guardará la transacción tocada
  const [modalVisible, setModalVisible] = useState(false);

  // Recargar datos cada vez que se abre la pantalla
  useFocusEffect(
    useCallback(() => {
      const data = getTransactionHistory();
      setTransactions(data);
    }, [])
  );

  const openModal = (tx: any) => {
    setSelectedTx(tx);
    setModalVisible(true);
  };

  // 🗑️ Función para confirmar y eliminar
  const handleDelete = (id: number) => {
    Alert.alert(
      "Eliminar Registro",
      "¿Estás seguro de que deseas eliminar este movimiento? Tu balance se actualizará automáticamente.",
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Sí, Eliminar", 
          style: "destructive",
          onPress: () => {
            deleteTransaction(id);
            // Recargamos la lista después de borrar
            setTransactions(getTransactionHistory());
          }
        }
      ]
    );
  };

  // 🧠 Motor de Búsqueda y Filtrado (Se ejecuta en tiempo real)
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      // 1. Filtro por Tipo (Ingreso/Gasto)
      const matchesType = filterType === 'all' || tx.type === filterType;
      
      // 2. Filtro por Búsqueda (Descripción o Categoría)
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        (tx.description && tx.description.toLowerCase().includes(query)) ||
        (tx.category_name && tx.category_name.toLowerCase().includes(query));

      return matchesType && matchesSearch;
    });
  }, [transactions, searchQuery, filterType]);

  // Componente para cada fila de transacción
  const renderItem = ({ item }: { item: any }) => {
    const isIncome = item.type === 'income';
    const color = isIncome ? '#10b981' : '#f43f5e';
    const icon = isIncome ? 'arrow-down-left' : 'arrow-up-right';

    const dateText = item.created_at ? new Date(item.created_at).toLocaleDateString('es-VE', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    }) : `Registro #${item.id}`;

    return (
      // 👇 Envolvemos el Surface en un TouchableOpacity 👇
      <TouchableOpacity activeOpacity={0.7} onPress={() => openModal(item)}>
        <Surface style={[styles.txItem, { backgroundColor: theme.colors.surface }]} elevation={1}>
          <View style={styles.txLeft}>
            <Avatar.Icon size={44} icon={icon} color={color} style={{ backgroundColor: `${color}15` }} />
            <View style={styles.txInfo}>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurface, fontWeight: 'bold' }}>
                {item.category_name}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
                {item.description || 'Sin descripción'} • {dateText}
              </Text>
            </View>
          </View>

          <View style={styles.txRight}>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="titleMedium" style={{ color, fontWeight: 'bold' }}>
                {isIncome ? '+' : '-'} {item.currency_symbol} {item.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {item.currency_code}
              </Text>
            </View>
            
            {/* Botón de eliminar */}
            <IconButton 
              icon="trash-can-outline" 
              iconColor={theme.colors.error || '#ef4444'} 
              size={20} 
              onPress={() => handleDelete(item.id)}
              style={{ margin: 0, marginLeft: 8 }}
            />
          </View>
        </Surface>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      
      <View style={styles.header}>
        <IconButton icon="arrow-left" iconColor={theme.colors.onBackground} onPress={() => router.back()} />
        <Text variant="headlineSmall" style={{ color: theme.colors.onBackground, fontWeight: 'bold' }}>
          Historial
        </Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Buscar descripción o categoría..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={{ backgroundColor: theme.colors.surface }}
          iconColor={theme.colors.primary}
          inputStyle={{ color: theme.colors.onSurface }}
        />
      </View>

      <View style={styles.filtersContainer}>
        <Chip 
          selected={filterType === 'all'} 
          onPress={() => setFilterType('all')}
          style={styles.chip}
          selectedColor={filterType === 'all' ? theme.colors.primary : theme.colors.onSurfaceVariant}
        >
          Todos
        </Chip>
        <Chip 
          selected={filterType === 'income'} 
          onPress={() => setFilterType('income')}
          style={styles.chip}
          selectedColor={filterType === 'income' ? '#10b981' : theme.colors.onSurfaceVariant}
        >
          Ingresos
        </Chip>
        <Chip 
          selected={filterType === 'expense'} 
          onPress={() => setFilterType('expense')}
          style={styles.chip}
          selectedColor={filterType === 'expense' ? '#f43f5e' : theme.colors.onSurfaceVariant}
        >
          Gastos
        </Chip>
      </View>

      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Avatar.Icon size={64} icon="text-box-search-outline" style={{ backgroundColor: 'transparent' }} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 16 }}>
              No se encontraron movimientos.
            </Text>
          </View>
        )}
      />

      {/* 👇 NUEVO MODAL DE DETALLES 👇 */}
      <Portal>
        <Modal 
          visible={modalVisible} 
          onDismiss={() => setModalVisible(false)} 
          contentContainerStyle={[styles.modalContent, { backgroundColor: theme.colors.surface }]}
        >
          {selectedTx && (
            <>
              {/* Encabezado con Icono Grande */}
              <View style={styles.modalHeader}>
                <Avatar.Icon 
                  size={64} 
                  icon={selectedTx.type === 'income' ? 'arrow-down-left' : 'arrow-up-right'} 
                  color={selectedTx.type === 'income' ? '#10b981' : '#f43f5e'} 
                  style={{ backgroundColor: `${selectedTx.type === 'income' ? '#10b981' : '#f43f5e'}15` }} 
                />
                <Text variant="headlineMedium" style={{ color: theme.colors.onSurface, fontWeight: 'bold', marginTop: 16 }}>
                  {selectedTx.type === 'income' ? '+' : '-'} {selectedTx.currency_symbol} {selectedTx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </Text>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 }}>
                  {selectedTx.category_name}
                </Text>
              </View>

              <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />

              {/* Detalles Estructurados */}
              <View style={styles.detailRow}>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>Fecha y Hora</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                  {selectedTx.created_at ? new Date(selectedTx.created_at).toLocaleString('es-VE') : 'N/A'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>Moneda</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                  {selectedTx.currency_code} ({selectedTx.currency_symbol})
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>Descripción</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, textAlign: 'right', flex: 1, marginLeft: 16 }}>
                  {selectedTx.description || 'Sin descripción detallada'}
                </Text>
              </View>

              {/* Botón Cerrar */}
              <Button 
                mode="contained" 
                onPress={() => setModalVisible(false)} 
                style={styles.closeButton}
                buttonColor={theme.colors.primary}
                textColor="#121212"
              >
                Cerrar Detalles
              </Button>
            </>
          )}
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 40, paddingBottom: 10 },
  searchContainer: { paddingHorizontal: 16, marginBottom: 12 },
  filtersContainer: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 16, gap: 8 },
  chip: { borderRadius: 20 },
  listContent: { paddingHorizontal: 16, paddingBottom: 40 },
  txItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 20, marginBottom: 12 },
  txLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  txInfo: { marginLeft: 12, flex: 1 },
  txRight: { alignItems: 'flex-end', marginLeft: 8 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  modalContent: {
    padding: 24,
    margin: 20,
    borderRadius: 24,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  divider: {
    height: 1,
    width: '100%',
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  closeButton: {
    marginTop: 24,
    borderRadius: 12,
  }
});