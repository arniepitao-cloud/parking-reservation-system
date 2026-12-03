import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data', 'db.json');
const SECRET = process.env.JWT_SECRET || 'replace-this-secret-before-deployment';
const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json());
const readDB = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const writeDB = (db) => fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
const publicUser = ({ password, ...user }) => user;
function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Please log in first.' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { return res.status(401).json({ message: 'Your session has expired. Please log in again.' }); }
}
const adminOnly = (req, res, next) => req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin access required.' });
const makeToken = (user) => jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, SECRET, { expiresIn: '8h' });

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Parking Reservation API' }));
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) return res.status(400).json({ message: 'Enter your name, a valid email, and a password with at least 6 characters.' });
  const db = readDB();
  if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return res.status(409).json({ message: 'An account with this email already exists.' });
  const user = { id: `u-${Date.now()}`, name: name.trim(), email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 10), role: 'customer' };
  db.users.push(user); writeDB(db);
  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = readDB().users.find(u => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Incorrect email or password.' });
  res.json({ token: makeToken(user), user: publicUser(user) });
});
app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }));
app.get('/api/slots', auth, (_req, res) => res.json({ slots: readDB().slots }));
app.post('/api/slots', auth, adminOnly, (req, res) => {
  const { label, zone, type, price } = req.body;
  if (!label?.trim() || !zone?.trim() || Number(price) < 0) return res.status(400).json({ message: 'Complete all parking space details.' });
  const db = readDB();
  if (db.slots.some(s => s.label.toLowerCase() === label.trim().toLowerCase())) return res.status(409).json({ message: 'That parking space already exists.' });
  const slot = { id: label.trim(), label: label.trim(), zone: zone.trim(), type: type || 'Standard', price: Number(price), status: 'available' };
  db.slots.push(slot); writeDB(db); res.status(201).json({ slot });
});
app.patch('/api/slots/:id', auth, adminOnly, (req, res) => {
  const db = readDB(); const slot = db.slots.find(s => s.id === req.params.id);
  if (!slot) return res.status(404).json({ message: 'Parking space not found.' });
  const { zone, type, price, status } = req.body;
  if (zone !== undefined) slot.zone = zone;
  if (type !== undefined) slot.type = type;
  if (price !== undefined) slot.price = Number(price);
  if (status !== undefined && ['available', 'maintenance'].includes(status)) slot.status = status;
  writeDB(db); res.json({ slot });
});
app.delete('/api/slots/:id', auth, adminOnly, (req, res) => {
  const db = readDB(); if (db.reservations.some(r => r.slotId === req.params.id && r.status === 'confirmed')) return res.status(409).json({ message: 'Cancel active reservations before deleting this space.' });
  db.slots = db.slots.filter(s => s.id !== req.params.id); writeDB(db); res.json({ message: 'Parking space deleted.' });
});
app.get('/api/reservations', auth, (req, res) => {
  const db = readDB(); const reservations = req.user.role === 'admin' ? db.reservations : db.reservations.filter(r => r.userId === req.user.id);
  res.json({ reservations: reservations.map(r => ({ ...r, customerName: db.users.find(u => u.id === r.userId)?.name || 'Customer', slot: db.slots.find(s => s.id === r.slotId) })) });
});
app.post('/api/reservations', auth, (req, res) => {
  const { slotId, date, startTime, endTime, vehiclePlate } = req.body;
  if (!slotId || !date || !startTime || !endTime || !vehiclePlate?.trim()) return res.status(400).json({ message: 'Complete all reservation details.' });
  if (new Date(`${date}T${startTime}`) <= new Date() || endTime <= startTime) return res.status(400).json({ message: 'Choose a future schedule and an end time after the start time.' });
  const db = readDB(); const slot = db.slots.find(s => s.id === slotId);
  if (!slot || slot.status !== 'available') return res.status(409).json({ message: 'This parking space is not available.' });
  const conflict = db.reservations.some(r => r.slotId === slotId && r.date === date && r.status === 'confirmed' && startTime < r.endTime && endTime > r.startTime);
  if (conflict) return res.status(409).json({ message: 'This slot is already reserved for the selected time.' });
  const reservation = { id: `RES-${Date.now()}`, userId: req.user.id, slotId, date, startTime, endTime, vehiclePlate: vehiclePlate.trim().toUpperCase(), status: 'confirmed', createdAt: new Date().toISOString() };
  db.reservations.push(reservation); writeDB(db); res.status(201).json({ reservation });
});
app.patch('/api/reservations/:id/cancel', auth, (req, res) => {
  const db = readDB(); const reservation = db.reservations.find(r => r.id === req.params.id);
  if (!reservation) return res.status(404).json({ message: 'Reservation not found.' });
  if (req.user.role !== 'admin' && reservation.userId !== req.user.id) return res.status(403).json({ message: 'You cannot cancel this reservation.' });
  reservation.status = 'cancelled'; writeDB(db); res.json({ reservation });
});
app.get('/api/users', auth, adminOnly, (_req, res) => res.json({ users: readDB().users.map(publicUser) }));
const initialDB = readDB();
if (initialDB.users.length === 0) {
  const password = await bcrypt.hash('Password123!', 10);
  initialDB.users.push({ id: 'u-admin', name: 'System Admin', email: 'admin@parkwise.test', password, role: 'admin' });
  initialDB.users.push({ id: 'u-customer', name: 'Demo Customer', email: 'customer@parkwise.test', password, role: 'customer' });
  writeDB(initialDB);
}
app.listen(process.env.PORT || 5000, () => console.log(`Parking API running on http://localhost:${process.env.PORT || 5000}`));
