const express = require('express');
const router = express.Router();
const c = require('../controllers/catalogController');
const imp = require('../controllers/catalogImportController');
const { authenticateToken, authorize } = require('../middleware/authMiddleware');
const constants = require('../utils/constants');

router.use(authenticateToken);

/**
 * @swagger
 * tags:
 *   name: Catalog
 *   description: Pump & motor catalog (models, variants, windings, compatible parts). Read - staff; write - Admin/Owner.
 */

const READ = authorize(constants.AUTH_ROLE_ADMIN, constants.AUTH_ROLE_OWNER, constants.AUTH_ROLE_WORKER);
const WRITE = authorize(constants.AUTH_ROLE_ADMIN, constants.AUTH_ROLE_OWNER);

// Read
router.get('/makes', READ, c.listMakes);
router.get('/models', READ, c.listModels);
router.get('/models/:id', READ, c.getModel);
router.get('/variants/:id', READ, c.getVariant);
router.get('/compat/candidates', READ, c.listCompatCandidates);
router.get('/part-roles', READ, c.listRoles);
router.get('/fits/:partId', READ, c.getPartFits);

// Models
router.post('/models', WRITE, c.createModel);
router.put('/models/:id', WRITE, c.updateModel);
router.delete('/models/:id', WRITE, c.deleteModel);

// Variants
router.post('/models/:modelId/variants', WRITE, c.createVariant);
router.put('/variants/:id', WRITE, c.updateVariant);
router.delete('/variants/:id', WRITE, c.deleteVariant);

// Windings
router.post('/variants/:variantId/windings', WRITE, c.createWinding);
router.put('/windings/:id', WRITE, c.updateWinding);
router.delete('/windings/:id', WRITE, c.deleteWinding);

// Compatibility
router.post('/compat', WRITE, c.createCompat);
router.put('/compat/:id', WRITE, c.updateCompat);
router.delete('/compat/:id', WRITE, c.deleteCompat);

// Part roles
router.post('/part-roles', WRITE, c.createRole);
router.put('/part-roles/:id', WRITE, c.updateRole);
router.delete('/part-roles/:id', WRITE, c.deleteRole);

// Compatible parts
router.post('/parts', WRITE, c.createPart);
router.put('/parts/:id', WRITE, c.updatePart);
router.delete('/parts/:id', WRITE, c.deletePart);

// Documents
router.post('/documents', WRITE, c.createDocument);
router.delete('/documents/:id', WRITE, c.deleteDocument);

// Performance charts (combined pumpsets & pump-motor pairings)
router.get('/performance/compare', READ, c.comparePerformance);
router.get('/performance/variant/:variantId', READ, c.getVariantPerformance);
router.put('/performance/variant/:variantId', WRITE, c.saveVariantPerformance);
router.delete('/performance/variant/:variantId', WRITE, c.deleteVariantPerformance);
router.get('/performance/compat/:compatId', READ, c.getCompatPerformance);
router.put('/performance/compat/:compatId', WRITE, c.saveCompatPerformance);
router.delete('/performance/compat/:compatId', WRITE, c.deleteCompatPerformance);

// Bulk import
router.get('/import/guide', WRITE, imp.importGuide);
router.get('/import/template', WRITE, imp.downloadTemplate);
router.post('/import/validate', WRITE, imp.validateImport);
router.post('/import/commit', WRITE, imp.commitImport);

module.exports = router;
