import User from '../models/User.js';
import SafetyCheckIn from '../models/SafetyCheckIn.js';
import { recordDailyActivity } from '../utils/dailyStreak.js';

const CAMPUS_LOCATIONS = [
  'Open Football Assembly Ground',
  'Academic Block A',
  'Computer Lab Wing',
  'Library',
  'Hostel Block',
];

export async function submitSafetyCheckIn(req, res) {
  try {
    const { status, location, note = '' } = req.body;
    if (!['SAFE', 'SOS_HELP'].includes(status)) {
      return res.status(400).json({ message: 'status must be SAFE or SOS_HELP' });
    }
    if (!CAMPUS_LOCATIONS.includes(location)) {
      return res.status(400).json({ message: 'Choose a valid campus location' });
    }
    if (typeof note !== 'string' || note.length > 240) {
      return res.status(400).json({ message: 'note must be 240 characters or fewer' });
    }

    const user = await User.findById(req.user.id).select('fullName roleField role streakCount lastActiveDate');
    if (!user || !['student', 'teacher'].includes(user.role)) {
      return res.status(403).json({ message: 'Only students and teachers can check in' });
    }

    const checkIn = await SafetyCheckIn.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          fullName: user.fullName,
          roleField: user.roleField || '',
          status,
          location,
          note: status === 'SOS_HELP' ? note.trim() : '',
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    recordDailyActivity(user);
    await user.save();
    res.json({
      checkIn,
      streakCount: user.streakCount,
      lastActiveDate: user.lastActiveDate,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit safety check-in', error: err.message });
  }
}

export async function getMySafetyCheckIn(req, res) {
  try {
    const checkIn = await SafetyCheckIn.findOne({ userId: req.user.id });
    res.json({ checkIn });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch safety check-in', error: err.message });
  }
}

export async function getLiveSafetyStatus(req, res) {
  try {
    const [totalRegistered, safeCheckedIn, sosActive, checkIns] = await Promise.all([
      User.countDocuments({ role: { $in: ['student', 'teacher'] } }),
      SafetyCheckIn.countDocuments({ status: 'SAFE' }),
      SafetyCheckIn.countDocuments({ status: 'SOS_HELP' }),
      SafetyCheckIn.find().sort({ status: -1, updatedAt: -1 }).lean(),
    ]);

    checkIns.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'SOS_HELP' ? -1 : 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

    res.json({
      counts: {
        totalRegistered,
        safeCheckedIn,
        sosActive,
        unaccounted: Math.max(0, totalRegistered - safeCheckedIn - sosActive),
      },
      checkIns,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch live safety status', error: err.message });
  }
}

export async function resetSafetyCheckIns(req, res) {
  try {
    const result = await SafetyCheckIn.deleteMany({});
    res.json({ message: 'Safety check-ins reset', deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ message: 'Failed to reset safety check-ins', error: err.message });
  }
}
