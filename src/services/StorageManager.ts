import { openDB } from 'idb';

const databaseName = 'FinanceFlow';

export const useAppStorage = () => {
  const save = async <T,>(key: string, value: T) => {
    try {
      if ('indexedDB' in window) {
        const db = await openDB(databaseName, 1, {
          upgrade(database) {
            if (!database.objectStoreNames.contains('data')) database.createObjectStore('data');
            if (!database.objectStoreNames.contains('pending')) database.createObjectStore('pending', { keyPath: 'id' });
          }
        });
        await db.put('data', value, key);
      } else {
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (error) {
      console.error('Erro ao salvar dados:', error);
    }
  };

  const get = async <T,>(key: string): Promise<T | null> => {
    try {
      if ('indexedDB' in window) {
        const db = await openDB(databaseName, 1);
        return (await db.get('data', key)) ?? null;
      }
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : null;
    } catch (error) {
      console.error('Erro ao recuperar dados:', error);
      return null;
    }
  };

  return { save, get };
};
