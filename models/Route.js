const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  time: { type: String, trim: true }
});

const routeSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['commute', 'tour'], default: 'commute' },
  startPoint: { type: stopSchema, required: true },
  endPoint: { type: stopSchema, required: true },
  stops: [stopSchema],
  schedule: {
    morning: { type: String, trim: true },
    evening: { type: String, trim: true },
    frequency: { type: String, trim: true, default: 'daily' }
  },
  vehicleType: { type: String, trim: true },
  capacity: { type: Number, default: 0, min: 1 },
  price: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

module.exports = mongoose.model('Route', routeSchema);
