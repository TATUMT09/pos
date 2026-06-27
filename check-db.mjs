const loginRes = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ slug: 'xoddogxona', login: 'admin', password: 'admin123' })
});
const { data } = await loginRes.json();
const token = data.token;

// Products
const prodsRes = await fetch('http://localhost:3000/api/products?active=false', {
  headers: { Authorization: `Bearer ${token}` }
});
const prodsData = await prodsRes.json();
console.log('Products:', prodsData.data?.map(p => `${p.id}:${p.name}(cat:${p.categoryId})`).join(', '));

// Test: yangi taom qo'shish
const addRes = await fetch('http://localhost:3000/api/products', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ name: 'Non', categoryId: 1, price: 2000, description: '' })
});
const addData = await addRes.json();
console.log('Add product:', addData.success, addData.data?.name, addData.message);
