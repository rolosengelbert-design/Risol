import Dexie from 'dexie';

export const db = new Dexie('risol');

db.version(1).stores({
  products: '++id, name, category, status', // category: 'Risol Goreng', 'Risol Frozen'
  transactions: '++id, receiptNo, date',
  transactionItems: '++id, transactionId, productId',
  customers: '++id, name',
  settings: 'id' // single row
});

// Populate initial data if empty
export const initializeData = async () => {
  const productsCount = await db.products.count();
  if (productsCount === 0) {
    const defaultProducts = [
      {
        name: 'Risol Creamy Mayo',
        category: 'Risol Goreng',
        hpp: 2500,
        sellPrice: 5000,
        stock: 50,
        unit: 'pcs',
        status: 'Ready',
        image: '' // optional base64 or path
      },
      {
        name: 'Risol Choco Cheese',
        category: 'Risol Goreng',
        hpp: 2800,
        sellPrice: 5500,
        stock: 40,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      },
      {
        name: 'Risol Choco Melt',
        category: 'Risol Goreng',
        hpp: 2600,
        sellPrice: 5000,
        stock: 30,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      },
      {
        name: 'Risol Choco Crunchy',
        category: 'Risol Goreng',
        hpp: 2700,
        sellPrice: 5500,
        stock: 35,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      },
      {
        name: 'Risol Chizzy',
        category: 'Risol Goreng',
        hpp: 3000,
        sellPrice: 6000,
        stock: 20,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      },
      {
        name: 'Risol Matcha',
        category: 'Risol Goreng',
        hpp: 2800,
        sellPrice: 5500,
        stock: 25,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      },
      {
        name: 'Risol Mentai',
        category: 'Risol Goreng',
        hpp: 3500,
        sellPrice: 7000,
        stock: 15,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      },
      {
        name: 'Risol Tuna Mayo',
        category: 'Risol Goreng',
        hpp: 3200,
        sellPrice: 6500,
        stock: 20,
        unit: 'pcs',
        status: 'Ready',
        image: ''
      }
    ];

    await db.products.bulkAdd(defaultProducts);
  }

  const settingsCount = await db.settings.count();
  if (settingsCount === 0) {
    await db.settings.add({
      id: 1,
      storeName: 'Rissoul',
      address: 'Jl. Contoh Alamat No. 123',
      whatsapp: '081234567890',
      receiptNote: 'Terima kasih telah berbelanja!',
      logo: '' // base64 logo string
    });
  }
};
