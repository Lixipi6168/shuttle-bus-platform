const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  licenseNumber: { type: String, required: true, trim: true },
  licenseType: { type: String, enum: ['A1', 'A2', 'A3', 'B1', 'B2', 'C1'], required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  status: { type: String, enum: ['available', 'on_duty', 'off_duty', 'inactive'], default: 'available' },
  rating: { type: Number, default: 5, min: 0, max: 5 },
  totalTrips: { type: Number, default: 0, min: 0 },
  hireDate: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Driver', driverSchema);
