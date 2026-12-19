const serviceRequestModel = require('../models/serviceRequestModel');
const assetModel = require('../models/assetModel');
const partsUsedModel = require('../models/partsUsedModel');
const documentModel = require('../models/documentModel');
const { logAudit } = require('../utils/auditLogger');
const { filterServiceRequest, filterServiceRequestList } = require('../utils/responseFilter');

function isValidHttpUrl(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}
const { AUTH_ROLE_CUSTOMER } = require('../utils/constants');
const { getPagination, getPaginationData } = require('../utils/paginationHelper');
const { buildSearchFilters } = require('../utils/queryHelper');
const NotificationService = require('../utils/notificationService');
const authModel = require('../models/authModel');
const pool = require('../db');

/**
 * Lists service requests with pagination, filtering, and role-based masking.
 * @param {Object} req - The request object.
 * @param {Object} res - The response object.
 * @param {Function} next - The next middleware function.
 */
// Get next job number
async function getNextJobNumber(req, res, next) {
    try {
        const nextJobNumber = await serviceRequestModel.generateJobNumber();
        res.json({ nextJobNumber });
    } catch (err) {
        next(err);
    }
}

async function listServiceRequests(req, res, next) {
    try {
        const role = req.user ? req.user.Role : null;
        const { page, limit, offset } = getPagination(req);

        // Allowed search fields (Updated for Asset-Centric model)
        // Aliases: sr (servicerequest), a (assets), c (customer)
        const searchableFields = [
            'sr.JobNumber',
            'a.InternalTag', 'a.Brand', 'a.PumpModel',
            'a.MotorModel', 'a.SerialNumber',
            'sr.Status', 'c.CustomerName', 'c.PrimaryContact', 'o.OrganizationName'
        ];

        // Intercept customerId to handle Organization-wide viewing
        if (req.query.customerId) {
            const customerModel = require('../models/customerModel');
            const requestedCustomer = await customerModel.getCustomerById(req.query.customerId);
            if (requestedCustomer && requestedCustomer.OrganizationId) {
                // If it's an organization member, search by OrganizationId instead of specific CustomerId
                req.query.organizationId = requestedCustomer.OrganizationId;
                delete req.query.customerId;
            }
        }

        const filters = buildSearchFilters(req.query, searchableFields);
        filters.sortBy = req.query.sortBy;
        filters.sortOrder = req.query.sortOrder;

        let rows, totalCount;

        if (role === AUTH_ROLE_CUSTOMER) {
             // In-memory pagination for customers (security first)
             const result = await serviceRequestModel.getAllServiceRequests(filters);

             let allRows = result.rows || [];

             if (!req.user.CustomerId) {
                 allRows = [];
             } else {
                 allRows = allRows.filter(reqItem => reqItem.CustomerId === req.user.CustomerId);
             }

             totalCount = allRows.length;
             // Slice for pagination
             rows = allRows.slice(offset, offset + limit);

        } else {
            // DB Pagination + Filtering
            const result = await serviceRequestModel.getAllServiceRequests(filters, limit, offset);
            rows = result.rows;
            totalCount = result.totalCount;
        }

        const filteredRows = filterServiceRequestList(rows, role);
        const response = getPaginationData(filteredRows, page, limit, totalCount);

        res.json(response);
    } catch (err) {
        next(err);
    }
}

