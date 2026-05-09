import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, TextInput, Button, Snackbar, List, Surface, useTheme } from 'react-native-paper';
import { getAllCurrencies, updateExchangeRate, getUserName, saveUserName } from '@/services/database'; 

export default function ConfigScreen() {
  const theme = useTheme();
  const [currencies, setCurrencies] = useState<any[]>([]);
  const [rates, setRates] = useState<any>({});
  const [userName, setUserName] = useState(''); // 👈 Nuevo estado para el nombre
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const loadData = () => {
      // 👈 Cargamos el nombre guardado
      setUserName(getUserName()); 
      
      const data = getAllCurrencies();
      setCurrencies(data);
      const initialRates: any = {};
      data.forEach(c => {
        initialRates[c.code] = c.exchange_rate.toString();
      });
      setRates(initialRates);
    };
    loadData();
  }, []);

  const handleSave = () => {
    try {
      // 👈 Guardamos el nombre
      if (userName.trim() !== '') {
        saveUserName(userName.trim());
      }

      Object.keys(rates).forEach(code => {
        if (code !== 'USD') {
          const numValue = parseFloat(rates[code]);
          if (!isNaN(numValue) && numValue > 0) {
            updateExchangeRate(code, numValue);
          }
        }
      });
      setVisible(true);
    } catch (e) {
      console.error("Error al guardar:", e);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <Text variant="headlineMedium" style={{ color: theme.colors.onBackground, fontWeight: 'bold' }}>
            Configuración
          </Text>
        </View>

        {/* 👇 NUEVA SECCIÓN: Perfil 👇 */}
        <Surface style={[styles.card, { backgroundColor: theme.colors.surface, marginBottom: 24 }]} elevation={1}>
          <List.Item
            title="Perfil"
            titleStyle={{ color: theme.colors.onSurface, fontWeight: 'bold' }}
            left={props => <List.Icon {...props} icon="account" color={theme.colors.primary} />}
          />
          <TextInput
            label="Tu Nombre"
            value={userName}
            onChangeText={setUserName}
            mode="outlined"
            style={styles.input}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
            textColor={theme.colors.onSurface}
          />
        </Surface>

        {/* Lista de Monedas */}
        {currencies.map((curr) => (
          <Surface key={curr.id} style={[styles.card, { backgroundColor: theme.colors.surface }]} elevation={1}>
            <List.Item
              title={curr.code}
              titleStyle={{ color: theme.colors.onSurface, fontWeight: 'bold' }}
              description={curr.code === 'USD' ? "Moneda Base Fija" : `1 USD = ${rates[curr.code] || 0} ${curr.code}`}
              descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
              left={props => <List.Icon {...props} icon="currency-usd" color={theme.colors.primary} />}
            />
            
            {/* Solo mostramos el input si NO es USD */}
            {curr.code !== 'USD' && (
              <TextInput
                label={`Tasa ${curr.code}`}
                value={rates[curr.code]}
                onChangeText={text => setRates({...rates, [curr.code]: text})}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.onSurface}
              />
            )}
          </Surface>
        ))}

        {/* Botón de Guardar */}
        <Button
          mode="contained"
          onPress={handleSave}
          style={styles.button}
          contentStyle={{ height: 50 }}
          buttonColor={theme.colors.primary}
          textColor="#121212" // Texto oscuro para contrastar con el cian/primario
        >
          Guardar Cambios
        </Button>
      </ScrollView>

      {/* Notificación flotante de éxito */}
      <Snackbar
        visible={visible}
        onDismiss={() => setVisible(false)}
        duration={3000}
        style={{ backgroundColor: '#10b981' }} // Verde éxito
      >
        Tasas actualizadas. El dashboard reflejará los cambios.
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
    marginTop: 20,
  },
  card: {
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
  },
  input: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  button: {
    marginTop: 24,
    borderRadius: 12,
  },
});