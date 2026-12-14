
const AdminService =
    require('../services/admin.service');

const AppError =
    require('../utils/app-error');

class AdminController {
    static async getGifts(req, res, next) {
        try {
            const page = Number(req.query.page || 1);

            if (
                !Number.isSafeInteger(page) ||
                page < 1 ||
                page > 10000
            ) {
                throw new AppError(
                    'Некорректная страница.',
                    400,
                    'INVALID_PAGE'
                );
            }

            const gifts =
                await AdminService.getGifts(page);

            res.json({
                success: true,
                data: {
                    gifts,
                    page
                }
            });
        } catch (error) {
            next(error);
        }
    }

    static async getGift(req, res, next) {
        try {
            const gift = await AdminService.getGift(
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

    static async updateGift(req, res, next) {
        try {
            const gift = await AdminService.updateGift(
                req.params.id,
                req.user.id,
                req.body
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

module.exports = AdminController;
