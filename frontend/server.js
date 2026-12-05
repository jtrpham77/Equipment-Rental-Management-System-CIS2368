const express = require('express');
const app = express();

// Address of the Flask API from Sprint 1
const API = 'https://equipment-rental-api.onrender.com';

// Use EJS for the pages, and let the server read data sent from forms
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));

// Helper: call the Flask API and return { ok, data }
async function callApi(path, method = 'GET', body = null) {
  const options = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) options.body = JSON.stringify(body);
  try {
    const response = await fetch(API + path, options);
    const data = await response.json();
    return { ok: response.ok, data };
  } catch (err) {
    return { ok: false, data: { error: 'Cannot reach the API. Is the Flask server running?' } };
  }
}

// Helper: go back to a page and show a success or error message there
function done(res, path, result, okMessage) {
  const type = result.ok ? 'success' : 'error';
  const msg = result.ok ? okMessage : result.data.error;
  res.redirect(`${path}?type=${type}&msg=${encodeURIComponent(msg)}`);
}

// Home page
app.get('/', (req, res) => {
  res.render('index');
});

// ---------- Customers ----------
app.get('/customers', async (req, res) => {
  const result = await callApi('/api/customer');
  res.render('customers', {
    customers: result.ok ? result.data : [],
    apiError: result.ok ? null : result.data.error,
    message: req.query.msg || null,
    type: req.query.type || 'success'
  });
});

app.post('/customers/add', async (req, res) => {
  const { firstname, lastname, email } = req.body;
  const result = await callApi('/api/customer', 'POST', { firstname, lastname, email });
  done(res, '/customers', result, 'Customer added');
});

app.post('/customers/update', async (req, res) => {
  const { id, firstname, lastname, email } = req.body;
  const result = await callApi('/api/customer', 'PUT', { id, firstname, lastname, email });
  done(res, '/customers', result, 'Customer updated');
});

app.post('/customers/delete', async (req, res) => {
  const result = await callApi('/api/customer?id=' + req.body.id, 'DELETE');
  done(res, '/customers', result, 'Customer deleted');
});

// ---------- Customer Specific Rentals ----------
app.get('/customers/:id/rentals', async (req, res) => {
  const customerId = req.params.id;
  const customerRes = await callApi('/api/customer?id=' + customerId);
  const rentalsRes = await callApi('/api/customer/rentals?customerid=' + customerId);
  
  res.render('customer_rentals', {
    customer: customerRes.ok ? customerRes.data : null,
    rentals: rentalsRes.ok ? rentalsRes.data : [],
    apiError: !rentalsRes.ok ? rentalsRes.data.error : null
  });
});

// ---------- Categories ----------
app.get('/categories', async (req, res) => {
  const result = await callApi('/api/category');
  res.render('categories', {
    categories: result.ok ? result.data : [],
    apiError: result.ok ? null : result.data.error,
    message: req.query.msg || null,
    type: req.query.type || 'success'
  });
});

app.post('/categories/add', async (req, res) => {
  const { categoryname, description } = req.body;
  const result = await callApi('/api/category', 'POST', { categoryname, description });
  done(res, '/categories', result, 'Category added');
});

app.post('/categories/update', async (req, res) => {
  const { id, categoryname, description } = req.body;
  const result = await callApi('/api/category', 'PUT', { id, categoryname, description });
  done(res, '/categories', result, 'Category updated');
});

app.post('/categories/delete', async (req, res) => {
  const result = await callApi('/api/category?id=' + req.body.id, 'DELETE');
  done(res, '/categories', result, 'Category deleted');
});

// ---------- Equipment ----------
app.get('/equipment', async (req, res) => {
  const eq = await callApi('/api/equipment');
  const cats = await callApi('/api/category');
  res.render('equipment', {
    equipment: eq.ok ? eq.data : [],
    categories: cats.ok ? cats.data : [],
    apiError: !eq.ok ? eq.data.error : (!cats.ok ? cats.data.error : null),
    message: req.query.msg || null,
    type: req.query.type || 'success'
  });
});

app.post('/equipment/add', async (req, res) => {
  const { equipmentname, categoryid, dailyrate, quantityavailable } = req.body;
  const result = await callApi('/api/equipment', 'POST',
    { equipmentname, categoryid, dailyrate, quantityavailable });
  done(res, '/equipment', result, 'Equipment added');
});

app.post('/equipment/update', async (req, res) => {
  const { id, equipmentname, categoryid, dailyrate, quantityavailable } = req.body;
  const result = await callApi('/api/equipment', 'PUT',
    { id, equipmentname, categoryid, dailyrate, quantityavailable });
  done(res, '/equipment', result, 'Equipment updated');
});

app.post('/equipment/delete', async (req, res) => {
  const result = await callApi('/api/equipment?id=' + req.body.id, 'DELETE');
  done(res, '/equipment', result, 'Equipment deleted');
});

// ---------- Inventory ----------
app.get('/inventory', async (req, res) => {
  const result = await callApi('/api/inventory');
  res.render('inventory', {
    items: result.ok ? result.data : [],
    apiError: result.ok ? null : result.data.error
  });
});

// ---------- Rentals ----------
app.get('/rentals', async (req, res) => {
  const rentals = await callApi('/api/rental');
  const customers = await callApi('/api/customer');
  const equipment = await callApi('/api/equipment');
  
  res.render('rentals', {
    rentals: rentals.ok ? rentals.data : [],
    customers: customers.ok ? customers.data : [],
    equipment: equipment.ok ? equipment.data : [],
    apiError: !rentals.ok ? rentals.data.error : null,
    message: req.query.msg || null,
    type: req.query.type || 'success'
  });
});

// 👇 RENTALS POST ROUTES 👇
app.post('/rentals/add', async (req, res) => {
  const { customerid, equipmentid, quantity } = req.body;
  const result = await callApi('/api/rental', 'POST', { customerid, equipmentid, quantity });
  done(res, '/rentals', result, 'Rental created successfully');
});

app.post('/rentals/delete', async (req, res) => {
  const result = await callApi('/api/rental?id=' + req.body.id, 'DELETE');
  done(res, '/rentals', result, 'Rental deleted successfully');
});

// ---------- Returns ----------
app.get('/returns', async (req, res) => {
  const returns = await callApi('/api/return');
  const customers = await callApi('/api/customer');
  const equipment = await callApi('/api/equipment');
  
  res.render('returns', {
    returns: returns.ok ? returns.data : [],
    customers: customers.ok ? customers.data : [],
    equipment: equipment.ok ? equipment.data : [],
    apiError: !returns.ok ? returns.data.error : null,
    message: req.query.msg || null,
    type: req.query.type || 'success'
  });
});

// 👇 RETURNS POST ROUTES 👇
app.post('/returns/add', async (req, res) => {
  const { customerid, equipmentid, quantity } = req.body;
  const result = await callApi('/api/return', 'POST', { customerid, equipmentid, quantity });
  done(res, '/returns', result, 'Return processed successfully');
});

app.post('/returns/delete', async (req, res) => {
  const result = await callApi('/api/return?id=' + req.body.id, 'DELETE');
  done(res, '/returns', result, 'Return deleted successfully');
});

// Start the server LAST
app.listen(3000, () => console.log('Frontend running at http://localhost:3000'));