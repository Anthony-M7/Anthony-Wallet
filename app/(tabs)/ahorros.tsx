import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text, Surface, useTheme, IconButton, Portal, Modal, TextInput, Button, Avatar, ProgressBar } from 'react-native-paper';
import { useFocusEffect, useRouter } from 'expo-router';
import db from '../../services/database';

// Interfaces para tipar nuestros datos
interface SavingsPlan {
  id: number;
  name: string;
  target_amount: number;
  created_at: string;
}

interface PlanWithProgress extends SavingsPlan {
  currentUSD: number;
  percentage: number;
}

export default function SavingsScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [plans, setPlans] = useState<PlanWithProgress[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Estados para el formulario de nuevo plan
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanTarget, setNewPlanTarget] = useState('');

  // 🧠 Cargar planes y calcular su progreso en tiempo real
  const loadPlans = useCallback(() => {
    try {
      // 1. Obtenemos todos los planes
      const rawPlans = db.getAllSync<SavingsPlan>('SELECT * FROM savings_plans ORDER BY id DESC');
      
      // 2. Para cada plan, calculamos cuánto dinero (convertido a USD) tiene asociado en transacciones
      const plansWithProgress = rawPlans.map(plan => {
        const progressResult = db.getFirstSync<{ saved_usd: number }>(`
          SELECT SUM(
            CASE 
              WHEN cat.type = 'expense' THEN t.amount / cur.exchange_rate -- Abonos suman al ahorro
              WHEN cat.type = 'income' THEN -(t.amount / cur.exchange_rate) -- Retiros restan al ahorro
              ELSE 0 
            END
          ) as saved_usd
          FROM transactions t
          JOIN categories cat ON t.category_id = cat.id
          JOIN currencies cur ON t.currency_id = cur.id
          WHERE t.savings_plan_id = ?
        `, [plan.id]);

        const currentUSD = progressResult?.saved_usd || 0;
        let percentage = currentUSD / plan.target_amount;
        
        // Limitamos el porcentaje entre 0 y 1 para la barra de progreso
        if (percentage < 0) percentage = 0;
        if (percentage > 1) percentage = 1;

        return {
          ...plan,
          currentUSD,
          percentage
        };
      });

      setPlans(plansWithProgress);
    } catch (e) {
      console.error("Error cargando planes de ahorro:", e);
    }
  }, []);

  useFocusEffect(loadPlans);

  // ➕ Crear un nuevo plan
  const handleCreatePlan = () => {
    if (!newPlanName || isNaN(parseFloat(newPlanTarget)) || parseFloat(newPlanTarget) <= 0) return;

    try {
      db.runSync(
        'INSERT INTO savings_plans (name, target_amount) VALUES (?, ?)',
        [newPlanName, parseFloat(newPlanTarget)]
      );
      setModalVisible(false);
      setNewPlanName('');
      setNewPlanTarget('');
      loadPlans(); // Recargar la lista
    } catch (e) {
      console.error("Error al crear plan:", e);
    }
  };

  // 🗑️ Eliminar un plan
  const confirmDelete = (planId: number, planName: string) => {
    Alert.alert(
      "Eliminar Plan",
      `¿Estás seguro de que deseas eliminar "${planName}"?\n\nLos fondos ahorrados desaparecerán de este registro. Si deseas que el dinero vuelva a tu balance general, debes registrar un "Ingreso" manualmente en el Dashboard.`,
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Sí, Eliminar", 
          style: "destructive",
          onPress: () => {
            db.runSync('DELETE FROM savings_plans WHERE id = ?', [planId]);
            loadPlans();
          }
        }
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      
      {/* Cabecera */}
      <View style={styles.header}>
        <IconButton icon="arrow-left" iconColor={theme.colors.onBackground} onPress={() => router.back()} />
        <Text variant="headlineSmall" style={{ color: theme.colors.onBackground, fontWeight: 'bold' }}>
          Metas de Ahorro
        </Text>
        <IconButton icon="plus" iconColor={theme.colors.primary} onPress={() => setModalVisible(true)} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Sumario Total Ahorrado */}
        <Surface style={[styles.summaryCard, { backgroundColor: theme.colors.primaryContainer }]} elevation={2}>
          <Text variant="labelMedium" style={{ color: theme.colors.onPrimaryContainer }}>TOTAL EN FONDOS (USD)</Text>
          <Text variant="displayMedium" style={{ color: theme.colors.onPrimaryContainer, fontWeight: '900' }}>
            ${plans.reduce((sum, p) => sum + p.currentUSD, 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </Text>
        </Surface>

        {/* Lista de Planes */}
        {plans.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Avatar.Icon size={64} icon="piggy-bank-outline" style={{ backgroundColor: 'transparent' }} color={theme.colors.onSurfaceVariant} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 16, textAlign: 'center' }}>
              No tienes metas de ahorro activas.{"\n"}Toca el "+" para crear una.
            </Text>
          </View>
        ) : (
          plans.map(plan => (
            <Surface key={plan.id} style={[styles.planCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <View style={styles.planHeader}>
                <View style={{ flex: 1 }}>
                  <Text variant="titleLarge" style={{ color: theme.colors.onSurface, fontWeight: 'bold' }}>
                    {plan.name}
                  </Text>
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                    Meta: ${plan.target_amount.toLocaleString('en-US')}
                  </Text>
                </View>
                <IconButton 
                  icon="trash-can-outline" 
                  iconColor="#f43f5e" 
                  size={20} 
                  onPress={() => confirmDelete(plan.id, plan.name)} 
                />
              </View>

              {/* Barra de Progreso */}
              <View style={styles.progressContainer}>
                <View style={styles.progressTextRow}>
                  <Text variant="labelMedium" style={{ color: theme.colors.primary, fontWeight: 'bold' }}>
                    ${plan.currentUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                    {(plan.percentage * 100).toFixed(1)}%
                  </Text>
                </View>
                <ProgressBar 
                  progress={plan.percentage} 
                  color={plan.percentage >= 1 ? '#10b981' : theme.colors.primary} 
                  style={styles.progressBar} 
                />
              </View>
              
              {/* Aquí luego añadiremos el botón para abrir los detalles y hacer abonos */}
              <Button 
                mode="text" 
                textColor={theme.colors.primary} 
                onPress={() => router.push(`../savings/${plan.id}`)}
              >
                Ver detalles y Abonos
              </Button>
            </Surface>
          ))
        )}
      </ScrollView>

      {/* Modal para Crear Plan */}
      <Portal>
        <Modal 
          visible={modalVisible} 
          onDismiss={() => setModalVisible(false)} 
          contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}
        >
          <Text variant="headlineSmall" style={styles.modalTitle}>Nueva Meta</Text>
          
          <TextInput
            label="Nombre de la Meta (ej. Laptop nueva)"
            value={newPlanName}
            onChangeText={setNewPlanName}
            mode="outlined"
            style={styles.input}
          />
          
          <TextInput
            label="Monto Objetivo (en USD)"
            value={newPlanTarget}
            onChangeText={setNewPlanTarget}
            keyboardType="numeric"
            mode="outlined"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
          />

          <Button 
            mode="contained" 
            onPress={handleCreatePlan} 
            style={styles.saveButton}
            buttonColor={theme.colors.primary}
            textColor="#121212"
          >
            Crear Plan de Ahorro
          </Button>
        </Modal>
      </Portal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 40, paddingBottom: 10 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },
  summaryCard: { padding: 24, borderRadius: 24, alignItems: 'center', marginBottom: 24 },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  
  planCard: { borderRadius: 16, padding: 16, marginBottom: 16 },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  progressContainer: { marginBottom: 16 },
  progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressBar: { height: 8, borderRadius: 4, backgroundColor: '#333' },
  
  modal: { padding: 24, margin: 20, borderRadius: 24 },
  modalTitle: { fontWeight: 'bold', marginBottom: 20 },
  input: { marginBottom: 16 },
  saveButton: { marginTop: 10, paddingVertical: 8, borderRadius: 12 }
});