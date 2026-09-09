const Product = require('../models/Product');

exports.getAllProducts = async (req, res) => {
    try {
        const products = await Product.find();
        res.status(200).json({
            status: 'success',
            results: products.length,
            data: { products },
        });
    } catch (err) {
        res.status(404).json({
            status: 'fail',
            message: err.message,
        });
    }
};

exports.getProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                status: 'fail',
                message: 'Product not found',
            });
        }
        res.status(200).json({
            status: 'success',
            data: { product },
        });
    } catch (err) {
        res.status(404).json({
            status: 'fail',
            message: err.message,
        });
    }
};

exports.createProduct = async (req, res) => {
    try {
        if (req.files) {
            if (req.files.images) {
                req.body.images = req.files.images.map(file => file.path);
            }
            if (req.files.modelImages) {
                req.body.modelImages = req.files.modelImages.map(file => file.path);
            }
            if (req.files.sizeGuideImage && req.files.sizeGuideImage.length > 0) {
                req.body.sizeGuideImage = req.files.sizeGuideImage[0].path;
            }
        }
        if (req.body.colors && typeof req.body.colors === 'string') {
            req.body.colors = req.body.colors.split(',').map(c => c.trim()).filter(c => c !== '');
        }
        if (req.body.waistOptions && typeof req.body.waistOptions === 'string') {
            try {
                req.body.waistOptions = JSON.parse(req.body.waistOptions);
            } catch (err) {
                req.body.waistOptions = [];
            }
        }
        if (req.body.sizeChart && typeof req.body.sizeChart === 'string') {
            try {
                req.body.sizeChart = JSON.parse(req.body.sizeChart);
            } catch (err) {
                req.body.sizeChart = [];
            }
        }
        const newProduct = await Product.create(req.body);

        const io = req.app.get('io');
        if (io) {
            io.emit('productCreated', newProduct);
        }

        res.status(201).json({
            status: 'success',
            data: { product: newProduct },
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message,
        });
    }
};

exports.updateProduct = async (req, res) => {
    try {
        if (req.files) {
            if (req.files.images && req.files.images.length > 0) {
                req.body.images = req.files.images.map(file => file.path);
            }
            if (req.files.modelImages && req.files.modelImages.length > 0) {
                req.body.modelImages = req.files.modelImages.map(file => file.path);
            }
            if (req.files.sizeGuideImage && req.files.sizeGuideImage.length > 0) {
                req.body.sizeGuideImage = req.files.sizeGuideImage[0].path;
            }
        }
        if (req.body.colors && typeof req.body.colors === 'string') {
            req.body.colors = req.body.colors.split(',').map(c => c.trim()).filter(c => c !== '');
        }
        if (req.body.waistOptions && typeof req.body.waistOptions === 'string') {
            try {
                req.body.waistOptions = JSON.parse(req.body.waistOptions);
            } catch (err) {
                console.error("Waist Options Parse Error:", err);
            }
        }
        if (req.body.sizeChart && typeof req.body.sizeChart === 'string') {
            try {
                req.body.sizeChart = JSON.parse(req.body.sizeChart);
            } catch (err) {
                console.error("Size Chart Parse Error:", err);
            }
        }
        const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });
        if (!product) {
            return res.status(404).json({
                status: 'fail',
                message: 'Product not found',
            });
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('productUpdated', product);
        }

        res.status(200).json({
            status: 'success',
            data: { product },
        });
    } catch (err) {
        res.status(404).json({
            status: 'fail',
            message: err.message,
        });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) {
            return res.status(404).json({
                status: 'fail',
                message: 'Product not found',
            });
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('productDeleted', req.params.id);
        }

        res.status(204).json({
            status: 'success',
            data: null,
        });
    } catch (err) {
        res.status(404).json({
            status: 'fail',
            message: err.message,
        });
    }
};

exports.uploadImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: 'fail',
                message: 'No file uploaded'
            });
        }
        res.status(200).json({
            status: 'success',
            url: req.file.path
        });
    } catch (err) {
        res.status(400).json({
            status: 'fail',
            message: err.message
        });
    }
};
