import React, { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
// 1. Añade useFocusEffect a tus importaciones de expo-router
import { useRouter, useFocusEffect } from 'expo-router';
import { Text, useTheme, Surface, IconButton, Portal, Button, Avatar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBalance  } from '@/hooks/useBalance';
import TransactionModal from '@/components/TransactionModal';
import { getUserName } from '@/services/database';

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const router = useRouter(); // 👈 Inicializamos el router
  const [userName, setUserName] = useState('Usuario');
  
  const [modalVisible, setModalVisible] = useState(false);
  const { totalUSD, balances, recentActivity, refresh } = useBalance();

  useFocusEffect(
    useCallback(() => {
      setUserName(getUserName());
      refresh(); // De paso, refrescamos el balance por si cambiaron las tasas
    }, [refresh])
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView 
        style={styles.container}
        contentContainerStyle={{ 
          paddingTop: insets.top + 20, 
          paddingBottom: insets.bottom + 40,
          paddingHorizontal: 24 
        }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text variant="labelSmall" style={[styles.greeting, { color: theme.colors.onSurfaceVariant }]}>
              {/* 👇 Mostramos el nombre dinámico en mayúsculas 👇 */}
              HOLA, {userName.toUpperCase()}
            </Text>
            <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onBackground }]}>
              Mi Billetera
            </Text>
          </View>
          <Surface style={styles.avatarContainer} elevation={1}>
            <IconButton icon="account" iconColor={theme.colors.onSurface} size={24} />
          </Surface>
        </View>

        {/* Card de Balance Principal */}
        <Surface style={[styles.balanceCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <Text variant="labelMedium" style={[styles.balanceLabel, { color: theme.colors.onSurfaceVariant }]}>
            BALANCE TOTAL (USD)
          </Text>
          <View style={{ alignItems: 'center', justifyContent: 'center', width: '100%', marginVertical: 10 }}>
            <Text 
              variant="displayMedium" 
              style={[
                styles.balanceAmount, 
                { color: theme.colors.onSurface, textAlign: 'center' }
              ]}
            >
              <Text style={{ color: theme.colors.primary, fontSize: 32 }}>$ </Text>
              {totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          
          <View style={[styles.divider, { backgroundColor: theme.colors.outlineVariant }]} />
          <View style={styles.balancesRow}>
            {balances.map((b) => (
              <View key={b.code} style={styles.balanceItem}>
                <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>{b.code}</Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, fontWeight: 'bold' }}>
                  {b.symbol} {b.subtotal.toLocaleString('es-VE', { minimumFractionDigits: 2 })}
                </Text>
                
                {/* 👇 NUEVO: Mostrar el equivalente en USD solo si no es la moneda base 👇 */}
                {b.code !== 'USD' && (
                  <Text 
                    variant="labelSmall" 
                    style={{ color: theme.colors.primary, opacity: 0.8, fontSize: 10, marginTop: 2 }}
                  >
                    ≈ $ {b.subtotalUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </Surface>

        {/* Acciones Rápidas - Optimizadas */}
        <View style={styles.actionsContainer}>
          {/* Botón unificado para registrar movimiento */}
          <QuickAction 
            icon="plus-minus-variant" // Un icono que representa ambos
            label="Registrar" 
            color="#10b981" 
            onPress={() => setModalVisible(true)} 
          />
          {/* Botón conectado a la pantalla de tasas */}
          <QuickAction 
            icon="currency-usd" 
            label="Tasas" 
            color="#3b82f6" 
            onPress={() => router.push('/settings')} // Asegúrate de que el nombre del archivo de la pantalla sea rates.tsx
          />
          <QuickAction icon="store" label="Mercado" color="#a855f7" onPress={() => router.push('/exchange')} />
          <QuickAction 
            icon="text-box-search" // Un icono de historial/búsqueda
            label="Historial" 
            color="#a855f7" 
            onPress={() => router.push('/history')} // 👈 Navega a nuestra nueva pantalla
          />
        </View>

        {/* Actividad Reciente */}
        <View style={styles.recentActivityContainer}>
          <Text variant="titleLarge" style={[styles.recentActivityTitle, { color: theme.colors.onBackground }]}>
            Actividad Reciente
          </Text>
          
          {/* 👇 Lógica de la Lista 👇 */}
          {recentActivity.length === 0 ? (
            <EmptyState />
          ) : (
            recentActivity.map((tx) => (
              <TransactionItem key={tx.id} transaction={tx} />
            ))
          )}
        </View>
      </ScrollView>

      {/* Modal de Transacción */}
      <TransactionModal 
        visible={modalVisible} 
        onDismiss={() => setModalVisible(false)} 
        onSave={refresh} 
      />
    </View>
  );
}



function QuickAction({ icon, label, color, onPress }: any) {
  const theme = useTheme();
  return (
    <View style={styles.actionItem}>
      <Button 
        mode="elevated" 
        onPress={onPress} 
        style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
        contentStyle={styles.actionButtonContent}
      >
        {/* Usamos el componente Icon de Paper o Avatar para los botones */}
        <Avatar.Icon size={40} icon={icon} color={color} style={{ backgroundColor: 'transparent' }} />
      </Button>
      <Text variant="labelSmall" style={{ color: theme.colors.onBackground, marginTop: 8 }}>{label}</Text>
    </View>
  );
}

function EmptyState() {
  const theme = useTheme();
  return (
    <View style={[styles.emptyStateContainer, { borderColor: theme.colors.outlineVariant }]}>
      <Avatar.Icon size={48} icon="inbox" style={{ backgroundColor: theme.colors.surfaceVariant }} color={theme.colors.onSurfaceVariant} />
      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12, fontStyle: 'italic' }}>
        No hay movimientos aún
      </Text>
    </View>
  );
}

// 👇 Pega esto al final de tu archivo (antes de const styles) 👇
function TransactionItem({ transaction }: any) {
  const theme = useTheme();
  const isIncome = transaction.type === 'income';
  const color = isIncome ? '#10b981' : '#f43f5e'; // Verde o Rojo
  const icon = isIncome ? 'arrow-down-left' : 'arrow-up-right';

  return (
    <Surface style={[styles.txItem, { backgroundColor: theme.colors.surface }]} elevation={1}>
      <View style={styles.txLeft}>
        <Avatar.Icon 
          size={40} 
          icon={icon} 
          color={color} 
          style={{ backgroundColor: `${color}20` }} // Fondo transparente del mismo color
        />
        <View style={styles.txInfo}>
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurface, fontWeight: 'bold' }}>
            {transaction.category_name}
          </Text>
          {transaction.description ? (
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
              {transaction.description}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.txRight}>
        <Text variant="bodyLarge" style={{ color, fontWeight: 'bold' }}>
          {isIncome ? '+' : '-'} {transaction.currency_symbol} {transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </Text>
        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {transaction.currency_code}
        </Text>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  greeting: { letterSpacing: 1.5, marginBottom: 4 },
  title: { fontWeight: 'bold' },
  avatarContainer: { borderRadius: 24, overflow: 'hidden' },
  balanceCard: { padding: 24, borderRadius: 32, marginBottom: 40 },
  balanceLabel: { textAlign: 'center', letterSpacing: 1, marginBottom: 8 },
  balanceAmount: { textAlign: 'center', fontWeight: '900' },
  divider: { height: 1, width: '100%', marginVertical: 20 },
  balancesRow: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', gap: 10 },
  balanceItem: { alignItems: 'center' },
  actionsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
  recentActivityContainer: { marginBottom: 20 },
  recentActivityTitle: { fontWeight: 'bold', marginBottom: 16 },
  emptyState: { padding: 40, alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderRadius: 24, borderColor: '#333' },
  // 👇 AGREGAR ESTO 👇
  actionItem: {
    alignItems: 'center',
  },
  actionButton: {
    // borderRadius: 5,
  },
  actionButtonContent: {
    height: 60,
    width: 74,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 24,
  },
  // 👇 AGREGAR ESTO 👇
  txItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  txInfo: {
    marginLeft: 12,
    flex: 1,
  },
  txRight: {
    alignItems: 'flex-end',
  }
});