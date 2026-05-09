// services/database.ts
import * as SQLite from 'expo-sqlite';

// Abrimos (o creamos) la base de datos
const db = SQLite.openDatabaseSync('billetera.db');

export const initDatabase = () => {
  db.execSync('PRAGMA foreign_keys = ON;');

  db.execSync(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    -- Insertamos tu nombre por defecto si no existe
    INSERT OR IGNORE INTO settings (key, value) VALUES ('username', 'Anthony');

    CREATE TABLE IF NOT EXISTS currencies (
      id INTEGER PRIMARY KEY, -- En SQLite esto ya es autoincremental
      code TEXT UNIQUE NOT NULL,
      symbol TEXT NOT NULL,
      exchange_rate REAL DEFAULT 1.0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT,
      type TEXT CHECK(type IN ('income', 'expense'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY,
      amount REAL NOT NULL,
      description TEXT,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT (datetime('now', 'localtime')),
      category_id INTEGER,
      currency_id INTEGER,
      savings_plan_id INTEGER NULL,
      FOREIGN KEY (category_id) REFERENCES categories (id),
      FOREIGN KEY (currency_id) REFERENCES currencies (id),
      FOREIGN KEY(savings_plan_id) REFERENCES savings_plans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS savings_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL, -- Meta siempre en USD
      created_at DATETIME DEFAULT (datetime('now', 'localtime'))
    );
  `);
};
export const seedDatabase = () => {
  // 1. Insertar monedas (Usa el código como clave para no duplicar)
  db.execSync(`
    INSERT OR IGNORE INTO currencies (id, code, symbol, exchange_rate) VALUES 
    (1, 'USD', '$', 1.0),
    (2, 'VES', 'Bs', 474.50),
    (3, 'COP', 'Cop', 3600.0);
  `);

  // 2. Insertar categorías
  db.execSync(`
    INSERT OR IGNORE INTO categories (id, name, icon, type) VALUES 
    (1, 'Comida', 'fast-food', 'expense'),
    (2, 'Transporte', 'bus', 'expense'),
    (3, 'Salario', 'cash', 'income'),
    (4, 'Ventas', 'cart', 'income'),
    (5, 'Abono a Ahorro','piggy-bank', 'expense'),
    (6, 'Retiro de Ahorro', 'bank-transfer', 'income');
  `);
}
export const updateExchangeRate = (code: string, newRate: number) => {
  return db.runSync(
    'UPDATE currencies SET exchange_rate = ? WHERE code = ?',
    [newRate, code]
  );
};

export const getAllCurrencies = () => {
  return db.getAllSync<{ id: number, code: string, symbol: string, exchange_rate: number }>(
    'SELECT * FROM currencies'
  );
};

// 👇 Agrega estas dos funciones al final del archivo 👇
export const getUserName = () => {
  try {
    const result = db.getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['username']);
    return result?.value || 'Usuario';
  } catch (e) {
    return 'Usuario';
  }
};

export const saveUserName = (name: string) => {
  db.runSync('UPDATE settings SET value = ? WHERE key = ?', [name, 'username']);
};

export const getTransactionHistory = () => {
  try {
    return db.getAllSync<any>(`
      SELECT 
        t.id, 
        t.amount, 
        t.description, 
        t.created_at, -- Asumiendo que tu tabla tiene esta columna (SQLite la crea por defecto si usaste CURRENT_TIMESTAMP)
        cat.name as category_name, 
        cat.type, 
        cur.code as currency_code, 
        cur.symbol as currency_symbol
      FROM transactions t
      JOIN categories cat ON t.category_id = cat.id
      JOIN currencies cur ON t.currency_id = cur.id
      ORDER BY t.id DESC 
    `);
  } catch (error) {
    console.error("Error fetching history:", error);
    return [];
  }
};

export const deleteTransaction = (id: number) => {
  try {
    db.runSync('DELETE FROM transactions WHERE id = ?', [id]);
  } catch (error) {
    console.error("Error al eliminar la transacción:", error);
  }
};
    
// export const resetDatabase = () => {
//   db.execSync(`
//     DROP TABLE IF EXISTS transactions;
//     DROP TABLE IF EXISTS categories;
//     DROP TABLE IF EXISTS currencies;
//   `);
//   initDatabase();
//   seedDatabase();
//   console.log("Base de datos reseteada por completo 🗑️✅");
// };

export default db;