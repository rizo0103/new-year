const AdminService = require('../services/admin.service');

function respond(operation) {
    return async (req, res, next) => {
        try {
            res.json({ success: true, data: await operation(req) });
        } catch (error) {
            next(error);
        }
    };
}

module.exports = {
    stats: respond(() => AdminService.stats()),
    activity: respond(req => AdminService.activity(req.query)),
    getUsers: respond(req => AdminService.getUsers(req.query)),
    getUser: respond(req => AdminService.getUser(req.params.id)),
    updateUser: respond(req => AdminService.updateUser(req.params.id, req.user.id, req.body)),
    getGifts: respond(req => AdminService.getGifts(req.query)),
    getGift: respond(req => AdminService.getGift(req.params.id, req.user.id)),
    updateGift: respond(req => AdminService.updateGift(req.params.id, req.user.id, req.body)),
    revisions: respond(req => AdminService.revisions(req.params.id, req.user.id)),
    revision: respond(req => AdminService.revision(req.params.id, req.params.version, req.user.id)),
    getReports: respond(req => AdminService.getReports(req.query)),
    getReport: respond(req => AdminService.getReport(req.params.id)),
    updateReport: respond(req => AdminService.updateReport(req.params.id, req.user.id, req.body)),
    getAudit: respond(req => AdminService.getAudit(req.query)),
    settings: respond(() => AdminService.settings())
};
