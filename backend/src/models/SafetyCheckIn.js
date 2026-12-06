import mongoose from 'mongoose';

const safetyCheckInSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    fullName: { type: String, required: true, trim: true },
    roleField: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['SAFE', 'SOS_HELP'], required: true },
    location: {
      type: String,
      enum: [
        'Open Football Assembly Ground',
        'Academic Block A',
        'Computer Lab Wing',
        'Library',
        'Hostel Block',
      ],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('SafetyCheckIn', safetyCheckInSchema);
