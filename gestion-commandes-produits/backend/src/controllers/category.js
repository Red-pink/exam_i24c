/**
 * CRUD des catégories.
 */
const categoryModel = require('../models/categoryModel');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { parseId } = require('../utils/pagination');

/** GET /api/categories */
const list = asyncHandler(async (req, res) => {
  const rows = await categoryModel.findAll({ actif: req.query.actif });
  res.json({ success: true, data: rows });
});

/** GET /api/categories/:id */
const getOne = asyncHandler(async (req, res) => {
  const category = await categoryModel.findById(parseId(req.params.id));
  if (!category) throw ApiError.notFound('Catégorie introuvable');
  res.json({ success: true, data: category });
});

/** POST /api/categories */
const create = asyncHandler(async (req, res) => {
  const { nom, description, actif } = req.body;
  const category = await categoryModel.create({ nom, description, actif });
  res.status(201).json({ success: true, message: 'Catégorie créée', data: category });
});

/** PUT /api/categories/:id */
const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await categoryModel.findById(id);
  if (!existing) throw ApiError.notFound('Catégorie introuvable');
  const { nom, description, actif } = req.body;
  const category = await categoryModel.update(id, {
    nom: nom ?? existing.nom,
    description: description ?? existing.description,
    actif: actif === undefined ? existing.actif : actif,
  });
  res.json({ success: true, message: 'Catégorie mise à jour', data: category });
});

/** DELETE /api/categories/:id — refusée si des produits y sont rattachés. */
const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await categoryModel.findById(id);
  if (!existing) throw ApiError.notFound('Catégorie introuvable');
  if (existing.products_count > 0) {
    throw ApiError.conflict(`Impossible : ${existing.products_count} produit(s) rattaché(s) à cette catégorie`);
  }
  await categoryModel.remove(id);
  res.json({ success: true, message: 'Catégorie supprimée' });
});

module.exports = { list, getOne, create, update, remove };
