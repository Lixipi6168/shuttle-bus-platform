const mongoose = require('mongoose');

const tourSchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true },
  customerPhone: { type: String, required: true, trim: true },
  customerType: { type: String, enum: ['personal', 'corporate'], default: 'personal' },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  tripType: { type: String, enum: ['oneway', 'roundtrip', 'multiday'], required: true },
  startDate: { type: String, required: true },
  endDate: { type: String },
  startPoint: { name: String, lat: Number, lng: Number },
  endPoint: { name: String, lat: Number, lng: Number },
  waypoints: [{ name: String, lat: Number, lng: Number }],
  vehicleType: { type: String, enum: ['轿车', '商务车', '中巴', '大巴', '豪华大巴'], required: true },
  vehicleCount: { type: Number, default: 1, min: 1 },
  passengerCount: { type: Number, required: true, min: 1 },
  assignedVehicles: [{
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    plateNumber: String,
    driverName: String,
    driverPhone: String
  }],
  services: [{ type: String }],
  specialRequirements: { type: String, trim: true },
  basePrice: { type: Number, default: 0 },
  serviceFee: { type: Number, default: 0 },
  totalPrice: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'confirmed', 'paid', 'in_progress', 'completed', 'cancelled'], default: 'pending' },
  notes: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Tour', tourSchema);
