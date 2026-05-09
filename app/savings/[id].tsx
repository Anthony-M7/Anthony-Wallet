import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Surface, useTheme, IconButton, Portal, Modal, TextInput, Button, Avatar, ProgressBar, Chip } from 'react-native-paper';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import db from '../../services/database';

export default function SavingsDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams(); // Capturamos el ID del plan desde la URL
  const planId = Number(Array.isArray(id) ? id[0] : id);

  const [plan, setPlan] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<any[]>([]);
  
  // Estados para el Modal de Abono/Retiro
  const [modalVisible, setModalVisible] = useState(false);
  const [actionType, setActionType] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState(1);

  // 🧠 Cargar toda la información del plan
  const loadPlanDetails = useCallback(() => {
    try {
      // 1. Datos del plan
      const planData = db.getFirstSync<any>('SELECT * FROM savings_plans WHERE id = ?', [planId]);
      
      // 2. Historial de abonos/retiros
      const txData = db.getAllSync<any>(`
        SELECT 
          t.id, t.amount, t.created_at, 
          cat.type as cat_type, 
          cur.code as currency_code, cur.symbol as currency_symbol, cur.exchange_rate
        FROM transactions t
        JOIN categories cat ON t.category_id = cat.id
        JOIN currencies cur ON t.currency_id = cur.id
        WHERE t.savings_plan_id = ?
        ORDER BY t.id DESC
      `, [planId]);

      // 3. Calcular progreso en USD
      let currentUSD = 0;
      txData.forEach(tx => {
        const usdValue = tx.amount / tx.exchange_rate;
        if (tx.cat_type === 'expense') currentUSD += usdValue; // Abono (sale de tu bolsillo, entra al ahorro)
        if (tx.cat_type === 'income') currentUSD -= usdValue;  // Retiro (sale del ahorro, entra a tu bolsillo)
      });

      let percentage = planData ? currentUSD / planData.target_amount : 0;
      if (percentage < 0) percentage = 0;
      if (percentage > 1) percentage = 1;

      setPlan({ ...planData, currentUSD, percentage });
      setTransactions(txData);
      
      // 4. Cargar Monedas para el formulario
      setCurrencies(db.getAllSync('SELECT * FROM currencies'));

    } catch (e) {
      console.error("Error cargando detalles del plan:", e);
    }
  }, [id]);

  useFocusEffect(loadPlanDetails);

  // 💰 Registrar un Abono o Retiro
  const handleTransaction = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return;

    try {
      // Buscamos las categorías especiales que creamos para esto
      const catName = actionType === 'deposit' ? 'Abono a Ahorro' : 'Retiro de Ahorro';
      const category = db.getFirstSync<any>('SELECT id FROM categories WHERE name = ?', [catName]);

      if (!category) {
        alert("Error: Faltan las categorías de ahorro en la base de datos.");
        return;
      }

      // Insertamos la transacción vinculada a este savings_plan_id
      db.runSync(
        `INSERT INTO transactions (amount, description, category_id, currency_id, savings_plan_id) 
         VALUES (?, ?, ?, ?, ?)`,
        [numAmount, `${actionType === 'deposit' ? 'Abono a' : 'Retiro de'} ${plan.name}`, category.id, selectedCurrency, planId]
      );

      setModalVisible(false);
      setAmount('');
      loadPlanDetails(); // Recargamos para actualizar la barra

    } catch (e) {
      console.error("Error al registrar transacción de ahorro:", e);
    }
  };

  const openModal = (type: 'deposit' | 'withdraw') => {
    setActionType(type);
    setModalVisible(true);
  };

  if (!plan) return <View style={[styles.container, { backgroundColor: theme.colors.background }]} />;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      
      <View style={styles.header}>
        <IconButton icon="arrow-left" iconColor={theme.colors.onBackground} onPress={() => router.back()} />
        <Text variant="headlineSmall" style={{ color: theme.colors.onBackground, fontWeight: 'bold' }}>
          {plan.name}
        </Text>
        <View style={{ width: 48 }} />
      </View>

      {/* Tarjeta Gigante de Progreso */}
      <View style={{ paddingHorizontal: 16, marginBottom: 24 }}>
        <Surface style={[styles.progressCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
            PROGRESO DE LA META (USD)
          </Text>
          <Text variant="displayMedium" style={{ color: theme.colors.primary, fontWeight: '900', textAlign: 'center', marginVertical: 8 }}>
            ${plan.currentUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            <Text style={{ fontSize: 16, color: theme.colors.onSurfaceVariant }}> / ${plan.target_amount}</Text>
          </Text>
          
          <ProgressBar progress={plan.percentage} color={theme.colors.primary} style={styles.progressBar} />
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>0%</Text>
            <Text variant="labelSmall" style={{ color: theme.colors.primary, fontWeight: 'bold' }}>{(plan.percentage * 100).toFixed(1)}%</Text>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>100%</Text>
          </View>
        </Surface>

        {/* Botones de Acción Rápida */}
        <View style={styles.actionButtonsRow}>
          <Button 
            mode="contained" 
            icon="plus" 
            onPress={() => openModal('deposit')}
            style={[styles.actionButton, { flex: 1, marginRight: 8 }]}
            buttonColor="#10b981" // Verde para abonos
          >
            Abonar
          </Button>
          <Button 
            mode="contained-tonal" 
            icon="bank-transfer-out" 
            onPress={() => openModal('withdraw')}
            style={[styles.actionButton, { flex: 1, marginLeft: 8 }]}
            buttonColor="rgba(244, 63, 94, 0.2)" // Rojo transparente para retiros
            textColor="#f43f5e"
          >
            Retirar
          </Button>
        </View>
      </View>

      {/* Historial del Plan */}
      <Text variant="titleMedium" style={{ color: theme.colors.onBackground, fontWeight: 'bold', paddingHorizontal: 16, marginBottom: 16 }}>
        Historial de Movimientos
      </Text>

      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        ListEmptyComponent={
          <Text style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: 20 }}>
            Aún no has hecho abonos a esta meta.
          </Text>
        }
        renderItem={({ item }) => {
          const isDeposit = item.cat_type === 'expense'; // Abono = Sale de billetera, entra a ahorro
          return (
            <Surface style={[styles.txItem, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <Avatar.Icon 
                size={40} 
                icon={isDeposit ? 'arrow-down-left' : 'arrow-up-right'} 
                color={isDeposit ? '#10b981' : '#f43f5e'} 
                style={{ backgroundColor: isDeposit ? '#10b98120' : '#f43f5e20' }} 
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: theme.colors.onSurface, fontWeight: 'bold' }}>
                  {isDeposit ? 'Abono' : 'Retiro de Emergencia'}
                </Text>
                <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>
                  {new Date(item.created_at).toLocaleDateString('es-VE')}
                </Text>
              </View>
              <Text style={{ color: isDeposit ? '#10b981' : '#f43f5e', fontWeight: 'bold' }}>
                {isDeposit ? '+' : '-'} {item.currency_symbol} {item.amount.toLocaleString()}
              </Text>
            </Surface>
          )
        }}
      />

      {/* Modal de Transacción */}
      <Portal>
        <Modal 
          visible={modalVisible} 
          onDismiss={() => setModalVisible(false)} 
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}
        >
          <Text variant="headlineSmall" style={{ fontWeight: 'bold', marginBottom: 20, color: actionType === 'deposit' ? '#10b981' : '#f43f5e' }}>
            {actionType === 'deposit' ? 'Hacer Abono' : 'Retirar Fondos'}
          </Text>
          
          <TextInput
            label="Monto"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            mode="outlined"
            style={{ marginBottom: 16 }}
          />

          <Text variant="labelSmall" style={{ opacity: 0.6, marginBottom: 8, letterSpacing: 1 }}>MONEDA DEL MOVIMIENTO</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
            {currencies.map((curr) => (
              <Chip 
                key={curr.id}
                selected={selectedCurrency === curr.id}
                onPress={() => setSelectedCurrency(curr.id)}
                selectedColor={theme.colors.primary}
              >
                {curr.code}
              </Chip>
            ))}
          </View>

          <Button 
            mode="contained" 
            onPress={handleTransaction} 
            buttonColor={actionType === 'deposit' ? '#10b981' : '#f43f5e'}
            style={{ borderRadius: 12, paddingVertical: 4 }}
          >
            Confirmar {actionType === 'deposit' ? 'Abono' : 'Retiro'}
          </Button>
        </Modal>
      </Portal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 40, paddingBottom: 10 },
  progressCard: { padding: 24, borderRadius: 24, alignItems: 'center' },
  progressBar: { height: 12, borderRadius: 6, width: '100%', backgroundColor: '#333' },
  actionButtonsRow: { flexDirection: 'row', marginTop: 16 },
  actionButton: { borderRadius: 12 },
  txItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 10 },
  modal: { padding: 24, margin: 20, borderRadius: 24 }
});