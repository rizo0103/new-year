
const GiftsService =
    require('../services/gifts.service');

class GiftsController {
    static async create(req, res, next) {
        try {
            const gift = await GiftsService.create(
                req.user.id,
                req.body
            );

            res.status(201).json({
                success: true,
                data: { gift }
            });
        } catch (error) {
            next(error);
        }
    }

    static async received(req, res, next) {
        try {
            const gifts =
                await GiftsService.getReceived(
                    req.user.id
                );

            res.json({
                success: true,
                data: { gifts }
            });
        } catch (error) {
            next(error);
        }
    }

    static async sent(req, res, next) {
        try {
            const gifts =
                await GiftsService.getSent(
                    req.user.id
                );

            res.json({
                success: true,
                data: { gifts }
            });
        } catch (error) {
            next(error);
        }
    }

    static async public(req, res, next) {
        try {
            const gifts =
                await GiftsService.getPublic(
                    req.user.id
                );

            res.json({
                success: true,
                data: { gifts }
            });
        } catch (error) {
            next(error);
        }
    }

    static async report(req, res, next) {
        try {
            const report = await GiftsService.report(req.params.id, req.user.id, req.body);
            res.status(201).json({ success: true, data: { report } });
        } catch (error) {
            next(error);
        }
    }

    static async open(req, res, next) {
        try {
            const gift = await GiftsService.open(
                req.params.id,
                req.user.id
            );

            res.json({
                success: true,
                data: { gift }
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = GiftsController;
