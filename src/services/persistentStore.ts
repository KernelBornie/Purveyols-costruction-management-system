export async function getStore(key: string): Promise<any> {
  try {
    const data = localStorage.getItem(`persistent_store_${key}`);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error('Error reading persistentStore', e);
    return null;
  }
}

export async function setStore(key: string, value: any): Promise<void> {
  try {
    localStorage.setItem(`persistent_store_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error('Error writing persistentStore', e);
  }
}
