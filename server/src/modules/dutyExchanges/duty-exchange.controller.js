
const dutyExchangeService = require("./duty-exchange.service");

// --------------------------------------------------
// Create duty exchange request
// --------------------------------------------------

const createDutyExchange = async (req, res) => {
    try {
        const exchange = await dutyExchangeService.createDutyExchange({
            scheduleId: req.body.scheduleId,
            requesterId: req.user._id,
            requesterAssignmentId: req.body.requesterAssignmentId,
            requestedAssignmentId: req.body.requestedAssignmentId,
            reason: req.body.reason
        });

        return res.status(201).json({
            success: true,
            message: "تم إرسال طلب تبادل النوبتجية بنجاح",
            data: exchange
        });

    } catch (error) {
        console.error("Create duty exchange error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء إنشاء طلب التبادل"
        });
    }
};

// --------------------------------------------------
// Get current officer's exchange requests
// --------------------------------------------------

const getMyDutyExchanges = async (req, res) => {
    try {
        const exchanges = await dutyExchangeService.getMyDutyExchanges(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            count: exchanges.length,
            data: exchanges
        });

    } catch (error) {
        console.error("Get my duty exchanges error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء جلب طلبات التبادل"
        });
    }
};

// --------------------------------------------------
// Get pending exchange requests for level 4
// --------------------------------------------------

const getPendingDutyExchanges = async (req, res) => {
    try {
        const exchanges = await dutyExchangeService.getPendingDutyExchanges(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            count: exchanges.length,
            data: exchanges
        });

    } catch (error) {
        console.error("Get pending duty exchanges error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء جلب طلبات التبادل المعلقة"
        });
    }
};

// --------------------------------------------------
// Review duty exchange request
// --------------------------------------------------

const reviewDutyExchange = async (req, res) => {
    try {
        const exchange = await dutyExchangeService.reviewDutyExchange({
            exchangeId: req.params.id,
            reviewerId: req.user._id,
            decision: req.body.decision,
            reviewNote: req.body.reviewNote
        });

        const message =
            req.body.decision === "approved"
                ? "تمت الموافقة على طلب التبادل وتنفيذ التبديل"
                : "تم رفض طلب التبادل";

        return res.status(200).json({
            success: true,
            message,
            data: exchange
        });

    } catch (error) {
        console.error("Review duty exchange error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء مراجعة طلب التبادل"
        });
    }
};

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
    createDutyExchange,
    getMyDutyExchanges,
    getPendingDutyExchanges,
    reviewDutyExchange
};
