import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Modal, Portal, Text, TextInput, Button, SegmentedButtons, IconButton, useTheme, Chip } from 'react-native-paper';
import db from '../services/database';

interface TransactionModalProps {
  visible: boolean;
  onDismiss: () => void;
  onSave: () => void;
}

export default function TransactionModal({ visible, onDismiss, onSave }: TransactionModalProps) {
  const theme = useTheme();
  
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState(1); 
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  
  const [currencies, setCurrencies] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  // 1. CARGA DINÁMICA CORREGIDA
  useEffect(() => {
    if (visible) {
      const curData = db.getAllSync('SELECT * FROM currencies');
      setCurrencies(curData);

      // Traemos las categorías según el tipo (Ingreso/Gasto)
      const catData = db.getAllSync('SELECT * FROM categories WHERE type = ?', [type]);
      setCategories(catData);
      
      // Auto-seleccionamos la primera categoría válida para evitar el error del -1500
      if (catData.length > 0) {
        setSelectedCategory(catData[0].id);
      }
    }
  }, [visible, type]);

  const handleSave = () => {
    if (!amount || isNaN(parseFloat(amount)) || !selectedCategory) return;

    try {
      db.runSync(
        `INSERT INTO transactions (amount, description, category_id, currency_id) 
         VALUES (?, ?, ?, ?)`,
        [parseFloat(amount), description, selectedCategory, selectedCurrency]
      );
      onSave(); // Refresca el dashboard
      onDismiss(); // Cierra el modal
      setAmount('');
      setDescription('');
    } catch (e) {
      console.error("Error al guardar transacción:", e);
    }
  };

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.title}>Nuevo Registro</Text>
          <IconButton icon="close" onPress={onDismiss} />
        </View>

        <SegmentedButtons
          value={type}
          onValueChange={setType}
          buttons={[
            { value: 'expense', label: 'Gasto', icon: 'minus', checkedColor: '#f43f5e' },
            { value: 'income', label: 'Ingreso', icon: 'plus', checkedColor: '#10b981' },
          ]}
          style={styles.typeSelector}
        />

        <TextInput
          label="Monto"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          mode="outlined"
          style={styles.input}
        />

        {/* SELECTOR DE MONEDA */}
        <Text variant="labelSmall" style={styles.label}>MONEDA</Text>
        <View style={styles.chipGroup}>
          {currencies.map((curr) => (
            <Chip 
              key={`curr-${curr.id}`}
              selected={selectedCurrency === curr.id}
              onPress={() => setSelectedCurrency(curr.id)}
              style={styles.chip}
              selectedColor={theme.colors.primary}
            >
              {curr.code}
            </Chip>
          ))}
        </View>

        {/* SELECTOR DE CATEGORÍA (¡Lo que faltaba!) */}
        <Text variant="labelSmall" style={styles.label}>CATEGORÍA</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          <View style={styles.chipGroup}>
            {categories.map((cat) => (
              <Chip 
                key={`cat-${cat.id}`}
                selected={selectedCategory === cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={styles.chip}
                selectedColor={type === 'income' ? '#10b981' : '#f43f5e'}
              >
                {cat.name}
              </Chip>
            ))}
          </View>
        </ScrollView>

        <TextInput
          label="Descripción (opcional)"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          style={styles.input}
        />

        <Button 
          mode="contained" 
          onPress={handleSave} 
          style={styles.saveButton}
          buttonColor={type === 'income' ? '#10b981' : theme.colors.primary}
          textColor="#121212"
        >
          Confirmar {type === 'income' ? 'Ingreso' : 'Gasto'}
        </Button>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modal: { padding: 24, margin: 20, borderRadius: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontWeight: 'bold' },
  typeSelector: { marginBottom: 25 },
  input: { marginBottom: 20 },
  label: { opacity: 0.6, marginBottom: 8, letterSpacing: 1 },
  chipGroup: { flexDirection: 'row', gap: 8 },
  chip: { borderRadius: 12 },
  categoryScroll: { marginBottom: 25 },
  saveButton: { marginTop: 10, paddingVertical: 8, borderRadius: 16 }
});