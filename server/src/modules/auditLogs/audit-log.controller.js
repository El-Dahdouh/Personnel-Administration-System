
const mongoose = require("mongoose");

const AuditLog = require("./audit-log.model");

const getAuditLogs = async (req, res, next) => {
    try {
        const {
            action,
            entityType,
            actor,
            startDate,
            endDate,
            page = 1,
            limit = 20
        } = req.query;

        const filter = {};

        // Validate and apply action filter
        if (action !== undefined) {
            if (typeof action !== "string" || !action.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "قيمة نوع العملية غير صحيحة"
                });
            }

            filter.action = action.trim().toUpperCase();
        }

        // Validate and apply entity type filter
        if (entityType !== undefined) {
            if (
                typeof entityType !== "string" ||
                !entityType.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "نوع العنصر غير صحيح"
                });
            }

            filter.entityType = entityType.trim().toLowerCase();
        }

        // Validate and apply actor filter
        if (actor !== undefined) {
            if (!mongoose.isValidObjectId(actor)) {
                return res.status(400).json({
                    success: false,
                    message: "معرّف المستخدم غير صحيح"
                });
            }

            filter.actor = new mongoose.Types.ObjectId(actor);
        }

        // Validate and apply date filters
        if (startDate || endDate) {
            filter.createdAt = {};

            if (startDate) {
                if (
                    typeof startDate !== "string" ||
                    !/^\d{4}-\d{2}-\d{2}$/.test(startDate)
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "صيغة تاريخ البداية غير صحيحة"
                    });
                }

                const start = new Date(`${startDate}T00:00:00.000Z`);

                if (
                    Number.isNaN(start.getTime()) ||
                    start.toISOString().slice(0, 10) !== startDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "تاريخ البداية غير صحيح"
                    });
                }

                filter.createdAt.$gte = start;
            }

            if (endDate) {
                if (
                    typeof endDate !== "string" ||
                    !/^\d{4}-\d{2}-\d{2}$/.test(endDate)
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "صيغة تاريخ النهاية غير صحيحة"
                    });
                }

                const end = new Date(`${endDate}T23:59:59.999Z`);

                if (
                    Number.isNaN(end.getTime()) ||
                    end.toISOString().slice(0, 10) !== endDate
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "تاريخ النهاية غير صحيح"
                    });
                }

                filter.createdAt.$lte = end;
            }

            if (
                filter.createdAt.$gte &&
                filter.createdAt.$lte &&
                filter.createdAt.$gte > filter.createdAt.$lte
            ) {
                return res.status(400).json({
                    success: false,
                    message: "تاريخ البداية يجب ألا يكون بعد تاريخ النهاية"
                });
            }
        }

        // Validate pagination
        const parsedPage = Number(page);
        const parsedLimit = Number(limit);

        if (
            !Number.isSafeInteger(parsedPage) ||
            parsedPage < 1 ||
            !Number.isSafeInteger(parsedLimit) ||
            parsedLimit < 1 ||
            parsedLimit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "قيم الصفحة أو عدد النتائج غير صحيحة"
            });
        }

        const skip = (parsedPage - 1) * parsedLimit;

        if (!Number.isSafeInteger(skip)) {
            return res.status(400).json({
                success: false,
                message: "رقم الصفحة أكبر من النطاق المسموح"
            });
        }

        // Fetch audit logs and total count
        const [logs, total] = await Promise.all([
            AuditLog.find(filter)
                .populate("actor", "personnelId fullName username")
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(parsedLimit)
                .lean(),

            AuditLog.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            message: "تم جلب سجلات العمليات بنجاح",
            data: logs,
            pagination: {
                total,
                page: parsedPage,
                limit: parsedLimit,
                totalPages: Math.ceil(total / parsedLimit)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAuditLogs
};
