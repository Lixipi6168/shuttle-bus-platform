const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  passengerName: { type: String, required: true, trim: true },
  passengerPhone: { type: String, required: true, trim: true },
  passengerId: { type: String, trim: true },
  date: { type: String, required: true },
  timeSlot: { type: String, trim: true },
  pickupStop: { type: String, trim: true },
  dropoffStop: { type: String, trim: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
  rating: { type: Number, min: 1, max: 5 },
  feedback: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
