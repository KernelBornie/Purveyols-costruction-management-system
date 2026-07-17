import mongoose from 'mongoose';

const BidSchema = new mongoose.Schema({
  advertisedProjectId: {
    type: String,
    required: true,
  },
  advertisedProjectTitle: {
    type: String,
    required: true,
  },
  bidAmount: {
    type: Number,
    required: true,
  },
  proposalDetails: {
    type: String,
    required: true,
  },
  submissionDate: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ['pending', 'submitted', 'won', 'lost'],
    default: 'pending',
  },
});

// Avoid re-compilation model error if it is already compiled
export default mongoose.models.Bid || mongoose.model('Bid', BidSchema);