// Get by job number
async function getServiceRequest(req, res, next) {
    try {
        const role = req.user ? req.user.Role : null;
        const jobNumber = req.params.jobNumber;

        let serviceRequest = await serviceRequestModel.getServiceRequestByJobNumber(jobNumber);
        if (!serviceRequest)
            return res.status(404).json({ error: 'Service request not found' });

        // Security: If Customer, verify ownership
        if (role === AUTH_ROLE_CUSTOMER) {
             if (!req.user.CustomerId || serviceRequest.CustomerId !== req.user.CustomerId) {
                return res.status(403).json({ error: 'Access denied' });
            }
        }

        // Fetch related data in parallel
        const [history, parts, documents, assetJobs] = await Promise.all([
            serviceRequestModel.getHistoryByJobNumber(jobNumber),
            partsUsedModel.getAllPartsUsed(jobNumber),
            documentModel.getDocumentsByJob(jobNumber),
            serviceRequest.AssetId ? serviceRequestModel.getServiceRequestsByAssetId(serviceRequest.AssetId) : Promise.resolve([])
        ]);

        serviceRequest.History = history || [];
        serviceRequest.Parts = parts || [];
        serviceRequest.Documents = documents || [];
        serviceRequest.AssetJobs = assetJobs || [];

        serviceRequest = filterServiceRequest(serviceRequest, role);

        res.json(serviceRequest);
    } catch (err) {
        next(err);
    }
}

// Add new service request
async function createServiceRequest(req, res, next) {
    let connection;
    try {
        const { NewAsset, ...jobData } = req.body;
        let assetId = jobData.AssetId;

        // Only Owner/Admin may set FolderLink
        let folderLink = null;
        if (jobData.FolderLink !== undefined && jobData.FolderLink !== null && String(jobData.FolderLink).trim() !== '') {
            if (req.user && !['Owner', 'Admin'].includes(req.user.Role)) {
                return res.status(403).json({ error: 'Access denied: Only Owner or Admin can set FolderLink.' });
            }
            const trimmedFolderLink = String(jobData.FolderLink).trim();
            if (trimmedFolderLink.length > 512 || !isValidHttpUrl(trimmedFolderLink)) {
                return res.status(400).json({ error: 'FolderLink must be a valid http(s) URL (max 512 characters).' });
            }
            folderLink = trimmedFolderLink;
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Hybrid Flow: Create Asset if needed
            if (!assetId && NewAsset) {
                // Brand validation removed to allow empty values

                // Ensure CustomerId is consistent
                NewAsset.CustomerId = jobData.CustomerId;
                // Default AssetType if not provided
                if (!NewAsset.AssetType) NewAsset.AssetType = 'Pumpset';

                const createdAsset = await assetModel.createAsset(NewAsset, connection);
                assetId = createdAsset.AssetId;
            }

            if (!assetId) {
                throw new Error('AssetId is required or valid NewAsset data must be provided.');
            }


            let providedJobNumber = jobData.JobNumber;
            let finalJobNumber;


            if (providedJobNumber && providedJobNumber.trim() !== '') {
                // Check if provided Job Number matches YYYYMMDDNNN format
                const formatRegex = /^\d{8}\d{3}$/;
                if (!formatRegex.test(providedJobNumber)) {
                    throw new Error('Invalid Job Number format. Must be YYYYMMDDNNN.');
                }

                // Check if it already exists
                const existing = await serviceRequestModel.getServiceRequestByJobNumber(providedJobNumber, connection);
                if (existing) {
                    throw new Error('Job Number already exists. Please choose another one.');
                }
                finalJobNumber = providedJobNumber;
            } else {
                finalJobNumber = await serviceRequestModel.generateJobNumber(connection);
            }

            // Prepare Final Job Data
            const finalJobData = {
                JobNumber: finalJobNumber,
                AssetId: assetId,
                CustomerId: jobData.CustomerId,
                DateReceived: jobData.DateReceived,
                Status: 'Intake', // Default
                ResolutionType: null,
                Notes: jobData.Notes || '',
                IsWarranty: jobData.IsWarranty ? 1 : 0,
                BillingType: jobData.BillingType || 'Chargeable',
                FolderLink: folderLink
            };

            const serviceRequest = await serviceRequestModel.addServiceRequest(finalJobData, connection);

            if (finalJobData.IsWarranty) {
                const warrantyClaimModel = require('../models/warrantyClaimModel');
                await warrantyClaimModel.createClaim(finalJobData.JobNumber, {}, connection);
            }

            await connection.commit();

            await logAudit({
                JobNumber: serviceRequest.JobNumber,
                ActionType: 'Created',
                ChangedBy: req.user ? req.user.UserId : 'system',
                Details: `ServiceRequest created for Asset ${serviceRequest.InternalTag || assetId}`,
            });

            res.status(201).json(serviceRequest);
        } catch (err) {
            await connection.rollback();
            throw err;
        }
    } catch (err) {
        if (err.message && (err.message.includes('New Asset requires') || err.message.includes('AssetId is required'))) {
            return res.status(400).json({ error: err.message });
        }
        next(err);
    } finally {
        if (connection) connection.release();
    }
}

