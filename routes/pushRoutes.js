const express = require('express');
const pushController = require('../controllers/pushController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/vapid-public-key', pushController.getVapidPublicKey);
router.post('/subscribe', authMiddleware.protect, authMiddleware.restrictTo('admin'), pushController.subscribe);

module.exports = router;
