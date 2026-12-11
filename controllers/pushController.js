const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

let vapidConfigured = false;

const ensureVapidConfigured = () => {
    if (vapidConfigured) return true;

    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:info@alterrastudio.com';

    if (!publicKey || !privateKey) {
        return false;
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidConfigured = true;
    return true;
};

exports.getVapidPublicKey = (req, res) => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    if (!publicKey) {
        return res.status(503).json({
            status: 'fail',
            message: 'Web Push VAPID keys are not configured on the server',
        });
    }

    return res.status(200).json({
        status: 'success',
        publicKey,
    });
};

exports.subscribe = async (req, res) => {
    try {
        const { subscription } = req.body;
        if (!subscription || !subscription.endpoint) {
            return res.status(400).json({
                status: 'fail',
                message: 'A valid push subscription with endpoint is required',
            });
        }

        await PushSubscription.findOneAndUpdate(
            { endpoint: subscription.endpoint },
            {
                endpoint: subscription.endpoint,
                subscription,
                user: req.user?._id,
            },
            { upsert: true, new: true }
        );

        return res.status(201).json({ status: 'success' });
    } catch (err) {
        return res.status(400).json({
            status: 'fail',
            message: err.message,
        });
    }
};

exports.sendOrderPushNotifications = async (order) => {
    if (!ensureVapidConfigured()) {
        console.warn('⚠️ Web Push skipped: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not configured');
        return;
    }

    try {
        const subs = await PushSubscription.find();
        if (!subs.length) return;

        const rawOrder = order?.toObject ? order.toObject() : order || {};
        const compactOrder = {
            _id: rawOrder._id,
            orderNumber: rawOrder.orderNumber,
            status: rawOrder.status,
            total: rawOrder.total,
            shippingDetails: rawOrder.shippingDetails
                ? {
                      firstName: rawOrder.shippingDetails.firstName,
                      lastName: rawOrder.shippingDetails.lastName,
                      email: rawOrder.shippingDetails.email,
                  }
                : undefined,
            items: Array.isArray(rawOrder.items)
                ? rawOrder.items.map((item) => ({
                      name: item?.name,
                      quantity: item?.quantity,
                  }))
                : [],
        };
        const payload = JSON.stringify({ order: compactOrder });
        const pushOptions = {
            TTL: 86400,
            urgency: 'high',
        };

        const results = await Promise.allSettled(
            subs.map((doc) => webpush.sendNotification(doc.subscription, payload, pushOptions))
        );

        const staleIds = [];
        results.forEach((result, index) => {
            if (result.status === 'rejected') {
                const statusCode = result.reason?.statusCode;
                if (statusCode === 404 || statusCode === 410) {
                    staleIds.push(subs[index]._id);
                } else {
                    console.error('Web Push send error:', result.reason?.message || result.reason);
                }
            }
        });

        if (staleIds.length > 0) {
            await PushSubscription.deleteMany({ _id: { $in: staleIds } });
        }
    } catch (err) {
        console.error('Web Push notification dispatch failed:', err.message);
    }
};
