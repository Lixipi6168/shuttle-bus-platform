const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  plateNumber: { type: String, required: true, unique: true, trim: true },
  type: { type: String, enum: ['轿车', '商务车', '中巴', '大巴', '豪华大巴'], required: true },
  brand: { type: String, trim: true },
  capacity: { type: Number, required: true, min: 1 },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
  status: { type: String, enum: ['available', 'in_use', 'maintenance', 'inactive'], default: 'available' },
  currentLocation: {
    lat: { type: Number },
    lng: { type: Number },
    updatedAt: { type: Date }
  },
  yearlyInspection: { type: Date },
  insuranceExpiry: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Vehicle', vehicleSchema);
