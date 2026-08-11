/**
 * Routes d'administration des utilisateurs. /api/users — ADMIN uniquement.
 */
const express = require('express');
const ctrl = require('../controllers/userController');
const auth = require('../middlewares/authMiddleware');
const requireRole = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const v = require('../utils/validators');

const router = express.Router();

router.use(auth, requireRole('ADMIN'));

router.get('/', ctrl.list);
router.get('/clients', ctrl.listClients);
router.get('/:id', ctrl.getOne);
router.post('/', [v.nom(), v.prenom(), v.email(), v.password(), v.role(), validate], ctrl.create);
router.put('/:id', [
  v.nom(), v.prenom(), v.email(), v.role(),
  v.password('password').optional({ nullable: true }),
  validate,
], ctrl.update);
router.patch('/:id/toggle', ctrl.toggle);
router.delete('/:id', ctrl.remove);

module.exports = router;