// Update service request
async function updateServiceRequest(req, res, next) {
    try {
        const { jobNumber } = req.params;
        const updates = req.body;

        // Fetch old job status to compare
        const existingJob = await serviceRequestModel.getServiceRequestByJobNumber(jobNumber);
        if (!existingJob) {
            return res.status(404).json({ message: 'Job not found' });
        }

        // IDOR and Security Check for Customer Role

        if (req.user && req.user.Role === 'Worker') {
            const forbiddenKeys = ['BilledAmount', 'PaymentStatus', 'EstimatedAmount', 'FolderLink'];
            for (const key of forbiddenKeys) {
                if (updates[key] !== undefined) {
                    return res.status(403).json({ error: `Access denied: Workers cannot update field: ${key}` });
                }
            }
        }

        if (updates.FolderLink !== undefined) {
            if (updates.FolderLink === null || String(updates.FolderLink).trim() === '') {
                updates.FolderLink = null;
            } else {
                const trimmedFolderLink = String(updates.FolderLink).trim();
                if (trimmedFolderLink.length > 512 || !isValidHttpUrl(trimmedFolderLink)) {
                    return res.status(400).json({ error: 'FolderLink must be a valid http(s) URL (max 512 characters).' });
                }
                updates.FolderLink = trimmedFolderLink;
            }
        }

        if (req.user && req.user.Role === 'Customer') {
            if (existingJob.CustomerId !== req.user.CustomerId) {
                return res.status(403).json({ error: 'Access denied: You can only update your own jobs.' });
            }

            // Customers can ONLY update Status and ResolutionType
            const allowedCustomerUpdates = ['Status', 'ResolutionType'];
            const attemptKeys = Object.keys(updates);
            for (const key of attemptKeys) {
                if (!allowedCustomerUpdates.includes(key)) {
                    return res.status(403).json({ error: `Access denied: Customers cannot update field: ${key}` });
                }
            }

            // State Machine Check: Customers can only act on 'Awaiting Approval' jobs
            if (existingJob.Status !== 'Awaiting Approval') {
                 return res.status(400).json({ error: 'Job is not awaiting approval.' });
            }

            // State Machine Check: Customers can only transition to 'Approved' or 'On Hold' with 'Estimate Rejected'
            const isApproving = updates.Status === 'Approved';
            const isRejecting = updates.Status === 'On Hold' && updates.ResolutionType === 'Estimate Rejected';

            if (!isApproving && !isRejecting) {
                 return res.status(400).json({ error: 'Invalid action. You can only approve or reject the estimate.' });
            }
        }


        // Prevent direct jumping from Intake to Completed
        if (existingJob.Status === 'Intake' && updates.Status === 'Completed') {
            return res.status(400).json({ error: 'Cannot jump directly from Intake to Completed. Job must pass through Assessing.' });
        }

        // Warranty Lock: If IsWarranty = true, prevent moving to Ready for Pickup or Fulfilled if claim is pending
        const isWarrantyFlag = updates.IsWarranty !== undefined ? updates.IsWarranty : existingJob.IsWarranty;
        if (isWarrantyFlag && (updates.Status === 'Ready for Pickup' || updates.Status === 'Fulfilled')) {
            const warrantyClaimModel = require('../models/warrantyClaimModel');
            const claim = await warrantyClaimModel.getClaimByJobNumber(jobNumber);
            if (!claim || claim.WarrantyStatus === 'Pending SR Completion') {
                return res.status(400).json({ error: 'Cannot move to ' + updates.Status + '. Warranty claim must be processed past Pending.' });
            }
        }

        // Required Notes on Failure for Warranty Denied
        const newResolutionType = updates.ResolutionType !== undefined ? updates.ResolutionType : existingJob.ResolutionType;
        if (newResolutionType === 'Warranty Denied') {
            const failureReason = updates.FailureReason !== undefined ? updates.FailureReason : existingJob.FailureReason;
            const failureDescription = updates.FailureDescription !== undefined ? updates.FailureDescription : existingJob.FailureDescription;
            if (!failureReason || !failureDescription) {
                return res.status(400).json({ error: 'Failure Reason and Failure Description are required when Warranty is Denied.' });
            }
        }

        // Resolution Notes for Other
        if (newResolutionType === 'Other') {
            const resolutionNotes = updates.ResolutionNotes !== undefined ? updates.ResolutionNotes : existingJob.ResolutionNotes;
            if (!resolutionNotes) {
                return res.status(400).json({ error: 'Resolution Notes are required when Resolution Type is Other.' });
            }
        }

        // Validate Hold Reason for On Hold
        if (updates.Status === 'On Hold') {
            const holdReason = updates.HoldReason !== undefined ? updates.HoldReason : existingJob.HoldReason;
            if (!holdReason && newResolutionType !== 'Estimate Rejected') {
                 return res.status(400).json({ error: 'Hold Reason is required when job is On Hold.' });
            }
        }

        // Validate ResolutionType for terminal statuses and On Hold (when rejecting estimates)
        const terminalStatuses = ['Completed', 'Cancelled', 'Fulfilled', 'Closed'];
        if (updates.Status && terminalStatuses.includes(updates.Status)) {
            // The workflow specifically calls out Fulfilled, Cancelled, Closed for strict resolution types.
            // Completed is in terminalStatuses here from old code, I will adapt based on the instructions.
            // "The ResolutionType column should remain NULL while a job is active. It must be strictly enforced as mandatory only when a ticket enters one of the three final terminal states: 1. When Status is set to Fulfilled ... 2. When Status is set to Cancelled ... 3. When Status is set to Closed"
            if (['Fulfilled', 'Cancelled', 'Closed'].includes(updates.Status) && !newResolutionType) {
                 return res.status(400).json({ error: `ResolutionType is required when status is ${updates.Status}` });
            }
        }

        // Ensure On Hold with Estimate Rejected is accepted (from customer portal)
        if (updates.Status === 'On Hold' && updates.ResolutionType === 'Estimate Rejected') {
            // Valid case from customer reject action
        }

        const result = await serviceRequestModel.updateServiceRequest(jobNumber, updates);

        // If IsWarranty is toggled to true, create an empty warranty claim if it doesn't exist
        if (updates.IsWarranty === true || updates.IsWarranty === 1) {
            const warrantyClaimModel = require('../models/warrantyClaimModel');
            const claimExists = await warrantyClaimModel.getClaimByJobNumber(jobNumber);
            if (!claimExists) {
                await warrantyClaimModel.createClaim(jobNumber);
            }
        }

        // Trigger Notification if Status Changed
        if (updates.Status && existingJob.Status !== updates.Status) {
            // Get username
            let username = 'System';
            if (req.user && req.user.UserId) {
                const user = await authModel.getUserById(req.user.UserId);
                if (user) username = user.Username;
            }

            // Notify Admins/Owners
            await NotificationService.notifyAdminsAndOwners(
                'JobUpdate',
                `Job Status Updated: ${jobNumber}`,
                `Status changed from ${existingJob.Status} to ${updates.Status} by ${username}`,
                jobNumber
            );
        }

        await logAudit({
            JobNumber: jobNumber,
            ActionType: 'Updated',
            ChangedBy: req.user ? req.user.UserId : null,
            Details: `Job updated. Changes: ${Object.keys(updates).join(', ')}`
        });

        res.json({ message: 'Job updated successfully' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getNextJobNumber,
    listServiceRequests,
    getServiceRequest,
    createServiceRequest,
    updateServiceRequest
};
