const mongoose = require('mongoose');

const pushSubscriptionSchema = new mongoose.Schema(
    {
        endpoint: {
            type: String,
            required: [true, 'Push subscription endpoint is required'],
            unique: true,
        },
        subscription: {
            type: Object,
            required: [true, 'Push subscription object is required'],
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('PushSubscription', pushSubscriptionSchema);
