/**
 * CRUD des produits : recherche, filtres, tri, pagination,
 * activation/désactivation et suppression protégée par l'intégrité référentielle.
 */
const productModel = require('../models/productModel');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { parsePagination, parseSort, parseId } = require('../utils/pagination');

const SORTABLE = ['nom', 'prix', 'stock', 'created_at'];

/** GET /api/products */
const list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const { sort, order } = parseSort(req.query, SORTABLE, 'created_at');
  const { rows, total } = await productModel.findAll({
    search: req.query.search,
    category_id: req.query.category_id ? parseId(req.query.category_id, 'catégorie') : undefined,
    min_price: req.query.min_price,
    max_price: req.query.max_price,
    stock: req.query.stock,
    actif: req.query.actif,
    sort, order, limit, offset,
  });
  res.json({ success: true, data: { items: rows, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

/** GET /api/products/:id */
const getOne = asyncHandler(async (req, res) => {
  const product = await productModel.findById(parseId(req.params.id));
  if (!product) throw ApiError.notFound('Produit introuvable');
  res.json({ success: true, data: product });
});

async function assertReferenceFree(reference, excludeId = null) {
  const existing = await productModel.findByReference(reference);
  if (existing && existing.id !== excludeId) {
    throw ApiError.conflict(`La référence « ${reference} » est déjà utilisée`);
  }
}

/** POST /api/products */
const create = asyncHandler(async (req, res) => {
  const { category_id, nom, description, reference, prix, stock, seuil_stock = 5, image, actif } = req.body;
  await assertReferenceFree(reference);
  const product = await productModel.create({ category_id, nom, description, reference, prix, stock, seuil_stock, image, actif });
  res.status(201).json({ success: true, message: 'Produit créé', data: product });
});

/** PUT /api/products/:id */
const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await productModel.findById(id);
  if (!existing) throw ApiError.notFound('Produit introuvable');

  const { category_id, nom, description, reference, prix, stock, seuil_stock, image, actif } = req.body;
  await assertReferenceFree(reference, id);

  const product = await productModel.update(id, {
    category_id: category_id ?? existing.category_id,
    nom: nom ?? existing.nom,
    description: description ?? existing.description,
    reference: reference ?? existing.reference,
    prix: prix ?? existing.prix,
    stock: stock ?? existing.stock,
    seuil_stock: seuil_stock ?? existing.seuil_stock,
    image: image ?? existing.image,
    actif: actif === undefined ? existing.actif : actif,
  });
  res.json({ success: true, message: 'Produit mis à jour', data: product });
});

/** PATCH /api/products/:id/toggle */
const toggle = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await productModel.findById(id);
  if (!existing) throw ApiError.notFound('Produit introuvable');
  const product = await productModel.setActif(id, !existing.actif);
  res.json({ success: true, message: product.actif ? 'Produit activé' : 'Produit désactivé', data: product });
});

/** DELETE /api/products/:id — désactivation douce si référencé par des commandes. */
const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const existing = await productModel.findById(id);
  if (!existing) throw ApiError.notFound('Produit introuvable');

  const references = await productModel.countOrderReferences(id);
  if (references > 0) {
    // Préserve l'historique des commandes : on désactive au lieu de supprimer.
    await productModel.setActif(id, false);
    return res.json({
      success: true,
      message: `Produit référencé par ${references} commande(s) : il a été désactivé`,
      data: { desactive: true },
    });
  }

  await productModel.remove(id);
  res.json({ success: true, message: 'Produit supprimé' });
});

module.exports = { list, getOne, create, update, toggle, remove };
